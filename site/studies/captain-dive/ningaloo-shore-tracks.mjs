// What a turtle leaves on the sand, and how a finger follows it. The shapes are those of the field guide of Western Australia's
// turtle surveys: a green turtle pushes with both flippers at once, so its marks lie in pairs, with a smooth middle and a line
// drawn by the tail; a loggerhead pushes with one after the other, so its comma-shaped marks alternate, and there is no tail line.
// Where eggs were laid the turtle has dug, thrown the sand back over its own way up, and gone down from the place where it dug last.
// Only numbers: nothing is drawn here.
import { seed, SHORE } from "./ningaloo-shore.mjs?v=kid71";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
// Half the width of a track, and how far apart its rows lie.
export const GAIT = Object.freeze({
  green: Object.freeze({ half: .8, row: .43, pair: true, tail: true }),
  loggerhead: Object.freeze({ half: .64, row: .4, pair: false, tail: false }),
});

// A smooth line through some places, as points a twentieth of a metre apart: [{ x, z, turn }], `turn` east of north.
export function wayThrough(places) {
  const at = i => places[clamp(i, 0, places.length - 1)], rough = [];
  for (let i = 0; i < places.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      rough.push([0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3)));
    }
  }
  rough.push(places.at(-1));
  const way = [];
  let left = 0;
  for (let i = 0; i < rough.length - 1; i++) {
    const [x0, z0] = rough[i], [x1, z1] = rough[i + 1], long = Math.hypot(x1 - x0, z1 - z0);
    for (; left < long; left += .05) way.push({ x: x0 + (x1 - x0) * left / long, z: z0 + (z1 - z0) * left / long, turn: Math.atan2(x1 - x0, z0 - z1) });
    left -= long;
  }
  return way;
}

// One coming ashore. `shape`: "nest", or one of the ways it came to nothing: "turn" (it only turned round), "wander", "dig" (it dug and left it open).
// `x`: the middle of it; `side` 1 or -1: which way it lies.
const SHAPES = {
  nest: (x, s) => ({ up: [[x - 1.75 * s, SHORE.wash], [x - 1.5 * s, 3.2], [x - 1.62 * s, 5.4], [x - .95 * s, 7.4]], down: [[x + 1.3 * s, 7.5], [x + 1.75 * s, 5.6], [x + 1.6 * s, 3.4], [x + 1.95 * s, SHORE.wash]],
    nest: { x: x + .05 * s, z: 8, turn: .16 * s } }),
  turn: (x, s) => ({ up: [[x - 1.35 * s, SHORE.wash], [x - 1.5 * s, 3], [x - 1.2 * s, 4.7], [x, 5.9]], down: [[x, 5.9], [x + 1.25 * s, 5], [x + 1.45 * s, 3.1], [x + 1.6 * s, SHORE.wash]] }),
  wander: (x, s) => ({ up: [[x - 1.7 * s, SHORE.wash], [x - 1.5 * s, 3.4], [x - 1.9 * s, 5.6], [x - 1.2 * s, 7.7], [x + .4 * s, 8.3]], down: [[x + .4 * s, 8.3], [x + 1.6 * s, 7.3], [x + 1.05 * s, 5.5], [x + 1.75 * s, 3.3], [x + 1.45 * s, SHORE.wash]] }),
  dig: (x, s) => ({ up: [[x - 1.5 * s, SHORE.wash], [x - 1.65 * s, 3.4], [x - 1.2 * s, 5.4], [x - .5 * s, 6.7]], down: [[x + .55 * s, 6.7], [x + 1.45 * s, 5.4], [x + 1.4 * s, 3.2], [x + 1.75 * s, SHORE.wash]],
    pit: { x, z: 7.25 } }),
};
export function crawl({ id, shape, x, side = 1, kind = "green", salt = 0, age = 0 }) {
  const { up, down, nest = null, pit = null } = SHAPES[shape](x, side), gait = GAIT[kind];
  const legs = [up, down].map((places, leg) => {
    const way = wayThrough(places.map(([px, pz], i) => [px + (seed(salt + i * 3.1 + leg * 17) - .5) * .3, i && i < places.length - 1 ? pz + (seed(salt + i * 5.7 + leg * 11) - .5) * .3 : pz]));
    const marks = [], step = gait.row / .05;
    for (let i = step / 2, n = 0; i < way.length; i += step, n++) {
      const p = way[Math.floor(i)];
      // Sand thrown over the way up hides the last of it.
      const over = nest && leg === 0 ? clamp(1.25 - Math.hypot(p.x - nest.x, p.z - nest.z) / 2.3, 0, .8) : 0;
      marks.push({ x: p.x, z: p.z, turn: p.turn, leg, side: gait.pair ? 0 : n % 2 ? 1 : -1, over, passed: false });
    }
    return { way, marks };
  });
  const all = [...legs[0].way, ...legs[1].way], xs = all.map(p => p.x), zs = all.map(p => p.z);
  return { id, shape, kind, x, side, nest, pit, age, gait, legs, marks: legs.flatMap(leg => leg.marks),
    box: { west: Math.min(...xs) - gait.half, east: Math.max(...xs) + gait.half, north: SHORE.wash - .3, south: Math.max(...zs) + (nest ? 1.9 : gait.half) },
    followed: false, lined: false, covered: [false, false] };
}

