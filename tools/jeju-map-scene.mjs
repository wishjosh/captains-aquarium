// Offline artwork for the Jeju chart. The terrain and chapter models build on the approved 3D study.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js";
import { chartPaint } from "./map-palette.mjs";
import { paint } from "./palette.mjs?v=kid50";
import { makeLighthouse, builder } from "./reef-boat.mjs?map-render";
import { makeRobot, restorationKelp } from "./reef-robot.mjs?v=kid50";
import { DINGHY, dinghyHull, fitDinghy } from "./reef-dinghy.mjs?v=kid50";
import { createShip } from "./far-ship.mjs?v=kid50";
import { createDolphin } from "./far-dolphin.mjs?v=kid50";
import { loadReefModels } from "./reef-fish.mjs?v=kid50";

// Artwork from the approved Hallasan study. Only the crater floor and the responsive view change.
const wide = new URLSearchParams(location.search).get("layout") === "wide";
const W = wide ? 790 : 390,
  H = wide ? 368 : 640;
const pixels = wide ? 936 : 1170;
const r = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
r.setSize(pixels, Math.round((H * pixels) / W));
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
scene.background = new T.Color(chartPaint.skyHaze);
scene.fog = new T.Fog(chartPaint.skyHaze, 55, 72);
const cam = new T.PerspectiveCamera(30, W / H, 1, 200);
cam.position.set(0, 25.5, 37.5);
cam.lookAt(0, 0, -0.15);
if (wide) {
  // Keep the vertical field of the portrait view and extend the shore on both sides.
  // The projected landmarks sit to the left of the stage panel.
  const full = 650;
  cam.setViewOffset(full, H, 98, 0, full, H);
}
cam.updateMatrixWorld();

function lighting(target, shadows = true) {
  target.add(new T.HemisphereLight(chartPaint.light, chartPaint.bounce, 1.75));
  const sun = new T.DirectionalLight(chartPaint.sun, 2.3);
  sun.position.set(-14, 24, 8);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, {
      left: -18,
      right: 18,
      top: 24,
      bottom: -24,
      near: 1,
      far: 70,
    });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
  }
  target.add(sun);
}
lighting(scene);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mat = (c) => new T.MeshLambertMaterial({ color: c, flatShading: true });
let parent = scene;
const add = (g, c, x, y, z, p = parent) => {
  const m = new T.Mesh(g, typeof c === "string" ? mat(c) : c);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
};
const lit = (o) => {
  o.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = !n.material.transparent || n.material.opacity === 1;
      n.receiveShadow = true;
    }
  });
  return o;
};
const ss = T.MathUtils.smoothstep;
// ---- land and sea in one faceted sheet
function coast(x) {
  // Continue the same coast beyond the portrait crop when the stage panel sits beside it.
  const u = wide ? T.MathUtils.clamp(x, -14, 14) : x;
  return (
    -5.6 +
    0.9 * Math.sin(u * 0.45 + 0.6) +
    0.45 * Math.sin(u * 1.1) -
    0.012 * u * u
  );
}
const PX = -0.3,
  PZ = -12.6;
