import { T } from "./reef-world.mjs?v=kid49";
import { createTurtle } from "./far-turtle.mjs?v=kid49";
import { createDolphin } from "./far-dolphin.mjs?v=kid49";
import { light } from "./far-sea.mjs?v=kid49";
import { waterColumn } from "./far-light.mjs?v=kid49";
import { paint } from "./palette.mjs?v=kid49";

export function digitalTank(container) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label","디지털 수조 · 바다거북과 남방큰돌고래");
  container.append(canvas);
  const renderer = new T.WebGLRenderer({ canvas, antialias:false, powerPreference:"low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.35));
  const scene = new T.Scene();
  scene.background = new T.Color(paint.deep);
  scene.fog = new T.Fog(paint.beds[2][1],13,39);
  light(scene);
  const water = waterColumn(scene,true);
  const camera = new T.PerspectiveCamera(29,1,.12,130);
  camera.position.set(0,-2.8,14.6);
  camera.lookAt(0,-2.75,-2);
  water.center(camera);
  const turtle = createTurtle(T);
  turtle.root.scale.setScalar(1.54);
  const dolphins = Array.from({length:3},(_,i)=>createDolphin(T,{fin:i,tone:.34+i*.21,scale:1.13-i*.08}));
  scene.add(turtle.root,...dolphins.map(animal=>animal.root));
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
  let job, previous, age=0;
  function draw(now) {
    job=requestAnimationFrame(draw);
    const dt=Math.min((now-(previous ?? now))/1000,.1);
    previous=now;
    if (document.hidden || document.getElementById("far-paused")?.open) return;
    age+=dt;
    water.time.value=age;
    turtle.root.position.set(-.12+1.43*Math.cos(age*.39),-4.18+.26*Math.sin(age),.24+.77*Math.sin(age*.39));
    turtle.root.rotation.y=Math.atan2(-.77*Math.cos(age*.39),-1.43*Math.sin(age*.39));
    turtle.update(age,dt,{speed:.58});
    dolphins.forEach((animal,i)=>{
      const t=age*.39+i*.66;
      animal.root.position.set((i-1)*1.73+.66*Math.sin(t),-1.03-i*.67+.14*Math.sin(t*2),-1.25-i*.96+.46*Math.cos(t));
      animal.root.rotation.y=-.14+.38*Math.sin(t*.82);
      animal.update(age+i*.3,dt,{speed:.67,turn:.23});
    });
    renderer.render(scene,camera);
  }
  job=requestAnimationFrame(draw);
  return { dispose() {
    observer.disconnect();
    cancelAnimationFrame(job);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  } };
}
