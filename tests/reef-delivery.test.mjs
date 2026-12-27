import { SEASON } from "../site/studies/captain-dive/reef-season.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { bowlPlace, bowlSlot } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid52";
import { HOME, BUOYS, MIDDLE_BUOY, DEEP_BUOY, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid52";
import { diveAgain, DIP_SECONDS, boatPlace, duelEntries, fishPlace, schoolPlace, initialRecord, registerReturn } from "../site/studies/captain-dive/reef-motion.mjs?v=kid52";

import { Outing, FLIGHT, INTERVAL, surfaceSlot, transfer, followGroup } from "../site/studies/captain-dive/reef-companions.mjs?v=kid52";
import { needsGift, seaOpen, tripSize, forestSpecies, GOAL } from "../site/studies/captain-dive/reef-story.mjs?v=kid52";
import { asSubject } from "../site/studies/captain-dive/reef-species.mjs?v=kid52";

const fish = s => ({s,heading:0,node:{position:{x:0,y:-3,z:1}}});
test("a bubble follows its own surface arc to the actual bowl at every berth",()=>{
  for(const home of BUOYS) for(let i=0;i<GOAL;i++){
    const route = new BoatRoute(boatPlace);
    route.follow(home,20);
    const orb={index:i,from:surfaceSlot(home,i),depart:10+i*INTERVAL};
    const start=transfer(orb,route,orb.depart);
    assert.deepEqual([start.x,start.y,start.z],[orb.from.x,orb.from.y,orb.from.z]);
    let last=start;
    for(let j=1;j<=60;j++){
      const q=transfer(orb,route,orb.depart+j*FLIGHT/60);
      assert.ok(q.radius<last.radius && q.scale<last.scale && q.scale>0);
      if(j===30)assert.ok(q.y>1);
      last=q;
    }
    const end=bowlPlace(route,orb.depart+FLIGHT);
    assert.ok(Math.hypot(last.x-end.x,last.y-end.y,last.z-end.z)<1e-8);
  }
});
test("a moving boat and a shaking opponent cannot tow or spin a resting companion",()=>{
  const route=new BoatRoute(boatPlace), g=new Outing();
  const p={x:0,y:-3,z:-42,heading:0};
  const terrain={bottom:()=>-6};
  g.join(fish(1),0);
  for(let i=1;i<=250;i++)followGroup(g,p,i/60,1/60,terrain,[],{x:1},route);
  const orb=g.fish[0].orb, {heading,x,z}=orb;
  for(let i=251;i<=460;i++){
    route.follow(i<350?DEEP_BUOY:HOME,1/60);
    followGroup(g,p,i/60,1/60,terrain,[],{x:i%2?3:-3},route);
  }
  assert.ok(Math.hypot(x-orb.x,z-orb.z,heading-orb.heading)<1e-6);
  assert.equal(g.stored,0);
});
test("one trip has room for every animal of the mission, one per species",()=>{
  const counts=ids=>{const c=Array(14).fill(0);for(const i of ids)c[i]=1;return c;};
  const beyond=[...new Set(duelEntries.map(e=>e.s))].filter(s=>!forestSpecies.includes(s) && !SEASON.fish.away.includes(s));
  assert.equal(forestSpecies.length,7);assert.equal(beyond.length,7);
  // Near shore the room stays at seven however many are already in the note.
  for(const r of [{},{counts:counts([0])},{counts:counts(forestSpecies.slice(0,5))},
    {counts:counts(forestSpecies),awaitingBoard:true}])
    assert.equal(tripSize(initialRecord(r)),7);
  // An old record that was given the forest at five also counts the far sea.
  for(const r of [{counts:counts(forestSpecies)},{counts:counts(forestSpecies.slice(0,5)),giftSeen:true},
    {counts:Array(12).fill(1)}])
    assert.equal(tripSize(initialRecord(r)),7);
  for(const [ids,other] of [[forestSpecies,beyond[0]],[beyond,forestSpecies[0]]]){
    const g=new Outing(ids.length);
    for(const i of ids){
      assert.ok(!g.full);
      assert.ok(g.join(fish(i),0));assert.ok(!g.join(fish(i),1));
    }
    assert.equal(g.count,ids.length);assert.ok(g.full);
    assert.ok(!g.join(fish(other),3));
    assert.throws(()=>g.end(initialRecord()));
  }
});
test("seven bubbles keep apart at the surface",()=>{
  for(const home of BUOYS) for(let i=0;i<GOAL;i++) for(let j=0;j<i;j++){
    const a=surfaceSlot(home,i), b=surfaceSlot(home,j);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.95,[i,j].join());
  }
});
test("all seven near-shore fish come home in one trip and unlock on boarding",()=>{
  const g=new Outing(tripSize(initialRecord()));
  let r=initialRecord();
  for(const id of forestSpecies)assert.ok(g.join(fish(id),0));
  g.unload(10);
  for(let i=0;i<7;i++){assert.ok(!r.awaitingBoard);r=g.arrive(r,40);}
  assert.ok(!g.count&&r.awaitingBoard&&!seaOpen(r));
  const next=g.end(r);
  assert.ok(seaOpen(next)&&needsGift(next));assert.equal(tripSize(next),7);
});
test("save one arrival at a time, dive again with five free slots, board once to end and unlock",()=>{
  const g=new Outing(5);
  let r=initialRecord();
  for(const id of [0,1,2,4,5])g.join(fish(id),0);
  g.unload(10);
  for(let i=0;i<5;i++){
    const t=g.fish[i].orb.depart+FLIGHT;
    assert.equal(g.arrive(r,t-.001),null);
    assert.equal(r.counts.filter(Boolean).length,i);
    r=g.arrive(r,t);
    assert.equal(g.arrive(r,t),null);
    assert.equal(r.counts.filter(Boolean).length,i+1);
    assert.equal(g.count,4-i);assert.equal(g.fish[i].bowlSlot,i);
  }
  r=initialRecord(JSON.parse(JSON.stringify(r)));
  assert.ok(!seaOpen(r)&&!r.awaitingBoard&&!needsGift(r)&&!r.runs);
  assert.ok(!g.join(fish(0),20));
  for(const i of [3,6,7,8,9])assert.ok(g.join(fish(i),20));
  assert.ok(g.full);
  g.unload(30);
  while(g.count)r=g.arrive(r,40);
  assert.ok(!seaOpen(r)&&r.awaitingBoard&&!needsGift(r));
  const next=g.end(r);
  assert.ok(seaOpen(next)&&needsGift(next));assert.equal(next.runs,1);
  assert.deepEqual(next.counts,[...Array(10).fill(1), 0, 0, 0, 0, 0, 0]);
  assert.ok(new Outing().join(fish(0),0));
});
test("the second dive ends below and outside the return ring at that same float",()=>{
  for(const home of BUOYS){
    const p=diveAgain(home,DIP_SECONDS);
    const d=Math.hypot(p.x-home.x,p.z-home.z);
    assert.ok(d>2&&d<4&&p.y<-1.5);
  }
});
test("a closed forest keeps the boat at home even near the new buoy",()=>{
  const route=new BoatRoute(boatPlace);
  route.reset(true);
  for(const p of [{x:-29,z:-31},MIDDLE_BUOY,DEEP_BUOY]){
    route.follow(p,10);
    assert.ok(!route.moving&&route.target===HOME);
  }
  route.reset(false);route.follow(MIDDLE_BUOY,10);
  assert.ok(!route.moving&&route.target===MIDDLE_BUOY);
});

