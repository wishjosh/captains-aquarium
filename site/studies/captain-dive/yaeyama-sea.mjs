// The sea of the first Yaeyama trial: one piece of the shallow lagoon behind a stone weir at
// spring low tide. Only the lie of the land lives here: how deep it is, where the wall, the
// corals and the fish are, and where the captain may go. No page, no drawing.
// North (-z) is out to sea and up the screen; the beach lies south (+z). The water stands at y = 0.
import { strokeStep } from "./kid-stroke.mjs?v=kid47";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
// 0 at `a`, 1 at `b`, eased; `a` may be the larger.
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };

// The weir (ingachi) is half a ring of piled coral stone, open to the beach. `gap` is the one
// low place in it, where the pool inside runs out to the lagoon.
export const WEIR = Object.freeze({ x: 0, z: 14, r: 11.5, half: .62, reach: Math.PI / 2 + .12, gap: { at: .42, half: .112 } });
// Where the captain may go, and where the far reef breaks.
export const FIELD = Object.freeze({ west: -13.5, east: 13.5, north: -13.6, south: 14.4, crest: -17.6, surf: -19.9 });
export const POOL = Object.freeze({ x: 2.9, z: 7.9, rx: 3.5, rz: 2.6, depth: 1.55 });
export const START = Object.freeze({ x: -2.2, z: 8.9, heading: 0 });

// How far along the weir a place is (0 at its northmost stone, radians east) and how far from its line.
export function weirAt(x, z) {
  const dx = x - WEIR.x, dz = WEIR.z - z;
  return { along: Math.atan2(dx, dz), off: Math.hypot(dx, dz) - WEIR.r };
}
const inGap = along => Math.abs(along - WEIR.gap.at) < WEIR.gap.half;
// The two runs of stone either side of the gap, as spans along the weir.
export const WALLS = Object.freeze([[-WEIR.reach, WEIR.gap.at - WEIR.gap.half], [WEIR.gap.at + WEIR.gap.half, WEIR.reach]]);

// Height of the sea floor. Above zero is dry.
export function bottom(x, z) {
  const { along, off } = weirAt(x, z);
  // Ankle-deep flat with low sand ripples.
  let y = -.17 + .035 * Math.sin(x * 1.3 + Math.sin(z * .9)) + .03 * Math.sin(z * 1.7 + x * .4);
  // Out past the wall the lagoon deepens to the north.
  const lagoon = 2.3 * ease(2.6, -6.2, z) + .22 * Math.sin(x * .45 + 1) * ease(-1, -7, z);
  const inside = z > WEIR.z ? 1 : ease(.5, -1.1, off);
  y -= lagoon * (1 - inside);
  // The pool the tide left inside the wall, and its run through the gap.
  const u = Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz);
  y -= POOL.depth * ease(1, .42, u);
  if (z < WEIR.z) {
    const run = ease(WEIR.gap.half * 1.9, WEIR.gap.half * .5, Math.abs(along - WEIR.gap.at)) * ease(-3.6, -1.2, off) * ease(2.6, .4, off);
    y = mix(y, Math.min(y, -1.14), run);
  }
  // A knee-deep hollow on the west side of the flat.
  y -= .52 * ease(1, .3, Math.hypot((x + 6.6) / 1.7, (z - 10.8) / 1.2));
  // The beach.
  y += 1.05 * ease(13.4, 20.5, z) + .5 * ease(18, 27, z);
  // The reef's edge: up to the crest that the low tide bares, then down into the open sea.
  y = mix(y, .05 + .08 * Math.sin(x * 1.3 + 1.5 * Math.sin(z * .9)) * Math.sin(z * 1.9 + Math.sin(x * .6)), ease(-15.3, FIELD.crest, z));
  y = mix(y, -9, ease(FIELD.surf + .2, FIELD.surf - 3.4, z));
  return y;
}
export const depthAt = (x, z) => Math.max(0, -bottom(x, z));

