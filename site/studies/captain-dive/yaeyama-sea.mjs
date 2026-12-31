// The sea of Yaeyama: one piece of the shallow lagoon behind a stone weir. Only the lie of the
// land lives here: how deep it is, where the wall, the corals and the fish are, and where the
// captain may go. No page, no drawing.
// North (-z) is out to sea and up the screen; the beach lies south (+z).
// `level` is how high the water stands: 0 at spring low tide, the height everything is measured
// from. Every rule that asks about the water takes it, and none keeps a height of its own.
import { strokeStep } from "./kid-stroke.mjs?v=kid67";
import { comeRound } from "./reef-motion.mjs?v=kid67";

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
export const FIELD = Object.freeze({ west: -13.5, east: 13.5, north: -13.6, south: 14.4, shore: 16.6, crest: -17.6, surf: -19.9 });
export const POOL = Object.freeze({ x: 2.9, z: 7.9, rx: 3.5, rz: 2.6, depth: 1.55 });
export const START = Object.freeze({ x: -2.2, z: 8.9, heading: 0 });
// The water of chapter one: low tide, and the evening's flood that comes up to the knee.
export const TIDE = Object.freeze({ low: 0, evening: .35, full: 1.2 });

// How far along the weir a place is (0 at its northmost stone, radians east) and how far from its line.
export function weirAt(x, z) {
  const dx = x - WEIR.x, dz = WEIR.z - z;
  return { along: Math.atan2(dx, dz), off: Math.hypot(dx, dz) - WEIR.r };
}
const inGap = along => Math.abs(along - WEIR.gap.at) < WEIR.gap.half;
// The two runs of stone either side of the gap, as spans along the weir.
export const WALLS = Object.freeze([[-WEIR.reach, WEIR.gap.at - WEIR.gap.half], [WEIR.gap.at + WEIR.gap.half, WEIR.reach]]);
// After the typhoon of chapter two one place of the wall lies open, until it is built up again.
export const BREACH = Object.freeze({ at: -.92, half: .125 });
const BROKEN = Object.freeze([[-WEIR.reach, BREACH.at - BREACH.half], [BREACH.at + BREACH.half, WALLS[0][1]], WALLS[1]]);
let runs = WALLS, rubble = [];
export const wallRuns = () => runs;
// `fallen`: the stones too large to step over, { x, z, r }, which lie about while it is open.
export function setBreach(open, fallen = []) { runs = open ? BROKEN : WALLS; rubble = open ? fallen : []; }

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
export const depthAt = (x, z, level = 0) => Math.max(0, level - bottom(x, z));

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
// How high the wall stands, and the water that lets a swimmer over it. That water also carries him farther up the beach (`FIELD.shore`).
export const WALL = Object.freeze({ top: .57, over: 1.0 });
export const wallShut = level => level < WALL.over;
const southEnd = level => wallShut(level) ? FIELD.south : FIELD.shore;
// Things put on the sand that he goes round: the flat rock of the young clams, and Nagi, who moves.
export const ROCK = Object.freeze({ x: 6.7, z: .6, r: 1.05, top: .34 });
// Rounded rocks out on the sand: the blue damselfish with the yellow under them (파랑돔) keep to rock.
export const BOULDERS = Object.freeze([{ x: 1.2, z: -.75, r: .8, top: -.45 }, { x: -9.2, z: -2.8, r: .9, top: -.6 }, { x: 11.1, z: -5.6, r: .95, top: -.7 }].map(Object.freeze));
export const solids = [{ x: ROCK.x, z: ROCK.z, r: ROCK.r - .15 }, ...BOULDERS.map(b => ({ x: b.x, z: b.z, r: b.r - .15 }))];
// Low stones he steps up on instead: { x, z, r, top }, `top` above the sand. The night's hollows have some.
export const treads = [];
export function footing(x, z) {
  const floor = bottom(x, z);
  let up = 0;
  for (const s of treads) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r + .4) up = Math.max(up, s.top * ease(s.r + .4, s.r * .6, d));
  }
  return floor + up;
}
// Moves `p` out of the wall, off the corals and back inside the field. Returns true if it moved.
export function keepClear(p, level = 0) {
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
    for (const o of rubble.length ? [...solids, ...rubble] : solids) {
      const dx = p.x - o.x, dz = p.z - o.z, reach = o.r + BODY, d = Math.hypot(dx, dz);
      if (d >= reach) continue;
      p.x = o.x + (d > 1e-4 ? dx / d : 1) * reach;
      p.z = o.z + (d > 1e-4 ? dz / d : 0) * reach;
    }
    // At high water he swims over the wall.
    if (p.z < WEIR.z + 3 && wallShut(level)) {
      // The wall is runs of stone with a gap between them: he is kept off the
      // nearest point of each run's middle line, so its ends are round.
      const { along } = weirAt(p.x, p.z), reach = WEIR.half + BODY * .7;
      for (const [from, to] of runs) {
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
    p.z = clamp(p.z, FIELD.north, southEnd(level));
  }
  return Math.abs(p.x - fromX) + Math.abs(p.z - fromZ) > 1e-6;
}
// Whether a place is on a coral or in the wall (for the checks).
export function blocked(x, z, body = 0, level = 0) {
  if (CORALS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + body - 1e-3)) return "coral";
  if (!wallShut(level)) return null;
  const { along } = weirAt(x, z);
  for (const [from, to] of runs) {
    const a = clamp(along, from, to);
    if (Math.hypot(x - WEIR.x - Math.sin(a) * WEIR.r, z - WEIR.z + Math.cos(a) * WEIR.r) < WEIR.half + body * .7 - 1e-3) return "wall";
  }
  return null;
}

