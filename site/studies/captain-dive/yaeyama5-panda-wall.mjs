// The winter rock off Kume seen close: broad stones in rose and plum, grown over with small pink lobes, a few green blades and orange branches that
// go with the water, and three dim clefts with a ledge where the sea squirts stand. No name is given to any of it. About each ledge what grows
// is as fine as what stands there, so that it holds up under the magnifying glass. The wall faces +Z, up is +Y; 0, 0 is the middle of the search.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid71";
import { clamp, mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid71";
const NEAR = paint.okinawaKume.near;

const tone = (hex, other, t = 0) => { const c = new T.Color(hex); return other ? c.lerp(new T.Color(other), t) : c; };
const coral = paint.corals, violet = paint.urchin, brick = paint.beacon.brick, pink = paint.okinawaHands4.lens.algae;
const STONES = [tone(coral[1], violet, .66), tone(coral[1], violet, .5), tone(coral[3], violet, .5), tone(brick, violet, .62), tone(coral[1], violet, .38), tone(brick, coral[1], .6).lerp(tone(violet), .27)];
export const AREA = Object.freeze({ x: 6.8, y: 5 });
export const LEDGE = Object.freeze({ front: .17, back: -.2, z: .01 });
// Clefts just like theirs where nobody stands, and places where only the fine things grow.
const BARE = [[.52, 1.5, .13], [-1.3, -.3, .11], [1.32, -1.34, .15]].map(([x, y, wide]) => ({ x, y, wide }));
const EMPTY = [[-.12, .3], [1.75, 1.05], [-1.7, -1.6], [.4, -.6]].map(([x, y]) => ({ x, y }));
const hash = (x, y, n = 0) => seed(x * 17.13 + y * 59.7 + n * 7.9);
const roughly = (g, amount, salt) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amount * 2 * (seed(Math.round(x * 90) * 3.1 + Math.round(y * 90) * 7.7 + Math.round(z * 90) * 13.3 + salt) - .5); p.setXYZ(i, x * k, y * k, z * k); } return g; };

