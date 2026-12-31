// What the captain's body does on land besides walking. He turns on the spot the way a person does: the head first, then the body with small steps. And he
// works at what stands before him: he bends at the hips and the knees with his back straight, his hands go to the thing and stay on it while it moves.
// The legs' clips are those of harbor-captain.mjs; this is laid over them and taken off again before the next frame.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), ease = t => t * t * (3 - 2 * t), vec = () => new T.Vector3();
export const near = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---- Turning on the spot ----
// Radians a second at most when he turns to somebody, and to his work; `keep`: the head alone does the last of it; `head`: how far the head turns;
// `step`: how far round one foot takes him.
export const TURN = Object.freeze({ talk: 3.3, work: 5, keep: .4, head: 1.05, step: .95 });
export const newTurn = () => ({ speed: 0, gaze: 0, phase: 0, steps: 0 });
/** One step of a turn. `walker` as harbor-rules.mjs has it, `to`: the heading of what he looks at, or null. */
export function stepTurn(t, walker, to, dt, { most = TURN.talk, keep = 0 } = {}) {
  let off = to === null ? 0 : near(to - walker.heading);
  // Someone right behind him does not make him waver between the two ways round.
  if (Math.abs(off) > 2.6 && off * t.speed < 0 && Math.abs(t.speed) > .3) off += Math.sign(t.speed) * 2 * Math.PI;
  const rest = off - clamp(off, -keep, keep), want = clamp(rest * 6, -most, most);
  t.speed += (want - t.speed) * (1 - Math.exp(-10 * dt));
  if (Math.abs(rest) < .004 && Math.abs(t.speed) < .05) t.speed = 0;
  let by = t.speed * dt;
  if (rest && by * rest > 0 && Math.abs(by) > Math.abs(rest)) by = rest;
  if (by) walker.heading = walker.fromHeading = near(walker.heading + by);
  t.gaze += (clamp(near(off - by), -TURN.head, TURN.head) * (to === null ? 0 : 1) - t.gaze) * (1 - Math.exp(-7 * dt));
  t.steps += ((Math.abs(t.speed) > .6 ? 1 : 0) - t.steps) * (1 - Math.exp(-11 * dt));
  t.phase = t.steps < .02 ? 0 : t.phase + Math.abs(by) / (2 * TURN.step);
}

// ---- Hands at work ----
// Seconds a hand takes to the thing and back; bent all the way: how far he leans from the hips, and how far these go down and back.
export const WORK = Object.freeze({ to: .24, back: .32, lean: 1.02, down: .36, behind: .2 });
const UP = new T.Vector3(0, 1, 0);

