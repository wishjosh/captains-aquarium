// Keep the old 124 px stick's response: (124 - 46) / 2 - 4 = 35 px.
// Only the drawing moves in from an edge. Measure from the original contact.
export const STICK_RANGE = 35;
export function stickAxes(dx, dy) {
  const length = Math.hypot(dx, dy);
  const scale = Math.max(STICK_RANGE, length);
  return { length, x: dx / scale, z: dy / scale };
}

export function stickCenter(x, y, width, height) {
  const inset = (p, size) => Math.min(size - 56, Math.max(56, p));
  return { x: inset(x, width), y: inset(y, height) };
}

export function nearWand(x, y, box) {
  const radius = box.width / 2;
  return Math.hypot(x - box.left - radius, y - box.top - radius) <= radius + 12;
}
