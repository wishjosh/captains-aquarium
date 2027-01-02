// The captain on dry land: standing, walking and jogging from the rig's own clips,
// with the arms placed by hand where they hold a plank or haul a net.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { KidCaptain } from "./kid-captain.mjs?v=kid78";
import { CAPTAIN } from "./reef-motion.mjs?v=kid78";
import { GAIT, clipPhase } from "./harbor-rules.mjs?v=kid78";

const clips = { idle: "Idle_Loop", walk: "Walk_Loop", jog: "Jog_Fwd_Loop", pick: "PickUp_Table", reach: "Interact" };
const vec = () => new T.Vector3(), quat = () => new T.Quaternion();
const from = vec(), to = vec(), want = vec(), across = vec(), elbow = vec(), reachTo = vec();
const turn = quat(), world = quat(), parent = quat(), local = quat();

// Turns a bone so that the line from its joint to the next one points at `target`.
function aim(bone, next, target, weight) {
  bone.getWorldPosition(from);
  next.getWorldPosition(to);
  turn.setFromUnitVectors(to.sub(from).normalize(), want.copy(target).sub(from).normalize());
  bone.getWorldQuaternion(world);
  bone.parent.getWorldQuaternion(parent);
  local.copy(parent).invert().multiply(turn).multiply(world);
  bone.quaternion.slerp(local, weight);
  bone.updateWorldMatrix(false, true);
}
// Shoulder, elbow and wrist reach for a point; the elbow leans the way of `bend`.
export function reach([upper, lower, hand], target, bend, weight) {
  upper.getWorldPosition(from);
  const a = lower.getWorldPosition(to).distanceTo(from), b = hand.getWorldPosition(elbow).distanceTo(to);
  const shoulder = from.clone(), line = reachTo.copy(target).sub(shoulder);
  const d = Math.min(a + b - .002, Math.max(Math.abs(a - b) + .002, line.length()));
  line.normalize();
  const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
  across.copy(bend).addScaledVector(line, -bend.dot(line)).normalize();
  elbow.copy(shoulder).addScaledVector(line, along).addScaledVector(across, out);
  aim(upper, lower, elbow, weight);
  aim(lower, hand, shoulder.addScaledVector(line, d), weight);
}

export class LandCaptain {
  // `own`: a captain already made from the asset, to be walked instead of a new one.
  constructor(asset, scene, own) {
    const rig = this.rig = own ?? new KidCaptain(asset, scene);
    if (own) scene.add(own.root);
    rig.root.scale.setScalar(CAPTAIN.scale);
    rig.actor.position.y = 0;
    this.actions = Object.fromEntries(Object.entries(clips).map(([key, name]) => {
      const action = rig.clips[name];
      action.play();
      action.setEffectiveWeight(0);
      return [key, action];
    }));
    this.arms = ["l", "r"].map(side => ["upperarm_", "lowerarm_", "hand_"].map(name => rig.bones[name + side]));
    this.hands = [vec(), vec()];
    this.forward = vec();
    this.right = vec();
    this.lift = 0;
  }
  get root() { return this.rig.root; }
  // `pose`: where the captain stands and faces, the walker's cycle, the share of
  // walking and of jogging in it, and what the arms and the whole body are doing.
  //   act: { clip: "pick" | "reach", time, weight }   hold: 0..1 with a plank
  //   haul: { phase, weight } hand over hand along the way the captain faces
  draw(pose, time) {
    const { rig, actions } = this, weight = pose.act?.weight ?? 0, legs = 1 - weight;
    const set = (key, at, share) => {
      const action = actions[key], length = action.getClip().duration;
      action.time = Math.min(Math.max(0, at), length - 1e-5);
      action.setEffectiveWeight(share);
    };
    set("idle", time % actions.idle.getClip().duration, legs * (1 - pose.moving));
    set("walk", clipPhase(pose.phase, pose.jog, "walk") * GAIT.walk.period, legs * pose.moving * (1 - pose.jog));
    set("jog", clipPhase(pose.phase, pose.jog, "jog") * GAIT.jog.period, legs * pose.moving * pose.jog);
    set("pick", pose.act?.clip === "pick" ? pose.act.time : 0, pose.act?.clip === "pick" ? weight : 0);
    set("reach", pose.act?.clip === "reach" ? pose.act.time : 0, pose.act?.clip === "reach" ? weight : 0);
    rig.mixer.update(0);
    rig.root.position.set(pose.x, 0, pose.z);
    rig.root.rotation.y = Math.PI - pose.heading;
    rig.tilt.rotation.set(-(pose.lean ?? 0), 0, 0);
    // The foot that carries the weight rests on the ground, whatever the clip's own height.
    const lift = rig.soleLift();
    this.lift += (lift - this.lift) * (pose.snap ? 1 : .5);
    rig.root.position.y = this.lift;
    rig.root.updateMatrixWorld(true);
    const forward = this.forward.set(Math.sin(pose.heading), 0, -Math.cos(pose.heading));
    const right = this.right.set(Math.cos(pose.heading), 0, Math.sin(pose.heading));
    const hold = pose.hold ?? 0, haul = pose.haul?.weight ?? 0;
    if (hold > .001 || haul > .001) {
      const bob = .035 * Math.sin(pose.phase * 4 * Math.PI) * pose.moving;
      this.arms.forEach((arm, i) => {
        const side = i ? 1 : -1, target = vec().copy(rig.root.position);
        const pull = .5 + .5 * Math.sin((pose.haul?.phase ?? 0) * 2 * Math.PI + i * Math.PI);
        const ahead = (.6 * hold + (.82 - .36 * pull) * haul) / (hold + haul);
        const wide = (.4 * hold + .17 * haul) / (hold + haul);
        const high = ((1.2 + bob) * hold + (1.02 + .2 * pull) * haul) / (hold + haul);
        target.addScaledVector(forward, ahead).addScaledVector(right, side * wide);
        target.y += high;
        const bend = vec().copy(right).multiplyScalar(side * .7).addScaledVector(forward, -.3);
        bend.y = -.9;
        reach(arm, target, bend, Math.min(1, hold + haul));
      });
    }
    this.arms.forEach((arm, i) => arm[2].getWorldPosition(this.hands[i]));
  }
}