// ---- The corals: thickets with open sand between them ----
// kind: 0 branching, 1 table, 2 mound. colour: 0 brown, 1 yellow green, 2 blue, 3 purple.
// A thicket leans to one kind and two colours, as one stand of coral does. `hero` is its one
// great coral: the wide table, the mound as tall as the captain, the big bush.
export const THICKETS = Object.freeze([
  { x: -4.4, z: -3.2, r: 2.9, kinds: [0, 0, 0, 0, 2], colours: [2, 2, 3, 0], hero: { kind: 0, size: 1.9, colour: 2 } },
  { x: 5.0, z: -5.2, r: 3.3, kinds: [1, 1, 1, 0, 2], colours: [0, 0, 1, 3], hero: { kind: 1, size: 3.8, colour: 0, dx: -.3, dz: .2, tall: .82 } },
  { x: -.1, z: -10.6, r: 2.7, kinds: [0, 2, 0, 1], colours: [1, 1, 0, 2], hero: { kind: 2, size: 3.3, colour: 1, tall: 1.12 } },
  { x: -9.8, z: -8.4, r: 3.1, kinds: [1, 0, 1, 2], colours: [3, 3, 0, 2], hero: { kind: 1, size: 3.2, colour: 3, tall: .85 } },
  { x: 10.0, z: -11.0, r: 2.9, kinds: [0, 0, 1], colours: [2, 0, 1], hero: { kind: 0, size: 1.9, colour: 0 } },
  { x: 10.9, z: -1.2, r: 2.2, kinds: [2, 2, 1], colours: [1, 0, 0], hero: { kind: 2, size: 2.3, colour: 0 } },
  { x: -11.0, z: 0, r: 2.0, kinds: [2, 0, 0], colours: [0, 3, 1], hero: { kind: 0, size: 1.7, colour: 3 } },
  // Inside the wall: low heads that the tide leaves half out of the water.
  { x: -4.6, z: 6.7, r: 1.7, kinds: [2, 2, 0], colours: [1, 0, 3], small: .8 },
  { x: 8.2, z: 11.6, r: 1.2, kinds: [2], colours: [0, 1], small: .75 },
  { x: -9.0, z: 12.4, r: .9, kinds: [2], colours: [3, 0], small: .7 },
]);
const SIZE = [[1.0, 1.6], [1.15, 2.0], [.7, 1.5]]; // across, by kind
const SOLID = [.4, .4, .46]; // the share of its width that stops the captain

function plant() {
  const list = [];
  const add = (t, x, z, kind, size, colour, k, tall) => list.push({
    x, z, y: bottom(x, z), kind, size, r: size * SOLID[kind], thicket: t, colour,
    turn: seed(k * 13.3 + 5) * Math.PI * 2, tall: tall ?? mix(.85, 1.2, seed(k * 15.7 + 6)),
  });
  for (const [t, thicket] of THICKETS.entries()) {
    const h = thicket.hero;
    if (h) add(t, thicket.x + (h.dx ?? 0), thicket.z + (h.dz ?? 0), h.kind, h.size, h.colour, t * 77 + 1, h.tall ?? 1);
  }
  let n = 0;
  for (const [t, thicket] of THICKETS.entries()) {
    const want = Math.round(thicket.r * thicket.r * 3.1);
    for (let i = 0, tries = 0; i < want && tries < want * 16; tries++) {
      const k = ++n, a = seed(k * 3.1) * Math.PI * 2, d = Math.pow(seed(k * 5.7 + 1), .6) * thicket.r;
      const x = thicket.x + Math.cos(a) * d * 1.08, z = thicket.z + Math.sin(a) * d * .92;
      const kind = thicket.kinds[Math.floor(seed(k * 7.3 + 2) * thicket.kinds.length)];
      const [low, high] = SIZE[kind];
      // Large at the heart of a thicket, small at its rim.
      const size = mix(low, high, seed(k * 9.1 + 3)) * mix(1.05, .5, d / thicket.r) * (thicket.small ?? 1);
      const r = size * SOLID[kind];
      // Branching corals grow into each other; the others keep their own ground.
      if (list.some(c => Math.hypot(c.x - x, c.z - z) < (c.r + r) * (c.kind === 0 && kind === 0 ? .55 : .9))) continue;
      const w = weirAt(x, z);
      if (z < WEIR.z && Math.abs(w.off) < WEIR.half + r) continue;
      add(t, x, z, kind, size, thicket.colours[Math.floor(seed(k * 11.9 + 4) * thicket.colours.length)], k);
      i++;
    }
  }
  return list;
}
export const CORALS = Object.freeze(plant());

