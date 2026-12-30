import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { CATSHARK_ID, GURNARD_ID, HABITATS, contains, homeOf, reefSpecies, speciesIdFrom } from "../site/studies/captain-dive/reef-species.mjs?v=kid63";
import { CATSHARK_LENGTH, reefSizes, bubbleFishScale } from "../site/studies/captain-dive/reef-size.mjs?v=kid63";
import {
  initialRecord, duelEntries, fishPlace, shyFish, fishBodyClear, deltaAngle, blend, FOLLOW_SWIM,
  inTrackRange, rockBlocksTrack, swim, newSwimmer, DUEL_REACH, DUEL_HALF_ANGLES, TRACK_SECONDS,
  schoolFormation, schoolMember, stepSchoolAnchor, youngBodyClear, comparisonRocks,
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid63";
import { GOAL, forestSpecies, seaOpen } from "../site/studies/captain-dive/reef-story.mjs?v=kid63";
import { openingTank, tankCollection, tanks, tankSummary } from "../site/studies/captain-dive/tank-rules.mjs?v=kid63";
import { CATSHARK, catsharkClear, catsharkResidents, newCatshark, stepCatshark } from "../site/studies/captain-dive/reef-catshark.mjs?v=kid63";
import { SHARK_ROCK, bottom, corals, offshore, offshoreRocks, rocks, routeDepth } from "../site/studies/captain-dive/reef-sea.mjs?v=kid63";
import { createCatshark } from "../site/studies/faceted-habitat/catshark-model.mjs?v=kid63";
import { Outing, companionSize, JOIN_SECONDS } from "../site/studies/captain-dive/reef-companions.mjs?v=kid63";
import { bowlSlot } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid63";

test("the 12th notebook slot accepts exact species ID 11 and preserves 10- and 11-species records", () => {
  assert.equal(CATSHARK_ID, 11);
  assert.equal(CATSHARK_LENGTH, 1.75);
  assert.equal(reefSizes[CATSHARK_ID].length, 1.75);
  assert.equal(speciesIdFrom("11"), CATSHARK_ID);
  for (const invalid of ["16", "011", " 11", "11 ", "11.0", "+11", 11]) {
    assert.equal(speciesIdFrom(invalid), null);
  }

  // Exact required copy on entry 11.
  const s = reefSpecies[CATSHARK_ID];
  assert.equal(s.name, "두툽상어");
  assert.equal(s.gesture, "follow");
  assert.equal(s.shoal, 1);
  assert.equal(s.habitat, "깊은 바위 둘레");
  assert.equal(s.memo, "깊은 바위 둘레를 천천히 돈다. 작지만 상어다.");
  assert.equal(s.why, "주머니처럼 생긴 알집에 알을 낳는다는 걸 알리고 싶어요.");
  assert.equal(s.size, "보통 50cm쯤이고, 크면 78cm까지 자라요.");
  assert.equal(s.livesIn, "바다 바닥 가까이. 얕은 곳부터 깊은 곳까지 살아요.");
  assert.equal(s.trait, "등에 구름 같은 갈색 띠가 있어요. 작은 물고기와 갯지렁이를 먹어요.");
  assert.equal(s.tip, "바위를 따라 함께 돌아요.");
  assert.equal(s.hint, "두툽상어는 바위 둘레를 빙 돈단다. 너도 바위를 따라 함께 돌아 보렴.");
  assert.equal(s.clue, undefined);

  // 10-species old record -> padded to 12 with existing photos, counts, story intact.
  const old10 = {
    counts: [11, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    photos: [0, 0, 0, 0, 0, 0, 0, 0, 4, 0],
    target: 9,
    runs: 12,
    giftSeen: true,
    whiteMemoSeen: true,
    whiteRadioSeen: true,
    rockMemoSeen: true,
    kelpRadioSeen: true,
    tutorial: { opening: true, near: true, joined: true, bowl: true },
  };
  const r10 = initialRecord(old10);
  assert.deepEqual(r10, { ...old10, counts: [...old10.counts, 0, 0, 0, 0, 0, 0], photos: [...old10.photos, 0, 0, 0, 0, 0, 0] });
  assert.deepEqual(tanks.map((t) => tankSummary(t, tankCollection(r10)).count), [2, 3, 2, 3, 0]);
  assert.ok(seaOpen(r10));

  // 11-species old record -> padded to 12, gurnard stays collected, catshark starts at 0.
  const old11 = {
    ...old10,
    counts: [...old10.counts, 3],
    photos: [...old10.photos, 0],
    target: GURNARD_ID,
  };
  const r11 = initialRecord(old11);
  assert.deepEqual(r11, { ...old11, counts: [...old11.counts, 0, 0, 0, 0, 0], photos: [...old11.photos, 0, 0, 0, 0, 0] });
  const cards11 = tankCollection(r11);
  assert.equal(cards11[GURNARD_ID].count, 3);
  assert.equal(cards11[CATSHARK_ID].count, 0);
  assert.deepEqual(tankSummary(tanks[4], cards11), { count: 1, total: 3, complete: false });

  // Arrival ?new=11 opens fifth tank "모래 바닥" and marks catshark fresh.
  const cards12 = tankCollection({ counts: [...Array(11).fill(1), 1] }, "11");
  assert.ok(cards12[CATSHARK_ID].fresh);
  assert.equal(openingTank(cards12, "11").name, "모래 바닥");
  assert.equal(GOAL, 7);
  assert.deepEqual([...forestSpecies].sort(), [0, 1, 2, 4, 5, 6, 7]);
});

test("catshark full lap clears bed, rocks and corals, stays smooth, and bends toward the rock", () => {
  const shark = createCatshark({ length: reefSizes[CATSHARK_ID].length, deepContrast: true });
  const model = shark.userData;
  const entry = catsharkResidents[0];
  const state = newCatshark(entry, model.bellyY);
  const habitat = homeOf(CATSHARK_ID);
  const dt = 1 / 60;
  const v = new T.Vector3();

  // Habitat box does not overlap gurnard, grouper, or coral wall.
  for (const otherName of ["깊은 모래 바닥", "깊은 바위의 그늘진 틈", "산호 벽"]) {
    const other = HABITATS.find((h) => h.name === otherName);
    const sepX = habitat.x[1] < other.x[0] || habitat.x[0] > other.x[1];
    const sepZ = habitat.z[1] < other.z[0] || habitat.z[0] > other.z[1];
    assert.ok(sepX || sepZ, `Habitat overlaps ${otherName}`);
  }

  let maxStep = 0;
  let maxTurnRate = 0;
  let minBellyClear = Infinity;
  let maxBellyClear = -Infinity;
  let maxAlertPace = 0;
  let startAngle = state.angle;

  // Step 1,600 frames (~26.7s > full lap) with captain approaching mid-run to trigger gentle acceleration.
  for (let i = 0; i < 1600; i++) {
    const prev = { ...state.position };
    const captain = i >= 600 && i <= 950
      ? { x: prev.x + 2.8, y: prev.y + 1.2, z: prev.z }
      : i >= 1000 && i <= 1250
        ? { x: prev.x + 1.3, y: prev.y + 0.6, z: prev.z }
        : null;
    stepCatshark(state, entry, model, captain, dt);
    const cur = state.position;
    assert.ok(catsharkClear(prev, cur));
    assert.ok(contains(habitat, cur.x, cur.z));

    const stepDist = Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z);
    const headingDelta = Math.abs(deltaAngle(prev.heading, cur.heading));
    maxStep = Math.max(maxStep, stepDist);
    maxTurnRate = Math.max(maxTurnRate, headingDelta);
    maxAlertPace = Math.max(maxAlertPace, state.pace);

    const bellyClear = cur.y + model.bellyY - bottom(cur.x, cur.z);
    minBellyClear = Math.min(minBellyClear, bellyClear);
    maxBellyClear = Math.max(maxBellyClear, bellyClear);

    // Body bends inward toward SHARK_ROCK (positive turn for counter-clockwise dir = -1).
    assert.ok(state.turn >= 0.20 && state.turn <= CATSHARK.maxTurn);

    // Check every posed 3D vertex against seabed, all rocks, and all corals every 10 frames.
    if (i % 10 === 0) {
      shark.position.set(cur.x, cur.y, cur.z);
      shark.rotation.y = cur.heading;
      model.setTurn(state.turn);
      model.setTime(state.clock);
      shark.updateMatrixWorld(true);
      shark.traverse((node) => {
        if (!node.isMesh) return;
        const pos = node.geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          v.fromBufferAttribute(pos, j).applyMatrix4(node.matrixWorld);
          assert.ok(v.y >= bottom(v.x, v.z) - 0.005, `${node.name} below seabed`);
          for (const [rx, rz, w, r, h] of rocks) {
            if (v.y < bottom(rx, rz) + h) {
              assert.ok(Math.hypot((v.x - rx) / w, (v.z - rz) / r) > 1.02, `${node.name} hits rock`);
            }
          }
          for (const [cx, cd, w, r] of corals) {
            assert.ok(Math.hypot((v.x - cx) / (w + 0.35), (offshore(v.z) - cd) / (r + 0.35)) > 1);
          }
        }
      });
    }
  }

  // Completed more than one full lap around SHARK_ROCK.
  assert.ok(Math.abs(state.angle - startAngle) > Math.PI * 2);
  // Belly clearance stays strictly inside [0.3, 0.8].
  assert.ok(minBellyClear >= 0.35 && maxBellyClear <= 0.72, `Belly clearance [${minBellyClear}, ${maxBellyClear}]`);
  // Smooth per-frame step & heading change (no jumps or jitter).
  const maxAllowedSpeed = CATSHARK.alertSpeed + CATSHARK.closeBoost;
  assert.ok(maxStep <= (maxAllowedSpeed * dt) * 1.08, `maxStep ${maxStep}`);
  assert.ok(maxTurnRate <= 0.024, `maxTurnRate ${maxTurnRate}`);
  // Gentle close-range boost reaches smooth upper bound when captain crowds within 1.4m.
  assert.ok(maxAlertPace >= 2.05 && maxAlertPace <= maxAllowedSpeed / CATSHARK.cruiseSpeed + 0.02);
  shark.userData.dispose();
});

