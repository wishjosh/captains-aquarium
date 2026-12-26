import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { offshore } from "./reef-sea.mjs?v=kid47";
import { CAPTAIN, BOAT, boatPlace, nearestBuoy, splashAt, reef } from "./reef-motion.mjs?v=kid47";
import { settleSway } from "./reef-buoys.mjs?v=kid47";
import { paint } from "./palette.mjs?v=kid47";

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
  const { brick, iron, ivory } = paint.beacon;
  const tier = (top, base, height, y, color) =>
    part(new T.CylinderGeometry(top, base, height, 10), 0, y, 0, color);
  tier(0.74, 0.91, 0.55, 0.22, paint.beacon.foot);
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
    new T.MeshBasicMaterial({ color: paint.beacon.lamp }));
  lamp.position.y = 3.49;
  tower.add(lamp);
  scene.add(tower);
}

function hull(stock) {
  const { quad, part, finish } = builder();
  const kid = CAPTAIN.model === "kid";
  const wood = paint.dinghy, { orange, cream, tar, oak } = wood;
  const sections = [[-1, 0.62, 0.11], [-0.74, 0.86, 0.04], [-0.36, 1, 0],
    [kid ? 0.52 : 0.36, 1, 0], [0.66, 0.8, 0.065], [0.88, 0.39, 0.17], [1, 0.02, 0.26]];
  const bands = [[-0.32, 0.53, wood.keel], [-0.06, 0.82, oak], [0.065, 0.9, cream],
    [0.15, 0.94, orange], [0.31, 0.98, oak], [0.43, 1, tar], [0.48, 1, wood.cap],
    [0.48, 0.91, wood.inner[0]], [0.28, 0.87, wood.inner[1]], [0.07, 0.76, wood.inner[2]]];
  const vertex = ([x, w, rise], side, [y, width]) =>
    [x * stock.length / 2 * (y < 0 ? 0.92 : 1), y + rise, side * width * w * stock.beam / 2];
  const planks = wood.planks;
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
        vertex(b, right, plank), vertex(a, right, plank), wood.seam);
    }
    quad(vertex(a, -1, bands[0]), vertex(a, 1, bands[0]),
      vertex(b, 1, bands[0]), vertex(b, -1, bands[0]), wood.floor);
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
    for (const side of [-1, 1]) { const g = new T.BoxGeometry(0.075, 0.4, 0.06); g.rotateX(side * 0.3); part(g, x, 0.27 + up, side * (w * 0.88 * 0.82 - 0.0), wood.rib); } }
  if (kid) {
    // Leave a clear path from the seat to the near gunwale at both docks.
    const top = stock.deck + BOAT.seat / BOAT.scale;
    part(new T.BoxGeometry(1.62, 0.06, 0.32), 0.24, top - 0.03, 0.24, wood.bench);
    part(new T.BoxGeometry(1.62, 0.035, 0.014), 0.24, top - 0.024, 0.077, wood.benchEdge);
    for (const x of [-0.48, 0.97]) {
      const h = top - 0.06 - stock.deck;
      part(new T.BoxGeometry(0.065, h, 0.28), x, stock.deck + h / 2, 0.24, oak);
    }
  }
  for (const [x, d] of [[-1.5, 0.46], [-0.42, 0.28], [1.22, 0.26]]) {
    if (kid && x === -0.42) continue;
    const [w, up] = wide(x);
    part(new T.BoxGeometry(d, 0.06, w * 0.88 * 1.74), x, 0.345 + up, 0, wood.bench);
    part(new T.BoxGeometry(0.02, 0.062, w * 0.88 * 1.74), x + d / 2, 0.344 + up, 0, wood.benchEdge); }
  for (let i = 0; i < 3; i++) part(new T.TorusGeometry(0.19 - 0.05 * i, 0.028, 6, 18).rotateX(Math.PI / 2), 1.2, 0.42 + 0.06, 0, wood.coil);
  return finish();
}

