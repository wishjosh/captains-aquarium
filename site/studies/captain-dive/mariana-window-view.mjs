// The picture in the dark window: what the submersible filmed at three depths, seen straight from the side as in the dive. The animals, the water and
// the lamp are those of the dive; here the lamp lights the whole picture, and nobody flees from it.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid64";
import { retrySceneLoad } from "./yaeyama-load.mjs?v=kid64";
import { T, LOOK, shared, raw } from "./mariana-look.mjs?v=kid64";
import { createWater } from "./mariana-water.mjs?v=kid64";
import { MADE, createLife } from "./mariana-life.mjs?v=kid64";
import { loadMarianaLife } from "./mariana-life2.mjs?v=kid64";
import { smooth } from "./mariana-rules.mjs?v=kid64";

const FAR = 26, WIDE = 3.5, TALL = 3.6; // at least this much is seen to each side, and up and down
// Each film: how deep, how many small lights far off, and who is where. `sway`: how far one drifts about its place.
export const FILMS = Object.freeze([
  { id: "dusk", metres: 620, far: .7, cast: [{ id: "comb", x: -1.9, d: .35, side: 1, sway: .2 }, { id: "chain", x: .3, d: -1.95, side: 1, sway: .14 }, { id: "hatchet", x: 1.65, d: .15, side: -1, sway: .26 }, { id: "lantern", x: .25, d: 2.55, side: 1, sway: .3 }] },
  { id: "night", metres: 1500, far: .5, cast: [{ id: "angler", x: -1.9, d: -.2, side: 1, sway: .14 }, { id: "atolla", x: 1.65, d: -2.15, side: 1, sway: .3 }] },
  { id: "slope", metres: 7200, far: 0, cast: [{ id: "snailfish", x: .2, d: -.75, side: -1, sway: .5 }, { id: "amphipod", x: -.1, d: 1.95, side: 1, sway: .2 }] },
]);

export async function windowView(canvas, { reduced = false, signal, onWaiting } = {}) {
  const assets = await retrySceneLoad(async () => {
    const [made, angler] = await Promise.all([loadMarianaLife(MADE), new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/Anglerfish-source.glb?v=kid64", import.meta.url).href)]);
    return { made, angler };
  }, { signal, onWaiting });
  if (!assets) return;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 5, 60), water = createWater(scene, { reduced }), life = createLife(scene, assets.angler, assets.made);
  let halfW = WIDE, halfH = TALL;
  function look(half, aspect, x = 0, y = 0) {
    camera.position.set(x, y, FAR);
    camera.fov = 2 * Math.atan(half / FAR) * 180 / Math.PI;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), aspect = w / h;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    halfW = Math.max(WIDE, TALL * aspect);
    halfH = halfW / aspect;
  }
  resize();
  function light(x, y, reach, lit, half, px) {
    shared.cam.value.set(x, y); shared.half.value.set(half[0], half[1]); shared.size.value.set(px[0], px[1]);
    shared.lamp.value.set(x, y, reach);
    shared.lit.value = lit;
    shared.glow.value = 1 - smooth(Math.min(1, lit * 1.25));
  }
  return {
    renderer, resize,
    /** `film`: one of FILMS, with only those he has met. `lamp`: 0 dark, 1 lit. `shade`: how far the film has faded, 0..1. */
    draw(film, time, dt, lamp) {
      const lit = smooth(lamp), wide = halfW / WIDE, tall = halfH / TALL;
      shared.time.value = time;
      look(halfH, halfW / halfH);
      light(0, 0, Math.hypot(halfW, halfH) * 1.5, lit, [halfW, halfH], [renderer.domElement.width, renderer.domElement.height]);
      water.pixel.value = canvas.width / (2 * halfW);
      water.set({ metres: film.metres, sea: film.metres, night: 0, from: { x: 0, y: 0 }, far: film.far });
      const there = film.cast.map((one, i) => ({ ...one, x: one.x * Math.min(1.5, wide) + one.sway * Math.sin(time * .23 + i * 2.1), d: one.d * Math.min(1.3, tall) + one.sway * .6 * Math.sin(time * .31 + i * 1.3), homeD: one.d, away: 0, startle: .5 + .5 * Math.sin(time * .9) }));
      water.lights.begin();
      life.draw(there.filter(it => life.pool[it.id]), time, water.lights, { dt, lit });
      water.lights.end();
      const fish = there.find(it => it.id === "snailfish"), swarm = there.find(it => it.id === "amphipod");
      life.fish.visible = !!fish;
      if (fish) { life.fish.position.set(fish.x, -fish.d, .35); life.fish.userData.update(dt, { lit, near: .5, face: fish.side }); }
      life.swarm.visible = !!swarm;
      if (swarm) { life.swarm.position.set(swarm.x, -swarm.d, -.2); life.swarm.userData.update(dt, { lit, rush: .1, face: swarm.side }); }
      renderer.info.reset();
      renderer.render(scene, camera);
    },
    /** The bag he brought up, as it hangs in its case: a picture on the colour `back`. */
    bag(back, w = 240, h = 260) {
      const bag = life.bag, all = scene.children.map(o => o.visible), picture = document.createElement("canvas"), colour = raw(back);
      picture.width = w; picture.height = h;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      for (const o of scene.children) o.visible = o === bag;
      bag.position.set(0, 0, 0);
      bag.scale.setScalar(1);
      for (let i = 0; i < 12; i++) bag.userData.update(.1, { lit: 1, lift: 1 });
      const box = new T.Box3().setFromObject(bag), y = (box.min.y + box.max.y) / 2, half = (box.max.y - box.min.y) * .56, aspect = w / h;
      look(half, aspect, (box.min.x + box.max.x) / 2, y);
      light(camera.position.x, y, half * 4, 1, [half * aspect, half], [w, h]);
      shared.waterTop.value.copy(colour); shared.waterLow.value.copy(colour);
      renderer.setClearColor(back);
      renderer.render(scene, camera);
      picture.getContext("2d").drawImage(renderer.domElement, 0, 0);
      scene.children.forEach((o, i) => { o.visible = all[i]; });
      bag.visible = false;
      resize();
      return picture;
    },
  };
}
