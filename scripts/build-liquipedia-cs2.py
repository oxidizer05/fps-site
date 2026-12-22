#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Build the FPS Girls tournament tables from the official LiquipediaDB API."""

import argparse
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import gzip
import hashlib
import json
from math import ceil, isfinite
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener


API = 'https://api.liquipedia.net/api/v3/'
PAGE_SIZE = 500
REQUEST_LIMIT = 45
RETRY_DELAYS = (15, 30, 60)
RETRY_WAIT_LIMIT = 180  # Across all pages, within the 10-minute job.
PAGE_QUERY_LIMIT = 4200
ARCHIVE_CACHE_SECONDS = 90 * 24 * 3600
ARCHIVE_CACHE_VERSION = 2
MAX_RECENT_TOURNAMENTS = 5
STANDARD_TIERS = ('S-Tier', 'A-Tier', 'B-Tier', 'C-Tier')
TIER_RANK = {tier: rank for rank, tier in enumerate((*STANDARD_TIERS, 'D-Tier'))}
PLACEMENT = re.compile(r'([1-9][0-9]{0,2})(?:[-–]([1-9][0-9]{0,2}))?')
SOURCE = {'name': 'Liquipedia and its contributors',
          'license': 'CC BY-SA 3.0',
          'licenseUrl': 'https://creativecommons.org/licenses/by-sa/3.0/'}
EXCLUDED_STATUS = {'cancelled', 'canceled', 'postponed', 'upcoming', 'ongoing'}
PLAYER_SLOT = re.compile(r'p[1-9][0-9]*')
UNRESOLVED = {'tbd', 'tba', 'bye', 'unknown', 'n/a', '-', '?'}


@dataclass(frozen=True)
class Game:
    slug: str
    wiki: str
    api_game: str
    title: str
    first_day: date
    source_page: str
    tournament_query: str


@dataclass(frozen=True)
class Tournament:
    name: str
    date: date
    tier: str | None


@dataclass(frozen=True)
class ArchiveEvent:
    name: str
    start: str
    end: str
    platform: str
    region: str


