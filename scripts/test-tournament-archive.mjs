// Run with node scripts/test-tournament-archive.mjs. No network or browser needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../' + name, import.meta.url), 'utf8'));
const entries = read('tournament-archive.json');
const siege = read('liquipedia-r6.json');
const ids = new Set();
for (const event of entries) {
  const {id, game, name, start, end, wiki, posts, faceit, video, bracket, winner, second, score, places, awardsRub} = event;
  assert.match(id, /^[a-z0-9-]+$/);
  assert.ok(!ids.has(id) && id.startsWith(game + '-'), id);
  ids.add(id);
  assert.ok(name && ['cs2','r6','apex','valorant','tarkov'].includes(game), id);
  assert.ok(['tournament','show','partner','recap'].includes(event.kind || 'tournament'), id);
  for (const d of [start, end || start]) assert.equal(new Date(d).toISOString().slice(0, 10), d, id);
  assert.ok(!end || end > start, id);
  assert.ok(wiki || posts?.length || faceit || video || bracket, 'Missing source ' + id);
  if (wiki) {
    assert.equal(game, 'r6');
    assert.match(wiki, /^R6F_[A-Za-z0-9_]+$/);
  }
  for (const n of posts || []) assert.ok(Number.isInteger(n) && n > 0, id);
  if (bracket) assert.match(bracket, /^https:\/\/(challonge\.com|pvp\.vkplay\.ru)\//);
  if (faceit) assert.match(faceit, /^1-[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/);
  for (const v of [video, event.part2].filter(Boolean)) assert.match(v, /^[\w-]{11}$/);
  if (second) assert.ok(winner && second !== winner, id);
  if (score) {
    assert.ok(winner && second, id);
    assert.match(score, /^\d+–\d+$/);
    const [a,b] = score.split('–').map(Number);
    assert.ok(a > b, id);
  }
  if (event.finalists) assert.equal(winner, undefined, id);
  if (event.matches) {
    for (const [a, result, b] of event.matches) {
      assert.ok(a && b && a !== b, id);
      assert.match(result, /^\d+–\d+$/, id);
    }
  }
  if (event.prizeRub) assert.ok(Number.isInteger(event.prizeRub) && event.prizeRub > 0, id);
  if (places) {
    assert.ok(second && places.length, id);
    const listed = [winner, second, ...places.flat()];
    assert.equal(new Set(listed).size, listed.length, id);
    if (event.teams) assert.ok(listed.length <= event.teams, id);
    if (event.format === 'roundRobin') {
      const pairs = event.matches.map(([a,,b]) => {
        assert.ok(listed.includes(a) && listed.includes(b), id);
        return [a,b].sort().join('|');
      });
      assert.equal(listed.length, event.teams, id);
      assert.equal(new Set(pairs).size, event.teams * (event.teams - 1) / 2, id);
      assert.equal(pairs.length, new Set(pairs).size, id);
      assert.equal(score, undefined, id);
    }
  }
  if (event.schedule) {
    assert.equal(Object.keys(event.rosters).length, event.teams, id);
    for (const [date, time, a, result, b] of event.schedule) {
      assert.ok(date >= start && date <= (end || start), id);
      assert.match(time, /^([01]\d|2[0-3]):[0-5]\d$/);
      assert.match(result, /^\d+–\d+$/);
      assert.ok(event.rosters[a]?.length && event.rosters[b]?.length && a !== b, id);
    }
    assert.deepEqual(event.schedule.at(-1).slice(2), [winner, score, second], id);
  }
  if (event.finalMaps) {
    const wins = event.finalMaps.filter(([,result]) => {
      const [a,b] = result.split('–').map(Number);
      return a > b;
    }).length;
    assert.equal(score, wins + '–' + (event.finalMaps.length - wins), id);
  }
  if (awardsRub) {
    assert.equal(awardsRub.length, [winner, second, ...(places || [])].filter(Boolean).length, id);
    if (event.prizeRub) assert.ok(awardsRub.reduce((a,b) => a+b, 0) <= event.prizeRub, id);
  }
}

// Cross-check the original PC and PS4 events against the local LPDB catalogue.
// One 2019 PS4 page is missing. Its final and winner are documented in posts 567 and 568.
const legacy = Object.entries({...siege.events, ...siege.archiveReferences})
  .filter(([key, item]) => key.startsWith('User:R6Female/') && item.organizer === 'R6 Female');
assert.ok(legacy.length >= 11);
for (const [key, source] of legacy) {
  const slug = key.split('/').pop();
  const event = slug === 'R6F_Mix_Tournament_PS4_RU_Online'
    ? entries.find(e => e.id === 'r6-mix-ps4' && e.posts?.includes(568))
    : entries.find(e => e.wiki === slug);
  assert.ok(event, key);
  assert.deepEqual([event.start, event.end || event.start, event.platform, event.region],
    [source.start, source.date, source.platform, source.region], key);
}
console.log('PASS', entries.length, 'archive entries and', legacy.length, 'legacy events');
