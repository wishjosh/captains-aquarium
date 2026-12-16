// Only the drawing moves in from an edge. Measure from the original contact.
export const STICK_RANGE = 48;
// Deck launch and breaking away from a duel retain their original travel.
export const ACTION_RANGE = 35;
const WAND_MARGIN = 12; // Progress ring and its moving tip extend beyond the button.
export function stickAxes(dx, dy) {
  const length = Math.hypot(dx, dy);
  const scale = Math.max(STICK_RANGE, length);
  return { length, x: dx / scale, z: dy / scale };
}

export function stickCenter(x, y, width, height, { map, notes, wand, bait } = {}) {
  const inset = 74; // 70 px pad, 24 px knob at full travel, plus a little space.
  x = Math.max(inset, Math.min(width - inset, x));
  let top = 0, bottom = height;
  for (const box of [map, notes]) {
    if (box && x + inset >= box.left && x - inset <= box.right) top = Math.max(top, box.bottom);
  }
  // Clear the circular button without moving a distant side grip.
  if (wand) {
    const r = wand.width / 2, dx = x - (wand.left + r);
    const clearance = inset + r + WAND_MARGIN;
    if (Math.abs(dx) < clearance)
      bottom = wand.top + r - Math.sqrt(clearance ** 2 - dx ** 2) + inset;
  }
  if (bait && x + inset >= bait.left) bottom = Math.min(bottom, bait.top);
  const high = Math.max(inset, bottom - inset);
  return { x, y: Math.min(high, Math.max(top + inset, y)) };
}

export function nearWand(x, y, box) {
  if (!box) return false;
  const radius = box.width / 2;
  return Math.hypot(x - box.left - radius, y - box.top - radius) <= radius + WAND_MARGIN;
}
