import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };
const { loadLife } = await import("../site/studies/captain-dive/yaeyama-life.mjs?v=kid68");
const make = await loadLife(["nagi", "grandpa"]);

// Each as the scenes have them, and what they hold to: how far the upper arm is off the body and the elbow bent (degrees, standing and at the least
// in a walk), how far apart the feet are and one ahead of the other, and how much a knee gives.
const people = {
  nagi: { state: more => ({ steps: true, ...more }), arm: 28, elbow: 22, apart: .20, ahead: .10, knee: 14, moving: { arm: 25, elbow: 24 }, reach: [.360, .375] },
  grandpa: { state: ({ walks, ...more } = {}) => ({ pose: walks ? "walk" : "stand", ...more }), arm: 24, elbow: 20, apart: .15, ahead: .05, knee: 10, moving: { arm: 20, elbow: 20 }, reach: [.405, .435] },
};
const deg = a => a * 180 / Math.PI;
function pose(node) {
  node.updateMatrixWorld(true);
  const b = {}, at = name => node.worldToLocal(b[name].getWorldPosition(new T.Vector3())).divideScalar(node.userData.height);
  node.traverse(o => { if (o.isBone) b[o.name] = o; });
  const way = (from, to) => at(to).sub(at(from));
  const arms = ["l", "r"].map(s => { const u = way("upperarm_" + s, "lowerarm_" + s), f = way("lowerarm_" + s, "hand_" + s); return { off: deg(Math.atan2(Math.abs(u.x), -u.y)), elbow: deg(u.angleTo(f)), long: (u.length() + f.length()) / at("upperarm_" + s).y }; });
  const knees = ["l", "r"].map(s => deg(way("thigh_" + s, "calf_" + s).angleTo(way("calf_" + s, "foot_" + s)))), [l, r] = [at("foot_l"), at("foot_r")];
  return { arms, knees, l, r, apart: l.x - r.x, ahead: Math.abs(l.z - r.z) };
}
const go = (node, seconds, state, move) => { for (let i = 0; i < Math.round(seconds * 60); i++) { move?.(node); node.updateMatrixWorld(true); node.userData.update(1 / 60, state); } return node; };

for (const [name, as] of Object.entries(people)) {
  test(name + " stands as the captain does: arms off the body, elbows and knees eased, feet apart and one a little ahead", () => {
    const n = go(make(name), .5, as.state());
    const seen = [];
    for (let i = 0; i < 24; i++) seen.push(pose(go(n, .25, as.state())));
    for (const p of seen) {
      for (const [k, a] of p.arms.entries()) {
        assert.ok(a.off > as.arm && a.off < 48, `arm ${k} is ${a.off} degrees off the body`);
        assert.ok(a.elbow > as.elbow && a.elbow < 45, `elbow ${k} is bent by ${a.elbow}`);
        assert.ok(a.long > as.reach[0] && a.long < as.reach[1], `arm ${k} is ${a.long} of the height of the shoulder`);
      }
      assert.ok(p.apart > as.apart && p.apart < .30, "feet apart: " + p.apart);
      assert.ok(p.ahead > as.ahead, "one foot ahead: " + p.ahead);
      // The weight is on one leg, which is all but straight; the other is at ease.
      assert.ok(Math.max(...p.knees) > as.knee && Math.min(...p.knees) > 2, "knees: " + p.knees);
    }
    // Never stiff as a post and never swaying: the arms go up and down a little with the breath, on the two sides not alike.
    const off = seen.map(p => p.arms[0].off), wide = Math.max(...off) - Math.min(...off);
    assert.ok(wide > .3 && wide < 5, "breath moves the arm by " + wide);
    assert.ok(Math.abs(seen[0].arms[0].off - seen[0].arms[1].off) > .5, "left and right are not alike");
  });

  test(name + " walks, turns and stops with the arms off the body, and stands as before", () => {
    const n = go(make(name), 1, as.state()), first = pose(n), H = n.userData.height, last = {}, bones = {};
    n.traverse(o => { if (o.isBone) bones[o.name] = o; });
    // The heel and the ball of each foot, as they lie on the ground now.
    const marks = ["l", "r"].flatMap(s => { const foot = bones["foot_" + s], at = foot.getWorldPosition(new T.Vector3()), way = bones["ball_" + s].getWorldPosition(new T.Vector3()).sub(at).setY(0).normalize();
      return [-.045, .1].map(z => ({ foot, at: foot.worldToLocal(at.clone().setY(0).addScaledVector(way, z * H)) })); });
    let slid = 0, all = 0;
    const step = (seconds, speed, spin) => go(n, seconds, as.state({ walks: speed > 0 }), node => {
      const p = pose(node), yaw = node.rotation.y += spin / 60;
      node.position.x += Math.sin(yaw) * speed * H / 60;
      node.position.z += Math.cos(yaw) * speed * H / 60;
      for (const a of p.arms) assert.ok(a.off > as.moving.arm && a.elbow > as.moving.elbow, `an arm is ${a.off} off the body, bent by ${a.elbow}`);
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
  });
}

test("whenever they stop in a stride, no foot jumps to its place", () => {
  for (const [name, as] of Object.entries(people)) for (let k = 0; k < 14; k++) {
    const n = go(make(name), .3, as.state()), H = n.userData.height, feet = [], last = [];
    n.traverse(o => { if (o.isBone && /^(foot|ball)_[lr]$/.test(o.name)) feet.push(o); });
    const step = (seconds, speed, spin) => go(n, seconds, as.state({ walks: speed > 0 }), node => {
      feet.forEach((foot, i) => { const at = foot.getWorldPosition(new T.Vector3()); if (last[i]) assert.ok(at.distanceTo(last[i]) * 60 / H < 4, `${name}, stopped after ${1.4 + k * .1} s: ${foot.name} goes at ${at.distanceTo(last[i]) * 60 / H}`); last[i] = at; });
      const yaw = node.rotation.y += spin / 60;
      node.position.x += Math.sin(yaw) * speed * H / 60;
      node.position.z += Math.cos(yaw) * speed * H / 60;
    });
    step(1.4 + k * .1, .55, 1.4); step(.8, 0, 0);
  }
});

test("Nagi stands on a slope with both soles on the sand, the feet nearer to each other the steeper it is", () => {
  const soles = (n, ground) => { n.updateMatrixWorld(true); const v = new T.Vector3(), out = [];
    n.traverse(o => { if (!o.isSkinnedMesh) return; const { position, skinIndex, skinWeight } = o.geometry.attributes;
      for (let i = 0; i < position.count; i++) { let w = 0; for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, w)) w = k; if (!/^(foot|ball)_/.test(o.skeleton.bones[skinIndex.getComponent(i, w)].name)) continue; o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); out.push(v.y - ground(v.x, v.z)); } });
    return Math.min(...out); };
  const apart = [0, .3, .6, 1].map(steep => {
    const ground = x => steep * x, n = go(make("nagi"), 1, { steps: true, ground });
    assert.ok(Math.abs(soles(n, ground)) < .03, `on ${steep} the lowest of the soles is ${soles(n, ground)} over the sand`);
    const p = pose(n);
    assert.ok(Math.abs((p.l.y - p.r.y) - steep * (p.l.x - p.r.x)) < .03, "each foot as high as the sand is there");
    return p.apart;
  });
  for (let i = 1; i < apart.length; i++) assert.ok(apart[i] < apart[i - 1], "nearer: " + apart);
  assert.ok(apart[3] > .05, "and never crossed: " + apart);
});