// ---- The way there ----
// The weir may stand between the captain and the place he is sent to. The arrow then shows the next open place on
// the way: along the outside of the wall, through the gap, and only then the place itself.
const onRing = (along, off) => ({ x: WEIR.x + Math.sin(along) * (WEIR.r + off), z: WEIR.z - Math.cos(along) * (WEIR.r + off) });
const gate = at => Object.freeze({ at, out: Object.freeze(onRing(at, 1.7)), in: Object.freeze(onRing(at, -1.7)) });
export const GATES = gate(WEIR.gap.at), BREACH_GATES = gate(BREACH.at);
// The opening that is the shorter way round, when there are two.
function gatesFor(from, to) {
  if (runs === WALLS) return GATES;
  const a = weirAt(from.x, from.z).along, b = weirAt(to.x, to.z).along, far = g => Math.abs(a - g.at) + Math.abs(b - g.at);
  return far(BREACH_GATES) < far(GATES) ? BREACH_GATES : GATES;
}
const wallGap = (x, z) => {
  const { along } = weirAt(x, z);
  return Math.min(...runs.map(([from, to]) => { const p = onRing(clamp(along, from, to), 0); return Math.hypot(x - p.x, z - p.z); }));
};
function open(from, to) {
  const n = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .2);
  for (let i = 1; i <= n; i++) if (wallGap(mix(from.x, to.x, i / n), mix(from.z, to.z, i / n)) < WEIR.half + .15) return false;
  return true;
}
// Returns `to` itself when the way is clear.
export function nextOnWay(from, to, level = 0) {
  if (!wallShut(level) || open(from, to)) return to;
  const outside = p => weirAt(p.x, p.z).off > 0, here = outside(from), across = here !== outside(to), gates = gatesFor(from, to);
  if (across && open(from, here ? gates.in : gates.out)) return here ? gates.in : gates.out;
  const goal = across ? here ? gates.out : gates.in : to;
  if (open(from, goal)) return goal;
  const a = weirAt(from.x, from.z).along, way = Math.sign(weirAt(goal.x, goal.z).along - a), off = here ? 1.7 : -1.7;
  for (const step of [.6, .4, .2]) { const p = onRing(a + way * step, off); if (open(from, p)) return p; }
  return onRing(a, off);
}
export function wayLength(from, to, level = 0) {
  let at = from, sum = 0;
  for (let i = 0; i < 12; i++) {
    const next = nextOnWay(at, to, level);
    sum += Math.hypot(next.x - at.x, next.z - at.z);
    if (next === to) return sum;
    at = next;
  }
  return sum;
}

