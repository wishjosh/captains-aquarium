// The scars by which a whale shark is known beside its spots, and who wears which this year. The living one, the photo Morgan sent and the photographs on Joey's wall
// (ningaloo3-calendar-photo.mjs) have them in the same places: the numbers here are the numbers there, and tests/ningaloo-whale.test.mjs holds the two together.
// Not among them: the healed piece out of the tail, which every whale shark of this game has in its shape (ningaloo-shark-view.mjs).
import { VISITOR, PHOTO, LEFT } from "./ningaloo-cast.mjs?v=kid75";

// On the left flank: places { u, v } as in ningaloo-spots.mjs, and half the width at each, in body lengths. `fin`: where the tip of the fin on its back is gone:
// u, and how high over the spine at `from`.
export const SCARS = Object.freeze({
  slash: { lines: [[[.447, .17], [.468, .24], [.488, .325], [.503, .42], [.51, .52]]], wide: [.0026, .0076, .0092, .0072, .0024] },
  nicks: { lines: [[[.232, .42], [.242, .575]], [[.2525, .41], [.2625, .57]], [[.273, .4], [.283, .56]]], wide: [.0046, .0038] },
  fin: { cut: [[.462, .062], [.482, .049], [.5, .052], [.518, .038], [.55, .034]], from: .46, wide: .0165 },
});
/** The dark rim round healed skin, in body lengths. */
export const RIM = .0018;
const WEARS = { [VISITOR]: ["fin", "slash", "nicks"], [PHOTO]: ["slash"] };
export const wears = (number, name) => !!WEARS[number]?.includes(name);
/** The scars on one flank of pattern `number`: [{ line: [[u, v], …], wide: [half the width at each] }] */
export const flankScars = (number, side = LEFT) => side !== LEFT ? [] : (WEARS[number] ?? []).flatMap(name => (SCARS[name].lines ?? []).map(line => ({ line, wide: SCARS[name].wide })));
/** (u, g) => how far that place is inside the scar: over 0 on it, below 0 beside it, in body lengths. `girth(u)`: from the spine to the middle of the belly there; g = v * girth. */
export function scarField({ line, wide }, girth) {
  const at = line.map(([u, v]) => [u, v * girth(u)]), parts = at.slice(1).map(([bu, bg], i) => { const [au, ag] = at[i], du = bu - au, dg = bg - ag; return [au, ag, du, dg, du * du + dg * dg, wide[i], wide[i + 1] - wide[i]]; });
  return (u, g) => {
    let best = -1;
    for (const [au, ag, du, dg, long, w, more] of parts) {
      const t = Math.max(0, Math.min(1, ((u - au) * du + (g - ag) * dg) / long)), x = u - au - t * du, y = g - ag - t * dg;
      best = Math.max(best, w + more * t - Math.sqrt(x * x + y * y));
    }
    return best;
  };
}
