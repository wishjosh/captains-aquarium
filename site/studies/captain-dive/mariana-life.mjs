// The three animals of the trench. Each has two faces: the lights it shows in the dark, and the body that comes out in the lamp.
// The comb jelly and the siphonophore are made here; the anglerfish is Quaternius' (CC0), with little changed (mariana-attribution.md).
import { T, LOOK, shared, bodyMaterial, raw, glslRaw } from "./mariana-look.mjs?v=kid72";
import { CHAIN, KINDS, chainAt, smooth } from "./mariana-rules.mjs?v=kid72";

const { PI, sin, cos, max, min, abs } = Math;
// They stand a little behind the submersible, so that a body that cannot be seen never cuts into it.
const BEHIND = -1.8, SHINE = .9;
const clamp = (v, low = 0, high = 1) => max(low, min(high, v));
// Triangles with a note on each corner: which part it belongs to, and three numbers of that part.
function builder() {
  const position = [], normal = [], part = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const tri = (p, q, r, note) => {
    a.fromArray(p); b.fromArray(q).sub(a); c.fromArray(r).sub(a);
    const n = b.cross(c).normalize().toArray();
    for (const [i, v] of [p, q, r].entries()) { position.push(...v); normal.push(...n); part.push(...(typeof note === "function" ? note(i) : note)); }
  };
  return {
    tri,
    quad(p, q, r, s, note) { tri(p, q, r, note); tri(p, r, s, note); },
    // Any shape of three.js, moved by `at`.
    shape(geometry, at, note) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry, v = g.attributes.position, m = new T.Vector3();
      const corner = i => m.fromBufferAttribute(v, i).applyMatrix4(at).toArray();
      for (let i = 0; i < v.count; i += 3) tri(corner(i), corner(i + 1), corner(i + 2), note);
    },
    done() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
      g.setAttribute("part", new T.Float32BufferAttribute(part, 4));
      return g;
    },
  };
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));

