import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { CAPTAIN, rocks, bottom, deltaAngle } from "./reef-motion.mjs?v=kid45";
import { forests, corals, sargassum, zAt, offshore, GROTTO, EAVE, DEN, jambs } from "./reef-sea.mjs?v=kid45";
import { sandPatch } from "./reef-gurnard.mjs?v=kid45";
import { stingraySand } from "./reef-stingray.mjs?v=kid45";

// A layer over the sampled clip. It moves only what is drawn: the simulated
// place, depth, heading and stroke clock are read and never written.
const { clamp, smoothstep } = T.MathUtils;
const rad = Math.PI / 180;

// Every drawn angle first slews at `rate`, then settles through a critically
// damped spring. Together they bound angular speed and acceleration, and the
// closed form gives the same curve at 60 and 30 frames a second.
export const LIMITS = Object.freeze({
  bank: [2.6, 9], gaze: [3.4, 10], nod: [2.2, 9], legs: [2.2, 5], pitch: [1.5, 6],
  lie: [9, 12], lift: [1.2, 5], front: [2.4, 8], side: [3, 9],
  shiftX: [3.2, 12], shiftZ: [3.2, 12], amp: [1.2, 6], sway: [1.5, 5], free: [3.5, 8], stop: [2.6, 7],
  handL: [4.5, 12], handR: [4.5, 12], room: [2.5, 8], going: [2.5, 7],
});
export const BODY = Object.freeze({
  bank: 0.17, bankMax: 34 * rad, // roll into a turn, per rad/s of yaw
  gazeMax: 62 * rad, gazeDrop: 112 * rad, gazeNear: 6.5, gazeKeep: 7.6, dwell: 0.8,
  // The hat hides the face from above, so the back and shoulders carry most of a look.
  share: Object.freeze({ waist: 0.18, back: 0.2, chest: 0.22, neck: 0.15, head: 0.25 }),
  // On the way somewhere the chest keeps to the course and the head does the looking:
  // a body turned to a far fish seems to swim lying on its side.
  goingMax: 50 * rad, trunkMax: 20 * rad, headGoing: 0.12,
  goingCone: 75 * rad, goingDrop: 90 * rad, goingNear: 5, // and fish falling behind are let go
  gazeBack: 1.5, gazeLinger: 1.2, // rad/s back to the way ahead, for this long after a fish is lost
  // Beside a rock the shoulders stay square, or a stroking arm would sweep into it:
  // the back joins a look only with this much water between the swimmer and the rock.
  roomNear: 0.8, roomFar: 2.0,
  braced: 0.45, // share of a look kept while a blow throws the body back
  nodMax: 26 * rad,
  legs: 0.115, legsMax: 26 * rad,
  slopeMax: 34 * rad,
  coral: 0.42, kelp: 0.5, weed: 0.4, rockClear: 0.85, liftMax: 0.9, sand: 0.4,
  fishNear: 5.5, fishFar: 7.5,
  rearUp: 0.5, sideBank: 14 * rad, shiftMax: 1.35, bubble: 0.9, margin: 0.02,
  trunk: 0.6, feet: 0.45, // spheres kept out of rock at the pelvis and at each foot
  sway: 0.11, swayRoll: 5 * rad,
  lieDown: 5, standUp: 2.1, // rad/s; the backward push uses the whole of LIMITS.lie
});

class Channel {
  constructor([rate, stiffness], value = 0) {
    this.rate = rate; this.w = stiffness; this.goal = this.x = value; this.v = 0;
  }
  snap(value) { this.goal = this.x = value; this.v = 0; return value; }
  step(target, dt, rate = this.rate) {
    this.goal += clamp(target - this.goal, -rate * dt, rate * dt);
    const e = Math.exp(-this.w * dt), d = this.x - this.goal, c = (this.v + this.w * d) * dt;
    this.x = this.goal + (d + c) * e;
    this.v = (this.v - this.w * c) * e;
    return this.x;
  }
}

// Scenery the swimmer rises over. Collision rocks keep their own ellipse.
const patch = ([x, d, w, r], lift) => [x, zAt(d), w, r, lift];
const canopies = [...forests.map(f => patch(f, BODY.kelp)), ...corals.map(c => patch(c, BODY.coral)),
  patch(sargassum, BODY.weed)];
