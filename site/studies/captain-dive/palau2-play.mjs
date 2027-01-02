// The scenes at the outer reef, as the page of the day takes them (see palau-frame.mjs): the count at noon and its challenge, the night at the
// same reef, the mandarinfish of the inner coral, and the dawn that closes the day. Each is a scene of hand work that brings its own sea;
// here is only where he stands before it, whom he meets, and what the scene is told.
import { palauLand } from "./palau-frame-land.mjs?v=kid78";
import { sceneOf } from "./palau-rules.mjs?v=kid78";

const aboard = id => tools => palauLand({ time: sceneOf(id).time, over: "deep", aboard: true, ...tools });
const scene = (id, file, input) => ({ who: "sils", land: aboard(id), hand: { file, input } });

export const chapter2 = () => ({
  count: scene("count", "./palau2-count.mjs?v=kid78"),
  whole: scene("whole", "./palau2-count.mjs?v=kid78", () => ({ whole: true })),
});
export const nights = () => ({
  night: scene("night", "./palau4-night.mjs?v=kid78"),
  mandarin: scene("mandarin", "./palau4-night-mandarin.mjs?v=kid78"),
});
export const closing = () => ({ dawn: scene("dawn", "./palau5-dawn.mjs?v=kid78") });
