// The two anemones of Yaeyama's second chapter, built from broad facets because no free model covers them: one with long
// tentacles and violet tips (Radianthus crispa), one like a folded carpet (Stichodactyla gigantea).
// Each is one mesh and one draw; the tentacles move in the shader. +Y is up, the foot stands on y = 0.
import * as T from "./runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

const { PI, sin, cos, sqrt, min, max, hypot } = Math, TAU = PI * 2, GOLDEN = 2.399963;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function builder() {
  const place = [], tint = [], sway = [], known = new Map();
  const rgb = c => { if (Array.isArray(c)) return c; if (!known.has(c)) known.set(c, new T.Color(c).toArray()); return known.get(c); };
  const it = {
    blend: (a, b, t) => rgb(a).map((v, i) => mix(v, rgb(b)[i], t)),
    // A corner is [x, y, z, how far it swings, its beat].
    tri(...corners) { const c = rgb(corners.pop()); for (const v of corners) { place.push(v[0], v[1], v[2]); sway.push(v[3] ?? 0, v[4] ?? 0); tint.push(...c); } },
    quad(p, q, r, s, c) { it.tri(p, q, r, c); it.tri(p, r, s, c); },
    // Rings of corners joined into a tapering tube that ends in a point.
    tube(rings, tip, colours) {
      const n = rings[0].length;
      for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; it.quad(rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k], colours[i - 1]); }
      for (let j = 0; j < n; j++) it.tri(rings.at(-1)[(j + 1) % n], rings.at(-1)[j], tip, colours.at(-1));
    },
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(place, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); g.setAttribute("sway", new T.Float32BufferAttribute(sway, 2));
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
    },
  };
  return it;
}
// A ring of n corners about `at`, square to `way`.
function ring(at, way, r, n, swing, beat) {
  const w = new T.Vector3(...way).normalize(), a = new T.Vector3(0, 0, 1).cross(w); if (a.lengthSq() < .01) a.set(1, 0, 0); a.normalize(); const b = w.clone().cross(a);
  return Array.from({ length: n }, (_, j) => { const t = j / n * TAU, c = cos(t) * r, s = sin(t) * r; return [at[0] + a.x * c + b.x * s, at[1] + a.y * c + b.y * s, at[2] + a.z * c + b.z * s, swing, beat]; });
}

