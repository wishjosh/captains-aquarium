import test from "node:test";
import assert from "node:assert/strict";
import { SAIL, SHOTS, nextShot, rideAt, sailOver, shotAt, standBack, viewFor } from "../site/studies/captain-dive/far-sail-rules.mjs?v=kid48";

const near = (a, b, slack = 1e-9) => Math.abs(a - b) <= slack;
const starts = SHOTS.reduce((list, shot) => [...list, list.at(-1) + shot.seconds], [0]);

test("the film is three views and lasts about eight to nine seconds", () => {
  assert.equal(SHOTS.length, 3);
  assert.deepEqual(SHOTS.map(shot => shot.name), ["bow", "helm", "away"]);
  assert.ok(SAIL.seconds >= 7.5 && SAIL.seconds <= 9.5);
  assert.ok(near(SAIL.seconds, starts.at(-1)));
});

test("each moment belongs to one view, in order", () => {
  assert.equal(shotAt(0).index, 0);
  assert.equal(shotAt(starts[1] - .01).index, 0);
  assert.equal(shotAt(starts[1]).index, 1);
  assert.equal(shotAt(starts[2] + .5).index, 2);
  assert.ok(near(shotAt(starts[2] + .5).into, .5));
  assert.equal(shotAt(99).index, 2);
  assert.equal(shotAt(-3).index, 0);
  assert.equal(shotAt(NaN).index, 2);
});

test("the picture opens from dark, dips between views, and stays clear at the end", () => {
  assert.equal(shotAt(0).shade, 1);
  assert.equal(shotAt(SAIL.dip).shade, 0);
  assert.equal(shotAt(1.5).shade, 0);
  assert.ok(shotAt(starts[1] - SAIL.dip / 2).shade > .4);
  assert.equal(shotAt(starts[1]).shade, 1);
  assert.equal(shotAt(starts[1] + SAIL.dip).shade, 0);
  // The talk comes over the last view, so it never goes dark.
  assert.equal(shotAt(SAIL.seconds - .01).shade, 0);
  assert.equal(shotAt(SAIL.seconds).shade, 0);
  assert.equal(shotAt(SAIL.seconds + 30).shade, 0);
  for (let age = 0; age <= SAIL.seconds; age += .05) {
    const { shade } = shotAt(age);
    assert.ok(shade >= 0 && shade <= 1);
  }
});

test("a tap goes to the next view and ends the film from the last one", () => {
  assert.ok(near(nextShot(.5), starts[1]));
  assert.ok(near(nextShot(starts[1] + .5), starts[2]));
  assert.ok(near(nextShot(starts[2] + .5), SAIL.seconds));
  assert.equal(sailOver(nextShot(starts[2] + .5)), true);
  let age = .5, taps = 0;
  while (!sailOver(age)) { age = nextShot(age) + .4; taps++; }
  assert.equal(taps, 3);
});

test("the film is over only after its last second", () => {
  assert.equal(sailOver(0), false);
  assert.equal(sailOver(SAIL.seconds - .001), false);
  assert.equal(sailOver(SAIL.seconds), true);
  assert.equal(sailOver(NaN), true);
});

test("the eye stands far enough back for the subject on tall, small and lying screens", () => {
  for (const [w, h] of [[390, 844], [320, 640], [844, 390]]) {
    const aspect = w / h;
    SHOTS.forEach((base, index) => {
      const shot = aspect > 1 ? { ...base, ...base.wide } : base;
      const view = viewFor(index, 0, aspect);
      const back = Math.hypot(...view.position.map((value, i) => value - view.aim[i]));
      const slope = Math.tan(view.fov * Math.PI / 360);
      assert.ok(back * slope >= shot.half[1] - 1e-6, `${shot.name} height at ${w}x${h}`);
      assert.ok(back * slope * aspect >= shot.half[0] - 1e-6, `${shot.name} width at ${w}x${h}`);
    });
  }
  assert.ok(near(standBack([1, 2], 90, 1), 2));
  assert.ok(near(standBack([4, 1], 90, .5), 8));
});

test("inside a view the eye never turns and only creeps one way, slowly", () => {
  for (const aspect of [390 / 844, 844 / 390]) SHOTS.forEach((shot, index) => {
    const a = viewFor(index, 0, aspect), b = viewFor(index, shot.seconds, aspect);
    const look = v => v.aim.map((value, i) => value - v.position[i]);
    look(a).forEach((value, i) => assert.ok(near(value, look(b)[i], 1e-9)));
    assert.equal(a.fov, b.fov);
    const mid = viewFor(index, shot.seconds / 2, aspect);
    mid.position.forEach((value, i) => assert.ok(near(value, (a.position[i] + b.position[i]) / 2, 1e-9)));
    // Slower than a walk: under one boat-length in ten seconds.
    assert.ok(Math.hypot(...shot.slide) < 1.2);
  });
});

test("the same second gives the same picture, whatever the frame rate", () => {
  const at = age => JSON.stringify([shotAt(age), viewFor(shotAt(age).index, shotAt(age).into, .46), rideAt(age)]);
  let sixty = 0, thirty = 0;
  for (let i = 0; i < 240; i++) sixty += 1 / 60;
  for (let i = 0; i < 120; i++) thirty += 1 / 30;
  assert.ok(near(sixty, thirty, 1e-9));
  assert.equal(at(4), at(4));
  const a = rideAt(sixty), b = rideAt(thirty);
  assert.ok(near(a.heave, b.heave, 1e-9) && near(a.pitch, b.pitch, 1e-9) && near(a.roll, b.roll, 1e-9));
});

test("the boat rides the swell gently and never jerks", () => {
  let last = rideAt(0);
  for (let age = 1 / 60; age <= 12; age += 1 / 60) {
    const now = rideAt(age);
    assert.ok(Math.abs(now.heave) <= .14 && Math.abs(now.pitch) <= .03 && Math.abs(now.roll) <= .02);
    assert.ok(Math.abs(now.heave - last.heave) < .006);
    assert.ok(Math.abs(now.pitch - last.pitch) < .0012);
    assert.ok(Math.abs(now.roll - last.roll) < .0006);
    last = now;
  }
});
