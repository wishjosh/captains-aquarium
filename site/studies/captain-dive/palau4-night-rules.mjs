// The night at the outer reef: three corners of the reef that were photographed at noon, who was there by day, and who comes out there after
// dark. The day fish slip into the gaps of the corals and the big-eyed red ones come out of theirs. A great ring on the water sends them
// back in; when it is quiet they come out again. No page, no drawing.
import { strengthAt, passes } from "./palau-ripple-rules.mjs?v=kid74";
import { LANDMARKS, OUT, WAY, ease, flat, spot } from "./palau2-land.mjs?v=kid74";

export const NIGHT = Object.freeze({
  dusk: 6.5,        // how long the light takes to go
  near: 4.6,        // how close he must be for the fish to be seen by his lamp
  wary: .42,        // a ring this strong sends them in
  hide: 2.6,        // how long they stay there once the water is quiet
  calm: .3,
  size: .88,
});
// `day`: who was there at noon. `many`: how many come at night.
const WHO = { tiers: { day: "butterfly", many: 2 }, row: { day: "idol", many: 3 }, violet: { day: "wrasse", many: 4 } };
export const PLACES = Object.freeze(LANDMARKS.map(l => Object.freeze({ id: l.id, s: l.s, out: l.out, ...WHO[l.id], ...spot(l.s, l.out), y: flat(l.s, l.out) })));
// Along the edge by `ds`, outward by `dout` from the middle of a place.
const off = (p, ds, dout) => ({ x: p.x + WAY.x * ds + OUT.x * dout, z: p.z + WAY.z * ds + OUT.z * dout });
export function newNight() {
  return { time: 0, fish: PLACES.flatMap((p, k) => Array.from({ length: p.many }, (_, i) => {
    const side = i - (p.many - 1) / 2, gap = off(p, side * .5, .35), stand = off(p, side * 1.05 + .2, 1.75 + .5 * (i % 2)), away = side >= 0 ? 1 : -1;
    return { place: p.id, k, i, gap: { ...gap, y: p.y + .1 }, stand: { ...stand, y: p.y + .72 + .28 * (i % 2) }, turn: Math.atan2(WAY.x * away + .5 * OUT.x, WAY.z * away + .5 * OUT.z), out: 0, hide: .6 * i, x: gap.x, y: p.y, z: gap.z, heading: 0, size: NIGHT.size * (1 - .07 * i) };
  })) };
}
export const darkAt = t => ease(.8, NIGHT.dusk, t);
export const warmAt = t => ease(NIGHT.dusk * .62, NIGHT.dusk + .4, t);
// How far a fish of the day still is out of its gap.
export const dayOut = (t, i = 0) => 1 - ease(1.6 + .5 * i, 4.2 + .5 * i, t);
export function stepNight(night, dt, water) {
  night.time += dt;
  for (const f of night.fish) {
    for (const w of water.waves) { const far = Math.hypot(f.x - w.x, f.z - w.z); if (passes(w, far) && strengthAt(w, far, 1) >= NIGHT.wary) f.hide = NIGHT.hide + .25 * f.i; }
    const dark = night.time > NIGHT.dusk * .7;
    if (dark && water.level < NIGHT.calm) f.hide = Math.max(0, f.hide - dt);
    f.out = f.hide > 0 || !dark ? Math.max(0, f.out - dt * 2.4) : Math.min(1, f.out + dt * .55);
    const t = ease(0, 1, f.out), hover = f.out * (night.time * .8 + f.i * 2 + f.k), way = f.hide > 0 && f.out > .02 ? Math.PI : 0;
    f.x = f.gap.x + (f.stand.x - f.gap.x) * t + .1 * t * Math.sin(hover);
    f.z = f.gap.z + (f.stand.z - f.gap.z) * t + .08 * t * Math.cos(hover * .8);
    f.y = f.gap.y + (f.stand.y - f.gap.y) * t + .06 * Math.sin(hover * 1.3);
    const want = t < .85 || way ? Math.atan2(f.stand.x - f.gap.x, f.stand.z - f.gap.z) + way : f.turn + .25 * Math.sin(hover * .5);
    f.heading += Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading)) * (1 - Math.exp(-dt * 5));
  }
}
// Whether the lamp shows this fish.
export const lit = (f, him) => f.out > .6 && Math.hypot(f.x - him.x, f.z - him.z) < NIGHT.near;

