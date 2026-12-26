import test from "node:test";
import assert from "node:assert/strict";
import { Bone, Object3D, Quaternion, Vector3 } from "../site/studies/faceted-habitat/runtime/vendor/three.module.js";

globalThis.location = { search: "?who=kid" };
const site = "../site/studies/captain-dive/";
const m = await import(site + "reef-motion.mjs?v=kid48");
const G = await import(site + "reef-grouper.mjs?v=kid48");
const B = await import(site + "kid-brace.mjs?v=kid48");
const K = await import(site + "kid-guard.mjs?v=kid48");
const { laneAhead, guardWords } = await import(site + "reef-guard.mjs?v=kid48");
const { reefSizes } = await import(site + "reef-size.mjs?v=kid48");
delete globalThis.location;

const { GUARD } = K, body = reefSizes[8], entry = m.duelEntries.find(e => e.s === 8);
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const swimmer = (x, z) => ({ ...m.newSwimmer(), x, z, y: -m.routeDepth(z, x), air: 1 });
const fish = { x: 4, z: -92 };

test("one press takes the stance: it comes in a fifth of a second, faces the fish and holds until the stick is pushed", () => {
  for (const hz of [60, 30]) {
    const p = swimmer(4, -96), dt = 1 / hz;
    assert.equal(K.guarding(p), false);
    assert.equal(K.stepGuard(p, fish, 0, 0, dt), undefined);
    // Pressed with the thumb still resting on the stick: that is not a push.
    K.beginGuard(p, fish, .8, 0);
    assert.ok(K.guarding(p));
    let time = 0, full = null;
    for (; time < 3; time += dt) {
      const heading = K.stepGuard(p, fish, .8 + .2 * Math.sin(time * 9), .1, dt);
      assert.ok(Math.abs(m.deltaAngle(heading, K.facing(p, fish))) < 1e-9);
      if (full == null && p.guard.w >= 1) full = time + dt;
    }
    assert.ok(Math.abs(full - GUARD.set) < dt + 1e-9, hz + " Hz: " + full);
    assert.ok(K.guarding(p) && p.guard.w === 1);
    // It turns with the fish as the fish moves.
    const moved = { x: 7, z: -93 };
    assert.ok(Math.abs(m.deltaAngle(K.stepGuard(p, moved, .8, 0, dt), K.facing(p, moved))) < 1e-9);
    // A real push gives the stick back at once; the arms come down after it.
    assert.equal(K.stepGuard(p, moved, .8, .6, dt), undefined);
    assert.equal(K.guarding(p), false);
    let down = 0;
    while (p.guard) {
      assert.equal(K.stepGuard(p, moved, .8, .6, dt), undefined);
      down += dt;
    }
    assert.ok(Math.abs(down - GUARD.drop) < 2 * dt, hz + " Hz: " + down);
  }
});

