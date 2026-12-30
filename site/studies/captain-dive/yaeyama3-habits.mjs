// Winter at low tide. Distances and seconds only. A full stick makes about 4.7 units/s on wet sand.
import { ease, bottom } from "./yaeyama-sea.mjs?v=kid66";
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const stopped = c => c.speed < .3;
const lerp = (a, b, k) => a + (b - a) * k;
const watch = (age, near, dt, max) => Math.min(max, Math.max(0, age + (near ? dt : -dt * 1.5)));

// Shelters either side of the deep patch inside the wall.
export const HOLLOWS = [{ x: 1.04, z: 8.85 }, { x: 4.8, z: 8.55 }];
export const DEEP = { x: 2.92, z: 7.18 };
export const STONES = [
  { x: -5.65, z: 9.24 }, { x: -3.35, z: 8.9 }, { x: -1.02, z: 9.38 },
  { x: -5.16, z: 11.83 }, { x: -2.9, z: 11.48 }, { x: -.59, z: 12.08 },
];
export const CENTRE = { x: -3.12, z: 10.48 };
export const NIGHT_START = { x: -1.7, z: 12.4, heading: .6 };
export const SEARCH_START = { x: -3.12, z: 14.32, heading: 0 };

// Running past a distant fish is harmless. It is a rush *towards* it that wakes it.
// After it moves, give a child who followed the movement time to put the stick down.
function rush(state, c, dt, radius) {
  const d = distance(state, c), closing = state.last - d;
  state.last = d;
  state.rest = Math.max(0, state.rest - dt);
  return !state.rest && d < radius && c.speed > 3.55 && closing > 1.2 * dt;
}
function depart(state, to, seconds) {
  state.slide = { from: { x: state.x, z: state.z }, to, seconds, t: 0 };
  state.watch = 0;
  state.rest = 4;
}
function slide(state, dt) {
  const run = state.slide;
  run.t += dt;
  const k = ease(0, run.seconds, run.t);
  state.x = lerp(run.from.x, run.to.x, k);
  state.z = lerp(run.from.z, run.to.z, k) - .42 * Math.sin(k * Math.PI);
  if (k === 1) state.slide = null;
}
export function newParrot() {
  return { ...HOLLOWS[0], index: 0, last: 0, rest: 0, slide: null, watch: 0, lit: 0 };
}
// Some of the sand around a hollow is also close to the deep pool. On its
// banks the player is watching the patrol, never both fish from one stop.
export function bySleeper(p, c) {
  return distance(p, c) <= 2.52 && !beside(c);
}
export function stepParrot(p, c, dt) {
  if (p.slide) slide(p, dt);
  else if (rush(p, c, dt, 2.24)) {
    p.index = 1 - p.index;
    depart(p, HOLLOWS[p.index], 1.45);
  }
  const still = !p.slide && stopped(c) && bySleeper(p, c);
  p.watch = watch(p.watch, still, dt, 1.35);
  p.lit = ease(.05, 1.35, p.watch);
  return still && p.watch >= .78;
}

// The lionfish travels along the long axis of a small patrol. The light has to
// stay to one side of its path. Guide to the near bank rather than to the fish.
export function bank(c) {
  return { x: DEEP.x + (c.x < DEEP.x ? -2.85 : 2.85), z: DEEP.z - .62 };
}
export function beside(c) {
  const dx = c.x - DEEP.x, dz = c.z - DEEP.z;
  return Math.abs(dx) > 1.92 && dz > -1.45 && dz < .58 && distance(c, DEEP) < 3.73 && bottom(c.x, c.z) > -.85;
}
export function newLionfish() {
  return { x: DEEP.x, z: DEEP.z, t: 0, watch: 0, spread: 0, heading: 0 };
}
export function stepLionfish(f, c, dt) {
  const dx = c.x - DEEP.x, dz = c.z - DEEP.z;
  const wait = stopped(c) && beside(c);
  f.watch = watch(f.watch, wait, dt, 1.85);
  const approach = ease(.12, 1.52, f.watch);
  f.t += dt * (1 - approach);
  const side = Math.sign(dx);
  const x = lerp(DEEP.x + .21 * Math.cos(f.t), DEEP.x + side * Math.max(0, Math.min(1.05, Math.abs(dx) - 1.72)), approach);
  const z = lerp(DEEP.z + .63 * Math.sin(f.t), DEEP.z + dz * .22, approach);
  f.x += (x - f.x) * (1 - Math.exp(-5 * dt));
  f.z += (z - f.z) * (1 - Math.exp(-5 * dt));
  const turn = Math.atan2(lerp(-.5 * Math.sin(f.t), side, approach), lerp(Math.cos(f.t), .32, approach)) - f.heading;
  f.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
  f.spread = ease(.45, 1.6, f.watch);
  return wait && f.watch > 1.32;
}

// A new hiding place is never the one just examined or under the player's feet.
function choose(c, old, random) {
  const places = STONES.map((_, i) => i).filter(i => i !== old && distance(c, STONES[i]) > 2.35);
  return places[Math.floor(random() * places.length)];
}
export function newOctopus(random = Math.random) {
  const index = choose(SEARCH_START, -1, random);
  return { ...STONES[index], index, last: 0, slide: null, rest: 0, watch: 0, awake: 0, again: 0, peek: 0 };
}
export function hideAgain(o, c, random = Math.random) {
  o.index = choose(c, o.index, random);
  depart(o, STONES[o.index], 1.85);
  o.again = 1.85;
}
export function stepOctopus(o, c, dt, random = Math.random) {
  if (o.slide) {
    slide(o, dt);
    o.again = Math.max(0, o.again - dt);
  } else if (rush(o, c, dt, 1.57)) {
    o.index = choose(c, o.index, random);
    depart(o, STONES[o.index], 1.5);
  }
  const still = !o.slide && stopped(c) && distance(c, o) <= 1.74;
  o.watch = watch(o.watch, still, dt, 1.6);
  o.awake = o.slide ? 1 : ease(.22, 1.32, o.watch);
  // If approached from below, come out beside the captain's boots so he
  // can still see the eyes open. The hiding place and the reach stay fixed.
  const dx = o.x - c.x;
  const side = o.z < c.z + .5 ? Math.sign(dx || 1) * Math.max(0, 1.18 - Math.abs(dx)) : 0;
  o.peek += ((o.slide ? 0 : o.awake * side) - o.peek) * (1 - Math.exp(-7 * dt));
  return still && o.watch >= 1.03;
}
