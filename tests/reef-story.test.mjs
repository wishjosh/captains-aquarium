import test from "node:test";
import assert from "node:assert/strict";
import {
  duelEntries, SPEED, WHITE_Z, fishPlace, pufferPlace, duelStation, DUEL, DUEL_STANDOFF,
  newSwimmer, initialRecord, registerReturn, routeDepth, swimFromBoat,
} from "../site/studies/captain-dive/reef-motion.mjs";
import {
  forestSpecies, forestCount, seaOpen, needsGift, showMemo, showRadio, giftScale,
  GIFT_SECONDS, LARGE, FOREST_EDGE, TURN_SECONDS, forestSwim, tremble,
} from "../site/studies/captain-dive/reef-story.mjs";

const four = registerReturn(null, [0, 1, 2, 4, 4, 4]);
const five = registerReturn(four, [5]);
const shore = registerReturn(five, [6, 7]);

test("the book counts seven distinct near-shore residents, wherever their patrol starts", () => {
  assert.deepEqual([...forestSpecies].sort(), [0, 1, 2, 4, 5, 6, 7]);
  for (const entry of duelEntries) {
    assert.equal(forestSpecies.includes(entry.s), entry.z > FOREST_EDGE);
    assert.equal([3, 8, 9, 10, 11, 12, 13, 14].includes(entry.s), entry.z <= FOREST_EDGE);
  }
  assert.equal(forestCount(four), 4);
  assert.equal(seaOpen(four), false);
  assert.equal(seaOpen(five), false);
  assert.equal(seaOpen(registerReturn(five, [6])), false);
  assert.equal(seaOpen(shore), true);
  assert.equal(needsGift(shore), true);
  // Five used to be enough: whoever already heard grandpa keeps the open sea.
  assert.equal(seaOpen(initialRecord({ ...five, giftSeen: true })), true);
  assert.equal(seaOpen(initialRecord({ ...four, giftSeen: true })), false);
  for (const id of [3, 8, 9, 14]) {
    const counts = [];
    counts[id] = 1;
    assert.equal(seaOpen(initialRecord({ counts })), true);
  }
});

test("damaged counts and story flags cannot unlock a sea or impersonate a viewing", () => {
  for (const raw of [null, {}, "bad", { counts: { 3: 1 } },
    { counts: [NaN, -1, null, "1", 0.5, {}, [], false, Infinity], giftSeen: 1,
      whiteMemoSeen: "yes", whiteRadioSeen: {} }]) {
    const r = initialRecord(raw);
    assert.equal(seaOpen(r), false);
    assert.equal(needsGift(r), false);
    assert.equal(showMemo(r, -16,0), false);
    assert.equal(showRadio(r, -36), false);
    assert.deepEqual(r, initialRecord(null));
  }
  assert.equal(seaOpen(initialRecord({ giftSeen: true })), false);
  assert.deepEqual(initialRecord({ counts: [1, 2, 3] }).counts, [1, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test("gift, first white rocks and open water each have their own trigger", () => {
  for (const old of [shore, registerReturn(null, [3]), registerReturn(null, [8])]) {
    assert.equal(needsGift(old), true);
    assert.equal(showMemo(old, WHITE_Z,0), true);
    assert.equal(showMemo(four, WHITE_Z,0),true);
    assert.equal(showMemo(four, WHITE_Z,12),false);
    assert.equal(showRadio(four,-36),false);
    const large = initialRecord({ ...old, giftSeen: true });
    assert.equal(needsGift(large), false);
    assert.equal(showMemo(large, WHITE_Z + 0.01,0), false);
    assert.equal(showMemo(large, WHITE_Z,0), true);
    const read = registerReturn({ ...large, rockMemoSeen: true }, []);
    assert.equal(showMemo(read, WHITE_Z - 1,0), false);
    assert.equal(showRadio(read, -35.99), false);
    assert.equal(showRadio(read, -36), true);
    const done = registerReturn({ ...read, kelpRadioSeen: true }, []);
    assert.equal(needsGift(done), false);
    assert.equal(showRadio(done, -37), false);
  }
  assert.equal(giftScale(0), 1);
  assert.ok(giftScale(1.2) > 1 && giftScale(1.2) < LARGE);
  assert.equal(giftScale(GIFT_SECONDS), LARGE);
});

test("the last stripey and the full puffer escape and standoff stay inside the edge", () => {
  for (const e of duelEntries.filter(e => forestSpecies.includes(e.s))) {
    for (let i = 0; i <= 60; i++) {
      const t = (2 * Math.PI * (1 + i / 60) - e.phase) / (e.pace * SPEED.factor);
      assert.ok(fishPlace(e, t).z > FOREST_EDGE);
      if (e.s !== 1) continue;
      const fish = pufferPlace(e, t, DUEL.fleeSeconds * (1 - 0.5 / SPEED.factor));
      assert.ok(fish.z - DUEL_STANDOFF > FOREST_EDGE);
      const from = { ...fish, z: FOREST_EDGE };
      const station = duelStation(fish, from);
      assert.ok(station.z > FOREST_EDGE);
    }
  }
});

test("the edge turns a held stick once, releases immediately and never interrupts a duel", () => {
  const dt = 0.02;
  const start = { ...newSwimmer(), x: 0, y: -routeDepth(FOREST_EDGE), z: FOREST_EDGE + 0.01 };
  let p = start, turns = 0;
  for (let i = 0; i < 150; i++) {
    p = forestSwim(p, 0, -1, dt);
    if (p.turnLeft === TURN_SECONDS) turns++;
    assert.ok(p.z >= FOREST_EDGE);
    if (i === 40) assert.ok(Math.cos(p.heading) < -0.98);
  }
  assert.equal(turns, 1);
  assert.ok(TURN_SECONDS < 1);
  assert.ok(Math.abs(tremble(TURN_SECONDS * 0.45)) > 0.9);
  assert.equal(tremble(0), 0);
  assert.ok(forestSwim(p, 0, 1, dt).z > p.z);
  const duel = forestSwim(start, 0, -1, dt, 0);
  assert.equal(duel.turnLeft, 0);
  assert.equal(duel.z, FOREST_EDGE);
  assert.equal(duel.heading, 0);
  swimFromBoat(start, 0, -1, dt);
  assert.ok(start.z < FOREST_EDGE);
});
