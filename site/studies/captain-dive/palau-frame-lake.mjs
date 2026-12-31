// Sils' drawing of the lake through the day: four cells of one lake seen from above, east to the right, with the sun and the flock where they
// are at that time. The fourth is drawn by hand. Also the four small marks of the challenges. Flat drawing with a pen, for the notebook and the hand scenes.
import { paint } from "./palette.mjs?v=kid69";

const LOOK = paint.palauNote, seed = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export const CELL = Object.freeze({ w: 300, h: 190 });
// The rim of the lake: a long lake with bays, as [x, y] from 0 to 1.
const rim = Array.from({ length: 48 }, (_, i) => {
  const a = i / 48 * 2 * Math.PI, r = 1 + .07 * Math.sin(3 * a + .6) + .05 * Math.sin(5 * a + 2) + .03 * Math.cos(7 * a);
  return [.5 + .405 * r * Math.cos(a), .53 + .345 * r * Math.sin(a)];
});
export const inLake = (x, y) => ((x - .5) / .37) ** 2 + ((y - .53) / .3) ** 2 < 1;
// Where the flock is: its middle, how far it spreads, and how many dots. `lean`: along the shade of the shore it has come to.
const FLOCK = { morning: { x: .75, y: .53, w: .06, h: .22, n: 34 }, noon: { x: .52, y: .55, w: .13, h: .14, n: 30 }, afternoon: { x: .26, y: .53, w: .06, h: .22, n: 34 } };
const SUN = { morning: [.9, .17], noon: [.5, .1], afternoon: [.1, .17] };
// The place of dot `i` at a time of the day from 0 (morning) to 2 (afternoon) and on to 3 (night): the picture book of the four cells runs over it.
export function flockAt(i, t, dots) {
  const cells = ["morning", "noon", "afternoon"], from = Math.min(2, Math.floor(t)), k = Math.min(1, Math.max(0, t - from)), s = k * k * (3 - 2 * k);
  const at = cell => { const f = FLOCK[cell], a = i * 2.39996, r = Math.sqrt((i + .5) / 34); return [f.x + f.w * r * Math.cos(a) * 1.3, f.y + f.h * r * Math.sin(a)]; };
  const night = () => { const d = dots?.length ? dots[i % dots.length] : null; return d && i < dots.length ? [d[0] / 99, d[1] / 99] : d ? [clampIn(d[0] / 99 + .09 * (seed(i) - .5)), d[1] / 99 + .1 * (seed(i + 40) - .5)] : [.5 + .32 * (2 * seed(i) - 1), .53 + .22 * (2 * seed(i + 9) - 1)]; };
  const a = at(cells[from]), b = from < 2 ? at(cells[from + 1]) : night();
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
}
const clampIn = x => Math.max(.16, Math.min(.84, x));
function path(pen, w, h, grow = 0) {
  pen.beginPath();
  rim.forEach(([x, y], i) => { const px = (x + (x - .5) * grow) * w, py = (y + (y - .53) * grow) * h; if (i) pen.lineTo(px, py); else pen.moveTo(px, py); });
  pen.closePath();
}
function dot(pen, x, y, r) {
  pen.fillStyle = LOOK.flockRim;
  pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill();
  pen.fillStyle = LOOK.flock;
  pen.beginPath(); pen.arc(x, y - r * .12, r * .74, 0, 7); pen.fill();
}
export function sunAt(t) {
  // From the east over the top to the west, then under the rim.
  const a = Math.PI * (.12 + .38 * Math.min(2, t));
  return t > 2.35 ? null : [.5 + .42 * Math.cos(a), .27 - .18 * Math.sin(a) + Math.max(0, t - 2) * .6];
}
// Draws the lake at a time `t` (0 morning, 1 noon, 2 afternoon, 3 night). `dots`: what was drawn into the last cell. `empty`: nothing but the lake.
export function drawLake(pen, w, h, t, { dots, empty = false, flock = 34 } = {}) {
  const u = w / CELL.w, dark = Math.max(0, Math.min(1, (t - 2) * 1.4));
  pen.save();
  pen.fillStyle = LOOK.paper;
  pen.fillRect(0, 0, w, h);
  // The woods about it: round tufts in three greens.
  for (let i = 0; i < 64; i++) {
    const [x, y] = rim[(i * 3) % 48], out = 1.12 + .13 * seed(i), px = (.5 + (x - .5) * out) * w, py = (.53 + (y - .53) * out) * h;
    pen.fillStyle = LOOK.rim[i % 3];
    pen.beginPath(); pen.arc(px, py, (10 + 7 * seed(i + 5)) * u, 0, 7); pen.fill();
  }
  path(pen, w, h);
  pen.save();
  pen.clip();
  const water = t < .5 ? LOOK.water : t < 1.5 ? LOOK.noon : t < 2.5 ? LOOK.late : LOOK.dark, fill = pen.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, water[0]);
  fill.addColorStop(1, water[1]);
  pen.fillStyle = fill;
  pen.fillRect(0, 0, w, h);
  if (dark && t < 2.5) { pen.globalAlpha = dark; pen.fillStyle = LOOK.dark[1]; pen.fillRect(0, 0, w, h); pen.globalAlpha = 1; }
  // The shade of the woods lies on the side the sun stands on.
  if (t < 2.4) {
    const side = t < .75 ? 1 : t > 1.25 ? -1 : 0;
    if (side) {
      pen.globalAlpha = .42;
      pen.fillStyle = LOOK.shade;
      pen.beginPath();
      const edge = side > 0 ? .815 : .185;
      pen.moveTo(side > 0 ? w : 0, 0);
      for (let i = 0; i <= 14; i++) pen.lineTo((edge + .018 * Math.sin(i * 2.3)) * w, i / 14 * h);
      pen.lineTo(side > 0 ? w : 0, h);
      pen.fill();
      pen.globalAlpha = 1;
    }
  }
  pen.restore();
  pen.lineWidth = 2.4 * u;
  pen.strokeStyle = LOOK.line;
  pen.globalAlpha = .5;
  path(pen, w, h);
  pen.stroke();
  pen.globalAlpha = 1;
  const sun = sunAt(t);
  if (sun) {
    pen.fillStyle = LOOK.sunRim;
    pen.beginPath(); pen.arc(sun[0] * w, sun[1] * h, 15 * u, 0, 7); pen.fill();
    pen.fillStyle = LOOK.sun;
    pen.beginPath(); pen.arc(sun[0] * w, sun[1] * h, 12 * u, 0, 7); pen.fill();
  } else for (let i = 0; i < 9; i++) {
    pen.fillStyle = LOOK.sun;
    pen.beginPath(); pen.arc((.05 + .9 * seed(i + 2)) * w, (.045 + .1 * seed(i + 21)) * h, (1.6 + 1.6 * seed(i)) * u, 0, 7); pen.fill();
  }
  if (!empty) for (let i = 0; i < flock; i++) { const [x, y] = flockAt(i, t, dots); dot(pen, x * w, y * h, 4.6 * u); }
  pen.restore();
}
export const cellTime = Object.freeze({ morning: 0, noon: 1, afternoon: 2, night: 3 });
export function lakeCell(cell, { dots, known = true, scale = 1 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = CELL.w * 2 * scale;
  canvas.height = CELL.h * 2 * scale;
  const pen = canvas.getContext("2d");
  drawLake(pen, canvas.width, canvas.height, cellTime[cell], { empty: !known, dots, flock: cell === "night" ? Math.max(dots?.length ?? 0, 12) : 34 });
  if (!known) { pen.globalAlpha = .55; pen.fillStyle = LOOK.paper; pen.fillRect(0, 0, canvas.width, canvas.height); }
  return canvas;
}

// The marks of the challenges, each in a round of 40 units: a grazed way, a school kept whole, calm rings, a mandarinfish in its cleft.
const line = (pen, points) => { pen.beginPath(); points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.stroke(); };
const fish = (pen, x, y, k, way = 1) => { pen.beginPath(); pen.ellipse(x, y, 5.4 * k, 3 * k, 0, 0, 7); pen.fill(); pen.beginPath(); pen.moveTo(x - 4.4 * k * way, y); pen.lineTo(x - 8.6 * k * way, y - 3 * k); pen.lineTo(x - 8.6 * k * way, y + 3 * k); pen.fill(); };
const drawn = {
  trail(pen) {
    pen.strokeStyle = LOOK.grass;
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) { const y = 34 - i * 3.6, x = 20 + 5 * Math.sin(y * .22) + side * 6.5; line(pen, [[x, y], [x + side * 2.4, y - 5]]); }
    pen.strokeStyle = LOOK.soft;
    pen.lineWidth = 5;
    line(pen, Array.from({ length: 12 }, (_, i) => [20 + 5 * Math.sin((35 - i * 2.7) * .22), 35 - i * 2.7]));
  },
  whole(pen) { pen.fillStyle = LOOK.fish; [[14, 12], [25, 10], [10, 20], [21, 19], [31, 18], [16, 28], [27, 27]].forEach(([x, y]) => fish(pen, x + 1, y, .82)); },
  still(pen) { pen.strokeStyle = LOOK.calm; for (const r of [5, 10, 15]) { pen.globalAlpha = 1 - r * .035; pen.beginPath(); pen.ellipse(20, 21, r, r * .62, 0, 0, 7); pen.stroke(); } },
  mandarin(pen) { pen.fillStyle = LOOK.tiny; fish(pen, 21, 21, 1.9); pen.strokeStyle = LOOK.tinyMark; pen.lineWidth = 1.7; for (const x of [15, 20, 25]) line(pen, [[x, 17.4], [x + 1.6, 20], [x - .6, 22], [x + 1, 24.8]]); },
};
export function markPicture(id, won) {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  canvas.width = canvas.height = 120;
  pen.scale(3, 3);
  pen.lineCap = pen.lineJoin = "round";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(20, 20, 18.6, 0, 7);
  if (won) { pen.fillStyle = LOOK.paper; pen.fill(); pen.strokeStyle = LOOK.sun; pen.stroke(); drawn[id](pen); }
  else { pen.strokeStyle = LOOK.soft; pen.setLineDash([1, 4]); pen.stroke(); }
  return canvas;
}
