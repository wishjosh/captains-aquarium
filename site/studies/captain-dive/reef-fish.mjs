import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { createSnapperClay } from "../faceted-habitat/snapper-clay-model.mjs";
import { createGardenResident } from "../faceted-habitat/garden-resident.mjs";
import { loadFish } from "../faceted-habitat/runtime/fish.js";
import { createCoastalFish } from "../faceted-habitat/coastal-fish-models.mjs?v=kid44";

import { createGurnard } from "../faceted-habitat/gurnard-model.mjs?v=kid44";
import { createCatshark } from "../faceted-habitat/catshark-model.mjs?v=kid44";
import { createStingray } from "../faceted-habitat/stingray-model.mjs?v=kid44";
import { GURNARD_ID, CATSHARK_ID, STINGRAY_ID } from "./reef-species.mjs?v=kid44";

import { reefSizes, STINGRAY_WIDTH } from "./reef-size.mjs?v=kid44";

const TANK_GURNARD_LENGTH = 1.25;
const TANK_CATSHARK_LENGTH = 1.75;

// Species shaped by the coastal factory on the shared snapper rig, by species ID.
const coastal = {
  2: { kind: "wrasse", length: 1.17 },
  3: { kind: "rockbream", length: 1.3 },
  4: { kind: "stripey", length: 1.0 },
  5: { kind: "blue", length: 0.81 },
  6: { kind: "cardinal", length: 0.88 },
  7: { kind: "opaleye", length: 1.15 },
  8: { kind: "grouper", length: 1.4 },
  9: { kind: "amberjack", length: 1.45 },
};

// The reef and the tank instantiate the same residents, including rig and display materials.
export async function loadReefModels(ids, { sea = false } = {}) {
  const [puffer, snapper] = await Promise.all([
    ids.includes(1) ? loadFish({ kind: "puffer" }) : null,
    ids.some((id) => id !== 1 && id !== GURNARD_ID && id !== CATSHARK_ID && id !== STINGRAY_ID)
      ? new GLTFLoader().loadAsync(
          new URL(
            "../faceted-habitat/assets/RedSnapper-source.glb",
            import.meta.url,
          ).href,
        )
      : null,
  ]);
  return function makeFish(id) {
    // The chromis shares the snapper rig and eyes with the other coastal fish.
    if (id === GURNARD_ID) return createGurnard({
      length: sea ? reefSizes[id].length : TANK_GURNARD_LENGTH,
      bodyColor: "redder",
    });
    if (id === CATSHARK_ID) return createCatshark({
      length: sea ? reefSizes[id].length : TANK_CATSHARK_LENGTH,
      deepContrast: sea,
    });
    if (id === STINGRAY_ID) return createStingray({ width: STINGRAY_WIDTH });
    let node;
    if (id === 0) node = createSnapperClay(snapper, { length: 0.96, appearance: "fins" });
    else if (id === 1) {
      node = createGardenResident(puffer).root;
      node.scale.multiplyScalar(1.45);
    } else node = createCoastalFish(snapper, coastal[id]);
    if (sea) node.scale.multiplyScalar(reefSizes[id].scale);
    return node;
  };
}
