import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createRockBream} from './rock-bream-model.mjs?v=kid49';
import {colourSnapper} from './snapper-appearance.mjs?v=kid49';
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
export const COASTAL_ART_VERSION='2026-12-11-fish-2';
export const COASTAL_FORMS={
 rockbream:{name:'돌돔',body:'high oval',pattern:'seven vertical bars'},
 stripey:{name:'범돔',body:'deep rounded',pattern:'diagonal black bands'},
 wrasse:{name:'용치놀래기',body:'long low oval',pattern:'female-like lateral stripe and dotted rows'},
 blue:{name:'파랑돔',body:'compact oval',pattern:'blue body and yellow tail'},
 opaleye:{name:'벵에돔',body:'oval',pattern:'dark body with a dot on each scale row'},
 cardinal:{name:'줄도화돔',body:'small, large-eyed',pattern:'pink body, two dark lines and a tail-base spot'},
 grouper:{name:'자바리',body:'long and heavy',pattern:'brown body with oblique dark bands'},
 amberjack:{name:'방어',body:'long torpedo',pattern:'blue-green back, pale belly and a yellow side line'}
};
// Per-species look: palette [back, side, belly, ink], where the belly and back colours meet the side,
// eye size, tail outline, [tail, other fin] colours and how far the dorsal / other membranes are lowered.
// `dorsal` and `anal` redraw a fin's outline: for each of its roots, front to back, a height or
// [height, how far the ray leans back]. `rays` is how many rays are drawn between two roots.
const LOOKS={
 stripey:{palette:['#9a8545','#e4c56b','#eee1b1','#303b37'],lower:'-.013',upper:'.018',eye:.94,tail:'round',fins:['#c7b261','#c7b261']},
 wrasse:{palette:['#8b7954','#c6a474','#e6d2ae','#4b4236'],lower:'-.006',upper:'.008',eye:.82,tail:'round',fins:['#ba9868','#ba9868'],lowered:[.48,.30]},
 blue:{palette:['#28549a','#478fe0','#6bb3d6','#183855'],lower:'-.0066',upper:'.0096',eye:.8,tail:'swallow',fins:['#e5ca64','#568bc6'],
  // One long, even fin that ends in a point.
  dorsal:[0,.0026,.0033,.0035,.0035,.0035,.0035,.0035,.0035,.0036,.0038,.0043,.0050,.0053,.0043,.0024,.0008,0]},
 // Largescale blackfish (Girella punctata): a long oval with a blunt round head, where the rock bream is
 // deep with a pointed beak. One low, even dorsal fin without the rock bream's tall soft lobe, a low
 // anal fin and a tail that is cut in.
 opaleye:{palette:['#2b3a41','#47606a','#7b9197','#18222a'],lower:'-.0085',upper:'.0105',eye:.9,tail:'notch',fins:['#3a4f58','#34474f'],
  dorsal:[0,.0024,.0019,.0031,.0024,.0035,.0027,.0037,.0029,.0038,.0033,.0040,.0043,.0044,.0041,.0033,.0019,0],
  anal:[0,[.0019,.3],[.0033,.3],[.0040,.32],[.0041,.36],[.0036,.42],[.0027,.5],[.0014,.6],0]},
 cardinal:{palette:['#d48d7e','#efb9a7','#f7e2d6','#35262c'],lower:'-.0053',upper:'.0073',eye:.84,tail:'fork',fins:['#ecbcab','#ecbcab'],
  // Two separate fans with a broad base and a front edge that leans back, and the anal fin under the second.
  dorsal:[0,0,0,[.0050,.55],[.0054,.62],[.0046,.72],[.0030,.82],0,0,[.0056,.55],[.0060,.62],[.0052,.70],[.0034,.80],0,0,0,0,0],
  anal:[0,0,[.0046,.6],[.0048,.68],[.0036,.8],[.0016,.9],0,0,0],rays:1.3},
 grouper:{palette:['#574434','#8c7558','#bba98e','#2c2119'],lower:'-.008',upper:'.010',eye:.8,tail:'round',fins:['#6e5943','#6e5943']},
 // Two dorsal fins, as on a yellowtail: a short low one of spines, then a long one that is highest in
 // front and runs low to the tail stalk.
 amberjack:{palette:['#33707d','#c9d6d3','#f2f2ea','#24525c'],lower:'-.0045',upper:'.0042',eye:.78,tail:'crescent',fins:['#d8c257','#b9b98a'],lowered:[0,.5],
  dorsal:[0,0,0,[.0015,.5],[.0019,.62],[.0016,.8],[.0009,.95],0,0,[.0031,.5],[.0034,.62],[.0027,.75],[.0021,.8],[.0018,.8],[.0016,.8],[.0014,.8],[.0011,.8],0],rays:1.3}
};
const TAILS={fork:s=>.0054+.0064*s,swallow:s=>.0038+.0092*s,round:s=>.0120-.0032*s*s,notch:s=>.0080+.0050*s,crescent:s=>.0026+.0124*s};
// Transform the body, eye rims and membranes together; the native rig is retained.
export function coastalPoint(kind,x,y,z){
 if(kind==='stripey')return[x*.84,y*.91,z*1.24];
 if(kind==='wrasse')return[x*.82,y*1.22-.0018*(1-smooth(-.018,-.011,y)),z*.64];
 // The damselfish and the cardinalfish are slim: body height about 1.3 times the real ratio.
 if(kind==='blue')return[x*.78,y,z*.70];
 // Lower than the rock bream, with a fuller, blunter front: the head keeps more of its height than the trunk.
 if(kind==='opaleye'){const face=1-smooth(-.0195,-.010,y);return[x*.98,y*1.04,z*(.80+.17*face)+.0010*face];}
 if(kind==='cardinal')return[x*.78,y,z*.60];
 if(kind==='grouper')return[x*1.12,y*1.3,z*(.70+.06*(1-smooth(-.012,.002,y)))];
 // A slim body with a tall crescent tail.
 if(kind==='amberjack')return[x*.9,y*1.28,z*(.62+.62*smooth(.0215,.028,y))];
 return[x,y,z];
}
function bodyMaterial(kind){
 const look=LOOKS[kind],colors=look.palette;
 const m=new T.MeshStandardMaterial({color:'#ffffff',flatShading:true,roughness:.68});m.name=kind+' coastal body';m.customProgramCacheKey=()=>kind+'-coastal-body-2';
 m.onBeforeCompile=s=>{
  ['coastBack','coastSide','coastBelly','coastInk'].forEach((n,i)=>s.uniforms[n]={value:new T.Color(colors[i])});s.uniforms.coastYellow={value:new T.Color('#dec569')};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float breamPart;varying float coastPart;varying vec3 coastRest;').replace('#include <begin_vertex>','#include <begin_vertex>\ncoastRest=position;coastPart=breamPart;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float coastPart;varying vec3 coastRest;uniform vec3 coastBack,coastSide,coastBelly,coastInk,coastYellow;');
  const pattern=kind==='stripey'?`
   float q=(coastRest.z+coastRest.y*.22)/.0066;float aa=max(fwidth(q),.008);float band=1.0-smoothstep(.19-aa,.19+aa,abs(fract(q+.5)-.5));col=mix(col,coastInk,band*.96);`:
   kind==='wrasse'?`
   float center=.0019+.035*coastRest.y;float aa=max(fwidth(coastRest.z),.00008);float band=1.0-smoothstep(.00082-aa,.00082+aa,abs(coastRest.z-center));col=mix(col,coastInk,band*.94);
   vec2 dots=vec2(coastRest.y/.0030,(coastRest.z-center)/.00165);float dotted=1.0-smoothstep(.17,.30,length(fract(dots+.5)-.5));dotted*=smoothstep(.00125,.0017,abs(coastRest.z-center));col=mix(col,vec3(.30,.105,.055),dotted*.37);`:
   kind==='opaleye'?`
   float column=floor(coastRest.y/.0024);vec2 scales=vec2(coastRest.y/.0024,coastRest.z/.0019+.5*mod(column,2.0));float dotted=1.0-smoothstep(.15,.30,length(fract(scales)-.5));dotted*=smoothstep(-.013,-.009,coastRest.y);col=mix(col,coastInk,dotted*.6);`:
   kind==='cardinal'?`
   float aa=max(fwidth(coastRest.z),.00008);float eyeLine=(1.0-smoothstep(.00056-aa,.00056+aa,abs(coastRest.z-.0013)))*(1.0-smoothstep(.0011,.0078,coastRest.y));
   float backLine=1.0-smoothstep(.0005-aa,.0005+aa,abs(coastRest.z-mix(.0059,.0023,smoothstep(.0022,.0211,coastRest.y))));
   float tailSpot=1.0-smoothstep(.75,1.0,length((coastRest.yz-vec2(.0203,.0008))/vec2(.0017,.0014)));col=mix(col,coastInk,max(max(eyeLine,backLine),tailSpot)*.9);`:
   kind==='grouper'?`
   float q=(coastRest.y+coastRest.z*.5+.0011*sin(coastRest.z*560.0))/.0081;float aa=max(fwidth(q),.01);float band=1.0-smoothstep(.19-aa,.25+aa,abs(fract(q+.5)-.5));band*=smoothstep(-.018,-.012,coastRest.y);col=mix(col,coastInk,band*.62);`:
   kind==='amberjack'?`
   float aa=max(fwidth(coastRest.z),.00008);float line=1.0-smoothstep(.00082-aa,.00082+aa,abs(coastRest.z-.0016));col=mix(col,coastYellow,line*.94*smoothstep(-.017,-.013,coastRest.y));`:
   `float yellow=smoothstep(.011,.023,coastRest.y)*(1.0-smoothstep(-.002,.006,coastRest.z));col=mix(col,coastYellow,yellow);`;
  const {lower,upper}=look;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 col=mix(coastBelly,coastSide,smoothstep(${lower},-.001,coastRest.z));col=mix(col,coastBack,smoothstep(.002,${upper},coastRest.z));${pattern}
   if(coastPart>.5)col=mix(coastSide,coastBack,.42);
   diffuseColor.rgb=col;`);
 };return m;
}
export function createCoastalFish(asset,{kind='rockbream',length=1,appearance='colour'}={}){
 if(!COASTAL_FORMS[kind])throw Error('Unknown coastal species '+kind);
 const root=createRockBream(asset,{length,appearance});if(kind==='rockbream')return root;
 root.userData.setTime(0);const {model,pectoral,fins}=root.userData.validation,owned=[],look=LOOKS[kind];
 model.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,eye=o.userData.sourceMaterial==='Eyes',eyeBoxes=[new T.Box3(),new T.Box3()];
  if(eye)for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);eyeBoxes[v.x<0?0:1].expandByPoint(v);}const eyeCenters=eye?eyeBoxes.map(b=>b.getCenter(new T.Vector3())):[];
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(o.userData.sourceMaterial==='RedSnapper_Fins'&&y>.020){
    const spread=Math.min(1,Math.abs(z)/.0093),ratio=(y-.020)/(.0117*(.66+.36*spread));
    // A rounded fan, a fork, a shallow notch or a crescent, by species.
    y=.020+ratio*TAILS[look.tail](spread);
   }
   if(eye){const c=eyeCenters[x<0?0:1],next=coastalPoint(kind,c.x,c.y,c.z),scale=look.eye;[x,y,z]=[next[0]+(x-c.x)*scale,next[1]+(y-c.y)*scale,next[2]+(z-c.z)*scale];}else [x,y,z]=coastalPoint(kind,x,y,z);p.setXYZ(i,x,y,z);
  }
  // Lower, continuous dorsal and anal membranes on the elongated species.
  const outline=o.name==='Bream dorsal'?look.dorsal:o.name==='Bream anal'?look.anal:null;
  if(outline)for(let i=1;i<p.count;i+=2){const [h,lean=.15]=[outline[i>>1]].flat(),up=o.name==='Bream dorsal'?1:-1;p.setXYZ(i,p.getX(i-1),p.getY(i-1)+h*lean,p.getZ(i-1)+h*up);if(look.rays){g.attributes.uv.setX(i-1,(i>>1)*look.rays/10);g.attributes.uv.setX(i,(i>>1)*look.rays/10);g.attributes.uv.needsUpdate=true;}}
  if(look.lowered&&o.name.startsWith('Bream ')&&o.name!=='Bream tail'){
   for(let i=1;i<p.count;i+=2){const a=new T.Vector3().fromBufferAttribute(p,i-1),b=new T.Vector3().fromBufferAttribute(p,i);b.lerp(a,look.lowered[o.name==='Bream dorsal'?0:1]);p.setXYZ(i,b.x,b.y,b.z);}
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 });
 // Recompute eye shader bounds after the shared shape transform.
 colourSnapper({traverse(fn){model.traverse(o=>{if(o.isMesh&&o.userData.sourceMaterial==='Eyes')fn(o);});}}).forEach(m=>owned.push(m));
 const body=appearance==='clay'?new T.MeshStandardMaterial({color:'#9ba8a6',roughness:.68,flatShading:true}):bodyMaterial(kind);owned.push(body);
 model.traverse(o=>{if(!o.isMesh||o.userData.sourceMaterial==='Eyes')return;if(o.userData.breamBody){o.material=body;return;}if(appearance!=='clay')o.material.color.set(look.fins[o.userData.sourceMaterial==='RedSnapper_Fins'?0:1]);});
 for(const f of pectoral){const p=f.mesh.geometry.attributes.position;f.rest=new Float32Array(p.array);f.anchor.fromArray(coastalPoint(kind,f.anchor.x,f.anchor.y,f.anchor.z));}
 for(const f of fins)f.roots=f.roots.map(p=>coastalPoint(kind,...p));
 const inspect=root.userData.inspect,dispose=root.userData.dispose;root.userData.inspect=()=>({...inspect(),kind,form:COASTAL_FORMS[kind],artVersion:COASTAL_ART_VERSION});root.userData.dispose=()=>{dispose();owned.forEach(m=>m.dispose());};root.userData.setTime(0);return root;
}
