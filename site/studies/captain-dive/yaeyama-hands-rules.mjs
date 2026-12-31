// The four pieces of handwork of Yaeyama's first chapter, as rules only: no page, no drawing.
// A thing is carried by the finger, let go it slips back only a little, near its place the screen
// draws it in. Nothing fails, nothing is timed, and nothing ends by itself.
// A hand that only taps, or only rubs about, gets there too, a step at a time (far-pull-rules.mjs).
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid70";

export const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const toward = (rate, dt) => 1 - Math.exp(-rate * dt);
export const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };

// ---- Carrying ----
// `near`: from how far the place draws the thing in. `back`: the share of the way it slips back when let go
// elsewhere. `stay`: so long inside the inner part and it is there. `wander`: after so many seconds
// in the hand without arriving, any movement of the hand helps. `tap`: how much a tap on it counts.
export const CARRY = Object.freeze({ back: .12, stay: .22, inner: .6, draw: .6, wander: 6, step: .36, tap: 1.8 });
export const newCarry = (at, goal, near) => ({
  x: at.x, y: at.y ?? 0, from: { x: at.x, y: at.y ?? 0 }, goal: { x: goal.x, y: goal.y ?? 0 }, near,
  raw: { x: at.x, y: at.y ?? 0 }, rest: { x: at.x, y: at.y ?? 0 }, off: { x: 0, y: 0 }, inside: 0, age: 0, help: newPullHelp(), done: false, slips: 0,
});
const away = (c, p = c.raw) => Math.hypot(p.x - c.goal.x, p.y - c.goal.y);
// How close to its place it is: 0 outside `near`, 1 on it.
export const closeness = c => c.done ? 1 : clamp(1 - Math.hypot(c.x - c.goal.x, c.y - c.goal.y) / c.near, 0, 1);
// The finger takes hold of it at `p`: from then on it keeps its place under the finger.
export function carryTake(c, p) {
  c.raw.x = c.x;
  c.raw.y = c.y;
  c.off.x = c.x - p.x;
  c.off.y = c.y - (p.y ?? 0);
}
// Where the finger has it now. Called as the finger moves, so that the thing never waits for a frame.
export function carryTo(c, p) {
  if (c.done) return;
  c.raw.x = p.x + c.off.x;
  c.raw.y = (p.y ?? 0) + c.off.y;
  const pull = CARRY.draw * smooth(1 - away(c) / c.near);
  c.x = mix(c.raw.x, c.goal.x, pull);
  c.y = mix(c.raw.y, c.goal.y, pull);
}
// `hand`: { held, let: it was let go in this frame, moved: in finger widths, taps }. True when it has arrived.
export function carryStep(c, hand, dt) {
  if (c.done) {
    const k = toward(14, dt);
    c.x += (c.goal.x - c.x) * k;
    c.y += (c.goal.y - c.y) * k;
    return false;
  }
  c.age += dt;
  let there = false;
  if (hand.held) {
    c.inside = away(c) <= c.near * CARRY.inner ? c.inside + dt : 0;
    there = c.inside >= CARRY.stay;
  } else {
    if (hand.let) {
      if (away(c) <= c.near) there = true;
      // A tap is no letting go: what taps have won is kept.
      else if (!hand.taps) {
        c.slips++;
        c.rest.x = mix(c.x, c.from.x, CARRY.back);
        c.rest.y = mix(c.y, c.from.y, CARRY.back);
      }
    }
    const k = toward(11, dt);
    c.x += (c.rest.x - c.x) * k;
    c.y += (c.rest.y - c.y) * k;
  }
  const wandering = !hand.held || c.age > CARRY.wander ? hand.moved : 0;
  if (!there && helpPull(c.help, dt, wandering, hand.taps * CARRY.tap, true)) {
    const at = hand.held ? c.raw : c.rest;
    const dx = (c.goal.x - at.x) * CARRY.step, dy = (c.goal.y - at.y) * CARRY.step;
    at.x += dx;
    at.y += dy;
    if (hand.held) { c.off.x += dx; c.off.y += dy; }
    there = away(c, at) <= c.near;
  }
  if (there) c.done = true;
  return there;
}

// ---- Measuring ----
export const RULER = Object.freeze({ length: 30, near: 2, gentle: 1.1, move: 1.25, pause: 2.1 });
// Its size of the day in whole centimetres, the same all day and another the next: the goatfish 10 to 20, the porcupinefish 15 to 25.
export function sizeOfDay(species, date = new Date()) {
  const day = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  return (species === "porcupine" ? 15 : 10) + Math.floor(seed(day * 3.7 + (species === "porcupine" ? 41 : 7)) * 11);
}
// The fish glides a little and rests, over and over. Centimetres from its middle place.
export function sway(time, gentle = RULER.gentle) {
  const turn = RULER.move + RULER.pause, n = Math.floor(time / turn), t = time - n * turn;
  const at = i => i < 1 ? { x: 0, y: 0 } : { x: (i % 2 ? 1 : -1) * gentle * (.55 + .45 * seed(i * 2.1)), y: (seed(i * 3.3) - .5) * .9 * gentle };
  const a = at(n), b = at(n + 1), u = smooth(t / RULER.move);
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), moving: t < RULER.move ? Math.sin(Math.PI * t / RULER.move) : 0 };
}

