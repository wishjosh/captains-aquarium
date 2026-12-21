import test from "node:test";
import assert from "node:assert/strict";
import { CHASE, chaseClear, newChase, refuges, stepChase } from "../site/studies/captain-dive/reef-chase.mjs";
import { deltaAngle } from "../site/studies/captain-dive/reef-motion.mjs";

const tick = .02;
const far = { x: -20, z: -75, y: -15 };
const wait = (state, phase, player, limit = 250) => {
  for (let i = 0; i < limit && state.phase !== phase; i++) stepChase(state, player, tick);
  assert.equal(state.phase, phase);
};

function intercept(state) {
  const { from, to, length } = state.route;
  const t = 4.4 / length;
  const player = {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  };
  wait(state, "dash", player);
  wait(state, "block", player, 40);
  assert.ok(distance(state.pos, from) >= 3);
  return distance(state.pos, from);
}

const distance = (a,b) => Math.hypot(a.x - b.x, a.z - b.z);

test("a miss holds its round, three separate runs and two real escapes precede the pose", () => {
  const state = newChase(() => .2);
  wait(state, "tell", { ...state.pos, z: state.pos.z + 3.7 });
  const stations = new Set();
  let travel = 0;
  for (let i = 0; i < 3; i++) {
    assert.equal(state.round, i);
    stations.add(state.pos);
    travel += intercept(state);
    assert.equal(state.round, Math.min(2, i + 1));
    if (i === 2) break;
    const blocked = state.pos, previous = state.route;
    wait(state, "escape", far);
    assert.deepEqual(state.pos, blocked);
    assert.notEqual(state.route.to, previous.to);
    assert.ok(chaseClear(blocked, state.route.to));
    assert.ok(Math.abs(deltaAngle(previous.heading, state.heading)) > .75);
    while (state.phase === "escape") {
      const p = state.pos;
      assert.notEqual(stepChase(state, { ...p,
        x: p.x + Math.sin(state.heading), z: p.z + Math.cos(state.heading) }, tick), "block");
      assert.ok(distance(p, state.pos) <= CHASE.escapeSpeed * tick + 1e-8);
    }
    assert.equal(state.phase, "rest");
    assert.ok(distance(blocked, state.pos) >= 4);
    travel += distance(blocked, state.pos);
    for (let j = 0; j < 150; j++) stepChase(state, far, tick);
    assert.equal(state.phase, "rest");
    wait(state, "tell", state.pos);
  }
  assert.equal(stations.size, 3);
  assert.ok(travel >= 15);
  const third = state.pos;
  assert.equal(state.third, true);
  wait(state, "pose", far);
  assert.deepEqual(state.pos, third);
  wait(state, "rest", far);
  assert.equal(state.round, 2);
  assert.equal(state.third, false);
  wait(state, "tell", state.pos);
  wait(state, "miss", far);
  assert.equal(state.round, 2);
  wait(state, "tell", state.pos);
  intercept(state);
  wait(state, "pose", far);
  state.phase = "flash";
  state.time = 0;
  wait(state, "note", far);
  assert.equal(state.third, true);
});

test("the direction finishes turning before motion and every selected dash clears rock, floor and sea edge", () => {
  for (const pos of refuges) {
    for (const [x, z] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      for (const seed of [.01, .55, .99]) {
        const state = newChase(() => seed);
        state.pos = pos;
        const captain = { ...pos, x: pos.x + x * .18, z: pos.z + z * .18 };
        wait(state, "tell", captain);
        const { route } = state;
        assert.ok(chaseClear(pos, route.to));
        wait(state, "dash", far);
        assert.deepEqual(state.pos, pos);
        const heading = state.heading;
        stepChase(state, far, tick);
        const actual = Math.atan2(state.pos.x - pos.x, state.pos.z - pos.z);
        assert.ok(Math.abs(deltaAngle(heading, actual)) < 1e-8);
        wait(state, "miss", far);
        assert.deepEqual(state.pos, route.to);
      }
    }
  }
  assert.equal(chaseClear(refuges[0], { x: 34, y: -22, z: -115 }), false);
  assert.equal(chaseClear(refuges[0], { ...refuges[0], y: -30 }), false);
});

test("rear pursuit, staying still and returning from every side can all recover", () => {
  for (const [x, z] of [[2.7,0],[-2.7,0],[0,2.7],[0,-2.7]]) {
    const state = newChase(() => .5);
    // Start on this side, then reach the opening if the den face occludes it.
    const side = { ...state.pos, x: state.pos.x + x, z: state.pos.z + z };
    stepChase(state, side, tick);
    wait(state, "tell", { ...state.pos, x: state.pos.x + x / 16, z: state.pos.z + z / 16 });
    for (let miss = 1; miss <= 4; miss++) {
      wait(state, "dash", side);
      while (state.phase === "dash") {
        const { x, y, z } = state.pos, heading = state.heading;
        assert.notEqual(stepChase(state, {
          x: x - Math.sin(heading), y, z: z - Math.cos(heading),
        }, tick), "block");
      }
      assert.equal(state.round, 0);
      assert.equal(state.misses, miss);
      assert.equal(state.radio, miss >= 3);
      for (let i = 0; i < 350; i++) stepChase(state, far, tick);
      assert.equal(state.phase, "miss");
      assert.equal(state.radioLeft, 0);
      wait(state, "tell", state.pos);
    }
  }
});

test("camping near the launch triggers one full new signal and never a block", () => {
  for (const pos of refuges) {
    for (const d of [0, .5, 2.1, 2.9]) {
      const state = newChase(() => .4);
      state.pos = pos;
      wait(state, "tell", pos);
      const first = state.route;
      const camper = { ...pos, x: pos.x + d * Math.sin(first.heading), z: pos.z + d * Math.cos(first.heading) };
      let turns = 0, signal = 0;
      while (state.phase === "tell") {
        signal += tick;
        if (stepChase(state, camper, tick) === "turn") {
          assert.equal(++turns, 1);
          assert.notEqual(state.route.to, first.to);
          assert.equal(state.misses, 0);
          assert.equal(state.time, 0);
          signal = 0;
        }
      }
      assert.equal(turns, Number(d > 0));
      assert.ok(signal >= CHASE.tells[0]);
      wait(state, "miss", camper);
      assert.equal(state.round, 0);
    }
  }
});

test("a stationary approach cannot block and a second miss restores a full longer signal", () => {
  const state = newChase(() => .7);
  state.round = 1;
  for (let i = 0; i < 3; i++) {
    const stationary = { ...state.pos, z: state.pos.z + 3.6 };
    wait(state, "tell", stationary);
    let duration = 0;
    while (state.phase === "tell") {
      stepChase(state, stationary, tick);
      duration += tick;
    }
    assert.ok(duration >= CHASE.tells[1] + (i >= 2 ? .25 : 0));
    wait(state, "miss", stationary);
    assert.equal(state.misses, i + 1);
    assert.equal(state.round, 1);
    assert.equal(state.radio, i === 2);
  }
});
