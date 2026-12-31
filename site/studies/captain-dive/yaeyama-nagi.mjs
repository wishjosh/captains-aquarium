// Nagi, the child of the village: the captain's skeleton in another body (nagi-rigged.glb, made for this game).
// Nagi stands and walks as the captain does (people-stance.mjs) and is posed here with no clip: 'stand', 'wave', 'point' or 'down' (at the
// ground ahead), on the sand or afloat. Where Nagi turns or is moved along on the ground, one foot after the other is lifted and set down.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { clone } from "../faceted-habitat/runtime/vendor/SkeletonUtils.js?v=kid71";
import { CAPTAIN } from "./reef-motion.mjs?v=kid71";
import { createStance } from "./people-stance.mjs?v=kid71";

const { clamp, lerp, smoothstep } = T.MathUtils;
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
// The arms reach a little farther than in the model, so that they are to the height of the shoulders what the captain's are.
const ARM = 1.01, LOOSE = .9;
// Where the upper arm and the forearm of the right arm point when it shows something: [away from the body, up, ahead].
const SIGNS = {
  // The hand waves well out beside the brim of the hat, so that it is seen from above and from behind too.
  wave: [[.98, .06, .06], [.735, .715, .02]],
  point: [[.34, -.10, .93], [.10, .02, 1]],
  down: [[.46, -.48, .75], [.16, -.44, .88]],
};
// Afloat the arms lie out on the water and draw to and fro.
const AFLOAT = [[.84, -.50, .22], [.76, -.24, .60]];
// Steps, in parts of the height: a foot sets out once it is `far` from its place or turned by `turned`, and goes up by `lift`.
// `rise`: how much higher one foot may stand than the other; the steeper the slope, the nearer to each other they are.
const STEP = { rise: .07, far: .052, turned: .42, lift: .040, settle: .3, seconds: .27, quick: .17, sink: .010, leap: .22, spin: 1.2 };
// Walking on ahead the steps are the captain's: `long` is the ground the body goes over one foot, `side` how far that is from the middle. The foot comes down
// on its heel and leaves over its toes (`HEEL`, `TOE`: how far those are from the ankle).
const WALK = { from: .10, full: .34, long: .29, seconds: [.30, .50], side: .080, lift: .044, lead: 1.42, reach: .23, strike: .34, off: .75, kick: 1.05 }, HEEL = -.045, TOE = .1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = t => t * t * (3 - 2 * t);

