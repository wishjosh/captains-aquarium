// The lamp of the night scenes: a brass frame round clear yellow glass, as it hangs on the wall in Grandfather's picture, small
// enough for a child, with a cloth cap to draw down over it. `carryLamp` puts it into the captain's right hand and tells the view where
// its light is; `shoreLamp` is Grandfather himself at the water's edge with his own.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid59";
import { paint } from "./palette.mjs?v=kid59";
import { bottom, ease, groundUnder } from "./yaeyama-sea.mjs?v=kid59";

const LOOK = paint.lantern, SIZE = 1.12, FOOT = .62 * SIZE;
// How far the light in his hand reaches, walking and swimming.
export const LAMP = Object.freeze({ walk: 5.4, swim: 6 });

// Flat faces in one geometry, each piece in a colour of its own; `tint(height 0..1)` may shade a piece from below to above.
function shaded() {
  const position = [], shade = [], a = new T.Color(), b = new T.Color(), v = new T.Vector3();
  return {
    add(geometry, low, high = low) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      a.set(low);
      b.set(high);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const t = (v.y - min.y) / (max.y - min.y || 1);
        position.push(v.x, v.y, v.z);
        shade.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
      }
      return this;
    },
    mesh(material, name) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, material);
      mesh.name = name;
      return mesh;
    },
  };
}
const turned = (profile, sides = 8) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);

// About .6 tall from its foot to the top of its ring, which is at the origin: it hangs from there.
export function lantern() {
  const root = new T.Group(), hang = new T.Group(), brass = shaded();
  root.name = "hand-lantern";
  root.add(hang);
  hang.position.y = -FOOT / SIZE; // the foot of the lamp
  brass.add(turned([[0, 0], [.165, 0], [.185, .03], [.17, .07], [.12, .085], [0, .085]]), LOOK.brassDark, LOOK.brass);
  brass.add(turned([[.168, .385], [.164, .41], [.095, .475], [.055, .49], [.06, .52], [.036, .538], [0, .542]]), LOOK.brass, LOOK.brassLight);
  brass.add(turned([[0, .385], [.168, .385]]), LOOK.brassDark);
  // Four stays that bow round the glass, and the ring it is carried by.
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    for (const [low, high, from, to] of [[.07, .235, .158, .2], [.23, .395, .2, .158]]) {
      const stay = new T.BoxGeometry(.026, Math.hypot(high - low, to - from) + .01, .026);
      stay.rotateZ(-Math.atan2(to - from, high - low)).translate((from + to) / 2, (low + high) / 2, 0).rotateY(a);
      brass.add(stay, LOOK.brass);
    }
  }
  brass.add(new T.TorusGeometry(.066, .014, 5, 12).translate(0, .59, 0), LOOK.brassDark, LOOK.brass);
  hang.add(brass.mesh(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), "lantern-brass"));
  // The glass shines by itself: brightest round its middle.
  const shining = new T.MeshBasicMaterial({ vertexColors: true });
  shining.userData.shines = true;
  const glass = shaded();
  glass.add(turned([[.128, .08], [.17, .15], [.182, .232]]), LOOK.glass, LOOK.core);
  glass.add(turned([[.182, .232], [.17, .31], [.135, .388]]), LOOK.core, LOOK.glass);
  hang.add(glass.mesh(shining, "lantern-glass"));
  // The cloth cap: folded up over the lid, or drawn down over the glass.
  const cloth = shaded();
  cloth.add(turned([[.07, 0], [.2, -.09], [.23, -.24], [.236, -.42]], 10), LOOK.cloth, LOOK.clothFold);
  cloth.add(turned([[.236, -.42], [.242, -.46], [.23, -.464]], 10), LOOK.trim);
  const cap = cloth.mesh(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), "lantern-cap");
  cap.position.y = .5;
  hang.add(cap);
  // The bright air round the glass.
  const air = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tone: { value: new T.Color(LOOK.halo) }, strength: { value: 1 }, wide: { value: 1.05 } },
    vertexShader: "uniform float wide; varying vec2 at; void main() { at = position.xy; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * wide; p.z -= .22; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 tone; uniform float strength; varying vec2 at; void main() { float r = length(at), a = max(0., 1. - r); gl_FragColor = vec4(tone, strength * (.4 * a * a + .45 * a * a * a * a)); \n#include <colorspace_fragment>\n }" }));
  air.position.y = .232;
  air.renderOrder = 4;
  air.frustumCulled = false;
  air.name = "lantern-air";
  hang.add(air);
  const at = new T.Vector3();
  // `warm`: how brightly it burns, 1 (open) to 0 (the cap is down and no light comes out).
  root.userData.update = (dt, warm = 1) => {
    const burns = T.MathUtils.clamp(warm, 0, 1);
    cap.scale.set(1, 1 - .78 * burns, 1);
    cap.visible = burns < 1;
    air.material.uniforms.strength.value = burns;
    air.visible = burns > 0;
  };
  // Where its light comes from.
  root.userData.light = () => hang.localToWorld(at.set(0, .232, 0));
  root.userData.dispose = () => root.traverse(node => { node.geometry?.dispose(); node.material?.dispose(); });
  root.scale.setScalar(SIZE);
  root.userData.update(0);
  return root;
}

