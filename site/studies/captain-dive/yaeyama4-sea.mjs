// The same sea in the fourth chapter: the spring day the village comes down to the water, the full moon of May, and early
// summer again. How each coral does by then, the rocks in the pool, the frame of plates, where everyone is, and the ways
// the water runs over the sand at night. The lie of the land is yaeyama-sea.mjs's own. No page, no drawing.
import { CORALS, PLACES, POSTS, STARTS, bottom, seed } from "./yaeyama-sea.mjs?v=kid78";
import { CORALS_LATE, STATE } from "./yaeyama2-sea.mjs?v=kid78";

// Over the winter most of the paled ones took their colour again. The lost ones stay lost.
export const CORALS_SPRING = Object.freeze(CORALS_LATE.map((state, i) => state === STATE.lost ? state : state === STATE.white || state === STATE.pale && seed(i * 6.7 + 4) < .3 ? STATE.pale : STATE.well));

// ---- The village day ----
// The rocks in the pool that the boxfish goes round: a large one, and small ones about it with an opening on each side.
export const HEAP = Object.freeze({ x: 4.15, z: 7.55, r: .8, top: .14 });
export const HEAP_STONES = Object.freeze([[-.62, -.5, .5], [.66, -.46, .46], [.6, .5, .5], [-.58, .52, .42]].map(([x, z, s]) => Object.freeze({ x: HEAP.x + x, z: HEAP.z + z, s })));
// The six of the village by their number: a grandmother on a stone, two grown-ups, three children at the rim of the pool.
export const SEAT = Object.freeze({ x: -4.0, z: 12.1, top: .22 });
export const VILLAGE = Object.freeze([
  { who: 0, x: SEAT.x, z: SEAT.z, heading: 2.2, pose: "sit" },
  { who: 1, x: 2.75, z: 11.25, heading: -.3, pose: "wash" },
  { who: 2, x: -3.4, z: 14, heading: Math.PI / 2, pose: "walk", to: { x: 3.6, z: 13.75 } },
  { who: 3, x: -1.25, z: 9.45, heading: 1.2, pose: "look" },
  // With the toes at the brink: on the slope itself one foot would hang in the water and the other be in the sand.
  { who: 4, x: -.66, z: 8.30, heading: 1.9, pose: "stand" },
  { who: 5, x: 6.5, z: 9.5, heading: -.66, pose: "look" },
].map(Object.freeze));
// She with the basket waits for one who is nearer her way than this. The day begins outside it, or she would stand from the start.
export const WAITS = 1.5;

// ---- The plates for the young corals, on the open sand between two thickets ----
// Between the two heaps of rubble where the blue damselfish live, so that none of them is under it.
export const FRAME = Object.freeze({ x: -.55, z: -5.1, turn: .22 });

// ---- Where the parrotfish gather: open water behind the first thicket ----
// They come down from the north and go round over the sand. `r`: the circle that is theirs.
export const GROUNDS = Object.freeze({ x: -4.7, z: -10.1, r: 2.05, from: Object.freeze({ x: -4.7, z: -16.5 }) });

// ---- Where the scenes are ----
export const PLACES4 = Object.freeze({
  wash: { x: -1.15, z: 10.7, reach: 1.15 },
  children: { x: .35, z: 9.8, reach: 0 },
  clam: PLACES.clam, coral: PLACES.coral,
  plates: { x: -.2, z: -3.6, reach: 1.3 },
  watch: { x: -2.75, z: -8.0, reach: 1.5 },   // beside their circle, from the south-east
  bush: { x: -1.5, z: -1.1, reach: 1.7 },     // before the first thicket, in the moonlight
});
export const POSTS4 = Object.freeze({
  village: { x: -2.75, z: 10.35, heading: .9 }, clam: POSTS.clam, coral: POSTS.coral,
  plates: { x: 1.32, z: 1.35, heading: -.5 }, gather: { x: 1.32, z: 1.35, heading: -.9 },
  moon: { x: .55, z: .55, heading: -1.1 }, summer: POSTS.end,
});
export const STARTS4 = Object.freeze({
  village: { x: -1.3, z: 12.35, heading: .1 }, children: { x: -.6, z: 11.4, heading: .6 }, measure: { x: 4.6, z: 3.6, heading: .5 }, coral: { x: -.4, z: 8.6, heading: -.9 },
  plates: { x: -.7, z: .9, heading: .1 }, gather: { x: -.2, z: -5.9, heading: -.7 }, moon: { x: -1.3, z: -.2, heading: -.5 }, summer: STARTS.end,
});

// ---- The ways the water runs at night ----
// Every stream goes over sand from one open place to another, so that he can be anywhere on it. Where it ends the next begins.
const F = [-.9, .8], C = [.1, -4.4], N = [-.1, -6.7];
const west = [[-3.4, 1.2], [-5.8, 1.6], [-8.4, 2.2]], east = [[1.3, 1.35], [3.7, .75], [5.0, -.9], [7.4, -1.7]], within = [[-1.3, 3.2], [-.9, 5.8], [.4, 8.2]];
const channel = [[-.55, -.9], [.1, -2.7], C, N], north = [[-1.5, -7.35], [-3.5, -8.4], [-4.7, -10.2], [-4.6, -12.4]], far = [[1.1, -7.75], [2.75, -8.7], [4.4, -9.7], [5.7, -11.4]];
const back = list => [...list].reverse(), stream = (from, to, ...points) => Object.freeze({ from, to, points: Object.freeze(points.map(([x, z]) => Object.freeze({ x, z }))) });
export const STREAMS = Object.freeze([
  stream("front", "west", F, ...west), stream("front", "within", F, ...within), stream("front", "east", F, ...east), stream("front", "north", F, ...channel),
  stream("west", "north", ...back(west), F, ...channel), stream("west", "east", ...back(west), F, ...east), stream("west", "within", ...back(west), F, ...within),
  stream("east", "north", ...back(east), F, ...channel), stream("east", "west", ...back(east), F, ...west), stream("east", "within", ...back(east), F, ...within),
  stream("within", "north", ...back(within), F, ...channel), stream("within", "west", ...back(within), F, ...west), stream("within", "east", ...back(within), F, ...east),
  stream("north", "northwest", N, ...north), stream("north", "northeast", N, ...far), stream("north", "west", ...back(channel), F, ...west), stream("north", "east", ...back(channel), F, ...east),
  stream("northwest", "front", ...back(north), ...back(channel), F), stream("northwest", "northeast", ...back(north), N, ...far),
  stream("northeast", "front", ...back(far), ...back(channel), F), stream("northeast", "northwest", ...back(far), N, ...north),
]);
// Tufts of long grass on the sand beside the streams: they lean the way the water runs.
export const TUFTS = Object.freeze(STREAMS.filter(s => ["front", "north"].includes(s.from)).flatMap((s, k) => s.points.slice(1).flatMap((p, i) => {
  const n = k * 17 + i, side = n % 2 ? 1 : -1, x = p.x + side * (1.1 + .5 * seed(n * 3.1)), z = p.z + .7 * (seed(n * 5.3) - .5);
  return CORALS.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .25) ? [] : [Object.freeze({ x, z, y: bottom(x, z) })];
})).filter((t, i, all) => all.findIndex(o => Math.hypot(o.x - t.x, o.z - t.z) < .8) === i));
