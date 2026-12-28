import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid55";
import { keys, readRecords } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid55";
import { talkScenes } from "../site/studies/captain-dive/reef-past.mjs?v=kid55";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid55";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid55";
import { collect, snapshot } from "../site/studies/captain-dive/reef-keep.mjs?v=kid55";
import { readYearRecords, openedCareDay } from "../site/studies/captain-dive/reef-year.mjs?v=kid55";
import { backCloses } from "../site/studies/captain-dive/reef-guide-view.mjs?v=kid55";
import { homeParts } from "../site/studies/captain-dive/homecoming-rules.mjs?v=kid55";

const game = new URL("../site/studies/captain-dive/", import.meta.url);
const start = readFileSync(new URL("check-store.mjs", game), "utf8");

function bootstrap({ name = "", parent, records } = {}) {
  const owner = {};
  const real = { localStorage: { real: "local" }, sessionStorage: { real: "session" } };
  const frame = { name, frameElement: owner, addEventListener() {}, ...real };
  frame.window = frame;
  frame.parent = parent ?? (records ? {
    captainCheckRecords(candidate) { if (candidate === owner) return records; },
  } : frame);
  runInNewContext(start, frame);
  return { frame, real };
}

test("each game page installs practice storage before other scripts", () => {
  for (const page of readdirSync(game).filter(name => name.endsWith(".html"))) {
    const html = readFileSync(new URL(page, game), "utf8");
    assert.match(html.match(/<script\b[^>]*>/u)?.[0] ?? "", /src="check-store\.mjs\?v=kid55"/u, page);
    assert.doesNotMatch(html.match(/<script\b[^>]*>/u)?.[0] ?? "", /type="module"/u, page);
    // Should it fail to arrive, a practice page stops there instead of playing on the child's record.
    assert.match(html, /check-store\.mjs\?v=kid55" onerror="[^"]*captain-check[^"]*stop\(\)/u, page);
  }
});

test("ordinary games keep the original storage objects", () => {
  const { frame, real } = bootstrap();
  assert.equal(frame.localStorage, real.localStorage);
  assert.equal(frame.sessionStorage, real.sessionStorage);
  assert.equal(frame.captainPractice, undefined);
  const named = bootstrap({ name: "captain-check" });
  assert.equal(named.frame.localStorage, named.real.localStorage);
  assert.equal(named.frame.captainPractice, undefined);
});

test("nested practice views share records and an orphaned practice area fails closed", () => {
  const records = { localStorage: new Map(), sessionStorage: new Map() };
  const { frame } = bootstrap({ name: "captain-check", records });
  const { frame: nested, real } = bootstrap({ parent: frame });
  nested.localStorage.setItem("one", 2);
  nested.localStorage.two = "3";
  nested.sessionStorage.setItem("separate", "yes");
  assert.deepEqual(Object.keys(frame.localStorage), ["one", "two"]);
  assert.equal(frame.localStorage.key(1), "two");
  assert.equal(frame.localStorage.length, 2);
  assert.equal(frame.localStorage.getItem("one"), "2");
  assert.equal(frame.sessionStorage.getItem("separate"), "yes");
  delete frame.localStorage.two;
  assert.equal(frame.localStorage.getItem("two"), null);
  assert.equal(real.localStorage.real, "local");
  const { frame: orphan } = bootstrap({ name: "captain-check", parent: {} });
  assert.equal(orphan.localStorage.getItem("one"), null);
  assert.equal(orphan.localStorage.getItem("real"), null);
  nested.localStorage.clear();
  assert.equal(records.localStorage.size, 0);
  assert.equal(records.sessionStorage.size, 1);
});

test("reset and record transfer omit the marks key", () => {
  const { frame } = bootstrap({ name: "captain-check", records: { localStorage: new Map(), sessionStorage: new Map() } });
  frame.localStorage.setItem("captain-check-marks", "{}");
  frame.localStorage.setItem(journeyKey, '{"counts":[1]}');
  frame.sessionStorage.setItem(journeyKey, '{"counts":[0]}');
  assert.equal(Object.hasOwn(snapshot(frame.localStorage), "captain-check-marks"), false);
  assert.equal(Object.hasOwn(collect({ "captain-check-marks": "{}" }), "captain-check-marks"), false);
  clearJourney(false, frame);
  assert.equal(frame.localStorage.getItem("captain-check-marks"), "{}");
  assert.equal(frame.localStorage.getItem(journeyKey), null);
  assert.equal(frame.sessionStorage.getItem(journeyKey), null);
});

test("every talk and species has exactly one direct entry", () => {
  assert.equal(new Set(items.map(item => item.name)).size, items.length);
  assert.deepEqual(items.filter(item => item.talk).map(item => item.talk).sort(), Object.keys(talkScenes).sort());
  assert.deepEqual(items.filter(item => item.group === "fish").map(item => item.name), reefSpecies.map(species => species.name));
});

test("the game's own rules read the intended starting records", () => {
  for (const item of items) {
    const stores = makeRecords(item);
    const get = key => stores.localStorage.get(key) ?? null;
    const state = readRecords(get), year = readYearRecords({ getItem: get });
    const seed = item.seed ?? {};
    if (seed.restore !== undefined) assert.equal(state.restore.phase, seed.restore, item.name);
    if (seed.far !== undefined) assert.equal(state.far.stage, seed.far, item.name);
    if (seed.fish !== undefined) assert.equal(JSON.parse(get(keys.journey)).target, seed.fish, item.name);
    if (seed.home) assert(homeParts.includes(seed.home) && year.care.homecoming.part === seed.home, item.name);
    if (item.verify?.day) assert.equal(openedCareDay(year, item.verify.day), item.verify.day, item.name);
    if (item.done) assert(!item.done(stores), item.name + " already done");
  }
});

test("a practice page is asked for under its edition, and the game never sees that word", () => {
  const seen = [];
  const frame = {
    name: "captain-check", frameElement: {}, URL, addEventListener() {},
    location: { href: "https://game.test/dive/reef.html?deck=1&v=kid55", origin: "https://game.test" },
    history: { state: null, replaceState: (state, title, address) => seen.push(address) },
    document: { currentScript: { src: "https://game.test/dive/check-store.mjs?v=kid55" } },
    parent: { captainCheckRecords: () => ({ localStorage: new Map(), sessionStorage: new Map() }) },
  };
  frame.window = frame;
  runInNewContext(start, frame);
  assert.deepEqual(seen, ["https://game.test/dive/reef.html?deck=1"]);
  assert.equal(frame.captainPractice.fresh("tank.html?embed=1&card=3"), "https://game.test/dive/tank.html?embed=1&card=3&v=kid55");
  assert.equal(frame.captainPractice.fresh("https://elsewhere.test/a"), "https://elsewhere.test/a");
});

test("leaving for another page from an overlay takes the overlay's entry and is not called off", () => {
  const calls = [], timers = new Map();
  const host = {
    addEventListener() {}, setTimeout(run) { timers.set(1, run); return 1; }, clearTimeout(id) { timers.delete(id); },
    history: { state: null, pushState(state) { this.state = state; }, back() { calls.push("back"); } },
    location: { replace: address => calls.push("replace " + address), set href(address) { calls.push("go " + address); } },
  };
  const back = backCloses(host);
  back.opened(() => {});
  back.closed();
  back.go("tank.html?card=1");
  for (const run of timers.values()) run();
  assert.deepEqual(calls, ["replace tank.html?card=1"]);
  host.history.state = null;
  back.go("tank.html");
  assert.deepEqual(calls.slice(1), ["go tank.html"]);
});
