import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid72";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => { const url = request.url ?? String(request); return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request); };
const { loadLife4 } = await import("../site/studies/captain-dive/yaeyama4-life.mjs?v=kid72");
const { createVillager } = await import("../site/studies/captain-dive/yaeyama4-villager.mjs?v=kid72");
const { lightVisitors } = await import("../site/studies/captain-dive/palau-light-visitors.mjs?v=kid72");
const load = await loadLife4(["villager"]), make = who => load("villager", { who });
const rig = await new GLTFLoader().loadAsync(new URL("../site/studies/faceted-habitat/assets/nagi-rigged.glb", import.meta.url).href);

// The six of the village (yaeyama4-wardrobe.mjs): three grown people and three children. The least their arms and elbows come to (degrees),
// how far apart the feet are, how much the freer knee gives, and the arm for the height of the shoulder.
const grown = { arm: 26, elbow: 22, apart: .14, knee: 9, reach: [.40, .43], moving: { arm: 20, elbow: 18 } }, young = { arm: 28, elbow: 24, apart: .19, knee: 14, reach: [.355, .376], moving: { arm: 22, elbow: 20 } };
const as = who => who < 3 ? grown : young, all = [0, 1, 2, 3, 4, 5];
const deg = a => a * 180 / Math.PI;
function pose(node) {
  node.updateMatrixWorld(true);
  const b = node.userData.bones, at = name => node.worldToLocal(b[name].getWorldPosition(new T.Vector3())).divideScalar(node.userData.height), way = (from, to) => at(to).sub(at(from));
  const arms = ["l", "r"].map(s => { const u = way("upperarm_" + s, "lowerarm_" + s), f = way("lowerarm_" + s, "hand_" + s); return { off: deg(Math.atan2(Math.abs(u.x), -u.y)), elbow: deg(u.angleTo(f)), long: (u.length() + f.length()) / at("upperarm_" + s).y, hand: at("hand_" + s) }; });
  const knees = ["l", "r"].map(s => deg(way("thigh_" + s, "calf_" + s).angleTo(way("calf_" + s, "foot_" + s)))), [l, r] = [at("foot_l"), at("foot_r")];
  return { arms, knees, l, r, apart: l.x - r.x, ahead: l.z - r.z };
}
const go = (node, seconds, state, move) => { for (let i = 0; i < Math.round(seconds * 60); i++) { move?.(node); node.updateMatrixWorld(true); node.userData.update(1 / 60, state); } return node; };
const along = (node, speed, spin) => { const yaw = node.rotation.y += spin / 60, by = speed * node.userData.height / 60; node.position.x += Math.sin(yaw) * by; node.position.z += Math.cos(yaw) * by; };
function rests(p, to, who) {
  for (const [k, a] of p.arms.entries()) {
    assert.ok(a.off > to.arm && a.off < 48, `${who}: arm ${k} is ${a.off} degrees off the body`);
    assert.ok(a.elbow > to.elbow && a.elbow < 50, `${who}: elbow ${k} is bent by ${a.elbow}`);
    assert.ok(a.long > to.reach[0] && a.long < to.reach[1], `${who}: arm ${k} is ${a.long} of the height of the shoulder`);
  }
  assert.ok(p.apart > to.apart && p.apart < .30, `${who}: feet apart ${p.apart}`);
  assert.ok(Math.abs(p.ahead) > .03, `${who}: one foot ahead ${p.ahead}`);
  assert.ok(Math.max(...p.knees) > to.knee && Math.max(...p.knees) < 40, `${who}: knees ${p.knees}`);
}

test("the six of the village stand as the captain does, whether they look at the sea or not", () => {
  for (const who of all) for (const state of ["stand", "look"]) {
    const n = go(make(who), .6, state), seen = [];
    for (let i = 0; i < 20; i++) { seen.push(pose(go(n, .3, state))); rests(seen.at(-1), as(who), `${who} ${state}`); }
    const off = seen.map(p => p.arms[0].off), wide = Math.max(...off) - Math.min(...off);
    assert.ok(wide > .3 && wide < 6, `${who}: breath moves the arm by ${wide}`);
  }
});

