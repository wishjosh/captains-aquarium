// Where the grouper and the captain touch, and how each gives way. The den and
// the chapter 3 chase share these rules. The poses are layers over the swim
// clips and the fish's own swimming: nothing here changes the swimmer's rules.
import { CAPTAIN, rocks, slideRocks, smooth } from "./reef-motion.mjs?v=kid48";
import { paint } from "./palette.mjs?v=kid48";

export const BRACE = Object.freeze({
  // The captain seen from above: helmet and shoulders, and how far a stroke
  // stretches the body ahead of and behind the hips.
  radius: .58, ahead: .95, behind: .6,
  soft: 1.5, // closing speed below which the two only nudge each other
  headOn: .62, // how far off the fish's line, as a share of both widths, still stops it
  stop: .075, wait: .034, // seconds the sea holds still on a hit, and how long after it
  control: .3, // seconds until the stick has its full say again
  pose: .72, // seconds of the braced pose
  shove: [1.5, 3.1], // the captain's speed off a graze and off a full hit
  drag: 6.5, // how quickly the water takes that speed away
});

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Both bodies are a line with a thickness. The fish heads along (sin, cos),
// the swimmer along (sin, -cos), as everywhere else in the dive.
export function fishSpan(place, heading, body) {
  const x = Math.sin(heading), z = Math.cos(heading);
  const back = Math.max(0, body.tail - body.width), front = Math.max(0, body.front - body.width);
  return { ax: place.x - x * back, az: place.z - z * back, bx: place.x + x * front, bz: place.z + z * front, r: body.width };
}
export function captainSpan(p) {
  // Upright when still, stretched out along the heading in a stroke.
  const lie = smooth(((p.cruise ?? 0) - .15) / .45);
  const x = Math.sin(p.heading), z = -Math.cos(p.heading);
  // Against a rock the body is drawn off it by `lean`. The two meet where the eye sees the swimmer.
  const px = p.x + (p.lean?.x ?? 0), pz = p.z + (p.lean?.z ?? 0);
  // On guard the arms are out across the way they face (kid-guard.mjs).
  if (p.guard?.on) {
    const g = p.guard, wx = Math.cos(g.facing) * g.reach, wz = Math.sin(g.facing) * g.reach;
    return { ax: px - wx, az: pz - wz, bx: px + wx, bz: pz + wz, r: g.r };
  }
  return { ax: px - x * BRACE.behind * lie, az: pz - z * BRACE.behind * lie,
    bx: px + x * BRACE.ahead * lie, bz: pz + z * BRACE.ahead * lie, r: BRACE.radius };
}

// The nearest points of two such lines: s runs along the first, t along the second.
function nearest(a, b) {
  const ux = a.bx - a.ax, uz = a.bz - a.az, vx = b.bx - b.ax, vz = b.bz - b.az;
  const wx = a.ax - b.ax, wz = a.az - b.az;
  const uu = ux * ux + uz * uz, vv = vx * vx + vz * vz, uv = ux * vx + uz * vz;
  const uw = ux * wx + uz * wz, vw = vx * wx + vz * wz;
  const span = uu * vv - uv * uv;
  let s = span > 1e-9 ? clamp((uv * vw - vv * uw) / span, 0, 1) : 0;
  let t = vv > 1e-9 ? clamp((uv * s + vw) / vv, 0, 1) : 0;
  s = uu > 1e-9 ? clamp((uv * t - uw) / uu, 0, 1) : 0;
  t = vv > 1e-9 ? clamp((uv * s + vw) / vv, 0, 1) : 0;
  return { s, t, x: b.ax + vx * t - a.ax - ux * s, z: b.az + vz * t - a.az - uz * s };
}

// How the two stand to each other: `gap` is the water between them (negative
// when they overlap), the normal points from the fish to the swimmer, and
// `share` is how far into each other they are as a part of both widths.
export function touch(place, heading, body, p) {
  const fish = fishSpan(place, heading, body), captain = captainSpan(p);
  const near = nearest(fish, captain), reach = fish.r + captain.r;
  let distance = Math.hypot(near.x, near.z), nx, nz;
  if (distance > 1e-6) {
    nx = near.x / distance;
    nz = near.z / distance;
  } else {
    // Dead centre: off to the fish's side.
    nx = Math.cos(heading);
    nz = -Math.sin(heading);
    distance = 0;
  }
  return { gap: distance - reach, share: Math.max(0, 1 - distance / reach), nx, nz, nose: near.s, across: near.t };
}

