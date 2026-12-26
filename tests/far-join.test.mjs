import test from "node:test";
import assert from "node:assert/strict";
import { chapter4Finished, chapter4Key, chapter5Key, farAddress, farStore, nextStage, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid49";
import { entryPlan } from "../site/studies/captain-dive/reef-entry.mjs?v=kid49";

const memory = entries => {
  const map = new Map(Object.entries(entries).map(([k, v]) => [k, JSON.stringify(v)]));
  const store = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
  return () => store;
};
const done4 = { phase: 14, found: Array(5).fill(true), planted: Array(5).fill(true), grow: 36, photo: true };
const done5 = { stage: 14, ship: { knots: [1,1,1], barnacles: Array.from({ length: 5 }, () => [1,1,1]), anchor: 1 },
  turtle: [1,1,1], fins: [1,1,1,0,0,0], found: true, leap: true };

test("the deck offers the farther sea only after chapter 4, then a return trip", () => {
  assert.equal(farAddress(memory({})), null);
  assert.equal(farAddress(memory({ [chapter4Key]: { ...done4, phase: 13 } })), null);
  assert.equal(farAddress(memory({ [chapter4Key]: done4 })), "far.html");
  assert.equal(farAddress(memory({ [chapter4Key]: done4, [chapter5Key]: { ...done5, stage: 9 } })), "far.html");
  assert.equal(farAddress(memory({ [chapter4Key]: done4, [chapter5Key]: done5 })), "far.html?revisit=1");
});
test("every chapter 4 trial can continue, without unlocking the real game", () => {
  for (const part of ["", "-find", "-grow", "-plant", "-return", "-end"]) {
    const storage = memory({ [chapter4Key + part]: done4 });
    assert.equal(chapter4Finished(storage, true), true, part);
    assert.equal(farAddress(storage, true), "far.html?chapter=5");
    if (part) assert.equal(chapter4Finished(storage, false), false, part);
  }
});
test("a return trip skips the ending and starts afresh once finished", () => {
  assert.equal(nextStage(stage.turtle, true), stage.dolphin);
  assert.equal(nextStage(stage.dolphin, true), stage.buoy);
  assert.equal(nextStage(stage.buoy, true), stage.done);
  for (let i = 0; i < stage.done; i++) assert.equal(nextStage(i), i + 1);
  const storage = memory({ [chapter5Key]: done5, [chapter5Key + "-revisit"]: done5 });
  const again = farStore(storage, { revisit: true }).read();
  assert.equal(again.stage, stage.turtle);
  assert.deepEqual(again.turtle, [0,0,0]);
  assert.equal(farStore(storage, {}).read().stage, stage.done);
});
test("coming back from the farther sea lands on the deck, not the cover", () => {
  const reef = "https://example.test/studies/captain-dive/reef.html";
  assert.equal(entryPlan(reef, reef.replace("reef", "far")).cover, false);
  assert.equal(entryPlan(reef, reef.replace("reef", "tank")).cover, false);
  assert.equal(entryPlan(reef, "").cover, true);
  assert.equal(entryPlan(reef, "https://other.test/studies/captain-dive/far.html").cover, true);
});
