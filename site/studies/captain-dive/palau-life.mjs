// +Z forward, +Y up. Share the clip, never a live animal's geometry or playback state.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid62";
import { sceneLoadOnce } from "./yaeyama-load.mjs?v=kid62";
import { fish, makeFish } from "./palau-life-fish.mjs?v=kid62";
import { makeCucumber } from "./palau-life-cucumber.mjs?v=kid62";
import { makeAnemone, makeMoon } from "./palau-life-lake.mjs?v=kid62";

const local = { cucumber: makeCucumber, anemone: makeAnemone, moonjelly: makeMoon };
const loadRig = sceneLoadOnce(() => new GLTFLoader().loadAsync(
  new URL("../faceted-habitat/assets/RedSnapper-source.glb?v=kid62", import.meta.url).href
));

export async function loadPalauLife(ids) {
  const want = new Set(ids);
  const rig = [...want].some(id => Object.hasOwn(fish, id)) && await loadRig();
  return (id, options = {}) => {
    if (want.has(id) && Object.hasOwn(local, id)) return local[id](options);
    if (want.has(id) && Object.hasOwn(fish, id)) return makeFish(rig, id, options);
    throw Error("Not loaded: " + id);
  };
}