test("side by side they are not copies of one another: the foot ahead, the width of the step and the breath differ", () => {
  const seen = all.map(() => []), folk = all.map(who => go(make(who), .6, "stand"));
  for (let i = 0; i < 40; i++) folk.forEach((n, who) => seen[who].push(pose(go(n, .25, "stand"))));
  const front = seen.map(s => Math.sign(s[0].ahead));
  assert.ok(front.filter(f => f > 0).length === 3, "half of them have the left foot ahead: " + front);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) assert.notEqual(front[a], front[b], `${a} and ${b} have the same foot ahead`);
  // One breath against the next: how alike the arms go up and down.
  const wave = seen.map(s => { const v = s.map(p => p.arms[0].off), m = v.reduce((a, b) => a + b) / v.length; return v.map(x => x - m); }), like = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / Math.sqrt(a.reduce((s, x) => s + x * x, 0) * b.reduce((s, x) => s + x * x, 0));
  for (const a of all) for (const b of all) if (a < b) assert.ok(like(wave[a], wave[b]) < .9, `${a} and ${b} breathe as one: ${like(wave[a], wave[b])}`);
});

test("they walk, turn and stop with the arms off the body, and stand again as before", () => {
  for (const who of all) {
    const n = go(make(who), 1, "stand"), first = pose(n), to = as(who).moving;
    const step = (seconds, speed, spin) => go(n, seconds, speed ? "walk" : "stand", node => { for (const a of pose(node).arms) assert.ok(a.off > to.arm && a.elbow > to.elbow, `${who}: an arm is ${a.off} off the body, bent by ${a.elbow}`); along(node, speed, spin); });
    step(2.2, .42, 0); step(1, .42, 1.4); step(1, 0, 1.4); step(2, 0, 0);
    const p = pose(n);
    for (const k of ["l", "r"]) assert.ok(Math.hypot(p[k].x - first[k].x, p[k].z - first[k].z) < .04, `${who}: ${k} foot is back where it stood`);
  }
});

test("whenever they stop in a stride and go on again, no joint and no foot jumps", () => {
  const joints = ["upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r", "thigh_l", "calf_l", "thigh_r", "calf_r"];
  for (const who of all) for (let k = 0; k < 12; k++) {
    const n = go(make(who), .3, "stand"), { bones, height } = n.userData, feet = ["foot_l", "foot_r", "ball_l", "ball_r"].map(name => bones[name]), was = [], held = [];
    const step = (seconds, speed, state) => go(n, seconds, state, node => {
      feet.forEach((f, i) => { const at = f.getWorldPosition(new T.Vector3()); if (was[i]) assert.ok(at.distanceTo(was[i]) * 60 / height < 4, `${who}, stopped after ${1.2 + k * .1} s: ${f.name} goes at ${at.distanceTo(was[i]) * 60 / height}`); was[i] = at; });
      joints.forEach((name, i) => { const q = bones[name].quaternion.clone(); if (held[i]) assert.ok(deg(q.angleTo(held[i])) < 32, `${who}, stopped after ${1.2 + k * .1} s: ${name} turns by ${deg(q.angleTo(held[i]))} in a frame`); held[i] = q; });
      along(node, speed, 0);
    });
    step(1.2 + k * .1, .42, { pose: "walk", carry: +(who === 2) }); step(.35 + k * .05, 0, { pose: "stand", carry: +(who === 2) }); step(.8, .42, { pose: "walk", carry: +(who === 2) });
  }
});

