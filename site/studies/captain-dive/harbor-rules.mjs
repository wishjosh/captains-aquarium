// The harbour trial: the big boat stands on blocks and the captain walks round it.
// Everything here is a rule that can be checked without a screen.
import { stations, cross } from "./far-ship.mjs?v=kid44";
import { stickAxes } from "./reef-controls.mjs?v=kid44";
import { stickMode, swimGain } from "./reef-aim.mjs?v=kid44";
import { nearStep } from "./reef-compare.mjs?v=kid44";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// ---- The boat on land. Its bow points east; the camera looks north. ----
// `y` lifts the keel, the rudder and the lowest blade of the propeller clear of the ground.
export const SHIP = Object.freeze({ scale: 1, y: 2.8, keel: -1.91 });
const bandAt = y => {
  const top = cross.length - 1, height = clamp(y, cross[0][1], cross[top][1]);
  let j = 1;
  while (j < top && cross[j][1] < height) j++;
  const [w0, y0] = cross[j - 1], [w1, y1] = cross[j];
  return [mix(w0, w1, (height - y0) / (y1 - y0)), height];
};
// A point of the planking in the yard. `along` counts the hull's stations from the
// stern, `y` is the height in the boat's own measure, `side` is +1 toward the camera.
export function hullPoint(along, y, side) {
  const i = clamp(Math.floor(along), 0, stations.length - 2), t = along - i;
  const [width, height] = bandAt(y);
  const at = ([x, beam, rise, rake]) => [x + rake * (1 - width), height + rise, side * beam * width];
  const a = at(stations[i]), b = at(stations[i + 1]);
  return { x: mix(a[0], b[0], t) * SHIP.scale, y: SHIP.y + mix(a[1], b[1], t) * SHIP.scale, z: mix(a[2], b[2], t) * SHIP.scale };
}
// The way the planking faces there, out of the boat.
export function hullNormal(along, y, side) {
  const p = hullPoint(along - .05, y, side), q = hullPoint(along + .05, y, side);
  const low = hullPoint(along, y - .04, side), high = hullPoint(along, y + .04, side);
  const ax = q.x - p.x, ay = q.y - p.y, az = q.z - p.z, bx = high.x - low.x, by = high.y - low.y, bz = high.z - low.z;
  let x = ay * bz - az * by, y2 = az * bx - ax * bz, z = ax * by - ay * bx;
  const length = Math.hypot(x, y2, z) || 1, flip = Math.sign(z) === side ? 1 : -1;
  return { x: x * flip / length, y: y2 * flip / length, z: z * flip / length };
}

function convexHull(points) {
  const list = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = source => {
    const out = [];
    for (const p of source) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(list), ...half(list.reverse())];
}
// Where no one can stand: the widest line of the hull, with the rudder and the trailing net.
export const footprint = convexHull([
  ...stations.flatMap(([x, beam]) => [[x, beam], [x, -beam]]),
  [-8.75, -.75], [-9.25, .15], [-9.2, 1.0], [-8.7, 1.4],
].map(([x, z]) => [x * SHIP.scale, z * SHIP.scale]));

// ---- The yard ----
export const YARD = Object.freeze({
  west: -13.6, east: 13.6, north: -7.2, south: 8.2,
  quay: -8.3, // the edge of the water
  wall: 9.7, // the stone wall behind the yard
});
const box = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
// What stands in the yard. The scene draws these same things, so the eye and the feet agree.
export const things = Object.freeze({
  pile: { x: -9.1, z: 6.2, w: 2.7, d: 1.2 },
  crates: { x: 12.4, z: 7.1, w: 2.0, d: 1.7 }, // fills its corner: there is no behind it
  floats: { x: 11.4, z: -5.3, r: 1.05 },
  drum: { x: -11.6, z: -5.6, r: .62 },
  toolbox: { x: -7.25, z: 6.2, w: 1.0, d: 1.2 }, // flush with the pile: no pocket to be caught in
});
// The ladder leans so close to the planking that its foot is inside the room the hull
// already keeps, so nothing can be caught between the two.
export const ladder = Object.freeze({ x: .9, along: 4.57, out: .34 });
export const obstacles = Object.freeze([
  { poly: footprint },
  ...Object.values(things).map(t => t.r ? { x: t.x, z: t.z, r: t.r } : { poly: box(t.x, t.z, t.w, t.d) }),
]);

