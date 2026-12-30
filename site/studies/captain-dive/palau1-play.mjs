// The same meadow on foot, at the basket and under the lantern. The frame
// asks for input when a hand scene opens, after any change of record.
import { PLACED, SEEN } from "./palau-rules.mjs?v=kid63";

function meadow(time, who, file, input) {
  return {
    who, hand: { file, input },
    async land(tools) {
      const { palauLand } = await import("./palau-frame-land.mjs?v=kid63");
      return palauLand({ ...tools, time, over: "meadow" });
    },
  };
}

export function chapter1(page) {
  return {
    cucumber: meadow("dawn", "grandma", "./palau1-cucumber.mjs?v=kid63", () => ({ count: PLACED })),
    trail: meadow("sunrise", "sils", "./palau1-trail.mjs?v=kid63"),
    again: meadow("night", "grandma", "./palau4-again.mjs?v=kid63", (day = page.day) => ({ spots: day.spots, seen: SEEN })),
  };
}
