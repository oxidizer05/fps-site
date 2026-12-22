// Print a MediaWiki table for manual preview. Never authenticates or publishes.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const archive = JSON.parse(readFileSync(new URL('../tournament-archive.json', import.meta.url), 'utf8'));
const events = archive.filter(e => e.game === 'r6').sort((a,b) => b.start.localeCompare(a.start));
const format = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const safe = value => {
  assert.doesNotMatch(value, /[\r\n|[\]{}<>]|''|~~/, 'Review wikitext before exporting');
  return value;
};
function source(e) {
  const name = safe(e.name) + (e.finalOnly ? ' (Final)' : '');
  if (e.wiki) {
    assert.match(e.wiki, /^[A-Za-z0-9_]+$/);
    return '[[User:R6Female/R6Female_Tournaments/' + e.wiki + '|' + name + ']]';
  }
  let url;
  if (e.bracket?.startsWith('https://challonge.com/')) {
    assert.match(e.bracket, /^https:\/\/challonge\.com\/[a-zA-Z0-9_-]+(?:\/standings)?$/);
    url = e.bracket;
  } else if (e.posts?.length) {
    assert.ok(Number.isInteger(e.posts[0]) && e.posts[0] > 0);
    url = 'https://t.me/fpsgirlschannel/' + e.posts[0];
  } else {
    assert.match(e.video, /^[\w-]{11}$/);
    url = 'https://www.youtube.com/watch?v=' + e.video;
  }
  return '[' + url + ' ' + name + ']';
}
const rows = events.map(e => {
  const day = format.formatRange(new Date(e.start), new Date(e.end || e.start)).replaceAll('\u2009', ' ');
  const prize = e.prizeRub ? e.prizeRub.toLocaleString('en-US') : '—';
  return '|-\n| ' + [day, source(e), safe(e.platform || '—'), safe(e.winner || '—'), prize].join(' || ');
});
console.log(['{| class="wikitable"', '! Date !! Tournament !! Platform !! Winner !! Prize Pool (RUB)', ...rows, '|}'].join('\n'));
