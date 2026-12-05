#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Offline regression checks for the Counter-Strike Liquipedia collector."""

import contextlib
import copy
from datetime import date, datetime, timezone
import importlib.util
import io
import json
from pathlib import Path
import re
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location(
    'liquipedia_collector', Path(__file__).with_name('build-liquipedia-cs2.py'))
collector = importlib.util.module_from_spec(SPEC)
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
    def __init__(self, tournaments=(), placements=(), matches=(), profiles=()):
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
                   [{'pagename': player, 'namespace': 0, 'id': player, 'nationality': 'SE'}])


def build(api, cache=None, game='cs2'):
    with contextlib.redirect_stdout(io.StringIO()):
        return collector.build_snapshot(api, NOW, cache, game)


class CollectorTests(unittest.TestCase):
    def test_csgo_includes_old_tournaments_and_filters_invalid_events(self):
        cancelled = tournament('Cancelled', end='2016-01-01')
        cancelled['status'] = 'cancelled'
        api = FakeAPI([
            tournament('Early', end='2012-12-01'), tournament('Later', end='2023-09-01'),
            tournament('Undated', end='0000-00-00'), cancelled,
            tournament('Future', end='2027-01-01'),
            tournament('Fallback', end='', sortdate='2014-06-02'),
        ])
        self.assertEqual(collector.tournament_pages(api, NOW.date(), 'csgo'), {
            'Early': date(2012, 12, 1), 'Later': date(2023, 9, 1),
            'Fallback': date(2014, 6, 2)})
        self.assertIn('[[game::csgo]]', api.calls[0][1])

    def test_default_cs2_retains_release_date_boundary(self):
        api = FakeAPI([tournament('TooEarly', 'cs2', '2023-09-26'),
                       tournament('Eligible', 'cs2', '2023-09-27')])
        self.assertEqual(collector.tournament_pages(api, NOW.date()),
                         {'Eligible': date(2023, 9, 27)})
        self.assertIn('[[game::cs2]]', api.calls[0][1])

    def test_tournament_response_outside_game_or_womens_scope_fails(self):
        for row in [tournament(game='cs2'),
                    {**tournament(), 'extradata': {'restriction_female': 0}}]:
            with self.subTest(row=row), self.assertRaises(collector.FeedError):
                collector.tournament_pages(FakeAPI([row]), NOW.date(), 'csgo')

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
            old = build(fixture('csgo', 'OldPlayer'), cache, 'csgo')
            new = build(fixture('cs2', 'NewPlayer'), cache)
            self.assertEqual(old['players'][0]['nickname'], 'OldPlayer')
            self.assertEqual(new['players'][0]['nickname'], 'NewPlayer')
            self.assertTrue(list((cache / 'csgo').glob('match-*.json')))
            self.assertTrue(list((cache / 'cs2').glob('match-*.json')))
            cached_api = fixture('csgo', 'OldPlayer')
            cached_api.data['placement'] = []
            cached_api.data['match'] = []
            self.assertEqual(build(cached_api, cache, 'csgo'), old)
            self.assertEqual([e for e, _ in cached_api.calls], ['tournament', 'player'])

    def test_counts_deduplicate_series_and_exclude_walkovers_and_coach(self):
        api = fixture()
        api.data['placement'].append(copy.deepcopy(api.data['placement'][0]))
        api.data['placement'].append(placement('RosterOnly'))
        api.data['match'].append(copy.deepcopy(api.data['match'][0]))
        api.data['match'].append({**match('Alice', 'walkover'), 'walkover': '1'})
        api.data['match'].append({**match('Alice', 'unfinished'), 'finished': 0})
        api.data['match'].append(match('Alice', 'm2'))
        result = build(api, game='csgo')
        self.assertEqual(result['game'], 'csgo')
        self.assertEqual(result['coverage'], {
            'tournaments': 1, 'tournamentsWithRosters': 1, 'series': 2,
            'seriesWithRosters': 2, 'from': '2023-10-01', 'to': '2023-10-01'})
        players = {p['nickname']: p for p in result['players']}
        self.assertEqual(set(players), {'Alice', 'RosterOnly'})
        self.assertEqual(players['Alice']['years']['2023']['tournaments'], 1)
        self.assertEqual(players['Alice']['years']['2023']['series'], 2)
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
        api = FakeAPI()
        with self.assertRaises(collector.FeedError):
            build(api, game='invalid')
        self.assertEqual(api.requests, 0)


if __name__ == '__main__':
    unittest.main()