GAMES = {
    'cs2': Game('cs2', 'counterstrike', 'cs2', 'CS2', date(2023, 9, 27),
                'Female_Tournaments', '[[game::cs2]] AND [[extradata_restriction_female::1]]'),
    'csgo': Game('csgo', 'counterstrike', 'csgo', 'CS:GO', date(2012, 1, 1),
                 'Female_Tournaments', '[[game::csgo]] AND [[extradata_restriction_female::1]]'),
    'valorant': Game('valorant', 'valorant', 'val', 'VALORANT', date(2025, 1, 1),
                     'Game_Changers_Tournaments', '[[extradata_gamechangers::true]]'),
    'apex': Game('apex', 'apexlegends', 'apexlegends', 'Apex Legends', date(2025, 1, 1),
                 'Celestial_Cup', ''),
    'r6': Game('r6', 'rainbowsix', 'siege', 'Rainbow Six Siege', date(2018, 1, 1),
               'User:R6Female/R6Female', ''),
    'tarkov': Game('tarkov', 'tarkovarena', 'Escape from Tarkov: Arena', 'Tarkov Arena',
                   date(2023, 12, 1), 'Portal:Tournaments', '[[game::Escape from Tarkov: Arena]]'),
}
ROSTER_GAMES = {'r6', 'tarkov'}
# Discover new editions within reviewed circuits. Never admit the entire
# prefix (e.g. Circuito Feminino also has a men's Showmatch subpage).
R6_CIRCUITS = {
    'Circuito_Feminino': r'20\d\d(?:/(?:Stage_\d+|Geek_and_Game_Rio_Festival|Game_XP|Greenk|Brava_Cup))?'
                         r'(?:/(?:Open_Qualifier|Qualifier|Girls_On_Six))?',
    "XP_Women's_League": r'Season_\d+(?:/Finals)?',
    "Cyberathlete_Championship_Series/Women's_League": r'20\d\d/(?:North_America|Europe)(?:/Qualifier_\d+)?',
    'Rally_Point': r'(?:Rally_Cup/\d+|Finals)',
    'Copa_Girls_On_Six': r'Season_[12]',
    'Project_Eris': r'Season_1',
    # /Qualifiers repeats the four qualifier rosters in a single summary.
    'Project_Athena': r'Season_1(?:/Qualifier_[1-4]|/Second_Division)?',
}
# Only the six women's competitions from the organizer's history are in
# scope. Both spellings of the archive path are intentional. Mix tournaments
# and the Girls vs Boys showmatch have no verified per-player selection.
R6F_ARCHIVE = {
    'User:R6Female/R6Female_Tournamets/R6F_First_Female_Tournament_PC_EU_Online':
        ArchiveEvent('R6F First Female Tournament', '2019-12-14', '2019-12-15', 'PC', 'EU'),
    'User:R6Female/R6Female_Tournamets/R6F_Second_Female_Tournament_PC_EU_Online':
        ArchiveEvent('R6F Second Female Tournament', '2020-03-21', '2020-03-22', 'PC', 'EU'),
    'User:R6Female/R6Female_Tournamets/R6F_Third_Female_Tournament_Summer_Reimei_2020_PC_RU_Online':
        ArchiveEvent('R6F Third Female Tournament · Summer Reimei', '2020-07-18', '2020-07-19', 'PC', 'CIS'),
    'User:R6Female/R6Female_Tournamets/R6F_Fourth_Female_Tournament_Spring_2021_PC_RU_Online':
        ArchiveEvent('R6F Fourth Female Tournament · Spring', '2021-03-20', '2021-04-03', 'PC', 'CIS'),
    'User:R6Female/R6Female_Tournaments/R6F_Five_Female_Tournament_Winter_2021_PC_EU_Online':
        ArchiveEvent('R6F Five Female Tournament · Winter', '2021-12-04', '2021-12-05', 'PC', 'EU'),
    'User:R6Female/R6Female_Tournamets/R6F_First_Female_Tournament_PS4_RU_Online':
        ArchiveEvent('R6F First Female Tournament', '2020-05-23', '2020-05-24', 'PS4', 'RU'),
}
# Reference links only. These must never enter the roster queries.
R6F_REFERENCES = {
    'User:R6Female/R6Female_Tournamets/R6F_First_Mix_Tournament_PC_EU_Online':
        ArchiveEvent('R6F First Mix Tournament', '2019-05-11', '2019-05-12', 'PC', 'EU'),
    'User:R6Female/R6Female_Tournamets/R6F_Second_Mix_Tournament_PC_EU_Online':
        ArchiveEvent('R6F Second Mix Tournament', '2019-08-24', '2019-09-21', 'PC', 'EU'),
    'User:R6Female/R6Female_Tournamets/R6F_Mix_Tournament_PS4_RU_Online':
        ArchiveEvent('R6F Mix Tournament', '2019-10-26', '2019-11-03', 'PS4', 'RU'),
    'User:R6Female/R6Female_Tournamets/R6F_Girls_vs_Boys_ShowMatch_PS4_RU_Online':
        ArchiveEvent('R6F Girls vs Boys ShowMatch', '2020-06-06', '2020-06-06', 'PS4', 'RU'),
    'User:R6Female/R6Female_Tournamets/R6F_Event_Mix_Team_PS4_RU_Online':
        ArchiveEvent('R6F Event Mix Team', '2020-08-29', '2020-08-29', 'PS4', 'RU'),
}
# Open events require a reviewed Liquipedia identifier. Evidence and
# instructions for extending these lists are in LIQUIPEDIA.md.
R6_OPEN = {
    'Challenger_League/Season_7/North_America': {'Goddess'},
    'Pro_League/Season_8/North_America': {'Goddess'},
    'DreamHack/2018/Montreal': {'Goddess'},
    'Pro_League/Season_9/Asia_Pacific/Australia_and_New_Zealand': {'Loona'},
    'Pro_League/Season_10/Asia_Pacific/Australia_and_New_Zealand': {'Loona'},
    'North_American_League/2022/Stage_1': {'Marmalade'},
    'North_American_League/2022/Stage_2': {'Marmalade'},
    'North_America_League/Challenger_Series/2026/North_America/Open_Qualifier_3': {'Marmalade'},
    'PlayVS_College_League/2026/Spring/Premier': {'Marmalade'},
    'NECC/2026/Nationals': {'Marmalade'},
}
TARKOV_PLAYERS = {
    'BailiBytes', 'BlitzerGirl', 'BlueberryGabi', 'Endra', 'Gingy', 'Jvuggy',
    'KatGunn', 'MzDunk', 'NotoriousPDX', 'Prepy', 'SchmoopNugget', 'TayZ',
}


def r6_womens_event(title):
    return title in R6F_ARCHIVE or any(re.fullmatch(re.escape(prefix) + '/' + pattern, title)
                                       for prefix, pattern in R6_CIRCUITS.items())


def r6_platform(page):
    return R6F_ARCHIVE[page].platform if page in R6F_ARCHIVE else 'PC'


def correct_namespace(game, page, row):
    expected = 2 if game.slug == 'r6' and page in R6F_ARCHIVE else 0
    return row.get('namespace') == expected


def include_player(game, page, player_id):
    if game.slug == 'tarkov':
        return player_id in TARKOV_PLAYERS
    if game.slug == 'r6':
        return player_id in R6_OPEN.get(page, ()) or r6_womens_event(page)
    return True


def matches_game(game, value):
    return value == game.api_game or (game.slug == 'r6' and value == 'siegex')


