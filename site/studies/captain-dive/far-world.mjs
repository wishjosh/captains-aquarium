import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { T } from "./reef-world.mjs?v=kid45";
import { KidCaptain } from "./kid-captain.mjs?v=kid45";
import { sailSea } from "./far-sail.mjs?v=kid45";
import { turtleSea } from "./far-turtle-sea.mjs?v=kid45";
import { hullSea } from "./far-hull-sea.mjs?v=kid45";
import { deckSea } from "./far-deck-sea.mjs?v=kid45";
import { createDolphin } from "./far-dolphin.mjs?v=kid45";
import { makeRobot } from "./reef-robot.mjs?v=kid45";
import { coast, foam, light, seaBed, surface, vec } from "./far-sea.mjs?v=kid45";

import { waterColumn } from "./far-light.mjs?v=kid45";

const rig = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid45";
// The parrot of the small boat sails on the big one too. The same address as the near sea, so it is fetched once.
const bird = "../faceted-habitat/runtime/assets/pirate/parrot-ernest.glb";
const disposeMaterial = material => material.dispose();

export async function farWorld(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: "low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  const loader = new GLTFLoader();
  // Without the parrot the boat still sails.
  const [asset, parrot] = await Promise.all([loader.loadAsync(rig), loader.loadAsync(bird).catch(() => null)]);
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

  // The boat's setting out can be made ready while something else is on the screen, so that it
  // opens without a pause: the scene is built and its pictures' programs are made off the frame.
  let ready = null;
  function prepare(kind) {
    if (kind !== "departure" || ready || current?.kind === kind) return;
    const made = ready = sailSea({ renderer, canvas, captain, keep, parrot });
    const warm = () => { if (ready === made) made.warm(); };
    if (renderer.compileAsync) renderer.compileAsync(made.scene, made.eye).then(warm, () => {});
    else setTimeout(warm, 60);
  }
  function show(kind) {
    if (current?.kind === kind) return current;
    closeScene();
    // The turtle's sea, the water under the boat and the deck each bring their own view, which never turns.
    if (kind === "turtle") return current = turtleSea({ renderer, canvas, captain, keep });
    if (kind === "ship") return current = hullSea({ renderer, canvas, captain, keep });
    if (kind === "dolphin") return current = deckSea({ renderer, canvas, captain, keep });
    // The boat sets out: three still views with their own eye.
    if (kind === "departure") {
      current = ready ?? sailSea({ renderer, canvas, captain, keep, parrot });
      ready = null;
      current.board();
      return current;
    }
    const scene = new T.Scene();
    const dive = kind === "buoy";
    light(scene);
    if (dive) seaBed(scene, false);
    else coast(scene);
    const column = dive ? waterColumn(scene) : null;
    const clock = column?.time ?? surface(scene, false);
    current = { kind, scene, clock, column };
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
    screen.position.set(-1.4,-3.05,3.65);
    aim.set(.75,-2.7,-5);
    screen.fov = 48;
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
    show, prepare, hide: closeScene, resize, setupCamera, snap,
    draw(time) {
      current.clock.value = time;
      if (current.lens) current.lens.clock.value = time;
      renderer.render(current.scene,current.eye ?? screen);
    },
    dispose() {
      observer.disconnect();
      closeScene();
      ready?.scene.traverse(node => {
        if (node.geometry && !shared.has(node.geometry)) node.geometry.dispose();
        if (node.material && !shared.has(node.material)) disposeMaterial(node.material);
      });
      ready = null;
      renderer.dispose();
    },
  };
}
