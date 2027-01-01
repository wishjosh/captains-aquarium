// The count at the outer reef: a dense school of red snappers over the edge, and the humphead wrasses that go slowly to and fro beneath it.
// A great ring breaks the school: its fish dart up and apart and hide everything, and the wrasses draw in under the lip. Whoever waits sees
// the school close again and the wrasses come out. No page, no drawing: the scene and the tests run the same rules.
import { strengthAt, passes } from "./palau-ripple-rules.mjs?v=kid76";
import { CLEFTS, OUT, ease, flat, placeOf, seed, spot } from "./palau2-land.mjs?v=kid76";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
export const COUNT = Object.freeze({
  near: 7,                    // further from him than this a wrasse is only a shape in the blue
  fright: .36,                // a ring this strong at a fish startles it. One stroke in quiet water never does
  broken: .3, mended: .06,    // the share of startled fish at which the school is broken, and is whole again
  stay: [2.4, 3.9],           // how long a startled fish stays away once the water has settled
  calm: .3,                   // the water counts as settled below this level
  wary: .42,                  // a ring this strong sends a wrasse under the lip
  tap: 34,                    // how far from a wrasse, in pixels, a finger may come down
  fisher: 7,                  // what the fisherman wrote down
});

// ---- The school ----
// It turns slowly on itself in a long oval off the edge, and the whole of it drifts along the edge and back.
export const SCHOOL = Object.freeze({ count: 92, s: 16.6, drift: 2.6, out: 3.1, long: 4.9, wide: 1.7, top: -1.15, thick: 1.7, size: .98 });
export function newSchool(count = SCHOOL.count) {
  const fish = Array.from({ length: count }, (_, i) => {
    const ring = Math.sqrt(.015 + .985 * seed(i * 3.1 + 1));
    return { round: i * 2.39996 + .5 * seed(i * 5.7), ring, deep: SCHOOL.top - SCHOOL.thick * seed(i * 7.9 + 2), size: SCHOOL.size * (.86 + .24 * seed(i * 1.7)), pace: .92 + .16 * seed(i * 2.3),
      x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, dx: 0, dy: 0, dz: 0, vx: 0, vy: 0, vz: 0, toX: 0, toY: 0, toZ: 0, heading: 0, pitch: 0, fright: 0, stay: 0 };
  });
  const school = { fish, time: 0, share: 0, broken: false, times: 0, centre: { s: SCHOOL.s, x: 0, z: 0 } };
  stepSchool(school, 0, { waves: [], level: 0 });
  for (const f of fish) { f.px = f.x; f.pz = f.z; }
  stepSchool(school, 1 / 60, { waves: [], level: 0 });
  return school;
}
function home(school, f, to) {
  const a = f.round + school.time * .17 * f.pace, s = school.centre.s + SCHOOL.long * f.ring * Math.cos(a), out = SCHOOL.out + SCHOOL.wide * f.ring * Math.sin(a) + .2 * Math.sin(s * .8 + school.time * .3);
  const { x, z } = spot(s, 0);
  // The oval is laid along the straight run of the edge, not along its clefts.
  to.x = x + OUT.x * out;
  to.z = z + OUT.z * out;
  to.y = f.deep + .1 * Math.sin(school.time * .9 + f.round * 3);
}
const at = {};
// Returns true in the moment the school breaks.
export function stepSchool(school, dt, water) {
  school.time += dt;
  school.centre.s = SCHOOL.s + SCHOOL.drift * Math.sin(school.time * .11);
  const centre = spot(school.centre.s, 0);
  school.centre.x = centre.x + OUT.x * SCHOOL.out;
  school.centre.z = centre.z + OUT.z * SCHOOL.out;
  const { fish } = school, struck = [];
  for (const w of water.waves) for (const f of fish) {
    const far = Math.hypot(f.x - w.x, f.z - w.z);
    if (f.fright > .5 || !passes(w, far)) continue;
    const force = strengthAt(w, far, -f.y);
    if (force >= COUNT.fright) { startle(f, w.x, w.z, force); struck.push(f); }
  }
  // Whoever darts off carries those right beside it along, once.
  if (struck.length > 2) for (const f of fish) if (f.fright <= .5) { const by = struck.find(o => Math.hypot(o.x - f.x, o.z - f.z) < 1.15); if (by) startle(f, by.x - by.toX, by.z - by.toZ, COUNT.fright); }
  let away = 0;
  const calm = water.level < COUNT.calm;
  for (const f of fish) {
    if (f.fright > 0) {
      if (calm) f.stay -= dt;
      if (f.stay <= 0) f.fright = Math.max(0, f.fright - dt * .75);
    }
    if (f.fright > .5) away++;
    // A startled fish is thrown out of its place and is drawn back to it.
    const k = f.fright > .5 ? 7 : 2.2, damp = Math.exp(-(f.fright > .5 ? 4.2 : 2.6) * dt), g = ease(0, .8, f.fright);
    f.vx = (f.vx + (f.toX * g - f.dx) * k * dt) * damp;
    f.vy = (f.vy + (f.toY * g - f.dy) * k * dt) * damp;
    f.vz = (f.vz + (f.toZ * g - f.dz) * k * dt) * damp;
    f.dx += f.vx * dt; f.dy += f.vy * dt; f.dz += f.vz * dt;
    home(school, f, at);
    f.px = f.x; f.py = f.y; f.pz = f.z;
    f.x = at.x + f.dx; f.y = Math.min(-.55, at.y + f.dy); f.z = at.z + f.dz;
    if (dt > 0) {
      const vx = (f.x - f.px) / dt, vz = (f.z - f.pz) / dt, vy = (f.y - f.py) / dt, fast = Math.hypot(vx, vz);
      if (fast > .05) { const want = Math.atan2(vx, vz); f.heading += Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading)) * (1 - Math.exp(-dt * (4 + 5 * fast))); }
      f.pitch += (clamp(-vy / (fast + .6), -.6, .6) - f.pitch) * (1 - Math.exp(-dt * 6));
    }
  }
  school.share = away / fish.length;
  if (!school.broken && school.share > COUNT.broken) { school.broken = true; school.times++; return true; }
  if (school.broken && school.share < COUNT.mended) school.broken = false;
  return false;
}
function startle(f, x, z, force) {
  const far = Math.hypot(f.x - x, f.z - z) || 1, reach = mix(2.1, 4.2, clamp((force - COUNT.fright) / .5, 0, 1)) * (.75 + .5 * seed(f.round * 9.1)), turn = 1.5 * (seed(f.round * 4.3) - .5), c = Math.cos(turn), s = Math.sin(turn);
  const ux = (f.x - x) / far, uz = (f.z - z) / far;
  f.fright = 1;
  f.stay = mix(...COUNT.stay, seed(f.round * 2.7));
  f.toX = (ux * c - uz * s) * reach;
  f.toZ = (ux * s + uz * c) * reach;
  // Up toward the light: there they stand between the eye and everything below.
  f.toY = -.7 - f.deep - .5 * seed(f.round * 6.1);
}