// The boat points along local +X. All dimensions here are unscaled plank units.
const MOTOR_Z = -0.14; // Offset the motor on the transom.
const PROP_Z = 0.12; // Angle the leg inboard, away from the near-side mooring.
function fitBoat(boat) {
  const stern = -BOAT.stock.length / 2, x = stern - 0.26, bow = -stern - 0.22;
  const { teal, enamel, brass, glass: rim } = paint.dinghy;
  const cylinder = (r, h, top = r) => new T.CylinderGeometry(top, r, h, 12);
  const disc = (r, h) => cylinder(r, h).rotateZ(Math.PI / 2);
  const ball = (w, h, d = w) => new T.SphereGeometry(1, 12, 6).scale(w, h, d);
  function attach(name, geometry, material = boat.material) {
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    boat.add(mesh);
    return mesh;
  }

  const motor = builder();
  // U-clamp over the .59 high transom.
  motor.part(new T.BoxGeometry(0.09, 0.33, 0.20), stern - 0.025, 0.465, -0.20, teal);
  motor.part(new T.BoxGeometry(0.345, 0.055, 0.15).rotateY(0.63), stern - 0.11, 0.616, -0.11, brass);
  motor.part(new T.BoxGeometry(0.045, 0.14, 0.20), stern + 0.034, 0.54, -0.20, brass);
  motor.part(disc(0.055, 0.31).rotateY(0.68), x + 0.12, 0.41, -0.10, brass);
  motor.part(cylinder(0.053, 0.23), x, 0.52, 0, teal);
  const leg = new T.Vector3(0.07, -0.80, PROP_Z - MOTOR_Z);
  const tilt = new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, leg.clone().normalize());
  motor.part(cylinder(0.048, leg.length()).applyQuaternion(tilt),
    x + leg.x / 2, 0.41 + leg.y / 2, leg.z / 2, teal);
  // A short lower stay connects the drive to the submerged part of the transom.
  motor.part(disc(0.048, 0.39), x + 0.24, -0.11, leg.z * 0.65, teal);
  motor.part(cylinder(0.085, 0.12), x, 0.405, 0, enamel);
  motor.part(cylinder(0.084, 0.145), x, 0.686, 0, brass);
  motor.part(cylinder(0.137, 0.14, 0.181), x, 0.821, 0, teal);
  motor.part(ball(0.179, 0.14), x, 0.949, 0, enamel);
  motor.part(cylinder(0.155, 0.064), x, 0.994, 0, teal);
  motor.part(new T.TorusGeometry(0.106, 0.023, 5, 12, Math.PI), x, 1.056, 0, brass);
  for (const side of [-1, 1]) {
    motor.part(new T.CylinderGeometry(0.025, 0.025, 0.018, 6).rotateX(Math.PI / 2),
      x, 0.838, side * 0.165, brass);
  }
  // A shrouded propeller, with the lower end of the shaft meeting the hub.
  const hub = x + leg.x;
  motor.part(new T.TorusGeometry(0.195, 0.034, 6, 16).rotateY(Math.PI / 2), hub, -0.39, leg.z, teal);
  motor.part(disc(0.073, 0.24), hub + 0.034, -0.39, leg.z, enamel);
  motor.part(disc(0.047, 0.035), hub - 0.096, -0.39, leg.z, brass);
  attach("Stern motor", motor.finish()).position.z = MOTOR_Z;
  const rotor = builder();
  for (let i = 0; i < 3; i++) {
    rotor.part(ball(0.016, 0.065, 0.036).rotateY(0.25)
      .translate(0, 0.09, 0).rotateX(i * 2 * Math.PI / 3), 0, 0, 0, rim);
  }
  const prop = attach("Propeller", rotor.finish());
  prop.position.set(hub - 0.078, -0.39, PROP_Z);

  // A small lantern on a transverse foot at the point of the bow.
  const lamp = builder();
  // Narrow the foot with the last two planks so neither end overhangs.
  const foot = [[bow - 0.07, 0.635, -0.362], [bow + 0.07, 0.679, -0.210],
    [bow + 0.07, 0.679, 0.210], [bow - 0.07, 0.635, 0.362]];
  const top = foot.map(([x, ,z]) => [x, 0.712, z]);
  lamp.quad(...foot, teal);
  lamp.quad(...top, teal);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    lamp.quad(foot[i], foot[j], top[j], top[i], teal);
  }
  lamp.part(cylinder(0.108, 0.074, 0.073), bow, 0.74, 0, brass);
  lamp.part(cylinder(0.045, 0.23), bow, 0.855, 0, teal);
  lamp.part(cylinder(0.072, 0.049, 0.15), bow, 0.984, 0, teal);
  lamp.part(cylinder(0.149, 0.028), bow, 1.018, 0, brass);
  lamp.part(cylinder(0.157, 0.066, 0.071), bow, 1.233, 0, teal);
  lamp.part(ball(0.042, 0.046), bow, 1.273, 0, brass);
  attach("Bow lantern", lamp.finish());

  const light = new T.MeshBasicMaterial({ transparent: true });
  const glass = builder();
  glass.part(cylinder(0.182, 0.066), x, 0.915, MOTOR_Z, rim);
  glass.part(ball(0.141, 0.138), bow, 1.115, 0, rim);
  attach("Guide lights", glass.finish(), light);

  // Use the same two spreading rings as the swimmer, behind the propeller.
  const wakes = [0, 1].map(() => {
    const wake = new T.Mesh(new T.RingGeometry(0.91, 1, 18),
      new T.MeshBasicMaterial({ color: paint.dinghy.wash, transparent: true, depthWrite: false }));
    wake.name = "Motor wake";
    wake.rotation.x = -Math.PI / 2;
    wake.renderOrder = 2;
    boat.add(wake);
    return wake;
  });
  // The lamp, the screw and the wash follow the throttle, from 0 to 1.
  const idle = new T.Color(rim).multiplyScalar(0.58), lit = new T.Color(paint.dinghy.lit);
  return (way, spin) => {
    light.color.copy(idle).lerp(lit, way);
    light.opacity = boat.material.opacity;
    light.depthWrite = boat.material.depthWrite;
    prop.rotation.x = spin;
    for (let i = 0; i < wakes.length; i++) {
      const wake = wakes[i];
      wake.visible = way > 0.02;
      if (!wake.visible) continue;
      const u = (spin * 0.11 + i * 0.5) % 1;
      const tail = x - 0.13 - u * 1.4;
      wake.position.set(tail, (0.052 - boat.position.y) / BOAT.scale - tail * Math.sin(boat.rotation.z), PROP_Z);
      wake.scale.setScalar(0.12 + 0.43 * u);
      wake.material.opacity = 0.58 * (1 - u) * light.opacity * way;
    }
  };
}

