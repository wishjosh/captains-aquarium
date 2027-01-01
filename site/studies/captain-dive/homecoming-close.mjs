import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid74";
import { GROUPER_LENGTH } from "../faceted-habitat/grouper-model.mjs?v=kid74";
import { boulder, brightenEyesAndHead, fishWidth } from "./care-view.mjs?v=kid74";
import { loadReefModels } from "./reef-fish.mjs?v=kid74";
import { KidCaptain } from "./kid-captain.mjs?v=kid74";
import { makeBreath } from "./reef-world.mjs?v=kid74";
import { CAPTAIN } from "./reef-motion.mjs?v=kid74";
import { makeRobot, restorationKelp } from "./reef-robot.mjs?v=kid74";
import { releaseState, rubBubble, waitForFish } from "./homecoming-rules.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

const smooth = t => { const x = Math.min(1, Math.max(0,t)); return x*x*(3-2*x); };
const mix = T.MathUtils.lerp;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const coast = (x,y,yaw,z=52) => ({ x,y,yaw,z });
const swimFrom = (a,b,t) => coast(mix(a.x,b.x,t),mix(a.y,b.y,t),b.yaw,mix(a.z,b.z,t));

function summerLight(scene) {
  const uniforms = Object.fromEntries(Object.entries({
    clear: paint.shallows, deep: paint.deep, warm: paint.sun, shelf: paint.shelf,
  }).map(([key, hex]) => [key, {value: new T.Color(hex)}]));
  const water = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms, depthWrite:false,
    vertexShader: `
      varying vec2 waterAt;
      void main(){waterAt=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader: `
      varying vec2 waterAt;
      uniform vec3 clear, deep, warm, shelf;
      void main(){
        float y=waterAt.y;
        vec3 color=mix(deep,shelf,pow(y,.84));
        color=mix(color,clear,pow(y,3.7)*.86);
        float shaft=waterAt.x+.51*y;
        float sunray=pow(.5+.5*sin(shaft*26.+3.),5.)*.46+pow(.5+.5*sin(shaft*14.+.7),12.)*.41;
        color=mix(color,warm,sunray*smoothstep(.0,.94,y)*.41);
        color=mix(color,warm,exp(-5.5*distance(waterAt,vec2(.19,1.07)))*.42);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  }));
  water.position.z=-360;
  water.renderOrder=-10;
  scene.add(water);
  const lamp=new T.DirectionalLight(paint.sun,2.13);
  lamp.position.set(-3,7,5);
  scene.add(lamp,new T.HemisphereLight(paint.daylight,paint.tank.sand,2.03));
  return water;
}

// A cutout, at the front edge of the hollow. Even at spring size the tail and belly are inside the stone.
function peekMaterial(model) {
  const plane=new T.Plane(new T.Vector3(-1,0,0),0), materials=new Set();
  model.traverse(node=>{if(node.isMesh)for(const m of Array.isArray(node.material)?node.material:[node.material])materials.add(m);});
  return (on,edge)=>{
    plane.constant=edge;
    for(const m of materials) if(Boolean(m.clippingPlanes)!==on) {
      m.clippingPlanes=on?[plane]:null;
      m.needsUpdate=true;
    }
  };
}

const bodyPath = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid74";
const stonePath = "../../assets/nature/rock_largeA.glb";