test("catshark fits cleanly inside join bubble, companion bubble, and floating bowl", () => {
  const shark = createCatshark({ length: reefSizes[CATSHARK_ID].length });
  const dt = 1 / 60;
  const f = { s: CATSHARK_ID, heading: 0, node: { position: { x: 0, y: -19, z: -87 } } };
  const outing = new Outing();
  assert.ok(outing.join(f, 0));
  assert.equal(companionSize(f.orb, 0, 0).scale, 1);

  // Measure real 3D bounding radius of posed catshark (straight in bubble).
  shark.userData.setTurn(0);
  let maxVertR = 0;
  const v = new T.Vector3();
  for (let k = 0; k < 12; k++) {
    shark.userData.setTime((k / 12) * shark.userData.cycleDuration);
    shark.updateMatrixWorld(true);
    shark.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        maxVertR = Math.max(maxVertR, v.length());
      }
    });
  }
  assert.ok(maxVertR <= reefSizes[CATSHARK_ID].radius + 0.01, `maxVertR ${maxVertR} > ${reefSizes[CATSHARK_ID].radius}`);

  // Throughout 0.42s join ease, catshark never pokes outside the bubble film.
  let prevScale = 1;
  for (let i = 0; i <= Math.ceil(JOIN_SECONDS / dt) + 2; i++) {
    const age = i * dt;
    const pose = companionSize(f.orb, age, 0);
    const bob = 0.039 * Math.min(1, age / JOIN_SECONDS) ** 2 * (3 - 2 * Math.min(1, age / JOIN_SECONDS));
    assert.ok(pose.scale <= prevScale + 1e-12 && prevScale - pose.scale < 0.05);
    assert.ok(maxVertR * pose.scale + bob <= pose.radius * 0.97);
    prevScale = pose.scale;
  }

  // In the floating bowl across 1..12 fish, catshark stays inside radius 1.
  for (let total = 1; total <= 12; total++) {
    const slot = bowlSlot(total - 1, total, 1.5);
    const offset = Math.hypot(slot.x, slot.y, slot.z);
    const scale = bubbleFishScale(CATSHARK_ID, slot.scale, 1, offset);
    assert.ok(offset + maxVertR * scale <= 0.97);
  }
  shark.userData.dispose();
});

