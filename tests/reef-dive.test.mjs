import test from "node:test";
import assert from "node:assert/strict";
import {
  HOME,
  RANGE,
  entries,
  duelEntries,
  DUEL,
  DUEL_REACH,
  DUEL_HALF_ANGLES,
  DUEL_SEARCH_ANGLE,
  DUEL_STANDOFF,
  duelStation,
  rockBlocksTrack,
  newDuel,
  advanceDuel,
  baitDuel,
  pufferPlace,
  rocks,
  bottom,
  newSwimmer,
  beachStart,
  waterPose,
  swim,
  slideRocks,
  fishPlace,
  inTrackRange,
  newPatrol,
  beginDart,
  advancePatrol,
  closestHit,
  registerReturn,
} from "../site/studies/captain-dive/reef-motion.mjs";
function run(p, x, z, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) swim(p, x, z, 1 / 60);
}
test("duel aims through the widest fan and catches only within each species' own fan", () => {
  assert.equal(DUEL_REACH, 3);
  const accepts = (degrees, distance, halfAngle, heading) => {
    const angle = heading + degrees * Math.PI / 180;
    return inTrackRange("duel", distance * Math.sin(angle), -distance * Math.cos(angle),
      heading, DUEL_REACH, halfAngle);
  };
  for (const heading of [0, Math.PI / 3, Math.PI]) {
    for (const [index, degrees] of [55, 45, 32].entries()) {
      const own = DUEL_HALF_ANGLES[index];
      for (const sign of [-1, 1]) {
        assert.ok(accepts(sign * degrees, 2.9, own, heading));
        assert.ok(!accepts(sign * (degrees + 0.1), 2.9, own, heading));
        assert.ok(accepts(sign * 54, 2.9, DUEL_SEARCH_ANGLE, heading));
      }
      assert.ok(accepts(0, DUEL_STANDOFF, own, heading));
      assert.ok(!accepts(0, 3.01, own, heading));
      assert.ok(!accepts(180, 1, own, heading));
    }
  }
  assert.ok(inTrackRange("sector", 0, -2, 0));
  assert.ok(!inTrackRange("sector", 0, -2.01, 0));
});
test("the swimmer can back away and keep facing the fish", () => {
  const player = newSwimmer();
  for (let i = 0; i < 60; i++) swim(player, 0, 1, 1 / 60, 0);
  assert.ok(player.vz > 0);
  assert.equal(player.heading, 0);
});
test("puffer stations keep their distance along clear sight lines near basalt", () => {
  for (const entry of duelEntries.filter(e => e.s === 1)) {
    for (let t = 0; t < 13; t += 0.5) {
      const f = fishPlace(entry, t);
      for (let a = 0; a < 2 * Math.PI; a += Math.PI / 8) {
        const swimmer = { x: f.x + Math.cos(a), y: f.y, z: f.z + Math.sin(a) };
        slideRocks(swimmer);
        const station = duelStation(f, swimmer);
        assert.ok(Math.abs(Math.hypot(station.x - f.x, station.z - f.z) - DUEL_STANDOFF) < 1e-8);
        assert.equal(rockBlocksTrack(f, station, 0.31, 1), false);
      }
    }
  }
  const [x, z] = rocks[0];
  const a = { x: x - 2, y: bottom(x, z), z }, b = { ...a, x: x + 2 };
  assert.ok(rockBlocksTrack(a, b));
  assert.ok(!rockBlocksTrack({ ...a, y: 10 }, { ...b, y: 10 }));
});
test("only the duel adds a second puffer, with clear patrol and retreat paths", () => {
  assert.equal(entries.filter(e => e.s === 1).length, 1);
  assert.deepEqual(duelEntries.slice(0, -1), entries);
  assert.equal(duelEntries.at(-1).s, 1);
  for (const e of duelEntries.filter(e => e.s === 1)) {
    for (let t = 0; t < 15; t += 0.1) {
      assert.deepEqual(pufferPlace(e, t, 0), fishPlace(e, t));
      assert.deepEqual(pufferPlace(e, t, DUEL.fleeSeconds), fishPlace(e, t));
      for (const left of [0, 0.75, 1.5, 2.25, 3]) {
        const p = pufferPlace(e, t, left), before = { ...p };
        slideRocks(p, 0.4);
        assert.deepEqual(p, before);
      }
    }
  }
});
test("inflation gives warning and grace, then bursts a held bubble", () => {
  const start = newDuel();
  const warning = advanceDuel(start, true, DUEL.calmSeconds);
  assert.equal(start.fill, 0);
  assert.equal(warning.phase, "warning");
  const puffed = advanceDuel(warning, true, DUEL.warningSeconds + 0.2);
  assert.equal(puffed.phase, "puffed");
  assert.equal(puffed.outcome, null);
  assert.equal(puffed.fill, warning.fill);
  const burst = advanceDuel(puffed, true, 0.05);
  assert.equal(burst.outcome, "burst");
  assert.equal(burst.fill, 0);
  assert.equal(advanceDuel(start, true, 10).elapsed, DUEL.calmSeconds + DUEL.warningSeconds + DUEL.graceSeconds);
  const released = advanceDuel(puffed, false, 0.3);
  assert.equal(released.heldPuffed, 0);
  assert.equal(released.fill, warning.fill);
});
test("releasing through inflation allows capture on the next calm interval", () => {
  for (const hz of [20, 60, 120]) {
    let duel = newDuel();
    while (!duel.outcome) duel = advanceDuel(duel, duel.phase === "calm", 1 / hz);
    assert.equal(duel.outcome, "caught");
    assert.ok(duel.elapsed > 4 && duel.elapsed < 4.6);
  }
  const partial = advanceDuel(newDuel(), true, 0.6);
  const afterWait = advanceDuel(partial, false, 0.5);
  assert.ok(Math.abs(partial.fill - afterWait.fill - 0.5 * DUEL.drainPerSecond) < 1e-9);
  assert.equal(advanceDuel(afterWait, false, 20).outcome, "timeout");
});
test("one bait calms even an inflated puffer, lengthens calm and speeds filling", () => {
  const puffed = advanceDuel(newDuel(), false, DUEL.calmSeconds + DUEL.warningSeconds);
  assert.equal(baitDuel(puffed, 0), puffed);
  const calm = baitDuel(puffed, 1);
  assert.equal(puffed.baited, false);
  assert.equal(calm.phase, "calm");
  assert.equal(calm.remaining, DUEL.baitCalmSeconds);
  assert.equal(baitDuel(calm, 1), calm);
  const inflated = advanceDuel(calm, false, DUEL.baitCalmSeconds + DUEL.warningSeconds);
  assert.equal(inflated.phase, "puffed");
  assert.ok(Math.abs(inflated.remaining - DUEL.baitPuffSeconds) < 1e-9);
  const caught = advanceDuel(calm, true, 10);
  assert.equal(caught.outcome, "caught");
  assert.ok(Math.abs(caught.elapsed - calm.elapsed - DUEL.fillSeconds / DUEL.baitFillRate) < 1e-9);
});
test("the player can stop or turn back on the shore before wading and diving", () => {
  const p = beachStart();
  const start = p.z;
  run(p, 0, 0, 2);
  assert.equal(p.z, start);
  assert.equal(waterPose(p.x, p.z), 0);
  run(p, 0, -1, 1.8);
  const wading = waterPose(p.x, p.z);
  assert.ok(wading > 0 && wading < 1);
  run(p, 0, 0, 1);
  const stopped = p.z;
  run(p, 0, 0, 1);
  assert.ok(Math.abs(p.z - stopped) < 0.001);
  run(p, 0, 1, 2);
  assert.equal(waterPose(p.x, p.z), 0);
  run(p, 0, -1, 4.5);
  assert.equal(waterPose(p.x, p.z), 1);
  assert.ok(p.y < -0.7);
});
test("departure requires swimming into shot range, including at the nearest point of a patrol", () => {
  const p = newSwimmer();
  for (const entry of entries)
    for (let t = 0; t < 18; t += 0.15) {
      const f = fishPlace(entry, t);
      assert.ok(Math.hypot(p.x - f.x, p.z - f.z) > RANGE + 0.53);
    }
  run(p, 0, -1, 1.5);
  assert.ok(p.z < HOME.z - 4);
  const atRelease = p.z;
  run(p, 0, 0, 1);
  assert.ok(atRelease - p.z < 0.23);
  assert.ok(Math.abs(p.vz) < 0.001);
});
test("short depth input and sustained travel change height continuously, leaving space above the bottom", () => {
  const p = newSwimmer();
  run(p, 0, 0, 3);
  const shallow = p.y;
  p.offset = 0.51;
  swim(p, 0, 0, 1 / 60);
  assert.ok(shallow - p.y < 0.04);
  run(p, 0, 0, 2);
  assert.ok(shallow - p.y > 0.48);
  run(p, 0, -1, 7);
  assert.ok(p.y < shallow - 2);
  assert.ok(p.y >= bottom(p.x, p.z) + 0.5);
});
test("basalt blocks a low swimmer and leaves the water above it navigable", () => {
  const [x, z, rx, , h] = rocks[6],
    floor = bottom(x, z);
  const low = { x: x + 0.1, y: floor + 0.55, z };
  slideRocks(low);
  assert.ok(low.x >= x + rx);
  const above = { x: x + 0.1, y: floor + h + 1, z };
  slideRocks(above);
  assert.equal(above.x, x + 0.1);
});
test("a manually aimed bubble strikes the first live fish along its path on the same level", () => {
  const make = (x, y, caught = false) => ({
    s: 0,
    caught,
    node: { position: { x, y, z: 0 } },
  });
  const a = { x: 0, y: -2, z: 0 },
    b = { x: 4, y: -2, z: 0 };
  const close = make(1, -2),
    far = make(2, -2);
  assert.equal(closestHit(a, b, [far, make(0.5, -3.2), close]), close);
  assert.equal(closestHit(a, b, [make(1, -2, true), make(2, -3.2)]), null);
});
test("return preserves the existing guide, its target and previous catches", () => {
  const r = { counts: [2, 0, 1], runs: 4, target: 1 };
  assert.deepEqual(registerReturn(r, [0, 1]), {
    counts: [3, 1, 1],
    runs: 5,
    target: 1,
  });
  assert.deepEqual(r, { counts: [2, 0, 1], runs: 4, target: 1 });
  assert.deepEqual(registerReturn(null, []), {
    counts: [0, 0, 0],
    runs: 1,
    target: null,
  });
});