// ---- Walking and swimming ----
// At low tide he walks as long as the water is below his chest, and swims where it is deeper. At high water he swims from the hip on:
// the way leads over the wall. The two depths are apart so that the edge of a pool does not flick him back and forth.
export const WADE = Object.freeze({ low: Object.freeze({ swim: 1.46, walk: 1.25 }), full: Object.freeze({ swim: .98, walk: .72 }) });
export const wading = level => wallShut(level) ? WADE.low : WADE.full;
export const afloat = (was, depth, level = 0) => depth > wading(level)[was ? "walk" : "swim"];
// The water he is in, or, where that is less, the water he will be in a moment on. Only at low tide: there the pools have steep edges, and
// it takes a swimmer that long to stand up out of a stroke. On his feet he looks further, so that the slower walker does not lie down again.
export const AHEAD = Object.freeze({ swims: .3, walks: .46 });
export function wadingOut(ground, p, level = 0) {
  const depth = ground.depthAt(p.x, p.z, level);
  if (!ground.shelves?.(level)) return depth;
  const swims = p.driveX !== undefined, vx = swims ? p.driveX * AHEAD.swims : p.vx * AHEAD.walks, vz = swims ? p.driveZ * AHEAD.swims : p.vz * AHEAD.walks;
  return Math.min(depth, ground.depthAt(p.x + vx, p.z + vz, level));
}
// Swimming: the same strokes as in the Jeju sea, at a child's pace. `level` is how far below the
// water his middle rides; `turn` how quickly he comes round to where the thumb points on another sea's ground (`quickly`).
export const SWIM = Object.freeze({ speed: 3.3, level: .5, clear: .62, turn: 7, gather: 10.8, halt: 15, step: 1 / 120, change: .36 });
// Someone who swims lies along the water, and his hands go ahead of him by more than half his length. So he keeps off a person in the
// water with a point before him too, not only with his middle. `ahead`: how far before him that point is, `front`: how near it may come to the
// person's middle, `side`: how near his own middle may, for his arms go out as he strokes. `give`: how fast he is put back when he is too
// near. Nearer than `lie` with the person before him (`facing`, a cosine) there is no room to lie down, and he does not begin a stroke.
export const ROOM = Object.freeze({ ahead: .82, front: 1.1, side: 1.25, give: 1.6, lie: 1.62, facing: .82 });
// Keeps the swimmer `p` off the `people`, each { x, z }. True if it moved him.
export function giveRoom(p, people, dt) {
  const lies = clamp(Math.hypot(p.driveX, p.driveZ) / SWIM.speed * 1.8, 0, 1), fx = Math.sin(p.heading), fz = -Math.cos(p.heading);
  let moved = false;
  for (const o of people) for (const [far, room] of [[0, ROOM.side], [ROOM.ahead * lies, ROOM.front]]) {
    const dx = p.x + fx * far - o.x, dz = p.z + fz * far - o.z, d = Math.hypot(dx, dz);
    if (!far && lies && d < ROOM.lie && -(dx * fx + dz * fz) > d * ROOM.facing) p.goes = 0;
    if (d >= room) continue;
    const nx = d > 1e-4 ? dx / d : -fx, nz = d > 1e-4 ? dz / d : -fz;
    // What he came nearer in this step is taken back whole. The rest is given back gently, until he lets his arms rest.
    const nearer = Math.max(0, -(p.vx * nx + p.vz * nz)) * dt, by = Math.min(room - d, nearer + (p.held ? 0 : ROOM.give * dt * (.25 + .75 * lies)));
    p.x += nx * by;
    p.z += nz * by;
    moved = true;
  }
  return moved;
}
// Whether something holds him up: he strokes and hardly moves. The drawing then lets his arms rest.
export function feelsHeld(p, dt) {
  const wants = Math.hypot(p.driveX, p.driveZ), dx = p.x - p.fromX, dz = p.z - p.fromZ;
  const goes = dx * p.driveX + dz * p.driveZ > 0 ? Math.hypot(dx, dz) / dt : 0;
  p.goes += (goes / Math.max(.6, wants) - p.goes) * (1 - Math.exp(-7 * dt));
  p.held = wants > .5 && (p.held ? p.goes < .55 : p.goes < .22);
  if (wants <= .5) p.goes = 1;
}
// The height his middle swims at: just under the water, and clear of the floor and of the wall below him.
export function swimHeight(x, z, level = 0) {
  const { along, off } = weirAt(x, z);
  let y = Math.max(level - SWIM.level, bottom(x, z) + SWIM.clear);
  if (!wallShut(level) && z < WEIR.z + 3 && !inGap(along)) y = Math.max(y, mix(y, WALL.top + .4, ease(1.5, .7, Math.abs(off))));
  return y;
}
// What lies under him at high water: the floor, or the top of the wall while he passes over it.
export function groundUnder(x, z, level = 0) {
  const floor = bottom(x, z);
  if (wallShut(level) || z > WEIR.z + 1) return floor;
  const { along, off } = weirAt(x, z);
  return inGap(along) ? floor : Math.max(floor, mix(floor, WALL.top + .06, ease(.95, .55, Math.abs(off))));
}
// He comes round as in the home sea, and like there the stroke he has begun takes him on to where the thumb last pointed.
export function gently(p, intent, dt) {
  if (intent.mode !== "idle") p.aim = Math.atan2(intent.x, -intent.z);
  comeRound(p, p.aim !== null && (p.stroke || intent.mode !== "idle") ? p.aim : p.heading, dt);
}
export function quickly(p, intent, dt) {
  if (intent.mode !== "idle") p.heading += turnTo(p.heading, Math.atan2(intent.x, -intent.z)) * blend(SWIM.turn, dt);
}
export const newFloater = (x, z, heading, vx = 0, vz = 0, level = 0) => ({
  x, z, y: swimHeight(x, z, level), heading, vx, vz, vy: 0, driveX: vx, driveZ: vz, stroke: null, cruise: 0,
  turn: 0, offset: 0, verticalTime: 0, carry: 0, fromX: x, fromZ: z, fromHeading: heading, goes: 1, held: false, aim: null, yaw: 0,
});
// The people in the water at the weir: Nagi, whose place is where the page has put her.
export const people = [];
// One step of swimming. `intent` is the walker's: the way the thumb points and how hard.
function swimStep(p, intent, dt, level) {
  const push = intent.mode === "walk" ? intent.speed : 0;
  gently(p, intent, dt);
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
  const roomed = giveRoom(p, people, dt);
  if (keepClear(p, level) || roomed) { p.vx = (p.x - fromX) / dt; p.vz = (p.z - fromZ) / dt; }
  feelsHeld(p, dt);
  p.cruise = Math.min(1, Math.hypot(p.vx, p.vz) / SWIM.speed);
  p.y += (swimHeight(p.x, p.z, level) - p.y) * blend(6, dt);
}
// Advances the swimmer by whole steps, like the walker, and keeps the last one for the drawing.
export function swim(p, intent, dt, level = 0) {
  p.carry += dt;
  let steps = 0;
  while (p.carry >= SWIM.step - 1e-9) {
    p.fromX = p.x; p.fromZ = p.z; p.fromHeading = p.heading;
    swimStep(p, intent, SWIM.step, level);
    p.carry -= SWIM.step;
    steps++;
  }
  return steps;
}
export function swum(p) {
  const t = clamp(p.carry / SWIM.step, 0, 1);
  return { x: mix(p.fromX, p.x, t), z: mix(p.fromZ, p.z, t), heading: p.fromHeading + turnTo(p.fromHeading, p.heading) * t };
}

