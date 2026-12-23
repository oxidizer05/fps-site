"""Refresh a reviewed sample of public Twitch channel stats, without accounts or API keys."""
import json
from datetime import date, datetime, timezone
from html import unescape
from pathlib import Path
import re
import time
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
GAMES = {"32399": "cs2", "460630": "r6", "516575": "valorant", "511224": "apex", "380978759": "tarkov"}
SOURCE = "https://www.streamablecharts.com/channels/twitch/"
LOGIN = re.compile("[a-z0-9_]{1,25}")


class UnavailableProfile(ValueError):
    """An old Twitch login may no longer have a matching statistics page."""


def visible(markup):
    return " ".join(unescape(re.sub("<[^>]+>", " ", markup)).split())


def parse_channel(login, page):
    markup = re.sub(r"(?is)<(script|style)\b.*?</\1>", "", page)
    text = visible(markup)
    profile = re.search(r"\b(\w+) / Twitch stats past 30 days ([\w-]+)(?: partner| affiliate)? twitch\.tv/(\w+)\b", text)
    if not profile or profile[3].lower() != login:
        raise UnavailableProfile("profile unavailable or login mismatch")
    if "Popular games last 30 days No category data" in text:
        return []
    block = re.search(r"(?s)Popular games\s*<span\b[^>]*>last 30 days</span>.*?<ul\b[^>]*>(.*?)</ul>", markup)
    if not block:
        if re.search(r"\b0 streams\b", text):
            return []
        raise ValueError("missing 30-day game breakdown")
    items = re.findall(r'(?s)<li\b[^>]*>(.*?)</li>', block[1])
    if not items:
        raise ValueError("empty category list")
    result = {}
    for item in items:
        link = re.search(r'href="/games/twitch/(\d+)"', item)
        if not link:
            raise ValueError("missing category ID")
        game = GAMES.get(link[1])
        if not game:
            continue
        stats = re.search(r" AV ([\d,.]+)([KM]?) · AT (?:(\d+)h )?(\d+)m$", visible(item))
        if not stats or game in result:
            raise ValueError("unexpected or duplicate category")
        minutes = int(stats[3] or 0) * 60 + int(stats[4])
        if minutes > 30 * 24 * 60 or int(stats[4]) >= 60:
            raise ValueError("invalid airtime")
        if minutes:
            viewers = float(stats[1].replace(",", "")) * {"": 1, "K": 1000, "M": 1000000}[stats[2]]
            name = profile[1] if profile[1].lower() == login else login
            result[game] = dict(game=game, login=login, name=name, language=profile[2].lower(),
                                minutes=minutes, viewers=round(viewers, 1))
    return list(result.values())


def fetch_channel(login):
    if not LOGIN.fullmatch(login):
        raise ValueError("invalid channel")
    with urlopen(Request(SOURCE + login, headers={"User-Agent": "FPSGirls/1.0 (+https://fpsgirls.com)"}),
                 timeout=18) as response:
        return parse_channel(login, response.read().decode("utf-8"))


def arena_entries(arena, logins, rows, today):
    """Fill gaps in the category breakdown with dated Arena evidence."""
    if GAMES.get(arena["category"]) != "tarkov":
        raise ValueError("expected the Twitch Arena category")
    ranked = {r["login"] for r in rows if r["game"] == "tarkov"}
    seen, history = set(), []

    def age(day):
        days = (today - date.fromisoformat(day)).days
        if days < 0:
            raise ValueError("future Arena date")
        return days

    for entry in arena["channels"]:
        login = entry["name"].lower()
        if login not in logins or login in seen or not LOGIN.fullmatch(login):
            raise ValueError(f"unknown or duplicate Arena channel: {login}")
        seen.add(login)
        if login in ranked:
            continue  # Never add another source's minutes to a category total.
        channel = dict(login=login, name=entry["name"], language=entry["language"])
        if "report" in entry:
            # Whenwipe gives a rolling total, not 30 individual days to re-sum.
            report = entry["report"]
            minutes = round(report["hours"] * 60)
            if not 0 < minutes <= 43200 or not isinstance(report["streams"], int) or report["streams"] < 1:
                raise ValueError("invalid Arena report")
            if age(report["date"]) == 0:
                rows.append(dict(channel, game="tarkov", minutes=minutes, viewers=None,
                                 source="whenwipe", streams=report["streams"]))
            else:
                history.append(dict(channel, date=report["date"], source="report"))
        elif "chapters" in entry:
            # Keep only the documented sections of mixed-game broadcasts.
            chapters = sorted(entry["chapters"], key=lambda c: (c["date"], c["start"]))
            seconds, videos, ends = 0, {}, {}
            for chapter in chapters:
                vod, start, end = chapter["vod"], chapter["start"], chapter["end"]
                if not re.fullmatch(r"[0-9]+", vod) or not ends.get(vod, 0) <= start < end:
                    raise ValueError("invalid or overlapping Arena chapter")
                ends[vod] = end
                if age(chapter["date"]) < 30:
                    seconds += end - start
                    videos[vod] = chapter["date"]
            if seconds >= 60:
                if seconds > 30 * 86400:
                    raise ValueError("invalid Arena airtime")
                rows.append(dict(channel, game="tarkov", minutes=seconds // 60, viewers=None,
                                 source="twitchvods", videos=videos))
            else:
                history.append(dict(channel, date=chapters[-1]["date"], source="twitchvods",
                                    vod=chapters[-1]["vod"]))
        else:
            age(entry["streamDate"])
            history.append(dict(channel, date=entry["streamDate"], source="whenwipe"))
    return sorted(history, key=lambda r: r["date"], reverse=True)


