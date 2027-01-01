import assert from "node:assert/strict";
import test from "node:test";
import { STROKE, RIPPLE, JELLY, DAY } from "../site/studies/captain-dive/palau-values.mjs?v=kid77";
import { LAKE, TIMES, PIERS, middle, halfWidth, shadeAt, beforeShade, keepAfloat } from "../site/studies/captain-dive/palau-lake.mjs?v=kid77";
import { newWater, strike, stepWater, settling, strengthAt, passes } from "../site/studies/captain-dive/palau-ripple-rules.mjs?v=kid77";
import { newSwimmer, swimOn, stirs, clipAt, given } from "../site/studies/captain-dive/palau-swim-rules.mjs?v=kid77";
import { newFlock, stepFlock, carried, paceAt, STRETCH } from "../site/studies/captain-dive/palau-flock-rules.mjs?v=kid77";

const DT = 1 / 60, idle = { mode: "idle", x: 0, z: 0, speed: 0 }, up = { mode: "walk", x: 0, z: -1, speed: 1 };
const quiet = () => newWater();
const still = (time, z = time.start.z) => ({ x: middle(z), z });

// ---- The water ----
test("a stroke in quiet water makes a small ring that turns nobody over", () => {
  const water = quiet(), ring = strike(water, 0, 0);
  for (let far = 0; far < 6; far += .25) assert.ok(strengthAt(ring, far) < RIPPLE.topple, "at " + far);
});
test("strokes on top of each other make greater and greater rings", () => {
  const water = quiet(), rings = [];
  for (let i = 0; i < 5; i++) { rings.push(strike(water, 0, 0).power); for (let t = 0; t < STROKE.whole; t += DT) stepWater(water, DT, true); }
  for (let i = 1; i < 4; i++) assert.ok(rings[i] > rings[i - 1] + .05, rings.join(" "));
  assert.ok(rings[2] > RIPPLE.topple * 1.6);
  assert.equal(water.level, 1);
});
test("the water is quiet again one to two seconds after he lets go", () => {
  for (const [strokes, least, longest] of [[1, .7, 1.4], [6, 1.6, 2.4]]) {
    const water = quiet();
    for (let i = 0; i < strokes; i++) strike(water, 0, 0);
    const said = settling(water.level);
    let t = 0;
    while (water.level > 0) { stepWater(water, DT, false); t += DT; }
    assert.ok(t > least && t < longest, strokes + " strokes: " + t);
    assert.ok(Math.abs(t - said) < .05);
  }
});
test("nothing settles while he strokes", () => {
  const water = quiet();
  strike(water, 0, 0);
  const level = water.level;
  stepWater(water, 1, true);
  assert.equal(water.level, level);
});
test("a ring runs over each place once, whatever the length of a frame", () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 25]) for (const far of [.2, 1, 2.7, 4]) {
    const water = quiet(), ring = strike(water, 0, 0);
    let times = 0;
    for (let t = 0; t < ring.life - dt; t += dt) { stepWater(water, dt, false); if (passes(ring, far)) times++; }
    assert.ok(far < RIPPLE.from ? times >= 1 : times === 1, far + " at " + dt + ": " + times);
  }
});
test("a ring is weaker farther out and deeper down, and old rings are gone", () => {
  const water = quiet(), ring = strike(water, 0, 0);
  assert.ok(strengthAt(ring, 1) > strengthAt(ring, 3) && strengthAt(ring, 3) > strengthAt(ring, 6));
  assert.ok(strengthAt(ring, 2, .5) > strengthAt(ring, 2, 2));
  for (let t = 0; t < RIPPLE.life[1] + .1; t += DT) stepWater(water, DT, false);
  assert.equal(water.waves.length, 0);
});

