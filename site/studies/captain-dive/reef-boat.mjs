import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { CAPTAIN, BOAT, boatPlace, nearestBuoy, splashPoint, reef } from "./reef-motion.mjs?v=kid4";

// Bake the fittings into the same vertex-coloured mesh as the planks.
function builder() {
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
  function part(g, x, y, z, tint) {
    const p = g.toNonIndexed().translate(x, y, z).attributes.position;
    const at = i => [p.getX(i), p.getY(i), p.getZ(i)];
    for (let i = 0; i < p.count; i += 3) triangle(at(i), at(i + 1), at(i + 2), tint);
  }
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  return { quad, part, finish };
}

export function makeLighthouse(scene) {
  const { part, finish } = builder();
  const brick = "#e54d39", iron = "#344858", ivory = "#fff7e0";
  const tier = (top, base, height, y, color) =>
    part(new T.CylinderGeometry(top, base, height, 10), 0, y, 0, color);
  tier(0.74, 0.91, 0.55, 0.22, "#636c72");
  tier(0.51, 0.61, 1.22, 1.1, ivory);
  tier(0.474, 0.51, 0.46, 1.94, brick);
  tier(0.4, 0.474, 0.94, 2.64, ivory);
  tier(0.6, 0.51, 0.13, 3.17, iron);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3;
    part(new T.BoxGeometry(0.046, 0.56, 0.046), 0.34 * Math.sin(a), 3.49, 0.34 * Math.cos(a), iron);
  }
  tier(0.035, 0.52, 0.52, 4.01, brick);
  tier(0.06, 0.06, 0.16, 4.28, iron);
  const tower = new T.Mesh(finish(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  tower.position.set(-4.98, 0.68, 14.5);
  tower.scale.setScalar(0.68);
  const lamp = new T.Mesh(new T.CylinderGeometry(0.344, 0.344, 0.51, 10),
    new T.MeshBasicMaterial({ color: "#fff29c" }));
  lamp.position.y = 3.49;
  tower.add(lamp);
  scene.add(tower);
}

function hull(stock) {
  const { quad, part, finish } = builder();
  const kid = CAPTAIN.model === "kid";
  const orange = "#f77939", cream = "#fff0c8", tar = "#502e22", oak = "#97512e";
  const sections = [[-1, 0.62, 0.11], [-0.74, 0.86, 0.04], [-0.36, 1, 0],
    [kid ? 0.52 : 0.36, 1, 0], [0.66, 0.8, 0.065], [0.88, 0.39, 0.17], [1, 0.02, 0.26]];
  const bands = [[-0.32, 0.53, "#53352b"], [-0.06, 0.82, oak], [0.065, 0.9, cream],
    [0.15, 0.94, orange], [0.31, 0.98, oak], [0.43, 1, tar], [0.48, 1, "#e6ab68"],
    [0.48, 0.91, "#79422b"], [0.28, 0.87, "#a8683c"], [0.07, 0.76, "#8d5330"]];
  const vertex = ([x, w, rise], side, [y, width]) =>
    [x * stock.length / 2 * (y < 0 ? 0.92 : 1), y + rise, side * width * w * stock.beam / 2];
  const planks = ["#c57c44", "#d99150", "#d18948", "#e0a25a"];
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    for (const side of [-1, 1]) {
      for (let j = 1; j < bands.length; j++) {
        const low = bands[j - 1], high = bands[j];
        quad(vertex(a, side, low), vertex(b, side, low),
          vertex(b, side, high), vertex(a, side, high), low[2]);
      }
    }
    for (let j = 0; j < 8; j++) {
      const left = j / 4 - 1, right = left + 0.25;
      const plank = [stock.deck, 0.76];
      quad(vertex(a, left, plank), vertex(b, left, plank),
        vertex(b, right - 0.05, plank), vertex(a, right - 0.05, plank), planks[j % 4]);
      quad(vertex(a, right - 0.05, plank), vertex(b, right - 0.05, plank),
        vertex(b, right, plank), vertex(a, right, plank), "#5a3422");
    }
    quad(vertex(a, -1, bands[0]), vertex(a, 1, bands[0]),
      vertex(b, 1, bands[0]), vertex(b, -1, bands[0]), "#483528");
  }
  for (const end of [sections[0], sections.at(-1)]) {
    for (let i = 1; i < bands.length - 1; i++) {
      const low = bands[i - 1], high = bands[i];
      quad(vertex(end, -1, low), vertex(end, 1, low),
        vertex(end, 1, high), vertex(end, -1, high), low[2]);
    }
  }
  const wide = x => { for (let i = 1; i < sections.length; i++) { const [p, q] = [sections[i - 1], sections[i]];
    if (2 * x / stock.length <= q[0]) { const u = (2 * x / stock.length - p[0]) / (q[0] - p[0]); return [p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]; } } return [0, 0]; };
  for (const x of [-1.68, -1.2, -0.72, -0.24, 0.24, 0.72, 1.2]) { const [w, up] = wide(x);
    for (const side of [-1, 1]) { const g = new T.BoxGeometry(0.075, 0.4, 0.06); g.rotateX(side * 0.3); part(g, x, 0.27 + up, side * (w * 0.88 * 0.82 - 0.0), "#6b3d26"); } }
  if (kid) {
    // Leave a clear path from the seat to the near gunwale at both docks.
    const top = stock.deck + BOAT.seat / BOAT.scale;
    part(new T.BoxGeometry(1.62, 0.06, 0.32), 0.24, top - 0.03, 0.24, "#c98149");
    part(new T.BoxGeometry(1.62, 0.035, 0.014), 0.24, top - 0.024, 0.077, "#8a4f2d");
    for (const x of [-0.48, 0.97]) {
      const h = top - 0.06 - stock.deck;
      part(new T.BoxGeometry(0.065, h, 0.28), x, stock.deck + h / 2, 0.24, oak);
    }
  }
  for (const [x, d] of [[-1.5, 0.46], [-0.42, 0.28], [1.22, 0.26]]) {
    if (kid && x === -0.42) continue;
    const [w, up] = wide(x);
    part(new T.BoxGeometry(d, 0.06, w * 0.88 * 1.74), x, 0.345 + up, 0, "#c98149");
    part(new T.BoxGeometry(0.02, 0.062, w * 0.88 * 1.74), x + d / 2, 0.344 + up, 0, "#8a4f2d"); }
  for (const side of [-1, 1]) {
    const shaft = new T.CylinderGeometry(0.035, 0.035, 2.3, 8).rotateZ(Math.PI / 2), blade = new T.BoxGeometry(0.55, 0.035, 0.17).translate(-1.35, 0, 0);
    for (const [g, c] of [[shaft, "#eba85e"], [blade, "#f77939"]]) {
      if (kid) part(g.scale(0.46, 1, 1).rotateY(side * 0.07), -1.14, 0.46, side * 0.35, c);
      else part(g.rotateY(side * 0.07), -0.3, 0.42, side * 0.4, c);
    }
    const lock = kid ? -0.61 : -0.2;
    part(new T.BoxGeometry(0.16, 0.05, 0.1), lock, 0.5, side * 0.82, "#54545c");
    for (const k of [-0.05, 0.05]) part(new T.CylinderGeometry(0.014, 0.014, 0.16, 6), lock + k, 0.58, side * 0.82, "#54545c");
  }
  for (let i = 0; i < 3; i++) part(new T.TorusGeometry(0.19 - 0.05 * i, 0.028, 6, 18).rotateX(Math.PI / 2), 1.2, 0.42 + 0.06, 0, "#f9d89b");
  return finish();
}

