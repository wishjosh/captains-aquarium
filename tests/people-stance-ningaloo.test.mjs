import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };
const { makeJoey, makeRanger, makeVolunteer } = await import("../site/studies/captain-dive/ningaloo-people.mjs?v=kid71");
const { height } = await import("../site/studies/captain-dive/ningaloo-shore.mjs?v=kid71");

// What they hold to: how far the upper arm is off the body and the elbow bent (degrees, standing and at the least in a walk), how far apart the feet
// are and one ahead of the other, and how much a knee gives.
const people = {
  joey: { make: makeJoey, arm: 28, elbow: 24, apart: .20, ahead: .10, knee: 16, moving: { arm: 25, elbow: 22 }, reach: [.355, .375] },
  ranger: { make: makeRanger, arm: 26, elbow: 22, apart: .17, ahead: .05, knee: 11, moving: { arm: 22, elbow: 20 }, reach: [.405, .430] },
  volunteer: { make: makeVolunteer, arm: 25, elbow: 21, apart: .16, ahead: .04, knee: 10, moving: { arm: 21, elbow: 18 }, reach: [.405, .430] },
};
const deg = a => a * 180 / Math.PI, bone = (n, name) => n.userData.bones[name].getWorldPosition(new T.Vector3());
function pose(node) {
  node.updateMatrixWorld(true);
  const at = name => node.worldToLocal(bone(node, name)).divideScalar(node.userData.height), way = (from, to) => at(to).sub(at(from));
  const arms = ["l", "r"].map(s => { const u = way("upperarm_" + s, "lowerarm_" + s), f = way("lowerarm_" + s, "hand_" + s); return { off: deg(Math.atan2(Math.abs(u.x), -u.y)), elbow: deg(u.angleTo(f)), long: (u.length() + f.length()) / at("upperarm_" + s).y }; });
  const knees = ["l", "r"].map(s => deg(way("thigh_" + s, "calf_" + s).angleTo(way("calf_" + s, "foot_" + s)))), [l, r] = [at("foot_l"), at("foot_r")];
  return { arms, knees, l, r, apart: l.x - r.x, ahead: Math.abs(l.z - r.z) };
}
const go = (node, seconds, state, move) => { for (let i = 0; i < Math.round(seconds * 60); i++) { move?.(node, i); node.updateMatrixWorld(true); node.userData.update(1 / 60, state); } node.updateMatrixWorld(true); return node; };
// Every point of the skin that hangs on these bones.
function skin(n, which) {
  const out = [];
  n.traverse(o => { if (!o.isSkinnedMesh) return; const { position, skinIndex, skinWeight } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) { let w = 0; for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, w)) w = k; if (which.test(o.skeleton.bones[skinIndex.getComponent(i, w)].name)) out.push(o.getVertexPosition(i, new T.Vector3()).applyMatrix4(o.matrixWorld)); } });
  return out;
}

