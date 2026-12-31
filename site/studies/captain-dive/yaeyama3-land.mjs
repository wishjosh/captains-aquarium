// The rock of the mantas, off the next island: only the lie of the land. A floor of sand with one great rock on it, to which the
// mantas come to be cleaned, a low rock beside it where someone can wait, and the line to the buoy. No page, no drawing.
// North (-z) is out to the deep and up the screen, as in yaeyama-sea.mjs. The sand lies at about 0.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const GREAT = Object.freeze({ x: -.6, z: -3.3, rx: 2.75, rz: 2.15, top: 1.95 });
export const LOW = Object.freeze({ x: 3.55, z: 1.35, r: .85, top: .55 });
// Where he waits: on the sand between the two, not on the great rock and not before it.
export const WAIT = Object.freeze({ x: 2.05, z: 1.7, reach: 1.35 });
export const START = Object.freeze({ x: -1.7, z: 5.9, heading: .5 });
// Nagi floats south of the low rock, far enough off that the two leave no pocket for him to be caught in, and looks to where he starts.
export const NAGI = Object.freeze({ x: LOW.x - .55, z: LOW.z + 2.05, heading: -2.06 });
export const MOOR = Object.freeze({ x: -3.6, z: 4.7 });
export const FIELD = Object.freeze({ west: -6.6, east: 6.6, north: -8.2, south: 7 });
// Loose stones and corals on the sand that he goes round.
export const HEADS = Object.freeze([{ x: -5.3, z: .6, r: .75 }, { x: 5.6, z: -2.6, r: .85 }, { x: 4.6, z: -6.4, r: .7 }].map(Object.freeze));
const BODY = .5;

// The sand, with long low swells; out to the north it falls away.
export function bottom(x, z) {
  return .07 * Math.sin(x * .55 + 1.2 * Math.sin(z * .4)) + .05 * Math.sin(z * .9 + x * .3) - 3.6 * ease(-9.5, -21, z);
}
// Moves `p` off the rocks and back inside the field. True if it moved. The great rock is not passed over: that is the mantas' place.
export function keepClear(p) {
  const fromX = p.x, fromZ = p.z;
  for (let pass = 0; pass < 2; pass++) {
    for (const o of [GREAT, LOW, ...HEADS]) {
      const rx = (o.rx ?? o.r) + BODY, rz = (o.rz ?? o.r) + BODY, dx = (p.x - o.x) / rx, dz = (p.z - o.z) / rz, d = Math.hypot(dx, dz);
      if (d >= 1) continue;
      p.x = o.x + (d > 1e-4 ? dx / d : 0) * rx;
      p.z = o.z + (d > 1e-4 ? dz / d : 1) * rz;
    }
    p.x = clamp(p.x, FIELD.west, FIELD.east);
    p.z = clamp(p.z, FIELD.north, FIELD.south);
  }
  return Math.abs(p.x - fromX) + Math.abs(p.z - fromZ) > 1e-6;
}
const held = { x: 0, z: 0 };
export const blocked = (x, z) => { held.x = x; held.z = z; return keepClear(held) ? "rock" : null; };
// He swims low over the sand here, for this is where one waits.
export const LEVEL = 1.3;
export const swimHeight = (x, z) => bottom(x, z) + .85;
// What the page is given for its ground (see otherGround).
export const ground = Object.freeze({ bottom, keepClear, blocked, swimHeight, deep: true });
