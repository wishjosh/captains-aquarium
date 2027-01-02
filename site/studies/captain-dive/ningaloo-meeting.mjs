// Being in the water beside the whale shark, whatever the scene: how it begins, who rides along, when he is left behind and the boat has to come, how often
// the band lit up, and how often it went away from him. No page and no drawing. The animal is in ningaloo-shark.mjs; the scenes build on this file.
import { SWIM } from "./yaeyama-sea.mjs?v=kid79";
import { SHARK, sees, newShark, stepShark, pushBeside, reach, needAt } from "./ningaloo-shark.mjs?v=kid79";

const { abs, max, min } = Math;
export const MEETING = Object.freeze({ parted: 22, lost: 1.62, wide: 11, rest: 1.4, tired: 6, lit: .12, dark: .02 });

export const newMeeting = () => ({
  at: null, side: 1, company: 0, lost: 0, losses: 0, left: 0, brightened: 0, bright: false, seen: [], first: 0,
  // `swum`: he has pushed himself at all, `since`: since he was last let down, `carried`: how many times running the boat brought him without that.
  swum: false, since: false, carried: 0,
  // The sucker fish: where they hold on (`u`, `side`), and the way to the next hold (0 to 1). The second one is the one that crosses under the belly.
  remoras: [{ u: .52, side: 1, to: .52, toSide: 1, way: 1, stay: 0 }, { u: .66, side: -1, to: .66, toSide: -1, way: 1, stay: 0 }],
});
// Puts him in the water: `first` time ahead of where the shark comes up from below, later beside its way.
export function drop(meeting, him, first = !meeting.company) {
  him.idle = 0;
  meeting.lost = 0;
  return newShark(him.x - (first ? .5 : 4.6 * meeting.side), him.z + (first ? 9 : 5) + SHARK.long / 2);
}
// The boat has taken him ahead again: a place beside its way, a little before the head.
export const putAhead = (meeting, shark, side = meeting.side) => ({ x: shark.x + side * (reach(.1) + needAt(.1) + 1.3), z: shark.z - SHARK.long / 2 - 1.5 });

// That the boat comes is said to whoever swims and falls behind; to one who only lets himself be brought it is said once.
export const tellsBoat = meeting => meeting.since || !meeting.carried;
/** The boat has let him down. Tells whether he is to hear how to go along: one who has not swum at all since the last time is told so, every other time. */
export function letDown(meeting) {
  meeting.carried = meeting.since ? 0 : meeting.carried + 1;
  meeting.since = false;
  return meeting.carried % 2 === 1;
}

const holdAt = (r, way = r.way) => { const t = way * way * (3 - 2 * way); return r.u + (r.to - r.u) * t; };
/** Where a sucker fish is now: { u, side, under: 0 on the flank, 1 passing below the belly, loose: how far it is off the skin }. */
export function remoraAt(r) {
  const cross = r.side !== r.toSide, half = r.way < .5;
  return { u: holdAt(r), side: cross ? half ? r.side : r.toSide : r.side, under: cross ? 1 - abs(r.way - .5) * 2 : 0, loose: Math.sin(Math.PI * min(1, r.way)) };
}
function send(r, to, side = r.side) { if (r.way < 1) return; Object.assign(r, { u: r.to, side: r.toSide, to, toSide: side, way: 0, stay: 0 }); }
function stepRemoras(meeting, at, dt) {
  const [one, two] = meeting.remoras, seen = id => meeting.seen.includes(id);
  for (const r of meeting.remoras) {
    r.way = min(1, r.way + dt / (r.side !== r.toSide ? 3.4 : 2.1));
    if (r.way >= 1) { r.u = r.to; r.side = r.toSide; r.stay += dt; }
  }
  // Someone beside it: it lets go and takes a new hold a little farther along, toward what he has not seen yet.
  for (const r of meeting.remoras) if (r.way >= 1 && r.stay > 1.6 && r.side === at.side && sees(at, r.u, .07)) send(r, seen("scar") ? r.u > .6 ? .5 : .66 : min(.76, r.u + .13));
  // He knows this side: the other one goes round under the belly, and back.
  if (two.way >= 1 && two.stay > 9 && !seen("other") && meeting.first && at.side === meeting.first && seen("spots")) send(two, .6, two.side === meeting.first ? -meeting.first : meeting.first);
  if (one.way >= 1 && one.stay > 26) send(one, one.u > .6 ? .5 : .64);
}

/** One step. `events`: "blocked" he is in its way, "bright" the band has lit up, "lost" he falls behind, "boat" it comes for him, "gone" it went away from him. */
export function stepMeeting(meeting, shark, him, dt) {
  const events = [], before = shark.mode, at = stepShark(shark, him, dt), cruising = shark.mode === "cruise";
  meeting.at = at;
  if (dt && !him.idle) meeting.swum = meeting.since = true;
  if (cruising) meeting.side = at.side;
  stepRemoras(meeting, at, dt);
  if (shark.blocked > .8 && shark.blocked - dt <= .8) events.push("blocked");
  // The band is lit while he is in it; coming near its edge again and again is one light only as long as it has not gone out.
  if (!meeting.bright && cruising && at.close > MEETING.lit) { meeting.bright = true; meeting.brightened++; events.push("bright"); }
  else if (meeting.bright && at.close < MEETING.dark) meeting.bright = false;
  if (cruising) {
    if (at.gap < at.need + 6 && at.u < 1.5) meeting.company += dt;
    // Left behind, or far off to the side: a rest, and the boat brings him ahead.
    const far = at.u > MEETING.lost || at.gap > MEETING.wide || at.u < -1.1;
    if (far) {
      if (!meeting.lost) events.push("lost");
      meeting.lost += dt;
      if (him.idle > MEETING.rest && meeting.lost > MEETING.rest || meeting.lost > MEETING.tired) { meeting.lost = 0; meeting.losses++; events.push("boat"); }
    } else if (at.u < 1.35 && at.u > -.9 && at.gap < MEETING.wide - 2) meeting.lost = 0;
  }
  if (before === "leave" && shark.mode === "gone") { meeting.left++; meeting.company += MEETING.parted; events.push("gone"); }
  return events;
}
// The push of the thumb as the swimmer takes it, now.
export const steer = (meeting, shark, intent) => pushBeside(intent, meeting.at ?? null, shark);
// The push of a swimmer who only goes along: `much` 1 keeps him level with it, less lets its body pass him slowly from the head to the tail.
export const along = (shark, much = 1) => ({ mode: "walk", x: 0, z: -1, speed: shark.pace / SWIM.speed * much });
