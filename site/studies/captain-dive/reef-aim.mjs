import { STICK_RANGE } from "./reef-controls.mjs?v=kid28";
import { deltaAngle } from "./reef-motion.mjs?v=kid28";

const rad = Math.PI / 180;
export const AIM = Object.freeze({
  deadPixels: 7, swim: 22 / STICK_RANGE, resumeTurn: 22 * .33 / .40 / STICK_RANGE,
  slowDegrees: 36, fastDegrees: 192,
  assistDegrees: 5, assistRate: 18,
});

export function stickMode(length, swimming = false) {
  if (length < AIM.deadPixels) return "idle";
  return length < STICK_RANGE * (swimming ? AIM.resumeTurn : AIM.swim) ? "turn" : "swim";
}

// Keep 40% thrust at swim entry, 33% at exit and full speed at the rim.
export function swimGain(length) {
  if (length <= AIM.swim) return .40 / AIM.swim;
  return (.40 + .60 * (length - AIM.swim) / (1 - AIM.swim)) / length;
}

// Process only manual input. The ordinary swim step still handles buoyancy,
// the forest boundary and the rear-flick clock, with zero drive while aiming.
export function steerFine(p, x, z, dt) {
  const length = Math.hypot(x,z) * STICK_RANGE;
  p.fastTurn = false;
  const mode = stickMode(length, p.driving);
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
  const speed = (AIM.slowDegrees + u * (AIM.fastDegrees - AIM.slowDegrees)) * rad;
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
  p.driveX = p.driveZ = p.vx = p.vz = 0;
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
