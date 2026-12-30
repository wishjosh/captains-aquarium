import test from "node:test";
import assert from "node:assert/strict";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid66";
import { GURNARD_ID, reefSpecies, speciesIdFrom } from "../site/studies/captain-dive/reef-species.mjs?v=kid66";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs?v=kid66";
import { GOAL, forestSpecies, seaOpen } from "../site/studies/captain-dive/reef-story.mjs?v=kid66";
import { openingTank, tankCollection, tanks, tankSummary } from "../site/studies/captain-dive/tank-rules.mjs?v=kid66";
import { GURNARD, gurnardClear, gurnardLanding, gurnardResidents, gurnardSpread, newGurnard, stepGurnard } from "../site/studies/captain-dive/reef-gurnard.mjs?v=kid66";
import { bottom, corals, offshore, rocks, zAt } from "../site/studies/captain-dive/reef-sea.mjs?v=kid66";
import { createGurnard } from "../site/studies/faceted-habitat/gurnard-model.mjs?v=kid66";
import { Outing } from "../site/studies/captain-dive/reef-companions.mjs?v=kid66";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

test("the 11th notebook slot accepts exactly species ID 10 from a return address", () => {
  assert.equal(speciesIdFrom("10"), GURNARD_ID);
  for (const invalid of ["01", " 1", "1.0", "010", "10 ", "10\n", "1e1", "16", "+10", 10])
    assert.equal(speciesIdFrom(invalid), null);
  const cards = tankCollection({ counts: [...Array(10).fill(1), 1] }, "10,0");
  assert.ok(cards[GURNARD_ID].fresh);
  assert.equal(openingTank(cards, "10,0").name, "모래 바닥");
});

test("an old ten-species record keeps its photos, counts, tank totals, and story", () => {
  const old = {
    counts: [11,2,3,4,5,6,7,8,9,10], photos: [0,0,0,0,0,0,0,0,4,0],
    target: 9, runs: 12, giftSeen: true, whiteMemoSeen: true, whiteRadioSeen: true,
    rockMemoSeen: true, kelpRadioSeen: true, tutorial: { opening: true, near: true, joined: true, bowl: true },
  };
  const read = initialRecord(old);
  assert.deepEqual(read,{ ...old, counts:[...old.counts,0,0,0,0,0,0], photos:[...old.photos,0,0,0,0,0,0] });
  const cards = tankCollection(read);
  assert.deepEqual(tanks.map(tank=>tankSummary(tank,cards).count),[2,3,2,3,0]);
  assert.equal(cards[8].photos,4);
  assert.ok(seaOpen(read));
});

test("gurnard belongs beyond the unchanged seven-species gate", () => {
  assert.equal(GOAL,7);
  assert.deepEqual([...forestSpecies].sort(),[0,1,2,4,5,6,7]);
  const counts = reefSpecies.map((_,id)=>Number(forestSpecies.includes(id)));
  assert.ok(seaOpen({ counts }));
  counts[7] = 0;
  assert.equal(seaOpen({counts}),false);
  assert.equal(seaOpen({counts, giftSeen:true}),true);
});

test("a gurnard walks at first, shows the direction with one fin, then crosses the sand", () => {
  const fish = createGurnard({ length: reefSizes[GURNARD_ID].length });
  const model = fish.userData, entry = gurnardResidents[0];
  const state = newGurnard(entry, model.footY, () => .37), start = { ...state.position };
  const dt = 1 / 60;
  for (let i=0; i<60; i++) stepGurnard(state,entry,model,null,dt);
  assert.ok(Math.hypot(state.position.x - start.x, state.position.z - start.z) > 0);
  assert.equal(state.position.y,start.y);
  for (let i=0; i<270; i++) stepGurnard(state,entry,model,null,dt);
  const paused = state.clock;
  stepGurnard(state,entry,model,null,dt);
  assert.equal(state.clock,paused);
  const captain = { ...state.position, z: state.position.z + 2.3 };
  for (let i = 0; i < 45; i++) stepGurnard(state, entry, model, captain, dt);
  assert.equal(state.phase, "lean");
  assert.equal(Math.abs(state.fanLead), 1);
  assert.ok(Math.abs(state.bank) > .7);
  assert.equal(state.plan.guide, true);
  const { from, to, dx, dz } = state.plan;
  assert.ok(gurnardLanding(from, to));
  assert.equal(state.position.x, from.x);
  assert.equal(state.position.z, from.z);
  let glide = false;
  while (state.plan) {
    const prev = { ...state.position };
    stepGurnard(state, entry, model, captain, dt);
    if (state.phase !== "glide") continue;
    glide = true;
    const forward = (state.position.x - prev.x) * Math.sin(state.position.heading) +
      (state.position.z - prev.z) * Math.cos(state.position.heading);
    assert.ok(forward > 0);
  }
  assert.ok(glide);
  assert.equal(state.position.x, to.x);
  assert.equal(state.position.z, to.z);
  assert.ok(dx || dz);
  assert.equal(state.progress, 0);
  assert.equal(gurnardSpread(state), 0);
  fish.userData.dispose();
});

