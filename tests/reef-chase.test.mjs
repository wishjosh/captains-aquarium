import test from "node:test";
import assert from "node:assert/strict";
import { CHASE, blockScene, chaseClear, chaseLane, newChase, refuges, stepChase } from "../site/studies/captain-dive/reef-chase.mjs";
import { touch } from "../site/studies/captain-dive/kid-brace.mjs?v=kid45";
import { beginGuard } from "../site/studies/captain-dive/kid-guard.mjs?v=kid45";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid45";
import { Group } from "../site/studies/faceted-habitat/runtime/vendor/three.module.js";
import { deltaAngle } from "../site/studies/captain-dive/reef-motion.mjs";

const tick = .02;
const far = { x: -20, z: -75, y: -15 };
const wait = (state, phase, player, limit = 250) => {
  for (let i = 0; i < limit && state.phase !== phase; i++) stepChase(state, player, tick);
  assert.equal(state.phase, phase);
};

// Braced against the fish, arms and legs wide: only so is it stopped (kid-guard.mjs).
const braced = (player, fish) => (beginGuard(player, fish), player);

function intercept(state) {
  const { from, to, length } = state.route;
  const t = 4.4 / length;
  const player = braced({
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  }, from);
  wait(state, "dash", player);
  wait(state, "block", player, 40);
  // It has run up to the captain: stopped at arm's length, not from a way off.
  assert.ok(distance(state.pos, from) >= 2.7 && distance(state.pos, player) <= CHASE.guardReach + 1e-9);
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
  assert.ok(travel >= 14);
  const third = state.pos;
  assert.equal(state.third, true);
  wait(state, "pose", far);
  assert.deepEqual(state.pos, third);
  // Tired out, it waits for the picture while the captain is by it, and only then leaves.
  const beside = { ...state.pos, x: state.pos.x + 3 };
  for (let i = 0; i < 1500; i++) stepChase(state, beside, tick);
  assert.equal(state.phase, "pose");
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
        // Braced or not, from behind there is nothing to stop.
        assert.notEqual(stepChase(state, {
          x: x - Math.sin(heading), y, z: z - Math.cos(heading), guard: miss % 2 ? { on: true } : null,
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

test("a braced captain on the way it shows is not turned from: it comes as shown and is stopped, close in or far along", () => {
  for (const pos of refuges) for (const d of [1.5, 2.1, 2.9, 4.4]) {
    const state = newChase(() => .4);
    state.pos = pos;
    wait(state, "tell", pos);
    const first = state.route;
    if (d > first.length) continue;
    const camper = braced({ ...pos, x: pos.x + d * Math.sin(first.heading), z: pos.z + d * Math.cos(first.heading) }, pos);
    let event = null;
    for (let i = 0; i < 400 && event !== "block"; i++) {
      event = stepChase(state, camper, tick);
      assert.notEqual(event, "turn");
      assert.notEqual(event, "miss");
    }
    assert.equal(event, "block");
    assert.equal(state.route, first);
    assert.equal(state.round, 1);
    // Stopped anywhere, it still finds a way to leave by.
    assert.ok(state.escape && state.escape.to !== first.to && state.escape.length > 0);
  }
});

test("floating on its way without the stance never stops it, wherever along the way; braced there, it does", () => {
  for (const ahead of [2, 3.95, 4.4, 5.6]) for (const side of [0, .5, -.92, 1.4]) for (const on of [false, true]) {
    const state = newChase(() => .2);
    wait(state, "tell", { ...state.pos, z: state.pos.z + 3.7 });
    const { from, to, length, heading } = state.route, x = Math.sin(heading), z = Math.cos(heading);
    const player = { x: from.x + x * ahead + z * side, y: from.y + (to.y - from.y) * ahead / length, z: from.z + z * ahead - x * side };
    // The stance is taken while it still looks that way.
    if (on) braced(player, state.pos);
    wait(state, "dash", player);
    const events = [];
    for (let i = 0; i < 200 && !events.length; i++) {
      const event = stepChase(state, player, tick);
      if (event) events.push(event);
    }
    assert.deepEqual(events, [on ? "block" : "miss"], ahead + "/" + side + " " + on);
  }
  // Beyond the open arms it is past, braced or not.
  for (const side of [1.7, -2.2]) {
    const state = newChase(() => .2);
    wait(state, "tell", { ...state.pos, z: state.pos.z + 3.7 });
    const { from, heading } = state.route, x = Math.sin(heading), z = Math.cos(heading);
    const player = braced({ x: from.x + x * 4.4 + z * side, y: from.y, z: from.z + z * 4.4 - x * side }, from);
    wait(state, "miss", player);
  }
});

test("the way lights up only once the head has turned, runs from the fish to where it is going, and shortens as it comes", () => {
  const state = newChase(() => .2);
  assert.equal(chaseLane(state), null);
  wait(state, "tell", { ...state.pos, z: state.pos.z + 3.7 });
  assert.ok(CHASE.shows > CHASE.turn && CHASE.shows < Math.min(...CHASE.tells) - .5);
  let shown = null, lengths = [];
  while (["tell", "dash"].includes(state.phase)) {
    const way = chaseLane(state), phase = state.phase, time = state.time;
    if (phase === "tell") assert.equal(!!way, time >= CHASE.shows, "" + time);
    if (way) {
      shown ??= state.time;
      const { to } = state.route, first = way[0], last = way.at(-1);
      assert.ok(distance(first, state.pos) < 1e-9 && distance(last, to) < 1e-9);
      // Just under its belly, so it lies where the eye sees the fish go.
      assert.ok(first.y < state.pos.y - .4 && first.y > state.pos.y - .8);
      for (let i = 1; i < way.length; i++) assert.ok(distance(way[i], way[i - 1]) <= .5 + 1e-9);
      if (phase === "dash") lengths.push(distance(first, last));
    }
    stepChase(state, far, tick);
  }
  assert.ok(shown != null && lengths.length > 20);
  for (let i = 1; i < lengths.length; i++) assert.ok(lengths[i] < lengths[i - 1]);
  assert.equal(chaseLane(state), null);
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

test("a block is drawn as a bump: one blow, the fish held off the swimmer, and back on its rules as it leaves", () => {
  const body = reefSizes[8];
  let blocks = 0;
  for (const ahead of [2, 3.95, 4.4, 5, 5.6]) for (const side of [0, .5, -.92, 1.4]) {
    const state = newChase(() => .2);
    wait(state, "tell", { ...state.pos, z: state.pos.z + 3.7 });
    const { from, to, length, heading } = state.route, x = Math.sin(heading), z = Math.cos(heading);
    // The swimmer faces the fish coming, as one who has cut ahead does.
    const player = { x: from.x + x * ahead + z * side, y: from.y + (to.y - from.y) * ahead / length, z: from.z + z * ahead - x * side,
      heading: -heading };
    braced(player, state.pos);
    wait(state, "dash", player);
    const fish = { node: new Group(), baseScale: { x: 1, y: 1, z: 1 }, heading: 0 }, blows = [];
    const scene = blockScene(fish, hit => blows.push(hit));
    let event = null;
    for (let i = 0; i < 60 && event !== "block"; i++) event = stepChase(state, player, tick);
    if (event !== "block") continue;
    blocks++;
    scene.begin(state, player);
    const drawn = () => {
      const pin = (1 - fish.node.scale.z) * body.front, h = fish.heading;
      return { x: fish.node.position.x - Math.sin(h) * pin, z: fish.node.position.z - Math.cos(h) * pin };
    };
    let last = drawn(), left = 0;
    for (let i = 0; i < 120; i++) {
      if (i) stepChase(state, player, tick);
      scene.paint(state, player, tick);
      const now = drawn(), label = `${ahead}/${side} ${state.phase} ${i}`;
      if (state.phase === "block") {
        assert.ok(touch(now, fish.heading, body, player).share <= .05, "overlap " + label);
        // It does not run on past the swimmer it met.
        assert.ok((now.x - player.x) * x + (now.z - player.z) * z < .3, "past " + label);
      }
      if (state.phase === "escape") left += tick;
      if (left > .3) assert.ok(distance(fish.node.position, state.pos) < 1e-6, "off its rules " + label);
      if (i) assert.ok(distance(now, last) < .9, "leap " + label);
      last = now;
    }
    assert.equal(blows.length, 1, "one blow " + ahead + "/" + side);
    assert.equal(blows[0].kind, "front");
    assert.ok(Math.abs(Math.hypot(blows[0].nx, blows[0].nz) - 1) < 1e-6);
  }
  assert.equal(blocks, 20);
});