// ---- The wrasses ----
// Each is known by itself: `size` its length, `hump` how high its brow is (1 is the greatest), `lips` which lines it has about the mouth, `skin` its tint.
// `way`: the round it swims, as [s, out, y].
export const WRASSES = Object.freeze([
  { id: 0, size: 2.3, hump: .55, lips: 0, skin: 0, pace: .5, way: [[2.6, 1.3, -2.7], [5.6, 2.4, -3.2], [7.4, 1.1, -3], [4.7, .2, -3.1], [4.6, -1.5, -3.2], [3.6, .5, -3]] },
  { id: 1, size: 1.75, hump: .15, lips: 1, skin: 1, pace: .46, way: [[8.6, 1.5, -2.9], [10.4, 2.6, -3.6], [12.2, 1.6, -3.4], [12.4, -1.5, -3.2], [11, .6, -3], [9.4, .5, -2.8]] },
  { id: 2, size: 3, hump: 1, lips: 2, skin: 2, pace: .62, way: [[9.6, 4.6, -4], [13.5, 5.6, -4.4], [18, 5.5, -4.6], [23, 4.8, -4.2], [21, 3.4, -4.7], [16, 3.2, -4.9], [12, 3.4, -4.4]] },
  { id: 3, size: 2.1, hump: .4, lips: 3, skin: 3, pace: .5, way: [[14, 2.2, -3.9], [16.5, 3, -4.3], [18.6, 2, -3.7], [19.8, -.6, -3.2], [19.7, -1.6, -3.2], [18.2, .9, -3.2], [15.6, .8, -3.1]] },
  { id: 4, size: 2.65, hump: .8, lips: 4, skin: 0, pace: .55, way: [[20.6, 1.8, -3.3], [18, 3.4, -4.5], [15, 3.8, -4.7], [17, 5.2, -4.3], [20.8, 4.6, -3.9], [22.8, 2.8, -3.4]] },
  { id: 5, size: 1.95, hump: .3, lips: 2, skin: 1, pace: .48, way: [[24.4, 1.2, -2.8], [26.4, 2.4, -3.3], [28.6, 1.5, -3.2], [27.6, -1.6, -3.2], [26, .5, -3]] },
  { id: 6, size: 2.75, hump: .9, lips: 1, skin: 3, pace: .56, way: [[27, 3.6, -3.7], [30.5, 3.4, -3.4], [32.6, 1.9, -3], [30.6, 1, -2.9], [28.8, 2.2, -3.4], [25.4, 3.6, -3.9]] },
].map(Object.freeze));
const wrap = (v, n) => ((v % n) + n) % n;
// A smooth round through the places of its way.
function round(way, u, to) {
  const n = way.length, i = Math.floor(u), t = u - i, p = [-1, 0, 1, 2].map(k => way[wrap(i + k, n)]);
  const at = k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
  Object.assign(to, spot(at(0), at(1)));
  to.y = at(2);
  return to;
}
const SHADES = CLEFTS.map(c => ({ s: c.s, ...spot(c.s, -1.7), y: -3.2 }));
export function newWrasses(list = WRASSES) {
  return list.map((kind, i) => {
    const w = { ...kind, at: kind.way.length * seed(i * 3.3 + 4), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0, pitch: 0, shy: 0, counted: false, tail: 0 };
    round(w.way, wrap(w.at, w.way.length), w);
    const next = round(w.way, wrap(w.at + .1, w.way.length), {});
    w.heading = Math.atan2(next.x - w.x, next.z - w.z);
    return w;
  });
}
const goal = {}, step = {};
export function stepWrasses(list, dt, water, broken) {
  for (const w of list) {
    for (const wave of water.waves) { const far = Math.hypot(w.x - wave.x, w.z - wave.z); if (passes(wave, far) && strengthAt(wave, far, .8) >= COUNT.wary) w.shy = 3.4; }
    if (broken) w.shy = Math.max(w.shy, 1.6);
    else if (w.shy > 0 && water.level < COUNT.calm) w.shy = Math.max(0, w.shy - dt);
    let fast = w.pace;
    if (w.shy > 0) {
      // Into the nearest shade under the lip.
      Object.assign(goal, SHADES.reduce((a, b) => Math.hypot(b.x - w.x, b.z - w.z) < Math.hypot(a.x - w.x, a.z - w.z) ? b : a));
      fast = 2.5;
    } else {
      const n = w.way.length;
      round(w.way, wrap(w.at, n), goal);
      // The place it makes for goes on ahead of it and waits for it if it has fallen behind.
      if (Math.hypot(goal.x - w.x, goal.z - w.z) < .9 + w.size * .3) { round(w.way, wrap(w.at + .05, n), step); const far = Math.hypot(step.x - goal.x, step.y - goal.y, step.z - goal.z) || 1; w.at += .05 * w.pace * dt / far; }
      else fast = 1.15;
    }
    const dx = goal.x - w.x, dy = goal.y - w.y, dz = goal.z - w.z, far = Math.hypot(dx, dy, dz), go = far > .05 ? Math.min(fast, far * 1.6) / far : 0, k = 1 - Math.exp(-dt * (w.shy > 0 ? 3 : 1.6));
    w.vx += (dx * go - w.vx) * k; w.vy += (dy * go - w.vy) * k; w.vz += (dz * go - w.vz) * k;
    w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt;
    const speed = Math.hypot(w.vx, w.vz);
    if (speed > .06) { const want = Math.atan2(w.vx, w.vz), turn = Math.atan2(Math.sin(want - w.heading), Math.cos(want - w.heading)); w.heading += clamp(turn, -2.4, 2.4) * (1 - Math.exp(-dt * 2.2)); }
    w.pitch += (clamp(-w.vy / (speed + .5), -.3, .3) - w.pitch) * (1 - Math.exp(-dt * 2));
  }
}

