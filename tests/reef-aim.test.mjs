import { test } from "node:test";
import assert from "node:assert/strict";
import { stickMode, swimGain, steerFine, nudge } from "../site/studies/captain-dive/reef-aim.mjs?v=kid71";
import { STICK_RANGE } from "../site/studies/captain-dive/reef-controls.mjs?v=kid71";
import { newSwimmer, swimFromBoat, deltaAngle } from "../site/studies/captain-dive/reef-motion.mjs?v=kid71";
const rad = Math.PI / 180;
const swimmer = () => ({ ...newSwimmer(), x:0, z:-4, y:-4, heading:0 });
test("a thumb has a dead zone and a hysteresis band between aiming and swimming", () => {
  assert.deepEqual([6.99,7,21.99,22,48].map(r=>stickMode(r)),["idle","turn","turn","swim","swim"]);
  assert.equal(stickMode(18.16,true),"swim");
  assert.equal(stickMode(18.14,true),"turn");
  const a=swimmer(), b=swimmer();
  for (const [r,p] of [[7,a],[21,b]]) {
    for(let i=0;i<20;i++){
      assert.ok(steerFine(p,r/STICK_RANGE,0,1/60));
      swimFromBoat(p,0,0,1/60);
    }
    assert.deepEqual([p.x,p.z,p.reverse],[0,-4,false]);
  }
  assert.ok(b.heading > 2*a.heading);
  assert.equal(steerFine(b,1,0,1/60),false);
  swimFromBoat(b,1,0,1/60);
  assert.ok(b.x>0 && b.x<.1);
});
test("stationary aim starts slower and builds speed near the swim threshold", () => {
  for(const [pixels,degrees] of [[7,16],[14.5,38.25],[21.99,104.8814]]){
    const p=swimmer();
    steerFine(p,pixels/STICK_RANGE,0,1/60);
    assert.ok(p.heading>0 && p.heading*60/rad<degrees*.3);
    for(let i=0;i<80;i++) {
      p.heading=0;
      p.aimBase=0;
      steerFine(p,pixels/STICK_RANGE,0,1/60);
    }
    assert.ok(Math.abs(p.heading*60/rad-degrees)<.004);
    assert.equal(p.fastTurn,degrees>75);
  }
});
test("swim thrust at both thresholds and at full reach stays proportional",()=>{
  for(const [pixels,speed] of [[18.15,.33],[22,.4],[35,.7],[48,1]]){
    const r=pixels/STICK_RANGE;
    assert.ok(Math.abs(r*swimGain(r)-speed)<1e-8);
  }
});
test("a short rear flick outside the aiming band still backs away", () => {
  const p=swimmer();
  for(let i=0;i<12;i++){
    assert.equal(steerFine(p,0,1,1/60),false);
    swimFromBoat(p,0,1,1/60);
  }
  assert.ok(p.reverse && p.z>-4 && p.heading===0);
  const q=swimmer();
  assert.ok(steerFine(q,0,10/STICK_RANGE,.1));
  assert.ok(Math.abs(q.heading)>0 && !q.reverse && q.z===-4);
});
test("edge help respects the species angle, stops at three degrees and does not chase", () => {
  for(const half of [12,13,21])for(const sign of [1,-1]){
    const p={heading:Math.PI, aimBase:Math.PI};
    const aim=angle=>nudge(p,Math.PI+sign*angle*rad,half*rad,1/60);
    aim(half-.5);aim(half+3.1);
    assert.equal(p.heading,Math.PI);
    for(let i=0;i<25;i++)aim(half+2);
    const d=deltaAngle(Math.PI,p.heading)*sign/rad;
    assert.ok(d>=2-1e-8 && d<=2.16);
    for(let i=0;i<160;i++)aim(half+2+i*.1);
    assert.ok(Math.abs(deltaAngle(Math.PI,p.heading))<=3*rad+1e-8);
    const q={heading:0,aimBase:0,fastTurn:true};
    nudge(q,(half+2)*rad,half*rad,.1);
    assert.equal(q.heading,0);
  }
});