test("the stick let go and pushed again lets go of the stance; so does nothing left to guard against, and a blow once it is taken", () => {
  const dt = 1 / 60;
  const held = () => {
    const p = swimmer(4, -96);
    K.beginGuard(p, fish, .8, 0);
    for (let i = 0; i < 30; i++) K.stepGuard(p, fish, .8, 0, dt);
    return p;
  };
  // Thumb up, then down again the same way.
  let p = held();
  for (let i = 0; i < 20; i++) assert.notEqual(K.stepGuard(p, fish, 0, 0, dt), undefined);
  assert.equal(K.stepGuard(p, fish, .8, 0, dt), undefined);
  // The fish gone home: held a moment longer, then let go.
  p = held();
  let time = 0;
  while (K.stepGuard(p, null, 0, 0, dt) !== undefined) time += dt;
  assert.ok(Math.abs(time - GUARD.lost) < 2 * dt, "" + time);
  // Seen again in time, it is not let go.
  p = held();
  for (let i = 0; i < 100; i++) assert.notEqual(K.stepGuard(p, i % 12 < 10 ? null : fish, 0, 0, dt), undefined);
  // A blow: the weight is taken for half a second, facing where it came from, and then the stick is back.
  p = held();
  const before = p.guard.facing;
  B.brace(p, { kind: "front", power: 1, side: 1, off: 0, nx: 0, nz: -1, x: 4, z: -95 }, Math.PI);
  time = 0;
  while (K.stepGuard(p, { x: 9, z: -96 }, 0, 0, dt) !== undefined) {
    assert.equal(p.guard.facing, before);
    time += dt;
  }
  assert.ok(Math.abs(time - GUARD.took) < 2 * dt, "" + time);
  // Taken while still reeling from an earlier blow, it is not dropped by that one.
  p = swimmer(4, -96);
  B.brace(p, { kind: "brush", power: 1, side: 1, off: 0, nx: 0, nz: -1, x: 4, z: -95 }, Math.PI);
  K.beginGuard(p, fish);
  for (let i = 0; i < 90; i++) {
    B.stepBrace(p, dt);
    assert.notEqual(K.stepGuard(p, fish, 0, 0, dt), undefined);
  }
});

test("on guard the body is a bar across the way it faces, as wide as the open arms, whichever way that is", () => {
  for (const turn of [0, .7, Math.PI / 2, 2.4, -1.9]) {
    const p = swimmer(4, -96), to = { x: p.x + Math.sin(turn) * 3, z: p.z - Math.cos(turn) * 3 };
    const plain = B.captainSpan(p);
    assert.ok(Math.hypot(plain.bx - plain.ax, plain.bz - plain.az) < .2);
    K.beginGuard(p, to);
    const span = B.captainSpan(p), wide = Math.hypot(span.bx - span.ax, span.bz - span.az);
    assert.ok(Math.abs(wide - 2 * GUARD.reach) < 1e-9 && span.r === GUARD.radius);
    // Across the line to the fish, and centred on the captain.
    assert.ok(Math.abs((span.bx - span.ax) * (to.x - p.x) + (span.bz - span.az) * (to.z - p.z)) < 1e-9);
    assert.ok(Math.abs((span.ax + span.bx) / 2 - p.x) < 1e-9 && Math.abs((span.az + span.bz) / 2 - p.z) < 1e-9);
    K.endGuard(p);
    assert.deepEqual(B.captainSpan(p), plain);
  }
});

function rig() {
  const root = new Object3D(), tilt = new Object3D(), names = ["pelvis", "spine_02", "spine_03", "neck_01",
    "upperarm_l", "lowerarm_l", "hand_l", "middle_01_l", "upperarm_r", "lowerarm_r", "hand_r", "middle_01_r",
    "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"];
  root.add(tilt);
  const bones = {};
  for (const name of names) (bones[name] = new Bone()).name = name;
  tilt.add(bones.pelvis);
  bones.pelvis.add(bones.spine_02, bones.thigh_l, bones.thigh_r);
  bones.spine_02.add(bones.spine_03);
  bones.spine_03.add(bones.neck_01, bones.upperarm_l, bones.upperarm_r);
  for (const side of ["l", "r"]) {
    const x = side === "l" ? .3 : -.3;
    bones["upperarm_" + side].add(bones["lowerarm_" + side]);
    bones["lowerarm_" + side].add(bones["hand_" + side]);
    bones["hand_" + side].add(bones["middle_01_" + side]);
    bones["thigh_" + side].add(bones["calf_" + side]);
    bones["calf_" + side].add(bones["foot_" + side]);
    // Arms hanging and legs straight down, as in a float.
    bones["upperarm_" + side].position.set(x, .4, 0);
    bones["lowerarm_" + side].position.set(0, -.3, 0);
    bones["hand_" + side].position.set(0, -.3, 0);
    bones["middle_01_" + side].position.set(0, -.1, 0);
    bones["thigh_" + side].position.set(x / 2, -.2, 0);
    bones["calf_" + side].position.set(0, -.4, 0);
    bones["foot_" + side].position.set(0, -.4, 0);
  }
  return { root, tilt, bones };
}
const at = bone => bone.getWorldPosition(new Vector3());

