#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Offline regression checks for the Liquipedia collector."""

import contextlib
import copy
from datetime import date, datetime, timezone
import importlib.util
import io
import hashlib
import time
import json
from pathlib import Path
import re
import tempfile
import sys
from unittest.mock import call, patch
import unittest

SPEC = importlib.util.spec_from_file_location(
    'liquipedia_collector', Path(__file__).with_name('build-liquipedia-cs2.py'))
collector = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = collector
SPEC.loader.exec_module(collector)
NOW = datetime(2026, 12, 4, tzinfo=timezone.utc)


def tournament(page='Shared/Event', game='csgo', end='2023-10-01', **extra):
    return dict(pagename=page, game=game, enddate=end, namespace=0, status='',
                extradata={'restriction_female': 1}, **extra)


def placement(player='Alice', page='Shared/Event', game='csgo', when='2023-10-01'):
    return {'pagename': page, 'namespace': 0, 'game': game, 'date': when,
            'opponenttype': 'team', 'opponentname': 'First Team',
            'opponentplayers': {'p1': player, 'p1dn': player, 'p1flag': 'SE',
                                'coach': 'Coach'}}


def match(player='Alice', match_id='m1', page='Shared/Event', game='csgo', when='2023-09-30'):
    return {'pagename': page, 'namespace': 0, 'game': game, 'date': when,
            'finished': 1, 'walkover': '', 'resulttype': '', 'winner': 1,
            'match2id': match_id, 'match2opponents': [
                {'status': 'S', 'name': 'First Team', 'match2players': [
                    {'name': player, 'displayname': player, 'flag': 'SE'}]},
                {'status': 'S', 'name': 'Opponents', 'match2players': []}]}


class FakeAPI:
    def __init__(self, tournaments=(), placements=(), matches=(), profiles=(), game='cs2'):
        self.game = collector.GAMES[game]
        self.data = {'tournament': list(tournaments), 'placement': list(placements),
                     'match': list(matches), 'player': list(profiles)}
        self.requests = 0
        self.calls = []

    def rows(self, endpoint, conditions):
        self.requests += 1
        self.calls.append((endpoint, conditions))
        pages = re.findall(r'\[\[pagename::([^\]]+)\]\]', conditions)
        if endpoint == 'tournament' and 'pagename::>' in conditions:
            pages = []  # Return the full fixture to test the collector's scope checks.
        return iter(copy.deepcopy([row for row in self.data[endpoint]
                                   if not pages or row['pagename'] in pages]))


def fixture(game='csgo', player='Alice'):
    return FakeAPI([tournament(game=game)], [placement(player, game=game)],
                   [match(player, game=game)],
                   [{'pagename': player, 'namespace': 0, 'id': player, 'nationality': 'SE'}], game=game)


def build(api, cache=None, game='cs2'):
    with contextlib.redirect_stdout(io.StringIO()):
        api.game = collector.GAMES[game]
        return collector.build_snapshot(api, NOW, cache)


def http_error(code=429, retry_after=None):
    headers = {} if retry_after is None else {'Retry-After': retry_after}
    return collector.HTTPError(collector.API, code, 'test', headers, io.BytesIO())


def response_for(*records):
    response = io.BytesIO(json.dumps({'result': list(records)}).encode())
    response.headers = {}
    return response