VCT_GAME_CHANGERS = re.compile(r'^VCT/20\d{2}/Game_Changers(?:_|/|$)')
# Use verified women's events. The Celestial Cup name also covers open events.
APEX_EVENT_PAGES = (
    'Celestial_Cup/2026/Week_1',
    'Celestial_Cup/2026/Week_2',
    'Celestial_Cup/2026/Week_3',
    'Celestial_Cup/2026/Week_4',
    'Celestial_Cup/2026/Last_Chance_Qualifier',
    'Celestial_Cup/2026/Finals',
    'Celestial_Cup/Split_4/Sol_League/Finals',
    "Queen's_Cup/Season_5/Finals",
)


class FeedError(Exception):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def retry_delay(header, fallback):
    """Retry-After can be a delay in seconds or a UTC HTTP date."""
    value = (header or '').strip()
    if not value:
        return fallback
    try:
        if re.fullmatch(r'[0-9]+', value):
            return max(1, int(value))
        when = parsedate_to_datetime(value)
        if when.tzinfo is None:
            when = when.replace(tzinfo=timezone.utc)
        return max(1, ceil(when.timestamp() - time.time()))
    except (ValueError, TypeError, OverflowError, OSError):
        return fallback


class Liquipedia:
    def __init__(self, api_key, game=GAMES['cs2']):
        self.game = game
        self.http = build_opener(NoRedirect())
        self.headers = {
            'Authorization': 'Apikey ' + api_key,
            'Accept': 'application/json',
            'Accept-Encoding': 'gzip',
            'User-Agent': 'FPSGirlsTournamentScene/1.0 (https://fpsgirls.com)',
        }
        self.requests = 0
        self.retry_wait = 0

    def fetch_page(self, endpoint, url):
        if self.requests >= REQUEST_LIMIT:
            raise FeedError(f'Reached the per-run limit of {REQUEST_LIMIT} LiquipediaDB requests.')
        if self.requests:
            time.sleep(0.3)
        for attempt in range(len(RETRY_DELAYS) + 1):
            self.requests += 1
            try:
                with self.http.open(Request(url, headers=self.headers), timeout=35) as response:
                    body = response.read()
                    if response.headers.get('Content-Encoding') == 'gzip':
                        body = gzip.decompress(body)
                    return json.loads(body)
            except HTTPError as error:
                error.close()
                message = f'LiquipediaDB {endpoint} returned HTTP {error.code}.'
                if error.code != 429 or attempt == len(RETRY_DELAYS) or self.requests >= REQUEST_LIMIT:
                    raise FeedError(message) from None
                delay = retry_delay((error.headers or {}).get('Retry-After'), RETRY_DELAYS[attempt])
                if self.retry_wait + delay > RETRY_WAIT_LIMIT:
                    raise FeedError(f'{message} Retry-After exceeds the remaining wait budget.') from None
                self.retry_wait += delay
                print(f'{message} Retrying the same page in {delay}s ({attempt + 1}/{len(RETRY_DELAYS)}).',
                      flush=True)
                time.sleep(delay)
            except (URLError, TimeoutError, OSError, ValueError):
                raise FeedError(f'Could not read the LiquipediaDB {endpoint} response.') from None

    def rows(self, endpoint, conditions):
        seen = set()
        for offset in range(0, REQUEST_LIMIT * PAGE_SIZE, PAGE_SIZE):
            params = urlencode({'wiki': self.game.wiki, 'conditions': conditions, 'limit': PAGE_SIZE,
                                'offset': offset, 'order': 'objectname asc'})
            payload = self.fetch_page(endpoint, API + endpoint + '?' + params)
            rows = payload.get('result') if isinstance(payload, dict) else None
            if not isinstance(rows, list) or len(rows) > PAGE_SIZE or payload.get('error'):
                raise FeedError(f'Unexpected LiquipediaDB {endpoint} result.')
            for row in rows:
                key = row.get('objectname') if isinstance(row, dict) else None
                if not key or row.get('wiki') != self.game.wiki or key in seen:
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


def tournament_pages(api, today):
    game = api.game
    tournaments = {}
    excluded = set()
    for row in api.rows('tournament', tournament_query(game, today)):
        title = page_title(row.get('pagename'))
        if not correct_namespace(game, title, row):
            continue
        if row.get('status') in EXCLUDED_STATUS:
            excluded.add(title)
            continue
        in_scope = in_tournament_scope(game, row, title)
        if game.slug == 'r6' and not in_scope:
            continue
        if not matches_game(game, row.get('game')) or not in_scope:
            raise FeedError('The tournament response includes records outside the requested scope.')
        end = day(row.get('enddate')) or day(row.get('sortdate'))
        if title and end and game.first_day <= end < today:
            event = Tournament(label(row.get('name')) or title.replace('_', ' '), end, tournament_tier(row, game))
            previous = tournaments.get(title)
            if previous is None or (event.date, event.tier is not None, event.name, event.tier or '') > (
                previous.date, previous.tier is not None, previous.name, previous.tier or ''
            ):
                tournaments[title] = event
    if not tournaments:
        raise FeedError(f'LiquipediaDB returned no eligible {game.title} tournaments.')
    if game.slug == 'r6':
        # User pages may have no tournament infobox in LPDB. Use only dates
        # from the organizer's archive and require LPDB evidence for rosters.
        for page, item in R6F_ARCHIVE.items():
            if page not in excluded and date.fromisoformat(item.end) < today:
                tournaments.setdefault(page, Tournament(item.name, date.fromisoformat(item.end), None))
    return tournaments


