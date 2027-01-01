import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../liquipedia.js', import.meta.url), 'utf8');
const regions = readFileSync(new URL('../leaderboard-regions.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../liquipedia.html', import.meta.url), 'utf8');
class Element {
  constructor(tag = 'div') { this.tagName = tag; this.children = []; this.dataset = {}; this.attributes = {}; this.value = ''; this.hidden = false; this.events = {}; this.classList = { add() {}, remove() {} }; this._text = ''; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(x => x.textContent ?? String(x)).join(''); }
  get options() { return this.children; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; this._text = ''; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  removeAttribute(key) { delete this.attributes[key]; }
  addEventListener(type, listener) { this.events[type] = listener; }
  insertCell() { const cell = new Element('td'); this.append(cell); return cell; }
  hasChildNodes() { return this.children.length > 0; }
  focus() { this.focused = true; }
  showModal() { this.open = true; }
}
const tick = () => new Promise(resolve => setImmediate(resolve));
function env(query = '', stored = new Map()) {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const nodes = Object.fromEntries(ids.map(id => [id, new Element()]));
  for (const id of ['game-stats', 'filters', 'players', 'pagination', 'cs-versions', 'r6-history']) nodes[id].hidden = true;
  const selectOptions = { year: [''], region: ['', 'na', 'latam', 'eu', 'mena', 'asia', 'oceania', 'other', 'unspecified'], activity: ['', 'recent'], sort: ['lastPlayed', 'tournaments', 'series', 'nickname'] };
  for (const [id, values] of Object.entries(selectOptions)) {
    nodes[id].append(...values.map(value => Object.assign(new Element('option'), { value })));
    nodes[id].value = values[0];
  }
  const games = ['cs2', 'valorant', 'apex', 'r6', 'tarkov'].map(game => Object.assign(new Element('a'), { dataset: { game } }));
  const versions = ['cs2', 'csgo'].map(csVersion => Object.assign(new Element('a'), { dataset: { csVersion } }));
  const langs = ['en', 'ru'].map(lang => Object.assign(new Element('button'), { dataset: { lang } }));
  const heading = Object.assign(new Element('h1'), { dataset: { i18n: 'heading' } });
  const requests = [];
  const meta = new Element('meta');
  const nav = new Element('nav');
  const document = { documentElement: {}, getElementById: id => nodes[id], createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'), querySelector: selector => selector === '.game-nav' ? nav : meta, querySelectorAll: selector => ({ '.game-nav [data-game]': games, '[data-cs-version]': versions, '[data-lang]': langs, '[data-i18n]': [heading], '[data-placeholder]': [] })[selector] || [] };
  const context = vm.createContext({ document, location: { search: query }, navigator: { language: 'en' }, localStorage: { getItem() {}, setItem() {} }, sessionStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) }, URLSearchParams, Intl, fetch: url => new Promise((resolve, reject) => requests.push({ url, resolve: data => resolve({ ok: true, json: async () => data }), reject })) });
  context.history = { replaceState: (_, __, query) => { context.location.search = query; } };
  vm.runInContext(regions, context);
  vm.runInContext(source, context);
  return { nodes, games, versions, langs, heading, requests, document, run: code => vm.runInContext(code, context) };
}
function snapshot(game, year, extended = true, count = 30) {
  const result = { version: 1, game, updatedAt: '2026-12-04T08:00:00Z', coverage: { from: year + '-01-01', to: year + '-12-31', tournaments: 50, tournamentsWithRosters: 50, series: 100, seriesWithRosters: 100 }, players: Array.from({ length: count }, (_, n) => ({ nickname: game + '-player-' + String(n).padStart(2, '0'), country: 'Sweden', page: 'Player_' + n, years: { [year]: { tournaments: n + 1, series: (n + 1) * 2, lastSeen: year + '-10-01', lastPlayed: year + '-10-01', team: 'Team', sourcePage: 'Event' } } })) };
  if (extended) {
    result.events = { Event: { name: 'Example Championship', date: year + '-10-01', tier: 'A-Tier' } };
    for (const player of result.players) Object.assign(player.years[year], { wins: 3, losses: 1, bestResult: { page: 'Event', place: '1' }, recentTournaments: [{ page: 'Event', place: '1', team: 'Team' }] });
  }
  return result;
}
async function loaded(game, year, stored, extended = true) {
  const app = env('?game=' + game, stored);
  assert.equal(app.requests.length, 1);
  assert.equal(app.requests[0].url, 'liquipedia-' + game + '.json' + (game === 'r6' ? '?v=r6-archive' : ''));
  app.requests[0].resolve(snapshot(game, year, extended));
  await tick();
  assert.equal(app.nodes.players.hidden, false);
  return app;
}

