import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };
const { makeSils, makeGrandma } = await import("../site/studies/captain-dive/palau-people.mjs?v=kid67");

// Sils stands as freely as the captain, the grandmother quietly. What each holds to: which arms hang free, how far such an arm is off the body and the elbow
// bent (degrees, standing and at the least in a walk), how far apart the feet are and one ahead of the other, and how much a knee gives.
const people = {
  실스: { make: () => makeSils(), free: ["l", "r"], arm: 28, elbow: 22, apart: [.18, .32], ahead: .10, knee: 14, moving: { arm: 24, elbow: 24 }, reach: [.355, .375] },
  할머니: { make: makeGrandma, free: ["r"], arm: 24, elbow: 20, apart: [.13, .24], ahead: .04, knee: 10, moving: { arm: 20, elbow: 20 }, reach: [.405, .435] },
};
const deg = a => a * 180 / Math.PI;
function pose(node) {
  node.updateMatrixWorld(true);
  const b = node.userData.bones, at = name => node.worldToLocal(b[name].getWorldPosition(new T.Vector3())).divideScalar(node.userData.height), way = (from, to) => at(to).sub(at(from));
  const arm = s => { const u = way("upperarm_" + s, "lowerarm_" + s), f = way("lowerarm_" + s, "hand_" + s); return { off: deg(Math.atan2(Math.abs(u.x), -u.y)), elbow: deg(u.angleTo(f)), long: (u.length() + f.length()) / at("upperarm_" + s).y }; };
  const knees = ["l", "r"].map(s => deg(way("thigh_" + s, "calf_" + s).angleTo(way("calf_" + s, "foot_" + s)))), [l, r] = [at("foot_l"), at("foot_r")];
  return { arms: { l: arm("l"), r: arm("r") }, knees, l, r, apart: l.x - r.x, ahead: l.z - r.z };
}
const go = (node, seconds, state, move) => { for (let i = 0; i < Math.round(seconds * 60); i++) { move?.(node); node.updateMatrixWorld(true); node.userData.update(1 / 60, state); } return node; };
const on = (node, speed, spin) => { const yaw = node.rotation.y += spin / 60, H = node.userData.height; node.position.x += Math.sin(yaw) * speed * H / 60; node.position.z += Math.cos(yaw) * speed * H / 60; };

for (const [name, as] of Object.entries(people)) {
  test(name + " stands as the captain does: arms off the body, elbows and knees eased, feet apart and one a little ahead", () => {
    const n = go(as.make(), .5, "stand"), seen = [];
    for (let i = 0; i < 24; i++) seen.push(pose(go(n, .25, "stand")));
    for (const p of seen) {
      for (const s of as.free) {
        const a = p.arms[s];
        assert.ok(a.off > as.arm && a.off < 48, `arm ${s} is ${a.off} degrees off the body`);
        assert.ok(a.elbow > as.elbow && a.elbow < 48, `elbow ${s} is bent by ${a.elbow}`);
        assert.ok(a.long > as.reach[0] && a.long < as.reach[1], `arm ${s} is ${a.long} of the height of the shoulder`);
      }
      assert.ok(p.apart > as.apart[0] && p.apart < as.apart[1], "feet apart: " + p.apart);
      assert.ok(Math.abs(p.ahead) > as.ahead, "one foot ahead: " + p.ahead);
      // The weight is on one leg, which is all but straight; the other is at ease.
      assert.ok(Math.max(...p.knees) > as.knee && Math.min(...p.knees) > 2, "knees: " + p.knees);
    }
    // Never stiff as a post and never swaying: the arm goes up and down a little with the breath.
    const off = seen.map(p => p.arms.r.off), wide = Math.max(...off) - Math.min(...off);
    assert.ok(wide > .2 && wide < 5, "breath moves the arm by " + wide);
    n.userData.dispose();
  });

  test(name + " walks, turns and stops on one set of steps: arms off the body, what is on the ground stays, and stands as before", () => {
    const n = go(as.make(), 1, "stand"), first = pose(n), H = n.userData.height, last = {}, bones = n.userData.bones;
    // The heel and the ball of each foot, as they lie on the ground now.
    const marks = ["l", "r"].flatMap(s => { const foot = bones["foot_" + s], at = foot.getWorldPosition(new T.Vector3()), way = bones["ball_" + s].getWorldPosition(new T.Vector3()).sub(at).setY(0).normalize();
      return [-.045, .1].map(z => ({ foot, at: foot.worldToLocal(at.clone().setY(0).addScaledVector(way, z * H)) })); });
    let slid = 0, all = 0;
    const step = (seconds, speed, spin) => go(n, seconds, speed ? "walk" : "stand", node => {
      const p = pose(node); on(node, speed, spin);
      for (const s of as.free) { const a = p.arms[s]; assert.ok(a.off > as.moving.arm && a.elbow > as.moving.elbow, `arm ${s} is ${a.off} off the body, bent by ${a.elbow}`); }
      for (const [k, m] of marks.entries()) {
        const at = m.foot.localToWorld(m.at.clone()), far = last[k] && Math.max(at.y, last[k].y) < .006 * H ? Math.hypot(at.x - last[k].x, at.z - last[k].z) / H : 0;
        slid = Math.max(slid, far * 60);
        all += far;
        last[k] = at;
      }
    });
    step(2, .55, 0); step(1, .55, 1.4); step(1, 0, 1.4); step(1.8, 0, 0);
    assert.ok(slid < .75 && all < .3, `what is on the ground slides at ${slid}, by ${all} in all`);
    const p = pose(n);
    for (const k of ["l", "r"]) assert.ok(Math.hypot(p[k].x - first[k].x, p[k].z - first[k].z) < .035, k + " foot is back where it stood: " + p[k].toArray() + " / " + first[k].toArray());
    n.userData.dispose();
  });
}