// ---- Walking ----
export const WALK = Object.freeze({
  run: 5.2, // units a second with the stick at its rim; 40% of it at the first step
  gather: 11, halt: 15, // how quickly the legs take up and lose speed
  turn: 13, // how quickly the body comes round to the way it goes
  radius: .55,
  step: 1 / 120, // the yard always advances in these steps, whatever the screen's rate
});
// One finger on the pad, in pixels from where it came down: the same dead centre,
// the same turn-on-the-spot ring and the same 40% first step as in the sea.
export function walkIntent(dx, dy, walking = false) {
  const { length, x, z } = stickAxes(dx, dy), mode = stickMode(length, walking);
  if (mode === "idle") return { mode, x: 0, z: 0, speed: 0 };
  const reach = Math.hypot(x, z);
  return { mode: mode === "swim" ? "walk" : "turn", x: x / reach, z: z / reach,
    speed: mode === "swim" ? Math.min(1, reach * swimGain(reach)) : 0 };
}

export function clearPolygon(p, radius, poly) {
  let inside = true, best = Infinity, cx = 0, cz = 0, ex = 0, ez = 0, area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    area += ax * bz - bx * az;
  }
  const way = Math.sign(area) || 1;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const ux = bx - ax, uz = bz - az;
    if ((ux * (p.z - az) - uz * (p.x - ax)) * way < 0) inside = false;
    const t = clamp(((p.x - ax) * ux + (p.z - az) * uz) / (ux * ux + uz * uz), 0, 1);
    const qx = ax + ux * t, qz = az + uz * t, d = Math.hypot(p.x - qx, p.z - qz);
    if (d < best) { best = d; cx = qx; cz = qz; ex = uz * way; ez = -ux * way; }
  }
  if (!inside && best >= radius) return false;
  let nx = inside ? cx - p.x : p.x - cx, nz = inside ? cz - p.z : p.z - cz, length = Math.hypot(nx, nz);
  if (length < 1e-9) { nx = ex; nz = ez; length = Math.hypot(nx, nz); }
  p.x = cx + nx / length * radius;
  p.z = cz + nz / length * radius;
  return true;
}
// Keeps a body of this width out of everything and inside the yard. A push into a
// wall is left with only its part along the wall, so the body slides.
export function keepClear(p, radius = WALK.radius, list = obstacles) {
  let touched = false;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const o of list) {
      if (o.poly) moved = clearPolygon(p, radius, o.poly) || moved;
      else {
        const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), reach = o.r + radius;
        if (d >= reach) continue;
        const nx = d > 1e-9 ? dx / d : 1, nz = d > 1e-9 ? dz / d : 0;
        p.x = o.x + nx * reach;
        p.z = o.z + nz * reach;
        moved = true;
      }
    }
    const x = clamp(p.x, YARD.west, YARD.east), z = clamp(p.z, YARD.north, YARD.south);
    if (x !== p.x || z !== p.z) { p.x = x; p.z = z; moved = true; }
    touched ||= moved;
    if (!moved) break;
  }
  return touched;
}

