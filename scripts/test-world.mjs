// Offline end-to-end tests: run with node --test scripts/test-world.mjs.
// The actual collector runs in a fresh temporary directory with a fake FACEIT API.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const collector = new URL("./build-world.mjs", import.meta.url);
const previous = '{"updatedAt":123,"total":2,"games":{"cs2":[{"rank":1},{"rank":2}],"rainbow_6":[]}}\n';

// This module is loaded before the collector and intercepts every fetch, so
// none of these tests contact FACEIT. Shorten the collector's retry waits.
const mock = `
const scenario = process.env.WORLD_TEST_SCENARIO;
let pageAttempts = 0, profileAttempts = 0;
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, _ms, ...args) => realSetTimeout(fn, 0, ...args);
const role = "verified";
const member = (id, roles) => ({ user_id: id, nickname: id, roles });
const response = (status, body) => new Response(JSON.stringify(body), { status });

globalThis.fetch = async (url) => {
  const target = new URL(url);
  if (target.origin !== "https://open.faceit.com") throw Error("Unexpected origin");
  const endpoint = target.pathname.replace("/data/v4", "");
  if (endpoint === "/hubs/test-hub/roles") {
    return response(200, { items: [{ name: "FPS Girls CS", role_id: role }] });
  }
  if (endpoint === "/hubs/test-hub/members") {
    const offset = target.searchParams.get("offset");
    if (scenario === "pageCap") {
      return response(200, {items: Array.from({length: 50}, (_, i) =>
        offset === "0" && i === 0 ? member("alpha", [role]) : member(offset + "-" + i, []))});
    }
    if (offset === "0") {
      return response(200, { items: [member("alpha", [role]),
        ...Array.from({length: 49}, (_, i) => member("other-" + i, []))] });
    }
    if (offset === "50") {
      if (scenario === "page429" || (scenario === "retrySuccess" && pageAttempts++ === 0)) return response(429, {});
      if (scenario === "page404") return response(404, {});
      if (scenario === "pageMalformed") return response(200, {});
      return response(200, { items: [member("beta", [role])] });
    }
  }
  if (endpoint === "/players/alpha" || endpoint === "/players/beta") {
    const id = endpoint.split("/").at(-1);
    if (id === "beta" && (scenario === "profile503" || (scenario === "retrySuccess" && profileAttempts++ === 0))) return response(503, {});
    if (id === "beta" && scenario === "profile429") return response(429, {});
    if (id === "beta" && scenario === "profile404") return response(404, {});
    return response(200, { nickname: id, country: "de",
      games: { cs2: { faceit_elo: id === "beta" ? 2100 : 1700, skill_level: 9 } } });
  }
  if (endpoint === "/players/alpha/stats/cs2" || endpoint === "/players/beta/stats/cs2") {
    if (scenario === "stats429") return response(429, {});
    return response(200, { lifetime: { Matches: "100", Wins: "60" } });
  }
  throw Error("Unexpected request " + target.pathname);
};
`;

async function run(scenario) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "world-test-"));
  try {
    const scripts = path.join(root, "scripts");
    await fs.mkdir(scripts);
    const entry = path.join(scripts, "build-world.mjs");
    const preload = path.join(root, "mock.mjs");
    const output = path.join(root, "world.json");
    await fs.copyFile(collector, entry);
    await fs.writeFile(preload, mock);
    await fs.writeFile(output, previous);
    const result = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, entry], {
      encoding: "utf8", timeout: 10000,
      env: { FACEIT_API_KEY: "offline-test-key",
        FACEIT_HUB_ID: "test-hub", WORLD_TEST_SCENARIO: scenario }
    });
    assert.ifError(result.error);
    return { ...result, output: await fs.readFile(output, "utf8") };
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

test("successful multi-page collection includes only verified roles, sorted by Elo", async () => {
  const result = await run("ok");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.output);
  assert.equal(data.total, 2);
  assert.deepEqual(data.games.cs2.map(row => [row.rank, row.playerId, row.elo]),
    [[1, "beta", 2100], [2, "alpha", 1700]]);
  assert.equal(data.games.cs2[0].matches, 100);
});

// A loader error also exits with 1 and leaves the old file intact. Check the collector's failure.
const failures = {
  page429: /Сбой сборки: FACEIT 429 .*members\?offset=50/,
  page404: /Сбой сборки: FACEIT: отсутствует список участников хаба \(offset=50\)/,
  pageMalformed: /Сбой сборки: FACEIT: отсутствует список участников хаба \(offset=50\)/,
  pageCap: /Сбой сборки: FACEIT: достигнут предел пагинации/,
  profile503: /Сбой сборки: Не удалось получить профили: 1\b/,
  profile429: /Сбой сборки: Не удалось получить профили: 1\b/,
};

for (const [scenario, failure] of Object.entries(failures)) {
  test(scenario + ": abort and preserve previous snapshot byte-for-byte", async () => {
    const result = await run(scenario);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, failure);
    assert.equal(result.output, previous);
  });
}

test("temporary 429 and 503 recover on retry without losing players", async () => {
  const result = await run("retrySuccess");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.output);
  assert.deepEqual(data.games.cs2.map(row => row.playerId), ["beta", "alpha"]);
});

test("optional stats outage still allows a complete ELO ranking", async () => {
  const result = await run("stats429");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.output);
  assert.equal(data.total, 2);
  assert.equal(data.games.cs2.length, 2);
  assert.equal(data.games.cs2[0].matches, null);
});

test("a confirmed missing player profile can still be omitted", async () => {
  const result = await run("profile404");
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.output);
  assert.equal(data.total, 1);
  assert.equal(data.games.cs2[0].playerId, "alpha");
});