// ---- The comb jelly: a clear lobed body with eight rows of combs ----
const COMB = { tall: .84, wide: .62, rows: 8, plates: 13, dots: 8 };
const combPoint = (v, turn, out = 0) => {
  // Fuller toward the lower end, and drawn in a little between the rows.
  const r = COMB.wide * sin(PI * clamp(v, .002, .998)) ** .58 * (.86 + .2 * v) * (1 - .055 * (1 - cos(turn * COMB.rows))) + out;
  return [r * cos(turn), COMB.tall * (1 - 2 * v), r * sin(turn)];
};
function combShape() {
  const b = builder(), around = COMB.rows * 2, steps = 9;
  for (let j = 0; j < steps; j++) for (let i = 0; i < around; i++) {
    const [v0, v1] = [j / steps, (j + 1) / steps], [t0, t1] = [i, i + 1].map(k => (k + .5) / around * 2 * PI);
    b.quad(combPoint(v0, t0), combPoint(v0, t1), combPoint(v1, t1), combPoint(v1, t0), [0, v0, 0, 0]);
  }
  for (let row = 0; row < COMB.rows; row++) for (let i = 0; i < COMB.plates; i++) {
    const v = .13 + .7 * i / COMB.plates, w = v + .7 / COMB.plates * .7, t = row / COMB.rows * 2 * PI, half = .078 + .03 * sin(PI * v);
    b.quad(combPoint(v, t - half, .012), combPoint(v, t + half, .012), combPoint(w, t + half * .92, .036), combPoint(w, t - half * .92, .036), [1, i / COMB.plates, row, 0]);
  }
  // Two long threads with short side threads.
  for (const side of [-1, 1]) {
    const steps = 16, point = k => [side * (.2 + .24 * k), -.62 - 1.75 * k, 0];
    for (let i = 0; i < steps; i++) {
      const [k0, k1] = [i / steps, (i + 1) / steps], [p, q] = [point(k0), point(k1)], w = .021 * (1 - .5 * k0);
      b.quad([p[0] - w, p[1], 0], [p[0] + w, p[1], 0], [q[0] + w, q[1], 0], [q[0] - w, q[1], 0], j => [2, j === 0 || j === 1 ? k0 : k1, side, 0]);
      if (i > 2 && i % 2) b.tri([p[0], p[1] + .016, 0], [p[0], p[1] - .016, 0], [p[0] + side * .2, p[1] - .17, 0], [2, k0, side, 0]);
    }
  }
  // Clear flesh is smooth: its light must not break at the edges of the faces.
  const g = b.done(), { position, normal, part } = g.attributes, n = new T.Vector3();
  for (let i = 0; i < part.count; i++) if (!part.getX(i)) {
    n.fromBufferAttribute(position, i).divide(n2).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}
const n2 = new T.Vector3(COMB.wide ** 2, COMB.tall ** 2, COMB.wide ** 2);
const combMaterial = () => bodyMaterial({
  attributes: "attribute vec4 part;", side: T.DoubleSide, smoothFaces: true,
  move: `
    // The threads trail and sway; the body breathes a little.
    if (part.x > 1.5) { p.x += (.10 * sin(time * .7 + part.y * 4.2 + part.z) + .05 * sin(time * 1.3 + part.y * 9.)) * part.y; }
    else { float breath = .018 * sin(time * 1.25); p.xz *= 1. + breath; p.y *= 1. - breath; }`,
  skin: `
    if (vPart.x < .5) {
      // Clear flesh: white where it turns away, and the pink inside showing through the middle.
      float inside = smoothstep(.80, .99, N.z) * smoothstep(.78, .5, abs(vPart.y - .52) * 2.);
      ink = mix(${glslRaw(LOOK.comb.body)}, ${glslRaw(LOOK.comb.rim)}, smoothstep(.25, .8, edge));
      ink = mix(ink, ${glslRaw(LOOK.comb.heart)}, inside * .9);
      solid = .52 + .44 * smoothstep(.2, .8, edge) + .22 * inside;
      own = .6;
    } else if (vPart.x < 1.5) {
      // The lamp is split into colours on the beating combs. They run along each row; none of this is seen in the dark.
      float hue = fract(vPart.y * 1.15 - time * .30 + vPart.z * .125) * 5.;
      vec3 c[5]; c[0] = ${glslRaw(LOOK.comb.rainbow[0])}; c[1] = ${glslRaw(LOOK.comb.rainbow[1])}; c[2] = ${glslRaw(LOOK.comb.rainbow[2])}; c[3] = ${glslRaw(LOOK.comb.rainbow[3])}; c[4] = ${glslRaw(LOOK.comb.rainbow[4])};
      float f = fract(hue);
      vec3 from = hue < 1. ? c[0] : hue < 2. ? c[1] : hue < 3. ? c[2] : hue < 4. ? c[3] : c[4];
      vec3 to = hue < 1. ? c[1] : hue < 2. ? c[2] : hue < 3. ? c[3] : hue < 4. ? c[4] : c[0];
      ink = mix(from, to, smoothstep(.2, .8, f));
      own = 1.;
    } else { ink = ${glslRaw(LOOK.comb.thread)}; own = 1.; solid = .8 - .5 * vPart.y; }`,
});
function createComb(scene, shape, material) {
  const root = new T.Group(), mesh = new T.Mesh(shape, material), glow = raw(LOOK.comb.glow), p = new T.Vector3();
  root.add(mesh);
  scene.add(root);
  return {
    root,
    draw(it, time, lights, still = false) {
      const t = still ? 0 : time + it.homeD;
      root.position.set(it.x, -it.d + .07 * sin(t * .8), BEHIND);
      root.rotation.set(.20 + .05 * sin(t * .5), t * .22, .16 * sin(t * .37) + it.side * .14, "ZXY");
      root.updateMatrixWorld(true);
      if (!lights) return;
      lights.add(it.x, -it.d, BEHIND + .2, glow, .42, 3.3, .0);
      // In the dark: eight rows of blue lights, running down one after another.
      for (let row = 0; row < COMB.rows; row++) for (let i = 0; i < COMB.dots; i++) {
        const v = .14 + .68 * i / (COMB.dots - 1);
        p.fromArray(combPoint(v, row / COMB.rows * 2 * PI, .03)).applyMatrix4(root.matrixWorld);
        const near = clamp((p.z - BEHIND + .5) / .75, .10, 1), run = .5 + .5 * sin(v * 5.4 - t * 2.1 + row * .78);
        lights.add(p.x, p.y, BEHIND + SHINE, glow, near * (.55 + .45 * run * run), .40, .40);
      }
    },
  };
}

// ---- The siphonophore: a float, swimming bells in pairs, and a long stem with many small ones along it ----
const bells = 6, units = CHAIN.units - 8;
const unitShare = i => .77 * (i + .4) / units;
function chainShape() {
  const b = builder(), ico = new T.IcosahedronGeometry(1, 0), drop = new T.IcosahedronGeometry(1, 1);
  // `part`: which, where along the chain, and two numbers. A point is given as [away from the stem, along it, toward the eye].
  const steps = 60;
  for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) {
    const [s0, s1] = [i / steps * .985, (i + 1) / steps * .985], [t0, t1] = [k, k + 1].map(n => n / 4 * 2 * PI + PI / 4), r = .036;
    const ring = t => [r * cos(t), 0, r * sin(t)];
    b.tri(ring(t0), ring(t1), ring(t0), [0, 0, 0, 0]);
    b.quad(ring(t0), ring(t1), ring(t1), ring(t0), j => [0, j < 2 ? s0 : s1, 0, 0]);
  }
  b.shape(drop, at(0, .10, 0, .17, .27, .17), [1, .985, 0, 0]);
  const bell = new T.LatheGeometry([[.03, .2], [.13, .16], [.19, .02], [.17, -.13], [.11, -.10]].map(([x, y]) => new T.Vector2(x, y)), 7);
  for (let i = 0; i < bells; i++) for (const side of [-1, 1]) {
    b.shape(bell, at(side * .19, 0, .02, 1.05, 1.05, 1.05, 0, i, side * 1.02), [2, .80 + .15 * i / (bells - 1), side, i]);
    b.shape(ico, at(side * .10, .02, .05, .05), [4, .80 + .15 * i / (bells - 1), side, i]);
  }
  for (let i = 0; i < units; i++) {
    const s = unitShare(i), side = i % 2 ? 1 : -1, turn = i * 2.4;
    b.shape(ico, at(side * .085, 0, .05, .10, .135, .10, 0, turn, side * .5), [4, s, side, i]);
    b.shape(ico, at(-side * .06, .11, .02, .058), [5, s, side, i]);
    // Two clear leaves cover each small one.
    for (const k of [-1, 1]) b.shape(ico, at(side * .20 * (k > 0 ? 1 : -.75), .02 + .07 * k, -.03, .19, .072, .07, 0, 0, side * (k > 0 ? -.62 : .62)), [3, s, side, i]);
    // A thin thread hangs from it.
    const threads = 7, long = .75 + .55 * abs(sin(i * 1.7)), x = side * .1;
    for (let n = 0; n < threads; n++) {
      const [k0, k1] = [n / threads, (n + 1) / threads], w = .013;
      b.quad([x - w, -k0 * long, 0], [x + w, -k0 * long, 0], [x + w, -k1 * long, 0], [x - w, -k1 * long, 0], j => [6, s, j < 2 ? k0 : k1, i]);
    }
  }
  return b.done();
}
const chainMaterial = wave => bodyMaterial({
  attributes: "attribute vec4 part; uniform float wave;", side: T.DoubleSide, extra: { wave },
  move: `
    // The same line as chainAt in the rules, with up for down.
    float s = part.y - .5, far = .55 + .45 * cos(s * 3.);
    vec2 mid = vec2(${CHAIN.length} * s, ${CHAIN.rise} * s - ${CHAIN.bend} * sin(s * 6.1 + wave * .3) * far);
    vec2 along = normalize(vec2(${CHAIN.length}, ${CHAIN.rise} - ${CHAIN.bend} * (6.1 * cos(s * 6.1 + wave * .3) * far - 1.35 * sin(s * 3.) * sin(s * 6.1 + wave * .3))));
    vec2 out_ = vec2(-along.y, along.x);
    if (part.x > 5.5) p = vec3(mid + vec2(p.x + .09 * part.z * sin(wave * .9 + part.w * 1.3 + part.z * 3.), p.y), p.z);
    else {
      if (part.x > 1.5 && part.x < 2.5) p *= 1. + .07 * sin(wave * 2.2 + part.w * .9);
      p = vec3(mid + out_ * p.x + along * p.y, p.z);
    }`,
  skin: `
    float kind = vPart.x;
    own = .25;
    if (kind < .5) ink = ${glslRaw(LOOK.chain.stem)};
    else if (kind < 1.5) ink = ${glslRaw(LOOK.chain.float)};
    else if (kind < 2.5) { ink = mix(${glslRaw(LOOK.chain.bell)}, ${glslRaw(LOOK.chain.bellRim)}, smoothstep(.2, .8, edge)); solid = .86 + .14 * edge; own = .55; }
    else if (kind < 3.5) { ink = ${glslRaw(LOOK.chain.leaf)}; solid = .88; own = .5; }
    else if (kind < 4.5) ink = ${glslRaw(LOOK.chain.bead)};
    else if (kind < 5.5) ink = ${glslRaw(LOOK.chain.beadDeep)};
    else { ink = ${glslRaw(LOOK.chain.thread)}; own = 1.; solid = .75 * (1. - vPart.z * .7); }`,
});
function createChain(scene, shape) {
  const root = new T.Group(), wave = { value: 0 }, mesh = new T.Mesh(shape, chainMaterial(wave)), glow = raw(LOOK.chain.glow);
  root.add(mesh);
  scene.add(root);
  return {
    root,
    draw(it, time, lights, still = false) {
      wave.value = still ? 0 : time;
      root.position.set(it.x, -it.d, BEHIND);
      root.scale.x = it.side; // its bells are on the side it lives on
      if (!lights) return;
      // In the dark: one light after another on a long string, and a brighter wave that goes along it.
      for (let i = 0; i < CHAIN.units; i++) {
        const share = i < units ? unitShare(i) : i < units + bells ? .80 + .15 * (i - units) / (bells - 1) : .985;
        const p = chainAt(share, wave.value), run = .5 + .5 * sin(share * 9 - time * 1.5);
        lights.add(it.x + p.x * it.side, -it.d - p.d, BEHIND + .4, glow, .6 + .4 * run * run * run, i >= units && i < CHAIN.units - 1 ? .74 : .62 + .1 * (i % 3), .30);
      }
    },
  };
}

