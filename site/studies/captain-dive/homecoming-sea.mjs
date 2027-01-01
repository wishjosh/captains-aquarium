import { createWorld } from "./reef-world.mjs?v=kid75";
import { bareRocks } from "./reef-compare.mjs?v=kid75";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid75";
import { boatPlace, CAPTAIN, newPatrol, newSwimmer, rocks, slideRocks } from "./reef-motion.mjs?v=kid75";
import { outcrops, restoreSites } from "./reef-restore-state.mjs?v=kid75";
import { restoreScenery } from "./reef-robot.mjs?v=kid75";
import { courseOf, coveRock, makeCove } from "./reef-homecoming.mjs?v=kid75";
import { strokeStep } from "./kid-stroke.mjs?v=kid75";
import { route } from "./homecoming-rules.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";

const ease = v => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const lerp = (a,b,t) => a + (b-a)*t;
// About two thirds of the dive's own pace: unhurried with the bubble beside him, and at the cove in some twelve seconds.
export const swimSpeed = 2.4;

const ARRIVE = 1.9;
const STONES = [...outcrops, coveRock];
// Where the bubble goes along: abreast of him and a little behind, clear of his stroke whichever way he heads.
const BESIDE = Object.freeze({ aside: 1.55, up: .32, back: .25 });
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
  player.y = courseOf(player.x, player.z);
  player.air = 1;
  let time = 0, waypoint = checkpoint, ready = false, side = player.heading;
  const beside = () => new T.Vector3(player.x + BESIDE.aside * Math.cos(side) - BESIDE.back * Math.sin(player.heading), player.y + BESIDE.up,
    player.z + BESIDE.aside * Math.sin(side) + BESIDE.back * Math.cos(player.heading));
  bubble.copy(beside());

  function movement(dx, dz, dt) {
    const speed = Math.min(1, Math.hypot(dx,dz));
    const mix = 1 - Math.exp(-dt * 8);
    player.vx = lerp(player.vx, dx * swimSpeed, mix);
    player.vz = lerp(player.vz, dz * swimSpeed, mix);
    player.x = Math.max(-12, Math.min(12, player.x + player.vx * dt));
    player.z = Math.max(-28, Math.min(8, player.z + player.vz * dt));
    // Off the way there are rocks as high as he swims. He goes round them, as in the open sea.
    slideRocks(player, CAPTAIN.padding, rocks);
    slideRocks(player, CAPTAIN.padding, STONES);
    player.y = lerp(player.y, courseOf(player.x, player.z), mix * .36);
    if (speed > .04) {
      const wanted = Math.atan2(dx, -dz), gap = wanted - player.heading;
      player.heading += Math.atan2(Math.sin(gap),Math.cos(gap))*mix;
    }
    player.cruise = lerp(player.cruise, speed,mix);
    // The kick clock of the open sea. It moves his arms and legs only: the pace here stays even.
    if (dt) strokeStep(player, dx, dz, dt);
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
    // It comes round to whichever of his two sides is nearer, so that turning back leaves it where it is.
    const round = 2 * (player.heading - side);
    side += Math.atan2(Math.sin(round),Math.cos(round)) / 2 * (1-Math.exp(-dt*4));
    bubble.lerp(beside(),1-Math.exp(-dt*6));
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
    // The mark stands at the captain's own height: where the two meet on the screen, the captain has arrived.
    target:()=>world.project({ ...route[waypoint],y:courseOf(route[waypoint].x,route[waypoint].z) }),
    get ready() { return ready; }, get waypoint() { return waypoint; },
  };
}
