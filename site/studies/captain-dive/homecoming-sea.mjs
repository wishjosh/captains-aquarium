import { createWorld } from "./reef-world.mjs?v=kid57";
import { bareRocks } from "./reef-compare.mjs?v=kid57";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid57";
import { boatPlace, newPatrol, newSwimmer } from "./reef-motion.mjs?v=kid57";
import { outcrops, restoreSites } from "./reef-restore-state.mjs?v=kid57";
import { restoreScenery } from "./reef-robot.mjs?v=kid57";
import { floorOf, makeCove } from "./reef-homecoming.mjs?v=kid57";
import { route } from "./homecoming-rules.mjs?v=kid57";
import { paint } from "./palette.mjs?v=kid57";

const ease = v => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const lerp = (a,b,t) => a + (b-a)*t;
// About two thirds of the dive's own pace: unhurried with the bubble beside him, and at the cove in some twelve seconds.
export const swimSpeed = 2.4;

// The mark stands at the captain's own height: where the two meet on the screen, the captain has arrived.
const SWIM_HEIGHT = 1.45, ARRIVE = 1.9;
export async function homeSea(canvas, checkpoint) {
  const world = await createWorld(canvas, false, true, bareRocks);
  const { T, scene } = world;
  for (const f of world.animals) {
    f.patrol = newPatrol();
    f.den = { hidden: true };
    f.node.visible = false;
  }
  world.radar.visible = world.bubble.visible = false;
  world.setRestoreUrchins(true);
  const boat = new BoatRoute(boatPlace);
  boat.reset(true, HOME);
  const beds = restoreScenery(world, restoreSites, outcrops);
  beds.bedUrchins.visible = false;
  for (const bed of beds.root) {
    bed.flag.visible = false;
    bed.kelp.visible = bed.mount.visible = bed.tablet.visible = true;
  }
  beds.mobile.visible = true;
  const den = await makeCove(world);
  const fish = Array.from({length:3}, den.fish);
  fish.forEach(node=>{node.scale.setScalar(.62); scene.add(node);});
  const shell = new T.Mesh(new T.SphereGeometry(1.23, 28, 18),
    new T.MeshPhongMaterial({ color: paint.sky, transparent: true, opacity: .18, shininess: 94, depthWrite: false }));
  const rim = new T.Mesh(new T.SphereGeometry(1.245, 28, 18),
    new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {
      tint: { value: new T.Color(paint.foam) }, alpha: { value: .82 },
    }, vertexShader: `
      varying vec3 normalAt;
      void main() { normalAt = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }
    `, fragmentShader: `
      varying vec3 normalAt;
      uniform vec3 tint;
      uniform float alpha;
      void main() { float edge = pow(1.0-abs(normalize(normalAt).z), 3.2); gl_FragColor = vec4(tint, edge * alpha); }
    ` }));
  shell.renderOrder = 6;
  rim.renderOrder = 7;
  scene.add(shell, rim);
  const bubble = new T.Vector3();
  const player = newSwimmer();
  const start = route[checkpoint - 1];
  player.x = start.x;
  player.z = start.z;
  player.y = floorOf(player.x, player.z) + 1.53;
  player.air = 1;
  bubble.set(player.x + 1.27, player.y + .29, player.z + .53);
  let time = 0, waypoint = checkpoint, ready = false;

  function movement(dx, dz, dt) {
    const speed = Math.min(1, Math.hypot(dx,dz));
    const mix = 1 - Math.exp(-dt * 8);
    player.vx = lerp(player.vx, dx * swimSpeed, mix);
    player.vz = lerp(player.vz, dz * swimSpeed, mix);
    player.x = Math.max(-12, Math.min(12, player.x + player.vx * dt));
    player.z = Math.max(-28, Math.min(8, player.z + player.vz * dt));
    const y = floorOf(player.x, player.z) + SWIM_HEIGHT;
    player.y = lerp(player.y, y, mix * .36);
    if (speed > .04) {
      const wanted = Math.atan2(dx, -dz), gap = wanted - player.heading;
      player.heading += Math.atan2(Math.sin(gap),Math.cos(gap))*mix;
    }
    player.cruise = lerp(player.cruise, speed,mix);
  }

  function putFish(dt) {
    const to=1-Math.exp(-dt*9);
    for(const [i,node] of fish.entries()){
      const bob=.055*Math.sin(time*2.2+i*2);
      const pos=new T.Vector3(bubble.x+[-.33,.37,0][i],bubble.y+[.05,.38,-.35][i]+bob,bubble.z+[.22,-.08,-.28][i]);
      if(dt)node.position.lerp(pos,to);
      else node.position.copy(pos);
      node.rotation.y=[-.92,1.62,.9][i]+.19*Math.sin(time*1.5+i);
      node.userData.setTime(time+i*.35);
    }
  }

  function draw(dx, dz, dt) {
    time+=dt;
    movement(ready?0:dx,ready?0:dz,dt);
    const target = route[waypoint];
    if (!ready && Math.hypot(player.x-target.x,player.z-target.z)<ARRIVE) {
      if (waypoint===route.length-1) ready=true;
      else waypoint++;
    }
    bubble.lerp(new T.Vector3(player.x+1.30,player.y+.32,player.z+.53),1-Math.exp(-dt*6));
    shell.position.copy(bubble);
    rim.position.copy(bubble);
    putFish(dt);
    beds.sway(time);
    beds.robot.pose(player,dt,time,{ lead:false, lightOn:false, flashAge:12, working:false });
    world.follow(player,dt,!dt);
    world.draw(player,time,dt,false,1,0,boat);
  }

  const bubbleBox=()=>{
    const pos=world.project(bubble), edge=world.project({x:bubble.x+1.33,y:bubble.y,z:bubble.z});
    return { ...pos, r:Math.max(34,Math.abs(edge.x-pos.x)) };
  };
  return {
    draw, bubbleBox, player,
    resize:()=>world.resize(),
    target:()=>world.project({ ...route[waypoint],y:floorOf(route[waypoint].x,route[waypoint].z)+SWIM_HEIGHT }),
    get ready() { return ready; }, get waypoint() { return waypoint; },
  };
}