// What the helmet must not enter: every collision ellipse, and the wider
// roof slabs drawn over the three caves.
const solids = rocks.map(rock => {
  const [x, z, rx, rz, h] = rock;
  const cave = rock === GROTTO || rock === DEN || rock === EAVE;
  return cave ? [x, z + 0.3, rx * 1.08, rz + 0.3, h, 1.06] : [x, z, rx, rz, h, jambs.includes(rock) ? 1 : 0.94];
});
function sandLane(x, z) {
  const d = offshore(z);
  const lane = Math.abs(x + 12.5 * smoothstep(d, 2, 22));
  return (1 - smoothstep(lane, 2, 4.4)) * smoothstep(d, 15, 19) * (1 - smoothstep(d, 31, 36));
}
// Signed distance to an ellipse and its outward normal, as in `coast`.
function ellipse(px, pz, x, z, a, b, out) {
  const u = (px - x) / a, v = (pz - z) / b, r = Math.hypot(u, v);
  if (r < 1e-6) { out.d = -Math.min(a, b); out.nx = 1; out.nz = 0; return out; }
  const length = Math.hypot(u / a, v / b);
  out.d = (r - 1) * r / length; out.nx = u / a / length; out.nz = v / b / length;
  return out;
}

// The tracking fan is judged from the swimmer's place. When the drawn body
// stands off a rock, the fan is joined to it: the judged sector is drawn whole
// and unmoved, and a thin triangle runs from the body along each straight edge
// it stands outside of, out to the rim. Near the body the fan starts at the
// body; at the rim, where the fish are, it is the judged one. Nothing judged
// is ever left undrawn. `sector` is what makeSector returns.
export function rootFan(sector) {
  const [face, rim] = sector.fan.children, surface = face.geometry;
  const old = surface.attributes.position, arc = old.count - 1, first = old.count;
  // 0 the judged apex, 1..arc the rim, then four spare points for the joins.
  const position = new T.BufferAttribute(new Float32Array((first + 4) * 3), 3);
  position.array.set(old.array);
  surface.setAttribute("position", position);
  surface.setIndex([...surface.index.array, first, first + 1, 0, first + 2, first + 3, 0]);
  rim.geometry.setAttribute("position", position);
  rim.geometry.setIndex([...Array.from({ length: arc }, (_, i) => i + 1), first, first + 1, first + 2, first + 3]);
  let lastX = 0, lastZ = 0, shaped = 0;
  // (x, z): the drawn body from the swimmer, in the world; the fan faces `heading`.
  function root(x, z, heading) {
    const sin = Math.sin(heading), cos = Math.cos(heading);
    let ax = x * cos + z * sin, az = -x * sin + z * cos;
    if (Math.hypot(ax, az) < 1e-4) ax = az = 0;
    // The rim is symmetric about -z: its last point ends the edge at +x, its first the one at -x.
    const px = position.getX(arc), pz = position.getZ(arc);
    if (ax === lastX && az === lastZ && shaped === px + 7 * pz) return;
    lastX = ax; lastZ = az; shaped = px + 7 * pz;
    // Outside an edge, the body gets a triangle to that edge. Inside, none.
    const plus = ax * -pz + az * px > 0, minus = ax * pz + az * px > 0;
    // Rim order: last rim point, [edge end, body], [body, edge end], first rim point.
    // A side without a triangle keeps its two points on the judged apex.
    position.setXYZ(first, plus ? px : 0, 0, plus ? pz : 0);
    position.setXYZ(first + 1, plus ? ax : 0, 0, plus ? az : 0);
    position.setXYZ(first + 2, minus ? ax : 0, 0, minus ? az : 0);
    position.setXYZ(first + 3, minus ? -px : 0, 0, minus ? pz : 0);
    position.needsUpdate = true;
    surface.boundingSphere = rim.geometry.boundingSphere = null;
  }
  return { root };
}

const v = () => new T.Vector3(), q = () => new T.Quaternion();
const UP = new T.Vector3(0, 1, 0);
const LIMBS = ["upperarm", "lowerarm", "hand", "thigh", "calf", "foot"].flatMap(n => [n + "_l", n + "_r"]);

export class KidBody {
  constructor(rig) {
    this.rig = rig;
    this.animals = null; // set by the reef: its fish. While null the layer does nothing
    this.inView = null; // set by the reef: whether a place is on the screen, with a margin in pixels
    this.size = 1; // helmet scale drawn this frame
    this.saved = [];
    this.count = 0;
    this.c = Object.fromEntries(Object.entries(LIMITS).map(([k, l]) => [k, new Channel(l)]));
    // Measured motion of the swimmer, smoothed before anything is drawn from it.
    this.c.yaw = new Channel([40, 14]); this.c.vy = new Channel([30, 7]); this.c.vh = new Channel([30, 5]);
    this.debug = {};
    this.rest = null;
    this.target = null; this.held = 0; this.candidate = null; this.wait = 0; this.lost = 9;
    this.offset = { x: 0, z: 0 }; // how far a rock has pushed the drawn body off the swimmer, in the world
    this.strokes = 0; this.variation = 1;
    this.a = v(); this.b = v(); this.d = v(); this.e = v(); this.f = v(); this.g = v();
    this.look = v(); this.across = v(); this.r = [v(), v(), v(), v(), v(), v(), v(), v()];
    this.m = new T.Matrix4(); this.qf = q(); this.qg = q();
    this.qa = q(); this.qb = q(); this.qc = q(); this.qd = q(); this.qe = q();
    this.arms = { l: Object.assign([q(), q()], { fresh: true }), r: Object.assign([q(), q()], { fresh: true }) };
    this.parts = [{ at: v(), radius: 0 }, { at: v(), radius: BODY.trunk }, { at: v(), radius: BODY.feet }, { at: v(), radius: BODY.feet }];
    this.hit = { d: 0, nx: 0, nz: 0 };
    this.near = { d: 0, nx: 0, nz: 0 };
  }