// The four corners: an upright screen never shows them, a lying one only their inner edge (see `rim`).
const corners = (x, y) => Math.abs(x) > 3 && Math.abs(y) > 2.75;
export function kumeRock(stands) {
  const spots = [...stands, ...BARE.filter(b => stands.every(s => Math.hypot(b.x - s.x, b.y - s.y) > .95))];
  const nearest = (x, y) => spots.reduce((n, s) => Math.min(n, Math.hypot((x - s.x) / (s.wide * 1.75 + .05), (y - s.y - .1) / .32)), 9);
  // ---- Everything goes into one mesh. dim: what an eye out of focus sees there. tip: how far it goes with the water. ----
  const at = [], colour = [], dim = [], tips = [], c = new T.Color(), blurred = new T.Color(), p = new T.Vector3();
  const niche = tone(NEAR.niche), nicheLight = tone(NEAR.nicheLight), ledge = tone(NEAR.ledge), deep = tone(NEAR.deep), mean = tone(coral[1], violet, .55), warm = tone(coral[1], violet, .38);
  const far = (o, x, y) => o.lerp(deep, .6 * smooth((Math.hypot(x / 1.2, y * .82) - 2) / 3));
  const cleft = (x, y) => 1 - smooth((nearest(x, y) - .85) / .55);
  const plain = (x, y) => far(blurred.copy(mean).lerp(warm, .5 + .5 * Math.sin(x * 1.7 + 1.1 * Math.sin(y * 1.3))).lerp(niche, .95 * cleft(x, y)), x, y);
  const corner = (x, y, z, tint, tip = 0) => { at.push(x, y, z); colour.push(tint.r, tint.g, tint.b); const q = plain(x, y); dim.push(q.r, q.g, q.b); tips.push(tip); };
  // `tint(l, c)`: by the place in the shape itself; `tip(l)` the same.
  // The wall is only ever seen from before it and a little above: a facet that looks away is left out, unless the shape is a thin blade.
  const three = [0, 1, 2].map(() => new T.Vector3()), local = [0, 1, 2].map(() => new T.Vector3()), across = new T.Vector3(), down = new T.Vector3(), EYE = new T.Vector3(0, .3, .95);
  const put = (g, tint, matrix, tip, thin = false) => {
    const s = g.index ? g.toNonIndexed() : g, list = s.attributes.position;
    for (let i = 0; i < list.count; i += 3) {
      for (let k = 0; k < 3; k++) three[k].copy(local[k].fromBufferAttribute(list, i + k)).applyMatrix4(matrix);
      if (!thin && across.subVectors(three[1], three[0]).cross(down.subVectors(three[2], three[0])).dot(EYE) <= 0) continue;
      for (let k = 0; k < 3; k++) { if (typeof tint === "function") tint(local[k], c); else c.set(tint); far(c, three[k].x, three[k].y); corner(three[k].x, three[k].y, three[k].z, c, tip ? tip(local[k]) : 0); }
    }
    g.dispose();
  };
  const m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), n = new T.Vector3(), way = new T.Vector3(), size3 = new T.Vector3();
  const flat = (x, y, z, w, h, d, spin) => m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, spin), size3.set(w, h, d)).clone();

  // ---- The stones: broad, few in colour, lying over one another aslant ----
  let salt = 17;
  const rand = () => seed(++salt);
  put(new T.PlaneGeometry(26, 22), NEAR.niche, flat(0, 0, -.5, 1, 1, 1, 0));
  const stone = (i, j, wanted) => {
    const x = (i + .5 * rand()) * .68, y = (j + .65 * rand()) * .64, w = .6 + rand() * .26, h = .36 + rand() * .2, z = -.29 + rand() * .15, which = Math.floor(rand() ** 1.25 * STONES.length), spin = .42 + .48 * rand();
    if (!wanted(x, y)) return;
    // None reaches over a cleft: a stone too near is made smaller, or left out.
    let room = nearest(x, y) < 1.15 ? 0 : 1;
    for (const s of spots) if (Math.hypot(s.x - x, s.y - y) < 2.2) for (let a = 0; a < 20; a++) { const dx = s.x + 1.1 * (s.wide * 1.75 + .05) * Math.cos(a * .314) - x, dy = s.y + .1 + 1.1 * .32 * Math.sin(a * .314) - y; room = Math.min(room, .95 * Math.hypot((dx * Math.cos(spin) + dy * Math.sin(spin)) / w, (dy * Math.cos(spin) - dx * Math.sin(spin)) / h)); }
    if (room > .3) put(roughly(new T.IcosahedronGeometry(1, 0), .15, rand() * 16), STONES[which].getHex(), flat(x, y, z, w * room, h * room, .22, spin));
  };
  const middle = (x, y) => Math.abs(x) <= AREA.x && Math.abs(y) <= AREA.y && !corners(x, y), rim = (x, y) => !middle(x, y) && Math.abs(x) < AREA.x + 1 && Math.abs(y) < 3.5;
  for (let j = -8; j <= 8; j++) for (let i = -10; i <= 10; i++) stone(i, j, middle);
  // Around it, for a long low screen.
  for (let j = -6; j <= 6; j++) for (let i = -11; i <= 11; i++) if (Math.abs(i) > 3) stone(i, j, rim);
  // ---- The clefts: a dim hollow with a ledge in it, in small even facets ----
  const relief = (x, y) => {
    let z = -.24, best = 9;
    for (const s of spots) {
      const near = nearest(x, y), up = y - s.y, across = 1 - smooth((Math.abs(x - s.x) / s.wide - 1.35) / 1.1);
      if (Math.abs(x - s.x) > 1.2 || Math.abs(up) > .9 || near > best) continue;
      best = near;
      z = mix(-.3, mix(LEDGE.front, LEDGE.back, smooth((up + .04) / .08)) - .3 * smooth((-up - .1) / .28), across * (1 - smooth((up - .3) / .3)));
      z = Math.max(z, -.3);
    }
    return z;
  };
  const STEP = .058;
  for (const [w, s] of spots.entries()) {
    const half = Math.ceil((s.wide * 1.75 + .05) * 1.75 / STEP), knot = (i, j) => { const x = s.x + (i + (hash(i, j, w + 1) - .5) * .5) * STEP, y = s.y + .1 + (j + (hash(i, j, w + 4) - .5) * .5) * STEP; return [x, y, relief(x, y) + (hash(i, j, w + 7) - .5) * .022]; };
    const face = (a, b, d) => {
      const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, up = smooth(((a[2] + b[2] + d[2]) / 3 + .1) / .24);
      far(c.copy(niche).lerp(nicheLight, .8 * hash(Math.floor(x * 9), Math.floor(y * 9))).lerp(ledge, .75 * up), x, y);
      for (const k of [a, b, d]) corner(...k, c);
    };
    for (let j = -10; j < 10; j++) for (let i = -half; i < half; i++) {
      if (nearest(s.x + (i + .5) * STEP, s.y + .1 + (j + .5) * STEP) > 1.75) continue;
      const a = knot(i, j), b = knot(i + 1, j), d = knot(i, j + 1), e = knot(i + 1, j + 1);
      if ((i + j) % 2) { face(a, b, e); face(a, e, d); } else { face(a, b, d); face(b, e, d); }
    }
  }
  // ---- The face of the rock at a place, from the facets laid so far: its height, and in `n` the way it looks ----
  const BIN = .4, bins = new Map(), stones = at.length / 9;
  for (let t = 0; t < stones; t++) {
    const k = t * 9, xs = [at[k], at[k + 3], at[k + 6]], ys = [at[k + 1], at[k + 4], at[k + 7]];
    if (Math.max(...xs) - Math.min(...xs) > 4) continue;
    for (let i = Math.floor(Math.min(...xs) / BIN); i <= Math.floor(Math.max(...xs) / BIN); i++) for (let j = Math.floor(Math.min(...ys) / BIN); j <= Math.floor(Math.max(...ys) / BIN); j++) { const key = i * 999 + j; (bins.get(key) ?? bins.set(key, []).get(key)).push(k); }
  }
  const surface = (x, y) => {
    let best = -.45;
    n.copy(Z);
    for (const k of bins.get(Math.floor(x / BIN) * 999 + Math.floor(y / BIN)) ?? []) {
      const ax = at[k], ay = at[k + 1], az = at[k + 2], ux = at[k + 3] - ax, uy = at[k + 4] - ay, uz = at[k + 5] - az, vx = at[k + 6] - ax, vy = at[k + 7] - ay, vz = at[k + 8] - az, det = ux * vy - uy * vx;
      if (det < 1e-7) continue;
      const s = ((x - ax) * vy - (y - ay) * vx) / det, t = (ux * (y - ay) - uy * (x - ax)) / det;
      if (s < 0 || t < 0 || s + t > 1) continue;
      const z = az + s * uz + t * vz;
      if (z > best) { best = z; n.set(uy * vz - uz * vy, uz * vx - ux * vz, det).normalize(); }
    }
    return best;
  };

  // ---- What grows on it ----
  const pick = (list, k) => list[Math.floor(k * list.length * .999)];
  const grows = {
    // Small round lobes side by side, all of one pink: a soft crust.
    lobes(x, y, size, k) {
      const z = surface(x, y), base = tone(pick(pink, k), STONES[Math.floor(k * 37 % 5)], .1 + .5 * seed(k * 71)), many = 6 + Math.floor(k * 53 % 3);
      for (let i = 0; i < many; i++) { const a = k * 9 + i * 2.4, r = size * .42 * Math.sqrt(i), s = size * (.36 + .3 * seed(k * 50 + i)); put(roughly(new T.IcosahedronGeometry(1, 0), .12, k * 16 + i), c0.copy(base).multiplyScalar(.86 + .24 * seed(k * 31 + i)).getHex(), flat(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, z + size * .1, s, s * .78, s * .55, a)); }
    },
    // Little knobs, paler on top.
    knobs(x, y, size, k) { const z = surface(x, y), low = tone(pick(coral, k), paint.coralTip, .35), top = tone(paint.coralTip); for (let i = 0; i < 6; i++) { const a = i * 2.4 + k * 9, r = size * .5 * Math.sqrt(i) * .72, s = size * (.3 + .14 * seed(k * 50 + i)); put(new T.IcosahedronGeometry(1, 0), (v, o) => o.copy(low).lerp(top, .7 * smooth(v.z)), flat(x + Math.cos(a) * r, y + Math.sin(a) * r, z + s * .5, s, s, s, a)); } },
    // Green blades from one root, their ends going with the water.
    blades(x, y, size, k) {
      const z = surface(x, y) + .02, lean = (k - .5) * 2;
      for (let j = -3; j <= 3; j++) {
        const h = size * (.5 + .55 * seed(k * 40 + j)), w = size * (.05 + .05 * seed(k * 23 + j)), g = new T.PlaneGeometry(2, 1, 2, 5), a = g.attributes.position, low = tone(paint.kelp[(j + 3) % 4], violet, .25), top = tone(paint.kelp[(j + 3) % 4], paint.weed[1], .4);
        for (let i = 0; i < a.count; i++) { const t = a.getY(i) + .5; a.setXYZ(i, a.getX(i) * w * Math.sin(t * 2.95 + .1) + size * .07 * Math.sin(4 * t + j) * t, t * h, w * .6 * Math.abs(a.getX(i)) + size * .3 * t * t); }
        put(g, (v, o) => o.copy(low).lerp(top, clamp(v.y / h, 0, 1)), flat(x, y, z, 1, 1, 1, lean + j * .36), v => size * .1 * clamp(v.y / h, 0, 1) ** 2, true);
      }
    },
    // A small orange branch with pale ends.
    arms(x, y, size, k) {
      const z = surface(x, y) + size * .1, limb = (u, v, a, long, thick, left, tint, s) => {
        const du = Math.sin(a) * long, dv = Math.cos(a) * long;
        put(new T.CylinderGeometry(thick * .74, thick, long, 6, 1, true), tint.getHex(), flat(u + du / 2, v + dv / 2, z, 1, 1, 1, -a));
        put(new T.IcosahedronGeometry(thick * (left ? .8 : 1.05), 0), left ? tint.getHex() : paint.coralTip, flat(u + du, v + dv, z, 1, 1, 1, a));
        if (left) for (const side of [-1, 1]) limb(u + du, v + dv, a + side * (.3 + .55 * seed(s * 3 + side)), long * (.55 + .3 * seed(s * 5 + side)), thick * .77, left - 1, tint.clone().lerp(tone(paint.coralTip), .26), s * 2 + side + .7);
      };
      limb(x, y, (k * 7 % 1) * 1.6 - .8, size * .34, size * .085, 3, tone(pick(coral.slice(0, 3), k), brick, .15), k * 31);
    },
    // A thin dark red weed, forked.
    weed(x, y, size, k) {
      const low = tone(brick, violet, .45), top = tone(coral[0], brick, .2), limb = (from, along, long, thick, left, s) => {
        const base = m.compose(from, q.setFromUnitVectors(Y, along), size3.set(1, 1, 1)).clone();
        put(new T.CylinderGeometry(thick * .62, thick, long, 3, 1, true).translate(0, long / 2, 0), (v, o) => o.copy(low).lerp(top, clamp((3 - left + v.y / long) / 4, 0, 1)), base, v => size * .22 * clamp((3 - left + v.y / long) / 4, 0, 1));
        if (!left) return;
        const end = from.clone().addScaledVector(along, long);
        for (const side of [-1, 1]) limb(end, along.clone().applyAxisAngle(Z, side * (.3 + .3 * seed(s * 5.1 + side))).applyAxisAngle(Y, .5 * (seed(s * 7.7 + side) - .5)).normalize(), long * (.6 + .22 * seed(s * 2.3 + side)), thick * .72, left - 1, s * 2 + side + 1.7);
      };
      way.set((k * 37 % 1 - .5) * .9, .8, .35).normalize();
      limb(new T.Vector3(x, y, surface(x, y) - size * .04), way.clone(), size * .42, size * .03, 2, k * 31);
    },
    grain(x, y, size, k) { put(new T.IcosahedronGeometry(size, 0), k < .45 ? paint.coralTip : coral[Math.floor(k * 40 % 4)], flat(x, y, surface(x, y) + size * .3, 1, .85, .8, k * 30)); },
  };
  const c0 = new T.Color(), names = ["lobes", "grain", "lobes", "grain", "lobes", "blades", "grain", "lobes", "knobs", "grain", "lobes", "arms", "grain", "lobes", "grain", "weed"];
  const sizes = { lobes: [.12, .22], knobs: [.06, .1], blades: [.28, .46], arms: [.26, .38], weed: [.2, .34], grain: [.012, .032] };
  for (let i = 0; i < 700; i++) {
    const k = seed(i * 5.7 + 2), x = (seed(i * 1.31 + 8) * 2 - 1) * (AREA.x - .5), y = (seed(i * 2.17 + 4) * 2 - 1) * (AREA.y - .5), name = names[i % names.length], size = mix(...sizes[name], seed(i * 3.9)), tall = name === "blades" || name === "arms" || name === "weed";
    // What is large keeps well away from those who stand there, most of all what grows up from below them.
    if (corners(x, y) || nearest(x, y) < (name === "grain" ? 1.2 : 1.55) || tall && (nearest(x, y) < 1.9 || nearest(x, y + size) < 1.7)) continue;
    grows[name](x, y, size, k);
  }
  // The fine growth: a loose wreath of small lobes and grains round each cleft, and the same in a few places where nobody stands.
  const fine = (s, w, many, empty) => {
    for (let i = 0; i < many; i++) {
      const k = seed(i * 4.1 + w * 77), a = i * 2.39996, out = empty ? .25 + .75 * seed(i * 1.9 + w * 3) : 1 + .85 * seed(i * 1.9 + w * 3) ** 1.6, x = s.x + Math.cos(a) * out * (s.wide * 1.75 + .05), y = s.y + .1 + Math.sin(a) * out * .32, name = ["lobes", "grain", "lobes", "grain", "lobes", "knobs", "grain", "weed"][(i * 3 + w) % 8], up = y - s.y;
      if (!empty && (Math.abs(x - s.x) < s.wide * 1.45 && up > -.13 && up < .34 || name === "weed" && up < .05 && Math.abs(x - s.x) < s.wide * 1.7)) continue;
      grows[name](x, y, mix(...sizes[name], seed(i * 3.3 + w)) * ({ weed: .5, grain: .42, lobes: .36 }[name] ?? .32), k);
    }
    // Pale specks in the dim of it, no larger than a grain of salt.
    if (!empty) for (let i = 0; i < 26; i++) { const a = i * 2.4 + w, r = .95 * Math.sqrt(seed(i * 2.7 + w * 5)), x = s.x + Math.cos(a) * r * (s.wide * 1.75 + .05), y = s.y + .12 + Math.sin(a) * r * .3; if (Math.abs(x - s.x) > s.wide * 1.2 || y - s.y > .26) grows.grain(x, y, .004 + .005 * seed(i), .5 + .5 * seed(i * 3)); }
  };
  spots.forEach((s, w) => fine(s, w, 74));
  EMPTY.filter(e => nearest(e.x, e.y) > 2).forEach((e, w) => fine({ ...e, wide: .12 }, w + 9, 34, true));
  const g = new T.BufferGeometry();
  for (const [name, list, size] of [["position", at, 3], ["color", colour, 3], ["dim", dim, 3], ["tip", tips, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size));
  g.computeVertexNormals();
  return { geometry: g, surface };
}
// How it is painted. `soft`: 0 sharp, 1 out of focus: every small field and facet runs into its neighbours. It is one drawing either way.
export function rockMaterial(clock, soft = { value: 0 }) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { clock, soft });
    s.vertexShader = `uniform float clock; attribute vec3 dim; attribute float tip; varying vec3 blurred;\n${s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position; blurred = dim;
      transformed.xy += tip * vec2(sin(clock * .9 + position.x * 2.3 + position.y * 1.4), .35 * sin(clock * .7 + position.x * 3.1));`)}`;
    s.fragmentShader = `uniform float soft; varying vec3 blurred;\n${s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight = mix(outgoingLight, blurred * 1.02, soft);\n#include <opaque_fragment>`)}`;
  };
  return material;
}