class RateLimitTests(unittest.TestCase):
    def setUp(self):
        self.api = collector.Liquipedia('test-only')
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        self.open = stack.enter_context(patch.object(self.api.http, 'open'))
        self.sleep = stack.enter_context(patch.object(collector.time, 'sleep'))
        stack.enter_context(contextlib.redirect_stdout(io.StringIO()))

    def test_retries_only_failed_page_and_counts_each_request(self):
        first = {'objectname': 'first', 'wiki': 'counterstrike'}
        second = {'objectname': 'second', 'wiki': 'counterstrike'}
        self.open.side_effect = [response_for(first), http_error(retry_after='42'),
                                 response_for(second), response_for()]
        with patch.object(collector, 'PAGE_SIZE', 1):
            self.assertEqual(list(self.api.rows('tournament', 'test')), [first, second])
        self.assertEqual(self.api.requests, 4)
        urls = [attempt.args[0].full_url for attempt in self.open.call_args_list]
        self.assertIn('offset=1&', urls[1])
        self.assertEqual(urls[1], urls[2])
        self.assertIn(call(42), self.sleep.call_args_list)

    def test_honours_http_date(self):
        self.open.side_effect = [http_error(retry_after='Fri, 04 Dec 2026 00:01:00 GMT'), response_for()]
        with patch.object(collector.time, 'time', return_value=NOW.timestamp()):
            self.assertEqual(list(self.api.rows('player', 'test')), [])
        self.sleep.assert_called_once_with(60)

    def test_missing_or_invalid_header_uses_bounded_backoff(self):
        self.open.side_effect = [http_error(), http_error(retry_after='bad'), http_error(), http_error()]
        with self.assertRaisesRegex(collector.FeedError, 'HTTP 429'):
            list(self.api.rows('match', 'test'))
        self.assertEqual(self.sleep.call_args_list, [call(15), call(30), call(60)])
        self.assertEqual(self.api.requests, 4)

    def test_wait_budget_is_shared_across_pages(self):
        self.open.side_effect = [http_error(retry_after='120'), response_for(), http_error(retry_after='120')]
        list(self.api.rows('placement', 'test'))
        with self.assertRaisesRegex(collector.FeedError, 'HTTP 429'):
            list(self.api.rows('match', 'test'))
        self.assertEqual(self.open.call_count, 3)
        self.assertEqual(self.sleep.call_args_list.count(call(120)), 1)

    def test_request_limit_prevents_extra_attempt(self):
        self.api.requests = collector.REQUEST_LIMIT - 1
        self.open.side_effect = http_error()
        with self.assertRaisesRegex(collector.FeedError, 'HTTP 429'):
            list(self.api.rows('match', 'test'))
        self.assertEqual(self.api.requests, collector.REQUEST_LIMIT)
        self.open.assert_called_once()
        self.sleep.assert_called_once_with(0.3)

    def test_non_rate_limit_error_is_not_retried(self):
        self.open.side_effect = http_error(403)
        with self.assertRaisesRegex(collector.FeedError, 'HTTP 403'):
            list(self.api.rows('tournament', 'test'))
        self.open.assert_called_once()
        self.sleep.assert_not_called()

    def test_failed_collection_preserves_snapshot_and_alerts_actions(self):
        self.open.side_effect = http_error(retry_after='3600')
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'liquipedia-cs2.json'
            output.write_bytes(b'previous snapshot')
            with patch.object(sys, 'argv', ['collector', str(output)]), \
                    patch.dict('os.environ', {'LIQUIPEDIA_DB_API_KEY': 'test-only', 'GITHUB_ACTIONS': 'true'}), \
                    patch.object(collector, 'Liquipedia', return_value=self.api), \
                    contextlib.redirect_stderr(io.StringIO()) as log, self.assertRaises(SystemExit) as error:
                collector.main()
            self.assertEqual(error.exception.code, 1)
            self.assertEqual(output.read_bytes(), b'previous snapshot')
            self.assertIn('::error title=Liquipedia CS2', log.getvalue())
            self.assertIn('HTTP 429', log.getvalue())
            self.assertNotIn('test-only', log.getvalue())
            self.sleep.assert_not_called()