// One line for the active hull. Both knots ride their own moving support.
function makeMooring(scene, boat, buoys) {
  const material = new T.MeshLambertMaterial({ color: "#ba945f", transparent: true, flatShading: true });
  const count = 18;
  const line = new T.InstancedMesh(new T.CylinderGeometry(0.028, 0.028, 1, 7), material, count);
  line.name = "Mooring";
  line.frustumCulled = false;
  line.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const eye = new T.Mesh(new T.IcosahedronGeometry(0.063, 1), material);
  const loop = new T.Mesh(new T.TorusGeometry(0.085, 0.028, 6, 12), material);
  line.add(eye, loop);
  scene.add(line);
  const segment = new T.Object3D();
  const delta = new T.Vector3(), prev = new T.Vector3(), next = new T.Vector3();
  // The near upper corner of the second hull section is aft of the oarlock.
  const stern = new T.Vector3(-0.74 * BOAT.stock.length / 2, 0.48 + 0.04, -0.86 * BOAT.stock.beam / 2);
  const end = new T.Vector3();
  return home => {
    line.visible = !!home && boat.visible;
    if (!line.visible) return;
    material.opacity = boat.material.opacity;
    material.depthWrite = boat.material.depthWrite;
    const { float } = buoys.find(b => b.home === home);
    boat.localToWorld(end.copy(stern));
    boat.localToWorld(loop.position.copy(stern).addScaledVector(T.Object3D.DEFAULT_UP, -0.025));
    loop.position.z += 0.045;
    loop.quaternion.copy(boat.quaternion);
    loop.rotateY(Math.PI / 2);
    const start = eye.position.set(end.x - home.x, 0, end.z - home.z).setLength(0.388);
    start.y = 0.085;
    float.localToWorld(start);
    prev.copy(start);
    for (let i = 1; i <= count; i++) {
      const u = i / count;
      next.lerpVectors(start, end, u);
      // A slack middle skims the water before the line rises to the gunwale.
      next.y = T.MathUtils.lerp(start.y, end.y, u ** 3) - 0.045 * Math.sin(Math.PI * u);
      delta.subVectors(next, prev);
      segment.position.lerpVectors(prev, next, 0.5);
      segment.scale.y = delta.length() + 0.004;
      segment.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, delta.normalize());
      segment.updateMatrix();
      line.setMatrixAt(i - 1, segment.matrix);
      prev.copy(next);
    }
    line.instanceMatrix.needsUpdate = true;
  };
}