// ---- The anglerfish ----
const FISH = { scale: 50, yaw: .98, tilt: .30 };
function anglerShape(meshes) {
  const parts = Object.fromEntries(meshes.map(m => [m.material.name, m.geometry]));
  const position = [], normal = [], part = [], skinIndex = [], skinWeight = [], index = [];
  const put = (g, note, move) => {
    const first = position.length / 3, v = new T.Vector3(), n = new T.Vector3();
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i);
      n.fromBufferAttribute(g.attributes.normal, i);
      const data = note(v, i);
      if (move) move(v, i);
      position.push(...v.toArray()); normal.push(...n.toArray()); part.push(...data);
      for (let k = 0; k < 4; k++) { skinIndex.push(g.attributes.skinIndex.getComponent(i, k)); skinWeight.push(g.attributes.skinWeight.getComponent(i, k)); }
    }
    for (let i = 0; i < g.index.count; i++) index.push(first + g.index.getX(i));
    return first;
  };
  // The body and the rod are one mesh of two pieces: the rod is the piece that holds the highest point.
  const main = parts.Anglerfish_Main, p = main.attributes.position, root = new Map(), find = k => { while (root.get(k) !== k) k = root.get(k); return k; };
  const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(5)).join();
  for (let i = 0; i < p.count; i++) root.set(key(i), key(i));
  for (let i = 0; i < main.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => find(key(main.index.getX(i + k)))); root.set(b, a); root.set(find(c), a); }
  let top = 0;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > p.getZ(top)) top = i;
  const rod = find(key(top)), isRod = i => find(key(i)) === rod;
  const reach = y => clamp((-.0088 - y) / .0165);
  // part: 0 body, 1 rod, 2 light, 3 eye, 4 ring, 5 fin, 6 knob. Its teeth are left out: nothing here is to be afraid of.
  // Its mouth is nearly shut: the lower jaw comes up to the upper one.
  put(main, (v, i) => isRod(i) ? [1, reach(v.y), 0, 0] : [0, 0, 0, 0],
    (v, i) => {
      if (isRod(i)) return;
      const { smoothstep } = T.MathUtils;
      if (v.z < .001) v.z += .0030 * smoothstep(-v.y, .0085, .0150);
      // The corners of its mouth go up and the middle down: a quiet smile.
      const lip = smoothstep(v.z, -.0085, -.0030) * (1 - smoothstep(v.z, .0012, .0040)), back = smoothstep(-v.y, .0055, .0085), front = smoothstep(-v.y, .0110, .0165);
      v.z += lip * back * (.0040 * (1 - front) - .0024 * front);
    });
  const bulb = put(parts.Light, v => [2, reach(v.y), 0, 0]);
  const eyes = [new T.Box3(), new T.Box3()], v = new T.Vector3();
  for (let i = 0; i < parts.Eyes.attributes.position.count; i++) { v.fromBufferAttribute(parts.Eyes.attributes.position, i); eyes[+(v.x > 0)].expandByPoint(v); }
  const pivots = eyes.map(box => box.getCenter(new T.Vector3()));
  put(parts.Eyes, v => [3, ...v.clone().sub(pivots[+(v.x > 0)]).normalize().toArray()]);
  put(parts.Anglerfish_Light, () => [4, 0, 0, 0]);
  put(parts.Anglerfish_Fins, v => [5, v.y, 0, 0]);
  // Three small clubs on its back before the fin.
  const skinOf = target => { let best = 0, far = 9; for (let i = 0; i < p.count; i++) { if (isRod(i)) continue; v.fromBufferAttribute(p, i); const d = v.distanceTo(target); if (d < far) { far = d; best = i; } } return best; };
  const added = (geometry, m, kind) => {
    const g = geometry, q = g.attributes.position, n = g.attributes.normal, first = position.length / 3, w = new T.Vector3(), skin = skinOf(w.setFromMatrixPosition(m));
    for (let i = 0; i < q.count; i++) {
      position.push(...w.fromBufferAttribute(q, i).applyMatrix4(m).toArray()); normal.push(n.getX(i), n.getY(i), n.getZ(i)); part.push(kind, q.getY(i), 0, 0);
      for (let k = 0; k < 4; k++) { skinIndex.push(main.attributes.skinIndex.getComponent(skin, k)); skinWeight.push(main.attributes.skinWeight.getComponent(skin, k)); }
      index.push(first + i);
    }
  };
  const back = y => { let z = -1; for (let i = 0; i < p.count; i++) if (!isRod(i) && abs(p.getX(i)) < .005 && abs(p.getY(i) - y) < .004) z = max(z, p.getZ(i)); return z; };
  for (const [x, y, size] of [[0, .0022, .0019], [-.0024, .0038, .0014], [.0024, .0038, .0014]]) added(new T.IcosahedronGeometry(1, 1), at(x, y, back(y) + size * .7, size, size, size * 1.7), 6);
  return { position, normal, part, skinIndex, skinWeight, index, bulb, bulbs: parts.Light.attributes.position.count, bottom: main };
}
function anglerMaterial(sway) {
  return bodyMaterial({
    attributes: "attribute vec4 part; uniform vec2 sway;", side: T.DoubleSide, extra: { sway }, smoothFaces: false,
    move: "if (part.x > .5 && part.x < 2.5) { float w = part.y * part.y; p.x += sway.x * w; p.z += sway.y * w; }",
    skin: `
      float kind = vPart.x;
      if (kind < .5) {
        ink = mix(${glslRaw(LOOK.angler.belly)}, ${glslRaw(LOOK.angler.side)}, smoothstep(-.0088, .0002, vRest.z + .10 * vRest.y));
        ink = mix(ink, ${glslRaw(LOOK.angler.back)}, smoothstep(.0012, .0085, vRest.z));
        // A pink cheek behind the mouth, and a few pale spots on its side.
        float cheek = distance(vec2(vRest.y, vRest.z * 1.35), vec2(-.0066, -.0004));
        ink = mix(ink, ${glslRaw(LOOK.angler.cheek)}, .85 * (1. - smoothstep(.0017, .0026, cheek)) * step(.005, abs(vRest.x)));
        vec2 side_ = vec2(vRest.y, vRest.z);
        float spots = min(min(distance(side_, vec2(-.0005, .0072)) / .9, distance(side_, vec2(.0042, .0050)) / 1.15), min(distance(side_, vec2(.0085, .0060)) / .8, distance(side_, vec2(.0022, .0014)) / .7));
        ink = mix(ink, ${glslRaw(LOOK.angler.spot)}, .9 * (1. - smoothstep(.00072, .00092, spots)) * step(.003, abs(vRest.x)));
        own = .38;
      } else if (kind < 1.5) ink = ${glslRaw(LOOK.angler.rod)};
      else if (kind < 2.5) { ink = ${glslRaw(LOOK.angler.bulb)}; own = .8; }
      else if (kind < 3.5) {
        // A round smooth eye, like every other animal's here.
        vec3 look = normalize(vPart.yzw), gaze = normalize(vec3(sign(vRest.x) * 1.25, -1., .18));
        float w = fwidth(look.y) + .004;
        ink = mix(${glslRaw(LOOK.angler.eye)}, ${glslRaw(LOOK.angler.ink)}, smoothstep(.60 - w, .60 + w, dot(look, gaze)));
        ink = mix(ink, vec3(1.), smoothstep(.955, .97, dot(look, normalize(gaze + vec3(0., -.05, .52)))));
        N = normalize(vNormal2); own = .55;
      } else if (kind < 4.5) ink = ${glslRaw(LOOK.angler.ring)};
      else if (kind < 5.5) { ink = mix(${glslRaw(LOOK.angler.fin)}, ${glslRaw(LOOK.angler.finTip)}, smoothstep(.0130, .0260, vRest.y)); own = .35; }
      else ink = ${glslRaw(LOOK.angler.knob)};`,
  });
}
function createAngler(scene, asset) {
  const model = asset.scene, meshes = [];
  model.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const data = anglerShape(meshes), g = new T.BufferGeometry(), sway = { value: new T.Vector2() };
  for (const [name, size] of [["position", 3], ["normal", 3], ["part", 4], ["skinWeight", 4]]) g.setAttribute(name, new T.Float32BufferAttribute(data[name], size));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(data.skinIndex, 4));
  g.setIndex(data.index);
  const mesh = new T.SkinnedMesh(g, anglerMaterial(sway)), first = meshes[0];
  mesh.bind(first.skeleton, first.bindMatrix);
  mesh.frustumCulled = false;
  first.parent.add(mesh);
  for (const m of meshes) m.removeFromParent();
  const root = new T.Group(), turn = new T.Group();
  root.add(turn);
  turn.add(model);
  scene.add(root);
  const mixer = new T.AnimationMixer(model), swim = mixer.clipAction(asset.animations.find(a => a.name.endsWith("Swimming_Normal")));
  swim.play();
  mixer.update(0);
  model.updateMatrixWorld(true);
  // Its size and the place of its light are read from the model itself.
  const box = new T.Box3(), v = new T.Vector3(), glow = raw(LOOK.angler.glow);
  for (let i = 0; i < g.attributes.position.count; i++) box.expandByPoint(mesh.localToWorld(mesh.getVertexPosition(i, v)));
  const size = box.getSize(new T.Vector3()), grow = 5.3 / size.z;
  model.scale.multiplyScalar(grow);
  const bulbAt = into => {
    into.set(0, 0, 0);
    for (let i = 0; i < data.bulbs; i++) into.add(v.fromBufferAttribute(g.attributes.position, data.bulb + i));
    into.divideScalar(data.bulbs);
    into.x += sway.value.x; into.z += sway.value.y;
    return mesh.localToWorld(mesh.applyBoneTransform(data.bulb, into));
  };
  const bulb = new T.Vector3(), rest = new T.Vector3();
  return {
    root, mesh, sway, grow, size,
    draw(it, time, lights, still = false) {
      const t = still ? 0 : time, leaving = clamp(it.away / 2.5);
      swim.time = (t * (.42 + .5 * leaving)) % swim.getClip().duration;
      mixer.update(0);
      sway.value.set(.0021 * sin(t * 1.15), .0013 * sin(t * 1.7 + .6));
      // It looks across his way, its head up, and stays where it is.
      root.position.set(0, 0, 0);
      root.rotation.z = -it.side * (FISH.tilt + .05 * sin(t * .5) + .35 * leaving);
      turn.rotation.y = -it.side * (FISH.yaw + .06 * sin(t * .31));
      root.updateMatrixWorld(true);
      const now = sway.value.clone();
      sway.value.set(0, 0);
      bulbAt(rest);
      sway.value.copy(now);
      root.position.set(it.x - rest.x, -it.d - rest.y + .06 * sin(t * .7), BEHIND - .8);
      root.updateMatrixWorld(true);
      bulbAt(bulb);
      if (lights) {
        const pulse = .86 + .14 * sin(t * 1.9);
        lights.add(bulb.x, bulb.y, BEHIND + SHINE, glow, .75 * pulse, 2.1, .02);
        lights.add(bulb.x, bulb.y, BEHIND + SHINE, glow, pulse, .74, .36);
      }
    },
  };
}

