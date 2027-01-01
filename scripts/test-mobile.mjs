// node scripts/test-mobile.mjs (Playwright + Chrome). All requests stay local.
// PLAYWRIGHT_PATH can point to an existing playwright package. Set MOBILE_BROWSER=chromium
// to use the bundled Chromium channel instead of installed Chrome.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://fps.test';
const world = JSON.parse(readFileSync(path.join(root, 'world.json'), 'utf8'));
const siege = JSON.parse(readFileSync(path.join(root, 'liquipedia-r6.json'), 'utf8'));
const consoleEvents = Object.values({ ...siege.events, ...siege.archiveReferences })
  .filter(event => event.platform === 'PS4');
const browser = await chromium.launch({ channel: process.env.MOBILE_BROWSER || 'chrome' });

async function check(locale) {
  const lang = locale.slice(0, 2);
  const other = lang === 'ru' ? 'en' : 'ru';
  const ctx = await browser.newContext({ locale, viewport: { width: 320, height: 710 },
    isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const errors = [];
  let roster = world;
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/world.json') return route.fulfill({ json: roster });
    if (url.pathname.startsWith('/api/counter')) return route.fulfill({ json: { total: 12345, frequent: 31 } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
    const file = path.resolve(root, '.' + url.pathname);
    if (!file.startsWith(root) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return route.abort();
    return route.fulfill({ path: file, ...(file.endsWith('.mjs') ? { contentType: 'text/javascript' } : {}) });
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror', error => errors.push(p.url() + ' ' + error.message));
  const loc = selector => p.locator(selector);
  const widthOK = async () => {
    const sizes = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
    assert.deepEqual(sizes, [p.viewportSize().width, p.viewportSize().width], p.url());
  };
  async function go(route, ready) {
    await p.goto(origin + '/' + route);
    await loc(ready).first().waitFor();
    assert.equal(await loc('html').getAttribute('lang'), lang, route);
    await widthOK();
  }
  async function language(code) {
    await loc('[data-lang=' + code + ']').tap();
    assert.equal(await loc('html').getAttribute('lang'), code);
  }
  const counter = async code => {
    await loc('#visitor-counter').waitFor();
    const text = await loc('#visitor-counter').innerText();
    assert.match(text, code === 'ru' ? /^ID браузеров ≈ 12\s345 · с 3\+ визитами ≈ 31$/ :
      /^Browser IDs ≈ 12,345 · with 3\+ visits ≈ 31$/);
  };

  // First page has no saved language preference.
  await go('tournaments.html#archive?game=r6&year=2020', '.archive-row');
  const events = await loc('.archive-row').count();
  const first = await loc('.archive-row').first().getAttribute('href');
  await loc('.archive-row').first().tap();
  await loc('.event-report').waitFor();
  await p.reload();
  await loc('.event-report').waitFor();
  await widthOK();
  await language(other);
  await language(lang);
  await loc('.event-actions a.back').tap();
  await loc('.archive-row').first().waitFor();
  assert.equal(await loc('#filter-game').inputValue(), 'r6');
  assert.equal(await loc('#filter-year').inputValue(), '2020');
  assert.equal(await loc('.archive-row').count(), events);
  assert.equal(await loc('.archive-row').first().getAttribute('href'), first);
  await go('tournaments.html#event/r6-first-female-ps4', '.event-report');
  await go('tournaments.html#r6', '#video-panel .card');
  await go('liquipedia.html?game=r6&platform=ps4&year=2020', '#archive-events li');
  assert.equal(await loc('#year').inputValue(), '2020');
  assert.equal(await loc('#platform-ps4').getAttribute('aria-pressed'), 'true');
  assert.equal(await loc('#archive-events li').count(), consoleEvents.filter(e => e.date.startsWith('2020')).length);
  await loc('#year').selectOption('');
  assert.equal(await loc('#archive-events li').count(), consoleEvents.length);
  assert.equal(new URL(p.url()).searchParams.has('year'), false);
  await loc('#year').selectOption('2020');
  assert.equal(new URL(p.url()).searchParams.get('year'), '2020');
  await loc('#platform-pc').tap();
  assert.equal(new URL(p.url()).searchParams.get('platform'), 'pc');
  assert.equal(await loc('.stats-nav [data-i18n=streamers]').evaluate(a => a.search), '?game=r6');
  assert.equal(await loc('.stats-nav [aria-current]').evaluate(a => a.href), p.url());
  await go('streamers.html?view=archive', '#channels tr');
  assert.equal(await loc('[data-r6=community]').getAttribute('aria-pressed'), 'true');
  assert.equal(await loc('.stats-nav [data-i18n=faceit]').evaluate(a => a.search), '?game=r6');
  await loc('[data-game=cs2]').tap();
  assert.equal(await loc('.stats-nav [data-i18n=faceit]').evaluate(a => a.search), '');
  await go('streamers.html?game=r6&group=community', '#channels tr');
  assert.equal(await loc('[data-r6=community]').getAttribute('aria-pressed'), 'true');

  await go('index.html', '#lfp-open');
  await counter(lang);
  const report = await loc('[data-report-link]').boundingBox();
  assert.ok(report.x >= 0 && report.x + report.width <= 321, 'report link clipped');
  await p.setViewportSize({ width: 740, height: 320 });
  await loc('#lfp-open').tap();
  const close = loc('.sheet-close');
  assert.ok((await close.boundingBox()).y >= 0, 'landscape menu close button above viewport');
  assert.ok(await loc('.sheet-body').evaluate(e => e.scrollHeight > e.clientHeight &&
    e.clientHeight <= innerHeight && getComputedStyle(e).overflowY === 'auto'));
  await close.tap();
  assert.equal(await loc('#lfp-sheet').isVisible(), false);
  await p.setViewportSize({ width: 320, height: 710 });
  await loc('#lfp-open').tap();
  await loc('.sheet-game[href="join.html?game=r6"]').tap();
  await loc('#r6-guide').waitFor();
  await counter(lang);
  await go('join.html?game=r6#player', '#r6-guide');
  const guide = loc('#r6-guide');
  assert.match(await guide.innerText(), /\/r6 link[\s\S]+Ubisoft[\s\S]+\/r6 me/);
  assert.equal(await loc('#faq a[href="leaderboard.html?game=r6#donations"]').count(), 1);
  assert.ok((await loc('#faq').textContent()).includes(await loc('#hint').textContent()));
  const cta = await loc('#r6-guide a').boundingBox();
  assert.ok(cta.y + cta.height <= p.viewportSize().height, 'R6 CTA below the fold');
  await loc('[data-track=coach]').tap();
  assert.equal(new URL(p.url()).hash, '#coach');
  assert.match(await guide.innerText(), /LFP[\s\S]+LFC/);
  assert.equal(await loc('#steps a[href="liquipedia.html?game=r6"]').count(), 1);
  await language(other);
  await counter(other);
  await language(lang);
  await p.goBack();
  await loc('[data-track=player][aria-pressed=true]').waitFor();
  await p.evaluate(() => { location.hash = 'coach'; });
  await loc('[data-track=coach][aria-pressed=true]').waitFor();
  await go('join.html?game=r6&track=coach#player', '[data-track=player][aria-pressed=true]');
  await go('join.html?game=r6#playerHint', '#steps li');
  await go('join.html#coach', '[data-track=coach][aria-pressed=true]');
  assert.equal(await guide.isVisible(), false);

  // Fixture both sides of the R6 threshold, even when the snapshot grows.
  const rows = Array.from({ length: 5 }, (_, i) => ({ nickname: 'Test' + i, elo: 1800 + i, level: 9 }));
  roster = { ...world, games: { ...world.games, rainbow_6: rows.slice(0, 3) } };
  await go('leaderboard.html?game=r6', '#content a[href*="game=cs2"]');
  assert.match(await loc('#content').innerText(), /R6 Siege.*5/);
  assert.equal(await loc('.board').count(), 0);
  assert.equal(await loc('.join-btns a[href="join.html?game=r6#player"]').count(), 1);
  assert.equal(await loc('.stats-nav [data-i18n=statsLiquipedia]').evaluate(a => a.href),
    origin + '/liquipedia.html?game=r6');
  roster.games.rainbow_6 = rows;
  await go('leaderboard.html?game=rainbow_6', '.board');
  assert.equal(await loc('tr[data-nick]').count(), 5);
  await loc('button[data-game=cs2]').tap();
  assert.equal(new URL(p.url()).searchParams.get('game'), 'cs2');
  roster = world;
  await go('leaderboard.html#donations', '.board');
  assert.equal(await loc('#donations').evaluate(node => node.open), true);
  await counter(lang);
  await language(other);
  await counter(other);
  await language(lang);
  await loc('#search').fill('zzz_no_such_nickname_987654');
  assert.equal(await loc('.podium:visible, .stable:visible, .board:visible').count(), 0);
  assert.match(await loc('#result-count').innerText(), /0/);
  const nick = world.games.cs2[0].nickname.toLowerCase();
  await loc('#search').fill(nick.toUpperCase());
  const matches = await loc('tr[data-nick]:visible').evaluateAll(rows => rows.map(row => row.dataset.nick));
  assert.ok(matches.includes(nick) && matches.every(name => name.includes(nick)));
  assert.equal(await loc('.podium:visible, .stable:visible').count(), 0);
  await loc('#search').fill('');
  assert.equal(await loc('.board tr[data-nick]:visible').count(), world.games.cs2.length);
  await loc('button[data-sort=matches]').tap();

  const widths = [320, 360, 390, 430, 560, 561, 740, 812, 821, 932, 1366];
  for (const width of widths) {
    await p.setViewportSize({ width, height: width > 560 && width < 1000 ? 390 : 800 });
    await widthOK();
    const checks = await p.evaluate(() => [...document.querySelectorAll('.sort-btn')].map(button => {
      button.click();
      const wrap = document.querySelector('.board-wrap');
      const header = wrap.querySelector('th.sorted');
      const box = header.getBoundingClientRect();
      const cells = [...wrap.querySelectorAll('tbody tr')].map(row => row.cells[header.cellIndex].textContent);
      // English thousands use commas, Russian thousands use nonbreaking spaces.
      const values = cells.filter(v => v !== '—').map(v => Number(v.replace(/[\s%,]/g, '')));
      const ascending = button.querySelector('.arrow').textContent.includes('▲');
      const ordered = values.length > 0 && cells.slice(values.length).every(v => v === '—') &&
        values.every((value, i) => Number.isFinite(value) &&
          (!i || (ascending ? value >= values[i - 1] : value <= values[i - 1])));
      return [button.dataset.sort, wrap.scrollWidth - wrap.clientWidth, box.width > 0 &&
        box.left >= 0 && box.right <= innerWidth && header.dataset.sort === button.dataset.sort, ordered];
    }));
    assert.equal(checks.length, 10);
    for (const [key, overflow, visible, ordered] of checks) {
      assert.ok(ordered, `${locale} ${width}px ${key}: values out of order`);
      assert.ok(overflow <= 1 && visible, `${locale} ${width}px ${key}: overflow=${overflow}, visible=${visible}`);
    }
  }
  assert.deepEqual(errors, []);
  await ctx.close();
  console.log(`PASS ${locale}: archive (${events} events), PS4, streamers, R6, counters, search, 10 sorts × ${widths.length} widths`);
}

try {
  for (const locale of ['ru-RU', 'en-US']) await check(locale);
} finally {
  await browser.close();
}