// Walk and jog are each one cycle of two steps, measured on the clips: how long the
// cycle lasts, how much of it one foot is on the ground (`duty`), how far the body
// passes over that foot meanwhile (`reach`), and where in the clip the left foot lands.
export const GAIT = Object.freeze({
  walk: { period: 4 / 3, duty: .48, reach: .672 }, jog: { period: 14 / 15, duty: .185, reach: 1.13 },
  lead: .025,
});
// The two clips are mixed with their footfalls laid on each other: in the mixed cycle a
// foot is down for `duty` of it and the body passes `reach` over it, so a foot on the
// ground stays where it stands at any mix.
export const gaitAt = share => ({
  duty: mix(GAIT.walk.duty, GAIT.jog.duty, share), reach: mix(GAIT.walk.reach, GAIT.jog.reach, share),
  period: mix(GAIT.walk.period, GAIT.jog.period, share),
});
// Cycles the legs turn for one unit of ground.
export const cyclesFor = share => { const { duty, reach } = gaitAt(share); return duty / reach; };
// How much of the jog belongs to a speed, so that the legs keep their own unhurried beat.
export function jogShare(speed) {
  const short = share => { const { duty, reach, period } = gaitAt(share); return reach - speed * duty * period; };
  if (short(0) >= 0) return 0;
  if (short(1) <= 0) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (short(mid) < 0) low = mid; else high = mid; }
  return (low + high) / 2;
}
// Where a clip stands when the mixed cycle is at `phase`: its own footfalls are stretched
// onto the shared ones. Both feet do the same half a cycle apart.
export function clipPhase(phase, share, clip) {
  const duty = gaitAt(share).duty, own = GAIT[clip].duty, half = (phase % 1 + 1) % 1 * 2, step = Math.floor(half), g = (half - step) / 2;
  const within = g < duty ? g / duty * own : own + (g - duty) / (.5 - duty) * (.5 - own);
  return (step / 2 + within + GAIT.lead) % 1;
}

export const newWalker = (x = 0, z = 0, heading = 0) => ({
  x, z, heading, vx: 0, vz: 0, speed: 0, walking: false,
  phase: 0, moving: 0, jog: 0, carry: 0, fromX: x, fromZ: z, fromHeading: heading,
});
function walkStep(p, intent, dt, clear = keepClear, run = WALK.run) {
  const fromX = p.x, fromZ = p.z;
  let wantX = 0, wantZ = 0;
  if (intent.mode !== "idle") {
    const off = turnTo(p.heading, Math.atan2(intent.x, -intent.z));
    p.heading += off * blend(WALK.turn, dt);
    // Turning right round, the body comes about before it steps out.
    const facing = clamp(Math.cos(off) * 1.25, .12, 1), speed = run * intent.speed * facing;
    wantX = intent.x * speed;
    wantZ = intent.z * speed;
  }
  const rate = blend(intent.speed ? WALK.gather : WALK.halt, dt);
  p.vx += (wantX - p.vx) * rate;
  p.vz += (wantZ - p.vz) * rate;
  if (Math.hypot(p.vx, p.vz) < .004) p.vx = p.vz = 0;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  if (clear(p)) {
    // What the wall took away is gone from the speed as well.
    p.vx = (p.x - fromX) / dt;
    p.vz = (p.z - fromZ) / dt;
  }
  const gone = Math.hypot(p.x - fromX, p.z - fromZ);
  p.speed = gone / dt;
  p.walking = intent.mode === "walk";
  p.moving += ((p.speed > .3 ? 1 : 0) - p.moving) * blend(p.speed > .3 ? 12 : 9, dt);
  p.jog += (jogShare(p.speed) - p.jog) * blend(7, dt);
  // The legs turn by the ground covered, so a foot on the ground stays where it stands.
  p.phase = (p.phase + gone * cyclesFor(p.jog)) % 1;
}
// Advances the walker by whole steps and keeps the last one for the drawing in between.
// Another floor brings its own walls (`clear`) and its own pace (`run`).
export function walk(p, intent, dt, { clear, run } = {}) {
  p.carry += dt;
  let steps = 0;
  while (p.carry >= WALK.step - 1e-9) {
    p.fromX = p.x; p.fromZ = p.z; p.fromHeading = p.heading;
    walkStep(p, intent, WALK.step, clear, run);
    p.carry -= WALK.step;
    steps++;
  }
  return steps;
}
export function drawn(p) {
  const t = clamp(p.carry / WALK.step, 0, 1);
  return { x: mix(p.fromX, p.x, t), z: mix(p.fromZ, p.z, t), heading: p.fromHeading + turnTo(p.fromHeading, p.heading) * t };
}