// ---- Swimming ----
function swim(hand, seconds, level = 0, dt = DT) {
  const him = newSwimmer(0, 0, 0);
  for (let t = 0; t < seconds; t += dt) swimOn(him, hand(t) ? up : idle, dt, level);
  return him;
}
test("one short touch is one whole stroke, however short", () => {
  const short = swim(t => t < .05, 5), long = swim(t => t < .6, 5);
  assert.equal(short.strokes, 1);
  assert.equal(long.strokes, 1);
  assert.ok(Math.abs(short.z - long.z) < .15, short.z + " " + long.z);
  assert.ok(-short.z > 2.4, "a stroke takes him more than his own length: " + -short.z);
});
test("he answers the thumb at once and glides on after it", () => {
  assert.ok(-swim(() => true, .25).z > .06);
  const one = -swim(t => t < .1, STROKE.whole).z, after = -swim(t => t < .1, STROKE.whole + 2).z - one;
  assert.ok(after > one, "the glide " + after + " is longer than the stroke " + one);
});
test("the same stroke carries farther in quiet water than in churned water", () => {
  const calm = -swim(t => t < .1, 6, 0).z, rough = -swim(t => t < .1, 6, 1).z;
  assert.ok(calm > rough * 1.12, calm + " " + rough);
});
test("a held thumb strokes again and again, goes faster, and never too fast", () => {
  const held = swim(() => true, 10), patient = swim(t => t % 2.3 < .3, 10);
  assert.ok(held.strokes >= 9 && patient.strokes === 5);
  assert.ok(-held.z > -patient.z);
  assert.ok(Math.hypot(held.vx, held.vz) <= STROKE.most + 1e-6);
});
test("swimming is the same at every frame rate", () => {
  const at = [1 / 25, 1 / 60, 1 / 144].map(dt => swim(t => t % 2 < .5, 6, 0, dt).z);
  assert.ok(Math.max(...at) - Math.min(...at) < .25, at.join(" "));
});
test("the stroke gives its whole push and the picture of it runs without a jump back", () => {
  assert.equal(given(0), 0);
  assert.ok(Math.abs(given(STROKE.whole) - 1) < 1e-9);
  for (let t = 0; t <= STROKE.whole; t += .01) assert.ok(clipAt(t) >= 0 && clipAt(t) < 1.4);
});

// ---- The lake ----
test("he and the flock stay on the lake", () => {
  for (const z of [-200, -70, 0, 33, 200]) for (const x of [-40, 0, 40]) {
    const p = { x, z };
    keepAfloat(p);
    assert.ok(Math.abs(p.x - middle(p.z)) < halfWidth(p.z) && p.z > LAKE.east && p.z < LAKE.west);
  }
});
test("he comes up to a pier, near enough to have arrived, and never under it", () => {
  for (const pier of Object.values(PIERS)) for (const x of [-1, 0, 1]) {
    const p = { x: pier.x + x, z: pier.z * 1.02 };
    keepAfloat(p);
    assert.ok(Math.abs(p.z) < Math.abs(pier.z) - 1 && Math.hypot(p.x - pier.x, p.z - pier.z) < pier.reach);
  }
});
test("each time of the day leads from one pier to the other, with the shade before the goal", () => {
  for (const time of Object.values(TIMES)) {
    assert.ok((time.goal.z - time.start.z) * time.sun > 100);
    for (let x = -7; x < 7; x += .5) assert.ok(beforeShade(time, x, time.goal.z) < 0 && beforeShade(time, x, time.start.z) > 0);
  }
  assert.equal(TIMES.morning.goal, PIERS.east);
  assert.equal(TIMES.afternoon.goal, PIERS.west);
});

