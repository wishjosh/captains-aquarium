import test from "node:test";
import assert from "node:assert/strict";
import {
  GATES, WINTER, newYellowtail, stepYellowtail, wakeAt, winterEase,
} from "../site/studies/captain-dive/reef-yellowtail.mjs";

const at = (p, h = 0, speed = 0) => ({ ...p, heading: h, pace: speed ? 1 : 0,
  vx: Math.sin(h) * speed, vz: -Math.cos(h) * speed });
const guided = (s, hz, wait = true) => {
  const g = GATES[s.gate];
  if (s.mode !== "pass" || s.age < (wait ? .45 : 1.5)) return wait ? at(g.wait) : at(WINTER.center);
  const q = wakeAt(s, Math.max(0, s.run - 3.8));
  return at(q, q.h, 3.4);
};

function turn(hz, input, done, limit = 120) {
  const s = newYellowtail(), events = [];
  for (let n = 0; n < limit * hz && !done(s); n++) {
    for (const e of stepYellowtail(s, input(s, hz), 1 / hz)) events.push([e, s.gate, s.clock]);
  }
  return { s, events };
}

test("three different gates lead to a full ring and a meeting bubble at both frame rates", () => {
  const results = [];
  for (const hz of [30, 60]) {
    const { s, events } = turn(hz, guided, state => state.mode === "met" && state.bubble > .98);
    assert.deepEqual(s.cleared, [0, 1, 2]);
    assert.ok(s.bubble > .98);
    assert.equal(s.misses, 0);
    assert.ok(events.some(([event]) => event === "ring"));
    assert.equal(events.filter(([event]) => event === "hidden").length, 3);
    const cue = events.find(([event]) => event === "signal")[2], pass = events.find(([event]) => event === "pass")[2];
    assert.ok(pass - cue > 4 && pass - cue < 5);
    results.push(s.clock);
  }
  assert.ok(Math.abs(results[0] - results[1]) < .1);
});

test("a parked captain and a captain blocking the channel earn no passes", () => {
  const parked = turn(60, () => at(GATES[0].wait), () => false, 75);
  assert.equal(parked.s.cleared.length, 0);
  assert.ok(parked.s.misses >= 2 && winterEase(parked.s) >= 1);
  const center = turn(60, () => at(GATES[0]), s => s.mode === "pass");
  assert.equal(center.s.listened, false);
  assert.ok(Math.abs(center.s.detour) > 1.9);
  assert.equal(center.s.ride, 0);
});

test("a late arrival can reach the tail and earn a pass without having hidden", () => {
  const { s } = turn(60, (state, hz) => guided(state, hz, false), s => s.scored, 30);
  assert.equal(s.listened, false);
  assert.ok(s.startRide >= 1.45);
  assert.deepEqual(s.cleared, [0]);
});

test("open water by itself neither starts nor scores the activity", () => {
  const { s, events } = turn(60, () => at({ x: 21, z: -16 }, 0, 2.5), () => false, 30);
  assert.equal(s.mode, "calm");
  assert.deepEqual(events, []);
});
