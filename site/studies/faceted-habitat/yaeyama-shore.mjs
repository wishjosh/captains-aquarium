// Things of the Yaeyama shore that no free model covers, built from broad facets: a small giant clam, a blue star,
// getto (shell ginger) and the edge of a field. The colours come from outside. +Y is up, each stands on y = 0.
// Every piece is one mesh with one material, so a clone shares both and costs one more draw.
import * as T from "./runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

const { PI, sin, cos, abs, min, max, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// Triangles with their own colours. A corner may carry a second place, for the shape the mesh turns into.
function builder() {
  const place = [], moved = [], colours = [], known = new Map();
  const rgb = c => { if (Array.isArray(c)) return c; if (!known.has(c)) known.set(c, new T.Color(c).toArray()); return known.get(c); };
  const it = {
    rgb, shade: (c, k) => rgb(c).map(v => v * k), blend: (a, b, t) => between(rgb(a), rgb(b), t),
    // Corners are [x,y,z] or { a, b }: before and after.
    tri(p, q, r, c, d = c, e = c) {
      [[p, c], [q, d], [r, e]].forEach(([v, tint]) => { const a = v.a ?? v, b = v.b ?? v; place.push(...a); moved.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]); colours.push(...rgb(tint)); });
    },
    quad(p, q, r, s, c) { it.tri(p, q, r, c); it.tri(p, r, s, c); },
    // Rings of equal length, joined; `cap` closes the last one to a point.
    tube(rings, tint, cap) {
      const n = rings[0].length;
      for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; it.quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j], tint(i - 1, j)); }
      if (cap) for (let j = 0; j < n; j++) it.tri(rings.at(-1)[j], rings.at(-1)[(j + 1) % n], cap, tint(rings.length - 1, j));
    },
    // A small cut-gem shape: buds and bumps.
    gem(at, r, tint, tip = tint, axis = [0, 1, 0], long = 1) {
      const up = new T.Vector3(...axis).normalize(), side = new T.Vector3(abs(up.y) > .9 ? 1 : 0, abs(up.y) > .9 ? 0 : 1, 0).cross(up).normalize(), other = up.clone().cross(side);
      const ring = [0, 1, 2, 3, 4].map(i => add(add(at, side.toArray(), r * cos(i * PI * .4)), other.toArray(), r * sin(i * PI * .4)));
      const top = add(at, up.toArray(), r * long), low = add(at, up.toArray(), -r * long);
      for (let i = 0; i < 5; i++) { it.tri(ring[i], ring[(i + 1) % 5], top, tip); it.tri(ring[(i + 1) % 5], ring[i], low, tint); }
    },
    geometry(morph) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
      if (morph) { g.morphAttributes.position = [new T.Float32BufferAttribute(moved, 3)]; g.morphTargetsRelative = true; }
      g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    },
  };
  return it;
}
const matte = () => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
function wrap(name, mesh, data) {
  const node = new T.Group(); node.name = name; node.add(mesh);
  Object.assign(node.userData, { mesh, dispose() { mesh.geometry.dispose(); mesh.material.dispose(); } });
  // Copied with its getters, so that `open` stays live.
  Object.defineProperties(node.userData, Object.getOwnPropertyDescriptors(data));
  return node;
}

