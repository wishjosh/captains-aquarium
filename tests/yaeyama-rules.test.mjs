// Chapter one of Yaeyama: the order of its steps, its record, and what to do now.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid72";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid72";
import { restoreKey } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid72";
import { blueTalk } from "../site/studies/captain-dive/yaeyama-words.mjs?v=kid72";
import { plateTalk } from "../site/studies/captain-dive/yaeyama4-words.mjs?v=kid72";
import { collect, keepWords, replace, snapshot, summary } from "../site/studies/captain-dive/reef-keep.mjs?v=kid72";

const SHEET = { branch: 2, table: 1, mound: 3, temp: 28 };
// The whole chapter by its rules, as a list of [step while doing it, what was done].
function run(record, path = []) {
  const go = (name, next) => { path.push([record.step, name]); record = R.normalize(JSON.parse(JSON.stringify(next))); };
  go("arrive", R.arrived(record));
  for (const [id, cm] of [["porcupine", 17], ["linckia", null], ["goatfish", 18]]) { go(id, R.meet(record, id, cm)); go("carry " + id, R.carry(record, id)); }
  go("coral", R.drawCorals(record, SHEET));
  go("getto", R.plantGetto(record));
  go("clam", R.placeClams(record));
  go("wrong", R.findBlue(record, "coelestis"));
  go("blue", R.findBlue(record, "cyanea"));
  go("turtle", R.photographTurtle(record));
  go("tide", R.liftShoal(record));
  go("end", R.finish(record));
  return record;
}
function storage(options = {}) {
  const items = new Map(Object.entries(options.items ?? {})), written = [];
  return { items, written, getItem: key => items.get(key) ?? null, setItem(key, value) { if (options.full) throw new Error("full"); written.push(key); if (!options.deaf) items.set(key, value); } };
}