test("circle includes the rear while both forward sectors rotate with the swimmer", () => {
  assert.ok(inTrackRange("circle", 0, 1.4, 0));
  assert.ok(!inTrackRange("circle", 0, -1.6, 0));
  for (const mode of ["sector", "burst"]) {
    assert.ok(inTrackRange(mode, 0, -2, 0));
    assert.ok(!inTrackRange(mode, 0, 1, 0));
    assert.ok(inTrackRange(mode, 2, 0, Math.PI / 2));
    assert.ok(!inTrackRange(mode, 2.01, 0, Math.PI / 2));
    for (const angle of [-51, -50, 50, 51]) {
      const rad = (angle * Math.PI) / 180;
      assert.equal(
        inTrackRange(mode, Math.sin(rad), -Math.cos(rad), 0),
        Math.abs(angle) <= 50,
      );
    }
  }
});
test("the chromis follows its original curve until approached, then accelerates smoothly round the bend", () => {
  for (const hz of [30, 60, 120]) {
    const p = newPatrol(),
      e = entries[0],
      dt = 1 / hz;
    assert.equal(advancePatrol(p, 4), 4);
    assert.ok(beginDart(p));
    const velocities = [];
    for (let i = 0; i < hz; i++) {
      const a = fishPlace(e, p.time);
      const b = fishPlace(e, advancePatrol(p, dt));
      velocities.push({ x: (b.x - a.x) / dt, z: (b.z - a.z) / dt });
    }
    const speeds = velocities.map((v) => Math.hypot(v.x, v.z));
    assert.ok(
      speeds[0] < 0.77 && Math.max(...speeds) > 2.2 && Math.max(...speeds) < 5,
    );
    assert.ok(
      velocities[0].x * velocities.at(-1).x +
        velocities[0].z * velocities.at(-1).z <
        0,
    );
    assert.ok(Math.abs(p.time - 7.5) < 1e-6);
    assert.equal(beginDart(p), false);
    advancePatrol(p, 3);
    assert.equal(beginDart(p), true);
  }
});
