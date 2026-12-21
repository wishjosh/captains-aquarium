import { CATSHARK_ID, contains, homeOf } from "./reef-species.mjs?v=kid35";
import { LIMIT_Z, SHARK_ROCK, bottom, corals, offshore, rocks } from "./reef-sea.mjs?v=kid35";

export const CATSHARK = Object.freeze({
  near: 5.4,
  far: 6.8,
  cruiseSpeed: 0.96,
  alertSpeed: 1.38,
  closeNear: 2.6,
  closeSpan: 1.2,
  closeBoost: 0.8,
  minClear: 0.44,
  maxClear: 0.62,
  turnGain: 1.18,
  maxTurn: 0.48,
});

// One catshark circling the dedicated deep boulder counter-clockwise from above (dir = -1),
// so its body bends smoothly inward (left, positive setTurn) toward the rock.
export const catsharkResidents = [
  {
    s: CATSHARK_ID,
    x: SHARK_ROCK[0],
    z: SHARK_ROCK[1],
    radiusX: 3.55,
    radiusZ: 3.15,
    angle: 0.55,
    dir: -1,
  },
];

const habitat = homeOf(CATSHARK_ID);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function sampleLoop(entry, bellyY, angle) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const x = entry.x + entry.radiusX * ca;
  const z = entry.z + entry.radiusZ * sa;
  // Derivative with respect to parameter angle (moving in entry.dir).
  const dx = -entry.radiusX * sa * entry.dir;
  const dz = entry.radiusZ * ca * entry.dir;
  const dsda = Math.hypot(dx, dz) || 1;
  // Second derivative for signed curvature (dHeading/ds > 0 means left turn -> positive setTurn).
  const ddx = -entry.radiusX * ca;
  const ddz = -entry.radiusZ * sa;
  const heading = Math.atan2(dx, dz);
  // Signed curvature in left-turn-positive convention: (dz*ddx - dx*ddz) / ds^3 * dir^2?
  // For x = rx*cos(a), z = rz*sin(a), moving with da = dir * ds / dsda:
  // dHeading/da = (d/da) atan2(dx, dz) = (dz*dx' - dx*dz') / (dx^2 + dz^2)
  // Since dx' = -rx*ca*dir, dz' = -rz*sa*dir, dz*dx' - dx*dz' = -rx*rz*dir^2 < 0.
  // Multiply by da/ds = dir / dsda -> dHeading/ds = -rx*rz*dir / dsda^3 (positive when dir = -1!).
  const curvature = (-entry.radiusX * entry.radiusZ * entry.dir) / (dsda * dsda * dsda);
  const turn = clamp(curvature * CATSHARK.turnGain, -CATSHARK.maxTurn, CATSHARK.maxTurn);
  const clearance = (CATSHARK.minClear + CATSHARK.maxClear) * 0.5 +
    (CATSHARK.maxClear - CATSHARK.minClear) * 0.5 * Math.sin(angle * 2);
  const y = bottom(x, z) - bellyY + clearance;
  return { x, y, z, heading, turn, dsda };
}

export function newCatshark(entry, bellyY) {
  const p = sampleLoop(entry, bellyY, entry.angle);
  return {
    angle: entry.angle,
    clock: 0,
    pace: 1,
    alert: false,
    turn: p.turn,
    position: { x: p.x, y: p.y, z: p.z, heading: p.heading },
  };
}

export function catsharkClear(from, to) {
  if (!contains(habitat, to.x, to.z) || to.z < LIMIT_Z) return false;
  if (rocks.some(([rx, rz, w, r]) => {
    const a = (from.x - rx) / (w + 0.95);
    const b = (from.z - rz) / (r + 0.95);
    const dx = (to.x - from.x) / (w + 0.95);
    const dz = (to.z - from.z) / (r + 0.95);
    const t = clamp(-(a * dx + b * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return (a + dx * t) ** 2 + (b + dz * t) ** 2 < 1;
  })) return false;
  return !corals.some(([cx, cd, w, r]) =>
    Math.hypot((to.x - cx) / (w + 0.95), (offshore(to.z) - cd) / (r + 0.95)) < 1,
  );
}

export function stepCatshark(state, entry, model, captain, dt) {
  const { position } = state;
  const dist = captain
    ? Math.hypot(captain.x - position.x, captain.y - position.y, captain.z - position.z)
    : Infinity;
  state.alert = dist < (state.alert ? CATSHARK.far : CATSHARK.near);
  const flat = captain ? Math.hypot(captain.x - position.x, captain.z - position.z) : Infinity;
  const boost = state.alert
    ? CATSHARK.closeBoost * clamp((CATSHARK.closeNear - flat) / CATSHARK.closeSpan, 0, 1)
    : 0;
  const targetPace = state.alert ? (CATSHARK.alertSpeed + boost) / CATSHARK.cruiseSpeed : 1;
  const k = 1 - Math.exp(-2.8 * dt);
  state.pace += (targetPace - state.pace) * k;

  const speed = CATSHARK.cruiseSpeed * state.pace;
  const current = sampleLoop(entry, model.bellyY, state.angle);
  const nextAngle = state.angle + (entry.dir * speed * dt) / current.dsda;
  const next = sampleLoop(entry, model.bellyY, nextAngle);

  if (catsharkClear(position, next)) {
    state.angle = nextAngle;
    state.position = { x: next.x, y: next.y, z: next.z, heading: next.heading };
    state.turn += (next.turn - state.turn) * (1 - Math.exp(-5 * dt));
    // Tail-beat rate scales proportionally with swimming speed so it never slides.
    state.clock += dt * state.pace;
  } else {
    state.position = { x: current.x, y: current.y, z: current.z, heading: current.heading };
  }
}
