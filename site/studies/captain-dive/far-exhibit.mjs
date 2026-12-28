import { T } from "./reef-world.mjs?v=kid55";
import { createTurtle } from "./far-turtle.mjs?v=kid55";
import { createDolphin } from "./far-dolphin.mjs?v=kid55";
import { light } from "./far-sea.mjs?v=kid55";
import { waterColumn } from "./far-light.mjs?v=kid55";
import { filmed } from "./far-animals.mjs?v=kid55";
import { paint } from "./palette.mjs?v=kid55";

const wide = { eye: new T.Vector3(0, -2.8, 14.6), at: new T.Vector3(0, -2.75, -2) };
// A finger is wider than a thin tail: the touched box reaches this many pixels past the animal.
const REACH = 14;

// With `onSelect` the animals can be touched, and each kind wears its name; the story's last scene only watches.
export function digitalTank(container, { onSelect } = {}) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label","디지털 수조 · 바다거북과 남방큰돌고래");
  container.append(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, powerPreference:"low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
  const scene = new T.Scene();
  scene.background = new T.Color(paint.deep);
  scene.fog = new T.Fog(paint.beds[2][1],13,39);
  light(scene);
  const water = waterColumn(scene,true);
  const camera = new T.PerspectiveCamera(29,1,.12,130);
  const eye = wide.eye.clone(), at = wide.at.clone();
  const turtle = createTurtle(T);
  turtle.root.scale.setScalar(1.54);
  const dolphins = Array.from({length:3},(_,i)=>createDolphin(T,{fin:i,tone:.34+i*.21,scale:1.13-i*.08}));
  scene.add(turtle.root,...dolphins.map(animal=>animal.root));

  // Each one keeps its own time on its path, so the one being looked at can wait while the others swim on.
  const swimmers = [
    { kind:"turtle", animal:turtle, time:0, gait:{speed:.58}, path(t,root) {
      root.position.set(-.12+1.43*Math.cos(t*.39),-4.18+.26*Math.sin(t),.24+.77*Math.sin(t*.39));
      return Math.atan2(-.77*Math.cos(t*.39),-1.43*Math.sin(t*.39));
    } },
    ...dolphins.map((animal,i)=>({ kind:"dolphin", animal, time:i*.3, gait:{speed:.67,turn:.23}, path(time,root) {
      const t=(time-i*.3)*.39+i*.66;
      root.position.set((i-1)*1.73+.66*Math.sin(t),-1.03-i*.67+.14*Math.sin(t*2),-1.25-i*.96+.46*Math.cos(t));
      return -.14+.38*Math.sin(t*.82);
    } })),
  ];
  const corner = new T.Vector3(), middle = new T.Vector3(), size = new T.Vector3();
  for (const swimmer of swimmers) {
    const { root }=swimmer.animal;
    // The body's own box, measured once while it lies straight; it then travels with the animal.
    root.updateWorldMatrix(true,true);
    swimmer.body=new T.Box3().setFromObject(root,true);
    swimmer.body.getSize(size);
    swimmer.length=Math.max(size.x,size.z);
    swimmer.body.applyMatrix4(root.matrixWorld.clone().invert());
    root.rotation.y=swimmer.path(swimmer.time,root);
  }
  let chosen = null;

  const fit = () => {
    const width=canvas.clientWidth || 1, height=canvas.clientHeight || 1;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    // Preserve at least the same horizontal clearance in a tall display.
    camera.fov=Math.max(29,2*Math.atan(.222/camera.aspect)*180/Math.PI);
    camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(fit);
  observer.observe(canvas);
  fit();

  // Where an animal stands on the screen, in the canvas's own pixels.
  function outline({ animal, body }) {
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
    for (let i=0;i<8;i++) {
      corner.set(i&1 ? body.max.x : body.min.x,i&2 ? body.max.y : body.min.y,i&4 ? body.max.z : body.min.z)
        .applyMatrix4(animal.root.matrixWorld).project(camera);
      const x=(corner.x+1)/2*canvas.clientWidth, y=(1-corner.y)/2*canvas.clientHeight;
      left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    return { left, right, top, bottom };
  }
  function touched(x,y) {
    let best=null, nearest=Infinity;
    for (const swimmer of swimmers) {
      const r=outline(swimmer);
      const dx=Math.abs(x-(r.left+r.right)/2)/((r.right-r.left)/2+REACH);
      const dy=Math.abs(y-(r.top+r.bottom)/2)/((r.bottom-r.top)/2+REACH);
      const far=Math.max(dx,dy);
      if (far<=1 && far<nearest) { nearest=far; best=swimmer; }
    }
    return best;
  }
  function choose(swimmer) {
    chosen=swimmer;
    for (const { tag } of tags) tag.hidden=!!chosen;
    onSelect(chosen?.kind ?? null);
  }
  const tags = !onSelect ? [] : [swimmers[0],swimmers[1]].map(swimmer => {
    const tag=document.createElement("button");
    tag.type="button";
    tag.className="key quiet-key compact far-tag";
    tag.textContent=filmed[swimmer.kind].name;
    tag.onclick=()=>choose(swimmer);
    container.append(tag);
    return { tag, swimmer };
  });
  if (onSelect) canvas.onclick=event=>{
    const r=canvas.getBoundingClientRect();
    const found=touched(event.clientX-r.x,event.clientY-r.y);
    if (found!==chosen) choose(found);
  };

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wantEye = new T.Vector3(), wantAt = new T.Vector3();
  function look(dt) {
    if (chosen) {
      chosen.body.getCenter(middle).applyMatrix4(chosen.animal.root.matrixWorld);
      const half=Math.tan(camera.fov*Math.PI/360)*Math.min(camera.aspect,1.5);
      wantAt.copy(middle);
      wantEye.set(middle.x,middle.y+.3,middle.z+chosen.length*.62/half);
    } else { wantAt.copy(wide.at); wantEye.copy(wide.eye); }
    const near=calm ? 1 : 1-Math.exp(-dt*4.5);
    eye.lerp(wantEye,near);
    at.lerp(wantAt,near);
    camera.position.copy(eye);
    camera.lookAt(at);
    water.center(camera);
  }
  let job, previous, age=0;
  function draw(now) {
    job=requestAnimationFrame(draw);
    const dt=Math.min((now-(previous ?? now))/1000,.1);
    previous=now;
    if (document.hidden || document.getElementById("far-paused")?.open) return;
    age+=dt;
    water.time.value=age;
    for (const swimmer of swimmers) {
      const { root }=swimmer.animal;
      if (swimmer!==chosen) swimmer.time+=dt;
      // The one being looked at shows its side and turns a little; it finds its way again when it is let go.
      const yaw=swimmer===chosen ? .1+.42*Math.sin(age*.55) : swimmer.path(swimmer.time,root);
      const turn=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));
      root.rotation.y+=turn*(1-Math.exp(-dt*(swimmer===chosen ? 3 : 6)));
      swimmer.animal.update(age+swimmers.indexOf(swimmer)*.3,dt,swimmer.gait);
    }
    look(dt);
    renderer.render(scene,camera);
    for (const { tag, swimmer } of tags) {
      if (tag.hidden) continue;
      const r=outline(swimmer), half=tag.offsetWidth/2+6;
      const x=Math.max(half,Math.min(canvas.clientWidth-half,(r.left+r.right)/2));
      tag.style.left=x+"px";
      const top=swimmer.kind==="turtle" ? r.bottom+6 : r.top-tag.offsetHeight-8;
      tag.style.top=Math.max(6,Math.min(canvas.clientHeight-tag.offsetHeight-10,top))+"px";
    }
  }
  job=requestAnimationFrame(draw);
  return { release() { if (chosen) choose(null); }, dispose() {
    observer.disconnect();
    cancelAnimationFrame(job);
    renderer.dispose();
    renderer.forceContextLoss();
    for (const { tag } of tags) tag.remove();
    canvas.remove();
  } };
}