test("three active landings collect, a miss keeps the drops, and two misses restore the next guide", () => {
  const model = { footY: -.14, strideLength: .38, strideDuration: .8 };
  const entry = gurnardResidents[0], state = newGurnard(entry, model.footY, () => .71);
  const dt = 1 / 60;
  function attempt(read) {
    let captain = { x: state.position.x, z: state.position.z + 2 };
    for (let i = 0; !state.plan && i < 300; i++) stepGurnard(state, entry, model, captain, dt);
    const { guide, warn, to, dx, dz } = state.plan;
    while (state.plan) {
      if (read && state.elapsed > .45) captain = { x: to.x + .25 * dx, z: to.z + .25 * dz };
      stepGurnard(state, entry, model, captain, dt);
    }
    return { guide, warn };
  }
  assert.equal(attempt(true).guide, true);
  assert.equal(state.progress, 1);
  const miss = attempt(false);
  assert.equal(miss.guide, false);
  assert.equal(attempt(false).guide, false);
  assert.equal(state.progress, 1);
  const help = attempt(true);
  assert.equal(help.guide, true);
  assert.ok(help.warn > miss.warn);
  assert.equal(attempt(true).guide, false);
  assert.equal(state.progress, GURNARD.steps);
  assert.equal(state.caught, true);
  assert.ok(new Outing().join({ s: GURNARD_ID, node: { position: state.position } }, 0));
});

test("both resident paths and their posed vertices stay clear of the bed, rocks and coral", () => {
  const fish = createGurnard({ length: reefSizes[GURNARD_ID].length });
  const model = fish.userData, v = new T.Vector3();
  for (const entry of gurnardResidents) {
    const state = newGurnard(entry, model.footY, () => .46);
    for (let i=0; i<1350; i++) {
      const from = { ...state.position };
      const captain = i>360 && i<830 ? {...from,y:from.y+1} : null;
      stepGurnard(state,entry,model,captain,1/30);
      assert.ok(gurnardClear(from,state.position));
      if (i%9) continue;
      const {x,y,z,heading} = state.position;
      assert.equal(bottom(x,z),-24.7);
      fish.position.set(x,y,z);
      fish.rotation.set(0, heading, state.bank, "YXZ");
      model.setTime(state.clock,gurnardSpread(state),state.fanLead);
      fish.updateMatrixWorld(true);
      fish.traverse(node => {
        if (!node.isMesh) return;
        const vertices = node.geometry.attributes.position;
        for (let j=0; j<vertices.count; j++) {
          v.fromBufferAttribute(vertices,j).applyMatrix4(node.matrixWorld);
          assert.ok(v.y>=bottom(v.x,v.z)-.012, node.name);
          assert.ok(rocks.every(([rx,rz,w,r])=>Math.hypot((v.x-rx)/w,(v.z-rz)/r)>1));
          assert.ok(corals.every(([cx,d,w,r])=>Math.hypot((v.x-cx)/(w+.32),(offshore(v.z)-d)/(r+.32))>1),
            `${i}, ${state.phase}, ${node.name}, center ${x},${offshore(z)}, vertex ${v.x},${offshore(v.z)}`);
        }
      });
    }
  }
  const ob = { x: -6, z:zAt(121) };
  assert.ok(!gurnardClear({ ...ob,x: -10 },ob));
  assert.ok(!gurnardClear({ x:1,z:zAt(123) },{ x:1,z:zAt(136) }));
  fish.userData.dispose();
});


test("a captain who only swims after the gurnard still collects it, after `patience` misses", () => {
  let seed = 7;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const entry = gurnardResidents[0], state = newGurnard(entry, -.14, random);
  const captain = { x: state.position.x, z: state.position.z + 4.8 };
  let t = 0;
  for (; t < 90 && !state.caught; t += 1 / 60) {
    const dx = state.position.x - captain.x, dz = state.position.z - captain.z, gap = Math.hypot(dx, dz);
    const step = Math.min(3.5 / 60, Math.max(0, gap - .4));
    if (gap) { captain.x += dx / gap * step; captain.z += dz / gap * step; }
    stepGurnard(state, entry, { strideLength: .38, strideDuration: .8 }, captain, 1 / 60);
  }
  assert.ok(state.caught, "still not collected after 90 s");
  assert.ok(state.misses >= GURNARD.patience, "chasing should not be as good as reading");
});

test("a captain who stays right on top of the gurnard cannot hold it down", () => {
  const entry = gurnardResidents[0], state = newGurnard(entry, .5, () => .5);
  const model = { strideDuration: 1, strideLength: .4 };
  const captain = { x: state.position.x, z: state.position.z };
  // The game's own test is made in the picture: the helmet hides a fish this close.
  const clear = p => Math.hypot(p.x - captain.x, p.z - captain.z) > 1.2;
  let time = 0;
  while (!state.caught && time < 90) {
    const dx = state.position.x - captain.x, dz = state.position.z - captain.z, d = Math.hypot(dx, dz);
    const step = Math.min(d, 3.4 / 60);
    if (d > .01) { captain.x += dx / d * step; captain.z += dz / d * step; }
    stepGurnard(state, entry, model, captain, 1 / 60, { clear });
    time += 1 / 60;
  }
  assert.ok(state.caught, `still ${state.progress} after ${time.toFixed(0)} s and ${state.attempts} flights`);
});
