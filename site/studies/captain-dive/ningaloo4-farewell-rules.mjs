// Going along with the one from the picture, and letting it go. How the hour and the depth change on the way, what happens on it, how he comes with it when its head
// goes down, and how the water lifts him again. No page and no drawing. The animal is in ningaloo-shark.mjs, being beside it in ningaloo-meeting.mjs.
import { ease, startBow, BOW, SHARK } from "./ningaloo-shark.mjs?v=kid69";
import { newMeeting, stepMeeting, steer, MEETING } from "./ningaloo-meeting.mjs?v=kid69";
import { LEFT } from "./ningaloo-cast.mjs?v=kid69";
import { spotsOf } from "./ningaloo-spots.mjs?v=kid69";
import { flankScars } from "./ningaloo-scars.mjs?v=kid69";

const { max, min, exp, sin, PI, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;

// `long`: seconds beside it until its head goes down; away from it the way goes on at `apart` of that. `clue`, `says`: seconds beside it until he is asked to hold the
// picture to it, and until he sees by himself who it is. `waits`: how long it waits at the end for one who is not beside it. `calm`: how long only its dots are left, and nothing is asked. `far`: seconds the humpback takes to go by.
export const WAY = Object.freeze({ long: 118, quiet: 78, apart: .45, clue: 32, says: 52, waits: 16, calm: 7.5, far: 24 });
// What happens on the way, by its share of the whole. `whale`: far off, once the one beside him is known for some seconds (`rest`), from this share on and by the second one at the latest. `near`: it eases toward him by itself, and giving way is his part.
const EVENTS = Object.freeze({ day: { krill: [.30, .47], whale: { from: .57, latest: .72, rest: 6 }, near: [.54, .78] }, dusk: { krill: null, whale: null, near: [.14, .34, .54, .76] } });
export const NEAR = Object.freeze({ seconds: 4.2, speed: .42 });

// The hour and the depth, from the reef's edge in the forenoon to the deep in late light: `sun`, `warm`, `fall`, `slope` as the water has them (ningaloo-view.mjs), `dark`, and `light` on the animals.
const KEYS = ["sun", "warm", "fall", "slope", "dark", "light"];
const HOURS = Object.freeze({
  day: [[0, .07, 0, .12, .95, 0, 1], [.2, .12, 0, .28, .6, 0, 1.04], [.42, .25, .06, .56, .12, 0, 1], [.65, .43, .4, .74, 0, .05, .97], [.85, .62, .9, .9, 0, .14, .9], [1, .72, .92, 1, 0, .26, .82]],
  dusk: [[0, .74, .95, .7, .1, .12, .92], [.4, .82, 1, .85, 0, .2, .86], [.75, .9, .8, .95, 0, .32, .78], [1, .96, .5, 1, 0, .42, .72]],
});
/** The water at `way` 0 to 1: { sun, warm, fall, slope, dark, light }. */
export function hourAt(at, dusk = false) {
  const way = clamp(at, 0, 1), list = HOURS[dusk ? "dusk" : "day"], i = clamp(list.findIndex(k => k[0] >= way), 1, list.length - 1), a = list[i - 1], b = list[i], t = ease(a[0], b[0], way);
  return Object.fromEntries(KEYS.map((key, n) => [key, mix(a[n + 1], b[n + 1], t)]));
}

/** Where the humpback is at `way` 0 to 1 of its passage, for a picture of `halfX` by `halfZ` with him on `side`, `z` from its middle: { x, z } from the middle of the picture, `turn` its heading.
 *  It comes in at the edge on his side, bends into the free water beside the whale shark and leaves at the top; the foot of the picture has the pad and the photo. On a tall screen that water
 *  is no wider than he and the humpback, so it goes by above him, or comes in below him when he is up at the head. It takes its time (`linger`) where the whole of it can be seen. */
export const FAR = Object.freeze({ long: 6.5, seen: .34, linger: .88 });
export function passage(way, side, halfX, halfZ, z = 0) {
  const wide = halfX > 7, below = !wide && z < -halfZ * .27, t = way + (below ? .6 : FAR.linger) * sin(2 * PI * way) / (2 * PI), u = 1 - t;
  const [from, bend, by, out] = wide ? [.24, .5, -3, .5] : below ? [clamp(z / halfZ + .52, .09, .25), -.2, 3, .3] : [clamp(z / halfZ - .17, -.44, -.16), 0, -2, .1];
  const a = [halfX + 3.85, halfZ * from], b = [halfX * bend, halfZ * from + by], c = [halfX * out, -halfZ - 4.35];
  const at = i => a[i] * u * u + 2 * b[i] * u * t + c[i] * t * t, go = i => (b[i] - a[i]) * u + (c[i] - b[i]) * t;
  return { x: side * at(0), z: at(1), turn: atan2(side * go(0), go(1)) };
}

export const newFarewell = ({ quiet = false } = {}) => ({ ...newMeeting(), quiet, way: 0, late: 0, near: 0, nears: 0, feeding: false, whale: 0, known: null, sure: 0, asked: false, let: null, since: 0, calm: 0, done: false });
// The picture was held to its own spots, or he sees it by himself: `by` "hand" or "eye".
export function recognise(farewell, by) { if (!farewell.known) farewell.known = by; }

/** One step. Besides what stepMeeting tells: "whale" one passes far off, "krill" it swims into a cloud of krill, "near" it comes closer by itself, "clue", "known" (by himself),
 *  "bow" its head goes down, "let" he has let go of it, "slips" it went although he held on, "stars" only its dots are left, "over". */
export function stepFarewell(farewell, shark, him, dt) {
  const f = farewell, before = shark.mode, company = f.company, plan = EVENTS[f.quiet ? "dusk" : "day"];
  const cruising = shark.mode === "cruise";
  // It eases toward him by itself, unless he is at the band already.
  shark.drift = cruising && f.near > 0 && f.at && f.at.gap > f.at.need * .55 ? f.at.side * NEAR.speed * ease(0, 1, f.near) * ease(NEAR.seconds, NEAR.seconds - 1, f.near) : 0;
  f.near = max(0, f.near - dt);
  const events = stepMeeting(f, shark, him, dt), long = f.quiet ? WAY.quiet : WAY.long;
  if (cruising) {
    const was = f.way;
    f.way = min(1, f.way + (f.company > company ? f.company - company : dt * WAY.apart) / long);
    const passes = at => was < at && f.way >= at;
    for (const at of plan.near) if (passes(at)) { f.near = NEAR.seconds; f.nears++; events.push("near"); }
    if (plan.krill && passes(plan.krill[0])) events.push("krill");
    f.feeding = !!plan.krill && f.way > plan.krill[0] + .045 && f.way < plan.krill[1];
    if (!f.quiet && !f.known) {
      if (!f.asked && f.company > WAY.clue) { f.asked = true; events.push("clue"); }
      if (f.company > WAY.says) { recognise(f, "eye"); events.push("known"); }
    }
    if (f.known) f.sure += dt;
    if (f.whale) f.whale += dt;
    else if (plan.whale && (f.way >= plan.whale.latest || f.way >= plan.whale.from && f.sure > plan.whale.rest)) { f.whale = dt; events.push("whale"); }
    // Someone who never gives it room does not keep it from going either.
    // It waits a while for one who has fallen back or is before its head, so that he is beside it then.
    // And its head stays up until the other one, far off, has gone by.
    const free = f.way >= 1 && !(plan.whale && f.whale < WAY.far);
    if (free) f.late += dt;
    if (free && (f.left > 1 || shark.trouble < .3 && (f.at.u > .04 && f.at.u < .6 || f.late > WAY.waits))) { startBow(shark); events.push("bow"); }
  }
  // It went away from him: until the next morning it has gone some of its way.
  if (events.includes("gone")) f.way = min(f.left > 1 ? 1 : .98, f.way + MEETING.parted / long);
  shark.feeds = f.feeding ? 1 : 0;
  // Its head is down: with the thumb on the glass he goes down beside it, slower and slower; when he lets go, or when it is gone, the water lifts him.
  const follows = shark.mode === "bow" && him.idle < BOW.rest;
  if (follows) him.dive += dt * .42 * ease(.4, 2.4, shark.age) * (1 - him.dive / 4.4);
  if (before === "bow" && shark.mode === "away") { f.let = { by: him.idle >= BOW.rest ? "hand" : "itself", deep: +him.dive.toFixed(2), after: +shark.waits.toFixed(1) }; events.push(f.let.by === "hand" ? "let" : "slips"); }
  if (shark.mode === "away" || shark.mode === "gone" && f.let) {
    f.since += dt;
    him.dive = max(0, him.dive - dt * (.12 + .26 * him.dive) * ease(.3, 2.2, f.since));
  } else if (!follows && him.dive) him.dive = max(0, him.dive - dt * (.12 + .3 * him.dive));
  if (before === "away" && shark.mode === "gone") events.push("stars");
  if (f.let && shark.mode === "gone" && !f.done && (f.calm += dt) > WAY.calm) { f.done = true; events.push("over"); }
  return events;
}
// The thumb's push while it goes down: beside it as ever; once it is on its way down the water no longer lets him follow, and he turns to look after it.
export function steerFarewell(farewell, shark, him, intent) {
  if (!farewell.let) return steer(farewell, shark, intent);
  const dx = shark.x - him.x, dz = shark.z - him.z + (SHARK.deep - shark.y) * .9;
  return farewell.since < .7 ? { ...intent, speed: intent.speed * .3 } : { mode: "turn", x: dx, z: dz, speed: 0 };
}

// ---- The picture held to its spots ----
/** The middle of what tells it on its left flank, the figure of its stars and its great scar, as a place { u, v } on the body. */
export function figureOf(number, side = LEFT) {
  const { dots, stars } = spotsOf(number, side), along = [...stars.map(i => dots[i].u), ...(flankScars(number, side)[0]?.line.map(p => p[0]) ?? [])];
  return { u: (Math.min(...along) + Math.max(...along)) / 2, v: stars.reduce((sum, i) => sum + dots[i].v, 0) / stars.length };
}
// `match`: 0 to 1, how long it has lain on its own spots. `off`: how far it is from them on the screen, `reach`: how far is near enough.
export const HOLD = Object.freeze({ seconds: .55, reach: 58 });
export const stepMatch = (match, off, dt) => clamp(match + (off < HOLD.reach ? dt / HOLD.seconds : -dt / .3), 0, 1);