// ---- The work: four kinds of place, in any order ----
export const words = Object.freeze({
  caption: "캡틴 아쿠아리움 · 제주 포구",
  start: "화면을 밀어 걸어요. 많이 밀면 뛰어요.",
  pile: { name: "널빤지", act: "들기", line: "널빤지를 들어요" },
  hole: { name: "배의 구멍", act: "고치기", line: "널빤지를 구멍에 붙여요", done: "구멍을 막았어요!", need: "널빤지가 있어야 해요" },
  barnacles: { name: "따개비", act: "떼기", line: "따개비를 떼요", done: "따개비를 뗐어요!" },
  net: { name: "폐그물", act: "풀기", line: "폐그물을 풀어요", done: "그물을 풀었어요!" },
  busy: "널빤지를 먼저 붙여요",
  clean: "배가 말끔해졌어요!",
  note: "노트에 적었어요",
  notes: ["구멍 두 곳을 널빤지로 막았어요.", "따개비를 세 곳에서 뗐어요.", "추진기에 감긴 폐그물을 풀었어요."],
  again: "한 번 더 하기",
  left: ["구멍", "따개비", "폐그물"],
});
const onHull = (id, kind, index, along, y, side) => {
  // The captain stands a step to the left of the place, so the work shows beside them
  // from where the camera looks.
  const point = hullPoint(along, y, side), stand = { x: point.x - .85, z: point.z };
  clearPolygon(stand, WALK.radius + .28, footprint);
  return { id, kind, index, along, height: y, side, ...point, stand };
};
// Both sides of the boat and both ends have something to do.
export const spots = Object.freeze([
  { id: "pile", kind: "pile", index: 0, x: things.pile.x, y: .8, z: things.pile.z,
    stand: { x: things.pile.x + .3, z: things.pile.z - things.pile.d / 2 - WALK.radius - .15 } },
  onHull("hole-0", "hole", 0, 5.35, .12, 1),
  onHull("hole-1", "hole", 1, 3.55, .12, -1),
  onHull("barnacles-0", "barnacles", 0, 2.75, -.42, 1),
  onHull("barnacles-1", "barnacles", 1, 5.6, -.42, -1),
  onHull("barnacles-2", "barnacles", 2, 7.1, -.62, 1),
  // The net is named where it trails out from under the stern, clear of the shells along the side.
  { id: "net", kind: "net", index: 0, x: -8.6 * SHIP.scale, y: SHIP.y - 1.9 * SHIP.scale, z: .35,
    stand: { x: -10.35 * SHIP.scale, z: .75 } },
]);

export const newWork = () => ({ carrying: false, holes: [false, false], barnacles: [false, false, false], net: false });
export const holesLeft = work => work.holes.filter(done => !done).length;
export const finished = work => work.holes.every(Boolean) && work.barnacles.every(Boolean) && work.net;
const done = (work, spot) => spot.kind === "pile" ? work.carrying || !holesLeft(work)
  : spot.kind === "net" ? work.net : work[spot.kind === "hole" ? "holes" : "barnacles"][spot.index];
// The places that still show a name. The pile is gone from the list while a plank is in the arms.
export const openSpots = work => spots.filter(spot => !done(work, spot));
// What a place offers right now: its button, or the reason there is none.
export function offer(work, spot) {
  const ready = spot.kind === "hole" ? work.carrying : !work.carrying;
  return { ready, act: ready ? words[spot.kind].act : null,
    tag: ready ? words[spot.kind].name : spot.kind === "hole" ? words.hole.need : words.busy };
}
// The button was pressed there. Returns what was done, or nothing if it cannot be done yet.
export function act(work, spot) {
  if (done(work, spot) || !offer(work, spot).ready) return null;
  if (spot.kind === "pile") work.carrying = true;
  else if (spot.kind === "hole") { work.holes[spot.index] = true; work.carrying = false; }
  else if (spot.kind === "barnacles") work.barnacles[spot.index] = true;
  else work.net = true;
  return spot.kind;
}
// Seconds each piece of work takes, and when its sound and its change fall.
export const TIMING = Object.freeze({
  reach: 1.8, // at most this long to step up to the place
  pile: { length: .83, at: .36 },
  hole: { length: 1.35, at: .34, knocks: [.5, .78, 1.06] },
  barnacles: { length: 1.4, at: .42 },
  net: { length: 1.7, at: 1.5, spin: 1.15 },
  clean: 4.2,
});

