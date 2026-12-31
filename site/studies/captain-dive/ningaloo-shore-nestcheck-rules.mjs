// April, evening, at the nest he marked: who has been here since? Two trails go by it, each to the one who left it. Only numbers and words.
import { wayThrough } from "./ningaloo-shore-tracks.mjs?v=kid67";
import { SHORE } from "./ningaloo-shore.mjs?v=kid67";

// Everything lies round the nest. The crab's hole and the other's place are the ends of the trails.
export const HOLE = Object.freeze({ x: -3.5, z: 4.2 });
export const JOEY = Object.freeze({ x: 3.7, z: 4.9 });
export const START = Object.freeze({ x: .5, z: 12.3 });
const boxed = (x0, x1, z0, z1) => ({ west: x0, east: x1, north: z0, south: z1 });
// A trail that a finger can follow: the same parts as a turtle's crawl. `every`: how far apart its marks lie; `half`: how wide it is.
function trail(id, places, every, half) {
  const way = wayThrough(places), marks = [], step = Math.round(every / .05);
  for (let i = 3, n = 0; i < way.length - 3; i += step, n++) marks.push({ ...way[i], leg: 0, side: n % 2 ? 1 : -1, over: 0, passed: false });
  const xs = way.map(p => p.x), zs = way.map(p => p.z);
  return { id, x: (Math.min(...xs) + Math.max(...xs)) / 2, gait: { half, pair: false, tail: false, row: every }, legs: [{ way, marks }], marks, followed: false, lined: false, covered: [false], box: boxed(Math.min(...xs) - half, Math.max(...xs) + half, Math.min(...zs) - half, Math.max(...zs) + half) };
}
export function visitors(nest) {
  const at = list => list.map(([x, z]) => [nest.x + x, z]);
  return {
    // The crab went close by the heap and home again; the feet kept well away from it.
    crab: trail("crab", at([[-1.5, 9.15], [-2.35, 8.3], [-1.95, 7.1], [-2.8, 6], [-2.75, 5], [HOLE.x + .28, HOLE.z + .3]]), .3, .42),
    feet: trail("feet", at([[2.15, 10], [2.6, 8.9], [2.75, 7.7], [3.15, 6.5], [JOEY.x - .1, JOEY.z + .55]]), .46, .42),
  };
}
// He has come to the water's edge, and went round the nest.
export const atWater = z => z < SHORE.wet - .1;
export const SAY = Object.freeze({
  seek: "둥지 곁에 누가 다녀갔는지 자국을 읽어요.", crab: "게가 굴로 돌아간 자국이에요.", feet: "조이가 멀찍이 비켜 간 발자국이에요.",
  back: "둥지를 비켜서 물가로 돌아가요.", wash: "물가에 남긴 발자국은 파도가 지워요.",
  clue: ["둥지 왼쪽에 작은 점 자국이 있어요.", "둥지 오른쪽에 발자국이 있어요."], round: "둥지 옆으로 돌아 바다 쪽으로 걸어요.",
});
// Help comes after so many seconds in which nothing was found out. A mark that is met takes a little of that time back, and walking counts for less than
// standing; nothing sends it back to the beginning, so whoever only taps about is helped too.
export const HELP = Object.freeze({ clue: 18, place: 34, met: .4, walking: .6 });
export const helpAt = seconds => seconds >= HELP.place ? 2 : seconds >= HELP.clue ? 1 : 0;
