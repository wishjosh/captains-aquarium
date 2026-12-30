// Where everything in the room of light stands on a screen, in its own pixels: the round with the sun's way about it, the small frames on the wall,
// the line where the wall ends and the floor begins, and the visitors. No page, no drawing.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const SUN = 26, EDGE = 6; // half the sun with its rim, and what is left free at the sides
// `head`: how far down the words at the top reach, `side`: on a wide low screen, how far to the right. `frames`: how many pictures there are.
export function roomPlaces(w, h, { head = 100, side = 210, frames = 3 } = {}) {
  if (w > h * 1.15) {
    // Lying down: the round in the middle, words at the left, frames at the right, a visitor on each side.
    const r = Math.max(80, Math.min(h * .43 - SUN - EDGE, w * .24)), round = { x: Math.max(w / 2, side + r + SUN), y: EDGE + SUN + r, r }, left = round.x + r + SUN + 14, fw = clamp(w - left - 14, 70, Math.min(140, (h * .9 / frames - 8) / .7)), fh = fw * .7;
    const floor = round.y + r + SUN + 4;
    return { round, horizon: floor - h * .16, floor,
      frames: Array.from({ length: frames }, (_, i) => ({ x: left + Math.min(18, (w - left - fw) / 2), y: 10 + i * (fh + 8), w: fw, h: fh })),
      lamp: { x: round.x, feet: h * .985, tall: h * .11 },
      guests: [{ x: clamp(round.x - r - 40, 60, w), feet: h * 1.24, tall: h * .7 }, { x: round.x + r * .9, feet: h * 1.2, tall: h * .47 }] };
  }
  const gap = Math.max(8, w * .03), fw = Math.min(118, (w - 28 - gap * (frames - 1)) / frames), fh = fw * .7;
  const r = Math.max(80, Math.min(w / 2 - SUN - EDGE, (h - head - fh - 2 * SUN - h * .2) / 2)), round = { x: w / 2, y: head + SUN + 7 + r, r };
  const top = round.y + r + SUN + 8, floor = top + fh + 9 + r * .09, left = (w - frames * fw - (frames - 1) * gap) / 2, feet = h + (h - floor) * .32;
  return { round, horizon: floor - (h - floor) * .5, floor,
    frames: Array.from({ length: frames }, (_, i) => ({ x: left + i * (fw + gap), y: top, w: fw, h: fh })),
    lamp: { x: w / 2, feet: floor + (h - floor) * .72, tall: (h - floor) * .3 },
    guests: [{ x: w * .2, feet, tall: (h - floor) * 1.45 }, { x: w * .8, feet, tall: (h - floor) * 1.02 }] };
}
