import { STINGRAY_ID, homeOf, contains } from "./reef-species.mjs?v=kid43";
import { bottom, zAt, offshore, rocks, corals } from "./reef-sea.mjs?v=kid43";

export const stingrayResidents = [{ s: STINGRAY_ID, x: -23.6, z: zAt(121), heading: .42 }];
const habitat = homeOf(STINGRAY_ID);
const TICK = 1 / 60;
const SHIFT = 2.55;
const SWIM_TIME = 3.55;
// Closer than this the ray moves aside, but only after lying still for a while
// (2.4 to 4.3 s after landing). Otherwise a captain who keeps following never
// finds it on the sand, and the duel cannot open.
export const STINGRAY_NEAR = 1.6;
// The same distance at which its name appears. From above the coral wall the
// sector reaches it on screen while it is still lost in the haze.
export const STINGRAY_SEEN = 5;
const SHY_AFTER = 8;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// Cross the lane along the flat contour. Even during a U-turn the loose tail fits inside the sand patch.
const travelPaths = [-1, 1];
const restSpans = [10.4, 11.1, 11.8, 12.3];

export function stingraySand(x, z) {
  const rx = (x + 23.6) / 6.2, rz = (offshore(z) - 121) / 4;
  return ease((1 - Math.hypot(rx, rz)) * 3.4);
}

export function stingrayClear(from, to) {
  const space = 2.6;
  if (!contains(habitat, to.x, to.z) ||
      !contains(habitat, to.x - space, to.z - 1.35) ||
      !contains(habitat, to.x + space, to.z + 1.35)) return false;
  const blocked = ([x, z, rx, rz]) => {
    const a = (from.x - x) / (rx + space), b = (from.z - z) / (rz + space);
    const dx = (to.x - from.x) / (rx + space), dz = (to.z - from.z) / (rz + space);
    const t = clamp(-(dx * a + dz * b) / (dx * dx + dz * dz || 1));
    return (a + t * dx) ** 2 + (b + t * dz) ** 2 < 1;
  };
  return !rocks.some(blocked) && !corals.some(([x, d, rx, rz]) => blocked([x, zAt(d), rx, rz]));
}

export function newStingray(entry, bellyY) {
  const { x, z, heading } = entry;
  return {
    entry, bellyY, lift: 0, turn: 0, tuck: 0, clock: 0, remainder: 0, rest: 12,
    position: { x, z, y: bottom(x, z) - bellyY, heading },
    moves: 0, trip: null, settle: 0,
  };
}

function startMove(state, captain) {
  const { position: p, entry } = state;
  let best = null, score = -Infinity;
  for (let i = 0; i < travelPaths.length; i++) {
    const dx = travelPaths[(state.moves + i) % travelPaths.length];
    const q = { x: p.x + dx * SHIFT, z: p.z };
    if (Math.hypot(q.x - entry.x, q.z - entry.z) > SHIFT * 1.43 || !stingrayClear(p, q)) continue;
    const rank = captain ? Math.hypot(q.x - captain.x, q.z - captain.z) : -i;
    if (rank > score) {
      score = rank;
      best = { from: { ...p }, to: q, time: 0, turn: turnTo(p.heading, dx * Math.PI / 2) };
    }
  }
  state.trip = best;
  state.rest = best ? restSpans[state.moves % restSpans.length] : 2.5;
  if (best) state.moves++;
}

export function stepStingray(state, captain, elapsed) {
  state.remainder += elapsed;
  const p = state.position;
  while (state.remainder + 1e-9 >= TICK) {
    state.remainder -= TICK;
    state.clock += TICK;
    if (state.settle > 0) {
      state.settle = Math.max(0, state.settle - TICK);
      state.lift = state.releaseLift * ease(state.settle / .82);
      state.tuck = ease(state.settle / .82);
      p.y = bottom(p.x, p.z) - state.bellyY + .92 * state.lift;
      continue;
    }
    if (!state.trip) {
      state.rest -= TICK;
      const close = captain && state.rest < SHY_AFTER &&
        Math.hypot(captain.x - p.x, captain.z - p.z) < STINGRAY_NEAR;
      if (close || state.rest <= 0) startMove(state, close ? captain : null);
      if (!state.trip) continue;
    }
    const trip = state.trip;
    trip.time += TICK;
    const t = trip.time;
    const f = ease((t - .55) / 2.55), direction = ease(t / 1.05);
    p.x = mix(trip.from.x, trip.to.x, f);
    p.z = mix(trip.from.z, trip.to.z, f);
    p.heading = trip.from.heading + trip.turn * direction;
    state.lift = .76 * ease(t / .93) * (1 - ease((t - 2.55) / 1));
    state.turn = Math.sin(Math.PI * direction) * Math.sign(trip.turn) * .36;
    p.y = bottom(p.x, p.z) - state.bellyY + .92 * state.lift;
    if (t >= SWIM_TIME) state.trip = null;
  }
}

// The camera looks from the shore side, so a captain above the ray or just inshore
// of it hides the body. Step two metres aside before the duel; null keeps the place.
export function stingrayStation(ray, captain) {
  if (captain.z <= ray.z - .5 || Math.hypot(captain.x - ray.x, captain.z - ray.z) >= 3.4) return null;
  return { x: ray.x + (captain.x < ray.x ? -2 : 2), y: captain.y, z: ray.z + .3 };
}

export const stingrayCanTrack = ray => !ray || (!ray.trip && ray.settle <= 0);
export function stingrayDuelPose(signal) {
  // Edges start lifting when the sand starts moving. Elevation follows both.
  return { lift: ease(signal * 1.19), height: .92 * ease((signal - .19) / .81),
    sand: Math.sin(Math.PI * ease(signal) * .77) * .86 };
}

