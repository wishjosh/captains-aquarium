// The room of light: a day of the jellyfish lake told with dots of light. The dots keep the rules of the lake's own flock: they go to the sun,
// stop before the shade, keep a little room about each, and find the sun again after a stir. Here the sun is in the hand: it goes round the
// room, and once round is a day. Nothing is counted, nothing is won, and the record is only read. No page, no drawing.
// The room is a round, X to the right and Y up, R from its middle to its rim. The sun rises at the right, stands highest at the top.
import { newFlock, stepFlock, phaseOf } from "./palau-flock-rules.mjs?v=kid73";
import { newWater, strike, stepWater } from "./palau-ripple-rules.mjs?v=kid73";
import { beforeShade } from "./palau-lake.mjs?v=kid73";
import { ease } from "./yaeyama-sea.mjs?v=kid73";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const TAU = 2 * Math.PI;

export const ROOM = Object.freeze({
  r: 6.2, count: 420,
  lake: Object.freeze({ x: 1.8, z: 3 }), // the widest round place of the lake: the flock of the room is laid there
  pace: 3.1,             // the lights go this much faster than jellyfish do
  size: .56,             // and need this much of their room
  shade: .64, noon: .24, // where the shade lies on the side of the sun, and about where they turn when it stands highest
  fast: 2.6, whirling: 2.1, whirl: 2.5, // how fast a turn of the sun must be to take them along, from there to a whole whirl, and how fast that goes round
  most: 7, coast: .85,   // the sun is never faster, and rolls on this long after the hand
  quiet: 1.6, alone: 16, day: 80, // seconds until they begin to breathe together, until the sun goes on by itself, and how long its day then is
});
const START = -.42;      // it opens just before sunrise

// The time of day where the sun stands: `a` in radians, 0 at the right, a quarter further at the top.
export const TIMES = Object.freeze(["morning", "noon", "afternoon", "night"]);
export function timeAt(a) {
  const up = Math.sin(a);
  return up < -.2 ? "night" : up > .86 ? "noon" : Math.cos(a) > 0 ? "morning" : "afternoon";
}
// How much of each of the four times is in the light there.
export function lightAt(a, out = [0, 0, 0, 0]) {
  const up = Math.sin(a), night = ease(.02, -.42, up), noon = ease(.6, .97, up), low = (1 - night) * (1 - noon);
  out[0] = Math.cos(a) > 0 ? low : 0;
  out[1] = noon;
  out[2] = Math.cos(a) > 0 ? 0 : low;
  out[3] = night;
  return out;
}
const shadeFor = a => ROOM.r * mix(ROOM.shade, ROOM.noon, ease(.62, .98, Math.sin(a)));

export function newRoom({ count = ROOM.count, reduced = false, at = reduced ? .3 : START } = {}) {
  const edge = shadeFor(at), time = { id: "afternoon", sun: 1, shade: ROOM.lake.z + edge, start: { z: 0 } }, flock = newFlock(time, count, 0), list = () => new Float32Array(count);
  const room = { flock, time, edge, reduced, water: newWater(), sun: { at, goal: at, spin: 0, held: false }, whirl: 0, way: 1, night: 0, rest: 0, still: 0, idle: 0, clock: 0,
    light: lightAt(at), x: list(), y: list(), vx: list(), vy: list(), glow: list(), out: list(), wide: list(), home: new Float32Array(count * 3), roams: new Uint8Array(count),
    calm: { time, z: flock.z, lost: flock.lost, beat: 0 } };
  // The same throws every time, like the flock's own.
  let s = 97;
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996, r = ROOM.r * .95 * Math.sqrt((i + .5) / count);
    flock.size[i] *= ROOM.size;
    room.x[i] = r * Math.cos(a);
    room.y[i] = r * Math.sin(a);
    room.wide[i] = r;               // how far from the middle it keeps in a whirl
    room.roams[i] = dice() < .62;   // by night these leave the round and float about the room
    room.home.set([dice() * 2 - 1, dice() * 2 - 1, dice()], i * 3);
  }
  room.night = room.light[3];
  lay(room);
  return room;
}
// From the round into the flock's own water, where the sun is always the same way.
function lay({ flock, sun, x, y }) {
  const c = Math.cos(sun.at), s = Math.sin(sun.at);
  for (let i = 0; i < flock.count; i++) {
    flock.z[i] = ROOM.lake.z + x[i] * c + y[i] * s;
    flock.x[i] = ROOM.lake.x - x[i] * s + y[i] * c;
  }
}
const into = (room, x, y) => {
  const c = Math.cos(room.sun.at), s = Math.sin(room.sun.at);
  return { z: ROOM.lake.z + x * c + y * s, x: ROOM.lake.x - x * s + y * c };
};
// A turn of the sun turns that water the other way about, and all that is in it.
function turn(xs, zs, i, c, s, mx = 0, mz = 0) {
  const x = xs[i] - mx, z = zs[i] - mz;
  zs[i] = mz + z * c + x * s;
  xs[i] = mx - z * s + x * c;
}