def tournament_tier(row, game):
    # Both game wikis map the same numeric identifiers to S–C tiers.
    # Qualifier and Weekly are separate event types, not tier values.
    value = str(row.get('liquipediatier', '')).strip()
    if game.slug in ('apex', 'tarkov', 'r6') and value in ('5', 'D-Tier'):
        return 'D-Tier'
    if value in ('1', '2', '3', '4'):
        return STANDARD_TIERS[int(value) - 1]
    return value if value in STANDARD_TIERS else None


def tournament_query(game, today):
    if game.slug in ('cs2', 'csgo', 'tarkov'):
        return game.tournament_query
    if game.slug == 'r6':
        ranges = [f'([[pagename::>{prefix}]] AND [[pagename::<{prefix}z]])' for prefix in R6_CIRCUITS]
        return ' OR '.join(ranges + [page_filter(page) for page in (*R6_OPEN, *R6F_ARCHIVE)])
    if game.slug == 'apex':
        return ' OR '.join(page_filter(page) for page in APEX_EVENT_PAGES)

    # A few official VCT pages are missing the Game Changers flag. Include the
    # canonical title ranges and validate the literal prefix on received rows.
    flags_and_titles = [game.tournament_query]
    for year in range(game.first_day.year, today.year + 1):
        path = f'VCT/{year}/Game_Change'
        flags_and_titles.append(f'([[pagename::>{path}rs]] AND [[pagename::<{path}s]])')
    selection = ' OR '.join(flags_and_titles)
    previous_day = game.first_day - timedelta(days=1)
    return (f'[[game::{game.api_game}]] AND [[enddate::>{previous_day}]] AND [[enddate::<{today}]]'
            f' AND ({selection})')


def in_tournament_scope(game, row, title):
    if game.slug == 'tarkov':
        return bool(title)
    if game.slug == 'r6':
        return title in R6_OPEN or r6_womens_event(title)
    if game.slug == 'apex':
        return title in APEX_EVENT_PAGES
    details = row.get('extradata') or {}
    if game.slug in ('cs2', 'csgo'):
        return details.get('restriction_female') == 1
    return details.get('gamechangers') == 'true' or bool(VCT_GAME_CHANGERS.match(title))


def fetch_event_rows(api, endpoint, tournaments):
    for conditions in page_batches(tournaments):
        for row in api.rows(endpoint, conditions):
            page = page_title(row.get('pagename'))
            if page not in tournaments:
                raise FeedError(f'Unexpected tournament page in LiquipediaDB {endpoint}.')
            if correct_namespace(api.game, page, row) and (matches_game(api.game, row.get('game')) or row.get('game') == ''):
                yield page, row


def archive_row(endpoint, row, game):
    if endpoint == 'placement':
        fields = ('date', 'opponentname', 'opponenttemplate', 'opponenttype',
                  'opponentplayers', 'placement', 'mode')
        record = {key: row.get(key) for key in fields}
        roster = record['opponentplayers']
        if isinstance(roster, dict):
            record['opponentplayers'] = {key: value for key, value in roster.items()
                                         if re.fullmatch(r'p[1-9][0-9]*(?:dn|flag)?', key)}
        return record
    fields = ('date', 'finished', 'walkover', 'resulttype', 'winner', 'match2id')
    record = {key: row.get(key) for key in fields}
    if game.slug == 'apex':
        return {**record, 'match2opponents': row.get('match2opponents'), 'match2games': row.get('match2games')}
    sides = match_sides(row)
    if sides:
        record['match2opponents'] = [
            {'status': side['status'], 'name': side.get('name'), 'template': side.get('template'),
             'match2players': [dict(zip(('name', 'displayname', 'flag'), player))
                               for player in match_players(side)]}
            for side in sides
        ]
    return record