test("swimmer following catshark around SHARK_ROCK can collect it from three approach directions", () => {
  const shark = createCatshark({ length: reefSizes[CATSHARK_ID].length });
  const entry = catsharkResidents[0];
  const dt = 1 / 60;
  for (const approachAngle of [0, 2.1, 4.2]) {
    const state = newCatshark(entry, shark.userData.bellyY);
    const startX = SHARK_ROCK[0] + 6.2 * Math.cos(approachAngle);
    const startZ = SHARK_ROCK[1] + 6.2 * Math.sin(approachAngle);
    const player = { ...newSwimmer(), x: startX, z: startZ, y: -routeDepth(startZ, startX) };
    let held = 0;
    let caught = false;
    for (let i = 0; i < 1500 && !caught; i++) {
      stepCatshark(state, entry, shark.userData, player, dt);
      const fish = state.position;
      const dx = fish.x - player.x;
      const dz = fish.z - player.z;
      const d = Math.hypot(dx, dz) || 1;
      // Steer smoothly around the rock toward the shark, slowing slightly once close.
      const push = d > 2.1 ? 1 : 0.45;
      swim(player, (dx / d) * push, (dz / d) * push, dt);
      const visible = !rockBlocksTrack(player, fish);
      const inside = visible && inTrackRange(
        "duel", fish.x - player.x, fish.z - player.z,
        player.heading, DUEL_REACH, DUEL_HALF_ANGLES[CATSHARK_ID],
      );
      held = Math.max(0, held + (inside ? 1 : -1.8) * dt);
      caught = held >= TRACK_SECONDS;
    }
    assert.ok(caught, `Failed to collect catshark from approach ${approachAngle}`);
  }
  shark.userData.dispose();
});

