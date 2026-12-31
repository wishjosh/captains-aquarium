// The golden jellyfish as one flock: each goes to the sun, stops before the shade, keeps a little room about it, and is turned over by
// a great ring. Nothing here is hurt and nothing is lost: whoever is turned over finds the sun again. No page, no drawing.
import { JELLY, DAY } from "./palau-values.mjs?v=kid73";
import { middle, halfWidth, beforeShade, shadeAt, dappled, LAKE } from "./palau-lake.mjs?v=kid73";
import { strengthAt, passes } from "./palau-ripple-rules.mjs?v=kid73";
import { RIPPLE } from "./palau-values.mjs?v=kid73";
import { ease } from "./yaeyama-sea.mjs?v=kid73";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// The same throws every time a flock is made, so that a scene can be looked at again.
const thrower = start => () => {
  start = start + 0x6d2b79f5 | 0;
  let t = Math.imul(start ^ start >>> 15, 1 | start);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
// The stretch of the flock that is kept about the picture, end to end: more than the screen shows.
export const STRETCH = 32;
// Before the shade there is a band where they gather, and the shade of a tree on the water makes them a little slower.
const GATHER = Object.freeze({ morning: 4, afternoon: 9 }), SLOWER = .3;
const CELL = 1.1;

// Everything is a list by number: `age` is how long ago one was turned over (-1: it swims), `spun` how far round it has gone,
// `sink` how far one has given way under him, `lost` how much it is out of step with the others' beat.
export function newFlock(time, count = DAY[time.id].count, amid) {
  const list = () => new Float32Array(count), sun = time.sun, morning = time.id === "morning";
  const f = { time, count, x: list(), y: list(), z: list(), size: list(), heading: list(), age: list().fill(-1),
    spun: list(), blow: list(), throwX: list(), throwZ: list(), sink: list(), lost: list(), pace: list(), way: list(), front: amid === undefined ? time.start.z + sun * (morning ? 2 + STRETCH : 5 + STRETCH) : amid + sun * STRETCH / 2, next: new Int32Array(count), toppled: 0, topples: 0, beat: 0, throw: thrower(morning ? 11 : 29) };
  for (let i = 0; i < count; i++) {
    const u = (i + .5) / count, some = f.throw() - .5;
    // In the morning they are strung out with wide gaps. In the afternoon there are only a few about the pier, then more and more.
    if (amid !== undefined) f.z[i] = amid + STRETCH * (u - .5) + some; // in the middle of it, for pictures
    else f.z[i] = time.start.z + sun * (morning ? 2 + STRETCH * u + 2 * some : 5 + STRETCH * u ** .72 + some);
    if ((time.shade - f.z[i]) * sun < 1) f.z[i] = time.shade - sun * (1 + (GATHER[time.id] - 1) * f.throw());
    f.size[i] = mix(JELLY.size[0], JELLY.size[1], f.throw() ** 1.35);
    settle(f, i);
    f.y[i] = -(.5 + f.size[i] * .35 + 1.6 * f.throw() ** 1.6);
    f.heading[i] = sun < 0 ? 0 : Math.PI;
    f.lost[i] = .16 * (f.throw() - .5);
    f.pace[i] = mix(.8, 1.2, f.throw());
    f.way[i] = f.throw() * 6.28;
  }
  return f;
}
// Somewhere across the lake at its own z.
function settle(f, i) {
  const w = Math.max(.4, halfWidth(f.z[i]) - .55);
  f.x[i] = middle(f.z[i]) + (2 * f.throw() - 1) * w;
}

// Who is in which square of the lake: the first of each square, and after each one the next.
const ACROSS = 20, ALONG = 2 * Math.ceil(LAKE.west / CELL) + 4, first = new Int32Array(ACROSS * ALONG);
const column = x => clamp(Math.floor(x / CELL) + ACROSS / 2, 1, ACROSS - 2), row = z => clamp(Math.floor(z / CELL) + ALONG / 2, 1, ALONG - 2);
// `him`: { x, z }. `about`: the middle of the picture along the lake, `reach`: how far the picture goes from there. `hush`: 0 the flock goes on, 1 it has come to rest.
export function stepFlock(f, dt, { water, him, about = him.z, reach = 13.6, hush = 0 }) {
  const { time, count } = f, sun = time.sun, speed = DAY[time.id].speed * (1 - .94 * hush), home = sun < 0 ? 0 : Math.PI;
  f.toppled = 0;
  f.beat += dt / JELLY.beat;
  first.fill(-1);
  for (let i = 0; i < count; i++) {
    const c = row(f.z[i]) * ACROSS + column(f.x[i]);
    f.next[i] = first[c];
    first[c] = i;
  }
  for (let i = 0; i < count; i++) {
    let x = f.x[i], z = f.z[i];
    const size = f.size[i], dx = x - him.x, dz = z - him.z, far = Math.hypot(dx, dz) || 1e-3, deep = -f.y[i];
    // The rings that ran over it just now.
    for (const w of water.waves) {
      const wx = x - w.x, wz = z - w.z, out = Math.hypot(wx, wz) || 1e-3;
      if (!passes(w, out)) continue;
      const strong = strengthAt(w, out, deep);
      if (strong < RIPPLE.topple) { f.blow[i] = Math.max(f.blow[i], strong * .5); continue; }
      const again = f.age[i] >= 0 && f.age[i] < JELLY.toppled * .55;
      f.throwX[i] = wx / out * JELLY.shove * strong;
      f.throwZ[i] = wz / out * JELLY.shove * strong;
      if (again) continue;
      f.age[i] = 0;
      f.spun[i] = 0;
      f.heading[i] = Math.atan2(wx, -wz);
      f.lost[i] = .8 * (f.throw() - .5);
      f.toppled++;
    }
    f.blow[i] *= Math.exp(-2.6 * dt);
    const fade = Math.exp(-2.1 * dt);
    x += f.throwX[i] * dt;
    z += f.throwZ[i] * dt;
    f.throwX[i] *= fade;
    f.throwZ[i] *= fade;
    let going = 1;
    if (f.age[i] >= 0) {
      f.age[i] += dt;
      f.spun[i] = ease(0, 1, f.age[i] / JELLY.toppled);
      going = ease(JELLY.toppled * .9, JELLY.toppled + JELLY.dazed, f.age[i]);
      if (f.age[i] > JELLY.toppled + JELLY.dazed) { f.age[i] = -1; f.spun[i] = 0; }
    }
    // To the sun, up to the shade: there it turns along the line and idles.
    const left = beforeShade(time, x, z), near = ease(JELLY.stop, .5, left), beat = 2 * Math.PI * phaseOf(f, i);
    const drift = dt * speed * f.pace[i] * going * (1 - SLOWER * dappled(z)) * (.82 + .3 * Math.sin(beat));
    const aim = home + near * (.95 * Math.sin(f.way[i] + f.beat * .35)) + .16 * Math.sin(f.way[i] * 3 + f.beat * .5);
    z += sun * (left < 0 ? -.4 * dt * going : drift * (1 - near));
    x += Math.sin(aim - home) * drift * .5 * near * (sun < 0 ? 1 : -1);
    f.heading[i] += turnTo(f.heading[i], left < -.6 ? home + Math.PI : aim) * (1 - Math.exp(-(1.1 * going + .0001) * dt));
    // A little room about each; the ones above and below do not count.
    let px = 0, pz = 0;
    const square = row(z) * ACROSS + column(x);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      for (let j = first[square + b * ACROSS + a]; j >= 0; j = f.next[j]) {
        if (j === i || Math.abs(f.y[j] - f.y[i]) > .55) continue;
        const nx = x - f.x[j], nz = z - f.z[j], reach = (size + f.size[j]) * .56, d = Math.hypot(nx, nz);
        if (d >= reach) continue;
        if (d < 1e-3) { px += .1; continue; }
        px += nx / d * (reach - d);
        pz += nz / d * (reach - d);
      }
    }
    const room = Math.min(1, 2.4 * dt);
    if (left < .4 && pz * sun > 0) pz = 0; // the crowd pushes nobody into the shade
    x += px * room;
    z += pz * room;
    // Right under him it gives way: down and a little aside, without a stir.
    const under = f.age[i] < 0 && far < JELLY.aside + size * .5 ? 1 - far / (JELLY.aside + size * .5) : 0;
    f.sink[i] += (under * .3 - f.sink[i]) * (1 - Math.exp(-5 * dt));
    if (under) { x += dx / far * under * dt * .7; z += dz / far * under * dt * .4; }
    const c = middle(z), w = Math.max(.3, halfWidth(z) - .5);
    f.x[i] = clamp(x, c - w, c + w);
    f.z[i] = clamp(z, LAKE.east + 2, LAKE.west - 2);
    f.lost[i] *= Math.exp(-.35 * dt * going);
  }
  carryOver(f, about, reach, sun * speed * .82 * dt);
  f.topples += f.toppled;
  return f.toppled;
}
// In step with each other: the beat runs through the flock toward the sun.
export function phaseOf(f, i) {
  return f.beat + f.time.sun * -f.z[i] * .06 + f.lost[i];
}
// The flock has no end: ahead of the picture there are always more, as close together as the whole flock is. They are the ones who
// have fallen out of the picture behind him. Where the shade is near they are put into the band before it: so they have gathered
// there by the time he sees it. Whoever overtakes him comes round again from behind.
function carryOver(f, about, reach, drift) {
  const { time, count } = f, sun = time.sun, half = Math.max(STRETCH / 2, reach + 2.4), band = GATHER[time.id];
  // Close together before the shade, where they come to a stop.
  const gap = 2 * half / count * (beforeShade(time, middle(f.front), f.front) < band ? .4 : 1);
  f.front += drift;
  if ((f.front - about) * sun < reach) f.front = about + sun * reach;
  let i = 0;
  for (; (about - f.front) * sun + half > gap; f.front += sun * gap) {
    while (i < count && (f.z[i] - about) * sun > -reach) i++;
    if (i === count) break;
    const line = shadeAt(time, f.x[i]), to = f.front + sun * gap * f.throw(), z = (line - to) * sun < band ? line - sun * (.4 + (band - .4) * f.throw()) : to;
    if ((z - about) * sun < reach) break; // it would be seen to come
    place(f, i, z);
    i++;
  }
  for (i = 0; i < count; i++) {
    if ((f.z[i] - about) * sun < half + 3 || (f.z[i] - f.front) * sun < 0) continue;
    const to = about - sun * (reach + .3 + 1.8 * f.throw());
    if (to > LAKE.east + 9 && to < LAKE.west - 9) place(f, i, to);
  }
}
function place(f, i, z) {
  f.z[i] = z;
  f.age[i] = -1;
  f.spun[i] = f.throwX[i] = f.throwZ[i] = f.blow[i] = 0;
  f.heading[i] = f.time.sun < 0 ? 0 : Math.PI;
  settle(f, i);
}
// How well the flock carries him: 0 alone or among the turned over, 1 in the middle of a quiet flock.
export function carried(f, him, reach = 3) {
  let calm = 0, all = 0;
  for (let i = 0; i < f.count; i++) {
    const d = Math.hypot(f.x[i] - him.x, f.z[i] - him.z);
    if (d > reach) continue;
    all++;
    if (f.age[i] < 0) calm++;
  }
  return all ? calm / all * Math.min(1, all / 9) : 0;
}
// How fast the flock goes where he is.
export const paceAt = (time, x, z, hush = 0) => DAY[time.id].speed * (1 - .94 * hush) * (1 - SLOWER * dappled(z)) * (1 - ease(JELLY.stop, .5, beforeShade(time, x, z)));
