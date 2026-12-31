// How the creatures of chapter four behave, how the corals let go of their eggs, and how the water carries them. Rules only: no
// page, no drawing. `captain` is { x, z, speed, heading }, as in yaeyama-habits.mjs, whose ring fills beside them. Nothing here
// has a time limit and nothing is lost: what goes wrong only makes the wait longer, and after two times it makes it shorter again.
import { GROUNDS, HEAP, PLACES4, STREAMS } from "./yaeyama4-sea.mjs?v=kid71";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const headTo = (dx, dz) => Math.atan2(dx, -dz); // 0 is north, like the captain's
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TAU = Math.PI * 2, round = a => (a % TAU + TAU) % TAU;

// ---- The sergeant majors: a school that goes by those who stand still ----
// They go round the west half of the pool one behind the other in a loose column, always the same way. Where someone stands quite
// still beside the children their round grows wider till it leads by the rim at his feet. A quick step sends them back for a moment.
export const SERGEANTS = Object.freeze({ count: 11, reach: 1.45, calm: .5, fast: 1.5, see: 2.8, shy: .9, come: 3.6, go: 7, near: .9, pass: 1.7, seconds: 1.1, pace: .95, flee: 1.9, long: 3.1,
  far: Object.freeze({ x: 1.95, z: 7.55, rx: .9, rz: 1.1 }), rim: Object.freeze({ x: 1.72, z: 7.95, rx: .92, rz: 1.5 }) });
const roundOf = school => { const t = ease(school.near), { far, rim } = SERGEANTS; return { x: mix(far.x, rim.x, t), z: mix(far.z, rim.z, t), rx: mix(far.rx, rim.rx, t), rz: mix(far.rz, rim.rz, t) }; };
// Where the one is that swims `lag` (an angle) behind the first and `off` beside its way.
function onRound({ x, z, rx, rz }, a, off = 0) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: x + (rx + off) * c, z: z + (rz + off) * s, heading: headTo(-rx * s, rz * c) };
}
// Fish number `i` of `n`: three abreast at most, no two at one place, each a little off the line.
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
export const sergeantAt = (school, i, n = SERGEANTS.count) => onRound(roundOf(school), school.a - SERGEANTS.long * (i + .9 * hash(i * 3.3)) / n, [.04, .44, -.36][i % 3] + .16 * (hash(i * 5.9) - .5));
const settled = school => Object.assign(school, onRound(roundOf(school), school.a - SERGEANTS.long / 2));
export const newSergeants = (a = 0) => settled({ a, near: 0, shy: 0, startled: 0 });
const withChildren = captain => apart(PLACES4.children, captain) < SERGEANTS.reach;
export const sergeantsComing = (school, captain) => !school.shy && withChildren(captain) && captain.speed < SERGEANTS.calm;
// The column is going by him now: its first, its middle or its last is at his feet.
export const sergeantsNear = (school, captain) => sergeantsComing(school, captain) && school.near > SERGEANTS.near && [0, 4, 8].some(i => apart(sergeantAt(school, i), captain) < SERGEANTS.pass);
export function stepSergeants(school, captain, dt) {
  if (captain.speed > SERGEANTS.fast && apart(school, captain) < SERGEANTS.see) { if (!school.shy) school.startled++; school.shy = SERGEANTS.shy * (school.startled > 2 ? .5 : 1); }
  else school.shy = Math.max(0, school.shy - dt);
  school.near = clamp(school.near + (sergeantsComing(school, captain) ? dt / (SERGEANTS.come * (school.startled > 2 ? .7 : 1)) : -dt / (school.shy ? .8 : SERGEANTS.go)), 0, 1);
  const { rx, rz } = roundOf(school);
  school.a = round(school.a + (school.shy ? SERGEANTS.flee : SERGEANTS.pace) * dt / Math.hypot(rx * Math.sin(school.a), rz * Math.cos(school.a)));
  return settled(school);
}