const oreum = [
  [-6.9, -9.0, 1.5, 1.0],
  [6.6, -9.3, 1.7, 1.15],
  [3.7, -8.0, 1.0, 0.62],
  [-3.6, -8.3, 1.05, 0.7],
  [8.9, -11.6, 1.6, 1.0],
  [-9.3, -11.6, 1.7, 1.1],
  [5.2, -11.2, 1.1, 0.75],
  [-5.4, -11.3, 1.1, 0.7],
];
// Hallasan: a very wide, low shield; near the top a steep dome of bare rock with a hollow holding a small lake.
const LAKE = 4.62;
const lake = { x: PX + 0.05, z: PZ - 0.07, rx: 0.94, rz: 0.61 };
const domeR = (a) => 2.25 + 0.2 * Math.sin(a * 3 + 1) + 0.12 * Math.sin(a * 5);
function parts(x, z) {
  const dx = x - PX,
    dz = (z - PZ) * 1.12,
    a = Math.atan2(dz, dx);
  return {
    d: Math.hypot(dx * (dx < 0 ? 0.66 : 0.54), dz),
    n: Math.hypot(dx * (dx < 0 ? 0.84 : 0.66), dz),
    a,
  };
}
function landY(x, z) {
  const inl = coast(x) - z;
  if (inl < 0) return -1.2;
  const { d, n, a } = parts(x, z),
    R = domeR(a);
  let y = 0.3 + 0.06 * Math.min(inl, 6);
  y += 3.5 * Math.pow(Math.max(0, 1 - d / 9.4), 1.35);
  if (n < R) {
    const k = 1 - n / R;
    y +=
      1.0 * ss(k, 0, 0.62) +
      0.09 * Math.sin(a * 5 + 1) * ss(k, 0.1, 0.4) -
      0.26 * Math.max(0, Math.sin(a)) * ss(k, 0.3, 0.6);
    if (n < 0.95) y -= 0.5 * ss(1 - n / 0.95, 0, 0.55);
    y += -0.16 * Math.cos(a) * ss(k, 0.3, 0.6);
    if (n < 0.8) y += (LAKE - y) * ss(0.8 - n, 0, 0.2);
  }
  for (const o of oreum) {
    const k = Math.hypot(x - o[0], (z - o[1]) * 1.1) / o[2];
    if (k < 1)
      y += o[3] * (1 - k * k) - (k < 0.34 ? o[3] * 0.42 * (1 - k / 0.34) : 0);
  }
  const back = PZ - 1.2 - z;
  if (back > 0) y -= back * back * 0.22 + back * 0.5;
  y += 0.06 * Math.sin(x * 3.1 + z * 2.3) * Math.min(1, inl);
  const basin = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz);
  return T.MathUtils.lerp(Math.min(y, LAKE - 0.115), y, ss(basin, 1.07, 1.34));
}
{
  const g = new T.PlaneGeometry(wide ? 84 : 40, 17, wide ? 357 : 170, 78)
    .rotateX(-Math.PI / 2)
    .translate(wide ? 10 : 0, 0, -12.2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) + (rnd() - 0.5) * 0.14,
      z = p.getZ(i) + (rnd() - 0.5) * 0.14;
    p.setXYZ(i, x, landY(x, z), z);
  }
  const nn = g.toNonIndexed(),
    q = nn.attributes.position,
    c = new Float32Array(q.count * 3),
    col = new T.Color();
  const A = new T.Vector3(),
    B = new T.Vector3(),
    C = new T.Vector3();
  for (let i = 0; i < q.count; i += 3) {
    A.fromBufferAttribute(q, i);
    B.fromBufferAttribute(q, i + 1);
    C.fromBufferAttribute(q, i + 2);
    const x = (A.x + B.x + C.x) / 3,
      y = (A.y + B.y + C.y) / 3,
      z = (A.z + B.z + C.z) / 3,
      inl = coast(x) - z,
      { d, n, a } = parts(x, z),
      R = domeR(a);
    if (inl < 0.6) col.set(y < 0.1 ? paint.basalt[1] : paint.sand);
    else if (n < 0.62) col.set(chartPaint.craterRock[0]);
    else if (n < R * (0.74 + 0.1 * Math.sin(a * 6)))
      col.set(
        rnd() < 0.16
          ? chartPaint.craterGrass
          : chartPaint.craterRock[Math.floor(rnd() * 4)],
      );
    else if (d < 3.1 + 0.35 * Math.sin(a * 5))
      col.set(chartPaint.upperSlope[Math.floor(rnd() * 3)]);
    else if (d < 5.3 + 0.5 * Math.sin(a * 4 + 1))
      col.set(chartPaint.midSlope[Math.floor(rnd() * 3)]);
    else {
      const f = Math.floor(x / 0.9 + 40) * 7 + Math.floor(z / 0.8 + 40) * 13;
      col.set(chartPaint.foothills[f % 5]);
    }
    col.multiplyScalar(0.97 + rnd() * 0.05);
    for (let k = 0; k < 3; k++) c.set([col.r, col.g, col.b], (i + k) * 3);
  }
  nn.setAttribute("color", new T.BufferAttribute(c, 3));
  nn.computeVertexNormals();
  const m = new T.Mesh(
    nn,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
}
// A single horizontal surface gives the lake its curved shoreline.
const water = new T.CircleGeometry(1, 64)
  .rotateX(-Math.PI / 2)
  .scale(lake.rx, 1, lake.rz);
