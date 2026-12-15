import { bubblePose, bowlSlot } from "./reef-delivery.mjs";
import { BUOYS } from "./reef-buoys.mjs";
import { KidCaptain } from "./kid-captain.mjs?v=kid4";
import { makeKidHelmet } from "./kid-helmet.mjs?v=kid4";
import { Parrot } from "./kid-parrot.mjs?v=kid4";
import { SwimCamera } from "./kid-camera.mjs?v=kid4";
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { Swimmer } from "../faceted-habitat/captain-swim.mjs?v=polyone1";
import { loadReefModels } from "./reef-fish.mjs?v=kid4";
import { makeBoat, makeLighthouse } from "./reef-boat.mjs?v=kid4";
import { eckloniaGeometry } from "../faceted-habitat/jeju-life-geometry.mjs";
import {
  reef,
  beach as beachTerrain,
  DEPTH_SHIFT,
  BOAT,
  boatPlace,
  CAPTAIN,
  helmetFit,
  rocks,
  GROTTO, EAVE, seaweedRocks, jambs, offshoreRocks, shoreLimit, schoolPlace,
  comparisonRocks,
  WHITE_Z,
  DEEP_Z,
  FOOT_Z,
  boatCamera,
  splashPoint,
  DEEP_BUOY,
  entries,
  duelEntries,
  HOME,
  blend,
  fishPlace,
  TRACK_RADIUS,
  SECTOR_REACH,
  SECTOR_HALF_ANGLE,
  isSector,
} from "./reef-motion.mjs?v=kid4";

export { T };
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const asset = (name) =>
  new URL("../faceted-habitat/" + name, import.meta.url).href;
