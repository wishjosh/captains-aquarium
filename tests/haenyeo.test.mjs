import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aside, carried, Carriage, crest, kick, kickRate, level, rise, Spring, SWIM } from "../site/studies/captain-dive/haenyeo-motion.mjs";
import { newPartner, newRound, randomFrom, stepPartner, stepRound } from "../site/studies/captain-dive/urchin-rules.mjs";
import { bareRocks } from "../site/studies/captain-dive/reef-compare.mjs";
import { outcrops } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { bottom, zAt } from "../site/studies/captain-dive/reef-sea.mjs";

const pirate = new URL("../site/studies/faceted-habitat/runtime/assets/pirate/", import.meta.url);
function glb(name) {
  const bytes = fs.readFileSync(new URL(name, pirate)), length = bytes.readUInt32LE(12);
  return { bytes: bytes.length, json: JSON.parse(bytes.subarray(20, 20 + length)) };
}
const joints = file => file.json.skins[0].joints.map(i => file.json.nodes[i]);

test("the haenyeo wears the captain's skeleton, so his clips play on her", () => {
  const hers = glb("haenyeo-rigged.glb"), his = glb("kid-captain-rigged.glb");
  const mine = new Map(joints(hers).map(node => [node.name, node]));
  // A grown woman's arms: upper arm and forearm are his, 1.18 times as long. Every joint turns as his does.
  const longer = 1.18;
  for (const bone of joints(his)) {
    const same = mine.get(bone.name);
    assert(same, bone.name);
    const scale = /^(lowerarm|hand)_[lr]$/.test(bone.name) ? longer : 1;
    for (const key of ["translation", "rotation"]) {
      const a = bone[key] ?? (key === "rotation" ? [0, 0, 0, 1] : [0, 0, 0]), b = same[key] ?? (key === "rotation" ? [0, 0, 0, 1] : [0, 0, 0]);
      a.forEach((value, i) => assert(Math.abs(value * (key === "translation" ? scale : 1) - b[i]) < 1e-5, `${bone.name} ${key}`));
    }
  }
  // Only the blades of the fins are hers.
  assert.deepEqual([...mine.keys()].filter(name => !joints(his).some(bone => bone.name === name)).sort(),
    ["fin_01_l", "fin_01_r", "fin_02_l", "fin_02_r"]);
  // His motions are not shipped a second time, and the file stays small.
  assert.equal(hers.json.animations, undefined);
  assert(hers.bytes < 1024 * 1024);
  assert.equal(hers.json.images, undefined);
});

test("a spring draws the same curve at 60 and at 30 frames a second", () => {
  // The wish changes thirty times a second, as in the captain's own test.
  const wish = t => Math.sin(t * 2.2) + (t > 1.5 ? .8 : 0);
  const fast = new Spring(2, 7), slow = new Spring(2, 7);
  for (let i = 0; i < 180; i++) {
    fast.step(wish(i / 30), 1 / 60); fast.step(wish(i / 30), 1 / 60); slow.step(wish(i / 30), 1 / 30);
    assert(Math.abs(fast.x - slow.x) < .035, `${i}: ${fast.x - slow.x}`);
  }
  const spring = new Spring(2, 7);
  let last = 0;
  for (let i = 0; i < 240; i++) {
    const x = spring.step(1, 1 / 60);
    assert(x - last <= 2 / 60 + 1e-9, "never faster than its rate");
    assert(x <= 1 + 1e-9, "no overshoot");
    last = x;
  }
  assert(Math.abs(last - 1) < 1e-3);
});

test("the kick runs from the hip down to the tip of the blade, each part later", () => {
  const peak = part => {
    let best = 0, at = 0;
    for (let i = 0; i < 720; i++) {
      const value = kick(i * Math.PI / 360, 1)[part];
      if (value > best) { best = value; at = i / 2; }
    }
    return at;
  };
  const order = ["thigh", "knee", "ankle", "blade", "tip"].map(peak);
  for (let i = 1; i < order.length; i++) assert(order[i] > order[i - 1] + 15, order.join(" "));
  for (let i = 0; i < 720; i++) {
    const k = kick(i * Math.PI / 360, 1);
    assert(k.knee >= 0, "a knee bends one way");
    assert(Math.abs(k.thigh) < .35 && k.knee < .5);
  }
  // A drifting body still moves its fins, only smaller and slower.
  assert(Math.abs(kick(1.2, .36).tip) < Math.abs(kick(1.2, 1).tip));
  assert(kickRate(0) > .5 && kickRate(1.7) > kickRate(0) && kickRate(9) === kickRate(1.7));
});

