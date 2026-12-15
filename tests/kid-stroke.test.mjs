import { test } from "node:test";
import assert from "node:assert/strict";
import { SHORT, LONG, KICK, GLIDE } from "../site/studies/captain-dive/kid-stroke.mjs";

// Existing tests exercise the adult and stick comparison routes in Node.
const previous = globalThis.location;
globalThis.location = { search: "?who=kid" };
const m = await import("../site/studies/captain-dive/reef-motion.mjs?kid-test");
if (previous === undefined) delete globalThis.location;
else globalThis.location = previous;
const { CAPTAIN, SPEED, newSwimmer, swim, BACKSTEP, rocks, coast } = m;
const speed = SPEED.water * SPEED.factor;
const close = (x, y, tolerance = 1e-7) => assert.ok(Math.abs(x - y) < tolerance, x + " vs " + y);
const start = () => ({ ...newSwimmer(), x: 0, z: 3, y: -4.8 });

test("kid uses the stick's height and a time threshold independent of stick travel", () => {
  assert.equal(CAPTAIN.model, "kid");
  close(CAPTAIN.height, 2.6875);
  for (const amount of [0.25, 1]) {
    const p = start();
    for (let i = 0; i < 79; i++) swim(p, 0, -amount, 1/60);
    assert.equal(p.stroke.period, SHORT);
    swim(p, 0, -amount, 1/60);
    assert.equal(p.stroke.period, LONG);
    close(p.stroke.time, 0);
  }
});

test("each complete stroke preserves steady open-water speed and peaks during kick and pull", () => {
  for (const hz of [50, 60, 120]) {
    const p = { ...start(), vz: -speed };
    for (const period of [SHORT, LONG]) {
      const from = p.z;
      const samples = [];
      for (let t = 0; t < period - 1e-9;) {
        const step = Math.min(1/hz, period - t);
        swim(p, 0, -1, step, undefined, []);
        t += step;
        samples.push([t, -p.vz]);
      }
      close((from - p.z) / period, speed);
      const at = t => samples.find(([time]) => time >= t)[1];
      assert.ok(at(0.58) > at(0.2) && at(period - 0.4) > at(0.2));
    }
  }
});

test("a forward flick completes the kick, coasts to zero and restarts short", () => {
  const p = start();
  for (let i = 0; i < 102; i++) {
    swim(p, 0, i < 20 ? -1 : 0, 0.01);
    assert.ok(p.vz < 0);
    if (i >= 71) close(p.stroke.time, KICK);
  }
  swim(p, 0, 0, 0.01);
  close(KICK + GLIDE, 1.03);
  assert.equal(p.stroke, null);
  close(p.vz, 0);
  swim(p, 0, -1, 0.01);
  assert.equal(p.stroke.period, SHORT);
});

test("rear flick cancels a kick, sustained reverse turns, automatic steering takes over", () => {
  const p = start();
  swim(p, 0, -1, 0.02);
  const from = p.z;
  for (let i = 0; i < 15; i++) {
    swim(p, 0, 1, 0.02);
    assert.equal(p.stroke, null);
    close(p.heading, 0);
    if (i === 9) close(p.z - from, 0.2 * speed * BACKSTEP.share);
  }
  swim(p, 0, 1, 0.02);
  assert.ok(Math.abs(p.heading) > 0);
  assert.equal(p.stroke.period, SHORT);
  swim(p, 0, 1, 0.02, 0.2);
  assert.equal(p.stroke, null);
  assert.ok(!p.reverse);
});

test("rock and rope brake factors still apply to the kid", () => {
  const [x,z,a] = rocks.find(r => r[0]===10 && r[1]===-22);
  const edge = x + a + CAPTAIN.padding;
  const toward = gap => -coast({ x: edge + gap, y: -7, z }, -speed, 0).vx;
  assert.ok(toward(1.2) > toward(0.4));
  close(toward(0), 0);
  const p = { ...start(), buoy: [0,6] };
  const approach = z => coast({ ...p, z }, 0, speed).vz;
  assert.ok(approach(3) > approach(4) && approach(4) > approach(5));
  close(approach(5), 0.14 * speed);
});
