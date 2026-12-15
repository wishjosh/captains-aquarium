import { test } from "node:test";
import assert from "node:assert/strict";
import { BODY_SURGE, SwimCamera } from "../site/studies/captain-dive/kid-camera.mjs";
import { SHORT, LONG } from "../site/studies/captain-dive/kid-stroke.mjs";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const m = await import("../site/studies/captain-dive/reef-motion.mjs?kid-view");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;
const start = () => ({ ...m.newSwimmer(), x: 0, z: 4, y: -4.8 });
const close = (x, y, tolerance = 1e-6) => assert.ok(Math.abs(x - y) < tolerance, x + " vs " + y);

test("the rear turn delays only the pose, leaving heading and the first stroke clock intact", () => {
  for (const hz of [50, 60, 100, 120]) {
    const p = start();
    for (let i = 1; i <= hz; i++) {
      m.swim(p, 0, 1, 1 / hz);
      if (i / hz <= 0.30) {
        assert.ok(p.reverse && !p.stroke);
        continue;
      }
      const elapsed = i / hz - 0.30;
      const remaining = Math.PI * Math.exp(-11 * elapsed);
      close(Math.PI - Math.abs(p.heading), remaining);
      assert.equal(p.stroke.turning, remaining > m.LIE_DOWN_ANGLE);
      assert.equal(p.stroke.period, SHORT);
      close(p.stroke.time, elapsed);
    }
  }
});

test("a new forward stroke does not wait for a rear turn", () => {
  const p = start();
  m.swim(p, 0, -1, 1 / 60);
  assert.ok(p.stroke && !p.stroke.turning);
});

test("straight travel gives a uniform camera target at full and partial input", () => {
  assert.equal(BODY_SURGE, 1);
  for (const stick of [0.35, 1]) {
    const p = start(), aim = new SwimCamera();
    aim.reset(p);
    const offsets = [];
    for (let i = 0; i < 184; i++) {
      const last = aim.z;
      m.swimFromBoat(p, 0, -stick, 1 / 60);
      const z = p.z;
      aim.follow(p, 1 / 60);
      if (i >= 80) {
        close((last - aim.z) * 60, stick * m.SPEED.water * m.SPEED.factor, 0.001);
        offsets.push(p.z - aim.z);
        close(aim.display(p, 0).z - aim.z, 0.56 + stick * m.SPEED.water * m.SPEED.factor *
          (0.15 - 1 / (60 * Math.expm1(16 / 60))), 0.0001);
      }
      assert.equal(aim.display(p), p);
      assert.equal(p.z, z);
    }
    assert.equal(p.stroke.period, LONG);
    assert.ok(Math.max(...offsets) - Math.min(...offsets) > 0.7 * stick);
  }
});

test("braking and stopping leave no accumulated camera offset", () => {
  for (const kind of ["rope", "rock", "depthCorrection", "turn", "tap"]) {
    const p = start(), aim = new SwimCamera();
    const rock = m.rocks.find(r=>r[0]===10 && r[1]===-22);
    if (kind === "rope") Object.assign(p, { z: 1, heading: Math.PI, buoy: [0,6] });
    if (kind === "rock") Object.assign(p, { x: rock[0], z: rock[1]+5, y: -5, offset: 0.45 });
    if (kind === "depthCorrection") Object.assign(p, { x: -22, z: -72, y: -9 });
    aim.reset(p);
    let peak = 0;
    for (let i = 0; i < 360; i++) {
      const direction = kind === "rope" || (kind === "turn" && i > 65) ? 1 : -1;
      const z = aim.z;
      m.swimFromBoat(p, 0, i < (kind === "tap" ? 10 : 168) ? direction : 0, 1/60);
      aim.follow(p, 1/60);
      peak = Math.max(peak, Math.abs(z - aim.z));
    }
    assert.ok(peak <= 1.5 * m.SPEED.water * m.SPEED.factor / 60 + 1e-9, kind + " " + peak);
    if (kind === "rock") assert.ok(p.z > rock[1] + rock[3]);
    close(aim.x, p.x);
    close(aim.z, p.z - 0.56);
  }
});
