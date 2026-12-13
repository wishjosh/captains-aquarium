import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { BOAT, boatPlace, nearestBuoy, splashPoint } from "./reef-motion.mjs?v=fish8";

// Original plank hull and fittings, baked together in local coordinates.
function hull() {
  const points = [], colors = [];
  function triangle(a, b, c, tint) {
    points.push(...a, ...b, ...c);
    const color = new T.Color(tint);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function quad(a, b, c, d, tint) {
    triangle(a, b, c, tint);
    triangle(c, d, a, tint);
  }
  function part(g, x, y, z, tint, pitch = 0) {
    const p = g.toNonIndexed().rotateX(pitch).translate(x, y, z).attributes.position;
    const at = i => [p.getX(i), p.getY(i), p.getZ(i)];
    for (let i = 0; i < p.count; i += 3) triangle(at(i), at(i + 1), at(i + 2), tint);
  }
  const orange = "#fa7139", cream = "#fff1ce", tar = "#52362c", oak = "#a76135";
  const sections = [[-1, 0.62, 0.1], [-0.74, 0.93, 0.03], [-0.36, 1, 0],
    [0.35, 1, 0], [0.68, 0.82, 0.06], [0.89, 0.43, 0.16], [1, 0.03, 0.28]];
  const bands = [[-0.29, 0.62, "#234750"], [-0.02, 0.87, oak], [0.16, 0.96, cream],
    [0.24, 0.98, orange], [0.38, 1, tar], [0.48, 1, "#ecae64"], [0.48, 0.9, oak]];
  const vertex = ([x, w, rise], side, [y, width]) =>
    [x * BOAT.length / 2 * (y < 0 ? 0.92 : 1), y + rise, side * width * w * BOAT.beam / 2];
  const planks = ["#d99250", "#c57b42", "#e3a05c", "#d18b48"];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    for (const side of [-1, 1]) {
      for (let j = 1; j < bands.length; j++) {
        const low = bands[j - 1], high = bands[j];
        quad(vertex(a, side, low), vertex(b, side, low),
          vertex(b, side, high), vertex(a, side, high), low[2]);
      }
    }
    for (let j = 0; j < 7; j++) {
      const left = 2 * j / 7 - 1, right = left + 2 / 7;
      const plank = [BOAT.deck, 0.97];
      quad(vertex(a, left, plank), vertex(b, left, plank),
        vertex(b, right, plank), vertex(a, right, plank), planks[(j + i % 2) % 4]);
    }
    quad(vertex(a, -1, bands[0]), vertex(a, 1, bands[0]),
      vertex(b, 1, bands[0]), vertex(b, -1, bands[0]), tar);
  }
  for (const end of [sections[0], sections.at(-1)]) {
    for (let i = 1; i < bands.length - 1; i++) {
      const low = bands[i - 1], high = bands[i];
      quad(vertex(end, -1, low), vertex(end, 1, low),
        vertex(end, 1, high), vertex(end, -1, high), low[2]);
    }
  }
  part(new T.BoxGeometry(0.35, 0.13, 1.64), -1.78, 0.61, 0, oak);
  part(new T.CylinderGeometry(0.035, 0.05, 2.06, 7), -1.66, 1.5, -0.48, tar);
  part(new T.SphereGeometry(0.073, 7, 5), -1.66, 2.56, -0.48, cream);
  for (let i = 0; i < 3; i++) {
    const edge = (j, side) => [-1.66 - 0.22 * j, 2.21 + side * (0.24 - 0.08 * j), -0.48 + 0.09 * (j % 2)];
    quad(edge(i, 1), edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), i === 1 ? cream : orange);
  }
  part(new T.CylinderGeometry(0.26, 0.26, 0.51, 9), -1.27, 0.69, 0.31, oak);
  for (const y of [0.55, 0.87]) part(new T.CylinderGeometry(0.27, 0.27, 0.05, 9), -1.27, y, 0.31, tar);
  for (let i = 0; i < 8; i++)
    part(new T.TorusGeometry(0.27, 0.085, 6, 5, Math.PI / 4).rotateZ(i * Math.PI / 4),
      -0.67, 0.39, 0.98, i % 2 ? orange : cream);
  for (let i = 0; i < 3; i++)
    part(new T.TorusGeometry(0.22 - 0.048 * i, 0.031, 5, 14), 1.82, 0.55, 0.17, cream, Math.PI / 2);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeBoat(scene) {
  const boat = new T.Mesh(hull(), new T.MeshLambertMaterial({
    vertexColors: true, flatShading: true, side: T.DoubleSide, forceSinglePass: true, transparent: true,
  }));
  const shade = new T.Mesh(new T.CircleGeometry(1, 10), new T.MeshBasicMaterial({
    color: "#154c56", transparent: true, depthWrite: false,
  }));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(BOAT.length / 2, BOAT.beam / 2, 1);
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: "#dfffff", transparent: true, depthWrite: false }), 32);
  spray.frustumCulled = false;
  spray.renderOrder = 3;
  const drop = new T.Object3D();
  scene.add(boat, shade, spray);
  return (p, t, breath) => {
    const home = nearestBuoy(p);
    const place = boatPlace(home, t);
    const near = 1 - T.MathUtils.smoothstep(Math.abs(place.z - p.z), 11, 17);
    const solid = 1 - T.MathUtils.smoothstep(-p.y, 0.14, 1.1);
    boat.position.set(place.x, place.y, place.z);
    boat.rotation.z = place.roll;
    boat.visible = near > 0 && solid > 0;
    boat.material.opacity = near * solid;
    boat.material.depthWrite = solid > 0.6;
    shade.visible = near > 0;
    shade.position.set(place.x, -0.32, place.z);
    shade.material.opacity = 0.14 * near;
    const pop = p.pop > 0 && p.pop < 1;
    const age = p.spray;
    spray.visible = pop || (age >= 0 && age < 0.76);
    if (!spray.visible) return;
    spray.material.opacity = pop ? 1 - p.pop : 0.92 * (1 - age / 0.76);
    for (let i = 0; i < spray.count; i++) {
      const a = i * 2.4;
      const bubble = i % 3 === 0;
      const r = pop ? 0.9 + p.pop * 0.42 : 0.22 + age * (1.4 + i % 5 * 0.65);
      const h = bubble ? -1.35 + 1.75 * age : Math.max(0, age * (4 + i % 5 - 14 * age));
      const size = 0.055 + i % 4 * 0.021;
      if (pop) drop.position.set(Math.cos(a) * r, Math.sin(a) * r, 0)
        .applyQuaternion(breath.quaternion).add(breath.position);
      else drop.position.set(splashPoint.x + r * Math.cos(a), h, splashPoint.z + r * Math.sin(a));
      drop.scale.set(size, size * (bubble || pop ? 1 : 1.9), size);
      drop.updateMatrix();
      spray.setMatrixAt(i, drop.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };
}
