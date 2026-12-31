// Spring: a school of anchovy (mel) is driven along the shallow sand into a stone weir (wondam) on the shore.
// The fish move away from the captain. Come gently and they go as one body; come fast and close and the school
// parts in two. Two currents carry fish offshore, where the captain has to go round and turn them back.
// Near the mouth the fish are drawn in a little, those inside never leave, and once most are in the rest follow.
// Nothing is lost by a miss, there is no clock, and nothing is saved.
// Everything here is plain numbers: the dive and the tests step the same rules.
// What is drawn from records and what is staging: the weir is a low wall of piled basalt that fish enter with the
// tide (records); the mouth in the wall, the currents and how the school parts are staging for the play.
import { zAt, offshore, rocks, seaweedRocks } from "./reef-sea.mjs?v=kid71";

import { BUOYS } from "./reef-buoys.mjs?v=kid71";
import { BRAKE, SHORE } from "./reef-motion.mjs?v=kid71";

export const MEL = Object.freeze({
  count: 40,
  size: .62,       // a fish's length in metres, as the passing shoals are drawn
  blob: [1.75, 1.2], // half the school across and along, at rest
  swirl: .22,      // radians a second the resting school turns about its middle
  follow: 1.5,     // how hard a fish swims for its own place in the school, per metre
  cruise: 1.3,     // and never faster than this for that alone
  seen: 5.4,       // inside this the fish mind the captain
  push: 2.3,       // metres a second they move off when the captain all but touches them
  weirBias: .45,  // give an active chase a route to the mouth even from the front of the school
  pass: 2.4,      // start slipping to the side before a swimmer can catch the school
  room: 1.15,     // personal space: fish close to the captain turn out or along his side
  clearance: .62, // keep the fish body clear as the captain swims past it
  lookAhead: .35, // start to turn aside before a moving captain crosses a fish's path
  top: 3.1,        // the fastest a fish swims
  ease: 5.5,       // how quickly a fish takes up a new speed, per second
  // `pace` is the share of full thrust the stick asks for: .4 where the swim begins (22 px), 1 at the rim (48 px).
  near: 2.9,       // a fast captain this near the nearest fish, and coming at them, parts the school
  calm: .74,       // pace they take calmly at first: the stick up to 37 px of 48, as the lionfish does
  kinder: .1,      // each time the school has parted it takes this much more
  part: 2.6,       // seconds the two halves swim apart
  dart: 2.4,       // how fast they part, metres a second
  again: 1.4,      // seconds before a parted school can be startled again
  link: 2.3,       // fish nearer than this to one another are one group
  rejoin: 1.35,    // a small group swims back to the largest this fast
  // The weir's mouth.
  funnel: 3.5,     // inside this from the mouth the fish are drawn in
  draw: 1.35,      // metres a second at the mouth itself
  wider: .3,       // each miss widens the funnel by this, up to `widest`
  widest: 1.2,
  sill: 1.9,       // and on the sill they swim in at this speed, whatever is behind them
  most: .7,        // with this share inside, the rest swim in by themselves
  gather: 2.1,     // at this speed
  // A miss is the school parting or a group carried off by a current. From the second on, the currents weaken too.
  weaker: .18, weakest: .5,
  leak: 5,         // this many fish carried past `leakLine` count as a group lost to a current
  // After the last fish is in: the captain's handful, a rest, then a new school comes in from the sea.
  handful: 5, rest: 12, fade: 1.5, arrive: 2,
});

