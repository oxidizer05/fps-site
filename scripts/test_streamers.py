"""Offline tests for the public snapshot and the 30-day Twitch category parser."""
from pathlib import Path
from datetime import date
import json
import runpy
import tempfile
import unittest
from unittest.mock import patch

module = runpy.run_path(str(Path(__file__).with_name("build-streamers.py")))
parse = module["parse_channel"]
root = module["ROOT"]


def game(identifier, label, time, average="1.2K"):
    return (f'<li><a href="/games/twitch/{identifier}">{label}</a>'
            f'<span>AV <b>{average}</b> · AT <b>{time}</b></span></li>')


def profile(*items):
    return ('<h1>Example / Twitch stats past 30 days en partner twitch.tv/example</h1>'
            '<h2>Popular games<span>last 30 days</span></h2><ul>' + "".join(items) + '</ul>')


class ChannelStats(unittest.TestCase):
    def test_arena_reports_and_mixed_streams(self):
        arena = {"category": "380978759", "channels": [
            {"name": "LexyKayyy", "language": "en", "report": {"date": "2026-12-23", "hours": 64.1, "streams": 16}},
            {"name": "Judi_game", "language": "ru", "report": {"date": "2026-12-23", "hours": 20.3, "streams": 4}},
            {"name": "LizaMilande", "language": "ru", "chapters": [
                {"date": "2026-12-06", "vod": "2951339225", "start": 0, "end": 4694},
                {"date": "2026-12-07", "vod": "2951849287", "start": 7283, "end": 9273}
            ]},
            {"name": "BlitzerGirl", "language": "en", "streamDate": "2026-10-03"},
            {"name": "itsQueenQ", "language": "en", "streamDate": "2026-11-14"}
        ]}
        logins = {c["name"].lower() for c in arena["channels"]}
        rows = []
        history = module["arena_entries"](arena, logins, rows, date(2026, 12, 23))
        self.assertEqual({r["login"]: r["minutes"] for r in rows},
                         {"lexykayyy": 3846, "judi_game": 1218, "lizamilande": 111})
        self.assertEqual([r["login"] for r in history], ["itsqueenq", "blitzergirl"])
        self.assertTrue(all("minutes" not in r for r in history))
        self.assertTrue(all(r["viewers"] is None for r in rows))
        self.assertEqual(len(rows[2]["videos"]), 2)

    def test_arena_rolling_window_and_primary_source(self):
        arena = {"category": "380978759", "channels": [
            {"name": "Alpha", "language": "ru", "report": {"date": "2026-12-23", "hours": 12, "streams": 4}},
            {"name": "Beta", "language": "en", "chapters": [
                {"date": "2026-12-06", "vod": "100", "start": 1000, "end": 1300},
                {"date": "2026-12-07", "vod": "200", "start": 200, "end": 800}
            ]},
            {"name": "Gamma", "language": "en", "streamDate": "2026-10-30"}
        ]}
        logins = ["alpha", "beta", "gamma"]
        rows = [{"game": "tarkov", "login": "gamma", "minutes": 45}]
        history = module["arena_entries"](arena, logins, rows, date(2027, 1, 5))
        self.assertEqual([(r["login"], r["minutes"]) for r in rows], [("gamma", 45), ("beta", 10)])
        self.assertEqual([(r["login"], r["source"]) for r in history], [("alpha", "report")])
        rows = []
        history = module["arena_entries"](arena, logins, rows, date(2027, 1, 6))
        self.assertFalse(rows)
        self.assertEqual(len(history), 3)
        self.assertEqual(history[1]["vod"], "200")
        arena["category"] = "491931"
        with self.assertRaises(ValueError):
            module["arena_entries"](arena, logins, [], date(2027, 1, 6))

    def test_arena_manual_channel_skips_missing_profile(self):
        arena = {"category": "380978759", "channels": [
            {"name": "Manual", "language": "en", "streamDate": "2020-10-01"}
        ]}
        refresh = module["refresh"]
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "test.json"
            def fetch(login):
                self.assertEqual(login, "example")
                return parse("example", profile(game(32399, "Counter-Strike", "15h 00m")))
            with patch("time.sleep"), patch.dict(refresh.__globals__, {"fetch_channel": fetch}):
                refresh(["example", "manual"], output, arena, ["manual"])
            result = json.loads(output.read_text(encoding="utf8"))
            self.assertEqual(result["channels"], 2)
            self.assertEqual(result["arenaHistory"][0]["login"], "manual")

    def test_community_archive_uses_only_nicknames_and_twitch_logins(self):
        records = json.loads((root / "streamer-archive.json").read_text(encoding="utf8"))
        seen = set()
        for record in records:
            self.assertEqual(set(record), {"name", "login"})
            self.assertTrue(module["LOGIN"].fullmatch(record["login"]))
            self.assertNotIn(record["login"], seen)
            self.assertTrue(record["name"].strip())
            self.assertFalse(any(token in record["name"] for token in ("https:", "http:", "/", "@")))
            seen.add(record["login"])
        self.assertEqual(len(seen), 27)
        self.assertEqual({r["name"]: r["login"] for r in records if r["name"] in {"Lana.rqc", "tanyaloa", "Try.Batten"}},
                         {"Lana.rqc": "lana_rqc", "tanyaloa": "tanyaloa", "Try.Batten": "youkogami"})

    def test_only_time_in_exact_game_counts(self):
        rows = parse("example", profile(game(491931, "Escape from Tarkov", "70h 00m"),
                                        game(380978759, "Escape from Tarkov: Arena", "45m", "21.3"),
                                        game(32399, "Counter-Strike", "100h 02m")))
        self.assertEqual([(r["game"], r["minutes"], r["viewers"]) for r in rows],
                         [("tarkov", 45, 21.3), ("cs2", 6002, 1200)])
        self.assertEqual(parse("example", profile(game(491931, "Escape from Tarkov", "15h 00m"))), [])
        self.assertEqual(parse("example", profile("No category data")), [])

    def test_r6_recordings_expire_and_never_override_category_data(self):
        community = [{"name": "Original Name", "login": "example"}]
        evidence = {"category": "460630", "checked": "2026-12-23", "languages": {"example": "ru"},
                    "ttvgirls": {"example": [32, 18]}}
        merge = module["r6_community"]
        rows = []
        merge(rows, community, evidence, date(2026, 12, 23))
        self.assertEqual((rows[0]["minutes"], rows[0]["viewers"], rows[0]["recordings"]), (50, None, 2))
        rows = []
        merge(rows, community, evidence, date(2026, 12, 24))
        self.assertEqual((rows[0]["minutes"], rows[0]["viewers"]), (None, None))
        self.assertNotIn("source", rows[0])
        rows = parse("example", profile(game(460630, "Rainbow Six Siege", "1h 00m", "0"),
                                        game(32399, "Counter-Strike", "30m")))
        merge(rows, community, evidence, date(2026, 12, 23))
        self.assertEqual(len(rows), 2)
        self.assertEqual((rows[0]["name"], rows[0]["minutes"], rows[0]["viewers"]), ("Original Name", 60, 0))
        self.assertTrue(rows[0]["community"])
        self.assertNotIn("community", rows[1])
        self.assertRaises(ValueError, merge, [], community * 2, evidence, date(2026, 12, 23))
        self.assertRaises(ValueError, merge, [], community, dict(evidence, category="491931"), date(2026, 12, 23))

    def test_r6_missing_logins_and_archive_only_channels(self):
        refresh = module["refresh"]
        community = [{"name": login, "login": login} for login in ["missing", "other", "returning"]]
        evidence = {"category": "460630", "checked": "2020-01-01", "languages": {}, "ttvgirls": {}}
        def fetch(login):
            if login == "missing":
                raise module["UnavailableProfile"]("old login")
            return [dict(game="r6" if login == "returning" else "cs2", login=login,
                         language="en", name=login, minutes=10, viewers=5)]
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "test.json"
            with patch("time.sleep"), patch.dict(refresh.__globals__, {"fetch_channel": fetch}):
                refresh(["normal"], output, community=community, r6=evidence)
                data = json.loads(output.read_text(encoding="utf8"))
                self.assertEqual(data["channels"], 4)
                siege = [r for r in data["rows"] if r["game"] == "r6"]
                self.assertEqual(len(siege), 3)
                self.assertEqual({r["login"]: r["minutes"] for r in siege},
                                 {"missing": None, "other": None, "returning": 10})
                self.assertEqual([r["login"] for r in data["rows"] if r["game"] == "cs2"], ["normal"])
                self.assertRaises(RuntimeError, refresh, ["missing"], output, community=community, r6=evidence)
                self.assertEqual(json.loads(output.read_text(encoding="utf8")), data)

    def test_reject_unusable_source(self):
        row = game(460630, "Rainbow Six Siege", "15h 40m")
        for html in ("", profile(row).replace("30 days", "7 days"), profile(row, row),
                     profile(row).replace("40m", "70m"), profile(row).replace("tv/example", "tv/different")):
            with self.assertRaises(ValueError):
                parse("example", html)

    def test_previous_file_survives_failed_collection(self):
        refresh = module["refresh"]
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "test.json"
            output.write_text("previous")
            with patch("time.sleep"), patch.dict(refresh.__globals__, {"fetch_channel": lambda _: []}):
                self.assertRaises(ValueError, refresh, ["example"], output)
            self.assertEqual(output.read_text(), "previous")

    def test_snapshot_only_contains_public_fields(self):
        roster = json.loads((root / "scripts" / "streamer-roster.json").read_text(encoding="utf8"))
        logins = [name for group in roster for name in group["channels"]]
        self.assertEqual(len(logins), len(set(logins)))
        community = {c["login"]: c["name"] for c in json.loads((root / "streamer-archive.json").read_text(encoding="utf8"))}
        logins = set(logins) | community.keys()
        data = json.loads((root / "streamers.json").read_text(encoding="utf8"))
        self.assertEqual(data["channels"], len(logins))
        self.assertEqual(data["days"], 30)
        unique = set()
        for row in data["rows"]:
            fields = {"game", "login", "name", "language", "minutes", "viewers"}
            if row.get("community"):
                fields.add("community")
                self.assertEqual(row["game"], "r6")
                self.assertEqual(row["name"], community[row["login"]])
                if "source" in row:
                    self.assertEqual(row["source"], "ttvgirls")
                    self.assertGreater(row["recordings"], 0)
                    self.assertGreater(row["minutes"], 0)
                    self.assertIsNone(row["viewers"])
                    fields.update({"source", "recordings"})
                elif row["minutes"] is None:
                    self.assertIsNone(row["viewers"])
                else:
                    self.assertGreaterEqual(row["viewers"], 0)
            elif "source" in row:
                self.assertEqual(row["game"], "tarkov")
                self.assertIsNone(row["viewers"])
                self.assertIn(row["source"], ("whenwipe", "twitchvods"))
                fields.update({"source", "streams" if row["source"] == "whenwipe" else "videos"})
            else:
                self.assertGreaterEqual(row["viewers"], 0)
            self.assertEqual(set(row), fields)
            self.assertIn(row["game"], module["GAMES"].values())
            self.assertIn(row["login"], logins)
            self.assertTrue(module["LOGIN"].fullmatch(row["login"]))
            if row["minutes"] is None:
                self.assertTrue(row["community"])
            else:
                self.assertTrue(0 < row["minutes"] <= 43200)
            unique.add((row["game"], row["login"]))
        self.assertEqual(len(unique), len(data["rows"]))
        self.assertEqual({r["login"] for r in data["rows"] if r.get("community")}, set(community))
        for row in data["arenaHistory"]:
            self.assertIn(row["login"], logins)
            self.assertNotIn(("tarkov", row["login"]), unique)
            self.assertEqual(set(row) - {"vod"}, {"login", "name", "language", "date", "source"})
            unique.add(("tarkov", row["login"]))
        arena = json.loads((root / "scripts" / "tarkov-arena.json").read_text(encoding="utf8"))
        self.assertEqual(arena["category"], "380978759")
        for participant in arena["channels"]:
            self.assertIn(("tarkov", participant["name"].lower()), unique)


if __name__ == "__main__":
    unittest.main()