// ---- The flock ----
function run(time, seconds, { hand = () => idle, water = quiet(), him = still(time), dt = DT, about } = {}) {
  const flock = newFlock(time, undefined, about);
  for (let t = 0; t < seconds; t += dt) stepFlock(flock, dt, { water, him, about });
  return flock;
}
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
test("the flock goes to the sun: east in the morning, west in the afternoon, at its own pace", () => {
  for (const time of Object.values(TIMES)) for (const dt of [1 / 30, 1 / 60]) {
    const flock = newFlock(time, undefined, 0), was = Float32Array.from(flock.z), him = { x: 60, z: 0 };
    let t = 0;
    for (; t < 3; t += dt) stepFlock(flock, dt, { water: quiet(), him, about: 0 });
    const inside = [...was.keys()].filter(i => Math.abs(was[i]) < 8), way = mean(inside.map(i => (flock.z[i] - was[i]) * time.sun)) / t;
    assert.ok(way > DAY[time.id].speed * .55 && way < DAY[time.id].speed * 1.2, time.id + " " + way); // units a second
  }
});
test("they stop before the shade and gather there, none goes into it", () => {
  for (const time of Object.values(TIMES)) {
    const about = time.shade - time.sun * 8, flock = run(time, 45, { about, him: { x: 60, z: about } });
    const left = [...flock.z].map((z, i) => beforeShade(time, flock.x[i], z));
    assert.ok(Math.min(...left) > -1, time.id + " " + Math.min(...left));
    const near = left.filter(d => d < 5).length / 5, open = left.filter(d => d > 6 && d < 16).length / 10;
    assert.ok(near > open * 1.5, time.id + ": " + near + " a unit before the shade, " + open + " in the open");
  }
});
test("a great ring turns them over, and each finds the sun again; none is lost", () => {
  const time = TIMES.afternoon, water = quiet(), him = still(time, 0), flock = newFlock(time, undefined, 0);
  water.level = 1;
  strike(water, him.x, him.z);
  let over = 0;
  for (let t = 0; t < 1.4; t += DT) { stepWater(water, DT, false); over += stepFlock(flock, DT, { water, him, about: 0 }); }
  assert.ok(over > 15, over + " turned over");
  assert.ok([...flock.age].some(age => age >= 0));
  for (let t = 0; t < JELLY.toppled + JELLY.dazed + 4; t += DT) { stepWater(water, DT, false); stepFlock(flock, DT, { water, him, about: 0 }); }
  assert.ok([...flock.age].every(age => age === -1));
  assert.ok([...flock.heading].every((h, i) => Math.cos(h - Math.PI) > .5 || beforeShade(time, flock.x[i], flock.z[i]) < 4));
  assert.equal(flock.count, DAY.afternoon.count);
  assert.ok([...flock.x].every((x, i) => Math.abs(x - middle(flock.z[i])) <= halfWidth(flock.z[i])));
});
test("a small ring rocks them and turns nobody over", () => {
  const time = TIMES.afternoon, water = quiet(), him = still(time, 0), flock = newFlock(time, undefined, 0);
  strike(water, him.x, him.z);
  let over = 0, most = 0;
  for (let t = 0; t < 1.4; t += DT) { stepWater(water, DT, false); over += stepFlock(flock, DT, { water, him, about: 0 }); most = Math.max(most, ...flock.blow); }
  assert.equal(over, 0);
  assert.ok(most > .05);
});
test("the flock is as thick everywhere he comes, and nobody is seen to appear", () => {
  for (const time of Object.values(TIMES)) {
    const flock = newFlock(time), him = still(time), reach = 13.6, seen = [];
    let was = Float32Array.from(flock.z), about = him.z;
    for (let t = 0; (time.shade - him.z) * time.sun > 24; t += DT) {
      him.z += time.sun * 2.6 * DT;
      him.x = middle(him.z);
      about = him.z + time.sun * 2.8;
      stepFlock(flock, DT, { water: quiet(), him, about, reach });
      for (let i = 0; i < flock.count; i++) if (Math.abs(flock.z[i] - was[i]) > 1) assert.ok(Math.abs(was[i] - about) > reach - .3 && Math.abs(flock.z[i] - about) > reach - .3);
      was = Float32Array.from(flock.z);
      if (t > 14) for (let k = -10; k < 10; k += 5) seen.push([...flock.z].filter(z => z - about >= k && z - about < k + 5).length);
    }
    const usual = flock.count / STRETCH * 5;
    assert.ok(Math.min(...seen) > usual * .3, time.id + ": the thinnest stretch " + Math.min(...seen) + " of " + usual);
  }
});
test("a quiet flock takes him along, a turned over one does not", () => {
  const time = TIMES.afternoon, flock = newFlock(time, undefined, 0), him = still(time, 0);
  assert.ok(carried(flock, him) > .7);
  flock.age.fill(.5);
  assert.equal(carried(flock, him), 0);
  assert.ok(paceAt(time, 0, 0) > .8 && paceAt(time, him.x, shadeAt(time, him.x) - .3) < .05);
});

// ---- Two habits of the hand, over the whole lake ----
function cross(time, press) {
  const him = newSwimmer(middle(time.start.z), time.start.z, time.start.heading), water = newWater(), flock = newFlock(time);
  let t = 0, ride = 0;
  for (; t < 200; t += DT) {
    const x = (middle(him.z + time.sun * 5) - him.x) * .12, r = Math.hypot(x, 1);
    ride += (carried(flock, him) - ride) * (1 - Math.exp(-1.6 * DT));
    him.rideZ = time.sun * ride * DAY[time.id].ride * paceAt(time, him.x, him.z);
    const n = swimOn(him, press(t) ? { mode: "walk", x: x / r, z: time.sun / r, speed: 1 } : idle, DT, water.level, keepAfloat);
    for (let i = 0; i < n; i++) strike(water, him.x, him.z, him.push);
    stepWater(water, DT, stirs(him));
    stepFlock(flock, DT, { water, him, about: him.z + time.sun * 2.8 });
    if (time.id === "morning" ? Math.hypot(him.x - time.goal.x, him.z - time.goal.z) < time.goal.reach : beforeShade(time, him.x, him.z) < 5.5) break;
  }
  return { seconds: t, topples: flock.topples, strokes: him.strokes };
}
test("both hands reach the other side; only the hand that does not wait turns the flock over", () => {
  for (const time of Object.values(TIMES)) {
    const held = cross(time, () => true), patient = cross(time, t => t % 2.3 < .3);
    assert.ok(held.seconds < 90 && patient.seconds < 110, time.id + " " + JSON.stringify([held, patient]));
    assert.ok(patient.topples === 0, time.id + " " + JSON.stringify(patient));
    assert.ok(held.topples > 150);
    assert.ok(held.seconds < patient.seconds, "holding is the faster way: nobody is made to wait");
  }
});