const waterColors = new Float32Array(water.attributes.position.count * 3);
const lakeColor = new T.Color(chartPaint.lake);
const bankColor = new T.Color(chartPaint.lakeEdge);
lakeColor.toArray(waterColors);
for (let i = 1; i < water.attributes.position.count; i++)
  bankColor.toArray(waterColors, i * 3);
water.setAttribute("color", new T.BufferAttribute(waterColors, 3));
const lakeSurface = new T.Mesh(
  water,
  new T.MeshBasicMaterial({ vertexColors: true }),
);
lakeSurface.position.set(lake.x, LAKE - 0.03, lake.z);
scene.add(lakeSurface);
const spots = [
  [-4.6, -2.2],
  [3.9, 0.2],
  [-3.9, 4.0],
  [3.7, 7.1],
  [-2.5, 11.2],
];
{
  const g = new T.PlaneGeometry(wide ? 104 : 60, 60, wide ? 190 : 110, 110)
    .rotateX(-Math.PI / 2)
    .translate(wide ? 10 : 0, 0, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      p.getX(i) + (rnd() - 0.5) * 0.3,
      0.07 * Math.sin(p.getX(i) * 1.3 + p.getZ(i) * 0.8) + 0.05 * rnd(),
      p.getZ(i) + (rnd() - 0.5) * 0.3,
    );
  const n = g.toNonIndexed(),
    q = n.attributes.position,
    c = new Float32Array(q.count * 3),
    a = new T.Color(),
    b = new T.Color();
  for (let i = 0; i < q.count; i += 3) {
    const x = q.getX(i),
      z = q.getZ(i),
      off = z - coast(x);
    a.set(chartPaint.shoreWater)
      .lerp(b.set(paint.surface), ss(off, 0.3, 4))
      .lerp(b.set(paint.deep), ss(off, 8, 21));
    let near = 9;
    for (const s of spots)
      near = Math.min(near, Math.hypot(x - s[0], (z - s[1]) * 1.1));
    a.lerp(b.set(chartPaint.bankWater), 0.62 * (1 - ss(near, 1.5, 3.1)));
    a.multiplyScalar(0.985 + rnd() * 0.035);
    for (let k = 0; k < 3; k++) c.set([a.r, a.g, a.b], (i + k) * 3);
  }
  n.setAttribute("color", new T.BufferAttribute(c, 3));
  n.computeVertexNormals();
  const m = new T.Mesh(
    n,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  m.receiveShadow = true;
  scene.add(m);
}
const foam = new T.MeshBasicMaterial({
  color: paint.foam,
  transparent: true,
  opacity: 0.72,
});
{
  const v = [];
  const extent = wide ? 84 : 40;
  const firstX = wide ? -32 : -20;
  const samples = wide ? 189 : 90;
  for (let i = 0; i < samples; i++) {
    const x = firstX + (i * extent) / samples,
      x2 = x + extent / samples,
      w = 0.13 + 0.07 * Math.sin(i),
      w2 = 0.13 + 0.07 * Math.sin(i + 1);
    const A = [x, 0.17, coast(x) + 0.15],
      B = [x2, 0.17, coast(x2) + 0.15],
      C = [x2, 0.17, coast(x2) + 0.15 + w2 * 2],
      D = [x, 0.17, coast(x) + 0.15 + w * 2];
    v.push(...A, ...D, ...C, ...A, ...C, ...B);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  scene.add(new T.Mesh(g, foam));
}
const ring = (x, z, rad) => {
  const s = new T.Shape(),
    h = new T.Path();
  for (let i = 0; i <= 26; i++) {
    const t = (i / 26) * Math.PI * 2,
      k = 1 + 0.06 * Math.sin(t * 5 + x);
    s[i ? "lineTo" : "moveTo"](
      Math.cos(t) * rad * k,
      Math.sin(t) * rad * k * 0.86,
    );
    h[i ? "lineTo" : "moveTo"](
      Math.cos(t) * (rad * k - 0.085),
      Math.sin(t) * (rad * k - 0.085) * 0.86,
    );
  }
  s.holes.push(h);
  const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), foam);
  m.position.set(x, 0.18, z);
  parent.add(m);
};
for (let i = 0; i < 26; i++) {
  const x = -9 + rnd() * 18,
    z = -3 + rnd() * 18;
  if (spots.some((s) => Math.hypot(x - s[0], z - s[1]) < 2.8)) continue;
  const w = add(
    new T.CapsuleGeometry(0.035, 0.5 + rnd() * 0.5, 2, 5).rotateZ(Math.PI / 2),
    foam,
    x,
    0.17,
    z,
  );
  w.castShadow = false;
}
const rock = (x, y, z, s, c, sq = 0.75) => {
  const m = add(new T.DodecahedronGeometry(s, 0), c, x, y, z);
  m.scale.y = sq;
  m.rotation.set(rnd() * 3, rnd() * 3, 0);
  return m;
};
// trees, tangerines, houses, windmills
for (let i = 0; i < 150; i++) {
  const x = -11 + rnd() * 22,
    z = coast(x) - 1 - rnd() * 6.5,
    y = landY(x, z);
  if (parts(x, z).d < 4.2 || (x > 4.2 && x < 8 && z > coast(x) - 2.4)) continue;
  const s = 0.2 + rnd() * 0.16;
  add(
    new T.IcosahedronGeometry(s, 0),
    chartPaint.orchard[i % 3],
    x,
    y + s * 0.8,
    z,
  );
  if (i % 4 === 0)
    for (let k = 0; k < 4; k++)
      add(
        new T.IcosahedronGeometry(0.055, 0),
        paint.lampRim,
        x + (rnd() - 0.5) * 0.4,
        y + s * 1.1 + rnd() * 0.1,
        z + 0.16 + rnd() * 0.1,
      );
}
const house = (x, z, c, w = 0.62) => {
  const y = landY(x, z);
  add(new T.BoxGeometry(w, 0.46, 0.5), chartPaint.houseWall, x, y + 0.22, z);
  const f = add(
    new T.CylinderGeometry(0.02, 0.5, 0.36, 4).rotateY(Math.PI / 4),
    c,
    x,
    y + 0.62,
    z,
  );
  f.scale.set(w / 0.62, 1, 0.9);
  add(
    new T.BoxGeometry(0.13, 0.22, 0.02),
    chartPaint.houseDoor,
    x,
    y + 0.13,
    z + 0.255,
  );
};
house(4.9, coast(4.9) - 1.0, paint.coral);
house(5.8, coast(5.8) - 1.25, chartPaint.houseGold);
house(6.7, coast(6.7) - 0.95, chartPaint.houseBlue);
house(5.4, coast(5.4) - 2.0, paint.coral, 0.5);
house(6.4, coast(6.4) - 2.05, chartPaint.houseGold, 0.5);
add(
  new T.BoxGeometry(0.42, 0.16, 2.3),
  chartPaint.pierPlank,
  6.1,
  0.32,
  coast(6.1) + 0.7,
);
for (const k of [0, 0.8, 1.6])
  for (const s of [-1, 1])
    add(
      new T.CylinderGeometry(0.05, 0.05, 0.6, 6),
      chartPaint.pierPost,
      6.1 + s * 0.2,
      0.15,
      coast(6.1) + k,
    );
