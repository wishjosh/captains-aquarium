// Standing in the grouper's way. One press and the captain turns to the fish
// and holds arms and legs wide until the fish runs into them or the stick is
// pushed. It is not a press to time: the place has to be taken first.
// Only a braced captain stops the fish; one who is merely there is brushed past.
import { bottom, smooth } from "./reef-motion.mjs?v=kid47";
import { turnIn } from "./kid-brace.mjs?v=kid47";

export const GUARD = Object.freeze({
  // Seen from above the braced body is a bar across the way it faces: this
  // long to either side of the middle and this thick, out to the open hands.
  reach: .66, radius: .56,
  tip: .4, // how far round the end of it the nose may come and still be stopped
  set: .2, drop: .32, // seconds for the stance to come and to go
  took: .5, // seconds it is kept after a blow, taking the weight
  rest: .2, push: .45, // the stick counts as pushed once it has moved this far from where it rested
  lost: .3, // seconds without anything to guard against before the arms come down
  offer: 10, // how near the fish must be for the button
});

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// The heading that faces `to`. The swimmer heads along (sin, -cos).
export const facing = (p, to) => Math.atan2(to.x - p.x, p.z - to.z);
export const guarding = p => !!p?.guard?.on;

// Take the stance. The stick as it lies now is not a push.
export function beginGuard(p, to, ax = 0, az = 0) {
  p.guard = { on: true, age: 0, w: p.guard?.w ?? 0, sx: ax, sz: az, took: null, lost: 0,
    reach: GUARD.reach, r: GUARD.radius, tip: GUARD.tip, facing: facing(p, to), before: p.brace ?? null };
}
export function endGuard(p) {
  if (p.guard) p.guard.on = false;
}

// One step of the stance. `to` is what is guarded against (or null when there
// is nothing left). Returns the heading to hold while the stick is taken from
// the swimmer, undefined once they have it back.
export function stepGuard(p, to, ax, az, dt) {
  const g = p.guard;
  if (!g) return undefined;
  if (g.on) {
    g.age += dt;
    const size = Math.hypot(ax, az);
    // A stick let go and pushed again, or moved well away from where it lay.
    if (size < GUARD.rest) g.sx = g.sz = 0;
    else if (Math.hypot(ax - g.sx, az - g.sz) > GUARD.push) g.on = false;
    g.lost = to ? 0 : g.lost + dt;
    if (g.lost > GUARD.lost) g.on = false;
    // After a blow the weight is taken, then the arms come down.
    if (p.brace && p.brace !== g.before && g.took == null) g.took = 0;
    if (g.took != null && (g.took += dt) >= GUARD.took) g.on = false;
    // Turned to the fish, and with it as it backs off to run.
    if (to && g.took == null && Math.hypot(to.x - p.x, to.z - p.z) > .4) g.facing = facing(p, to);
  }
  g.w = clamp(g.w + (g.on ? dt / GUARD.set : -dt / GUARD.drop), 0, 1);
  if (!g.on && g.w <= 0) {
    p.guard = null;
    return undefined;
  }
  return g.on ? g.facing : undefined;
}

// ---- What shows. Everything below only draws: no rule reads it. ----

// Where each limb points in the stance, in the frame of the rig: x to its
// left, y up, z ahead. `side` is 1 for a left limb. Seen from above past the
// big helmet it has to be one large X: arms up and out, legs wide with the
// knees bent. A blow (`k`) folds the arms in round it; the feet stay where they are.
const LIMBS = [
  ["upperarm", "lowerarm", (s, k) => [s * .9, .38 - .25 * k, .12 + .5 * k]],
  ["lowerarm", "hand", (s, k) => [s * (.9 - .2 * k), .4 - .25 * k, .12 + .7 * k]],
  ["hand", "middle_01", (s, k) => [s * .9, .42, .1]],
  ["thigh", "calf", (s, k) => [s * .78, -.62, .12 + .12 * k]],
  ["calf", "foot", (s, k) => [s * .56, -.82, -.1 - .1 * k]],
];
// The arms are short beside the helmet: held out, they are drawn a little longer, hands and all.
const STRETCH = .4;
// How far the whole body leans in to the fish, and how much further under a blow.
const LEAN = 0, PRESS = .3;
// With the sand this near under them, the feet are set down on it.
const SOLES = 1.12, STEP = .5;

export function dropGuard(rig) {
  const worn = rig.guarded;
  if (worn) for (let i = worn.length - 1; i >= 0; i--) {
    worn[i].bone.quaternion.copy(worn[i].under);
    if (worn[i].arm) worn[i].bone.scale.setScalar(1);
  }
  rig.guarded = null;
}
export function poseGuard(rig, p) {
  const g = p?.guard;
  if (!g || g.w <= 0 || !rig.bones?.pelvis) return;
  const w = smooth(g.w), V = rig.root.position.constructor, Q = rig.root.quaternion.constructor;
  const tools = rig.guardTools ??= { a: new V(), c: new V(), spin: new Q(), inverse: new Q() };
  const { a, c, spin, inverse } = tools;
  // Under a blow: pressed at once, then pushing back out.
  const age = p.brace?.age, full = p.brace?.kind === "front" ? 1 : .45;
  const press = age == null ? 0 : full * smooth(age / .04) * (1 - smooth((age - .12) / .34));
  const gap = p.y - bottom(p.x, p.z) - SOLES;
  if (gap > 0 && gap < STEP) rig.root.position.y -= w * gap * (1 - smooth((gap - .3) / (STEP - .3)));
  turnIn(rig.root, rig.tilt, 1, 0, 0, w * (LEAN + PRESS * press));
  const laid = [];
  rig.root.updateMatrixWorld(true);
  inverse.copy(rig.root.getWorldQuaternion(spin)).invert();
  for (const [joint, end, aim] of LIMBS) for (const [suffix, side] of [["_l", 1], ["_r", -1]]) {
    const bone = rig.bones[joint + suffix], tip = rig.bones[end + suffix];
    if (!bone || !tip) continue;
    const arm = joint === "upperarm";
    laid.push({ bone, under: bone.quaternion.clone(), arm });
    if (arm) bone.scale.setScalar(1 + STRETCH * w);
    bone.updateWorldMatrix(true, false);
    tip.updateWorldMatrix(true, false);
    a.setFromMatrixPosition(tip.matrixWorld).sub(c.setFromMatrixPosition(bone.matrixWorld)).applyQuaternion(inverse).normalize();
    const [tx, ty, tz] = aim(side, press), length = Math.hypot(tx, ty, tz);
    const x = a.y * tz - a.z * ty, y = a.z * tx - a.x * tz, z = a.x * ty - a.y * tx;
    const sine = Math.hypot(x, y, z) / length, cosine = (a.x * tx + a.y * ty + a.z * tz) / length;
    if (sine > 1e-4) turnIn(rig.root, bone, x, y, z, w * Math.atan2(sine, cosine));
  }
  rig.guarded = laid;
  rig.root.updateMatrixWorld(true);
}
