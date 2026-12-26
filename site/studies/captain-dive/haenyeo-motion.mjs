// How the haenyeo's drawn body moves. Pure numbers: the page poses bones from them.
// Nothing here writes to the rules: where she is, where she heads and what she
// gathers stay with `stepPartner`.
import { bottom, zAt } from "./reef-sea.mjs?v=kid46";
import { outcrops } from "./reef-restore-state.mjs?v=kid46";
import { bareRocks } from "./reef-compare.mjs?v=kid46";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (x, a, b) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// A value that slews at `rate` and then settles through a critically damped spring,
// as the captain's drawn angles do. The closed form gives the same curve at 60 and 30 Hz.
export class Spring {
  constructor(rate, stiffness, value = 0) { this.rate = rate; this.w = stiffness; this.goal = this.x = value; this.v = 0; }
  snap(value) { this.goal = this.x = value; this.v = 0; return value; }
  step(target, dt, rate = this.rate) {
    this.goal += clamp(target - this.goal, -rate * dt, rate * dt);
    const e = Math.exp(-this.w * dt), d = this.x - this.goal, c = (this.v + this.w * d) * dt;
    this.x = this.goal + (d + c) * e;
    this.v = (this.v - this.w * c) * e;
    return this.x;
  }
}

export const SWIM = Object.freeze({
  size: 1.15, // of the captain's height
  hand: [.6, .12], // from the rules' place to her chest, to the left and ahead: what she gathers lies under the right hand
  cruise: 1.05, low: .72, // water kept under the belly on the way, and over what she gathers
  over: .5, // water kept over a rock she crosses
  up: 2.6, down: 1.3, // how fast the belly rises before a rock and sinks after it
  tail: [1.6, 2.2, 2.7], clear: .3, // places along her legs, and the water kept between them and a rock
  surface: -.7,
  near: 2.3, slow: 1.05, // where the head goes to the urchin, and where the hand does
  carry: .36, // the urchin's flight to the basket, in seconds: the hand goes with it
  kick: [.95, 2.05], // beats a second, drifting and at full speed
  along: [.75, .2, -.5, -1.2, -1.9, -2.5], // places along her, from the head to the fins
  front: -1.3, // what lies ahead of this goes round an outcrop, the legs behind it go over
  captain: .95, rock: .34, // the drawn body keeps this far from the captain's middle, and from an outcrop
});

// What stands on the bed. She swims over the low white rocks and goes round the two tall outcrops.
const low = bareRocks.map(([x, d, w, h, r]) => [x, zAt(d), w, r, h]);
const tall = outcrops.map(([x, z, rx, rz, h]) => [x, z, rx, rz, h]);
// A white rock is taken as a mound that rises before its edge.
const mound = r => 1 - smooth(r, .8, 1.5);
// An outcrop is drawn as two stones, the upper one nearly as wide: a column with a round top.
const column = r => r >= 1.08 ? 0 : r >= 1 ? .21 * (1.08 - r) / .08 :
  Math.max(.21 + .69 * Math.sqrt(1 - r * r), r < .91 ? .73 + .32 * Math.sqrt(1 - (r / .91) ** 2) : .73 * (1 - r) / .09);
const top = (stones, x, z, shape, reach) => {
  let lift = 0;
  for (const [cx, cz, rx, rz, h] of stones) {
    if (Math.abs(x - cx) > rx * reach || Math.abs(z - cz) > rz * reach) continue;
    lift = Math.max(lift, h * shape(Math.hypot((x - cx) / rx, (z - cz) / rz)));
  }
  return lift;
};
// The top of the bed or of the white rock under a place.
export const rise = (x, z) => bottom(x, z) + top(low, x, z, mound, 1.5);
// The same with the outcrops counted: what her trailing legs must clear.
export const crest = (x, z) => bottom(x, z) + Math.max(top(low, x, z, mound, 1.5), top(tall, x, z, column, 1.08));