test("she keeps water under her over the bed and over every rock, and stays under the surface", () => {
  for (const [x, d, , h] of bareRocks) {
    const z = zAt(d);
    assert(rise(x, z) >= bottom(x, z) + h - 1e-9, "the top of a white rock");
    assert(level({ x, z, heading: 0 }, 1) >= bottom(x, z) + h + SWIM.over - 1e-9);
  }
  // The rules alone, for a minute, at both frame rates. The drawn height never jumps;
  // the chest and hips keep clear water and stay out of the outcrops; the legs, tipped up
  // beside a tall rock, pass over it.
  let closest = Infinity, wet = 0, all = 0;
  for (const hz of [60, 30]) for (let seed = 1; seed <= 12; seed++) {
    const round = newRound(randomFrom(seed)), mate = newPartner(round), captain = { x: -.6, z: zAt(18.6) }, dt = 1 / hz;
    const carriage = new Carriage();
    carriage.snap(mate, -2, 1);
    for (let t = 0; t < 60 && !round.over; t += dt) {
      stepRound(round, dt);
      stepPartner(mate, captain, dt, true);
      const low = mate.goal && Math.hypot(mate.goal.x - mate.x, mate.goal.z - mate.z) < 2.6 ? 1 : 0, before = carriage.height.x;
      const { chest } = carriage.step(mate, low, 1, -2, dt, captain), y = carriage.height.x, tip = carriage.tip.x;
      assert(y <= SWIM.surface + 1e-9);
      assert(Math.abs(y - before) <= SWIM.up * dt + 1e-9, "no step in her height");
      assert(tip >= -1e-9 && tip < .96, "a tip, not a somersault");
      assert(Math.hypot(carriage.sx.x, carriage.sz.x) < 1.6, "a step aside, not a flight");
      for (const s of [.7, .2, -.4, ...SWIM.tail.map(s => -s)]) {
        const x = chest.x + Math.sin(chest.heading) * s, z = chest.z - Math.cos(chest.heading) * s;
        const over = y - s * Math.sin(tip) * (s < 0) - crest(x, z);
        closest = Math.min(closest, over);
        all += dt;
        if (over < .05) wet += dt;
        assert(over > -.2, `seed ${seed} ${hz}Hz at ${t.toFixed(2)}s, ${s} along: ${over.toFixed(2)} over the ground`);
      }
    }
  }
  assert(closest < .6, "she does work close to the bed");
  assert(wet / all < .002, `hardly ever does a rock touch her: ${(wet / all).toFixed(4)}`);
});

test("the hand takes the urchin to the basket on the curve the urchin flies", () => {
  const from = { x: 1, y: -3, z: 2 }, to = { x: 0, y: -2.5, z: 1 };
  assert.deepEqual(carried(from, to, 0), from);
  const end = carried(from, to, SWIM.carry);
  for (const key of ["x", "y", "z"]) assert(Math.abs(end[key] - to[key]) < 1e-9);
  assert(carried(from, to, SWIM.carry / 2).y > Math.max(from.y, to.y), "it rises on the way");
  assert.deepEqual(carried(from, to, 9), carried(from, to, SWIM.carry));
});

test("the drawn body steps out of the captain and out of an outcrop, and no further", () => {
  const captain = { x: 0, z: 0 }, [ox, oz, rx] = outcrops[0];
  // Far from both, nothing moves.
  assert.deepEqual(aside({ x: 3, z: 3, heading: 0 }, 1, captain), { x: 0, z: 0 });
  // Her head in the captain: one push, just far enough for that part.
  const push = aside({ x: .3, z: SWIM.along[0], heading: 0 }, 1, captain);
  assert(Math.abs(Math.hypot(.3 + push.x, push.z) - SWIM.captain) < 1e-9);
  // Upright she is one point, and exactly in him she still goes one way.
  const out = aside({ x: 0, z: 0, heading: 2 }, 0, captain);
  assert(Math.abs(Math.hypot(out.x, out.z) - SWIM.captain) < 1e-9);
  // Chest at the edge of an outcrop: pushed straight out of it. Legs alone over it: not pushed, they are lifted.
  const edge = aside({ x: ox + rx, z: oz, heading: Math.PI / 2 }, 1, null);
  assert(edge.x > SWIM.rock - 1e-6 && Math.abs(edge.z) < 1e-6);
  assert.deepEqual(aside({ x: ox + rx + 2.2, z: oz, heading: Math.PI / 2 }, 1, null), { x: 0, z: 0 });
});