// ---- Which place it was ----
export const newMatch = () => ({ found: [], shown: null, tries: 0 });
// A fish of the night was touched: its place is laid before the pictures of the day.
export function show(match, f) { if (match.found.includes(f.place)) return "again"; match.shown = f.place; match.tries = 0; return "new"; }
export function choose(match, id) {
  if (id !== match.shown) { match.tries++; return false; }
  match.found.push(id);
  match.shown = null;
  return true;
}
export const complete = match => match.found.length === PLACES.length;

// ---- The mandarinfish in the inner coral ----
// `open`, `low`: how far the lamp reaches with its cap up and drawn down. `rim`: from the middle of the light, where they dare to come out.
// `hasty`: faster than this the light frightens them.
export const MANDARIN = Object.freeze({ open: 4.6, low: 2.5, rim: [.55, 1.75], hasty: 1.5, slow: .55, stay: 1.5 });
export const GAPS = Object.freeze([{ x: 1.35, z: -1.9 }, { x: -1.5, z: -1.1 }, { x: 1.7, z: 1.5 }, { x: -1.2, z: 2.1 }, { x: .1, z: -3.1 }].map(Object.freeze));
export function newPair(home = 0) {
  const { x, z } = GAPS[home];
  return { x, z, time: 0, held: 0, met: false, scares: 0, scared: false, fish: [0, 1].map(i => ({ i, out: 0, size: 1.12 - .14 * i, x, y: 0, z, heading: 0, pitch: 0 })) };
}
export function stepPair(pair, dt, light) {
  pair.time += dt;
  const far = Math.hypot(light.x - pair.x, light.z - pair.z), low = !!light.low, bright = far < MANDARIN.rim[0] || !low && far < MANDARIN.open * .8, near = far < MANDARIN.rim[1];
  const fright = !pair.met && (bright || light.speed > MANDARIN.hasty && far < 2.4);
  if (fright && !pair.scared && pair.fish[0].out > .25) pair.scares++;
  pair.scared = fright;
  // In the dark, now and then, the edge of a fin shows out of the gap.
  const peep = .2 * Math.max(0, Math.sin(pair.time * 1.5)) * (Math.sin(pair.time * .47) > .1 ? 1 : 0);
  const [one, two] = pair.fish;
  if (fright) one.out = Math.max(0, one.out - 3 * dt);
  else if (pair.met || near && light.speed < MANDARIN.slow) one.out = Math.min(1, one.out + .42 * dt);
  else if (near) one.out = Math.max(0, one.out - .1 * dt);
  else one.out += (peep - one.out) * (1 - Math.exp(-dt * 2));
  two.out = one.out > .85 || pair.met ? Math.min(1, two.out + .5 * dt) : Math.max(0, two.out - 2.4 * dt);
  pair.held = one.out > .97 && two.out > .9 ? pair.held + dt : 0;
  if (pair.held > MANDARIN.stay * .4) pair.met = true;
  for (const f of pair.fish) {
    // Out of the middle of the gap and round each other, close above the floor.
    const t = ease(0, 1, f.out), a = pair.time * .5 + f.i * Math.PI, r = .46 * t;
    const x = pair.x + r * Math.cos(a), z = pair.z + .3 * t + .8 * r * Math.sin(a) - .12 * (1 - t);
    f.heading += (Math.atan2(-Math.sin(a), .8 * Math.cos(a)) * t + Math.PI * .1 * (1 - t) - f.heading) * 1;
    f.x = x; f.z = z;
    f.y = -2.5 + .16 + .5 * t + .04 * Math.sin(pair.time * 2.2 + f.i);
  }
}
