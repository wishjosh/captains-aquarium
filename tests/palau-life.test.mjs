import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { T, PART } from "../site/studies/faceted-habitat/yaeyama3-skin.mjs?v=kid67";
import { loadPalauLife } from "../site/studies/captain-dive/palau-life.mjs?v=kid67";
import { CAPTAIN } from "../site/studies/captain-dive/reef-motion.mjs?v=kid67";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid67";
import { OUT, clipAt } from "../site/studies/captain-dive/palau-swim-rules.mjs?v=kid67";

// Load real, local CC0 motion tracks and the Nagi skeleton with no web server.
globalThis.ProgressEvent ??= class extends Event {
  constructor(type, init) { super(type); Object.assign(this,init); }
};
const fetched=[], original=globalThis.fetch;
globalThis.fetch=async request=>{
  const url=request.url??String(request);
  fetched.push(url);
  return new Response(readFileSync(fileURLToPath(url)));
};
const fish=["wrasse","snapper","bumphead","soldier","mandarin"];
const makeInvertebrate=await loadPalauLife(["cucumber","moonjelly","anemone"]);
assert.equal(fetched.length,0);
const make=await loadPalauLife(fish);
const {makeSils,makeGrandma}=await import("../site/studies/captain-dive/palau-people.mjs?v=kid67");
const seen=fetched.length;
const captain=await new GLTFLoader().loadAsync(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb",import.meta.url).href);
globalThis.fetch=original;

function step(model,state,n=36) {
  for (let j=0;j<n;j++) model.userData.update(1/30,state);
  model.updateMatrixWorld(true);
}
function verifyCost(model) {
  let triangles=0,draws=0;
  model.traverse(o=>{
    if (!o.isMesh) return;
    const g=o.geometry;
    draws++;
    triangles+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
    if (g.index) assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
  assert.equal(triangles,model.userData.inspect().triangles);
  assert.equal(draws,model.userData.inspect().draws);
  return {draws,triangles};
}

test("Palau shares one swimming clip asset and one child rig across the cast",()=>{
  assert.equal(seen,2);
  assert.match(fetched[0],/RedSnapper-source\.glb\?v=kid67$/);
  assert.match(fetched[1],/nagi-rigged\.glb\?v=kid67$/);
  assert.throws(()=>makeInvertebrate("snapper"),/Not loaded/);
  assert.throws(()=>make("cucumber"),/Not loaded/);
  assert.throws(()=>make("snapper",{count:0}),RangeError);
});

test("the five fish face +Z, two smooth round eyes look out and the two giants outgrow Jin",()=>{
  const radii={};
  for (const id of fish) {
    const model=make(id), m=model.children[0];
    const {position,skin,rest,ball,swim}=m.geometry.attributes;
    const eyes=[0,0];
    for(let i=0;i<position.count;i++) {
      if(skin.getX(i)!==PART.eye) continue;
      const centre=new T.Vector3().fromBufferAttribute(rest,i);
      assert.ok(centre.y>0 && centre.z>.23);
      eyes[+(centre.x>0)]++;
      const r=new T.Vector3().fromBufferAttribute(position,i).distanceTo(centre);
      radii[id]??=r;
      assert.ok(r>.06 && Math.abs(r-radii[id])<1e-6);
      assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(ball,i).length()-1)<1e-6);
    }
    // The ball ends under its rim: a tip and four rings of twenty corners.
    assert.ok(eyes[0]>=80 && eyes[0]===eyes[1]);
    assert.equal(model.userData.length>CAPTAIN.height,["wrasse","bumphead"].includes(id));
    const before=swim.array.slice();
    step(model,"swim",8);
    assert.notDeepEqual(swim.array,before);
    const cost=verifyCost(model);
    assert.ok(cost.draws===1 && cost.triangles<=1150);
    model.userData.dispose();
  }
  assert.ok(radii.soldier>1.36*radii.snapper);
});

test("a whole school stays in one mesh and accepts scattered and caller-authored positions",()=>{
  for (const id of ["snapper","bumphead"]) {
    const count=32, model=make(id,{count}), mesh=model.children[0];
    const location=()=>new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(mesh.instanceMatrix.array));
    const first=location().length();
    step(model,{scatter:1});
    assert.ok(location().length()>2*first);
    assert.equal(mesh.count,count);
    assert.equal(verifyCost(model).draws,1);
    model.userData.setMatrixAt(0,new T.Matrix4().makeTranslation(2,3,4));
    model.userData.commit();
    step(model,"hold");
    assert.deepEqual(location().toArray(),[2,3,4]);
    model.userData.dispose();
  }
});