// The weir: an arc of piled stone with its back to the shore, both ends run down to the beach, and a mouth in the
// seaward face. `d` is metres offshore; angles turn from east through the open sea.
const deg = a => a * Math.PI / 180;
export const WEIR = Object.freeze({
  x: 6.2, d: 3.5, z: zAt(3.5), radius: 3.7,
  half: .6,        // half the wall across: about 1.2 m, wide enough to walk on (records say 1.5 m)
  height: .95,     // records: 80 cm to 1 m
  // The opening, 3.9 m from stone to stone, on the shoulder the school is driven to: on a narrow screen the
  // captain behind the school then still sees it go in.
  mouth: [deg(75), deg(135)],
  foot: .3,        // the two ends reach the beach here, metres offshore
  body: .28,       // room a fish keeps from the stone
  captain: .5,     // and the captain
});
const mouthAngle = (WEIR.mouth[0] + WEIR.mouth[1]) / 2;
const at = (angle, r = WEIR.radius) => ({ x: WEIR.x + r * Math.cos(angle), z: WEIR.z - r * Math.sin(angle) });
export const MOUTH = Object.freeze({ ...at(mouthAngle), nx: Math.cos(mouthAngle), nz: -Math.sin(mouthAngle) });
// Where the school turns inside the weir, and where it waits at the start.
export const INSIDE = Object.freeze({ x: WEIR.x - .5, z: zAt(WEIR.d + 1.1) });
export const START = Object.freeze({ x: -8.6, z: zAt(8) });
const ARRIVAL = Object.freeze({ x: -8.9, z: zAt(14.6) });
// The stones of the wall, for the picture: middle, how far round or down, and whether it is one of the two beside the mouth.
export function weirStones(step = .78) {
  const stones = [], span = step / WEIR.radius;
  for (const [from, to] of [[0, WEIR.mouth[0]], [WEIR.mouth[1], Math.PI]]) {
    const n = Math.round((to - from) / span);
    for (let i = 0; i <= n; i++) {
      const angle = from + (to - from) * i / n;
      stones.push({ ...at(angle), angle, jamb: angle === WEIR.mouth[0] || angle === WEIR.mouth[1] });
    }
  }
  for (const side of [-1, 1]) for (let d = WEIR.d - step; d > WEIR.foot; d -= step)
    stones.push({ x: WEIR.x + side * WEIR.radius, z: zAt(d), angle: side > 0 ? 0 : Math.PI, jamb: false });
  return stones;
}

// While the last fish go in and the shore calls out, the picture slides toward the weir so that all of it is seen, and
// then slides back. It only slides, no faster than he swims, and never turns. `slide` is {x, z} metres from the captain.
export const VIEW = Object.freeze({ reach: 9, keepX: 1.7, keepZ: 1.2, mostX: 3, mostZ: 1.8, rate: 2.2, speed: 3.2, hold: 4.4 });
export function slideView(slide, state, captain, dt) {
  const on = !!captain && (state.phase === "herd" && state.gather || state.phase === "in" && state.since < VIEW.hold);
  const dx = on ? INSIDE.x - captain.x : 0, dz = on ? INSIDE.z - captain.z : 0, here = on && Math.hypot(dx, dz) < VIEW.reach;
  const past = (d, keep, most) => here ? Math.sign(d) * Math.min(most, Math.max(0, Math.abs(d) - keep)) : 0;
  const mx = past(dx, VIEW.keepX, VIEW.mostX) - slide.x, mz = past(dz, VIEW.keepZ, VIEW.mostZ) - slide.z;
  const far = Math.hypot(mx, mz), step = Math.min(far * (1 - Math.exp(-VIEW.rate * dt)), VIEW.speed * dt);
  if (far > 1e-4) { slide.x += mx / far * step; slide.z += mz / far * step; }
  else { slide.x += mx; slide.z += mz; }
  return slide;
}

// Water the fish keep to: the shallow sand between the beach and the boat's shade, left of the gulfweed.
// The captain swims no nearer the beach than 5 m offshore, so the school stays where he can come beside it.
export const FIELD = Object.freeze({ west: -12.4, east: 10.3, shore: zAt(5.7), sea: zAt(15.4), soft: .6, shy: 1.1 });
// The dinghy at its home buoy and the water its hull hides from the camera: the school stays out from under it.
const SHADE = Object.freeze({ x: -1.4, z: zAt(13.3), rx: 4.3, rz: 2.7 });
const stones = seaweedRocks.filter(([x, z]) => x > FIELD.west - 3 && z > FIELD.sea - 2).map(([x, z, rx, rz]) => ({ x, z, rx: rx + .5, rz: rz + .5 }));
const ovals = [SHADE, ...stones];
// Deep of the dinghy's west shoulder, the way back to the weir bends inshore around the hull.
const LEE = { east: -3.8, shore: zAt(10.4), clearX: SHADE.x - SHADE.rx - .6, goalZ: zAt(8.6), turn: 2.2 };

// A current: from `from` to `to`, `half` wide to each side, `speed` at its middle. The ends fade over `fade` metres.
const current = (x0, d0, x1, d1, half, speed) => {
  const from = { x: x0, z: zAt(d0) }, to = { x: x1, z: zAt(d1) }, length = Math.hypot(to.x - from.x, to.z - from.z);
  return Object.freeze({ from, to, half, speed, length, ux: (to.x - from.x) / length, uz: (to.z - from.z) / length, fade: 1.6 });
};
// The first runs out across the pale sand lane and away past the boat's stern, and ends well short of the home
// buoy's ring. The second runs off the weir's left shoulder, past the mouth and out to sea.
// Neither reaches the school where it waits at the start.
export const CURRENTS = Object.freeze([current(-3.6, 6, -7.6, 12.8, 1.35, 2.3), current(2.6, 8.6, 7.4, 14, 1.4, 1.8)]);
// Past this line offshore a group is counted as carried off.
const leakLine = zAt(10.8);

