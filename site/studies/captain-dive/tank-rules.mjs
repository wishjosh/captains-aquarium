import { initialRecord } from "./reef-motion.mjs?v=fish10";
import {
  reefSpecies,
  speciesIdFrom,
  methodText,
} from "./reef-species.mjs?v=fish10";

export function tankCollection(raw, arrivals = "") {
  const { counts } = initialRecord(raw);
  const fresh = new Set((arrivals || "").split(",").map(speciesIdFrom));
  return reefSpecies.map(({ name, habitat, description, shoal = 3, ...species }, id) => ({
    name,
    habitat,
    description,
    id,
    count: counts[id],
    visible: Math.min(shoal, counts[id]),
    fresh: counts[id] > 0 && fresh.has(id),
    method: methodText(species),
  }));
}
