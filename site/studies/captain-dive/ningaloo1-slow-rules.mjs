// The slow boat over the lagoon as rules only: no page, no drawing. The thumb's push is the boat's speed. Quick, the boat breaks the face of the
// water and nothing under it can be seen; slow, the water settles and shows who is there. Nobody is ever touched: near someone the boat slows by
// itself, waits, and goes on when the way is free or when the child steers round. A resting hand is carried on by the current.
// x is east, z is south (north is -z), one unit about the captain's arm span; heading 0 is north, turning to the east.
export const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };
const toward = (rate, dt) => 1 - Math.exp(-rate * dt), { sin, cos, hypot, atan2, PI, abs, min, max } = Math;
const turnTo = (a, b) => atan2(sin(b - a), cos(b - a));

// The way from the shallows to the gap in the reef.
export const WAY = Object.freeze({ south: 3, end: -141, stop: -147, half: 10.8 });
const LANE = [[8, 0], [0, 0], [-12, -1.4], [-28, 1.9], [-44, -.5], [-60, 1.6], [-82, .3], [-100, -1.9], [-115, 1.3], [-130, -.7], [-141, 0], [-170, 0]];
export function laneAt(z) {
  const i = clamp(LANE.findIndex(([at]) => at < z), 1, LANE.length - 1), [a, x] = LANE[z <= -170 ? LANE.length - 2 : i - 1], [b, y] = LANE[z <= -170 ? LANE.length - 1 : i];
  return mix(x, y, smooth((z - a) / (b - a)));
}
// `calm`: up to this speed the water lies still; from `broken` on nothing is to be seen through it.
export const BOAT = Object.freeze({ slow: 1.15, fast: 4.5, calm: 1.75, broken: 3.5, gather: 1.5, halt: 2.3, turn: 1.9, long: 1.5, wide: 1.05, drift: .5, carry: 1.35 });
// How near somebody may be: the boat's side to their middle; how far they are seen; how long they must be seen.
export const KEEP = Object.freeze({ turtle: 1.35, manta: 3.4, dugong: 3 });
export const SEE = Object.freeze({ turtle: 8.5, manta: 10.4, dugong: 10, long: .8, clear: .55 });
export const KINDS = Object.freeze(["turtle", "manta", "dugong"]);

// ---- What stands and lives there ----
// Great coral heads that come up close to the surface: beside the lane, now on one side and now on the other.
export const HEADS = Object.freeze([[-9, -1, 4.9, 1.5], [-24, 1, 4.7, 1.9], [-33, -1, 4.6, 1.7], [-52, -1, 4.8, 2], [-60, 1, 5.2, 1.6], [-79, 1, 4.8, 2.1], [-100, 1, 4.7, 1.8], [-104, -1, 4.8, 1.7], [-121, -1, 4.6, 2], [-133, 1, 4.8, 1.9]]
  .map(([z, side, off, r], i) => Object.freeze({ x: laneAt(z) + side * off, z, r, i })));
// Beds of sea grass: [x, z, half width, half length].
export const BEDS = Object.freeze([[-7, -84, 4.6, 14], [6.6, -44, 2.7, 6.5], [-5.6, -18, 2.6, 5], [4.2, -112, 2.8, 6]].map(Object.freeze));
export const grassAt = (x, z) => BEDS.reduce((most, [bx, bz, rx, rz]) => max(most, smooth((1 - hypot((x - bx) / rx, (z - bz) / rz) + .16 * sin(x * 1.3 + z * .7) + .1 * sin(z * 1.9 - x)) * 2.6)), 0);
export function bottom(x, z) {
  // The reef keeps the lagoon shallow to its very edge; only in the gap the ground falls away sooner.
  const bars = .32 * sin(x * .21 + z * .09 + 1) + .22 * sin(z * .17 - x * .13), beside = smooth((abs(x + .5 * sin(z * .6)) - 2.6 * smooth((WAY.end + 7 - z) / 13)) / 3), out = mix(smooth((WAY.end + 5 - z) / 13), smooth((WAY.end - 6.5 + .8 * sin(x * .9) - z) / 5), beside);
  return -2.25 + bars * .8 + .5 * beside * smooth((WAY.end + 7 - z) / 6) - 7.5 * out - .35 * smooth((abs(x) - 5) / 6) * sin(z * .11);
}
const life = () => [
  { id: "turtle1", kind: "turtle", x: laneAt(-7) + 2.4, z: -7.2, clock: 5.2, turn: 1 },
  { id: "turtle2", kind: "turtle", x: laneAt(-42) + .2, z: -42, clock: 1, turn: -1 },
  { id: "manta1", kind: "manta", cx: laneAt(-68) - .1, cz: -68, rx: 5.6, rz: 3.2, clock: 2.2 },
  { id: "dugong", kind: "dugong", x: -5.1, z: -81, clock: 0 },
  { id: "turtle3", kind: "turtle", x: laneAt(-111) - .5, z: -111, clock: 3.4, turn: 1 },
  { id: "manta2", kind: "manta", cx: laneAt(-127) + .4, cz: -127, rx: 5.6, rz: 2.8, tilt: .6, clock: 7 },
].map(a => ({ y: -2, heading: 0, off: { x: 0, z: 0 }, eyed: 0, seen: false, waited: 0, leave: 0, up: 0, ...a, home: { x: a.x ?? a.cx, z: a.z ?? a.cz } }));

