import test from "node:test";
import assert from "node:assert/strict";
import { STINGRAY_TUCKED_RADIUS } from "../site/studies/captain-dive/reef-size.mjs?v=kid74";
import { reefSizes, schoolSize, bubbleFishScale, holdBubbleScale, puffBubble, puffRadius } from "../site/studies/captain-dive/reef-size.mjs?v=kid74";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid74";
import { duelEntries, fishPlace, fishBodyClear, clearResident, grouperRetreat } from "../site/studies/captain-dive/reef-motion.mjs?v=kid74";
import { denPull } from "../site/studies/captain-dive/reef-grouper.mjs?v=kid74";
import { bowlSlot } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid74";
import { transfer } from "../site/studies/captain-dive/reef-companions.mjs?v=kid74";
import { createGurnard } from "../site/studies/faceted-habitat/gurnard-model.mjs?v=kid74";
import { newGurnard, stepGurnard, gurnardSpread, gurnardResidents } from "../site/studies/captain-dive/reef-gurnard.mjs?v=kid74";

import { bottom, rocks, corals, offshore } from "../site/studies/captain-dive/reef-sea.mjs?v=kid74";
import { Vector3 } from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

test("sea lengths apply the approved multipliers and keep the tank sizes independent", () => {
  assert.deepEqual(reefSizes.map(s=>+s.length.toFixed(2)),[1.12,.98,1.66,1.38,1.03,.93,.99,1.35,2.06,2.21,1.56,1.75,3.12,1.34,2.29,1.05]);
  assert.deepEqual(reefSizes.slice(0,10).map(s=>s.scale),[1.15,.94,1.15,1.08,1.15,1.15,1.15,1.15,1.15,1.15]);
  assert.equal(schoolSize,1.15);
});

test("the slimmed damselfish and cardinalfish are longer for the same body, and still shorter than the stripey", () => {
  // Slimmed on 2026-12-25: the length was reset so the body volume still matches the weight.
  const [damsel, cardinal, stripey] = [5, 6, 4].map(id => reefSizes[id]);
  assert.ok(damsel.length < cardinal.length && cardinal.length < stripey.length);
  for (const body of [damsel, cardinal]) assert.ok(body.radius >= body.tail && body.tail > body.front && body.width < body.front);
});

test("all species fit through joining, following, flying and seating in the bowl", () => {
  const route = {x:-2,z:6,yaw:0};
  for (const [id, b] of reefSizes.entries()) {
    function check(requested,radius,offset=0) {
      const fit = bubbleFishScale(id,requested,radius,offset);
      assert.ok(fit > 0 && fit <= requested);
      assert.ok(radius-offset-(id===12 ? STINGRAY_TUCKED_RADIUS : b.radius)*fit >= .04*radius-1e-10);
    }
    for (let i=0;i<=20;i++) {
      const age=i/20;
      const r=.76+(.51-.76)*age, scale=1+(.60-1)*age;
      check(scale,r,.065*scale);
      const flight=transfer({from:{x:2,y:-.24,z:0},depart:0,index:4,before:4},route,age*1.18);
      check(flight.scale,flight.radius,.065*flight.scale);
      for(let total=1;total<=13;total++) {
        const slot=bowlSlot(total-1,total,age*6);
        check(slot.scale,1,Math.hypot(slot.x,slot.y,slot.z));
      }
    }
  }
});

test("hold bubbles retain headroom when the puffer swells and the bream shakes", () => {
  for (let i=0;i<=100;i++) {
    const signal=i/100;
    const radius=.86+.07*signal, fit=holdBubbleScale(3,1,{x:radius,y:radius,z:radius});
    assert.ok(reefSizes[3].radius*fit <= .96*radius+1e-9);
    // The bubble makes room for the ball, and no more than that.
    const room=puffBubble(signal);
    assert.equal(holdBubbleScale(1,1,{x:room,y:room,z:room}),1);
    assert.ok(puffRadius(signal) <= .96*room+1e-9 && room < puffRadius(signal)/.96+.02);
  }
  assert.ok(puffBubble(1) < 1.16*puffBubble(0));
});

test("the enlarged bodies have clearance on the routes, with room to retreat at the den", () => {
  for(const e of duelEntries.filter(f=>f.s<10)) for(let t=0;t<48;t+=.075) {
    const p=fishPlace(e,t), q=fishPlace(e,t+.033);
    const heading=Math.atan2(q.x-p.x,q.z-p.z);
    assert.ok(clearResident(p,heading,e.s), `patrol ${e.s} at ${t.toFixed(2)}`);
    assert.ok(fishBodyClear(p,heading,reefSizes[e.s]));
    if(e.s!==8) continue;
    const f=grouperRetreat(p,heading,denPull({...p,heading}),1,t,.25);
    assert.ok(fishBodyClear(f,f.heading,reefSizes[8]), `retreat at ${t.toFixed(2)}`);
  }
  const fish=createGurnard({length:reefSizes[10].length});
  const vertex = new Vector3();
  for(const e of gurnardResidents) {
    const pose=newGurnard(e,fish.userData.footY);
    const start=pose.age;
    for(let frame=0;frame<670;frame++) {
      const captain=frame>=540 && frame<605 ? {...pose.position,y:pose.position.y+1} : null;
      stepGurnard(pose,e,fish.userData,captain,1/30);
      if(frame%12) continue;
      fish.position.copy(pose.position);
      fish.rotation.y=pose.position.heading;
      fish.userData.setTime(pose.clock,gurnardSpread(pose));
      fish.updateMatrixWorld(true);
      fish.traverse(node=>{
        if(!node.isMesh) return;
        const positions=node.geometry.attributes.position;
        for(let i=0;i<positions.count;i++) {
          vertex.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld);
          assert.ok(vertex.y>=bottom(vertex.x,vertex.z)-.012);
          assert.ok(corals.every(([x,d,w,r])=>Math.hypot((vertex.x-x)/(w+.32),(offshore(vertex.z)-d)/(r+.32))>1));
          assert.ok(rocks.every(([x,z,w,r,h]) => vertex.y>=bottom(x,z)+h ||
            Math.hypot((vertex.x-x)/w,(vertex.z-z)/r)>1));
        }
      });
    }
    assert.ok(pose.age>start && pose.clock>12);
    assert.equal(fish.userData.strideLength,reefSizes[10].length*.168);
  }
  fish.userData.dispose();
});

test("the real ocean card preserves sourced sizes and leaves the new species size blank", () => {
  assert.deepEqual(reefSpecies.map(s=>s.size),[
    "크면 17cm까지 자라요.","보통 15cm쯤이고, 크면 50cm까지 자라요.","크면 34cm까지 자라요.",
    "크면 80cm까지 자라요.","크면 16cm쯤까지 자라요.","크면 9cm까지 자라요.",
    "보통 8cm쯤이고, 크면 12cm까지 자라요.","크면 50cm까지 자라요.","보통 60cm쯤이고, 크면 136cm까지 자라요.",
    "크면 150cm까지 자라요.","크면 40cm까지 자라요.","보통 50cm쯤이고, 크면 78cm까지 자라요.", "크면 꼬리 끝까지 200cm쯤 돼요.",
    "보통 25cm쯤이고, 크면 35cm까지 자라요.",
    "보통 100cm쯤이고, 크면 190cm까지 자라요.",
    undefined,
  ]);
});