  // The clip pose the layer started from, for the next sample and its fades.
  restore() {
    // Newest first: a bone turned twice goes back to its first state.
    for (let i = this.count - 1; i >= 0; i--) this.saved[i].bone.quaternion.copy(this.saved[i].q);
    this.count = 0;
  }
  touch(bone) {
    const slot = this.saved[this.count] ??= { bone: null, q: q() };
    slot.bone = bone; slot.q.copy(bone.quaternion);
    this.count++;
  }
  // Rotate a bone by a rotation given in world axes.
  turn(bone, delta) {
    const parent = bone.parent.getWorldQuaternion(this.qc);
    bone.quaternion.premultiply(this.qd.copy(parent).invert().multiply(delta).multiply(parent));
  }
  turnAbout(bone, axis, angle) {
    if (Math.abs(angle) < 1e-5) return;
    this.touch(bone);
    this.turn(bone, this.qa.setFromAxisAngle(axis, angle));
  }

  // Highest scenery under the path just ahead, and how sandy the bed is.
  ground(p, fx, fz, speed) {
    let lift = 0, sand = 1;
    const reach = smoothstep(speed, 0.3, 2.2);
    for (let i = 0; i < 5; i++) {
      const s = (i - 1) * 0.8 * (i > 1 ? reach : 1);
      const x = p.x + fx * s, z = p.z + fz * s;
      for (const [cx, cz, w, r, height] of canopies) {
        const k = Math.hypot((x - cx) / w, (z - cz) / r);
        if (k < 1.25) lift = Math.max(lift, height * (1 - smoothstep(k, 0.8, 1.25)));
      }
      for (const [cx, cz, rx, rz, h] of rocks) {
        if (Math.abs(z - cz) > rz * 1.3 || Math.abs(x - cx) > rx * 1.3) continue;
        // Rocks the simulation slides around are for the hands, not for rising.
        const over = p.y - 0.25 * CAPTAIN.scale - (bottom(cx, cz) + h);
        if (over <= -0.06) continue;
        const k = Math.hypot((x - cx) / rx, (z - cz) / rz);
        lift = Math.max(lift, clamp(BODY.rockClear - 0.25 * CAPTAIN.scale - over, 0, BODY.liftMax) *
          (1 - smoothstep(k, 0.9, 1.3)) * smoothstep(over, -0.06, 0.06));
      }
      if (i < 4) sand = Math.min(sand, Math.max(sandPatch(x, z), stingraySand(x, z), sandLane(x, z)));
    }
    return lift > 0.02 ? lift : -BODY.sand * sand;
  }

  // Nearest rock the simulation is sliding against, relative to the pelvis.
  rockBeside(p) {
    const best = this.near;
    best.d = Infinity; best.top = 0;
    for (const [x, z, rx, rz, h] of rocks) {
      if (Math.abs(p.z - z) > rz + 2.4 || Math.abs(p.x - x) > rx + 2.4) continue;
      // Fade a rock in as its top nears the belly: the rule itself is a hard line.
      const top = bottom(x, z) + h, over = p.y - 0.25 * CAPTAIN.scale - top;
      if (over >= 0.06) continue;
      const e = ellipse(p.x, p.z, x, z, rx, rz, this.hit);
      if (e.d < best.d) {
        best.d = e.d; best.nx = e.nx; best.nz = e.nz; best.top = top; best.x = x; best.z = z; best.rx = rx; best.rz = rz;
        best.solid = 1 - smoothstep(over, -0.06, 0.06);
      }
    }
    return best.d < Infinity ? best : null;
  }

  // Push that keeps a sphere out of every solid, written to `out` (x, z).
  clear(center, radius, out) {
    out.set(0, 0, 0);
    for (const [x, z, rx, rz, h, tall] of solids) {
      const reach = radius + BODY.margin;
      if (Math.abs(center.z - z) > rz + reach || Math.abs(center.x - x) > rx + reach) continue;
      const over = center.y - (bottom(x, z) + h * tall);
      if (over >= reach) continue;
      const r = over > 0 ? Math.sqrt(reach * reach - over * over) : reach;
      const e = ellipse(center.x, center.z, x, z, rx, rz, this.hit);
      if (e.d < r) { out.x += e.nx * (r - e.d); out.z += e.nz * (r - e.d); }
    }
    return out;
  }