test("fix #8: cornered opaleye and blue damselfish stop head-jittering and return cleanly without grazing", () => {
  const dt = 1 / 60;
  const targets = [
    duelEntries.find((e) => e.s === 7 && e.x === -14),
    duelEntries.find((e) => e.s === 5 && e.x === 10 && Math.abs(offshore(e.z) - 25) < 0.1),
  ];
  for (const entry of targets) {
    assert.ok(entry, "Target resident not found");
    const home = fishPlace(entry, 0);
    let p = home;
    let face = Math.atan2(fishPlace(entry, dt).x - p.x, fishPlace(entry, dt).z - p.z);
    let patrol = { time: 0 };
    let sideFlips = 0;
    let headReversals = 0;
    let prevSide = null;
    let prevTurnSign = 0;

    // 5 seconds pushing into rock/leash corner.
    for (let i = 0; i < 300; i++) {
      const captain = { x: p.x - 1.4 * Math.sin(face), z: p.z - 1.4 * Math.cos(face) };
      patrol = shyFish(entry, patrol, captain, dt, face);
      const q = patrol.position;
      if (patrol.dodgeSide != null && prevSide != null && patrol.dodgeSide !== prevSide) {
        sideFlips++;
      }
      prevSide = patrol.dodgeSide ?? prevSide;
      const move = Math.hypot(q.x - p.x, q.z - p.z);
      if (patrol.turnInPlace != null) face = patrol.turnInPlace;
      else if (move > 0.0003) {
        const bearing = Math.atan2(q.x - p.x, q.z - p.z);
        const dFace = deltaAngle(face, bearing) * blend(8, dt);
        const sgn = Math.abs(dFace) > 0.01 ? Math.sign(dFace) : 0;
        if (sgn && prevTurnSign && sgn !== prevTurnSign) headReversals++;
        if (sgn) prevTurnSign = sgn;
        face += dFace;
      }
      assert.ok(fishBodyClear(q, face, reefSizes[entry.s]), `Flee clip on species ${entry.s} frame ${i}`);
      p = q;
    }
    assert.ok(sideFlips <= 10, `species ${entry.s}: excessive sideFlips ${sideFlips}`);
    assert.ok(headReversals <= 16, `species ${entry.s}: excessive headReversals ${headReversals}`);

    // Now stop chasing and verify return to patrol has zero rock/floor grazing frames.
    let returnClips = 0;
    for (let i = 0; i < 900 && patrol.place; i++) {
      patrol = shyFish(entry, patrol, null, dt, face);
      const q = patrol.position;
      if (patrol.turnInPlace != null) face = patrol.turnInPlace;
      else if (Math.hypot(q.x - p.x, q.z - p.z) > 0.0003) {
        face += deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(8, dt);
      }
      if (!fishBodyClear(q, face, reefSizes[entry.s])) returnClips++;
      p = q;
    }
    assert.equal(returnClips, 0, `species ${entry.s}: return grazing frames ${returnClips}`);
    assert.ok(!patrol.place, `species ${entry.s} failed to rejoin patrol`);
  }
});

