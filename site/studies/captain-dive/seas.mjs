// The seas he can go to, in the order of the journey, and how far he has come in each. It reads the records and never writes one.
// A new sea is one entry here and one picture of 440 by 275 in sea-pick/. `to`: what a key that leads straight there says.
//   open(at)   may he go there? `at`: how he stands in each sea of the list, by its id. One he has begun is always open
//   stand(read) "new" (nothing done there yet), "on" (in the middle of it) or "done". `read(key)`: the text of a record, or null
//   coming     its page is not made yet: it is never shown
import { chapter5Key, normalizeFar, stage } from "./far-gate.mjs?v=kid78";
import { okinawaOver, yaeyamaKey } from "./yaeyama-rules.mjs?v=kid78";
import { palauKey, normalize as normalizePalau, finished as palauOver } from "./palau-rules.mjs?v=kid78";
import { ningalooKey, normalize as normalizeNingaloo, finished as ningalooOver } from "./ningaloo-rules.mjs?v=kid78";
import { marianaKey, normalize as normalizeMariana, finished as marianaOver } from "./mariana-record.mjs?v=kid78";

const parsed = text => { try { return JSON.parse(text); } catch { return null; } };
const by = (key, over) => read => { const text = read(key); return !text ? "new" : over(text) ? "done" : "on"; };
export const seas = Object.freeze([
  { id: "jeju", name: "제주", to: "제주도로", page: "jeju.html", open: () => true, stand: read => normalizeFar(parsed(read(chapter5Key))).stage === stage.done ? "done" : "on" },
  { id: "yaeyama", recordKey: yaeyamaKey, name: "야에야마", to: "야에야마로", page: "yaeyama.html", open: at => at.jeju === "done", stand: by(yaeyamaKey, okinawaOver) },
  { id: "palau", recordKey: palauKey, name: "팔라우", to: "팔라우로", page: "palau.html", open: at => at.yaeyama === "done", stand: by(palauKey, text => palauOver(normalizePalau(parsed(text)))) },
  { id: "mariana", recordKey: marianaKey, name: "마리아나 해구", to: "마리아나 해구로", page: "mariana.html", open: at => at.palau === "done", stand: by(marianaKey, text => marianaOver(normalizeMariana(parsed(text)))) },
  { id: "ningaloo", recordKey: ningalooKey, name: "닝갈루", to: "닝갈루로", page: "ningaloo.html", open: at => at.palau === "done", stand: by(ningalooKey, text => ningalooOver(normalizeNingaloo(parsed(text)))) },
].map(Object.freeze));

/** The seas to be shown to whoever is in `here`: those he has been to and those he may go to. */
export function openSeas(read, here) {
  const at = Object.fromEntries(seas.map(sea => [sea.id, sea.stand(read)]));
  return seas.filter(sea => !sea.coming && (sea.id === here || at[sea.id] !== "new" || sea.open(at))).map(sea => ({ ...sea, state: sea.id === here ? "here" : at[sea.id] }));
}
export const seaOf = id => seas.find(sea => sea.id === id);
