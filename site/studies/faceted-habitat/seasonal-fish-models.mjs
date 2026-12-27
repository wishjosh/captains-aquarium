import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import {createRockBream} from './rock-bream-model.mjs?v=kid51';
import {colourSnapper} from './snapper-appearance.mjs?v=kid51';
import {createCoastalSchool} from './coastal-fish-school.mjs?v=kid51';

// Eight fish of Jeju's four seasons, shaped on the same Quaternius RedSnapper (CC0) rig, eyes and
// native swim as the coastal fish. Each species gives its outline as numbers: the back and belly
// lines at eleven stations from snout to tail base, the fins' outlines and a painted pattern.
// Not in the game yet: no collection entry, place, play, tank or note uses this file.
export const SEASONAL_ART_VERSION='2026-12-26-newfish-2';
const Y0=-.020,Y1=.0225,SPAN=Y1-Y0;
// Stations along the body, snout 0 to tail base 1. Back and belly lines are in thousandths of the
// source unit: the snapper is 51.6 long, snout to tail tip, and the rock bream 31 tall.
const STATIONS=[0,.06,.13,.22,.33,.45,.58,.70,.81,.91,1];
// The dorsal fin has 18 roots at u = .24 .27 .31 .34 .38 .41 .45 .48 .52 .55 .59 .62 .66 .71 .75 .80 .85 .89
// and the anal fin 9 at u = .49 .54 .59 .64 .68 .73 .78 .82 .87. A height, or [height, lean back].
const TAILS={
 fork:s=>.0050+.0072*s,crescent:s=>.0026+.0124*s,notch:s=>.0092+.0030*s,round:s=>.0120-.0032*s*s,
 truncate:s=>.0106+.0006*s,emarginate:s=>.0078+.0046*s,fan:s=>.0128-.0022*s*s,
};
const SPECIES={
 // Greater amberjack: deeper and browner than the yellowtail, with a dark mask from the jaw through the eye to the nape.
 amberjackGreater:{name:'잿방어',latin:'Seriola dumerili',long:1.30,width:[.80,.86,.62],
  top:[.5,4.0,7.0,9.3,10.7,11.0,9.9,7.6,5.0,2.8,1.6],bot:[-1.5,-4.4,-6.6,-8.4,-9.5,-9.9,-9.0,-6.8,-4.3,-2.4,-1.6],
  palette:['#8b7480','#dccfc9','#f6f0e8','#54404c','#d9a55a'],shade:[.30,.52,.60,.86],eye:.80,
  tail:'crescent',tailTall:1.22,fins:['#8a7478','#9c888a'],
  dorsal:[0,0,[.0018,.5],[.0022,.6],[.0020,.7],[.0012,.8],0,[.0044,.5],[.0036,.6],.0029,.0026,.0025,.0024,.0023,.0022,.0020,.0016,0],
  anal:[0,[.0038,.5],[.0030,.6],.0024,.0022,.0021,.0019,.0015,0],rays:1.3,pelvic:.8,pectoral:1.0},
 // Japanese horse mackerel: slim, with a line of scutes that curves down behind the head.
 horseMackerel:{name:'전갱이',latin:'Trachurus japonicus',long:1.20,width:[.74,.76,.56],
  top:[.4,3.8,6.3,8.2,9.0,9.1,8.0,6.0,3.8,2.0,1.3],bot:[-1.6,-4.2,-6.0,-7.4,-8.1,-8.3,-7.4,-5.6,-3.4,-1.9,-1.3],
  palette:['#5d9186','#dfe3cf','#f8f5e8','#3d5650','#d2b354'],shade:[.26,.50,.62,.88],eye:.74,
  tail:'fork',tailTall:1.0,fins:['#d9c56a','#c9c79a'],
  dorsal:[0,[.0034,.45],[.0048,.5],[.0040,.62],[.0024,.75],0,0,[.0040,.5],[.0034,.6],.0027,.0024,.0022,.0021,.0020,.0019,.0017,.0013,0],
  anal:[0,[.0032,.5],[.0027,.6],.0022,.0020,.0019,.0017,.0013,0],rays:1.3,pelvic:.72,pectoral:1.05},
 // Mottled spinefoot: an olive oval with pale spots and one even, spiny fin along the whole back.
 spinefoot:{name:'독가시치',latin:'Siganus fuscescens',long:1.12,width:[.70,.76,.60],
  top:[.3,2.6,6.3,10.0,12.1,12.5,11.6,9.4,6.2,3.4,2.2],bot:[-1.5,-3.6,-6.6,-9.4,-10.8,-11.1,-10.2,-8.2,-5.4,-3.0,-2.2],
  palette:['#8d8b4f','#bdb67c','#e9e2bd','#5b5a34','#f3efd2'],shade:[.22,.48,.56,.86],eye:.84,
  tail:'notch',tailTall:.98,fins:['#a39f5e','#9a9858'],
  dorsal:[0,[.0034,.2],[.0027,.25],[.0038,.2],[.0029,.25],[.0039,.2],[.0030,.25],[.0039,.2],[.0030,.25],[.0038,.2],[.0029,.25],[.0036,.2],[.0034,.3],[.0036,.35],[.0034,.4],[.0027,.5],[.0015,.6],0],
  anal:[0,[.0030,.2],[.0024,.25],[.0032,.2],[.0025,.25],[.0031,.3],[.0027,.4],[.0015,.6],0],rays:1.0,pelvic:.8,pectoral:.95},
 // Rockfish: big eyes, a golden red-brown body with dark bars and a jutting lower jaw.
 rockfish:{name:'볼락',latin:'Sebastes inermis',long:1.16,width:[.86,.82,.62],
  top:[.6,4.6,8.0,10.2,11.0,10.8,9.6,7.4,5.0,3.2,2.5],bot:[-3.0,-5.6,-7.6,-9.0,-9.5,-9.3,-8.1,-6.1,-4.2,-2.8,-2.5],
  palette:['#a8682c','#dca350','#f7e6bf','#6e3c1d','#f0c070'],shade:[.22,.48,.56,.86],eye:1.04,eyeShift:[.0002,.0006],
  tail:'emarginate',tailTall:1.0,fins:['#c58242','#bb7839'],
  dorsal:[0,[.0034,.2],[.0028,.25],[.0044,.2],[.0034,.25],[.0048,.2],[.0037,.25],[.0046,.2],[.0034,.25],[.0036,.2],[.0024,.3],[.0042,.3],[.0050,.35],[.0052,.4],[.0046,.45],[.0034,.5],[.0018,.6],0],
  anal:[0,0,[.0038,.3],[.0048,.35],[.0046,.45],[.0034,.55],[.0018,.7],0,0],rays:1.0,pelvic:1.0,pectoral:1.25},
 // False kelpfish: a heavy red head, dark saddles on the back, a round tail and broad round pectoral fins.
 scorpionfish:{name:'쏨뱅이',latin:'Sebastiscus marmoratus',long:1.02,width:[1.18,.94,.70],
  top:[1.6,7.2,10.8,12.0,11.6,10.4,8.6,6.6,4.9,3.9,3.4],bot:[-4.0,-7.8,-9.8,-10.5,-10.1,-9.0,-7.4,-5.6,-4.3,-3.6,-3.4],
  palette:['#c26148','#e2917a','#f6dcc8','#7c3429','#fbe9d6'],shade:[.20,.46,.56,.84],eye:.92,
  tail:'round',tailTall:1.04,fins:['#d27a60','#cf7258'],
  dorsal:[0,[.0040,.15],[.0026,.2],[.0050,.15],[.0030,.2],[.0054,.15],[.0031,.2],[.0052,.15],[.0029,.2],[.0044,.15],[.0022,.25],[.0040,.3],[.0050,.35],[.0052,.4],[.0046,.45],[.0034,.5],[.0018,.6],0],
  anal:[0,0,[.0036,.3],[.0046,.35],[.0044,.45],[.0032,.55],[.0016,.7],0,0],rays:1.0,pelvic:1.05,pectoral:1.5},
 // Japanese anchovy: slim, the snout juts past a mouth slung underneath, a big eye right behind it, one short fin
 // in the middle of the back. It only swims in schools, so the outline and the silver flank come first.
 anchovy:{name:'멜',latin:'Engraulis japonicus',long:1.26,width:[.70,.76,.56],
  top:[2.9,4.7,6.0,7.0,7.4,7.2,6.3,4.9,3.3,2.0,1.3],bot:[1.0,-.1,-3.5,-5.8,-6.7,-6.8,-6.1,-4.7,-3.1,-1.8,-1.3],
  palette:['#2f5578','#dfeaec','#f8fbf6','#223f5c','#ffffff'],shade:[.18,.40,.66,.80],eye:.74,eyeShift:[-.0008,.0002],
  tail:'fork',tailTall:.9,fins:['#b9c9cc','#c4d2d2'],
  dorsal:[0,0,0,0,0,0,[.0036,.5],[.0040,.6],[.0030,.75],[.0016,.9],0,0,0,0,0,0,0,0],
  anal:[0,0,0,[.0022,.5],[.0020,.6],[.0015,.75],[.0008,.9],0,0],rays:1.3,pelvic:.5,pectoral:.9},
 // Thread-sail filefish: a flat diamond with a pointed snout, one spine above the eye and a fan tail.
 filefish:{name:'쥐치',latin:'Stephanolepis cirrhifer',long:.98,width:[.68,.74,.60],
  top:[.8,2.7,5.4,9.6,13.7,15.5,13.6,10.2,6.6,3.8,2.8],bot:[-.8,-2.5,-5.0,-8.8,-12.7,-15.3,-13.2,-9.4,-5.9,-3.6,-2.8],
  palette:['#b89f66','#d3c08d','#efe2bb','#6f5c3b','#e9d9a4'],shade:[.20,.46,.56,.86],eye:.80,eyeShift:[.0016,.0022],
  tail:'fan',tailTall:1.06,fins:['#cdb97a','#e0d29a'],
  dorsal:[0,[.0064,.42],0,0,0,0,0,[.0030,.25],[.0048,.3],[.0050,.35],[.0048,.35],[.0046,.35],[.0044,.35],[.0040,.4],[.0034,.45],[.0026,.5],[.0014,.6],0],
  anal:[0,[.0034,.3],[.0044,.35],[.0044,.35],[.0040,.4],[.0034,.45],[.0026,.5],[.0014,.6],0],rays:1.6,pelvic:0,pectoral:.9},
 // Scarbreast tuskfish: a steep blunt forehead, a pink-orange body and a dark slanting wedge with a pale band behind it.
 tuskfish:{name:'호박돔',latin:'Choerodon azurio',long:1.04,width:[.84,.80,.66],
  top:[2.0,8.0,11.4,12.9,13.2,12.8,11.6,9.4,6.8,4.6,3.8],bot:[-2.4,-5.8,-8.4,-10.1,-10.8,-10.8,-9.8,-7.8,-5.6,-4.2,-3.8],
  palette:['#d9806a','#eda58a','#f8dcc8','#7d4b4f','#fdeedd'],shade:[.20,.46,.58,.88],eye:.84,eyeShift:[.0006,.0010],
  tail:'truncate',tailTall:1.0,fins:['#e79a78','#e39473'],
  dorsal:[0,[.0026,.2],[.0028,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0029,.2],[.0030,.25],[.0033,.3],[.0038,.35],[.0040,.4],[.0034,.5],[.0018,.6],0],
  anal:[0,[.0022,.3],[.0030,.3],[.0033,.35],[.0036,.4],[.0036,.45],[.0030,.5],[.0016,.6],0],rays:1.0,pelvic:.9,pectoral:1.05},
};
export const SEASONAL_FORMS=Object.fromEntries(Object.entries(SPECIES).map(([kind,s])=>[kind,{name:s.name,latin:s.latin}]));
// Sea length in game units (1 = 48.4 cm), set from the body volume the design standard asks for.
export const SEASONAL_LENGTHS={amberjackGreater:2.293,horseMackerel:1.654,spinefoot:1.364,rockfish:1.302,scorpionfish:1.240,anchovy:1.198,filefish:1.219,tuskfish:1.322};

