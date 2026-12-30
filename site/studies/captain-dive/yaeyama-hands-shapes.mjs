// Low, broad-faced shapes for the handwork's scenes. Many pieces are put into one mesh, drawn in one call.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid66";
import { clamp, mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid66";

export const LOOK = paint.okinawaHands;
export const colour = c => new T.Color(c);
export const UP = new T.Vector3(0, 1, 0);
const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
// A place, a turn and a size as one matrix.
export function put(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return m.compose(v.set(x, y, z).clone(), q.setFromEuler(e.set(rx, ry, rz)), new T.Vector3(sx, sy, sz));
}
export function pieces() {
  const position = [], colours = [], c = new T.Color(), p = new T.Vector3();
  const it = {
    // `tint`: a colour, or a rule from a corner's place to a colour. The place is the one after `matrix`.
    add(geometry, tint, matrix) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (matrix) g.applyMatrix4(matrix);
      const list = g.attributes.position;
      if (typeof tint !== "function") c.set(tint);
      for (let i = 0; i < list.count; i++) {
        p.fromBufferAttribute(list, i);
        const shade = typeof tint === "function" ? tint(p, c) : c;
        position.push(p.x, p.y, p.z);
        colours.push(shade.r, shade.g, shade.b);
      }
      g.dispose();
      return it;
    },
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
      g.computeVertexNormals();
      return g;
    },
    mesh(more = {}) { return new T.Mesh(it.geometry(), new T.MeshLambertMaterial({ vertexColors: true, ...more })); },
  };
  return it;
}
// Pushes the corners of a shape a little out of true, the same corner always alike.
export function rough(geometry, amount, salt = 0) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + amount * (seed(Math.round(x * 90) * 3.1 + Math.round(y * 90) * 7.7 + Math.round(z * 90) * 13.3 + salt) - .5) * 2;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  return geometry;
}
const shaded = (hex, low = .74) => { const base = colour(hex); return (span, from = 0) => (p, c) => c.copy(base).multiplyScalar(mix(low, 1.04, clamp((p.y - from) / span, 0, 1))); };