test("fix #9: young school follows fleeing adult smoothly without staying behind or flickering", () => {
  const dt = 1 / 60;
  const entry = duelEntries.find((e) => e.s === 7 && e.x === -14);
  const slots = schoolFormation(entry);
  assert.ok(slots.length >= 1);

  const anchor = { x: 0, y: 0, z: 0, heading: 0, spread: 1, lagging: false, init: false };
  const home = fishPlace(entry, 0);
  let p = home;
  let face = 0;
  let patrol = { time: 0 };
  let maxAnchorLagAfter1s = 0;
  let maxExcursion = 0;
  let minSpreadDuringFlight = 1;

  for (let i = 0; i < 180; i++) {
    const captain = { x: p.x + 1.2, z: p.z + 1.2 };
    patrol = shyFish(entry, patrol, captain, dt, face);
    const q = patrol.position;
    if (Math.hypot(q.x - p.x, q.z - p.z) > 0.0003) {
      face += deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(8, dt);
    }
    p = q;
    stepSchoolAnchor(anchor, p, home, face, dt);
    const excursion = Math.hypot(p.x - home.x, p.z - home.z);
    maxExcursion = Math.max(maxExcursion, excursion);
    minSpreadDuringFlight = Math.min(minSpreadDuringFlight, anchor.spread);
    if (i >= 60) {
      maxAnchorLagAfter1s = Math.max(maxAnchorLagAfter1s, Math.hypot(p.x - anchor.x, p.z - anchor.z));
    }
    // Every member position stays finite and visible (no null hiding / flickering).
    for (const slot of slots) {
      const m = schoolMember(anchor, slot, i * dt, anchor.spread);
      assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y) && Number.isFinite(m.z));
    }
  }
  assert.ok(maxExcursion >= 1.2, `Expected adult excursion >= 1.2m, got ${maxExcursion}`);
  // School follows closely behind instead of staying abandoned at home (which would be >= 1.2..2.5m away).
  assert.ok(maxAnchorLagAfter1s < 0.75, `School lagged too far behind adult: ${maxAnchorLagAfter1s}`);
  assert.ok(minSpreadDuringFlight < 0.85, `Expected school to tighten slightly in flight`);
  // Verify school actually moved away from old home position.
  assert.ok(Math.hypot(anchor.x - home.x, anchor.z - home.z) > 0.8);
});

test("r2: SHARK_ROCK is appended at the end of offshoreRocks and rocks without shifting existing rocks", () => {
  assert.equal(offshoreRocks.at(-1), SHARK_ROCK);
  assert.equal(rocks.at(-1), SHARK_ROCK);
  // Existing 5 deep rocks keep their published 1e9561f offshoreRocks indices 12..16.
  const expectedDeep = [
    [-6, 121, 12],
    [15.08, 120.6, 13],
    [5, 126, 14],
    [-12, 130, 15],
    [23, 129, 16],
  ];
  for (const [x, d, idx] of expectedDeep) {
    assert.ok(Math.abs(offshoreRocks[idx][0] - x) < 1e-6);
    assert.ok(Math.abs(offshore(offshoreRocks[idx][1]) - d) < 1e-6);
  }
  // Existing shallow rock (-28, 25m) stays at published index 27 in rocks.
  assert.equal(rocks[27][0], -28);
  assert.ok(Math.abs(offshore(rocks[27][1]) - 25) < 1e-6);
  // SHARK_ROCK's decorative side stone clears the catshark orbit.
  const j = offshoreRocks.indexOf(SHARK_ROCK) + comparisonRocks.length - 2;
  const a = (j % 2 ? 1 : -1) * 0.72;
  const xx = SHARK_ROCK[0] + a * SHARK_ROCK[2];
  const zz = SHARK_ROCK[1] + 0.64 * SHARK_ROCK[3];
  const sx = SHARK_ROCK[2] * 0.44;
  const sz = SHARK_ROCK[3] * 0.45;
  const entry = catsharkResidents[0];
  const w = reefSizes[CATSHARK_ID].width;
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const px = entry.x + entry.radiusX * Math.cos(t);
    const pz = entry.z + entry.radiusZ * Math.sin(t);
    assert.ok(Math.hypot((px - xx) / (sx + w), (pz - zz) / (sz + w)) >= 1, "SHARK_ROCK side stone touches catshark orbit");
  }
});

