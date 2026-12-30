import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { SAIL_SPEED } from "./reef-buoys.mjs?v=kid64";
import { BOAT, DEEP_BUOY, RETURN, boatPlace, nearestBuoy } from "./reef-motion.mjs?v=kid64";
import { DINGHY } from "./reef-dinghy.mjs?v=kid64";

const { smoothstep, lerp } = T.MathUtils;
const up = T.Object3D.DEFAULT_UP, rollAxis = new T.Vector3(0, 0, 1);
export const FLIGHT = Object.freeze({
  outbound: 1.20, inbound: 1.30, lift: 1.95, bank: 0.12, pitch: 0.10,
  takeoff: 0.30, landing: 0.30, beats: 2, crouch: 0.11, settle: 0.06, turn: 0.32,
  passX: 0.72, passZ: -0.31, deepApproach: -0.22,
  // Both feet rest on one facet beside the mast.
  bench: Object.freeze(DINGHY.perch.map(value => value * BOAT.scale)),
  buoy: Object.freeze([0.063, 0.299822416, -0.226]),
});

const perched = (support, age = Infinity) => ({
  phase: "perch", support, progress: 1, phaseProgress: 1, clip: "Perch_Idle_Loop", age,
});

// Use the same game clock for the path and animation, including across camera cuts.
export function parrotState(p) {
  const out = p.jump != null;
  if (!out && p.surface == null) return perched(p.deck ? "bench" : "buoy");
  const seconds = out ? p.jump : p.surface - RETURN.turn;
  const duration = out ? FLIGHT.outbound : FLIGHT.inbound;
  if (seconds <= 0) return perched(out ? "bench" : "buoy");
  if (seconds >= duration - 1e-9) return perched(out ? "buoy" : "bench", Math.max(0, seconds - duration));
  const { takeoff, landing } = FLIGHT;
  const state = { seconds, route: out ? "outbound" : "inbound", progress: seconds / duration };
  if (seconds < takeoff) {
    return { ...state, phase: "takeoff", phaseProgress: seconds / takeoff, clip: "Takeoff" };
  }
  const approach = duration - landing;
  if (seconds < approach) {
    return { ...state, phase: "flight", phaseProgress: (seconds - takeoff) / (approach - takeoff), clip: "Fly_Loop" };
  }
  return { ...state, phase: "landing", phaseProgress: (seconds - approach) / landing, clip: "Land" };
}

export class Parrot {
  constructor(scene, buoys, asset) {
    this.buoys = buoys;
    this.root = new T.Group();
    this.root.name = "Ernest";
    this.root.add(asset.scene);
    this.mixer = new T.AnimationMixer(asset.scene);
    this.actions = Object.fromEntries(asset.animations.map(clip => [clip.name, this.mixer.clipAction(clip)]));
    scene.add(this.root);
    this.bench = new T.Vector3();
    this.buoy = new T.Vector3();
    this.benchRotation = new T.Quaternion();
    this.buoyRotation = new T.Quaternion();
    this.benchFacing = new T.Quaternion().setFromAxisAngle(up, Math.PI - 0.287);
    // Face normal for the 12 by 8 sphere scaled by 0.9 on Y.
    const slope = 0.9 * Math.tan(3 * Math.PI / 16);
    this.facet = new T.Quaternion().setFromUnitVectors(up,
      new T.Vector3(slope * Math.tan(Math.PI / 12), 1, -slope).normalize());
    this.buoyFacing = new T.Quaternion().setFromAxisAngle(up, 1.68 - 0.287);
    this.flightAngles = new T.Euler(0, 0, 0, "YXZ");
    this.turn = new T.Quaternion();
  }

  animate(s, t) {
    const action = this.actions[s.clip], idle = this.actions.Perch_Idle_Loop;
    if (action !== this.action) {
      this.mixer.stopAllAction();
      if (s.phase === "perch") this.rest = t - (Number.isFinite(s.age) ? s.age : 0);
      this.action = action.play();
    }
    const blend = s.phase === "takeoff" ? smoothstep(s.seconds, 0, 0.09) : 1;
    if (blend < 1) idle.play().setEffectiveWeight(1 - blend);
    else if (action !== idle && idle.isRunning()) idle.stop();
    idle.time = (t - (this.rest ?? 0)) % idle.getClip().duration;
    action.setEffectiveWeight(blend);
    if (action !== idle) {
      const cycles = s.phase === "flight" ? FLIGHT.beats : 1;
      action.time = ((s.phaseProgress * cycles) % 1) * action.getClip().duration;
    }
    this.mixer.update(0);
  }

