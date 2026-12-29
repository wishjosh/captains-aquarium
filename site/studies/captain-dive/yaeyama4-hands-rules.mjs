// The handwork of Yaeyama's fourth chapter, as rules only: no page, no drawing. Carrying, tapping and rubbing are the first
// chapter's (yaeyama-hands-rules.mjs). Nothing fails, nothing is timed, and nothing ends by itself.
import { clamp, mix, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid60";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid60";

// ---- Washing the hands ----
// `need` finger widths of rubbing; no hand gets through them faster than `fast` a second; a tap counts for `tap`.
export const WASH = Object.freeze({ need: 42, fast: 13, tap: 2.4, bank: 2.4 });
export const newWash = () => ({ way: 0, share: 0, bank: 0 });
export function washStep(wash, moved, taps, dt) {
  if (wash.share >= 1) return false;
  // The finger's news comes unevenly: a little of it is kept for the next frame.
  wash.bank = Math.min(WASH.bank, wash.bank + moved);
  const now = Math.min(wash.bank, WASH.fast * dt);
  wash.bank -= now;
  wash.way += now + taps * WASH.tap;
  wash.share = Math.min(1, wash.way / WASH.need);
  return wash.share >= 1;
}
// The face of the water as a small sheet of heights: what touches it sends rings out, and they are gone at the edges.
export const POND = Object.freeze({ n: 104, side: 7.8, run: .16, calm: .986, step: 1 / 60, most: 2 });
export const newPond = (n = POND.n) => ({ n, h: new Float32Array(n * n), old: new Float32Array(n * n), next: new Float32Array(n * n), left: 0 });
// Presses the water down by `much` about (u, v), shares of the sheet, within `reach` of it. What goes down there stands up
// around it, so that no water is made or lost; the sheet is moved, not thrown, so that nothing builds up under a busy hand.
export function touchPond(pond, u, v, much, reach = .03) {
  const { n, h, old } = pond, cx = u * n, cy = v * n, r = reach * n, wide = r * 2.6;
  for (let y = Math.max(1, Math.floor(cy - wide)); y < Math.min(n - 1, cy + wide); y++) for (let x = Math.max(1, Math.floor(cx - wide)); x < Math.min(n - 1, cx + wide); x++) {
    const far = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r), by = much * (1 - far) * Math.exp(-far), at = y * n + x;
    h[at] -= by;
    old[at] -= by;
  }
}
export function pondStep(pond, dt) {
  const { n } = pond;
  pond.left = Math.min(pond.left + dt, POND.step * 3);
  while (pond.left >= POND.step) {
    pond.left -= POND.step;
    const { h, old, next } = pond;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const at = y * n + x, around = h[at - 1] + h[at + 1] + h[at - n] + h[at + n] - 4 * h[at], side = Math.min(x, y, n - 1 - x, n - 1 - y);
      next[at] = clamp((2 * h[at] - old[at] + POND.run * around) * (side < 8 ? .9 + .0108 * side : POND.calm), -POND.most, POND.most);
    }
    pond.old = h;
    pond.h = next;
    pond.next = old;
  }
}