// ---- Following with a finger ----
export const FOLLOW = Object.freeze({ reach: .78, enough: .82, start: 1.05, gap: 3 });
export const nearestMark = (c, p, open = false) => {
  let best = null, far = Infinity;
  for (const m of c.marks) { if (open && m.passed) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < far) { far = d; best = m; } }
  return { mark: best, far };
};
export const share = c => c.marks.filter(m => m.passed).length / c.marks.length;
// The finger has gone from `from` to `to`: the marks it passed, in the order it met them. The crawl is followed once nearly all have been.
export function follow(c, from, to) {
  const met = [], steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .16));
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps, z = from.z + (to.z - from.z) * i / steps;
    for (const m of c.marks) if (!m.passed && Math.hypot(m.x - x, m.z - z) < FOLLOW.reach) { m.passed = true; met.push(m); }
  }
  // A small gap between two marks that were met is filled: a finger skips now and then.
  if (met.length) for (const { marks } of c.legs) for (let i = 1, last = -9; i <= marks.length; i++) {
    if (!marks[i - 1].passed) continue;
    if (i - 1 - last > 1 && i - 1 - last <= FOLLOW.gap + 1) for (let k = last + 1; k < i - 1; k++) { marks[k].passed = true; met.push(marks[k]); }
    last = i - 1;
  }
  const was = c.followed;
  if (!was && share(c) >= FOLLOW.enough) { c.followed = true; for (const m of c.marks) if (!m.passed) { m.passed = true; met.push(m); } }
  return { met, done: c.followed && !was };
}
// Where a track crosses the height `z` on the beach.
export function crossing(c, leg, z) {
  let best = c.legs[leg].way[0];
  for (const p of c.legs[leg].way) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
  return best;
}
// The foot drawn over the sand from `from` to `to`, once the crawl has been followed: true when it has crossed both tracks, in one go or in several.
export function lineOver(c, from, to) {
  if (!c.followed || c.lined) return false;
  const low = Math.min(from.x, to.x) - .22, high = Math.max(from.x, to.x) + .22;
  for (const leg of [0, 1]) { const p = crossing(c, leg, (from.z + to.z) / 2); if (p.x > low && p.x < high && Math.abs(p.z - (from.z + to.z) / 2) < 1.2) c.covered[leg] = true; }
  c.lined = c.covered[0] && c.covered[1];
  return c.lined;
}

// ---- Which place it might be ----
export const NEST = Object.freeze({ rx: 1.75, rz: 1.45 });
// What stands at a place where the marker is set: "nest", "pit" (dug and left open), "track" (a track and nothing more), "sand".
export function placeAt(crawls, p) {
  for (const c of crawls) if (c.nest && Math.hypot((p.x - c.nest.x) / (NEST.rx + .35), (p.z - c.nest.z) / (NEST.rz + .35)) < 1) return { what: "nest", crawl: c };
  for (const c of crawls) if (c.pit && Math.hypot(p.x - c.pit.x, p.z - c.pit.z) < 1.35) return { what: "pit", crawl: c };
  let best = { what: "sand", crawl: null }, far = 1.15;
  for (const c of crawls) { const n = nearestMark(c, p); if (n.far < far) { far = n.far; best = { what: "track", crawl: c, mark: n.mark }; } }
  return best;
}