// ---- The colour card: six steps from deep to white, slid along under the coral ----
export const CARD = Object.freeze({ cells: 6, close: .42, slow: 2.6, stay: .45 });
export const newCard = (truth, start = truth <= 2 ? 4 : 1) => ({
  truth: clamp(Math.round(truth) || 0, 0, CARD.cells - 1), raw: start, at: start, same: 0, age: 0, help: newPullHelp(), done: false, tries: 0,
});
export const cardCell = card => clamp(Math.round(card.raw), 0, CARD.cells - 1);
// `by`: how many cells the finger moved the glass. It holds a little at the middle of each cell.
export function cardMove(card, by) {
  if (card.done) return;
  card.raw = clamp(card.raw + by, -.45, CARD.cells - .55);
  const cell = Math.round(card.raw), off = card.raw - cell;
  card.at = cell + Math.sign(off) * (Math.abs(off) * 2) ** 1.7 / 2;
}
// `hand`: { held, let, pace: cells a second, moved, taps, cell: the cell that was tapped or null }.
// Returns "same" once the right cell has lain there quietly, "dark" or "pale" when it was let go beside the
// coral on another cell and the right one lies that way, or null.
export function cardStep(card, hand, dt) {
  if (card.done) { card.at += (card.truth - card.at) * toward(14, dt); return null; }
  card.age += dt;
  // A tap on another cell goes there; taps on the glass itself help it along.
  const same = hand.cell == null || hand.cell === cardCell(card);
  if (!same) card.raw = hand.cell;
  if (!hand.held) {
    card.raw = cardCell(card);
    card.at += (card.raw - card.at) * toward(13, dt);
  }
  if (helpPull(card.help, dt, !hand.held || card.age > CARRY.wander ? hand.moved : 0, same ? hand.taps * CARRY.tap : 0, true)) {
    card.raw = cardCell(card) + Math.sign(card.truth - cardCell(card));
    if (hand.held) card.at = card.raw;
    if (card.raw === card.truth && card.age > CARRY.wander) card.same = CARD.stay;
  }
  const lies = Math.abs(card.raw - card.truth) <= CARD.close && (!hand.held || hand.pace <= CARD.slow);
  card.same = lies ? card.same + dt : Math.max(0, card.same - 2 * dt);
  if (card.same >= CARD.stay) { card.done = true; card.raw = card.truth; return "same"; }
  if (hand.let && cardCell(card) !== card.truth) { card.tries++; return card.truth < cardCell(card) ? "dark" : "pale"; }
  return null;
}

// ---- Planting ----
// What each of the three plants asks for: clods to rub off, pats, and seconds of water. The first is the slowest.
export const PLANTS = Object.freeze([{ rows: 2, pats: 4, water: 1.3 }, { rows: 1, pats: 3, water: .9 }, { rows: 1, pats: 2, water: .7 }]);
// A press on the earth pats it down once; a thumb kept there pats again, and rubbing presses it too.
export const PAT = Object.freeze({ again: .5, rub: .32 });
export const newPat = need => ({ need, done: 0, hold: 0 });
export function patStep(pat, hand, dt) {
  const before = Math.floor(pat.done + 1e-9);
  if (pat.done >= pat.need) return false;
  if (hand.pressed) { pat.done = Math.floor(pat.done + 1e-9) + 1; pat.hold = 0; }
  else if (hand.held) pat.done += dt / PAT.again * .5 + Math.min(hand.moved, .4) * PAT.rub;
  pat.done = Math.min(pat.need, pat.done);
  return Math.floor(pat.done + 1e-9) > before;
}
// Water runs while the can is over the plant.
export const newPour = need => ({ need, given: 0 });
export function pourStep(pour, close, dt) {
  if (pour.given >= pour.need) return false;
  pour.given = Math.min(pour.need, pour.given + dt * smooth(close * 2.2));
  return pour.given >= pour.need;
}
// The end of the planting: the other plants, the rain, and the red water that the row thins.
export const RAIN = Object.freeze({ others: 1.3, rain: .9, reach: 2.2, said: 3.4, end: 4.9, skip: .7 });
export function rainAt(age) {
  const run = smooth((age - RAIN.rain - .3) / (RAIN.end - RAIN.rain - 1.1));
  return { others: clamp(age / RAIN.others, 0, 1), rain: smooth((age - RAIN.rain) / .4) * (1 - smooth((age - RAIN.end + .8) / .7)), run };
}

// ---- The net's corners ----
export const PIN = Object.freeze({ hold: .6, tap: .34, back: .06 });
export const newPins = () => [0, 0, 0, 0];
// `at`: the corner under the thumb, or -1. Returns the corner that has just gone in, or -1.
export function pinStep(pins, at, hand, dt) {
  for (let i = 0; i < pins.length; i++) if (i !== at && pins[i] < 1) pins[i] = Math.max(0, pins[i] - PIN.back * dt);
  if (at < 0 || pins[at] >= 1) return -1;
  pins[at] = Math.min(1, pins[at] + (hand.held ? dt / PIN.hold : 0) + hand.taps * PIN.tap);
  return pins[at] >= 1 - 1e-9 ? (pins[at] = 1, at) : -1;
}