def event_rows(api, endpoint, tournaments, today, cache):
    # These wikis fit in a few requests across all seasons. Fetch them
    # together so roster corrections also reach old editions each week.
    if api.game.slug in ROSTER_GAMES:
        yield from fetch_event_rows(api, endpoint, tournaments)
        return
    groups = defaultdict(dict)
    for page, event in tournaments.items():
        groups[event.date.year][page] = event
    for year, pages in sorted(groups.items()):
        if cache is None or year >= today.year:
            yield from fetch_event_rows(api, endpoint, pages)
            continue
        fingerprint = hashlib.sha256('\n'.join(sorted(pages)).encode()).hexdigest()[:16]
        cache_file = cache / f'v{ARCHIVE_CACHE_VERSION}-{endpoint}-{year}-{fingerprint}.json'
        try:
            if time.time() - cache_file.stat().st_mtime < ARCHIVE_CACHE_SECONDS:
                cached = json.loads(cache_file.read_text(encoding='utf-8'))
                if isinstance(cached, dict) and time.time() - cached['fetchedAt'] < ARCHIVE_CACHE_SECONDS:
                    yield from cached['rows']
                    continue
        except (OSError, ValueError, KeyError, TypeError):
            pass
        records = [(page, archive_row(endpoint, row, api.game))
                   for page, row in fetch_event_rows(api, endpoint, pages)]
        if records:
            write_json(cache_file, {'fetchedAt': time.time(), 'rows': records})
        yield from records


def player_fields(page, nickname, country):
    page = page_title(page)
    nickname = label(nickname) or page.replace('_', ' ')
    if page and nickname:
        return page, nickname, label(country) or None
    return None


def placement_players(row, *, include_duos=False):
    roster = row.get('opponentplayers')
    types = ('team', 'duo') if include_duos else ('team',)
    if row.get('opponenttype') not in types or not isinstance(roster, dict):
        return
    for slot, name in roster.items():
        if PLAYER_SLOT.fullmatch(slot):
            player = player_fields(name, roster.get(slot + 'dn'), roster.get(slot + 'flag'))
            if player:
                yield player


def team_prize(row):
    amount = row.get('prizemoney')
    if type(amount) in (int, float) and isfinite(amount) and amount > 0:
        return round(amount, 2) or None
    return None


def listed_substitute(row, player):
    roster = row['opponentplayers']
    return any(page_title(name) == player and PLAYER_SLOT.fullmatch(slot) and
               label(roster.get(slot + 'role1')).casefold() in {'sub', 'substitute', 'reserve', 'stand-in'}
               for slot, name in roster.items())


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


def apex_lobby_sides(row):
    opponents = row.get('match2opponents')
    if (row.get('finished') != 1 or row.get('walkover') or row.get('resulttype')
            or not isinstance(opponents, list)):
        return []
    # A battle royale lobby has more than two opponents. Keep explicit final
    # placements and ignore forfeits, disqualifications and unnamed slots.
    placed = []
    for index, side in enumerate(opponents, start=1):
        if not isinstance(side, dict) or not label(side.get('name')):
            continue
        rank = str(side.get('placement') or '')
        if re.fullmatch(r'[1-9][0-9]{0,2}', rank) and side.get('status') in ('S', '', None):
            placed.append((str(side.get('match2opponentid') or index), side, int(rank)))
    return placed if len(placed) >= 3 else []


def apex_rounds(row):
    match = label(row.get('match2id'))
    for index, game in enumerate(row.get('match2games') or (), start=1):
        if not isinstance(game, dict) or game.get('walkover') or game.get('resulttype'):
            continue
        opponents = game.get('opponents') or []
        if sum(isinstance(side, dict) and re.fullmatch(r'[1-9][0-9]{0,2}', str(side.get('placement') or ''))
               is not None and side.get('status') in ('S', '', None) for side in opponents) < 3:
            continue
        yield (match, str(game.get('match2gameid') or index)), game


def apex_games_by_slot(rounds):
    # A final lobby roster alone supplies no evidence about individual games.
    games_by_slot = defaultdict(set)
    for game_id, game in rounds:
        participants = game.get('participants')
        if not isinstance(participants, dict):
            continue
        for slot, evidence in participants.items():
            if re.fullmatch(r'[1-9][0-9]*_[1-9][0-9]*', slot) and isinstance(evidence, dict):
                games_by_slot[slot].add(game_id)
    return games_by_slot

def record_apex_lobby(row, tournament_page, tournament, now, players, event_rounds):
    match = label(row.get('match2id'))
    seen = day(row.get('date'))
    sides = apex_lobby_sides(row)
    if not match or not seen or seen >= now.date() or not sides:
        return None, False
    rounds = list(apex_rounds(row))
    event_rounds.update(game_id for game_id, _ in rounds)
    games_by_slot = apex_games_by_slot(rounds)
    with_roster = False
    for side_id, side, place in sides:
        for player_index, entry in enumerate(side.get('match2players') or (), start=1):
            if not isinstance(entry, dict):
                continue
            player = player_fields(entry.get('name'), entry.get('displayname'), entry.get('flag'))
            if not player:
                continue
            year = tournament.date.year
            players.add(player, tournament_page, year, seen, side['name'], match, template=side.get('template'))
            slot = f"{side_id}_{entry.get('match2playerid') or player_index}"
            players.record_apex(player[0], year, tournament_page, seen, place, games_by_slot.get(slot, ()))
            with_roster = True
    return match, with_roster

