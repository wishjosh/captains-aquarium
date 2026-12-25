import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { T } from "./reef-world.mjs?v=kid44";
import { KidCaptain } from "./kid-captain.mjs?v=kid44";
import { createShip } from "./far-ship.mjs?v=kid44";
import { turtleSea } from "./far-turtle-sea.mjs?v=kid44";
import { hullSea } from "./far-hull-sea.mjs?v=kid44";
import { deckSea } from "./far-deck-sea.mjs?v=kid44";
import { createDolphin } from "./far-dolphin.mjs?v=kid44";
import { makeRobot } from "./reef-robot.mjs?v=kid44";
import { coast, foam, light, seaBed, surface, vec } from "./far-sea.mjs?v=kid44";

import { waterColumn } from "./far-light.mjs?v=kid44";

const rig = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid44";
const disposeMaterial = material => material.dispose();

export async function farWorld(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: "low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  const asset = await new GLTFLoader().loadAsync(rig);
  const captain = new KidCaptain(asset, new T.Group());
  const screen = new T.PerspectiveCamera(47, 1, .12, 740);
  const aim = vec();
  const shared = new Set();
  let current;
  let width = 1, height = 1;

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    screen.aspect = width / height;
    screen.updateProjectionMatrix();
    current?.fit?.(width, height);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function closeScene() {
    if (!current) return;
    current.close?.();
    captain.root.removeFromParent();
    const dispose=node => {
      if (node.geometry && !shared.has(node.geometry)) node.geometry.dispose();
      if (node.material && !shared.has(node.material)) disposeMaterial(node.material);
    };
    current.scene.traverse(dispose);
    current.second?.traverse(dispose);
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
    // The turtle's sea, the water under the boat and the deck each bring their own view, which never turns.
    if (kind === "turtle") return current = turtleSea({ renderer, canvas, captain, keep });
    if (kind === "ship") return current = hullSea({ renderer, canvas, captain, keep });
    if (kind === "dolphin") return current = deckSea({ renderer, canvas, captain, keep });
    const scene = new T.Scene();
    const dive = kind === "buoy";
    light(scene);
    if (dive) seaBed(scene, false);
    else coast(scene);
    const column = dive ? waterColumn(scene) : null;
    const clock = column?.time ?? surface(scene, false);
    current = { kind, scene, clock, column };
    if (kind === "departure") {
      current.ship = keep(createShip(T, { repaired: true }));
      const ship = current.ship.root;
      scene.add(ship);
      ship.rotation.y = Math.PI / 2;
    }
    if (kind === "buoy") {
      current.dolphins = Array.from({length: 6}, (_, i) => {
        const animal = keep(createDolphin(T,{fin:i, tone: .24 + i*.085, scale: i === 4 ? .83 : .94 + i*.023}));
        scene.add(animal.root);
        return animal;
      });
      current.foam = foam(scene, 9);
      current.cameraRobot = makeRobot(scene,T).body;
      current.cameraRobot.position.set(-2.6,-3.55,2.1);
    }

    return current;
  }

  function setupCamera({ p, time, dt }) {
    const { kind } = current;
    if (current.follow) return current.follow(p, time, dt);
    if (kind === "departure") {
      screen.position.set(14, 9.6, 17 - time % 3);
      aim.copy(current.ship.root.position).add(vec(0,1.65,-.8));
      screen.fov = 51;
    } else {
      screen.position.set(-1.4,-3.05,3.65);
      aim.set(.75,-2.7,-5);
      screen.fov = 48;
    }
    screen.lookAt(aim);
    screen.updateProjectionMatrix();
    screen.updateMatrixWorld();
    current.column?.center(screen);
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
    show, hide: closeScene, resize, setupCamera, snap,
    draw(time) {
      current.clock.value = time;
      if (current.lens) current.lens.clock.value = time;
      renderer.render(current.scene,current.eye ?? screen);
    },
    dispose() {
      observer.disconnect();
      closeScene();
      renderer.dispose();
    },
  };
}
