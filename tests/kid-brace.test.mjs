import test from "node:test";
import assert from "node:assert/strict";
import { Bone, Group, Object3D, Quaternion } from "../site/studies/faceted-habitat/runtime/vendor/three.module.js";
import {
  BRACE, brace, braceShape, dropBrace, fishBlow, grip, layBlow, part, poseBrace, stepBrace, strike, touch, wearBlow,
} from "../site/studies/captain-dive/kid-brace.mjs?v=kid48";
import { beginGuard } from "../site/studies/captain-dive/kid-guard.mjs?v=kid48";
import { newSwimmer, rocks } from "../site/studies/captain-dive/reef-motion.mjs?v=kid48";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid48";

const body = reefSizes[8];
// Open water on the deep shelf, the fish heading north (-z) at the captain.
const fish = { x: 4, y: -22.3, z: -92 }, north = Math.PI;
const captain = (x, z, more = {}) => ({ ...newSwimmer(), x, z, y: -22.3, ...more });
// The same captain braced against the fish: arms and legs wide (kid-guard.mjs).
const onGuard = (p, to = fish) => (beginGuard(p, to), p);

test("two bodies that touch are told apart, and the swimmer is the one who gives way", () => {
  assert.ok(touch(fish, north, body, captain(4, -96)).gap > 0);
  const p = captain(4.1, -93.3), meet = touch(fish, north, body, p);
  assert.ok(meet.gap < 0 && meet.share > .05 && meet.nz < -.9 && meet.nose > .98);
  const left = part(fish, north, body, p);
  assert.deepEqual(left, { x: 0, z: 0 });
  assert.ok(touch(fish, north, body, p).share < 1e-3);
  // Dead centre still comes apart.
  const on = captain(fish.x, fish.z);
  part(fish, north, body, on);
  assert.ok(touch(fish, north, body, on).share < 1e-3);
});

test("a swimmer with rock behind gives the fish back what they could not yield", () => {
  const [rx, rz, w, r] = rocks.find(rock => rock[4] > 2.5);
  // The fish presses the swimmer straight at the middle of the rock's south face.
  const p = captain(rx, rz + r + .62), place = { x: rx, y: p.y, z: rz + r + 1.3 };
  const left = part(place, north, body, p);
  assert.ok(Math.hypot(left.x, left.z) > .05, "the rock holds the swimmer");
  assert.ok(Math.hypot((p.x - rx) / w, (p.z - rz) / r) >= .99, "and the swimmer stays out of it");
});

test("only a braced captain stops the fish, out to the open hands: one who is merely there is brushed past", () => {
  const front = strike(fish, north, 3.9, body, onGuard(captain(4.1, -93.5)));
  assert.equal(front.kind, "front");
  assert.ok(front.power > .95);
  assert.ok(front.nz < -.9);
  // In the same place without the stance the blow is only a brush.
  const brush = strike(fish, north, 3.9, body, captain(4.1, -93.5));
  assert.equal(brush.kind, "brush");
  assert.ok(brush.power > .9);
  // It goes round on the side away from the swimmer.
  assert.equal(strike(fish, north, 3.9, body, onGuard(captain(4.5, -93.3))).side, -strike(fish, north, 3.9, body, onGuard(captain(3.5, -93.3))).side);
  // No blow for a swimmer at its flank, for a slow fish, or across open water: braced or not.
  for (const stand of [p => p, onGuard]) {
    assert.equal(strike(fish, north, 3.9, body, stand(captain(5.1, -92))), null);
    assert.equal(strike(fish, north, BRACE.soft - .1, body, stand(captain(4.1, -93.5))), null);
    assert.equal(strike(fish, north, 3.9, body, stand(captain(4, -96))), null);
  }
  // Running north past a captain who stands this far off its line: what it meets first, if anything.
  const meets = (aside, braced) => {
    for (let z = -90; z > -97; z -= .02) {
      const place = { ...fish, z }, p = captain(4 + aside, -94);
      const hit = strike(place, north, 3.9, body, braced ? onGuard(p, place) : p);
      if (hit) return hit.kind;
    }
    return null;
  };
  // Braced, anywhere within the arms is a full stop, to either side alike, and beyond the hands it is past.
  for (const aside of [0, .4, .8, 1.2, -.4, -.8, -1.2]) assert.equal(meets(aside, true), "front", "" + aside);
  for (const aside of [1.4, 2, -1.4, -2]) assert.equal(meets(aside, true), null, "" + aside);
  // Unbraced there is no stop anywhere, right on its line least of all.
  for (let aside = -2; aside <= 2; aside += .1) assert.ok([null, "brush"].includes(meets(aside, false)), "" + aside);
  assert.equal(meets(0, false), "brush");
});

