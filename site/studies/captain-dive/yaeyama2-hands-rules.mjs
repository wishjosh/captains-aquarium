// The handwork of Yaeyama's second chapter, as rules only: no page, no drawing.
// Carrying, tapping and rubbing are the first chapter's (yaeyama-hands-rules.mjs).
import { clamp, mix, newCarry, seed } from "./yaeyama-hands-rules.mjs?v=kid70";

// ---- The wall ----
// The wall cut across, broad below and narrow above, as stones that fill it: each corner is shared by its neighbours.
// `x` from the middle, `y` from the sand; the base is 4.2 across and 2.3 high.
const STONES = {
  big: [
    [[-2.1, 0], [-.75, 0], [-.62, .55], [-.85, .92], [-1.55, .95], [-1.96, .5]],
    [[-.75, 0], [.7, 0], [.8, .48], [.46, 1.01], [-.3, .98], [-.62, .55]],
    [[.7, 0], [2.1, 0], [2, .46], [1.5, .9], [1.04, .97], [.8, .48]],
  ],
  mid: [
    [[-1.55, .95], [-.85, .92], [-.58, 1.2], [-.8, 1.67], [-1.32, 1.7]],
    [[-.3, .98], [.46, 1.01], [.74, 1.33], [.38, 1.73], [-.16, 1.74], [-.58, 1.2]],
    [[1.04, .97], [1.5, .9], [1.28, 1.65], [.92, 1.68], [.74, 1.33]],
  ],
  small: [
    [[-.62, .55], [-.3, .98], [-.58, 1.2], [-.85, .92]],
    [[.8, .48], [1.04, .97], [.74, 1.33], [.46, 1.01]],
    [[-.58, 1.2], [-.16, 1.74], [-.46, 2.02], [-.8, 1.67]],
    [[.74, 1.33], [.92, 1.68], [.62, 2.02], [.38, 1.73]],
  ],
  top: [
    [[-1.32, 1.7], [-.8, 1.67], [-.46, 2.02], [-.45, 2.28], [-1.06, 2.3]],
    [[-.16, 1.74], [.38, 1.73], [.62, 2.02], [.5, 2.3], [-.45, 2.28], [-.46, 2.02]],
    [[.92, 1.68], [1.28, 1.65], [1.04, 2.28], [.5, 2.3], [.62, 2.02]],
  ],
};
// How far each stone lies turned on the sand. A big one lies as it will stand; one of the middle ones must be turned in its gap.
const TURNED = { big: [0, 0, 0], mid: [1.35, -1.6, 1.9], small: [.5, -.7, .9, -.4], top: [.1, -.07, -.12] };
const middle = corners => {
  let area = 0, x = 0, y = 0;
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % corners.length], k = ax * by - bx * ay; area += k; x += (ax + bx) * k; y += (ay + by) * k; });
  return { x: x / area / 3, y: y / area / 3, area: area / 2 };
};
export const WALL = Object.freeze(Object.entries(STONES).flatMap(([kind, list]) => list.map((corners, i) => {
  const c = middle(corners), shape = corners.map(([x, y]) => [x - c.x, y - c.y]);
  return Object.freeze({ kind, place: i, x: c.x, y: c.y, area: c.area, shape, turned: TURNED[kind][i], size: Math.max(...shape.map(p => Math.hypot(...p))) });
})));
// How high the middle of a stone is when it lies on the sand turned by `angle`.
export const lies = (stone, angle = stone.turned) => -Math.min(...stone.shape.map(([x, y]) => x * Math.sin(angle) + y * Math.cos(angle)));
// `follow`: how fast a stone goes after the finger. `drop`: how long it takes to sit down. `near`: from how far its place draws it in.
export const WEIGHT = Object.freeze({ big: { follow: 9, drop: .46, near: .5 }, mid: { follow: 15, drop: .34, near: .42 }, small: { follow: 26, drop: .2, near: .36 }, top: { follow: 12, drop: .4, near: .4 } });
export const PHASES = Object.freeze(["big", "mid", "small", "top"]);
// Turning a stone in its gap: degrees left, let go it turns back only a little, within `near` it falls into place.
export const TURN = Object.freeze({ near: 15, arm: 44 });
export const newTurn = angle => newCarry({ x: angle * 180 / Math.PI }, { x: 0 }, TURN.near);
// The gap a stone was let go over, when it is not its own: the index in `free` (places still empty), or -1.
export function wrongGap(at, own, free, near) {
  let best = -1, far = near;
  free.forEach((gap, i) => { if (gap.place === own) return; const d = Math.hypot(gap.x - at.x, gap.y - at.y); if (d < far) { far = d; best = i; } });
  return best;
}
// A stone that does not fit rocks to one side and the other, less each time, and then leaves the gap.
export const ROCK = Object.freeze({ time: .75, roll: .5 });
export const rockAt = age => { const u = clamp(age / ROCK.time, 0, 1); return .3 * Math.sin(u * Math.PI * 3) * (1 - .45 * u); };
// How far each stone on the top still stands out before it is pressed.
export const PROUD = Object.freeze([.24, .36, .3]);
export const proud = (pressed, i) => PROUD[i] * (1 - pressed) * (1 + .1 * seed(i));