// Preserve the original clip and its own arm layers. Use the same two-joint reach as the camera.
export function carryLamp(view, rig) {
  const lamp = lantern(), target = new T.Vector3(), bend = new T.Vector3();
  const source = { x: 0, y: 0, z: 0, warm: 1, reach: LAMP.walk };
  view.scene.add(lamp);
  const arm = [rig.bones.upperarm_r, rig.bones.lowerarm_r], rest = arm.map(b => b.quaternion.clone());
  // The pool of light goes round him more softly than his hand does, so that it never sweeps over the sand when he turns about.
  const pool = { turn: 0, far: 0, high: 0, swims: 0, set: false };
  let posed = false;
  return {
    lamp,
    release() {
      if (posed) arm.forEach((b, i) => b.quaternion.copy(rest[i]));
      posed = false;
    },
    draw(time, dt, swim, warm, low = 0) {
      const q = rig.root.quaternion;
      const roll = Math.sin(time * (swim ? 2.2 : 3.3));
      // Hold the buoyant lamp up when swimming low. Check beyond the palm: the lip of
      // the pool can rise a metre before the swimmer himself steps onto it.
      const shoulder = arm[0].getWorldPosition(lamp.position);
      target.set(-.84, 0, .32).applyQuaternion(q).add(shoulder);
      const bank = Math.max(0, groundUnder(target.x, target.z, view.level));
      const lift = ease(.94, -.23, shoulder.y - bank);
      // Bring the glass down for the sleeper, keeping it above the lip of the pool.
      const lower = low * (1 - lift);
      target.set(-.56 + .22 * lift + .13 * lower, (swim ? -.04 : .055) + .035 * roll + .5 * lift - .43 * lower, swim ? .27 : .19).applyQuaternion(q);
      bend.set(-.6, -.94, -.32).applyQuaternion(q);
      target.add(shoulder);
      arm.forEach((b, i) => rest[i].copy(b.quaternion));
      const start = rig.body.count;
      rig.body.reach("r", target, bend, 1);
      rig.body.count = start;
      posed = true;
      rig.equipment.palms[1].getWorldPosition(lamp.position);
      // Held up out of the pool it stands on his palm; else it hangs from his hand.
      lamp.position.y += FOOT * lift;
      lamp.rotation.set(.06 * roll, .25, .065 * roll, "YXZ");
      lamp.userData.update(dt, warm);
      lamp.updateMatrixWorld(true);
      const from = lamp.userData.light(), middle = rig.root.position, turn = Math.atan2(from.x - middle.x, from.z - middle.z), far = Math.hypot(from.x - middle.x, from.z - middle.z);
      const soft = pool.set ? 1 - Math.exp(-9 * dt) : 1;
      pool.turn += Math.atan2(Math.sin(turn - pool.turn), Math.cos(turn - pool.turn)) * soft;
      pool.far += (far - pool.far) * soft;
      pool.high += (from.y - pool.high) * (Math.abs(from.y - pool.high) < 1 ? soft : 1);
      pool.swims += ((swim ? 1 : 0) - pool.swims) * soft;
      pool.set = true;
      // The light is reckoned from a little over the glass: a child's lamp hangs low, and from there the sand would be lit only at his feet.
      source.x = middle.x + Math.sin(pool.turn) * pool.far;
      source.y = pool.high + .6 - .25 * low;
      source.z = middle.z + Math.cos(pool.turn) * pool.far;
      source.warm = warm;
      source.reach = (LAMP.walk + (LAMP.swim - LAMP.walk) * pool.swims) * (.55 + .45 * warm);
      view.lamp = source;
      view.stands?.(0, { x: middle.x, z: middle.z, r: .4, h: swim ? 0 : 1.7 });
    },
  };
}