// ---- What the hand does ----
export function hold(room, a) {
  const { sun } = room;
  if (!sun.held) sun.goal = sun.at;
  sun.held = true;
  sun.goal += Math.atan2(Math.sin(a - sun.goal), Math.cos(a - sun.goal)); // the shorter way round
  room.idle = 0;
}
export function letGo(room) {
  room.sun.held = false;
  if (room.reduced) room.sun.spin = 0;
}
// A finger among the lights makes a ring: small in quiet water, greater when one follows upon another.
export function touch(room, x, y, push = 1) {
  const at = into(room, x, y);
  room.idle = 0;
  return strike(room.water, at.x, at.z, push);
}

// ---- One step ----
const NOBODY = Object.freeze({ x: 999, z: 999 }), aim = [0, 0, 0, 0];
// `finger`: { x, y } of a finger that lies among the lights; they make room for it.
export function stepRoom(room, dt, { finger } = {}) {
  const { flock, sun, water, time, reduced } = room, { r, lake } = ROOM;
  if (!(dt > 0)) return room;
  room.clock += dt;
  const was = sun.at;
  if (sun.held) {
    const left = sun.goal - sun.at, by = clamp(left * blend(16, dt), -ROOM.most * dt, ROOM.most * dt);
    sun.at += by;
    sun.spin += (by / dt - sun.spin) * blend(12, dt);
  } else {
    // Left alone for a while, the day goes on by itself.
    room.idle += dt;
    const own = room.idle > ROOM.alone && !reduced ? TAU / ROOM.day : 0;
    sun.spin = own + (sun.spin - own) * Math.exp(-dt / ROOM.coast);
    if (!own && Math.abs(sun.spin) < .004) sun.spin = 0;
    sun.at += sun.spin * dt;
  }
  const by = sun.at - was, fast = Math.abs(sun.spin);
  // Turned fast, the sun takes them all along.
  const want = reduced ? 0 : clamp((fast - ROOM.fast) / ROOM.whirling, 0, 1);
  if (want > .05) room.way = Math.sign(sun.spin);
  room.whirl += (want - room.whirl) * blend(want > room.whirl ? 3 : .7, dt);
  if (room.whirl < .003) room.whirl = 0;
  // The light follows slowly: even a day a second does not flicker.
  lightAt(sun.at, aim);
  for (let i = 0; i < 4; i++) room.light[i] += (aim[i] - room.light[i]) * blend(reduced ? 1.2 : 1.9, dt);
  room.night += (aim[3] * (1 - room.whirl) - room.night) * blend(1.1, dt);
  room.edge += (shadeFor(sun.at) - room.edge) * blend(2.4, dt);
  // When the sun stands highest no wood throws its shade: the line where they stop is far off then, and they turn about in the middle.
  const noon = ease(.62, .98, Math.sin(sun.at)) * (1 - room.night) * (1 - room.whirl);
  time.shade = lake.z + room.edge + 3 * noon;
  // Left in peace they come to breathe together.
  const stirred = fast > .3 || room.whirl > .05 || water.level > .15;
  room.still = stirred ? 0 : room.still + dt;
  room.rest += ((room.still > ROOM.quiet ? 1 : 0) - room.rest) * blend(stirred ? 4 : .8, dt);
  room.calm.beat += dt / 3.6;

  const c = Math.cos(by), s = Math.sin(by), spin = room.way * room.whirl * ROOM.whirl * dt;
  for (const w of water.waves) {
    const x = w.x - lake.x, z = w.z - lake.z;
    w.z = lake.z + z * c + x * s;
    w.x = lake.x - z * s + x * c;
  }
  for (let i = 0; i < flock.count; i++) {
    turn(flock.x, flock.z, i, c, s, lake.x, lake.z);
    turn(flock.throwX, flock.throwZ, i, c, s);
  }
  stepWater(water, dt * 1.6, !!finger);
  const him = finger ? into(room, finger.x, finger.y) : NOBODY;
  stepFlock(flock, dt * ROOM.pace, { water, him, about: lake.z, hush: Math.max(room.whirl, room.night, .92 * noon) });

  const heap = blend((.16 + .5 * noon) * (1 - room.whirl), dt);
  const sunC = Math.cos(sun.at), sunS = Math.sin(sun.at), spread = room.night * blend(.9, dt);
  for (let i = 0; i < flock.count; i++) {
    let u = flock.x[i] - lake.x, w = flock.z[i] - lake.z, far = Math.hypot(u, w) || 1e-3;
    // They keep to the middle of the shore they have come to, and lie in a heap there rather than in a row.
    if (heap && w > -1) u -= u * heap;
    if (noon > .02) {
      // When the sun stands highest they turn about: a round cloud that goes slowly round itself.
      const mid = room.edge - 1, out = Math.hypot(u, w - mid) || 1e-3, k = noon * dt * (reduced ? .12 : .42), kc = Math.cos(k), ks = Math.sin(k), pull = out > 2.4 ? 1 - noon * blend(1.5, dt) * (1 - 2.4 / out) : 1, v = (w - mid) * pull, q = u * pull;
      w = mid + v * kc - q * ks;
      u = v * ks + q * kc;
    }
    if (spin) {
      // Nearer the middle they go round faster, so that arms form as in stirred honey.
      const k = spin * (1.35 - .6 * far / r), kc = Math.cos(k), ks = Math.sin(k), fit = 1 + (room.wide[i] / far - 1) * room.whirl * blend(1.5, dt);
      [w, u] = [(w * kc - u * ks) * fit, (w * ks + u * kc) * fit];
    }
    if (spread) {
      // By night each goes back to a place of its own, all over the round.
      const a = i * 2.39996 + .16 * Math.sin(room.clock * .21 + i), hx = room.wide[i] * Math.cos(a), hy = room.wide[i] * Math.sin(a);
      w += (hx * sunC + hy * sunS - w) * spread;
      u += (-hx * sunS + hy * sunC - u) * spread;
    }
    far = Math.hypot(u, w);
    const most = r - .12 - flock.size[i] * .3;
    if (far > most) { u *= most / far; w *= most / far; }
    flock.x[i] = lake.x + u;
    flock.z[i] = lake.z + w;
    const x = w * sunC - u * sunS, y = w * sunS + u * sunC, k = blend(9, dt);
    room.vx[i] += ((x - room.x[i]) / dt - room.vx[i]) * k;
    room.vy[i] += ((y - room.y[i]) / dt - room.vy[i]) * k;
    room.x[i] = x;
    room.y[i] = y;
    // One after another they leave the round when it is night, and come back when it is not.
    const late = .55 * (i * .618 % 1);
    room.out[i] = room.roams[i] ? ease(late, late + .45, room.night) : 0;
    const p = phaseOf(room.calm, i), beat = p - Math.floor(p), breath = beat < .4 ? beat / .4 : 1 - (beat - .4) / .6;
    const lit = .5 + room.rest * (.42 * breath * breath - .1) + Math.min(.6, flock.blow[i] * 1.6) + (flock.age[i] >= 0 ? .5 * (1 - flock.spun[i]) : 0) + .22 * room.whirl;
    room.glow[i] += (lit - room.glow[i]) * blend(reduced ? 3 : 8, dt);
  }
  return room;
}
// How many of the lights lie close before the shade, 0 to 1.
export function gathered({ flock, time }) {
  let n = 0;
  for (let i = 0; i < flock.count; i++) if (beforeShade(time, flock.x[i], flock.z[i]) < 3.4) n++;
  return n / flock.count;
}