// ---- The tank ----
// Hot water lies over cold. The hand's way through the water carries both along, and the two become one:
// `need` finger widths of stirring in a tank `across` of them wide, a tap counting for `tap`.
export const STIR = Object.freeze({ need: 78, across: 6.8, tap: 2.7, out: .35, most: .5, wide: 40, tall: 56 });
export const newStir = () => ({ way: 0, share: 0 });
// `moved` in finger widths, `inside`: the hand is in the water. True when the last of it is stirred in.
export function stirStep(stir, moved, taps, inside) {
  if (stir.share >= 1) return false;
  stir.way += Math.min(moved, STIR.most * 3) * (inside ? 1 : STIR.out) + taps * STIR.tap;
  stir.share = Math.min(1, stir.way / STIR.need);
  return stir.share >= 1;
}
// The water as a small sheet of cells: which way it runs (u, v) and how warm it is (heat, 1 hot, 0 cold), on a finer sheet.
export function newWater({ wide, tall } = STIR, fine = 2) {
  const n = wide * tall, w = wide * fine, h = tall * fine, heat = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) heat[y * w + x] = clamp((y / h - .5 - .012 * Math.sin(x / w * 9)) * 16 + .5, 0, 1);
  return { wide, tall, fine, w, h, u: new Float32Array(n), v: new Float32Array(n), u0: new Float32Array(n), v0: new Float32Array(n), p: new Float32Array(n), d: new Float32Array(n), heat, old: new Float32Array(w * h), mean: .5 };
}
// The hand at (x, y), as shares of the tank from its lower left corner, draws the water along by (dx, dy) of it in `dt`.
export function pushWater(s, x, y, dx, dy, dt, reach = .13) {
  const { wide, tall, u, v } = s, cx = x * wide, cy = y * tall, r = reach * wide, k = 1 / Math.max(dt, .004), top = 2.6;
  const vx = clamp(dx * k, -top, top) * wide, vy = clamp(dy * k, -top, top) * wide * (tall / wide);
  for (let j = Math.max(1, Math.floor(cy - r * 2)); j < Math.min(tall - 1, cy + r * 2); j++) for (let i = Math.max(1, Math.floor(cx - r * 2)); i < Math.min(wide - 1, cx + r * 2); i++) {
    const near = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (r * r)), at = j * wide + i;
    u[at] += (vx - u[at]) * near * .55;
    v[at] += (vy - v[at]) * near * .55;
  }
}
// A turn set going about a place, for a tap.
export function whirlWater(s, x, y, power, reach = .2) {
  const { wide, tall, u, v } = s, cx = x * wide, cy = y * tall, r = reach * wide;
  for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) {
    const a = i - cx, b = j - cy, near = Math.exp(-(a * a + b * b) / (r * r));
    u[j * wide + i] -= b * power * near;
    v[j * wide + i] += a * power * near;
  }
}
const sample = (f, w, h, x, y) => {
  x = clamp(x, 0, w - 1.001);
  y = clamp(y, 0, h - 1.001);
  const i = x | 0, j = y | 0, a = x - i, b = y - j, at = j * w + i;
  return (f[at] * (1 - a) + f[at + 1] * a) * (1 - b) + (f[at + w] * (1 - a) + f[at + w + 1] * a) * b;
};
// One moment of the water. `blend`: the share of what is left between a cell and the common warmth that is lost in it.
export function waterStep(s, dt, blend = 0) {
  const { wide, tall, fine, w, h, u, v, u0, v0, p, d } = s, slow = Math.exp(-dt * .9);
  u0.set(u);
  v0.set(v);
  for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) {
    const at = j * wide + i, x = i - u0[at] * dt, y = j - v0[at] * dt;
    u[at] = sample(u0, wide, tall, x, y) * slow;
    v[at] = sample(v0, wide, tall, x, y) * slow;
  }
  // Nothing goes through the glass, and what runs in must run out.
  for (let i = 0; i < wide; i++) { v[i] = v[(tall - 1) * wide + i] = 0; u[i] = u[wide + i]; u[(tall - 1) * wide + i] = u[(tall - 2) * wide + i]; }
  for (let j = 0; j < tall; j++) { u[j * wide] = u[j * wide + wide - 1] = 0; v[j * wide] = v[j * wide + 1]; v[j * wide + wide - 1] = v[j * wide + wide - 2]; }
  for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) { const at = j * wide + i; d[at] = (u[at + 1] - u[at - 1] + v[at + wide] - v[at - wide]) / 2; }
  for (let n = 0; n < 14; n++) {
    for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) { const at = j * wide + i; p[at] = (p[at - 1] + p[at + 1] + p[at - wide] + p[at + wide] - d[at]) / 4; }
    for (let i = 0; i < wide; i++) { p[i] = p[wide + i]; p[(tall - 1) * wide + i] = p[(tall - 2) * wide + i]; }
    for (let j = 0; j < tall; j++) { p[j * wide] = p[j * wide + 1]; p[j * wide + wide - 1] = p[j * wide + wide - 2]; }
  }
  for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) { const at = j * wide + i; u[at] -= (p[at + 1] - p[at - 1]) / 2; v[at] -= (p[at + wide] - p[at - wide]) / 2; }
  const { heat, old, mean } = s, keep = 1 - blend;
  old.set(heat);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = (x + .5) / fine - .5, gy = (y + .5) / fine - .5, k = dt * fine;
    const warm = sample(old, w, h, x - sample(u, wide, tall, gx, gy) * k, y - sample(v, wide, tall, gx, gy) * k);
    heat[y * w + x] = mean + (warm - mean) * keep;
  }
}
// How warm the water is about the bulb of the thermometer, 1 hot to 0 cold.
export function warmAt(s, x, y, reach = 3) {
  let sum = 0, n = 0;
  const cx = Math.round(x * s.w), cy = Math.round(y * s.h);
  for (let j = cy - reach; j <= cy + reach; j++) for (let i = cx - reach; i <= cx + reach; i++) if (i >= 0 && j >= 0 && i < s.w && j < s.h) { sum += s.heat[j * s.w + i]; n++; }
  return sum / n;
}
