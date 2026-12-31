import { BODY, placeAt } from "./reef-restore-hands.mjs?v=kid68";

const TAP_PART = .22;
const TAP_MS = 340;
const SLOP = 4;

export const FLAG_SIZE = Object.freeze({ height: 80, travel: 42 });
// Beside the pole, the body stands upright while both arms wrap around the shaft.
const tilt = .68;
export const FLAG_WAY = { tilt, up: 1.1, arms: true, ahead: placeAt(BODY.shoulder, tilt).ahead + .47 };

// Give the captain room beside the pole. Try the side he came from first.
export function flagStand(bed, from, reach, blocked) {
  const side = from.x < bed.x ? -1 : 1;
  const bearings = [Math.PI / 2, 1.28, 1.86].flatMap(angle => [angle * side, -angle * side]);
  const stands = bearings.map(bearing => ({
    x: bed.x + Math.sin(bearing) * reach,
    z: bed.z - Math.cos(bearing) * reach,
    bearing,
  }));
  return stands.find(stand => !blocked(stand)) ?? stands[0];
}

// Keep the deepest point of each push. Lifting and starting again keeps that depth.
export function flagPull(start, dy, span) {
  if (dy <= SLOP) return start;
  return Math.min(1, start + dy / span);
}

export function flagTap(depth, elapsed, travel) {
  return elapsed <= TAP_MS && travel <= SLOP ? Math.min(1, depth + TAP_PART) : depth;
}