// ---- The wall's stones ----
function pile() {
  const list = [];
  const step = .44 / WEIR.r;
  let n = 0;
  for (let a = -WEIR.reach; a <= WEIR.reach; a += step) {
    if (inGap(a)) continue;
    // Lower where it runs up the beach and beside the gap.
    const end = ease(WEIR.reach, WEIR.reach - .26, Math.abs(a)) * ease(WEIR.gap.half, WEIR.gap.half + .07, Math.abs(a - WEIR.gap.at));
    for (const [row, off, lift, size] of [[0, -.42, .0, .5], [1, .42, .0, .5], [2, -.1, .3, .46], [3, .17, .34, .4]]) {
      const k = ++n;
      if (row > 1 && end < .5) continue;
      const r = WEIR.r + off + (seed(k * 2.3) - .5) * .2, at = a + (seed(k * 4.1) - .5) * step * .8;
      const x = WEIR.x + Math.sin(at) * r, z = WEIR.z - Math.cos(at) * r;
      const s = size * (.78 + .5 * seed(k * 6.7)) * (.7 + .3 * end);
      list.push({ x, z, y: bottom(x, z) + s * .32 + lift * (.6 + .4 * end), s, wide: 1 + .5 * seed(k * 8.9), flat: .62 + .2 * seed(k * 10.3), turn: seed(k * 12.1) * 6.28, tip: (seed(k * 14.9) - .5) * .5, shade: Math.floor(seed(k * 16.3) * 4) });
    }
  }
  return list;
}
export const STONES = Object.freeze(pile());

// ---- Where the captain may go ----
export const BODY = .5; // the captain's own half width against things
// Moves `p` out of the wall, off the corals and back inside the field. Returns true if it moved.
export function keepClear(p) {
  const fromX = p.x, fromZ = p.z;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of CORALS) {
      const dx = p.x - c.x, dz = p.z - c.z, reach = c.r + BODY;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const d = Math.hypot(dx, dz);
      if (d >= reach) continue;
      if (d < 1e-4) { p.x += reach; continue; }
      p.x += dx / d * (reach - d);
      p.z += dz / d * (reach - d);
    }
    if (p.z < WEIR.z + 3) {
      // The wall is two runs of stone with the gap between them: he is kept off the
      // nearest point of each run's middle line, so its ends are round.
      const { along } = weirAt(p.x, p.z), reach = WEIR.half + BODY * .7;
      for (const [from, to] of WALLS) {
        const a = clamp(along, from, to);
        const cx = WEIR.x + Math.sin(a) * WEIR.r, cz = WEIR.z - Math.cos(a) * WEIR.r;
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d >= reach) continue;
        if (d < 1e-4) { p.x = WEIR.x + Math.sin(a) * (WEIR.r - reach); p.z = WEIR.z - Math.cos(a) * (WEIR.r - reach); continue; }
        p.x += dx / d * (reach - d);
        p.z += dz / d * (reach - d);
      }
    }
    p.x = clamp(p.x, FIELD.west, FIELD.east);
    p.z = clamp(p.z, FIELD.north, FIELD.south);
  }
  return Math.abs(p.x - fromX) + Math.abs(p.z - fromZ) > 1e-6;
}
// Whether a place is on a coral or in the wall (for the checks).
export function blocked(x, z, body = 0) {
  if (CORALS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + body - 1e-3)) return "coral";
  const { along } = weirAt(x, z);
  for (const [from, to] of WALLS) {
    const a = clamp(along, from, to);
    if (Math.hypot(x - WEIR.x - Math.sin(a) * WEIR.r, z - WEIR.z + Math.cos(a) * WEIR.r) < WEIR.half + body * .7 - 1e-3) return "wall";
  }
  return null;
}