const table=(values,u)=>{
 if(u<=0)return values[0]+(values[1]-values[0])*u/STATIONS[1];
 for(let i=1;i<STATIONS.length;i++)if(u<=STATIONS[i]){const k=(u-STATIONS[i-1])/(STATIONS[i]-STATIONS[i-1]);return values[i-1]+(values[i]-values[i-1])*k;}
 return values[values.length-1];
};
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
// The source body's own back and belly lines, read once from the reshaped snapper.
const SAMPLES=48,sourceLines=new WeakMap();
function readSource(asset,model){
 if(sourceLines.has(asset))return sourceLines.get(asset);
 const proxies=[];model.traverse(o=>{if(o.isMesh&&o.userData.breamBody)proxies.push(new T.Mesh(o.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})));});
 const top=[],bot=[],ray=new T.Raycaster();
 for(let i=0;i<=SAMPLES;i++){
  const y=Y0+SPAN*Math.min(.995,Math.max(.012,i/SAMPLES));let hi=-1,lo=1;
  for(const x of[.0002,.0012]){
   ray.set(new T.Vector3(x,y,.06),new T.Vector3(0,0,-1));const a=ray.intersectObjects(proxies,false)[0];if(a)hi=Math.max(hi,a.point.z);
   ray.set(new T.Vector3(x,y,-.06),new T.Vector3(0,0,1));const b=ray.intersectObjects(proxies,false)[0];if(b)lo=Math.min(lo,b.point.z);
  }
  top.push(hi);bot.push(lo);
 }
 // A station the rays miss takes its neighbour's line.
 for(const line of[top,bot])for(let pass=0;pass<SAMPLES;pass++)for(let i=0;i<=SAMPLES;i++)if(Math.abs(line[i])===1){const near=[line[i-1],line[i+1]].find(n=>n!==undefined&&Math.abs(n)!==1);if(near!==undefined)line[i]=near;}
 proxies.forEach(p=>p.material.dispose());
 const at=(line,u)=>{const f=Math.min(SAMPLES,Math.max(0,u*SAMPLES)),i=Math.min(SAMPLES-1,Math.floor(f));return line[i]+(line[i+1]-line[i])*(f-i);};
 const lines={top:u=>at(top,u),bot:u=>at(bot,u)};sourceLines.set(asset,lines);return lines;
}
// Where a source point goes: [x, y, z, u, v], u along the body and v from belly (0) to back (1).
function warp(spec,source,x,y,z){
 const u=(y-Y0)/SPAN,w=spec.width,wide=u<.5?w[0]+(w[1]-w[0])*smooth(0,.5,u):w[1]+(w[2]-w[1])*smooth(.5,1,u);
 if(u<=1){
  const st=source.top(u),sb=source.bot(u),t=(z-sb)/Math.max(.0022,st-sb),tt=table(spec.top,u)/1000,tb=table(spec.bot,u)/1000;
  return[x*wide,y*spec.long,tb+t*(tt-tb),u,t];
 }
 // The tail keeps its own length; its height grows from the tail base's to the species'.
 const base=(spec.top[10]-spec.bot[10])/1000/Math.max(.0022,source.top(1)-source.bot(1)),tall=base+(spec.tailTall-base)*smooth(Y1,Y1+.0045,y);
 return[x*wide,Y1*spec.long+(y-Y1),z*tall,u,.5];
}
// A point of the finished body from (u, v), for placing the pattern.
const place=(spec,u,v)=>{const tt=table(spec.top,u)/1000,tb=table(spec.bot,u)/1000;return[(Y0+SPAN*u)*spec.long,tb+v*(tt-tb)];};
const f=n=>n.toFixed(6),v2=p=>`vec2(${f(p[0])},${f(p[1])})`;
// Each pattern paints `col` from p (rest position: x side, y along, z up), u and v. `e` is the eye's centre.
const PATTERNS={
 amberjackGreater:(s,e)=>{const b=place(s,.375,1.0);return`
  vec2 dir=normalize(${v2(b)}-${v2(e)});float off=dot(p.yz-${v2(e)},vec2(-dir.y,dir.x));float along=dot(p.yz-${v2(e)},dir);
  float mask=(1.0-smoothstep(.0012,.0017,abs(off)))*smoothstep(-.0078,-.0066,along);col=mix(col,ink,mask*.88);
  float stripe=(1.0-smoothstep(.045,.075,abs(v-.50)))*smoothstep(.20,.30,u)*(1.0-smoothstep(.90,1.0,u));col=mix(col,accent,stripe*.62);`;},
 horseMackerel:(s,e)=>{const spot=[e[0]+.0056,e[1]+.0008];return`
  float line=mix(.74,.50,smoothstep(.30,.52,u));float scute=(1.0-smoothstep(.040,.060,abs(v-line)))*smoothstep(.24,.30,u);
  float tooth=.72+.28*step(.5,fract(u*46.0));col=mix(col,accent*tooth,scute*.86);
  float glow=(1.0-smoothstep(.10,.22,abs(v-.50)))*smoothstep(.2,.4,u);col=mix(col,accent,glow*.16);
  float gill=1.0-smoothstep(.55,1.0,length((p.yz-${v2(spot)})/vec2(.0011,.0013)));col=mix(col,ink,gill*.78);`;},
 spinefoot:(s,e)=>{const patch=[e[0]+.0066,e[1]+.0004];return`
  vec2 g=p.yz/vec2(.0040,.0033);g.y+=.5*mod(floor(g.x),2.0);float dotted=1.0-smoothstep(.17,.27,length(fract(g)-.5));
  dotted*=smoothstep(.20,.27,u)*smoothstep(.14,.24,v)*(1.0-smoothstep(.95,1.0,u));col=mix(col,accent,dotted*.80);
  float blot=1.0-smoothstep(.55,1.0,length((p.yz-${v2(patch)})/vec2(.0017,.0015)));col=mix(col,ink,blot*.60);`;},
 rockfish:()=>`
  float bars=0.0;for(int i=0;i<5;i++){float c=.31+float(i)*.137;bars=max(bars,1.0-smoothstep(.030,.046,abs(u+.018*sin(v*8.0+float(i))-c)));}
  bars*=smoothstep(.30,.56,v);col=mix(col,ink,bars*.62);
  float cheek=(1.0-smoothstep(.0,.07,abs(u-.20)))*(1.0-smoothstep(.0,.10,abs(v-.34)));col=mix(col,ink,cheek*.18);`,
 scorpionfish:()=>`
  float saddle=0.0;for(int i=0;i<4;i++){float c=.30+float(i)*.165;saddle=max(saddle,(1.0-smoothstep(.040,.062,abs(u-c)))*smoothstep(.50+.07*sin(float(i)*2.3),.66,v));}
  col=mix(col,ink,saddle*.74);
  vec2 g=p.yz/vec2(.0042,.0036);g.y+=.5*mod(floor(g.x),2.0);float pale=1.0-smoothstep(.18,.30,length(fract(g)-.5));
  pale*=smoothstep(.22,.30,u)*(1.0-smoothstep(.46,.58,v))*smoothstep(.06,.16,v);col=mix(col,accent,pale*.85);
  float marble=smoothstep(.2,.9,sin(p.y*900.0+sin(p.z*700.0)*1.4));col=mix(col,ink,marble*.10*smoothstep(.3,.5,v));`,
 anchovy:()=>`
  float band=(1.0-smoothstep(.09,.13,abs(v-.54)))*smoothstep(.16,.24,u);col=mix(col,accent,band*.95);
  float edge=(1.0-smoothstep(.012,.03,abs(v-.69)))*smoothstep(.16,.24,u);col=mix(col,ink,edge*.35);
  float gape=(1.0-smoothstep(.028,.048,abs(v-mix(.34,.15,smoothstep(.015,.20,u)))))*smoothstep(.010,.025,u)*(1.0-smoothstep(.195,.215,u));col=mix(col,ink,gape*.82);`,
 filefish:()=>`
  float row=v*7.0+.6*sin(u*9.0);float dash=step(.42,fract(u*4.3+floor(row)*.37));float streak=(1.0-smoothstep(.16,.28,abs(fract(row)-.5)))*dash;
  streak*=smoothstep(.22,.32,u)*(1.0-smoothstep(.90,1.0,u))*smoothstep(.10,.2,v)*(1.0-smoothstep(.84,.94,v));col=mix(col,ink,streak*.58);
  float cloud=1.0-smoothstep(.5,1.0,length(vec2((u-.56)/.16,(v-.52)/.24)));col=mix(col,ink,cloud*.20);`,
 tuskfish:s=>{const a=place(s,.635,1.0),b=place(s,.395,.36);return`
  vec2 dir=normalize(${v2(a)}-${v2(b)});vec2 rel=p.yz-${v2(b)};float along=dot(rel,dir)/distance(${v2(a)},${v2(b)});float off=dot(rel,vec2(dir.y,-dir.x));
  float reach=smoothstep(-.04,.04,along)*(1.0-smoothstep(1.02,1.10,along));float half_=mix(.0007,.0016,clamp(along,0.0,1.0));
  float front=smoothstep(-.0012,.0010,-off);col=mix(col,mix(col,ink,.22),front*smoothstep(.12,.2,u));
  float pale=(1.0-smoothstep(half_*1.5,half_*1.5+.0005,abs(off-half_*2.5)))*reach;col=mix(col,accent,pale*.92);
  float wedge=(1.0-smoothstep(half_,half_+.0004,abs(off)))*reach;col=mix(col,ink,wedge*.86);`;},
};
function bodyMaterial(kind,spec,eye){
 const m=new T.MeshStandardMaterial({color:'#ffffff',flatShading:true,roughness:.68});m.name=kind+' seasonal body';m.customProgramCacheKey=()=>kind+'-seasonal-body-'+SEASONAL_ART_VERSION;
 const [b0,b1,s0,s1]=spec.shade;
 m.onBeforeCompile=s=>{
  ['back','side','belly','ink','accent'].forEach((n,i)=>s.uniforms['season_'+n]={value:new T.Color(spec.palette[i])});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float breamPart;attribute vec2 seasonUV;varying float seasonPart;varying vec3 seasonRest;varying vec2 seasonAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nseasonRest=position;seasonPart=breamPart;seasonAt=seasonUV;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float seasonPart;varying vec3 seasonRest;varying vec2 seasonAt;uniform vec3 season_back,season_side,season_belly,season_ink,season_accent;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 p=seasonRest,back=season_back,side=season_side,belly=season_belly,ink=season_ink,accent=season_accent;float u=seasonAt.x,v=seasonAt.y;
   vec3 col=mix(belly,side,smoothstep(${f(b0)},${f(b1)},v));col=mix(col,back,smoothstep(${f(s0)},${f(s1)},v));
   ${PATTERNS[kind](spec,eye)}
   if(seasonPart>.5)col=mix(side,back,.42);
   diffuseColor.rgb=col;}`);
 };return m;
}
// A lighter fish for schools. Edges collapse, cheapest first, onto vertices that are already there, so the
// skin, the fin strokes and the paint coordinates stay as they are; only each mesh's triangle list changes.
// `meshes` share one surface (the body is two meshes); `share` is the part of the triangles to keep.
const LIGHT={body:.34,eyes:.50,tail:.50,membrane:1};
function lighten(meshes,share){
 const keys=new Map(),at=[],reps=[],tris=[],around=[],P=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),N=new T.Vector3(),M=new T.Vector3();
 const normal=(a,b,c,out)=>out.crossVectors(A.subVectors(at[b],at[a]),B.subVectors(at[c],at[a]));
 meshes.forEach((mesh,m)=>{
  const g=mesh.geometry,p=g.attributes.position,index=g.index?g.index.array:Array.from({length:p.count},(_,i)=>i);
  const weld=i=>{P.fromBufferAttribute(p,i);const k=Math.round(P.x*2e6)+','+Math.round(P.y*2e6)+','+Math.round(P.z*2e6);let w=keys.get(k);if(w===undefined){w=at.length;keys.set(k,w);at.push(P.clone());reps.push(new Map());around.push(new Set());}if(!reps[w].has(m))reps[w].set(m,i);return w;};
  for(let i=0;i<index.length;i+=3){const v=[index[i],index[i+1],index[i+2]],w=v.map(weld);if(w[0]===w[1]||w[1]===w[2]||w[0]===w[2]||normal(...w,N).length()<1e-12)continue;const t={m,v,w};tris.push(t);w.forEach(x=>around[x].add(t));}
 });
 const shared=(a,b)=>{let n=0;for(const t of around[a])if(t.w.includes(b))n++;return n;};
 const ring=a=>{const set=new Set();for(const t of around[a])for(const x of t.w)if(x!==a)set.add(x);return set;};
 const rim=a=>{for(const n of ring(a))if(shared(a,n)===1)return true;return false;};
 // Each vertex remembers the planes it lies on (and a wall along any open edge): [aa ab ac ad bb bc bd cc cd dd].
 const Q=at.map(()=>new Float64Array(10)),plane=(q,n,point,weight)=>{const d=-n.dot(point),k=[n.x,n.y,n.z,d];let i=0;for(let r=0;r<4;r++)for(let c=r;c<4;c++)q[i++]+=weight*k[r]*k[c];};
 for(const t of tris){
  normal(...t.w,N);const area=N.length()/2;N.normalize();const flat=N.clone();t.w.forEach(x=>plane(Q[x],flat,at[x],area));
  for(let e=0;e<3;e++){const a=t.w[e],b=t.w[(e+1)%3];if(shared(a,b)!==1)continue;const span=M.subVectors(at[b],at[a]),wall=new T.Vector3().crossVectors(span,flat).normalize(),weight=span.lengthSq()*8;plane(Q[a],wall,at[a],weight);plane(Q[b],wall,at[a],weight);}
 }
 const error=(a,b)=>{const q=Q[a],r=Q[b],{x,y,z}=at[b],k=i=>q[i]+r[i];return k(0)*x*x+2*k(1)*x*y+2*k(2)*x*z+2*k(3)*x+k(4)*y*y+2*k(5)*y*z+2*k(6)*y+k(7)*z*z+2*k(8)*z+k(9);};
 // a may move onto b if nothing folds over, an open edge stays an edge and every mesh around a owns a vertex at b.
 const allowed=(a,b)=>{
  const across=shared(a,b);if(rim(a)&&across!==1)return false;
  const mine=ring(a);let common=0;for(const x of ring(b))if(mine.has(x))common++;if(common!==across)return false;
  for(const t of around[a]){if(t.w.includes(b))continue;if(!reps[b].has(t.m))return false;const w=t.w.map(x=>x===a?b:x);normal(...t.w,N);normal(...w,M);if(M.length()<1e-12||N.dot(M)<.2*N.length()*M.length())return false;}
  return true;
 };
 // Every vertex keeps its cheapest move; a move that is refused stays barred until its surroundings change.
 const best=[],barred=at.map(()=>new Set()),price=a=>{let low=Infinity,to=-1;for(const b of ring(a))if(!barred[a].has(b)){const c=error(a,b);if(c<low){low=c;to=b;}}best[a]=[low,to];};
 at.forEach((_,a)=>price(a));
 let left=tris.length;const goal=Math.round(left*share);
 while(left>goal){
  let a=-1,low=Infinity;for(let i=0;i<best.length;i++)if(best[i][0]<low){low=best[i][0];a=i;}
  if(a<0)break;const b=best[a][1];
  if(!allowed(a,b)){barred[a].add(b);price(a);continue;}
  for(const t of[...around[a]]){
   if(t.w.includes(b)){t.dead=true;left--;t.w.forEach(x=>around[x].delete(t));continue;}
   const i=t.w.indexOf(a);t.w[i]=b;t.v[i]=reps[b].get(t.m);around[b].add(t);
  }
  around[a].clear();best[a]=[Infinity,-1];for(let i=0;i<10;i++)Q[b][i]+=Q[a][i];
  for(const n of[b,...ring(b)]){barred[n].clear();price(n);}
 }
 meshes.forEach((mesh,m)=>mesh.geometry.setIndex(tris.filter(t=>!t.dead&&t.m===m).flatMap(t=>t.v)));
}
// `length` is the fish's own length, snout to tail tip, in game units. `light` gives the school's lighter fish.
export function createSeasonalFish(asset,{kind,length=SEASONAL_LENGTHS[kind],appearance='colour',light=false}={}){
 const spec=SPECIES[kind];if(!spec)throw Error('Unknown seasonal species '+kind);
 const root=createRockBream(asset,{length:1,appearance});root.userData.setTime(0);
 const {model,pectoral,fins}=root.userData.validation,owned=[],source=readSource(asset,model),move=(x,y,z)=>warp(spec,source,x,y,z);
 let near=Infinity,far=-Infinity,triangles=0,eyeAt=[0,0];
 model.traverse(o=>{
  if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,eye=o.userData.sourceMaterial==='Eyes',tailFin=o.userData.sourceMaterial==='RedSnapper_Fins',at=new Float32Array(p.count*2);
  const boxes=[new T.Box3(),new T.Box3()];if(eye)for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i);boxes[v.x<0?0:1].expandByPoint(v);}
  const centres=eye?boxes.map(b=>b.getCenter(new T.Vector3())):[],shift=spec.eyeShift||[0,0];
  if(eye){const n=move(centres[1].x,centres[1].y,centres[1].z);eyeAt=[n[1]+shift[0],n[2]+shift[1]];}
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=0,v=.5;
   if(tailFin&&y>.020){const spread=Math.min(1,Math.abs(z)/.0093),ratio=(y-.020)/(.0117*(.66+.36*spread));y=.020+ratio*TAILS[spec.tail](spread);}
   if(eye){const c=centres[x<0?0:1],n=move(c.x,c.y,c.z);[x,y,z]=[n[0]+(x-c.x)*spec.eye,n[1]+shift[0]+(y-c.y)*spec.eye,n[2]+shift[1]+(z-c.z)*spec.eye];}
   else [x,y,z,u,v]=move(x,y,z);
   p.setXYZ(i,x,y,z);at[i*2]=u;at[i*2+1]=v;near=Math.min(near,y);far=Math.max(far,y);
  }
  g.setAttribute('seasonUV',new T.Float32BufferAttribute(at,2));
  const outline=o.name==='Bream dorsal'?spec.dorsal:o.name==='Bream anal'?spec.anal:null;
  if(outline)for(let i=1;i<p.count;i+=2){const [h,lean=.15]=[outline[i>>1]].flat(),up=o.name==='Bream dorsal'?1:-1;p.setXYZ(i,p.getX(i-1),p.getY(i-1)+h*lean,p.getZ(i-1)+h*up);g.attributes.uv.setX(i-1,(i>>1)*spec.rays/10);g.attributes.uv.setX(i,(i>>1)*spec.rays/10);g.attributes.uv.needsUpdate=true;}
  if(o.name.startsWith('Bream pelvic')){if(!spec.pelvic)o.visible=false;else for(let i=1;i<p.count;i+=2){const a=new T.Vector3().fromBufferAttribute(p,i-1),b=new T.Vector3().fromBufferAttribute(p,i);b.sub(a).multiplyScalar(spec.pelvic).add(a);p.setXYZ(i,b.x,b.y,b.z);}}
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  if(o.visible&&!light)triangles+=(g.index?.count||p.count)/3;
 });
 // The pectoral fins grow or shrink about their roots, lying as close to the body as before.
 for(const fin of pectoral){
  const p=fin.mesh.geometry.attributes.position;fin.anchor.fromArray(move(fin.anchor.x,fin.anchor.y,fin.anchor.z));
  for(const i of fin.ids)p.setXYZ(i,p.getX(i),fin.anchor.y+(p.getY(i)-fin.anchor.y)*spec.pectoral,fin.anchor.z+(p.getZ(i)-fin.anchor.z)*spec.pectoral);
 }
 for(const fin of pectoral){fin.rest=new Float32Array(fin.mesh.geometry.attributes.position.array);fin.mesh.geometry.computeVertexNormals();}
 for(const fin of fins)fin.roots=fin.roots.map(p=>move(...p).slice(0,3));
 if(light){
  const parts={body:[],eyes:[],tail:[],membrane:[]};model.traverse(o=>{if(o.isMesh&&o.visible)parts[o.userData.breamBody?'body':o.userData.sourceMaterial==='Eyes'?'eyes':o.userData.sourceMaterial==='RedSnapper_Fins'?'tail':'membrane'].push(o);});
  lighten(parts.body,LIGHT.body);lighten(parts.eyes,LIGHT.eyes);lighten(parts.tail,LIGHT.tail);parts.membrane.forEach(o=>lighten([o],LIGHT.membrane));
  model.traverse(o=>{if(o.isMesh&&o.visible){triangles+=o.geometry.index.count/3;if(o.userData.sourceMaterial==='Eyes')o.geometry.computeVertexNormals();}});
 }
 // Recompute the eye shader's bounds after the shape change.
 colourSnapper({traverse(fn){model.traverse(o=>{if(o.isMesh&&o.userData.sourceMaterial==='Eyes')fn(o);});}}).forEach(m=>owned.push(m));
 const clay=appearance==='clay',body=clay?new T.MeshStandardMaterial({color:'#9ba8a6',roughness:.68,flatShading:true}):bodyMaterial(kind,spec,eyeAt);owned.push(body);
 model.traverse(o=>{if(!o.isMesh||o.userData.sourceMaterial==='Eyes')return;if(o.userData.breamBody){o.material=body;return;}if(!clay)o.material.color.set(spec.fins[o.userData.sourceMaterial==='RedSnapper_Fins'?0:1]);});
 // The source is 51.6 thousandths long; scale so that `length` is this fish's own.
 const own=far-near;root.children[0].scale.multiplyScalar(length*.0516/own);
 const inspect=root.userData.inspect,dispose=root.userData.dispose;
 root.userData.inspect=()=>({...inspect(),kind,form:SEASONAL_FORMS[kind],length,triangles,light,artVersion:SEASONAL_ART_VERSION});
 root.userData.dispose=()=>{dispose();owned.forEach(m=>m.dispose());};root.userData.setTime(0);return root;
}
// A baked school of one seasonal species: four draw batches however many swim. The anchovy, which is only
// ever seen in schools, takes the lighter fish unless told otherwise.
export function createSeasonalSchool(asset,{kind,count,time,length=SEASONAL_LENGTHS[kind],light=kind==='anchovy'}){
 return createCoastalSchool(asset,{kind,count,time,root:createSeasonalFish(asset,{kind,length,light})});
}