// One line for the active hull. Both knots ride their own moving support.
function makeMooring(scene, boat, buoys) {
  const material = new T.MeshLambertMaterial({ color: paint.buoy.line, transparent: true, flatShading: true });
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
  // The near upper corner of the second hull section carries the mooring loop.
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

// Keep the small projections of the drive and its guard in the same shadow
// as the planks. Both halves meet on the keel centreline.
function passingShadow() {
  const edge = [[-1.15,.09],[-1.12,.25],[-1.07,.25],[-1.06,.07],[-1,.07],
    [-1,.57],[-.76,.86],[-.34,1],[.48,1],[.68,.80],[.89,.39],[1,0]];
  const point = ([x,z]) => {
    const motor = x < -1 || (x === -1 && Math.abs(z) < 0.1);
    return new T.Vector2(x * BOAT.length / 2, z * BOAT.beam / 2 - (motor ? PROP_Z * BOAT.scale : 0));
  };
  const shape = new T.Shape([...edge, ...edge.slice(0,-1).reverse().map(([x,z]) => [x,-z])].map(point));
  for (const x of [-.52,.19]) {
    shape.holes.push(new T.Path([[x,-.70],[x,.70],[x+.075,.70],[x+.075,-.70]].map(point)));
  }
  const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({
    color: paint.dinghy.shadow, transparent: true, depthWrite: false, fog: false,
  }));
  mesh.name = "Passing shadow";
  mesh.geometry.rotateX(-Math.PI / 2);
  const pilot = new T.Mesh(new T.CircleGeometry(0.103 * BOAT.scale, 12),
    new T.MeshBasicMaterial({ color: paint.dinghy.lit, transparent: true, depthWrite: false, fog: false }));
  pilot.name = "Motor glint";
  pilot.rotation.x = -Math.PI / 2;
  pilot.position.set(-0.88 * BOAT.length / 2, 0.016, MOTOR_Z * BOAT.scale);
  pilot.renderOrder = 1;
  mesh.add(pilot);
  mesh.visible = false;
  return mesh;
}