test("sandfish wriggles in place, disappears from the head down, then emerges intact",()=>{
  const model=makeInvertebrate("cucumber"), mesh=model.children[0];
  const p=mesh.geometry.attributes.position, start=p.array.slice();
  const top=()=>new T.Box3().setFromObject(model,true).max.y;
  assert.ok(model.userData.length<CAPTAIN.height/9);
  step(model,{crawl:1});
  assert.notDeepEqual(start,p.array);
  assert.equal(model.position.length(),0);
  const above=top();
  step(model,{bury:.48});
  assert.ok(top()>0 && top()<above && mesh.rotation.x>0);
  step(model,{bury:1});
  assert.ok(!mesh.visible && top()<0);
  step(model,{bury:0});
  assert.ok(mesh.visible && top()>.9*above);
  assert.equal(verifyCost(model).draws,1);
  model.userData.dispose();
});

test("lake anemone has moving tips and a fixed foot, and moon jellies pulse without travelling sideways",()=>{
  const a=makeInvertebrate("anemone"), m=a.userData.mesh;
  const u={uniforms:{},vertexShader:"#include <common>\n#include <begin_vertex>",fragmentShader:""};
  m.material.onBeforeCompile(u);
  const t=u.uniforms.anemoneTime.value;
  step(a,{});
  assert.ok(u.uniforms.anemoneTime.value>t);
  const sway=m.geometry.attributes.sway;
  assert.ok(m.geometry.index.array.some(i=>sway.getX(i)>1));
  assert.ok(m.geometry.index.array.some(i=>sway.getX(i)===0));
  assert.ok(verifyCost(a).triangles<2200);
  a.userData.dispose();
  const moon=makeInvertebrate("moonjelly",{count:16});
  const transforms=moon.children[0].instanceMatrix.array, before=transforms.slice();
  step(moon,{},15);
  for (let i=0;i<transforms.length;i+=16) {
    for (const k of [12,14]) assert.equal(transforms[i+k],before[i+k]);
    for (const k of [0,13]) assert.notEqual(transforms[i+k],before[i+k]);
  }
  assert.equal(verifyCost(moon).draws,1);
  moon.userData.dispose();
});

const joint=(model,name)=>model.worldToLocal(model.userData.bones[name].getWorldPosition(new T.Vector3())).divideScalar(model.userData.height);
test("Sils shades the brow, points to sky and water, walks and sits under a rotated scene root",()=>{
  const model=makeSils();
  model.rotation.y=1.16;model.position.set(1,2,-3);
  step(model,"shade");
  const hand=joint(model,"middle_01_r");
  assert.ok(hand.y>.865 && hand.y<1 && hand.z>.11 && Math.abs(hand.x)<.1);
  step(model,{pose:"sky",look:.14});
  assert.ok(joint(model,"index_03_r").y>joint(model,"hand_r").y);
  step(model,"water");
  assert.ok(joint(model,"index_03_r").y<joint(model,"hand_r").y);
  step(model,"walk");
  // Sample a whole stride, since the same foot passes a given point twice.
  const stride=new T.Box3();
  for (let i=0;i<32;i++) {
    step(model,"walk",1);
    stride.expandByPoint(joint(model,"foot_r"));
  }
  assert.ok(stride.min.z<-.095 && stride.max.z>.095);
  step(model,"sit");
  assert.ok(joint(model,"pelvis").y<.2 && joint(model,"foot_r").z>.22);
  assert.equal(verifyCost(model).draws,1);
  model.userData.dispose();
});

