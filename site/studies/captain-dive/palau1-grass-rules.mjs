// The same handful of sand, measured in the bed's own coordinates in both scenes.
import { clamp, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid71";

export const stones = [[-1.75, -1.3, .5], [1.46, 1.28, .42], [2.72, -2.75, .64], [-2.46, 2.8, .34]];
export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const bed = p => ({ x: clamp(p.x, -3.12, 3.12), z: clamp(p.z, -3.38, 3.38) });
export function roots(x, z) {
  const rim = Math.hypot(x * 1.08, z * .91) - 3.45 + .5 * Math.sin(2 * x + z) + .32 * Math.cos(3 * z - x);
  return Math.max(rim, .83 - Math.hypot(x - .82, (z + 1.78) * .78),
    .8 - Math.hypot(x + 1.06, (z - 1.62) * .72), .86 - Math.hypot((x - 2.95) * .72, z + .15));
}

export function ground({ x, z }, margin = 0) {
  if (stones.some(([a, b, r]) => Math.hypot(a - x, b - z) <= r + margin)) return "stone";
  return roots(x, z) > -margin ? "grass" : "sand";
}

// Search outwards, never stacking two bodies or snapping a good place to a slot.
function sandNear(at, taken, start = 0) {
  const fits = p => !gap(p, bed(p)) && ground(p, .32) === "sand" && taken.every(other => gap(p, other) > .91);
  if (!start && fits(at)) return at;
  for (let r = start || .14; r < 10; r += .13) {
    const steps = Math.ceil(r * 32);
    for (let i = 0; i < steps; i++) {
      const a = i * 2.39996 + seed(taken.length) * 6.28;
      const p = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r };
      if (fits(p)) return p;
    }
  }
  return at;
}
export function place(p, taken) {
  const from = bed(p), to = sandNear(from, taken);
  return { from, to, terrain: ground(from), distance: gap(from, to) };
}

export function hide(i, elapsed) {
  const start = 1.1 + (i * 5 % 8) * .47;
  return smooth((elapsed - start) / (1.7 + seed(i) * 1.8));
}

// In a replay without a morning, choose a spread of places on this very bed.
const sample = [[-2, -2.8], [-2.1, .6], [.55, 2.4], [-.23, -.4], [1.52, 3], [2, -.5], [-.56, -2.17], [-2.35, 1.92]];
export function afterDark(spots, seen = 5) {
  const found = [], limit = clamp(seen, 0, 5);
  // A narrow pocket can fill up. In that case prefer one of the other
  // morning places over putting a sighting on the other side of the bed.
  for (const radius of [1.05, 1.5, Infinity]) {
    for (const i of [0, 2, 3, 5, 7, 1, 4, 6]) {
      if (found.length >= limit) return found;
      if (found.some(a => a.i === i)) continue;
      const raw = spots?.[i], [x, z] = sample[i];
      const from = Number.isFinite(raw?.x) && Number.isFinite(raw?.z) ? bed(raw) : { x, z };
      const p = sandNear(from, found, .48 + .25 * seed(i));
      if (gap(p, from) <= radius) found.push({ ...p, i, from, lit: 0, found: false });
    }
  }
  return found;
}

// Light must actually reach a body. Waiting away from it, revisiting it and
// flicking the light straight past it never add a mark.
export function shine(list, lamp, dt) {
  for (const p of list) {
    const near = gap(p, lamp) < .99;
    p.lit = clamp(p.lit + (near ? dt : -dt * 2), 0, .24);
    if (p.lit >= .24) p.found = true;
  }
  return list.filter(p => p.found).length;
}

// North is always up. Distance s runs towards the blue water. The
// forks are sandy hollows without the little cropped ends of leaves.
export const end = 35;
export const channel = s => 2.35 * Math.sin(s * .45) - 1.2 * Math.sin(s * .21);
export const breaks = s => Math.abs(s - 12) < .78 || Math.abs(s - 26) < .91;
export function fork(s) {
  for (const [at, side] of [[5, 1], [14, -1], [30, 1]]) {
    const d = s - at;
    if (d > 0 && d < 5.3) return channel(at) + side * (d * .68 + .35 * Math.sin(d * .85));
  }
  return Infinity;
}
export function channelEdge(x, s) {
  const a = Math.abs(x - channel(s)), b = Math.abs(x - fork(s));
  return Math.min(a - (breaks(s) ? -.14 : 1.04), b - .87) + .13 * Math.cos(s * 4 + x * 2);
}
export const nextPrint = step => ({ x: channel(step), z: -step });
export function follow(step, p) {
  return step <= end && gap(p, nextPrint(step)) < 1.5 ? step + 1 : step;
}
// Keep the last readable turn in sight on short screens. The player can
// always turn back to it. No earned distance is lost at a wrong fork.
export function edge(p, step) {
  const goal = nextPrint(Math.min(step, end)), x = p.x, z = p.z;
  p.x = clamp(x, goal.x - 3.65, goal.x + 3.65);
  p.z = clamp(z, goal.z - 1.85, goal.z + 3.45);
  return p.x !== x || p.z !== z;
}