// ---- The yellow boxfish: goes slowly round the rocks in the pool, always the same way ----
// Followed, it only goes on a little quicker and stays ahead. Someone who is already there where it comes round next, and keeps
// still, is looked at. One who comes at it from the front makes it turn about.
export const BOX = Object.freeze({ rx: 1.42, rz: 1.24, pace: .6, flee: 1.25, scared: 1.1, see: 1.9, fast: 1, calm: .6, front: 1.5, near: 1.55, far: 2.1, seconds: 1.2, wait: .62, soon: 1.3, later: 3 });
export const onHeap = (a, out = 0) => ({ x: HEAP.x + Math.cos(a) * (BOX.rx + out), z: HEAP.z + Math.sin(a) * (BOX.rz + out) });
// The openings between the rocks where it can be waited for: west, south, east and north of them.
const OPENINGS = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
export const newBoxfish = (a = 1.2, way = 1) => ({ a, way, ...onHeap(a), heading: 0, mode: "round", pace: BOX.pace, shy: 0, turned: 0, startled: 0, next: 0 });
// How far round he is before it, the way it goes: 0 at its nose, up to a whole turn.
const before = (fish, p) => round((Math.atan2((p.z - HEAP.z) / BOX.rz, (p.x - HEAP.x) / BOX.rx) - fish.a) * fish.way);
export const boxExit = fish => onHeap(OPENINGS[fish.next], BOX.wait);
export const boxNear = (fish, captain) => fish.mode === "look" && captain.speed < BOX.calm && apart(fish, captain) < BOX.far;
export function stepBoxfish(fish, captain, dt) {
  const d = apart(fish, captain), way = before(fish, captain), front = way < BOX.front + .6 || way > TAU - .15, calm = captain.speed < BOX.calm;
  fish.shy = Math.max(0, fish.shy - dt);
  fish.turned = Math.max(0, fish.turned - dt);
  if (captain.speed > BOX.fast && d < BOX.see) {
    if (!fish.shy) fish.startled++;
    fish.shy = BOX.scared * (fish.startled > 2 ? .5 : 1);
    if (front && d < BOX.near && !fish.turned) { fish.way = -fish.way; fish.turned = 2.4; }
    fish.mode = "round";
  } else if (fish.mode === "look") { if (!calm || d > BOX.far) fish.mode = "round"; }
  else if (front && calm && d < BOX.near) fish.mode = "look";
  const want = fish.mode === "look" ? 0 : fish.shy ? BOX.flee : BOX.pace;
  fish.pace += (want - fish.pace) * blend(want ? 3 : 5, dt);
  fish.a = round(fish.a + fish.way * fish.pace * dt / Math.hypot(Math.sin(fish.a) * BOX.rx, Math.cos(fish.a) * BOX.rz));
  const at = onHeap(fish.a), to = fish.mode === "look" ? headTo(captain.x - at.x, captain.z - at.z) : headTo(-Math.sin(fish.a) * BOX.rx * fish.way, Math.cos(fish.a) * BOX.rz * fish.way);
  fish.heading += turnTo(fish.heading, to) * blend(4, dt);
  // The opening it comes to next, but for the one it is just passing. Where he waits already it stays the one, till the fish is by.
  // Once it was startled the one after that is meant, so that there is time to be there first.
  const left = OPENINGS.map(a => round((a - fish.a) * fish.way)), here = left[fish.next];
  const time = fish.startled ? BOX.later : BOX.soon;
  if (here > Math.PI + (fish.startled ? 1 : 0)) fish.next = left.reduce((best, far, i) => far > time && (best < 0 || far < left[best]) ? i : best, -1);
  return Object.assign(fish, at);
}