// ---- Where the scenes of chapter one are ----
// Places on the sand, by the step that happens there. `reach` is how near counts as there.
export const PLACES = Object.freeze({
  puffer: { x: -6.6, z: 10.8, r: .95 },     // the knee-deep hollow in the west
  star: { x: 2.35, z: 4.1 },                // at the foot of the wall, beside the gap
  coral: { x: -2.3, z: 7.5, reach: 1.1 }, // before the low heads inside the wall
  soil: { x: 6.1, z: 12.7, reach: 1.3 },    // the red earth in the corner
  clam: { x: 5.35, z: 1.45, reach: 1.1 },   // before the flat rock outside the gap
  blue: { x: 1.2, z: -3.4, reach: 2.2 },    // between the two thickets of the blue fish
  turtle: { x: .4, z: -4.9, reach: 1.7 },  // south of the way the turtle takes
  tide: { x: -1.9, z: 9.3, reach: .9 },     // the sand where the shoal comes to his feet
});
// Coral rubble at the foot of the thickets, where the all-blue damselfish (파랑점자돔) live: one male and five females,
// two to each heap. `out` is the way they face from it.
export const NOOKS = Object.freeze([{ x: -3.5, z: -6.5, out: 2.2, male: true }, { x: -2.95, z: -6.95, out: 1.6 }, { x: -.85, z: -2.75, out: 1.4 },
  { x: -.7, z: -3.4, out: 1.8 }, { x: 1.3, z: -5.6, out: -1.5 }, { x: 1.05, z: -5.05, out: -1.1 }].map(Object.freeze));