// Keep the two apart. The swimmer gives way to the heavy fish, round a rock
// if one is behind. Whatever the rock would not let the swimmer yield comes
// back for the fish to take. `most` is how far the swimmer may be moved at once.
export function part(place, heading, body, p, cliffs = rocks, most = Infinity) {
  let left = { x: 0, z: 0 };
  for (let i = 0; i < 3; i++) {
    const meet = touch(place, heading, body, p);
    if (meet.gap >= 0) return left;
    const push = Math.min(-meet.gap + 1e-4, most / 3);
    const x = p.x + meet.nx * push, z = p.z + meet.nz * push;
    p.x = x;
    p.z = z;
    slideRocks(p, CAPTAIN.padding, cliffs);
    left = { x: x - p.x, z: z - p.z };
    if (Math.hypot(left.x, left.z) < 1e-6) left = { x: 0, z: 0 };
  }
  const meet = touch(place, heading, body, p);
  return meet.gap < 0 ? { x: meet.nx * meet.gap, z: meet.nz * meet.gap } : { x: 0, z: 0 };
}

// A fish under way meets the swimmer. Only one on guard stops it: anywhere
// along the open arms it is stopped and glances off to one side, and round a
// hand it scrapes past. A swimmer who is merely in the way is brushed aside.
// `prefer` settles a dead-centre hit. Below the soft speed there is no blow at all.
export function strike(place, heading, speed, body, p, prefer = 1) {
  const meet = touch(place, heading, body, p);
  if (meet.gap > 0) return null;
  const hx = Math.sin(heading), hz = Math.cos(heading);
  const along = meet.nx * hx + meet.nz * hz;
  // Only the nose strikes. A swimmer against its flank is shouldered aside.
  if (meet.nose < .98 || along < .2) return null;
  const closing = (hx * speed - (p.vx || 0)) * meet.nx + (hz * speed - (p.vz || 0)) * meet.nz;
  if (closing < BRACE.soft) return null;
  // How far the swimmer stands off the fish's line, from -1 to 1.
  const off = clamp(meet.nx * hz - meet.nz * hx, -1, 1);
  const guard = p.guard?.on ? p.guard : null;
  const head = !!guard && ((meet.across > .001 && meet.across < .999) || Math.abs(off) <= guard.tip);
  const side = Math.abs(off) > .1 ? -Math.sign(off) : Math.sign(prefer) || 1;
  const power = clamp(closing / 3.9, .35, 1);
  return { kind: head ? "front" : guard ? "graze" : "brush", power, off, side, nx: meet.nx, nz: meet.nz,
    x: place.x + hx * (body.front - .1) + meet.nx * .1, z: place.z + hz * (body.front - .1) + meet.nz * .1 };
}

// The swimmer takes the blow: thrown back along the line of the hit and a
// little to the side the fish did not take, arms out, then steady again.
export function brace(p, hit, heading) {
  const lx = Math.cos(heading), lz = -Math.sin(heading);
  const full = hit.kind === "front";
  const speed = mix(BRACE.shove[0], BRACE.shove[1], full ? hit.power : .3 * hit.power);
  // Brushed past, the swimmer is turned out of the way more than carried along.
  const brushed = hit.kind === "brush", on = brushed ? .3 : 1;
  const aside = -hit.side * (full ? .42 : brushed ? 1 : .2) * speed;
  const vx = hit.nx * speed * on + lx * aside, vz = hit.nz * speed * on + lz * aside;
  // In the swimmer's own frame: where the blow came from.
  const fx = Math.sin(p.heading), fz = -Math.cos(p.heading), length = Math.hypot(vx, vz) || 1;
  p.brace = { age: 0, kind: hit.kind, power: hit.power, vx, vz, ux: vx / length, uz: vz / length,
    back: -(vx * fx + vz * fz) / length, aside: (vx * fz - vz * fx) / length };
  // The stroke under way ends here. The next push of the stick starts a new one.
  p.stroke = null;
  p.vx = p.vz = p.driveX = p.driveZ = 0;
  p.reverse = false;
  p.rearTime = 0;
}

// The share of the stick the swimmer has back.
export const grip = p => p.brace ? smooth((p.brace.age - .06) / (BRACE.control - .06)) : 1;

