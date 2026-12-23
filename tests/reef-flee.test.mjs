import test from "node:test";
import assert from "node:assert/strict";

// Use the production kid stroke, including its kick and glide.
globalThis.location = {search:"?who=kid"};
const m = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid37");
const {steerFine, swimGain} = await import("../site/studies/captain-dive/reef-aim.mjs?v=kid37");
delete globalThis.location;
const dt = 1/60;
function thumb(c, x, z, runner) {
  const r = Math.hypot(x,z);
  x /= Math.max(48,r);
  z /= Math.max(48,r);
  if (steerFine(c,x,z,dt,runner)) x=z=0;
  else if (c.driving && r<48) {
    const k = swimGain(r/48);
    x*=k;
    z*=k;
  }
  m.swimFromBoat(c,x,z,dt);
}

test("kid turns on an arc, resists jitter and can ease a pursuit into the aiming band", () => {
  const c = {...m.newSwimmer(),x:0,z:-5,y:-4};
  const runner = {x:5,z:-5};
  for (let i=0;i<60;i++) {
    thumb(c,48,0,runner);
    assert.ok(Math.abs(c.vx*Math.cos(c.heading)+c.vz*Math.sin(c.heading))<1e-7);
    if (i===20) assert.ok(c.heading<.9*Math.PI/2);
    if (i===35) assert.ok(c.heading>.9*Math.PI/2);
  }
  for (let i=0;i<60;i++) {
    thumb(c,48,3*Math.sin(i*Math.PI/5),runner);
    assert.ok(Math.abs(c.heading-Math.PI/2)<.015);
  }
  thumb(c,-10,0,runner);
  assert.ok(c.driving && !c.reverse);
  thumb(c,0,0,runner);
  assert.ok(!c.driving);
  thumb(c,10,0,runner);
  assert.ok(!c.driving);
});

test("a delayed thumb can follow each kind of escape, while release drains the gauge", () => {
  for (const s of [0,2,4,5,6,7]) {
    const e = m.duelEntries.find(entry=>entry.s===s);
    let patrol = {time:0}, p=m.fishPlace(e,0);
    const n=m.fishPlace(e,.03);
    let face=Math.atan2(n.x-p.x,n.z-p.z), fill=0, off=0, near=0, total=0;
    const anchor={};
    const c={...m.newSwimmer(),x:p.x,z:p.z+5.5,y:-m.routeDepth(p.z+5.5,p.x)};
    const angles=[];
    for(let i=0;i<1800 && fill<2.5;i++) {
      const x=p.x-c.x,z=p.z-c.z+(c.y-p.y)*13/13.6;
      const d=Math.hypot(x,z);
      const seen=!m.rockBlocksTrack(c,p);
      angles.push(seen ? Math.atan2(x,-z) : angles.at(-1) ?? 0);
      const a=angles[Math.max(0,i-21)];
      const runner=d<m.FOLLOW_TRACK.near ? p : null;
      thumb(c,48*Math.sin(a)+3*Math.sin(i*.6),-48*Math.cos(a)+3*Math.sin(i*.5),runner);
      c.offset+=(-m.routeDepth(c.z,c.x)-p.y-c.offset)*m.blend(4,dt);
      patrol=m.shyFish(e,patrol,c,dt,face);
      const q=patrol.position;
      face=patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
      p=q;
      if (e.school) {
        m.stepSchoolAnchor(anchor,p,m.fishPlace(e,patrol.time),face,dt);
        assert.ok(Math.hypot(anchor.x-p.x,anchor.z-p.z)<1.5,"school left behind for "+s);
      }
      if (i>90) {
        total++;
        const gap=Math.hypot(c.x-p.x,c.z-p.z);
        near+=Number(gap>=2.8 && gap<=4.4);
        assert.ok(gap>.8);
      }
      const inside=m.inTrackRange("duel",p.x-c.x,p.z-c.z+(c.y-p.y)*13/13.6,c.heading,m.FOLLOW_TRACK.reach,m.DUEL_HALF_ANGLES[s]);
      ({fill,off}=m.followTrackStep(fill,off,inside && !m.rockBlocksTrack(c,p) && c.driving,dt));
    }
    assert.ok(fill>=2.5 && near>total*.6,"species "+s);
    thumb(c,0,0,p);
    assert.ok(m.followTrackStep(1,0,true,.5,c.driving).fill<1);
    let resting=1;
    for(let i=0;i<360;i++) {
      patrol=m.shyFish(e,patrol,c,dt,face);
      const q=patrol.position;
      face=patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
      p=q;
      ({fill:resting,off}=m.followTrackStep(resting,off,true,dt,c.driving));
    }
    assert.equal(resting,0);
    assert.ok(Math.hypot(c.x-p.x,c.z-p.z)>m.FOLLOW_TRACK.reach,"waiting species "+s);
  }
});

test("full thrust lets the captain kick while each runner holds its own speed", () => {
  const quantile = (list, q) => list.sort((a,b)=>a-b)[Math.floor(q*(list.length-1))];
  let crossed = false;
  for (const s of [0,2,4,5,6,7]) {
    const e = m.duelEntries.find(entry=>entry.s===s);
    const origin = m.fishPlace(e,0), next = m.fishPlace(e,dt);
    let p = origin, patrol = {time:0}, face = Math.atan2(next.x-p.x,next.z-p.z);
    const c = {...m.newSwimmer(),x:p.x,z:p.z+4.5,y:-m.routeDepth(p.z+4.5,p.x)};
    const speed = [], acceleration = [], gap = [];
    let distance = 0;
    for (let i=0;i<240;i++) {
      const a = Math.atan2(p.x-c.x,c.z-p.z);
      const x=c.x, z=c.z;
      thumb(c,48*Math.sin(a),-48*Math.cos(a),p);
      distance += Math.hypot(c.x-x,c.z-z);
      patrol = m.shyFish(e,patrol,c,dt,face);
      const q = patrol.position;
      face = patrol.turnInPlace ?? face+m.deltaAngle(face,Math.atan2(q.x-p.x,q.z-p.z))*m.blend(8,dt);
      assert.ok(m.escapeClear(p,q,s));
      if (!m.fishClear(p,q,s)) crossed = true;
      if (i>=90) {
        const v = Math.hypot(q.x-p.x,q.z-p.z)/dt;
        if (speed.length) acceleration.push(Math.abs(v-speed.at(-1))/dt);
        speed.push(v);
        gap.push(Math.hypot(q.x-c.x,q.z-c.z));
      }
      p=q;
    }
    assert.ok(distance/4>=2.7,"slow captain "+s);
    assert.ok(quantile(speed,.9)<=1.4*quantile(speed,.5),"copied kick "+s);
    assert.ok(quantile(acceleration,.99)<=15,"abrupt acceleration "+s);
    assert.ok(quantile(gap,.9)-quantile(gap,.1)>.3,"rigid gap "+s);
    for (let i=0;i<720 && patrol.place;i++) {
      patrol = m.shyFish(e,patrol,null,dt,face);
      face = patrol.lastBearing;
    }
    assert.deepEqual(patrol.position,origin,"failed to return "+s);
  }
  assert.ok(crossed,"no excursion beyond a normal habitat");
});
