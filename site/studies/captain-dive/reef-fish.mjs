import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { createChromis } from "../faceted-habitat/chromis-model.mjs";
import { createGardenResident } from "../faceted-habitat/garden-resident.mjs";
import { loadFish } from "../faceted-habitat/runtime/fish.js";
import { createCoastalFish } from "../faceted-habitat/coastal-fish-models.mjs";

// The reef and the tank instantiate the same residents, including rig and display materials.
export async function loadReefModels(ids) {
  const [puffer, snapper] = await Promise.all([
    ids.includes(1) ? loadFish({ kind: "puffer" }) : null,
    ids.includes(2)
      ? new GLTFLoader().loadAsync(
          new URL(
            "../faceted-habitat/assets/RedSnapper-source.glb",
            import.meta.url,
          ).href,
        )
      : null,
  ]);
  return function makeFish(id) {
    if (id === 0) return createChromis({ length: 1.04 });
    if (id === 2)
      return createCoastalFish(snapper, { kind: "wrasse", length: 1.17 });
    const node = createGardenResident(puffer).root;
    node.scale.multiplyScalar(1.45);
    return node;
  };
}