export function makeBoat(scene, buoys) {
  const boat = new T.Mesh(hull(BOAT.stock), new T.MeshLambertMaterial({
    vertexColors: true, flatShading: true, side: T.DoubleSide, forceSinglePass: true, transparent: true,
  }));
  const drive = fitBoat(boat);
  boat.name = "Dinghy";
  boat.scale.setScalar(BOAT.scale);
  const shade = new T.Mesh(new T.CircleGeometry(1, 10), new T.MeshBasicMaterial({
    color: paint.cast, transparent: true, depthWrite: false,
  }));
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(BOAT.length / 2, BOAT.beam / 2, 1);
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: paint.dinghy.spray, transparent: true, depthWrite: false }), 32);
  spray.frustumCulled = false;
  spray.renderOrder = 3;
  const drop = new T.Object3D();
  const passing = passingShadow();
  const pilot = passing.getObjectByName("Motor glint");
  scene.add(boat, shade, spray, passing);
  const moor = CAPTAIN.model === "kid" ? makeMooring(scene, boat, buoys) : null;
  return (p, t, breath, route) => {
    const home = route?.target ?? nearestBuoy(p);
    const place = boatPlace(home, t);
    const sailing = !!route?.moving;
    if (sailing) {
      place.x = route.x;
      place.z = route.z;
    }
    // Under way the look follows the speed; after the stop the hull rocks and settles.
    const way = sailing ? route.drive ?? 1 : 0;
    const sway = settleSway(sailing ? -1 : route?.settle ?? -1);
    boat.rotation.y = sailing ? route.yaw : sway.yaw;
    const near = 1 - T.MathUtils.smoothstep(Math.abs(place.z - p.z), 11, 17);
    const behind = p.jump >= BOAT.cut;
    const solid = behind ? 0 : p.rope !== undefined ? 1 : 1 - T.MathUtils.smoothstep(-p.y, 0.14, 1.1);
    boat.position.set(place.x, place.y, place.z);
    boat.rotation.z = place.roll + sway.pitch;
    boat.visible = near > 0 && solid > 0;
    boat.material.opacity = near * solid;
    boat.material.depthWrite = solid > 0.6;
    drive(way, route?.spin ?? 0);
    moor?.(sailing ? null : home);
    // The upper shelf disappears during a plunge. Limit the cast to the
    // layer just beneath the swimmer as the floor drops away.
    passing.visible = near > 0 && p.y < -1 && p.rope === undefined && p.jump === undefined;
    pilot.visible = passing.visible && way > 0.02;
    if (passing.visible) {
      let y = Math.max(reef.bottom(place.x, place.z) + 0.40, p.y - 1.4);
      // The stern can still be over the lip after the centre has crossed.
      // Keep the entire moving silhouette on the water side of the drop.
      if (sailing && Math.abs(offshore(place.z) - 97) < 8) {
        const rim = passing.geometry.attributes.position;
        const cos = Math.cos(boat.rotation.y), sin = Math.sin(boat.rotation.y);
        for (let i = 0; i < rim.count; i++) {
          const x = rim.getX(i), z = rim.getZ(i);
          y = Math.max(y, reef.bottom(place.x + cos*x + sin*z, place.z - sin*x + cos*z) + .40);
        }
      }
      passing.position.set(place.x, y, place.z);
      passing.rotation.y = boat.rotation.y;
      passing.material.opacity = (0.24 + 0.32 * way) * near;
      pilot.material.opacity = 0.82 * near * way;
    }
    shade.visible = !passing.visible && !sailing && near > 0 && p.rope === undefined;
    shade.position.set(place.x, -0.32 * BOAT.scale, place.z);
    shade.material.opacity = 0.14 * near;
    const pop = CAPTAIN.model !== "kid" && p.pop > 0 && p.pop < 1;
    const age = p.spray;
    spray.visible = pop || (age >= 0 && age < 1.18);
    if (!spray.visible) return;
    const splashPoint = splashAt(p.berth);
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