// One translucent silhouette. Cut out two benches and include the oars in
// the outline so the shadow reads as the same open dinghy from underwater.
function passingShadow() {
  const edge = [[-1,.57],[-.76,.86],[-.34,1],[-.11,1],[-.24,1.73],[-.22,1.97],
    [-.13,1.97],[-.12,1.73],[-.05,1],[.48,1],[.68,.80],[.89,.39],[1,0]];
  const point = ([x,z]) => new T.Vector2(x * BOAT.length / 2, z * BOAT.beam / 2);
  const shape = new T.Shape([...edge, ...edge.slice(0,-1).reverse().map(([x,z]) => [x,-z])].map(point));
  for (const x of [-.52,.19]) {
    shape.holes.push(new T.Path([[x,-.70],[x,.70],[x+.075,.70],[x+.075,-.70]].map(point)));
  }
  const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({
    color: "#07313f", transparent: true, depthWrite: false, fog: false,
  }));
  mesh.name = "Passing shadow";
  mesh.geometry.rotateX(-Math.PI / 2);
  mesh.visible = false;
  return mesh;
}

export function makeBoat(scene, buoys) {
  const boat = new T.Mesh(hull(BOAT.stock), new T.MeshLambertMaterial({
    vertexColors: true, flatShading: true, side: T.DoubleSide, forceSinglePass: true, transparent: true,
  }));
  // The planks, benches, oars and locks all share the hull scale.
  boat.name = "Dinghy";
  boat.scale.setScalar(BOAT.scale);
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
  const passing = passingShadow();
  scene.add(boat, shade, spray, passing);
  const moor = CAPTAIN.model === "kid" ? makeMooring(scene, boat, buoys) : null;
  return (p, t, breath, route) => {
    const home = route?.target ?? nearestBuoy(p);
    const place = boatPlace(home, t);
    const sailing = route?.moving;
    if (sailing) {
      place.x = route.x;
      place.z = route.z;
    }
    boat.rotation.y = sailing ? route.yaw : 0;
    const near = 1 - T.MathUtils.smoothstep(Math.abs(place.z - p.z), 11, 17);
    const behind = p.jump >= BOAT.cut;
    const solid = behind ? 0 : p.rope !== undefined ? 1 : 1 - T.MathUtils.smoothstep(-p.y, 0.14, 1.1);
    boat.position.set(place.x, place.y, place.z);
    boat.rotation.z = place.roll;
    boat.visible = near > 0 && solid > 0;
    boat.material.opacity = near * solid;
    boat.material.depthWrite = solid > 0.6;
    moor?.(sailing ? null : home);
    // The upper shelf disappears during a plunge. Limit the cast to the
    // layer just beneath the swimmer as the floor drops away.
    passing.visible = !!sailing && near > 0 && p.y < -1;
    if (passing.visible) {
      const y = Math.max(reef.bottom(place.x, place.z) + 0.40, p.y - 1.4);
      passing.position.set(place.x, y, place.z);
      passing.rotation.y = route.yaw;
      passing.material.opacity = 0.56 * near;
    }
    shade.visible = !sailing && near > 0 && p.rope === undefined;
    shade.position.set(place.x, -0.32 * BOAT.scale, place.z);
    shade.material.opacity = 0.14 * near;
    const pop = CAPTAIN.model !== "kid" && p.pop > 0 && p.pop < 1;
    const age = p.spray;
    spray.visible = pop || (age >= 0 && age < 1.18);
    if (!spray.visible) return;
    spray.material.opacity = pop ? 1 - p.pop : 0.92 * (1 - age / 1.18);
    for (let i = 0; i < spray.count; i++) {
      const a = i * 2.4;
      const bubble = i % 2 === 0;
      const r = pop ? (0.9 + p.pop * 0.42) * CAPTAIN.radius / 0.97 : 0.22 + age * (bubble ? 0.9 : 1.4 + i % 5 * 0.65);
      const h = bubble ? -Math.min(1.8, age * 6) + age * (0.6 + 0.24 * (i % 5)) : age * (4 + i % 5 - 14 * age);
      const size = (0.055 + i % 4 * 0.021) * (pop ? CAPTAIN.radius / 0.97 : BOAT.scale);
      if (pop) drop.position.set(Math.cos(a) * r, Math.sin(a) * r, 0)
        .applyQuaternion(breath.quaternion).add(breath.position);
      else drop.position.set(splashPoint.x + BOAT.scale * r * Math.cos(a), h * BOAT.scale,
        splashPoint.z + BOAT.scale * r * Math.sin(a));
      drop.scale.set(size, size * (bubble || pop ? 1 : 1.9), size);
      if (!pop && !bubble && h < 0) drop.scale.setScalar(0);
      drop.updateMatrix();
      spray.setMatrixAt(i, drop.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };
}
