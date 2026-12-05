import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../liquipedia.js', import.meta.url), 'utf8');
class Element {
  constructor(tag = 'div') { this.tagName = tag; this.children = []; this.dataset = {}; this.attributes = {}; this.value = ''; this.hidden = false; this.events = {}; this.classList = { add() {} }; this._text = ''; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(x => x.textContent ?? String(x)).join(''); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; this._text = ''; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  addEventListener(type, listener) { this.events[type] = listener; }
  insertCell() { const cell = new Element('td'); this.append(cell); return cell; }
  hasChildNodes() { return this.children.length > 0; }
  focus() { this.focused = true; }
}
const tick = () => new Promise(resolve => setImmediate(resolve));
function env(query = '') {
  const nodes = Object.fromEntries(['filters', 'search', 'year', 'sort', 'results-status', 'players', 'rows', 'pagination', 'previous', 'pages', 'next', 'coverage', 'updated'].map(id => [id, new Element()]));
  nodes.sort.value = 'lastPlayed';
  const games = ['cs2', 'csgo'].map(game => Object.assign(new Element('button'), { dataset: { game } }));
  const langs = ['en', 'ru'].map(lang => Object.assign(new Element('button'), { dataset: { lang } }));
  const heading = Object.assign(new Element('h1'), { dataset: { i18n: 'heading' } });
  const requests = [];
  const location = { search: query, href: 'https://example.test/liquipedia.html' + query };
  const document = { documentElement: {}, getElementById: id => nodes[id], createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'), querySelectorAll: selector => selector === '[data-game]' ? games : selector === '[data-lang]' ? langs : selector === '[data-i18n]' ? [heading, ...nodes.year.children] : [] };
  const context = vm.createContext({ document, location, navigator: { language: 'en' }, localStorage: { getItem() {}, setItem() {} }, history: { replaceState(_a, _b, url) { location.href = String(url); location.search = url.search; } }, URL, URLSearchParams, Intl, fetch: url => new Promise((resolve, reject) => requests.push({ url, resolve: data => resolve({ ok: true, json: async () => data }), reject })) });
  vm.runInContext(source, context);
  return { nodes, games, langs, heading, requests, document, location, run: code => vm.runInContext(code, context) };
}
function snapshot(game, year, count = 30) {
  return { version: 1, game, updatedAt: '2026-12-04T08:00:00Z', coverage: { from: year + '-01-01', to: year + '-12-31', tournaments: 50, tournamentsWithRosters: 50, series: 100, seriesWithRosters: 100 }, players: Array.from({ length: count }, (_, n) => ({ nickname: game + '-player-' + String(n).padStart(2, '0'), country: 'Sweden', page: 'Player_' + n, years: { [year]: { tournaments: n + 1, series: (n + 1) * 2, lastSeen: year + '-10-01', lastPlayed: year + '-10-01', team: 'Team', sourcePage: 'Event' } } })) };
}

// A slow CS2 response must never replace a CS:GO selection.
const race = env();
assert.equal(race.requests[0].url, 'liquipedia-cs2.json');
const switching = race.games[1].events.click();
assert.equal(race.requests[1].url, 'liquipedia-csgo.json');
assert.equal(race.nodes.players.hidden, true);
race.requests[1].resolve(snapshot('csgo', '2016'));
await switching;
assert.equal(race.run('snapshot.game'), 'csgo');
race.requests[0].resolve(snapshot('cs2', '2026'));
await tick();
assert.equal(race.run('snapshot.game'), 'csgo');
assert.equal(race.heading.textContent, 'CS:GO tournament scene');
assert.equal(race.games[1].attributes['aria-pressed'], 'true');
assert.match(race.location.search, /game=csgo/);

// Each game retains its filters, sorting and page; cached switches do not fetch again.
race.nodes.year.value = '2016';
race.nodes.sort.value = 'series';
race.nodes.sort.events.change();
assert.match(race.nodes.rows.children[0].textContent, /csgo-player-29/);
race.nodes.next.events.click();
assert.equal(race.run('page'), 2);
await race.games[0].events.click();
assert.equal(race.nodes.year.value, '');
assert.deepEqual(race.nodes.year.children.map(x => x.value), ['', '2026']);
race.nodes.search.value = 'player-07';
race.nodes.search.events.input();
assert.equal(race.nodes.rows.children.length, 1);
await race.games[1].events.click();
assert.equal(race.nodes.search.value, '');
assert.equal(race.nodes.year.value, '2016');
assert.equal(race.nodes.sort.value, 'series');
assert.equal(race.run('page'), 2);
await race.games[0].events.click();
assert.equal(race.nodes.search.value, 'player-07');
assert.equal(race.nodes.rows.children.length, 1);
assert.equal(race.requests.length, 2);
race.langs[1].events.click();
assert.equal(race.heading.textContent, 'Турнирная сцена CS2');
await race.games[1].events.click();
assert.equal(race.heading.textContent, 'Турнирная сцена CS:GO');
assert.equal(race.nodes.year.children[0].textContent, 'Все годы');

// Errors clear the previous dataset and remain recoverable through the game buttons.
const failure = env();
failure.requests[0].resolve(snapshot('cs2', '2026'));
await tick();
const failing = failure.games[1].events.click();
assert.equal(failure.nodes.rows.children.length, 0);
assert.equal(failure.nodes.coverage.textContent, '');
assert.equal(failure.nodes.updated.textContent, '');
failure.requests[1].reject(new Error('offline'));
await failing;
assert.match(failure.nodes['results-status'].textContent, /Could not load/);
assert.equal(failure.nodes.players.hidden, true);
assert.equal(failure.nodes.pagination.hidden, true);
await failure.games[0].events.click();
assert.equal(failure.nodes.players.hidden, false);
const retry = failure.games[1].events.click();
failure.requests[2].resolve(snapshot('csgo', '2017'));
await retry;
assert.equal(failure.run('snapshot.game'), 'csgo');

// A deep link loads only its selected game, and a mislabeled feed is rejected.
const deep = env('?game=csgo');
assert.equal(deep.requests.length, 1);
assert.equal(deep.requests[0].url, 'liquipedia-csgo.json');
deep.requests[0].resolve(snapshot('cs2', '2026'));
await tick();
assert.match(deep.nodes['results-status'].textContent, /Could not load/);
assert.equal(deep.nodes.rows.children.length, 0);
console.log('PASS: race guard, lazy cache, per-game filters/sort/page, EN/RU, URL, error clearing/retry, feed identity.');
