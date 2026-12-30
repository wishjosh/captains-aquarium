import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid66";
import { createSnapperClay } from "../faceted-habitat/snapper-clay-model.mjs?v=kid66";
import { createGardenResident } from "../faceted-habitat/garden-resident.mjs?v=kid66";
import { loadFish } from "../faceted-habitat/runtime/fish.js?v=kid66";
import { createCoastalFish } from "../faceted-habitat/coastal-fish-models.mjs?v=kid66";

import { createGurnard } from "../faceted-habitat/gurnard-model.mjs?v=kid66";
import { createCatshark } from "../faceted-habitat/catshark-model.mjs?v=kid66";
import { createStingray } from "../faceted-habitat/stingray-model.mjs?v=kid66";
import { createLionfish } from "../faceted-habitat/lionfish-model.mjs?v=kid66";
import { createGrouper } from "../faceted-habitat/grouper-model.mjs?v=kid66";
import { GURNARD_ID, CATSHARK_ID, STINGRAY_ID, LIONFISH_ID, GREATER_AMBERJACK_ID, HORSE_MACKEREL_ID } from "./reef-species.mjs?v=kid66";

import { reefSizes, STINGRAY_WIDTH } from "./reef-size.mjs?v=kid66";

const TANK_GURNARD_LENGTH = 1.25;
const TANK_CATSHARK_LENGTH = 1.75;
const TANK_LIONFISH_LENGTH = 1.2;
const GROUPER = 8;
// Species that do not stand on the shared snapper rig.
const own = [GURNARD_ID, CATSHARK_ID, STINGRAY_ID, LIONFISH_ID, GROUPER];

// Species shaped by the coastal factory on the shared snapper rig, by species ID.
const coastal = {
  2: { kind: "wrasse", length: 1.17 },
  3: { kind: "rockbream", length: 1.3 },
  4: { kind: "stripey", length: 1.0 },
  5: { kind: "blue", length: 0.81 },
  6: { kind: "cardinal", length: 0.88 },
  7: { kind: "opaleye", length: 1.133 },
  9: { kind: "amberjack", length: 1.45 },
};

// The reef and the tank instantiate the same residents, including rig and display materials.
export async function loadReefModels(ids, { sea = false } = {}) {
  const [puffer, snapper, lionfish, grouper, seasonal] = await Promise.all([
    ids.includes(1) ? loadFish({ kind: "puffer" }) : null,
    ids.some((id) => id !== 1 && !own.includes(id))
      ? new GLTFLoader().loadAsync(
          new URL(
            "../faceted-habitat/assets/RedSnapper-source.glb",
            import.meta.url,
          ).href,
        )
      : null,
    ids.includes(LIONFISH_ID)
      ? new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/Lionfish-source.glb", import.meta.url).href)
      : null,
    ids.includes(GROUPER)
      ? new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/CoralGrouper-source.glb", import.meta.url).href)
      : null,
    (ids.includes(GREATER_AMBERJACK_ID) || ids.includes(HORSE_MACKEREL_ID)) ? import("../faceted-habitat/seasonal-fish-models.mjs?v=kid66") : null,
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
    if (id === LIONFISH_ID) return createLionfish(lionfish, { length: sea ? reefSizes[id].length : TANK_LIONFISH_LENGTH });
    if (id === GREATER_AMBERJACK_ID) return seasonal.createSeasonalFish(snapper, {
      kind: "amberjackGreater", length: sea ? reefSizes[id].length : 1.45,
    });
    if (id === HORSE_MACKEREL_ID) return seasonal.createSeasonalFish(snapper, {
      kind: "horseMackerel", length: reefSizes[id].length,
    });
    let node;
    // The grouper's own length is the one reef-size.mjs lists, in the sea and in the tank.
    if (id === GROUPER) node = createGrouper(grouper);
    else if (id === 0) node = createSnapperClay(snapper, { length: 0.96, appearance: "fins" });
    else if (id === 1) {
      node = createGardenResident(puffer).root;
      node.scale.multiplyScalar(1.45);
    } else node = createCoastalFish(snapper, coastal[id]);
    if (sea) node.scale.multiplyScalar(reefSizes[id].scale);
    return node;
  };
}
