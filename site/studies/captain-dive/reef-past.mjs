// Every talk the notebook can play again, by the names reef-guide.mjs lists.
import { opening, giftCall } from "./reef-lines.mjs?v=kid73";
import { request, requestFor, debrief, finale, morgan } from "./reef-compare-lines.mjs?v=kid73";
import { restoreTalk } from "./reef-restore-lines.mjs?v=kid73";
import { dialogue as far } from "./far-dialogue.mjs?v=kid73";

export const talkScenes = {
  opening, gift: giftCall, request, debrief, finale, morgan,
  restoreMorgan: restoreTalk.morgan, haenyeo: restoreTalk.haenyeo, found: restoreTalk.found,
  restoreGrandpa: restoreTalk.grandpa, report: restoreTalk.report, promise: restoreTalk.promise,
  harborGrandpa: far.harborGrandpa, harborCrew: far.harborCrew, repair: far.repair, turtle: far.turtle,
  dolphinGrandpa: far.dolphinGrandpa, dolphinMorgan: far.dolphinMorgan, finRadio: far.finRadio,
  farGrandpa: far.grandpa, cover: far.cover,
};
// One row of the list: who speaks first and what they say.
export function pastEntry(name, note) {
  const scene = name === "request" ? requestFor(!note?.missedRockMemo) : talkScenes[name];
  const [side, , first, speaker] = scene.lines[0];
  return { name, scene, first, who: speaker ?? scene[side].name };
}
