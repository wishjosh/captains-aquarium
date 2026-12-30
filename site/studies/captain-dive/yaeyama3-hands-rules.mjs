// The three pieces of handwork in winter, independent of the view and its frame rate.
import { clamp, smooth } from "./yaeyama-hands-rules.mjs?v=kid66";

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function crossing(a, b, p, radius) {
  const x = b.x - a.x, y = b.y - a.y;
  const t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
  return Math.hypot(a.x + x * t - p.x, a.y + y * t - p.y) <= radius ? t : Infinity;
}

// The eye rises clear for more than half a swell. Each near miss makes the next catch kinder.
export function eyeAt(time, misses, reduced) {
  const wave = reduced ? 1 : Math.sin(time * 2.18 - .8);
  return { lift: reduced ? 0 : wave * .39, ready: wave >= -.22 - .4 * misses, reach: .39 + .09 * Math.min(3, misses) };
}

// A full long draw brings half the line in, a usual draw about a third. A hand can go back
// up the rope without lifting. A short draw stays won; slack and stretch are only in the picture.
export const newLine = () => ({ amount: 0, grip: 0, back: 0, pulls: 0 });
export function haul(line, pixels) {
  if (pixels < 0) {
    if (line.grip) line.back -= pixels;
    if (line.back >= 26) line.grip = line.back = 0;
    return 0;
  }
  if (pixels === 0 || line.amount >= 1) return 0;
  const slack = Math.min(pixels, line.back);
  line.back -= slack;
  const was = line.grip;
  line.grip = Math.min(78, was + pixels - slack);
  const gain = Math.min(1 - line.amount, (line.grip - was) / 156);
  if (!was && gain) line.pulls++;
  line.amount += gain;
  if (line.amount > .99999) line.amount = 1;
  return gain;
}

// Find one large isolated spot whose location is bare on the other belly. Either photo
// can be the one with the extra spot. Mark the same location on both when they separate.
export function differentSpot(a, b) {
  let best = null, score = -Infinity;
  for (const one of [a, b]) for (const p of one) {
    const gap = Math.min(...(one === a ? b : a).map(q => Math.hypot(q.x - p.x, q.z - p.z) - q.r));
    // Keep the whole spot, plus a little space for its rim, clear of the nearest other dot.
    if (gap > p.r + .02 && gap * p.r > score) { best = p; score = gap * p.r; }
  }
  return best;
}

// Order of the holes in the first chapter, front row first.
export const HOLES = [[-.72, .62], [0, .7], [.72, .62], [-1.08, -.02], [-.36, .04], [.36, .04], [1.08, -.02], [-.72, -.66], [0, -.6], [.72, -.66]];
// Holes 4, 6 and 7 were already empty in the autumn (yaeyama2-net).
export const LIVING = [0, 2, 3, 5, 8];
// In winter darkness the polyps are already open. Only the drifting food sets the rhythm.
// Neither a visit nor the position or brightness of the lamp belongs in this calculation.
export function feeding(time, index) {
  const t = (time + .079 * ((index * 7) % 11)) % 2.6;
  const approach = smooth(t / 1.36);
  const tuck = smooth((t - .96) / .44) * (1 - smooth((t - 1.58) / .87));
  return { open: 1 - .73 * tuck, approach, size: smooth(t / .26) * (1 - smooth((t - 1.28) / .18)), tuck };
}
// Half closed throughout the night. The lamp reveals the mantle between the valves.
export const RESTING = .5;
