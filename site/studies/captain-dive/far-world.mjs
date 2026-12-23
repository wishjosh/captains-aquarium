import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { T, makeBreath, makeSector } from "./reef-world.mjs?v=kid37";
import { CAPTAIN, newSwimmer } from "./reef-motion.mjs?v=kid37";
import { KidCaptain } from "./kid-captain.mjs?v=kid37";
import { createShip } from "./far-ship.mjs?v=kid37";
import { createTurtle } from "./far-turtle.mjs?v=kid37";
import { createDolphin } from "./far-dolphin.mjs?v=kid37";
import { makeRobot } from "./reef-robot.mjs?v=kid37";
import { coast, flat, foam, light, mesh, seaBed, surface, vec } from "./far-sea.mjs?v=kid37";

import { afternoonSky, shipLight, waterColumn } from "./far-light.mjs?v=kid37";

import { jumpSpray } from "./far-splash.mjs?v=kid37";

const rig = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid37";
const disposeMaterial = material => material.dispose();

export async function farWorld(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: "low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  const asset = await new GLTFLoader().loadAsync(rig);
  const captain = new KidCaptain(asset, new T.Group());
  const screen = new T.PerspectiveCamera(47, 1, .12, 740);
  const deckLens=new T.PerspectiveCamera(29,1,.12,80);
  const warmHaze=new T.Color("#dbbda6"), coolHaze=new T.Color("#b2d9e7");
  const aim = vec(), eye = vec(), follow = vec(), back = vec();
  const cameraRay = new T.Raycaster();
  const actor = { ...newSwimmer(), x: 0, y: 0, z: 0, air: 1, pose: 1, roll: 0 };
  const shared = new Set();
  let current;
  let scale = 1;
  let width = 1, height = 1;

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    screen.aspect = deckLens.aspect = width / height;
    deckLens.updateProjectionMatrix();
    screen.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function closeScene() {
    if (!current) return;
    captain.root.removeFromParent();
    const dispose=node => {
      if (node.geometry && !shared.has(node.geometry)) node.geometry.dispose();
      if (node.material && !shared.has(node.material)) disposeMaterial(node.material);
    };
    current.scene.traverse(dispose);
    current.deck?.traverse(dispose);
    current = null;
  }
  function keep(model) {
    model.root.traverse(node => {
      if (node.geometry) shared.add(node.geometry);
      if (node.material) shared.add(node.material);
    });
    return model;
  }

  function show(kind) {
    if (current?.kind === kind) return current;
    closeScene();
    const scene = new T.Scene();
    const swim = kind === "ship" || kind === "turtle";
    const dive = swim || kind === "buoy";
    light(scene);
    if (swim) {
      const fill = new T.DirectionalLight(0xaee7e7,1.88);
      fill.position.set(1,-7,5);
      scene.add(fill);
    }
    const obstacles = dive ? seaBed(scene, kind === "ship") : null;
    if (obstacles) obstacles.updateMatrixWorld(true);
    else coast(scene);
    const column = dive ? waterColumn(scene) : null;
    const clock = column?.time ?? surface(scene, false);
    const deck = kind === "dolphin" ? new T.Scene() : null;
    if (deck) light(deck);
    const sky=deck ? afternoonSky(scene) : null;
    current = { kind, scene, clock, swim, obstacles, column, deck, sky };
    if (kind !== "buoy" && kind !== "departure") {
      (deck ?? scene).add(captain.root);
      current.breath = makeBreath(deck ?? scene);
    }
    if (kind === "ship" || kind === "departure" || kind === "dolphin") {
      current.ship = keep(createShip(T, { repaired: kind !== "ship" }));
      const ship = current.ship.root;
      (deck ?? scene).add(ship);
      ship.rotation.y = Math.PI / 2;
      if (kind === "dolphin") ship.position.z = .4;
    }
    if (kind === "ship") {
      current.beam = shipLight(scene);
      current.robot = makeRobot(scene, T);
      current.ship.root.updateMatrixWorld(true);
      current.targets = Object.entries(current.ship.points).flatMap(([kind, spots]) =>
        (Array.isArray(spots) ? spots : [spots]).map((spot, index) => ({ kind, index, point: spot.getWorldPosition(vec()) })));
      for (const target of current.targets) {
        if (target.kind === "net") {
          target.loop = mesh(scene, new T.TorusGeometry(.14,.035,6,14), flat("#dbd39b"), ...target.point.toArray());
        }
      }
      current.cargo = mesh(current.robot.body, new T.IcosahedronGeometry(.125,1), flat("#777940"), 0, -.32, 0);
      current.cargo.scale.set(1.35,.63,1.3);
    }
    if (kind === "turtle") {
      current.turtle = keep(createTurtle(T));
      current.turtle.root.scale.setScalar(1.64);
      const shell=current.turtle.root.children[0].material.clone();
      shell.color.setRGB(1.25,1.20,1.06);
      current.turtle.root.traverse(node=>{if(node.isMesh)node.material=shell;});
      scene.add(current.turtle.root);
      current.ring = mesh(scene, new T.RingGeometry(2.88,2.92,72), new T.MeshBasicMaterial({
        color: "#bbf5f4", transparent: true, opacity: .30, side: T.DoubleSide, depthWrite: false,
      }));
      current.ring.rotation.x = -Math.PI/2;
      current.outerRing = mesh(scene, new T.RingGeometry(7.06,7.1,72), current.ring.material.clone());
      current.outerRing.rotation.x = -Math.PI/2;
      current.outerRing.material.opacity = .13;
    }
    if (kind === "turtle") {
      const parent = new T.Group();
      scene.add(parent);
      current.sector = makeSector(parent, kind === "ship" ? 4.2 : 7.1, kind === "ship" ? .37 : .44);
      current.sector.fan.position.y = -.74;
      current.sectorParent = parent;
    }
    if (kind === "dolphin" || kind === "buoy") {
      current.dolphins = Array.from({length: 6}, (_, i) => {
        const animal = keep(createDolphin(T,{fin:i, tone: .24 + i*.085, scale: i === 4 ? .83 : .94 + i*.023}));
        scene.add(animal.root);
        return animal;
      });
      current.foam = foam(scene, 9);
      if (kind === "dolphin") {
        current.spray=jumpSpray(scene);
        const ghost=current.dolphins[0].root.clone(false);
        const trace=new T.MeshBasicMaterial({color:"#d8f5ef",side:T.DoubleSide,transparent:true,depthWrite:false});
        for(const part of current.dolphins[0].root.children.filter(node=>node.isMesh)){
          ghost.add(new T.Mesh(part.geometry,trace));
        }
        scene.add(ghost);
        ghost.visible=false;
        current.afterimage=(source,opacity)=>{
          ghost.visible=opacity>0;
          trace.opacity=opacity;
          if(!source)return;
          ghost.position.copy(source.position);
          ghost.quaternion.copy(source.quaternion);
          ghost.scale.copy(source.scale);
          const parts=source.children.filter(node=>node.isMesh);
          ghost.children.forEach((node,i)=>node.morphTargetInfluences?.splice(0,Infinity,...parts[i].morphTargetInfluences));
        };
      }
      if (kind === "buoy") {
        current.cameraRobot = makeRobot(scene,T).body;
        current.cameraRobot.position.set(-2.6,-3.55,2.1);
      }
    }

    return current;
  }

  function setupCamera({ p, yaw = 0, time, dt, tele = 0, lens = 29, subject, track = 0, warm = 0, sun = -.10, tilt = .18 }) {
    const { kind, swim } = current;
    let swimmerSize = .60;
    if (swim) {
      const sx = Math.sin(p.heading), sz = -Math.cos(p.heading);
      eye.set(p.x - sx*6.58 - sz*1.36, p.y + (kind === "ship" ? -.81 : 1.52), p.z - sz*6.58 + sx*1.36);
      aim.set(p.x + sx*3.5, p.y + (kind === "ship" ? 1.78 : 1.10), p.z + sz*3.5);
      follow.set(p.x, p.y+.14, p.z);
      back.copy(eye).sub(follow);
      const distance = back.length();
      cameraRay.set(follow, back.normalize());
      cameraRay.far = distance + .3;
      const obstruction = cameraRay.intersectObject(current.obstacles,false)[0];
      if (obstruction) {
        eye.copy(follow).addScaledVector(back,Math.max(.74,obstruction.distance-.36));
        // Keep the swimmer from filling the picture when the wall pushes the view in.
        screen.fov = 54 + 17*(1-Math.min(1,obstruction.distance/distance));
      } else screen.fov = 50;
      swimmerSize *= Math.min(1,eye.distanceTo(follow)/6.7);
      screen.position.copy(eye);
    } else if (kind === "departure") {
      screen.position.set(14, 9.6, 17 - time % 3);
      aim.copy(current.ship.root.position).add(vec(0,1.65,-.8));
      screen.fov = 51;
    } else if (kind === "buoy") {
      screen.position.set(-1.4,-3.05,3.65);
      aim.set(.75,-2.7,-5);
      screen.fov = 48;
    } else {
      const wide = screen.aspect > 1 ? 21 : 29;
      screen.position.set(0, 3.13, -2.72);
      aim.set(Math.sin(yaw)*64, tilt, -Math.cos(yaw)*64);
      if (subject) aim.lerp(subject, track);
      screen.fov = T.MathUtils.lerp(wide,lens,tele);
      current.showDeck = tele < .16;
      current.clock.warm.value=warm;
      current.clock.sun.value=Math.tan(sun);
      current.sky(screen,warm,sun);
      current.scene.fog.color.copy(coolHaze).lerp(warmHaze,warm);
      current.scene.fog.near=67;
      current.scene.fog.far=175;
      if (current.showDeck) {
        deckLens.fov=wide;
        deckLens.position.set(0,3.37,-2.15);
        deckLens.lookAt(0,-.87,-64);
        deckLens.updateProjectionMatrix();
        deckLens.updateMatrixWorld();
      }
    }
    screen.lookAt(aim);
    screen.updateProjectionMatrix();
    screen.updateMatrixWorld();
    current.column?.center(screen);
    if (swim || current.showDeck) {
      if (swim) {
        Object.assign(actor, p);
        actor.air = 1;
        actor.pose = 1;
        actor.deck = false;
        scale = CAPTAIN.scale*swimmerSize;
        actor.y -= .57;
        actor.x -= Math.cos(p.heading)*.47;
        actor.z -= Math.sin(p.heading)*.47;
      } else {
        Object.assign(actor, {x: -.45, y: 2.52, z: -5.35, deck: true, air: 1, heading: yaw, pose: 0});
        scale = .37;
      }
      captain.root.scale.setScalar(scale);
      captain.draw(actor,time,dt,swim ? 1 : 0,0);
      if (!swim) {
        const stand = captain.clips.Sitting_Exit.getClip().duration;
        captain.sample("Sitting_Exit", stand-.001, dt, .1, false);
        captain.actor.position.y=0;
        captain.root.position.set(-.26,1.67,-6.37);
      }
      captain.root.updateMatrixWorld(true);
      current.breath.update(captain,actor,swim ? screen : deckLens,time,swim ? swimmerSize : .38,0,1);
    }
  }

  function project(point) {
    const local = point.clone().applyMatrix4(screen.matrixWorldInverse);
    const ndc = point.clone().project(screen);
    return { x: ndc.x, y: ndc.y, behind: local.z > -.12 };
  }
  function snap() {
    const photo = document.createElement("canvas");
    const ratio = Math.min(1,420/canvas.width);
    photo.width = Math.max(1, Math.round(canvas.width*ratio));
    photo.height = Math.max(1, Math.round(canvas.height*ratio));
    photo.getContext("2d").drawImage(canvas, 0, 0, photo.width, photo.height);
    return photo.toDataURL("image/jpeg", .76);
  }
  return {
    show, hide: closeScene, resize, setupCamera, project, snap,
    filmScale(lens) { return {focal:height/(2*Math.tan(lens*Math.PI/360)), width}; },
    draw(time) {
      current.clock.value = time;
      renderer.render(current.scene,screen);
      if (current.showDeck) {
        renderer.autoClear=false;
        renderer.clearDepth();
        renderer.render(current.deck,deckLens);
        renderer.autoClear=true;
      }
    },
    dispose() {
      observer.disconnect();
      closeScene();
      renderer.dispose();
    },
  };
}
