// The great rock off Kume Island: only the lie of it. It stands in deep water. Along its south side runs a shelf over which he
// swims, above the shelf rises the wall, and in the wall there is a cleft. Beyond the shelf the floor is far below.
// North (-z) is up the screen, as in yaeyama-sea.mjs. The shelf lies at about 0. No page, no drawing.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const DEEP = -7;
// The cleft: where it opens in the wall, half its width there, and how far in it goes.
export const CLEFT = Object.freeze({ x: 1.15, half: .56, deep: 2.1 });
// The lines the rock is built on, for each x: the foot of the wall, and the lip of the shelf before it.
export const wallAt = x => -2.35 - .038 * x * x + .34 * Math.sin(x * .9 + .6) + .16 * Math.sin(x * 2.3 + 1.4);
export const lipAt = x => 1.55 - .05 * x * x + .36 * Math.sin(x * .7 + 2) + .2 * Math.sin(x * 1.9);
// How much of the rock is left out at its two ends, where it goes down into the deep.
export const ends = x => ease(10.4, 7.6, Math.abs(x));
export const inCleft = x => Math.max(0, 1 - ((x - CLEFT.x) / CLEFT.half) ** 2);

// Before the cleft: where he looks in from, where the white dots are, and where Nagi keeps, on the side he comes from.
export const LOOK_IN = Object.freeze({ x: CLEFT.x, z: wallAt(CLEFT.x) + 1.15, reach: 1.05, wait: 1.5 });
export const DOTS = Object.freeze({ x: CLEFT.x, y: 2.05, z: wallAt(CLEFT.x) - .75 });
export const NAGI = Object.freeze({ x: CLEFT.x - 2, z: wallAt(CLEFT.x - 2) + 1.85, heading: -2.8 });
export const START = Object.freeze({ x: -2.7, z: 3.6, heading: .75 });
export const FIELD = Object.freeze({ west: -6.4, east: 6.4, south: 6.2 });
const BODY = .55;

export function bottom(x, z) {
  const shelf = ends(x) * ease(lipAt(x) + .5, lipAt(x) - .25, z);
  return DEEP * (1 - shelf) + shelf * (.07 * Math.sin(x * 1.7 + z) + .05 * Math.sin(z * 2.3 - x));
}
// Moves `p` off the wall and off Nagi, and back inside the field. True if it moved.
export function keepClear(p) {
  const fromX = p.x, fromZ = p.z;
  p.x = clamp(p.x, FIELD.west, FIELD.east);
  const dx = p.x - NAGI.x, dz = p.z - NAGI.z, d = Math.hypot(dx, dz), r = .7 + BODY; // his arms go out as he strokes
  if (d < r) {
    p.x = NAGI.x + (d > 1e-4 ? dx / d : -1) * r;
    p.z = NAGI.z + (d > 1e-4 ? dz / d : 0) * r;
  }
  p.z = clamp(p.z, wallAt(p.x) + BODY, FIELD.south);
  return Math.abs(p.x - fromX) + Math.abs(p.z - fromZ) > 1e-6;
}
const held = { x: 0, z: 0 };
export const blocked = (x, z) => { held.x = x; held.z = z; return keepClear(held) ? "rock" : null; };
// He keeps one height all the way, over the shelf and out over the deep.
export const LEVEL = 1.6, HEIGHT = .92;
export const swimHeight = () => HEIGHT;
// What the page is given for its ground (see otherGround).
export const ground = Object.freeze({ bottom, keepClear, blocked, swimHeight, deep: true });