// `asset` is the loaded GLB. Faces +Z, soles at y 0, as tall as the captain.
export function createNagi(asset) {
  const root = new T.Group(), actor = clone(asset.scene), bones = {}, stance = createStance({ loose: LOOSE, wait: 1.3 });
  root.name = "Nagi";
  root.add(actor);
  actor.traverse(node => { if (node.isBone) bones[node.name] = node; if (node.isMesh) { node.frustumCulled = false; node.castShadow = true; } });
  for (const name of ["lowerarm_l", "hand_l", "lowerarm_r", "hand_r"]) bones[name].position.multiplyScalar(ARM);
  actor.updateMatrixWorld(true);
  // The rest pose in the body's own space: each bone's turn, its parent's, and the way an arm bone runs.
  const rest = {};
  for (const [name, bone] of Object.entries(bones)) rest[name] = { local: bone.quaternion.clone(), up: bone.parent.getWorldQuaternion(new T.Quaternion()), own: bone.getWorldQuaternion(new T.Quaternion()), at: bone.getWorldPosition(new T.Vector3()) };
  const arms = ["l", "r"].map(side => {
    const [upper, lower, hand] = ["upperarm_", "lowerarm_", "hand_"].map(name => rest[name + side].at);
    // `now`: where the arm points when it shows something or lies on the water, `lead`: how far it does that and does not hang.
    return { side, sign: side === "l" ? 1 : -1, bones: ["upperarm_", "lowerarm_", "hand_"].map(name => bones[name + side]), collar: "clavicle_" + side,
      way: [lower.clone().sub(upper).normalize(), hand.clone().sub(lower).normalize()], now: AFLOAT.map(d => new T.Vector3(...d)), lead: 0 };
  });
  const legs = ["l", "r"].map(side => {
    const [thigh, calf, foot] = ["thigh_", "calf_", "foot_"].map(name => rest[name + side].at);
    return { side, sign: side === "l" ? 1 : -1, bones: ["thigh_", "calf_", "foot_"].map(name => bones[name + side]), home: foot.clone(),
      way: [calf.clone().sub(thigh).normalize(), foot.clone().sub(calf).normalize()], bone: [calf.distanceTo(thigh), foot.distanceTo(calf)],
      whole: (calf.distanceTo(thigh) + foot.distanceTo(calf)) * .9985, stand: stance.feet[side],
      // Where it stands and how it is turned; the step it takes (`t` 0..1), from where to where; its place under the body now.
      at: new T.Vector3(), yaw: 0, from: new T.Vector3(), goal: new T.Vector3(), fromYaw: 0, turns: 0, long: 0, t: 1, up: 0, off: 0, to: new T.Vector3(), turn: 0, pitch: 0, left: 0, led: 0, ankle: new T.Vector3(), slope: new T.Quaternion() };
  });
  // The hips give a little: how a move down or to the left in the body's space reads in their parent's.
  const moved = way => bones.pelvis.parent.worldToLocal(rest.pelvis.at.clone().add(way)).sub(bones.pelvis.parent.worldToLocal(rest.pelvis.at.clone()));
  const hips = { at: bones.pelvis.position.clone(), down: moved(new T.Vector3(0, -1, 0)), left: moved(X) };
  const height = CAPTAIN.height;
  actor.scale.setScalar(height);

  const goal = new T.Vector3(), turn = new T.Quaternion(), above = new T.Quaternion(), q = new T.Quaternion(), eased = new T.Quaternion(), shown = new T.Quaternion(), knee = new T.Vector3();
  const hinge = (name, axis, angle) => bones[name].quaternion.premultiply(q.setFromAxisAngle(goal.copy(axis).applyQuaternion(turn.copy(rest[name].up).invert()), angle));
  // Lays a bone so that its rest way `way` points along `to` in the body's space; `share` of it, from how it lies now. `twist` turns it about the upright after that.
  function lay(bone, way, to, share = 1, twist = 0, slope = null) {
    turn.setFromUnitVectors(way, to);
    if (twist) turn.premultiply(q.setFromAxisAngle(Y, twist));
    if (slope) turn.premultiply(slope);
    turn.multiply(rest[bone.name].own);
    eased.copy(bone.parent.getWorldQuaternion(q).premultiply(above).invert()).multiply(turn);
    if (share < 1) bone.quaternion.slerp(eased, share); else bone.quaternion.copy(eased);
    bone.updateMatrixWorld(true);
  }
  let time = 0, wave = 0, point = 0, down = 0, look = 0, pitch = 0, float = 0;

  // ---- The feet on the ground. They stay where they were set down while the body turns or moves over them. ----
  const was = new T.Vector3(), here = new T.Vector3(), pace = new T.Vector3(), ahead = new T.Vector3();
  // `go`: how far Nagi walks on ahead and does not only shift the feet. `even`, `odd`: where in the stride that is, for the arms.
  let wasYaw = 0, stood = false, sink = 0, walking = false, go = 0, even = 0, odd = 0, ground = null, apart = 1;
  const yawOf = () => { const e = root.matrixWorld.elements; return Math.atan2(e[8], e[10]); };
  // Where a foot belongs under the body: apart in a stand, nearer the middle in a walk.
  function home(leg, near = apart) {
    leg.turn = leg.stand.yaw * (1 - go);
    return leg.to.set(lerp(leg.stand.x * near, leg.sign * WALK.side, go), 0, lerp(leg.stand.z * near, 0, go)).multiplyScalar(height).applyMatrix4(root.matrixWorld);
  }
  const high = at => ground(at.x, at.z);
  function spread() {
    apart = ground ? 1 / Math.hypot(1, (high(home(legs[0], 1)) - high(home(legs[1], 1))) / height / STEP.rise) : 1;
  }
  // How high the ground is under a foot, and how it slopes there, in the body's space.
  function plant(leg) {
    leg.at.y = here.y;
    if (!ground) return;
    const { x, z } = leg.at, d = .12, c = Math.cos(wasYaw), s = Math.sin(wasYaw), east = (ground(x - d, z) - ground(x + d, z)) / (2 * d), south = (ground(x, z - d) - ground(x, z + d)) / (2 * d);
    leg.at.y = ground(x, z);
    leg.slope.setFromUnitVectors(Y, goal.set(c * east - s * south, 1, s * east + c * south).normalize());
  }
  function settle() {
    go = 0;
    spread();
    for (const leg of legs) { leg.at.copy(home(leg)); leg.yaw = yawOf() + leg.turn; leg.t = 1; leg.up = leg.off = leg.pitch = 0; plant(leg); }
    sink = 0;
    walking = false;
  }
  function step(dt) {
    root.updateWorldMatrix(true, false);
    here.setFromMatrixPosition(root.matrixWorld);
    const size = height * root.matrixWorld.getMaxScaleOnAxis(), yaw = yawOf(), spun = wrap(yaw - wasYaw);
    const leapt = !stood || Math.hypot(here.x - was.x, here.z - was.z) > STEP.leap * size || Math.abs(spun) > STEP.spin;
    pace.subVectors(here, was).setY(0).divideScalar(Math.max(dt, .001));
    was.copy(here);
    wasYaw = yaw;
    stood = true;
    if (leapt) return settle();
    const speed = pace.length() / size, quick = clamp(speed / .9 + Math.abs(spun) / Math.max(dt, .001) / 9, 0, 1), on = (pace.x * Math.sin(yaw) + pace.z * Math.cos(yaw)) / size;
    // Setting out is gradual; once Nagi stops the feet go straight to where they stand.
    const walks = smoothstep(on, WALK.from, WALK.full);
    go += (walks - go) * (1 - Math.exp(-(walks < go ? 16 : 7) * dt));
    if (go < .001) go = 0;
    const most = 17 * dt;
    spread();
    for (const leg of legs) {
      home(leg);
      let tip = 0;
      if (leg.t < 1) {
        leg.t = Math.min(1, leg.t + dt / leg.long);
        // In a walk the foot is up at once and comes on late, and it comes down ahead of where the body is by then, so that the body goes on over it.
        // Should Nagi stop meanwhile, it goes to where it stands.
        const k = smooth(leg.t ** (1 + .4 * go));
        if (leg.led) {
          const share = leg.led * Math.min(1, 14 * dt);
          leg.goal.lerp(ahead.copy(leg.to).addScaledVector(pace, leg.long * (WALK.lead - leg.t)), share);
          leg.turns += wrap(yaw + leg.turn - leg.fromYaw - leg.turns) * share;
        }
        leg.at.lerpVectors(leg.from, leg.goal, k);
        leg.yaw = leg.fromYaw + leg.turns * k;
        leg.up = lerp(STEP.lift * (1 + .5 * quick), WALK.lift, go) * Math.sin(Math.PI * leg.t ** (1 - .25 * go));
        tip = go * (leg.t < .3 ? lerp(leg.left, WALK.kick, leg.t / .3) : lerp(WALK.kick, -WALK.strike, smoothstep(leg.t, .3, .92)));
      } else {
        leg.up = 0;
        // Over the toes as the body leaves it behind.
        const back = ((here.x - leg.at.x) * Math.sin(yaw) + (here.z - leg.at.z) * Math.cos(yaw)) / size;
        tip = go * WALK.off * smoothstep(back, .045, .16);
      }
      leg.pitch += clamp(tip - leg.pitch, -most, most);
      plant(leg);
      leg.off = leg.t < 1 ? 0 : Math.max(Math.hypot(leg.at.x - leg.to.x, leg.at.z - leg.to.z) / size / STEP.far, Math.abs(wrap(leg.yaw - yaw - leg.turn)) / STEP.turned);
    }
    if (legs.every(leg => leg.t >= 1)) {
      // The one that is further from its place goes first; once under way the other follows it home.
      const next = legs[0].off >= legs[1].off ? legs[0] : legs[1];
      if (next.off > (walking ? STEP.settle : 1)) {
        // It comes down ahead of the body, where that will be by the middle of its stand.
        const long = lerp(lerp(STEP.seconds, STEP.quick, quick), clamp(WALK.long / Math.max(speed, .01), ...WALK.seconds), go);
        Object.assign(next, { t: 0, long, led: go, left: next.pitch, fromYaw: next.yaw, turns: wrap(yaw + next.turn + clamp(spun / Math.max(dt, .001) * long, -.5, .5) - next.yaw) });
        next.from.copy(next.at);
        next.goal.copy(next.to).addScaledVector(pace, long * lerp(1.3, WALK.lead, go));
        walking = true;
      } else walking = false;
    }
    sink += ((walking ? STEP.sink * (1 - .8 * go) : 0) - sink) * (1 - Math.exp(-14 * dt));
    // The stride, as the feet show it: the left one ahead, and the right one in the air.
    const [l, r] = legs.map(leg => ((leg.at.x - here.x) * Math.sin(yaw) + (leg.at.z - here.z) * Math.cos(yaw)) / size), c = clamp((l - r) / WALK.reach, -1, 1), air = +(legs[1].t < 1) - +(legs[0].t < 1);
    even += (c - even) * (1 - Math.exp(-16 * dt));
    odd += (air * Math.sqrt(1 - c * c) - odd) * (1 - Math.exp(-12 * dt));
  }
  // Two bones to where the ankle is, the knee over the toes. The hips come down with the lower foot, and as far as the leg that has farthest to go needs.
  function stand() {
    let low = Math.max(0, ...legs.map(leg => here.y - leg.at.y)) / height * .9;
    bones.pelvis.position.addScaledVector(hips.down, low * (1 - float));
    bones.pelvis.updateMatrixWorld(true);
    low = 0;
    for (const leg of legs) {
      const a = leg.pitch, by = a > 0 ? TOE : HEEL, up = leg.home.y, yaw = wrap(leg.yaw - wasYaw), slid = by + up * Math.sin(a) - by * Math.cos(a);
      goal.set(Math.sin(yaw) * slid, up * Math.cos(a) + by * Math.sin(a), Math.cos(yaw) * slid).applyQuaternion(leg.slope);
      root.worldToLocal(leg.ankle.copy(leg.at)).divideScalar(height).add(goal);
      leg.ankle.y += leg.up;
      actor.worldToLocal(leg.bones[0].getWorldPosition(from));
      low = Math.max(low, from.y - leg.ankle.y - Math.sqrt(Math.max(0, leg.whole ** 2 - (leg.ankle.x - from.x) ** 2 - (leg.ankle.z - from.z) ** 2)));
    }
    bones.pelvis.position.addScaledVector(hips.down, low * (1 - float));
    bones.pelvis.updateMatrixWorld(true);
    for (const leg of legs) {
      const [thigh, calf, foot] = leg.bones, [a, b] = leg.bone, twist = wrap(leg.yaw - wasYaw);
      actor.worldToLocal(thigh.getWorldPosition(from));
      goal.subVectors(leg.ankle, from);
      const far = clamp(goal.length(), .1, (a + b) * .9995);
      goal.normalize();
      const reach = (a * a + far * far - b * b) / (2 * far), out = Math.sqrt(Math.max(0, a * a - reach * reach));
      knee.set(Math.sin(twist) * .8 + leg.sign * .12, 0, 1).addScaledVector(goal, -(knee.x * goal.x + knee.z * goal.z)).normalize();
      bend.copy(goal).multiplyScalar(reach).addScaledVector(knee, out);
      lay(thigh, leg.way[0], lay3.copy(bend).normalize());
      lay(calf, leg.way[1], lay3.copy(goal).multiplyScalar(far).sub(bend).normalize());
      // The sole stays level on the ground; in the air the toes hang a little.
      const hang = -3.2 * leg.up * (1 - go);
      lay(foot, Z, lay3.set(0, hang * Math.cos(leg.pitch) - Math.sin(leg.pitch), Math.cos(leg.pitch)).normalize(), 1, twist, leg.slope);
    }
  }
  const from = new T.Vector3(), bend = new T.Vector3(), lay3 = new T.Vector3();
  // Treading water: knees drawn up a little, one leg after the other, toes hanging.
  function tread() {
    for (const leg of legs) {
      const beat = time * 2.1 + (leg.sign > 0 ? 0 : Math.PI), thigh = .50 + .24 * Math.sin(beat), shin = thigh - .95 - .26 * Math.sin(beat + 1.1);
      lay(leg.bones[0], leg.way[0], lay3.set(leg.sign * .20, -Math.cos(thigh), Math.sin(thigh)).normalize(), float);
      lay(leg.bones[1], leg.way[1], lay3.set(leg.sign * .05, -Math.cos(shin), Math.sin(shin)).normalize(), float);
      lay(leg.bones[2], Z, lay3.set(0, -.86, .5).normalize(), float);
    }
  }
  // Turns a bone from its rest by `by` in the body's space; `other` and `share`: how much of another turn is in it.
  function hang(bone, by, other, share) {
    turn.copy(by);
    if (share > .001) turn.slerp(other, share);
    turn.multiply(rest[bone.name].own);
    bone.quaternion.copy(eased.copy(bone.parent.getWorldQuaternion(q).premultiply(above).invert()).multiply(turn));
    bone.updateMatrixWorld(true);
  }
  function draw() {
    for (const [name, r] of Object.entries(rest)) bones[name].quaternion.copy(r.local);
    const { breath, shift, tilt } = stance.beat(time), land = 1 - float, still = land * (1 - go), yaw = stance.turn * still, swung = even * go;
    bones.pelvis.position.copy(hips.at).addScaledVector(hips.down, land * sink + still * stance.sink).addScaledVector(hips.left, shift * still);
    // Afloat the whole body rocks and rises with the water.
    actor.position.y = float * height * .022 * Math.sin(time * 1.15);
    if (float > 0) {
      hinge("pelvis", X, float * (.09 + .035 * Math.sin(time * .9)));
      hinge("pelvis", Z, float * .05 * Math.sin(time * .74 + 1));
    }
    hinge("pelvis", Z, tilt * still);
    hinge("pelvis", Y, yaw);
    hinge("spine_01", Z, .03 * wave - 1.5 * tilt * still);
    hinge("spine_01", X, .10 * go);
    hinge("spine_02", X, .012 * breath + .03 * point + .10 * down);
    hinge("spine_02", Y, .10 * swung);
    hinge("spine_03", X, .014 * breath + .06 * down + .06 * go);
    // Whichever way the body stands, the face looks ahead.
    hinge("neck_01", Y, look * .35 - .4 * yaw - .05 * swung);
    hinge("Head", Z, .5 * tilt * still - .05 * wave);
    hinge("Head", X, pitch + .012 * breath - .06 * float - .10 * go);
    hinge("Head", Y, look * .65 - .6 * yaw - .05 * swung);
    actor.updateMatrixWorld(true);
    root.getWorldQuaternion(above).invert();
    if (float < 1) stand();
    if (float > .002) tread();
    // Small steps on the spot move the arms a little too.
    for (const arm of arms) {
      const by = stance.arm(arm.side, Math.max(go, .3 * clamp(sink / STEP.sink, 0, 1)), even, odd);
      bones[arm.collar].quaternion.premultiply(q.copy(rest[arm.collar].up).invert().multiply(by.collar).multiply(rest[arm.collar].up));
      bones[arm.collar].updateMatrixWorld(true);
      const [upper, lower, hand] = arm.bones;
      for (const [i, bone, as] of [[0, upper, by.upper], [1, lower, by.lower]]) {
        goal.copy(arm.now[i]);
        if (arm.side === "r" && i) goal.x += wave * .26 * Math.sin(time * 7.2);
        if (float > 0) {
          const k = float * (arm.side === "r" ? 1 - Math.max(wave, point, down) : 1), beat = time * 1.55 + (arm.sign > 0 ? 0 : .5);
          goal.z += k * (i ? .42 : .20) * Math.sin(beat);
          goal.y += k * .10 * Math.cos(beat);
        }
        goal.x *= arm.sign;
        shown.setFromUnitVectors(arm.way[i], goal.normalize());
        hang(bone, as, shown, arm.lead);
      }
      hang(hand, by.hand, shown, arm.lead);
    }
  }
  // state: 'stand' (default), 'wave', 'point' (ahead: turn the root to where Nagi should point), 'down' (at the ground there), or
  // { pose, look, nod, afloat, steps, ground } with the head's turn to its left and its nod down, in radians. `afloat`: held up by the
  // water. `steps`: the feet stay where they stand in the world and step after the body (leave it out on a ground that moves).
  // `ground(x, z)`: how high the ground is there, for feet on a slope; without it they are level with the root.
  root.userData.update = (dt, state = "stand") => {
    const beat = Math.min(dt, .1), s = typeof state === "string" ? { pose: state } : state, pose = SIGNS[s.pose] ? s.pose : "stand";
    const ease = rate => 1 - Math.exp(-rate * beat);
    ground = s.ground ?? null;
    time += beat;
    wave += ((pose === "wave" ? 1 : 0) - wave) * ease(7);
    point += ((pose === "point" ? 1 : 0) - point) * ease(7);
    down += ((pose === "down" ? 1 : 0) - down) * ease(5);
    float = s.afloat && !stood ? 1 : clamp(float + (s.afloat ? 1 : -1) * beat * 2.2, 0, 1);
    look += (clamp(s.look ?? 0, -1.1, 1.1) - look) * ease(5);
    pitch += (clamp(s.nod ?? 0, -.35, .5) - pitch) * ease(5);
    for (const arm of arms) {
      const to = arm.side === "r" && SIGNS[pose] || s.afloat && AFLOAT, rate = ease(pose === "down" ? 5 : 7);
      if (to) arm.now.forEach((d, i) => d.lerp(goal.set(...to[i]), arm.lead < .02 ? 1 : rate));
      arm.lead = float === 1 && !stood ? 1 : arm.lead + ((to ? 1 : 0) - arm.lead) * rate;
    }
    if (s.steps && float < 1) step(beat); else { root.updateWorldMatrix(true, false); here.setFromMatrixPosition(root.matrixWorld); was.copy(here); wasYaw = yawOf(); stood = true; settle(); }
    draw();
  };
  root.userData.height = height;
  root.userData.bones = bones;
  root.userData.dispose = () => actor.traverse(node => { if (node.isMesh) { node.geometry.dispose(); node.material.dispose(); node.skeleton?.dispose(); } });
  draw();
  return root;
}
