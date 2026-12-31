import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createFish} from './runtime/fish.js?v=kid67';
export const GARDEN_SPECIES={name:'가시복',scientific:'Diodon holocanthus',source:'https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=270000005487',length:.72};
// Reuse the existing CC0 skinned model and approved private display materials.
// Looking at the captain / pausing to show its side are game staging, not ethology.
// The source has no dorsal and no anal fin. A porcupinefish carries one of each far back, just in front
// of the tail stalk: two small rounded fans, here in the colour of the tail and held by the body's joints.
// Source axes: X sideways, +Y up, +Z toward the nose. Roots run from front to back; each outer corner
// is [how far it leans toward the tail, height], as shares of FIN_SIZE.
const FIN_SIZE=.47,FIN_ROOTS=[-.98,-1.09,-1.20,-1.31,-1.42,-1.53],FIN_EDGE=[[0,0],[.26,.64],[.54,.96],[.84,1],[1.06,.70],[.6,0]];
const finGeometries=new WeakMap();
function rearFinGeometry(asset){
 if(finGeometries.has(asset))return finGeometries.get(asset);
 const bodies=[];asset.scene.traverse(o=>{if(o.isSkinnedMesh&&o.name.startsWith('Cube002')&&/Main|Light/.test(o.material.name))bodies.push(o);});
 if(!bodies.length)throw Error('Garden puffer body missing');
 const position=[],coord=[],joints=[],weights=[],index=[],ray=new T.Ray(),hit=new T.Vector3(),corner=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 for(const up of[1,-1]){
  const first=position.length/3;
  FIN_ROOTS.forEach((z,k)=>{
   ray.origin.set(.001,up*5,z);ray.direction.set(0,-up,0);let best=null;
   for(const body of bodies){const g=body.geometry,p=g.attributes.position,list=g.index.array;
    for(let i=0;i<list.length;i+=3){
     corner.forEach((v,n)=>v.fromBufferAttribute(p,list[i+n]));
     if(!ray.intersectTriangle(corner[0],corner[1],corner[2],false,hit))continue;
     const d=Math.abs(hit.y-up*5);if(best&&best.d<=d)continue;
     const bary=T.Triangle.getBarycoord(hit,corner[0],corner[1],corner[2],new T.Vector3()).toArray(),sum=new Map();
     for(let n=0;n<3;n++)for(let j=0;j<4;j++){const joint=g.attributes.skinIndex.getComponent(list[i+n],j);sum.set(joint,(sum.get(joint)||0)+g.attributes.skinWeight.getComponent(list[i+n],j)*bary[n]);}
     const top=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((n,a)=>n+a[1],0);while(top.length<4)top.push([0,0]);
     best={d,y:hit.y,joints:top.map(a=>a[0]),weights:top.map(a=>a[1]/total)};
    }}
   if(!best)throw Error('Garden puffer fin misses the body at '+z);
   // The root sits a little inside the body so that no gap shows.
   const y=best.y-up*.05,[lean,high]=FIN_EDGE[k];
   position.push(0,y,z,0,y+up*(.05+high*FIN_SIZE),z-lean*FIN_SIZE);
   for(let outer=0;outer<2;outer++){coord.push(outer,k);joints.push(...best.joints);weights.push(...best.weights);}
  });
  for(let k=0;k<FIN_ROOTS.length-1;k++){const a=first+2*k,b=a+2;if(k)index.push(a,a+1,b);if(k<FIN_ROOTS.length-2)index.push(a+1,b+1,b);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('uv',new T.Float32BufferAttribute(coord,2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 // On the ball each fan stands on the skin its root stood on, turned with it.
 const to=new Float32Array(position.length);
 for(let at=0;at<position.length;at+=FIN_ROOTS.length*6){
  const root=k=>new T.Vector3().fromArray(position,at+k*6),front=root(0),rear=root(FIN_ROOTS.length-1),goal=[onBall(front),onBall(rear)],slope=(a,b)=>Math.atan2(b.y-a.y,b.z-a.z),turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),slope(front,rear)-slope(...goal)),middle=front.clone().add(rear).multiplyScalar(.5),to0=goal[0].clone().add(goal[1]).multiplyScalar(.5);
  for(let i=at;i<at+FIN_ROOTS.length*6;i+=3){const v=new T.Vector3().fromArray(position,i);v.clone().sub(middle).applyQuaternion(turn).add(to0).sub(v).toArray(to,i);}
 }
 g.morphTargetsRelative=true;g.morphAttributes.position=[new T.BufferAttribute(to,3)];g.morphAttributes.normal=[new T.BufferAttribute(new Float32Array(to.length),3)];
 finGeometries.set(asset,{geometry:g,template:bodies[0].name});return finGeometries.get(asset);
}
function rearFinMaterial(){
 const m=new T.MeshStandardMaterial({color:'#e7d6a4',flatShading:true,roughness:.76,metalness:0,side:T.DoubleSide});m.name='Garden puffer rear fins';
 m.customProgramCacheKey=()=>'garden-puffer-rear-fin-1';
 // Darker at the root, faint rays: the breams' fin shading.
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 finUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nfinUV=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 finUV;').replace('#include <color_fragment>',`#include <color_fragment>
   float reach=finUV.x,ray=finUV.y*1.5;float aa=max(fwidth(ray),.012);float rib=smoothstep(.48-aa,.78+aa,cos(ray*6.2831853));
   diffuseColor.rgb*=mix(.70,1.06,reach)*(1.0+.14*rib*smoothstep(.1,.65,reach));`);
 };return m;
}
// ---- Blown up ----
// A frightened porcupinefish swallows water until its body is a ball, the roundest of all puffers
// (Animal Diversity Web, after Brainerd 1994).
// Only the body swells. Its eyes, fins and tail keep their size and ride out on the skin, and the spines, which lay
// back, stand straight out of it. All of this is one more shape of each source mesh, held in the same resting pose,
// so any amount of it, from calm (0) to blown up (1), lies on one straight way and moves with the body's own joints.
// `from` and `body`: the middle and the half sizes of the calm body. `middle` and `radius`: the ball, as wide as the
// calm fish is long. `stalk`: in front of its first figure the skin is ball, behind its second it is tail, moved by `back`.
// `spine`: how much more of a spine shows, and `tip`: how much of its bend is left. `eye`: how far the eyes are kept clear of
// the skin. `still`: how much of its swimming the ball loses.
const BALL={from:new T.Vector3(0,.05,-.3),body:new T.Vector3(1.25,1.17,1.75),middle:new T.Vector3(0,.06,-.42),radius:2,stalk:[-1.42,-1.82],back:-.62,even:.15,spine:1.68,tip:.3,eye:.06,still:.8};
const LIPS=new T.Vector3(0,.37,1.42),onLips=p=>Math.abs(p.x)<.28&&p.y>.2&&p.y<.53&&p.z>1.1;
const puffedShapes=new WeakMap();
const smooth=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
// Which way a point faces from the middle. The calm body is boxy, its corners far from the ridges of back and belly:
// `even` draws them nearer, or the ball would come to a point above and below.
function outward(p){
 const way=p.clone().sub(BALL.from).divide(BALL.body).normalize(),wide=Math.hypot(way.x,way.y),round=Math.atan2(way.x,way.y),even=round-BALL.even*Math.sin(2*round);
 return way.set(wide*Math.sin(even),wide*Math.cos(even),way.z);
}
// Where a point of the calm skin lies on the ball.
function onBall(p){
 const tail=smooth((BALL.stalk[0]-p.z)/(BALL.stalk[0]-BALL.stalk[1]));
 return outward(p).multiplyScalar(BALL.radius).add(BALL.middle).lerp(new T.Vector3(p.x,p.y,p.z+BALL.back),tail);
}
// The pieces of a mesh that hang together, each a list of its vertices.
function piecesOf(geometry){
 const p=geometry.attributes.position,up=Array.from({length:p.count},(_,i)=>i),first=new Map(),all=new Map(),list=geometry.index.array;
 const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i;},join=(a,b)=>{up[root(a)]=root(b);};
 for(let i=0;i<p.count;i++){const at=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();if(first.has(at))join(i,first.get(at));else first.set(at,i);}
 for(let i=0;i<list.length;i+=3){join(list[i],list[i+1]);join(list[i],list[i+2]);}
 for(let i=0;i<p.count;i++){const r=root(i);if(!all.has(r))all.set(r,[]);all.get(r).push(i);}
 return[...all.values()].map(ids=>{
  const points=ids.map(i=>new T.Vector3().fromBufferAttribute(p,i));
  return{ids,points,middle:new T.Box3().setFromPoints(points).getCenter(new T.Vector3())};
 });
}
const SPINE=57;// every spine is one closed piece of the source, its root deep inside the body
function puffedShapesOf(asset){
 if(puffedShapes.has(asset))return puffedShapes.get(asset);
 const meshes=[];asset.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push({mesh:o,pieces:piecesOf(o.geometry)});});
 const skins=meshes.filter(({mesh})=>/^Cube002(_1)?$/.test(mesh.name)).map(({mesh,pieces})=>({geometry:mesh.geometry,ids:new Set(pieces.reduce((a,b)=>b.ids.length>a.ids.length?b:a).ids)}));
 if(skins.length!==2)throw Error('Garden puffer body missing');
 // Where a line from inside leaves the calm skin.
 const corner=[new T.Vector3(),new T.Vector3(),new T.Vector3()],ray=new T.Ray(),hit=new T.Vector3();
 function leaves(from,through){
  ray.origin.copy(from);ray.direction.copy(through).sub(from).normalize();let best=null;
  for(const{geometry,ids}of skins){const p=geometry.attributes.position,list=geometry.index.array;
   for(let i=0;i<list.length;i+=3){if(!ids.has(list[i]))continue;corner.forEach((v,n)=>v.fromBufferAttribute(p,list[i+n]));
    if(ray.intersectTriangle(...corner,false,hit)&&(!best||hit.distanceTo(from)<best.distanceTo(from)))best=hit.clone();}
  }
  if(!best)throw Error('Garden puffer part misses the body');return best;
 }
 const eyes=meshes.find(({mesh})=>/^Eyes$/.test(mesh.material.name)).pieces,arms=meshes.find(({mesh})=>mesh.name==='Cube001').pieces;
 // A part that keeps its size goes where the skin under it goes.
 const ride=(parts,middle,more=0)=>{const part=parts.find(one=>one.middle.x*middle.x>0),foot=leaves(BALL.from,part.middle);return onBall(foot).sub(foot).addScaledVector(outward(foot),more);};
 const mouth=onBall(LIPS).sub(LIPS),made=new Map();
 for(const{mesh,pieces}of meshes){
  const g=mesh.geometry,p=g.attributes.position,to=new Float32Array(p.count*3);
  for(const{ids,points,middle}of pieces){
   let place;
   if(mesh.name.startsWith('Cube001')){const go=ride(arms,middle);place=v=>v.clone().add(go);}
   else if(mesh.material.name==='Eyes'||ids.length===160){const go=ride(eyes,middle,BALL.eye);place=v=>v.clone().add(go);}
   else if(ids.length===SPINE){
    const far=points.reduce((a,v)=>v.distanceTo(BALL.from)>a.distanceTo(BALL.from)?v:a),near=points.filter(v=>v.distanceTo(BALL.from)<far.distanceTo(BALL.from)*.55),root=near.reduce((a,v)=>a.add(v),new T.Vector3()).divideScalar(near.length);
    const along=far.clone().sub(root).normalize(),foot=leaves(root,far),skin=foot.distanceTo(root),stands=onBall(foot).sub(BALL.middle).normalize(),turn=new T.Quaternion().setFromUnitVectors(along,stands),end=far.distanceTo(root);
    place=v=>{const out=v.clone().sub(root),s=out.dot(along),side=out.addScaledVector(along,-s).applyQuaternion(turn);
     return onBall(foot).addScaledVector(stands,(s-skin)*(s>skin?BALL.spine:1)).addScaledVector(side,s>end*.97?BALL.tip:1);};
   }else place=v=>onLips(v)?v.clone().add(mouth):onBall(v);
   ids.forEach((i,n)=>place(points[n]).toArray(to,i*3));
  }
  const goal=new T.BufferGeometry();goal.setAttribute('position',new T.BufferAttribute(to,3));goal.setIndex(g.index);goal.computeVertexNormals();
  const shape=new T.BufferGeometry(),normal=goal.attributes.normal,eye=mesh.material.name==='Eyes';
  for(const[name,data]of Object.entries(g.attributes))shape.setAttribute(name,data);shape.setIndex(g.index);
  for(let i=0;i<to.length;i++){to[i]-=p.array[i];normal.array[i]=eye?0:normal.array[i]-g.attributes.normal.array[i];}
  shape.morphTargetsRelative=true;shape.morphAttributes.position=[new T.BufferAttribute(to,3)];shape.morphAttributes.normal=[normal];
  made.set(g,shape);
 }
 puffedShapes.set(asset,made);return made;
}
export function createGardenResident(asset){
 if(!asset?.scene)throw Error('Garden puffer asset missing');
 const root=createFish(asset,{kind:'puffer',length:GARDEN_SPECIES.length,appearance:'white-eye'});
 {
  const {geometry,template}=rearFinGeometry(asset),body=root.getObjectByName(template),material=rearFinMaterial(),fins=new T.SkinnedMesh(geometry,material);
  fins.name='Garden puffer dorsal and anal fins';fins.position.copy(body.position);fins.quaternion.copy(body.quaternion);fins.scale.copy(body.scale);body.parent.add(fins);fins.bind(body.skeleton,body.bindMatrix.clone());fins.frustumCulled=false;fins.castShadow=true;
  const dispose=root.userData.dispose;root.userData.dispose=()=>{dispose();material.dispose();};
 }
 const shapes=puffedShapesOf(asset),swells=[];
 root.traverse(o=>{if(!o.isSkinnedMesh)return;o.geometry=shapes.get(o.geometry)||o.geometry;o.updateMorphTargets();swells.push(o);});
 // How far it is blown up, from 0 to 1. The game says how fast it goes.
 let swell=0;root.userData.setSwell=k=>{swell=T.MathUtils.clamp(k,0,1);for(const o of swells)o.morphTargetInfluences[0]=swell;root.userData.setSwim(1-BALL.still*swell);};
 root.name='가시복 · 작은 정원';let age=0,rate=.45,pitch=0,bank=0;
 const originalUpdate=root.userData.update,originalInspect=root.userData.inspect;
 function reset(){age=0;rate=.45;pitch=bank=0;root.rotation.set(0,0,0);}
 function update(dt,{velocity=[0,0,0],phase='peeking',gesture='peek',captain=[0,2.5,0]}={}){
  const speed=Math.hypot(...velocity);age+=dt;const factor=1-Math.exp(-dt*4);
  rate+=(Math.max(.4,Math.min(1.8,.4+speed*1.1))-rate)*factor;originalUpdate(dt*rate);
  let desiredYaw=speed>.055?Math.atan2(velocity[0],velocity[2]):Math.atan2(captain[0]-root.position.x,captain[2]-root.position.z);
  if(gesture==='watch')desiredYaw=Math.atan2(captain[0]-root.position.x,captain[2]-root.position.z);
  const turn=Math.atan2(Math.sin(desiredYaw-root.rotation.y),Math.cos(desiredYaw-root.rotation.y));root.rotation.y+=turn*(1-Math.exp(-dt*(phase==='retreating'?5:2.6)));
  const desiredPitch=-Math.atan2(velocity[1],Math.max(.12,Math.hypot(velocity[0],velocity[2])));
  pitch+=(T.MathUtils.clamp(desiredPitch,-.16,.16)-pitch)*factor;bank+=(T.MathUtils.clamp(-turn*.055,-.09,.09)-bank)*factor;
  root.rotation.order='YXZ';root.rotation.x=pitch;root.rotation.z=bank;
 }
 return{root,update,reset,inspect:()=>({...originalInspect(),name:GARDEN_SPECIES.name,scientific:GARDEN_SPECIES.scientific,animationRate:rate,gameStaging:true,rearFins:{dorsal:1,anal:1,triangles:2*(2*(FIN_ROOTS.length-1)-2)}})};
}