  // The largest push any part of the body needs once moved by (dx, dz).
  keepOut(dx, dz, out) {
    out.set(0, 0, 0);
    for (const { at, radius } of this.parts) {
      const push = this.clear(this.f.set(at.x + dx, at.y, at.z + dz), radius, this.d);
      if (Math.abs(push.x) > Math.abs(out.x)) out.x = push.x;
      if (Math.abs(push.z) > Math.abs(out.z)) out.z = push.z;
    }
    return out;
  }

  gaze(p, dt, lead, going) {
    const animals = this.animals;
    let best = null, bestScore = Infinity;
    const near = T.MathUtils.lerp(BODY.gazeNear, BODY.goingNear, going), keep = near + BODY.gazeKeep - BODY.gazeNear;
    const cone = T.MathUtils.lerp(95 * rad, BODY.goingCone, going), drop = T.MathUtils.lerp(BODY.gazeDrop, BODY.goingDrop, going);
    // No one can tell what a look past the edge of the screen is for.
    const seen = (f, margin) => !this.inView || this.inView(f.node.position, margin);
    const valid = (f, reach, cone, margin) => {
      if (!f || f.caught || !f.node?.visible) return Infinity;
      const dx = f.node.position.x - p.x, dz = f.node.position.z - p.z, d = Math.hypot(dx, dz);
      if (d > reach || d < 0.2) return Infinity;
      if (Math.abs(deltaAngle(p.heading, Math.atan2(dx, -dz))) > cone) return Infinity;
      return margin === undefined || seen(f, margin) ? d : Infinity;
    };
    if (valid(p.runner, 12, BODY.gazeDrop) < Infinity) best = p.runner;
    else if (animals) {
      for (const f of animals) {
        const score = valid(f, near, cone, 14);
        if (score < bestScore) { bestScore = score; best = f; }
      }
      // Keep watching the same fish unless another is clearly nearer.
      const kept = valid(this.target, keep, drop, -6);
      if (kept < Infinity && (best === this.target || !best || bestScore > 0.72 * kept)) best = this.target;
    }
    this.held += dt;
    if (best === this.target) this.candidate = null;
    else {
      // A new fish has to stay the best choice for a moment before the head goes.
      if (best !== this.candidate) { this.candidate = best; this.wait = 0; }
      this.wait += dt;
      const lost = !this.target || valid(this.target, keep, drop, -6) === Infinity;
      if (best && best === p.runner || (lost ? this.wait > 0.15 : this.wait > 0.3 && this.held > BODY.dwell)) {
        this.target = best; this.held = 0; this.candidate = null;
      }
    }
    const f = this.target;
    if (!f || valid(f, 12, Math.PI) === Infinity) { this.target = null; return this.look.set(lead, 0, 0); }
    const at = f.node.position, dx = at.x - p.x, dz = at.z - p.z;
    const yaw = deltaAngle(p.heading, Math.atan2(dx, -dz));
    return this.look.set(yaw, Math.atan2(at.y - (p.y + 0.35), Math.hypot(dx, dz)), 1);
  }

