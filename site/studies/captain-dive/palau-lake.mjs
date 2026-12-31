// The lie of the jellyfish lake. No page, no drawing. East (-z) is up the screen and west (+z) is down it, all day long.
// The sun is in the east in the morning and in the west in the late afternoon, and the wood on that shore throws its shade on the water.
import { ease } from "./yaeyama-sea.mjs?v=kid67";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const LAKE = Object.freeze({ half: 6.5, east: -78, west: 78, round: 7 });
// The middle of the lake wanders, so that one shore or the other comes into the picture.
export const middle = z => 1.9 * Math.sin(z * .085 + .7) + .7 * Math.sin(z * .19 + 2);
// Half its width there; 0 beyond its ends.
export function halfWidth(z) {
  const end = Math.min(z - LAKE.east, LAKE.west - z);
  if (end <= 0) return 0;
  const round = end < LAKE.round ? Math.sqrt(1 - (1 - end / LAKE.round) ** 2) : 1;
  return (LAKE.half + .7 * Math.sin(z * .23 + 1) + .35 * Math.sin(z * .61)) * round;
}
export const PIERS = Object.freeze({ east: Object.freeze({ x: middle(-75), z: -74.4, reach: 2.6 }), west: Object.freeze({ x: middle(75), z: 74.4, reach: 2.6 }) });
// Where the anemone sits: on the rock at the foot of the south bank, just inside the shade of the afternoon. The wood stands back a little there.
export const NOOK = Object.freeze({ x: middle(65.8) - halfWidth(65.8) + .9, z: 65.8 });

// `sun`: the way to the sun along z, -1 (east) or 1 (west).
export const TIMES = Object.freeze({
  morning: Object.freeze({ id: "morning", sun: -1, shade: -62, start: Object.freeze({ z: 70, heading: 0 }), goal: PIERS.east }),
  afternoon: Object.freeze({ id: "afternoon", sun: 1, shade: 60, start: Object.freeze({ z: -70, heading: Math.PI }), goal: PIERS.west }),
});
// Where the shade of the wood begins at `x`: the outline of tree tops, not a ruled line.
export const shadeAt = (time, x) => time.shade - time.sun * (.75 * Math.abs(Math.sin(x * .62 + 1.1)) + .5 * Math.abs(Math.sin(x * 1.37 + .4)) - .6);
// How far a place still is from the shade; below zero it lies in it.
export const beforeShade = (time, x, z) => (shadeAt(time, x) - z) * time.sun;

export const BODY = .7;
// Keeps `p` on the water. Returns true if it was moved.
export function keepAfloat(p, body = BODY) {
  const x = p.x, z = p.z;
  p.z = clamp(p.z, LAKE.east + 2.4 + body, LAKE.west - 2.4 - body);
  const c = middle(p.z), w = Math.max(.2, halfWidth(p.z) - body);
  p.x = clamp(p.x, c - w, c + w);
  // Up to a pier and not under it.
  for (const pier of Object.values(PIERS)) {
    const out = Math.sign(pier.z), front = pier.z - out * 1.5;
    if (Math.abs(p.x - pier.x) < .9 + body && (p.z - front) * out > 0) p.z = front;
  }
  return Math.abs(p.x - x) + Math.abs(p.z - z) > 1e-6;
}
// A nose of rock and trees hangs over the water here and there and dapples it: the flock slows down in it.
export const DAPPLED = Object.freeze([{ z: -24, half: 3.4 }, { z: 21, half: 3.2 }].map(Object.freeze));
export const dappled = z => DAPPLED.reduce((most, d) => Math.max(most, ease(d.half, d.half * .45, Math.abs(z - d.z))), 0);