const TICK = 1 / 60;
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };

// How strongly a current pulls at a place: along its line, 0 to 1 by how near the middle it is.
export function flowAt(c, x, z) {
  const rx = x - c.from.x, rz = z - c.from.z, along = rx * c.ux + rz * c.uz, across = Math.abs(rx * c.uz - rz * c.ux);
  if (along < 0 || along > c.length || across > c.half) return 0;
  return (1 - (across / c.half) ** 2) * ease(along / c.fade) * ease((c.length - along) / c.fade);
}

const ENDS = Object.freeze(WEIR.mouth.map(angle => Object.freeze(at(angle))));
// The wall, for a body of the given room. `inside`: one that is kept in; otherwise it is kept out, except in the mouth.
// Returns the place moved clear and the direction it was pushed, or null when it was free.
function wall(x, z, room, inside, shut = false) {
  const dx = x - WEIR.x, dz = WEIR.z - z, r = Math.hypot(dx, dz) || 1e-6, reach = WEIR.half + room;
  if (inside) {
    const limit = WEIR.radius - reach;
    // The arc above, straight sides below, and the beach.
    let nx = x, nz = z, hit = false;
    if (dz >= 0 && r > limit) { nx = WEIR.x + dx / r * limit; nz = WEIR.z - dz / r * limit; hit = true; }
    if (dz < 0 && Math.abs(dx) > limit) { nx = WEIR.x + Math.sign(dx) * limit; hit = true; }
    const beach = zAt(1.75);
    if (nz > beach) { nz = beach; hit = true; }
    return hit ? { x: nx, z: nz, px: nx - x, pz: nz - z } : null;
  }
  const outer = WEIR.radius + reach;
  if (dz >= 0) {
    if (r >= outer) return null;
    if (!shut) {
      if (r <= WEIR.radius - reach) return null;
      const angle = Math.atan2(dz, dx);
      if (angle > WEIR.mouth[0] && angle < WEIR.mouth[1]) {
        // The two end stones of the mouth are round on the side of the opening: a body against one is moved out
        // from its middle, so it slides round the stone and is never carried from one place to another.
        for (const end of ENDS) {
          const ex = x - end.x, ez = z - end.z, e = Math.hypot(ex, ez);
          if (e >= reach) continue;
          const ux = e > 1e-6 ? ex / e : dx / r, uz = e > 1e-6 ? ez / e : -dz / r, nx = end.x + ux * reach, nz = end.z + uz * reach;
          return { x: nx, z: nz, px: nx - x, pz: nz - z };
        }
        return null;
      }
    }
    // Out to the wall's outer face.
    const nx = WEIR.x + dx / r * outer, nz = WEIR.z - dz / r * outer;
    return { x: nx, z: nz, px: nx - x, pz: nz - z };
  }
  if (Math.abs(dx) >= outer) return null;
  const nx = WEIR.x + (dx < 0 ? -outer : outer);
  return { x: nx, z, px: nx - x, pz: 0 };
}
// Between the mouth's two end stones, from just outside the wall to its inner face.
function onSill(x, z) {
  const dx = x - WEIR.x, dz = WEIR.z - z, r = Math.hypot(dx, dz), angle = Math.atan2(dz, dx);
  return angle > WEIR.mouth[0] && angle < WEIR.mouth[1] && r < WEIR.radius + WEIR.half + .7;
}
// Has a fish come through the mouth?
const within = (x, z) => WEIR.z - z >= 0 && Math.hypot(x - WEIR.x, WEIR.z - z) < WEIR.radius - WEIR.half - WEIR.body;

// The captain neither crosses the wall nor swims in at the mouth, where he would stand between the wall and the school.
export function keepOutOfWeir(p) {
  const hit = wall(p.x, p.z, WEIR.captain, false, true);
  if (!hit) return false;
  p.x = hit.x;
  p.z = hit.z;
  return true;
}

