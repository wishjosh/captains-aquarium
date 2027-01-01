// The captain takes hold of the bowl under the shoal: he steps up to it, squats, lays both hands on its rim and stands up with it.
// A layer over his walking clips, taken off again before they move him on. The rules of the shoal know nothing of it.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { reach } from "./harbor-captain.mjs?v=kid76";

// `far`: from him to the middle of the bowl. `rim`: where on the rim the palms lie, out from its middle, up, and how far round (radians)
// from the side next to him.
export const BOWL = Object.freeze({ far: 1.12, rim: .82, up: .11, round: .56, pace: 2.6, cycle: .714 });
const { lerp, clamp } = T.MathUtils, smooth = t => t * t * (3 - 2 * t);
const JOINTS = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", ...["l", "r"].flatMap(s => ["thigh_", "calf_", "foot_", "upperarm_", "lowerarm_", "hand_"].map(n => n + s))];

// Where he stands to hold it, on the side he comes from.
export function holdFrom(who, bowl) {
  let x = who.x - bowl.x, z = who.z - bowl.z, d = Math.hypot(x, z);
  if (d < .25) { x = -1; z = .2; d = Math.hypot(x, z); }
  return { x: bowl.x + x / d * BOWL.far, z: bowl.z + z / d * BOWL.far };
}
// One step of the way there, on his own feet. `who` is the walker of harbor-rules.mjs; his speed stays that of the thumb, so the shoal is not parted.
export function stepUp(who, to, dt) {
  const x = to.x - who.x, z = to.z - who.z, left = Math.hypot(x, z);
  if (left < .004) return left;
  const speed = Math.min(BOWL.pace, left * 7), go = Math.min(left, speed * dt), ahead = x * Math.sin(who.heading) - z * Math.cos(who.heading) >= 0 ? 1 : -1;
  for (const [axis, by] of [["x", x / left * go], ["z", z / left * go]]) {
    who[axis] += by;
    who["from" + axis.toUpperCase()] += by;
  }
  who.phase = (who.phase + ahead * go * BOWL.cycle + 1) % 1;
  who.moving = Math.max(who.moving, clamp(speed / 1.4, 0, .85));
  return left - go;
}

export function bowlHands(rig) {
  const { bones } = rig, joints = JOINTS.map(name => ({ bone: bones[name], q: new T.Quaternion() })), hips = new T.Vector3();
  const sides = ["l", "r"].map((side, i) => ({ sign: i ? 1 : -1, leg: ["thigh_", "calf_", "foot_"].map(n => bones[n + side]), arm: ["upperarm_", "lowerarm_", "hand_"].map(n => bones[n + side]),
    ankle: new T.Vector3(), sole: new T.Quaternion(), palm: rig.equipment.palms[i] }));
  const v = new T.Vector3(), forward = new T.Vector3(), right = new T.Vector3(), bend = new T.Vector3(), rim = new T.Vector3(), aim = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const parent = new T.Quaternion(), turn = new T.Quaternion();
  let posed = false, share = 0;
  const lean = (bone, angle) => {
    bone.parent.getWorldQuaternion(parent);
    bone.quaternion.premultiply(turn.setFromAxisAngle(right, -angle).multiply(parent).premultiply(parent.invert()));
    bone.updateWorldMatrix(false, true);
  };
  return {
    // How far he has it in his hands, 0 to 1.
    get share() { return share; },
    // Before the clips move him on.
    release() {
      if (!posed) return;
      for (const { bone, q } of joints) bone.quaternion.copy(q);
      bones.pelvis.position.copy(hips);
      posed = false;
    },
    // After he is drawn. `holds`: whether he is at the bowl and wants it. `bowl`: its middle. `risen`: how far it has come up. `talks`: he looks up from it.
    draw(dt, holds, bowl, risen, talks = 0) {
      share = clamp(share + (holds ? dt / .34 : -dt / .28), 0, 1);
      if (!share || !bowl) return;
      const w = smooth(share), { root } = rig;
      for (const { bone, q } of joints) q.copy(bone.quaternion);
      hips.copy(bones.pelvis.position);
      posed = true;
      root.updateMatrixWorld(true);
      forward.set(0, 0, 1).applyQuaternion(root.quaternion);
      right.crossVectors(forward, up).normalize();
      for (const s of sides) { s.leg[2].getWorldPosition(s.ankle); s.leg[2].getWorldQuaternion(s.sole); }
      // Down on his heels while the bowl lies low, nearly upright once it is lifted.
      const stoop = lerp(.70, .20, risen) * w;
      bones.pelvis.getWorldPosition(v).addScaledVector(up, -lerp(.56, .09, risen) * w).addScaledVector(forward, -lerp(.21, .07, risen) * w);
      bones.pelvis.position.copy(bones.pelvis.parent.worldToLocal(v));
      bones.pelvis.updateWorldMatrix(false, true);
      for (const [name, part] of [["pelvis", .3], ["spine_01", .28], ["spine_02", .24], ["spine_03", .18]]) lean(bones[name], stoop * part);
      lean(bones.neck_01, .10 * w * (1 - talks));
      lean(bones.Head, (lerp(.10, .26, risen) * (1 - talks) - .16 * talks) * w);
      for (const s of sides) {
        bend.copy(forward).addScaledVector(right, s.sign * .5);
        reach(s.leg, s.ankle, bend, 1);
        // The soles stay flat where they were.
        s.leg[2].quaternion.copy(s.leg[1].getWorldQuaternion(parent).invert().multiply(s.sole));
        s.leg[2].updateWorldMatrix(false, true);
        // Both palms from outside against the rim, elbows out and down.
        rim.copy(forward).multiplyScalar(-Math.cos(BOWL.round)).addScaledVector(right, s.sign * Math.sin(BOWL.round)).multiplyScalar(BOWL.rim).add(bowl);
        rim.y += BOWL.up;
        bend.copy(right).multiplyScalar(s.sign * .8).addScaledVector(forward, -.35);
        bend.y = -.6;
        aim.copy(rim);
        const from = s.arm.map(b => b.quaternion.clone());
        // Twice: first the wrist goes there, then the palm.
        for (let i = 0; i < 2; i++) {
          if (i) { aim.add(rim).sub(s.palm.getWorldPosition(v)); s.arm.forEach((b, k) => b.quaternion.copy(from[k])); s.arm[0].updateWorldMatrix(false, true); }
          reach(s.arm, aim, bend, 1);
        }
        s.arm.forEach((b, k) => b.quaternion.copy(from[k].slerp(b.quaternion, w)));
        s.arm[0].updateWorldMatrix(false, true);
      }
      root.updateMatrixWorld(true);
    },
  };
}