// How the same work would fill chapter five's record, whose shape stays as it is.
export function shipRecord(work) {
  const places = [[0, 1], [2, 3], [4]];
  const barnacles = Array.from({ length: 5 }, (_, row) =>
    Array(3).fill(work.barnacles[places.findIndex(rows => rows.includes(row))] ? 1 : 0));
  return { knots: Array(3).fill(work.net ? 1 : 0), barnacles, anchor: work.holes.filter(Boolean).length / 2 };
}

// ---- Finding the way ----
const crosses = (a, b, poly) => {
  // Does the straight walk from a to b cut through the shape?
  let enter = 0, leave = 1;
  const dx = b.x - a.x, dz = b.z - a.z;
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    area += ax * bz - bx * az;
  }
  const way = Math.sign(area) || 1;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const nx = (bz - az) * way, nz = -(bx - ax) * way; // out of the shape
    const from = (a.x - ax) * nx + (a.z - az) * nz, along = dx * nx + dz * nz;
    if (Math.abs(along) < 1e-12) { if (from > 0) return false; continue; }
    const t = -from / along;
    if (along < 0) enter = Math.max(enter, t); else leave = Math.min(leave, t);
    if (enter > leave) return false;
  }
  return leave - enter > 1e-6;
};
const grown = (poly, by) => {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * by, z + (z - cz) / d * by]; });
};
const wide = grown(footprint, WALK.radius * .6);
const bounds = footprint.reduce((b, [x, z]) => ({ w: Math.min(b.w, x), e: Math.max(b.e, x), n: Math.min(b.n, z), s: Math.max(b.s, z) }),
  { w: Infinity, e: -Infinity, n: Infinity, s: -Infinity });
// What a straight walk may not cut through: the boat, and the boxes that stand in the yard.
const boxes = Object.values(things).filter(t => t.w);
const blocks = [wide, ...boxes.map(t => box(t.x, t.z, t.w + WALK.radius * 1.8, t.d + WALK.radius * 1.8))];
const within = (p, poly) => crosses(p, { x: p.x + 1e-4, z: p.z }, poly);
const blocked = (a, b) => blocks.some(poly => crosses(a, b, poly));
// The turning points of a way round them: off each corner, where there is room to stand.
const corners = [
  [bounds.w - 1.7, bounds.n - 1.5], [bounds.e + 1.7, bounds.n - 1.5], [bounds.e + 1.7, bounds.s + 1.5], [bounds.w - 1.7, bounds.s + 1.5],
  ...boxes.flatMap(t => box(t.x, t.z, t.w + WALK.radius * 2 + .6, t.d + WALK.radius * 2 + .6)),
].map(([x, z]) => ({ x, z })).filter(p => p.x > YARD.west && p.x < YARD.east && p.z > YARD.north && p.z < YARD.south &&
  !blocks.some(poly => within(p, poly)));
// The next point to walk to on the shortest way round the boat, and how far it is in all.
export function wayTo(from, to) {
  if (!blocked(from, to)) return { x: to.x, z: to.z, distance: Math.hypot(to.x - from.x, to.z - from.z), direct: true };
  const nodes = [from, ...corners, to], last = nodes.length - 1;
  const cost = nodes.map(() => Infinity), first = nodes.map(() => -1), open = new Set(nodes.keys());
  cost[0] = 0;
  while (open.size) {
    let at = -1;
    for (const i of open) if (at < 0 || cost[i] < cost[at]) at = i;
    open.delete(at);
    if (at === last || cost[at] === Infinity) break;
    for (const i of open) {
      const total = cost[at] + Math.hypot(nodes[i].x - nodes[at].x, nodes[i].z - nodes[at].z);
      if (total >= cost[i] || blocked(nodes[at], nodes[i])) continue;
      cost[i] = total;
      first[i] = at === 0 ? i : first[at];
    }
  }
  const hop = nodes[first[last] > 0 ? first[last] : last];
  return { x: hop.x, z: hop.z, distance: cost[last] === Infinity ? Math.hypot(to.x - from.x, to.z - from.z) : cost[last], direct: false };
}

