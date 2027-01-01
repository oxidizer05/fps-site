// Run with node --test scripts/test-counter.mjs. No production KV or network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const workerJS = source('cloudflare-worker/counter.js');
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(workerJS).toString('base64'));

test('two clicks on one invite are independent of browser IDs and frequent visits', async () => {
  const kv = new Map();
  const env = { COUNTER: { get: key => kv.get(key), put: (key, value) => kv.set(key, value) } };
  const request = async (path, method = 'GET') => {
    const req = new Request('https://fps.test/api/counter' + path, { method });
    return (await worker.fetch(req, env)).json();
  };
  const visit = () => request('/hit?vid=one_browser');
  assert.deepEqual(await visit(), { total: 1, frequent: 0 });
  for (let i = 0; i < 2; i++) await request('/click?b=join_discord', 'POST');
  await request('/click?b=unknown', 'POST');
  assert.deepEqual(await request('/clicks'), {
    home_discord: 0, home_hub: 0, join_discord: 2, join_hub: 0, board_discord: 0, board_hub: 0
  });
  assert.deepEqual(await request(''), { total: 1, frequent: 0 });
  await visit();
  assert.deepEqual(await visit(), { total: 1, frequent: 1 });
  assert.equal((await request('/clicks')).join_discord, 2);
});

async function pageCounter({ storage = new Map(), counts = { total: 5, frequent: 1 }, page = 'join' } = {}) {
  const calls = [];
  const label = { style: { display: 'none' } };
  const events = {};
  const document = {
    documentElement: { lang: 'ru' }, currentScript: { dataset: { page } },
    getElementById: () => label, querySelectorAll: () => [],
    addEventListener: (name, fn) => { events[name] = fn; }
  };
  runInNewContext(source('site-counter.js'), {
    document, window: { crypto: { randomUUID: () => 'one_browser' } },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    fetch: async (url, opts) => {
      calls.push([url, opts.method || 'GET']);
      return { ok: true, json: () => counts };
    },
    navigator: { sendBeacon: () => false }
  });
  await new Promise(resolve => setImmediate(resolve));
  const click = href => events.click({ target: { closest: () => new URL(href) } });
  return { calls, label, click };
}

test('same UTC day and unavailable storage cannot generate a new ID per page', async () => {
  const storage = new Map();
  const first = await pageCounter({ storage });
  assert.deepEqual(first.calls, [['/api/counter/hit?vid=one_browser', 'GET']]);
  assert.match(first.label.textContent, /^ID браузеров ≈ 5 · с 3\+ визитами ≈ 1$/);
  for (const shared of [storage, null]) {
    const next = await pageCounter({ storage: shared, page: 'board' });
    assert.deepEqual(next.calls, [['/api/counter', 'GET']]);
  }
});

test('only invite and club clicks use the button counters, without a visitor ID', async () => {
  const { click, calls } = await pageCounter();
  click('https://www.faceit.com/en/players/demo');
  click('https://discord.gg.example.com/demo');
  click('https://fps.test/?to=discord.gg/demo');
  click('https://discord.gg/demo');
  click('https://discord.gg/demo');
  click('https://www.faceit.com/en/club/demo');
  assert.deepEqual(calls.slice(1), [
    ['/api/counter/click?b=join_discord', 'POST'],
    ['/api/counter/click?b=join_discord', 'POST'],
    ['/api/counter/click?b=join_hub', 'POST']
  ]);
});

test('click totals or inconsistent counts cannot be displayed as visitors', async () => {
  for (const counts of [{ join_discord: 42 }, { total: 4, frequent: 5 }, { total: 2, frequent: -1 }]) {
    const { label } = await pageCounter({ counts });
    assert.equal(label.style.display, 'none');
  }
});
