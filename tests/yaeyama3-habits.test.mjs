import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "../site/studies/captain-dive/yaeyama3-habits.mjs?v=kid59";
import * as R from "../site/studies/captain-dive/yaeyama3-rules.mjs?v=kid59";
import { blocked, bottom } from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid59";
import { newRing, stepRing } from "../site/studies/captain-dive/yaeyama-habits.mjs?v=kid59";

function stay(step, animal, c, seconds, dt = 1 / 60) {
  let seen = false;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    if (step(animal, { speed: 0, ...c }, dt)) seen = true;
  }
  return seen;
}

test("neither the sleeping fish nor the hidden octopus is met by waiting at the start", () => {
  assert.equal(stay(H.stepParrot, H.newParrot(), H.NIGHT_START, 65), false);
  assert.equal(stay(H.stepLionfish, H.newLionfish(), H.NIGHT_START, 65), false);
  for (let i = 0; i < 6; i++) {
    const o = H.newOctopus(() => (i + .5) / 6);
    assert.equal(o.index, i);
    assert.equal(stay(H.stepOctopus, o, H.SEARCH_START, 65), false);
  }
});

test("a rush wakes the parrotfish, a slow approach lowers the light, motion alone never finishes", () => {
  const p = H.newParrot(), at = H.HOLLOWS[0];
  assert.ok(H.HOLLOWS.every(q => bottom(q.x, q.z) < -.5));
  for (let i = 0; i < 24; i++) {
    H.stepParrot(p, { x: at.x, z: at.z + 3 - i * .075, speed: 4.5 }, 1 / 60);
  }
  assert.ok(p.slide && !p.watch);
  assert.equal(stay(H.stepParrot, p, at, 3), false);
  assert.equal(H.distance(p, H.HOLLOWS[1]), 0);
  const near = { x: p.x, z: p.z + 1.9 };
  assert.equal(stay(H.stepParrot, p, { ...near, speed: 1.9 }, 2), false);
  assert.equal(stay(H.stepParrot, p, near, .43), false);
  assert.ok(p.lit > 0 && p.lit < 1);
  assert.equal(stay(H.stepParrot, p, near, 1.4), true);
  assert.equal(p.lit, 1);
});

test("keeping the lionfish's path open on either bank brings it towards the light", () => {
  for (const side of [-1, 1]) {
    const f = H.newLionfish(), c = H.bank({ x: H.DEEP.x + side });
    assert.ok(bottom(H.DEEP.x, H.DEEP.z) < -1.5 && bottom(c.x, c.z) > -.6);
    assert.equal(stay(H.stepLionfish, f, { x: H.DEEP.x, z: H.DEEP.z + 1.6 }, 3), false);
    assert.equal(stay(H.stepLionfish, f, { ...c, speed: 1 }, 3), false);
    assert.equal(stay(H.stepLionfish, f, c, 2.4), true);
    assert.ok((f.x - H.DEEP.x) * side > .45 && H.distance(c, f) > 1.25);
    assert.equal(f.spread, 1);
  }
});

test("a stop at the side of the patrol cannot also earn the sleeper's card", () => {
  for (const hollow of H.HOLLOWS) {
    const p = { ...H.newParrot(), ...hollow };
    const c = H.bank(hollow);
    assert.ok(H.beside(c));
    assert.equal(stay(H.stepParrot, p, c, 4), false);
    assert.equal(stay(H.stepLionfish, H.newLionfish(), hollow, 4), false);
    assert.equal(stay(H.stepParrot, p, hollow, 2), true);
  }
});

test("six reachable stones, an escape without credit, and a different place after each sighting", () => {
  for (let i = 0; i < 6; i++) {
    const rand = () => (i + .5) / 6, o = H.newOctopus(rand), at = H.STONES[i];
    assert.equal(blocked(at.x, at.z, .54), null);
    for (let j = 0; j < 18; j++) H.stepOctopus(o, { x: at.x, z: at.z + 2.1 - j * .07, speed: 4.2 }, 1 / 60, rand);
    assert.ok(o.slide && o.index !== i);
    assert.equal(stay(H.stepOctopus, o, at, 3), false);
    assert.equal(o.awake, 0);
    const found = o.index, here = { x: o.x, z: o.z + 1.2 };
    assert.equal(stay(H.stepOctopus, o, here, .62), false);
    assert.ok(o.awake > 0 && o.awake < 1);
    assert.equal(stay(H.stepOctopus, o, here, 1.4), true);
    assert.ok(Math.abs(o.peek) > .9);
    H.hideAgain(o, here, rand);
    assert.notEqual(o.index, found);
    assert.equal(stay(H.stepOctopus, o, here, 4), false);
    assert.ok(H.distance(o, here) > 2.35);
  }
});

// A child steering by short pushes and reacting late. No teleporting, no timeout in the game.
function follow(animal, step, from, goal, delay, dt, random) {
  const ring = newRing(), c = { ...from, speed: 0 };
  let push = 0, aim, t = 0;
  for (; t < 60; t += dt) {
    if (push <= 0) {
      const at = goal(c), d = H.distance(at, c);
      c.speed = d > .98 ? 4.34 : 0;
      aim = { x: (at.x - c.x) / (d || 1), z: (at.z - c.z) / (d || 1) };
      push = delay;
    }
    c.x += dt * c.speed * aim.x;
    c.z += dt * c.speed * aim.z;
    push -= dt;
    if (stepRing(ring, step(animal, c, dt, random), dt, 1.15)) return { c, t };
  }
  assert.fail("did not meet in one minute");
}
test("a quick hand that stops late can still meet all three at 20 and 60 fps", () => {
  for (const dt of [1 / 20, 1 / 60]) for (const delay of [.17, .28, .39]) {
    const p = H.newParrot();
    const { c } = follow(p, H.stepParrot, H.NIGHT_START, () => p, delay, dt);
    follow(H.newLionfish(), H.stepLionfish, c, H.bank, delay, dt);
    for (let i = 0; i < 6; i++) {
      const random = () => (i + .5) / 6, o = H.newOctopus(random);
      const first = follow(o, H.stepOctopus, H.SEARCH_START, () => o, delay, dt, random);
      H.hideAgain(o, first.c, random);
      const second = follow(o, H.stepOctopus, first.c, () => o, delay, dt, random);
      assert.ok(first.t + second.t < 60);
    }
  }
});

test("the first sighting survives a reload, a skip grants no card, a second sighting does", () => {
  let record = { three: R.againThree("octopus") };
  record = R.introduced(record, "octopus");
  const three = R.readThree(JSON.parse(JSON.stringify(record.three)));
  assert.equal(three.part, 1);
  assert.equal(three.step, "octopus");
  const skipped = R.skipOctopus({ three }).three, found = R.meet3({ three }, "octopus").three;
  assert.equal(skipped.step, "bloom");
  assert.equal(skipped.octopus, "skipped");
  assert.ok(!skipped.met.octopus);
  assert.equal(found.step, "bloom");
  assert.equal(found.octopus, "found");
  assert.ok(found.met.octopus);
});