  // Orientation of the frame whose x runs along a bone and whose z is the
  // normal of the plane the arm bends in.
  basis(x, z, out) {
    this.m.makeBasis(x, this.g.crossVectors(z, x), z);
    return out.setFromRotationMatrix(this.m);
  }
  // Two bones reach for a world point. The arm is posed from the frame every
  // kick returns to, so the answer does not depend on where the stroke has it.
  reach(side, target, pole, weight) {
    if (weight < 0.01) { this.arms[side].fresh = true; return; }
    const { bones } = this.rig, [S, E, H, dir, bend, want, x, z] = this.r;
    const upper = bones["upperarm_" + side], lower = bones["lowerarm_" + side], hand = bones["hand_" + side];
    this.rest ??= this.capture();
    this.touch(upper); this.touch(lower);
    const clipUpper = this.qb.copy(upper.quaternion), clipLower = this.qe.copy(lower.quaternion);
    upper.quaternion.copy(this.rest[LIMBS.indexOf("upperarm_" + side)]);
    lower.quaternion.copy(this.rest[LIMBS.indexOf("lowerarm_" + side)]);
    hand.getWorldPosition(H); lower.getWorldPosition(E); upper.getWorldPosition(S);
    const a = E.distanceTo(S), b = H.distanceTo(E);
    const far = dir.copy(target).sub(S).length();
    const d = clamp(far, Math.abs(a - b) + 0.02, (a + b) * 0.985);
    dir.divideScalar(far || 1);
    const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
    bend.copy(pole).addScaledVector(dir, -pole.dot(dir));
    if (bend.lengthSq() < 1e-6) bend.set(0, -1, 0).addScaledVector(dir, dir.y);
    bend.normalize();
    // Upper arm: carry the bending plane of the rest pose onto the wanted one.
    x.copy(E).sub(S).normalize();
    const from = this.basis(x, z.crossVectors(x, H.sub(E)).normalize(), this.qa).invert();
    x.copy(dir).multiplyScalar(along).addScaledVector(bend, out).normalize();
    this.turn(upper, this.qf.copy(this.basis(x, z.crossVectors(bend, dir).normalize(), this.qg)).multiply(from));
    // Forearm: open or close the elbow inside that plane.
    lower.getWorldPosition(E); hand.getWorldPosition(H);
    want.copy(S).addScaledVector(dir, d).sub(E).normalize();
    this.turn(lower, this.qa.setFromUnitVectors(H.sub(E).normalize(), want));
    const held = this.arms[side];
    this.blend(upper, clipUpper, held[0], weight, held.fresh);
    this.blend(lower, clipLower, held[1], weight, held.fresh);
    held.fresh = false;
  }
  // Part of the way from the clip's pose to the posed bone. The turn between
  // them is followed from frame to frame, so the path never swaps sides when
  // the two poses pass half a turn apart.
  blend(bone, clip, turn, weight, fresh) {
    const r = this.qa.copy(clip).invert().multiply(bone.quaternion);
    if (fresh ? r.w < 0 : r.dot(turn) < 0) r.set(-r.x, -r.y, -r.z, -r.w);
    turn.copy(r);
    const half = Math.acos(clamp(r.w, -1, 1)), sine = Math.sin(half);
    if (sine < 1e-6) { bone.quaternion.copy(clip); return; }
    const k = Math.sin(half * weight) / sine;
    bone.quaternion.copy(clip).multiply(r.set(r.x * k, r.y * k, r.z * k, Math.cos(half * weight)));
  }

