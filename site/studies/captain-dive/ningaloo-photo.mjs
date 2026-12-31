// The picture Dr Morgan sent at the end of the day in Palau: nothing but white dots on dark blue. It is the left flank of the whale shark that is met at
// the farewell, drawn from its own spots and its own great scar, so that whoever holds the one to the other finds each in its place. Also the flanks on paper in the notebook.
import { girth, spotsOf } from "./ningaloo-spots.mjs?v=kid73";
import { flankScars, RIM, SCARS } from "./ningaloo-scars.mjs?v=kid73";
import { LEFT, PHOTO } from "./ningaloo-cast.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";

const FROM = .235, TO = .522; // the part of the body behind the gills, in body lengths: there whale sharks are told apart
/** The flank of pattern `number` in the box, head to the left. `figure`: with the line that joins its large spots. `scars`: their names, if not those it wears this year. */
export function flank(pen, x, y, w, h, number, { figure = false, look = paint.palauPhoto, side = LEFT, scars } = {}) {
  const { dots, bars, stars } = spotsOf(number, side), k = w / (TO - FROM), at = (u, v) => [x + (u - FROM) * k, y + v * girth(u) * k - .02 * k];
  const back = pen.createLinearGradient(x, y, x + w, y + h);
  back.addColorStop(0, look.high);
  back.addColorStop(1, look.low);
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
  pen.clip();
  pen.fillStyle = back;
  pen.fillRect(x, y, w, h);
  // The pale lines between the dots are only just to be seen.
  pen.strokeStyle = look.dot;
  pen.globalAlpha = .13;
  pen.lineWidth = Math.max(1, .0032 * k);
  for (const b of bars) {
    pen.beginPath();
    for (let i = 0; i <= 8; i++) { const v = b.from + (b.to - b.from) * i / 8, p = at(b.u + b.lean * v + .0035 * Math.sin(v * 17 + b.wave), v); if (i) pen.lineTo(...p); else pen.moveTo(...p); }
    pen.stroke();
  }
  pen.globalAlpha = 1;
  pen.fillStyle = look.dot;
  for (const d of dots) { const [px, py] = at(d.u, d.v), r = d.r * k; if (px < x - r || px > x + w + r) continue; pen.beginPath(); pen.arc(px, py, r, 0, 7); pen.fill(); }
  // Its scars lie over the dots, as they do on the living one. In the photo alone they are only a paler trace: at first it is taken for a sky.
  pen.lineCap = pen.lineJoin = "round";
  const worn = scars ? scars.flatMap(name => (SCARS[name].lines ?? []).map(line => ({ line, wide: SCARS[name].wide }))) : flankScars(number, side);
  for (const { line, wide } of worn) for (const [tone, more, alpha] of figure ? [[look.low, RIM * 2, .9], [paint.ningaloo.shark.mark, 0, .95]] : [[look.dot, 0, .46]]) {
    const half = Math.max(...wide) + more, edge = [];
    for (const way of [1, -1]) for (let i = 0; i < line.length; i++) {
      const j = way > 0 ? i : line.length - 1 - i, [x0, y0] = at(...line[Math.max(0, j - 1)]), [x1, y1] = at(...line[Math.min(line.length - 1, j + 1)]), long = Math.hypot(x1 - x0, y1 - y0) || 1, r = ((wide[j] ?? half) + more) * k * way, [px, py] = at(...line[j]);
      edge.push([px - (y1 - y0) / long * r, py + (x1 - x0) / long * r]);
    }
    pen.fillStyle = tone;
    pen.globalAlpha = alpha;
    pen.beginPath();
    edge.forEach((p, i) => { if (i) pen.lineTo(...p); else pen.moveTo(...p); });
    pen.closePath();
    pen.fill();
  }
  pen.globalAlpha = 1;
  if (figure) {
    pen.strokeStyle = pen.fillStyle = paint.ningaloo.shark.star;
    pen.lineWidth = Math.max(1.5, .0045 * k);
    pen.lineJoin = pen.lineCap = "round";
    pen.beginPath();
    stars.forEach((id, i) => { const p = at(dots[id].u, dots[id].v); if (i) pen.lineTo(...p); else pen.moveTo(...p); });
    pen.stroke();
    for (const id of stars) { const [px, py] = at(dots[id].u, dots[id].v); pen.beginPath(); pen.arc(px, py, dots[id].r * k * 1.1, 0, 7); pen.fill(); }
  }
  pen.restore();
}
export function morganPicture() {
  const canvas = document.createElement("canvas");
  canvas.className = "far-photo";
  canvas.width = 600;
  canvas.height = 380;
  flank(canvas.getContext("2d"), 0, 0, 600, 380, PHOTO);
  return canvas;
}