// ---- The rests: stacked, taken over the side, let down ----
// `follow`: how fast a rest goes after the finger. `slide`: how long it takes down the peg. `near`: from how far the peg draws it in.
export const STACK = Object.freeze({ count: 4, near: .5, follow: 19, slide: .3 });
// The bottom under the boat: what lives there ([from, to] along it), and the two places where nothing does.
export const BED = Object.freeze({ living: Object.freeze([Object.freeze([-9, -3.35]), Object.freeze([-.72, .74]), Object.freeze([3.5, 9])]), places: Object.freeze([-2.03, 2.12]), half: 1.08 });
// Is there living coral under a frame let down at `x`?
export const onCoral = x => BED.living.some(([from, to]) => x + BED.half > from && x - BED.half < to);
// The empty place a frame at `x` belongs to, or -1: a hand need not be exact.
export const PICK = Object.freeze({ most: 2.5, follow: 4.6, near: .78, help: .62 });
export function placeAt(x, near = PICK.near) {
  let best = -1, far = near;
  BED.places.forEach((p, i) => { const d = Math.abs(p - x); if (d < far) { far = d; best = i; } });
  return best;
}
export const newPick = (x = 0) => ({ x, goal: x, v: 0, tilt: 0, turn: 0, place: -1, help: newPullHelp(), tries: 0 });
// `hand`: { held, let, by: how far the finger drew it in this frame, moved, taps, to: the place along the bottom that was tapped or null }.
// Returns "place" when it was let go over an empty place, "coral" when over something alive, or null.
export function pickStep(p, hand, dt) {
  if (p.place >= 0) p.goal = BED.places[p.place];
  else {
    p.goal = clamp(p.goal + (hand.held ? hand.by : 0), -PICK.most, PICK.most);
    if (hand.taps && hand.to != null) p.goal = clamp(hand.to, -PICK.most, PICK.most);
    // Hands that only tap or rub about bring it on, a step at a time.
    if (helpPull(p.help, dt, hand.held ? 0 : hand.moved, hand.taps, true)) { const to = BED.places.reduce((a, b) => Math.abs(b - p.goal) < Math.abs(a - p.goal) ? b : a); p.goal += (to - p.goal) * PICK.help; }
  }
  sail(p, dt);
  if (p.place >= 0 || !(hand.let || hand.taps)) return null;
  const at = placeAt(p.goal);
  if (at >= 0) { p.place = at; return "place"; }
  if (hand.taps && Math.abs(p.goal - p.x) > .3) return null;
  p.tries++;
  return "coral";
}
// The boat goes after the hand like a boat, and what hangs from it swings behind.
export function sail(p, dt) {
  const was = p.v, want = clamp((p.goal - p.x) * PICK.follow, -5, 5);
  p.v += (want - p.v) * toward(6, dt);
  p.x += p.v * dt;
  const push = clamp((p.v - was) / Math.max(dt, .004), -14, 14);
  p.turn += (-p.tilt * 13 - p.turn * 2.1 - push * .3) * dt;
  p.tilt = clamp(p.tilt + p.turn * dt, -.42, .42);
}
// Letting it down: only while the hand presses. Near the bottom it goes slower; let go there and it sits down softly.
// Held down to the very bottom it touches once and is drawn up a little, and after that it stays.
export const LOWER = Object.freeze({ time: 4.6, zone: .82, slow: .5, tap: .075, up: .13, rise: .95 });
export const newLower = () => ({ share: 0, pace: 0, bumps: 0, rise: 0, done: false });
export function lowerStep(l, hand, dt) {
  if (l.done) return null;
  if (l.rise > 0) {
    l.rise = Math.max(0, l.rise - dt);
    l.share = 1 - LOWER.up * smooth(1 - l.rise / LOWER.rise);
    return null;
  }
  const low = l.share >= LOWER.zone;
  l.pace += ((hand.held ? (low ? LOWER.slow : 1) / LOWER.time : 0) - l.pace) * toward(hand.held ? 5 : 12, dt);
  l.share = Math.min(1, l.share + l.pace * dt + hand.taps * LOWER.tap);
  if (l.share >= 1) {
    if (l.bumps || !hand.held) { l.done = true; return "down"; }
    l.bumps++;
    l.pace = 0;
    l.rise = LOWER.rise;
    return "bump";
  }
  if (l.share >= LOWER.zone && !hand.held && (hand.let || hand.taps)) { l.done = true; return "soft"; }
  return null;
}

// ---- The rest turned over: by drawing it across, and once past the middle it goes on by itself ----
// `long`: so far a finger draws it for the whole turn, in half widths of the rest.
export const TURN = Object.freeze({ long: 1.5, keep: .3, tap: .3, on: 2.1, back: 1.6 });
export const newTurn = () => ({ share: 0, way: null, gone: { x: 0, y: 0 }, wait: 0, go: false, done: false });
// `hand`: { held, let, dx, dy: what the finger drew in this frame, taps, moved }. The way it turns is the way it is first drawn.
export function turnStep(t, hand, dt) {
  if (t.done) return false;
  if (!t.go) {
    if (hand.held) {
      t.gone.x += hand.dx;
      t.gone.y += hand.dy;
      if (!t.way && Math.hypot(t.gone.x, t.gone.y) > .08) t.way = Math.abs(t.gone.x) >= Math.abs(t.gone.y) ? { x: Math.sign(t.gone.x), y: 0 } : { x: 0, y: Math.sign(t.gone.y) };
      // Drawn or rubbed to and fro, what has been turned stays turned.
      if (t.way) t.share += Math.max(0, (hand.dx * t.way.x + hand.dy * t.way.y) / TURN.long, .3 * Math.hypot(hand.dx, hand.dy) / TURN.long);
    }
    if (hand.taps) { t.way ??= { x: 1, y: 0 }; t.share += hand.taps * TURN.tap; t.wait = .9; }
    t.wait = Math.max(0, t.wait - dt);
    if (hand.let && t.share > TURN.keep || t.share > .55) t.go = true;
    else if (!hand.held && !t.wait) { t.share = Math.max(0, t.share - TURN.back * dt); if (!t.share) { t.way = null; t.gone.x = t.gone.y = 0; } }
  }
  if (t.go) t.share += TURN.on * dt * (.55 + .9 * Math.sin(Math.PI * clamp(t.share, .1, .9)));
  t.share = clamp(t.share, 0, 1);
  if (t.share < 1) return false;
  return t.done = true;
}