// ---- Corals seen close: the colour of one step of the card, paler at the growing tips ----
export function closeCoral(kind, hex) {
  const b = pieces(), base = colour(hex), pale = colour(LOOK.ramps[kind][5]);
  const tint = (low, tip = () => 0) => (p, c) => c.copy(base).multiplyScalar(mix(.8, 1.03, clamp((p.y - low) / .9, 0, 1))).lerp(pale, tip(p));
  if (kind === "branch") {
    const one = new T.Vector3(1, 1, 1), turn = new T.Quaternion();
    const limb = (from, way, length, low, high, end) => {
      const to = from.clone().addScaledVector(way, length);
      b.add(new T.CylinderGeometry(high, low, length, 6, 1, true).translate(0, length / 2, 0), tint(0), m.compose(from, turn.setFromUnitVectors(UP, way), one));
      // Blunt ends, a little paler.
      if (end) b.add(new T.IcosahedronGeometry(high * 1.12, 0), tint(0, () => .6), m.compose(to, turn, one));
      return to;
    };
    const lean = (way, around, up) => way.clone().applyAxisAngle(UP, around).lerp(UP, up).normalize();
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + .3, out = i ? .5 + .38 * seed(i * 3.3) : .08, far = i ? .26 : 0;
      const way = new T.Vector3(Math.sin(out) * Math.cos(a), Math.cos(out), Math.sin(out) * Math.sin(a));
      const fork = limb(new T.Vector3(Math.cos(a) * far, -.06, Math.sin(a) * far), way, .46 + .16 * seed(i * 5.1), .13, .1);
      for (const side of [-1, 1]) {
        const next = lean(way, side * (.6 + .3 * seed(i * 7 + side)), .3 + .2 * seed(i * 8.3 + side));
        const end = limb(fork, next, .3 + .14 * seed(i * 9.7 + side), .1, .08);
        for (const twig of [-1, 1]) limb(end, lean(next, twig * (.55 + .25 * seed(i * 11 + side + twig)), .4), .2 + .1 * seed(i * 12.7 + side * 3 + twig), .078, .056, true);
      }
    }
  } else if (kind === "table") {
    const plate = (x, z, height, radius, n) => {
      const g = new T.CylinderGeometry(1, .8, .1, 16, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const far = Math.hypot(p.getX(i), p.getZ(i)), a = Math.atan2(p.getZ(i), p.getX(i));
        if (far > .1) { const k = .86 + .22 * seed(Math.round(a * 16 / 6.2832) + n * 31); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      }
      b.add(g, (p, c) => c.copy(base).multiplyScalar(p.y > height ? 1 : .86).lerp(pale, p.y > height && Math.hypot(p.x - x, p.z - z) > radius * .74 ? .1 : 0), put(x, height, z, .06 * (n % 3 - 1), 0, .05 * (n % 2 ? 1 : -1), radius, 1, radius));
      // Little knobs that stand on the plate.
      for (let i = 0; i < 26 * radius; i++) {
        const a = i * 2.4 + n, r = Math.sqrt((i + .5) / (26 * radius)) * radius * .74;
        b.add(new T.ConeGeometry(.05, .1, 5), (p, c) => c.copy(base).lerp(pale, .035), put(x + Math.cos(a) * r, height + .085, z + Math.sin(a) * r));
      }
      b.add(new T.CylinderGeometry(radius * .16, radius * .3, height, 7, 1, true), (p, c) => c.copy(base).multiplyScalar(.7), put(x, height / 2 - .04, z));
    };
    plate(0, 0, .52, 1.02, 1);
    plate(.24, -.18, .8, .62, 2);
    plate(-.62, .46, .28, .52, 3);
    plate(.72, .5, .24, .42, 4);
  } else {
    b.add(rough(new T.IcosahedronGeometry(.95, 2), .035), tint(0, p => .05 * smooth((p.y - .55) / .3)), put(0, .3, 0, 0, .4, 0, 1, .78, .95));
    // The polyps of a massive coral: small low bumps over the whole of it.
    for (let i = 0; i < 90; i++) {
      const y = 1 - (i + .5) / 90 * 1.05, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y));
      const at = new T.Vector3(Math.cos(a) * r * .95, .3 + y * .74, Math.sin(a) * r * .9);
      b.add(new T.IcosahedronGeometry(.052, 0), (p, c) => c.copy(base).lerp(pale, .06), put(at.x, at.y, at.z));
    }
  }
  // The light is laid into the colour itself, so that what is lit fully is the very colour of the card's cell.
  const g = b.geometry(), n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const light = clamp(.8 + .24 * (n.getY(i) * .75 + n.getZ(i) * .5 - n.getX(i) * .42), .58, 1.04);
    c.setXYZ(i, Math.min(1, c.getX(i) * light), Math.min(1, c.getY(i) * light), Math.min(1, c.getZ(i) * light));
  }
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true }));
}
export function stone(b, x, y, z, size, tints, n, flat = .6) {
  b.add(rough(new T.DodecahedronGeometry(.5, 0), .13, n), shaded(tints[n % tints.length])(size * .7, y - size * .3), put(x, y, z, 0, seed(n * 2.1) * 6.28, (seed(n * 3.7) - .5) * .4, size * (1 + .4 * seed(n * 5.3)), size * flat, size));
}

// Puts a model into a holder so that it stands on the floor, `size` long (`axis`), its middle over the holder's.
export function fitted(node, size, axis = "y", { floor = true } = {}) {
  const holder = new T.Group(), box = new T.Box3().setFromObject(node, true), span = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
  const k = size / span[axis];
  const inner = new T.Group();
  inner.scale.setScalar(k);
  inner.position.set(-middle.x * k, -(floor ? box.min.y : middle.y) * k, -middle.z * k);
  inner.add(node);
  holder.add(inner);
  holder.userData.update = node.userData.update;
  return holder;
}
// Small things thrown up by the hand's work: earth, drops, sparks. One mesh for all of them.
export function bits(scene, hex, count = 40, size = .05, shape = new T.OctahedronGeometry(1, 0)) {
  const mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ color: hex }), count), list = [], o = new T.Object3D();
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return {
    mesh,
    throw(at, { n = 6, out = .8, up = 1.4, life = .6, fall = 4, spread = .1, scale = 1 } = {}) {
      for (let i = 0; i < n && list.length < count; i++) {
        const a = Math.random() * 6.28, r = Math.random();
        list.push({ x: at.x + Math.cos(a) * spread * r, y: at.y, z: at.z + Math.sin(a) * spread * r, vx: Math.cos(a) * out * (.4 + .6 * r), vz: Math.sin(a) * out * (.4 + .6 * r), vy: up * (.5 + .5 * Math.random()), age: 0, life: life * (.7 + .5 * Math.random()), fall, size: size * scale * (.6 + .6 * Math.random()), floor: at.floor ?? -9 });
      }
    },
    step(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life || p.y < p.floor) { list.splice(i, 1); continue; }
        p.vy -= p.fall * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      mesh.count = list.length;
      list.forEach((p, i) => {
        o.position.set(p.x, p.y, p.z);
        o.rotation.set(p.age * 5, i, 0);
        o.scale.setScalar(p.size * (1 - (p.age / p.life) ** 3));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
