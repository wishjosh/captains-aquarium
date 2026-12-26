import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createFish} from './runtime/fish.js?v=kid49';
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
export function createGardenResident(asset){
 if(!asset?.scene)throw Error('Garden puffer asset missing');
 const root=createFish(asset,{kind:'puffer',length:GARDEN_SPECIES.length,appearance:'white-eye'});
 {
  const {geometry,template}=rearFinGeometry(asset),body=root.getObjectByName(template),material=rearFinMaterial(),fins=new T.SkinnedMesh(geometry,material);
  fins.name='Garden puffer dorsal and anal fins';fins.position.copy(body.position);fins.quaternion.copy(body.quaternion);fins.scale.copy(body.scale);body.parent.add(fins);fins.bind(body.skeleton,body.bindMatrix.clone());fins.frustumCulled=false;fins.castShadow=true;
  const dispose=root.userData.dispose;root.userData.dispose=()=>{dispose();material.dispose();};
 }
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