def placement_value(row):
    if label(row.get('mode')).casefold().startswith('award'):
        return None
    found = PLACEMENT.fullmatch(label(row.get('placement')))
    if not found:
        return None
    first, last = found.groups()
    if last and int(last) <= int(first):
        return None
    return f'{first}-{last}' if last else first


def team_key(name, template):
    return (' '.join(label(template).replace('_', ' ').casefold().split()),
            ' '.join(label(name).replace('_', ' ').casefold().split()))


def same_team(first, second):
    if first[0] and second[0]:
        return first[0] == second[0]
    return bool(first[1]) and first[1] == second[1]


def r6_scope(page):
    if page.startswith('Cyberathlete_Championship_Series/'):
        return 'CCS-Europe' if '/Europe' in page else 'CCS-NA'
    return page.split('/')[0]


def r6_name_conflicts(placements):
    """Some unlinked names occur on opposing teams or in unrelated circuits."""
    teams = defaultdict(set)
    flags = defaultdict(set)
    circuits = defaultdict(set)
    for page, row in placements:
        template, name = team_key(row.get('opponentname'), row.get('opponenttemplate'))
        for player_id, _, flag in placement_players(row):
            if page in R6_OPEN and player_id not in R6_OPEN[page]:
                continue
            if template or name:
                teams[page, player_id].add(template or name)
            if flag:
                flags[player_id].add(flag)
                circuits[player_id].add(r6_scope(page))
    split_teams = {key for key, names in teams.items() if len(names) > 1}
    split_circuits = {key for key, values in flags.items() if len(values) > 1 and len(circuits[key]) > 1}
    return split_teams, split_circuits


def confirmed_opponents(sides):
    first, second = (team_key(side.get('name'), side.get('template')) for side in sides)
    # Compare the structured team templates if both are supplied; otherwise
    # require two different named sides to associate the result with a player.
    if first[0] and second[0]:
        return first[0] != second[0]
    return bool(first[1] and second[1] and first[1] != second[1])


def best_result_key(result, tournaments):
    page = result['page']
    tournament = tournaments[page]
    first, _, last = result['place'].partition('-')
    return (int(first), int(last or first), TIER_RANK.get(tournament.tier, len(TIER_RANK)),
            -tournament.date.toordinal(), page)


