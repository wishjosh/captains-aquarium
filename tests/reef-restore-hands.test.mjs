import test from "node:test";
import assert from "node:assert/strict";
import {
  ARC, BODY, DWELL, EDGE, GLIDE, HELD, LEVEL, ROOT, SHOAL, SHOT, STAY, WAVES, WAYS, armsOut, dwellStep, glideStep, helmetFrom, holdWay, partOf, placeAt,
  pressShoal, reachPose, rootStep, seedlingLean, settleStep, shoalAt, shoalSpread, shotStand, standFor, standOff, stayStep, waveAt, wayRound, workOf,
} from "../site/studies/captain-dive/reef-restore-hands.mjs";
import { PLANT_SECONDS, restoreSites, safeRestoreMove } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid68";

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rockAt = spot => {
  const p = { x: spot.x, z: spot.z, y: -3 };
  safeRestoreMove(p, 0, 0);
  return gap(p, spot) > .02;
};
const around = (bed, far = 3) => Array.from({ length: 16 }, (_, k) => {
  const a = k * Math.PI / 8;
  return { x: bed.x + Math.sin(a) * far, z: bed.z - Math.cos(a) * far };
});
// The look-down picture: one length north is about .72 up the screen, one length of height about .69.
const NORTH = .72, HIGH = .69;

test("for the flag the captain rests on the side he came from, never over the bed, and clear of rock", () => {
  const most = Math.PI - ARC.south, reach = standOff(WAYS.dive);
  for (const bed of restoreSites) for (const from of around(bed)) {
    const stand = standFor(bed, from, rockAt, reach, most);
    assert.ok(Math.abs(stand.bearing) <= most + 1e-9, "not within the south arc");
    assert.ok(Math.abs(gap(stand, bed) - reach) < 1e-9);
    assert.ok(!rockAt(stand), "the stand is in open water");
    // Come from north, east or west, he stays on that side.
    const came = Math.atan2(from.x - bed.x, bed.z - from.z);
    if (Math.abs(came) <= most && !rockAt({ x: bed.x + Math.sin(came) * reach, z: bed.z - Math.cos(came) * reach })
      && !rockAt({ x: bed.x + Math.sin(came) * (reach + .8), z: bed.z - Math.cos(came) * (reach + .8) }))
      assert.ok(Math.abs(stand.bearing - came) < 1e-9);
  }
});

test("to plant he kneels on the north side, and the whole bed lies clear of his helmet on the screen", () => {
  const reach = standOff(WAYS.kneel) + EDGE, head = helmetFrom(WAYS.kneel);
  for (const bed of restoreSites) for (const from of around(bed)) {
    const stand = standFor(bed, from, rockAt, reach, ARC.north);
    assert.ok(Math.abs(stand.bearing) <= ARC.north + 1e-9);
    assert.ok(!rockAt(stand));
    // The helmet's middle from the bed's middle, as the look-down picture shows it.
    const north = (head.back + EDGE) * Math.cos(stand.bearing), east = (head.back + EDGE) * Math.sin(stand.bearing);
    const onScreen = Math.hypot(east, north * NORTH + head.up * HIGH);
    assert.ok(onScreen > BODY.helmetRadius + .45, "bed and young kelp outside the helmet: " + onScreen.toFixed(2));
  }
  // His arms can reach: shoulder to the rock is no longer than an arm.
  const shoulder = placeAt(BODY.shoulder, WAYS.kneel.tilt);
  assert.ok(Math.hypot(WAYS.kneel.ahead - shoulder.ahead, shoulder.up - WAYS.kneel.up) <= BODY.arm + 1e-9);
  assert.ok(WAYS.kneel.arms && !WAYS.dive.arms);
});

test("the way to the far side goes round the bed, not over it", () => {
  for (const bed of restoreSites) {
    const stand = standFor(bed, { x: bed.x, z: bed.z - 3 }, () => false, standOff(WAYS.kneel) + EDGE, ARC.north);
    for (const from of around(bed, 3.2)) {
      const path = wayRound(from, stand, bed);
      assert.equal(path.at(-1), stand);
      let nearest = Infinity, at = from;
      for (const next of path) {
        for (let k = 0; k <= 20; k++) {
          const p = { x: at.x + (next.x - at.x) * k / 20, z: at.z + (next.z - at.z) * k / 20 };
          if (gap(p, stand) > .9) nearest = Math.min(nearest, gap(p, bed));
        }
        at = next;
      }
      assert.ok(nearest > .85, "passes " + nearest.toFixed(2) + " from the bed");
    }
  }
});