test("r2: yellowtail and all schooling patrols have zero lag at 60/30/20fps and fleeing schools stay out of rocks", () => {
  for (const fps of [60, 30, 20]) {
    const dt = 1 / fps;
    for (const e of duelEntries.filter((x) => x.school)) {
      const anchor = { init: false };
      let p = fishPlace(e, 0);
      let face = Math.atan2(fishPlace(e, dt).x - p.x, fishPlace(e, dt).z - p.z);
      for (let i = 1; i <= 8 * fps; i++) {
        const q = fishPlace(e, i * dt);
        if (Math.hypot(q.x - p.x, q.z - p.z) > 3e-4) {
          face += deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(e.lap ? 17 : 8, dt);
        }
        p = q;
        stepSchoolAnchor(anchor, q, q, face, dt);
        assert.equal(anchor.lagging, false, `${fps}fps species ${e.s} lagged during patrol`);
        assert.equal(Math.hypot(anchor.x - q.x, anchor.z - q.z), 0);
      }
    }
  }
  // Fleeing young schools stay clear of rocks with single-point center checks.
  const dt = 1 / 60;
  for (const e of duelEntries.filter((x) => x.school && !x.lap)) {
    const slots = schoolFormation(e);
    let clips = 0;
    let total = 0;
    for (let a = 0; a < 6; a++) {
      const A = (a * Math.PI) / 3;
      let p = fishPlace(e, 0);
      let pat = { time: 0 };
      let face = 0;
      const anchor = { init: false };
      for (let i = 0; i < 360; i++) {
        const cap = i < 180 ? { x: p.x - 1.4 * Math.sin(A), z: p.z - 1.4 * Math.cos(A) } : null;
        pat = shyFish(e, pat, cap, dt, face);
        const q = pat.position;
        const home = pat.fleeing || pat.place ? fishPlace(e, pat.time) : q;
        if (Math.hypot(q.x - p.x, q.z - p.z) > 3e-4) {
          face += deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(8, dt);
        }
        p = q;
        stepSchoolAnchor(anchor, q, home, face, dt);
        for (const slot of slots) {
          total++;
          const m = schoolMember(anchor, slot, i * dt, anchor.spread);
          if (!youngBodyClear(m, anchor.heading)) clips++;
        }
      }
    }
    assert.ok(clips / total <= 0.005, `species ${e.s} x=${e.x}: young rock clip rate ${clips}/${total}`);
  }
});

test("r2: all 6 shy species have smooth fixed-bearing flight and zero-clip return at 60/30/20fps", () => {
  const deg = 180 / Math.PI;
  for (const fps of [60, 30, 20]) {
    const dt = 1 / fps;
    for (const s of [0, 2, 4, 5, 6, 7]) {
      const revRates = [];
      for (const e of duelEntries.filter((x) => x.s === s)) {
        for (let a = 0; a < 12; a++) {
          const A = (a * Math.PI) / 6;
          const mode = a % 2;
          const f0 = fishPlace(e, 0), f1 = fishPlace(e, dt);
          let p = f0, face = Math.atan2(f1.x - f0.x, f1.z - f0.z), pat = { time: 0 }, sg = 0, rev = 0;
          for (let i = 0; i < 4 * fps; i++) {
            const b = mode ? face : A;
            pat = shyFish(e, pat, { x: p.x - 1.4 * Math.sin(b), z: p.z - 1.4 * Math.cos(b) }, dt, face);
            const q = pat.position;
            if (pat.turnInPlace != null) face = pat.turnInPlace;
            else if (Math.hypot(q.x - p.x, q.z - p.z) > 3e-4) {
              const d = deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(8, dt);
              face += d;
              if (!mode && i >= 2 * fps) {
                const g = Math.abs(d) * deg > 0.6 ? Math.sign(d) : 0;
                if (g && sg && g !== sg) rev++;
                if (g) sg = g;
              }
            }
            assert.ok(fishBodyClear(q, face, reefSizes[s]), `${fps}fps s=${s} chase clip`);
            p = q;
          }
          if (!mode) revRates.push(rev / 2);
          for (let i = 0; i < 12 * fps && pat.place; i++) {
            pat = shyFish(e, pat, null, dt, face);
            const q = pat.position;
            if (pat.turnInPlace != null) face = pat.turnInPlace;
            else if (Math.hypot(q.x - p.x, q.z - p.z) > 3e-4) {
              face += deltaAngle(face, Math.atan2(q.x - p.x, q.z - p.z)) * blend(8, dt);
            }
            assert.ok(fishBodyClear(q, face, reefSizes[s]), `${fps}fps s=${s} return clip`);
            p = q;
          }
          assert.ok(!pat.place, `${fps}fps s=${s} e.x=${e.x} a=${a} stuck in return`);
        }
      }
      revRates.sort((x, y) => x - y);
      const med = revRates[revRates.length >> 1];
      // A swimmer glued to its tail makes it sprint round after round: out to
      // one side and back is two changes of turn a round, and no more than that.
      const { calm, tell, burst, rest } = FOLLOW_SWIM[s], limit = Math.max(1, 2 / (calm + tell + burst + rest) + .5);
      assert.ok(med <= limit, `${fps}fps s=${s} median fixed-bearing headrev/s ${med} > ${limit}`);
    }
  }
});