test("the nine steps follow one another and each leaves its mark", () => {
  assert.equal(R.steps.length, 9);
  const path = [], record = run(R.normalize(null), path);
  assert.deepEqual([...new Set(path.map(([step]) => step))], R.steps.map(step => step.id));
  assert.equal(record.step, "done");
  assert.ok(R.finished(record));
  assert.deepEqual(Object.keys(record.met).sort(), [...R.speciesIds].sort(), "all eight cards");
  assert.deepEqual(record.carried, ["goatfish", "porcupine", "rabbitfish"], "three come along, in the order of the notebook");
  assert.deepEqual(record.met.goatfish, { cm: 18 });
  assert.deepEqual(record.corals["1"], SHEET);
  assert.deepEqual(record.clams, { placed: 10, net: true });
  assert.equal(record.getto, 3);
  assert.equal(record.blue, "found");
});
test("the pool's guests may be met in any order, and the step waits for all three", () => {
  for (const order of [["goatfish", "porcupine", "linckia"], ["linckia", "goatfish", "porcupine"], ["porcupine", "linckia", "goatfish"]]) {
    let record = R.arrived(R.normalize(null));
    order.forEach((id, i) => {
      assert.equal(record.step, "pool");
      const task = R.taskOf(record, { who: id });
      assert.equal(task.who, id);
      assert.deepEqual(task.count, [i, 3]);
      record = R.meet(record, id, 12);
    });
    assert.equal(record.step, "coral");
  }
});
test("nothing out of turn moves the chapter on, and nothing twice takes it back", () => {
  const start = R.normalize(null);
  for (const id of ["goatfish", "porcupine", "linckia"]) assert.equal(R.meet(start, id).step, "arrive");
  assert.equal(R.meet(start, "shark"), start);
  const done = run(start);
  for (const again of [R.arrived, R.plantGetto, R.placeClams, R.skipBlue, R.photographTurtle, R.liftShoal, r => R.drawCorals(r, SHEET), r => R.findBlue(r, "cyanea")]) assert.equal(again(done).step, "done");
  assert.equal(R.skipBlue(done).blue, "found", "what was found stays found");
  assert.equal(R.meet(done, "goatfish", 25).met.goatfish.cm, 18, "the first measure stays");
  assert.equal(R.carry(done, "turtle"), done, "a turtle never comes along");
  assert.equal(R.carry(start, "goatfish"), start, "nor what was not met");
});
test("the blue fish may be left for later and found another day", () => {
  let record = { ...R.normalize(null), step: "blue" };
  record = R.skipBlue(record);
  assert.equal(record.step, "turtle");
  assert.equal(record.blue, "skipped");
  record = R.findBlue({ ...record, step: "done" }, "cyanea");
  assert.equal(record.blue, "found");
  assert.equal(record.step, "done");
});
test("every broken record becomes one that can be played", () => {
  const junk = [null, undefined, 7, "x", [], [1], {}, { step: "nowhere" }, { step: 3, met: "goatfish" }, { met: ["goatfish", "x"], carried: "goatfish" },
    { met: { goatfish: { cm: 1e9 }, constructor: {} }, corals: { 1: { branch: 99 }, x: 1, 2: null } }, { clams: { placed: -4, net: "yes" }, getto: NaN }, { chapter: "two" }, { blue: true }, { __proto__: { step: "end" } }];
  for (const value of junk) {
    const record = R.normalize(value);
    assert.ok(record.step === "done" || R.orderOf(record.step) >= 0, JSON.stringify(value));
    assert.deepEqual(R.normalize(record), record, "mending twice changes nothing");
    assert.ok(R.taskOf(record).line);
    assert.equal(run(record).step, "done", "and it can be played to its end");
  }
  assert.equal(R.normalize({ met: { goatfish: {} } }).step, "pool");
  assert.equal(R.normalize({ met: { turtle: {} } }).step, "tide");
  assert.deepEqual(R.normalize({ step: "tide", carried: ["turtle", "goatfish"], met: { turtle: {} } }).carried, []);
  assert.deepEqual(R.normalize({ corals: { 1: { branch: 2 } } }).corals["1"], { branch: 2, table: 2, mound: 2, temp: 28 });
});
test("a later chapter's part of the record passes through", () => {
  const record = R.normalize({ chapter: 2, step: "whiten", shade: { posts: 3 }, met: {}, corals: { 1: SHEET, 2: SHEET } });
  assert.deepEqual(record.shade, { posts: 3 });
  assert.equal(record.chapter, 2);
  assert.equal(record.step, "done", "chapter one is over there");
  assert.deepEqual(record.corals["2"], SHEET);
});
test("Jin recalls the Jeju damselfish and kelp only with each respective record", () => {
  const data = new Map(), read = () => ({ getItem: key => data.get(key) ?? null });
  const blue = () => blueTalk(R.remembersJeju("blue", read))[1][1];
  const plate = () => plateTalk(R.remembersJeju("plates", read))[1][1];
  assert.doesNotMatch(blue(), /제주/);
  data.set(journeyKey, JSON.stringify({ counts: [0, 0, 0, 0, 0, 1] }));
  assert.match(blue(), /제주/);
  assert.doesNotMatch(plate(), /제주/);
  data.set(journeyKey, "{");
  data.set(restoreKey, JSON.stringify({ planted: [false, true] }));
  assert.doesNotMatch(blue(), /제주/);
  assert.match(plate(), /제주/);
  assert.equal(R.remembersJeju("plates", () => { throw Error("blocked"); }), false);
});

test("the store reads its own key only, and goes on when it cannot write", () => {
  const jeju = { "captain-aquarium-v1": "{\"a\":1}", "captain-story-v1": "{}" };
  const shelf = storage({ items: jeju }), store = R.yaeyamaStore(() => shelf);
  assert.equal(store.read().step, "arrive");
  store.write(R.arrived(store.read()));
  assert.deepEqual([...new Set(shelf.written)], [R.yaeyamaKey]);
  for (const [key, value] of Object.entries(jeju)) assert.equal(shelf.items.get(key), value);
  assert.equal(R.yaeyamaStore(() => shelf).read().step, "pool");
  assert.ok(store.kept);
  for (const options of [{ full: true }, { deaf: true }]) {
    const bad = storage(options), store = R.yaeyamaStore(() => bad);
    store.write(R.arrived(store.read()));
    assert.equal(store.kept, false);
    assert.equal(store.read().step, "pool", "the page remembers");
  }
  const none = R.yaeyamaStore(() => { throw new Error("denied"); });
  assert.equal(none.read().step, "arrive");
  assert.equal(none.write(R.arrived(none.read())).step, "pool");
  assert.equal(none.kept, false);
  assert.equal(R.yaeyamaStore(() => storage({ items: { [R.yaeyamaKey]: "{broken" } })).read().step, "arrive");
});
test("each scene can be done again from its own start", () => {
  for (const step of R.steps) {
    const record = R.againRecord(step.id);
    assert.equal(record.step, step.id);
    assert.ok(!R.stepOver(record, step.id));
    assert.deepEqual(R.normalize(record), record);
    assert.equal(R.poolGuests.every(id => record.met[id]), R.orderOf(step.id) > R.orderOf("pool"));
  }
});
test("the words of the tasks: one short line, and none of the words this game does not use", () => {
  const records = [...R.steps.map(step => R.againRecord(step.id)), { ...R.againRecord("end"), step: "done" }];
  const lines = records.flatMap(record => [R.taskOf(record), R.taskOf(record, { there: true }), R.taskOf(record, { there: true, over: true })]).flatMap(task => [task.line, task.why]);
  lines.push(...Object.values(R.poolLines));
  for (const line of lines) {
    assert.ok(line.length <= 28, line);
    assert.doesNotMatch(line, /잡|친구|식구|가족|쉬움|어려움|\n/u);
  }
});

