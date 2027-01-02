import { FIELD, solid } from "./urchin-rules.mjs?v=kid78";

export const TOUCH_RADIUS = 22;
export function nearestTouch(spots, x, y, radius = TOUCH_RADIUS) {
  let nearest = null, distance = radius * radius;
  for (const spot of spots) {
    if (spot.thing.gone) continue;
    const d = (spot.x - x) ** 2 + (spot.y - y) ** 2;
    if (d <= distance && (!nearest || d < distance)) {
      nearest = spot.thing;
      distance = d;
    }
  }
  return nearest;
}

const PAD = .47;
const EDGE = { x: FIELD.x + .6, near: FIELD.near + 1.2, far: FIELD.far - .8 };
const rocks = solid.filter(([x, z, rx, rz]) => Math.abs(x) - rx - PAD < EDGE.x &&
  z - rz - PAD < EDGE.near && z + rz + PAD > EDGE.far);
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

// Test the closest point on the segment in each rock's unit circle.
export function clearPassage(a, b, padding = PAD) {
  return rocks.every(([x, z, rx, rz]) => {
    const ax = (a.x - x) / (rx + padding), az = (a.z - z) / (rz + padding);
    const dx = (b.x - a.x) / (rx + padding), dz = (b.z - a.z) / (rz + padding);
    const u = clamp(-(ax * dx + az * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return (ax + u * dx) ** 2 + (az + u * dz) ** 2 >= 1 - 1e-8;
  });
}

const corners = rocks.flatMap(([x, z, rx, rz]) => Array.from({ length: 16 }, (_, i) => {
  const angle = i * Math.PI / 8;
  return { x: x + Math.cos(angle) * (rx + PAD) * 1.085, z: z + Math.sin(angle) * (rz + PAD) * 1.085 };
})).filter(p => Math.abs(p.x) <= EDGE.x && p.z >= EDGE.far && p.z <= EDGE.near && clearPassage(p, p));
const links = corners.map((p, i) => corners.flatMap((q, j) => j !== i && clearPassage(p, q) ? [j] : []));

function safePoint(p) {
  const at = { x: clamp(p.x, -EDGE.x, EDGE.x), z: clamp(p.z, EDGE.far, EDGE.near) };
  if (clearPassage(at, at)) return at;
  return corners.reduce((best, q) => gap(q, at) < gap(best, at) ? q : best);
}

// Usually a straight swim. Around a rock, take the shortest chain of clear legs.
export function swimRoute(from, goal) {
  const to = safePoint(goal);
  if (clearPassage(from, to)) return [to];
  const start = safePoint(from);
  if (clearPassage(start, to)) return [start, to];
  const costs = corners.map(p => clearPassage(start, p) ? gap(start, p) : Infinity);
  const via = costs.map(() => -1), done = costs.map(() => false);
  let last = -1, length = Infinity;
  while (true) {
    let i = -1, least = length;
    for (let j = 0; j < costs.length; j++) if (!done[j] && costs[j] < least) { i = j; least = costs[j]; }
    if (i < 0) break;
    done[i] = true;
    const p = corners[i], total = least + gap(p, to);
    if (total < length && clearPassage(p, to)) { last = i; length = total; }
    for (const j of links[i]) {
      const cost = least + gap(p, corners[j]);
      if (cost < costs[j]) { costs[j] = cost; via[j] = i; }
    }
  }
  if (last < 0) return [];
  const path = [to];
  for (let i = last; i >= 0; i = via[i]) path.push(corners[i]);
  if (gap(from, start) > .001) path.push(start);
  return path.reverse();
}
