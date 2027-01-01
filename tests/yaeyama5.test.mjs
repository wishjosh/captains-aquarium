import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid74";
import * as S from "../site/studies/captain-dive/yaeyama4-rules.mjs?v=kid74";
import * as K from "../site/studies/captain-dive/yaeyama5-rules.mjs?v=kid74";
import * as L from "../site/studies/captain-dive/yaeyama5-land.mjs?v=kid74";
import { cards5, hints5, seen5, talks5, words5 } from "../site/studies/captain-dive/yaeyama5-words.mjs?v=kid74";
import { cardOf } from "../site/studies/captain-dive/yaeyama-note.mjs?v=kid74";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid74";

const whole = S.finish4(S.found(R.againRecord("summer")));
const round = record => R.normalize(JSON.parse(JSON.stringify(record)));

test("the way to Kume opens when the four chapters are over, and goes from one step to the next", () => {
  assert.equal(whole.four.step, "done");
  assert.ok(K.canStart5(whole));
  for (const early of [R.againRecord("moor"), R.againRecord("village"), R.againRecord("summer")]) {
    assert.equal(K.canStart5(early), false);
    assert.equal(K.start5(early), early, "nothing begins before its time");
  }
  let record = round(K.start5(whole));
  assert.deepEqual(record.kume, { step: "panda", part: 0 });
  assert.equal(K.start5(record), record, "what has begun goes on from where it is");
  assert.equal(K.finish5(record), record, "no step is left out");
  record = round(K.introduced(record));
  assert.deepEqual(record.kume, { step: "panda", part: 1 });
  record = round(K.looked(record));
  assert.deepEqual(record.kume, { step: "share", part: 0, seen: 7, photo: true });
  record = round(K.finish5(record));
  assert.deepEqual(record.kume, { step: "done", part: 0, seen: 7, photo: true });
  assert.equal(K.canStart5(record), false);
  assert.equal(K.COLONIES.reduce((a, b) => a + b, 0), K.SEEN);
});

test("the four chapters and their counts are the same with Kume as without it", () => {
  let record = whole;
  for (const go of [K.start5, K.introduced, K.looked, K.finish5]) {
    record = round(go(record));
    const { kume, ...rest } = record;
    assert.deepEqual(rest, round(whole));
  }
  for (const list of [R.species, record.met, record.three.met, record.four.met]) assert.ok(!Object.hasOwn(list, "panda"));
});

test("a record that was cut short or mixed up is put right and never goes back", () => {
  const read = kume => R.normalize({ ...whole, kume }).kume;
  assert.deepEqual(read({ step: "nowhere" }), { step: "panda", part: 0 });
  assert.deepEqual(read({ step: "panda", part: 9 }), { step: "panda", part: 1 });
  assert.deepEqual(read({ step: "panda", part: 1, seen: 7, photo: true }), { step: "share", part: 0, seen: 7, photo: true }, "the photograph is proof of the search");
  assert.deepEqual(read({ step: "done" }), { step: "done", part: 0, seen: 7, photo: true });
  assert.deepEqual(read({ step: "panda", part: 0, seen: 99, photo: "x" }), { step: "panda", part: 0 });
  for (const no of [null, 3, "done", []]) assert.equal(read(no), undefined);
  assert.equal(read({ step: "panda", part: 0, later: { a: 1 } }).later.a, 1, "what a later edition wrote stays");
  // Nobody comes here before the four chapters are over.
  assert.equal(R.normalize({ ...R.againRecord("village"), kume: { step: "panda", part: 1 } }).four.step, "done");
});

test("two pages open at once: the one that is further is kept, whichever is written last", () => {
  const steps = [whole, K.start5(whole)];
  for (const go of [K.introduced, K.looked, K.finish5]) steps.push(go(steps.at(-1)));
  steps.forEach((a, i) => steps.forEach((b, j) => assert.deepEqual(R.together(round(a), round(b)).kume, round(steps[Math.max(i, j)]).kume, `${i} ${j}`)));
});

test("each step can be played again from its beginning, with all before it done", () => {
  for (const { id, parts } of K.steps5) {
    assert.ok(K.isStep5(id));
    const record = R.againRecord(id);
    assert.equal(record.four.step, "done");
    assert.equal(record.kume.step, id);
    assert.equal(record.kume.part, 0);
    assert.equal(K.stepOver5(record, id), false);
    for (let part = 0; part < parts; part++) assert.ok(K.taskOf5({ step: id, part }).line);
  }
  assert.ok(!K.isStep5("done") && !K.isStep5("summer"));
});

