import test from "node:test";
import assert from "node:assert/strict";
import { addRound, bigLeft, COUNTS, growth, layout, newPartner, newRound, normalizeUrchin, openBed, patches, pick, PICK,
  queuePick, randomFrom, reachFor, ROUND, stepPartner, stepRound, urchinKey, urchinOpen, urchinStore } from "../site/studies/captain-dive/urchin-rules.mjs";
import { clearPassage, nearestTouch, swimRoute } from "../site/studies/captain-dive/urchin-touch.mjs";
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

test("only large urchins take a place in the queue, and each is taken once in touch order", () => {
  const round = newRound(randomFrom(3));
  for (const kind of ["small", "abalone"]) {
    const t = round.things.find(t => t.kind === kind);
    assert.equal(queuePick(round, t), false);
    assert.equal(t.gone, false);
    assert.equal(round.mine, 0);
    assert.equal(round.wait, 0);
  }
  const [a, b] = round.things.filter(t => t.kind === "big");
  assert(queuePick(round, b));
  assert(queuePick(round, a));
  assert.equal(queuePick(round, b), false);
  assert.deepEqual(round.queue, [b, a]);
  assert.equal(pick(round), b);
  assert.equal(pick(round), null);
  stepRound(round, PICK + .01);
  assert.equal(pick(round), a);
  assert.equal(round.mine, 2);
  assert(a.gone && b.gone);
  assert.equal(queuePick(round, b), false);
  assert.equal(pick(round), null);
});

test("keyboard reach never depends on facing or takes items on its own", () => {
  const round = newRound(randomFrom(5));
  const target = round.things.find(t => t.kind === "big");
  assert.equal(reachFor(round, { ...target, heading: Math.PI }), target);
  assert.equal(pick(round), null);
  assert.equal(reachFor(round, { x: 40, z: 40 }), null);
});

test("a 44px tap area chooses the nearer visible animal even when it stays behind", () => {
  const big = { kind: "big" }, abalone = { kind: "abalone" };
  const spots = [{ thing: big, x: 100, y: 100 }, { thing: abalone, x: 127, y: 100 }];
  assert.equal(nearestTouch(spots, 78, 100), big);
  assert.equal(nearestTouch(spots, 77, 100), null);
  assert.equal(nearestTouch(spots, 110, 100), big);
  assert.equal(nearestTouch(spots, 117, 100), abalone);
  big.gone = true;
  assert.equal(nearestTouch(spots, 102, 100), null);
});

test("the swim takes clear legs around an outcrop and stops beside a tapped rock", () => {
  const from = { x: -7.7, z: -6.9 }, to = { x: -3, z: -6.9 };
  assert.equal(clearPassage(from, to), false);
  const route = swimRoute(from, to);
  assert(route.length > 1);
  assert.deepEqual(route.at(-1), to);
  assert(route.every((point, i) => clearPassage(route[i - 1] ?? from, point)));
  const rock = { x: -5.25, z: -6.9 }, aroundRock = swimRoute(from, rock);
  assert(aroundRock.length);
  assert(gap(aroundRock.at(-1), rock) > .9);
  assert(aroundRock.every((point, i) => clearPassage(aroundRock[i - 1] ?? from, point)));
});

test("the haenyeo gives up a goal when the captain has already selected it", () => {
  const round = newRound(randomFrom(10)), partner = newPartner(round), captain = { x: -4, z: -4 };
  stepPartner(partner, captain, .016);
  const first = partner.goal;
  assert(queuePick(round, first));
  for (let i = 0; i < 60 * 30; i++) stepPartner(partner, captain, 1 / 60);
  assert(!first.gone);
  assert(round.theirs > 0);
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
