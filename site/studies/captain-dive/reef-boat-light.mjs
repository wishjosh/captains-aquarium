const motion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
export const reducedWaterMotion = () => !!motion?.matches;

// All three lamps sample the same game clock when Buoy is off the boat.
export function sailingSignal(time) {
  return reducedWaterMotion() ? 0.72 : 0.60 + 0.37 * Math.sin(time * Math.PI * 2 / 1.55);
}