test("he can swim from where he starts to the cleft, and Nagi and the wall do not stand in the way", () => {
  const g = L.ground, p = { x: L.START.x, z: L.START.z };
  assert.equal(g.blocked(p.x, p.z), null);
  assert.equal(g.blocked(L.LOOK_IN.x, L.LOOK_IN.z), null);
  let steps = 0;
  while (Math.hypot(L.LOOK_IN.x - p.x, L.LOOK_IN.z - p.z) > .1 && steps++ < 400) {
    const dx = L.LOOK_IN.x - p.x, dz = L.LOOK_IN.z - p.z, d = Math.hypot(dx, dz);
    p.x += dx / d * .06; p.z += dz / d * .06;
    g.keepClear(p);
  }
  assert.ok(steps < 200, "straight there");
  // From anywhere he may be, the wall holds him off and lets him go again.
  for (let x = -8; x <= 8; x += .5) for (let z = -6; z <= 8; z += .5) {
    const q = { x, z };
    for (let i = 0; i < 80; i++) g.keepClear(q);
    assert.equal(g.blocked(q.x, q.z), null, `${x} ${z}`);
    assert.ok(q.z > L.wallAt(q.x) && q.x >= L.FIELD.west && q.x <= L.FIELD.east && q.z <= L.FIELD.south);
  }
  assert.ok(Math.hypot(L.NAGI.x - L.LOOK_IN.x, L.NAGI.z - L.LOOK_IN.z) > L.LOOK_IN.reach, "Nagi is not where one looks in from");
  assert.ok(L.bottom(0, 0) > -.3 && L.bottom(0, 6) < L.DEEP + .5, "a shelf, and the deep before it");
});

test("what is said keeps to the paper, tells no dive spot and frightens nobody", () => {
  const all = JSON.stringify([talks5, cards5, seen5, words5, hints5, K.steps5, K.species5, ["panda", "share"].flatMap(step => [0, 1].slice(0, K.steps5.find(s => s.id === step).parts).map(part => K.taskOf5({ step, part })))]);
  assert.match(all, /동물이에요/);
  assert.match(all, /구메섬/);
  for (const word of ["멸종", "희귀", "사라", "독이", "맛", "잡", "친구", "식구", "가족", "겨울에만"]) assert.ok(!all.includes(word), word);
  for (const lines of Object.values(talks5)) for (const [who, line] of lines) { assert.ok(["morgan", "nagi", "kid"].includes(who)); assert.ok(line.length <= 60, line); }
  assert.equal(cards5.panda.latin, "Clavelina ossipandae");
  assert.equal(typeof cardOf, "function");
});

test("the check room opens each step of Kume, and its styles and pictures keep to their own names", () => {
  assert.ok(groups.some(g => g.id === "kume"));
  const mine = items.filter(item => !item.seed?.seaStep && item.group === "kume");
  assert.equal(mine.length, K.steps5.length);
  for (const [i, item] of mine.entries()) {
    assert.match(item.path ?? item.url ?? item.page ?? JSON.stringify(item), /yaeyama\.html\?sea=kume/);
    const record = JSON.parse(makeRecords(item).localStorage.get(R.yaeyamaKey));
    assert.equal(record.kume.step, K.steps5[i].id);
    assert.equal(record.four.step, "done");
  }
  // The card and the hand scene are loaded into one page: neither may style the other's parts.
  const css = name => new Set(readFileSync(new URL(`../site/studies/captain-dive/${name}`, import.meta.url), "utf8").match(/\.kume-[a-z]+/g));
  const card = css("yaeyama5.css"), look = css("yaeyama5-look.css");
  for (const name of card) assert.ok(!look.has(name), name);
  assert.doesNotMatch(readFileSync(new URL("../site/studies/captain-dive/yaeyama5.css", import.meta.url), "utf8").replace(/#(start-kume|sheet)\b/g, ""), /#[0-9a-f]{3,8}\b/i);
});

test("chapter four is left for Kume and come back to: what it had broken off can be fetched again", () => {
  const source = readFileSync(new URL("../site/studies/captain-dive/yaeyama4-play.mjs", import.meta.url), "utf8"), leave = source.match(/^    leave\(\) \{.*\},$/m)?.[0] ?? "";
  assert.match(leave, /controller\.abort\(\); scene = null;/, "a new scene begins when he is back");
  assert.doesNotMatch(source, /createCast4\(view, cast, /, "nothing breaks off its cast for good");
});
