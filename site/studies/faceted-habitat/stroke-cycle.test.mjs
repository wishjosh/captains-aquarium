import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PULLOUT,backHand,STROKE_PERIOD,strokePose,pulloutAngles,travelPitch} from './stroke-cycle.mjs';
import {GLTFLoader} from './runtime/vendor/GLTFLoader.js';
import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {Swimmer} from './captain-swim.mjs';
const pose=u=>strokePose(u*2*Math.PI);
test('the optional frog mode keeps the previous wave and heel sweep',()=>{
 const pose=u=>strokePose(u*2*Math.PI,true);
 assert.equal(STROKE_PERIOD,1.8);
 for(const u of [.05,.1,.20]){assert.equal(pose(u).stage,'reach');assert.equal(pose(u).kick,0);}
 for(const u of [.44,.46,.55,.699]){assert.equal(pose(u).stage,'glide');assert.deepEqual(pose(u).hand,PULLOUT.arm.hip);}
 assert.equal(pose(.66).kick,0);
 assert.equal(pose(.70).stage,'recover');
 // Arms are fully forward before the kick starts, and the kick ends the cycle.
 for(const u of [.94,.97,.999])assert.ok(Math.hypot(...pose(u).hand.map((x,i)=>x-PULLOUT.arm.reach[i]))<1e-9);
 assert.equal(pose(.75).frog,0);assert.equal(pose(.915).frog,1);assert.ok(pose(.94).frog>.9);
 // Knees are straight at .985 while the legs are still apart; they shut in the next glide.
 assert.equal(pose(.985).frog,0);assert.ok(pose(.985).open>.6);assert.ok(pose(.02).open>0);assert.equal(pose(.04).open,0);
 for(let i=0;i<1000;i++){
  const u=i/1000,p=pose(u),a=pulloutAngles(p);
  assert.equal(p.wave>1e-9,u>.205&&u<.505);
  assert.equal(p.frog>1e-9,u>.76&&u<.985);
  assert.equal(p.open>1e-9,u>.76||u<.04);
  assert.ok(a.thigh>=a.calf-1e-10);
  if(!p.frog)assert.ok(a.thigh-a.calf<=25*Math.PI/180+1e-10);
 }
});
test('the default pull and extension each drive a wave with legs together',()=>{
 assert.equal(PULLOUT.useFrog,false);
 assert.equal(pose(.34).wave,1);
 assert.equal(pose(.85).wave,PULLOUT.second.strength);
 let pulses=0,previous=0;
 for(let i=0;i<=1000;i++){
  const p=pose(i/1000),a=pulloutAngles(p);
  if(p.wave>0&&!previous)pulses++;
  previous=p.wave;
  assert.equal(p.frog+p.open,0);
  assert.ok(a.spread<0&&a.turnout===0&&a.thigh>=a.calf);
  if(i>975||i<205)assert.equal(p.kick,0);
 }
 assert.equal(pulses,2);
});
test('hand and joint angles stay continuous at all boundaries and wrap',()=>{
 for(const u of [0,.04,.205,.22,.30,.44,.505,.675,.70,.975,.76,.84,.90,.93,.94,.955,.985,1]){
  const a=pose(u-1e-6),b=pose(u+1e-6);
  assert.ok(Math.hypot(...a.hand.map((x,i)=>x-b.hand[i]))<.001);
  for(const [key,v] of Object.entries(pulloutAngles(a)))assert.ok(Math.abs(v-pulloutAngles(b)[key])<.001,key);
 }
});
test('hands fold beneath chest on the way forward',()=>{
 for(let u=.70;u<=1;u+=.01)assert.ok(pose(u).hand[0]<=.30);
 assert.ok(pose(.80).hand[2]>.40);
});
async function loadStick(){
 const raw=fs.readFileSync(new URL('./runtime/assets/pirate/stick.gltf',import.meta.url));
 const asset=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
 return new Swimmer(asset,new T.Scene());
}
const state={position:[0,4,0],heading:.6,velocity:[0,0,-3.05],forwardSpeed:3.05,cruise:1,time:1,turnRate:0,state:'swim'};
test('real PolyOne rig keeps shoulder steady and the visible leg ends follow ankle and toe',async()=>{
 const s=await loadStick(),mesh=s.actor.getObjectByName('SM_StickMan');
 assert.equal(s.period,1.8);
 assert.equal(mesh.material.color.getHex(),0xc9cfd1);
 assert.equal(mesh.material.roughness,.9);assert.equal(mesh.material.metalness,0);
 assert.equal(s.equipment.motor.visible,false);assert.equal(s.equipment.perch.visible,false);
 const {skinIndex,skinWeight}=mesh.geometry.attributes;
 const driven=new Set();
 for(let i=0;i<skinIndex.count;i++){
  let sum=0;
  for(let j=0;j<4;j++){
   const w=skinWeight.getComponent(i,j);
   sum+=w;if(w>0)driven.add(mesh.skeleton.bones[skinIndex.getComponent(i,j)].name);
  }
  assert.ok(Math.abs(sum-1)<.0001);
 }
 for(const key of ['FootL','FootR','ToeL','ToeR'])assert.ok(driven.has(key));
 s.swimAmount=1;s.lean=Math.PI/2;
 const local=n=>s.tilt.worldToLocal(s.bones[n].getWorldPosition(new T.Vector3()));
 let speed=0,at=0,prior=0;
 const shoulders=[],knees=[],feet=[];
 for(let i=0;i<=200;i++){
  s.phase=i/200*2*Math.PI;s.update(0,state);
  const ankle=local('FootL'),tip=local('ToeL');
  assert.ok(Math.abs(ankle.z-local('FootR').z)<.003);
  shoulders.push(local('UpperArmL').z);knees.push(local('LowerLegL').z);feet.push(ankle.z);
  if(i>0&&i<=100&&tip.z-prior>speed){speed=tip.z-prior;at=i/200;}
  prior=tip.z;
  assert.ok(Math.abs(ankle.x)<.10&&Math.abs(tip.x)<.10);
 }
 const span=xs=>Math.max(...xs)-Math.min(...xs);
 assert.ok(span(shoulders)<.05&&span(knees)>.3&&span(feet)>.60);
 assert.ok(at>.365&&at<.415);
});
test('look half-life, ascent, dive, trail, turns and reverse stay finite',async()=>{
 const s=await loadStick();
 s.autoLook=true;
 s.update(.16,{...state,time:7.8});assert.ok(Math.abs(s.look-.5)<1e-6);
 s.update(.16,{...state,time:9.2});assert.ok(Math.abs(s.look-.25)<1e-6);
 s.autoLook=false;
 for(const vy of [1,-1,0]){
  for(let i=0;i<60;i++)s.update(1/60,{...state,time:10+i/60,velocity:[0,vy,0],turnRate:-1,forwardSpeed:-.45});
  if(vy===1)assert.ok(s.look>.9);
  if(vy===-1)assert.ok(s.depth.dive>.9&&s.depth.trail>.6);
  assert.ok(Object.values(s.bones).every(b=>b.matrixWorld.elements.every(Number.isFinite)));
 }
});
test('near the buoy the stroke gives way to reaching arms and a small dolphin kick',async()=>{
 const s=await loadStick();
 const far={...state,position:[0,4,0],buoy:[0,-20]},near={...state,position:[0,4,0],buoy:[0,-2]};
 for(let i=0;i<120;i++)s.update(1/60,{...far,time:i/60});
 assert.ok(s.approach<1e-6);
 for(let i=0;i<120;i++)s.update(1/60,{...near,velocity:[0,0,3.05],time:2+i/60});
 assert.ok(s.approach<1e-6,'swimming away');
 const local=n=>s.tilt.worldToLocal(s.bones[n].getWorldPosition(new T.Vector3()));
 const gap=[],toe=[];
 for(let i=0;i<180;i++){s.update(1/60,{...near,time:4+i/60});if(i>=120){gap.push(local('FootL').z-local('FootR').z);toe.push(local('ToeL').z);}}
 assert.ok(s.approach>.99);assert.equal(s.phase,0);
 const hand=local('Middle1L');
 assert.ok(hand.y>1.1&&Math.abs(hand.z)<.2,'arms stay forward');
 assert.ok(gap.every(d=>Math.abs(d)<.003));
 assert.ok(Math.max(...toe)-Math.min(...toe)>.20);
 assert.ok(Object.values(s.bones).every(b=>b.matrixWorld.elements.every(Number.isFinite)));
});
test('vertical and diagonal travel point the whole body along motion',()=>{assert.ok(travelPitch(0,.7)<.1);assert.ok(travelPitch(0,-.7)>2.5);assert.ok(travelPitch(2,.7)>.5&&travelPitch(2,.7)<Math.PI/2);assert.ok(travelPitch(2,-.7)>Math.PI/2);});

