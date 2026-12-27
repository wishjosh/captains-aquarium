import test from "node:test";
import assert from "node:assert/strict";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid53";
import { GURNARD_ID, reefSpecies, speciesIdFrom } from "../site/studies/captain-dive/reef-species.mjs?v=kid53";
import { initialRecord, inTrackRange, DUEL_REACH, DUEL_HALF_ANGLES, TRACK_SECONDS } from "../site/studies/captain-dive/reef-motion.mjs?v=kid53";
import { GOAL, forestSpecies, seaOpen } from "../site/studies/captain-dive/reef-story.mjs?v=kid53";
import { openingTank, tankCollection, tanks, tankSummary } from "../site/studies/captain-dive/tank-rules.mjs?v=kid53";
import { GURNARD, gurnardCanTrack, gurnardClear, gurnardResidents, gurnardSpread, newGurnard, stepGurnard } from "../site/studies/captain-dive/reef-gurnard.mjs?v=kid53";
import { bottom, corals, offshore, rocks, zAt } from "../site/studies/captain-dive/reef-sea.mjs?v=kid53";
import { createGurnard } from "../site/studies/faceted-habitat/gurnard-model.mjs?v=kid53";
import { Outing } from "../site/studies/captain-dive/reef-companions.mjs?v=kid53";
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

test("a seabed resident pauses, rises before tracking can begin, swims and lands", () => {
  const fish = createGurnard({ length: reefSizes[GURNARD_ID].length });
  const model = fish.userData, entry = gurnardResidents[0];
  const state = newGurnard(entry,model.footY), start = state.position;
  const dt = 1 / 60;
  for (let i=0; i<60; i++) stepGurnard(state,entry,model,null,dt);
  const walk = model.strideLength/model.strideDuration;
  assert.ok(Math.abs(Math.abs(state.angle-entry.angle)*entry.radius-walk)<1e-9);
  assert.equal(state.position.y,start.y);
  assert.ok(!gurnardCanTrack(state));
  for (let i=0; i<270; i++) stepGurnard(state,entry,model,null,dt);
  const paused = state.clock;
  stepGurnard(state,entry,model,null,dt);
  assert.equal(state.clock,paused);
  const approach = () => ({ ...state.position, y:state.position.y+1.8, z:state.position.z+2.3 });
  for (let i=0; i<64; i++) stepGurnard(state,entry,model,approach(),dt);
  assert.ok(state.position.y>start.y && state.position.y<start.y+GURNARD.rise);
  assert.ok(!gurnardCanTrack(state));
  const outing = new Outing();
  let followed = 0;
  for (let i=0; i<120; i++) {
    const captain = approach();
    stepGurnard(state,entry,model,captain,dt);
    const dx = state.position.x-captain.x, dz = state.position.z-captain.z;
    if (gurnardCanTrack(state) && inTrackRange("duel",dx,dz,Math.atan2(dx,-dz),DUEL_REACH,DUEL_HALF_ANGLES[GURNARD_ID]))
      followed += dt;
  }
  assert.ok(followed >= TRACK_SECONDS);
  assert.ok(outing.join({s:GURNARD_ID, node:{position:state.position}},0));
  assert.ok(Math.abs(state.position.y-start.y-GURNARD.rise)<1e-9);
  stepGurnard(state,entry,model,null,dt);
  assert.ok(!gurnardCanTrack(state));
  for (let i=0; i<90; i++) stepGurnard(state,entry,model,null,dt);
  assert.equal(state.position.y,start.y);
  assert.equal(gurnardSpread(state),0);
  fish.userData.dispose();
});

test("both resident paths and their posed vertices stay clear of the bed, rocks and coral", () => {
  const fish = createGurnard({ length: reefSizes[GURNARD_ID].length });
  const model = fish.userData, v = new T.Vector3();
  for (const entry of gurnardResidents) {
    const state = newGurnard(entry,model.footY);
    for (let i=0; i<1350; i++) {
      const from = state.position;
      const captain = i>360 && i<830 ? {...from,y:from.y+1} : null;
      stepGurnard(state,entry,model,captain,1/30);
      assert.ok(gurnardClear(from,state.position));
      if (i%9) continue;
      const {x,y,z,heading} = state.position;
      assert.equal(bottom(x,z),-24.7);
      fish.position.set(x,y,z);
      fish.rotation.y = heading;
      model.setTime(state.clock,gurnardSpread(state));
      fish.updateMatrixWorld(true);
      fish.traverse(node => {
        if (!node.isMesh) return;
        const vertices = node.geometry.attributes.position;
        for (let j=0; j<vertices.count; j++) {
          v.fromBufferAttribute(vertices,j).applyMatrix4(node.matrixWorld);
          assert.ok(v.y>=bottom(v.x,v.z)-.012, node.name);
          assert.ok(rocks.every(([rx,rz,w,r])=>Math.hypot((v.x-rx)/w,(v.z-rz)/r)>1));
          assert.ok(corals.every(([cx,d,w,r])=>Math.hypot((v.x-cx)/(w+.32),(offshore(v.z)-d)/(r+.32))>1));
        }
      });
    }
  }
  const ob = { x: -6, z:zAt(121) };
  assert.ok(!gurnardClear({ ...ob,x: -10 },ob));
  assert.ok(!gurnardClear({ x:1,z:zAt(123) },{ x:1,z:zAt(136) }));
  fish.userData.dispose();
});

