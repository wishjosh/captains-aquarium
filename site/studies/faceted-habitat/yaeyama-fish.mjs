// The fish of the Yaeyama weir on the game's shared rig (Quaternius RedSnapper, CC0): its bones, eyes, fin
// strokes and native swim stay as they are, and the skin is moved to each species' own back and belly
// lines, the way seasonal-fish-models.mjs does for Jeju's. Nose +Z, up +Y, like every fish of the game.
// Colours come in from captain-dive/palette.mjs (okinawaLife).
import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createRockBream} from './rock-bream-model.mjs?v=kid62';
import {colourSnapper} from './snapper-appearance.mjs?v=kid62';
import {createCoastalSchool} from './coastal-fish-school.mjs?v=kid62';
import {createSeasonalFish} from './seasonal-fish-models.mjs?v=kid62';

const Y0=-.020,Y1=.0225,SPAN=Y1-Y0;
// Body stations, snout 0 to tail base 1; the lines are in thousandths of the source unit (the snapper is 51.6 long).
const STATIONS=[0,.06,.13,.22,.33,.45,.58,.70,.81,.91,1];
const TAILS={fork:s=>.0046+.0084*s,fan:s=>.0122-.0026*s*s};
// Dorsal roots at u = .24 .27 .31 .34 .38 .41 .45 .48 .52 .55 .59 .62 .66 .71 .75 .80 .85 .89, anal at .49 .54 .59 .64
// .68 .73 .78 .82 .87. A height, or [height, how far the ray leans back].
export const YAEYAMA_FISH={
 // Dash-and-dot goatfish, the one that works through sand: long, a round forehead running down to a low mouth, a tall
 // first fin apart from a low second one, a forked tail and two barbels under the chin.
 goatfish:{name:'수염촉수',latin:'Parupeneus barberinus',long:1.30,length:1.45,width:[.92,.84,.60],
  top:[-2.2,2.0,5.6,8.9,10.6,10.2,8.8,6.9,4.8,3.1,2.4],bot:[-5.6,-7.3,-8.0,-8.0,-7.8,-7.4,-6.6,-5.2,-3.7,-2.7,-2.4],
  shade:[.10,.40,.60,.90],eye:.90,eyeShift:[0,.0003],tail:'fork',tailTall:1.04,
  dorsal:[0,[.0066,.35],[.0082,.5],[.0072,.62],[.0050,.8],[.0024,1],0,0,0,[.0050,.4],[.0052,.5],[.0044,.6],[.0036,.7],[.0028,.8],[.0016,.9],0,0,0],
  anal:[0,0,[.0044,.45],[.0048,.55],[.0040,.65],[.0028,.8],[.0014,.9],0,0],rays:1.2,pelvic:1.25,pectoral:1.15,barbels:true},
 // Blue devil: a short pointed oval, one even spiny fin that rises into a lobe, and a rounded tail. The male is blue to the
 // very end; the female's tail is clear and she has a dark spot where the dorsal fin ends.
 cyanea:{name:'파랑점자돔',latin:'Chrysiptera cyanea',long:1.02,length:.93,width:[.74,.76,.62],
  top:[.2,4.4,7.4,9.9,11.4,11.4,10.2,8.1,5.8,4.2,3.6],bot:[-2.0,-5.0,-7.2,-9.0,-10.2,-10.3,-9.2,-7.2,-5.0,-3.8,-3.6],
  shade:[.10,.42,.60,.92],eye:.82,tail:'fan',tailTall:1.02,
  dorsal:[0,[.0026,.3],[.0030,.3],[.0033,.3],[.0035,.3],[.0036,.3],[.0037,.3],[.0038,.3],[.0039,.3],[.0040,.35],[.0042,.4],[.0046,.45],[.0053,.55],[.0056,.7],[.0046,.9],[.0026,1.1],[.0008,1],0],
  anal:[0,[.0026,.3],[.0036,.4],[.0046,.5],[.0052,.65],[.0046,.85],[.0026,1.1],[.0008,1],0],rays:1.3,pelvic:1.15,pectoral:1.0},
};
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),{lerp,clamp}=T.MathUtils;
const table=(values,u)=>{
 if(u<=0)return values[0]+(values[1]-values[0])*u/STATIONS[1];
 for(let i=1;i<STATIONS.length;i++)if(u<=STATIONS[i])return lerp(values[i-1],values[i],(u-STATIONS[i-1])/(STATIONS[i]-STATIONS[i-1]));
 return values[values.length-1];
};
// The source body's back and belly lines, read once.
const SAMPLES=48,sources=new WeakMap();
function readSource(asset,model){
 if(sources.has(asset))return sources.get(asset);
 const skins=[],ray=new T.Raycaster(),top=[],bot=[];model.traverse(o=>{if(o.isMesh&&o.userData.breamBody)skins.push(new T.Mesh(o.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})));});
 for(let i=0;i<=SAMPLES;i++){
  const y=Y0+SPAN*clamp(i/SAMPLES,.012,.995),z=[-1,1];
  for(const x of[.0002,.0012])for(const side of[0,1]){const s=side?-1:1;ray.set(new T.Vector3(x,y,.06*s),new T.Vector3(0,0,-s));const hit=ray.intersectObjects(skins,false)[0];if(hit)z[side]=side?Math.min(z[side],hit.point.z):Math.max(z[side],hit.point.z);}
  top.push(z[0]);bot.push(z[1]);
 }
 for(const line of[top,bot])for(let pass=0;pass<SAMPLES;pass++)for(let i=0;i<=SAMPLES;i++)if(Math.abs(line[i])===1){const near=[line[i-1],line[i+1]].find(n=>n!==undefined&&Math.abs(n)!==1);if(near!==undefined)line[i]=near;}
 skins.forEach(m=>m.material.dispose());
 const at=line=>u=>{const f=clamp(u*SAMPLES,0,SAMPLES),i=Math.min(SAMPLES-1,Math.floor(f));return lerp(line[i],line[i+1],f-i);},lines={top:at(top),bot:at(bot)};sources.set(asset,lines);return lines;
}
// Where a source point goes: [x, y, z, u along the body, v from belly 0 to back 1].
function warp(spec,source,x,y,z){
 const u=(y-Y0)/SPAN,w=spec.width,wide=u<.5?lerp(w[0],w[1],smooth(0,.5,u)):lerp(w[1],w[2],smooth(.5,1,u));
 if(u<=1){const st=source.top(u),sb=source.bot(u),t=(z-sb)/Math.max(.0022,st-sb),tb=table(spec.bot,u)/1000;return[x*wide,y*spec.long,tb+t*(table(spec.top,u)/1000-tb),u,t];}
 const base=(spec.top[10]-spec.bot[10])/1000/Math.max(.0022,source.top(1)-source.bot(1));
 return[x*wide,Y1*spec.long+(y-Y1),z*lerp(base,spec.tailTall,smooth(Y1,Y1+.0045,y)),u,.5];
}
const n=x=>x.toFixed(6),v2=p=>`vec2(${n(p[0])},${n(p[1])})`;
// Each paints `col` from p (rest position: x side, y along, z up), u and v. `e` is the eye's centre.
const PATTERNS={
 // One dark line from the snout through the eye and along the back to under the second fin, gold above it, and a round
 // spot on the tail stalk.
 goatfish:e=>`
  float run=mix(${n(e[1]*1000)},5.6,smoothstep(-.012,.012,p.y))*.001;run=mix(run,.0040,smoothstep(.012,.024,p.y));float off=p.z-run;
  float gold=smoothstep(.0012,.0022,off)*(1.0-smoothstep(.0036,.0050,off))*smoothstep(.16,.26,u)*(1.0-smoothstep(.72,.90,u));col=mix(col,accent,gold*.80);
  float line=(1.0-smoothstep(.00125,.00170,abs(off)))*smoothstep(.015,.035,u)*(1.0-smoothstep(.715,.735,u));col=mix(col,ink,line*.94);
  float spot=1.0-smoothstep(.80,1.0,length(vec2((u-.905)*SPAN_LONG,p.z-.0006)/vec2(.0023,.0019)));col=mix(col,ink,spot*.94);`.replace('SPAN_LONG',n(SPAN*1.30)),
 // A black line from the snout through the eye and a few dark dots behind it; the rest is blue.
 cyanea:(e,female)=>`${female?`
  float mark=1.0-smoothstep(.70,1.0,length(vec2((u-.865)/.050,(v-.90)/.20)));col=mix(col,ink,mark*.92);`:''}
  vec2 rel=p.yz-${v2(e)};float line=(1.0-smoothstep(.00075,.00115,abs(rel.y-.0002+rel.x*.10)))*(1.0-smoothstep(.0044,.0052,rel.x));col=mix(col,ink,line*.92);
  vec2 g=vec2((rel.x-.0052)/.0021,(rel.y-.0004)/.0019);vec2 c=floor(g+.5);float dots=(1.0-smoothstep(.20,.34,length(g-c)))*step(.5,c.x)*step(c.x,4.5)*step(abs(c.y-1.0),1.2)*step(.5,mod(c.x+c.y,2.0));col=mix(col,ink,dots*.60);
  float shine=(1.0-smoothstep(.05,.16,abs(v-.60)))*smoothstep(.25,.40,u)*(1.0-smoothstep(.80,.98,u));col=mix(col,accent,shine*.34);`,
};
function bodyMaterial(kind,spec,colours,eye,female){
 const m=new T.MeshStandardMaterial({color:'#ffffff',flatShading:true,roughness:.68});m.name=kind+' yaeyama body';m.customProgramCacheKey=()=>kind+(female?'-female':'')+'-yaeyama-body-2';
 const [b0,b1,s0,s1]=spec.shade;
 m.onBeforeCompile=s=>{
  for(const role of['back','side','belly','ink','accent'])s.uniforms['season_'+role]={value:new T.Color(colours[role])};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float breamPart;attribute vec2 seasonUV;varying float seasonPart;varying vec3 seasonRest;varying vec2 seasonAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nseasonRest=position;seasonPart=breamPart;seasonAt=seasonUV;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float seasonPart;varying vec3 seasonRest;varying vec2 seasonAt;uniform vec3 season_back,season_side,season_belly,season_ink,season_accent;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 p=seasonRest,back=season_back,side=season_side,belly=season_belly,ink=season_ink,accent=season_accent;float u=seasonAt.x,v=seasonAt.y;
   vec3 col=mix(belly,side,smoothstep(${n(b0)},${n(b1)},v));col=mix(col,back,smoothstep(${n(s0)},${n(s1)},v));
   ${PATTERNS[kind](eye,female)}
   if(seasonPart>.5)col=mix(side,back,.42);
   diffuseColor.rgb=col;}`);
 };return m;
}

// The goatfish's two barbels: one mesh hung from the head, bent each frame. They lie back along the chin,
// or reach down and comb the sand in turn.
const KNOTS=6,SIDES=5;
function barbels(colour,scale){
 const position=new Float32Array(2*(KNOTS*SIDES+1)*3),index=[];
 for(let b=0;b<2;b++){const o=b*(KNOTS*SIDES+1);for(let k=0;k<KNOTS;k++)for(let j=0;j<SIDES;j++){const a=o+k*SIDES+j,c=o+k*SIDES+(j+1)%SIDES;if(k<KNOTS-1)index.push(a,c,a+SIDES,c,c+SIDES,a+SIDES);else index.push(a,c,o+KNOTS*SIDES);}}
 const g=new T.BufferGeometry(),attribute=new T.BufferAttribute(position,3);attribute.setUsage(T.DynamicDrawUsage);g.setAttribute('position',attribute);g.setIndex(index);
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:colour,roughness:.7,flatShading:true,side:T.DoubleSide}));mesh.name='goatfish barbels';mesh.frustumCulled=false;mesh.castShadow=true;
 const long=.250*scale,thick=.0215*scale,at=new T.Vector3(),way=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(),tips=[new T.Vector3(),new T.Vector3()];
 // `reach` 0 folded back, 1 down in the sand; z ahead, y up, in the head's own space.
 function pose(t,reach){
  for(let b=0;b<2;b++){
   const side=b?1:-1,o=(b*(KNOTS*SIDES+1))*3,beat=t*8.2+b*Math.PI,comb=Math.sin(beat);
   at.set(side*.026*scale,0,0);
   for(let k=0;k<KNOTS;k++){
    const s=k/(KNOTS-1),fold=lerp(-2.42+.10*Math.sin(t*2.4+s*2+b),-1.02+.42*comb*(1-.3*s)+.55*s,reach);
    // The angle in the fish's middle plane: 0 ahead, -90 degrees down, -180 back.
    way.set(side*lerp(.10,.34+.12*Math.cos(beat),reach),Math.sin(fold),Math.cos(fold)).normalize();
    across.set(1,0,0).addScaledVector(way,-way.x).normalize();up.crossVectors(way,across);
    const r=thick*(1-.62*s);
    for(let j=0;j<SIDES;j++){const a=j/SIDES*Math.PI*2,i=o+(k*SIDES+j)*3;position[i]=at.x+(across.x*Math.cos(a)+up.x*Math.sin(a))*r;position[i+1]=at.y+(across.y*Math.cos(a)+up.y*Math.sin(a))*r;position[i+2]=at.z+(across.z*Math.cos(a)+up.z*Math.sin(a))*r;}
    at.addScaledVector(way,long/(KNOTS-1));
   }
   const i=o+KNOTS*SIDES*3;position[i]=at.x;position[i+1]=at.y;position[i+2]=at.z;tips[b].copy(at);
  }
  attribute.needsUpdate=true;g.computeVertexNormals();
 }
 pose(0,0);return{mesh,pose,tips};
}

// `length` is snout to tail tip in game units. `female` gives the blue devil her clear tail. `colours` is { back, side, belly, ink, accent, tail, fin, barbel }.
// node.userData.update(dt, state): for the goatfish 'swim' (default), 'dig' (nose down, barbels in the sand) or
// 'look' (head up, still, glancing about). It eases from one to the next by itself.
export function createYaeyamaFish(asset,{kind,colours,length=YAEYAMA_FISH[kind]?.length,female=false,appearance='colour'}){
 const spec=YAEYAMA_FISH[kind];if(!spec)throw Error('Unknown Yaeyama fish '+kind);
 const fish=createRockBream(asset,{length:1,appearance});fish.userData.setTime(0);
 const {model,pectoral,fins}=fish.userData.validation,owned=[],source=readSource(asset,model),move=(x,y,z)=>warp(spec,source,x,y,z),shift=spec.eyeShift||[0,0];
 let near=Infinity,far=-Infinity,triangles=0,eyeAt=[0,0];
 model.traverse(o=>{
  if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,eye=o.userData.sourceMaterial==='Eyes',tail=o.userData.sourceMaterial==='RedSnapper_Fins',at=new Float32Array(p.count*2),boxes=[new T.Box3(),new T.Box3()];
  if(eye)for(let i=0;i<p.count;i++){const q=new T.Vector3().fromBufferAttribute(p,i);boxes[q.x<0?0:1].expandByPoint(q);}
  const centres=eye?boxes.map(b=>b.getCenter(new T.Vector3())):[];
  if(eye){const c=move(...centres[1].toArray());eyeAt=[c[1]+shift[0],c[2]+shift[1]];}
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=0,v=.5;
   if(tail&&y>.020){const spread=Math.min(1,Math.abs(z)/.0093);y=.020+(y-.020)/(.0117*(.66+.36*spread))*TAILS[spec.tail](spread);}
   if(eye){const c=centres[x<0?0:1],m=move(c.x,c.y,c.z);[x,y,z]=[m[0]+(x-c.x)*spec.eye,m[1]+shift[0]+(y-c.y)*spec.eye,m[2]+shift[1]+(z-c.z)*spec.eye];}
   else[x,y,z,u,v]=move(x,y,z);
   p.setXYZ(i,x,y,z);at[i*2]=u;at[i*2+1]=v;near=Math.min(near,y);far=Math.max(far,y);
  }
  g.setAttribute('seasonUV',new T.Float32BufferAttribute(at,2));
  const outline=o.name==='Bream dorsal'?spec.dorsal:o.name==='Bream anal'?spec.anal:null;
  if(outline)for(let i=1;i<p.count;i+=2){const [h,lean=.15]=[outline[i>>1]].flat(),up=o.name==='Bream dorsal'?1:-1;p.setXYZ(i,p.getX(i-1),p.getY(i-1)+h*lean,p.getZ(i-1)+h*up);g.attributes.uv.setX(i-1,(i>>1)*spec.rays/10);g.attributes.uv.setX(i,(i>>1)*spec.rays/10);g.attributes.uv.needsUpdate=true;}
  if(o.name.startsWith('Bream pelvic'))for(let i=1;i<p.count;i+=2){const a=new T.Vector3().fromBufferAttribute(p,i-1),b=new T.Vector3().fromBufferAttribute(p,i).sub(a).multiplyScalar(spec.pelvic).add(a);p.setXYZ(i,b.x,b.y,b.z);}
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();triangles+=(g.index?.count||p.count)/3;
 });
 for(const fin of pectoral){const p=fin.mesh.geometry.attributes.position;fin.anchor.fromArray(move(fin.anchor.x,fin.anchor.y,fin.anchor.z));for(const i of fin.ids)p.setXYZ(i,p.getX(i),fin.anchor.y+(p.getY(i)-fin.anchor.y)*spec.pectoral,fin.anchor.z+(p.getZ(i)-fin.anchor.z)*spec.pectoral);}
 for(const fin of pectoral){fin.rest=new Float32Array(fin.mesh.geometry.attributes.position.array);fin.mesh.geometry.computeVertexNormals();}
 for(const fin of fins)fin.roots=fin.roots.map(p=>move(...p).slice(0,3));
 colourSnapper({traverse(fn){model.traverse(o=>{if(o.isMesh&&o.userData.sourceMaterial==='Eyes')fn(o);});}}).forEach(m=>owned.push(m));
 const clay=appearance==='clay',body=clay?new T.MeshStandardMaterial({color:'#9ba8a6',roughness:.68,flatShading:true}):bodyMaterial(kind,spec,colours,eyeAt,female);owned.push(body);
 model.traverse(o=>{if(!o.isMesh||o.userData.sourceMaterial==='Eyes')return;if(o.userData.breamBody){o.material=body;return;}if(!clay)o.material.color.set(o.userData.sourceMaterial==='RedSnapper_Fins'?colours.tail:colours.fin);if(female&&o.userData.sourceMaterial==='RedSnapper_Fins'){o.material.color.set(colours.clear);o.material.transparent=true;o.material.opacity=.42;o.material.depthWrite=false;o.material.forceSinglePass=true;}});
 const grow=length*.0516/(far-near);fish.children[0].scale.multiplyScalar(grow);

 // The fish hangs in a root of its own, so that a pose tilts it about its middle and leaves the root to the scene.
 const root=new T.Group(),tilt=new T.Group();root.name=spec.name;root.add(tilt);tilt.add(fish);
 let time=0,swim=0,dig=0,look=0,feelers=null;const mouth=new T.Object3D();mouth.name='mouth';
 if(spec.barbels){
  feelers=barbels(clay?'#9ba8a6':colours.barbel,length/1.45);root.updateMatrixWorld(true);
  // Hung from the bone that carries the chin, so they go where the head goes.
  const skin=[],chin=new T.Vector3(0,(Y0+SPAN*.085)*spec.long,(table(spec.bot,.085)+.55)/1000);model.traverse(o=>{if(o.isSkinnedMesh&&o.userData.breamBody)skin.push(o);});
  let best=null,gap=Infinity;const q=new T.Vector3();
  for(const o of skin){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const d=q.fromBufferAttribute(p,i).distanceToSquared(chin);if(d<gap){gap=d;best=[o,i];}}}
  const [o,i]=best,w=[0,1,2,3].map(j=>o.geometry.attributes.skinWeight.array[i*4+j]),bone=o.skeleton.bones[o.geometry.attributes.skinIndex.array[i*4+w.indexOf(Math.max(...w))]];
  o.skeleton.update();const place=o.applyBoneTransform(i,chin.clone()).applyMatrix4(o.matrixWorld);
  feelers.mesh.position.copy(place);feelers.mesh.add(mouth);root.add(feelers.mesh);root.updateMatrixWorld(true);bone.attach(feelers.mesh);triangles+=feelers.mesh.geometry.index.count/3;
 }
 function pose(){
  fish.userData.setTime(swim);
  // Working along the sand he noses in and out in little jabs; looking up he turns his face from side to side.
  const jab=Math.max(0,Math.sin(time*4.1))**2;
  tilt.rotation.set(dig*(.50+.07*jab)-look*.13,look*.20*Math.sin(time*1.7),0);
  tilt.position.set(0,-dig*.03*length*jab,dig*.035*length*jab);
  if(feelers){feelers.pose(time,dig);mouth.position.addVectors(feelers.tips[0],feelers.tips[1]).multiplyScalar(.5);}
 }
 root.userData.setTime=t=>{time=swim=t;pose();};
 root.userData.update=(dt,state='swim')=>{
  const step=Math.min(dt,.1),to=(now,on,rate)=>now+(on-now)*(1-Math.exp(-rate*step));time+=step;
  dig=to(dig,state==='dig'?1:0,5);look=to(look,state==='look'?1:0,9);swim+=step*(1-.45*dig-.72*look);pose();
 };
 root.userData.setPose=(d,l,t=time)=>{dig=d;look=l;time=swim=t;pose();};
 root.userData.mouth=mouth;
 root.userData.validation=fish.userData.validation;
 root.userData.inspect=()=>({kind,name:spec.name,latin:spec.latin,length,triangles,source:'Quaternius RedSnapper / Poly Pizza CC0'});
 root.userData.dispose=()=>{fish.userData.dispose();owned.forEach(m=>m.dispose());feelers?.mesh.geometry.dispose();feelers?.mesh.material.dispose();};
 pose();return root;
}
// Several of one kind baked together: four draws however many swim. Same calls as createCoastalSchool.
export const createYaeyamaSchool=(asset,{kind,colours,count,time,length,female})=>{const root=createYaeyamaFish(asset,{kind,colours,length,female});return createCoastalSchool(asset,{kind,count,time,root});};