// ---- The parrotfish: they gather to spawn ----
// One after another they come down from the deep and go round over the sand. While nobody is in their circle there are more and
// more of them, and at last some shoot up together to the light; then they go round again and it comes again.
export const PARROTS = Object.freeze({ count: 26, least: .16, see: 7, far: .5, come: 8, part: 3.2, first: .9, rest: 3.4, rise: 3.4, from: .24, to: .78, room: .45, calm: 1.6, group: 7 });
export const newParrots = (gathered = PARROTS.least) => ({ gathered, wait: PARROTS.first, up: -1, rises: 0, blocked: false, t: 0 });
export const inTheWay = captain => apart(GROUNDS, captain) < GROUNDS.r + PARROTS.room || Math.abs(captain.x - GROUNDS.x) < 1.1 && captain.z < GROUNDS.z;
export function stepParrots(school, captain, dt) {
  const d = apart(GROUNDS, captain);
  school.t += dt;
  school.blocked = inTheWay(captain);
  if (school.up >= 0) { if ((school.up += dt / PARROTS.rise) >= 1) Object.assign(school, { up: -1, wait: PARROTS.rest, rises: school.rises + 1 }); return school; }
  if (school.blocked) { school.gathered = Math.max(PARROTS.least, school.gathered - dt / PARROTS.part); school.wait = PARROTS.first; return school; }
  school.gathered = Math.min(d < PARROTS.see ? 1 : Math.max(PARROTS.far, school.gathered), school.gathered + dt / PARROTS.come);
  if (school.gathered >= 1 && (school.wait -= dt) <= 0) school.up = 0;
  return school;
}
export const parrotsReady = (school, captain) => school.up > PARROTS.from && school.up < PARROTS.to && !school.blocked && captain.speed < PARROTS.calm && apart(GROUNDS, captain) < PARROTS.see;

// ---- The night of the full moon ----
// The lamp is covered by a hand laid on it. With only the moon left the eggs show at the tips of the corals; one bush lets go,
// then the ones beside it, and so on over the sea. Nothing is asked of him until it has been seen (`watch`).
export const SPAWN = Object.freeze({ cover: 1.15, open: 1.4, dark: 1.6, show: .7, first: 3.2, spread: 13, float: 11, watch: 25 });
export const newSpawn = () => ({ cover: 0, out: false, t: 0 });
// True once, when the lamp has gone dark.
export function coverLamp(night, held, dt) {
  if (night.out) return false;
  if (night.cover < 1) night.cover = clamp(night.cover + (held ? dt / SPAWN.cover : -dt / SPAWN.open), 0, 1);
  return night.out = night.cover >= 1;
}
export const tapLamp = night => { if (!night.out) night.cover = Math.min(1, night.cover + .4); };
export const stepSpawn = (night, dt) => { if (night.out) night.t += dt; return night; };
export const lampLight = night => night.out ? 0 : 1 - ease(night.cover);
// How clearly the eggs show at the tips, and how far those of a bush `away` (0 the first bush, 1 the farthest) have risen.
// How far the whole of it has come, 0 to 1: slowest in the middle, while the grains hang all over the sea.
export const risen = night => {
  const u = clamp((night.t - SPAWN.show - 1.5) / (SPAWN.watch - 3), 0, 1);
  return u + .52 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);
};
export const eggsShown = night => night.out ? ease((night.t - SPAWN.show) / 2.2) : 0;
export const lettingGo = away => SPAWN.first + SPAWN.spread * Math.pow(clamp(away, 0, 1), .8);
export const watched = night => night.t >= SPAWN.watch;