export const newSlow = () => ({ x: laneAt(0), z: 0, heading: 0, speed: 0, stir: 0, idle: 0, time: 0, life: life(), seen: [], waits: 0, waiting: null, mode: "sail", t: 0, quiet: 0, far: 0, hold: null, rings: [] });

// ---- The animals' own ways ----
// A turtle rests on the ground, swims up, breathes at the surface and goes down again, always round the same place.
export const BREATH = Object.freeze({ rest: 5, up: 3, air: 2.6, down: 3.2 });
const ROUND = BREATH.rest + BREATH.up + BREATH.air + BREATH.down;
function stepTurtle(a, dt, events) {
  const before = a.clock % ROUND;
  a.clock += dt;
  const t = a.clock % ROUND, floor = bottom(a.x, a.z) + .12, { rest, up, air } = BREATH;
  let high = 0, pace = 0;
  if (t < rest) a.mode = "rest";
  else if (t < rest + up) { a.mode = "up"; high = smooth((t - rest) / up); pace = .95; }
  else if (t < rest + up + air) { a.mode = "air"; high = 1; pace = .32; }
  else { a.mode = "down"; high = 1 - smooth((t - rest - up - air) / BREATH.down); pace = .95; }
  if (before < rest + up && t >= rest + up) events.push({ name: "breath", x: a.x, z: a.z, id: a.id });
  // Leaving the boat's way it swims on instead of resting.
  if (a.leave > 0) { a.leave -= dt; pace = max(pace, 1.25); if (a.mode === "rest") { high = max(high, .3); a.mode = "swim"; } }
  a.swim = (a.swim ?? 0) + ((pace > .3 ? 1 : 0) - (a.swim ?? 0)) * toward(2.4, dt);
  a.up += (high - a.up) * toward(5, dt);
  const back = atan2(a.home.x - a.x, -(a.home.z - a.z)), far = hypot(a.home.x - a.x, a.home.z - a.z);
  const want = a.leave > 0 ? a.flee : far > 2.1 ? back : a.heading + a.turn * .8;
  a.heading += clamp(turnTo(a.heading, want), -1.1 * dt, 1.1 * dt);
  a.x += sin(a.heading) * pace * dt;
  a.z -= cos(a.heading) * pace * dt;
  a.y = mix(floor, -.3, a.up);
}
// A manta goes round and round over its part of the reef, a little under the surface.
function stepManta(a, dt) {
  const r = (a.rx + a.rz) / 2;
  a.clock += dt * (a.leave > 0 ? 1.5 : 1);
  a.leave = max(0, a.leave - dt);
  // `tilt`: how far the long way of its round is turned to the south-east, so that its wings pass between the coral heads.
  const w = a.clock * 1.6 / r, x = a.rx * cos(w), z = a.rz * sin(w), vx = -a.rx * sin(w), vz = a.rz * cos(w), c = cos(a.tilt ?? 0), n = sin(a.tilt ?? 0), nx = vx * c - vz * n, nz = vx * n + vz * c;
  a.x = a.cx + x * c - z * n; a.z = a.cz + x * n + z * c;
  a.heading = atan2(nx, -nz);
  a.y = -1.15 + .18 * sin(a.clock * .4);
}
// The dugong eats its way along the bed and leaves a bare line behind; when the boat comes near it moves off to the west.
function stepDugong(a, dt) {
  a.clock += dt;
  a.graze = a.leave > 0 ? 0 : 1;
  const pace = a.leave > 0 ? 1.3 : .2, want = a.leave > 0 ? -1.2 : a.x < -5.7 ? .9 : .35 * sin(a.clock * .13);
  a.leave = max(0, a.leave - dt);
  a.heading += clamp(turnTo(a.heading, want), -.7 * dt, .7 * dt);
  a.x = clamp(a.x + sin(a.heading) * pace * dt, -15.5, -4.9);
  a.z = clamp(a.z - cos(a.heading) * pace * dt, -96, -72);
  a.y = bottom(a.x, a.z) + .8 + (a.leave > 0 ? .4 : 0) * smooth(a.leave);
}

