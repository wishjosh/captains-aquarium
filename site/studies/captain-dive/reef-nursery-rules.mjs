import { GROW_SECONDS } from "./reef-restore-state.mjs?v=kid69";

export const GROWTH_PER_STAGE = GROW_SECONDS / 3;
export const nurseryStage = grow => Math.min(3, Math.floor(grow / GROWTH_PER_STAGE));
const rate = GROW_SECONDS / 30;
const clamp = (number, min, max) => Math.max(min, Math.min(max, number));

// Inputs are measured in tank widths per second (using its shorter side).
// Only a stroke sample or a completed tap earns growth. The water can settle on its own.
export function stirGrowth(grow, { dx = 0, dy = 0, seconds, reach = 0, rhythm = 0, tap = false }) {
  const stage = nurseryStage(grow);
  if (stage === 3 || seconds <= 0) return { grow, flow: "still" };
  if (tap) return { grow: Math.min(GROW_SECONDS, grow + rate * Math.min(seconds, .50)), flow: "open" };
  const speed = Math.hypot(dx, dy) / seconds;
  if (!speed) return { grow, flow: "still" };
  const strong = speed > [2.1, 2.8, 2.6][stage];
  const match = [
    clamp(speed / .55, 0, 1),
    clamp(reach / .23, 0, 1),
    clamp(rhythm / .75, 0, 1),
  ][stage];
  const pace = strong ? .65 : .76 + .24 * match;
  return {
    grow: Math.min(GROW_SECONDS, grow + rate * pace * Math.min(seconds, .12)),
    flow: strong ? "strong" : "open",
  };
}
