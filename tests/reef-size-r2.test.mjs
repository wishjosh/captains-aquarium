import test from "node:test";
import assert from "node:assert/strict";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid44";
import {
  duelEntries, fishPlace, deltaAngle, blend, fishBodyClear, grouperRetreat,
  DUEL_PROFILES, newDuel, makeDuelPlan, advanceDuel, duelSignal, escapeClear, shyFish, schoolFormation, schoolMember,
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid44";
import { denPull } from "../site/studies/captain-dive/reef-grouper.mjs?v=kid44";
import { Outing, companionSize, JOIN_SECONDS } from "../site/studies/captain-dive/reef-companions.mjs?v=kid44";

const dt=1/60, grouper=duelEntries.find(e=>e.s===8);
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);

test("the grouper's entire sixty-second patrol clears the habitat without frame jumps",()=>{
  let p=fishPlace(grouper,0), face=heading(p,fishPlace(grouper,dt)), max=0, turn=0;
  for(let i=1;i<=3600;i++){
    const next=fishPlace(grouper,i*dt);
    const change=deltaAngle(face,heading(p,next))*blend(8,dt);
    turn=Math.max(turn,Math.abs(change));
    face+=change;
    assert.ok(fishBodyClear(next,face,reefSizes[8]), "fixed patrol intersects a reef obstacle");
    max=Math.max(max,distance(p,next));
    p=next;
  }
  assert.ok(max<=.02);
  assert.ok(turn<.02);
});

test("a full grouper duel holds its size all the way through warning, retreat, return and capture",()=>{
  for(let t=0;t<48;t+=.37){
    const start=fishPlace(grouper,t);
    const face=heading(start,fishPlace(grouper,t+dt)), refuge=denPull({...start,heading:face});
    let duel=newDuel(makeDuelPlan(()=>.43,null,DUEL_PROFILES.burrow));
    let signal=0,last=1,peak=0,returned=false,pose;
    while(!duel.outcome){
      duel=advanceDuel(duel,duel.phase==="calm",dt);
      signal+=(duelSignal(duel)-signal)*blend(9,dt);
      pose=grouperRetreat(start,face,refuge,signal,duel.elapsed,duel.fill);
      assert.ok(pose.scale>=.8 && Math.abs(pose.scale/last-1)<=.02);
      assert.ok(pose.radius*.96>=reefSizes[8].radius*pose.scale);
      assert.ok(pose.length>=pose.radius && fishBodyClear(pose,pose.heading,reefSizes[8]));
      last=pose.scale;
      peak=Math.max(peak,pose.travel);
      returned ||= peak>.9 && pose.travel<.01;
    }
    assert.equal(duel.outcome,"caught");
    assert.ok(returned);
    const f={s:8,heading:pose.heading,node:{position:pose}};
    const outing=new Outing();
    assert.ok(outing.join(f,duel.elapsed));
    assert.equal(f.orb.scale,last);
    assert.equal(distance(f.orb,pose),0);
  }
});

test("large fish start at sea scale and ease into the companion bubble over 0.42 seconds",()=>{
  for(const s of [8,9]){
    const f={s,heading:0,node:{position:{x:0,y:-1,z:0}}}, outing=new Outing();
    outing.join(f,0);
    assert.equal(companionSize(f.orb,0,0).scale,1);
    let last=1;
    for(let i=0;i<=Math.ceil(JOIN_SECONDS/dt)+1;i++){
      const age=i*dt, pose=companionSize(f.orb,age,0);
      const bob=.039*(Math.min(1,age/JOIN_SECONDS)**2)*(3-2*Math.min(1,age/JOIN_SECONDS));
      assert.ok(pose.scale<=last && last-pose.scale<.05);
      assert.ok(pose.radius*.96+1e-10>=reefSizes[s].radius*pose.scale+bob);
      last=pose.scale;
    }
    assert.ok(last<.5);
  }
});

test("the schools keep every assigned fish on a safe visible route without per-frame hiding",()=>{
  let count=0;
  for(const e of duelEntries.filter(e=>e.school)){
    const slots=schoolFormation(e);
    assert.equal(slots.length,e.school.length);
    count+=slots.length;
    for(let i=0;i<600;i++){
      const t=i/30, home=fishPlace(e,t);
      const members=slots.map(s=>schoolMember(home,s,t));
      assert.equal(members.length,e.school.length);
      assert.ok(members.every(p=>fishBodyClear(p,0,{width:.35,below:.19,front:.35,tail:.35})));
    }
  }
  assert.equal(count,27);
});

test("startled stripeys, cardinals and opaleyes keep moving inside the escape margin on long escapes",()=>{
  for(const e of duelEntries.filter(e=>[4,6,7].includes(e.s))){
    const home=fishPlace(e,0);
    let p=home, face=heading(p,fishPlace(e,dt)), patrol={time:0}, moved=0;
    for(let i=0;i<600;i++){
      const captain={x:p.x-1.4*Math.sin(face),z:p.z-1.4*Math.cos(face)};
      patrol=shyFish(e,patrol,captain,dt,face);
      const q=patrol.position;
      if(distance(p,q)>.0003){
        face+=deltaAngle(face,heading(p,q))*blend(8,dt);
        moved++;
      }
      assert.ok(escapeClear(p,q,e.s));
      assert.ok(fishBodyClear(q,face,reefSizes[e.s]));
      p=q;
    }
    assert.ok(moved>=570,`species ${e.s}: moved ${moved}/600`);
  }
});