// The captain can swim a little faster than the fish. If he closes the remaining gap in one tick,
// put the fish just outside his body, on the nearest side that is still open water.
function clearOfCaptain(x, z, f, captain) {
  const dx = x - captain.x, dz = z - captain.z, gap = Math.hypot(dx, dz);
  if (gap >= MEL.clearance) return null;
  const angle = gap > 1e-3 ? Math.atan2(dz, dx) : Math.atan2(f.z - captain.z, f.x - captain.x);
  const free = (px, pz) => px >= FIELD.west && px <= FIELD.east && pz >= FIELD.sea && pz <= FIELD.shore &&
    !wall(px, pz, WEIR.body, false) && !ovals.some(o => Math.hypot((px - o.x) / o.rx, (pz - o.z) / o.rz) < 1);
  for (const turn of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) {
    const px = captain.x + Math.cos(angle + turn) * MEL.clearance;
    const pz = captain.z + Math.sin(angle + turn) * MEL.clearance;
    if (Math.hypot(px - f.x, pz - f.z) <= .17 && free(px, pz)) return { x: px, z: pz };
  }
  // Against an edge, turn along it and gain as much room as this tick allows.
  let best = null, most = gap;
  for (const turn of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2, -2]) {
    const px = f.x + Math.cos(angle + turn) * .12, pz = f.z + Math.sin(angle + turn) * .12;
    const gap = Math.hypot(px - captain.x, pz - captain.z);
    if (gap > most && free(px, pz)) { best = { x: px, z: pz }; most = gap; }
  }
  return best;
}

// Each fish has a place of its own in the school: a blob filled evenly, the same for every round.
function places(count) {
  return Array.from({ length: count }, (_, i) => {
    const r = Math.sqrt((i + .5) / count), a = i * 2.39996;
    return { x: MEL.blob[0] * r * Math.cos(a), z: MEL.blob[1] * r * Math.sin(a) };
  });
}

function school(state, centre) {
  const { fish } = state;
  for (const [i, f] of fish.entries()) {
    f.x = centre.x + f.slot.x;
    f.z = centre.z + f.slot.z;
    f.vx = f.vz = 0;
    f.heading = Math.PI / 2 + (seed(i + 7) - .5);
    f.in = false;
    f.part = 0;
    f.side = 0;
    f.group = 0;
  }
}

export function newDrive() {
  const slots = places(MEL.count);
  const state = {
    clock: 0, remainder: 0, phase: "herd", since: 0, show: 1, round: 0,
    fish: slots.map((slot, i) => ({ slot, x: 0, z: 0, vx: 0, vz: 0, heading: 0, in: false, part: 0, side: 0, group: 0, lift: seed(i + 31) })),
    inside: 0, groups: 1, main: { x: START.x, z: START.z, count: MEL.count }, mainGroup: 0,
    misses: 0, parts: 0, leaks: 0, leaking: false, parted: 0, wary: 0, gather: false,
    // What the picture and the words follow: "push", "fast" (the school parted), "leak", "mouth", "gather", "in".
    cue: "push", events: [],
  };
  school(state, START);
  return state;
}

export const calmPace = state => MEL.calm + MEL.kinder * state.parts;
const funnel = state => MEL.funnel + Math.min(MEL.widest, MEL.wider * state.misses);
const flowShare = state => Math.max(MEL.weakest, 1 - MEL.weaker * Math.max(0, state.misses - 1));

// Fish nearer than `link` to one another are one group. Gives each fish its group and returns the groups.
function group(state) {
  const out = state.fish.filter(f => !f.in), n = out.length, parent = out.map((_, i) => i);
  const find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = out[i].x - out[j].x, dz = out[i].z - out[j].z;
    if (dx * dx + dz * dz < MEL.link * MEL.link) parent[find(i)] = find(j);
  }
  const groups = new Map();
  out.forEach((f, i) => {
    const root = find(i);
    let g = groups.get(root);
    if (!g) groups.set(root, g = { x: 0, z: 0, sx: 0, sz: 0, count: 0, vx: 0, vz: 0 });
    g.x += f.x; g.z += f.z; g.sx += f.slot.x; g.sz += f.slot.z; g.vx += f.vx; g.vz += f.vz; g.count++;
    f.group = g;
  });
  for (const g of groups.values()) for (const k of ["x", "z", "sx", "sz", "vx", "vz"]) g[k] /= g.count;
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

