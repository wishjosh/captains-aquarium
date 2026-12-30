// The search for the skeleton pandas and the picture of them, as rules only: no page, no drawing. The glass is drawn along the rock; held still
// it comes into focus; brought up in haste it makes them draw in, and they come out again when it waits. Nothing fails, nothing is
// timed, nothing ends by itself, and a hand that only taps or rubs about gets there too.
import { clamp, mix, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid62";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid62";

// Where they stand, one, two and four of them; `wide`: half the width of what stands there. Far from one another, and inside both an upright and a lying screen.
export const PLACES = Object.freeze({ 1: Object.freeze({ x: -.94, y: .98, wide: .09 }), 2: Object.freeze({ x: 1.12, y: .1, wide: .17 }), 4: Object.freeze({ x: -.46, y: -1.26, wide: .28 }), 3: Object.freeze({ x: 1, y: -1.3, wide: .22 }) });
// Their height in the scene, where the whole search is some 4 across.
export const TALL = .22;
// `peek`: from the first of them, where the glass lies before it is touched: that one shows at its edge, clear, and is not counted before a hand has moved it.
// `size`: half the glass. `low`: how much larger it shows things. `near`: from how far one draws the glass. `calm`: below this speed it comes into
// focus, in `clear` seconds. `rush`: above this speed they start back, for `shy` seconds, `most` times at the most. `quiet`: so long and the halo helps; `hand`: so long and the finger shows the way.
export const GLASS = Object.freeze({ peek: Object.freeze({ x: .2, y: -.21 }), size: .98, low: 2.6, near: .38, draw: .8, follow: 15, calm: .9, clear: .95, rush: 2.7, shy: 1.05, most: 2, quiet: 7, hand: 8, ease: 5, help: .45, edge: Object.freeze({ x: 1.72, y: 1.78 }) });
export function newHunt(colonies = [1, 2, 4], at = null) {
  const spots = colonies.map(n => ({ count: n, ...(PLACES[n] ?? PLACES[1]), scared: 0, shy: 0 })), from = at ?? { x: spots[0].x + GLASS.peek.x, y: spots[0].y + TALL / 2 + GLASS.peek.y };
  return { x: from.x, y: from.y, raw: { ...from }, off: { x: 0, y: 0 }, spots, found: [], touched: false, on: -1, pace: 0, focus: 1, quiet: 0, help: newPullHelp() };
}
export const nextSpot = h => { let best = -1, far = Infinity; h.spots.forEach((s, i) => { const d = Math.hypot(s.x - h.raw.x, s.y + TALL / 2 - h.raw.y); if (!h.found.includes(i) && d < far) { far = d; best = i; } }); return best; };
export const seen = h => h.found.reduce((n, i) => n + h.spots[i].count, 0);
export function huntTake(h, p) { h.raw.x = h.x; h.raw.y = h.y; h.off.x = h.x - p.x; h.off.y = h.y - p.y; }
export function huntTo(h, p) { h.raw.x = clamp(p.x + h.off.x, -GLASS.edge.x, GLASS.edge.x); h.raw.y = clamp(p.y + h.off.y, -GLASS.edge.y, GLASS.edge.y); }
// `hand`: { held, moved, taps, to: the place that was tapped or null }, `open`: how far the ones under the glass have come out.
// Returns what happened: { found: which or -1, scared: true when they have just drawn in }.
export function huntStep(h, hand, dt, open = 1) {
  h.touched ||= hand.held || hand.taps > 0;
  if (!h.touched) { h.quiet += dt; return { found: -1, scared: false }; }
  if (hand.taps && hand.to && !hand.held) { h.off.x = h.off.y = 0; huntTo(h, hand.to); }
  // The longer nothing is found, the wider they draw the glass and the less still the hand has to be.
  const ease = smooth((h.quiet - GLASS.quiet) / GLASS.ease), near = GLASS.near * (1 + 1.1 * ease), calm = GLASS.calm * (1 + 7 * ease), next = nextSpot(h), aim = next >= 0 ? h.spots[next] : null;
  const ax = aim?.x ?? 0, ay = (aim?.y ?? 0) + TALL * .5, d = aim ? Math.hypot(ax - h.raw.x, ay - h.raw.y) : 9, pull = aim ? GLASS.draw * smooth((1 - d / near) * 1.5) : 0, k = toward(GLASS.follow, dt);
  const x = h.x + (mix(h.raw.x, ax, pull) - h.x) * k, y = h.y + (mix(h.raw.y, ay, pull) - h.y) * k;
  h.pace = mix(h.pace, Math.hypot(x - h.x, y - h.y) / Math.max(dt, .004), toward(12, dt));
  h.x = x;
  h.y = y;
  h.quiet += dt;
  // The glass left lying near one comes to rest on it.
  if (!hand.held && pull > .2) { h.raw.x = mix(h.raw.x, ax, toward(4, dt)); h.raw.y = mix(h.raw.y, ay, toward(4, dt)); }
  if (aim && pull < .1 && helpPull(h.help, dt, h.quiet > GLASS.quiet || !hand.held ? hand.moved : 0, hand.taps, true)) { const dx = (ax - h.raw.x) * GLASS.help, dy = (ay - h.raw.y) * GLASS.help; h.raw.x += dx; h.raw.y += dy; h.off.x += dx; h.off.y += dy; }
  const over = aim && Math.hypot(ax - h.x, ay - h.y) < near * .6, was = h.on;
  h.on = over ? next : -1;
  let scared = false;
  if (over) {
    // Brought up in haste: they draw in. Never more than a few times, and never once the search has grown long.
    if (h.pace > GLASS.rush && aim.shy <= 0 && aim.scared < GLASS.most && ease < .5 && was !== next) { aim.shy = GLASS.shy; aim.scared++; scared = true; }
  }
  for (const s of h.spots) if (s.shy > 0) s.shy -= dt * (h.pace < calm * 2 || h.spots[h.on] !== s ? 1 : .35);
  const still = h.pace < calm && !(over && aim.shy > 0);
  h.focus = clamp(h.focus + (still ? dt / GLASS.clear : -2.4 * (1 - .9 * ease) * dt), 0, 1);
  if (!over || aim.shy > 0 || h.focus < 1 || open < .86) return { found: -1, scared };
  h.found.push(next);
  h.quiet = h.quiet > GLASS.quiet + 2 ? GLASS.quiet * .8 : 0;
  h.on = -1;
  h.focus = 0;
  return { found: next, scared };
}

// ---- The picture: the finger turns the ring of the camera until the four of them are sharp, and lets go ----
// `at`: where the ring makes them sharp. `near`: so close it counts as sharp. `long`: so many finger widths for the whole ring. `stay`: held sharp so long, the picture is taken too.
export const RING = Object.freeze({ start: .1, at: .6, near: .055, reach: .4, long: 8.5, draw: .11, stay: 1.5, help: .5 });
export const newRing = () => ({ turn: RING.start, raw: RING.start, age: 0, sharp: false, stay: 0, help: newPullHelp(), done: false });
export const blurOf = r => { const off = Math.abs(r.turn - RING.at) - RING.near * .5; return clamp(off / RING.reach, 0, 1) ** .8; };
// `hand`: { held, let, by: finger widths drawn along the ring in this frame, moved, taps }. True when the picture is taken.
export function ringStep(r, hand, dt) {
  if (r.done) return false;
  // The longer it takes, the finer the ring answers the hand, and the wider the right place draws it in.
  r.age += dt;
  const ease = smooth((r.age - 8) / 6);
  if (hand.held) r.raw = clamp(r.raw + hand.by * (1 - .6 * ease) / RING.long, 0, 1);
  if (helpPull(r.help, dt, hand.moved * .5, hand.taps * 2.2, Math.abs(r.raw - RING.at) > RING.near)) r.raw += (RING.at - r.raw) * RING.help;
  // A hand that has been at it for long is led there, whatever it does; one that only lies on the glass is not.
  if (hand.moved > 0 || hand.taps) r.raw += (RING.at - r.raw) * ease * Math.min(1, 1.2 * dt);
  // Close to the right place the ring is drawn into it.
  const off = r.raw - RING.at, pull = .75 * smooth(1 - Math.abs(off) / (RING.draw * (1 + ease)));
  r.turn = mix(r.turn, r.raw - off * pull, toward(16, dt));
  r.sharp = Math.abs(r.turn - RING.at) < RING.near;
  r.stay = r.sharp ? r.stay + dt : 0;
  if (!r.sharp || r.stay < .16 || !(hand.let || hand.taps || r.stay > RING.stay || !hand.held && r.stay > .4)) return false;
  return r.done = true;
}