test("Yaeyama's record travels in the file, goes with a fresh start, and an older page left open writes no more", () => {
  const items = {}, shelf = {
    get length() { return Object.keys(items).length; }, key: i => Object.keys(items)[i] ?? null,
    getItem: name => items[name] ?? null, setItem: (name, text) => void (items[name] = String(text)), removeItem: name => void delete items[name],
  };
  const here = R.yaeyamaStore(() => shelf);
  here.write(R.meet(R.arrived(here.read()), "goatfish", 14));
  const file = collect(snapshot(shelf));
  assert.deepEqual(Object.keys(file), [R.yaeyamaKey]);
  assert.equal(file[R.yaeyamaKey], items[R.yaeyamaKey], "letter for letter");
  clearJourney(false, { localStorage: shelf, sessionStorage: { length: 0, getItem: () => null, setItem() {}, removeItem() {}, key: () => null } });
  assert.equal(items[R.yaeyamaKey], undefined);
  here.write(R.plantGetto(here.read()));
  assert.equal(items[R.yaeyamaKey], undefined);
  assert.equal(here.kept, false);
  assert.ok(here.stale, "and it can say why");
  assert.equal(keepWords.yaeyamaStory(summary(file).yaeyama), "1장 하는 중");
  assert.equal(keepWords.yaeyamaStory(summary({ [R.yaeyamaKey]: JSON.stringify(run(R.normalize(null))) }).yaeyama), "1장까지 마침");
  assert.equal(keepWords.yaeyamaStory(summary({}).yaeyama), "없음");
  const back = replace(shelf, file);
  assert.equal(back.ok, true);
  const again = R.yaeyamaStore(() => shelf);
  assert.deepEqual(again.read().met.goatfish, { cm: 14 });
  again.write(R.meet(again.read(), "porcupine", 20));
  assert.equal(again.kept, true);
});

test("of two pages open on one record, the one behind takes nothing away from the one ahead", () => {
  const items = {}, shelf = { getItem: name => items[name] ?? null, setItem: (name, text) => void (items[name] = String(text)) };
  const old = R.yaeyamaStore(() => shelf), ahead = R.yaeyamaStore(() => shelf);
  old.read();
  const done = run(ahead.read());
  ahead.write({ ...done, later: { kept: 1 } });
  const kept = items[R.yaeyamaKey];
  old.write(R.arrived(old.read()));
  assert.equal(items[R.yaeyamaKey], kept, "letter for letter");
  assert.equal(old.read().step, "done", "the older page goes on from there");
  // What only the page behind has seen is added.
  const mixed = R.together(R.normalize({ step: "getto", met: { linckia: {} }, blue: "skipped" }), R.normalize({ step: "pool", met: { goatfish: { cm: 15 }, linckia: {} }, blue: "found" }));
  assert.deepEqual([mixed.step, mixed.met, mixed.blue], ["getto", { goatfish: { cm: 15 }, linckia: {} }, "found"]);
  for (const step of R.steps) { const one = R.againRecord(step.id); assert.deepEqual(R.together(one, one), one); }
});

test("a line's face is one Nagi has, and only Nagi's lines carry one", async () => {
  const { talks } = await import("../site/studies/captain-dive/yaeyama-words.mjs?v=kid72"), { nagiFaces } = await import("../site/studies/captain-dive/yaeyama-talk.mjs?v=kid72");
  const { existsSync } = await import("node:fs");
  for (const name of Object.values(nagiFaces)) assert.ok(existsSync(new URL("../site/studies/captain-dive/" + name, import.meta.url)), name);
  const faced = Object.values(talks).flat().filter(line => line.length > 2);
  assert.ok(faced.length > 0);
  for (const [who, , face] of faced) { assert.equal(who, "nagi"); assert.ok(nagiFaces[face], face); }
});
