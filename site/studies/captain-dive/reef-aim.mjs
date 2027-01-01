import { STICK_RANGE } from "./reef-controls.mjs?v=kid77";
import { deltaAngle, STEERING, smooth, blend } from "./reef-motion.mjs?v=kid77";

const rad = Math.PI / 180;
export const AIM = Object.freeze({
  deadPixels: 7, swim: 22 / STICK_RANGE, resumeTurn: 22 * .33 / .40 / STICK_RANGE,
  assistDegrees: 3, assistRate: 12,
});

export function stickMode(length, swimming = false, pursuing = false) {
  if (length < AIM.deadPixels) return "idle";
  if (swimming && pursuing) return "swim";
  return length < STICK_RANGE * (swimming ? AIM.resumeTurn : AIM.swim) ? "turn" : "swim";
}

// Keep 40% thrust at swim entry, 33% at exit and full speed at the rim.
export function swimGain(length) {
  if (length <= AIM.swim) return .40 / AIM.swim;
  return (.40 + .60 * (length - AIM.swim) / (1 - AIM.swim)) / length;
}

// Process only manual input. The ordinary swim step still handles buoyancy,
// the forest boundary and the rear-flick clock, with zero drive while aiming.
export function steerFine(p, x, z, dt, pursuing = false) {
  const length = Math.hypot(x,z) * STICK_RANGE;
  p.fastTurn = false;
  p.handSteering = true;
  if (p.pursuing && !pursuing && p.driving) p.easeOut = .22;
  p.easeOut = pursuing ? 0 : Math.max(0,(p.easeOut || 0)-dt);
  p.pursuing = !!pursuing;
  // Brake only at close quarters. A turn ahead never reduces normal thrust.
  const distance = pursuing && typeof pursuing === "object" ? Math.hypot(pursuing.x-p.x,pursuing.z-p.z) : Infinity;
  const room = smooth((distance-1.72)/.85);
  const easing = p.easeOut > 0 && length < STICK_RANGE*AIM.resumeTurn;
  const limit = (easing ? smooth(p.easeOut/.22) : 1) * (.04+.96*room);
  p.clearance = Math.min(.04+room, (p.clearance ?? 1) + (limit-(p.clearance ?? 1))*blend(9,dt));
  const mode = stickMode(length, p.driving, pursuing || p.easeOut > 0);
  p.aimRise = mode === "turn" ? 1 - (1 - (p.aimRise || 0)) * Math.exp(-STEERING.aimRise * dt) : 0;
  p.driving = mode === "swim";
  if (p.driving || p.turnLeft > 0) {
    p.aimBase = undefined;
    return false;
  }
  if (mode !== "turn") {
    p.aimBase ??= p.heading;
    return false;
  }
  const u = (length - AIM.deadPixels) / (STICK_RANGE * AIM.swim - AIM.deadPixels);
  const speed = (STEERING.slowDegrees + u ** 2 * (STEERING.fastDegrees - STEERING.slowDegrees)) * rad * p.aimRise;
  const target = Math.atan2(x,-z);
  const base = p.aimBase ?? p.heading;
  const angle = deltaAngle(base, target);
  if (Math.abs(angle) > 1e-6) {
    const step = Math.sign(angle) * Math.min(Math.abs(angle), speed * dt);
    p.fastTurn = Math.abs(step) > 75 * rad * dt;
    p.aimBase = base + step;
    p.heading += step;
    // Unwind the previous nudge as the thumb supplies a new direction.
    const bias = deltaAngle(p.aimBase, p.heading);
    p.heading -= Math.sign(bias) * Math.min(Math.abs(bias), Math.abs(step) * .5);
  } else p.aimBase = base;
  p.driveX = p.driveZ = p.vx = p.vz = p.yaw = 0;
  p.stroke = null;
  return true;
}

// Bound the total correction relative to the thumb, even across many frames.
// Stop at the edge instead of tracking the fish through the sector.
export function nudge(p, bearing, halfAngle, dt) {
  if (p.aimBase == null || p.fastTurn || p.stroke || p.reverse || p.turnLeft > 0) return;
  const max = AIM.assistDegrees * rad;
  const gap = deltaAngle(p.heading, bearing);
  const outside = Math.abs(gap) - halfAngle;
  if (outside <= 1e-8 || outside > max) return;
  const direction = Math.sign(gap);
  const budget = max - direction * deltaAngle(p.aimBase, p.heading);
  p.heading += direction * Math.max(0, Math.min(outside + .15 * rad, AIM.assistRate * rad * dt, budget));
}
