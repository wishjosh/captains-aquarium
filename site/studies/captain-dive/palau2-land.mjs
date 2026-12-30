// The outer reef of Palau: only the lie of it. A shallow flat of coral ends all at once, and beyond its edge the wall goes down into the
// blue. The edge runs slantwise up the screen, so that the flat lies to the upper left and the deep to the lower right.
// A place is told in two ways: { x, z } as everywhere in the game (north, -z, is up the screen), and { s, out }: how far along the edge,
// and how far out beyond it (less than 0 is over the flat). The water's face is at 0. No page, no drawing.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };

// Where the straight line of the edge begins, which way it goes, and which way the deep lies from it.
export const FROM = Object.freeze({ x: -7.3, z: 8 });
const long = Math.hypot(.46, 1);
export const WAY = Object.freeze({ x: .46 / long, z: -1 / long }), OUT = Object.freeze({ x: 1 / long, z: .46 / long });
export const LONG = 33; // how far along it he can go

// The clefts that the waves have cut into the edge. Under the lip beside each there is shade enough for a great fish.
export const CLEFTS = Object.freeze([{ s: 4.6, deep: 1.5, wide: 1.05 }, { s: 12.4, deep: 1.9, wide: 1.2 }, { s: 19.8, deep: 1.6, wide: 1 }, { s: 27.6, deep: 2, wide: 1.25 }].map(Object.freeze));
const cleft = s => CLEFTS.reduce((most, c) => Math.max(most, c.deep * Math.exp(-(((s - c.s) / c.wide) ** 2))), 0);
// How far the edge lies out from the straight line at `s`.
export const edge = s => .75 * Math.sin(s * .42 + .6) + .34 * Math.sin(s * 1.13 + 2) + .2 * Math.sin(s * 2.3) - cleft(s);

export const spot = (s, out = 0) => { const t = edge(s) + out; return { x: FROM.x + WAY.x * s + OUT.x * t, z: FROM.z + WAY.z * s + OUT.z * t }; };
export function placeOf(x, z) {
  const dx = x - FROM.x, dz = z - FROM.z, s = dx * WAY.x + dz * WAY.z;
  return { s, out: dx * OUT.x + dz * OUT.z - edge(s) };
}

// How high the flat lies: a pale ridge near the edge, a little lower toward the lagoon.
export const flat = (s, out) => -1.62 + .3 * ease(-.4, -2.6, out) - .75 * ease(-4, -10, out) + .1 * Math.sin(s * .9 + out * .7) + .06 * Math.sin(out * 1.9 - s * .5);
// The wall under the lip, down to where it is lost in the blue: [how far out, how high].
export const WALL = Object.freeze([[0, -1.72], [-.62, -2.25], [-.8, -3], [-.1, -3.55], [.5, -4.3], [1.25, -4.5], [1.6, -5.8], [2.3, -7.3], [3.6, -9], [5.6, -10.6]].map(Object.freeze));
export function bottom(x, z) {
  const { s, out } = placeOf(x, z);
  if (out < 0) return flat(s, out);
  for (let i = 4; i < WALL.length; i++) if (out < WALL[i][0]) return mix(WALL[i - 1][1], WALL[i][1], (out - WALL[i - 1][0]) / (WALL[i][0] - WALL[i - 1][0]));
  return WALL.at(-1)[1];
}

// Where he may swim: over the flat and out over the deep, but not away from the edge altogether.
export const FIELD = Object.freeze({ from: .6, to: LONG, flat: -4.4, deep: 6.4 });
export const START = Object.freeze({ ...spot(1.4, -1.5), heading: .43 });
// Moves `p` back inside the field. True if it moved.
export function keepClear(p) {
  const { s, out } = placeOf(p.x, p.z), to = clamp(s, FIELD.from, FIELD.to), far = clamp(out, FIELD.flat, FIELD.deep);
  if (to === s && far === out) return false;
  Object.assign(p, spot(to, far));
  return true;
}

// What stands on the flat and along the lip. `kind`: 0 a tier of plates, 1 a round mound, 2 a clump of short fingers; `tone` picks its colour.
// The three places of the night (see palau4-night-rules.mjs) have corals of their own that are not found again elsewhere.
function growth() {
  const list = [], put = (s, out, kind, size, tone, more) => {
    const { x, z } = spot(s, out);
    list.push({ s, out, x, z, y: flat(s, Math.min(out, -.15)), kind, size, tone, turn: seed(list.length * 3.7 + s) * 6.28, tall: 1, ...more });
  };
  // Plates stand out over the edge.
  for (let i = 0; i < 31; i++) {
    const s = -3 + i * 1.72 + .8 * seed(i * 5.1);
    if (LANDMARKS.some(l => Math.abs(l.s - s) < 1.5)) continue;
    put(s, -.28 - .3 * seed(i * 2.9), 0, 1.25 + 1.05 * seed(i * 7.3), i % 4);
  }
  // Behind them it is mixed, thinner toward the lagoon.
  for (let i = 0; i < 205; i++) {
    const s = -5 + 55 * seed(i * 1.31 + .2), out = -.9 - 8.6 * seed(i * 4.7 + 3) ** 1.25, size = .42 + .95 * seed(i * 9.1) * ease(-9, -2, out);
    if (LANDMARKS.some(l => Math.hypot(l.s - s, l.out - out) < l.room + size * .5)) continue;
    if (list.some(c => Math.hypot(c.s - s, c.out - out) < (c.size + size) * .42)) continue;
    const k = seed(i * 6.7);
    put(s, out, k < .34 ? 0 : k < .68 ? 1 : 2, size, i % 5, { tall: .8 + .4 * seed(i * 2.2) });
  }
  for (const mark of LANDMARKS) for (const [ds, dout, kind, size, tone, tall] of mark.corals) put(mark.s + ds, mark.out + dout, kind, size, tone, { tall, mark: mark.id });
  return list;
}
// Three corners of the reef that one can know again: a green tier of plates between two yellow mounds, three round pink mounds in a row, and a
// great violet plate with a clump of fingers on either side.
export const LANDMARKS = Object.freeze([
  { id: "tiers", s: 8.3, out: -1.5, room: 2.3, corals: [[0, 0, 0, 2.5, 5, 1.35], [-1.5, .1, 1, 1.05, 6, 1], [1.45, -.3, 1, .9, 6, 1]] },
  { id: "row", s: 16.2, out: -1.55, room: 2.4, corals: [[-1.35, .1, 1, 1.2, 7, 1.1], [0, -.15, 1, 1.45, 7, 1.15], [1.5, .1, 1, 1.1, 7, 1.1]] },
  { id: "violet", s: 24, out: -1.45, room: 2.5, corals: [[0, 0, 0, 2.9, 8, .8], [-1.7, -.2, 2, 1.1, 9, 1.2], [1.75, -.1, 2, 1.2, 9, 1.2]] },
].map(Object.freeze));
export const CORALS = Object.freeze(growth().map(Object.freeze));
// Sea fans on the wall below the lip.
export const FANS = Object.freeze(Array.from({ length: 22 }, (_, i) => {
  const s = -2 + i * 1.72 + .9 * seed(i * 8.3), low = seed(i * 3.9);
  return Object.freeze({ s, ...spot(s, .1 + .95 * low), y: -3.3 - 1.4 * low, size: .8 + .7 * seed(i * 5.7), turn: .5 * (seed(i * 4.1) - .5), tone: i % 3 });
}));
