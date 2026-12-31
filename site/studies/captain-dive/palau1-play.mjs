// The same meadow on foot, at the basket and under the lantern. The frame
// asks for input when a hand scene opens, after any change of record.
import { PLACED, SEEN } from "./palau-rules.mjs?v=kid73";

// `shows`: where the way of the dugong goes off into the grass. Sils points there from the first.
function meadow(time, who, file, input, shows) {
  return {
    who, hand: { file, input },
    async land(tools) {
      const { palauLand } = await import("./palau-frame-land.mjs?v=kid73");
      return palauLand({ ...tools, time, over: "meadow", shows });
    },
  };
}

export function chapter1(page) {
  return {
    cucumber: meadow("dawn", "grandma", "./palau1-cucumber.mjs?v=kid73", () => ({ count: PLACED })),
    trail: meadow("sunrise", "sils", "./palau1-trail.mjs?v=kid73", undefined, { sils: [-4.2, -3.4] }),
    again: meadow("night", "grandma", "./palau4-again.mjs?v=kid73", (day = page.day) => ({ spots: day.spots, seen: SEEN })),
  };
}