  // Fly alongside the same hull. Keep the flight clock running on reversals.
  followBoat(route, t) {
    const { age, remaining, origin, target } = route;
    // The seconds the hull still needs, with its slowing into the berth.
    const left = route.eta ?? remaining / SAIL_SPEED;
    // An approach can be cancelled while the bird is already descending.
    if (this.destination && this.destination !== target && this.approaching) {
      this.rejoin = { t, from: this.root.position.clone(), facing: this.root.quaternion.clone() };
    }
    this.destination = target;
    this.approaching = left < 0.48;
    const { takeoff, landing } = FLIGHT;
    const rising = age < takeoff && age < left;
    const down = !rising && left < landing;
    const state = this.state = {
      route: "transfer", seconds: age,
      phase: rising ? "takeoff" : down ? "landing" : "flight",
      clip: rising ? "Takeoff" : down ? "Land" : "Fly_Loop",
      phaseProgress: rising ? age / takeoff : down ? 1 - left / landing :
        (age - takeoff) * 3 / FLIGHT.beats,
    };
    this.animate(state, t);
    const { position, quaternion } = this.root;
    // Vertical clearance above the gunwales. Blend the two ends to the
    // actual rolling floats, not their static centres.
    position.set(route.x - 0.65, 2.1 + 0.12 * Math.sin(age * 6), route.z - 0.6);
    quaternion.setFromAxisAngle(up, route.yaw + Math.PI / 2);
    const home = age < left ? origin : target;
    const u = smoothstep(Math.min(age, left), 0, 0.48);
    if (u < 1) {
      const { float } = this.buoys.find(b => b.home === home);
      float.localToWorld(this.buoy.fromArray(FLIGHT.buoy));
      float.getWorldQuaternion(this.buoyRotation).multiply(this.facet).multiply(this.buoyFacing);
      position.lerp(this.buoy, 1 - u);
      quaternion.slerp(this.buoyRotation, 1 - u);
    }
    if (this.rejoin) {
      const { from, facing, t: start } = this.rejoin;
      const blend = (1 - smoothstep(t - start, 0, 0.32)) * smoothstep(left, 0, 0.32);
      position.lerp(from, blend);
      quaternion.slerp(facing, blend);
      if (!blend) this.rejoin = null;
    }
  }

  draw(p, t, route) {
    if (route?.moving) return this.followBoat(route, t);
    this.destination = this.rejoin = null;
    const state = this.state = parrotState(p);
    this.animate(state, t);
    const home = route?.target ?? nearestBuoy(p);
    const { float } = this.buoys.find(b => b.home === home);
    const { position, quaternion } = this.root;
    const turning = state.age < FLIGHT.turn;
    if (state.support !== "bench" || turning) {
      float.localToWorld(this.buoy.fromArray(FLIGHT.buoy));
      float.getWorldQuaternion(this.buoyRotation).multiply(this.facet).multiply(this.buoyFacing);
    }
    if (state.support !== "buoy" || turning) {
      const boat = boatPlace(home, t);
      this.benchRotation.setFromAxisAngle(rollAxis, boat.roll);
      this.bench.fromArray(FLIGHT.bench).applyQuaternion(this.benchRotation);
      this.bench.x += boat.x;
      this.bench.y += boat.y;
      this.bench.z += boat.z;
      this.benchRotation.multiply(this.benchFacing);
    }
    if (state.support && !turning) {
      position.copy(state.support === "bench" ? this.bench : this.buoy);
      quaternion.copy(state.support === "bench" ? this.benchRotation : this.buoyRotation);
      return;
    }
    const out = state.route === "outbound" || state.support === "buoy";
    const start = out ? this.bench : this.buoy, end = out ? this.buoy : this.bench;
    const duration = out ? FLIGHT.outbound : FLIGHT.inbound;
    const s = state.seconds ?? duration;
    const u = T.MathUtils.clamp((s - FLIGHT.crouch) / (duration - FLIGHT.crouch - FLIGHT.settle), 0, 1);
    // Lift vertically before crossing the flag and settle vertically onto the feet.
    position.lerpVectors(start, end, smoothstep(u, 0.09, 0.91));
    // Pass the mast on the captain's side before folding the wings.
    const deep = !out && home === DEEP_BUOY;
    const x = out ? FLIGHT.passX : 0, z = out ? FLIGHT.passZ : deep ? FLIGHT.deepApproach : 0;
    const begin = out ? 0.30 : 0.53, peak = out ? 0.65 : 0.80;
    const arc = smoothstep(u, begin, peak) * (1 - smoothstep(u, 0.82, 1));
    position.x += x * arc;
    position.z += z * arc;
    position.y += FLIGHT.lift * 4 * u * (1 - u);
    // Face the tangent during flight, then brake and turn to perch on landing.
    const rate = (a, b) => u <= a || u >= b ? 0 : 6 * (u - a) * (b - u) / (b - a) ** 3;
    const bend = rate(begin, peak) / (rate(0.09, 0.91) || 1);
    const yaw = Math.atan2(end.x - start.x + bend * x, end.z - start.z + bend * z);
    this.flightAngles.set(lerp(-FLIGHT.pitch, FLIGHT.pitch, u), yaw,
      FLIGHT.bank * Math.sin(2 * Math.PI * u));
    quaternion.setFromEuler(this.flightAngles);
    quaternion.slerp(out ? this.benchRotation : this.buoyRotation, 1 - smoothstep(u, 0.04, 0.19));
    // Fold in beside the mast and finish the turn around the support normal.
    const twist = out ? 0.36 : yaw - (Math.PI - 0.287);
    this.turn.setFromAxisAngle(up, twist * (1 - smoothstep(state.age ?? 0, 0, FLIGHT.turn)));
    const target = out ? this.buoyRotation : this.benchRotation;
    quaternion.slerp(target.multiply(this.turn), out ? smoothstep(u, 0.78, 0.92) : smoothstep(u, 0.81, 0.98));
  }
}