export function landBody(rig) {
  const { bones, body } = rig, forward = vec(), right = vec(), hip = vec(), a = vec(), b = vec(), c = vec(), pole = vec(), way = new T.Quaternion(), own = new T.Quaternion();
  const hands = Object.fromEntries(["l", "r"].map((side, i) => [side, { side, out: i ? 1 : -1, on: 0, goal: vec(), local: vec(), wrist: vec(), slip: null, shoulder: vec(), palm: rig.equipment.palms[i] }]));
  const feet = ["l", "r"].map((side, i) => ({ thigh: bones["thigh_" + side], calf: bones["calf_" + side], foot: bones["foot_" + side], out: i ? 1 : -1, at: vec(), turn: new T.Quaternion() }));
  let low = 0, sinking = 0;
  // Turns a joint so that the next one lies toward `target`.
  function swing(bone, next, target) {
    bone.getWorldPosition(a);
    next.getWorldPosition(b);
    body.touch(bone);
    body.turn(bone, way.setFromUnitVectors(b.sub(a).normalize(), c.copy(target).sub(a).normalize()));
    bone.updateWorldMatrix(false, true);
  }
  // The foot stays where the clip has it, however low the hips are; the knee goes forward and a little out.
  function plant({ thigh, calf, foot, out, at, turn }) {
    const from = thigh.getWorldPosition(vec()), knee = calf.getWorldPosition(vec()), up = knee.distanceTo(from), down = foot.getWorldPosition(vec()).distanceTo(knee);
    const line = at.clone().sub(from), far = clamp(line.length(), Math.abs(up - down) + .01, up + down - .002);
    line.normalize();
    const along = (up * up - down * down + far * far) / (2 * far), high = Math.sqrt(Math.max(0, up * up - along * along));
    pole.copy(forward).addScaledVector(right, .22 * out);
    pole.addScaledVector(line, -pole.dot(line)).normalize();
    swing(thigh, calf, knee.copy(from).addScaledVector(line, along).addScaledVector(pole, high));
    swing(calf, foot, at);
    body.touch(foot);
    foot.quaternion.copy(foot.parent.getWorldQuaternion(own).invert().multiply(turn));
    foot.updateWorldMatrix(false, true);
  }
  // How much too short the arms are for their things when he is bent by `k`.
  function short(k, arm) {
    let most = -1;
    for (const one of Object.values(hands)) {
      if (!one.on) continue;
      a.copy(one.shoulder).sub(hip).applyAxisAngle(right, -WORK.lean * k).add(hip).addScaledVector(forward, -WORK.behind * k);
      a.y -= WORK.down * k;
      most = Math.max(most, a.distanceTo(one.wrist) - arm);
    }
    return most;
  }
  let arm = 0;
  return {
    /** Before the clips are sampled again. */
    clear() { body.restore(); },
    /** Whether his hand is on the thing it was sent to. */
    holds: (side = "r") => hands[side].on >= 1,
    get low() { return low; },
    /** After the clips, with the root where it belongs. `gaze`: the head's turn away from the body. `goals`: { l, r } places in the world for his palms, or null. */
    draw(dt, heading, { gaze = 0, goals = null } = {}) {
      const { root } = rig;
      forward.set(Math.sin(heading), 0, -Math.cos(heading));
      right.set(Math.cos(heading), 0, Math.sin(heading));
      let busy = false;
      for (const one of Object.values(hands)) {
        const goal = goals?.[one.side];
        one.on = clamp(one.on + (goal ? dt / WORK.to : -dt / WORK.back), 0, 1);
        if (!one.on) { one.slip = null; continue; }
        busy = true;
        // What he lets go of stays behind; the hand comes back with him.
        if (goal) { one.goal.copy(goal); one.local.copy(one.goal).sub(root.position); one.local.set(one.local.dot(right), one.local.y, one.local.dot(forward)); }
        else one.goal.copy(root.position).addScaledVector(right, one.local.x).addScaledVector(forward, one.local.z).setY(root.position.y + one.local.y);
      }
      if (Math.abs(gaze) > .004) {
        for (const [name, share] of [["spine_03", .14], ["neck_01", .26], ["Head", .6]]) { body.turnAbout(bones[name], UP, -gaze * share); bones[name].updateWorldMatrix(false, true); }
      }
      if (!busy && low < .002) { low = sinking = 0; return; }
      root.updateMatrixWorld(true);
      if (!arm) arm = bones.upperarm_r.getWorldPosition(a).distanceTo(bones.lowerarm_r.getWorldPosition(b)) + b.distanceTo(bones.hand_r.getWorldPosition(c));
      bones.pelvis.getWorldPosition(hip);
      for (const one of feet) { one.foot.getWorldPosition(one.at); one.foot.getWorldQuaternion(one.turn); }
      for (const one of Object.values(hands)) {
        if (!one.on) continue;
        bones["upperarm_" + one.side].getWorldPosition(one.shoulder);
        one.slip ??= bones["hand_" + one.side].getWorldPosition(vec()).sub(one.palm.getWorldPosition(b));
        one.wrist.copy(one.goal).add(one.slip);
      }
      // No lower than the hand has need of, and up again more slowly than down.
      let want = 0;
      if (busy) { while (want < 1 && short(want, arm * .93) > 0) want += .04; want = Math.min(1, want) * ease(Math.max(hands.l.on, hands.r.on)); }
      const w = want > low ? 13 : 8.5, step = Math.min(dt, .05);
      sinking += ((want - low) * w * w - 2 * w * sinking) * step / (1 + 2 * w * step);
      low = clamp(low + sinking * step, 0, 1);
      if (low > .002) {
        root.position.addScaledVector(forward, -WORK.behind * low).setY(root.position.y - WORK.down * low);
        body.turnAbout(bones.pelvis, right, -WORK.lean * low);
        root.updateMatrixWorld(true);
        for (const one of feet) plant(one);
        // He looks at his hands, not at the ground.
        body.turnAbout(bones.Head, right, .42 * WORK.lean * low);
      }
      for (const one of Object.values(hands)) {
        if (!one.on) continue;
        pole.copy(right).multiplyScalar(.75 * one.out).addScaledVector(forward, -.25).setY(-.8);
        body.reach(one.side, one.wrist, pole, ease(one.on));
        bones["upperarm_" + one.side].updateWorldMatrix(false, true);
        bones["hand_" + one.side].getWorldPosition(one.slip).sub(one.palm.getWorldPosition(b));
      }
      root.updateMatrixWorld(true);
    },
  };
}