// A little seagrass inside the wall: beside the sand where the shoal comes, and at the edge of the goatfish's pool.
export const MEADOWS = Object.freeze([{ x: -4.3, z: 9.0, rx: 1.15, rz: .9 }, { x: 5.55, z: 8.5, rx: .7, rz: 1.1 }, { x: .5, z: 6.3, rx: .75, rz: .4 }].map(Object.freeze));
// Where Nagi stands for each step, always on the shallow sand.
export const POSTS = Object.freeze({
  arrive: { x: .1, z: 11.3, heading: -.7 }, pool: { x: .1, z: 11.3, heading: .5 },
  coral: { x: -2.6, z: 5.35, heading: -1.9 }, getto: { x: 7.0, z: 11.35, heading: 2.4 },
  clam: { x: 8.2, z: 1.9, heading: -1.9 }, blue: { x: 6.0, z: 2.3, heading: -.9 }, turtle: { x: 6.0, z: 2.3, heading: -.9 },
  tide: { x: -.25, z: 6.8, heading: -2.4 }, end: { x: -.5, z: 7.0, heading: -2.2 },
});
// Where the captain stands when a step is opened by itself.
export const STARTS = Object.freeze({
  arrive: START, pool: { x: -1.3, z: 9.6, heading: .8 }, coral: { x: -.4, z: 8.6, heading: -.9 }, getto: { x: 3.4, z: 11.9, heading: 1.6 },
  clam: { x: 4.6, z: 3.6, heading: .5 }, blue: { x: 3.4, z: .3, heading: -.6 }, turtle: { x: 2.4, z: -2.3, heading: 0 },
  tide: { x: 1.5, z: 10.9, heading: -1.2 }, end: { x: -1.9, z: 8.6, heading: .5 },
});

// ---- The fish that are about ----
// The blue damselfish with the yellow under them (파랑돔) go about in three small shoals, each round its own rock.
// The middle of a shoal travels round the rock over the open sand, where the captain can go along with it.
const shoal = ({ x, z }, count, way, level, rx = 1.75, rz = 1.6) => Array.from({ length: count }, (_, i) => ({
  id: 5, x: x + .6 * Math.cos(i * 1.9), z: z + .5 * Math.sin(i * 2.3), rx: .22, rz: .18, y: level - .06 * (i % 3), speed: way * (.48 + .06 * (i % 4)),
  phase: i * 1.7, size: .9 + .05 * (i % 4), tour: { rx, rz, speed: way * .26 },
}));
export const FISH = Object.freeze([...shoal(BOULDERS[0], 6, 1, -.42, 1.7, 1.15), ...shoal(BOULDERS[1], 5, -1, -.34), ...shoal(BOULDERS[2], 3, 1, -.35)]);
// Where a fish is at a time, and the way it heads (0 is north, like the captain's).
export function fishAt(f, time) {
  const a = f.phase + time * f.speed;
  let vx = -Math.sin(a) * f.rx * f.speed, vz = Math.cos(a) * f.rz * f.speed, x = f.x + Math.cos(a) * f.rx, z = f.z + Math.sin(a) * f.rz;
  {
    const b = time * f.tour.speed;
    x += Math.cos(b) * f.tour.rx;
    z += Math.sin(b) * f.tour.rz;
    vx -= Math.sin(b) * f.tour.rx * f.tour.speed;
    vz += Math.cos(b) * f.tour.rz * f.tour.speed;
  }
  // Over a rise of the sand they come up with it.
  return { x, y: Math.max(f.y + .06 * Math.sin(time * 1.3 + f.phase), bottom(x, z) + .2), z, heading: Math.atan2(vx, -vz) };
}
