import test from "node:test";
import assert from "node:assert/strict";
import { addRound, bigLeft, COUNTS, growth, layout, newPartner, newRound, normalizeUrchin, openBed, patches, pick, randomFrom,
  reachFor, ROUND, SORRY, stepPartner, stepRound, urchinKey, urchinOpen, urchinStore } from "../site/studies/captain-dive/urchin-rules.mjs";
import { clearJourney, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs";
import { phase, restoreSites } from "../site/studies/captain-dive/reef-restore-state.mjs";

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function memory() {
  const map = new Map();
  return { get length() { return map.size; }, key: i => [...map.keys()][i], getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}

test("every layout is full, on open rock, and clear of the planted beds", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const things = layout(randomFrom(seed));
    for (const kind of Object.keys(COUNTS)) assert.equal(things.filter(t => t.kind === kind).length, COUNTS[kind], seed + kind);
    for (const t of things) {
      assert(openBed(t));
      assert([...restoreSites].every(s => gap(s, t) > 1.35));
      if (t.kind !== "big") assert(things.every(o => o === t || gap(o, t) > 1), "what stays behind stands apart");
    }
  }
});

test("what stays behind costs a moment, never a count", () => {
  const round = newRound(randomFrom(3));
  for (const kind of ["small", "abalone"]) {
    const t = round.things.find(t => t.kind === kind);
    assert.equal(reachFor(round, t), t);
    assert.equal(pick(round), kind);
    assert.equal(t.gone, false);
    assert.equal(round.mine, 0);
    assert.equal(pick(round), null);
    stepRound(round, SORRY + .01);
  }
  const big = round.things.find(t => t.kind === "big");
  reachFor(round, big);
  assert.equal(pick(round), "taken");
  assert.equal(round.mine, 1);
  assert(big.gone);
  assert.equal(pick(round), null);
});

test("facing never matters and out of reach means nothing to take", () => {
  const round = newRound(randomFrom(5));
  assert.equal(reachFor(round, { x: 40, z: 40 }), null);
  assert.equal(pick(round), null);
});

test("a round lasts sixty seconds at 60 and 30 frames, or until the rock is clear", () => {
  for (const hz of [60, 30]) {
    const round = newRound(randomFrom(1));
    let steps = 0;
    while (!stepRound(round, 1 / hz)) steps++;
    assert(Math.abs(steps / hz - ROUND) < .1);
  }
  const round = newRound(randomFrom(1));
  for (const t of round.things) if (t.kind === "big") t.gone = true;
  assert.equal(stepRound(round, .02), true);
  assert(round.left > 59);
});

test("the haenyeo gathers alongside, takes only big ones and leaves the last to the captain", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const round = newRound(randomFrom(seed)), partner = newPartner(round), captain = { x: -4, z: -4 };
    for (let i = 0; i < 60 * 60; i++) {
      stepPartner(partner, captain, 1 / 60);
      assert(gap(partner, captain) > 1.2);
    }
    assert(round.theirs >= 12 && round.theirs <= 40, String(round.theirs));
    assert(round.things.every(t => t.kind === "big" || !t.gone));
    for (let i = 0; i < 60 * 300; i++) stepPartner(partner, captain, 1 / 60);
    assert(bigLeft(round) >= 14);
  }
});

test("kelp only ever grows with what was gathered", () => {
  assert(growth(0).every(v => v === 0));
  let before = growth(0);
  for (let total = 1; total < 260; total++) {
    const now = growth(total);
    assert(now.every((v, i) => v >= before[i] && v <= 1));
    before = now;
  }
  assert.equal(before.length, patches.length);
  assert(before.every(v => v === 1));
  assert(growth(45).filter(Boolean).length > growth(15).filter(Boolean).length);
});

test("the best day stays, damaged records read as none, and a restart clears it", () => {
  assert.deepEqual(addRound({ best: 30, total: 50, rounds: 2 }, 12), { best: 30, total: 62, rounds: 3 });
  assert.deepEqual(normalizeUrchin({ best: -1, total: "9", rounds: 1.5 }), { best: 0, total: 0, rounds: 0 });
  const local = memory(), session = memory(), store = urchinStore(() => local);
  store.add(21);
  assert.deepEqual(urchinStore(() => local).add(9), { best: 21, total: 30, rounds: 2 });
  clearJourney(false, { localStorage: local, sessionStorage: session });
  assert.equal(local.getItem(urchinKey), null);
  assert(local.getItem(journeyResetKey));
  // A page opened before the restart does not bring the old record back.
  store.add(5);
  assert.equal(local.getItem(urchinKey), null);
  assert.equal(urchinStore(() => { throw Error("no storage"); }).add(7).best, 7);
});

test("the call comes with the planting, not before the five beds are cleared", () => {
  assert.equal(urchinOpen(null), false);
  assert.equal(urchinOpen({ phase: phase.grow }), false);
  assert.equal(urchinOpen({ phase: phase.plant }), true);
  assert.equal(urchinOpen({ phase: phase.done }), true);
});