// Carry the swimmer back through the water, round any rock behind.
export function stepBrace(p, dt, cliffs = rocks) {
  const b = p.brace;
  if (!b) return;
  const travel = (1 - Math.exp(-BRACE.drag * dt)) / BRACE.drag;
  p.x += b.vx * travel;
  p.z += b.vz * travel;
  const decay = Math.exp(-BRACE.drag * dt);
  b.vx *= decay;
  b.vz *= decay;
  slideRocks(p, CAPTAIN.padding, cliffs);
  b.age += dt;
  if (b.age >= BRACE.pose) p.brace = null;
}

// How the braced pose comes and goes: thrown at once, held, then gathered in.
export function braceShape(b) {
  if (!b) return null;
  const hard = b.kind === "front" ? .55 + .45 * b.power : .3 + .25 * b.power;
  const thrown = smooth(b.age / .035) * (1 - smooth((b.age - .26) / (BRACE.pose - .3)));
  // A small counter-lean as the feet find the water again.
  const settle = smooth((b.age - .3) / .16) * (1 - smooth((b.age - .5) / (BRACE.pose - .5)));
  return { thrown: thrown * hard, settle: settle * hard, back: b.back, aside: b.aside };
}

// The fish's side of the blow, as a pose over its swimming: `squash` presses
// the head in, `bow` bends the body (positive towards its left), `roll` tips
// it, `daze` is the slow wobble afterwards.
export function fishBlow(hit, age, daze = .6) {
  if (!hit) return { squash: 0, bow: 0, roll: 0, daze: 0 };
  const full = hit.kind === "front";
  const hard = full ? .6 + .4 * hit.power : .3 + .25 * hit.power;
  // Pressed in at once, so that the held moment shows it, then springing back.
  const press = 1 - smooth((age - .05) / .22);
  const ring = Math.exp(-5.2 * age) * Math.cos(15 * age);
  const dizzy = full ? smooth((age - .28) / .16) * (1 - smooth((age - daze + .18) / .22)) : 0;
  return {
    squash: hard * press,
    bow: hit.side * hard * (1.05 * smooth(age / .05) * ring + .22 * dizzy * Math.sin(8.5 * age)),
    roll: hit.side * hard * (.5 * Math.exp(-4 * age) * Math.sin(11 * age) + .2 * dizzy * Math.sin(6.2 * age + 1)),
    daze: dizzy,
  };
}

// ---- What shows. Everything below only draws: no rule reads it. ----

// Turn `node` by `angle` about an axis given in the frame of `root`.
let spare = null;
export function turnIn(root, node, x, y, z, angle) {
  const Q = node.quaternion.constructor;
  spare ??= { frame: new Q(), back: new Q(), turn: new Q() };
  const { frame, back, turn } = spare, half = angle / 2, k = Math.sin(half) / (Math.hypot(x, y, z) || 1);
  frame.identity();
  for (let o = node.parent; o && o !== root; o = o.parent) frame.premultiply(o.quaternion);
  back.copy(frame).invert();
  turn.set(x * k, y * k, z * k, Math.cos(half)).premultiply(back).multiply(frame);
  node.quaternion.premultiply(turn);
}

// How much of a turn of the head and of a bow of the body each joint of the
// snapper rig takes, from the head (Main1) to the tail (Main6).
const SPINE = [[.62, -.42], [-.36, .3], [-.26, .3], [0, .28], [0, .24], [0, .2]];
// Lay the bend over a fish's own swimming. The swim is sampled first, clean,
// every frame; the bend goes on top and comes off again before the next one.
export function wearBlow(node) {
  if (node.userData.blow) return node.userData.blow;
  const shape = node.userData.blow = { bow: 0, lean: 0, worn: false };
  const bones = [];
  node.traverse(o => { if (o.isBone && /^Main[1-6]$/.test(o.name)) bones.push(o); });
  const swimOn = node.userData.update;
  if (bones.length !== 6 || !swimOn) return shape;
  bones.sort((a, b) => a.name < b.name ? -1 : 1);
  const clean = bones.map(bone => bone.quaternion.clone());
  node.userData.update = (...time) => {
    if (shape.worn) bones.forEach((bone, i) => bone.quaternion.copy(clean[i]));
    swimOn(...time);
    shape.worn = Math.abs(shape.bow) + Math.abs(shape.lean) > .002;
    if (!shape.worn) return;
    bones.forEach((bone, i) => {
      clean[i].copy(bone.quaternion);
      turnIn(node, bone, 0, 1, 0, SPINE[i][0] * shape.lean + SPINE[i][1] * shape.bow);
    });
  };
  return shape;
}