// ---- The boring giant clam (Tridacna crocea): an oval, deeply waved shell, hinge down and lips up, long way along x ----
// One length across at scale 1. `tint` picks the lips: 0 blue, 1 teal, 2 violet.
export function createClam({ colours: C, young = false, tint = 0, length = young ? .3 : .95 }) {
  const b = builder(), S = young ? 30 : 50, rows = young ? 4 : 6, folds = young ? 4 : 5, lip = C.lips[tint % C.lips.length];
  const turn = (p, side, open) => { const a = side * .2 * open, y = p[1] - .03; return [p[0], .03 + y * cos(a) - p[2] * sin(a), y * sin(a) + p[2] * cos(a)]; };
  // side: which half. s: along the rim from hinge end to hinge end. v: from the beak (0) to the rim (1).
  const wave = s => cos((s - .5) * folds * 2 * PI) * sin(PI * s) ** .6;
  const shell = (side, s, v, inner = 0) => {
    const a = mix(-.75, PI + .75, s), end = sin(PI * s) ** .6, w = wave(s), k = 1 + .045 * side * w - inner * .03;
    const rim = [cos(a) * .5 * k, .31 + sin(a) * .31 * k], step = inner ? 0 : (young ? .026 : .016) * (Math.round(v * rows) % 2 ? 1 : -.2) * end * (v > .2 && v < .99 ? 1 : 0);
    return [mix(.05, rim[0], v), mix(.02, rim[1], v), side * (.012 + (.25 - inner * .05) * sin(PI * .985 * v ** .8) * (.3 + .7 * end) + step - inner * .012) + .075 * w * v * v];
  };
  const both = (side, s, v, inner) => { const p = shell(side, s, v, inner); return { a: turn(p, side, .03), b: turn(p, side, 1) }; };
  for (const side of [-1, 1]) {
    const face = (p, q, r, s, c) => side > 0 ? b.quad(p, q, r, s, c) : b.quad(s, r, q, p, c);
    for (let i = 0; i < S; i++) {
      const s = i / S, e = (i + 1) / S, w = wave((s + e) / 2) * side;
      for (let j = 0; j < rows; j++) face(both(side, e, j / rows), both(side, s, j / rows), both(side, s, (j + 1) / rows), both(side, e, (j + 1) / rows),
        b.blend(b.blend(C.shellShade, C.shell, clamp(.25 + .75 * (j + .5) / rows + .22 * w, 0, 1)), C.band, j % 2 ? .3 : 0));
      face(both(side, e, 1), both(side, s, 1), both(side, s, 1, 1), both(side, e, 1, 1), C.rim);
      face(both(side, e, 1, 1), both(side, s, 1, 1), both(side, s, .55, 1), both(side, e, .55, 1), C.inside);
    }
    // The soft lips: drawn in between the halves when shut, laid in waves over the rim when open.
    // Rows from the inside of the shell over the rim to the slit in the middle, which both halves share.
    const M = young ? 24 : 44, soft = (s, j) => {
      const a = mix(-.75, PI + .75, s), way = [cos(a) * .8, sin(a), 0], ruffle = i => cos(i * PI) * .5, n = Math.round((s - .06) / .88 * M), end = sin(PI * clamp((s - .06) / .88, 0, 1)) ** .5;
      const z = .075 * wave(s), rim = turn(shell(side, s, 1, 1), side, 1), low = shell(side, s, .9, 1), mid = [mix(.05, cos(a) * .5, .9), mix(.02, .31 + sin(a) * .31, .9), z];
      const reach = [0, 1, .8, .28, 0][j], top = [mix(mid[0], rim[0], reach), mix(mid[1], rim[1], reach), mix(z, rim[2], reach)];
      const shut = j === 0 ? turn(shell(side, s, .6, 1), side, .03) : between(mid, low, reach * .6);
      const wide = j === 0 ? add(rim, way, .006) : j === 1 ? add(add(top, way, .02 * end), [0, 0, side * (.05 + .02 * ruffle(n)) * end]) : j === 2 ? add(add(top, way, (.05 + .008 * ruffle(n)) * end), [0, 0, side * .012 * end]) : j === 3 ? add(top, way, .035 * end) : add(mid, way, -.03 * end);
      return { a: shut, b: wide };
    };
    for (let i = 0; i < M; i++) {
      const s = .06 + .88 * i / M, e = .06 + .88 * (i + 1) / M, band = (j, c) => face(soft(e, j), soft(s, j), soft(s, j + 1), soft(e, j + 1), c);
      band(0, lip.deep); band(1, lip.edge); band(2, i % 2 ? lip.main : b.blend(lip.main, lip.edge, .14)); band(3, i % 2 ? lip.deep : b.blend(lip.deep, lip.main, .3));
      // A line of bright dots along the lips.
      if (i % 3 === 1) {
        const spot = key => { const p = (t, u) => between(between(soft(s, 2)[key], soft(e, 2)[key], t), between(soft(s, 3)[key], soft(e, 3)[key], t), u), up = key === "b" ? .006 : 0; return [[.1, .5], [.5, .22], [.9, .5], [.5, .78]].map(([t, u]) => add(p(t, u), [0, up, 0])); }, f = spot("a"), g = spot("b");
        const q = f.map((v, k) => ({ a: v, b: g[k] })); face(q[0], q[1], q[2], q[3], lip.edge);
      }
    }
  }
  const mesh = new T.Mesh(b.geometry(true), matte()); mesh.name = "clam"; mesh.scale.setScalar(length); mesh.updateMorphTargets();
  let open = 0, time = tint * 2.1;
  const set = v => { open = clamp(v, 0, 1); mesh.morphTargetInfluences[0] = open; };
  set(0);
  return wrap("clam", mesh, {
    length, set,
    get open() { return open; },
    // 'breathe' (default): slowly wide and shut again. 'open' and 'shut' go there and stay. { open: 0..1 } sets it at once.
    update(dt, state = "breathe") {
      if (typeof state?.open === "number") return set(state.open);
      time += dt;
      // Wide for a while, shut for a moment.
      const goal = state === "open" ? .94 + .06 * sin(time * 1.4) : state === "shut" ? 0 : smooth(.5 + 1.1 * sin(time * .8)) * (.95 + .05 * sin(time * 2.3));
      set(mix(open, goal, 1 - Math.exp(-dt * (goal < open ? 3.4 : 2.2))));
    },
  });
}