// The height her chest keeps: over the bed, and over any white rock under her front half.
// A fast swimmer looks further ahead, so the climb begins in time.
export function level(chest, low) {
  const fx = Math.sin(chest.heading), fz = -Math.cos(chest.heading), ahead = clamp((chest.speed ?? 0) / 1.7, 0, 1);
  let under = -Infinity;
  for (const s of [.9 + 1.5 * ahead, .9 + .75 * ahead, .9, .3, -.4]) under = Math.max(under, rise(chest.x + fx * s, chest.z + fz * s));
  const open = bottom(chest.x, chest.z) + SWIM.low + (SWIM.cruise - SWIM.low) * (1 - low);
  return Math.min(SWIM.surface, Math.max(open, under + SWIM.over));
}
// Her legs trail two and a half units behind and swing wide in a turn. Beside a tall
// rock she tips head down, as a diver does, and they pass over it: the angle that takes.
export function tailLift(x, z, heading, y) {
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  let angle = 0;
  for (const s of SWIM.tail) {
    const need = crest(x - fx * s, z - fz * s) + SWIM.clear - y;
    if (need > 0) angle = Math.max(angle, Math.asin(Math.min(.82, need / s)));
  }
  return angle;
}
// How far the drawn body steps aside so that its front half lies in no outcrop and no
// part of it lies in the captain. The step begins a little before the rock, so it has
// no corner. It is a push in the plane; the rules' place is not moved.
export function aside(chest, lying, captain, out = { x: 0, z: 0 }) {
  const fx = Math.sin(chest.heading) * lying, fz = -Math.cos(chest.heading) * lying, wide = SWIM.rock * 2;
  out.x = out.z = 0;
  for (let pass = 0; pass < 3; pass++) {
    let most = 1e-4, px = 0, pz = 0;
    for (const s of SWIM.along) {
      const x = chest.x + out.x + fx * s, z = chest.z + out.z + fz * s;
      if (captain) {
        const dx = x - captain.x, dz = z - captain.z, d = Math.hypot(dx, dz), need = SWIM.captain - d;
        if (need > most) { most = need; px = d ? dx / d : 1; pz = d ? dz / d : 0; }
      }
      if (s < SWIM.front) continue;
      for (const [cx, cz, rx, rz] of tall) {
        // The distance to the ellipse, and the way out of it.
        const u = (x - cx) / rx, v = (z - cz) / rz, r = Math.hypot(u, v) || 1e-6, length = Math.hypot(u / rx, v / rz) || 1e-6;
        const away = (r - 1) * r / length, need = away <= 0 ? SWIM.rock - away : away < wide ? (wide - away) ** 2 / (4 * SWIM.rock) : 0;
        if (need > most) { most = need; px = u / rx / length; pz = v / rz / length; }
      }
    }
    if (most <= 1e-4) break;
    out.x += px * most; out.z += pz * most;
  }
  return out;
}
// Where the lying body is carried: its heading, its place, its height and how far it tips.
// The page and the tests step the same thing.
export class Carriage {
  constructor() {
    this.yaw = new Spring(3.4, 8); this.height = new Spring(SWIM.down, 6); this.tip = new Spring(4.6, 11);
    this.sx = new Spring(4.5, 9); this.sz = new Spring(4.5, 9);
    this.chest = { x: 0, z: 0, heading: 0, speed: 0 }; this.push = { x: 0, z: 0 }; this.soon = { x: 0, z: 0 };
    this.next = { x: 0, z: 0, heading: 0 }; this.last = null;
  }
  place(p, lying, c = this.chest, h = this.yaw.x) {
    const side = SWIM.hand[0] * lying, front = SWIM.hand[1] * lying;
    c.heading = h; c.speed = p.speed;
    c.x = p.x - Math.cos(h) * side + Math.sin(h) * front;
    c.z = p.z - Math.sin(h) * side - Math.cos(h) * front;
    return c;
  }
  snap(p, floating, lying) {
    this.yaw.snap(p.heading);
    this.sx.snap(0); this.sz.snap(0); this.tip.snap(0);
    this.last = { x: p.x, z: p.z };
    const c = this.place(p, lying);
    aside(c, lying, null, this.push);
    c.x += this.sx.snap(this.push.x); c.z += this.sz.snap(this.push.z);
    this.height.snap(floating + (level(c, 0) - floating) * lying);
  }
  // `floating` is the height she keeps upright; `lying` goes from 0 to 1 as she lies down.
  step(p, low, lying, floating, dt, captain) {
    const last = this.last ??= { x: p.x, z: p.z }, vx = (p.x - last.x) / dt, vz = (p.z - last.z) / dt;
    last.x = p.x; last.z = p.z;
    const turn = wrap(p.heading - this.yaw.goal);
    this.yaw.step(this.yaw.goal + turn, dt);
    const c = this.place(p, lying), lag = 2 / this.sx.w, soon = this.next;
    // A spring trails a moving goal by 2/w of its speed: the step is taken for where she will be then.
    soon.x = c.x + vx * lag; soon.z = c.z + vz * lag; soon.heading = c.heading + this.yaw.v * lag;
    aside(c, lying, captain, this.push);
    aside(soon, lying, captain, this.soon);
    const push = Math.hypot(this.soon.x, this.soon.z) > Math.hypot(this.push.x, this.push.z) ? this.soon : this.push;
    c.x += this.sx.step(push.x, dt);
    c.z += this.sz.step(push.z, dt);
    // The same for her height where the bed climbs steeply under her.
    const rest = 2 / this.height.w, tx = push.x - this.sx.x, tz = push.z - this.sz.x;
    soon.x = c.x + vx * rest; soon.z = c.z + vz * rest; soon.heading = c.heading + this.yaw.v * rest; soon.speed = c.speed;
    const wanted = floating + (Math.max(level(c, low), level(soon, low)) - floating) * lying;
    const y = this.height.step(wanted, dt, wanted > this.height.goal ? SWIM.up : SWIM.down);
    // The legs are kept clear of every heading the turn will take them through, now and a moment on.
    let lift = 0;
    const sweep = wrap(p.heading - c.heading);
    for (let i = 0; i <= 5; i++) {
      const heading = c.heading + sweep * i / 5;
      lift = Math.max(lift, tailLift(c.x, c.z, heading, y), tailLift(c.x + vx * .25 + tx, c.z + vz * .25 + tz, heading, y));
    }
    this.tip.step(lying * lift, dt);
    return this;
  }
}

// One leg of the fin kick: the hip leads, the knee, the ankle and the blade follow late.
// Angles are about the line through the hips, positive towards the back of the body.
export function kick(phase, amount) {
  return {
    thigh: .03 + .27 * amount * Math.sin(phase),
    knee: amount * (.07 + .17 * (1 + Math.sin(phase - 1.15))),
    ankle: .2 * amount * Math.sin(phase - 1.95),
    blade: .3 * amount * Math.sin(phase - 2.6),
    tip: .42 * amount * Math.sin(phase - 3.25),
  };
}
export const kickRate = speed => SWIM.kick[0] + (SWIM.kick[1] - SWIM.kick[0]) * clamp(speed / 1.7, 0, 1);

// The urchin's way from the rock into the basket, the same curve `urchinField` flies it on.
export function carried(from, to, age, out = {}) {
  const u = clamp(age / SWIM.carry, 0, 1), k = u * u * (3 - 2 * u);
  out.x = from.x + (to.x - from.x) * k;
  out.y = from.y + (to.y - from.y) * k + Math.sin(u * Math.PI) * .5;
  out.z = from.z + (to.z - from.z) * k;
  return out;
}
