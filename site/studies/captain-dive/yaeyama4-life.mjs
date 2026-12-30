// The fourth chapter. Noses +Z, up +Y. Load only the bodies in the caller's list.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid62";

import { sceneModule } from "./yaeyama-load.mjs?v=kid62";

const load = path => new GLTFLoader().loadAsync(new URL(path, import.meta.url).href);

export async function loadLife4(ids) {
  const want = new Set(ids), swim = want.has("sergeant") || want.has("boxfish"), walk = want.has("villager");
  const [fish, snapper, people, child, coral] = await Promise.all([
    swim && sceneModule(new URL("./yaeyama4-fish.mjs?v=kid62", import.meta.url)),
    swim && load("../faceted-habitat/assets/RedSnapper-source.glb?v=kid62"),
    walk && sceneModule(new URL("./yaeyama4-villager.mjs?v=kid62", import.meta.url)),
    walk && load("../faceted-habitat/assets/nagi-rigged.glb?v=kid62"),
    want.has("eggs") && sceneModule(new URL("./yaeyama4-eggs.mjs?v=kid62", import.meta.url)),
  ]);
  return (id, options = {}) => {
    if (want.has(id)) {
      if (id === "sergeant" || id === "boxfish") return fish.createFish(snapper, id, options);
      if (id === "villager") return people.createVillager(child, options);
      if (id === "eggs") return coral.createEggs(options);
    }
    throw Error("Not loaded: " + id);
  };
}