test("Sils has the other foot ahead than the captain and the grandmother", () => {
  const [sils, grandma] = Object.values(people).map(as => { const n = go(as.make(), 1, "stand"), p = pose(n); n.userData.dispose(); return p.ahead; });
  assert.ok(sils * grandma < 0, `${sils} and ${grandma}`);
});

test("while the right hand shades the eyes or points, the left one hangs off the body as before", () => {
  for (const state of ["shade", "sky", "water", "point"]) {
    const n = go(makeSils(), 1.5, state);
    for (let i = 0; i < 12; i++) {
      const { off, elbow } = pose(go(n, .25, state)).arms.l;
      assert.ok(off > 26 && off < 48 && elbow > 22 && elbow < 50, `${state}: ${off} off the body, bent by ${elbow}`);
    }
    // And the right one comes back to rest with it, without a jump.
    let last = null;
    go(n, 1.5, "stand", node => { const at = node.userData.bones.hand_r.getWorldPosition(new T.Vector3()); if (last) assert.ok(at.distanceTo(last) * 60 / node.userData.height < 5, state + ": the hand comes down at " + at.distanceTo(last) * 60 / node.userData.height); last = at; });
    assert.ok(pose(n).arms.r.off > 28, state + ": at rest again");
    n.userData.dispose();
  }
});

test("the arm with the basket stays as it was, whatever the feet do", () => {
  const n = go(makeGrandma(), 1, "stand"), held = () => { const { off, elbow } = pose(n).arms.l; return [off, elbow]; }, first = held();
  assert.ok(first[0] > 38 && first[0] < 48, "the basket is carried at " + first);
  for (const [state, speed, spin] of [["walk", .5, 0], ["stand", 0, 1.4], ["point", 0, 0], ["stand", 0, 0]]) {
    go(n, 1, state, node => on(node, speed, spin));
    held().forEach((a, i) => assert.ok(Math.abs(a - first[i]) < 1, `${state}: ${a} / ${first[i]}`));
  }
  n.userData.dispose();
});

test("whenever they stop in a stride, no foot jumps to its place", () => {
  for (const [name, as] of Object.entries(people)) {
    const n = go(as.make(), .3, "stand"), H = n.userData.height, feet = ["foot_l", "foot_r", "ball_l", "ball_r"].map(b => n.userData.bones[b]), last = [];
    // Fourteen times over, from rest, each time a little later in the stride.
    for (let k = 0; k < 14; k++) {
      const step = (seconds, speed, spin) => go(n, seconds, speed ? "walk" : "stand", node => {
        feet.forEach((foot, i) => { const at = foot.getWorldPosition(new T.Vector3()); if (last[i]) assert.ok(at.distanceTo(last[i]) * 60 / H < 4, `${name}, stopped after ${1.4 + k * .1} s: ${foot.name} goes at ${at.distanceTo(last[i]) * 60 / H}`); last[i] = at; });
        on(node, speed, spin);
      });
      step(1.4 + k * .1, .55, 1.4); step(2, 0, 0);
    }
    n.userData.dispose();
  }
});