// Opening the chooser must not download any game data.
const chooser = env();
assert.equal(chooser.requests.length, 0);
assert.equal(chooser.nodes['game-stats'].hidden, true);
assert.equal(chooser.nodes['cs-versions'].hidden, true);
assert.deepEqual([...html.matchAll(/data-game="([^"]+)"/g)].map(m => m[1]), ['cs2', 'valorant', 'apex', 'r6', 'tarkov']);
assert.match(html, /href="liquipedia\.html\?game=csgo" data-cs-version="csgo"/);

// CS:GO selects the Counter-Strike parent and reads the separate historical feed.
const storage = new Map();
const go = await loaded('csgo', '2016', storage, false);
assert.equal(go.heading.textContent, 'CS:GO tournament scene');
assert.equal(go.nodes['cs-versions'].hidden, false);
assert.equal(go.games[0].attributes['aria-current'], 'page');
assert.equal(go.versions[1].attributes['aria-current'], 'page');
assert.equal(go.nodes['liquipedia-source'].href, 'https://liquipedia.net/counterstrike/Female_Tournaments');
assert.equal(go.nodes.rows.children[0].children[3].textContent, 'Best result—');
go.nodes.rows.children[0].children[0].children[0].events.click();
assert.equal(go.nodes['player-dialog'].open, true);
assert.match(go.nodes['player-dialog-record'].textContent, /Win–loss records are not included/);
assert.match(go.nodes['player-dialog-tournaments'].textContent, /Tournament history is not included/);
assert.equal(go.nodes['player-dialog-source'].children[0].href, 'https://liquipedia.net/counterstrike/Player_0');
assert.doesNotMatch(go.nodes['player-dialog-record'].textContent, /NaN|0%|undefined/);

// CS filters/sorting/pagination survive navigation independently per version.
go.nodes.search.value = 'csgo-player';
go.nodes.year.value = '2016';
go.nodes.region.value = 'eu';
go.nodes['team-search'].value = 'Team';
go.nodes.sort.value = 'series';
go.nodes.sort.events.change();
assert.match(go.nodes.rows.children[0].textContent, /csgo-player-29/);
go.nodes.next.events.click();
assert.equal(go.run('page'), 2);
const cs2 = await loaded('cs2', '2026', storage);
assert.equal(cs2.nodes.year.value, '');
assert.equal(cs2.nodes.search.value, '');
assert.equal(cs2.nodes.region.value, '');
cs2.nodes.search.value = 'player-07';
cs2.nodes.search.events.input();
assert.equal(cs2.nodes.rows.children.length, 1);
const goAgain = await loaded('csgo', '2016', storage, false);
assert.equal(goAgain.nodes.year.value, '2016');
assert.equal(goAgain.nodes.search.value, 'csgo-player');
assert.equal(goAgain.nodes.region.value, 'eu');
assert.equal(goAgain.nodes['team-search'].value, 'Team');
assert.equal(goAgain.nodes.sort.value, 'series');
assert.equal(goAgain.run('page'), 2);
goAgain.langs[1].events.click();
assert.equal(goAgain.heading.textContent, 'Турнирная сцена CS:GO');
const cs2Again = await loaded('cs2', '2026', storage);
assert.equal(cs2Again.nodes.search.value, 'player-07');
assert.equal(cs2Again.nodes.rows.children.length, 1);
cs2Again.nodes.rows.children[0].children[0].children[0].events.click();
assert.match(cs2Again.nodes['player-dialog-record'].textContent, /3 wins · 1 losses · 75%/);
assert.match(cs2Again.nodes['player-dialog-tournaments'].textContent, /Example Championship/);

// VALORANT retains results/dialogs and Apex retains lobbies instead of win rates.
const val = await loaded('valorant', '2026');
assert.equal(val.nodes['cs-versions'].hidden, true);
assert.equal(val.games[1].attributes['aria-current'], 'page');
val.nodes.rows.children[0].children[0].children[0].events.click();
assert.match(val.nodes['player-dialog-record'].textContent, /75%/);
assert.equal(val.nodes['player-dialog-source'].children[0].href, 'https://liquipedia.net/valorant/Player_0');
const apex = await loaded('apex', '2026');
assert.equal(apex.nodes['cs-versions'].hidden, true);
assert.equal(apex.games[2].attributes['aria-current'], 'page');
apex.nodes.rows.children[0].children[0].children[0].events.click();
assert.match(apex.nodes['player-dialog-record'].textContent, /Confirmed lobbies: 2/);
assert.doesNotMatch(apex.nodes['player-dialog-record'].textContent, /win rate/);
assert.equal(apex.nodes['player-dialog-source'].children[0].href, 'https://liquipedia.net/apexlegends/Player_0');

for (const [game, wiki] of [['r6', 'rainbowsix'], ['tarkov', 'tarkovarena']]) {
  assert.ok(html.includes(`href="liquipedia.html?game=${game}" data-game="${game}"`));
  const app = env('?game=' + game);
  assert.equal(app.requests.length, 1);
  assert.equal(app.requests[0].url, game === 'r6' ? 'liquipedia-r6.json?v=r6-archive' : 'liquipedia-tarkov.json');
  const data = snapshot(game, '2025', true, 1);
  const season = data.players[0].years['2025'];
  season.recentTournaments = Array.from({ length: 6 }, (_, i) => {
    const page = 'Cup/' + i;
    data.events[page] = { name: page, date: '2025-09-0' + (6 - i), open: i === 0 };
    return { page, place: '2', team: 'Team', seriesListed: i, substitute: !i, teamPrizeUsd: i ? 0 : 1234.5 };
  });
  data.players[0].years['2024'] = { ...season, recentTournaments: [{ page: 'Early', seriesListed: 1 }] };
  data.events.Early = { name: 'Earlier', date: '2024-01-01' };
  app.requests[0].resolve(data);
  await tick();
  const { nodes } = app;
  assert.equal(nodes['cs-versions'].hidden, true);
  assert.equal(app.games.find(item => item.dataset.game === game).attributes['aria-current'], 'page');
  assert.equal(nodes['liquipedia-source'].href.startsWith('https://liquipedia.net/' + wiki + '/'), true);
  assert.match(nodes.rows.children[0].children[5].textContent, /Series listings/);
  const open = () => nodes.rows.children[0].children[0].children[0].events.click();
  open();
  const history = nodes['player-dialog-tournaments'];
  assert.equal(history.children.length, 7);
  assert.equal(history.children[0].children.find(item => item.tagName === 'a').href,
    'https://liquipedia.net/' + wiki + '/Cup/0');
  assert.match(history.children[0].textContent, /Listed as a substitute.*Tournament roster only.*Team prize \$1,234\.5/);
  assert.doesNotMatch(history.children[1].textContent, /Team prize|substitute/);
  assert.match(nodes['player-dialog-record'].textContent, /Team results.*does not confirm play/);
  if (game === 'r6') {
    assert.match(history.children[0].textContent, /Open event/);
    assert.match(history.children[1].textContent, /Women’s event/);
  } else {
    assert.doesNotMatch(history.textContent, /Women’s event/);
  }
  nodes.year.value = '2025';
  nodes.year.events.change();
  app.langs[1].events.click();
  open();
  assert.equal(history.children.length, 6);
  assert.match(nodes.coverage.textContent, /проверенных турнирных страниц/);
  assert.match(history.children[0].textContent, /запасная.*Только в заявке.*Призовые команды/);
  assert.match(nodes['player-dialog-record'].textContent, /Командные результаты.*не подтверждает/);
  assert.match(nodes.rows.children[0].children[5].textContent, /Заявки на серии/);
}

// Exercise a PS4 archive-only event, a mixed reference and separate console
// results with the same nickname as a PC record.
for (const withConsoleRoster of [false, true]) {
  const app = env('?game=r6');
  const { nodes } = app;
  const data = snapshot('r6', '2025', true, 1);
  data.events.Event.platform = 'PC';
  data.players[0].aliases = ['PreviousAlias'];
  const ps4Page = 'User:R6Female/R6Female_Tournamets/R6F_First_Female_Tournament_PS4_RU_Online';
  data.events[ps4Page] = { name: 'Console Cup', date: '2020-05-24', start: '2020-05-23', platform: 'PS4',
    region: 'RU', organizer: 'R6 Female', hasRoster: withConsoleRoster };
  data.archiveReferences = { Mixed: { name: 'Extra', kind: 'mixed', date: '2019-10-06', platform: 'PS4',
    hasRoster: false, organizer: 'R6 Female' } };
  if (withConsoleRoster) {
    data.players.push({ nickname: data.players[0].nickname, years: { 2020: { team: 'Console', tournaments: 1,
      series: 0, sourcePage: ps4Page, lastSeen: '2020-05-24', recentTournaments: [{ page: ps4Page }] } } });
  }
  app.requests[0].resolve(data);
  await tick();
  const list = nodes['archive-events'];
  assert.equal(nodes['r6-history'].hidden, false);
  assert.equal(list.children.length, 3);
  assert.match(list.textContent, /Mixed event/);
  assert.equal(list.children[0].children.find(item => item.tagName === 'a').href,
    'https://liquipedia.net/rainbowsix/' + ps4Page);
  nodes['platform-pc'].events.click();
  assert.equal(nodes.rows.children.length, 1);
  assert.match(nodes.rows.textContent, /PC/);
  assert.equal(list.children.length, 1);
  nodes.search.value = 'previousalias';
  nodes.search.events.input();
  assert.equal(nodes.rows.children.length, 1);
  nodes.search.value = '';
  nodes.year.value = '2025';
  nodes.year.events.change();
  nodes['platform-ps4'].events.click();
  assert.equal(app.run('location.search'), '?game=r6&platform=ps4');
  assert.equal(nodes.year.value, '');
  assert.equal(nodes['platform-ps4'].attributes['aria-pressed'], 'true');
  assert.equal(list.children.length, 2);
  assert.equal(nodes.players.hidden, !withConsoleRoster);
  assert.equal(nodes.filters.dataset.archiveOnly, String(!withConsoleRoster));
  assert.equal(nodes['r6-archive'].open, !withConsoleRoster);
  app.langs[1].events.click();
  assert.match(list.textContent, /PS4Console Cup.*2020.*Смешанный турнир.*Только архив/);
  if (!withConsoleRoster) {
    assert.match(nodes['results-status'].textContent, /Подтверждённых составов/);
  } else {
    assert.match(nodes.rows.textContent, /PS4.*Console/);
    nodes.rows.children[0].children[0].children[0].events.click();
    assert.match(nodes['player-dialog-tournaments'].textContent, /PS4Console Cup/);
  }
  nodes.year.value = '2020';
  nodes.year.events.change();
  assert.equal(list.children.length, 1);
  assert.equal(app.run('location.search'), '?game=r6&platform=ps4&year=2020');
  nodes['platform-pc'].events.click();
  assert.equal(nodes.year.value, '');
  assert.equal(app.run('location.search'), '?game=r6&platform=pc');
  assert.equal(nodes.players.hidden, false);
  assert.match(nodes.rows.textContent, /ПК/);
  assert.doesNotMatch(nodes.rows.textContent, /PS4/);
}

// Read the actual published data layout, including the organizer's two
// differently spelled page prefixes and historical aliases.
const actual = JSON.parse(readFileSync(new URL('../liquipedia-r6.json', import.meta.url), 'utf8'));
const direct = env('?game=r6&platform=ps4');
direct.requests[0].resolve(actual);
await tick();
const ui = direct.nodes;
assert.equal(ui['r6-history'].hidden, false);
assert.equal(ui['platform-ps4'].attributes['aria-pressed'], 'true');
const ps4Events = Object.values({ ...actual.events, ...actual.archiveReferences }).filter(e => e.platform === 'PS4');
assert.ok(ps4Events.length >= 4);
assert.equal(ui['archive-events'].children.length, ps4Events.length);
assert.match(ui['archive-events'].textContent, /PS4R6F First Female Tournament/);
assert.doesNotMatch(ui['archive-events'].textContent, /PC|Copa Girls/);
assert.equal(ui['r6-archive'].open, !ps4Events.some(e => e.hasRoster));
direct.langs[1].events.click();
assert.match(ui['archive-events'].textContent, /Шоу-матч/);
ui['platform-all'].events.click();
assert.equal(direct.run('location.search'), '?game=r6');
assert.equal(ui['archive-events'].children.length,
  Object.keys(actual.events).length + Object.keys(actual.archiveReferences).length);
assert.match(ui['archive-events'].textContent, /Summer Reimei/);
assert.match(ui['archive-events'].textContent, /Winter/);
ui.year.value = '2021';
ui.year.events.change();
for (const event of ['Project Eris', 'Project Athena', 'Copa Girls On Six']) {
  assert.ok(ui['archive-events'].textContent.includes(event));
}
assert.doesNotMatch(ui['archive-events'].textContent, /Relegations|Summer Reimei/);
ui.year.value = '';
ui.year.events.change();
ui.search.value = 'Proxylady_';
ui.search.events.input();
assert.match(ui.rows.textContent, /Proxylady/i);

// Wrong-game feeds are rejected while Counter-Strike navigation remains available.
const mismatch = env('?game=csgo');
mismatch.requests[0].resolve(snapshot('cs2', '2026'));
await tick();
assert.match(mismatch.nodes['results-status'].textContent, /Could not load/);
assert.equal(mismatch.nodes['cs-versions'].hidden, false);
assert.equal(mismatch.nodes.players.hidden, true);
const failure = env('?game=csgo');
failure.requests[0].reject(new Error('offline'));
await tick();
assert.match(failure.nodes['results-status'].textContent, /Could not load/);
assert.equal(failure.nodes['cs-versions'].hidden, false);

console.log('PASS: chooser, CS2/CS:GO navigation, filters, EN/RU, R6 archive and platform links, live dataset, R6/Tarkov rosters and prizes, VALORANT/Apex, feed errors.');
