import { LEAD, plungeAt } from "../site/studies/captain-dive/reef-sea.mjs?v=kid68";
import { BUOYS, MIDDLE_BUOY } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid68";
import { hullStations } from "../site/studies/captain-dive/reef-dinghy-layout.mjs?v=kid68";
import test from "node:test";
import assert from "node:assert/strict";
import { denPull, pullRoom } from "../site/studies/captain-dive/reef-grouper.mjs?v=kid68";
import {
  HOME,
  BOAT,
  CAPTAIN,
  SPEED,
  BACKSTEP,
  BRAKE,
  boundarySpeed,
  ropeSpeed,
  coast,
  backstep,
  SHY,
  fishClear, escapeClear,
  shyFish,
  DEPTH_SHIFT,
  reef,
  beach,
  boatCamera,
  helmetFit,
  boatPlace,
  onDeck,
  jumpPlace,
  swimFromBoat,
  upRope,
  boardPlace,
  DEEP_BUOY,
  WHITE_Z,
  DEEP_Z,
  FOOT_Z,
  underwater,
  LIMIT_Z,
  comparisonRocks,
  nearestBuoy,
  returnDwell,
  riseSeconds,
  riseHeight,
  placeName,
  entrance,
  RANGE,
  entries,
  duelEntries,
  DUEL,
  DUEL_PROFILES,
  DUEL_REACH,
  DUEL_HALF_ANGLES,
  DUEL_SEARCH_ANGLE,
  DUEL_STANDOFF,
  TRACK_SECONDS, FOLLOW_TRACK, FOLLOW_SWIM, followTrackStep,
  duelStation,
  rockBlocksTrack,
  newDuel,
  makeDuelPlan,
  duelSignal,
  puffShown,
  advanceDuel,
  baitDuel,
  pufferPlace,
  grouperRetreat,
  refugePull,
  duelChase,
  chaseShare,
  steersAway,
  routeDepth,
  blend,
  clearingOffset,
  DUEL_CLEARING,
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
  initialRecord,
  registerReturn,
} from "../site/studies/captain-dive/reef-motion.mjs";
import { reefSpecies, tells, asSubject } from "../site/studies/captain-dive/reef-species.mjs";
function run(p, x, z, seconds, cliffs = rocks) {
  for (let i = 0; i < Math.round(seconds * 60); i++) swim(p, x, z, 1 / 60, undefined, cliffs);
}
test("duel aims through the widest fan and catches only within each species' own fan", () => {
  assert.equal(DUEL_REACH, 4);
  const accepts = (degrees, distance, halfAngle, heading) => {
    const angle = heading + degrees * Math.PI / 180;
    return inTrackRange("duel", distance * Math.sin(angle), -distance * Math.cos(angle),
      heading, DUEL_REACH, halfAngle);
  };
  for (const heading of [0, Math.PI / 3, Math.PI]) {
    for (const [index, degrees] of [21, 17, 12].entries()) {
      const own = DUEL_HALF_ANGLES[index];
      for (const sign of [-1, 1]) {
        assert.ok(accepts(sign * degrees, 3.99, own, heading));
        assert.ok(!accepts(sign * (degrees + 0.1), 3.99, own, heading));
        assert.ok(accepts(sign * 20, 3.99, DUEL_SEARCH_ANGLE, heading));
      }
      assert.ok(accepts(0, DUEL_STANDOFF, own, heading));
      assert.ok(!accepts(0, 4.01, own, heading));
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
test("the habitat dive has its own residents, with clear patrol and retreat paths", () => {
  assert.equal(entries.filter(e => e.s === 1).length, 1);
  assert.ok(entries.every(e => e.s < 3));
  assert.deepEqual(
    reefSpecies.map((_, s) => duelEntries.filter(e => e.s === s).length),
    [2, 1, 2, 1, 2, 4, 2, 2, 1, 1, 2, 1, 1, 2, 1, 0],
  );
  // Every resident patrols clear of the basalt and inside the swimmer's reach.
  for (const e of duelEntries.filter(e => e.s < 10)) {
    for (let t = 0; t < Math.max(15, Math.PI * 2 / e.pace); t += 0.1) {
      const p = fishPlace(e, t), before = { ...p };
      slideRocks(p, 0.4);
      assert.deepEqual(p, before);
      assert.ok(Math.abs(p.x) < 33 && p.z > LIMIT_Z + 0.5 && p.z < 15.8 - 0.5);
      assert.ok(e.s===8 ? p.z < FOOT_Z : [3,9].includes(e.s) ? p.z < -31 && p.z>DEEP_Z : p.z>-31);
      assert.ok(rocks.every(([x, z, w, d]) => Math.hypot((p.x - x) / w, (p.z - z) / d) > 1));
      assert.ok(p.y > bottom(p.x, p.z) + 0.5);
    }
  }
  for (const e of duelEntries.filter(e => ["puff", "shake", "burrow"].includes(reefSpecies[e.s].tell))) {
    for (let t = 0; t < Math.max(15, Math.PI * 2 / e.pace); t += 0.1) {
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
test("the open channel crosses the shelf and reaches the grouper via the eastern slope", () => {
  const p = { ...newSwimmer(), ...HOME };
  const grouper = duelEntries.find(e => e.s === 8);
  let white, deep, arrival;
  for (let i = 1; i <= 2400; i++) {
    const z = p.z;
    swim(p, p.z < -66 ? Math.min(.65,grouper.x - p.x) : .04, -1, 1 / 60);
    assert.ok(p.z < z && p.y > bottom(p.x, p.z) + 0.5);
    if (p.z <= WHITE_Z) white ??= i / 60;
    if (p.z <= DEEP_Z) deep ??= i / 60;
    if (p.z <= grouper.z) {
      assert.ok(Math.abs(p.x - grouper.x) < 0.3);
      arrival = i / 60;
      break;
    }
  }
  assert.ok(deep - white >= 21 && deep - white <= 24);
  assert.ok(arrival >= 30 && arrival <= 37);
  assert.ok(-p.y > routeDepth(WHITE_Z) + 3);
});
const cliffTop = DEEP_Z - LEAD, cliffFoot = FOOT_Z - LEAD;
test("crossing the lip takes three to four seconds without a jump in either direction", () => {
  assert.ok(routeDepth(cliffFoot,-22) - routeDepth(cliffTop,-22) > 8.8);
  for (const hz of [10, 30, 60, 120]) {
    for (const direction of [-1, 1]) {
      const z = direction < 0 ? cliffTop : cliffFoot;
      const end = direction < 0 ? cliffFoot : cliffTop;
      for (const x of [-24,-22,-20,-8,0,4]) {
        const p = { ...newSwimmer(), x, z, y: -routeDepth(z,x) };
        let frames = 0;
        while (direction * (end - p.z) > 0) {
          const before = { ...p };
          swim(p, 0, direction, 1 / hz);
          assert.ok(direction * (p.z - before.z) > 0);
          assert.ok(direction * (p.y - before.y) > 0);
          assert.ok(Math.abs(p.vy) < 6.2 && Math.abs(p.z - before.z) <= (SPEED.water * SPEED.factor + 0.001) / hz);
          assert.ok(p.y > bottom(p.x, p.z) + 0.5);
          assert.ok(++frames <= 5 * hz);
        }
        assert.ok(frames >= 3 * hz && frames <= 4*hz && Math.abs(p.y + routeDepth(p.z,p.x)) < 0.01);
      }
    }
  }
});
test("the dive lingers at the lip, plunges, and lands softly, the same on the way up", () => {
  for (const direction of [-1, 1]) {
    const z = direction < 0 ? cliffTop : cliffFoot, end = direction < 0 ? cliffFoot : cliffTop;
    const p = { ...newSwimmer(), x:-22, z, y: -routeDepth(z,-22) };
    const speeds = [];
    while (direction * (end - p.z) > 0) {
      swim(p, 0, direction, 1 / 60);
      speeds.push(Math.abs(p.vy));
    }
    const at = part => speeds[Math.floor(part * (speeds.length - 1))];
    assert.ok(at(0.05) < 2 && at(0.95) < 2.3);
    assert.ok(Math.max(...speeds) > 3 && at(0.5) > 1.6 * at(0.05));
    // No kick: the speed changes by a small share from one frame to the next.
    for (let i = 1; i < speeds.length; i++) assert.ok(Math.abs(speeds[i] - speeds[i - 1]) < 0.3);
  }
});
test("both sides of the chute guide the swimmer past the lower rocks without a vertical kick", () => {
  for (let x = -25; x <= -20; x += 0.25) {
    const p = { ...newSwimmer(), x, z: DEEP_Z, y: -routeDepth(DEEP_Z,x) };
    for (const direction of [-1, 1]) {
      const end = direction < 0 ? FOOT_Z : DEEP_Z;
      for (let frame = 0; frame < 300 && direction * (end - p.z) > 0; frame++) {
        swim(p, 0, direction, 1 / 60);
        assert.ok(Math.abs(p.vy) < 6.2);
        assert.ok(p.y > bottom(p.x, p.z) + 0.5);
      }
      assert.ok(direction * (p.z - end) >= 0);
    }
  }
});
test("releasing the stick stops partway down, then reversing returns to the island ledge", () => {
  for (const hz of [20, 60, 120]) {
    const p = { ...newSwimmer(), x:-22, z: DEEP_Z, y: -routeDepth(DEEP_Z,-22) };
    const move = (seconds, axis) => {
      for (let frame = 0; frame < seconds * hz; frame++) swim(p, 0, axis, 1 / hz);
    };
    move(2, -1);
    const released = p.y;
    move(0.6, 0);
    const stopped = { ...p };
    assert.ok(stopped.y > -16 && stopped.y < -11 && Math.abs(released - p.y) < 0.4);
    move(2, 0);
    assert.ok(Math.hypot(p.y - stopped.y, p.z - stopped.z) < 0.001);
    move(2.5, 1);
    assert.ok(p.z > DEEP_Z && p.y > -9);
  }
});
test("the grouper remains within 37 seconds of the buoy at different frame rates", () => {
  const grouper = duelEntries.find(e => e.s === 8);
  for (const hz of [10, 30, 60, 120]) {
    const p = { ...newSwimmer(), ...HOME };
    assert.ok(!underwater(beachStart()));
    for (let i = 0; i < hz * 37 && p.z > grouper.z; i++) {
      swim(p, p.z < -66 ? Math.min(.65,grouper.x - p.x) : .04, -1, 1 / hz);
      if (p.z <= WHITE_Z) assert.ok(underwater(p));
    }
    assert.ok(p.z <= grouper.z && Math.abs(grouper.x - p.x) < 0.3);
  }
});
test("both sides of the white outcrop are open, while the comparison dives keep the old end", () => {
  for (const x of [-3, 3.9]) {
    const p = { ...newSwimmer(), x, z: -19, y: -routeDepth(-19) };
    run(p, 0, -1, 3);
    assert.ok(p.z < -27 && Math.sign(x) === Math.sign(p.x));
  }
  const p = newSwimmer();
  for (let i = 0; i < 700; i++) swim(p, 0, -1, 1 / 60, undefined, comparisonRocks);
  assert.ok(p.z >= -15.1 && p.z < -14);
  assert.equal(placeName(p.z, false), "감태숲 안쪽");
});
test("the compass gives only the entrance from either side, with no fish hint inside", () => {
  assert.equal(placeName(WHITE_Z), "밝은 바위와 모래 물길");
  assert.equal(placeName(DEEP_Z), "섬 바위 옆길");
  assert.deepEqual(entrance(22), {x:0,z:21});
  assert.equal(entrance(-20),null);
  for(const e of duelEntries){
    assert.equal(entrance(e.z,e),null);
    for(const z of [22,-114]){
      const gate=entrance(z,e);
      if(placeName(z)===placeName(e.z))assert.equal(gate,null);
      else assert.equal(placeName(gate.z+Math.sign(e.z-z)*.01),placeName(e.z));
    }
  }
});
test("all three buoys require departure and a stay in the ring, clear of the deep entrance", () => {
  for (const home of BUOYS) {
    assert.equal(nearestBuoy(home), home);
    assert.equal(returnDwell(home, home, false, 0, 1), 0);
    const p = { ...newSwimmer(), x: home.x, z: home.z + 2, y: -routeDepth(home.z) };
    run(p, 0, -1, 0.65);
    const wait = returnDwell(p, nearestBuoy(p), true, 0, 0.46);
    assert.equal(wait, 0.46);
    assert.ok(returnDwell(p, nearestBuoy(p), true, wait, 0.01) > 0.46);
    assert.equal(returnDwell({ ...home, x: home.x + 1.17 }, home, true, wait, 0.01), 0);
  }
  for (let x = -5; x <= 5; x++) {
    const p = { x, z: DEEP_Z };
    assert.equal(nearestBuoy(p), MIDDLE_BUOY);
    assert.equal(returnDwell(p, nearestBuoy(p), true, 0, 1), 0);
  }
});
test("the way up the buoy line takes time in deep water", () => {
  assert.equal(riseSeconds(routeDepth(HOME.z)), 1.25);
  const from = -routeDepth(DEEP_BUOY.z), seconds = riseSeconds(-from);
  assert.ok(seconds > 4 && seconds < 4.6);
  let y = from;
  for (let t = 0; t <= seconds; t += 0.025) {
    const next = riseHeight(from, t);
    assert.ok(next >= y && next - y < 0.2);
    y = next;
  }
  assert.ok(Math.abs(y + 0.14) < 0.01);
});
test("inflation gives warning and grace, then bursts a held bubble", () => {
  const start = newDuel(makeDuelPlan(() => 0));
  const first = start.plan[0];
  assert.equal(first.speed, "sudden");
  const warning = advanceDuel(start, true, first.calm);
  assert.equal(start.fill, 0);
  assert.equal(warning.phase, "warning");
  const puffed = advanceDuel(warning, true, first.warning + 0.2);
  assert.equal(puffed.phase, "puffed");
  assert.equal(puffed.outcome, null);
  assert.equal(puffed.fill, warning.fill);
  const burst = advanceDuel(puffed, true, 0.05);
  assert.equal(burst.outcome, "burst");
  assert.equal(burst.fill, 0);
  assert.equal(advanceDuel(start, true, 10).elapsed, first.calm + first.warning + DUEL.graceSeconds);
  const released = advanceDuel(puffed, false, 0.3);
  assert.equal(released.heldPuffed, 0);
  assert.equal(released.fill, warning.fill);
});
test("releasing through inflation allows capture on the next calm interval", () => {
  for (const hz of [20, 60, 120]) {
    let duel = newDuel(makeDuelPlan(() => 0.5));
    while (!duel.outcome) duel = advanceDuel(duel, duel.phase === "calm", 1 / hz);
    assert.equal(duel.outcome, "caught");
    assert.ok(duel.elapsed > 4 && duel.elapsed < 4.6);
  }
  const partial = advanceDuel(newDuel(makeDuelPlan(() => 0.5)), true, 0.6);
  const afterWait = advanceDuel(partial, false, 0.5);
  assert.ok(Math.abs(partial.fill - afterWait.fill - 0.5 * DUEL.drainPerSecond) < 1e-9);
  assert.equal(advanceDuel(afterWait, false, 20).outcome, "timeout");
});
test("one bait calms even an inflated puffer, lengthens calm and speeds filling", () => {
  const start = newDuel(makeDuelPlan(() => 0));
  const puffed = advanceDuel(start, false, start.plan[0].calm + start.plan[0].warning);
  assert.equal(baitDuel(puffed, 0), puffed);
  const calm = baitDuel(puffed, 1, makeDuelPlan(() => 0, puffed));
  assert.equal(puffed.baited, false);
  assert.equal(calm.phase, "calm");
  assert.equal(calm.remaining, 2.2);
  assert.equal(baitDuel(calm, 1), calm);
  const inflated = advanceDuel(calm, false, calm.plan[0].calm + calm.plan[0].warning);
  assert.equal(inflated.phase, "puffed");
  assert.ok(Math.abs(inflated.remaining - 0.5) < 1e-9);
  const caught = advanceDuel(calm, true, 10);
  assert.equal(caught.outcome, "caught");
  assert.ok(Math.abs(caught.elapsed - calm.elapsed - DUEL.fillSeconds / DUEL.baitFillRate) < 1e-9);
});
test("plans enforce the speed-run limits, including signals already shown before bait", () => {
  const check = speeds => {
    for (let i = 1; i < speeds.length; i++) {
      assert.ok(!(speeds[i] === "sudden" && speeds[i - 1] === "sudden"));
      if (i >= 3) assert.ok(new Set(speeds.slice(i - 3, i + 1)).size > 1);
    }
  };
  for (const roll of [0, 0.5, 0.999999]) {
    const plan = makeDuelPlan(() => roll);
    check(plan.map(c => c.speed));
    assert.ok(plan.every(c => c.calm >= 0.8 && c.calm <= 2.4 && c.puff >= 0.7 && c.puff <= 1.4));
    for (const [index, cycle] of plan.entries()) {
      for (const phase of ["calm", "warning", "puffed"]) {
        const state = { ...newDuel(plan), index, phase };
        const after = makeDuelPlan(() => roll, state);
        const seen = plan.slice(0, index + (phase === "calm" ? 0 : 1));
        check([...seen, ...after].map(c => c.speed));
        assert.ok(after.every(c => c.speed !== "sudden" && c.calm >= 2.2 && c.calm <= 3.4 &&
          c.puff >= 0.5 && c.puff <= 0.7));
      }
      assert.equal(cycle.warning, DUEL.warningSeconds[cycle.speed]);
    }
  }
});
test("the warning growth follows its actual duration and grows fastest for sudden inflation", () => {
  const sizes = [0, 0.5, 0.99].map(roll => {
    const state = newDuel(makeDuelPlan(() => roll));
    const partial = advanceDuel(state, false, state.remaining + 0.1);
    assert.equal(partial.phase, "warning");
    const shown = puffShown(0, duelSignal(partial), 1 / 60);
    assert.ok(shown > 0 && shown < 1);
    assert.equal(puffShown(shown, duelSignal(advanceDuel(partial, false, partial.remaining)), 1 / 60), 1);
    return shown;
  });
  assert.ok(sizes[0] > sizes[1] && sizes[1] > sizes[2]);
});
test("the same plan replays through multiple cycles regardless of frame subdivision", () => {
  const state = newDuel(makeDuelPlan(() => 0.3));
  const replay = advanceDuel(state, false, 11);
  let stepped = state;
  for (let i = 0; i < 660; i++) stepped = advanceDuel(stepped, false, 1/60);
  assert.equal(stepped.index, replay.index);
  assert.equal(stepped.phase, replay.phase);
  assert.ok(Math.abs(stepped.remaining - replay.remaining) < 1e-8);
  assert.equal(advanceDuel(state, false, 13.99).outcome, null);
  assert.equal(advanceDuel(state, false, 14).outcome, "timeout");
});
test("resident height follows local terrain, leaving the comparison beach untouched", () => {
  assert.ok(Math.abs(reef.routeDepth(HOME.z)-3.07)<1e-9);
  assert.equal(beach.routeDepth(HOME.z), 1.38);
  assert.equal(beach.coastMix(9.8).toFixed(3), "0.500");
  assert.equal(beach.bottom(0, 13.8), 0.42);
  assert.equal(beachStart().y, beach.bottom(0.45, 14.4) + 1.06);
  assert.equal(reef.coastMix(10.4), 0);
  for (const e of duelEntries.filter(e => e.s < 10)) {
    const old = fishPlace(e, 1.7, beach), now = fishPlace(e, 1.7, reef);
    assert.equal(old.x, now.x);
    assert.equal(old.z, now.z);
    const shift = routeDepth(now.z,now.x)-beach.routeDepth(old.z);
    assert.ok(Math.abs(old.y-now.y-shift)<1e-9);
  }
  for (let z=LIMIT_Z;z<5.8;z+=.2) {
    assert.ok(Math.abs(Math.min(24,-bottom(8,z)-1.83)-routeDepth(z,8)) < 1e-9);
    const weight = plungeAt(0,z);
    assert.ok(Math.abs(Math.min(24,-bottom(0,z+LEAD*weight)-1.83-1.04*weight)-routeDepth(z)) < 1e-9);
  }
});
test("the head and crown define the bubble and the captain's height scales the deck view", () => {
  const child = { ...CAPTAIN, center: 0.25, radius: 0.62, height: CAPTAIN.height / 2 };
  const small = helmetFit([2, 3, 4], [6, 5, 0], 0.5, child);
  assert.deepEqual(small, { center: [3, 3.5, 3], radius: 0.31 });
  assert.equal(helmetFit([0, 0, 0], [0, 1, 0], 1).radius, CAPTAIN.radius);
  const deck = onDeck(HOME, 0);
  const adultCam = boatCamera(deck, 10), childCam = boatCamera(deck, 10, child);
  assert.ok(Math.abs((childCam.eye[0] - deck.x) * 2 - (adultCam.eye[0] - deck.x)) < 1e-9);
});
test("the dive cuts once, then flattens facing north, and both ascents look up at the hull", () => {
  const span = 10.44;
  let prev;
  for (let i = 0; i <= 120; i++) {
    const t = BOAT.cut + (BOAT.launch - BOAT.cut) * i / 120;
    const p = jumpPlace(t, t), shot = boatCamera(p, span);
    if (!shot) break;
    const [x, y, z] = shot.eye;
    assert.ok(z > p.z && y > p.y && Math.abs(x - p.x) < 1);
    const half = shot.reach * Math.tan(shot.fov * Math.PI / 360);
    if (prev) assert.ok(half >= prev && half - prev < 0.13);
    prev = half;
  }
  assert.ok(span - prev < 0.15);
  assert.equal(boatCamera(jumpPlace(BOAT.launch, 3), span), null);
  for (const home of [HOME, DEEP_BUOY]) {
    const from = { ...newSwimmer(), x: home.x + 1, z: home.z, y: -routeDepth(home.z) };
    const duration = riseSeconds(-from.y);
    for (let i = 0; i <= 60; i++) {
      const p = upRope(from, home, i * duration / 60);
      const shot = boatCamera(p, span);
      assert.ok(shot.eye[1] < p.y && shot.look[1] > p.y);
    }
    assert.deepEqual(boatCamera(boardPlace(home, BOAT.board, 3), span), boatCamera(onDeck(home, 3), span));
  }
});
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function checkPassage(p, previous, home, time) {
  assert.ok(separation(p, previous) < 0.15);
  assert.ok(Math.hypot(p.x - home.x, p.z - home.z) >= BOAT.ropeRadius - 1e-8);
  assert.ok(!rockBlocksTrack(previous, p, 0.31, 1));
  const boat = boatPlace(home, time);
  if (p.z > boat.z - BOAT.beam / 2 - 0.22) {
    const floor = boat.y + BOAT.deck + (p.x - boat.x) * Math.tan(boat.roll);
    assert.ok(p.y - 1.06 >= floor - 1e-8);
  }
}
test("both berths clear the rocks, return ring and beach", () => {
  for (const home of [HOME, DEEP_BUOY]) {
    const boat = boatPlace(home, 0);
    assert.ok(boat.z - BOAT.beam / 2 > home.z + 1.16);
    for (const [x, z, w, d] of rocks) {
      const dx = Math.max(0, Math.abs(x - boat.x) - BOAT.length / 2);
      const dz = Math.max(0, Math.abs(z - boat.z) - BOAT.beam / 2);
      assert.ok(Math.hypot(dx / w, dz / d) > 1);
    }
    for (let x = -BOAT.length / 2; x <= BOAT.length / 2; x += 0.1)
      assert.ok(bottom(boat.x + x, boat.z + BOAT.beam / 2) < -1);
  }
});
test("the deck launch clears the rail head first and coasts into the ordinary swim", () => {
  assert.ok(BOAT.launch > BOAT.cut && BOAT.launch + BOAT.inflate <= 2.5);
  assert.equal(onDeck(HOME, 0).air, 0);
  assert.ok(jumpPlace(BOAT.splash, 0).pitch > Math.PI / 2);
  for (const start of [0, 1, 2.5, 4]) {
    let p = onDeck(HOME, start, BOAT.inflate);
    for (let i = 0; i <= Math.round(BOAT.launch * 60); i++) {
      const time = start + i / 60, next = jumpPlace(i / 60, time);
      checkPassage(next, p, HOME, time);
      assert.equal(next.air, 1);
      assert.ok(next.z <= p.z);
      p = next;
    }
    assert.equal(p.pose, 1);
    assert.equal(p.pitchWeight, 0);
    assert.equal(boatCamera(p, 10), null);
    assert.equal(p.y, -routeDepth(p.z));
    const before = { ...p };
    swimFromBoat(p, 0, 0, 1 / 60);
    assert.ok(separation(p, before) < 1e-8);
    swimFromBoat(p, 0, -1, 1 / 60);
    assert.ok(p.z < before.z && separation(p, before) < 0.06);
  }
});
test("from either side of either rope the captain clears the rail before taking off the bubble", () => {
  assert.ok(BOAT.board >= 1 && BOAT.board <= 1.5);
  for (const home of [HOME, DEEP_BUOY]) {
    for (let side = -12; side <= 12; side++) {
      const angle = Math.PI * side / 12;
      const from = { ...newSwimmer(), x: home.x + 1.15 * Math.cos(angle),
        y: -routeDepth(home.z), z: home.z + 1.15 * Math.sin(angle) };
      const duration = riseSeconds(-from.y);
      let p = from;
      for (let i = 0; i <= Math.ceil(duration * 60); i++) {
        const t = Math.min(duration, i / 60);
        const next = upRope(from, home, t);
        checkPassage(next, p, home, t);
        assert.equal(next.y, riseHeight(from.y, t));
        p = next;
      }
      for (let i = 0; i <= Math.round(BOAT.board * 60); i++) {
        const t = i / 60, time = duration + t;
        const next = boardPlace(home, t, time);
        checkPassage(next, p, home, time);
        if (t < 1.12) assert.equal(next.air, 1);
        p = next;
      }
      assert.equal(p.air, 0);
      assert.equal(p.pose, 0);
      assert.ok(separation(p, onDeck(home, duration + BOAT.board)) < 1e-8);
    }
  }
});
test("only the boat route eases to a stop before the captain can stand", () => {
  for (let x = -5; x <= 5; x += 0.25) {
    const p = { ...newSwimmer(), x, z: 7, y: -routeDepth(7), offset: 1 };
    for (let i = 0; i < 240; i++) swimFromBoat(p, 0, 1, 1 / 60);
    assert.ok(p.z <= BOAT.southLimit && p.z > BOAT.southLimit - 0.1);
    assert.ok(p.vz < 0.05 && p.y - bottom(p.x, p.z) > 1.06);
    assert.equal(waterPose(p.x, p.z), 1);
    assert.equal(reef.coastMix(p.z + 1.1), 0);
    assert.ok(p.z + 1.1 < 21.36 - 1.22 * 1.48);
  }
  const shore = beachStart();
  assert.equal(beach.waterPose(shore.x, shore.z), 0);
  for (let i = 0; i < 240; i++) swim(shore, 0, -1, 1 / 60, undefined, comparisonRocks);
  assert.equal(beach.waterPose(shore.x, shore.z), 1);
  for (let i = 0; i < 300; i++) swim(shore, 0, 1, 1 / 60, undefined, comparisonRocks);
  assert.equal(beach.waterPose(shore.x, shore.z), 0);
});
test("the player can stop or turn back on the shore before wading and diving", () => {
  const p = beachStart();
  const start = p.z;
  run(p, 0, 0, 2, comparisonRocks);
  assert.equal(p.z, start);
  assert.equal(beach.waterPose(p.x, p.z), 0);
  run(p, 0, -1, 1.8, comparisonRocks);
  const wading = beach.waterPose(p.x, p.z);
  assert.ok(wading > 0 && wading < 1);
  run(p, 0, 0, 1, comparisonRocks);
  const stopped = p.z;
  run(p, 0, 0, 1, comparisonRocks);
  assert.ok(Math.abs(p.z - stopped) < 0.001);
  run(p, 0, 1, 2, comparisonRocks);
  assert.equal(beach.waterPose(p.x, p.z), 0);
  run(p, 0, -1, 4.5, comparisonRocks);
  assert.equal(beach.waterPose(p.x, p.z), 1);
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
    counts: [3, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    runs: 5,
    target: 1,
  });
  assert.deepEqual(r, { counts: [2, 0, 1], runs: 4, target: 1 });
  assert.deepEqual(registerReturn(null, []), {
    counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    runs: 1,
    target: null,
  });
  assert.deepEqual(registerReturn({ counts: [1, 0, 0, 2], target: 5 }, [3, 5, 5]), {
    counts: [1, 0, 0, 3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    runs: 1,
    target: 5,
  });
  // A record saved with six species keeps its counts and gains ten more slots.
  assert.deepEqual(registerReturn({ counts: [1, 2, 3, 4, 5, 6], runs: 7, target: 9 }, [9, 6]), {
    counts: [1, 2, 3, 4, 5, 6, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    runs: 8,
    target: 9,
  });
  assert.equal(initialRecord({ target: 14 }).target, 14);
  assert.equal(initialRecord({ target: 16 }).target, null);
  assert.equal(initialRecord({ target: 2.5 }).target, null);
});
test("each species has its own fan, and a hold species warns in its own way", () => {
  assert.equal(DUEL_HALF_ANGLES.length, reefSpecies.length);
  for (const [s, species] of reefSpecies.entries()) {
    assert.ok(Math.abs(DUEL_HALF_ANGLES[s] - species.halfAngle * Math.PI / 180) < 1e-12);
    // The lionfish is approached slowly: no fan to keep it in and no duel (reef-lionfish.mjs).
    assert.ok(species.gesture === "follow" || species.gesture === "sneak" || species.gesture === "season" || DUEL_PROFILES[species.tell]);
  }
  assert.equal(DUEL_PROFILES.puff, DUEL);
});
test("the rock bream thrashes sooner than the puffer inflates, yet clean play always catches it", () => {
  // A small seeded generator keeps the trial repeatable.
  let seed = 20261211;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const shake = DUEL_PROFILES.shake;
  let puffTotal = 0, shakeTotal = 0, slowest = 0;
  for (let trial = 0; trial < 4000; trial++) {
    const plan = makeDuelPlan(random, null, shake);
    assert.ok(plan.every(c => c.calm >= 0.6 && c.calm <= 1.7 && c.puff >= 0.5 && c.puff <= 1.0));
    assert.ok(plan.every((c, i) => !(i && c.speed === "sudden" && plan[i - 1].speed === "sudden")));
    let duel = newDuel(plan);
    while (!duel.outcome) duel = advanceDuel(duel, duel.phase === "calm", 1 / 60);
    assert.equal(duel.outcome, "caught");
    slowest = Math.max(slowest, duel.elapsed);
    shakeTotal += plan[0].calm;
    puffTotal += makeDuelPlan(random)[0].calm;
  }
  assert.ok(slowest < DUEL.limitSeconds - 2);
  assert.ok(shakeTotal < puffTotal * 0.8);
});
test("a swimmer who corrects their aim can fill the follow fish meter", () => {
  for (const [index, entry] of duelEntries.entries()) {
    if (entry.s >= 10 || reefSpecies[entry.s].gesture !== "follow") continue;
    for (const start of [0, 2.5, 5, 7.5]) {
      const player = { ...newSwimmer(), x: entry.x, z: entry.z + entry.radiusZ + 3.2 };
      const follow = FOLLOW_SWIM[entry.s];
      const threshold = follow ? FOLLOW_TRACK.seconds : TRACK_SECONDS;
      let held = 0, off = 0, caught = false, patrol = { time: start };
      for (let t = start; t < start + 25 && !caught; t += 1 / 60) {
        patrol = shyFish(entry, patrol, player, 1 / 60);
        const fish = patrol.position;
        const dx = fish.x - player.x, dz = fish.z - player.z, d = Math.hypot(dx, dz);
        // Close in, then hold position and keep turning toward the fish.
        const push = d > 1.6 ? 1 : 0.12;
        swim(player, (dx / d) * push, (dz / d) * push, 1 / 60);
        const inside = inTrackRange("duel", fish.x - player.x, fish.z - player.z, player.heading,
          follow ? FOLLOW_TRACK.reach : DUEL_REACH, DUEL_HALF_ANGLES[entry.s]) && !rockBlocksTrack(player, fish);
        if (follow) ({ fill: held, off } = followTrackStep(held, off, inside, 1 / 60));
        else held = Math.max(0, held + (inside ? 1 : -1.8) / 60);
        caught = held >= threshold;
      }
      assert.ok(caught, reefSpecies[entry.s].name + " #" + index + " from " + start);
    }
  }
});
test("the grouper is slow and heavy, and clean play always catches it in time", () => {
  let seed = 20261212;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const burrow = DUEL_PROFILES.burrow;
  let sudden = 0, cycles = 0, slowest = 0;
  for (let trial = 0; trial < 4000; trial++) {
    const plan = makeDuelPlan(random, null, burrow);
    assert.ok(plan.every(c => c.calm >= 1.2 && c.calm <= 2.6 && c.puff >= 1.0 && c.puff <= 1.6));
    let duel = newDuel(plan);
    while (!duel.outcome) duel = advanceDuel(duel, duel.phase === "calm", 1 / 60);
    assert.equal(duel.outcome, "caught");
    slowest = Math.max(slowest, duel.elapsed);
    sudden += plan.filter(c => c.speed === "sudden").length;
    cycles += plan.length;
  }
  assert.ok(slowest < DUEL.limitSeconds - 2);
  assert.ok(sudden / cycles < 0.15);
});
test("the warning signal rises from 0 to 1, and the puffer swells with it and never behind it", () => {
  const start = newDuel(makeDuelPlan(() => 0.5));
  assert.equal(duelSignal(start), 0);
  const cycle = start.plan[0];
  let last = 0, shown = 0;
  for (let i = 1; i <= 10; i++) {
    const state = advanceDuel(start, false, cycle.calm + cycle.warning * i / 11);
    const signal = duelSignal(state);
    assert.ok(signal > last && signal < 1);
    const next = puffShown(shown, signal, 1 / 60);
    assert.ok(next > shown && next < 1 && next >= signal);
    shown = next;
    last = signal;
  }
  assert.equal(duelSignal(advanceDuel(start, false, cycle.calm + cycle.warning + 0.01)), 1);
});
test("calm again, the puffer shrinks over 0.3 to 0.5 seconds, long before the next warning, at any frame rate", () => {
  for (const fps of [30, 60, 120]) {
    let shown = 1, small = 0, none = 0;
    for (let i = 1; i <= fps; i++) {
      const next = puffShown(shown, 0, 1 / fps);
      assert.ok(next < shown || !shown, "it only shrinks");
      // No frame of a phone at 30 takes more than about a quarter of it.
      assert.ok(shown - next < .27, `jump of ${(shown - next).toFixed(2)} at ${fps}`);
      shown = next;
      if (!small && shown < .07) small = i / fps;
      if (!none && !shown) none = i / fps;
    }
    assert.ok(small > .27 && small < .36, `nearly calm after ${small}`);
    assert.ok(none > .4 && none < .56 && none < DUEL.calmSeconds[0], `calm after ${none}`);
  }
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
test("the grouper's warning carries it toward the den opening, head first", () => {
  const grouper = duelEntries.find(e => reefSpecies[e.s].tell === "burrow");
  for (let t = 0; t < 25; t += 0.1) {
    const fish = fishPlace(grouper, t), refuge = denPull({ ...fish, heading: 0 });
    const end = grouperRetreat(fish,0,refuge,1,t,.4);
    assert.ok(refuge.travel > .45 && refuge.travel <= .92 + 1e-9);
    assert.ok(end.z < fish.z && end.y > fish.y && Math.abs(end.x - 12) < Math.abs(fish.x - 12));
    assert.ok(Math.abs(Math.hypot(refuge.x, refuge.z) - 1) < 1e-9);
  }
  assert.deepEqual(refugePull(0), { turn: 0, travel: 0 });
  assert.deepEqual(refugePull(1), { turn: 1, travel: 1 });
  assert.ok(refugePull(0.3).turn > 0.8 && refugePull(0.3).travel < 0.2);
});
test("the captain keeps a dashing grouper in the sector from every side", () => {
  const s = duelEntries.findIndex(e => reefSpecies[e.s].tell === "burrow");
  const grouper = duelEntries[s], half = DUEL_HALF_ANGLES[grouper.s], dt = 1 / 60;
  let tried = 0, held = 0;
  for (let t = 0; t < 22; t += 1.5) {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      for (const warning of Object.values(DUEL.warningSeconds)) {
        const fish = fishPlace(grouper, t), angle = degrees * Math.PI / 180;
        const p = { ...newSwimmer(), x: fish.x + 3.8 * Math.sin(angle), y: fish.y, z: fish.z + 3.8 * Math.cos(angle) };
        p.x = Math.max(-33, Math.min(33, p.x));
        p.z = Math.max(LIMIT_Z, p.z);
        slideRocks(p);
        // A rock in between keeps the fish from being hooked at all.
        if (rockBlocksTrack(p, fish)) continue;
        p.offset = -routeDepth(p.z,p.x) - fish.y;
        p.heading = Math.atan2(fish.x - p.x, p.z - fish.z);
        const station = duelStation(fish, p), refuge = denPull({ ...fish, heading: 0 });
        assert.ok(Math.abs(station.x) <= 33 && station.z >= LIMIT_Z);
        assert.ok(Math.abs(Math.hypot(station.x - fish.x, station.z - fish.z) - DUEL_STANDOFF) < 1e-8);
        const chase = duelChase(station, fish, refuge);
        let shown = 0;
        const step = signal => {
          shown += (signal - shown) * blend(9,dt);
          const target = grouperRetreat(fish,0,{ ...refuge, travel: pullRoom(fish, refuge, p) },shown,0,0);
          const share = chaseShare(target.travel);
          p.offset += (-routeDepth(p.z,p.x) - target.y - p.offset) * blend(4, dt);
          const x = target.x;
          const z = target.z + (p.y - target.y) * 13 / 13.6;
          swim(p, 2 * (station.x + chase.x * share - p.x), 2 * (station.z + chase.z * share - p.z), dt,
            Math.atan2(x - p.x, p.z - z));
          return inTrackRange("duel", x - p.x, z - p.z, p.heading, DUEL_REACH, half);
        };
        let hooked = true;
        for (let i = 0; i < 72; i++) hooked = step(0);
        tried++;
        // Up the slope south of its round the captain cannot get down to it: no bubble from there.
        if (!hooked) continue;
        held++;
        for (let time = 0; time < warning + 1; time += dt)
          assert.ok(step(Math.min(1, time / warning)), `from ${degrees} at ${t}, warning ${warning}`);
      }
    }
  }
  assert.ok(held >= .9 * tried, held + " of " + tried);
});
test("the shaking bream stays inside its fan from every side of the deep channel", () => {
  const e = duelEntries.find(e => e.s === 3), dt = 1 / 60;
  for (let t = 0; t < 15; t += 0.5) {
    const f = fishPlace(e, t);
    for (let a = 0; a < 2 * Math.PI; a += Math.PI / 12) {
      const p = { ...newSwimmer(), x: f.x + Math.sin(a) * 3, z: f.z + Math.cos(a) * 3, y: f.y };
      slideRocks(p);
      assert.ok(!rockBlocksTrack(p, f));
      const station = duelStation(f, p);
      assert.ok(Math.abs(station.x) <= 33 && station.z >= LIMIT_Z);
      assert.ok(Math.abs(Math.hypot(station.x - f.x, station.z - f.z) - DUEL_STANDOFF) < 1e-8);
      p.heading = Math.atan2(f.x - p.x, p.z - f.z);
      p.offset = -routeDepth(p.z,p.x) - f.y;
      for (let elapsed = 0; elapsed < 2; elapsed += dt) {
        const x = f.x + (elapsed < 0.6 ? 0 : 0.13 * Math.sin(elapsed * 36));
        p.offset += (-routeDepth(p.z,p.x) - f.y - p.offset) * blend(4, dt);
        const z = f.z + (p.y - f.y) * 13 / 13.6;
        swim(p, station.x - p.x, station.z - p.z, dt, Math.atan2(x - p.x, p.z - z));
        assert.ok(inTrackRange("duel", x - p.x, z - p.z, p.heading, DUEL_REACH, DUEL_HALF_ANGLES[e.s]));
      }
    }
  }
});
test("only steering away from the fish gives up a duel", () => {
  assert.equal(steersAway(1, 0, 3, 0), false);
  assert.equal(steersAway(0, 1, 3, 0), false);
  assert.equal(steersAway(-1, 0, 3, 0), true);
  assert.equal(steersAway(-0.7, 0.7, 3, 0), true);
  assert.equal(steersAway(-0.3, 0, 3, 0), false);
});
test("patrolling fish clear the space around a duel without jumping", () => {
  const center = { x: 1.8, z: -12.8 }, home = { x: 1, z: -11.8 };
  let last = null;
  for (let x = -2; x <= 5; x += 0.01) {
    const place = { x, z: -12.5 }, push = clearingOffset(place, home, center);
    const moved = { x: place.x + push.x, z: place.z + push.z };
    assert.ok(Math.hypot(moved.x - center.x, moved.z - center.z) >= DUEL_CLEARING - 1e-9);
    last = moved;
  }
  assert.ok(last);
  assert.deepEqual(clearingOffset({ x: 9, z: 0 }, home, center), { x: 0, z: 0 });
});
test("a lost duel names its reason and uses the right particle", () => {
  for (const species of reefSpecies.filter(s => s.gesture === "hold"))
    assert.match(tells[species.tell].lost, /손을 떼요/);
  assert.equal(asSubject("자바리"), "자바리가");
  assert.equal(asSubject("가시복"), "가시복이");
  assert.equal(asSubject("돌돔"), "돌돔이");
});

test("rear cone holds the original heading, has hysteresis and resets on release", () => {
  const push = (degrees, elapsed = 0) => {
    const a = degrees * Math.PI / 180;
    return backstep(0, Math.sin(a), Math.cos(a), elapsed, 0.02);
  };
  for (const sign of [-1, 1]) {
    assert.ok(push(sign * 60).reverse);
    assert.ok(!push(sign * 61).reverse);
    assert.ok(push(sign * 64, 0.1).reverse);
    assert.equal(push(sign * 67, 0.1).elapsed, 0);
  }
  assert.equal(backstep(0, 0, 0, 0.2, 0.02).elapsed, 0);
  for (const hz of [20, 60, 120]) {
    for (const moving of [false, true]) {
      const p = { ...newSwimmer(), x: 0, z: -2, y: -5 };
      if (moving) swim(p, 0, -1, 1 / hz);
      for (let n = 0; n < 3; n++) {
        const z = p.z;
        for (let j = 0; j < hz / 5; j++) swim(p, 0, 1, 1 / hz);
        assert.ok(Math.abs(p.z - z - SPEED.water * SPEED.factor * BACKSTEP.share / 5) < 1e-8);
        swim(p, 0, 0, 1 / hz);
        assert.equal(p.heading, 0);
      }
      for (let j = 0; j < hz * BACKSTEP.seconds; j++) swim(p, 0, 1, 1 / hz);
      assert.equal(p.heading, 0);
      swim(p, 0, 1, 1 / hz);
      assert.ok(!p.reverse && Math.abs(p.heading) > 0);
    }
  }
});
test("duel steering bypasses the flick and a new dive clears its timer", () => {
  const p = newSwimmer();
  swim(p, 0, 1, 0.02);
  assert.ok(p.reverse);
  swim(p, 0, 1, 0.02, 0.7);
  assert.ok(!p.reverse && p.heading > 0 && p.rearTime === 0);
  assert.ok(steersAway(0, 1, 0, -3));
  assert.ok(!newSwimmer().reverse);
});
test("startled follow fish keep clear of basalt and can regain their patrol", () => {
  for (const e of duelEntries.filter(e => e.s < 10 && reefSpecies[e.s].gesture === "follow")) {
    for (let i = 0; i < 16; i++) {
      let patrol = { time: i * 0.85 };
      const origin = fishPlace(e, patrol.time), dt = 1 / 30;
      let previous = origin;
      for (let j = 0; j < 65; j++) {
        const captain = { x: previous.x + Math.cos(i), z: previous.z + Math.sin(i) };
        patrol = shyFish(e, patrol, captain, dt);
        assert.ok(patrol.fleeing);
        assert.ok(fishClear(previous, patrol.position));
        const follows = FOLLOW_SWIM[e.s];
        assert.ok(separation(previous, patrol.position) <= SPEED.water * SPEED.factor * (follows ? follows.dash * 1.01 : .55) * dt + 1e-8);
        if (!follows) assert.ok(separation(origin, patrol.position) <= SHY.leash + 1e-8);
        else assert.ok(escapeClear(previous, patrol.position, e.s));
        previous = patrol.position;
      }
      for (let j = 0; j < (FOLLOW_SWIM[e.s] ? 360 : 120) && patrol.place; j++) {
        patrol = shyFish(e, patrol, null, dt);
        assert.ok(separation(previous, patrol.position) <= (FOLLOW_SWIM[e.s] ? 2.65 : SHY.returnSpeed) * dt + 1e-8);
        previous = patrol.position;
      }
      assert.deepEqual(patrol.position, origin);
      assert.ok(!patrol.place);
    }
  }
});
test("stick dimensions fit the deck, the helmet and both return rings", async () => {
  const saved = globalThis.location;
  try {
    globalThis.location = { search: "?who=stick" };
    const m = await import("../site/studies/captain-dive/reef-motion.mjs?stick-test");
    assert.equal(CAPTAIN.height, 2.15);
    assert.equal(m.CAPTAIN.height, 2.15 * 1.25);
    assert.equal(m.helmetFit([0,0,0], [0,1,0], 1.32).radius, 0.28 * 1.25 * 1.32);
    for (const home of [m.HOME, m.DEEP_BUOY]) {
      const deck = m.onDeck(home, 0);
      assert.equal(deck.y, m.BOAT.deck + m.CAPTAIN.feet);
      assert.ok(m.BOAT.ropeRadius < 1.16);
      assert.equal(m.boardPlace(home, m.BOAT.board, 0).y, deck.y);
    }
  } finally {
    if (saved === undefined) delete globalThis.location;
    else globalThis.location = saved;
  }
});

test("the larger stick rowboat leaves the captain unchanged and clears both moorings", async () => {
  const saved = globalThis.location;
  try {
    globalThis.location = { search: "?who=stick" };
    const m = await import("../site/studies/captain-dive/reef-motion.mjs?stick-test");
    const hull = m.BOAT;
    assert.equal(BOAT.length, 3.66);
    assert.equal(BOAT.scale, 1);
    assert.equal(m.CAPTAIN.scale, 1.25);
    assert.equal(hull.scale, 1.5);
    assert.equal(hull.length, BOAT.length * 1.5);
    assert.equal(hull.beam, 3.21);
    assert.equal(hull.deck, 0.12);
    assert.ok(Math.abs(hull.length / m.CAPTAIN.height - 5.49 / 2.6875) < 1e-10);
    const entry = m.jumpPlace(hull.launch, 0);
    assert.equal(entry.x, m.HOME.x + 1.52);
    assert.ok(Math.abs(entry.z - 4.2525) < 1e-9);
    for (const home of [m.HOME, m.DEEP_BUOY]) {
      const boat = m.boatPlace(home, 0);
      assert.ok(boat.z - hull.beam / 2 - home.z > 1.16);
      for (const [x, z, w, d] of m.rocks) {
        // Each pair bounds one run of planks. Include the stem and allow 0.03 for roll.
        for (let i = 1; i < hullStations.length; i++) {
          const [a, b] = [hullStations[i - 1], hullStations[i]];
          const right = i === hullStations.length - 1 ? 1.88 : b[0];
          const dx = Math.max(0, boat.x + a[0] * hull.scale - x - .03,
            x - boat.x - right * hull.scale - .03);
          const dz = Math.max(0, Math.abs(z - boat.z) - Math.max(a[1], b[1]) * hull.scale);
          assert.ok(Math.hypot(dx / w, dz / d) > 1);
        }
      }
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        const from = { ...m.newSwimmer(), x: home.x + Math.cos(a), z: home.z + Math.sin(a),
          y: -m.routeDepth(home.z) };
        // Approach with a held stick from every side, including the narrow deep corner.
        const approach = { ...from, x: home.x + 1.6 * Math.cos(a), z: home.z + 1.6 * Math.sin(a),
          heading: a - Math.PI / 2, buoy: [home.x, home.z] };
        let dwell = 0;
        for (let frame = 0; frame < 150 && dwell <= 0.46; frame++) {
          m.swimFromBoat(approach, -Math.cos(a), -Math.sin(a), 1 / 60);
          dwell = m.returnDwell(approach, home, true, dwell, 1 / 60);
        }
        assert.ok(dwell > 0.46);
        assert.ok(Math.hypot(approach.vx, approach.vz) <= m.BRAKE.slow * m.SPEED.water * m.SPEED.factor + 1e-9);
        const duration = m.riseSeconds(-from.y);
        let prev = from;
        for (let j = 1; j <= Math.ceil(duration * 60); j++) {
          const p = m.upRope(from, home, Math.min(duration, j / 60));
          assert.ok(separation(prev, p) < 0.15);
          assert.ok(Math.hypot(p.x - home.x, p.z - home.z) >= hull.ropeRadius);
          assert.ok(!m.rockBlocksTrack(prev, p, m.CAPTAIN.padding, 1));
          prev = p;
        }
        for (let j = 0; j <= 84; j++) {
          const p = m.boardPlace(home, j / 60, duration + j / 60);
          assert.ok(separation(prev, p) < 0.15);
          if (Math.abs(p.z - (boat.z - hull.beam / 2)) < 0.25) {
            const b = m.boatPlace(home, duration + j / 60);
            assert.ok(p.y - m.CAPTAIN.feet > b.y + 0.48 * hull.scale + 0.03);
          }
          prev = p;
        }
        assert.ok(separation(prev, m.onDeck(home, duration + hull.board)) < 1e-8);
      }
    }
  } finally {
    if (saved === undefined) delete globalThis.location;
    else globalThis.location = saved;
  }
});

test("the boundary band slows only the inward component at walls and along ellipse normals", () => {
  assert.equal(boundarySpeed(-1), 0);
  assert.equal(boundarySpeed(BRAKE.band), 1);
  for (let i = 1; i <= 100; i++)
    assert.ok(boundarySpeed(i / 100) > boundarySpeed((i - 1) / 100));
  const p = { x: 5, z: 0, y: -5 };
  assert.deepEqual(coast(p, 2, 1, []), { vx: 0, vz: 1 });
  assert.deepEqual(coast(p, -2, 1, []), { vx: -2, vz: 1 });
  assert.deepEqual(coast({ ...p, x: -5, z: -30 }, -2, -1, []), { vx: 0, vz: -1 });
  for (const [z, dir] of [[LIMIT_Z, -1], [BOAT.southLimit, 1]]) {
    assert.deepEqual(coast({ ...p, x: 0, z }, 2, dir, []), { vx: 2, vz: 0 });
    assert.deepEqual(coast({ ...p, x: 0, z }, 2, -dir, []), { vx: 2, vz: -dir });
  }
  const a = 1 + CAPTAIN.padding, b = 2 + CAPTAIN.padding;
  const rock = [[0, 0, 1, 2, 2]];
  const x = a / Math.SQRT2, z = b / Math.SQRT2;
  // At 45 degrees in ellipse space (b,a) is normal and (-a,b) is tangent.
  const m = coast({ x, z, y: -6 }, -b - a, -a + b, rock);
  assert.ok(Math.abs(m.vx + a) + Math.abs(m.vz - b) < 1e-8);
  assert.deepEqual(coast({ x, z, y: -6 }, b, a, rock), { vx:b, vz:a });
  assert.deepEqual(coast({ x, z, y: 0 }, -b, -a, rock), { vx:-b, vz:-a });
});
test("rope speed needs a returning swimmer and never delays automatic steering", () => {
  assert.equal(ropeSpeed(0), BRAKE.slow);
  assert.equal(ropeSpeed(BRAKE.ring), BRAKE.slow);
  assert.equal(ropeSpeed(BRAKE.rope), 1);
  assert.ok(ropeSpeed(2) > BRAKE.slow && ropeSpeed(2) < ropeSpeed(3));
  const start = { ...newSwimmer(), x: HOME.x, y: -5, z: HOME.z - 1.1 };
  const out = { ...start }, back = { ...start, buoy: [HOME.x, HOME.z] }, auto = { ...back };
  swimFromBoat(out, 0, -1, 1 / 60);
  swimFromBoat(back, 0, -1, 1 / 60);
  swimFromBoat(auto, 0, -1, 1 / 60, 0);
  assert.equal(out.vz, auto.vz);
  assert.ok(Math.abs(back.vz / out.vz - BRAKE.slow) < 1e-9);
});
test("a held stick stops at a rock, floats, then slides tangentially at full speed", () => {
  for (const hz of [10, 20, 60, 120]) {
    const p = { ...newSwimmer(), x: 6, y: -routeDepth(-22,6), z: -22, heading: Math.PI / 2 };
    const wall = 10 - 1.5 - CAPTAIN.padding;
    let previous = Infinity;
    for (let i = 0; i < 3 * hz; i++) {
      swim(p, 1, 0, 1 / hz);
      if (p.x > wall - .6) {
        assert.ok(p.vx <= previous);
        previous = p.vx;
      }
    }
    assert.ok(p.x <= wall && wall - p.x <= BRAKE.stop);
    assert.ok(p.cruise < .01 && p.vx === 0);
    for (let i = 0; i < hz; i++) swim(p, 0, -1, 1 / hz);
    assert.ok(-p.vz > SPEED.water * SPEED.factor * .99 && p.z < -25);
  }
});
test("the centre rock can be rounded after approaching it head on", () => {
  const p = { ...newSwimmer(), x: 10, z: -18.5, y: -routeDepth(-18.5,10) };
  for (const [x, z, n] of [[0,-1,45],[-1,-.1,46],[0,-1,90],[.48,-1,36]]) {
    for (let i = 0; i < n; i++) {
      swim(p, x, z, 1 / 60);
      assert.ok(Math.hypot((p.x - 10) / (1.5 + CAPTAIN.padding),
        (p.z + 22) / (1.6 + CAPTAIN.padding)) >= 1 - 1e-8);
    }
  }
  assert.ok(p.z < -25);
});