// ---- The blue star (Linckia laevigata): five long round arms from a small middle. `size`: across ----
export function createBlueStar({ colours: C, size = 1.3 }) {
  const b = builder(), rings = 8, sides = 8, bend = [.16, -.22, .1, .26, -.14], long = [1, .93, 1.04, .96, 1];
  for (let i = 0; i < 5; i++) {
    // The middle of the arm at t, lying still and with its tip lifted and turned.
    const spine = (t, up) => { const a = i * PI * .4 + .3 + bend[i] * t * t * (up ? 1.7 : 1), r = .5 * long[i] * t; return [sin(a) * r, .066 + (up ? .075 * (i % 2 ? .5 : 1) * max(0, t - .45) ** 1.3 * 2.6 : 0) - .008 * t, cos(a) * r]; };
    const ring = (t, up) => {
      const p = spine(t, up), q = spine(t + .02, up), dx = q[0] - p[0], dz = q[2] - p[2], d = hypot(dx, dz), tip = clamp((t - .86) / .14, 0, 1), r = .078 * (1 - .1 * t) * Math.sqrt(max(.04, 1 - tip * tip * .92)) * (1 + .22 * max(0, 1 - t * 5));
      return Array.from({ length: sides }, (_, j) => { const a = (j + .5) / sides * 2 * PI, u = cos(a) * r, h = sin(a) * r * (sin(a) < 0 ? .75 : .95); return [p[0] - dz / d * u, p[1] + h, p[2] + dx / d * u]; });
    };
    const at = [0, .16, .32, .48, .64, .78, .9, .97, 1].map(t => { const a = ring(t, false), up = ring(t, true); return a.map((p, j) => ({ a: p, b: up[j] })); });
    b.tube(at, (r, j) => { const high = sin((j + 1) / sides * 2 * PI); return b.blend(high > .3 ? C.top : high > -.3 ? C.side : C.under, C.tip, r > rings - 3 ? .5 : 0); }, { a: add(spine(1.012, false), [0, 0, 0]), b: spine(1.012, true) });
    // Paler grains scattered along the back of each arm.
    for (let n = 0; n < 9; n++) {
      const t = .12 + n * .088, a = PI * (.5 + (seed(n * 3 + i * 7) - .5) * .8), r = .078 * (1 - .1 * t);
      const spot = up => { const p = spine(t, up), q = spine(t + .02, up), d = hypot(q[0] - p[0], q[2] - p[2]), x = -(q[2] - p[2]) / d, z = (q[0] - p[0]) / d; return [k => add(p, [x * cos(a) * r * k, sin(a) * r * .95 * k, z * cos(a) * r * k]), x, z, (q[0] - p[0]) / d, (q[2] - p[2]) / d]; };
      const [f, x, z, u, w] = spot(false), [g, x2, z2, u2, w2] = spot(true), wide = .013 + .006 * seed(n + i * 11), one = (h, k, sx, sz, fx, fz, a2) => add(h(.94), [sx * cos(a2) * wide * sin(a) + fx * sin(a2) * wide, -cos(a) * cos(a2) * wide, sz * cos(a2) * wide * sin(a) + fz * sin(a2) * wide]);
      const rim = [0, 1, 2, 3, 4].map(k => ({ a: one(f, k, x, z, u, w, k * PI * .4), b: one(g, k, x2, z2, u2, w2, k * PI * .4) })), top = { a: f(1.13), b: g(1.13) };
      for (let k = 0; k < 5; k++) b.tri(rim[k], rim[(k + 1) % 5], top, C.grain);
    }
  }
  const lid = Array.from({ length: 10 }, (_, j) => { const a = (j * .2 + .3 / PI) * PI, r = j % 2 ? .105 : .1; return [sin(a) * r, .125, cos(a) * r]; });
  for (let j = 0; j < 10; j++) b.tri(lid[j], lid[(j + 1) % 10], [0, .152, 0], C.top);
  const mesh = new T.Mesh(b.geometry(true), matte()); mesh.name = "blue-star"; mesh.scale.setScalar(size); mesh.updateMorphTargets();
  let time = 0;
  return wrap("blue-star", mesh, {
    size,
    // Very slow: the arm tips feel about. 'still' lays them down.
    update(dt, state) { time += dt; const goal = state === "still" ? 0 : .5 - .5 * cos(time * .55); mesh.morphTargetInfluences[0] = mix(mesh.morphTargetInfluences[0], goal, 1 - Math.exp(-dt * 3)); },
  });
}