// Draw the fish at `at` with its blow on: the nose stays where it struck
// while the body piles up behind it, bows, tips over and comes back.
export function layBlow(node, base, at, heading, pose, body) {
  const squash = pose.squash ?? 0, pin = .45 * squash * body.front;
  node.position.set(at.x + Math.sin(heading) * pin, at.y, at.z + Math.cos(heading) * pin);
  node.rotation.set(0, heading, pose.roll ?? 0, "XYZ");
  // A spent fish heaves: its flanks swell with each breath.
  const breath = .05 * (pose.pant ?? 0) * Math.sin((pose.clock ?? 0) * 7.5);
  node.scale.set(base.x * (1 + .4 * squash + breath), base.y * (1 + .26 * squash + breath), base.z * (1 - .45 * squash));
  const shape = wearBlow(node);
  shape.bow = pose.bow ?? 0;
  shape.lean = pose.lean ?? 0;
}

// The captain's side: the middle of the body goes with the blow and the head,
// arms and legs are left behind for a moment, arms wide; then a sweep the
// other way as the feet find the water again. Called at the end of the rig's
// draw, over whatever clip was sampled there.
// Joint, the joint at its far end, how far it swings, and for an arm the side it is flung out to.
const LIMBS = [["upperarm_l", "lowerarm_l", 1.15, 1], ["upperarm_r", "lowerarm_r", 1.15, -1],
  ["lowerarm_l", "hand_l", .6, 1], ["lowerarm_r", "hand_r", .6, -1],
  ["thigh_l", "calf_l", .62, 0], ["thigh_r", "calf_r", .62, 0], ["calf_l", "foot_l", .45, 0], ["calf_r", "foot_r", .45, 0]];
const TRUNK = [["spine_02", .1], ["spine_03", .12], ["neck_01", .2]];
// Off again at the start of the next draw, newest first, before anything
// samples a clip or takes off a layer that lies under this one.
export function dropBrace(rig) {
  const worn = rig.braced;
  if (worn) for (let i = worn.length - 1; i >= 0; i--) worn[i].bone.quaternion.copy(worn[i].under);
  rig.braced = null;
}
export function poseBrace(rig, p) {
  const shape = braceShape(p?.brace);
  if (!shape || !rig.bones?.pelvis) return;
  const b = p.brace, V = rig.root.position.constructor, Q = rig.root.quaternion.constructor;
  const tools = rig.braceTools ??= { a: new V(), c: new V(), spin: new Q(), inverse: new Q() };
  const { a, c, spin, inverse } = tools;
  // The blow in the rig's own frame: x to its left, z ahead.
  const dx = b.aside, dz = -b.back, level = Math.hypot(dx, dz) || 1;
  // On guard the blow is taken standing: the stance shows it (kid-guard.mjs).
  const sway = (shape.thrown - .55 * shape.settle) * (1 - (p.guard?.w ?? 0));
  const laid = [];
  const keep = name => {
    const bone = rig.bones[name];
    if (bone) laid.push({ bone, under: bone.quaternion.clone() });
    return bone;
  };
  // The whole body tips back with the blow, the chest and chin a little behind it.
  turnIn(rig.root, rig.tilt, dz, 0, -dx, .5 * sway * level);
  for (const [name, share] of TRUNK) {
    const bone = keep(name);
    if (bone) turnIn(rig.root, bone, dz, 0, -dx, -share * sway * level);
  }
  // The legs are left behind, towards where the blow came from. The arms fly up and out.
  rig.root.updateMatrixWorld(true);
  inverse.copy(rig.root.getWorldQuaternion(spin)).invert();
  for (const [name, end, share, arm] of LIMBS) {
    const bone = keep(name), tip = rig.bones[end];
    if (!bone || !tip) continue;
    bone.updateWorldMatrix(true, false);
    tip.updateWorldMatrix(true, false);
    a.setFromMatrixPosition(tip.matrixWorld).sub(c.setFromMatrixPosition(bone.matrixWorld)).applyQuaternion(inverse).normalize();
    // The axis that carries the limb that way.
    const lag = arm ? .35 : 1, tx = .8 * arm - lag * dx / level, ty = arm ? 1 : 0, tz = -lag * dz / level;
    const x = a.y * tz - a.z * ty, y = a.z * tx - a.x * tz, z = a.x * ty - a.y * tx, size = Math.hypot(x, y, z);
    if (size > .05) turnIn(rig.root, bone, x, y, z, share * sway * Math.min(1, size));
  }
  rig.braced = laid;
  rig.root.updateMatrixWorld(true);
}