// ---- The animals of mariana-life2.mjs, each in the place the rules give it ----
export const MADE = ["hatchet", "lantern", "atolla", "snailfish", "amphipod", "bag", "holothurian", "xeno"];
// Three hatchetfish stand where the rules have the three parts of the one kind.
function createThree(scene, make, options) {
  const root = new T.Group(), fish = KINDS.hatchet.parts.map(([x, d], i) => { const node = make("hatchet", { scale: .74 - .06 * i, ...options }); node.position.set(x, -d, BEHIND - .3 * i); root.add(node); return node; });
  scene.add(root);
  return { root, draw(it, time, lights, still, { dt = 0, lit = 0 } = {}) { root.position.set(it.x, -it.d, 0); fish.forEach((node, i) => { node.position.x = KINDS.hatchet.parts[i][0] * it.side; node.userData.update(dt, { lit, face: -it.side }); }); } };
}
function createOne(scene, node, update) {
  scene.add(node);
  return { root: node, draw(it, time, lights, still, { dt = 0, lit = 0 } = {}) { node.position.set(it.x, -it.d, BEHIND); node.userData.update(dt, update(it, lit)); } };
}

export function createLife(scene, asset, made) {
  const shapes = { comb: combShape(), chain: chainShape() }, skins = { comb: combMaterial() };
  const make = { comb: () => createComb(scene, shapes.comb, skins.comb), chain: () => createChain(scene, shapes.chain), angler: () => createAngler(scene, asset),
    hatchet: () => createThree(scene, made),
    lantern: () => createOne(scene, made("lantern", { count: 11, scale: .84, room: [2.9, 1.7, 1.4] }), (it, lit) => ({ lit, face: -it.side })),
    atolla: () => createOne(scene, made("atolla", { scale: 1.04 }), (it, lit) => ({ lit, startle: it.startle })) };
  const pool = Object.fromEntries(Object.entries(make).map(([id, one]) => [id, id === "angler" ? [one()] : [one(), one()]]));
  // Those of the slope and of the floor: one swarm, one snailfish, the things on the mud and the bag.
  const place = node => { node.visible = false; scene.add(node); return node; };
  const swarm = place(made("amphipod", { count: 16, scale: .92, room: [6.2, 2.1, 1.5] })), fish = place(made("snailfish", { scale: 1.2 })), bag = place(made("bag", { scale: .92 }));
  const things = [place(made("xeno", { turn: .4 })), place(made("holothurian")), place(made("xeno", { scale: .82, turn: 2.1 }))];
  let face = 1, shown = false, small = 1;
  return {
    pool, swarm, fish, bag, things,
    /** The deep ones. `lit`: the light where they are. `home`: where the bag lies once it is packed. */
    deep(s, dt, lit, home) {
      const slope = s.zone === "slope" && !!s.swarm && s.phase === "dive";
      swarm.visible = slope;
      if (slope) { swarm.position.set(s.swarm.x, -s.swarm.d, -.2); swarm.userData.update(dt, { lit, rush: s.swarm.rush, face: s.swarm.face }); }
      fish.visible = !!s.fish;
      if (s.fish) {
        const it = s.fish;
        if (!shown) face = it.face;
        // It turns round slowly, past the eye.
        face += Math.max(-dt * 1.1, Math.min(dt * 1.1, it.face - face));
        fish.position.set(it.x, -it.d, .35);
        fish.userData.update(dt, { lit: lit * (1 - clamp((it.gone - .7) / .3)), near: it.near, face });
      }
      shown = !!s.fish;
      const floor = !!s.things && s.phase === "dive" && s.zone === "floor";
      things.forEach((node, i) => {
        const it = s.things?.[i];
        node.visible = floor && !!it;
        if (node.visible) { node.position.set(it.x, -it.d, i === 1 ? .1 : -.35); node.userData.update(dt, { lit, walk: it.rests ? 0 : .75, face: -s.seaside }); }
      });
      const b = s.bag;
      bag.visible = !!b && (floor || b.packed !== false);
      if (!bag.visible) return;
      bag.userData.update(dt, { lit: b.packed !== false ? min(1, lit * 2.4) : lit, lift: b.packed !== false ? 1 : clamp(b.lift * 1.05) });
      // Its handles look toward the submersible. In the basket it folds itself together.
      const { grip } = bag.userData, side = s.seaside ?? 1, k = b.packed !== false ? 1 : smooth(b.lift * 2.5);
      small = b.packed !== false ? Math.max(.6, small - dt * .4) : 1;
      bag.scale.set(small * side, small, small);
      if (b.packed !== false) bag.position.set(home.x - grip.x * small * side, home.y - .60, .15);
      else bag.position.set(b.x + (b.gx - side * grip.x - b.x) * k, -s.mud + (-b.gd - grip.y + s.mud) * k + .02, .25);
    },
    // Each animal of the rules keeps the body it was given; the rest are hidden.
    draw(animals, time, lights, more) {
      for (const [id, bodies] of Object.entries(pool)) {
        const here = animals.filter(it => it.id === id).slice(-bodies.length);
        for (const body of bodies) if (!here.includes(body.it)) body.it = null;
        for (const it of here) if (!bodies.some(body => body.it === it)) bodies.find(body => !body.it).it = it;
        for (const body of bodies) {
          body.root.visible = !!body.it;
          if (body.it) body.draw(body.it, time, lights, false, more);
        }
      }
    },
  };
}
