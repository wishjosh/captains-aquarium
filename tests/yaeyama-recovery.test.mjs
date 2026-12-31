import test from "node:test";
import assert from "node:assert/strict";
import { againRecord, findBlue, yaeyamaKey, yaeyamaStore } from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid72";
import { meet2 } from "../site/studies/captain-dive/yaeyama2-rules.mjs?v=kid72";
import { meet3 } from "../site/studies/captain-dive/yaeyama3-rules.mjs?v=kid72";
import { journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid72";
import { retrySceneLoad, sceneLoadOnce } from "../site/studies/captain-dive/yaeyama-load.mjs?v=kid72";

test("a required scene shares an attempt, forgets each failure, and keeps its one success", async () => {
  let attempts = 0;
  const load = sceneLoadOnce(async () => {
    if (++attempts < 3) throw new Error("connection lost");
    return {};
  });
  const status = [];
  assert.equal(load(), load());
  const asset = await retrySceneLoad(load, { delay: 1, onWaiting: notice => status.push(notice) });
  assert.equal(await load(), asset);
  assert.equal(attempts, 3);
  assert.deepEqual(status, [true, false]);

  status.length = 0;
  assert.equal(await retrySceneLoad(load, { onWaiting: notice => status.push(notice) }), asset);
  assert.deepEqual(status, []);
});

test("leaving cancels a retry and silences its pending notice", async () => {
  const controller = new AbortController(), status = [];
  let attempts = 0;
  const result = await retrySceneLoad(async () => {
    attempts++;
    throw new Error("connection lost");
  }, {
    signal: controller.signal,
    onWaiting(notice) {
      status.push(notice);
      if (notice) controller.abort();
    },
  });
  assert.equal(result, undefined);
  assert.equal(attempts, 1);
  assert.deepEqual(status, [true, false]);
});

test("an in-flight result is ignored if its scene was left", async () => {
  const controller = new AbortController();
  let complete;
  const result = retrySceneLoad(() => new Promise(resolve => { complete = resolve; }), { signal: controller.signal });
  controller.abort();
  complete({ late: true });
  assert.equal(await result, undefined);
});

const finish = () => {
  const value = againRecord("summer");
  Object.assign(value.four, { step: "done", polyps: 3, page: "coral" });
  return value;
};
function storage(value) {
  const items = new Map([[yaeyamaKey, JSON.stringify(value)]]);
  return { getItem: key => items.get(key) ?? null, setItem: (key, val) => items.set(key, val) };
}

test("replay writes only missing encounters and retains values a second window has already saved", () => {
  const saved = finish(), local = storage(saved), store = yaeyamaStore(() => local);
  store.read();

  delete saved.three.met.octopus;
  delete saved.two.met.ocellaris;
  saved.two.met.clarkii = { note: "kept by another window" };
  saved.two.anemone = saved.three.octopus = "skipped";
  saved.four.future = { keep: true };
  local.setItem(yaeyamaKey, JSON.stringify(saved));

  const octopus = againRecord("octopus"), anemone = againRecord("anemone");
  assert.equal(store.writeReplaySightings(octopus, octopus), false);
  assert.equal(store.writeReplaySightings(octopus, meet3(octopus, "octopus")), true);
  const both = meet2(meet2(anemone, "clarkii"), "ocellaris");
  assert.equal(store.writeReplaySightings(anemone, both), true);
  assert.equal(store.writeReplaySightings(anemone, both), false);

  saved.three.met.octopus = {};
  saved.two.met.ocellaris = {};
  assert.deepEqual(JSON.parse(local.getItem(yaeyamaKey)), saved);
});

test("a direct replay link cannot complete an unfinished scene in the story record", () => {
  const during = againRecord("octopus");
  const local = storage(during), store = yaeyamaStore(() => local);
  assert.equal(store.writeReplaySightings(during, meet3(during, "octopus")), false);
  assert.deepEqual(JSON.parse(local.getItem(yaeyamaKey)), during);
});

test("a replay can fill a legacy sightings list and cannot write through a reset", () => {
  const saved = finish();
  saved.met = ["goatfish", "future-fish"];
  saved.blue = "skipped";
  const local = storage(saved), store = yaeyamaStore(() => local), blue = againRecord("blue");
  store.read();

  const found = findBlue(blue, "cyanea");
  assert.equal(store.writeReplaySightings(blue, found), true);
  saved.met.push("cyanea");
  assert.deepEqual(JSON.parse(local.getItem(yaeyamaKey)), saved);

  local.setItem(journeyResetKey, "1");
  assert.equal(store.writeReplaySightings(blue, findBlue(blue, "coelestis")), false);
  assert.equal(store.stale, true);
  assert.deepEqual(JSON.parse(local.getItem(yaeyamaKey)), saved);
});