class CollectorTests(unittest.TestCase):
    def test_csgo_includes_old_tournaments_and_filters_invalid_events(self):
        cancelled = tournament('Cancelled', end='2016-01-01')
        cancelled['status'] = 'cancelled'
        api = FakeAPI([
            tournament('Early', end='2012-12-01'), tournament('Later', end='2023-09-01'),
            tournament('Undated', end='0000-00-00'), cancelled,
            tournament('Future', end='2027-01-01'),
            tournament('Fallback', end='', sortdate='2014-06-02'),
        ], game='csgo')
        self.assertEqual({page: event.date for page, event in collector.tournament_pages(api, NOW.date()).items()}, {
            'Early': date(2012, 12, 1), 'Later': date(2023, 9, 1),
            'Fallback': date(2014, 6, 2)})
        self.assertIn('[[game::csgo]]', api.calls[0][1])

    def test_default_cs2_retains_release_date_boundary(self):
        api = FakeAPI([tournament('TooEarly', 'cs2', '2023-09-26'),
                       tournament('Eligible', 'cs2', '2023-09-27')])
        self.assertEqual({page: event.date for page, event in collector.tournament_pages(api, NOW.date()).items()},
                         {'Eligible': date(2023, 9, 27)})
        self.assertIn('[[game::cs2]]', api.calls[0][1])

    def test_tournament_response_outside_game_or_womens_scope_fails(self):
        for row in [tournament(game='cs2'),
                    {**tournament(), 'extradata': {'restriction_female': 0}}]:
            with self.subTest(row=row), self.assertRaises(collector.FeedError):
                collector.tournament_pages(FakeAPI([row], game='csgo'), NOW.date())

    def test_mixed_match_games_do_not_leak_into_selected_snapshot(self):
        api = fixture()
        api.data['match'].append(match('OtherGame', 'm2', game='cs2'))
        api.data['placement'].append(placement('OtherGame', game='cs2'))
        result = build(api, game='csgo')
        self.assertEqual([p['nickname'] for p in result['players']], ['Alice'])
        self.assertEqual(result['coverage']['series'], 1)

    def test_game_caches_are_isolated_and_reused(self):
        with tempfile.TemporaryDirectory() as directory:
            cache = Path(directory)
            old = build(fixture('csgo', 'OldPlayer'), cache / 'csgo', 'csgo')
            new = build(fixture('cs2', 'NewPlayer'), cache)
            self.assertEqual(old['players'][0]['nickname'], 'OldPlayer')
            self.assertEqual(new['players'][0]['nickname'], 'NewPlayer')
            self.assertTrue(list((cache / 'csgo').glob('v2-match-*.json')))
            self.assertTrue(list(cache.glob('v2-match-*.json')))
            cached_api = fixture('csgo', 'OldPlayer')
            cached_api.data['placement'] = []
            cached_api.data['match'] = []
            self.assertEqual(build(cached_api, cache / 'csgo', 'csgo'), old)
            self.assertEqual([e for e, _ in cached_api.calls], ['tournament', 'player'])

    def test_counts_deduplicate_series_and_exclude_walkovers_and_coach(self):
        api = fixture()
        api.data['placement'][0]['placement'] = '1'
        api.data['tournament'][0]['liquipediatier'] = '2'
        api.data['placement'].append(copy.deepcopy(api.data['placement'][0]))
        api.data['placement'].append(placement('RosterOnly'))
        api.data['match'].append(copy.deepcopy(api.data['match'][0]))
        api.data['match'].append({**match('Alice', 'walkover'), 'walkover': '1'})
        api.data['match'].append({**match('Alice', 'unfinished'), 'finished': 0})
        api.data['match'].append(match('Alice', 'm2'))
        result = build(api, game='csgo')
        self.assertEqual(result['game'], 'csgo')
        self.assertEqual(result['events']['Shared/Event'],
                         {'name': 'Shared/Event', 'date': '2023-10-01', 'tier': 'A-Tier'})
        self.assertEqual(result['coverage'], {
            'tournaments': 1, 'tournamentsWithRosters': 1, 'series': 2,
            'seriesWithRosters': 2, 'from': '2023-10-01', 'to': '2023-10-01'})
        players = {p['nickname']: p for p in result['players']}
        self.assertEqual(set(players), {'Alice', 'RosterOnly'})
        self.assertEqual(players['Alice']['years']['2023']['tournaments'], 1)
        self.assertEqual(players['Alice']['years']['2023']['series'], 2)
        self.assertEqual(players['Alice']['page'], 'Alice')
        self.assertEqual(players['Alice']['years']['2023']['wins'], 2)
        self.assertEqual(players['Alice']['years']['2023']['losses'], 0)
        self.assertEqual(players['Alice']['years']['2023']['bestResult'],
                         {'page': 'Shared/Event', 'place': '1'})
        self.assertEqual(players['Alice']['years']['2023']['lastPlayed'], '2023-09-30')
        self.assertEqual(players['RosterOnly']['years']['2023']['series'], 0)
        self.assertIsNone(players['RosterOnly']['years']['2023']['lastPlayed'])

    def test_cannot_overwrite_other_game_or_degraded_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'snapshot.json'
            original = build(fixture('cs2'), game='cs2')
            collector.write_snapshot(path, original)
            before = path.read_bytes()
            with self.assertRaisesRegex(collector.FeedError, 'different game'):
                collector.write_snapshot(path, build(fixture(), game='csgo'))
            self.assertEqual(path.read_bytes(), before)
            degraded = copy.deepcopy(original)
            degraded['coverage']['series'] = 0
            with self.assertRaisesRegex(collector.FeedError, 'Coverage'):
                collector.write_snapshot(path, degraded)
            self.assertEqual(path.read_bytes(), before)
            collector.write_snapshot(path, original)
            self.assertEqual(json.loads(path.read_text()), original)

    def test_unsupported_game_fails_before_api_calls(self):
        with patch.object(sys, 'argv', ['collector', '/tmp/unused.json', '--game', 'invalid']), \
                patch.object(collector, 'Liquipedia') as api, \
                contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
            collector.main()
        self.assertEqual(error.exception.code, 2)
        api.assert_not_called()

    def test_cli_selects_game_and_separates_cache_namespaces(self):
        with tempfile.TemporaryDirectory() as directory:
            for game in collector.GAMES:
                with self.subTest(game=game), \
                        patch.object(sys, 'argv', ['collector', str(Path(directory) / 'out.json'),
                                                  '--game', game, '--cache', directory]), \
                        patch.dict('os.environ', {'LIQUIPEDIA_DB_API_KEY': 'test-only'}), \
                        patch.object(collector, 'Liquipedia', return_value=fixture(game)) as api, \
                        patch.object(collector, 'build_snapshot', return_value={'players': []}) as builder, \
                        patch.object(collector, 'write_snapshot'), \
                        contextlib.redirect_stdout(io.StringIO()):
                    collector.main()
                api.assert_called_once_with('test-only', collector.GAMES[game])
                expected = Path(directory) if game == 'cs2' else Path(directory) / game
                self.assertEqual(builder.call_args.args[2], expected)

    def test_v1_archive_cannot_hide_v2_result_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            cache = Path(directory)
            fingerprint = hashlib.sha256(b'Shared/Event').hexdigest()[:16]
            for endpoint in ('placement', 'match'):
                collector.write_json(cache / f'{endpoint}-2023-{fingerprint}.json',
                                     {'fetchedAt': time.time(), 'rows': []})
            api = fixture()
            api.data['placement'][0]['placement'] = '1'
            result = build(api, cache, 'csgo')
            self.assertEqual(result['players'][0]['years']['2023']['bestResult'],
                             {'page': 'Shared/Event', 'place': '1'})
            self.assertIn('placement', [endpoint for endpoint, _ in api.calls])
            self.assertIn('match', [endpoint for endpoint, _ in api.calls])
            self.assertTrue(list(cache.glob('v2-placement-*.json')))

    def test_csgo_uses_cs_scope_without_vct_query_fallback(self):
        game = collector.GAMES['csgo']
        self.assertEqual((game.wiki, game.api_game, game.source_page),
                         ('counterstrike', 'csgo', 'Female_Tournaments'))
        self.assertEqual(collector.tournament_query(game, NOW.date()),
                         '[[game::csgo]] AND [[extradata_restriction_female::1]]')
        self.assertTrue(collector.in_tournament_scope(game, tournament(), 'Event'))
        self.assertFalse(collector.in_tournament_scope(game,
                         {'extradata': {'gamechangers': 'true'}}, 'VCT/2026/Game_Changers/Test'))

    def test_existing_valorant_and_apex_configuration_and_scope(self):
        valorant = collector.GAMES['valorant']
        self.assertEqual((valorant.slug, valorant.wiki, valorant.api_game, valorant.title,
                          valorant.first_day, valorant.source_page, valorant.tournament_query),
                         ('valorant', 'valorant', 'val', 'VALORANT', date(2025, 1, 1),
                          'Game_Changers_Tournaments', '[[extradata_gamechangers::true]]'))
        query = collector.tournament_query(valorant, NOW.date())
        self.assertIn('[[game::val]] AND [[enddate::>2024-12-31]]', query)
        self.assertIn('VCT/2025/Game_Changers', query)
        self.assertIn('VCT/2026/Game_Changers', query)
        self.assertNotIn('VCT/2024', query)
        self.assertTrue(collector.in_tournament_scope(valorant, {'extradata': {'gamechangers': 'true'}}, 'Example'))
        self.assertTrue(collector.in_tournament_scope(valorant, {}, 'VCT/2026/Game_Changers/Example'))
        self.assertFalse(collector.in_tournament_scope(valorant, tournament(), 'Example'))
        apex = collector.GAMES['apex']
        self.assertEqual((apex.slug, apex.wiki, apex.api_game, apex.title,
                          apex.first_day, apex.source_page, apex.tournament_query),
                         ('apex', 'apexlegends', 'apexlegends', 'Apex Legends',
                          date(2025, 1, 1), 'Celestial_Cup', ''))
        self.assertEqual(collector.tournament_query(apex, NOW.date()),
                         ' OR '.join(collector.page_filter(page) for page in collector.APEX_EVENT_PAGES))
        for page in collector.APEX_EVENT_PAGES:
            self.assertTrue(collector.in_tournament_scope(apex, {}, page))
        self.assertFalse(collector.in_tournament_scope(apex, tournament(), 'Celestial_Cup/Open_Event'))