def r6_community(rows, community, evidence, today):
    """Join the original R6 Female list to measured R6 rows by Twitch login."""
    names = {entry["login"]: entry["name"] for entry in community}
    if len(names) != len(community) or not all(LOGIN.fullmatch(k) and v.strip() for k, v in names.items()):
        raise ValueError("invalid or duplicate community channel")
    if GAMES.get(evidence["category"]) != "r6" or not (
            evidence["ttvgirls"].keys() | evidence["languages"].keys()) <= names.keys():
        raise ValueError("unexpected R6 evidence")
    checked = date.fromisoformat(evidence["checked"])
    if checked > today:
        raise ValueError("future R6 evidence")
    by_login = {row["login"]: row for row in rows if row["game"] == "r6"}
    for login, name in names.items():
        if login in by_login:
            by_login[login].update(community=True, name=name)
            continue
        row = dict(game="r6", login=login, name=name, community=True,
                   language=evidence["languages"].get(login), minutes=None, viewers=None)
        # Relative video dates are only valid for the reviewed snapshot.
        clips = evidence["ttvgirls"].get(login)
        if checked == today and clips is not None:
            if not clips or not all(type(n) is int and n > 0 for n in clips) or sum(clips) > 43200:
                raise ValueError("invalid R6 recording durations")
            row.update(minutes=sum(clips), source="ttvgirls", recordings=len(clips))
        rows.append(row)


def save_snapshot(logins, rows, output, arena=None, community=(), r6=None):
    if not rows:
        raise ValueError("no game data, keeping previous file")
    checked = datetime.now(timezone.utc)
    snapshot = dict(checked=checked.isoformat(timespec="seconds"), days=30, channels=len(logins), rows=rows)
    if arena:
        snapshot["arenaHistory"] = arena_entries(arena, logins, rows, checked.date())
    if community:
        r6_community(rows, community, r6, checked.date())
        snapshot["channels"] = len(set(logins) | {c["login"] for c in community})
    pending = output.with_suffix(".tmp")
    pending.write_text(json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    pending.replace(output)
    print(f"{len(rows)} game entries for {snapshot['channels']} reviewed channels")


def refresh(logins, output, arena=None, manual=(), community=(), r6=None):
    if len(logins) != len(set(logins)) or not logins:
        raise ValueError("empty or duplicate list")
    if manual and (not arena or not set(manual) <= {c["name"].lower() for c in arena["channels"]}):
        raise ValueError("missing manual channel evidence")
    rows = []
    archive_only = {entry["login"] for entry in community} - set(logins)
    for login in sorted((set(logins) | archive_only) - set(manual)):
        time.sleep(1)
        try:
            found = fetch_channel(login)
            rows.extend(row for row in found if login not in archive_only or row["game"] == "r6")
        except (OSError, ValueError) as exc:
            if login in archive_only and (isinstance(exc, UnavailableProfile)
                                          or isinstance(exc, HTTPError) and exc.code in (404, 410)):
                continue
            raise RuntimeError(f"Check {login}. Previous file unchanged: {exc}") from exc
    save_snapshot(logins, rows, output, arena, community, r6)


if __name__ == "__main__":
    roster = json.loads((ROOT / "scripts" / "streamer-roster.json").read_text(encoding="utf-8"))
    arena = json.loads((ROOT / "scripts" / "tarkov-arena.json").read_text(encoding="utf-8"))
    community = json.loads((ROOT / "streamer-archive.json").read_text(encoding="utf-8"))
    r6 = json.loads((ROOT / "scripts" / "r6-evidence.json").read_text(encoding="utf-8"))
    manual = [login for group in roster if group.get("manual") for login in group["channels"]]
    refresh([login for group in roster for login in group["channels"]], ROOT / "streamers.json",
            arena, manual, community, r6)