for (const [name, as] of Object.entries(people)) {
  test(name + " stands as the captain does: arms off the body, elbows and knees eased, feet apart and one a little ahead", () => {
    const n = go(as.make(), .5, "stand"), seen = [];
    for (let i = 0; i < 24; i++) seen.push(pose(go(n, .25, "stand")));
    for (const p of seen) {
      for (const [k, a] of p.arms.entries()) {
        assert.ok(a.off > as.arm && a.off < 48, `arm ${k} is ${a.off} degrees off the body`);
        assert.ok(a.elbow > as.elbow && a.elbow < 46, `elbow ${k} is bent by ${a.elbow}`);
        assert.ok(a.long > as.reach[0] && a.long < as.reach[1], `arm ${k} is ${a.long} of the height of the shoulder`);
      }
      assert.ok(p.apart > as.apart && p.apart < .30, "feet apart: " + p.apart);
      assert.ok(p.ahead > as.ahead, "one foot ahead: " + p.ahead);
      assert.ok(Math.max(...p.knees) > as.knee && Math.min(...p.knees) > 2, "knees: " + p.knees);
    }
    const off = seen.map(p => p.arms[0].off), wide = Math.max(...off) - Math.min(...off);
    assert.ok(wide > .3 && wide < 5, "breath moves the arm by " + wide);
    assert.ok(Math.abs(seen[0].arms[0].off - seen[0].arms[1].off) > .5, "left and right are not alike");
  });

  test(name + " walks, turns and stops with the arms off the body, and stands as before; on the flat and on the dune", () => {
    for (const [where, ground, at] of [["flat", null, [0, 0, 0]], ["dune", height, [3.2, 9.8, Math.PI / 2]]]) {
      const high = ground ?? (() => 0), state = p => ground ? { pose: p, ground } : p, n = as.make(), H = n.userData.height, last = {};
      n.position.set(at[0], high(at[0], at[1]), at[1]);
      n.rotation.y = at[2];
      go(n, 1, state("stand"));
      const first = pose(n), flat = go(as.make(), 1, "stand");
      // The heel and the ball of each foot, as they lie on the ground at rest.
      const marks = ["l", "r"].flatMap(s => { const foot = n.userData.bones["foot_" + s], from = bone(flat, "foot_" + s), way = bone(flat, "ball_" + s).sub(from).setY(0).normalize();
        return [-.045, .1].map(z => ({ foot, at: flat.userData.bones["foot_" + s].worldToLocal(from.clone().setY(0).addScaledVector(way, z * H)) })); });
      let slid = 0, all = 0;
      const step = (seconds, speed, spin) => go(n, seconds, state(speed > 0 ? "walk" : "stand"), node => {
        const p = pose(node), yaw = node.rotation.y += spin / 60, x = node.position.x + Math.sin(yaw) * speed * H / 60, z = node.position.z + Math.cos(yaw) * speed * H / 60;
        node.position.set(x, high(x, z), z);
        for (const a of p.arms) assert.ok(a.off > as.moving.arm && a.elbow > as.moving.elbow, `${where}: an arm is ${a.off} off the body, bent by ${a.elbow}`);
        for (const [k, m] of marks.entries()) {
          const at = m.foot.localToWorld(m.at.clone()), up = (at.y - high(at.x, at.z)) / H, far = last[k] && Math.max(up, last[k].up) < .006 ? Math.hypot(at.x - last[k].x, at.z - last[k].z) / H : 0;
          assert.ok(up > -.02, `${where}: a shoe goes ${up} into the sand`);
          slid = Math.max(slid, far * 60);
          all += far;
          last[k] = Object.assign(at, { up });
        }
      });
      step(2, .55, 0); step(1, .55, 1.4); step(1, 0, 1.4); step(1.8, 0, 0);
      assert.ok(slid < .9 && all < .45, `${where}: what is on the ground slides at ${slid}, by ${all} in all`);
      if (ground) continue;
      const p = pose(n);
      for (const k of ["l", "r"]) assert.ok(Math.hypot(p[k].x - first[k].x, p[k].z - first[k].z) < .035, k + " foot is back where it stood: " + p[k].toArray() + " / " + first[k].toArray());
    }
  });

  test(name + ": whenever a walk stops in a stride, no foot and no knee jumps to its place", () => {
    for (const ground of [null, height]) for (let k = 0; k < 10; k++) {
      const n = as.make(), H = n.userData.height, last = {}, high = ground ?? (() => 0), state = p => ground ? { pose: p, ground } : p;
      if (ground) n.position.set(3.2, height(3.2, 9.8), 9.8), n.rotation.y = Math.PI / 2;
      go(n, .3, state("stand"));
      const step = (seconds, speed, spin) => go(n, seconds, state(speed > 0 ? "walk" : "stand"), node => {
        node.updateMatrixWorld(true);
        for (const b of ["foot_l", "foot_r", "ball_l", "ball_r", "calf_l", "calf_r"]) { const at = bone(node, b); if (last[b] && (!speed || !/calf/.test(b))) assert.ok(at.distanceTo(last[b]) * 60 / H < 4, `${ground ? "dune" : "flat"}, stopped after ${1.4 + k * .14} s: ${b} goes at ${at.distanceTo(last[b]) * 60 / H}`); last[b] = at; }
        const yaw = node.rotation.y += spin / 60, x = node.position.x + Math.sin(yaw) * speed * H / 60, z = node.position.z + Math.cos(yaw) * speed * H / 60;
        node.position.set(x, high(x, z), z);
      });
      step(1.4 + k * .14, .55, 1); step(.8, 0, 0);
    }
  });

  test(name + " stands on a slope with both shoes on the sand, the feet nearer to each other the steeper it is", () => {
    const apart = [0, .3, .6].map(steep => {
      const ground = x => steep * x, n = go(as.make(), 1, { pose: "stand", ground }), H = n.userData.height, shoes = ["l", "r"].map(s => Math.min(...skin(n, new RegExp("^(foot|ball)_" + s)).map(v => v.y - ground(v.x))) / H);
      for (const low of shoes) assert.ok(Math.abs(low) < .015, `on ${steep} a shoe is ${low} over the sand`);
      return pose(n).apart;
    });
    assert.ok(apart[1] < apart[0] && apart[2] < apart[1] && apart[2] > .04, "nearer, and never crossed: " + apart);
  });
}