// ---- Getto ----
// A long broad leaf that rises from `from` toward `around` and bends over by its own weight.
function leaf(b, C, from, around, length, wide, rise, sag, n) {
  const spans = 5, out = [cos(around), 0, sin(around)], over = [-sin(around), 0, cos(around)], tone = C.leaf[n % C.leaf.length];
  const rib = t => add(add(from, out, length * (cos(rise) * t + .1 * t * t)), [0, length * (sin(rise) * t - sag * t * t), 0]);
  const half = t => wide * (t < .12 ? .25 + t * 3.6 : max(0, 1 - ((t - .42) / .58) ** 2 * (t > .42 ? 1 : .8)) ** .75);
  for (let i = 0; i < spans; i++) {
    const t = i / spans, u = (i + 1) / spans, p = rib(t), q = rib(u);
    for (const side of [-1, 1]) {
      const edge = (o, w) => add(add(o, over, side * w), [0, w * .34, 0]), c = b.shade(b.blend(tone, C.light, t * .3 + (side > 0 ? .16 : 0)), 1);
      if (i === spans - 1) b.tri(p, side > 0 ? q : edge(p, half(t)), side > 0 ? edge(p, half(t)) : q, c);
      else b.quad(p, q, edge(q, half(u)), edge(p, half(t)), c);
      // The pale rib, a little above the fold.
      const r = wide * .07, lift = v => add(v, [0, .006 + r * .4, 0]);
      if (i < spans - 1) b.quad(lift(p), lift(q), add(lift(q), over, side * r * (1 - u)), add(lift(p), over, side * r * (1 - t)), C.rib);
    }
  }
}
function stemOf(b, C, from, lean, around, tall, thick) {
  const at = t => add(from, [cos(around) * lean * t * t, tall * t, sin(around) * lean * t * t]);
  b.tube([0, .33, .67, 1].map(t => [0, 1, 2, 3, 4].map(i => add(at(t), [cos(i * PI * .4) * thick * (1 - .45 * t), 0, sin(i * PI * .4) * thick * (1 - .45 * t)]))), r => r ? C.stem : C.stemLow, at(1.02));
  return at;
}
function seedling(b, C, x = 0, z = 0, turn = 0, k = 1) {
  const at = stemOf(b, C, [x, 0, z], .05 * k, turn, .5 * k, .034 * k);
  // Two ranks, one leaf after another on either side of the stem, the last nearly upright.
  [[.34, 0, .44, .74], [.58, PI, .5, .86], [.8, .1, .48, 1.0], [1, PI + .1, .42, 1.22]].forEach(([t, side, long, rise], i) => leaf(b, C, at(t), turn + side, long * k, .092 * k, rise, .34, i));
}
export function createGetto({ colours: C, young = false, roots = true, turn = .35 }) {
  const b = builder();
  if (young) {
    seedling(b, C, 0, 0, turn);
    // What goes into the hole: a small ball of earth with a few roots, below y = 0.
    if (roots) { const ring = (y, r) => [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * 2 * PI, k = r * (.9 + .2 * seed(i + y * 40)); return [cos(a) * k, y, sin(a) * k]; }); b.tube([ring(0, .07), ring(-.05, .12), ring(-.13, .1)], r => r ? C.soilDark : C.soil, [0, -.18, 0]); for (let j = 0; j < 7; j++) b.tri(ring(0, .07)[(j + 1) % 7], ring(0, .07)[j], [0, .012, 0], C.soil); }
  } else {
    const stems = 7;
    for (let i = 0; i < stems; i++) {
      const around = i * 2.4 + turn, centre = i === 0, tall = centre ? 2.35 : mix(1.65, 2.2, seed(i * 3.3)), at = stemOf(b, C, [cos(around) * (centre ? 0 : .16), 0, sin(around) * (centre ? 0 : .16)], centre ? .15 : .55, around, tall, .045);
      for (let j = 0; j < 7; j++) { const t = .3 + j * .115; leaf(b, C, at(min(t, 1)), around + PI / 2 + (j % 2 ? PI : 0) + (seed(i * 9 + j) - .5) * .5, mix(.8, 1.02, seed(i + j * 5)), .15, .62 + j * .09, .42, i + j); }
      if (i > 3) continue;
      // The flowers hang in a string from the tip: closed white buds with a rosy point; the first ones are open, yellow inside.
      const top = at(1), way = [cos(around), 0, sin(around)], arc = t => add(add(top, way, .4 * sin(min(1, t * 1.25) * PI * .5)), [0, .2 * sin(t * PI * .8) - .5 * t * t, 0]);
      b.tube([0, .25, .5, .75, 1].map(t => [0, 1, 2].map(k => add(arc(t), [cos(k * 2.1) * .014, 0, sin(k * 2.1) * .014]))), () => C.stalk, arc(1.02));
      for (let k = 0; k < 13; k++) {
        const t = .3 + k * .058, side = (k % 2 ? 1 : -1) * .062 * (1.25 - t * .6), p = add(add(arc(t), [-way[2], 0, way[0]], side), [0, -.03, 0]), open = k < 4;
        b.gem(p, open ? .062 : .05, C.flower, open ? C.flower : C.blush, [-way[2] * side * 5, -1, way[0] * side * 5], open ? 1.15 : 1.6);
        if (open) b.gem(add(p, [way[0] * .03, -.055, way[2] * .03]), .036, C.lip, C.lipRed, [way[0], -.5, way[2]], 1.1);
      }
    }
  }
  const mesh = new T.Mesh(b.geometry(), matte()), clock = { value: 0 }, wind = { value: 1 }, tall = young ? 1 : 2.9; mesh.name = "getto";
  sway(mesh, clock, wind, tall);
  return wrap("getto", mesh, {
    height: mesh.geometry.boundingBox.max.y, young,
    // A light wind; 'rain' shakes it more.
    update(dt, state) { wind.value = mix(wind.value, state === "rain" ? 2.2 : 1, 1 - Math.exp(-dt * 3)); clock.value += dt * (state === "rain" ? 1.9 : 1); },
  });
}
// The higher the corner, the further it goes with the wind; what stands on the ground stays.
function sway(mesh, clock, wind, tall) {
  mesh.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { life_clock: clock, life_wind: wind });
    s.vertexShader = "uniform float life_clock,life_wind;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      { float h = max(position.y, 0.) / ${tall.toFixed(2)}; vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        transformed.x += life_wind * h * h * .05 * ${tall.toFixed(2)} * sin(life_clock * 1.5 + o.x * .9 + o.z * .7 + position.z * .8);
        transformed.z += life_wind * h * h * .03 * ${tall.toFixed(2)} * sin(life_clock * 1.9 + o.x * 1.3 + position.x * 1.1); }`);
  };
  mesh.material.customProgramCacheKey = () => "yaeyama-sway-" + tall;
}

// ---- The edge of a field: rows of cane on red earth behind, a bare strip for the getto at z = 0, grass down to the sand in front ----
// `spots`: where the seedlings go. `row: true` stands a grown row of seedlings between the spots.
export function createField({ colours: C, width = 9 }) {
  const b = builder(), half = width / 2, columns = Math.round(width * 2);
  // Across the land: [z, height, colour], from the back of the field to the sand.
  const lines = [[-4.2, .1], [-3.75, .3], [-3.3, .08], [-2.85, .3], [-2.4, .08], [-1.95, .3], [-1.5, .08], [-1.05, .24], [-.6, .04], [0, 0], [.55, 0], [.85, .06], [1.5, -.14], [2.3, -.46], [3, -.68], [3.8, -.74]];
  const tint = i => i < 8 ? (i % 2 ? C.soilDark : C.soil) : i < 11 ? C.earth : i < 14 ? C.grass[i % C.grass.length] : C.sand;
  const at = (i, j) => { const [z, y] = lines[i], flat = i === 9 || i === 10; return [mix(-half, half, j / columns), y + (flat ? 0 : (seed(i * 17 + j * 5.3) - .5) * .07), z + (seed(i * 7 + j * 3.1) - .5) * (flat ? .05 : .16)]; };
  for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < columns; j++) {
    const c = b.shade(tint(i), .96 + .08 * seed(i * 31 + j * 7));
    b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), c);
  }
  // Tufts along the grass.
  for (let n = 0; n < width * 4; n++) {
    const x = mix(-half, half, seed(n * 3.7)), z = mix(.95, 2.3, seed(n * 5.9)), y = z < 1.5 ? mix(.05, -.14, (z - .85) / .65) : mix(-.14, -.46, (z - 1.5) / .8);
    for (let k = 0; k < 3; k++) { const a = n + k * 2.1, tip = [x + cos(a) * .1, y + .2 + .08 * seed(n + k), z + sin(a) * .1]; b.tri([x - .035, y - .02, z], [x + .035, y - .02, z + .02], tip, C.grass[(n + k) % C.grass.length]); }
  }
  // Cane on the ridges: jointed stems with narrow arching leaves.
  for (const [r, z] of [-3.75, -2.85, -1.95].entries()) for (let x = -half + .4; x < half; x += .55) {
    const n = r * 50 + x * 7, px = x + (seed(n) - .5) * .25, tall = 1.15 + .4 * seed(n + 2), ring = (y, w) => [0, 1, 2, 3].map(k => [px + cos(k * PI / 2) * w, y, z + sin(k * PI / 2) * w]);
    b.tube([ring(.2, .045), ring(.2 + tall * .5, .04), ring(.2 + tall, .02)], k => k ? C.cane[1] : C.stem, null);
    for (let k = 0; k < 6; k++) {
      const a = n + k * 2.2, y = .2 + tall * (.45 + k * .11), out = [cos(a), sin(a)], over = [-sin(a) * .065, cos(a) * .065], p = [px, y, z], q = [px + out[0] * .32, y + .34, z + out[1] * .32], t = [px + out[0] * .68, y + .16, z + out[1] * .68], c = C.cane[k % C.cane.length];
      b.tri(p, add(q, [over[0], 0, over[1]]), add(q, [-over[0], 0, -over[1]]), c); b.tri(add(q, [over[0], 0, over[1]]), t, add(q, [-over[0], 0, -over[1]]), c);
    }
  }
  const mesh = new T.Mesh(b.geometry(), matte()); mesh.name = "field";
  return wrap("field", mesh, { width, spots: [-1.1, 0, 1.1].map(x => new T.Vector3(x, 0, .27)), update() {} });
}
