import test from "node:test";
import assert from "node:assert/strict";
import { HALF_WIDTH, LIMIT_Z, FOREST_EDGE, RADIO_Z, zones, zAt, offshore, bedDepth, routeDepth,
  urchins, brightRock, plungeAt, rocks, bottom } from "../site/studies/captain-dive/reef-sea.mjs?v=kid27";
import { BUOYS, HOME, DEEP_BUOY, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid27";
import { BOWL, bowlPlace } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid27";
import { showRadio, showMemo, story, forestSwim } from "../site/studies/captain-dive/reef-story.mjs?v=kid27";
const previous=globalThis.location;
globalThis.location={search:"?who=kid"};
const m=await import("../site/studies/captain-dive/reef-motion.mjs?sea-test");
if(previous===undefined)delete globalThis.location;
else globalThis.location=previous;

test("the map and the local seabed agree on both sides of the island",()=>{
  assert.deepEqual([HALF_WIDTH,offshore(LIMIT_Z)],[33,135]);
  assert.deepEqual(zones.map(z=>z[0]),[0,16,35,52,85,112]);
  assert.equal(urchins.length,7);
  assert.ok(urchins.every(([x,d])=>brightRock(x,zAt(d))));
  for(let x=-33;x<=33;x++){
    for(let d=0;d<=135;d+=.25){
      const floor=bedDepth(x,d), route=routeDepth(zAt(d),x);
      assert.ok(route<=24 && floor<=30);
      if(d>=5)assert.ok(floor-route>1.37);
      if(d<=16)assert.ok(floor<=5);
      if(d>=35&&d<=52)assert.ok(floor>=6&&floor<=7);
      if(d>=56&&d<=85)assert.ok(floor>=8&&floor<=10);
      if(d>=85&&d<=112)assert.ok(floor>=10&&floor<=20);
      if(d>=112)assert.ok(floor>=20&&floor<=30);
    }
  }
  assert.equal(bedDepth(0,135),30);
  assert.equal(routeDepth(LIMIT_Z),24);
  assert.ok(bedDepth(0,24)<5&&bedDepth(-12,24)>6);
  assert.ok(bedDepth(-22,100)>bedDepth(22,100)+3);
  assert.equal(plungeAt(-22,zAt(96)),1);
  assert.equal(plungeAt(22,zAt(96)),0);
  // Swim sideways across a depth contour. No jump or tunnelling through the slope.
  const z=zAt(100),p={...m.newSwimmer(),x:-22,z,y:-routeDepth(z,-22)};
  for(let i=0;i<370;i++){
    const y=p.y;
    m.swimFromBoat(p,1,0,1/60);
    assert.ok(Math.abs(p.y-y)<.12 && p.y-bottom(p.x,p.z)>1.37);
  }
  assert.ok(p.x>-12 && Math.abs(p.y+routeDepth(z,p.x))<.01);
});

test("swimming patrols stay in their depth bands and the grouper waits at the deep mouth",()=>{
  const bands=[[16,35,2,6],[16,35,3,7],[16,35,5,7],[79,85,7,10],[0,16,2,5],
    [16,35,1,6],[16,35,3,7],[0,16,1,5],[112,135,22,24],[52,85,6,10]];
  assert.equal(new Set(m.duelEntries.map(e=>e.s)).size,11);
  for(const e of m.duelEntries.filter(e=>e.s!==10)) for(let i=0;i<360;i++){
    const f=m.fishPlace(e,i*.1),[a,b,min,max]=bands[e.s];
    assert.ok(offshore(f.z)>=a&&offshore(f.z)<b&&-f.y>=min&&-f.y<=max, String(e.s));
    assert.ok(m.fishClear(f,f,e.s));
  }
});

test("old flags survive, but the new rock note and radio are each seen once",()=>{
  const old=m.initialRecord({counts:[1,1,1,0,1,1],giftSeen:true,whiteRadioSeen:true,whiteMemoSeen:true});
  assert.ok(showMemo(old,zAt(18),0));
  assert.equal(offshore(FOREST_EDGE),52);
  assert.equal(offshore(RADIO_Z),57);
  assert.equal(story.question,"아까 허연 바위 봤지? 그 아래엔 감태가 남아 있더냐? 내가 어릴 땐 저 위에도 무성했는데….");
  assert.ok(!showRadio(old,zAt(56.99))&&showRadio(old,zAt(57)));
  const saved=m.registerReturn({...old,rockMemoSeen:true,kelpRadioSeen:true},[8]);
  assert.ok(!showRadio(saved,zAt(58))&&!showMemo(saved,zAt(18),0)&&saved.whiteMemoSeen);
  for(let x=-33;x<=33;x+=1){
    let p={...m.newSwimmer(),x,z:FOREST_EDGE+.1,y:-5.17};
    for(let i=0;i<35;i++)p=forestSwim(p,0,-1,.025);
    assert.equal(p.z,FOREST_EDGE);
  }
});

test("the three moorings, full crossing and return clear the reef above and below water",()=>{
  assert.deepEqual(BUOYS.map(h=>[h.x,offshore(h.z)]),[[-2,15],[-10,75],[-21,124]]);
  for(const b of BUOYS)for(const [x,z,w,r] of rocks)
    assert.ok(Math.hypot((x-b.x)/(w+1.16),(z-b.z)/(r+1.16))>1);
  const route=new BoatRoute(m.boatPlace);
  for(const goal of [BUOYS[1],DEEP_BUOY,BUOYS[1],HOME,DEEP_BUOY,HOME]){
    for(let i=0;i<720;i++){
      route.follow(goal,1/60);
      const c=bowlPlace(route,i/60);
      for(const [x,z,w,r,h] of rocks){
        const top=bottom(x,z)+h;
        const clearance=p=>Math.hypot(Math.max(0,Math.abs(x-p.x)-1.3*w),Math.max(0,Math.abs(z-p.z)-1.3*r));
        assert.ok(top<-.95||clearance(route)>3.8);
        assert.ok(Math.hypot(clearance(c),Math.max(0,c.y-top))>BOWL.radius);
      }
    }
    assert.ok(!route.moving&&route.target===goal);
  }
});