test("the thrown captain goes the same distance at 60 and 30 frames, and has the stick back in 0.3 s", () => {
  const run = hz => {
    const p = onGuard(captain(4.1, -93.5, { heading: 0, vx: 1, vz: 2, stroke: { time: .2 } }));
    brace(p, strike(fish, north, 3.9, body, p), north);
    assert.equal(p.stroke, null);
    assert.equal(grip(p), 0);
    const from = { x: p.x, z: p.z };
    let back = null, time = 0;
    while (p.brace) {
      stepBrace(p, 1 / hz);
      time += 1 / hz;
      if (back == null && grip(p) >= 1) back = time;
    }
    return { far: Math.hypot(p.x - from.x, p.z - from.z), north: from.z - p.z, back: back ?? time, time };
  };
  const a = run(60), b = run(30);
  assert.ok(a.far > .3 && a.far < .6 && a.north > .25, "pushed back along the blow: " + a.far);
  assert.ok(Math.abs(a.far - b.far) < .01);
  assert.ok(a.back <= BRACE.control + 1 / 60 && b.back <= BRACE.control + 1 / 30);
  assert.ok(Math.abs(a.time - BRACE.pose) < .02);
  assert.equal(grip(captain(0, 0)), 1);
  // Brushed past, the unbraced captain is turned aside and carried far less.
  const p = captain(4.1, -93.5), from = { x: p.x, z: p.z };
  brace(p, strike(fish, north, 3.9, body, p), north);
  while (p.brace) stepBrace(p, 1 / 60);
  assert.ok(from.z - p.z < .5 * a.north, "carried " + (from.z - p.z));
});

test("a graze shoves less than a full hit and the poses fade out", () => {
  const hit = { kind: "front", power: 1, side: 1, off: 0, nx: 0, nz: -1, x: 0, z: 0 };
  const full = captain(0, 0), light = captain(0, 0);
  brace(full, hit, north);
  brace(light, { ...hit, kind: "graze" }, north);
  assert.ok(Math.hypot(light.brace.vx, light.brace.vz) < .7 * Math.hypot(full.brace.vx, full.brace.vz));
  assert.equal(braceShape(null), null);
  assert.ok(braceShape({ ...full.brace, age: .1 }).thrown > .9);
  assert.ok(braceShape({ ...full.brace, age: .4 }).settle > .5);
  const late = braceShape({ ...full.brace, age: BRACE.pose });
  assert.ok(late.thrown < 1e-6 && late.settle < 1e-6);
  // The fish: pressed in at the moment itself, dizzy only after a full hit, still again in the end.
  assert.ok(fishBlow(hit, 0).squash > .9 && fishBlow(hit, .3).squash < .01);
  assert.ok(fishBlow(hit, .45, .9).daze > .9);
  assert.equal(fishBlow({ ...hit, kind: "graze" }, .45).daze, 0);
  assert.ok(Math.abs(fishBlow(hit, 1.9).bow) < .01);
  assert.deepEqual(fishBlow(null, 1), { squash: 0, bow: 0, roll: 0, daze: 0 });
});

function snapper() {
  const node = new Group(), bones = [];
  let parent = node;
  for (let i = 1; i <= 6; i++) {
    const bone = new Bone();
    bone.name = "Main" + i;
    parent.add(bone);
    bones.push(bone);
    parent = bone;
  }
  // The swim writes only now and then, as a cached mixer does.
  let beats = 0;
  node.userData.update = () => { if (++beats % 3 === 0) bones[3].quaternion.set(0, Math.sin(.05), 0, Math.cos(.05)); };
  return { node, bones };
}

test("the bend lies over the fish's own swimming and leaves nothing behind", () => {
  const { node, bones } = snapper(), base = { x: 1, y: 1, z: 1 };
  layBlow(node, base, { x: 1, y: -3, z: 2 }, .4, { squash: .5, bow: .6, roll: .2 }, body);
  // The nose is held where it struck while the body shortens behind it.
  assert.ok(node.scale.z < .8 && node.scale.x > 1.15);
  assert.ok(node.position.x > 1 && node.position.z > 2 && node.rotation.z === .2);
  for (let i = 0; i < 7; i++) node.userData.update(.016);
  assert.ok(bones[1].quaternion.angleTo(new Quaternion()) > .1);
  assert.ok(bones[5].quaternion.angleTo(new Quaternion()) > .05);
  layBlow(node, base, { x: 1, y: -3, z: 2 }, .4, { squash: 0, bow: 0, roll: 0 }, body);
  for (let i = 0; i < 2; i++) node.userData.update(.016);
  assert.deepEqual(node.scale.toArray(), [1, 1, 1]);
  for (const [i, bone] of bones.entries()) assert.ok(bone.quaternion.angleTo(new Quaternion()) < (i === 3 ? .11 : 1e-9), "Main" + (i + 1));
  assert.equal(wearBlow(node), node.userData.blow);
});