// Sand off the floor, bubbles off the blow, and the little ring that turns
// over a dizzy head. One small pool, drawn only while something is in it.
export function createSplash({ T, scene }) {
  const ball = new T.IcosahedronGeometry(1, 1);
  const make = color => {
    const mesh = new T.Mesh(ball, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false }));
    mesh.renderOrder = 3;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const bits = Array.from({ length: 18 }, (_, i) => ({ mesh: make(i < 9 ? paint.brace.sand : i % 2 ? "#ffffff" : paint.brace.splash), sand: i < 9, age: 9, life: 1 }));
  const ring = Array.from({ length: 3 }, () => make(paint.brace.ring));
  let live = false;
  return {
    // `at` is where the two met, `floor` the sea bed under it, (nx, nz) the line of the blow.
    // `feet`: { x, z, floor } of a swimmer who took it standing on the sand, which is raised there.
    burst(at, floor, nx, nz, power, full = true, feet = null) {
      live = true;
      const count = full ? 9 : 4;
      // Sand only where the two met near enough to the bed to raise it.
      const bed = !!feet || at.y - floor < 1.2;
      bits.forEach((bit, i) => {
        const k = bit.sand ? i : i - 9;
        if (k >= count || (bit.sand && !bed)) return;
        const fan = (k % 2 ? 1 : -1) * (.5 + .26 * (k >> 1)), speed = (bit.sand ? 3 : 1.5 + .8 * (k % 3)) * (.55 + .45 * power) * (1 - .12 * (k >> 1));
        // Out to both sides of the line of the blow.
        const x = -nz * Math.sin(fan) + nx * Math.cos(fan) * .35, z = nx * Math.sin(fan) + nz * Math.cos(fan) * .35;
        const from = bit.sand && feet ? feet : at;
        Object.assign(bit, { age: 0, life: bit.sand ? .6 + .05 * k : .6 + .06 * k, x: from.x, y: bit.sand ? (feet?.floor ?? floor) + .12 : at.y + .1 * (k % 3), z: from.z,
          vx: x * speed, vy: bit.sand ? .7 + .16 * k : 1.3 + .4 * (k % 3), vz: z * speed, size: bit.sand ? (.06 + .006 * k) * (.8 + .4 * power) : .04 * (.8 + .4 * power) + .005 * k });
      });
    },
    // `dizzy`: { x, y, z, amount } over the fish's head, or null.
    draw(dt, dizzy = null, clock = 0) {
      ring.forEach((dot, i) => {
        dot.visible = !!dizzy && dizzy.amount > .05;
        if (!dot.visible) return;
        const angle = clock * 7 + i * 2.094;
        dot.position.set(dizzy.x + .34 * Math.cos(angle), dizzy.y + .5 + .05 * Math.sin(angle * 2), dizzy.z + .2 * Math.sin(angle));
        dot.scale.setScalar(.075 * dizzy.amount);
        dot.material.opacity = dizzy.amount;
      });
      if (!live) return;
      live = false;
      for (const bit of bits) {
        bit.age += dt;
        const u = bit.age / bit.life;
        bit.mesh.visible = u < 1;
        if (!bit.mesh.visible) continue;
        live = true;
        const drag = Math.exp(-3.2 * dt);
        bit.x += bit.vx * dt;
        bit.y += bit.vy * dt;
        bit.z += bit.vz * dt;
        bit.vx *= drag;
        bit.vz *= drag;
        if (bit.sand) bit.vy *= drag;
        bit.mesh.position.set(bit.x, bit.y, bit.z);
        bit.mesh.scale.setScalar(bit.size * (bit.sand ? 1 + 1.2 * u : 1 - .3 * u));
        bit.mesh.material.opacity = (bit.sand ? .8 * (1 - u) : .85 * (1 - u * u));
      }
    },
  };
}
