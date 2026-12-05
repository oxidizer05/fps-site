#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Offline regression checks for the Counter-Strike Liquipedia collector."""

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
from unittest.mock import patch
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


if __name__ == '__main__':
    unittest.main()