class Players:
    def __init__(self, roster_history=False, conflicts=None):
        self.roster_history = roster_history
        self.aliases = defaultdict(dict) if conflicts is not None else None
        self.split_teams, self.split_circuits = conflicts or (set(), set())
        self.records = defaultdict(dict)
        self.outcomes = defaultdict(dict)

    def add(self, player, tournament, year, seen, team, match=None, *, template=None, place=None, won=None,
            prize=None, substitute=False):
        page, nickname, country = player
        identity = team_key(team, template)
        if (tournament, page) in self.split_teams:
            page = (page, tournament, identity[0] or identity[1])
        elif page in self.split_circuits:
            page = (page, r6_scope(tournament))
        if tournament in R6F_ARCHIVE and r6_platform(tournament) == 'PS4':
            page = ('PS4', page)
        if self.aliases is not None:
            self.aliases[page].setdefault(nickname.casefold(), nickname)
        seasons = self.records[page]
        record = seasons.setdefault(year, {'tournaments': {}, 'series': set(), 'latest': None,
                                            'last_played': None, 'country': None})
        team = label(team)
        recent = (seen, bool(match), tournament, team, nickname)
        entry = record['tournaments'].setdefault(tournament, {'latest': (recent, identity), 'placements': set()})
        entry['latest'] = max(entry['latest'], (recent, identity))
        if place and any(identity):
            entry['placements'].add((identity, place, prize))
        if self.roster_history:
            if substitute:
                entry.setdefault('substitutes', set()).add(identity)
            if match:
                entry.setdefault('listings', set()).add(match)
        if record['latest'] is None or recent > record['latest']:
            record['latest'] = recent
        if country and (record['country'] is None or recent >= record['country'][0]):
            record['country'] = (recent, country)
        if match:
            record['series'].add(match)
            record['last_played'] = max(record['last_played'] or seen, seen)
            if won is not None:
                self.record_outcome(page, match, year, seen, won)

    def record_apex(self, page, year, tournament, seen, place, games):
        stats = self.records[page][year]
        current = stats.get('best_lobby')
        # Better place first, then the latest date and stable tournament path.
        result = (place, -seen.toordinal(), tournament)
        stats['best_lobby'] = min(current, result) if current else result
        if games:
            stats.setdefault('apex_games', set()).update(games)

    def record_outcome(self, page, match, year, seen, won):
        # An identical LPDB match can be listed by several tournament pages.
        # Prefer the season matching the match date; contradictory sides do
        # not produce a confirmed result for this player.
        season = (abs(seen.year - year), year)
        earlier = self.outcomes[page].get(match)
        if earlier is not None:
            old_season, old_result = earlier
            season = min(season, old_season)
            if old_result != won:
                won = None
        self.outcomes[page][match] = (season, won)

    def season_stats(self, record, tournaments, wins, losses):
        events = []
        for page, entry in record['tournaments'].items():
            latest, team = entry['latest']
            results = [(place, prize) for identity, place, prize in entry['placements'] if same_team(team, identity)]
            places = {place for place, _ in results}
            event = {'page': page, 'team': latest[3] or None,
                     'place': next(iter(places)) if len(places) == 1 else None}
            if self.roster_history:
                event['seriesListed'] = len(entry.get('listings', ()))
                if any(same_team(team, identity) for identity in entry.get('substitutes', ())):
                    event['substitute'] = True
                prizes = {prize for _, prize in results if prize}
                if event['place'] and len(prizes) == 1:
                    event['teamPrizeUsd'] = next(iter(prizes))
            events.append(event)
        best = min((event for event in events if event['place']),
                   key=lambda event: best_result_key(event, tournaments), default=None)
        events.sort(key=lambda event: (-tournaments[event['page']].date.toordinal(), event['page']))
        result = {
            'team': record['latest'][3] or None,
            'tournaments': len(events),
            'series': len(record['series']),
            'lastPlayed': record['last_played'].isoformat() if record['last_played'] else None,
            'lastSeen': record['latest'][0].isoformat(),
            'sourcePage': record['latest'][2],
            'bestResult': {'page': best['page'], 'place': best['place']} if best else None,
            'recentTournaments': events if self.roster_history else events[:MAX_RECENT_TOURNAMENTS],
            'wins': wins,
            'losses': losses,
        }
        if lobby := record.get('best_lobby'):
            result['bestLobbyResult'] = {'place': str(lobby[0]), 'page': lobby[2]}
        if games := record.get('apex_games'):
            result['games'] = len(games)
        return result

    def export(self, profiles, tournaments):
        output = []
        for page, seasons in self.records.items():
            profile = profiles.get(page, {})
            latest = max(record['latest'] for record in seasons.values())
            countries = [record['country'] for record in seasons.values() if record['country']]
            wins = defaultdict(int)
            losses = defaultdict(int)
            for (_, year), won in self.outcomes.get(page, {}).values():
                if won is True:
                    wins[year] += 1
                elif won is False:
                    losses[year] += 1
            nickname = label(profile.get('id')) or latest[-1]
            aliases = []
            if self.aliases is not None:
                aliases = sorted(name for key, name in self.aliases[page].items() if key != nickname.casefold())
            output.append({
                'nickname': nickname,
                **({'aliases': aliases} if aliases else {}),
                'country': label(profile.get('nationality')) or (max(countries)[1] if countries else None),
                'page': page if profile else None,
                'years': {
                    str(year): self.season_stats(record, tournaments, wins[year], losses[year])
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


def event_metadata(game, page, event, covered):
    info = {'name': event.name, 'date': event.date.isoformat(), 'tier': event.tier}
    if game.slug == 'r6':
        info.update(open=page in R6_OPEN, platform=r6_platform(page), hasRoster=page in covered)
        if page in R6F_ARCHIVE:
            item = R6F_ARCHIVE[page]
            info.update(start=item.start, region=item.region, organizer='R6 Female')
    return info


def r6_references(today):
    return {page: {'name': item.name, 'date': item.end, 'start': item.start, 'platform': item.platform,
                   'region': item.region, 'organizer': 'R6 Female', 'hasRoster': False,
                   'kind': 'showmatch' if 'ShowMatch' in page else 'mixed'}
            for page, item in R6F_REFERENCES.items() if date.fromisoformat(item.end) < today}


def build_snapshot(api, now, cache=None):
    tournaments = tournament_pages(api, now.date())
    print(f'Eligible {api.game.title} tournament pages: {len(tournaments)}', flush=True)
    roster_history = api.game.slug in ROSTER_GAMES
    placements = event_rows(api, 'placement', tournaments, now.date(), cache)
    conflicts = None
    if api.game.slug == 'r6':
        placements = list(placements)
        conflicts = r6_name_conflicts(placements)
    players = Players(roster_history, conflicts)
    covered = set()
    for page, row in placements:
        end = tournaments[page].date
        seen = min(day(row.get('date')) or end, end)
        place = placement_value(row)
        for player in placement_players(row, include_duos=api.game.slug == 'tarkov'):
            if not include_player(api.game, page, player[0]):
                continue
            players.add(player, page, end.year, seen, row.get('opponentname'),
                        template=row.get('opponenttemplate'), place=place,
                        prize=team_prize(row) if roster_history else None,
                        substitute=roster_history and listed_substitute(row, player[0]))
            covered.add(page)
    print(f'Placement rosters: {len(covered)} pages; {len(players.records)} player records', flush=True)

    counted = set()
    series_with_rosters = set()
    apex_event_rounds = defaultdict(set)
    for page, row in event_rows(api, 'match', tournaments, now.date(), cache):
        if api.game.slug == 'apex':
            lobby, with_roster = record_apex_lobby(
                row, page, tournaments[page], now, players, apex_event_rounds[page],
            )
            if lobby:
                counted.add(lobby)
                if with_roster:
                    covered.add(page)
                    series_with_rosters.add(lobby)
            continue
        sides = match_sides(row)
        match = label(row.get('match2id'))
        seen = day(row.get('date'))
        if not sides or not match or not seen or seen >= now.date():
            continue
        counted.add(match)
        verified_sides = confirmed_opponents(sides)
        for index, side in enumerate(sides, start=1):
            won = str(index) == str(row['winner']) if verified_sides else None
            for player in match_players(side):
                if not include_player(api.game, page, player[0]):
                    continue
                players.add(player, page, tournaments[page].date.year, seen, side.get('name'), match,
                            template=side.get('template'), won=won)
                covered.add(page)
                series_with_rosters.add(match)
    if not players.records or not counted or not series_with_rosters:
        raise FeedError('LiquipediaDB returned no usable roster or completed-series data.')
    unit = 'lobbies' if api.game.slug == 'apex' else 'series'
    print(f'Completed {unit}: {len(counted)}; with player entries: {len(series_with_rosters)}', flush=True)
    # The broader Game Changers roster needs the request budget for placements
    # and series. Its player rows already carry a verified source tournament.
    profiles = profile_rows(api, players) if api.game.slug in ('cs2', 'csgo', 'tarkov') else {}
    print(f'Linked profiles: {len(profiles)}; API requests: {api.requests}', flush=True)
    return {
        'version': 1,
        'game': api.game.slug,
        'updatedAt': now.isoformat(timespec='seconds'),
        'source': {**SOURCE, 'url': f'https://liquipedia.net/{api.game.wiki}/{api.game.source_page}'},
        'coverage': {
            'tournaments': len(tournaments),
            'tournamentsWithRosters': len(covered),
            'series': len(counted),
            'seriesWithRosters': len(series_with_rosters),
            'from': min(event.date for event in tournaments.values()).isoformat(),
            'to': max(event.date for event in tournaments.values()).isoformat(),
            **({'games': len(set().union(*apex_event_rounds.values()))} if api.game.slug == 'apex' else {}),
        },
        'events': {page: event_metadata(api.game, page, event, covered)
                   for page, event in sorted(tournaments.items()) if api.game.slug != 'tarkov' or page in covered},
        **({'archiveReferences': r6_references(now.date())} if api.game.slug == 'r6' else {}),
        'players': players.export(profiles, tournaments),
    }


def write_snapshot(path, snapshot):
    if path.exists():
        previous = json.loads(path.read_text(encoding='utf-8'))
        if previous['game'] != snapshot['game']:
            raise FeedError('The output already contains a snapshot for a different game.')
        coverage_metrics = ['tournaments', 'tournamentsWithRosters', 'series', 'seriesWithRosters']
        if 'games' in previous['coverage']:
            coverage_metrics.append('games')
        for key in coverage_metrics:
            if snapshot['coverage'].get(key, 0) < previous['coverage'][key] * 0.9:
                raise FeedError(f'Coverage for {key} dropped by over 10 percent. Review before replacing the snapshot.')
        if len(snapshot['players']) < len(previous['players']) * 0.9:
            raise FeedError('Player coverage dropped by over 10 percent. Review before replacing the snapshot.')
    write_json(path, snapshot)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    file = tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', newline='\n', dir=path.parent, delete=False)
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
    parser.add_argument('output', type=Path)
    parser.add_argument('--game', choices=GAMES, default='cs2', help='Esports discipline to collect.')
    parser.add_argument('--cache', type=Path, help='Reuse cached archival rosters and matches.')
    args = parser.parse_args()
    token = os.environ.get('LIQUIPEDIA_DB_API_KEY', '').strip()
    if not token:
        parser.exit(1, 'Set LIQUIPEDIA_DB_API_KEY in the collector environment.\n')
    try:
        game = GAMES[args.game]
        cache = args.cache / game.slug if args.cache and game.slug != 'cs2' else args.cache
        snapshot = build_snapshot(Liquipedia(token, game), datetime.now(timezone.utc), cache)
        write_snapshot(args.output, snapshot)
    except FeedError as error:
        if os.environ.get('GITHUB_ACTIONS') == 'true':
            detail = str(error).replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')
            parser.exit(1, f'::error title=Liquipedia {game.title} refresh failed::{detail} Snapshot unchanged.\n')
        parser.exit(1, f'{error}\n')
    print(f'Wrote {len(snapshot["players"])} players to {args.output}', flush=True)


if __name__ == '__main__':
    main()