for (const x of [-8.3, -7.0]) {
  const z = coast(x) - 1.5,
    y = landY(x, z);
  add(new T.CylinderGeometry(0.035, 0.06, 1.7, 7), paint.paper, x, y + 0.85, z);
  for (let k = 0; k < 3; k++) {
    const b = add(
      new T.BoxGeometry(0.06, 0.72, 0.03).translate(0, 0.36, 0),
      paint.paper,
      x,
      y + 1.7,
      z + 0.08,
    );
    b.rotation.z = k * 2.094 + x;
  }
}
for (let i = 0; i < 34; i++) {
  const x = -11 + rnd() * 22;
  rock(
    x,
    0.16,
    coast(x) + 0.1 + rnd() * 0.25,
    0.16 + rnd() * 0.2,
    paint.basalt[i % 4],
  );
}
const groups = spots.map(() => {
  const group = new T.Group();
  scene.add(group);
  return group;
});
// ---- place 1: grandfather's lighthouse
{
  parent = groups[0];
  const [x, z] = spots[0];
  const g = new T.Group();
  parent.add(g);
  const n0 = g.children.length;
  makeLighthouse(g);
  const t = g.children[n0];
  t.position.set(x - 0.35, 0.42, z - 0.25);
  t.scale.setScalar(0.62);
  lit(t);
  for (const [a, b, s] of [
    [-0.5, -0.2, 0.72],
    [0.35, -0.35, 0.62],
    [-1.2, 0.15, 0.5],
    [0.1, 0.45, 0.5],
    [1.0, 0.1, 0.42],
    [-0.7, 0.65, 0.36],
  ])
    rock(x + a, 0.12, z + b, s, paint.basalt[Math.floor(rnd() * 4)]);
  ring(x - 0.1, z + 0.1, 1.75);
  add(
    new T.SphereGeometry(0.24, 9, 7),
    paint.buoy.float,
    x + 1.75,
    0.2,
    z + 1.05,
  );
  add(
    new T.CylinderGeometry(0.02, 0.02, 0.6, 5),
    paint.buoy.band,
    x + 1.75,
    0.6,
    z + 1.05,
  );
  add(
    new T.BoxGeometry(0.32, 0.2, 0.03),
    paint.buoy.flag,
    x + 1.92,
    0.78,
    z + 1.05,
  );
}
const kelp = restorationKelp(T);
const shrub = (x, y, z, s, ph) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  parent.add(g);
  const m = kelp.shrub(g, ph);
  m.castShadow = true;
  m.receiveShadow = true;
  return g;
};
const make = await loadReefModels([3], { sea: true });
const leap = (id, x, y, z, s, ry, rz) => {
  const f = make(id);
  const b = new T.Box3().setFromObject(f),
    w = b.getSize(new T.Vector3());
  f.scale.multiplyScalar(s / Math.max(w.x, w.y, w.z));
  f.position.set(x, y, z);
  f.rotation.set(0, ry, rz);
  parent.add(lit(f));
  return f;
};
// place 2: kelp forest
{
  parent = groups[1];
  const [x, z] = spots[1];
  for (const [a, b, s] of [
    [-1.05, -0.15, 0.95],
    [-0.45, -0.75, 1.1],
    [0.35, -0.65, 1.2],
    [1.0, -0.2, 1.0],
    [-0.5, 0.3, 0.85],
    [0.45, 0.25, 0.9],
    [0, -0.2, 1.15],
    [1.4, -0.8, 0.8],
  ]) {
    rock(x + a, 0.02, z + b, 0.34, paint.stone[1], 0.5);
    shrub(x + a, 0.1, z + b, s * 0.82, a * 7);
  }
  ring(x + 0.1, z - 0.1, 1.95);
  leap(3, x - 1.35, 0.5, z + 1.3, 0.5, 1.25, 0);
  ring(x - 1.35, z + 1.4, 0.6);
}
// place 3: bleached rocks and urchins
{
  parent = groups[2];
  const [x, z] = spots[2];
  for (const [a, b, s, k] of [
    [-0.55, -0.35, 0.92, 0],
    [0.55, -0.45, 0.78, 1],
    [-1.35, 0.15, 0.56, 2],
    [0.05, 0.4, 0.62, 0],
    [1.25, 0.15, 0.5, 3],
    [-0.6, 0.85, 0.34, 1],
  ])
    rock(x + a, 0.2, z + b, s, paint.chalk[k], 0.85);
  ring(x, z + 0.1, 1.95);
  for (const [a, y, b] of [
    [-0.35, 0.92, 0.1],
    [0.75, 0.82, 0.05],
    [0.2, 0.72, 0.85],
  ]) {
    add(
      new T.IcosahedronGeometry(0.13, 1),
      chartPaint.urchinBody,
      x + a,
      y,
      z + b,
    );
    for (let i = 0; i < 16; i++) {
      const d = new T.Vector3(
        rnd() - 0.5,
        rnd() * 0.8,
        rnd() - 0.5,
      ).normalize();
      const s = add(
        new T.ConeGeometry(0.02, 0.26, 4).translate(0, 0.16, 0),
        paint.urchin,
        x + a,
        y,
        z + b,
      );
      s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
    }
  }
}
// place 4: planted rocks with Buoy
{
  parent = groups[3];
  const [x, z] = spots[3];
  for (const [a, b, s, k] of [
    [-0.75, -0.25, 0.74, 0],
    [0.55, -0.4, 0.82, 2],
    [0, 0.5, 0.56, 0],
    [1.4, 0.25, 0.46, 3],
    [-1.4, 0.4, 0.4, 2],
  ])
    rock(x + a, 0.15, z + b, s, paint.chalk[k], 0.7);
  ring(x, z + 0.1, 1.95);
  for (const [a, y, b, s] of [
    [-0.75, 0.6, -0.2, 0.62],
    [0.55, 0.64, -0.35, 0.74],
    [0, 0.5, 0.5, 0.5],
    [1.4, 0.4, 0.3, 0.42],
  ])
    shrub(x + a, y, z + b, s, a * 3);
  const f = [-1.4, 0.4];
  add(
    new T.CylinderGeometry(0.025, 0.025, 0.8, 5),
    paint.beacon.ivory,
    x + f[0],
    0.75,
    z + f[1],
  );
  add(
    new T.BoxGeometry(0.36, 0.22, 0.03),
    chartPaint.houseGold,
    x + f[0] + 0.18,
    1.05,
    z + f[1],
  );
  const b = makeRobot(parent, T).body;
  b.position.set(x - 0.55, 1.75, z + 0.75);
  b.scale.setScalar(0.8);
  b.rotation.y = -0.5;
  lit(b);
}
// place 5: the big ship and dolphins
{
  parent = groups[4];
  const [x, z] = spots[4];
  const s = createShip(T, { repaired: true });
  const o = s.root ?? s.group ?? s.model ?? s;
  o.scale.setScalar(0.25);
  o.position.set(x + 0.2, 0.3, z - 0.2);
  o.rotation.y = 0.45;
  parent.add(lit(o));
  ring(x + 0.1, z, 2.35);
  for (const [a, b, sc, rz] of [
    [2.7, 0.9, 0.42, 0.6],
    [3.6, -0.1, 0.34, 0.35],
  ]) {
    const d = createDolphin(T, { scale: 1 });
    const m = d.root ?? d.group ?? d.model ?? d;
    const bx = new T.Box3().setFromObject(m).getSize(new T.Vector3());
    const k = (sc * 4.4) / Math.max(bx.x, bx.y, bx.z);
    m.scale.multiplyScalar(k);
    m.position.set(x + a, 0.62, z + b);
    m.rotation.set(
      bx.z > bx.x ? -rz : 0,
      bx.z > bx.x ? -1.1 : -0.4,
      bx.z > bx.x ? 0 : rz,
    );
    parent.add(lit(m));
    ring(x + a, z + b + 0.1, 0.55);
  }
}
// The same curve paints the buoys and sets the boat course.
parent = scene;
const curve = new T.CatmullRomCurve3(
  [
    [-2.6, -0.9],
    [-0.2, -0.9],
    [1.7, 1.4],
    [1.6, 2.7],
    [-0.9, 3.0],
    [-1.6, 4.9],
    [-0.3, 6.6],
    [1.3, 7.7],
    [1.7, 9.2],
    [0.6, 10.0],
  ].map(([x, z]) => new T.Vector3(x, 0.2, z)),
);
const beads = curve.getSpacedPoints(34);
beads.forEach((p, i) => {
  const m = add(
    new T.SphereGeometry(0.115, 8, 6),
    i % 2 ? paint.paper : paint.buoy.float,
    p.x,
    p.y,
    p.z,
  );
  m.scale.y = 0.7;
});

