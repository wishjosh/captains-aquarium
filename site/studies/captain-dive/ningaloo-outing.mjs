// The first meeting with the whale shark: what there is to see and from where, what is waking now, and when it goes on its way. No page and no drawing.
// The animal is in ningaloo-shark.mjs, being beside it in ningaloo-meeting.mjs.
import { SHARK, PLACES, LOOK, sees, startOnward } from "./ningaloo-shark.mjs?v=kid76";
import { newMeeting, stepMeeting, remoraAt } from "./ningaloo-meeting.mjs?v=kid76";
export { drop, putAhead, remoraAt, steer, MEETING } from "./ningaloo-meeting.mjs?v=kid76";

const { max, min } = Math;
// `other`: the spots of the side seen second.
export const SIGHTS = Object.freeze(["eye", "gill", "spots", "remora", "scar", "fish", "other"]);
// When it goes on its way, in seconds beside it: after `long` in any case; from `least` on when all is seen and `after` has gone by, or when for `dry` nothing new has been seen and he has
// had `hear` to go where the last question led; and once for `most` nothing new was seen, even before that. `ask`: so long without anything new, and he is asked about a side he has not seen; `next`: until the second question.
export const OUTING = Object.freeze({ long: 140, least: 92, after: 14, ask: 22, next: 17, dry: 36, hear: 13, most: 56 });
// The questions, and what is still to be seen where each of them leads. `from`, `to`: whoever is there already is not asked about it.
const ASKS = Object.freeze({ tail: { ids: ["scar", "remora"], from: .7, to: 9 }, other: { ids: ["other"] }, head: { ids: ["eye", "gill", "fish"], from: -9, to: .24 } });
/** Which side he has not seen yet and has not been asked about: "tail", "other", "head" or null. */
export function askFor({ seen, ripe, asked, first, at }) {
  const open = id => !seen.includes(id) && !ripe.includes(id) && (id !== "other" || !!first);
  return Object.keys(ASKS).filter(key => { const { ids, from = 9, to = 9 } = ASKS[key]; return !asked.includes(key) && ids.some(open) && !(at.u > from && at.u < to); })
    .sort((a, b) => ASKS[b].ids.filter(open).length / ASKS[b].ids.length - ASKS[a].ids.filter(open).length / ASKS[a].ids.length)[0] ?? null;
}
// The boat that comes again and again for the same child lets him down on the side whose spots he has not seen.
export const boatSide = outing => outing.first && !outing.seen.includes("other") && outing.losses > 1 ? -outing.first : outing.side;

export const newOuting = () => ({ ...newMeeting(), ripe: [], shown: {}, wake: Object.fromEntries(SIGHTS.map(id => [id, 0])), pause: 0, sinceNew: 0, sinceAsk: 0, asks: 0, asked: [], done: false });

// One step of everything. Returns what has just happened: "seen:<id>", what stepMeeting tells, "ask:<side>" (long nothing new), "onward" (it goes on its way), "over".
export function stepOuting(outing, shark, him, dt) {
  const before = shark.mode, events = stepMeeting(outing, shark, him, dt), { at } = outing, cruising = shark.mode === "cruise";
  outing.pause = max(0, outing.pause - dt);
  // What is near wakes over a moment, and falls asleep again when he goes.
  for (const id of SIGHTS) {
    const place = PLACES[id === "other" ? "spots" : id];
    let near = (cruising || shark.mode === "come" && shark.y > SHARK.deep - .6) && sees(at, place.u, place.reach);
    if (id === "remora") near = cruising && outing.remoras.some(r => { const now = remoraAt(r); return now.side === at.side && now.under < .4 && sees(at, now.u, place.reach); });
    if (id === "spots") near &&= !outing.first || at.side === outing.first;
    if (id === "other") near &&= !!outing.first && at.side !== outing.first;
    if (id === "fish" && !near) near = cruising && sees(at, .04, .07) && outing.seen.includes("eye"); // they come to look at him, once he knows the eye
    // What waits to be told, or has just been told, stays awake for that while.
    outing.shown[id] = max(0, (outing.shown[id] ?? 0) - dt);
    outing.wake[id] = max(0, min(1, outing.wake[id] + dt * (near || outing.shown[id] || outing.ripe.includes(id) ? 1 / LOOK.wake : -1 / LOOK.fades)));
    if (outing.wake[id] >= 1 && near && !outing.seen.includes(id) && !outing.ripe.includes(id) && !(id === "other" && outing.ripe.includes("spots"))) {
      outing.ripe.push(id);
      if (id === "spots") outing.first = at.side;
    }
  }
  // Seen in passing, two things are still told one after the other.
  if (outing.ripe.length && !outing.pause) {
    const ripe = outing.ripe.shift();
    outing.seen.push(ripe);
    outing.pause = LOOK.rest;
    outing.shown[ripe] = LOOK.rest + .6;
    outing.sinceNew = outing.asks = 0;
    events.push("seen:" + ripe);
  }
  if (cruising) {
    outing.sinceNew += dt;
    outing.sinceAsk += dt;
    const { sinceNew, sinceAsk, asks, company } = outing, all = outing.seen.length === SIGHTS.length;
    const ask = !all && asks < 2 && sinceNew > OUTING.ask && (!asks || sinceAsk > OUTING.next) && askFor(outing);
    if (ask) { outing.asked.push(ask); outing.asks++; outing.sinceAsk = 0; events.push("ask:" + ask); }
    else if (company > OUTING.long || !outing.ripe.length && (sinceNew > OUTING.most || company > OUTING.least && (all ? sinceNew > OUTING.after : sinceNew > OUTING.dry && sinceAsk > OUTING.hear))) { startOnward(shark); events.push("onward"); }
  }
  if (before === "onward" && shark.mode === "gone") { outing.done = true; events.push("over"); }
  return events;
}