// `swing`: how far a free tip travels, in units of the model. The water runs along x; every tentacle keeps its own beat.
// `guest` is a fish among the tentacles: (x, y, z, how wide it needs). They lean out of its way.
function material(name, { swing, pace, margin }) {
  const u = { anemoneTime: { value: 0 }, anemoneCalm: { value: 0 }, anemoneGuest: { value: new T.Vector4(0, 0, 0, 0) } };
  const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  m.name = name; m.customProgramCacheKey = () => name + "-1";
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 sway;uniform float anemoneTime,anemoneCalm;uniform vec4 anemoneGuest;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      {float t=anemoneTime*${pace.toFixed(3)},live=1.0-.85*anemoneCalm,far=sway.x;
      // A slow swell goes over the whole animal; on top of it each one feels about by itself.
      float swell=sin(t-position.x*1.6-position.z*.7);
      transformed.x+=far*${swing.toFixed(3)}*live*(.75*swell+.35*sin(t*1.7+sway.y));
      transformed.z+=far*${swing.toFixed(3)}*live*(.30*swell+.45*cos(t*1.3+sway.y*1.7));
      transformed.y+=far*${(swing * .3).toFixed(3)}*live*sin(t*1.1+sway.y);
      ${margin ? `float rim=smoothstep(.45,1.0,length(position.xz)/${margin.toFixed(3)}),turn=atan(position.z,position.x);transformed.y+=rim*.040*live*sin(t*1.25+turn*4.0);` : ""}
      if(anemoneGuest.w>0.0){vec3 off=transformed-anemoneGuest.xyz;off.y*=.55;float d=length(off),push=.8*max(0.0,anemoneGuest.w-d)*min(1.0,far*1.6);vec2 way=off.xz/max(length(off.xz),.02);transformed.xz+=way*push;transformed.y-=push*.25;}}`);
    // Light through soft flesh: the shaded sides keep their own colour instead of going olive.
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.26;diffuseColor.rgb*=.76;");
  };
  return { m, u };
}
function living(name, geometry, look, extra) {
  const { m, u } = material(name, look), mesh = new T.Mesh(geometry, m), node = new T.Group(); node.name = name; mesh.name = name; mesh.receiveShadow = true; mesh.scale.setScalar(extra.scale); node.add(mesh);
  // The box is the resting one; a little room for the swing.
  geometry.boundingSphere.radius *= 1.15;
  // Where a fish of yaeyama2-fish.mjs is just now, seen from the anemone: a little ahead of its middle, as its face is the widest.
  const stay = fish => { const { length, body } = fish.userData, p = (fish.updateWorldMatrix(true, true), body).localToWorld(new T.Vector3(0, 0, length * .10)); node.updateWorldMatrix(true, false); node.worldToLocal(p); return { x: p.x, y: p.y, z: p.z, wide: length * .44 }; };
  const set = o => { if (!o || typeof o !== "object") return; if (typeof o.calm === "number") u.anemoneCalm.value = clamp(o.calm, 0, 1); if ("guest" in o) { const g = o.guest?.isObject3D ? stay(o.guest) : o.guest; g ? u.anemoneGuest.value.set(g.x / extra.scale, g.y / extra.scale, g.z / extra.scale, (g.wide ?? .3) / extra.scale) : u.anemoneGuest.value.set(0, 0, 0, 0); } };
  set({ calm: extra.calm ?? 0 });
  Object.assign(node.userData, {
    mesh, size: extra.size, nest: extra.nest, set,
    setTime(t) { u.anemoneTime.value = t; },
    // { calm: 0..1 } stills it; { guest } makes room for a fish: the fish itself, or {x, y, z, wide}, or null when it has gone.
    // A fish that moves is named every time; what is not named stays as it was.
    update(dt, state) { set(state); u.anemoneTime.value += min(dt, .1); },
    dispose() { geometry.dispose(); m.dispose(); },
  });
  return node;
}

// ---- Long tentacles: a mop on a low foot, each arm long, pointed and violet at its end ----
// Built 1 across from tip to tip; `size` is that width in game units.
export function createLongAnemone({ colours: C, size = 1.75, calm = 0 }) {
  const b = builder(), arms = 126, sides = 4;
  const disc = r => .10 + .075 * (1 - r * r);
  // The foot and the mouth disc.
  const N = 12, circle = (r, y) => Array.from({ length: N }, (_, j) => [cos(j / N * TAU) * r, y, sin(j / N * TAU) * r]);
  const foot = [circle(.17, 0), circle(.185, .05), circle(.27, .105), circle(.15, .155)], shades = [C.foot, C.foot, C.disc];
  for (let i = 1; i < foot.length; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; b.quad(foot[i - 1][k], foot[i - 1][j], foot[i][j], foot[i][k], shades[i - 1]); }
  for (let j = 0; j < N; j++) b.tri(foot[3][(j + 1) % N], foot[3][j], [0, .165, 0], C.mouth);
  for (let i = 0; i < arms; i++) {
    // Even over the disc, more of them toward its edge; the inner ones stand, the outer ones lie outward.
    const q = (i + .5) / arms, r = mix(.055, .265, sqrt(q)), a = i * GOLDEN, lean = mix(.02, .98, q ** 1.1) + (seed(i) - .5) * .28, long = mix(.25, .32, seed(i * 3.1)) * mix(.92, 1.08, q), turn = a + (seed(i * 5.7) - .5) * .6, curl = (seed(i * 2.3) - .5) * 1.5;
    const beat = seed(i * 9.1) * TAU, warm = seed(i * 4.7), at = [cos(a) * r, disc(r / .27) - .02, sin(a) * r], rings = [], S = 5;
    let p = [...at], way = [0, 1, 0];
    for (let k = 0; k <= S; k++) {
      // It rises, leans out and droops toward the tip.
      const t = k / S, tip = lean + t * t * mix(.35, .95, q), dir = turn + curl * t; way = [sin(tip) * cos(dir), cos(tip), sin(tip) * sin(dir)];
      if (k) p = p.map((v, x) => v + way[x] * long / (S + .6));
      if (p[1] < .03) p[1] = .03;
      rings.push(ring(p, way, .0205 * mix(1, .62, t ** 1.6), sides, t ** 1.5, beat));
    }
    const body = [0, .25, .5, .75].map(t => b.blend(b.blend(C.low, C.arm, .3 + t), C.pale, warm * .4)), tip = p.map((v, x) => v + way[x] * long * .13);
    b.tube(rings, [...tip, 1.12, beat], [body[0], body[1], body[2], body[3], C.near, C.tip]);
  }
  return living("anemone-long", b.geometry(), { swing: .052, pace: .85 }, { scale: size, size, calm, nest: new T.Vector3(0, .27 * size, 0) });
}

// ---- A carpet: a broad disc whose edge folds up and down, covered with short blunt tentacles ----
export function createCarpetAnemone({ colours: C, size = 1.6, calm = 0 }) {
  const b = builder(), R = .5, stubs = 430;
  // The folds grow toward the edge. `way` around, r from 0 to 1.
  const edge = a => 1 + .060 * sin(a * 5 + .6) + .035 * sin(a * 3 - 1.1), fold = (a, r) => smooth(.42, 1, r) * (.066 + .062 * sin(a * 6 + .4) + .030 * sin(a * 9 + 2));
  const top = (a, r) => { const d = R * r * edge(a); return [cos(a) * d, .105 + .05 * smooth(0, .45, r) - .055 * smooth(.55, 1, r) + fold(a, r), sin(a) * d]; };
  const N = 48, rows = [0, .14, .34, .55, .76, .92, 1];
  const shade = r => r < .14 ? b.blend(C.mouth, C.heart, .25) : b.blend(C.heart, C.under, smooth(.2, .9, r));
  for (let j = 0; j < N; j++) {
    const a = j / N * TAU, c = (j + 1) / N * TAU;
    for (let i = 1; i < rows.length; i++) b.quad(top(c, rows[i - 1]), top(a, rows[i - 1]), top(a, rows[i]), top(c, rows[i]), shade(rows[i - 1]));
    // The skirt under the folds, down to the foot.
    const low = w => { const p = top(w, .80); return [p[0], max(.012, p[1] - .055), p[2]]; }, foot = w => [cos(w) * .24, 0, sin(w) * .24];
    b.quad(top(c, 1), top(a, 1), low(a), low(c), C.skirt); b.quad(low(c), low(a), foot(a), foot(c), C.skirt);
  }
  for (let i = 0; i < stubs; i++) {
    const q = (i + .5) / stubs, r = mix(.13, 1.0, sqrt(q)), a = i * GOLDEN, at = top(a, r), out = top(a, min(1.02, r + .02)), beat = seed(i * 9.1) * TAU;
    // Each stands square to the fold it grows on and leans out a little at the edge.
    const e = .05, p = top(a + e, r), s = [p[0] - at[0], p[1] - at[1], p[2] - at[2]], o = [out[0] - at[0], out[1] - at[1], out[2] - at[2]], up = new T.Vector3(...s).cross(new T.Vector3(...o)).normalize(); if (up.y < 0) up.negate();
    const lean = .15 + .75 * smooth(.8, 1, r); up.x += cos(a) * lean + (seed(i) - .5) * .5; up.z += sin(a) * lean + (seed(i * 3.3) - .5) * .5; up.normalize();
    const way = up.toArray(), long = mix(.046, .062, seed(i * 5.1)) * mix(.85, 1.1, r), wide = .0185, along = k => at.map((v, x) => v + way[x] * long * k);
    const rim = smooth(.62, .95, r + (seed(i * 7.7) - .5) * .12), low = b.blend(C.heart, C.rimLow, rim), high = b.blend(C.stub, C.rim, rim), cap = b.blend(C.stubTip, C.rimTip, rim);
    b.tube([ring(along(-.15), way, wide * .8, 4, 0, beat), ring(along(.72), way, wide, 4, .8, beat)], [...along(1.08), 1, beat], [b.blend(low, high, .55 + .3 * seed(i * 2.9)), cap]);
  }
  return living("anemone-carpet", b.geometry(), { swing: .016, pace: 1.15, margin: R }, { scale: size, size, calm, nest: new T.Vector3(0, .20 * size, 0) });
}
