// The beach of Ningaloo where the turtles come: only the lie of the land. Four long straight bands: the deep sea far out, the pale green
// shallows behind the reef, the narrow white sand, and the red earth. No page, no drawing.
// Out to sea is north (-z) and up the screen, as in the captain's other seas; the red earth lies south (+z). The water's edge is at z 0.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };

// `wash`: how far a wave runs up; `wet`: the sand it leaves dark; `tide`: the line of weed the high tide left. Tracks below it are washed away.
// `dune`: the foot of the red dune; `reef`: where the swell breaks; `horizon`: where the picture of the sea ends and the sky begins.
export const SHORE = Object.freeze({ wash: 1.05, wet: 2.1, tide: 2.75, dune: 10.1, red: 11.3, reef: -6.3, horizon: -13.2, south: 27 });
// Where he may walk: from the ankle-deep water to the first red earth behind the dune's foot.
export const FIELD = Object.freeze({ west: -16.5, east: 16.5, north: -.35, south: 12.4 });

// The edge of the red earth is ragged: tongues of red sand run down between the tufts.
export const redEdge = x => SHORE.dune + .62 * Math.sin(x * .43 + .7) + .34 * Math.sin(x * 1.13 + 2.1) + .16 * Math.sin(x * 2.7);
export function height(x, z) {
  if (z < 0) return Math.max(-1.4, z * .12);
  const beach = z * .045, up = ease(redEdge(x) - .7, redEdge(x) + 2.1, z);
  const roll = .24 * Math.sin(x * .37 + z * .21 + 1.1 * Math.sin(z * .33)) + .15 * Math.sin(x * .83 - z * .46 + 2);
  return beach * (1 - up) + up * (1.12 + roll * ease(redEdge(x), redEdge(x) + 4, z));
}

// Things that stand on the beach and are gone round: { x, z, r } or an ellipse { x, z, rx, rz }.
export function shoreGround({ west = FIELD.west, east = FIELD.east, north = FIELD.north, south = FIELD.south, things = [] } = {}) {
  const body = .42, list = [...things];
  return {
    list, bottom: height,
    // How far he may go; a scene may open it up later.
    set field(to) { ({ west = west, east = east, north = north, south = south } = to); },
    get field() { return { west, east, north, south }; },
    keepClear(p) {
      const fromX = p.x, fromZ = p.z;
      for (let pass = 0; pass < 2; pass++) {
        for (const o of list) {
          if (o.off) continue;
          const rx = (o.rx ?? o.r) + body, rz = (o.rz ?? o.r) + body, dx = (p.x - o.x) / rx, dz = (p.z - o.z) / rz, d = Math.hypot(dx, dz);
          if (d >= 1) continue;
          p.x = o.x + (d > 1e-4 ? dx / d : 0) * rx;
          p.z = o.z + (d > 1e-4 ? dz / d : -1) * rz;
        }
        p.x = clamp(p.x, west, east);
        p.z = clamp(p.z, north, south);
      }
      return Math.abs(p.x - fromX) + Math.abs(p.z - fromZ) > 1e-6;
    },
  };
}

// How far up the sand the water stands at `x`: long waves that come one after another. `out`: how much of a wave is still running back.
export const WAVE = Object.freeze({ every: 6.4 });
export function wash(x, time) {
  const beat = time / WAVE.every + .11 * Math.sin(x * .21) + .05 * Math.sin(x * .57 + 1);
  const n = Math.floor(beat), u = beat - n, big = .62 + .38 * seed(n * 3.7);
  // Up in a third of the time, back in the rest.
  const up = u < .34 ? ease(0, .34, u) : 1 - ease(.34, 1, u);
  return -.1 + (SHORE.wash * big + .12 * Math.sin(x * .9 + n)) * up;
}