// ---- Walking and swimming ----
// He walks where the water is below his waist and swims where it is deeper. The two depths
// are apart so that the edge of a pool does not flick him back and forth.
export const WADE = Object.freeze({ swim: .98, walk: .72 });
export const afloat = (was, depth) => was ? depth > WADE.walk : depth > WADE.swim;
// Swimming: the same strokes as in the Jeju sea, at a child's pace. `level` is how far below the
// water his middle rides; `turn` how quickly he comes round to where the thumb points.
export const SWIM = Object.freeze({ speed: 3.3, level: .5, clear: .62, turn: 7, gather: 10.8, halt: 15, step: 1 / 120, change: .36 });
// The height his middle swims at: just under the water, and clear of the floor.
export const swimHeight = (x, z) => Math.max(-SWIM.level, bottom(x, z) + SWIM.clear);
export const newFloater = (x, z, heading, vx = 0, vz = 0) => ({
  x, z, y: swimHeight(x, z), heading, vx, vz, vy: 0, driveX: vx, driveZ: vz, stroke: null, cruise: 0,
  turn: 0, offset: 0, verticalTime: 0, carry: 0, fromX: x, fromZ: z, fromHeading: heading,
});
// One step of swimming. `intent` is the walker's: the way the thumb points and how hard.
function swimStep(p, intent, dt) {
  const push = intent.mode === "walk" ? intent.speed : 0;
  if (intent.mode !== "idle") p.heading += turnTo(p.heading, Math.atan2(intent.x, -intent.z)) * blend(SWIM.turn, dt);
  // He goes the way he faces, so a turn is an arc and not a slide.
  const drive = strokeStep(p, Math.sin(p.heading) * push, -Math.cos(p.heading) * push, dt);
  const wantX = drive.x * SWIM.speed, wantZ = drive.z * SWIM.speed;
  const rate = blend(Math.abs(wantX) + Math.abs(wantZ) > .01 ? SWIM.gather : SWIM.halt, dt);
  p.driveX += (wantX - p.driveX) * rate;
  p.driveZ += (wantZ - p.driveZ) * rate;
  if (!drive.gain) p.driveX = p.driveZ = 0;
  if (p.stroke) p.stroke.gain = drive.gain;
  p.vx = p.driveX * drive.gain;
  p.vz = p.driveZ * drive.gain;
  const fromX = p.x, fromZ = p.z;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  if (keepClear(p)) { p.vx = (p.x - fromX) / dt; p.vz = (p.z - fromZ) / dt; }
  p.cruise = Math.min(1, Math.hypot(p.vx, p.vz) / SWIM.speed);
  p.y += (swimHeight(p.x, p.z) - p.y) * blend(6, dt);
}
// Advances the swimmer by whole steps, like the walker, and keeps the last one for the drawing.
export function swim(p, intent, dt) {
  p.carry += dt;
  let steps = 0;
  while (p.carry >= SWIM.step - 1e-9) {
    p.fromX = p.x; p.fromZ = p.z; p.fromHeading = p.heading;
    swimStep(p, intent, SWIM.step);
    p.carry -= SWIM.step;
    steps++;
  }
  return steps;
}
export function swum(p) {
  const t = clamp(p.carry / SWIM.step, 0, 1);
  return { x: mix(p.fromX, p.x, t), z: mix(p.fromZ, p.z, t), heading: p.fromHeading + turnTo(p.fromHeading, p.heading) * t };
}

// ---- The fish that are about: only to look at ----
// Each goes round its own small loop: the damselfish over the coral, the porcupinefish in the pool.
const shoal = (x, z, count, way, level) => Array.from({ length: count }, (_, i) => ({
  id: 5, x: x + 1.3 * Math.cos(i * 1.9), z: z + 1.0 * Math.sin(i * 2.3), rx: .8 + .22 * (i % 3), rz: .55 + .18 * (i % 2),
  y: level - .06 * (i % 3), speed: way * (.48 + .06 * (i % 4)), phase: i * 1.7, size: .9 + .05 * (i % 4),
}));
export const FISH = Object.freeze([
  ...shoal(THICKETS[0].x, THICKETS[0].z, 6, 1, -.3), ...shoal(THICKETS[1].x - .4, THICKETS[1].z + .6, 5, -1, -.32), ...shoal(THICKETS[2].x + 1.6, THICKETS[2].z + 1.9, 3, 1, -.35),
  { id: 1, x: POOL.x - .2, z: POOL.z + .1, rx: 1.5, rz: .9, y: -.85, speed: .2, phase: .4 },
  { id: 1, x: -.5, z: -6, rx: 1.3, rz: .8, y: -1.2, speed: -.17, phase: 2.1 },
]);
// Where a fish is at a time, and the way it heads (0 is north, like the captain's).
export function fishAt(f, time) {
  const a = f.phase + time * f.speed, way = Math.sign(f.speed);
  const vx = -Math.sin(a) * f.rx * way, vz = Math.cos(a) * f.rz * way;
  return { x: f.x + Math.cos(a) * f.rx, y: f.y + .06 * Math.sin(time * 1.3 + f.phase), z: f.z + Math.sin(a) * f.rz, heading: Math.atan2(vx, -vz) };
}