test("pressed, he swims the rest by himself: no jump, no slide, the same at 60 and 30 frames", () => {
  const run = hz => {
    const player = { x: 0, z: 0, heading: 0, vx: 2, vz: 0 }, path = [{ x: 2, z: 1.5 }, { x: 0, z: 4 }], pace = { v: 2, age: 0 };
    let t = 0, most = 0, last = { ...player };
    for (; t < 6; t += 1 / hz) {
      const left = glideStep(player, path, 1 / hz, pace);
      most = Math.max(most, gap(player, last) * hz);
      last = { ...player };
      if (!left) break;
    }
    return { t, most, player };
  };
  const a = run(60), b = run(30);
  assert.ok(a.most <= GLIDE.speed + 1e-6 && b.most <= GLIDE.speed + 1e-6, "never faster than his swimming");
  assert.ok(gap(a.player, { x: 0, z: 4 }) <= GLIDE.close + 1e-9 && gap(b.player, { x: 0, z: 4 }) <= GLIDE.close + 1e-9);
  assert.ok(Math.abs(a.t - b.t) < .12, a.t + " " + b.t);
  assert.ok(a.t > 1 && a.t < 3);
  assert.equal(a.player.vx, 0);
  // A job may ask for a pace of its own.
  const quick = { x: 0, z: 0, heading: 0 }, own = { v: 0, age: 0, speed: 5, gain: 16 };
  while (glideStep(quick, [{ x: 0, z: 4 }], 1 / 60, own)) assert.ok(own.v <= 5);
  assert.ok(own.age < 4 / GLIDE.speed + .2 && gap(quick, { x: 0, z: 4 }) <= GLIDE.close);
  // Held up by a rock, he gives up after a moment and works from where he is.
  const stuck = { x: 0, z: 0 }, pace = { v: 0, age: 0 };
  let n = 0;
  while (glideStep(stuck, [{ x: 5, z: 0 }], 1 / 60, pace, () => {}) && n < 600) n++;
  assert.ok(Math.abs(n / 60 - GLIDE.limit) < .05);
});

test("the pose brings his hands to the rock and comes in from the swimming pose", () => {
  const player = { x: 1, y: -2, z: 3, heading: .7 }, touch = { x: 2.2, y: -3.5, z: 1.6 };
  assert.deepEqual(reachPose(player, touch, 1, 0), { x: 1, y: -2, z: 3, bend: 0 });
  for (const way of [WAYS.dive, WAYS.kneel]) {
    const p = reachPose(player, touch, 1, 1, way), fx = Math.sin(player.heading), fz = -Math.cos(player.heading);
    assert.ok(Math.abs(p.x + fx * way.ahead - touch.x) < 1e-9 && Math.abs(p.z + fz * way.ahead - touch.z) < 1e-9);
    assert.ok(Math.abs(p.y + way.up - touch.y) < 1e-9);
    assert.equal(p.bend, way.tilt);
  }
  assert.equal(reachPose(player, touch, 0, 1).bend, LEVEL);
  // Diving for the flag the palms themselves are on the rock.
  const hands = placeAt(BODY.hands, WAYS.dive.tilt);
  assert.ok(Math.abs(hands.ahead - WAYS.dive.ahead) < 1e-9 && Math.abs(hands.up - WAYS.dive.up) < 1e-9);
});

test("on the way he lies in the water, and only near the work does he come down to it and put his hands out", () => {
  for (const hz of [60, 30]) {
    const work = { ramp: 0, down: 0 };
    for (let t = 0; t < .5; t += 1 / hz) settleStep(work, 3, 1 / hz);
    assert.equal(work.ramp, 1, "lying after a moment");
    assert.equal(work.down, 0);
    assert.equal(armsOut(work.down), 0, "the arms still swim");
    for (let left = 1.6; left > 0; left -= 3 / hz) settleStep(work, left, 1 / hz);
    for (let t = 0; t < .4; t += 1 / hz) settleStep(work, 0, 1 / hz);
    assert.ok(work.down > .97 && armsOut(work.down) > .99);
  }
  // Whatever he holds, it is within his arms.
  for (const tilt of [.2, .5, .8]) for (const drop of [0, .2, .4]) {
    const way = holdWay(tilt, drop), shoulder = placeAt(BODY.shoulder, tilt);
    assert.ok(Math.hypot(way.ahead - shoulder.ahead, way.up - shoulder.up) <= BODY.arm);
    assert.ok(way.ahead > shoulder.ahead, "before him, not under him");
  }
});