test("the middle line clears the patrols and their schools for a minute",()=>{
  const {x,z}=MIDDLE_BUOY;
  for (const e of duelEntries.filter(e=>e.s===9 || e.s===3)) {
    let gap=Infinity;
    for (let i=0;i<3600;i++) {
      const p=fishPlace(e,i/60);
      const young=(e.school??[]).map(([dx,dz])=>schoolPlace(p,e.s,dx,dz,i/30));
      for(const q of [p,...young])if(q)gap=Math.min(gap,Math.hypot(q.x-x,q.z-z));
    }
    console.log("middle line",e.s,gap);
    assert.ok(gap>4);
  }
});
test("the returning swimmer can double back through the line without pushing through the group",()=>{
  const group=new Outing(), p={x:0,y:-4,z:-5,heading:0};
  for(let i=0;i<GOAL;i++)group.join(fish(i),0);
  for(let i=0;i<480;i++){
    p.z+=i<240 ? -.07 : .07;
    if(i===240)p.heading=Math.PI;
    followGroup(group,p,i/60,1/60,{bottom:()=>-6},[]);
    if(i>60)for(const {orb} of group.fish){
      assert.ok(Math.hypot(orb.x-p.x,orb.z-p.z)>1.70);
      assert.ok(orb.y> -5.5&&Number.isFinite(orb.heading));
    }
  }
});

test("all slots fit the bowl and legacy study results still count repeated species", () => {
  for (let n = 1; n <= duelEntries.length; n++) {
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 5.62; t += 0.08) {
        const p = bowlSlot(i, n, t);
        assert.ok(Math.hypot(p.x, p.y, p.z) + 0.725 * p.scale < 1);
      }
    }
  }
  const next = registerReturn(initialRecord(), [2, 1, 2]);
  assert.equal(next.counts[2], 2);
  assert.equal(next.counts[1], 1);
});

test("the collection message uses the subject particle for each fish",()=>{
  assert.equal(asSubject("가시복"), "가시복이");
  assert.equal(asSubject("용치놀래기"), "용치놀래기가");
});