test('stick rises before the rope and keeps reaching through the start of ascent',async()=>{
 const s=await loadStick();
 s.root.scale.setScalar(1.25);
 const w={...state,heading:0,buoy:[0,0]};
 for(let i=0;i<90;i++)s.update(.025,{...w,time:1+i*.025,position:[0,4,Math.max(.91,6-i*.0877)]});
 const wrist=s.bones.Middle1L.getWorldPosition(new T.Vector3());
 assert.ok(s.stand>.99&&s.tilt.rotation.x<.12&&Math.abs(wrist.z)<.2);
 s.update(.025,{...w,time:3.25,position:[0,4,.91],rope:.02,velocity:[0,.5,0]});
 assert.ok(s.stand>.96&&s.tilt.rotation.x<.12);
});
test('a flick lifts the torso while a sustained forward stroke recovers',async()=>{
 const s=await loadStick();
 for(let i=0;i<60;i++)s.update(.025,state);
 for(let i=0;i<8;i++)s.update(.025,{...state,velocity:[0,0,1.33],forwardSpeed:-1.33,cruise:.38});
 assert.ok(s.back>.9&&Math.abs(s.tilt.rotation.x)<.15);
 for(let i=0;i<60;i++)s.update(.025,state);
 assert.ok(s.back<.01&&s.tilt.rotation.x>1.5);
});