test("the current comes in waves that are seen coming; the first bed is even and later beds differ", () => {
  for (let done = 0; done < 5; done++) {
    let before = waveAt(0, done), seen = 0, count = 0;
    assert.equal(before.push, 0, "still water first");
    for (let t = 0; t < 12; t += 1 / 60) {
      const w = waveAt(t, done);
      assert.ok(w.push >= 0 && w.push <= 1 && w.coming >= 0 && w.coming <= 1 && Math.abs(w.side) === 1);
      if (w.push > 0 && before.push === 0) {
        assert.ok(before.coming > .9, "it was seen coming");
        count++;
      }
      if (w.push === 0 && w.coming > .2) seen++;
      before = w;
    }
    assert.ok(count >= 4 && seen > 30);
  }
  const sides = row => new Set(row.map(([, side]) => side)).size, pauses = row => new Set(row.map(([pause]) => pause)).size;
  assert.equal(sides(WAVES.beds[0]), 1);
  assert.equal(pauses(WAVES.beds[0]), 1);
  assert.ok(sides(WAVES.beds[2]) === 2 && pauses(WAVES.beds[3]) === 2 && pauses(WAVES.beds[4]) === 2);
  assert.equal(WAVES.beds.length, restoreSites.length);
});

function plant(done, held, hz = 60, limit = 40) {
  let part = .02, t = 0, waited = 0;
  for (; t < limit && part < 1; t += 1 / hz) {
    const wave = waveAt(t, done), down = held(wave, t), next = rootStep(part, down, wave, 1 / hz, done, waited);
    assert.ok(next >= part, "what has taken hold stays");
    waited = down ? 0 : waited + 1 / hz;
    part = next;
  }
  return { t, part };
}
test("held down, a bed takes three to five seconds; let go, nothing is lost; the same at 60 and 30 frames", () => {
  for (let done = 0; done < 5; done++) {
    const a = plant(done, () => true), b = plant(done, () => true, 30);
    assert.ok(a.part >= 1 && a.t >= 3 && a.t <= 5, "bed " + done + ": " + a.t.toFixed(2));
    assert.ok(Math.abs(a.t - b.t) < .1);
    // Holding only while a wave is on the bed does nearly as well: that is when the roots shoot.
    const timed = plant(done, wave => wave.push > 0);
    assert.ok(timed.part >= 1 && timed.t < a.t + 1.5);
    // Holding only in still water is far slower: the waves are the reason to hold.
    const calm = plant(done, wave => wave.push === 0);
    assert.ok(calm.t > a.t * 2.5, "calm only " + calm.t.toFixed(1));
  }
  // The thumb down for a moment and up again: the roots stay where they were.
  const wave = waveAt(1.6, 0);
  const part = rootStep(.4, true, wave, .2, 0, 0);
  assert.ok(part > .4);
  assert.equal(rootStep(part, false, wave, 3, 0, 1), part);
});
test("left alone at the bed, Buoy helps after a while and the kelp is planted", () => {
  const alone = plant(2, () => false, 60, 60);
  assert.ok(alone.part >= 1 && alone.t > ROOT.wait && alone.t < ROOT.wait + 14, alone.t.toFixed(1));
  assert.equal(rootStep(.3, false, waveAt(1.6, 0), 1, 0, ROOT.wait - .1), .3);
});
test("the record keeps a bed's work in the old seconds, and a record left half done goes on", () => {
  for (const work of [0, .7, 1.75, 3.2, PLANT_SECONDS]) assert.ok(Math.abs(workOf(partOf(work, PLANT_SECONDS), PLANT_SECONDS) - work) < 1e-12);
  assert.equal(partOf(undefined, PLANT_SECONDS), 0);
  assert.equal(partOf(NaN, PLANT_SECONDS), 0);
  assert.equal(partOf(99, PLANT_SECONDS), 1);
  assert.equal(partOf(-1, PLANT_SECONDS), 0);
  assert.equal(workOf(2, PLANT_SECONDS), PLANT_SECONDS);
});
test("the young kelp is laid over by a wave unless his hands are on it", () => {
  const wave = waveAt(WAVES.first + WAVES.beds[0][0][0] + WAVES.hit / 2, 0), still = waveAt(0, 0);
  assert.ok(wave.push > .9);
  assert.ok(seedlingLean(wave, false, .1) > 1, "right over");
  assert.ok(seedlingLean(wave, true, .1) < .4 * seedlingLean(wave, false, .1));
  assert.ok(seedlingLean(still, false, .1) < .2);
  assert.ok(seedlingLean(wave, false, .9) < seedlingLean(wave, false, .1), "rooted, it stands better");
  const recoil = waveAt(WAVES.first + WAVES.beds[0][0][0] + WAVES.hit * .86, 0);
  assert.ok(seedlingLean(recoil, true, .1) < 0, "it springs back as the wave passes");
});

