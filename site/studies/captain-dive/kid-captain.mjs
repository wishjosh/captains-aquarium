import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { BOAT, CAPTAIN, RETURN, boatPlace, nearestBuoy } from "./reef-motion.mjs?v=kid73";
import { LONG, GLIDE } from "./kid-stroke.mjs?v=kid73";
import { KidBody } from "./kid-body.mjs?v=kid73";
import { dropBrace, poseBrace } from "./kid-brace.mjs?v=kid73";
import { dropGuard, poseGuard } from "./kid-guard.mjs?v=kid73";
import { nearGunwale } from "./reef-dinghy-layout.mjs?v=kid73";

const { smoothstep, lerp } = T.MathUtils;
const vec = () => new T.Vector3();

// One clock from toe-off through the camera cut. The three clips share
// their boundary poses with Jump_Start and the first frame of Swim_Idle.
const REACH = 0.25, GLIDE_IN = REACH + 0.30, OPEN = GLIDE_IN + 0.70, FLOAT = OPEN + 0.70;

// A forward stroke already carries the torso about 7 degrees above horizontal.
// Lift the head relative to that stroke rather than rotating the entire rig twice.
export const climb = { body: 53 * Math.PI / 180, gaze: 31 * Math.PI / 180 };

// A value that jumps when the rules switch from one frame to the next. The jump is
// carried over and let go smoothly; at any other time the value passes unchanged.
export class Carry {
  constructor(seconds, wrap = x => x) { this.seconds = seconds; this.wrap = wrap; this.clear(); }
  clear() { this.shown = null; this.from = 0; this.age = 0; }
  step(raw, dt, switched) {
    if (switched && this.shown !== null) {
      this.from = this.wrap(this.shown - raw); this.age = 0;
    }
    this.age += dt;
    return this.shown = raw + this.from * (1 - smoothstep(this.age, 0, this.seconds));
  }
}
const halfTurn = a => Math.atan2(Math.sin(a), Math.cos(a));