const seed = (i) => {
  const x = Math.sin(i * 78.233 + 19.31) * 43758.5453;
  return x - Math.floor(x);
};
const mat = (color) => new T.MeshLambertMaterial({ color, flatShading: true });
function mesh(root, geometry, material, x, y, z) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  root.add(m);
  return m;
}
function batch(scene, geometry, material, items) {
  const instances = new T.InstancedMesh(geometry, material, items.length),
    o = new T.Object3D();
  items.forEach(([x, y, z, sx, sy, sz, angle, color], i) => {
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.y = angle;
    o.updateMatrix();
    instances.setMatrixAt(i, o.matrix);
    if (color) instances.setColorAt(i, new T.Color(color));
  });
  scene.add(instances);
  return instances;
}
function makeFloor(scene, shelf, { bottom, coastMix }) {
  const extended = !!shelf;
  // Keep the original grid under the swimmer. Stretch only the outer edges.
  const rows = extended ? 126 : 78, columns = extended ? 39 : 65;
  const length = 64 * rows / 78;
  const g = new T.PlaneGeometry(56 * columns / 65, length, columns, rows);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, 28 - length / 2);
  const p = g.attributes.position,
    colors = [],
    beach = new T.Color(extended ? "#344048" : "#e7c183"),
    sand = new T.Color("#b9d5bd"),
    outer = new T.Color("#347d78"),
    deep = new T.Color("#7fbcb3"),
    bare = new T.Color("#e4d4c2"),
    trough = new T.Color("#397e90"),
    shade = new T.Color("#1a415e"),
    c = new T.Color();
  const warm = new T.Color("#ecd9a1"), lagoon = new T.Color("#309c9a");
  for (let i = 0; i < p.count; i++) {
    if (extended && Math.abs(p.getX(i)) > 16.5) p.setX(i, Math.sign(p.getX(i)) * 28);
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, bottom(x, z));
    const lane = Math.abs(x - 0.77 * Math.sin(z * 0.32));
    c.copy(sand)
      .lerp(deep, T.MathUtils.smoothstep(-z, 1, 16) * 0.9)
      .lerp(outer, T.MathUtils.smoothstep(lane, 0.8, 5.2));
    if (extended && z >= WHITE_Z) {
      const channel = 1 - T.MathUtils.smoothstep(lane, 2.7, 5.4);
      c.lerp(lagoon, 0.54 * (1 - channel)).lerp(warm, channel * 0.73 * T.MathUtils.smoothstep(z, -12, -8));
      for (const [rx, rz, w, d] of [[10.95, 8.1, 2.4, 1.86], [10.4, -3.2, 3.45, 3.06], [11, -0.5, 1.5, 1.4], [8.7, -5.86, 1.66, 1.14],
        [-9.7, -4.6, 4.1, 2.78], [-13.55, 8.55, 1.4, 1.75]]) {
        const r = Math.hypot((x - rx) / w, (z - rz) / d);
        c.lerp(shade, 0.92 * (1 - T.MathUtils.smoothstep(r, 0.7, 1.62)));
      }
    }
    c.lerp(beach, coastMix(z));
    if (extended && z < WHITE_Z) {
      const patch = Math.sin(2 * x + z) + Math.cos(1.4 * z - x);
      c.lerp(bare, T.MathUtils.smoothstep(WHITE_Z - z, 0, 2) * (0.68 + 0.07 * patch));
      const depth = T.MathUtils.smoothstep(DEEP_Z - z, -0.6, 0.5);
      c.lerp(trough, depth);
      // Bake soft shadows into the sloping floor, away from the key light.
      for (const [rx, rz, w, d, h] of rocks) {
        if (Math.abs(z - rz) > d + 3) continue;
        const r = Math.hypot((x - rx - 0.28 * h) / w, (z - rz + 0.14 * h) / d);
        c.lerp(shade, (0.44 + 0.46 * depth) * (1 - T.MathUtils.smoothstep(r, 0.65, 1.65)));
      }
    }
    // Map the cropped columns and extra northern rows back to the old sand seed.
    const row = Math.floor(i / (columns + 1)) - (rows - 78);
    const grain = row * 66 + i % (columns + 1) + (65 - columns) / 2;
    c.multiplyScalar(
      0.94 + 0.06 * Math.sin(z * 0.92 + x * 0.5) + seed(grain) * 0.045,
    );
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const floorMat = new T.MeshLambertMaterial({ vertexColors: true });
  const time = { value: 0 }, cutaway = { value: false };
  floorMat.onBeforeCompile = (s) => {
    s.uniforms.waterTime = time;
    s.uniforms.cutaway = cutaway;
    s.vertexShader =
      "uniform bool cutaway; varying vec2 sandXZ;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsandXZ=position.xz;\n" +
        "if (cutaway && position.z > 10.4) transformed.y = min(position.y, -6.6);",
      );
    s.fragmentShader =
      "uniform float waterTime;varying vec2 sandXZ;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat waves=sin(sandXZ.x*2.55+sin(sandXZ.y*2.0+waterTime*.46))+sin(sandXZ.y*2.15+sin(sandXZ.x*2.55-waterTime*.28));diffuseColor.rgb*=.97+.135*smoothstep(1.46,1.91,waves)*(1.-smoothstep(9.,13.,sandXZ.y));",
      );
  };
  if (shelf) {
    // Split at the lip so that the nearer shelf can fade without hiding the basin.
    const lip = Math.round((DEEP_Z + 0.6 - p.getZ(0)) / (64 / 78));
    const split = lip * columns * 6;
    const ledge = new T.BufferGeometry().setIndex(g.index);
    for (const [name, attr] of Object.entries(g.attributes)) ledge.setAttribute(name, attr);
    ledge.setDrawRange(split, g.index.count - split);
    // The last strip of deep sand continues underneath the overhang.
    g.setDrawRange(0, split - columns * 6);
    for (let i = (lip - 1) * (columns + 1); i < lip * (columns + 1); i++) {
      p.setXYZ(i, p.getX(i), bottom(p.getX(i), FOOT_Z), -8);
      g.attributes.normal.setXYZ(i, 0, 1, 0);
      g.attributes.color.setXYZ(i, shade.r, shade.g, shade.b);
    }
    const top = floorMat.clone();
    top.onBeforeCompile = floorMat.onBeforeCompile;
    shelf.add(new T.Mesh(ledge, top));
  }
  scene.add(new T.Mesh(g, floorMat));
  return { time, cutaway };
}
function stonesAtDepth(scene, shelf, geometry, items) {
  if (!shelf) return batch(scene, geometry, mat("#ffffff"), items);
  const upper = items.filter(item => item[2] > DEEP_Z);
  const material = mat("#ffffff");
  for (const zone of [upper.filter(a => a[0] < -7), upper.filter(a => a[0] > 7),
    upper.filter(a => Math.abs(a[0]) <= 7)]) {
    if (zone.length) batch(shelf, geometry, material, zone);
  }
  batch(scene, geometry, mat("#ffffff"), items.filter(item => item[2] <= DEEP_Z));
}
// These rocks sit outside the swimming limits. Their outline follows the
// straight walls, which already have a brake band of their own.
const banks = [-1, 1].flatMap(side => [
  ...Array.from({ length: 8 }, (_, i) => [side * 16.95, 10 - i * 3.55, 1.5, 2.6, 2.6 + i % 3 * 0.42]),
  ...[7.9, 11.8, 15.7].map(x => [side * x, -17.88, 2.45, 1.7, 3.4]),
]);
function makeCliffs(scene, rockAsset, cliffs, shelf, bottom) {
  const formations = shelf ? [...cliffs, ...banks] : cliffs;
  const templates = [];
  rockAsset.scene.traverse((n) => {
    if (n.isMesh && ["rocks-2", "rocks-3"].includes(n.name))
      templates.push(n.geometry);
  });
  const darks = ["#515f68", "#606d70", "#465c63", "#586a6f"];
  const chalk = ["#fff6e8", "#ffdbd8", "#f3eae3", "#ffd3ce"];
  const basalt = ["#2a4057", "#364c60", "#263d53", "#374863"];
  for (const [i, source] of templates.entries()) {
    const g = source.clone();
    g.computeBoundingBox();
    const box = g.boundingBox,
      center = box.getCenter(v()),
      size = box.getSize(v());
    g.translate(-center.x, -box.min.y, -center.z);
    g.scale(1 / size.x, 1 / size.y, 1 / size.z);
    const items = [];
    formations.forEach((rock, index) => {
      if (rock === GROTTO || rock === EAVE || jambs.includes(rock)) return;
      const [x, z, rx, rz, h] = rock;
      // Preserve the original stone type and palette along the deep channel.
      const offshore = offshoreRocks.indexOf(rock);
      const j = offshore >= 0 ? offshore + comparisonRocks.length - 2 : index;
      if (j % 2 !== i) return;
      const colors = cliffs === comparisonRocks || z > WHITE_Z || Math.abs(x) > 7 ? darks : z > DEEP_Z ? chalk : basalt;
      items.push([
        x,
        bottom(x, z) - 0.12,
        z,
        rx * 2,
        h,
        rz * 2,
        0,
        colors[j % 4],
      ]);
      const a = (j % 2 ? 1 : -1) * 0.72,
        xx = x + a * rx,
        zz = z + 0.64 * rz;
      items.push([
        xx,
        bottom(xx, zz) - 0.1,
        zz,
        rx * 0.88,
        h * 0.42,
        rz * 0.9,
        0.31,
        colors[(j + 1) % 4],
      ]);
    });
    if (shelf) {
      for (let j = 0; j < 6; j++) {
        const side = i ? 1 : -1;
        items.push([side * (5.55 + seed(j + i) * 0.65), -17.5 - DEPTH_SHIFT + j * 2.05,
          -31 + seed(j * 6 + i) * 1.2, 5.5, 4.6, 3.9, j * 0.32,
          ["#273d56", "#38596a", "#48737f", "#527889", "#79969b", "#acc3be"][j]]);
      }
      if (i) items.push([3.8, -9.5 - DEPTH_SHIFT, -28.8, 1.25, 1.15, 1, 0, "#efc6a7"]);
    }
    stonesAtDepth(scene, shelf, g, items);
  }
}
function makeKelp(scene, cliffs, bottom) {
  const tint = ["#49784c", "#63874b", "#437968", "#779453"];
  const time = { value: 0 },
    captain = { value: v() };
  for (let kind = 0; kind < 2; kind++) {
    const plant = new T.MeshLambertMaterial({
      color: "#ffffff",
      side: T.DoubleSide,
      forceSinglePass: true, // Avoid drawing every blade twice as the ledge fades.
      vertexColors: true,
    });
    plant.onBeforeCompile = (s) => {
      s.uniforms.kelpClock = time;
      s.uniforms.swimmerAt = captain;
      s.vertexShader =
        "uniform float kelpClock;uniform vec3 swimmerAt;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvec3 rootPos=instanceMatrix[3].xyz;vec2 away=rootPos.xz-swimmerAt.xz;float tip=max(position.y,0.0);transformed.x+=tip*tip*.068*sin(kelpClock*1.2+rootPos.z+rootPos.x*.4);float nearPlayer=(1.0-smoothstep(.2,1.5,length(away)))*(1.0-smoothstep(.7,2.5,abs(rootPos.y+1.0-swimmerAt.y)));transformed.xz+=normalize(away+.0001)*tip*tip*.18*nearPlayer;",
        );
    };
    const items = [];
    for (let j = 0; j < 81; j++) {
      const z = -18 + seed(j * 5 + kind) * 30,
        side = j % 2 ? 1 : -1;
      const x = side * (2.55 + seed(j * 5 + 2 + kind) * 5.15);
      const h = 0.53 + seed(j * 9 + 4 + kind) * 0.83;
      if (cliffs === rocks && (z < WHITE_Z || z < -9 || Math.abs(x) < 4.35 || j % 3)) continue;
      const onRock = cliffs.some(
        ([rx, rz, w, d]) => ((x - rx) / w) ** 2 + ((z - rz) / d) ** 2 < 0.74,
      );
      if (!onRock && bottom(x, z) < -1.8)
        items.push([
          x,
          bottom(x, z) - 0.04,
          z,
          h,
          h * (1 + seed(j + kind) * 0.34),
          h,
          seed(j * 3 + kind) * 6.28,
          tint[j % 4],
        ]);
    }
    if (cliffs === rocks && !kind)
      items.push([-1.35, bottom(-1.35, -21.7), -21.7, 0.85, 1, 0.85, 2, tint[0]]);
    const blade = eckloniaGeometry(kind);
    if (cliffs === rocks) {
      for (const [x, z, w, d, h] of seaweedRocks) {
        for (let i = 0; i < 5; i++) {
          const angle = i * 1.25 + kind * 0.61;
          const k = 0.42 + 0.36 * seed(i + x);
          items.push([x + w * 0.48 * Math.sin(angle), bottom(x, z) + h * 0.71 - 0.19,
            z + d * 0.5 * Math.cos(angle), k, k, k, angle, ["#549032", "#8fb446", "#528046"][i % 3]]);
        }
      }
      for (let j = 0; j < 86; j++) {
        const n = j * 2 + kind;
        const x = (n % 36 - 17.5) * 0.88 + 0.45 * seed(n + 22);
        const z = -10.15 - Math.floor(n / 36) * 1.1 - seed(n * 3);
        if (Math.abs(x) < 1.24 && n % 4) continue;
        const h = 0.78 + seed(n + 52) * 0.85;
        items.push([x, bottom(x, z) - 0.06, z, h, h * 1.19, h, n, tint[(j + kind) % 4]]);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 19; j++) {
          const x = side * (14.6 + seed(j + kind) * 1.03), z = j * 1.18 - 10.1 + kind * 0.55;
          items.push([x, bottom(x, z), z, 1, 0.8 + 0.64 * seed(j), 1, j, tint[j % 4]]);
        }
      }
      for (const left of [-16, -10, -5, 0, 5, 10]) {
        const right = left === -16 ? -10 : left === 10 ? 16 : left + 5;
        const group = items.filter(([x]) => x >= left && x < right);
        for (const forest of [true, false]) {
          const row = group.filter(([, , z]) => (z <= -10) === forest);
          if (row.length) batch(scene, blade, plant, row);
        }
      }
    } else batch(scene, blade, plant, items);
  }
  return { time, captain };
}
// Low ledges, the lip of the cave, and the banks use one faceted stone mesh.
// The cave mouth faces the camera. Its dark lining ends inside the solid footprint.
function makeBanks(shelf, bottom) {
  const stones = [], foam = [];
  const stone = (x, z, y, w, h, d, color, turn = 0) =>
    stones.push([x, y, z, w, h, d, turn, color]);
  const slate = ["#304c59", "#3a555e", "#536a70", "#455863"];
  for (let i = 0; i < 27; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 27);
    const x = -9.7 + r * 3.85 * Math.sin(a), z = -4.75 + r * 2.96 * Math.cos(a);
    stone(x, z, bottom(x, z) + 0.16, 1.33, 0.31 + seed(i) * 0.18, 1.08, slate[i % 4], a);
  }
  // A broken ridge continues across the near bank even when the land is cut away.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const x = side * (5.55 + 0.66 * i);
      const z = shoreLimit(x) + 1.45 + 0.24 * seed(i);
      const h = 0.58 + 0.83 * seed(44 + i);
      stone(x, z, -6.55 + h * 0.42, 0.94, h, 1, slate[i % 4], i);
      stone(x, z + 1.08, -5.95, 1.18, h * 1.55, 1.25, slate[(i + 1) % 4], i);
    }
  }
  const [cx, cz] = GROTTO, floor = bottom(cx, cz);
  stone(cx, cz, floor + 1, 3.05, 1.8, 2.25, "#273846");
  stone(cx, cz + 1.05, floor + 1, 1.72, 1.47, 1.65, "#091628");
  for (const [x, z, w, d, h] of jambs)
    stone(x, z, floor + 0.79, w * 1.08, h - 0.75, d * 1.08, "#34455a");
  for (const sign of [-1, 1]) {
    stone(cx + sign * 1.87, cz + 1.05, floor + 0.82, 1.08, 1.6, 1.39, "#374859", sign * 0.42);
    stone(cx + sign * 1.6, cz + 0.72, floor + 1.76, 1.14, 1.34, 1.26, "#455767", sign * 0.23);
  }
  stone(cx, cz, floor + 2.5, 2.65, 1.08, 2.02, "#586976", -0.14);
  stone(cx, cz + 1.56, floor + 2.38, 2.02, 0.51, 1.35, "#415868", 0.1);
  const [ex, ez] = EAVE, base = bottom(ex, ez);
  stone(ex, ez, base + 0.89, 1.65, 1.8, 2.15, "#253c4f");
  stone(ex - 0.67, ez, base + 2.28, 2.32, 0.68, 2.27, "#384959", -0.22);
  stone(ex - 0.72, ez, base + 2.85, 2.17, 0.47, 1.95, "#65727a", -0.22);
  batch(shelf, new T.DodecahedronGeometry(1), mat("#ffffff"), stones);
  // Thin curved threads and scattered froth sweeping past the western rocks.
  for (let i = 0; i < 13; i++) {
    const start = -11.25 + 3.42 * seed(i + 52), row = 8.18 + 2.27 * seed(i * 9);
    for (let j = 0; j < 11; j++) {
      const x = start + 0.17 * j, z = row + 0.23 * Math.sin(0.45 * j + i);
      const r = 0.026 + seed(i * 41 + j) * 0.075;
      foam.push([x, -5.6 + 0.28 * Math.cos(i), z, r * 1.65, 0.021, r * 0.55, -0.5 * Math.cos(j * 0.45 + i)]);
      if (j % 2) foam.push([x, -5.42 + 0.11 * j, z + 0.3 * seed(i + j), r * 0.5, r * 0.5, r * 0.5, 0]);
    }
  }
  const current = batch(shelf, new T.OctahedronGeometry(1), mat("#d9fff4"), foam);
  return t => {
    current.position.x = 0.57 * Math.sin(t * 1.6);
    current.position.z = 0.22 * Math.cos(t * 1.6);
  };
}

