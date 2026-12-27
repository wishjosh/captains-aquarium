import { rootStep, waveAt } from "./reef-restore-hands.mjs?v=kid52";

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const NET_PULL = 54;
export const MEASURE_SPAN = 124;
const CURRENT_PACE = 1.25;

export function pullNet(pull, dx, dy) {
  const x = pull.x + dx, y = pull.y + dy, distance = Math.hypot(x, y);
  return { x, y, amount: Math.max(pull.amount, clamp(distance / NET_PULL, 0, 1)) };
}

export function readLeaf(amount, from, to, finger, tolerance = 30) {
  const dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1;
  const x = finger.x - from.x, y = finger.y - from.y;
  if (Math.abs(dx * y - dy * x) > tolerance * length) return amount;
  const progress = (dx * x + dy * y) / (length * length);
  return Math.max(amount, progress >= .90 ? 1 : clamp(progress, 0, .90));
}

export function measureLine(base, width, height, top) {
  const side = base.x < width / 2 ? 1 : -1;
  const x = clamp(base.x + side * 37, 37, width - 37);
  const y = clamp(base.y, Math.min(top + 20, height - 40 - MEASURE_SPAN) + MEASURE_SPAN, height - 40);
  return { from: { x, y }, to: { x, y: y - MEASURE_SPAN }, side };
}

export function plantInCurrent(amount, held, age, dt, planted, waited, pressed) {
  const wave = waveAt(age * CURRENT_PACE, planted);
  // The first real press starts tending. Buoy can support a child who tried and let go.
  return { wave, amount: rootStep(amount, held, wave, dt * CURRENT_PACE, planted, pressed ? waited : 0) };
}