  draw(p, t, dt, water, plunge) {
    const rig = this.rig, { bones, root, tilt } = rig, c = this.c, D = this.debug;
    const s = p.stroke;
    const reaching = p.rope != null || p.buoy && Math.hypot(p.buoy[0] - p.x, p.buoy[1] - p.z) < 2.3;
    // Only the reef hands over its fish. Any other caller of the rig, the far
    // sea of chapter 5 among them, gets the clip's own pose: this layer knows
    // the reef's rocks and bed and no others.
    const free = !!this.animals && !p.deck && p.jump === undefined && p.dip == null && !reaching && p.surface == null &&
      !p.returnStage && !p.shining && water > 0.98;
    // A new dive, a cut or a fixture starts from rest.
    const jumped = this.last && Math.hypot(p.x - this.last.x, p.z - this.last.z) > 2.5;
    if (!dt || !this.last || jumped || !free && c.free.x < 0.002) {
      for (const channel of Object.values(c)) channel.snap(0);
      this.last = { x: p.x, z: p.z, y: p.y, heading: p.heading, t };
      this.target = this.candidate = null; this.lost = 9;
      this.offset.x = this.offset.z = 0;
      this.arms.l.fresh = this.arms.r.fresh = true;
      this.lieFrom = null; this.strokeTime = undefined;
      if (!free || !dt) { D.free = 0; return; }
      if (jumped) c.free.snap(1);
    }
    const last = this.last;
    const W = c.free.step(free ? 1 : 0, dt);
    D.free = W;
    const fx = Math.sin(p.heading), fz = -Math.cos(p.heading);
    const speed = c.vh.step(Math.hypot(p.vx, p.vz), dt);
    const yawRate = c.yaw.step(clamp(deltaAngle(last.heading, p.heading) / dt, -6, 6), dt);
    const vy = c.vy.step(clamp((p.y - last.y) / dt, -3, 3), dt);
    last.x = p.x; last.z = p.z; last.y = p.y; last.heading = p.heading; last.t = t;

    // How far the sampled clip lies down, measured on the pelvis itself.
    const spine = this.a.set(0, 1, 0).applyQuaternion(bones.pelvis.getWorldQuaternion(this.qa))
      .applyQuaternion(tilt.getWorldQuaternion(this.qb).invert());
    const lying = Math.atan2(spine.z, spine.y);
    if (this.lieFrom == null) { c.lie.snap(lying); this.lieFrom = lying; }
    // Lie down briskly, stand up slowly: the body coasts before the legs sink.
    // The backward push and the turn that follows are upright on purpose.
    const shown = c.lie.step(lying, dt, p.reverse || s?.turning ? LIMITS.lie[0] :
      lying < c.lie.goal ? BODY.standUp : BODY.lieDown);
    const prone = smoothstep(shown, 0.5, 1.45);
    const stroking = !!s && !s.turning && !p.reverse;

    // 1. Turning: roll inward with the smoothed yaw, more at speed.
    const pace = 0.3 + 0.7 * clamp(speed / 3.2, 0, 1);
    const bank = c.bank.step(clamp(BODY.bank * yawRate * pace, -BODY.bankMax, BODY.bankMax), dt);
    const legs = c.legs.step(clamp(-BODY.legs * yawRate, -BODY.legsMax, BODY.legsMax) * prone, dt);

    // 2. Terrain: rise before weed, coral and low rock, settle over sand.
    let calm = 1;
    if (this.animals) for (const f of this.animals) {
      if (f.caught || !f.node.visible) continue;
      const d = Math.hypot(f.node.position.x - p.x, f.node.position.z - p.z);
      if (d < BODY.fishFar) calm = Math.min(calm, smoothstep(d, BODY.fishNear, BODY.fishFar));
    }
    const level = 1 - smoothstep(plunge, 0, 0.12);
    const moving = Math.hypot(p.vx, p.vz) > 0.2;
    if (moving) { this.wayX = p.vx; this.wayZ = p.vz; }
    const wl = Math.hypot(this.wayX ?? fx, this.wayZ ?? fz) || 1;
    let wish = this.ground(p, (this.wayX ?? fx) / wl, (this.wayZ ?? fz) / wl, speed) * calm * level;
    // Never through the surface or into the bed.
    wish = clamp(wish, Math.min(0, bottom(p.x, p.z) + 1.3 - p.y), Math.max(0, -0.75 - p.y));
    const lift = c.lift.step(wish, dt) * W;
    // 2b. The body points along the path it is really taking, up or down.
    const climb = vy + 1.4 * c.lift.v * W;
    const slope = c.pitch.step(clamp(Math.atan2(-climb, Math.max(speed, 1.1)), -BODY.slopeMax, BODY.slopeMax) *
      smoothstep(speed, 0.4, 1.4) * level, dt) * prone;

    // 3. Rock: brace when it is straight ahead, fend off when it slides past.
    const rock = this.rockBeside(p);
    let frontWish = 0, sideWish = 0;
    if (rock) {
      const ahead = -(rock.nx * fx + rock.nz * fz), right = -(rock.nx * -fz + rock.nz * fx);
      const pushing = stroking && !s.released ? 1 : 0;
      frontWish = smoothstep(ahead, 0.45, 0.8) * (1 - smoothstep(rock.d, 1.0, 2.0)) * pushing * rock.solid;
      sideWish = Math.sign(right) * smoothstep(Math.abs(right), 0.45, 0.8) * (1 - smoothstep(rock.d, 0.55, 1.2)) *
        (1 - frontWish) * prone * rock.solid * (p.brace ? 0 : 1); // a blow throws the arms wide
    }
    const front = c.front.step(frontWish, dt), side = c.side.step(sideWish, dt);

    // 5. Stopping: arms out and a short rock while the legs come down.
    const kicking = !!s && !(s.glide > 0);
    if (this.wasKicking && !kicking) this.stopAt = t;
    this.wasKicking = kicking;
    const since = this.stopAt == null ? 9 : t - this.stopAt;
    const balance = c.stop.step(!kicking && !p.reverse && since < 0.55 ? 1 : 0, dt);
    const settle = Math.sin(since * 4.6) * balance;
    // Water that moves the kelp also moves a resting swimmer.
    const open = 0.45 + 0.55 * smoothstep(offshore(p.z), 28, 55);
    const still = c.sway.step((1 - 0.75 * clamp(speed / 1.5, 0, 1)) * open, dt);
    const wave = Math.sin(t * 1.2 + p.z + p.x * 0.4), wave2 = Math.sin(t * 1.2 + p.z + p.x * 0.4 - 0.9);

    // 6. Strokes: smaller with a gentle thumb or beside a fish, never two alike.
    if (s && (this.strokeTime === undefined || s.time < this.strokeTime - 0.2)) {
      this.strokes++;
      const n = Math.sin(this.strokes * 12.9898) * 43758.5453;
      this.variation = 0.94 + 0.12 * (n - Math.floor(n));
    }
    this.strokeTime = s ? s.time : undefined;
    const effort = s ? Math.hypot(s.x, s.z) * (0.6 + 0.4 * (p.clearance ?? 1)) : 1;
    // Between kicks the wider pose comes back by itself: no switch at the change of clip.
    const amp = c.amp.step(kicking && !s.turning && !p.reverse ? (0.74 + 0.26 * smoothstep(effort, 0.35, 0.95)) * this.variation - 1 : 0, dt) * W;
    if (Math.abs(amp) > 1e-4) {
      this.rest ??= this.capture();
      for (let i = 0; i < LIMBS.length; i++) {
        const bone = bones[LIMBS[i]];
        this.touch(bone);
        bone.quaternion.copy(this.qa.copy(this.rest[i]).slerp(bone.quaternion, 1 + amp));
      }
    }

    // Whole body.
    const upright = (shown - lying) * W, lean = upright - front * BODY.rearUp * prone * W;
    tilt.rotation.x += lean + slope * W;
    tilt.rotation.z += (bank - side * BODY.sideBank + 0.09 * settle + BODY.swayRoll * still * wave2 * (1 - prone)) * W;
    root.position.y += lift;
    const drift = BODY.sway * still * wave * (1 - prone) * W;
    root.position.x += drift;

    // 4. Eyes first: fish being followed, then a near fish, then the way ahead.
    const goal = s && !s.released ? deltaAngle(p.heading, Math.atan2(s.x, -s.z)) : 0;
    const lead = clamp(0.8 * goal + 0.1 * yawRate, -0.6, 0.6);
    const going = c.going.step(smoothstep(speed, 0.5, 1.6), dt);
    const look = this.gaze(p, dt, lead, going);
    const away = -side * 0.2;
    // Towards a fish at once; back to the way ahead unhurried, eyes lingering where it went.
    this.lost = look.z ? 0 : this.lost + dt;
    const most = T.MathUtils.lerp(BODY.gazeMax, BODY.goingMax, going) * (p.brace ? BODY.braced : 1);
    const gaze = c.gaze.step(clamp(look.x, -most, most), dt,
      this.lost > 0 && this.lost < BODY.gazeLinger ? BODY.gazeBack : LIMITS.gaze[0]) * W;
    const room = c.room.step(rock ? smoothstep(rock.d, BODY.roomNear, BODY.roomFar) : 1, dt);
    const nod = c.nod.step(look.z ? clamp(look.y, -BODY.nodMax, BODY.nodMax) : 0, dt) * W;
    // World yaw is the negative of heading.
    const { waist, back, chest, neck } = BODY.share, head = BODY.share.head + BODY.headGoing * going;
    const trunk = T.MathUtils.lerp(gaze, BODY.trunkMax * Math.tanh(gaze / BODY.trunkMax), going);
    // The clip keeps the face level and the arms where they work whether the
    // body lies or stands, so neither takes the lean the body has borrowed.
    // Rearing up at a rock, half of that brings the head upright over the neck.
    const headUp = upright + 0.5 * (lean - upright);
    if (Math.abs(headUp) > 1e-4) {
      const across = this.across.set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(this.qb));
      this.turnAbout(bones.neck_01, across, -0.4 * headUp);
      this.turnAbout(bones.Head, across, -0.6 * headUp);
      this.turnAbout(bones.upperarm_l, across, -headUp);
      this.turnAbout(bones.upperarm_r, across, -headUp);
    }
    this.turnAbout(bones.spine_01, UP, -trunk * waist * room);
    this.turnAbout(bones.spine_02, UP, -(trunk * back * room + away * W));
    this.turnAbout(bones.spine_03, UP, -trunk * chest * room);
    this.turnAbout(bones.neck_01, UP, -gaze * neck);
    this.turnAbout(bones.Head, UP, -gaze * head);
    if (Math.abs(nod) > 1e-4) {
      // Nod about the line through the ears, wherever the head now faces.
      const ears = this.b.set(1, 0, 0).applyQuaternion(bones.Head.getWorldQuaternion(this.qb));
      ears.y = 0;
      if (ears.lengthSq() > 0.05) this.turnAbout(bones.Head, ears.normalize(), -nod * 0.8);
    }
    // Legs trail to the outside of the turn and come round late.
    if (Math.abs(legs) > 1e-4) {
      this.turnAbout(bones.thigh_l, UP, -legs * W);
      this.turnAbout(bones.thigh_r, UP, -legs * W);
    }
    if (balance > 0.01) {
      // Spread the arms for balance as the kick dies away.
      const axis = this.d.set(fx, 0, fz);
      this.turnAbout(bones.upperarm_l, axis, -0.32 * balance * W);
      this.turnAbout(bones.upperarm_r, axis, 0.32 * balance * W);
    }

