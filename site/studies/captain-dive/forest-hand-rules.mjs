import { holdWay, rootStep, waveAt } from "./reef-restore-hands.mjs?v=kid79";

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
export const MEASURE_SPAN = 124;
const CURRENT_PACE = 1.25;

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

// The caught net. He swims up to it a little faster than his usual pace, takes its near edge (`edge` from its middle,
// `low` under it) with both hands, and only then does it give: `take` is how long the fingers need to close.
export const NET = Object.freeze({ speed: 5, gain: 16, edge: .5, low: .2, high: 1.12, near: .12, take: .1 });
// Leaning in to take it, he straightens up against the pull and is thrown back as it gives.
export const netWay = (tension, recoil = 0) => holdWay(.8 - .3 * tension - .28 * recoil, .2 + .2 * tension);

export function plantInCurrent(amount, held, age, dt, planted, waited, pressed) {
  const wave = waveAt(age * CURRENT_PACE, planted);
  // The first real press starts tending. Buoy can support a child who tried and let go.
  return { wave, amount: rootStep(amount, held, wave, dt * CURRENT_PACE, planted, pressed ? waited : 0) };
}