export class KidCaptain {
  constructor(asset, scene) {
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
    // This bind-space center minimizes the distance to the hat and mid-neck.
    this.actor.updateMatrixWorld(true);
    // The lowest point moves from heel to toe as the knees straighten.
    this.soles = [];
    const { position } = this.mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0.015) this.soles.push(i);
    }
    this.contact = vec();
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
    };
    this.helmetAt = vec();
    this.headSample = new T.Quaternion();
    this.railAim = { palm: vec(), wrist: vec(), elbow: vec(), shoulder: vec(), origin: vec(), roll: vec().set(0, 0, 1),
      facing: new T.Quaternion(), parent: new T.Quaternion() };
    this.mixer = new T.AnimationMixer(this.actor);
    this.clips = Object.fromEntries(asset.animations.map(c => [c.name, this.mixer.clipAction(c)]));
    this.pose = Object.values(this.bones).map(bone => ({
      bone, position: vec(), quaternion: new T.Quaternion(),
    }));
    this.body = new KidBody(this);
    this.pitch = new Carry(0.42); this.headUp = new Carry(0.42);
    this.grip = { yaw: new Carry(0.4, halfTurn), x: new Carry(0.4), z: new Carry(0.4) };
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

  holdGunwale(p, t) {
    const weight = smoothstep(p.railTime, RETURN.catchTime - 0.18, RETURN.catchTime);
    if (!weight) return;
    const boat = boatPlace(nearestBuoy(p), t);
    const { palm, wrist, elbow, shoulder, origin, roll, facing, parent } = this.railAim;
    origin.set(boat.x, boat.y, boat.z);
    for (const [i, side] of ["l", "r"].entries()) {
      const hand = this.bones["hand_" + side];
      hand.getWorldQuaternion(facing);
      hand.getWorldPosition(wrist);
      this.equipment.palms[i].getWorldPosition(palm);
      wrist.sub(palm);
      palm.sub(origin).applyAxisAngle(roll, -boat.roll);
      const rail = nearGunwale(palm.x / BOAT.scale);
      palm.y = BOAT.scale * rail.y + 0.026;
      palm.z = BOAT.scale * rail.z;
      palm.applyAxisAngle(roll, boat.roll).add(origin).add(wrist);
      this.bones["lowerarm_" + side].getWorldPosition(elbow);
      this.bones["upperarm_" + side].getWorldPosition(shoulder);
      this.body.reach(side, palm, elbow.sub(shoulder), weight);
      this.body.touch(hand);
      hand.quaternion.copy(hand.parent.getWorldQuaternion(parent).invert().multiply(facing));
    }
    this.root.updateMatrixWorld(true);
  }

  draw(p, t, dt, water, plunge) {
    const frame = dt; // the clip below may use only a part of it
    // Take the layers off in the reverse of the order they went on.
    dropGuard(this);
    dropBrace(this);
    this.body.restore();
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
    } else if (p.dip != null) {
      const open = p.dip - .89;
      name = open < 0 ? "Dive_Glide_Loop" : open < .70 ? "Dive_Open" : "Swim_Idle_Loop";
      time = open < 0 ? p.dip : open < .70 ? open : open-.70;
      fade = open < 0 ? .39 : 0;
    } else if (jumping) {
      const age = p.jump;
      this.floatAt = t - age + FLOAT;
      fade = 0;
      if (age < REACH) {
        name = "Jump_Start";
        time = age ? lerp(0.20, this.clips[name].getClip().duration, age / REACH)
          : Math.max(0, p.prep - BOAT.stand - 0.08) * 2;
        fade = 0.10;
      } else if (age < GLIDE_IN) {
        name = "Dive_Reach";
        time = age - REACH;
      } else if (age < OPEN) {
        name = "Dive_Glide_Loop";
        time = age - GLIDE_IN;
      } else if (age < FLOAT) {
        name = "Dive_Open";
        time = age - OPEN;
      } else {
        time = age - FLOAT;
      }
      // GLB durations are float32. Never wrap a one-shot one frame early.
      time = Math.min(time, this.clips[name].getClip().duration - 1e-6);
    } else if ((onLine && p.release > 0) || p.returnStage === "breath") {
      // Open both hands as we leave the line. End at the first frame of the turn.
      if (onLine && this.lastName === "Rope_Pull_Loop") {
        this.sample(this.lastName, p.pullTime, dt, 0, false);
        dt = Math.min(dt, Math.max(0, p.ropeSeconds - p.releaseAt));
      }
      const left = onLine ? p.surfaceIn + RETURN.breath : p.breathLeft;
      time = this.clips.Swim_Idle_Loop.getClip().duration - left;
      fade = RETURN.releaseFade;
    } else if (reaching) {
      // Enter the middle of the first left-hand pull directly, then start
      // the clip clock only when the ascent takes over from the dwell.
      name = "Rope_Pull_Loop";
      time = onLine ? p.pullTime : RETURN.pullStart;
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
    } else if (p.shining) {
      // `treads`: at this work he treads water, so his legs go on and he stands up from a stroke without a jerk.
      if (!p.treads) name = "Dive_Glide_Loop";
      fade = p.treads ? .42 : .18;
    } else if (pushTime < 0.60) {
      name = "Swim_Back_Push";
      time = pushTime;
      fade = 0.09;
    } else if (s && !s.turning && !s.glide && p.rope == null && !p.deck) {
      name = s.period === LONG ? "Swim_Fwd_Long" : "Swim_Fwd_Short";
      time = s.time;
      fade = 0.22;
    }
    // The simulation replaces the swimmer at launch end. Continue the same
    // idle clock until the first input, including a frame spanning that cut.
    if (!jumping && this.floatAt != null) {
      if (name === "Swim_Idle_Loop" && !p.deck && !surface && !onLine) {
        time = Math.max(0, t - this.floatAt);
        fade = 0;
      } else this.floatAt = undefined;
    }
    // Sample the unmodified clip even when a frame straddles the last kick.
    if (this.lookingUp) this.bones.Head.quaternion.copy(this.headSample);
    this.lookingUp = false;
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
    if (!onLine && reaching && p.gripY != null) this.root.position.y = p.gripY;
    this.root.rotation.y = Math.PI - p.heading;
    // upRope already aligns both hands and carries the swimmer off the line.
    const grip = !onLine && reaching ? 1 - smoothstep(distance, 1.16, 1.85) : 0;
    const pull = grip && distance ? grip * (1 - RETURN.grip / distance) : 0;
    let gripX = pull * dx, gripZ = pull * dz;
    let gripYaw = grip && distance ? -grip * halfTurn(Math.atan2(dx, -dz) - p.heading) : 0;
    // Only a free swimmer lets go of the line or takes it again in the middle of a turn.
    const open = frame && !onLine && !p.deck && !jumping && !surface && !p.returnStage && p.dip == null;
    const letGo = !!reaching !== this.reached;
    this.reached = !!reaching;
    if (open) {
      gripX = this.grip.x.step(gripX, frame, letGo); gripZ = this.grip.z.step(gripZ, frame, letGo);
      gripYaw = this.grip.yaw.step(gripYaw, frame, letGo);
    } else for (const carry of Object.values(this.grip)) carry.clear();
    this.root.position.x += gripX;
    this.root.position.z += gripZ;
    this.root.rotation.y += gripYaw;
    if (jumping) {
      const step = smoothstep(p.prep, 0, 0.23) * (1 - smoothstep(p.jump, 0, 0.62));
      this.root.position.z -= 0.34 * step;
    }
    // In water the GLB origin is at the pelvis. Standing clips start at the soles.
    const diveWeight = p.dip != null ? smoothstep(p.dip,0,.39)*(1-smoothstep(p.dip,.89,1.59)) : jumping ? 1 - smoothstep(p.jump, OPEN, FLOAT) : 0;
    const target = -CAPTAIN.feet / CAPTAIN.scale * (onBoat ? 1 : diveWeight);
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
    const stroke = s && !s.turning && !p.reverse && !reaching;
    // Unwind the extra rotation as the idle clip stands the body up.
    const weight = stroke ? 1 - smoothstep(s.glide ?? 0, 0, GLIDE) : 0;
    const slope = weight * plunge * north * smoothstep(p.cruise ?? 0, 0.1, 0.6);
    // On a steep face the first kick would tip the whole body in one frame.
    let headUp = Math.min(0, climb.gaze * slope), steep = slope * (north > 0 ? 1.08 : climb.body);
    const kicked = Math.abs(weight - (this.weight ?? weight)) > 0.25;
    this.weight = weight;
    if (open) { headUp = this.headUp.step(headUp, frame, kicked); steep = this.pitch.step(steep, frame, kicked); }
    else { this.headUp.clear(); this.pitch.clear(); }
    if (headUp < 0) {
      this.headSample.copy(this.bones.Head.quaternion);
      this.bones.Head.rotateX(headUp);
      this.lookingUp = true;
    }
    // Keep the entry angle through the splash, then steepen the glide
    // as forward speed falls off faster than downward speed.
    const pitch = p.dip != null ? 2.76*smoothstep(p.dip,0,.48)*(1-smoothstep(p.dip,.89,1.59)) :
      surface ? -0.46 * smoothstep(p.strokeTime, 0, 0.28) * (1 - p.stand) :
      jumping ? (p.pitch + 0.44 * smoothstep(p.jump, 0.66, OPEN)) * diveWeight :
      steep;
    this.tilt.rotation.set(pitch, 0, -(p.roll ?? 0));
    if (rail) {
      // Attach to a point below the rolling gunwale by the first contact frame.
      // The clip supplies all forward and upward motion of the pelvis.
      const boat = boatPlace(nearestBuoy(p), t);
      const weight = smoothstep(p.railTime, 0, RETURN.catchTime);
      const x = p.x - boat.x, y = p.railY - RETURN.railHeight;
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
    this.body.draw(p, t, dt, water, plunge);
    if (rail) this.holdGunwale(p, t);
    poseBrace(this, p);
    poseGuard(this, p);
  }
}