// ---- The band of eggs on the water ----
// The water runs along one of the streams, another every time. The band gathers where the last ended, waits a little, and goes. The
// foam on the water shows all the way it will take. Someone who is on that way before it and keeps still has it go by on both sides.
export const DRIFT = Object.freeze({ gather: 5.5, pace: .95, slow: .75, long: 3.4, wide: 1.05, calm: .6, ahead: .5, seconds: 1.5, help: 2, rounds: 3 });
// A stream as many small steps, bent smoothly through its points: { x, z, dx, dz, s }.
export function course({ points }) {
  const at = i => points[clamp(i, 0, points.length - 1)], list = [];
  let s = 0;
  for (let i = 0; i < points.length - 1; i++) for (let k = i ? 1 : 0; k <= 12; k++) {
    const t = k / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const curve = key => .5 * (2 * b[key] + (c[key] - a[key]) * t + (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t + (3 * b[key] - a[key] - 3 * c[key] + d[key]) * t ** 3) ;
    const p = { x: curve("x"), z: curve("z") }, last = list.at(-1);
    if (last) s += apart(p, last);
    list.push({ ...p, dx: 0, dz: 0, s });
  }
  list.forEach((p, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], l = apart(a, b) || 1; p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l; });
  return list;
}
const courses = STREAMS.map(course);
// Nearest place of a stream: how far along it (`s`) and how far beside it (`off`).
export function onStream(line, p) {
  let best = line[0], least = Infinity;
  for (const q of line) { const d = apart(p, q); if (d < least) { least = d; best = q; } }
  return { at: best, s: best.s, off: least };
}
export function along(line, s) {
  if (s <= 0) { const p = line[0]; return { x: p.x + p.dx * s, z: p.z + p.dz * s, dx: p.dx, dz: p.dz }; }
  let i = 1;
  while (i < line.length - 1 && line[i].s < s) i++;
  const a = line[i - 1], b = line[i], t = (s - a.s) / (b.s - a.s || 1); // beyond the end it goes straight on
  return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), dx: b.dx, dz: b.dz };
}
// The next stream from where the last ended; the same way is not taken twice running, and one that would come to him where he
// stands (`at`) is not taken: he is to look, and go. If all from there would, the band draws together at another place near him.
function pick(from, last, chance, at) {
  const all = STREAMS.map((s, i) => i).filter(i => STREAMS[i].from === from && i !== last);
  // Where it draws together does not count: from there it leaves him.
  const clear = i => i !== last && onStream(courses[i].filter(p => p.s > 1.6), at).off > DRIFT.wide + .3, near = i => apart(courses[i][0], at) < 9.5 && courses[i].some(p => p.s > 1.6 && apart(p, at) < 6);
  let open = at ? all.filter(clear) : all;
  if (!open.length) open = STREAMS.map((s, i) => i).filter(i => clear(i) && near(i));
  if (!open.length) open = all;
  return open[Math.min(open.length - 1, Math.floor(chance * open.length))];
}
const flowing = (stream, tries = 0) => ({ stream, line: courses[stream], long: courses[stream].at(-1).s, s: 0, t: 0, still: 0, mode: "gather", tries, met: false });
export const newDrift = (from = "front", chance = Math.random(), at = null) => flowing(pick(from, -1, chance, at));
// Where he is to be, for the mark, once he has missed it `help` times: some way before the head of the band.
export const driftHelp = drift => drift.tries < DRIFT.help ? null : along(drift.line, Math.min(drift.long - .3, Math.max(2.2, drift.s + 2.4)));
export function inDrift(drift, captain) {
  if (drift.mode !== "flow") return false;
  const { s, off } = onStream(drift.line, captain);
  return off < DRIFT.wide && s <= drift.s + .25 && s > drift.s - DRIFT.long;
}
// He was on its way before it came, and has kept still since.
export const driftNear = (drift, captain) => drift.waited && inDrift(drift, captain) && captain.speed < DRIFT.calm;
export function stepDrift(drift, captain, dt, chance = Math.random()) {
  drift.t += dt;
  const { s, off } = onStream(drift.line, captain), calm = captain.speed < DRIFT.calm;
  if (!calm || off >= DRIFT.wide) drift.waited = false;
  else if (s > drift.s + DRIFT.ahead && (drift.mode === "flow" || s > 1.2)) drift.waited = true;
  if (drift.mode === "gather") { if (drift.t > DRIFT.gather) { drift.mode = "flow"; drift.t = 0; } return null; }
  // While it goes by him it takes its time.
  drift.s += (driftNear(drift, captain) || drift.tries >= DRIFT.help ? DRIFT.slow : DRIFT.pace) * dt;
  if (drift.s < drift.long + DRIFT.long * .7) return null;
  nextStream(drift, chance, !drift.met, captain);
  return "past";
}
export function nextStream(drift, chance = Math.random(), missed = false, at = null) {
  const now = drift.stream;
  return Object.assign(drift, flowing(pick(STREAMS[now].to, now, chance, at), missed ? drift.tries + 1 : 0), { waited: false });
}
// Which way the water runs at a place: along the stream beside it.
export function flowAt(drift, x, z) { const { at } = onStream(drift.line, { x, z }); return { dx: at.dx, dz: at.dz }; }