export async function openCloseView(canvas, glass) {
  const loader=new GLTFLoader();
  const [makeFish, kid, rock]=await Promise.all([
    loadReefModels([8]),
    loader.loadAsync(new URL(bodyPath,import.meta.url).href),
    loader.loadAsync(new URL(stonePath,import.meta.url).href),
  ]);
  const renderer=new T.WebGLRenderer({ canvas,antialias:true,powerPreference:"low-power" });
  renderer.localClippingEnabled=true;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,1650);
  camera.position.z=630;
  const wash=summerLight(scene);
  const fish=Array.from({length:3},()=>makeFish(8));
  fish.forEach(brightenEyesAndHead);
  scene.add(...fish);
  const peek=peekMaterial(fish[2]);

  const group=new T.Group();
  scene.add(group);
  const captain=new KidCaptain(kid,group);
  const helmet=makeBreath(scene), head=new T.Vector3();
  const up=new T.Vector3(0,1,0), across=new T.Vector3(), parentFrame=new T.Quaternion();
  const gazeTurn=new T.Quaternion(), gazeTilt=new T.Quaternion();
  const charm=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshPhongMaterial({
    color:paint.care.bubble, transparent:true, opacity:.70, shininess:96,
  }));
  const necklace=new T.Mesh(new T.TorusGeometry(.098,.008,7,36),new T.MeshLambertMaterial({color:paint.buoy.line}));
  necklace.rotation.set(1.06,.39,1.31);
  const neck = new T.Vector3();
  scene.add(necklace,charm);

  const helperRoot=new T.Group(), helper=makeRobot(helperRoot,T);
  scene.add(helperRoot);

  const kelp=restorationKelp(T);
  const shrubs=[
    [.045,.95,.31,-30],[.19,.96,.18,-105],[.28,.98,.14,-127],[.65,.91,.17,-149],
    [1.035,1.005,.36,12],[1.09,.98,.23,18],[-.02,1.02,.28,15],[.87,.97,.115,8],
  ].map(([x,y,h,z],i)=>({x,y,h,z,node:kelp.shrub(scene,i)}));
  const stoneLayout=[
    [-.05,.88,.42,.26,-246,2], [.25,.87,.50,.17,-255,2], [.66,.86,.48,.30,-259,2],
    [1.05,.82,.51,.35,-241,2], [.05,.99,.65,.11,-135,3], [.53,.99,.63,.14,-140,3],
    [.92,1.01,.77,.14,-118,3],
  ].map(([x,y,w,h,z,i])=>({x,y,w,h,z,node:boulder(rock, i===2?paint.tank.haze[1]:paint.tank.sandShade,i%3)}));
  const cave=[
    [.891,.763,.21,.245,-25,paint.den.mouth],
    [.87,.646,.32,.13,39,paint.den.cap],
    [.976,.774,.14,.247,46,paint.den.side],
    [.766,.785,.134,.231,56,paint.den.wall],
    [.883,.883,.276,.102,20,paint.den.step],
  ].map(([x,y,w,h,z,tone],i)=>({x,y,w,h,z,node:boulder(rock,tone,i%3)}));
  scene.add(...[...stoneLayout,...cave].map(v=>v.node));
  const ctx=glass.getContext("2d");
  const release=releaseState(), trace=[];
  let w=1,h=1,span=1,unit=1,time=0,bounds, phase=0, current;
  let shy=coast(0,0,-1.27), reachUntil=0, helmetRadius=0, gazeYaw=0, gazePitch=0;

  const gx=x=>x*w-w/2, gy=y=>h/2-y*h;
  const narrow=()=>w/h<.95;
  function resize() {
    w=canvas.clientWidth||innerWidth;
    h=canvas.clientHeight||innerHeight;
    unit=Math.min(w,h*1.18);
    span=fishWidth(4,w,h);
    const pixel=Math.min(devicePixelRatio||1,2);
    renderer.setPixelRatio(pixel);
    renderer.setSize(w,h,false);
    glass.width=Math.round(w*pixel);
    glass.height=Math.round(h*pixel);
    ctx.setTransform(pixel,0,0,pixel,0,0);
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
    wash.scale.set(w,h,1);
    const rx=Math.min(w*.32,span*.81), ry=Math.min(h*.31,span*1.11);
    bounds={x:w*(narrow()?.56:.53),y:h*.47,r:Math.min(rx,ry),rx,ry};
    for(const p of [...stoneLayout,...cave]){
      p.node.position.set(gx(p.x),gy(p.y),p.z);
      p.node.scale.set(p.w*unit,p.h*h,p.w*unit*.51);
    }
    for(const s of shrubs){
      s.node.position.set(gx(s.x),gy(s.y),s.z);
      s.node.scale.setScalar(s.h*h*.67);
    }
    shy=inside(2);
  }

  function inside(i) {
    const wide=!narrow();
    return coast(bounds.x/w + [0,.034,-.016][i],bounds.y/h + [-.56,0,.59][i]*bounds.ry/h,
      [1.52,-1.40,1.31][i],43+i*4+(wide?3:0));
  }

  function hit(p) {
    return ((p.x-bounds.x)/(bounds.rx+10))**2 + ((p.y-bounds.y)/(bounds.ry+10))**2 <= 1;
  }

  function rub(p,last,distance) {
    if(!hit(p)||release.wear>=1)return;
    const n=Math.max(1,Math.ceil(distance/13));
    for(let i=1;i<=n;i++){
      const x=mix(last.x,p.x,i/n),y=mix(last.y,p.y,i/n);
      if(hit({x,y}))trace.push({x:(x-bounds.x)/bounds.rx,y:(y-bounds.y)/bounds.ry});
    }
    if(trace.length>145)trace.splice(0,trace.length-145);
    if(distance>1)reachUntil=time+.24;
    rubBubble(release,distance);
  }

  function through(i,t) {
    const start=inside(i);
    if(i===0){
      const end=coast(narrow()?.73:.78,.25,1.33,20);
      const orbit = q=>{
        const a=.75+q*Math.PI*2;
        return coast(Math.min(1-span/w*.52-5/w,.75+.13*Math.cos(a)),.365+.095*Math.sin(a),
          Math.sin(a)>.1?-1.39:1.39,38+55*Math.cos(a));
      };
      if(t<.82)return swimFrom(start,orbit(0),smooth(t/.82));
      const q=Math.min(1,(t-.82)/3.5);
      if(q<1)return orbit(q);
      return swimFrom(orbit(1),end,smooth((t-4.32)/1.13));
    }
    // Leave the whole snout outside the head bubble, including while the captain bobs.
    const outside=(head.x+w/2+helmetRadius+span*.53+8)/w;
    const close=coast(Math.max(narrow()?.398:.365,outside),T.MathUtils.clamp(.5-head.y/h,.38,.63),-1.55,104);
    if(t<2.45)return swimFrom(start,close,smooth((t-.25)/2.2));
    if(t<3.15)return close;
    return swimFrom(close,coast(.51,.478,-1.34,85),smooth((t-3.15)/2.28));
  }

  function timid(wait) {
    const start=inside(2), pause=coast(.66,.641,1.29,54);
    if(wait<2.8){
      const lift=smooth((wait-.9)/.94)*(1-smooth((wait-1.95)/.81));
      return swimFrom(start,pause,lift*.64);
    }
    const pass=coast(.705,.722,1.37,53);
    if(wait<6.45)return swimFrom(start,pass,smooth((wait-3.18)/3.12));
    const doorway=.861;
    return swimFrom(pass,coast(doorway+span/w*.185,.77,-1.41,65),smooth((wait-6.45)/1.48));
  }

  function paintFilm(op) {
    ctx.clearRect(0,0,w,h);
    if(op<=0)return;
    const {x,y,rx,ry}=bounds;
    const sheen=ctx.createLinearGradient(x-rx,y-ry,x+rx,y+ry);
    sheen.addColorStop(0,paint.foam+"78");
    sheen.addColorStop(.34,paint.shallows+"2a");
    sheen.addColorStop(.63,paint.deep+"10");
    sheen.addColorStop(1,paint.foam+"5c");
    ctx.globalAlpha=op;
    ctx.fillStyle=sheen;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=2.5;
    ctx.strokeStyle=paint.foam+"b5";ctx.stroke();
    ctx.strokeStyle=paint.foam+"e0";
    ctx.lineWidth=Math.max(3,unit*.016);
    ctx.beginPath();ctx.ellipse(x,y,rx*.94,ry*.95,0,3.6,4.27);ctx.stroke();
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="destination-out";
    for(const p of trace){
      const px=x+p.x*rx,py=y+p.y*ry, r=Math.max(16,unit*.087);
      const clear=ctx.createRadialGradient(px,py,0,px,py,r);
      clear.addColorStop(0,paint.foam+"bc");
      clear.addColorStop(.56,paint.foam+"77");
      clear.addColorStop(1,paint.foam+"00");
      ctx.fillStyle=clear;ctx.fillRect(px-r,py-r,r*2,r*2);
    }
    ctx.globalCompositeOperation="source-over";
  }

  function draw(dx,dz,dt,held) {
    const animate=!still();
    time+=dt;
    waitForFish(release,dt,held);
    const opened=release.wear>=1;
    const t=opened?release.age:0, wait=release.wait;
    phase=wait<1.8?0:wait<3.05?1:wait<5.8?2:wait<7.72?3:4;
    const cx=narrow()?.146:.212;
    const reaching=!opened&&held&&time<reachUntil;
    const scale=Math.min(span*.54,h*.19);
    const clip=reaching?"Dive_Reach":"Swim_Idle_Loop";
    const poseTime=reaching?captain.clips.Dive_Reach.getClip().duration*.68:animate?time*.39:.31;
    captain.sample(clip,poseTime,dt,.24,false);
    const lean=reaching?.42:.19;
    captain.root.position.set(gx(cx),gy(.619)+Math.sin(time*1.28)*2*(+animate),108);
    captain.root.scale.setScalar(scale);
    captain.root.rotation.y=1.41;
    captain.tilt.rotation.set(lean,0,-.078);
    captain.root.updateMatrixWorld(true);
    captain.equipment.center.getWorldPosition(head);
    helmetRadius=CAPTAIN.radius*scale/CAPTAIN.scale;
    if(opened) {
      const visitor=through(1,t), den=timid(wait);
      const turn=smooth((wait-3.45)/1.6);
      const x=gx(mix(visitor.x,den.x,turn))-head.x;
      const y=gy(mix(visitor.y,den.y,turn))-head.y;
      const z=mix(visitor.z,den.z,turn)-head.z;
      const yaw=Math.atan2(x,z);
      const soften=animate&&dt?1-Math.exp(-dt*7):1;
      gazeYaw=mix(gazeYaw,T.MathUtils.clamp(yaw-captain.root.rotation.y,-.32,.42),soften);
      gazePitch=mix(gazePitch,T.MathUtils.clamp(-Math.atan2(y,Math.hypot(x,z)),-.21,.31),soften);
      // Turn the head in the sea's axes, keeping the waiting stroke in the shoulders and hands.
      const bone=captain.bones.Head;
      bone.parent.getWorldQuaternion(parentFrame);
      gazeTurn.setFromAxisAngle(up,gazeYaw);
      across.set(Math.cos(yaw),0,-Math.sin(yaw));
      gazeTilt.setFromAxisAngle(across,gazePitch);
      gazeTurn.premultiply(gazeTilt).multiply(parentFrame);
      bone.quaternion.premultiply(parentFrame.invert().multiply(gazeTurn));
      captain.root.updateMatrixWorld(true);
      captain.equipment.center.getWorldPosition(head);
    }
    camera.updateMatrixWorld();
    helmet.update(captain,{air:1,y:0},camera,time,scale/CAPTAIN.scale,0,1);
    captain.bones.neck_01.getWorldPosition(neck);
    necklace.position.copy(neck);
    necklace.position.y-=span*.027;
    necklace.position.z+=span*.06;
    necklace.scale.setScalar(span*.68);
    charm.position.copy(necklace.position);
    charm.position.x+=span*.062;
    charm.position.y-=span*.039;
    charm.position.z+=span*.014;
    charm.scale.set(span*.04,span*.047,span*.039);
    helperRoot.position.set(gx(cx-.037),gy(.785)+Math.sin(time*1.41)*2*(+animate),123);
    helperRoot.scale.setScalar(Math.min(unit*.102,h*.15));
    helperRoot.rotation.set(.12,-.24,.16);
    if(animate)for(const rotor of helper.hubs)rotor.rotation.x=time*4;
    kelp.clock.value=animate?time:0;
    current=fish.map((node,i)=>{
      let p=inside(i);
      if(opened){
        if(i<2)p=through(i,t);
        else {
          const target=timid(wait), gain=dt?1-Math.exp(-dt*5.7):1;
          shy=swimFrom(shy,target,gain);
          p=shy;
        }
      } else if(i===2)shy=p;
      const hiddenHead=i===2&&opened&&wait>7.17;
      const wobble=animate?Math.sin(time*1.6+i*2.1)*3.2:0;
      node.position.set(gx(p.x),gy(p.y)+wobble,p.z);
      node.rotation.y=p.yaw;
      node.rotation.z=animate?Math.sin(time*1.63+i)*.066:0;
      node.scale.setScalar(span/GROUPER_LENGTH);
      node.userData.setTime(animate?time+i*.34:i*.34);
      if(i===2)peek(hiddenHead,gx(.861));
      return {x:p.x*w,y:p.y*h,yaw:p.yaw,length:span*Math.abs(Math.sin(p.yaw)),hiddenHead};
    });
    renderer.render(scene,camera);
    paintFilm(opened?Math.max(0,1-t*2.8):1-release.wear*.68);
  }

  function photograph() {
    const frame=document.createElement("canvas");
    const scale=Math.min(1,720/Math.max(canvas.width,canvas.height));
    frame.width=Math.round(canvas.width*scale);frame.height=Math.round(canvas.height*scale);
    frame.getContext("2d").drawImage(canvas,0,0,frame.width,frame.height);
    return frame.toDataURL("image/jpeg",.87);
  }

  return {
    draw, resize, photograph, release, hit, rub, ready:true, close:true,
    bubbleBox:()=>bounds, get fish(){return current;},get phase(){return phase;},
  };
}
