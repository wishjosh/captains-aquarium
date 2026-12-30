// Swimming on the lake: the same thumb, turn and stroke clock as in Okinawa, but he lies on the water and keeps his way.
// One short pull is one stroke and a long glide. A held pull strokes again and again.
import { SHORT } from "./kid-stroke.mjs?v=kid66";
import { STROKE } from "./palau-values.mjs?v=kid66";

export const STEP = 1 / 120;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const blend = rate => 1 - Math.exp(-rate * STEP);
const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// The share of a stroke's push given by the time `t` of it: the arms sweep first, so that he answers the thumb at once, then the legs.
export const given = t => STROKE.share * smooth(0, STROKE.arms * .85, t) + (1 - STROKE.share) * smooth(STROKE.legs, STROKE.whole, t);
// The captain's swimming clip begins with the legs drawn up. Here a stroke begins with the sweep of the arms, stretched out,
// and ends stretched out again.
export const OUT = .64, DRAWN = .4;
export function clipAt(t) {
  if (t < STROKE.arms) return mix(OUT, SHORT - .001, t / STROKE.arms);
  if (t < STROKE.legs) return mix(0, DRAWN, (t - STROKE.arms) / (STROKE.legs - STROKE.arms));
  return mix(DRAWN, OUT, Math.min(1, (t - STROKE.legs) / (STROKE.whole - STROKE.legs)));
}

export const newSwimmer = (x, z, heading) => ({ x, z, heading, vx: 0, vz: 0, stroke: null, push: 0, cruise: 0, rideX: 0, rideZ: 0, carry: 0,
  fromX: x, fromZ: z, fromHeading: heading, turn: 0, offset: 0, verticalTime: 0, strokes: 0 });

// `intent` is the walker's: where the thumb points and how hard. `level`: how churned the water is. `clear`: keeps him on the lake.
// Returns how many strokes began.
export function swimOn(p, intent, dt, level, clear = () => false) {
  p.carry += dt;
  const before = p.strokes;
  while (p.carry >= STEP - 1e-9) {
    p.carry -= STEP;
    p.fromX = p.x; p.fromZ = p.z; p.fromHeading = p.heading;
    const held = intent.mode === "walk" && intent.speed > .09;
    if (intent.mode !== "idle") p.heading += turnTo(p.heading, Math.atan2(intent.x, -intent.z)) * blend(STROKE.turn);
    if (held && !p.stroke) { p.stroke = { time: 0 }; p.push = intent.speed; p.strokes++; }
    const s = p.stroke;
    if (s) {
      // Once begun a stroke is swum to its end, however short the touch was. Only a held thumb goes on to the next.
      if (held) p.push = Math.max(p.push, intent.speed);
      const add = STROKE.add * p.push * (given(s.time + STEP) - given(s.time));
      s.time += STEP;
      p.vx += Math.sin(p.heading) * add;
      p.vz -= Math.cos(p.heading) * add;
      if (s.time >= STROKE.whole) p.stroke = null;
    }
    // His way follows his nose, and the water takes some of it: more where he has churned it.
    const fx = Math.sin(p.heading), fz = -Math.cos(p.heading);
    const speed = Math.hypot(p.vx, p.vz), along = p.vx * fx + p.vz * fz, k = blend(STROKE.keel);
    if (speed > 1e-4 && along > 0) { p.vx += (fx * speed - p.vx) * k; p.vz += (fz * speed - p.vz) * k; }
    const last = Math.exp(-STEP / mix(STROKE.calmGlide, STROKE.roughGlide, level)), now = Math.min(1, STROKE.most / (speed || 1));
    p.vx *= last * now;
    p.vz *= last * now;
    p.x += (p.vx + p.rideX) * STEP;
    p.z += (p.vz + p.rideZ) * STEP;
    if (clear(p)) {
      p.vx = clamp((p.x - p.fromX) / STEP - p.rideX, -STROKE.most, STROKE.most);
      p.vz = clamp((p.z - p.fromZ) / STEP - p.rideZ, -STROKE.most, STROKE.most);
    }
    p.cruise = Math.min(1, Math.hypot(p.vx, p.vz) / 3.3);
  }
  return p.strokes - before;
}
// Whether his arms and legs are at work: the water does not settle then.
export const stirs = p => !!p.stroke;
export function swumTo(p) {
  const t = clamp(p.carry / STEP, 0, 1);
  return { x: mix(p.fromX, p.x, t), z: mix(p.fromZ, p.z, t), heading: p.fromHeading + turnTo(p.fromHeading, p.heading) * t };
}
