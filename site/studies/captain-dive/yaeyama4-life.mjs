// The fourth chapter. Noses +Z, up +Y. Load only the bodies in the caller's list.
import { DoubleSide } from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77";

import { sceneModule } from "./yaeyama-load.mjs?v=kid77";
import { createStance } from "./people-stance.mjs?v=kid77";

const load = path => new GLTFLoader().loadAsync(new URL(path, import.meta.url).href);

// How each of the six holds the body, in the order of the wardrobe (people-stance.mjs). On the shore they are seen together, with Jin and Nagi:
// so one has the right foot ahead and the next the left one, their feet are not all as far apart, and no two breathe in one beat.
export const HOLDS = [
  { loose: .66, legs: .28, mirror: false, wait: .4, slow: 1.25 },
  { loose: .78, legs: .33, mirror: true, wait: 2.1, slow: 1.18 },
  { loose: .74, legs: .30, mirror: false, wait: 3.6, slow: 1.10 },
  { loose: .94, legs: .74, mirror: true, wait: 1.0, slow: .96 },
  { loose: 1, legs: .92, mirror: false, wait: 2.7, slow: 1.05 },
  { loose: .90, legs: .82, mirror: true, wait: .2, slow: .86 },
];

// With the arms off the body one sees up the sleeves and under the hems: the clothes have an inside too.
export function lined(node) {
  node.traverse(o => { if (o.isSkinnedMesh) o.material.side = DoubleSide; });
  return node;
}

export async function loadLife4(ids) {
  const want = new Set(ids), swim = want.has("sergeant") || want.has("boxfish"), walk = want.has("villager");
  const [fish, snapper, people, child, coral] = await Promise.all([
    swim && sceneModule(new URL("./yaeyama4-fish.mjs?v=kid77", import.meta.url)),
    swim && load("../faceted-habitat/assets/RedSnapper-source.glb?v=kid77"),
    walk && sceneModule(new URL("./yaeyama4-villager.mjs?v=kid77", import.meta.url)),
    walk && load("../faceted-habitat/assets/nagi-rigged.glb?v=kid77"),
    want.has("eggs") && sceneModule(new URL("./yaeyama4-eggs.mjs?v=kid77", import.meta.url)),
  ]);
  return (id, options = {}) => {
    if (want.has(id)) {
      if (id === "sergeant" || id === "boxfish") return fish.createFish(snapper, id, options);
      if (id === "villager") return lined(people.createVillager(child, { stance: createStance(HOLDS[options.who ?? 0]), ...options }));
      if (id === "eggs") return coral.createEggs(options);
    }
    throw Error("Not loaded: " + id);
  };
}
