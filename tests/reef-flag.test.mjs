import test from "node:test";
import assert from "node:assert/strict";
import { flagPull, flagStand, flagTap } from "../site/studies/captain-dive/reef-flag-rules.mjs?v=kid70";

test("the flag follows each downward push and resumes from the part already in the rock", () => {
  assert.equal(flagPull(0, 0, 36), 0);
  assert.equal(flagPull(.25, -18, 36), .25);
  assert.equal(flagPull(0, 4, 36), 0);
  assert.equal(flagPull(0, 9, 36), .25);
  assert.equal(flagPull(.25, 18, 36), .75);
  assert.equal(flagPull(.75, 9, 36), 1);
});

test("five quick taps drive in the flag while a stationary hold gives it no progress", () => {
  assert.equal(flagTap(0, 1200, 0), 0);
  assert.equal(flagTap(.25, 90, 7), .25);
  let depth = 0;
  for (let i = 0; i < 4; i++) depth = flagTap(depth, 60, 0);
  assert.equal(depth, .88);
  assert.equal(flagTap(depth, 60, 0), 1);
});

test("the captain stands at the side of the flag and changes sides when the first is blocked", () => {
  const bed = { x: 2, z: 4 };
  const from = { x: 0, z: 5 };
  const left = flagStand(bed, from, 1, () => false);
  const right = flagStand(bed, from, 1, point => point.x < bed.x);
  assert.deepEqual([left.x, left.z], [1, 4]);
  assert.deepEqual([right.x, right.z], [3, 4]);
});
