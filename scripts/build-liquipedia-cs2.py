#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Build the FPS Girls Counter-Strike tournament tables from the official LiquipediaDB API."""

import argparse
from collections import defaultdict
from datetime import date, datetime, timezone
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener


API = 'https://api.liquipedia.net/api/v3/'
WIKI = 'counterstrike'
GAMES = ('cs2', 'csgo')
PAGE_SIZE = 500
REQUEST_LIMIT = 45
PAGE_QUERY_LIMIT = 4200
ARCHIVE_CACHE_SECONDS = 90 * 24 * 3600
SOURCE = {'name': 'Liquipedia and its contributors',
          'url': 'https://liquipedia.net/counterstrike/Female_Tournaments',
          'license': 'CC BY-SA 3.0',
          'licenseUrl': 'https://creativecommons.org/licenses/by-sa/3.0/'}
EXCLUDED_STATUS = {'cancelled', 'canceled', 'postponed', 'upcoming', 'ongoing'}
PLAYER_SLOT = re.compile(r'p[1-9][0-9]*')
UNRESOLVED = {'tbd', 'tba', 'bye', 'unknown', 'n/a', '-', '?'}


class FeedError(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Liquipedia:
    def __init__(self, api_key):
        self.http = build_opener(NoRedirect())
        self.headers = {
            'Authorization': 'Apikey ' + api_key,
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip',
            'User-Agent': 'FPSGirlsTournamentScene/1.0 (https://fpsgirls.com)',
        }
        self.requests = 0

    def rows(self, endpoint, conditions):
        seen = set()
        for offset in range(0, REQUEST_LIMIT * PAGE_SIZE, PAGE_SIZE):
            if self.requests >= REQUEST_LIMIT:
                raise FeedError(f'Reached the per-run limit of {REQUEST_LIMIT} LiquipediaDB requests.')
            if self.requests:
                time.sleep(0.3)
            self.requests += 1
            params = urlencode({'wiki': WIKI, 'conditions': conditions, 'limit': PAGE_SIZE,
                                'offset': offset, 'order': 'objectname asc'})
            url = API + endpoint + '?' + params
            try:
                with self.http.open(Request(url, headers=self.headers), timeout=35) as response:
                    body = response.read()
                    if response.headers.get('Content-Encoding') == 'gzip':
                        body = gzip.decompress(body)
                    payload = json.loads(body)
            except HTTPError as error:
                raise FeedError(f'LiquipediaDB {endpoint} returned HTTP {error.code}.') from None
            except (URLError, TimeoutError, OSError, ValueError):
                raise FeedError(f'Could not read the LiquipediaDB {endpoint} response.') from None
            rows = payload.get('result') if isinstance(payload, dict) else None
            if not isinstance(rows, list) or len(rows) > PAGE_SIZE or payload.get('error'):
                raise FeedError(f'Unexpected LiquipediaDB {endpoint} result.')
            for row in rows:
                key = row.get('objectname') if isinstance(row, dict) else None
                if not key or row.get('wiki') != WIKI or key in seen:
                    raise FeedError(f'Invalid or repeated record in LiquipediaDB {endpoint}.')
                seen.add(key)
                yield row
            if len(rows) < PAGE_SIZE:
                return
        raise FeedError(f'Could not finish LiquipediaDB {endpoint} pagination.')


def label(value):
    value = value.strip() if isinstance(value, str) else ''
    return value if value.casefold() not in UNRESOLVED else ''


def day(value):
    try:
        return date.fromisoformat(value[:10]) if isinstance(value, str) else None
    except ValueError:
        return None


def page_title(value):
    return label(value).replace(' ', '_')


def page_filter(title):
    if not title or re.search(r'[\[\]{}|<>]', title) or title.startswith(('!', '~')):
        raise FeedError(f'Unsupported Liquipedia page name {title!r}.')
    return f'[[pagename::{title}]]'


def page_batches(titles):
    conditions = []
    length = 0
    for title in sorted(titles):
        condition = page_filter(title)
        size = len(urlencode({'': condition + ' OR '}))
        if conditions and length + size > PAGE_QUERY_LIMIT:
            yield ' OR '.join(conditions)
            conditions, length = [], 0
        conditions.append(condition)
        length += size
    if conditions:
        yield ' OR '.join(conditions)


def tournament_pages(api, today, game='cs2'):
    tournaments = {}
    for row in api.rows('tournament', f'[[game::{game}]] AND [[extradata_restriction_female::1]]'):
        if row.get('game') != game or (row.get('extradata') or {}).get('restriction_female') != 1:
            raise FeedError('The tournament response includes records outside the requested scope.')
        if row.get('namespace') != 0 or row.get('status') in EXCLUDED_STATUS:
            continue
        end = day(row.get('enddate')) or day(row.get('sortdate'))
        title = page_title(row.get('pagename'))
        if title and end and end < today and (game != 'cs2' or end >= date(2023, 9, 27)):
            tournaments[title] = max(tournaments.get(title, end), end)
    if not tournaments:
        raise FeedError(f'LiquipediaDB returned no eligible {game} tournaments.')
    return tournaments


def fetch_event_rows(api, endpoint, tournaments, game='cs2'):
    for conditions in page_batches(tournaments):
        for row in api.rows(endpoint, conditions):
            page = page_title(row.get('pagename'))
            if page not in tournaments:
                raise FeedError(f'Unexpected tournament page in LiquipediaDB {endpoint}.')
            if row.get('namespace') == 0 and row.get('game') in (game, ''):
                yield page, row


def archive_row(endpoint, row):
    if endpoint == 'placement':
        fields = ('date', 'opponentname', 'opponenttype', 'opponentplayers')
        record = {key: row.get(key) for key in fields}
        roster = record['opponentplayers']
        if isinstance(roster, dict):
            record['opponentplayers'] = {key: value for key, value in roster.items()
                                         if re.fullmatch(r'p[1-9][0-9]*(?:dn|flag)?', key)}
        return record
    fields = ('date', 'finished', 'walkover', 'resulttype', 'winner', 'match2id')
    record = {key: row.get(key) for key in fields}
    sides = match_sides(row)
    if sides:
        record['match2opponents'] = [
            {'status': side['status'], 'name': side.get('name'),
             'match2players': [dict(zip(('name', 'displayname', 'flag'), player))
                               for player in match_players(side)]}
            for side in sides
        ]
    return record


def event_rows(api, endpoint, tournaments, today, cache, game='cs2'):
    groups = defaultdict(dict)
    for page, day in tournaments.items():
        groups[day.year][page] = day
    for year, pages in sorted(groups.items()):
        if cache is None or year >= today.year:
            yield from fetch_event_rows(api, endpoint, pages, game)
            continue
        fingerprint = hashlib.sha256('\n'.join(sorted(pages)).encode()).hexdigest()[:16]
        cache_file = cache / f'{endpoint}-{year}-{fingerprint}.json'
        try:
            if time.time() - cache_file.stat().st_mtime < ARCHIVE_CACHE_SECONDS:
                cached = json.loads(cache_file.read_text(encoding='utf-8'))
                if isinstance(cached, dict) and time.time() - cached['fetchedAt'] < ARCHIVE_CACHE_SECONDS:
                    yield from cached['rows']
                    continue
        except (OSError, ValueError, KeyError, TypeError):
            pass
        records = [(page, archive_row(endpoint, row))
                   for page, row in fetch_event_rows(api, endpoint, pages, game)]
        if records:
            write_json(cache_file, {'fetchedAt': time.time(), 'rows': records})
        yield from records


def player_fields(page, nickname, country):
    page = page_title(page)
    nickname = label(nickname) or page.replace('_', ' ')
    if page and nickname:
        return page, nickname, label(country) or None
    return None


def placement_players(row):
    roster = row.get('opponentplayers')
    if row.get('opponenttype') != 'team' or not isinstance(roster, dict):
        return
    for slot, name in roster.items():
        if PLAYER_SLOT.fullmatch(slot):
            player = player_fields(name, roster.get(slot + 'dn'), roster.get(slot + 'flag'))
            if player:
                yield player


def match_sides(row):
    opponents = row.get('match2opponents')
    if not (row.get('finished') == 1 and not row.get('walkover') and not row.get('resulttype')
            and isinstance(opponents, list) and len(opponents) == 2
            and all(isinstance(team, dict) and team.get('status') == 'S' for team in opponents)
            and str(row.get('winner')) in {'1', '2'}):
        return None
    return opponents


def match_players(side):
    for entry in side.get('match2players') or ():
        if isinstance(entry, dict):
            player = player_fields(entry.get('name'), entry.get('displayname'), entry.get('flag'))
            if player:
                yield player


class Players:
    def __init__(self):
        self.records = defaultdict(dict)

    def add(self, player, tournament, year, seen, team, match=None):
        page, nickname, country = player
        seasons = self.records[page]
        record = seasons.setdefault(year, {'tournaments': set(), 'series': set(), 'latest': None,
                                            'last_played': None, 'country': None})
        record['tournaments'].add(tournament)
        recent = (seen, bool(match), tournament, label(team), nickname)
        if record['latest'] is None or recent > record['latest']:
            record['latest'] = recent
        if country and (record['country'] is None or recent >= record['country'][0]):
            record['country'] = (recent, country)
        if match:
            record['series'].add(match)
            record['last_played'] = max(record['last_played'] or seen, seen)

    def export(self, profiles):
        output = []
        for page, seasons in self.records.items():
            profile = profiles.get(page, {})
            latest = max(record['latest'] for record in seasons.values())
            countries = [record['country'] for record in seasons.values() if record['country']]
            output.append({
                'nickname': label(profile.get('id')) or latest[-1],
                'country': label(profile.get('nationality')) or (max(countries)[1] if countries else None),
                'page': page if profile else None,
                'years': {
                    str(year): {
                        'team': record['latest'][3] or None,
                        'tournaments': len(record['tournaments']),
                        'series': len(record['series']),
                        'lastPlayed': record['last_played'].isoformat() if record['last_played'] else None,
                        'lastSeen': record['latest'][0].isoformat(),
                        'sourcePage': record['latest'][2],
                    }
                    for year, record in sorted(seasons.items())
                },
            })
        return sorted(output, key=lambda player: (player['nickname'].casefold(),
                                                   player['page'] or next(iter(player['years'].values()))['sourcePage']))


def profile_rows(api, players):
    titles = {title for title in players.records if not re.search(r'[\[\]{}|<>]', title)
              and not title.startswith(('!', '~'))}
    profiles = {}
    for conditions in page_batches(titles):
        for row in api.rows('player', conditions):
            page = page_title(row.get('pagename'))
            if page not in titles:
                raise FeedError('Unexpected profile in LiquipediaDB player results.')
            if row.get('namespace') == 0:
                profiles[page] = row
    return profiles


def build_snapshot(api, now, cache=None, game='cs2'):
    if game not in GAMES:
        raise FeedError(f'Unsupported game: {game}')
    cache = cache / game if cache is not None else None
    tournaments = tournament_pages(api, now.date(), game)
    print(f'Eligible {game} tournament pages: {len(tournaments)}', flush=True)
    players = Players()
    covered = set()
    for page, row in event_rows(api, 'placement', tournaments, now.date(), cache, game):
        end = tournaments[page]
        seen = min(day(row.get('date')) or end, end)
        for player in placement_players(row):
            players.add(player, page, end.year, seen, row.get('opponentname'))
            covered.add(page)
    print(f'Placement rosters: {len(covered)} pages; {len(players.records)} player records', flush=True)

    counted = set()
    series_with_rosters = set()
    for page, row in event_rows(api, 'match', tournaments, now.date(), cache, game):
        sides = match_sides(row)
        match = label(row.get('match2id'))
        seen = day(row.get('date'))
        if not sides or not match or not seen or seen >= now.date():
            continue
        counted.add(match)
        for side in sides:
            for player in match_players(side):
                players.add(player, page, tournaments[page].year, seen, side.get('name'), match)
                covered.add(page)
                series_with_rosters.add(match)
    if not players.records or not counted or not series_with_rosters:
        raise FeedError('LiquipediaDB returned no usable roster or completed-series data.')
    print(f'Completed series: {len(counted)}; with player entries: {len(series_with_rosters)}', flush=True)
    profiles = profile_rows(api, players)
    print(f'Linked profiles: {len(profiles)}; API requests: {api.requests}', flush=True)
    return {
        'version': 1,
        'game': game,
        'updatedAt': now.isoformat(timespec='seconds'),
        'source': SOURCE,
        'coverage': {
            'tournaments': len(tournaments),
            'tournamentsWithRosters': len(covered),
            'series': len(counted),
            'seriesWithRosters': len(series_with_rosters),
            'from': min(tournaments.values()).isoformat(),
            'to': max(tournaments.values()).isoformat(),
        },
        'players': players.export(profiles),
    }


def write_snapshot(path, snapshot):
    if path.exists():
        previous = json.loads(path.read_text(encoding='utf-8'))
        if previous.get('game') != snapshot.get('game'):
            raise FeedError('Refusing to overwrite a snapshot for a different game.')
        for key in ('tournaments', 'tournamentsWithRosters', 'series', 'seriesWithRosters'):
            if snapshot['coverage'][key] < previous['coverage'][key] * 0.9:
                raise FeedError(f'Coverage for {key} dropped by over 10 percent. Review before replacing the snapshot.')
        if len(snapshot['players']) < len(previous['players']) * 0.9:
            raise FeedError('Player coverage dropped by over 10 percent. Review before replacing the snapshot.')
    write_json(path, snapshot)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    file = tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False)
    temporary = Path(file.name)
    try:
        with file:
            json.dump(data, file, ensure_ascii=False, separators=(',', ':'))
            file.write('\n')
        temporary.chmod(0o644)
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game', choices=GAMES, default='cs2', help='Counter-Strike version (default: cs2).')
    parser.add_argument('output', type=Path)
    parser.add_argument('--cache', type=Path, help='Reuse cached archival rosters and matches.')
    args = parser.parse_args()
    token = os.environ.get('LIQUIPEDIA_DB_API_KEY', '').strip()
    if not token:
        parser.exit(1, 'Set LIQUIPEDIA_DB_API_KEY in the collector environment.\n')
    try:
        snapshot = build_snapshot(Liquipedia(token), datetime.now(timezone.utc), args.cache, args.game)
        write_snapshot(args.output, snapshot)
    except FeedError as error:
        parser.exit(1, f'{error}\n')
    print(f'Wrote {len(snapshot["players"])} players to {args.output}', flush=True)


if __name__ == '__main__':
    main()