test("stopped beside the fish for a moment the camera comes up; passing by it does not", () => {
  let dwell = 0;
  for (let i = 0; i < 23; i++) dwell = dwellStep(dwell, true, 1 / 60);
  assert.ok(dwell < DWELL);
  for (let i = 0; i < 2; i++) dwell = dwellStep(dwell, true, 1 / 60);
  assert.ok(dwell >= DWELL);
  assert.equal(dwellStep(dwell, false, 1 / 60), 0);
  let passing = 0;
  for (let i = 0; i < 600; i++) passing = dwellStep(passing, i % 20 === 0, 1 / 60);
  assert.ok(passing < DWELL);
  assert.ok(DWELL >= .3 && DWELL <= .5);
});
test("kept in one place beside the fish with the thumb still pushing counts as stopped; swimming by does not", () => {
  // Hovering over the fish, a little this way and that.
  let stay = null, t = 0;
  for (; t < 3 && !(stay?.t >= HELD); t += 1 / 60) stay = stayStep(stay, { x: .3 * Math.sin(t * 9), z: .3 * Math.cos(t * 7) }, 1 / 60);
  assert.ok(stay.t >= HELD && t < HELD + .1, "about a second: " + t.toFixed(2));
  // Swimming through at his pace he is never a second in one circle; nor at a third of it.
  for (const pace of [3.5, 1.2]) {
    let most = 0;
    stay = null;
    for (t = 0; t < 4; t += 1 / 30) { stay = stayStep(stay, { x: pace * t, z: 0 }, 1 / 30); most = Math.max(most, stay.t); }
    assert.ok(most < HELD, pace + ": " + most.toFixed(2));
  }
  assert.ok(HELD >= .8 && HELD <= 1.2 && STAY <= 1.2);
});
test("he takes the photograph from the side, never from between the eye and the fish", () => {
  const fish = { x: -3.5, z: 2 };
  for (const from of around(fish, 2.8)) {
    const stand = shotStand(fish, from);
    assert.ok(Math.abs(stand.bearing) <= Math.PI - SHOT.south + 1e-9);
    assert.ok(Math.abs(gap(stand, fish) - SHOT.near) < 1e-9);
  }
  // That side taken by something, he goes to the same place on the other side.
  const east = shotStand(fish, { x: 0, z: 2 }), west = shotStand(fish, { x: 0, z: 2 }, spot => spot.x > fish.x);
  assert.ok(east.x > fish.x && west.x < fish.x);
  assert.ok(Math.abs(west.bearing + east.bearing) < 1e-9);
  assert.ok(SHOT.near <= SHOT.far);
  // Lying toward the fish, the whole of his helmet is outside the camera's frame, and so are his hands.
  const helmet = SHOT.near - (BODY.helmet[0] - BODY.hips[0]) - BODY.helmetRadius, hands = SHOT.near - (BODY.hands[0] - BODY.hips[0]);
  assert.ok(helmet >= SHOT.frame / 2 && hands >= SHOT.frame / 2, helmet.toFixed(2) + " " + hands.toFixed(2));
});
test("the fish gather soon and stay a while; too soon costs nothing and it gets easier", () => {
  assert.ok(!shoalAt(0).together, "apart as the camera comes up");
  let first = null, long = 0, run = 0;
  for (let t = 0; t < 12; t += 1 / 60) {
    const { together, close } = shoalAt(t);
    assert.ok(close >= 0 && close <= 1);
    if (together && first === null) first = t;
    run = together ? run + 1 / 60 : 0;
    long = Math.max(long, run);
  }
  assert.ok(first < 2, "the first gathering comes within two seconds: " + first);
  assert.ok(long >= 2 && long <= 3.2);
  assert.equal(pressShoal(.1), "early");
  assert.equal(pressShoal(first + .5), "hit");
  // After two early presses they stay together longer; after four, any press takes them.
  let longer = 0;
  run = 0;
  for (let t = 0; t < 14; t += 1 / 60) { run = shoalAt(t, SHOAL.easy).together ? run + 1 / 60 : 0; longer = Math.max(longer, run); }
  assert.ok(longer > long + 1);
  assert.equal(pressShoal(.1, SHOAL.any), "hit");
  assert.ok(shoalSpread(0) > 1.5 && shoalSpread(1) < .6);
});
