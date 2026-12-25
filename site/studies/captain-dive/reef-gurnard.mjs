import { GURNARD_ID, contains, homeOf } from "./reef-species.mjs?v=kid45";
import { LIMIT_Z, bottom, rocks, zAt } from "./reef-sea.mjs?v=kid45";

export const GURNARD = Object.freeze({
  near: 4.95, far: 5.9, rise: 1.65, riseSeconds: 1.15, landSeconds: 1.45,
  glideSpeed: .48, walkSeconds: 5.1, pauseSeconds: 1.1,
});
export const gurnardResidents = [
  { s: GURNARD_ID, x: .65, z: zAt(121.85), radius: 1.16, angle: -.9, turn: -1, idleOffset: 0 },
  { s: GURNARD_ID, x: -10.6, z: zAt(123.05), radius: 1.13, angle: .8, turn: 1, idleOffset: 2.2 },
];

const habitat = homeOf(GURNARD_ID);
const soft = x => x * x * (3 - 2 * x);
const clamp01 = x => Math.max(0, Math.min(1, x));

export function sandPatch(x, z) {
  const right = 3.25 + .9 * Math.sin((z + 100) * .48) + .28 * Math.sin((z + 100) * 1.09);
  return soft(clamp01((right - x) / 3.25)) *
    soft(clamp01(Math.min(x - habitat.x[0], z - habitat.z[0], habitat.z[1] - z) / 1.7));
}

function pose(entry, footY, angle, lift) {
  const x = entry.x + entry.radius * Math.cos(angle);
  const z = entry.z + entry.radius * Math.sin(angle);
  return {
    x, z, y: bottom(x, z) - footY + lift,
    heading: Math.atan2(-entry.turn * Math.sin(angle), entry.turn * Math.cos(angle)),
  };
}

export function newGurnard(entry, footY) {
  return {
    angle: entry.angle, age: entry.idleOffset, clock: 0, lift: 0, gliding: false,
    position: pose(entry, footY, entry.angle, 0),
  };
}

// Check the entire step with room for the tail and spread fins. The habitat
// footprints include rock above the tallest point the fish can swim to.
export function gurnardClear(from, to) {
  if (!contains(habitat, to.x, to.z) || to.z < LIMIT_Z) return false;
  return !rocks.some(([x, z, w, r]) => {
    const a = (from.x - x) / (w + .85), b = (from.z - z) / (r + .85);
    const dx = (to.x - from.x) / (w + .85), dz = (to.z - from.z) / (r + .85);
    const t = clamp01(-(a * dx + b * dz) / (dx * dx + dz * dz || 1));
    return (a + dx * t) ** 2 + (b + dz * t) ** 2 < 1;
  });
}

export function stepGurnard(state, entry, model, captain, dt) {
  const { position } = state;
  const distance = captain ? Math.hypot(captain.x - position.x, captain.y - position.y,
    captain.z - position.z) : Infinity;
  state.gliding = distance < (state.gliding ? GURNARD.far : GURNARD.near);
  const seconds = state.gliding ? GURNARD.riseSeconds : -GURNARD.landSeconds;
  state.lift = clamp01(state.lift + dt / seconds);
  const spread = soft(state.lift);
  const cycle = GURNARD.walkSeconds + GURNARD.pauseSeconds;
  const walking = !state.lift && state.age % cycle < GURNARD.walkSeconds;
  state.age += dt;
  const walkSpeed = model.strideLength / model.strideDuration;
  const speed = walking ? walkSpeed : GURNARD.glideSpeed * spread;
  const angle = state.angle + entry.turn * speed * dt / entry.radius;
  const height = GURNARD.rise * spread;
  const next = pose(entry, model.footY, angle, height);
  if (gurnardClear(position, next)) {
    state.angle = angle;
    state.position = next;
    if (walking || state.lift) state.clock += dt;
  } else {
    state.position = pose(entry, model.footY, state.angle, height);
    if (state.lift) state.clock += dt;
  }
}

export const gurnardCanTrack = state => !state || (state.gliding && state.lift === 1);
export const gurnardSpread = state => soft(state.lift);