    // 3b. Keep the helmet out of the rock: the drawn body yields, not the swimmer.
    // The trunk and the feet stand a little further off than the rules ask,
    // because the rock's faces bulge past the ellipse the rules use.
    const [helmet, hip, left, right] = this.parts;
    rig.equipment.center.getWorldPosition(helmet.at);
    helmet.radius = CAPTAIN.radius * this.size * BODY.bubble;
    bones.pelvis.getWorldPosition(hip.at);
    bones.foot_l.getWorldPosition(left.at); bones.foot_r.getWorldPosition(right.at);
    const now = this.keepOut(0, 0, this.e), soon = this.keepOut(p.vx * 0.1, p.vz * 0.1, this.g);
    let px = Math.abs(soon.x) > Math.abs(now.x) ? soon.x : now.x;
    let pz = Math.abs(soon.z) > Math.abs(now.z) ? soon.z : now.z;
    const length = Math.hypot(px, pz);
    if (length > BODY.shiftMax) { px *= BODY.shiftMax / length; pz *= BODY.shiftMax / length; }
    c.shiftX.step(px, dt); c.shiftZ.step(pz, dt);
    // What the spring has not given yet is taken at once: the helmet meets the
    // rock and stops there, as it would.
    // Only the helmet: a kicking foot must not jog the whole body.
    const short = this.clear(this.f.set(helmet.at.x + c.shiftX.x, helmet.at.y, helmet.at.z + c.shiftZ.x), helmet.radius, this.e);
    if (short.x || short.z) {
      c.shiftX.goal = c.shiftX.x += short.x; c.shiftZ.goal = c.shiftZ.x += short.z;
      const far = Math.hypot(c.shiftX.x, c.shiftZ.x);
      if (far > BODY.shiftMax) { c.shiftX.goal = c.shiftX.x *= BODY.shiftMax / far; c.shiftZ.goal = c.shiftZ.x *= BODY.shiftMax / far; }
    }
    const shiftX = c.shiftX.x * W, shiftZ = c.shiftZ.x * W;
    root.position.x += shiftX;
    root.position.z += shiftZ;
    // Only what the rock pushed: the small sway of a resting body leaves the fan alone.
    this.offset.x = shiftX; this.offset.z = shiftZ;

