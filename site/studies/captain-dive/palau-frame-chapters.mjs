// Which scene is played by what. Every scene of palau-rules.mjs but those of the lake has an entry here; how one looks is written at the head of palau-frame.mjs.
// A chapter file may bring several: chapterN(page) returns { id: scene, ... }, and what it brings replaces the entry below.
import { palauLand } from "./palau-frame-land.mjs?v=kid64";
import { chapter1 } from "./palau1-play.mjs?v=kid64";
import { chapter2, closing, nights } from "./palau2-play.mjs?v=kid64";

// A scene of hand work: he goes to whoever is there, they talk, and it opens over the sea. `at`: the land it is reached from.
const hand = (file, who, at, input) => ({ who, land: tools => palauLand({ ...at, ...tools }), hand: { file, input } });
const aboard = (time, more) => ({ time, over: "meadow", aboard: true, ...more });

export function palauScenes(page) {
  return {
    promise: hand("./palau-frame-promise.mjs?v=kid64", null, aboard("dawn", { ashore: true })),
    ...chapter1(page), // cucumber, trail and again
    ...chapter2(page), // count and whole
    ...nights(page), // night and mandarin
    swap: hand("./palau-frame-swap.mjs?v=kid64", "sils", aboard("night"), day => ({ cells: day.cells })),
    ...closing(page), // dawn
  };
}
