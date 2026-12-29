// Nagi, the child of the village: the captain's skeleton in another body (nagi-rigged.glb, made for this game).
// Nagi stands on the sand and is posed here by the way each arm points, with no clip: 'stand', 'wave' or 'point'.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { clone } from "../faceted-habitat/runtime/vendor/SkeletonUtils.js?v=kid58";
import { CAPTAIN } from "./reef-motion.mjs?v=kid58";

const { clamp } = T.MathUtils;
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
// Where the upper arm and the forearm point: [away from the body, up, ahead]. The right arm waves and points.
const DOWN = [[.33, -.94, -.02], [.20, -.96, .20]];
const ARMS = {
  stand: { l: DOWN, r: DOWN },
  wave: { l: DOWN, r: [[.84, .50, .22], [.10, .98, .14]] },
  point: { l: DOWN, r: [[.34, -.10, .93], [.10, .02, 1]] },
};

// `asset` is the loaded GLB. Faces +Z, soles at y 0, as tall as the captain.
export function createNagi(asset) {
  const root = new T.Group(), actor = clone(asset.scene), bones = {};
  root.name = "Nagi";
  root.add(actor);
  actor.traverse(node => { if (node.isBone) bones[node.name] = node; if (node.isMesh) { node.frustumCulled = false; node.castShadow = true; } });
  actor.updateMatrixWorld(true);
  // The rest pose in the body's own space: each bone's turn, its parent's, and the way an arm bone runs.
  const rest = {};
  for (const [name, bone] of Object.entries(bones)) rest[name] = { local: bone.quaternion.clone(), up: bone.parent.getWorldQuaternion(new T.Quaternion()), own: bone.getWorldQuaternion(new T.Quaternion()), at: bone.getWorldPosition(new T.Vector3()) };
  const arms = ["l", "r"].map(side => {
    const [upper, lower, hand] = ["upperarm_", "lowerarm_", "hand_"].map(name => rest[name + side].at);
    return { side, sign: side === "l" ? 1 : -1, upper: bones["upperarm_" + side], lower: bones["lowerarm_" + side],
      way: [lower.clone().sub(upper).normalize(), hand.clone().sub(lower).normalize()], now: DOWN.map(d => new T.Vector3(...d)) };
  });
  const height = CAPTAIN.height;
  actor.scale.setScalar(height);

  const goal = new T.Vector3(), turn = new T.Quaternion(), above = new T.Quaternion(), q = new T.Quaternion();
  const hinge = (name, axis, angle) => bones[name].quaternion.premultiply(q.setFromAxisAngle(goal.copy(axis).applyQuaternion(turn.copy(rest[name].up).invert()), angle));
  let time = 0, wave = 0, point = 0, look = 0, pitch = 0;
  function draw() {
    for (const [name, r] of Object.entries(rest)) bones[name].quaternion.copy(r.local);
    const breath = Math.sin(time * 1.7), sway = Math.sin(time * .62);
    hinge("spine_01", Z, .018 * sway + .03 * wave);
    hinge("spine_02", X, .012 * breath + .03 * point);
    hinge("spine_03", X, .014 * breath);
    hinge("neck_01", Y, look * .35);
    hinge("Head", Z, -.020 * sway - .10 * wave);
    hinge("Head", X, pitch + .012 * breath);
    hinge("Head", Y, look * .65);
    actor.updateMatrixWorld(true);
    root.getWorldQuaternion(above).invert();
    for (const arm of arms) for (const [i, bone] of [arm.upper, arm.lower].entries()) {
      goal.copy(arm.now[i]);
      if (arm.side === "r" && i) goal.x += wave * .46 * Math.sin(time * 7.2);
      goal.x *= arm.sign;
      // The world turn that lays the bone along `goal`, taken back into its parent.
      turn.setFromUnitVectors(arm.way[i], goal.normalize()).multiply(rest[bone.name].own);
      bone.quaternion.copy(bone.parent.getWorldQuaternion(q).premultiply(above).invert()).multiply(turn);
      bone.updateMatrixWorld(true);
    }
  }
  // state: 'stand' (default), 'wave', 'point' (ahead: turn the root to where Nagi should point), or
  // { pose, look, nod } with the head's turn to its left and its nod down, in radians.
  root.userData.update = (dt, state = "stand") => {
    const step = Math.min(dt, .1), s = typeof state === "string" ? { pose: state } : state, pose = ARMS[s.pose] ? s.pose : "stand";
    const ease = rate => 1 - Math.exp(-rate * step);
    time += step;
    wave += ((pose === "wave" ? 1 : 0) - wave) * ease(7);
    point += ((pose === "point" ? 1 : 0) - point) * ease(7);
    look += (clamp(s.look ?? 0, -1.1, 1.1) - look) * ease(5);
    pitch += (clamp(s.nod ?? 0, -.35, .5) - pitch) * ease(5);
    for (const arm of arms) arm.now.forEach((d, i) => d.lerp(goal.set(...ARMS[pose][arm.side][i]), ease(7)));
    draw();
  };
  root.userData.height = height;
  root.userData.bones = bones;
  root.userData.dispose = () => actor.traverse(node => { if (node.isMesh) { node.geometry.dispose(); node.material.dispose(); node.skeleton?.dispose(); } });
  draw();
  return root;
}
