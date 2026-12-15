import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { BOAT, CAPTAIN, RETURN, boatPlace, nearestBuoy } from "./reef-motion.mjs?v=kid1";
import { LONG, GLIDE } from "./kid-stroke.mjs";

const { smoothstep, lerp } = T.MathUtils;
const vec = () => new T.Vector3();
export const PARROT_POSITION = "beside"; // "shoulder" or "beside"

export class KidCaptain {
  constructor(asset, scene, perch) {
    this.kid = true;
    this.root = new T.Group();
    this.tilt = new T.Group();
    scene.add(this.root);
    this.root.add(this.tilt);
    this.actor = asset.scene;
    this.tilt.add(this.actor);
    this.bones = {};
    this.actor.traverse(node => {
      if (node.isBone) this.bones[node.name] = node;
      if (node.isSkinnedMesh) {
        node.frustumCulled = false;
        this.mesh = node;
      }
    });
    const box = new T.Box3().setFromObject(this.actor, true);
    this.actor.scale.setScalar(CAPTAIN.height / (CAPTAIN.scale * (box.max.y - box.min.y)));
    // The helmet follows a head-local marker independently of the parrot.
    // This bind-space center minimizes the distance to the hat and mid-neck.
    this.actor.updateMatrixWorld(true);
    // The lowest point moves from heel to toe as the knees straighten.
    this.soles = [];
    const { position } = this.mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0.015) this.soles.push(i);
    }
    this.contact = vec();
    this.perchPoint = vec();
    this.perchRotation = new T.Quaternion();
    this.rotation = new T.Quaternion();
    const marker = (bone, x, y, z) => {
      const point = new T.Object3D();
      point.position.copy(bone.worldToLocal(this.actor.localToWorld(vec().set(x, y, z))));
      bone.add(point);
      return point;
    };
    this.equipment = {
      center: marker(this.bones.Head, 0, 0.871, 0.01),
      hands: ["l","r"].map((side, i) =>
        marker(this.bones["hand_" + side], i ? -0.181 : 0.181, 0.382, -0.014)),
      palms: ["l","r"].map((side, i) =>
        marker(this.bones["hand_" + side], (i ? -173 : 173) / 935, (399 - 89 * 0.43) / 935, -13 / 935)),
      parrot: perch,
    };
    this.tilt.add(perch);
    perch.scale.setScalar(1);
    perch.quaternion.identity();
    this.helmetAt = vec();
    this.mixer = new T.AnimationMixer(this.actor);
    this.clips = Object.fromEntries(asset.animations.map(c => [c.name, this.mixer.clipAction(c)]));
    this.pose = Object.values(this.bones).map(bone => ({
      bone, position: vec(), quaternion: new T.Quaternion(),
    }));
  }

  // Pose transitions start at the last displayed sample, including interrupted turns.
  sample(name, time, dt, fade, restart) {
    const action = this.clips[name];
    const changed = action !== this.action || restart || !dt;
    if (changed) {
      const seam = this.action && this.action.getClip().name.startsWith("Swim_Fwd") &&
        name.startsWith("Swim_Fwd") && !restart;
      this.duration = this.action && dt && !seam ? fade : 0;
      this.elapsed = 0;
      for (const j of this.pose) {
        j.position.copy(j.bone.position);
        j.quaternion.copy(j.bone.quaternion);
      }
      this.action?.stop();
      this.action = action.reset().play();
    }
    action.time = time % action.getClip().duration;
    // Three caches the evaluated tracks. Restore that pose before a repeated
    // sample, so a frozen end-of-kick pose is not blended into itself.
    for (const j of this.pose) {
      if (!changed && j.rawPosition) {
        j.bone.position.copy(j.rawPosition);
        j.bone.quaternion.copy(j.rawQuaternion);
      }
    }
    this.mixer.update(0);
    this.elapsed += dt;
    const u = this.duration ? smoothstep(this.elapsed, 0, this.duration) : 1;
    for (const j of this.pose) {
      (j.rawPosition ??= vec()).copy(j.bone.position);
      (j.rawQuaternion ??= new T.Quaternion()).copy(j.bone.quaternion);
      if (u < 1) {
        j.bone.position.lerp(j.position, 1 - u);
        j.bone.quaternion.slerp(j.quaternion, 1 - u);
      }
    }
  }

  // Use the deck as a support plane only while the feet are planted.
  soleLift() {
    this.actor.updateMatrixWorld(true);
    let low = 0;
    for (const i of this.soles) {
      low = Math.min(low, this.mesh.getVertexPosition(i, this.contact).y);
    }
    return -low * this.actor.scale.y;
  }

  draw(p, t, dt, water, plunge, bubbleSize = 1) {
    const jumping = p.jump !== undefined;
    const onBoat = p.deck && !jumping && water < 0.5;
    const standing = jumping && p.prep < BOAT.stand;
    const onLine = p.rope != null;
    const surface = p.surface != null;
    const rail = p.returnStage === "rail";
    const swim = p.returnStage === "swim" && p.strokeTime < 1;
    const s = p.stroke;
    const dx = p.buoy ? p.buoy[0] - p.x : 0;
    const dz = p.buoy ? p.buoy[1] - p.z : 0;
    const distance = Math.hypot(dx, dz);
    const reaching = onLine || p.buoy && distance < 1.85 && !p.reverse &&
      (distance < 1.2 || dx * p.vx + dz * p.vz > 0);
    const push = p.reverse && (!this.reverse || p.rearTime <= dt + 1e-9);
    this.reverse = p.reverse;
    if (push) this.pushStart = t - p.rearTime;
    if (p.deck || reaching || s || onLine || !dt) this.pushStart = undefined;
    const pushTime = this.pushStart == null ? Infinity : (t - this.pushStart) * 1.5;
    let name = "Swim_Idle_Loop", time = t, fade = p.reverse ? 0.18 : GLIDE;
    if (standing) {
      name = "Sitting_Exit";
      const u = p.prep / BOAT.stand;
      time = u * (this.clips[name].getClip().duration - 1e-6);
      fade = 0.10;
    } else if (onBoat) {
      name = "Sitting_Idle_Loop";
      fade = p.returnStage === "seated" ? 0 : 0.06;
    } else if (jumping && p.jump < 1.18) {
      // Blend into the crouch first, then leave the deck with the toes.
      const start = this.clips.Jump_Start.getClip().duration;
      const phase = p.jump ? 0.20 + p.jump * 2.5 :
        Math.max(0, p.prep - BOAT.stand - 0.08) * 2;
      name = phase < start ? "Jump_Start" : "Jump_Loop";
      time = phase < start ? phase : phase - start;
      fade = phase < start ? 0.10 : 0;
    } else if (reaching) {
      name = "Rope_Rise_Loop";
      time = onLine ? p.ropeSeconds * RETURN.riseRate : 0;
      fade = 0.26;
    } else if (rail) {
      name = "Boat_Grab_Pull";
      // The first frame matches the surface idle. Never wrap at the cut.
      time = Math.min(p.railTime, this.clips[name].getClip().duration - 1e-6);
      fade = 0;
    } else if (surface) {
      name = swim ? "Swim_Fwd_Short" : "Swim_Idle_Loop";
      time = swim ? p.strokeTime : 0;
      fade = swim ? 0.28 : p.returnStage === "turn" ? 0.22 : RETURN.swim - 1;
    } else if (pushTime < 0.60) {
      name = "Swim_Back_Push";
      time = pushTime;
      fade = 0.09;
    } else if (s && !s.turning && !s.glide && p.rope == null && !p.deck) {
      name = s.period === LONG ? "Swim_Fwd_Long" : "Swim_Fwd_Short";
      time = s.time;
      fade = 0.22;
    }
    // A display frame may straddle the end of the kick. Blend from that exact
    // pose, using only the fraction of the frame spent coasting.
    if (s?.glide && name === "Swim_Idle_Loop" && this.lastName?.startsWith("Swim_Fwd")) {
      this.sample(this.lastName, s.time, dt, 0, false);
      dt = Math.min(dt, s.glide);
    }
    if (this.lastName === "Swim_Back_Push" && name === "Swim_Idle_Loop") fade = 0.10;
    this.sample(name, time, dt, fade, push || (name === "Swim_Fwd_Short" && !jumping &&
      this.lastName === name && time < this.lastTime && this.lastTime < 1.2));
    this.lastName = name;
    this.lastTime = time;
    this.root.position.set(p.x, p.y, p.z);
    this.root.rotation.y = Math.PI - p.heading;
    // upRope already aligns both hands and carries the swimmer off the line.
    const grip = !onLine && reaching ? 1 - smoothstep(distance, 1.16, 1.85) : 0;
    if (grip && distance) {
      const r = RETURN.grip;
      this.root.position.x += grip * dx * (1 - r / distance);
      this.root.position.z += grip * dz * (1 - r / distance);
      const delta = Math.atan2(dx, -dz) - p.heading;
      this.root.rotation.y -= grip * Math.atan2(Math.sin(delta), Math.cos(delta));
    }
    if (jumping) {
      const step = smoothstep(p.prep, 0, 0.23) * (1 - smoothstep(p.jump, 0, 0.62));
      this.root.position.z -= 0.34 * step;
    }
    // In water the GLB origin is at the pelvis. Standing clips start at the soles.
    const landPose = onBoat || (jumping && p.jump < 1.18);
    const target = landPose ? -CAPTAIN.feet / CAPTAIN.scale : 0;
    if (!dt || this.origin == null) this.origin = target;
    if (this.elapsed <= dt) this.previousOrigin = this.origin;
    this.origin = lerp(this.previousOrigin, target,
      this.duration ? smoothstep(this.elapsed, 0, this.duration) : 1);
    this.actor.position.y = this.origin;
    if (onBoat || (jumping && p.jump < 0.04)) {
      this.actor.position.y += this.soleLift() * (1 - smoothstep(p.jump ?? 0, 0, 0.04));
      this.root.position.y += (BOAT.deck + CAPTAIN.feet) * (1 / Math.cos(p.roll) - 1);
      // Clear the seat edge during the first few centimetres of the rise.
      if (name === "Sitting_Exit") {
        this.root.position.y += 0.004 * smoothstep(time, 0, 0.05) * (1 - smoothstep(time, 0.13, 0.25));
      }
    }
    const north = Math.cos(p.heading);
    const slope = plunge * north * (north > 0 ? 1.08 : 0.4);
    const pitch = surface ? -0.46 * smoothstep(p.strokeTime, 0, 0.28) * (1 - p.stand) :
      jumping ? p.pitch * (1 - smoothstep(p.jump, 0.84, 1.18)) :
      (s && !s.turning && !p.reverse && !reaching ? slope * smoothstep(p.cruise, 0.1, 0.6) : 0);
    this.tilt.rotation.set(pitch, 0, -(p.roll ?? 0));
    if (rail) {
      // Attach to a point below the rolling gunwale by the first contact frame.
      // The clip supplies all forward and upward motion of the pelvis.
      const boat = boatPlace(nearestBuoy(p), t);
      const weight = smoothstep(p.railTime, 0, RETURN.catchTime);
      const x = p.x - boat.x, y = 0.48 * BOAT.scale - RETURN.railHeight;
      const cos = Math.cos(boat.roll), sin = Math.sin(boat.roll);
      this.root.position.x = lerp(p.x, boat.x + x * cos - y * sin, weight);
      this.root.position.y = lerp(p.y, boat.y + x * sin + y * cos, weight);
      this.tilt.rotation.z = boat.roll * weight;
    }
    this.root.updateMatrixWorld(true);
    if (surface && !rail) {
      const center = this.equipment.center.getWorldPosition(this.helmetAt);
      this.root.position.z -= Math.max(0, center.z - (p.railZ - 0.88)) * (1 - p.stand);
      this.root.updateMatrixWorld(true);
    }
    const bird = this.equipment.parrot;
    bird.rotation.set(0, 0, 0);
    this.bones.upperarm_r.getWorldPosition(bird.position);
    this.tilt.worldToLocal(bird.position);
    if (PARROT_POSITION === "shoulder") {
      // Keep the bird at shoulder height just beyond the helmet. The shoulder
      // is narrower than the bubble, leaving a gap under the bird's feet.
      this.equipment.center.getWorldPosition(this.helmetAt);
      this.tilt.worldToLocal(this.helmetAt);
      const clearance = (CAPTAIN.radius * bubbleSize + 0.21) / CAPTAIN.scale;
      bird.position.x = Math.min(bird.position.x - 0.11, this.helmetAt.x - clearance);
      bird.position.y += 0.04;
    } else {
      // Keep the bird beside the shoulder but clear of the extended arm.
      bird.position.x -= 0.96;
      bird.position.y += 0.08 + 0.055 * Math.sin(3.1 * t) * water;
      bird.rotation.x = 0.48 * water;
    }
    // The climbing camera looks along the line from below. Keep the bird
    // alongside the line as the captain circles it, clear of the buoy.
    if (onLine || surface) {
      const point = this.equipment.center.getWorldPosition(this.perchPoint);
      const u = onLine ? 1 - smoothstep(p.surfaceIn, 0, 0.95) : 1;
      point.x += lerp(-1.34, 0.14, u);
      point.z -= 1.26 * u;
      point.y -= lerp(0.4, 0.06, u);
      bird.position.copy(this.tilt.worldToLocal(point));
      bird.rotation.x -= pitch;
    }
    if (p.deck) {
      if (jumping) bird.rotation.x -= pitch;
      const weight = jumping ? 1 - smoothstep(p.jump, 0.22, 0.74) : 1;
      const boat = boatPlace(nearestBuoy(p), t);
      const rot = this.perchRotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, Math.PI);
      const point = this.perchPoint.set(-0.52, BOAT.deck + BOAT.seat, 0.36);
      this.rotation.set(0, 0, Math.sin(boat.roll / 2), Math.cos(boat.roll / 2));
      point.applyQuaternion(this.rotation);
      point.x += boat.x;
      point.y += boat.y;
      point.z += boat.z;
      rot.premultiply(this.rotation);
      bird.position.lerp(this.tilt.worldToLocal(point), weight);
      bird.quaternion.slerp(rot.premultiply(this.tilt.getWorldQuaternion(this.rotation).invert()), weight);
    }
    bird.updateMatrixWorld(true);
  }
}