class RosterHistoryTests(unittest.TestCase):
    def test_r6_includes_selected_circuits_and_only_reviewed_open_entries(self):
        circuit = 'Circuito_Feminino/2025/Stage_3'
        showmatch = 'Circuito_Feminino/2018/Geek_and_Game_Rio_Festival/Showmatch'
        open_page = 'DreamHack/2018/Montreal'
        event = tournament(circuit, 'siegex', '2025-11-02', liquipediatier='5')
        cancelled = dict(tournament('Circuito_Feminino/2022/Stage_3/Open_Qualifier', ''), status='cancelled')
        first = placement('RosterOnly', circuit, 'siege', '2025-11-02')
        first.update(placement='1', prizemoney=1500, individualprizemoney=300)
        first['opponentplayers']['p1role1'] = 'substitute'
        others = placement('Other', open_page, 'siege')
        others['opponentplayers']['p1dn'] = 'Goddess'
        api = FakeAPI([event, cancelled, tournament(showmatch, 'siege'), tournament(open_page, 'siege')],
                      [first, others, placement('Goddess', open_page, 'siege')],
                      [match('Roster', 'w', circuit, 'siegex', '2025-11-02'),
                       match('Goddess', 'g', open_page, 'siege'), match('Other', 'o', open_page, 'siege'),
                       match('WrongGame', 'm', circuit, 'mobile')])
        result = build(api, game='r6')
        self.assertIn('[[pagename::DreamHack/2018/Montreal]]', api.calls[0][1])
        self.assertIn('[[pagename::>Circuito_Feminino]]', api.calls[0][1])
        self.assertEqual(set(result['events']), {circuit, open_page} | set(collector.R6F_ARCHIVE))
        self.assertTrue(all(not result['events'][p]['hasRoster'] for p in collector.R6F_ARCHIVE))
        self.assertEqual(result['coverage']['tournamentsWithRosters'], 2)
        self.assertTrue(result['events'][open_page]['open'])
        self.assertFalse(result['events'][circuit]['open'])
        self.assertEqual(result['events'][circuit]['tier'], 'D-Tier')
        players = {p['nickname']: p for p in result['players']}
        self.assertEqual(set(players), {'RosterOnly', 'Goddess', 'Roster'})
        season = players['RosterOnly']['years']['2025']
        self.assertIsNone(season['lastPlayed'])
        self.assertEqual((season['series'], season['wins'], season['losses']), (0, 0, 0))
        self.assertEqual(season['recentTournaments'], [
            {'page': circuit, 'team': 'First Team', 'place': '1', 'seriesListed': 0,
             'teamPrizeUsd': 1500, 'substitute': True}])
        self.assertEqual(result['coverage']['seriesWithRosters'], 2)

    def test_r6_unreviewed_subpages_and_mobile_are_excluded(self):
        for page in ("XP_Women's_League/Season_8/Finals", 'Rally_Point/Rally_Cup/3',
                     'Copa_Girls_On_Six/Season_1', 'Copa_Girls_On_Six/Season_2', 'Project_Eris/Season_1',
                     'Project_Athena/Season_1', 'Project_Athena/Season_1/Second_Division',
                     'Project_Athena/Season_1/Qualifier_4',
                     "Cyberathlete_Championship_Series/Women's_League/2019/Europe"):
            self.assertTrue(collector.r6_womens_event(page))
        for page in ('Circuito_Feminino/2024/Mixed', 'Rally_Point/Showmatch', 'Rally_Point/Finals/Open',
                     'Project_Athena/Season_1/Qualifiers', 'Project_Athena/Season_1/Relegations',
                     'User:R6Female/R6Female_Tournamets/Unknown', *collector.R6F_REFERENCES):
            self.assertFalse(collector.include_player(collector.GAMES['r6'], page, 'Unknown'))
        with self.assertRaises(collector.FeedError):
            build(FakeAPI([tournament('Circuito_Feminino/2025', 'mobile')]), game='r6')

    def test_archive_links_do_not_supply_player_results_or_duplicate_qualifiers(self):
        page = 'Project_Athena/Season_1/Qualifier_1'
        summary = 'Project_Athena/Season_1/Qualifiers'
        d = '2021-08-17'
        api = FakeAPI([tournament(p, 'siege', d) for p in (page, summary)],
                      [placement('Alice', p, 'siege', d) for p in (page, summary)],
                      [match('Alice', 'one', page, 'siege', d)])
        result = build(api, game='r6')
        self.assertEqual(result['coverage']['tournamentsWithRosters'], 1)
        self.assertEqual(result['players'][0]['years']['2021']['tournaments'], 1)
        self.assertNotIn(summary, result['events'])
        self.assertEqual(len(result['archiveReferences']), 5)
        self.assertEqual(len(collector.R6F_ARCHIVE), 6)
        for ref in result['archiveReferences']:
            self.assertNotIn(ref, result['events'])
            for _, condition in api.calls:
                self.assertNotIn(ref, condition)
        self.assertEqual(sum(e['platform'] == 'PS4' for e in result['events'].values()), 1)
        self.assertEqual(sum(e['platform'] == 'PS4' for e in result['archiveReferences'].values()), 3)
        self.assertEqual(result['events'][page]['platform'], 'PC')

    def test_ps4_evidence_requires_exact_user_page_and_separates_same_id(self):
        ps4 = next(p for p in collector.R6F_ARCHIVE if 'PS4' in p)
        pc = 'Circuito_Feminino/2020'
        d = '2020-05-24'
        events = [tournament(pc, 'siege', d), dict(tournament(ps4, 'siege', d), namespace=2)]
        placements = [placement('Same', pc, 'siege', d),
                      dict(placement('Same', ps4, 'siege', d), namespace=2),
                      placement('WrongNamespace', ps4, 'siege', d)]
        series = [match('Same', 'series1', pc, 'siege', d),
                  dict(match('Same', 'series2', ps4, 'siege', d), namespace=2),
                  dict(match('WrongNamespace', 'series3', pc, 'siege', d), namespace=2)]
        result = build(FakeAPI(events, placements, series), game='r6')
        self.assertEqual([p['nickname'] for p in result['players']], ['Same', 'Same'])
        self.assertTrue(result['events'][ps4]['hasRoster'])
        self.assertEqual(result['events'][ps4]['platform'], 'PS4')
        self.assertEqual(result['events'][ps4]['start'], '2020-05-23')
        self.assertCountEqual([p['years']['2020']['sourcePage'] for p in result['players']], [ps4, pc])
        for p in result['players']:
            self.assertEqual(p['years']['2020']['series'], 1)

    def test_earlier_nickname_survives_new_tournament(self):
        pages = ['Circuito_Feminino/2021', 'Copa_Girls_On_Six/Season_2']
        dates = ['2021-09-02', '2021-12-12']
        events = [tournament(p, 'siege', d) for p, d in zip(pages, dates)]
        teams = [placement('SharedId', p, 'siege', d) for p, d in zip(pages, dates)]
        teams[0]['opponentplayers']['p1dn'] = 'FormerName'
        result = build(FakeAPI(events, teams, [match('SharedId', 'm', pages[1], 'siege', dates[1])]), game='r6')
        self.assertEqual(result['players'][0]['aliases'], ['FormerName'])
        self.assertEqual(result['players'][0]['years']['2021']['tournaments'], 2)

    def test_opposing_r6_rosters_and_unrelated_circuits_keep_their_own_results(self):
        page = 'Circuito_Feminino/2025'
        other = "XP_Women's_League/Season_8"
        d = '2025-04-01'
        events = [tournament(name, 'siege', d) for name in (page, other)]
        first = dict(placement('Shared', page, 'siege', d), placement='1', prizemoney=900)
        second = dict(copy.deepcopy(first), opponentname='Opponents', placement='2', prizemoney=400)
        first['opponentplayers']['p2'] = 'Alias'
        first['opponentplayers']['p2flag'] = 'Brazil'
        third = placement('Alias', other, 'siege', d)
        third['opponentplayers']['p1flag'] = 'Australia'
        entry = match('Shared', 'series', page, 'siege', d)
        entry['match2opponents'][1]['match2players'] = [{'name': 'Shared'}]
        result = build(FakeAPI(events, [first, second, third], [entry]), game='r6')
        self.assertEqual(result['coverage']['seriesWithRosters'], 1)
        shared = [p['years']['2025'] for p in result['players'] if p['nickname'] == 'Shared']
        self.assertCountEqual([(s['team'], s['wins'], s['losses'], s['recentTournaments'][0]['teamPrizeUsd'])
                               for s in shared], [('First Team', 1, 0, 900), ('Opponents', 0, 1, 400)])
        self.assertCountEqual([p['country'] for p in result['players'] if p['nickname'] == 'Alias'],
                              ['Australia', 'Brazil'])

    def test_tarkov_uses_exact_ids_in_both_feeds_and_preserves_full_history(self):
        game = collector.GAMES['tarkov'].api_game
        dates = [f'2025-03-0{i}' for i in range(1, 8)]
        events = [tournament('Event/' + d, game, d) for d in dates]
        teams = [placement('Endra', 'Event/' + d, game, d) for d in dates[:-1]]
        for team in teams:
            team['opponentplayers'].update(p2='Teammate', p3='Other', p3dn='Endra', c1='Gingy')
        teams[0]['opponenttype'] = 'duo'
        teams.append(placement('Endra_clone', 'Event/' + dates[-1], game, dates[-1]))
        entry = match('Endra', 'one', 'Event/' + dates[1], game, dates[1])
        entry['match2opponents'][1]['match2players'] = [{'name': 'Unknown', 'displayname': 'Endra'}]
        unknown = match('Teammate', 'two', 'Event/' + dates[-1], game, dates[-1])
        api = FakeAPI(events, teams, [entry, entry, unknown])
        result = build(api, game='tarkov')
        self.assertEqual(api.calls[0], ('tournament', '[[game::Escape from Tarkov: Arena]]'))
        self.assertEqual([p['nickname'] for p in result['players']], ['Endra'])
        self.assertEqual(result['coverage']['tournaments'], 7)
        self.assertEqual(result['coverage']['tournamentsWithRosters'], 6)
        self.assertEqual(len(result['events']), 6)
        self.assertEqual(result['coverage']['seriesWithRosters'], 1)
        year = result['players'][0]['years']['2025']
        self.assertEqual((year['series'], year['wins'], year['losses']), (1, 1, 0))
        self.assertEqual(len(year['recentTournaments']), 6)
        self.assertEqual(year['recentTournaments'][-2]['seriesListed'], 1)
        self.assertNotIn('substitute', year['recentTournaments'][0])

    def test_conflicting_team_prizes_or_other_team_never_credit_player(self):
        game = collector.GAMES['tarkov'].api_game
        d = '2025-01-01'
        team = dict(placement('Endra', 'Cup', game, d), placement='2', prizemoney=200)
        entry = match('Endra', 'match', 'Cup', game, d)
        for rows in ([team, dict(team, prizemoney=300)], [dict(team, opponentname='Other')],
                     [dict(team, prizemoney=-1)], [dict(team, mode='award_individual')]):
            api = FakeAPI([tournament('Cup', game, d)], rows, [entry])
            result = build(api, game='tarkov')
            self.assertNotIn('teamPrizeUsd', result['players'][0]['years']['2025']['recentTournaments'][0])
        with self.assertRaises(collector.FeedError):
            build(FakeAPI([tournament('Cup', game, d)], [team],
                          [match('Unverified', 'other', 'Cup', game, d)]), game='tarkov')


if __name__ == '__main__':
    unittest.main()