function tick(state, captain, dt) {
  const { fish } = state;
  state.clock += dt;
  state.since += dt;
  state.parted = Math.max(0, state.parted - dt);
  state.wary = Math.max(0, state.wary - dt);
  if (state.phase === "in") {
    // The school turns inside the weir. After a rest it fades, and a new one comes in from the sea.
    if (state.since > MEL.rest) { state.phase = "leave"; state.since = 0; }
  } else if (state.phase === "leave") {
    state.show = 1 - clamp01(state.since / MEL.fade);
    if (state.since >= MEL.fade) {
      state.phase = "arrive";
      state.since = 0;
      state.round++;
      Object.assign(state, { inside: 0, misses: 0, parts: 0, leaks: 0, leaking: false, gather: false });
      school(state, ARRIVAL);
    }
  } else if (state.phase === "arrive") {
    state.show = clamp01(state.since / MEL.fade);
  }
  const groups = group(state), main = groups[0];
  state.groups = groups.length;
  if (main) state.main = { x: main.x, z: main.z, count: main.count };
  const herd = state.phase === "herd", turn = state.clock * MEL.swirl, cos = Math.cos(turn), sin = Math.sin(turn);
  const here = herd ? captain : null, reach = funnel(state), share = flowShare(state);
  const chasing = (here?.pace ?? 0) > 0 && Math.hypot(here.vx ?? 0, here.vz ?? 0) > .2;
  if (chasing) for (const g of groups) {
    const way = wayFrom(g.x, g.z), dx = g.x - here.x, dz = g.z - here.z, d = Math.hypot(dx, dz) || 1e-3;
    const ux = dx / d, uz = dz / d, ahead = ux * way.x + uz * way.z;
    let qx = (1 - MEL.weirBias) * ux + MEL.weirBias * way.x;
    let qz = (1 - MEL.weirBias) * uz + MEL.weirBias * way.z;
    // When the captain blocks the route, take its open side instead of swimming at him.
    const slip = ease((-.35 - ahead) / .5) * ease((MEL.seen - d) / (MEL.seen - MEL.pass));
    if (slip > 0) {
      const across = ux * way.z - uz * way.x;
      const side = Math.abs(across) > .05 ? Math.sign(across) : Math.sign(-ux) || 1;
      qx = qx * (1 - slip) + (.3 * ux - side * uz) * slip;
      qz = qz * (1 - slip) + (.3 * uz + side * ux) * slip;
    }
    // A school pressed into the boat's lee has room to escape round its outer shoulder.
    if (g.x < LEE.east && g.z < LEE.shore) {
      const lee = ease((LEE.shore - g.z) / LEE.turn);
      qx += way.x * lee;
      qz += way.z * lee;
    }
    const q = Math.hypot(qx, qz) || 1;
    Object.assign(g, { wx: qx / q, wz: qz / q });
  }

  // A fast captain, near and coming at them, parts the school to either side of his way.
  if (here && !state.gather && state.wary <= 0 && (here.pace ?? 0) > calmPace(state)) {
    let nearest = null, gap = MEL.near;
    for (const f of fish) {
      if (f.in) continue;
      const d = Math.hypot(f.x - here.x, f.z - here.z);
      if (d < gap) { gap = d; nearest = f; }
    }
    if (nearest) {
      const g = nearest.group, tx = g.x - here.x, tz = g.z - here.z, far = Math.hypot(tx, tz) || 1;
      const speed = Math.hypot(here.vx ?? 0, here.vz ?? 0);
      const ux = speed > .2 ? here.vx / speed : tx / far, uz = speed > .2 ? here.vz / speed : tz / far;
      if ((ux * tx + uz * tz) / far > .35) {
        for (const [i, f] of fish.entries()) {
          if (f.in || Math.hypot(f.x - here.x, f.z - here.z) > MEL.seen) continue;
          const across = (f.x - g.x) * -uz + (f.z - g.z) * ux;
          f.side = Math.abs(across) > .08 ? Math.sign(across) : i % 2 ? 1 : -1;
          f.part = MEL.part;
          f.px = -uz * f.side;
          f.pz = ux * f.side;
        }
        state.parted = MEL.part;
        state.wary = MEL.part + MEL.again;
        state.parts++;
        state.misses++;
        state.events.push("part");
      }
    }
  }

  let carried = 0, away = 0, inside = 0;
  for (const f of fish) {
    let wx = 0, wz = 0, top = MEL.top;
    if (f.in) {
      inside++;
      // Its own place in the school that turns inside the weir; a little faster for a while after the last one is in.
      const quick = state.phase === "in" ? 1 + 1.6 * (1 - ease(state.since / 4)) : 1, a = turn * 2.2 * quick;
      const c = Math.cos(a), s = Math.sin(a), k = .72 * Math.sqrt(Math.max(.3, state.inside / MEL.count));
      const tx = INSIDE.x + k * (f.slot.x * c - f.slot.z * s), tz = INSIDE.z + k * (f.slot.x * s + f.slot.z * c);
      const gx = tx - f.x, gz = tz - f.z, gap = Math.hypot(gx, gz) || 1, go = Math.min(MEL.cruise * 1.25 * quick, gap * MEL.follow * 1.4);
      wx = gx / gap * go;
      wz = gz / gap * go;
    } else if (state.phase === "arrive") {
      // In from the sea to the start, as one body, minding nobody.
      const lead = clamp01(state.since / MEL.arrive);
      const tx = ARRIVAL.x + (START.x - ARRIVAL.x) * ease(lead) + f.slot.x, tz = ARRIVAL.z + (START.z - ARRIVAL.z) * ease(lead) + f.slot.z;
      const gx = tx - f.x, gz = tz - f.z, gap = Math.hypot(gx, gz) || 1, go = Math.min(MEL.top, gap * 3);
      wx = gx / gap * go;
      wz = gz / gap * go;
    } else {
      const g = f.group, tight = Math.sqrt(g.count / MEL.count);
      // Its own place in its group, which turns slowly about the group's middle.
      const ox = (f.slot.x - g.sx) * tight, oz = (f.slot.z - g.sz) * tight;
      const tx = g.x + ox * cos - oz * sin, tz = g.z + ox * sin + oz * cos;
      const gx = tx - f.x, gz = tz - f.z, gap = Math.hypot(gx, gz) || 1, go = Math.min(MEL.cruise, gap * MEL.follow);
      wx = gx / gap * go;
      wz = gz / gap * go;
      const dm = Math.hypot(f.x - MOUTH.x, f.z - MOUTH.z), sheltered = dm < reach ? dm / reach : 1;
      if (state.gather) {
        // Most are in: the rest make for the mouth by themselves, round the wall if they must.
        const front = (f.x - MOUTH.x) * MOUTH.nx + (f.z - MOUTH.z) * MOUTH.nz, before = front > -1 && dm < 2.4;
        const side = Math.sign(f.x - MOUTH.x) || 1;
        const tx2 = before ? INSIDE.x : front > 1 ? MOUTH.x + MOUTH.nx * 1.6 : MOUTH.x + MOUTH.nx * 2.8 + side * 2.2;
        const tz2 = before ? INSIDE.z : front > 1 ? MOUTH.z + MOUTH.nz * 1.6 : MOUTH.z + MOUTH.nz * 2.8;
        const hx = tx2 - f.x, hz = tz2 - f.z, h = Math.hypot(hx, hz) || 1;
        wx = wx * .25 + hx / h * MEL.gather;
        wz = wz * .25 + hz / h * MEL.gather;
      } else {
        if (here) {
          // Active pursuit turns the group together. A stationary captain only disturbs fish nearby.
          const dx = f.x - here.x, dz = f.z - here.z, d = Math.hypot(dx, dz) || 1e-3;
          if (d < MEL.seen) {
            const push = MEL.push * ease(1 - d / MEL.seen) ** .8;
            if (chasing) {
              wx += g.wx * push;
              wz += g.wz * push;
            } else {
              const bx = g.x - here.x, bz = g.z - here.z, b = Math.hypot(bx, bz) || 1e-3;
              const ux = .55 * dx / d + .45 * bx / b, uz = .55 * dz / d + .45 * bz / b, u = Math.hypot(ux, uz) || 1;
              wx += ux / u * push;
              wz += uz / u * push;
            }
          }
        }
        if (f.part > 0) {
          // The two halves swim apart, then slow.
          const k = MEL.dart * ease(f.part / MEL.part * 1.6);
          wx += f.px * k;
          wz += f.pz * k;
        } else if (g !== main && main) {
          // A small group swims back to the largest.
          const hx = main.x - g.x, hz = main.z - g.z, h = Math.hypot(hx, hz) || 1;
          wx += hx / h * MEL.rejoin;
          wz += hz / h * MEL.rejoin;
        }
        for (const c of CURRENTS) {
          const pull = flowAt(c, f.x, f.z) * c.speed * share * sheltered;
          wx += c.ux * pull;
          wz += c.uz * pull;
        }
        // Near an edge of their water they turn back from it.
        wx += FIELD.shy * (ease(1 - (f.x - FIELD.west) / FIELD.soft) - ease(1 - (FIELD.east - f.x) / FIELD.soft));
        wz += FIELD.shy * (ease(1 - (f.z - FIELD.sea) / FIELD.soft) - ease(1 - (FIELD.shore - f.z) / FIELD.soft));
        // Before the mouth they are drawn in.
        const front = (f.x - MOUTH.x) * MOUTH.nx + (f.z - MOUTH.z) * MOUTH.nz;
        if (dm < reach && front > .5) {
          const aim = front > 1 ? MOUTH : INSIDE, hx = aim.x - f.x, hz = aim.z - f.z, h = Math.hypot(hx, hz) || 1;
          const pull = MEL.draw * (1 - dm / reach) ** .6;
          wx += hx / h * pull;
          wz += hz / h * pull;
        }
        // On the sill, between the two end stones, a fish swims in whatever is behind it: nobody is held against a stone.
        if (onSill(f.x, f.z)) {
          // For the middle of the opening first, then in: a fish before an end stone goes round it.
          const aim = Math.hypot(f.x - WEIR.x, WEIR.z - f.z) > WEIR.radius + .3 ? MOUTH : INSIDE;
          const hx = aim.x - f.x, hz = aim.z - f.z, h = Math.hypot(hx, hz) || 1;
          wx = hx / h * MEL.sill;
          wz = hz / h * MEL.sill;
        }
      }
    }
    f.part = Math.max(0, f.part - dt);
    const want = Math.hypot(wx, wz);
    if (want > top) { wx *= top / want; wz *= top / want; }
    const k = 1 - Math.exp(-MEL.ease * dt);
    f.vx += (wx - f.vx) * k;
    f.vz += (wz - f.vz) * k;
    if (here && !f.in) {
      const dx = f.x - here.x, dz = f.z - here.z, gap = Math.hypot(dx, dz);
      if (gap > 1e-3 && gap < MEL.pass) {
        const ux = dx / gap, uz = dz / gap;
        const rvx = (here.vx ?? 0) - f.vx, rvz = (here.vz ?? 0) - f.vz;
        const approach = rvx * ux + rvz * uz, across = -rvx * uz + rvz * ux;
        if (chasing && approach > .3 && gap - approach * MEL.lookAhead < MEL.room) {
          // Keep the side the fish is already passing on. Near head-on, follow the school's turn.
          const side = Math.abs(across) > .3 ? -Math.sign(across) : Math.sign(-uz * f.group.wx + ux * f.group.wz) || 1;
          const slip = ease((MEL.room + approach * MEL.lookAhead - gap) / MEL.room);
          f.vx -= uz * side * slip * MEL.push * dt * MEL.ease;
          f.vz += ux * side * slip * MEL.push * dt * MEL.ease;
        }
        if (gap < MEL.room) {
          const outward = f.vx * ux + f.vz * uz, keep = (1 - gap / MEL.room) * MEL.push - outward;
          if (keep > 0) { f.vx += ux * keep; f.vz += uz * keep; }
        }
        const speed = Math.hypot(f.vx, f.vz);
        if (speed > top) { f.vx *= top / speed; f.vz *= top / speed; }
      }
    }
    let x = f.x + f.vx * dt, z = f.z + f.vz * dt;
    if (!f.in && state.phase !== "arrive") {
      // The field's edges, the boat's shade and the rocks: out along the push, and no speed is kept into them.
      for (const o of ovals) {
        const ux = (x - o.x) / o.rx, uz = (z - o.z) / o.rz, r = Math.hypot(ux, uz);
        if (r >= 1 || r < 1e-6) continue;
        x = o.x + ux / r * o.rx;
        z = o.z + uz / r * o.rz;
      }
      x = Math.max(FIELD.west, Math.min(FIELD.east, x));
      z = Math.max(FIELD.sea, Math.min(FIELD.shore, z));
    }
    if (state.phase !== "arrive") {
      const hit = wall(x, z, WEIR.body, f.in);
      if (hit) {
        x = hit.x;
        z = hit.z;
        const p = Math.hypot(hit.px, hit.pz) || 1, into = -(f.vx * hit.px + f.vz * hit.pz) / p;
        if (into > 0) { f.vx += into * hit.px / p; f.vz += into * hit.pz / p; }
      }
    }
    if (here && !f.in) {
      const clear = clearOfCaptain(x, z, f, here);
      if (clear) ({ x, z } = clear);
    }
    f.x = x;
    f.z = z;
    if (!f.in && herd && within(x, z)) {
      f.in = true;
      state.events.push("enter");
    }
    if (!f.in && z < leakLine) {
      away++;
      if (CURRENTS.some(c => flowAt(c, x, z) > .05)) carried++;
    }
    const speed = Math.hypot(f.vx, f.vz);
    if (speed > .12) {
      const to = Math.atan2(f.vx, f.vz), swing = Math.atan2(Math.sin(to - f.heading), Math.cos(to - f.heading));
      f.heading += Math.sign(swing) * Math.min(Math.abs(swing), (2.5 + 5 * Math.min(1, speed / 2)) * dt);
    }
  }
  state.inside = inside;
  if (!herd) {
    if (state.phase === "arrive" && state.since >= MEL.arrive + .8) { state.phase = "herd"; state.since = 0; state.show = 1; }
    state.cue = state.phase === "in" ? "in" : "push";
    return;
  }
  // A group carried off by a current is one miss, counted when it begins and over when the fish are back inshore.
  if (carried >= MEL.leak && !state.leaking) {
    state.leaking = true;
    state.leaks++;
    state.misses++;
    state.events.push("leak");
  } else if (away < 2) state.leaking = false;
  if (!state.gather && inside >= MEL.most * MEL.count) {
    state.gather = true;
    state.events.push("gather");
  }
  if (inside === MEL.count) {
    state.phase = "in";
    state.since = 0;
    state.events.push("in");
  }
  const dm = main ? Math.hypot(main.x - MOUTH.x, main.z - MOUTH.z) : 0;
  state.cue = state.phase === "in" ? "in" : state.gather ? "gather" : state.parted > 0 ? "fast" : state.leaking ? "leak"
    : dm < reach + 1.5 ? "mouth" : "push";
}