// ---- The magnifying glass ----
// `size`: its half width on the rest, where 2 is the rest's own. `low`, `high`: how many times larger it shows things, wandering and held over a young coral.
// `near`: from how far a young coral draws the glass to it. `stay`: so long over it, going no faster than `calm`, and it is counted.
export const GLASS = Object.freeze({ size: .8, low: 2.7, high: 6, near: .4, stay: .85, calm: 1.5, follow: 15, quiet: 6, ease: 5, draw: .78, help: .45, edge: 2.02 });
// Where the young corals sit: down in the grooves of the rest, far from one another.
export const YOUNG = Object.freeze([{ groove: 6, out: 1.42, heads: 1 }, { groove: 1, out: 1.2, heads: 4 }, { groove: 3, out: 1.5, heads: 6 }, { groove: 4, out: 1.3, heads: 1 }, { groove: 0, out: 1.55, heads: 5 }]
  .map(y => Object.freeze({ ...y, x: Math.cos(y.groove * Math.PI / 4 + Math.PI / 8) * y.out, z: Math.sin(y.groove * Math.PI / 4 + Math.PI / 8) * y.out })));
export const newSearch = (count = 3, at = { x: 0, z: 0 }) => ({ x: at.x, z: at.z, raw: { ...at }, off: { x: 0, z: 0 }, young: YOUNG.slice(0, clamp(count, 1, YOUNG.length)), found: [], on: -1, stay: 0, pace: 0, quiet: 0, by: GLASS.low, help: newPullHelp() });
export const nextYoung = s => { let best = -1, far = Infinity; s.young.forEach((y, i) => { const d = Math.hypot(y.x - s.raw.x, y.z - s.raw.z); if (!s.found.includes(i) && d < far) { far = d; best = i; } }); return best; };
export function searchTake(s, p) { s.raw.x = s.x; s.raw.z = s.z; s.off.x = s.x - p.x; s.off.z = s.z - p.z; }
export function searchTo(s, p) {
  s.raw.x = p.x + s.off.x;
  s.raw.z = p.z + s.off.z;
  const far = Math.hypot(s.raw.x, s.raw.z);
  // The glass keeps to the rest; the finger may go further, and the glass goes along the edge with it.
  if (far > GLASS.edge) { s.raw.x *= GLASS.edge / far; s.raw.z *= GLASS.edge / far; }
}
// `hand`: { held, let, moved, taps, to: the place that was tapped or null }. Returns the young coral that has just been counted, or -1.
export function searchStep(s, hand, dt) {
  if (hand.taps && hand.to && !hand.held) { s.off.x = s.off.z = 0; searchTo(s, hand.to); }
  // The longer nothing is found, the wider a young coral draws the glass and the less still the hand has to be.
  const ease = smooth((s.quiet - GLASS.quiet) / GLASS.ease), near = GLASS.near * (1 + 1.3 * ease), calm = GLASS.calm * (1 + 9 * ease), stay = GLASS.stay * (1 - .55 * ease);
  const open = nextYoung(s), aim = open >= 0 ? s.young[open] : null, d = aim ? Math.hypot(aim.x - s.raw.x, aim.z - s.raw.z) : 9;
  const pull = aim ? GLASS.draw * smooth((1 - d / near) * 1.5) : 0, k = toward(GLASS.follow, dt);
  const x = s.x + (mix(s.raw.x, aim?.x ?? 0, pull) - s.x) * k, z = s.z + (mix(s.raw.z, aim?.z ?? 0, pull) - s.z) * k;
  s.pace = mix(s.pace, Math.hypot(x - s.x, z - s.z) / Math.max(dt, .004), toward(12, dt));
  s.x = x;
  s.z = z;
  s.quiet += dt;
  // The glass left lying near one comes to rest on it.
  if (!hand.held && pull > .2) { s.raw.x = mix(s.raw.x, aim.x, toward(4, dt)); s.raw.z = mix(s.raw.z, aim.z, toward(4, dt)); }
  // A hand that only taps or rubs about is brought nearer to the next one, a step at a time.
  if (aim && pull < .1 && helpPull(s.help, dt, s.quiet > GLASS.quiet || !hand.held ? hand.moved : 0, hand.taps, true)) {
    const dx = (aim.x - s.raw.x) * GLASS.help, dz = (aim.z - s.raw.z) * GLASS.help;
    s.raw.x += dx; s.raw.z += dz; s.off.x += dx; s.off.z += dz;
  }
  const over = aim && Math.hypot(aim.x - s.x, aim.z - s.z) < near * .55;
  s.on = over ? open : -1;
  s.stay = over && s.pace < calm ? s.stay + dt : Math.max(0, s.stay - 1.5 * (1 - .95 * ease) * dt);
  const last = s.found.length ? s.young[s.found.at(-1)] : null, lingers = last && Math.hypot(last.x - s.x, last.z - s.z) < GLASS.near * .6;
  s.by = mix(s.by, over ? mix(GLASS.low, GLASS.high, smooth(s.stay / stay * .8 + .2)) : lingers ? GLASS.high : GLASS.low, toward(over || lingers ? 5 : 7, dt));
  if (!over || s.stay < stay) return -1;
  s.found.push(open);
  // A hand that has needed long for this one is helped sooner with the next.
  s.quiet = s.quiet > GLASS.quiet + 2 ? GLASS.quiet * .8 : 0;
  s.stay = 0;
  s.on = -1;
  return open;
}
