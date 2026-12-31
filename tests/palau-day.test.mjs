import test from "node:test";
import assert from "node:assert/strict";
import { clearJourney, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid73";
import * as R from "../site/studies/captain-dive/palau-rules.mjs?v=kid73";

const box = (first = {}) => { const kept = new Map(Object.entries(first)); return { kept, getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k), get length() { return kept.size; }, key: i => [...kept.keys()][i] }; };
const read = shop => JSON.parse(shop.getItem(R.palauKey));
const day = (id, extra = {}) => { const record = R.againRecord(id); return { ...record, day: { ...record.day, ...extra } }; };

test("the night count keeps none, one and five, and none is not the same as not yet", () => {
  assert.equal("seen" in R.againRecord("again").day, false);
  for (const seen of [0, 1, 5]) {
    const shop = box(), store = R.palauStore(() => shop);
    const after = store.write(R.finish(day("again"), "again", { seen }));
    assert.equal(after.day.seen, seen);
    assert.equal(after.day.step, "swap");
    // Read again from what was kept, with the step lost too.
    assert.equal(R.palauStore(() => shop).read().day.seen, seen);
    const lost = read(shop);
    delete lost.day.step;
    assert.equal(R.normalize(lost).day.step, "swap");
    assert.equal(R.normalize(lost).day.seen, seen);
  }
  // Another window that has not been there yet does not take the nought away, nor does it make one.
  const none = R.finish(day("again"), "again", { seen: 0 });
  assert.equal(R.together(none, R.againRecord("night")).day.seen, 0);
  assert.equal("seen" in R.together(R.againRecord("night"), R.againRecord("again")).day, false);
});

test("the scenes follow one another, each with two parts, and a challenge may be left", () => {
  let record = R.normalize(null);
  for (const [i, scene] of R.scenes.entries()) {
    assert.deepEqual([record.day.step, record.day.part], [scene.id, 0]);
    record = R.heard(record, scene.id);
    assert.deepEqual([record.day.step, record.day.part], [scene.id, 1]);
    assert.equal(R.finish(record, R.scenes[(i + 1) % R.scenes.length].id), record, "another scene's end changes nothing");
    record = R.finish(record, scene.id, { ...(scene.skip && { skipped: true }), counted: 7, scattered: 2, seen: 3 });
  }
  assert.equal(R.finished(record), true);
  for (const id of R.challenges) assert.equal(record.day[id], "skipped");
  assert.deepEqual(Object.keys(record.day.met).sort(), R.speciesIds.filter(id => !["dugong", "mandarin"].includes(id)).sort());
});

test("what was done so well that the challenge is managed too is not asked again", () => {
  const counted = R.finish(day("count"), "count", { counted: 7, scattered: 0 });
  assert.deepEqual([counted.day.whole, counted.day.step], ["found", "afternoon"]);
  const back = R.finish(day("afternoon"), "afternoon", { pushed: 0 });
  assert.deepEqual([back.day.still, back.day.step], ["found", "night"]);
  assert.equal(R.finish(day("count"), "count", { counted: 6, scattered: 1 }).day.step, "whole");
});

test("a broken record is made whole from what it still shows", () => {
  for (const bad of [null, 3, "x", [], {}, { day: null }, { day: [] }, { day: { step: "nowhere", part: -4 } }]) assert.deepEqual(R.normalize(bad).day, { step: "promise", part: 0 });
  const mended = R.normalize({ keep: 1, day: { step: "count", part: 9, met: ["wrasse", "unicorn"], named: [[[5, 5], [300, -2]], "x", [[1, 1]]], placed: 80, spots: [{ x: 1.23456, z: 2 }, { x: "a" }, null], cells: { morning: 1, night: [[1, 2], [1], "x"] }, trail: "maybe", later: 7 } });
  assert.equal(mended.keep, 1);
  assert.equal(mended.day.later, 7);
  assert.deepEqual(mended.day.named, [[[5, 5], [99, 0]]]);
  assert.deepEqual([mended.day.placed, mended.day.spots, mended.day.trail], [8, [{ x: 1.23, z: 2 }], undefined]);
  assert.deepEqual(mended.day.cells, { morning: true, night: [[1, 2]] });
  assert.equal(mended.day.step, "dawn", "the drawing of the night was made: the swap is over");
  // The proof of each scene alone brings the day to the scene after it.
  const proof = { promise: { named: [] }, cucumber: { placed: 8 }, trail: { trail: "skipped" }, morning: { cells: { morning: true } }, count: { counted: 7 }, whole: { whole: "found" }, afternoon: { cells: { afternoon: true } },
    still: { still: "skipped" }, night: { night: true }, mandarin: { mandarin: "found" }, again: { seen: 0 }, swap: { cells: { night: [] } }, dawn: { dawn: true } };
  for (const [i, scene] of R.scenes.entries()) assert.equal(R.normalize({ day: proof[scene.id] }).day.step, R.scenes[i + 1]?.id ?? "done", scene.id);
  // A creature met in a scene done again proves nothing about the day.
  assert.equal(R.normalize({ day: { step: "cucumber", met: { bumphead: {} } } }).day.step, "cucumber");
  assert.deepEqual(R.normalize(mended), mended);
});