test("whoever walks on again a moment after stopping, village or not, has no foot that jumps", async () => {
  const [{ loadLife }, { makeSils, makeGrandma }, { makeJoey, makeRanger, makeVolunteer }] = await Promise.all([import("../site/studies/captain-dive/yaeyama-life.mjs?v=kid72"), import("../site/studies/captain-dive/palau-people.mjs?v=kid72"), import("../site/studies/captain-dive/ningaloo-people.mjs?v=kid72")]);
  const others = { grandpa: (await loadLife(["grandpa"]))("grandpa"), sils: makeSils(), grandma: makeGrandma(), joey: makeJoey(), ranger: makeRanger(), volunteer: makeVolunteer() };
  for (const [name, n] of [...all.map(who => [who, make(who)]), ...Object.entries(others)]) {
    const H = n.userData.height, feet = [];
    n.traverse(o => { if (o.isBone && /^(foot|ball)_[lr]$/.test(o.name)) feet.push(o); });
    // The foot that is all but home then has the longest way to go again: .3 to .4 s after stopping.
    for (let k = 0; k < 12; k++) {
      const speed = k % 2 ? .55 : .42, gap = [.3, .4, .1, .4, .3, .8][k % 6], last = [], step = (seconds, v, seen) => go(n, seconds, v ? "walk" : "stand", node => {
        if (seen) feet.forEach((f, i) => { const at = f.getWorldPosition(new T.Vector3()), far = last[i] ? at.distanceTo(last[i]) * 60 / H : 0; assert.ok(far < 4, `${name}, ${speed} a second, stopped after ${1.2 + k * .1} s and gone on ${gap} s later: ${f.name} goes at ${far}`); last[i] = at; });
        along(node, v, 0);
      });
      step(.6, 0); step(1.2 + k * .1, speed); step(gap, 0, true); step(.3, speed, true);
    }
  }
});

test("a hand at work stays where it was: washing, sitting on the stone, the basket at the side", () => {
  const plain = who => createVillager(rig, { who });
  for (const [who, state, far] of [[1, "wash", .006], [0, "sit", .006]]) {
    const a = go(plain(who), 2, state), b = go(make(who), 2, state);
    for (let i = 0; i < 8; i++) { const [p, q] = [a, b].map(n => pose(go(n, .3, state))); for (const k of [0, 1]) assert.ok(p.arms[k].hand.distanceTo(q.arms[k].hand) < far, `${who} ${state}: hand ${k} is off by ${p.arms[k].hand.distanceTo(q.arms[k].hand)}`); }
  }
  // The basket hangs from the right hand, beside the leg and clear of the ground.
  const n = go(make(2), 1, { pose: "walk", carry: 1 }, node => along(node, .42, 0));
  for (let i = 0; i < 20; i++) { const { hand } = pose(go(n, .1, { pose: "walk", carry: 1 }, node => along(node, .42, 0))).arms[1]; assert.ok(hand.x < -.12 && hand.y > .30 && hand.y < .46, "basket at " + hand.toArray()); }
});

test("the two in the room of light: arms off the body, and the one the child does not reach with stays off it", async () => {
  const { list, step } = await lightVisitors(), sun = { at: 1.57 };
  const run = (seconds, more) => { for (let i = 0; i < seconds * 60; i++) step(1 / 60, { sun, night: 0, whirl: 0, ...more }); return list.map(({ node }) => pose(node)); };
  const [a, c] = run(1.5);
  rests(a, grown, "adult"); rests(c, young, "child");
  assert.notEqual(Math.sign(a.ahead), Math.sign(c.ahead), "not the same foot ahead");
  const up = run(4, { night: 1 })[1];
  assert.ok(up.arms[0].hand.y > c.arms[0].hand.y + .2, "one hand goes up to the lights");
  assert.ok(up.arms[1].off > young.arm && up.arms[1].elbow > young.elbow, `the other arm is ${up.arms[1].off} off the body, bent by ${up.arms[1].elbow}`);
  // Who asked for less motion sees them stand the same way.
  const still = await lightVisitors();
  for (let i = 0; i < 30; i++) still.step(1 / 60, { sun, night: 0, whirl: 0, reduced: true });
  still.list.forEach(({ node }, i) => rests(pose(node), i ? young : grown, "still " + i));
});