test("the stance shows as one large X: hands and feet far apart to either side, and nothing is left on the bones after", () => {
  const r = rig(), p = swimmer(4, -96);
  r.root.updateMatrixWorld(true);
  const rest = Object.fromEntries(Object.entries(r.bones).map(([name, bone]) => [name, at(bone)]));
  const quiet = Object.values(r.bones).map(bone => bone.quaternion.clone());
  // No stance, nothing touched.
  K.poseGuard(r, p);
  assert.equal(r.guarded ?? null, null);
  K.beginGuard(p, fish);
  const spread = w => {
    p.guard.w = w;
    K.poseGuard(r, p);
    const out = { hands: at(r.bones.hand_l).x - at(r.bones.hand_r).x, feet: at(r.bones.foot_l).x - at(r.bones.foot_r).x,
      handHeight: at(r.bones.hand_l).y - rest.upperarm_l.y, lowest: Math.min(at(r.bones.foot_l).y, at(r.bones.foot_r).y) };
    K.dropGuard(r);
    r.root.position.set(0, 0, 0);
    r.tilt.quaternion.identity();
    r.root.updateMatrixWorld(true);
    return out;
  };
  const none = { hands: rest.hand_l.x - rest.hand_r.x, feet: rest.foot_l.x - rest.foot_r.x }, half = spread(.5), full = spread(1);
  // Arms out and up past the shoulders, three times as wide as they hung; legs wide too, knees bent, not lifted off the ground.
  assert.ok(full.hands > 3 * none.hands && full.hands > 1.6, "hands " + full.hands);
  assert.ok(full.handHeight > .1, "hands up " + full.handHeight);
  assert.ok(full.feet > 3 * none.feet && full.feet > .9, "feet " + full.feet);
  assert.ok(full.lowest < rest.calf_l.y, "feet stay down " + full.lowest);
  // It opens steadily: half way is between.
  assert.ok(half.hands > none.hands + .2 && half.hands < full.hands - .2);
  // Dropped, every bone is as it was, arms their own length again.
  for (const [i, bone] of Object.values(r.bones).entries()) {
    assert.ok(bone.quaternion.angleTo(quiet[i]) < 1e-9, bone.name);
    assert.deepEqual(bone.scale.toArray(), [1, 1, 1]);
  }
  assert.equal(r.guarded, null);
  // Under a blow the arms fold in round it for a moment and the feet stay wide.
  p.guard.w = 1;
  B.brace(p, { kind: "front", power: 1, side: 1, off: 0, nx: 0, nz: -1, x: 4, z: -95 }, Math.PI);
  p.brace.age = .1;
  K.poseGuard(r, p);
  const hit = { hands: at(r.bones.hand_l).x - at(r.bones.hand_r).x, feet: at(r.bones.foot_l).x - at(r.bones.foot_r).x };
  K.dropGuard(r);
  assert.ok(hit.hands < full.hands - .1 && hit.hands > none.hands && hit.feet > .9 * full.feet, hit.hands + " " + hit.feet);
});