// The view looks down aslant: what is under water shows this much farther south for each unit of depth. "Over somebody" is meant as it is seen.
export const SLANT = 13 / 13.6;
export const seenZ = a => a.z - (a.y ?? -1) * SLANT;
// The free water between the boat's side and somebody, and where along the hull it is narrowest.
export function gapTo(s, a, keep = KEEP[a.kind]) {
  let best = null;
  for (const at of [-BOAT.long, 0, BOAT.long]) {
    const hx = s.x + sin(s.heading) * at, hz = s.z - cos(s.heading) * at, dx = a.x - hx, dz = seenZ(a) - hz, d = hypot(dx, dz) || 1e-6, gap = d - BOAT.wide - keep;
    if (!best || gap < best.gap) best = { gap, nx: dx / d, nz: dz / d };
  }
  return best;
}
/** One step. `push`: { x, z } from -1 to 1, z south. `view`: { x, z } half the width and depth of what the screen shows, `ahead` how far north of the boat its middle is.
 *  Gives back what happened: { name: "breath" | "wait" | "seen" | "end" | "plane" | "radio", ... }. */
export function stepSlow(s, push, dt, view = { x: 6, z: 14, ahead: 4 }) {
  const events = [];
  s.time += dt;
  for (const a of s.life) a.kind === "turtle" ? stepTurtle(a, dt, events) : a.kind === "manta" ? stepManta(a, dt) : stepDugong(a, dt);
  const strength = min(1, hypot(push.x, push.z)), steers = strength > .14;
  s.idle = steers ? 0 : s.idle + dt;
  let wish, way;
  if (s.mode !== "sail") { way = atan2(-s.x * .5, 6); wish = s.z > WAY.stop ? min(1.4, .3 + (s.z - WAY.stop) * .5) : 0; }
  else if (steers) { wish = mix(BOAT.slow, BOAT.fast, ((strength - .14) / .86) ** 1.35); way = atan2(push.x, -push.z); }
  // Let go: it runs on a little, and then the current takes it along the lane.
  else { wish = s.idle < 2.5 ? 0 : mix(BOAT.drift, BOAT.carry, smooth((s.idle - 5) / 5)); const z = s.z - 5; way = s.idle < 2.5 ? s.heading : atan2(laneAt(z) - s.x, 5); }
  // ---- Somebody near: slower, and still when they are close ahead ----
  let free = 1, who = null, near = null;
  for (const a of s.life) {
    const g = gapTo(s, a), ahead = sin(way) * g.nx - cos(way) * g.nz;
    if (g.gap < 2.6 && (!near || g.gap < near.gap)) near = { a, gap: g.gap };
    if (ahead < .12 || s.mode !== "sail") continue;
    const f = smooth((g.gap - .12) / 1.9);
    if (f < free) { free = f; who = a; }
  }
  s.hold = near;
  const allowed = wish * mix(1, free, .999), waits = !!who && free < .16 && wish > .3;
  if (waits && s.waiting !== who.id) { if (!who.waited) { s.waits++; events.push({ name: "wait", kind: who.kind, id: who.id }); } s.waiting = who.id; }
  if (!waits && free > .45) s.waiting = null;
  if (waits) {
    who.waited += dt;
    // Nobody keeps the boat for long: after a while they swim on, away from it.
    if (who.waited > 3.4 && who.leave <= 0) { who.leave = 4.5; who.flee = atan2(who.x - s.x, -(who.z - s.z)) + (who.turn ?? 1) * .5; }
  } else for (const a of s.life) if (a.waited > 0) a.waited = max(0, a.waited - dt * .3);
  // The dugong is shy and does not wait to be reached.
  for (const a of s.life) if (a.kind === "dugong" && gapTo(s, a).gap < .8) a.leave = max(a.leave, 1.6);

  s.speed += (allowed - s.speed) * toward(allowed > s.speed ? BOAT.gather : free < .5 ? 5 : BOAT.halt, dt);
  if (steers || s.mode !== "sail" || s.idle > 2.5) s.heading += clamp(turnTo(s.heading, way) * 3, -BOAT.turn, BOAT.turn) * dt * mix(.55, 1, min(1, s.speed / 1.5));
  s.heading = turnTo(0, s.heading);
  // Turning about costs way, so that it swings round instead of running on.
  const along = s.speed * mix(.35, 1, smooth((cos(turnTo(s.heading, way)) + .3) / 1.1));
  s.x += sin(s.heading) * along * dt;
  s.z -= cos(s.heading) * along * dt;
  s.far += along * dt;
  // ---- Heads, sides and people under water: the boat glides past, it never touches ----
  const give = (nx, nz, gap, room) => { if (gap < room) { const k = min(room - gap, 2.4 * dt + max(0, -gap)); s.x -= nx * k; s.z -= nz * k; } };
  const pass = () => { for (const h of HEADS) if (abs(h.z - s.z) < 9) { const g = gapTo(s, h, h.r); give(g.nx, g.nz, g.gap, .3); } };
  pass();
  pass();
  if (s.mode === "sail") {
    s.x = clamp(s.x, -WAY.half, WAY.half);
    s.z = min(s.z, WAY.south);
    for (const a of s.life) {
      const g = gapTo(s, a);
      // It is they who swim round the boat when they come toward it.
      if (g.gap < .1) { const k = min(.1 - g.gap, 5 * dt); if (a.kind === "manta") { a.cx += g.nx * k; a.cz += g.nz * k; } a.x += g.nx * k; a.z += g.nz * k; }
      else if (a.kind === "manta") { const k = toward(.12, dt); a.cx += (a.home.x - a.cx) * k; a.cz += (a.home.z - a.cz) * k; }
    }
  }
  // ---- The face of the water follows the boat ----
  const rough = smooth((s.speed - BOAT.calm) / (BOAT.broken - BOAT.calm));
  s.stir += (rough - s.stir) * toward(rough > s.stir ? 2.6 : 1.15, dt);
  const clear = 1 - s.stir;
  s.quiet += dt;
  for (const a of s.life) {
    const shown = clear > SEE.clear && abs(a.x - s.x * (view.share ?? 1)) < view.x - .6 && abs(a.z + view.ahead - s.z) < view.z - 1.5 && hypot(a.x - s.x, a.z - s.z) < SEE[a.kind];
    a.eyed = shown ? a.eyed + dt : max(0, a.eyed - dt * .5);
    if (!a.seen && a.eyed > SEE.long) {
      a.seen = true;
      s.quiet = 0;
      const first = !s.seen.includes(a.kind);
      if (first) s.seen.push(a.kind);
      events.push({ name: "seen", kind: a.kind, id: a.id, first });
    }
  }
  // ---- The end of the lagoon ----
  if (s.mode === "sail" && s.z < WAY.end) { s.mode = "end"; s.t = 0; events.push({ name: "end" }); }
  else if (s.mode === "end") {
    const was = s.t;
    s.t += dt;
    for (const [at, name] of [[2.2, "plane"], [6.4, "radio"]]) if (was < at && s.t >= at) events.push({ name });
  }
  return events;
}
// Help: what is asked, then how it is done, for someone who has seen nobody for a while. Seconds since somebody new was seen.
export const HELP = Object.freeze({ ask: 16, how: 30 });
export const helpAt = s => s.mode !== "sail" || s.seen.length === KINDS.length ? 0 : s.quiet > HELP.how ? 2 : s.quiet > HELP.ask ? 1 : 0;
/** True while a quick boat runs over the dugong's bed of sea grass and nobody has been seen there: the place to wonder about, once, while slowing still shows it. */
export const GRASS = Object.freeze({ from: BEDS[0][1] + BEDS[0][3] + 4, to: BEDS[0][1] - 6 });
export const overGrass = s => s.mode === "sail" && !s.waiting && s.stir > .5 && s.z < GRASS.from && s.z > GRASS.to && !s.seen.includes("dugong");