// `captain`: { x, z, vx, vz, pace } while he swims in this water, or null.
// Stepped in fixed ticks, so thirty and sixty frames a second give the same school.
export function stepDrive(state, captain, dt) {
  state.remainder += dt;
  let ticks = Math.min(12, Math.floor(state.remainder / TICK + 1e-9));
  state.remainder -= ticks * TICK;
  if (state.remainder > TICK) state.remainder = 0;
  while (ticks-- > 0) tick(state, captain, TICK);
  return state;
}

// Where the school should go next, for the mark in the water: before the mouth, then in.
export function wayFrom(x, z) {
  const front = (x - MOUTH.x) * MOUTH.nx + (z - MOUTH.z) * MOUTH.nz;
  const to = x < LEE.east && z < LEE.shore ? { x: Math.min(x, LEE.clearX), z: LEE.goalZ }
    : front > 1.6 && Math.abs(x - MOUTH.x) < 2.4 ? MOUTH
    : { x: MOUTH.x + MOUTH.nx * 2.6, z: MOUTH.z + MOUTH.nz * 2.6 };
  const dx = to.x - x, dz = to.z - z, d = Math.hypot(dx, dz) || 1;
  return { x: dx / d, z: dz / d, far: d };
}

// Find a whole ring behind the group, with room to swim over it.
export const STAND = Object.freeze({ distance: 3.3, radius: .55 });
export function standFrom(x, z, way = wayFrom(x, z), accepts = () => true) {
  for (const angle of [0, .28, -.28, .55, -.55, .85, -.85, 1.12, -1.12]) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const sx = x - STAND.distance * (way.x * cos - way.z * sin);
    const sz = z - STAND.distance * (way.x * sin + way.z * cos);
    const pad = STAND.radius;
    if (sz > SHORE.end - pad || wall(sx, sz, WEIR.captain + pad, false, true)) continue;
    if (BUOYS.some(b => Math.hypot(sx - b.x, sz - b.z) < BRAKE.ring + pad)) continue;
    if (Math.hypot((sx - SHADE.x) / (SHADE.rx + pad), (sz - SHADE.z) / (SHADE.rz + pad)) < 1) continue;
    if (rocks.some(([x, z, rx, rz]) => Math.hypot((sx - x) / (rx + pad), (sz - z) / (rz + pad)) < 1)) continue;
    if (accepts(sx, sz)) return { x: sx, z: sz };
  }
  return null;
}

// One line at a time, about twenty letters at most.
export const melWords = {
  name: "멜 떼",
  behind: "떼 뒤로 돌아가요",
  push: "원담 쪽으로 살살 밀어요",
  weir: "원담",
  fast: "천천히 가야 뭉쳐요",
  leak: "돌아가서 막아요",
  mouth: "원담 안으로 밀어요",
  gather: "나머지도 따라와요",
  shout: "멜 들었저!",
  handful: "한 줌만 담았어요",
  share: "나머지는 마을 몫이에요",
  slowTip: "멜은 살살 밀어야 뭉쳐서 간단다.",
  leakTip: "물살에 새면 돌아가 막아 보렴.",
};
export { offshore };