    // 3c. Hands on the rock.
    // The hands stay with the last rock while the weights fade, even on a
    // frame where the rule no longer counts it.
    const same = rock && this.grip && rock.x === this.grip.x && rock.z === this.grip.z;
    if (rock && (same || !this.grip || Math.max(c.handL.x, c.handR.x) < 0.02)) Object.assign(this.grip ??= {}, rock);
    const held = this.grip;
    const busy = held && rock && rock.x === held.x && rock.z === held.z && (front > 0.02 || Math.abs(side) > 0.02);
    if (!busy) { c.handL.step(0, dt); c.handR.step(0, dt); }
    if (!(busy || c.handL.x > 0.01 || c.handR.x > 0.01)) this.arms.l.fresh = this.arms.r.fresh = true;
    else {
      const rock = held;
      for (const [name, sign] of [["l", -1], ["r", 1]]) {
        const weight = Math.max(front, Math.sign(side) === sign ? Math.abs(side) : 0) * W;
        const hand = sign < 0 ? c.handL : c.handR;
        if (!busy && hand.x < 0.01) { this.arms[name].fresh = true; continue; }
        const shoulder = bones["upperarm_" + name].getWorldPosition(this.b);
        const e = ellipse(shoulder.x, shoulder.z, rock.x, rock.z, rock.rx, rock.rz, this.hit);
        const gap = Math.max(0.05, e.d - 0.02);
        // Bracing spreads the palms across the face; fending reaches a little ahead.
        const brace = front / (front + Math.abs(side) + 1e-6), wide = 0.16 * sign * brace, lead = 0.3 * (1 - brace);
        const target = this.a.set(shoulder.x - e.nx * gap - fz * wide + fx * lead, Math.min(shoulder.y - 0.18, rock.top - 0.12),
          shoulder.z - e.nz * gap + fx * wide + fz * lead);
        const pole = this.g.set(-fz * sign * 0.8 + e.nx * 0.3, -0.5, fx * sign * 0.8 + e.nz * 0.3);
        // The helmet is wider than the arm is long, so a straight arm towards
        // the rock is the whole reach; further off the hand lets go.
        const within = 1 - smoothstep(gap, 1.0, 1.35);
        this.reach(name, target, pole, busy ? hand.step(weight * within, dt) : hand.x);
      }
    }
    // The rig leaves `draw` with fresh world matrices, as it did before this layer:
    // the collar and the helmet read them. Reads above update what they need.
    root.updateMatrixWorld(true);
    D.bank = bank * W; D.gaze = gaze; D.nod = nod; D.legs = legs * W; D.slope = slope * W; D.lift = lift;
    D.upright = upright; D.front = front * W; D.side = side * W; D.shiftX = shiftX; D.shiftZ = shiftZ;
    D.calm = calm; D.balance = balance; D.handL = c.handL.x; D.handR = c.handR.x; D.amp = amp; D.sway = drift; D.lying = lying; D.shown = shown; D.target = this.target?.s ?? null; D.room = room;
  }

  // Shared first frame of both forward strokes: the pose every kick returns to.
  capture() {
    const clip = this.rig.clips.Swim_Fwd_Short.getClip(), { bones } = this.rig;
    const rest = LIMBS.map(name => {
      const track = clip.tracks.find(track => track.name === name + ".quaternion");
      return track ? q().fromArray(track.values, 0) : bones[name].quaternion.clone();
    });
    return rest;
  }
}
