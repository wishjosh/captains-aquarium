// The picture of its left flank: what the camera sees from where he is, how straight it is, and which clue is due. No page and no drawing.
// A photograph tells who a whale shark is when it is taken straight from the side and holds the whole pattern above the breast fin.
import { SHARK, LOOK, halfWidth } from "./ningaloo-shark.mjs?v=kid71";
import { spotsOf } from "./ningaloo-spots.mjs?v=kid71";
import { newMeeting, stepMeeting } from "./ningaloo-meeting.mjs?v=kid71";
import { LEFT } from "./ningaloo-cast.mjs?v=kid71";

const { abs, max, min, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
// `u`: the middle of the pattern above the breast fin. `back`: how far off the lens stands, `half`: half of what it shows across, both in the sea's measure;
// `follow`: how far the camera is turned toward the pattern when he is not beside it. Turned part of the way it sees it aslant, and part of it not at all.
export const LENS = Object.freeze({ u: .36, back: 7, half: 2.75, follow: .42, up: 2.5, near: .9, far: 1.9, at: 3.2, edge: .94 });
// How it has turned out: `clear` from this value on; `whole`: how much of the pattern must be in it to be called whole.
export const CLEAR = .78, WHOLE = .8;

/** What the camera at `him` sees: { side, eye, look: places { x, z }, angle: 0 straight from the side, more from the head, less from the tail (radians), half, dist }. */
export function sight(shark, him) {
  const side = him.x < shark.x ? -1 : 1, x = shark.x + side * halfWidth(LENS.u) * .9, place = shark.z + (LENS.u - .5) * SHARK.long;
  const dist = max(.8, side * (him.x - x)), z = mix(him.z, place, LENS.follow), dz = him.z - z, l = hypot(dist, dz);
  const half = LENS.half * clamp(dist / LENS.at, LENS.near, LENS.far);
  return { side, look: { x, z }, eye: { x: x + side * dist / l * LENS.back, z: z + dz / l * LENS.back }, angle: atan2(-dz, dist), half, dist };
}
/** How much of the pattern `number` is inside the picture, 0 to 1. */
export function cover(shark, seen, number) {
  const { dots, stars } = spotsOf(number, seen.side), { eye, look } = seen, l = hypot(look.x - eye.x, look.z - eye.z), fx = (look.x - eye.x) / l, fz = (look.z - eye.z) / l;
  const inside = stars.filter(i => {
    const dx = look.x - eye.x, dz = shark.z + (dots[i].u - .5) * SHARK.long - eye.z, deep = dx * fx + dz * fz;
    return deep > 0 && abs(dx * fz - dz * fx) / deep < seen.half / LENS.back * LENS.edge;
  });
  return inside.length / stars.length;
}
/** One photograph: { pattern, side, straight: 0 to 1, whole: 0 to 1, from: "side", "head", "tail" or "far" }. */
export function photograph(shark, him, number) {
  const seen = sight(shark, him), whole = cover(shark, seen, number), aslant = abs(seen.angle) * 180 / PI, away = clamp((seen.dist - 5) / 4, 0, .5);
  const straight = clamp(1 - max(0, aslant - 7) / 40, 0, 1) * whole * (1 - away);
  const from = straight >= CLEAR ? "side" : away > .12 && aslant < 24 ? "far" : seen.angle > 0 ? "head" : "tail";
  return { pattern: number, side: seen.side, straight: +straight.toFixed(3), whole: +whole.toFixed(3), from };
}

// ---- The scene ----
// `first`, `second`: seconds on the wrong side before a clue and before the way itself is told; `again`: until it is told once more, now with the boat that takes him there when he rests.
// `boats`: after so many he is let down on the left, and after the first one when that has been said.
export const HELP = Object.freeze({ first: 38, second: 74, again: 35, boats: 2, idle: 16 });
export const newLeft = () => ({ ...newMeeting(), photos: [], wrong: 0, there: 0, been: false, told: 0, waits: 0 });
// Beside it a camera can be lifted, on either side; once lifted it stays up a little beyond that.
export const canLift = (left, shark, up = false) => {
  const { at } = left, more = up ? .12 : 0;
  return !!at && shark.mode === "cruise" && at.u > -.14 - more && at.u < 1 + more && at.gap < at.need + LOOK.near + more * 8;
};
export const goodFor = left => left.photos.some(p => p.side === LEFT);
/** One step. Besides what stepMeeting tells: "arrived" on the left for the first time, "clue" and "way" when he has been long on the other side, "rest" with every "way" after the first, "lift" when he is there and takes no picture. */
export function stepLeft(left, shark, him, dt) {
  const events = stepMeeting(left, shark, him, dt), { at } = left;
  if (shark.mode !== "cruise" || !dt) return events;
  const there = at.side === LEFT && at.u > -.2 && at.u < 1.05;
  if (there && !left.been) { left.been = true; events.push("arrived"); }
  if (!there && !goodFor(left)) {
    left.wrong += dt;
    if (left.told < 1 && left.wrong > HELP.first) { left.told = 1; events.push("clue"); }
    else if (left.told && left.wrong > HELP.second + HELP.again * (left.told - 1)) { events.push("way"); if (++left.told > 2) events.push("rest"); }
  }
  left.waits = there && !goodFor(left) ? left.waits + dt : 0;
  if (left.waits > HELP.idle) { left.waits = -HELP.idle; events.push("lift"); }
  return events;
}
// The boat lets him down where he was, and after a while on the side he is looking for.
export const boatSide = left => left.losses >= (left.told > 2 ? 1 : HELP.boats) && !goodFor(left) ? LEFT : left.side;