test('backstroke extends both hands from the chest and recovers with alternating legs',async()=>{
 const {push,recover,chest,reach,fold}=PULLOUT.back;
 for(const [t,expected] of [[0,chest],[push,reach],[push+recover/2,fold],[push+recover,chest]]){
  assert.ok(backHand(t).every((v,i)=>Math.abs(v-expected[i])<1e-6));
 }
 const s=await loadStick(),legs=[];
 const local=n=>s.tilt.worldToLocal(s.bones[n].getWorldPosition(new T.Vector3()));
 for(let i=0;i<60;i++){
  s.update(1/60,{...state,time:i/60,velocity:[0,0,1.33],forwardSpeed:-1.33,cruise:.38});
  legs.push(local('ToeL').z-local('ToeR').z);
  if(i===12)for(const side of ['L','R']){
   const h=local('Middle1'+side);
   assert.ok(h.z>.62&&Math.abs(h.x)>.33);
  }
 }
 assert.ok(Math.min(...legs)<-.65&&Math.max(...legs)>.65);
});

test('both hands stay on the home and deep ropes until the surface transfer',async()=>{
 const saved=globalThis.location;
 try{
  globalThis.location={search:'?who=stick'};
  const m=await import('../captain-dive/reef-motion.mjs?rope-test');
  const s=await loadStick();
  s.root.scale.setScalar(m.CAPTAIN.scale);
  for(const h of [m.HOME,m.DEEP_BUOY]){
   for(const r of [m.BOAT.ropeRadius,m.BRAKE.ring-.001]){
    for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     const start={...m.newSwimmer(),x:h.x+r*Math.cos(a),z:h.z+r*Math.sin(a),y:-m.routeDepth(h.z)};
     const duration=m.riseSeconds(-start.y);
     let held=0;
     for(let i=0;i<=Math.ceil(duration*30);i++){
      const time=Math.min(i/30,duration),p=m.upRope(start,h,time);
      s.update(1/30,{...state,time:1+time,position:[p.x,p.y,p.z],heading:p.heading,
       velocity:[0,p.vy,0],forwardSpeed:0,cruise:0,buoy:[h.x,h.z],rope:p.rope,release:p.release});
      if(p.release>0){
       assert.ok(p.y>-.8,'do not let go at depth');
       continue;
      }
      held++;
      for(const side of ['L','R']){
       const hand=s.bones['Middle1'+side].getWorldPosition(new T.Vector3());
       const d=Math.hypot(hand.x-h.x,hand.z-h.z);
       assert.ok(d<.034,'hand misses line at '+h.z+' after '+time+'s: '+d);
      }
     }
     assert.ok(held/30>=duration-.56);
     assert.ok(s.stand<.01);
    }
   }
  }
 }finally{
  if(saved===undefined)delete globalThis.location;else globalThis.location=saved;
 }
});