test("two windows on one record keep the further day and all that either has", () => {
  const shop = box(), a = R.palauStore(() => shop), b = R.palauStore(() => shop);
  a.read(); b.read();
  a.write(R.finish(day("mandarin"), "mandarin", {}));
  const both = b.write(R.finish(day("mandarin"), "mandarin", { skipped: true }));
  assert.deepEqual([both.day.mandarin, both.day.step, !!both.day.met.mandarin], ["found", "again", true]);
  b.write(R.normalize({ day: { step: "trail", met: { dugong: {} } } }));
  assert.equal(read(shop).day.step, "again");
  assert.ok(read(shop).day.met.dugong);
});

test("a scene done again starts as the first time and adds only what is new", () => {
  for (const scene of R.scenes) {
    const start = R.againRecord(scene.id);
    assert.deepEqual([start.day.step, start.day.part], [scene.id, 0]);
    assert.deepEqual(R.normalize(start), start);
  }
  const done = R.againRecord("done"), shop = box({ [R.palauKey]: JSON.stringify({ ...done, day: { ...done.day, seen: 3 } }) }), store = R.palauStore(() => shop);
  store.read();
  const before = R.againRecord("trail"), after = R.finish(before, "trail", {});
  assert.equal(store.writeReplaySightings(before, after), true);
  assert.deepEqual([read(shop).day.trail, !!read(shop).day.met.dugong, read(shop).day.step, read(shop).day.seen], ["found", true, "done", 3]);
  assert.equal(store.writeReplaySightings(before, after), false);
  const night = R.againRecord("again");
  assert.equal(store.writeReplaySightings(night, R.finish(night, "again", { seen: 5 })), false);
  assert.equal(read(shop).day.seen, 3, "the count of the first night stays");
});

test("a window left open over a fresh start writes no more", () => {
  const shop = box(), store = R.palauStore(() => shop);
  store.read();
  shop.setItem(journeyResetKey, "2");
  store.write(R.againRecord("count"));
  assert.deepEqual([store.stale, store.kept, shop.getItem(R.palauKey)], [true, false, null]);
});
test("a name of three syllables is kept whole, and one kept before is read as it was", () => {
  const stroke = (n, from = 0) => Array.from({ length: n }, (_, i) => [(from + i) % 100, (i * 7) % 100]);
  const kept = named => R.normalize(JSON.parse(JSON.stringify({ day: { step: "cucumber", named } }))).day.named;
  const name = Array.from({ length: 14 }, (_, i) => stroke(6 + i * 4, i));
  assert.deepEqual(R.finish(R.normalize(null), "promise", { lines: name }).day.named, name);
  assert.deepEqual(kept(name), name);
  const before = Array.from({ length: 8 }, (_, i) => stroke(40, i));
  assert.deepEqual(kept(before), before);
  const most = kept(Array.from({ length: 60 }, () => stroke(200)));
  assert.deepEqual([most.length, most[0].length], [R.LINES, R.BENDS]);
  assert.deepEqual([R.LINES, R.BENDS], [40, 120]);
  // Even the fullest page is small beside what the phone keeps.
  assert.ok(JSON.stringify(most).length < 60000);
});
test("the challenge of the school is managed only with every wrasse written down", () => {
  const day = id => R.againRecord(id), done = (id, result) => R.finish(day(id), id, result).day;
  assert.equal(done("count", { counted: 1, scattered: 0 }).step, "whole");
  assert.equal(done("count", { counted: 6, scattered: 0 }).whole, undefined);
  assert.equal(done("count", { counted: 7, scattered: 0 }).whole, "found");
  assert.deepEqual([done("whole", { counted: 3, whole: true }).whole, done("whole", { counted: 3, whole: true }).step], ["skipped", "afternoon"]);
  assert.equal(done("whole", { counted: 7, whole: true }).whole, "found");
});
test("on a phone that keeps nothing the day goes along in the tab, and is written down once there is room", () => {
  let full = true, text = "";
  const shop = box({ [R.palauKey]: JSON.stringify(R.againRecord("trail")) }), set = shop.setItem.bind(shop), tab = { get: () => text, set: value => { text = value; } };
  shop.setItem = (key, value) => { if (full) throw new Error("full"); set(key, value); };
  const page = () => R.palauStore(() => shop, tab), kept = () => JSON.parse(shop.getItem(R.palauKey)).day.step;
  let one = page(), record = one.write(R.finish(one.read(), "trail", { skipped: true }));
  assert.deepEqual([one.kept, record.day.step, kept()], [false, "morning", "trail"]);
  // The page of the lake, and back again.
  one = page();
  assert.equal(one.read().day.step, "morning");
  one.write(R.finish(one.read(), "morning"));
  assert.equal(page().read().day.step, "count");
  full = false;
  one = page();
  assert.deepEqual([one.read().day.step, one.kept, kept(), text], ["count", true, "count", ""]);
  // A journey begun afresh elsewhere is not filled with the old day.
  full = true;
  one.write(R.finish(one.read(), "count", { counted: 7, scattered: 0 }));
  assert.ok(text);
  full = false;
  clearJourney(false, { localStorage: shop, sessionStorage: box() });
  assert.equal(page().read().day.step, "promise");
});