function projected(point) {
  const v = point.clone().project(cam);
  return [(v.x + 1) / 2, (1 - v.y) / 2].map((value) => +value.toFixed(5));
}
const siteLabels = [
  [0.68, 2.62],
  [0.02, 2.46],
  [-0.06, 2.46],
  [-0.51, 3.01],
  [-0.06, 3.15],
];
const sites = spots.map(([x, z], i) => {
  const [dx, dz] = siteLabels[i];
  const [u, v] = projected(new T.Vector3(x + dx, 0.2, z + dz));
  return [u, v, v];
});
const stations = [0, 1 / 3, 5 / 9, 7 / 9, 1];
const route = curve.getPoints(108).map(projected);
function frame(target, camera) {
  r.render(target, camera);
  return r.domElement.toDataURL("image/png").split(",")[1];
}
function chartFrame(which) {
  groups.forEach((group, i) => {
    group.visible = which === "all" || i === which;
  });
  return frame(scene, cam);
}
function spriteCamera(width, height, x, y, z, targetY) {
  const cam = new T.OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
    0.1,
    70,
  );
  cam.position.set(x, y, z);
  cam.lookAt(0, targetY, 0);
  return cam;
}
async function boatFrame() {
  const scene = new T.Scene();
  lighting(scene, false);
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  });
  const hull = new T.Mesh(dinghyHull(builder), material);
  scene.add(hull);
  const drive = fitDinghy(hull, builder);
  // The integrated dinghy returns its full drive update; older copies expose the pilot update.
  if (typeof drive === "function") drive(0, 0, null, 0);
  else drive.pilotPower(0, 0, null, 0);
  const loader = new GLTFLoader();
  const folder = "../faceted-habitat/runtime/assets/pirate/";
  const [captain, parrot] = await Promise.all([
    loader.loadAsync(folder + "kid-captain-rigged.glb"),
    loader.loadAsync(folder + "parrot-ernest.glb"),
  ]);
  function pose(asset, clip) {
    const mixer = new T.AnimationMixer(asset.scene);
    mixer.clipAction(T.AnimationClip.findByName(asset.animations, clip)).play();
    mixer.setTime(0.13);
    return asset.scene;
  }
  const kid = pose(captain, "Sitting_Idle_Loop");
  // Match the stock sitting pose to the bench in hull-local units.
  kid.position.set(0.12, DINGHY.seat - 0.57, 0.04);
  kid.scale.setScalar(1.66);
  kid.rotation.y = 1.33;
  hull.add(kid);
  const bird = pose(parrot, "Perch_Idle_Loop");
  bird.position.set(...DINGHY.perch);
  bird.rotation.y = 0.85;
  bird.scale.setScalar(1.25);
  hull.add(bird);
  r.setSize(360, 260);
  return frame(scene, spriteCamera(4.8, 3.47, 2.9, 4.7, 8, 0.66));
}
function cloudFrame(part) {
  const scene = new T.Scene();
  const light = new T.Vector3(-0.46, 0.87, 0.19).normalize();
  const shade = new T.Color(paint.cloud);
  const white = new T.Color(paint.foam);
  const color = new T.Color();
  const material = new T.MeshBasicMaterial({ vertexColors: true });

  function puff(x, y, z, sx, sy, sz, turn) {
    const geometry = new T.IcosahedronGeometry(1, 1);
    geometry.scale(sx, sy, sz).rotateY(turn);
    geometry.computeVertexNormals();
    const { position, normal } = geometry.attributes;
    const colors = new Float32Array(position.count * 3);
    const n = new T.Vector3();
    for (let i = 0; i < position.count; i += 3) {
      n.fromBufferAttribute(normal, i);
      color
        .copy(shade)
        .lerp(white, 0.04 + 0.95 * ss(n.dot(light), -0.68, 0.85));
      for (let v = 0; v < 3; v++) color.toArray(colors, (i + v) * 3);
    }
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  // The cloud lobes share a canvas. Their three images keep their curved outlines as they move.
  const forms = {
    left: [
      [-1.48, -0.15, 0.01, 0.87, 0.78, 0.85, 0.4],
      [-0.83, -0.38, 0.37, 0.98, 0.72, 0.74, 1.3],
    ],
    right: [
      [1.54, -0.09, 0.22, 0.8, 0.83, 0.79, 2.1],
      [0.75, -0.38, 0.54, 0.95, 0.72, 0.73, 0.6],
    ],
    top: [
      [-0.43, 0.46, -0.03, 0.93, 0.83, 0.9, 1.1],
      [0.54, 0.29, -0.14, 0.89, 0.81, 0.79, 0.4],
    ],
  };
  for (const form of forms[part]) puff(...form);
  r.setSize(480, 280);
  return frame(scene, spriteCamera(5.35, 3.12, 0, 1.65, 10, 0.29));
}
window.renderMap = {
  chartFrame,
  boatFrame,
  cloudFrame,
  layout: { sites, stations, route },
};