test("the arm that does nothing stays off the body while the other one waves, points or lets the camera go", () => {
  for (const [name, as] of Object.entries(people)) for (const sign of ["wave", "point", "low", "look"]) {
    const n = go(as.make(), .6, "stand"), least = name === "joey" ? 26 : 23;
    go(n, 1.6, sign, node => { const { off } = pose(node).arms[0]; assert.ok(off > least, `${name}, ${sign}: the left arm is ${off} off the body`); });
    go(n, 1, "stand", node => { const { off } = pose(node).arms[0]; assert.ok(off > least, `${name}, after ${sign}: ${off}`); });
  }
});

test("on a boat that goes and turns the feet keep their places on its planks, nearer together than on land", () => {
  for (const [name, as] of Object.entries(people)) {
    const n = as.make(), H = n.userData.height, boat = new T.Group(), spot = new T.Vector3(-.44, .1, -.36), land = pose(go(as.make(), 1, "stand"));
    let slid = 0, last = null, yaw = 0, t = 0;
    const ride = () => { boat.position.x += Math.sin(t) * .05; boat.position.z -= .06; boat.position.y = .05 * Math.sin(t * 2); boat.rotation.y = .9 * Math.sin(t * .8); boat.updateMatrixWorld(true); n.position.copy(spot).applyMatrix4(boat.matrixWorld); n.rotation.y = Math.PI + boat.rotation.y + yaw; t += 1 / 60; };
    ride();
    go(n, 1, { pose: "stand", deck: boat }, ride);
    const p = pose(n);
    assert.ok(p.apart < land.apart * .9 && p.apart > land.apart * .6, `${name}: feet ${p.apart} apart, on land ${land.apart}`);
    for (let i = 0; i < 240; i++) {
      ride();
      const { x, z } = n.position, turn = n.rotation.y;
      go(n, 1 / 60, { pose: "stand", deck: boat });
      assert.deepEqual([n.position.x, n.position.z, n.rotation.x, n.rotation.y, n.rotation.z], [x, z, 0, turn, 0], "the scene's own place and turn are left as they were");
      const feet = ["ball_l", "ball_r"].map(b => boat.worldToLocal(bone(n, b)));
      if (last) for (const k of [0, 1]) slid = Math.max(slid, feet[k].distanceTo(last[k]) / H);
      last = feet;
    }
    assert.ok(slid < .002, `${name}: a foot slides on the planks by ${slid} in a frame`);
  }
});

test("Joey's camera hangs before the chest however Joey stands, and at the eye its strap hangs between the arms", () => {
  const n = go(makeJoey(), 1, "stand"), H = n.userData.height, camera = n.getObjectByName("camera"), corner = i => new T.Vector3().fromBufferAttribute(camera.geometry.attributes.position, i).applyMatrix4(camera.matrixWorld), count = camera.geometry.attributes.position.count, strap = 7 * 2 * 6 * 2;
  // Every corner of the body of the camera is before the shirt, and near to it.
  const hangs = () => { const chest = skin(n, /^spine_0[23]$/), front = Math.max(...chest.map(v => n.worldToLocal(v.clone()).z)); let back = 9, mid = 0; for (let i = 0; i < count - strap; i++) { const v = n.worldToLocal(corner(i)); back = Math.min(back, v.z); mid += v.x / (count - strap); } return { gap: (back - front) / H, side: mid / H }; };
  for (let i = 0; i < 6; i++) { const { gap, side } = hangs(go(n, .7, "stand")); assert.ok(gap > -.035 && gap < .06 && Math.abs(side) < .05, `the camera hangs ${gap} before the chest, ${side} to the side`); }
  go(n, 1.6, { camera: 1 });
  assert.equal(n.userData.camera, 1);
  // Each point of the strap against the bones of the two arms: outside of the thickness of an arm.
  const arms = ["l", "r"].map(s => ["upperarm_", "lowerarm_", "hand_"].map(b => bone(n, b + s))), line = new T.Line3(), near = new T.Vector3();
  let least = 9;
  for (let i = count - strap; i < count; i++) { const v = corner(i); for (const [a, b, c] of arms) for (const [p, q, stop] of [[a, b, 1], [b, c, .7]]) { line.set(p, q).at(stop, near); line.end.copy(near); least = Math.min(least, line.closestPointToPoint(v, true, near).distanceTo(v) / H); } }
  assert.ok(least > .035, "the strap is " + least + " from the middle of an arm");
});
