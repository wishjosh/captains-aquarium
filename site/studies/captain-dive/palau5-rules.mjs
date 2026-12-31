// The last dawn: how the light comes, and how the school of great bumphead parrotfish gathers under the boat, rises and goes. They come in
// three groups from three sides, and the child may point to where. Nothing here waits for it and nothing can be spoilt. No page, no drawing.
import { ease, seed, spot } from "./palau2-land.mjs?v=kid73";

const mix = (a, b, t) => a + (b - a) * t;
export const DAWN = Object.freeze({ count: 26, gather: 17, rise: 20, high: 25.5, part: 28.5, sun: 31, end: 41 });
export const BOAT_AT = Object.freeze({ ...spot(8.4, 5.6), heading: .43 });
export const MIDDLE = Object.freeze(spot(17.6, 3.9)); // of the school
// How dark it still is, how violet, and how far the sun is up.
export const lightAt = t => ({ dark: .82 * (1 - ease(2, 24, t)), violet: 1 - .55 * ease(14, 30, t), dawn: .3 * ease(8, 22, t) + .7 * ease(24, 36, t) });
// The groups in the order they come: how many, when they set out, and from which side (in radians, from the right towards the foot of the picture).
export const GROUPS = Object.freeze([{ many: 6, at: .8, side: .85 }, { many: 8, at: 4.7, side: -.6 }, { many: 12, at: 8.6, side: .12 }].map(Object.freeze));
const COME = { long: 7.6, far: 15, late: .9 }, groupOf = i => i < 6 ? 0 : i < 14 ? 1 : 2;
export const newDawn = () => ({ time: 0, groups: GROUPS.map(g => ({ ...g, seen: 0 })), fish: Array.from({ length: DAWN.count }, (_, i) => ({
  i, turn: i * 2.39996, ring: .16 + .84 * Math.sqrt(seed(i * 3.7)), deep: seed(i * 5.3), from: .3 * (seed(i * 8.1) - .5), late: COME.late * seed(i * 2.1), group: groupOf(i), size: 2.25 + .55 * seed(i * 6.1), x: 0, y: 0, z: 0, heading: 0, pitch: 0 })) });
// How near a group has come, 0 (out in the deep, beyond every screen) to 1.
export const nearness = (group, t, late = 0) => ease(0, COME.long, t - group.at - late);
function place(f, group, t, to) {
  const come = nearness(group, t, f.late), up = ease(DAWN.rise, DAWN.high, t - .8 * f.deep), go = ease(DAWN.part, DAWN.part + 11, t - 1.4 * f.deep);
  const a = f.turn - (.2 + .16 * (1 - f.ring)) * t - .7 * up, wide = mix(3.3 * f.ring, 2.2 * f.ring, up) * (1 + .12 * Math.sin(t * .5 + f.i)) * mix(.45, 1, ease(.55, 1, come)) + 1.5 * go; // close together on the way
  // Those that were pointed at come a little higher for a while, where the light finds them.
  const far = (1 - come) * COME.far, off = go * go * 16, way = group.side + f.from, shown = group.seen ? ease(0, 1.2, t - group.seen) * ease(6, 2.5, t - group.seen) : 0;
  to.x = MIDDLE.x + Math.cos(a) * wide + far * Math.cos(way) + off * .55;
  to.z = MIDDLE.z + Math.sin(a) * wide * 1.15 + far * Math.sin(way) - off * .85;
  to.y = mix(-4.8 + 1.5 * f.deep, -.95 - 1.5 * f.deep, up * (1 - go)) - 1.6 * go - .8 * (1 - come) + 1.7 * shown;
  return to;
}
const next = {}, now = {};
export function stepDawn(dawn, dt) {
  dawn.time += dt;
  for (const f of dawn.fish) {
    place(f, dawn.groups[f.group], dawn.time, now);
    place(f, dawn.groups[f.group], dawn.time + .12, next);
    const vx = next.x - now.x, vz = next.z - now.z, vy = next.y - now.y, want = Math.atan2(vx, vz);
    f.x = now.x; f.y = now.y; f.z = now.z;
    f.heading = dt ? f.heading + Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading)) * (1 - Math.exp(-dt * 5)) : want;
    f.pitch += (Math.max(-.7, Math.min(.5, -Math.atan2(vy, Math.hypot(vx, vz) + .05))) - f.pitch) * (dt ? 1 - Math.exp(-dt * 4) : 1);
  }
}
// A finger points to a place on the water. "new": some are coming from there. The first of them come from wherever he points before they
// can be seen, out of the open water. Anything else is as good as nothing.
export function pointTo(dawn, x, z) {
  const t = dawn.time, way = Math.atan2(z - MIDDLE.z, x - MIDDLE.x), apart = Math.hypot(x - MIDDLE.x, z - MIDDLE.z), first = dawn.groups[0];
  if (t > DAWN.gather) return "none";
  if (!first.seen && nearness(first, t) < .08 && way > -1.1 && way < 1.5 && apart > 1.2) { first.side = way; first.at = Math.max(first.at, t) - 1.2; first.seen = Math.max(t, .01); return "new"; }
  for (const [k, g] of dawn.groups.entries()) {
    const near = nearness(g, t);
    if (g.seen || near < .06) continue;
    if (near < .97 && apart > 1.6 && Math.abs(way - g.side) < .4 || dawn.fish.some(f => f.group === k && Math.hypot(f.x - x, f.z - z) < 1.5)) { g.seen = t; return "new"; }
  }
  return "none";
}
export const allSeen = dawn => dawn.groups.every(g => g.seen);
// The time for the one picture: while the school rises and stands high.
export const canShoot = t => t > DAWN.rise + 1 && t < DAWN.part + 1.5;
