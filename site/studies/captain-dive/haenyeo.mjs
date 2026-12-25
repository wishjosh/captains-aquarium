// The haenyeo of the urchin round: the captain's skeleton in her own body.
// Floating upright she uses the captain's own idle; lying down she starts from the
// frame his forward stroke returns to. The fin kick, the reach, the basket hand and
// the look ahead are posed here, over that.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { CAPTAIN } from "./reef-motion.mjs?v=kid44";
import { netBasket } from "./urchin-view.mjs?v=kid44";
import { carried, Carriage, kick, kickRate, smooth, Spring, SWIM, wrap } from "./haenyeo-motion.mjs?v=kid44";

const { clamp, lerp } = T.MathUtils;
const v = () => new T.Vector3(), q = () => new T.Quaternion();
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const LEGS = ["thigh", "calf", "foot", "ball"];
const model = new URL("../faceted-habitat/runtime/assets/pirate/haenyeo-rigged.glb?v=kid44", import.meta.url).href;

export async function haenyeo(world) {
  const { scene } = world, asset = await new GLTFLoader().loadAsync(model);
  const root = new T.Group(), tilt = new T.Group(), actor = asset.scene, bones = {};
  actor.traverse(node => {
    if (node.isBone) bones[node.name] = node;
    if (node.isSkinnedMesh) node.frustumCulled = false;
  });
  // Every hinge is kept in the frame of the bone's parent at rest: x through the
  // hips, y up the body, z out of the chest. A hinge so turns with what carries it.
  actor.updateMatrixWorld(true);
  const rest = {}, axes = {}, face = {};
  for (const [name, bone] of Object.entries(bones)) {
    rest[name] = bone.quaternion.clone();
    const inverse = bone.parent.getWorldQuaternion(q()).invert();
    axes[name] = { x: X.clone().applyQuaternion(inverse), y: Y.clone().applyQuaternion(inverse), z: Z.clone().applyQuaternion(inverse) };
    face[name] = Z.clone().applyQuaternion(bone.getWorldQuaternion(q()).invert());
  }
  const size = SWIM.size * CAPTAIN.height;
  actor.scale.setScalar(size);
  scene.add(root);
  root.add(tilt);
  tilt.add(actor);

  // The captain's clips play on her bones: the names and the rest pose are his. Her arms
  // are a grown woman's, longer than his, so his clips turn her elbow and wrist but do not place them.
  const mixer = new T.AnimationMixer(actor), clips = world.captain?.clips ?? {};
  const hers = action => {
    const clip = action?.getClip();
    return clip && mixer.clipAction(new T.AnimationClip(clip.name, clip.duration, clip.tracks.filter(track => !/^(lowerarm|hand)_[lr]\.position$/.test(track.name))));
  };
  const float = hers(clips.Swim_Idle_Loop), glide = hers(clips.Swim_Fwd_Short);
  for (const action of [float, glide]) action?.play();
  // Where the body is held: at the hips floating, at the chest lying down.
  const hold = { float: v(), glide: v() };
  // Three writes a bone only when the blended clip value changed. What was posed over
  // the clip is therefore taken off first, or it would pile up on a frame the mixer skips.
  const sampled = Object.values(bones).map(bone => ({ bone, raw: bone.quaternion.clone() }));
  const sample = (lie, time = 0) => {
    for (const { bone, raw } of sampled) bone.quaternion.copy(raw);
    if (float && glide) {
      float.setEffectiveWeight(1 - lie);
      glide.setEffectiveWeight(lie);
      float.time = time % float.getClip().duration;
      glide.time = 0;
      mixer.update(0);
    }
    for (const { bone, raw } of sampled) raw.copy(bone.quaternion);
  };
  actor.scale.setScalar(1);
  sample(0);
  actor.updateMatrixWorld(true);
  bones.pelvis.getWorldPosition(hold.float);
  sample(1);
  actor.updateMatrixWorld(true);
  bones.spine_03.getWorldPosition(hold.glide);
  // How far that frame holds the chest above the hips: the body is then laid level.
  bones.pelvis.getWorldPosition(v());
  const spine = hold.glide.clone().sub(bones.pelvis.getWorldPosition(v())), level0 = Math.atan2(spine.y, spine.z) - .06;
  actor.scale.setScalar(size);

  const basket = netBasket(world);
  const c = {
    lie: new Spring(1.9, 5), speed: new Spring(4, 7), low: new Spring(1.5, 4),
    reach: new Spring(4.5, 10), look: new Spring(4, 9), hx: new Spring(9, 15), hy: new Spring(9, 15), hz: new Spring(9, 15),
    arm: new Spring(4, 9),
  };
  const a = v(), b = v(), d = v(), e = v(), f = v(), g = v(), fwd = v(), right = v(), chest = v(), gaze = v(), swimHand = v(), wrist = v();
  const aim = v(), bent = v(), head = v(), elbows = { l: v(), r: v() }, lifted = v(), easy = v(), ease = v();
  const qa = q(), qb = q(), qc = q(), qd = q(), qu = q(), ql = q(), one = q();
  const carriage = new Carriage();
  let last = null, goal = null, taken = null, carryAge = 9, still = 9, work = 0, phase = 0, shownGaze = null;

  const hinge = (name, axis, angle) => bones[name].quaternion.premultiply(qa.setFromAxisAngle(axes[name][axis], angle));
  // Turn a bone by a rotation given in the world.
  function turn(bone, world) {
    const parent = bone.parent.getWorldQuaternion(qc);
    bone.quaternion.premultiply(qd.copy(parent).invert().multiply(world).multiply(parent));
  }
  const turnUp = (name, angle) => { if (Math.abs(angle) > 1e-5) turn(bones[name], qa.setFromAxisAngle(Y, angle)); };
  // Shoulder, elbow and wrist reach for a place in the world; `elbow` is where the elbow points.
  // With `from`, that is where it points when the arm lies along `from`, and it turns with the
  // arm by the shortest way: no direction the hand takes makes it change side.
  function reach(side, to, elbow, weight, from) {
    if (weight < .004) return;
    const target = aim.copy(to), pole = bent.copy(elbow);
    const upper = bones["upperarm_" + side], lower = bones["lowerarm_" + side], hand = bones["hand_" + side];
    qu.copy(upper.quaternion);
    ql.copy(lower.quaternion);
    // Start from one fixed pose, arm raised ahead, so the answer never depends on the clip.
    upper.quaternion.copy(rest["upperarm_" + side]);
    lower.quaternion.copy(rest["lowerarm_" + side]);
    hinge("upperarm_" + side, "x", -1.75);
    const S = upper.getWorldPosition(a), E = lower.getWorldPosition(b), H = hand.getWorldPosition(d);
    const upperLength = E.distanceTo(S), lowerLength = H.distanceTo(E);
    // With the urchin the right hand crosses under its own shoulder. A place too near the
    // shoulder is moved out, away from a point above it, so the arm swings under and never through.
    if (side === "r") {
      const room = (upperLength + lowerLength) * .66, lift = (upperLength + lowerLength) * .36;
      f.copy(target).sub(S).setY(target.y - S.y - lift);
      const near = f.length();
      if (near < room && near > 1e-4) target.copy(S).addScaledVector(f, room / near).setY(S.y + lift + f.y * room / near);
    }
    const dir = e.copy(target).sub(S), far = dir.length() || 1;
    dir.divideScalar(far);
    const span = clamp(far, Math.abs(upperLength - lowerLength) + .02, (upperLength + lowerLength) * .985);
    const along = (upperLength * upperLength - lowerLength * lowerLength + span * span) / (2 * span);
    const out = Math.sqrt(Math.max(0, upperLength * upperLength - along * along));
    // Where the arm points nearly along the pole the bend keeps the side it had.
    const bend = f, kept = elbows[side];
    if (from) {
      ease.copy(from).normalize();
      bend.copy(pole).addScaledVector(ease, -pole.dot(ease)).normalize().applyQuaternion(qb.setFromUnitVectors(ease, dir));
    } else {
      bend.copy(pole).normalize().addScaledVector(dir, -pole.dot(dir) / pole.length());
      const sure = smooth(bend.length(), .12, .4);
      bend.normalize();
      if (kept.lengthSq()) bend.lerp(kept, 1 - sure).normalize();
      kept.copy(bend);
    }
    g.copy(dir).multiplyScalar(along).addScaledVector(bend, out).normalize();
    turn(upper, qb.setFromUnitVectors(E.sub(S).normalize(), g));
    lower.getWorldPosition(E);
    hand.getWorldPosition(H);
    g.copy(S).addScaledVector(dir, span).sub(E).normalize();
    turn(lower, qb.setFromUnitVectors(H.sub(E).normalize(), g));
    if (weight < .996) {
      upper.quaternion.copy(qu.slerp(upper.quaternion, weight));
      lower.quaternion.copy(ql.slerp(lower.quaternion, weight));
    }
  }
  // Neck, then head, turn the face towards a direction in the world.
  function face_(direction, weight) {
    for (const [name, share, most] of [["neck_01", .4, .5], ["Head", 1, 1.05]]) {
      const bone = bones[name], now = a.copy(face[name]).applyQuaternion(bone.getWorldQuaternion(qb));
      qb.setFromUnitVectors(now, direction);
      const angle = 2 * Math.acos(clamp(qb.w, -1, 1));
      if (angle < 1e-4) continue;
      turn(bone, one.identity().slerp(qb, weight * share * Math.min(1, most / angle)));
    }
  }

  return {
    root, basket, bones,
    draw(p, y, dt, time, count) {
      const moved = last ? Math.hypot(p.x - last.x, p.z - last.z) : 9, cut = moved > 2.5;
      // What the rules did since the last frame.
      if (p.goal !== goal) {
        if (goal?.gone && !cut) {
          taken = goal; carryAge = 0;
          a.set(c.hx.x, c.hy.x, c.hz.x).sub(chest);
          lifted.set(a.dot(right), a.y, a.dot(fwd));
        }
        goal = p.goal;
      }
      const away = goal ? Math.hypot(goal.x - p.x, goal.z - p.z) : Infinity;
      still = p.speed > .1 || p.work !== work || goal && away > .8 ? 0 : still + dt;
      work = p.work;
      carryAge += dt;
      if (cut) {
        for (const spring of Object.values(c)) spring.snap(0);
        c.lie.snap(still > .7 ? 0 : 1);
        carriage.snap(p, y, c.lie.x);
        taken = null; carryAge = 9; shownGaze = null;
        last = { x: p.x, z: p.z };
      }
      last.x = p.x; last.z = p.z;
      const lie = c.lie.step(still > .7 ? 0 : 1, dt), prone = smooth(lie, .15, .9);
      const low = c.low.step(goal && away < 2.6 ? 1 : 0, dt);
      // The captain or an outcrop in her way: the drawn body goes round, the rules' place stays.
      const captain = world.captain?.root.position;
      carriage.step(p, low, prone, y, dt, captain);
      const yaw = carriage.yaw.x, turnRate = carriage.yaw.v, height = carriage.height.x;
      const lead = clamp(wrap(p.heading - yaw), -.9, .9);
      const pace = c.speed.step(clamp(p.speed / 1.7, 0, 1), dt);
      const near = c.look.step(goal && away < SWIM.near ? 1 : 0, dt);
      const reaching = c.reach.step(goal ? 1 - smooth(away, SWIM.slow, 1.75) : 0, dt);
      fwd.set(Math.sin(yaw), 0, -Math.cos(yaw));
      right.set(Math.cos(yaw), 0, Math.sin(yaw));

      const sx = carriage.sx.x, sz = carriage.sz.x;

      // The clip, then the body laid along its way.
      sample(prone, time);
      const bob = .05 * Math.sin(time * 1.9) * (1 - .6 * prone);
      root.position.set(p.x + sx, height + bob, p.z + sz);
      root.rotation.y = Math.PI - yaw;
      const climb = clamp(-carriage.height.v * .2, -.12, .12);
      tilt.rotation.set(prone * (level0 + .07 * reaching + climb) + carriage.tip.x, 0, clamp(.15 * turnRate * (.4 + .6 * pace), -.5, .5) * prone);
      // Lying down, the rules' place is where her right hand works: beside the head, where it shows from above.
      actor.position.copy(hold.float).lerp(hold.glide, prone).multiplyScalar(-size);
      actor.position.x += SWIM.hand[0] * prone;
      actor.position.z += SWIM.hand[1] * prone;

      // Legs: straight behind the hips, then the kick.
      phase += 2 * Math.PI * kickRate(p.speed) * dt;
      const amount = prone * (.36 + .64 * pace) * (1 - .3 * reaching);
      for (const [side, offset] of [["l", 0], ["r", Math.PI]]) {
        for (const part of LEGS) bones[part + "_" + side].quaternion.slerp(rest[part + "_" + side], prone);
        const k = kick(phase + offset, amount);
        hinge("thigh_" + side, "x", k.thigh * prone);
        hinge("calf_" + side, "x", k.knee);
        hinge("foot_" + side, "x", lerp(.45, 1.24, prone) + k.ankle);
        bones["fin_01_" + side].quaternion.copy(rest["fin_01_" + side]);
        bones["fin_02_" + side].quaternion.copy(rest["fin_02_" + side]);
        hinge("fin_01_" + side, "x", k.blade + .1 * (1 - prone) * Math.sin(time * 2.2 + offset));
        hinge("fin_02_" + side, "x", k.tip + .14 * (1 - prone) * Math.sin(time * 2.2 + offset - .7));
      }
      // The hips roll a little with the kick and the chest answers.
      const roll = .085 * amount * Math.sin(phase + .5);
      hinge("pelvis", "y", roll);
      hinge("spine_01", "y", -.75 * roll);
      hinge("spine_02", "z", .05 * amount * Math.sin(phase + 1.4));
      // Curl over what the hand goes down to.
      const curl = prone * (.05 * reaching - .05);
      for (const name of ["spine_01", "spine_02", "spine_03"]) hinge(name, "x", curl);
      // The head and chest turn first towards the next place; the legs come round late.
      // Shoulders and chest take a share of the look at the urchin, and the right shoulder dips to it.
      const toward = (lead * .22 + .1 * near) * prone;
      turnUp("spine_02", -toward);
      turnUp("spine_03", -toward);
      hinge("spine_02", "y", .16 * reaching * prone);
      hinge("spine_03", "y", .1 * reaching * prone);
      const trail = clamp(.12 * turnRate, -.45, .45) * prone;
      turnUp("thigh_l", trail);
      turnUp("thigh_r", trail);

      root.updateMatrixWorld(true);
      chest.setFromMatrixPosition(root.matrixWorld).addScaledVector(right, -SWIM.hand[0] * prone).addScaledVector(fwd, SWIM.hand[1] * prone);
      // Left hand: the basket, held out to the side of the chest.
      a.copy(chest).addScaledVector(right, -lerp(.5, .66, prone)).addScaledVector(fwd, lerp(.3, -.2, prone));
      a.y += lerp(.22, .03, prone) + .02 * Math.sin(time * 2.1);
      // Her elbow points up and back, away from where this hand is held.
      reach("l", a, b.copy(fwd).multiplyScalar(-.8).addScaledVector(right, -.2).setY(.6), 1);
      bones.hand_l.getWorldPosition(wrist);
      basket.set(wrist.x - right.x * .27, wrist.y - .2, wrist.z - right.z * .27, count, time);

      // Right hand: ahead while she swims, down to the urchin, then with it to the basket.
      // Beside the head, with a slow one-armed stroke while she travels.
      const stroke = .5 - .5 * Math.cos(time * 2.5), pull = pace * stroke;
      swimHand.copy(chest).addScaledVector(fwd, .56 - .34 * pull).addScaledVector(right, .52 + .2 * pull);
      swimHand.y += -.04 - .12 * pace * Math.sin(time * 2.5) * stroke;
      if (taken && carryAge < SWIM.carry + .1) {
        // From where the hand was, beside her: the urchin's own place is left behind as she swims on.
        a.copy(chest).addScaledVector(right, lifted.x).addScaledVector(fwd, lifted.z).setY(chest.y + lifted.y);
        b.copy(basket.at).setY(basket.at.y + .3);
        carried(a, b, carryAge, d);
        a.set(d.x, d.y - .32 * Math.sin(Math.PI * Math.min(1, carryAge / SWIM.carry)), d.z);
      } else if (goal) a.copy(swimHand).lerp(b.set(goal.x, goal.y + .36, goal.z), reaching);
      else a.copy(swimHand);
      // With the urchin, and for a moment after, the hand stays below its own shoulder until
      // it is well out to the side: it goes under the chest, not through the shoulder.
      const under = 1 - smooth(carryAge, SWIM.carry + .1, SWIM.carry + .7);
      if (under > 0) {
        bones.upperarm_r.getWorldPosition(e);
        const ceiling = e.y - .26 + .5 * smooth(Math.hypot(a.x - e.x, a.z - e.z), .35, .8);
        a.y = lerp(a.y, Math.min(a.y, ceiling), under);
      }
      if (cut || shownGaze === null) { c.hx.snap(a.x); c.hy.snap(a.y); c.hz.snap(a.z); }
      // The hand is steered where it is, not where it was aimed a frame ago.
      // It goes fast with the urchin and comes back at ease.
      const quick = taken && carryAge < SWIM.carry + .1 ? 9 : lerp(2.6, 7, reaching);
      a.set(c.hx.step(a.x, dt, quick), c.hy.step(a.y, dt, quick), c.hz.step(a.z, dt, quick));
      const busy = carryAge < SWIM.carry + .4 ? 1 : 0;
      // The hand works ahead, below and across to the left. Reaching down and ahead the elbow points
      // out to the right and a little up; the one way the arm cannot follow is up and back, where it never goes.
      easy.copy(fwd).multiplyScalar(.5).addScaledVector(right, -.3).setY(-.7);
      reach("r", a, b.copy(right).multiplyScalar(.8).addScaledVector(fwd, -.2).setY(.35), c.arm.step(Math.max(prone, busy), dt), easy);

      // Eyes: the urchin once it is near, else the way ahead; floating, the captain.
      // A glance, not a stare: the big head only goes half the way down.
      bones.Head.getWorldPosition(head);
      if (goal && near > .01) gaze.set(goal.x, goal.y + .2, goal.z).sub(head).normalize().multiplyScalar(.7).add(fwd).normalize();
      else gaze.copy(fwd).setY(.1).normalize();
      b.copy(fwd).addScaledVector(right, Math.sin(lead) * 1.1).setY(.1).normalize().lerp(gaze, near).normalize();
      if (captain && prone < 1) b.lerp(d.set(captain.x - p.x, .25, captain.z - p.z).normalize(), (1 - prone) * (captain.distanceTo(root.position) < 7 ? .8 : 0)).normalize();
      if (shownGaze === null) shownGaze = b.clone();
      shownGaze.lerp(b, 1 - Math.exp(-9 * dt)).normalize();
      face_(shownGaze, Math.max(prone, captain ? .7 : 0));
      root.updateMatrixWorld(true);
    },
  };
}