test("Sils swims by the captain's own stroke: arms out, round and in, the legs after them, and stands up again whole",()=>{
  const model=makeSils(captain.animations);
  model.rotation.y=2.3;model.position.set(4,-.03,9);
  step(model,"stand");
  const stood=["Head","hand_l","foot_r","pelvis"].map(n=>joint(model,n));
  const arms=[],feet=[];
  for(let t=0;t<1.7;t+=.05) {
    step(model,{pose:"swim",time:clipAt(t),look:0},1);
    const head=joint(model,"Head"),l=joint(model,"hand_l"),r=joint(model,"hand_r");
    // Flat on the water, the hips at the origin, and both sides alike.
    assert.ok(joint(model,"pelvis").length()<.08 && head.z>.2 && Math.abs(head.y)<.25);
    assert.ok(Math.abs(l.x+r.x)<.12);
    arms.push([l.x-r.x,l.z]);
    feet.push(joint(model,"foot_l").x-joint(model,"foot_r").x);
  }
  const span=(list,k)=>Math.max(...list.map(v=>v[k]))-Math.min(...list.map(v=>v[k]));
  assert.ok(span(arms,0)>.4 && span(arms,1)>.35,"the arms open and come back");
  assert.ok(Math.max(...feet)-Math.min(...feet)>.12,"the legs draw up and part");
  // Afloat she lies long, and turns her head to him by itself.
  step(model,{pose:"swim",time:OUT,look:0},1);
  const face=()=>{const b=model.userData.bones.Head;return new T.Vector3(1,0,0).applyQuaternion(b.getWorldQuaternion(new T.Quaternion()));};
  const ahead=face();
  step(model,{pose:"swim",time:OUT,look:.7},1);
  assert.ok(Math.abs(ahead.angleTo(face())-.7)<.25);
  step(model,"stand",60);
  ["Head","hand_l","foot_r","pelvis"].forEach((n,i)=>assert.ok(joint(model,n).distanceTo(stood[i])<.05,n));
  model.userData.dispose();
});

test("a turning body goes round by small steps: each foot stays where it is set down",()=>{
  const model=makeSils(), H=model.userData.height, bones=model.userData.bones;
  step(model,"stand",40);model.updateMatrixWorld(true);
  // The heel and the ball of each foot, as they lie on the ground: the ankle itself moves on while the foot tips over its toes.
  const soles=["foot_l","foot_r"].map(name=>{
    const foot=bones[name], at=foot.getWorldPosition(new T.Vector3()), way=bones[name.replace("foot","ball")].getWorldPosition(new T.Vector3()).sub(at).setY(0).normalize();
    return [-.045,.1].map(z=>({foot,at:foot.worldToLocal(at.clone().setY(0).addScaledVector(way,z*H)),last:null}));
  });
  const lifted=[0,0]; let slide=0,both=0;
  for(let i=0;i<60;i++) {
    model.rotation.y+=2/60;
    step(model,"stand",1);model.updateMatrixWorld(true);
    const up=soles.map((marks,k)=>{
      const down=marks.filter(m=>{
        const p=m.foot.localToWorld(m.at.clone()), on=p.y<.006*H, was=m.last;
        if(on && was && was.y<.006*H) slide=Math.max(slide,Math.hypot(p.x-was.x,p.z-was.z));
        m.last=p;
        return on;
      }).length;
      if(!down) lifted[k]++;
      return !down;
    });
    if(up[0]&&up[1]) both++;
  }
  assert.ok(lifted[0]>3 && lifted[1]>3,"both feet take part: "+lifted);
  assert.equal(both,0,"never both at once");
  assert.ok(slide<.03,"a standing foot does not slide: "+slide);
  model.userData.dispose();
});

test("Grandma stands upright with the basket under the left palm, even after the other actor is released",()=>{
  const adult=makeGrandma(), child=makeSils();
  assert.ok(adult.userData.height>child.userData.height);
  assert.notEqual(adult.userData.bones.Head,child.userData.bones.Head);
  child.userData.dispose();
  for(const pose of ["stand","walk","point"]) {
    step(adult,pose);
    assert.ok(Math.abs(joint(adult,"spine_03").z-joint(adult,"pelvis").z)<.06);
    const grip=adult.getObjectByName("basket").position.clone().divideScalar(adult.userData.height);
    assert.ok(grip.distanceTo(joint(adult,"middle_01_l"))<.025);
    assert.ok(grip.x>.14 && grip.y>.26);
    assert.equal(verifyCost(adult).draws,2);
  }
  adult.userData.dispose();
});