// A place on the other side of the boat shows no name and no button: the straight
// line to where one would stand for it runs through the hull.
export const inSight = (p, spot) => !crosses(p, spot.stand, footprint);

// The place the captain has come up to, by chapter three's rule of near and leaving.
// The places stand closer here than in the sea, so two things are added: what can be
// done now comes before what cannot, and a clearly nearer place takes over at once.
export function meet(previous, work, p) {
  const seen = openSpots(work).filter(spot => inSight(p, spot));
  const pick = list => {
    const kept = nearStep(previous, list, p), fresh = nearStep(null, list, p);
    return fresh && fresh.spot !== kept.spot && fresh.near && fresh.away < kept.away - .5 ? fresh : kept;
  };
  const able = pick(seen.filter(spot => offer(work, spot).ready));
  return able?.near ? able : pick(seen);
}

// What the strip says: the nearest thing that can be done now, by the way round the boat.
// It holds on to its place until another is clearly nearer.
export function guideFor(work, p, previous = null) {
  if (finished(work)) return null;
  const able = openSpots(work).filter(spot => offer(work, spot).ready);
  let best = null;
  for (const spot of able) {
    const way = wayTo(p, spot.stand), rank = way.distance - (spot === previous?.spot ? 2.5 : 0);
    if (!best || rank < best.rank) best = { spot, way, rank };
  }
  const { spot, way } = best, kind = spot.kind;
  const count = kind === "barnacles" ? [work.barnacles.filter(Boolean).length, 3]
    : kind === "net" ? null : [work.holes.filter(Boolean).length, 2];
  return { id: "harbor-" + kind, icon: "spot", line: words[kind].line, count, spot, way,
    left: [
      { name: words.left[0] + " " + work.holes.filter(Boolean).length + "/2", got: !holesLeft(work), now: kind === "pile" || kind === "hole" },
      { name: words.left[1] + " " + work.barnacles.filter(Boolean).length + "/3", got: work.barnacles.every(Boolean), now: kind === "barnacles" },
      { name: words.left[2], got: work.net, now: kind === "net" },
    ] };
}

// ---- Seeing the captain behind the boat ----
const northEdge = x => {
  // The hull's far side at this place along the boat, or nothing beyond its ends.
  let edge = null;
  for (let i = 0; i < footprint.length; i++) {
    const [ax, az] = footprint[i], [bx, bz] = footprint[(i + 1) % footprint.length];
    if ((x - ax) * (x - bx) > 0 || ax === bx) continue;
    const z = az + (bz - az) * (x - ax) / (bx - ax);
    if (edge === null || z < edge) edge = z;
  }
  return edge;
};
// 0: the boat is solid. 1: it is drawn thin, because the captain stands where it would
// hide them, or works at the propeller under its stern.
export function seeThrough(p, work) {
  const ends = smooth((p.x - bounds.w + 1.2) / 1.2) * smooth((bounds.e + .2 - p.x) / 1.4);
  const edge = northEdge(clamp(p.x, bounds.w + .01, bounds.e - .01)) ?? 0;
  const behind = smooth((edge + .9 - p.z) / 1.1) * (1 - smooth((edge - p.z - 3.4) / 1.3));
  const at = spots.at(-1).stand, stern = work.net ? 0 : 1 - smooth((Math.hypot(p.x - at.x, p.z - at.z) - 1.6) / 1.4);
  return Math.max(ends * behind, stern);
}