export const GRANDFATHER = Object.freeze({ x: -4.68, z: 15.35 });
export function shoreLamp(light) {
  const shore = new T.Group(), lamp = lantern();
  // A still figure for the shore, using the cap, white beard and fishing vest from talk-grandpa.
  const b = pieces(), c = paint.okinawaNight.grandfather;
  const oval = (tint, x, y, z, w, h, d, lean = 0) =>
    b.add(new T.IcosahedronGeometry(1, 1), tint, put(x, y, z, 0, 0, lean, w, h, d));
  const sleeve = (a, end) => {
    const dir = end.clone().sub(a), length = dir.length(), axis = new T.Vector3(0, 1, 0);
    const part = new T.CylinderGeometry(.122, .165, length, 8);
    part.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis, dir.normalize()));
    b.add(part.translate(...a.clone().lerp(end, .5).toArray()), c.shirt);
  };
  const coat = new T.CylinderGeometry(.39, .47, .82, 10);
  b.add(coat, c.vest, put(0, 1.13, 0, 0, 0, 0, 1.1, 1, .84));
  b.add(new T.BoxGeometry(.12, .79, .06), c.shirt, put(0, 1.13, .343));
  for (const side of [-1, 1]) {
    const x = .25 * side;
    oval(c.band, x, .54, 0, .226, .53, .24);
    oval(c.boots, x, .18, .064, .25, .194, .34);
    b.add(new T.BoxGeometry(.24, .21, .085), c.pocket, put(x, 1.04, .319, 0, .48 * side));
    const elbow = new T.Vector3(.6 * side, 1.2, .05);
    const palm = side === -1 ? new T.Vector3(-.84, 1.56, .36) : new T.Vector3(.55, .89, .27);
    sleeve(new T.Vector3(.34 * side, 1.425, 0), elbow);
    sleeve(elbow, palm);
    oval(c.shirt, elbow.x, elbow.y, elbow.z, .145, .15, .148);
    oval(c.skin, palm.x, palm.y, palm.z, .146, .144, .144);
  }
  oval(c.skin, 0, 1.995, 0, .51, .55, .483);
  oval(c.beard, 0, 1.79, -.052, .533, .476, .506);
  for (const side of [-1, 1]) {
    oval(c.skin, .50 * side, 1.96, 0, .1, .16, .125);
    oval(c.beard, .415 * side, 2.115, .035, .147, .16, .32, .27 * side);
    oval(c.beard, .143 * side, 1.825, .439, .194, .082, .079, .12 * side);
    oval(c.beard, .19 * side, 2.136, .419, .105, .046, .042, -.15 * side);
    const eye = (colour, x, y, z, w, h) => b.add(new T.SphereGeometry(1, 12, 9), colour, put(side * x, y, z, 0, .37 * side, 0, w, h, .042));
    eye(c.shirt, .177, 2.005, .439, .087, .113);
    eye(c.iris, .177, 2.005, .455, .059, .092);
    eye(c.beard, .166, 2.046, .469, .02, .021);
  }
  oval(c.skin, 0, 1.904, .482, .093, .073, .069);
  oval(c.cap, 0, 2.317, -.07, .672, .34, .617, -.08);
  b.add(new T.CylinderGeometry(.58, .561, .12, 14), c.band, put(0, 2.197, 0));
  oval(c.band, 0, 2.212, .442, .52, .067, .325);
  oval(c.cap, 0, 2.655, -.07, .078, .034, .078);
  const man = b.mesh();
  man.name = "grandfather";
  man.rotation.y = 2.98;
  man.position.set(GRANDFATHER.x, bottom(GRANDFATHER.x, GRANDFATHER.z), GRANDFATHER.z);
  lamp.position.set(-.84, 1.56, .36).applyQuaternion(man.quaternion).add(man.position);
  lamp.updateMatrixWorld(true);
  const from = lamp.userData.light();
  light.set(from.x, from.y, from.z, 1 / 4);
  const shade = new T.Mesh(new T.CircleGeometry(.67, 14).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.okinawa.shade, transparent: true, opacity: .28, depthWrite: false }));
  shade.position.copy(man.position).add(new T.Vector3(-.14, .045, .02));
  shade.renderOrder = 1;
  shore.add(man, lamp, shade);
  return shore;
}