// Step the fish as the dive does, with the swimmer the test places.
function run(g, p, hz, until, each = () => {}) {
  for (let i = 0; i < 20 * hz; i++) {
    const event = G.stepGrouper(g, entry, p, 1 / hz);
    each(event);
    if (until(event)) return event;
  }
  assert.fail("never " + until);
}
const offLane = (lane, at) => Math.min(...lane.slice(1).map((b, i) => {
  const a = lane[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(at.x - a.x - dx * t, at.z - a.z - dz * t);
}));

test("the way shown is the way it runs: from the crouch to the den door, at 60 frames and at 30", () => {
  for (const hz of [60, 30]) {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3);
    assert.equal(G.denLane(g, entry, p), null);
    run(g, p, hz, event => event === "notice");
    // Shown while it crouches, before it moves.
    const lane = G.denLane(g, entry, p), shown = g.laneRun;
    assert.ok(lane.length > 8 && G.minded(g) && g.mode === "tell");
    assert.ok(far(lane.at(-1), m.HIDE) < 1.2, "it ends in the den");
    assert.ok(far(lane.at(-2), G.denDoor) < 1, "through the door");
    // Just under its belly, so it lies where the eye sees the fish go.
    for (const point of lane) assert.ok(point.y < g.y + .3 && point.y > g.y - 1.2 && point.y > m.bottom(point.x, point.z) - .2, point.y + " " + g.y);
    // The captain well out of it, the fish runs along what was shown and never off it.
    Object.assign(p, swimmer(2, -90));
    let worst = 0, changed = 0;
    run(g, p, hz, event => event === "missed", () => {
      if (g.mode === "dash") worst = Math.max(worst, offLane(lane, g));
      if (G.minded(g)) {
        G.denLane(g, entry, p);
        changed = Math.max(changed, g.laneRun - shown);
      }
    });
    assert.ok(worst < .12, hz + " Hz: off the shown way by " + worst);
    assert.equal(changed, 0, "one run, one way");
    assert.equal(G.denLane(g, entry, p), null);
  }
});

test("after a block the next way shows at once, to one side of the door, and is the way it then takes", () => {
  for (const hz of [60, 30]) {
    const g = G.newGrouper(entry), p = swimmer(11.4, -93.3);
    run(g, p, hz, event => event === "notice");
    const first = G.denLane(g, entry, p).map(point => ({ ...point })), shown = g.laneRun;
    // Braced on the shown way, a step out from the door.
    const stand = first.at(-5);
    Object.assign(p, swimmer(stand.x, stand.z), { y: g.y });
    K.beginGuard(p, g);
    const hit = run(g, p, hz, event => event?.hit);
    assert.equal(hit.type, "front");
    B.brace(p, hit.hit, g.heading);
    K.endGuard(p);
    // Thrown back and dazed, it has already picked its side: the new way is shown and counted as new.
    assert.equal(g.mode, "stun");
    const next = G.denLane(g, entry, p);
    assert.ok(next && next.length > 6);
    assert.equal(g.laneRun, shown + 1);
    const aside = next.at(-3).x - first.at(-3).x;
    assert.ok(Math.abs(aside) > .5, "it takes a side of the door: " + aside);
    // Where the captain was left is no longer in the way.
    assert.ok(offLane(next, p) > .6, "" + offLane(next, p));
    // And that is the run: the captain stays put unbraced, it goes by on the shown way.
    let worst = 0, brushed = 0;
    const kept = next.map(point => ({ ...point }));
    run(g, p, hz, event => event === "missed" || event === "enter", event => {
      if (g.mode === "dash") worst = Math.max(worst, offLane(kept, g));
      if (event?.type === "front") assert.fail("stopped by one who is not braced");
      if (event?.hit) brushed++;
      if (G.minded(g)) G.denLane(g, entry, p);
    });
    assert.ok(worst < .25, hz + " Hz: off the shown way by " + worst);
    assert.equal(g.laneRun, shown + 1);
  }
});

test("what the light is given starts at the fish: the part behind it is left out", () => {
  const way = Array.from({ length: 9 }, (_, i) => ({ x: i, y: -20, z: 0 }));
  assert.equal(laneAhead(null, { x: 0, z: 0 }), null);
  assert.deepEqual(laneAhead(way, { x: 0, z: 0 }).map(point => point.x), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const cut = laneAhead(way, { x: 4.4, z: .1 });
  assert.ok(cut[0].x >= 4 && cut[0].x <= 4.5 && cut.at(-1).x === 8 && cut.length <= 6, JSON.stringify(cut.map(point => point.x)));
  assert.equal(guardWords.press, "막기");
});