function rig() {
  const root = new Object3D(), tilt = new Object3D(), names = ["pelvis", "spine_02", "spine_03", "neck_01",
    "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"];
  root.add(tilt);
  const bones = {};
  for (const name of names) {
    const bone = bones[name] = new Bone();
    bone.name = name;
  }
  tilt.add(bones.pelvis);
  bones.pelvis.add(bones.spine_02, bones.thigh_l, bones.thigh_r);
  bones.spine_02.add(bones.spine_03);
  bones.spine_03.add(bones.neck_01, bones.upperarm_l, bones.upperarm_r);
  for (const side of ["l", "r"]) {
    const x = side === "l" ? .3 : -.3;
    bones["upperarm_" + side].add(bones["lowerarm_" + side]);
    bones["lowerarm_" + side].add(bones["hand_" + side]);
    bones["thigh_" + side].add(bones["calf_" + side]);
    bones["calf_" + side].add(bones["foot_" + side]);
    bones["upperarm_" + side].position.set(x, .4, 0);
    bones["lowerarm_" + side].position.set(x, 0, 0);
    bones["hand_" + side].position.set(x, 0, 0);
    bones["thigh_" + side].position.set(x / 2, -.2, 0);
    bones["calf_" + side].position.set(0, -.4, 0);
    bones["foot_" + side].position.set(0, -.4, 0);
  }
  const pose = Object.values(bones).map(bone => ({ bone, quaternion: new Quaternion(), rawQuaternion: bone.quaternion.clone() }));
  return { root, tilt, bones, pose, duration: 0, elapsed: 0 };
}

test("the braced pose is laid over the sampled clip and taken off again whatever the clip did next", () => {
  const captainRig = rig(), clean = captainRig.pose.map(j => j.bone.quaternion.clone());
  const p = { brace: { age: .12, kind: "front", power: 1, back: 1, aside: 0 } };
  poseBrace(captainRig, p);
  const arm = captainRig.bones.upperarm_l;
  assert.ok(arm.quaternion.angleTo(new Quaternion()) > .5, "arms flung");
  assert.ok(captainRig.tilt.quaternion.angleTo(new Quaternion()) > .3, "tipped back");
  // The hand goes up and out.
  captainRig.root.updateMatrixWorld(true);
  assert.ok(captainRig.bones.hand_l.getWorldPosition(arm.position.clone()).y > .5);
  // The next draw takes it off before it samples, and lays it on afresh.
  const thrown = arm.quaternion.clone();
  for (let frame = 0; frame < 3; frame++) {
    dropBrace(captainRig);
    captainRig.tilt.quaternion.identity();
    for (const [i, j] of captainRig.pose.entries()) assert.ok(j.bone.quaternion.angleTo(clean[i]) < 1e-6, j.bone.name);
    poseBrace(captainRig, p);
    assert.ok(arm.quaternion.angleTo(thrown) < 1e-6, "does not build up");
  }
  dropBrace(captainRig);
  captainRig.tilt.quaternion.identity();
  assert.equal(captainRig.braced, null);
  // With no blow it touches nothing at all.
  poseBrace(captainRig, {});
  assert.equal(captainRig.braced, null);
});

test("a swimmer drawn off a rock is met where they are seen", () => {
  const body = { front: 1, tail: 1, width: .4 }, p = { x: 0, z: 0, heading: 0, cruise: 0 };
  const fish = z => ({ x: 0, z });
  // The fish comes up from the south, heading north. The rock has pushed the drawn body 1.2 towards it.
  const plain = touch(fish(3), Math.PI, body, p).gap, leaning = touch(fish(3), Math.PI, body, { ...p, lean: { x: 0, z: 1.2 } }).gap;
  assert.ok(Math.abs(plain - leaning - 1.2) < 1e-9, plain + " " + leaning);
  assert.equal(strike(fish(2.5), Math.PI, 3.9, body, p), null);
  assert.equal(strike(fish(2.5), Math.PI, 3.9, body, { ...p, lean: { x: 0, z: 1.2 } })?.kind, "brush");
  assert.equal(strike(fish(2.5), Math.PI, 3.9, body, onGuard({ ...p, lean: { x: 0, z: 1.2 } }, fish(2.5)))?.kind, "front");
  // No rock, no difference.
  assert.equal(touch(fish(3), Math.PI, body, { ...p, lean: { x: 0, z: 0 } }).gap, plain);
});