// ---- What can be seen of a wrasse from above, along the slant of the view ----
export const SLANT = 13 / 13.6; // how far to the south the eye goes for each length it goes up
// Not under the lip.
export function open(w) {
  const lift = flat(16, -.2) - w.y;
  if (lift < 0) return true;
  const z = w.z + lift * SLANT;
  return placeOf(w.x, z).out > .1;
}
// How much of its body lies free of the school: 0 none, 1 all of it. `look`: the snappers, `size`: how long each is.
export function free(w, fish) {
  let seen = 0;
  const sin = Math.sin(w.heading), cos = Math.cos(w.heading);
  for (const k of [-.3, -.12, .06, .24, .42]) {
    const x = w.x + sin * k * w.size, y = w.y, z = w.z + cos * k * w.size;
    const hidden = fish.some(f => { const lift = f.y - y; if (lift < 0) return false; const dx = f.x - x, dv = (f.z - z - lift * SLANT) * .72, along = dx * Math.sin(f.heading) + dv * Math.cos(f.heading), across = dx * Math.cos(f.heading) - dv * Math.sin(f.heading); return Math.abs(along) < .46 * f.size && Math.abs(across) < .17 * f.size; });
    if (!hidden) seen += .2;
  }
  return seen;
}
export const reachOf = (w, him) => Math.hypot(w.x - him.x, w.z + w.y * -.5 - him.z);
// How clearly it is seen from where he is: 1 near, 0 a shape in the blue.
export const clear = (w, him) => 1 - ease(COUNT.near - .4, COUNT.near + 1.4, reachOf(w, him));

// ---- The count ----
export const newCount = () => ({ marked: new Set(), misses: 0 });
// A finger has come down on `w` (or on none). What it was: "new", "again", "far" or "none".
export function mark(count, w, him) {
  if (!w) { count.misses++; return "none"; }
  if (count.marked.has(w.id)) return "again";
  if (reachOf(w, him) > COUNT.near + .5) return "far";
  count.marked.add(w.id);
  w.counted = true;
  count.misses = 0;
  return "new";
}
// The two numbers side by side: "same", or "less" than the fisherman's.
export const compare = (own, fisher = COUNT.fisher) => own === fisher ? "same" : "other";