// Young fish share three instanced meshes. The larger fish lead each group,
// so sending one fish never moves the whole shoal.
function makeSchools(shelf, animals) {
  const colors = {
    0: ["#948774", "#735247"], 4: ["#ffcd49", "#362a36"],
    5: ["#2685eb", "#ffda39"], 6: ["#ec816e", "#ffbb82"], 7: ["#2b485c", "#223547"],
  };
  const young = animals.flatMap(f => (f.e.school ?? []).map(([x, z], i) => ({
    f, x, z, paint: colors[f.s].map(c => new T.Color(c)), size: (0.61 + i % 3 * 0.048) * (f.s === 5 || f.s === 6 ? 0.81 : 1),
  })));
  const parts = (geometry, index) => batch(shelf, geometry, mat("#ffffff"),
    young.map(({ f }) => [0, 0, 0, 1, 1, 1, 0, colors[f.s][index]]));
  const body = parts(new T.IcosahedronGeometry(1, 0), 0);
  const tail = parts(new T.ConeGeometry(1, 1, 4).rotateX(Math.PI / 2), 1);
  const eye = parts(new T.OctahedronGeometry(1), 1);
  eye.material.color.set("#162539");
  const o = new T.Object3D();
  for (const m of [body, tail, eye]) m.frustumCulled = false;
  return t => {
    let count = 0;
    for (const [i, { f, x, z, size, paint }] of young.entries()) {
      if (f.caught || !f.node.visible) continue;
      const a = t * 1.55 + i;
      const q = schoolPlace(f.node.position, f.s, x, z, a);
      if (!q) continue;
      o.rotation.y = f.heading + 0.17 * Math.sin(a * 3);
      o.position.copy(q);
      const part = (mesh, w, h, length) => {
        o.scale.set(size * w, size * h, size * length);
        o.updateMatrix();
        mesh.setMatrixAt(count, o.matrix);
        mesh.setColorAt(count, paint[mesh === tail ? 1 : 0]);
      };
      part(body, 0.15, 0.23, 0.44);
      o.translateZ(-size * 0.44);
      o.translateX(0.063 * Math.sin(t * 9 + i));
      part(tail, 0.047, 0.17, 0.22);
      o.position.copy(q);
      o.translateZ(size * 0.246);
      o.position.y += size * 0.06;
      part(eye, 0.118, 0.057, 0.057);
      count++;
    }
    for (const m of [body, tail, eye]) {
      m.count = count;
      m.visible = count > 0;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  };
}

function makeUrchins(scene, bottom) {
  // Each triangle of a small icosahedron rises to a single spine.
  const faces = new T.IcosahedronGeometry(1).attributes.position;
  const points = [];
  for (let i = 0; i < faces.count; i += 3) {
    const a = v().fromBufferAttribute(faces, i), b = v().fromBufferAttribute(faces, i + 1),
      c = v().fromBufferAttribute(faces, i + 2), tip = a.clone().add(b).add(c).setLength(1.85);
    points.push(a, b, tip, b, c, tip, c, a, tip);
  }
  const spikes = new T.BufferGeometry().setFromPoints(points);
  spikes.computeVertexNormals();
  const items = [];
  for (const [x, z, r] of [[1.8, -18.6, 0.18], [1.25, -19, 0.12], [-2, -22.6, 0.16],
    [1.05, -24, 0.17], [1.6, -24.25, 0.11], [-0.65, -26.6, 0.15], [-0.2, -26.5, 0.2]])
    items.push([x, bottom(x, z) + r * 0.55, z, r, r, r, z, "#493958"]);
  batch(scene, spikes, mat("#ffffff"), items);
}
function makeVent(scene) {
  const motes = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5),
    new T.MeshPhongMaterial({ color: "#b2f9ff", emissive: "#348d9d", shininess: 90,
      transparent: true, opacity: 0.46, depthWrite: false }), 24);
  scene.add(motes);
  const o = new T.Object3D();
  motes.frustumCulled = false;
  return (t, z) => {
    motes.visible = z < DEEP_Z + 3 && z > FOOT_Z - 4;
    if (!motes.visible) return;
    for (let i = 0; i < motes.count; i++) {
      const age = (seed(i + 53) + t * (0.07 + seed(i) * 0.04)) % 1;
      o.position.set((i % 2 ? 1 : -1) * (2 + seed(i) * 0.8) + 0.15 * Math.sin(16 * age + i),
        -16.8 - DEPTH_SHIFT + 15 * age, -30.5 + seed(i + 18) * 1.4);
      o.scale.setScalar((0.05 + 0.09 * seed(i + 109)) * Math.sin(Math.PI * age));
      o.updateMatrix();
      motes.setMatrixAt(i, o.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  };
}
export function makeBuoy(scene, home, bottom) {
  const buoy = new T.Group();
  scene.add(buoy);
  buoy.position.set(home.x, 0, home.z);
  const orange = mat("#ff8652"),
    cream = mat("#fff1d2"),
    dark = mat("#3b5259");
  const float = new T.Group();
  buoy.add(float);
  // Roll around the float's center, always directly above the sinker.
  mesh(float, new T.SphereGeometry(0.42, 12, 8), orange, 0, 0, 0).scale.y =
    0.9;
  mesh(
    float,
    new T.CylinderGeometry(0.408, 0.408, 0.13, 12),
    cream,
    0,
    0.02,
    0,
  );
  mesh(float, new T.CylinderGeometry(0.025, 0.025, 0.86, 6), cream, 0, 0.68, 0);
  const flag = mesh(
    float,
    new T.PlaneGeometry(0.5, 0.27),
    new T.MeshBasicMaterial({ color: "#ff8956", side: T.DoubleSide }),
    0.23,
    0.94,
    0,
  );
  flag.rotation.y = -0.25;
  const low = bottom(home.x, home.z);
  if (home === DEEP_BUOY) {
    // Orange and cream beads mark the rope at swimming depth.
    batch(buoy, new T.SphereGeometry(1, 10, 6), mat("#ffffff"), [
      [0, low + 1.8, 0, 0.29, 0.29, 0.29, 0, "#ff8652"],
      [0, low + 2.35, 0, 0.14, 0.14, 0.14, 0, "#fff1d2"],
      [0, low + 2.8, 0, 0.17, 0.17, 0.17, 0, "#ff8652"],
    ]);
  }
  mesh(
    buoy,
    new T.CylinderGeometry(0.028, 0.033, -low, 7),
    mat("#ba945f"),
    0,
    low / 2,
    0,
  );
  mesh(
    buoy,
    new T.DodecahedronGeometry(0.43),
    dark,
    0,
    low + 0.15,
    0,
  ).scale.set(1, 0.48, 0.8);
  const zone = mesh(
    buoy,
    new T.TorusGeometry(1.02, 0.036, 5, 54),
    new T.MeshBasicMaterial({
      color: "#fff0a5",
      transparent: true,
      opacity: 0.76,
    }),
    0,
    low + 0.16,
    0,
  );
  zone.rotation.x = -Math.PI / 2;
  function update(t) {
    float.position.y = Math.sin(t * 1.7) * 0.075 - 0.05;
    float.rotation.z = Math.sin(t * 0.96) * 0.06;
    zone.scale.setScalar(1 + Math.sin(t * 2) * 0.035);
  }
  return { home, float, update };
}
function shadow(scene) {
  const m = mesh(
    scene,
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({
      color: "#154c56",
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
function basalt(scene, bottom) {
  const stones = [];
  const palette = ["#25333c", "#39474e", "#303b41", "#435157"];
  for (let i = 0; i < 78; i++) {
    const x = i % 26 - 12.5 + 0.44 * seed(i);
    const z = 12.36 + Math.floor(i / 26) * 1.38 + seed(i + 17) * 0.8;
    const size = 0.5 + seed(i + 21) * 0.72;
    stones.push([x, bottom(x, z) - 0.14, z, size * 1.48, size * 0.8, size, i, palette[i % 4]]);
  }
  batch(scene, new T.DodecahedronGeometry(1), mat("#ffffff"), stones);
  makeLighthouse(scene);
}
function beachProps(scene, bottom) {
  const pebbles = [];
  for (let i = 0; i < 37; i++) {
    const x = (seed(i + 21) - 0.5) * 18,
      z = 12.4 + seed(i + 84) * 5;
    const size = 0.1 + seed(i + 43) * 0.23;
    pebbles.push([
      x,
      bottom(x, z) + 0.07,
      z,
      size * 1.5,
      size * 0.8,
      size,
      i,
      "#655d59",
    ]);
  }
  batch(scene, new T.DodecahedronGeometry(1), mat("#ffffff"), pebbles);
  const post = mat("#98663f"),
    cap = mat("#fff0c9");
  for (const x of [-2.1, 2.2]) {
    const z = 13.4,
      y = bottom(x, z);
    mesh(
      scene,
      new T.CylinderGeometry(0.092, 0.11, 0.82, 8),
      post,
      x,
      y + 0.39,
      z,
    );
    mesh(
      scene,
      new T.CylinderGeometry(0.098, 0.098, 0.11, 8),
      cap,
      x,
      y + 0.68,
      z,
    );
  }
  const ring = mesh(
    scene,
    new T.TorusGeometry(0.28, 0.07, 8, 24),
    mat("#f07b47"),
    -2.1,
    bottom(-2.1, 13.4) + 0.4,
    13.46,
  );
  ring.rotation.y = 0.15;
}
function shoreline(scene, bottom, duelStudy) {
  const water = mesh(
    scene,
    new T.PlaneGeometry(55, 96),
    new T.MeshBasicMaterial({
      color: "#47bbbd",
      transparent: true,
      depthWrite: false,
      opacity: 0.36,
    }),
    0,
    0.012,
    -27,
  );
  water.rotation.x = -Math.PI / 2;
  if (duelStudy) {
    water.material.side = T.DoubleSide;
    water.material.forceSinglePass = true;
  }
  water.renderOrder = 1;
  const surfaceTime = { value: 0 };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceTime = surfaceTime;
    shader.vertexShader =
      "varying vec2 waveXY;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nwaveXY = position.xy + vec2(0.,20.);",
      );
    shader.fragmentShader =
      "varying vec2 waveXY; uniform float surfaceTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
       float crest = sin(waveXY.y*5.2 + sin(waveXY.x*1.1 + surfaceTime*.5) + surfaceTime*1.2);
       float rippleMask = sin(waveXY.x*2.1 + waveXY.y*.7) + sin(waveXY.y*1.3 - surfaceTime*.4);
       float glint = smoothstep(.94,.995,crest)*smoothstep(.6,1.5,rippleMask);
       if (!gl_FrontFacing) diffuseColor.rgb = vec3(.52,.91,.94);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.96,.92), glint*.85);`,
      );
  };
  const foam = new T.Group();
  scene.add(foam);
  const foamMat = new T.MeshBasicMaterial({
    color: "#fffae5",
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const froth = [];
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.87;
    const z = (duelStudy ? 12.06 : 11.85) + Math.sin(x * 0.7) * 0.13;
    froth.push([x, 0.045, z, 0.48 + seed(i) * 0.3, 1, 0.055 + seed(i + 1) * (duelStudy ? 0.23 : 0.035), 0]);
  }
  batch(foam, new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2), foamMat, froth).renderOrder = 2;
  const coast = new T.Group();
  scene.add(coast);
  if (duelStudy) basalt(coast, bottom);
  else beachProps(coast, bottom);
  const wakes = [0, 1].map(() => {
    const wake = mesh(
      scene,
      new T.RingGeometry(0.93, 1, 24),
      new T.MeshBasicMaterial({
        color: "#e4fff9",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      0,
      0.048,
      0,
    );
    wake.rotation.x = -Math.PI / 2;
    wake.renderOrder = 2;
    return wake;
  });
  return { water, foam, wakes, surfaceTime, coast };
}
function makeSector(parent, reach = SECTOR_REACH, halfAngle = SECTOR_HALF_ANGLE) {
  const fan = new T.Group();
  parent.add(fan);
  const arc = [];
  for (let i = 0; i <= 48; i++) {
    const angle = halfAngle * ((2 * i) / 48 - 1);
    arc.push(
      v(reach * Math.sin(angle), 0, -reach * Math.cos(angle)),
    );
  }
  const points = [v(), ...arc];
  const surface = new T.BufferGeometry().setFromPoints(points);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  surface.setIndex(indices);
  mesh(
    fan,
    surface,
    new T.MeshBasicMaterial({
      color: "#fff1a0",
      transparent: true,
      opacity: 0.15,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  const edge = new T.LineLoop(
    new T.BufferGeometry().setAttribute("position", surface.attributes.position),
    new T.LineBasicMaterial({
      color: "#fff2a0",
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    }),
  );
  edge.renderOrder = 2;
  fan.add(edge);
  // The outline and surface share vertices, with different draw indices.
  function reshape(length, angle) {
    if (length === reach && angle === halfAngle) return;
    reach = length;
    halfAngle = angle;
    const positions = surface.attributes.position;
    for (let i = 0; i <= 48; i++) {
      const a = angle * (2 * i / 48 - 1);
      positions.setXYZ(i + 1, length * Math.sin(a), 0, -length * Math.cos(a));
    }
    positions.needsUpdate = true;
    surface.boundingSphere = edge.geometry.boundingSphere = null;
  }
  return { fan, reshape };
}
function makeBreath(scene) {
  const kidHelmet = CAPTAIN.model === "kid";
  const hands = [v(), v()];
  const film = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { handL: { value: hands[0] }, handR: { value: hands[1] } },
    vertexShader: `
      varying vec3 n, eye, viewPoint;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        viewPoint = p.xyz;
        eye = isOrthographic ? vec3(0.,0.,1.) : -p.xyz;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 n, eye, viewPoint;
      #ifdef KID_HELMET
        uniform vec3 handL, handR;
        float handDistance(vec3 hand) {
          vec2 atHand = viewPoint.xy * (isOrthographic ? 1. : hand.z / viewPoint.z);
          return distance(atHand, hand.xy);
        }
      #endif
      void main() {
        vec3 N = normalize(n);
        float edge = 1. - clamp(dot(N, normalize(eye)), 0., 1.);
        float rim = pow(edge, 2.1);
        float band = sin(8. * N.x - 5. * N.y + edge * 6.);
        vec3 film = mix(vec3(.18,.75,1.), vec3(1.,.72,.92), .45 + .4 * band);
        vec2 arc = vec2(.87 * N.x + .5 * N.y, .5 * N.x - .87 * N.y);
        float glint = 1. - smoothstep(.68, 1., length((arc - vec2(-.1,-.75)) * vec2(4.4,15.)));
        glint += 1. - smoothstep(.6, 1., length((arc - vec2(.22,-.73)) * vec2(18.,21.)));
        float sheen = pow(max(N.y,0.), 4.) * .3;
        float alpha = min(.95, .04 + rim * .95 + sheen + glint * .82 + edge * .15);
        #ifdef KID_HELMET
          // Fade only the film over the palms. Opaque hat depth is respected.
          float hand = min(handDistance(handL), handDistance(handR));
          alpha = min(.84, .024 + rim * .83 + sheen * .68 + glint * .78 + edge * .09)
            * mix(.08, 1., smoothstep(.20, .32, hand));
        #endif
        gl_FragColor = vec4(mix(film, vec3(1.), min(1.,glint + rim * .85)), alpha);
        #include <colorspace_fragment>
      }`,
  });
  const helmetFilm = kidHelmet ? film.clone() : film;
  if (kidHelmet) {
    helmetFilm.defines = { KID_HELMET: 1 };
    helmetFilm.uniforms = film.uniforms;
  }
  const collar = kidHelmet ? makeKidHelmet(helmetFilm) : null;
  const breath = collar?.mesh ?? new T.Mesh(new T.SphereGeometry(1, 40, 28), helmetFilm);
  breath.renderOrder = kidHelmet ? 2 : 3;
  const bead = new T.Mesh(new T.SphereGeometry(1, 12, 9), film);
  bead.renderOrder = 3;
  scene.add(breath, bead);
  const head = v(), crown = v();
  return {
    breath, film,
    update(captain, p, eye, t, size, shake, seal) {
      captain.bones[CAPTAIN.head].getWorldPosition(head);
      if (kidHelmet) {
        captain.equipment.center.getWorldPosition(head);
        crown.copy(head);
        captain.equipment.hands.forEach((point, i) =>
          point.getWorldPosition(hands[i]).applyMatrix4(eye.matrixWorldInverse));
      } else captain.equipment[CAPTAIN.crown].getWorldPosition(crown);
      const fit = helmetFit(head.toArray(), crown.toArray(), size * (kidHelmet ? 1 : p.air));
      const wave = p.y < 0 ? 0.016 * Math.sin(3.6 * t) : 0;
      if (collar) {
        head.x += shake * fit.radius * 0.015;
        collar.update(captain.bones, head, fit.radius * (1 + wave + 0.09 * Math.abs(shake)), seal);
      } else {
        breath.visible = fit.radius > 0.001;
        breath.position.fromArray(fit.center);
        breath.position.x += shake * fit.radius * 0.2;
        breath.quaternion.copy(eye.quaternion);
        const stretch = wave + (p.y < 0 ? 0.14 * shake : 0);
        breath.scale.set(1 + stretch, 1 - stretch, 1).multiplyScalar(fit.radius);
      }
      const age = t % 3.6;
      bead.visible = age < 1.1 && p.y < -2.4 && breath.visible;
      if (bead.visible) {
        bead.position.copy((captain.kid || captain.stick) ? breath.position : head).addScaledVector(eye.up, fit.radius * 0.76 + age * 1.53);
        bead.position.x += fit.radius * 0.4 + 0.11 * Math.sin(age * 5);
        bead.scale.setScalar(((captain.kid || captain.stick) ? 0.16 * fit.radius : 0.106) * Math.sin(Math.PI * age / 1.1));
      }
    },
  };
}
export async function createWorld(canvas, singleChromis = false, duelStudy = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color("#55adba");
  scene.fog = new T.Fog("#5aa6b4", 14, 39);
  const camera = new T.OrthographicCamera(-5, 5, 9, -9, 0.1, 85),
    center = v(),
    projected = v(),
    view = v(),
    // Down the cliff the view follows from behind, where things ahead look smaller.
    chase = new T.PerspectiveCamera(),
    aimRay = new T.Raycaster();
  scene.add(new T.HemisphereLight("#d9ffff", "#88a29b", 1.65));
  const light = new T.DirectionalLight("#fff4d2", 1.92);
  light.position.set(-6, 13, 2.5);
  scene.add(light);
  const roster = singleChromis ? entries.slice(0, 1) : duelStudy ? duelEntries : entries;
  const loader = new GLTFLoader();
  const kid = CAPTAIN.model === "kid";
  const [captainAsset, stones, makeFish, parrotAsset] = await Promise.all([
    loader.loadAsync(asset("runtime/assets/pirate/" + (kid ? "kid-captain-rigged.glb?v=kid4" : CAPTAIN.model + ".gltf"))),
    loader.loadAsync(asset("assets/rock-modules.glb")),
    loadReefModels(roster.map((e) => e.s)),
    kid ? loader.loadAsync(asset("runtime/assets/pirate/parrot-ernest.glb")) : null,
  ]);
  const cliffs = duelStudy ? rocks : comparisonRocks;
  const shelf = duelStudy ? new T.Group() : null;
  if (shelf) scene.add(shelf);
  const terrain = duelStudy ? reef : beachTerrain;
  const { bottom, waterPose } = terrain;
  const seabed = makeFloor(scene, shelf, terrain);
  makeCliffs(scene, stones, cliffs, shelf, bottom);
  if (shelf) makeUrchins(shelf, bottom);
  const current = shelf && makeBanks(shelf, bottom);
  const shore = shoreline(scene, bottom, duelStudy);
  const radar = new T.Group();
  scene.add(radar);
  const ring = mesh(
    radar,
    new T.RingGeometry(TRACK_RADIUS - 0.038, TRACK_RADIUS, 64),
    new T.MeshBasicMaterial({
      color: "#fff2a0",
      transparent: true,
      opacity: 0.9,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  ring.rotation.x = -Math.PI / 2;
  const sector = makeSector(radar);
  sector.fan.visible = false;
  radar.visible = false;
  const kelp = makeKelp(shelf ?? scene, cliffs, bottom),
    buoys = (duelStudy ? BUOYS : [HOME]).map(home => makeBuoy(scene, home, bottom));
  const drawBoat = duelStudy ? makeBoat(scene, buoys) : null;
  const pebbles = [];
  for (let i = 0; i < 130; i++) {
    const x = seed(i * 3) * 16 - 8,
      z = seed(i * 3 + 1) * 30 - 19,
      k = 0.045 + 0.12 * seed(i * 3 + 2);
    pebbles.push([
      x,
      bottom(x, z) + k * 0.18,
      z,
      k * 1.5,
      k * 0.45,
      k,
      i,
      ["#909b84", "#bac2a3", "#68928a"][i % 3],
    ]);
  }
  if (duelStudy) {
    for (let i = 0; i < 145; i++) {
      const z = -9.3 + 17.2 * seed(i + 551);
      const x = (i % 2 ? 1 : -1) * (3.35 + 1.58 * seed(i * 3));
      const k = 0.06 + seed(i + 204) ** 3 * 0.41;
      pebbles.push([x, bottom(x, z) + k * 0.19, z, k * 1.4, k * 0.62, k, i,
        ["#837d71", "#c1af91", "#657675", "#b1a693"][i % 4]]);
    }
    for (let i = 0; i < 95; i++) {
      const x = seed(i + 98) * 14 - 7, z = WHITE_Z - seed(i + 204) * 40;
      const k = 0.06 + 0.23 * seed(i + 409);
      pebbles.push([x, bottom(x, z) + k * 0.15, z, k * 1.5, k * 0.55, k, i,
        z > DEEP_Z ? i % 2 ? "#fff4dc" : "#e9bfc0" : "#344e60"]);
    }
  }
  stonesAtDepth(scene, shelf, new T.DodecahedronGeometry(1, 0), pebbles);
  const particles = new Float32Array(96 * 3);
  for (let i = 0; i < 96; i++) {
    particles[i * 3] = seed(i * 3) * 18 - 9;
    particles[i * 3 + 1] = -seed(i * 3 + 1) * 5.6 - (duelStudy ? DEPTH_SHIFT : 0);
    particles[i * 3 + 2] = seed(i * 3 + 2) * 33 - 21;
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(particles, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: "#d7ffff",
      size: 0.04,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  const captain = kid
    ? new KidCaptain(captainAsset, scene)
    : new Swimmer(captainAsset, scene, bottom),
    captainShadow = shadow(scene);
  captain.root.scale.setScalar(CAPTAIN.scale);
  const parrot = kid ? new Parrot(scene, buoys, parrotAsset) : null;
  const walkPose = kid ? [] : captain.base.map(([bone]) => ({
    bone,
    position: v(),
    rotation: new T.Quaternion(),
  }));
  const seaTint = new T.Color("#5aa6b4"),
    deepTint = new T.Color("#234769"),
    skyTint = new T.Color("#a2dccc");
  const animals = roster.map(
    (e, i) => {
      const node = makeFish(e.s);
      const p = fishPlace(e, 0, terrain);
      node.position.set(p.x, p.y, p.z);
      scene.add(node);
      return {
        e,
        s: e.s,
        i,
        node,
        baseScale: node.scale.clone(),
        shadow: shadow(scene),
        caught: false,
        delivery: null,
        heading: 0,
      };
    },
  );
  // An instanced strip can span the whole screen vertically but be entirely
  // outside its narrow sides. Test its box before submitting all its triangles.
  const clip = new T.Frustum(), projection = new T.Matrix4();
  const strips = shelf?.children.filter(m => m.isInstancedMesh) ?? [];
  for (const m of strips) {
    m.computeBoundingBox();
    m.boundingBox.expandByScalar(0.85);
  }
  const schools = shelf && makeSchools(shelf, animals);
  const sphere = new T.SphereGeometry(1, 12, 9);
  const bubbleMaterial = new T.MeshPhongMaterial({
    color: "#b2f9ff",
    emissive: "#348d9d",
    shininess: 90,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const bubble = mesh(scene, sphere, bubbleMaterial, 0, 0, 0);
  bubble.visible = false;
  const edge = mesh(
    bubble,
    new T.TorusGeometry(0.93, 0.043, 5, 32),
    new T.MeshBasicMaterial({
      color: "#dcffff",
      transparent: true,
      opacity: 0.88,
    }),
    0,
    0,
    0,
  );
  const vent = duelStudy ? makeVent(scene) : null;
  const helmet = duelStudy ? makeBreath(scene) : null;
  const breath = helmet?.breath;
  // The film is the same as the captain's breath bubble, without the hand mask.
  // Pool by concurrent sends so a new duel can use the original bubble at once.
  const film = helmet?.film ?? bubbleMaterial;
  const glass = new T.SphereGeometry(1, 28, 20);
  const sends = [];
  const bowl = duelStudy ? mesh(scene, glass, film, 0, 0, 0) : null;
  if (bowl) {
    bowl.name = "Deck bowl";
    bowl.visible = false;
    bowl.renderOrder = 3;
  }
  const bowlRadius = 0.49 * BOAT.scale;
  const rollAxis = v(0, 0, 1);
  function drawDeliveries(p, t, dt, route) {
    for (const orb of sends) orb.visible = false;
    if (bowl) bowl.visible = false;
    const seated = bowl && p.deck && p.jump == null && (p.board == null || p.board >= 1.2);
    const count = seated ? animals.reduce((n, f) => n + Number(f.caught), 0) : 0;
    if (count) {
      // The aft crossbar rolls with the hull. Fish and bowl share the centre.
      const boat = boatPlace(route?.target ?? HOME, t);
      bowl.position.set(-1.5 * BOAT.scale, 0.375 * BOAT.scale + bowlRadius, 0)
        .applyAxisAngle(rollAxis, boat.roll);
      bowl.position.x += boat.x;
      bowl.position.y += boat.y;
      bowl.position.z += boat.z;
      bowl.scale.setScalar(bowlRadius);
      bowl.visible = true;
    }
    let active = 0;
    for (const f of animals) {
      if (!f.caught) continue;
      const { node, delivery } = f;
      f.shadow.visible = node.visible = false;
      if (count) {
        const slot = bowlSlot(delivery.slot, count, t);
        node.position.set(slot.x, slot.y, slot.z).multiplyScalar(bowlRadius).add(bowl.position);
        node.scale.copy(f.baseScale).multiplyScalar(slot.scale * bowlRadius);
        node.rotation.set(0, slot.heading, 0);
      } else {
        const pose = bubblePose(delivery, t);
        if (!pose || p.rope !== undefined) continue;
        const orb = sends[active] ??= mesh(scene, glass, film, 0, 0, 0);
        orb.name = "To boat " + active++;
        orb.visible = true;
        orb.renderOrder = 3;
        orb.scale.setScalar(pose.radius);
        orb.position.copy(pose);
        const age = t - delivery.time;
        node.position.copy(pose);
        node.position.y += 0.065 * pose.scale * Math.sin(6 * age);
        node.rotation.set(0, f.heading + 0.38 * Math.sin(age * 3.4), 0);
        node.scale.copy(f.baseScale).multiplyScalar(pose.scale);
      }
      node.visible = true;
      node.userData.update?.(dt);
    }
  }
  // Sand thrown up while the grouper drives its head into the rock.
  const sandGrain = new T.IcosahedronGeometry(1, 1);
  const sand = Array.from({ length: 12 }, () => {
    const puff = mesh(scene, sandGrain, new T.MeshBasicMaterial({
      color: "#f2dca0", transparent: true, depthWrite: false, fog: false }), 0, 0, 0);
    // Draw over the bubble, which would otherwise wash the sand out.
    puff.renderOrder = 3;
    puff.visible = false;
    return puff;
  });
  const sandSource = v();
  let sandStrength = 0;
  function stirSand(place, strength) {
    if (place) sandSource.copy(place);
    sandStrength = strength;
  }
  function drawSand(t) {
    for (const [i, puff] of sand.entries()) {
      const age = (t * 1.5 + i / sand.length) % 1, angle = i * 2.4;
      puff.visible = sandStrength > 0.05;
      if (!puff.visible) continue;
      const spread = 0.2 + 0.7 * age;
      puff.position.set(sandSource.x + Math.cos(angle) * spread,
        sandSource.y - 0.3 + 0.75 * age, sandSource.z + Math.sin(angle) * spread * 0.8);
      puff.scale.setScalar(0.08 + 0.15 * age);
      puff.material.opacity = 0.95 * sandStrength * (1 - age);
    }
  }
  let eye = camera, plunge = 0, recede = 0;
  const swimCamera = new SwimCamera();
  const ropeMist = new T.Color("#87cdd2");
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    const aspect = w / Math.max(h, 1),
      sy = T.MathUtils.clamp(9.65 / aspect, 9.9, 21.6);
    camera.left = (-sy * aspect) / 2;
    camera.right = -camera.left;
    camera.top = sy / 2;
    camera.bottom = -sy / 2;
    camera.updateProjectionMatrix();
  }
  function follow(p, dt, snap = false) {
    // Pitch only. North and the two sides of the stick never exchange places.
    plunge = T.MathUtils.smoothstep(DEEP_Z - p.z, -1.2, 1.4) *
      T.MathUtils.smoothstep(p.z - FOOT_Z, 0, 1.8);
    const angle = Math.atan2(13.6, 13) + 0.59 * plunge;
    const distance = Math.hypot(13.6, 13);
    offset.set(0, Math.sin(angle), Math.cos(angle)).multiplyScalar(distance);
    view.set(p.x + 0.12 * p.vx, p.y, p.z - 0.56 + 0.15 * p.vz);
    const shot = duelStudy && boatCamera(p, camera.top);
    if (kid && !shot && !p.deck && p.jump == null && !plunge && p.cruise != null) {
      // Return to the original framing before the cliff camera takes over.
      const amount = T.MathUtils.smoothstep(Math.max(p.z - DEEP_Z, FOOT_Z - p.z), 1.2, 3.2);
      const aim = swimCamera.follow(p, dt, snap, amount);
      view.x += (aim.x - view.x) * amount;
      view.z += (aim.z - view.z) * amount;
    } else if (kid) {
      swimCamera.reset(p);
    }
    if (snap || shot || p.jump !== undefined) center.copy(view);
    else center.lerp(view, blend(8, dt));
    if (shot) {
      eye = chase;
      recede = shot.reach ? shot.reach - distance : 0;
      chase.aspect = camera.right / camera.top;
      chase.fov = shot.fov;
      chase.near = shot.near ?? Math.max(0.1, (shot.reach ?? 0) - 18);
      chase.far = (shot.reach ?? 0) + 85;
      chase.position.fromArray(shot.eye);
      chase.lookAt(...shot.look);
      chase.updateProjectionMatrix();
      chase.updateMatrixWorld();
      return;
    }
    camera.position.copy(center).add(offset);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    eye = plunge < 0.01 ? camera : chase;
    recede = 0;
    if (eye === camera) return;
    // Seen from far off, perspective matches the flat view. Coming closer brings it in
    // gradually while the captain keeps nearly the same size.
    const reach = 10 / plunge;
    recede = reach - distance;
    chase.fov = 2 * T.MathUtils.radToDeg(Math.atan(camera.top * (1 - 0.2 * plunge) / reach));
    chase.aspect = camera.right / camera.top;
    chase.near = Math.max(0.3, reach - 18);
    chase.far = reach + 60;
    chase.updateProjectionMatrix();
    chase.position.copy(center).addScaledVector(offset, reach / distance);
    chase.quaternion.copy(camera.quaternion);
    chase.updateMatrixWorld();
  }
  const offset = v(0, 13.6, 13.0);
  function project(pos) {
    projected.set(pos.x, pos.y, pos.z).project(eye);
    return {
      x: ((projected.x + 1) * canvas.clientWidth) / 2,
      y: ((1 - projected.y) * canvas.clientHeight) / 2,
    };
  }
  const shotPlane = new T.Plane(v(0, 1, 0), 0),
    hit = v(),
    cursor = new T.Vector2();
  function aimAt(x, y, height) {
    cursor.set(
      (2 * x) / canvas.clientWidth - 1,
      1 - (2 * y) / canvas.clientHeight,
    );
    aimRay.setFromCamera(cursor, camera);
    shotPlane.constant = -height;
    if (!aimRay.ray.intersectPlane(shotPlane, hit)) return null;
    return { x: hit.x, y: hit.y, z: hit.z };
  }
  function shadowAt(s, p, length, width, heading) {
    s.position.set(p.x, bottom(p.x, p.z) + 0.048, p.z);
    s.rotation.z = heading;
    s.scale.set(width, length, 1);
  }
  function draw(p, t, dt, locked = false, size = 1, shake = 0, route, seal = p.air) {
    if (kid) p = swimCamera.display(p);
    seabed.time.value = t;
    // Cut away the near bank only when looking down through it.
    seabed.cutaway.value = duelStudy && (p.jump >= BOAT.cut || (!p.deck && p.rope === undefined && p.surface == null));
    shore.coast.visible = !seabed.cutaway.value;
    kelp.time.value = t;
    kelp.captain.value.set(p.x, p.y, p.z);
    for (const buoy of buoys) buoy.update(t);
    dust.position.y = Math.sin(t * 0.22) * 0.24;
    const swimPose = p.pose ?? waterPose(p.x, p.z);
    const submerge = T.MathUtils.smoothstep(-p.y, 0.15, 1.4);
    scene.fog.color.copy(skyTint).lerp(seaTint, submerge);
    // Beyond the cliff only the way up the buoy line leads out of the dark.
    const deep = submerge * T.MathUtils.smoothstep(DEEP_Z - p.z, -3.2, 2) *
      (p.z <= FOOT_Z ? T.MathUtils.smoothstep(-p.y, 1, 11) : 1);
    if (shelf) {
      // The ledge passes below the view, then clears before the view levels out.
      const opacity = 1 - T.MathUtils.smoothstep(DEEP_Z - p.z, 1.9, 3.1);
      shelf.visible = opacity > 0;
      clip.setFromProjectionMatrix(projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
      for (const strip of strips) strip.visible = clip.intersectsBox(strip.boundingBox);
      for (const layer of shelf.children) {
        if (layer.material.transparent !== (opacity < 1)) {
          layer.material.transparent = opacity < 1;
          layer.material.needsUpdate = true;
        }
        layer.material.opacity = opacity;
      }
    }
    scene.fog.color.lerp(deepTint, deep);
    // Hide the far channel in blue while keeping nearby markings distinct.
    scene.fog.near = 25 - 11 * submerge + 4 * deep + recede;
    scene.fog.far = 39 - 12 * deep + 9 * Math.sin(Math.PI * deep) + 11 * plunge + recede;
    if (locked) {
      const mist = T.MathUtils.smoothstep(WHITE_Z - p.z, -7, 0);
      scene.fog.near += 2.5 * mist;
      scene.fog.far -= 12 * mist;
    }
    const below = p.rope === undefined ? 0 : kid ? T.MathUtils.smoothstep(p.surfaceIn, 0, 0.90) : 1;
    if (below) {
      scene.fog.near = T.MathUtils.lerp(scene.fog.near, 7, below);
      scene.fog.far = T.MathUtils.lerp(scene.fog.far, 32, below);
      scene.fog.color.lerp(ropeMist, below);
    }
    vent?.(t, p.z);
    bubbleMaterial.opacity = 0.36 - 0.16 * deep;
    scene.background.copy(scene.fog.color);
    shore.surfaceTime.value = t;
    shore.water.material.opacity = T.MathUtils.lerp(0.52 * (1 - submerge), 0.08 + 0.86 * submerge, below);
    shore.water.visible = p.rope !== undefined || submerge < 0.99;
    shore.foam.position.z = 0.18 * Math.sin(t * 1.4);
    shore.foam.visible = submerge < 0.94;
    for (const [i, wake] of shore.wakes.entries()) {
      if (p.spray !== undefined) {
        const phase = (p.spray - i * 0.12) / 0.64;
        wake.visible = phase >= 0 && phase < 1;
        wake.position.set(splashPoint.x, 0.052, splashPoint.z);
        wake.scale.setScalar(0.3 + phase * 1.58);
        wake.material.opacity = 0.92 * (1 - phase);
        continue;
      }
      const phase = (t * 1.1 + i * 0.5) % 1;
      wake.visible = swimPose > 0.02 && submerge < 0.8 && p.cruise > 0.06;
      if (wake.visible) {
        wake.position.set(
          p.x - p.vx * phase * 0.2,
          0.052,
          p.z - p.vz * phase * 0.2,
        );
        wake.scale.setScalar(0.23 + 0.74 * phase);
        wake.material.opacity = (1 - phase) * p.cruise * 0.45 * (1 - submerge);
      }
    }
    dust.visible = submerge > 0.25;
    radar.position.set(p.x, p.y, p.z);
    radar.rotation.y = -p.heading;
    if (kid) {
      captain.draw(p, t, dt, swimPose, plunge);
      parrot.draw(p, t, route);
    } else {
      if (swimPose < 1) {
        captain.actor.userData.controller.update(dt, !duelStudy && p.cruise > 0.09);
        for (const joint of walkPose) {
          joint.position.copy(joint.bone.position);
          joint.rotation.copy(joint.bone.quaternion);
        }
      }
      const slope = T.MathUtils.smoothstep(DEEP_Z - p.z, 0, 1) *
        T.MathUtils.smoothstep(p.z - FOOT_Z, 0, 1);
      captain.update(dt, {
        position: [p.x, p.y, p.z],
        velocity: [p.vx, p.vy, p.vz],
        heading: p.heading,
        turnRate: p.turn,
        forwardSpeed: (p.reverse ? -1 : 1) * Math.hypot(p.vx, p.vz * (1 - 0.78 * slope)),
        time: t,
        cruise: p.cruise,
        buoy: p.buoy ?? null,
        rope: p.rope,
        release: p.release,
        effort: 0.65 + p.cruise * 0.35,
        state: "swim",
      });
      if (swimPose < 1) {
        captain.tilt.rotation.x *= swimPose;
        captain.tilt.rotation.z *= swimPose;
        for (const joint of walkPose) {
          joint.bone.position.lerp(joint.position, 1 - swimPose);
          joint.bone.quaternion.slerp(joint.rotation, 1 - swimPose);
        }
      }
      if (breath) {
        // Swim along the slope, head first either way, and float upright when still.
        const north = Math.cos(p.heading);
        const along = Math.PI / 2 + (north > 0 ? 1.08 : 0.4) * plunge * north;
        captain.tilt.rotation.x += (along - captain.tilt.rotation.x) *
          (1 - captain.back) * T.MathUtils.smoothstep(plunge, 0.02, 0.35) * T.MathUtils.smoothstep(p.cruise, 0.1, 0.6);
        if (p.pitchWeight) captain.tilt.rotation.x += (p.pitch - captain.tilt.rotation.x) * p.pitchWeight;
        if (p.roll !== undefined) {
          captain.tilt.rotation.z += p.roll;
          captain.root.position.y -= Math.sin(t * 1.6) * 0.018 * (1 - swimPose);
        }
      }
    }
    if (breath) {
      helmet.update(captain, p, eye, t, size, shake, seal);
    }
    drawBoat?.(p, t, breath, route);
    captainShadow.visible = !duelStudy || p.y < 0;
    shadowAt(captainShadow, p, 0.51 * CAPTAIN.scale, 0.31 * CAPTAIN.scale, p.heading);
    drawDeliveries(p, t, dt, route);
    for (const f of animals) {
      if (f.caught) continue;
      // Skinned fish can still submit draws when the whole shoal is offscreen.
      f.node.visible = f.shadow.visible = Math.abs(f.node.position.z - p.z) < 20 &&
        (eye !== camera || Math.abs(f.node.position.x - center.x) < camera.right + 2.8) &&
        (!shelf || shelf.visible || f.e.z <= FOOT_Z);
      if (p.rope !== undefined && eye.position.distanceToSquared(f.node.position) < 25)
        f.node.visible = f.shadow.visible = false;
      if (!f.node.visible) continue;
      shadowAt(f.shadow, f.node.position, 0.36, 0.2, f.heading);
      // Fish far beyond the screen keep their place but skip the swim animation.
      if (Math.abs(f.node.position.z - p.z) < 11)
        f.node.userData.update?.(dt * (f.struggling ? 2.8 : f.patrol?.darting ? 2.2 : 1));
    }
    schools?.(t);
    current?.(t);
    drawSand(t);
    // The rim faces the camera even when the bubble is turned and stretched.
    if (bubble.visible) edge.quaternion.copy(bubble.quaternion).invert().multiply(eye.quaternion);
    renderer.render(scene, eye);
  }
  resize();
  const onRadarPlane = (p, y) => ({
    x: p.x,
    z: p.z + ((y - p.y) * offset.z) / offset.y,
  });
  return {
    captain, parrot, scene, T, animals,
    bubble,
    radar,
    stirSand,
    setRangeMode(mode, length = SECTOR_REACH, halfAngle = SECTOR_HALF_ANGLE) {
      sector.fan.visible = isSector(mode);
      ring.visible = !sector.fan.visible;
      if (sector.fan.visible) sector.reshape(length, halfAngle);
    },
    onRadarPlane,
    follow,
    resize,
    draw,
    // Only the film finishes moving behind the result card. Freeze the scene.
    finishSeal(p, t, size, seal) {
      helmet.update(captain, p, eye, t, size, 0, seal);
      renderer.render(scene, eye);
    },
    project,
    aimAt,
  };
}
