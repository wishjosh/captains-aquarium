// One among five was another kind of turtle: a loggerhead pushes with one front flipper after the other. Only numbers and words.
import { crawl } from "./ningaloo-shore-tracks.mjs?v=kid73";
import { seed } from "./ningaloo-shore.mjs?v=kid73";

const PLACES = [-12.6, -6.3, 0, 6.3, 12.6], SHAPES = ["turn", "wander", "nest", "dig", "turn"];
export function mixedTracks(salt = 0) {
  // Never the one he stands beside at the beginning.
  const other = [0, 1, 3, 4][Math.floor(seed(salt * 5.3 + 1) * 4)], start = Math.floor(seed(salt * 2.9 + 4) * 5);
  const crawls = PLACES.map((x, i) => { const shape = i === other ? "wander" : SHAPES[(i + start) % 5]; return crawl({ id: "crawl" + i, shape, x, kind: i === other ? "loggerhead" : "green", side: seed(salt + i * 9.1) < .5 ? -1 : 1, salt: salt * 17 + i * 29, age: .35 }); });
  return { crawls, other };
}
export const SAY = Object.freeze({
  seek: "붉은바다거북 자국 하나를 찾아요.", pair: "두 앞발 자국이 나란해요.", sand: "여기엔 거북이 지나간 자국이 없어요.",
  clue: "앞발 자국이 어떻게 놓였는지 견줘 봐요.", way: ["왼쪽 자국도 읽어 봐요.", "오른쪽 자국도 읽어 봐요."], there: "앞발 자국이 어긋난 자국에 막대를 꽂아요.",
  found: "붉은바다거북은 앞발을 번갈아 밀어요.", green: "푸른바다거북은 두 앞발을 함께 밀어요.", tray: "표시 막대",
});
export const HELP = Object.freeze({ clue: 30, place: 60 });
export const helpAt = seconds => seconds >= HELP.place ? 2 : seconds >= HELP.clue ? 1 : 0;
