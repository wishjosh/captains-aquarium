// What Jin wrote down in Palau, as small pictures for the wall of the room of light: the great wrasses counted by day, the sea cucumbers seen by
// night, and the marks of the challenges as they stand beside the lake in the notebook. Flat drawing with a pen. It only reads the record.
import { markPicture } from "./palau-frame-lake.mjs?v=kid66";
import { challenges } from "./palau-rules.mjs?v=kid66";
import { words } from "./palau-words.mjs?v=kid66";
import { paint } from "./palette.mjs?v=kid66";

const LOOK = paint.palauLight, W = 300, H = 210, seed = i => { const s = Math.sin(i * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); };
function leaf(draw) {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  pen.fillStyle = LOOK.frame;
  pen.beginPath(); pen.roundRect(2, 2, W - 4, H - 4, 26); pen.fill();
  pen.save();
  pen.beginPath(); pen.roundRect(15, 15, W - 30, H - 30, 16); pen.clip();
  draw(pen);
  pen.restore();
  return canvas;
}
const wash = (pen, [a, b]) => { const fill = pen.createLinearGradient(0, 15, 0, H - 15); fill.addColorStop(0, a); fill.addColorStop(1, b); pen.fillStyle = fill; pen.fillRect(0, 0, W, H); };
function number(pen, n) {
  pen.font = "800 74px system-ui, 'Malgun Gothic', sans-serif";
  pen.textAlign = "right"; pen.textBaseline = "alphabetic"; pen.lineJoin = "round";
  pen.lineWidth = 13; pen.strokeStyle = LOOK.frame; pen.strokeText(n, W - 30, H - 34);
  pen.fillStyle = LOOK.ink; pen.fillText(n, W - 30, H - 34);
}
// A great wrasse from the side: a deep body, a hump on the brow and thick lips.
function wrasse(pen, x, y, k) {
  pen.save(); pen.translate(x, y); pen.scale(k, k);
  pen.fillStyle = LOOK.fish;
  pen.beginPath(); pen.moveTo(-34, 0); pen.lineTo(-54, -15); pen.quadraticCurveTo(-49, 0, -54, 15); pen.closePath(); pen.fill();
  pen.beginPath(); pen.moveTo(-26, -13); pen.quadraticCurveTo(0, -33, 26, -20); pen.lineTo(22, -12); pen.closePath(); pen.fill();
  pen.beginPath(); pen.moveTo(-20, 13); pen.quadraticCurveTo(-4, 27, 9, 15); pen.closePath(); pen.fill();
  pen.beginPath(); pen.moveTo(-38, 0); pen.bezierCurveTo(-24, -20, 2, -25, 14, -22); pen.bezierCurveTo(22, -36, 46, -30, 41, -7); pen.bezierCurveTo(47, 1, 43, 10, 34, 13); pen.bezierCurveTo(12, 23, -22, 20, -38, 0); pen.fill();
  pen.fillStyle = LOOK.fishLow;
  pen.beginPath(); pen.moveTo(-32, 3); pen.bezierCurveTo(-12, 15, 16, 17, 36, 9); pen.bezierCurveTo(14, 22, -18, 18, -32, 3); pen.fill();
  pen.fillStyle = LOOK.lip; pen.beginPath(); pen.ellipse(41, 6, 5, 6.4, .2, 0, 7); pen.fill();
  pen.fillStyle = paint.foam; pen.beginPath(); pen.arc(27, -6, 6, 0, 7); pen.fill();
  pen.fillStyle = LOOK.ink; pen.beginPath(); pen.arc(28.4, -5.6, 3.4, 0, 7); pen.fill();
  pen.restore();
}
function cucumber(pen, x, y, k, turn) {
  pen.save(); pen.translate(x, y); pen.rotate(turn); pen.scale(k, k);
  pen.fillStyle = LOOK.cucumber; pen.beginPath(); pen.roundRect(-24, -9, 48, 18, 9); pen.fill();
  pen.fillStyle = LOOK.spot; for (let i = 0; i < 5; i++) { pen.beginPath(); pen.arc(-16 + 8 * i, i % 2 ? -3 : 2, 2.3, 0, 7); pen.fill(); }
  pen.restore();
}
// Places for `n` in rows that leave the corner of the number free.
function spots(n, across) {
  const rows = Math.ceil(n / across), out = [];
  for (let i = 0; i < n; i++) { const row = Math.floor(i / across), here = Math.min(across, n - row * across); out.push([(i % across + .5 + (row % 2 ? .3 : 0)) / (across + .35), rows === 1 ? .32 : row / (rows - 1), here]); }
  return out;
}
// [{ canvas, says }], from the left. What was never written down has no frame.
export function lightPictures(day) {
  const out = [];
  if (day.counted > 0) {
    const n = Math.min(day.counted, 12), across = n < 5 ? 2 : n < 10 ? 3 : 4, k = across === 2 ? 1 : across === 3 ? .8 : .62;
    out.push({ id: "count", says: words.counted(day.counted), canvas: leaf(pen => {
      wash(pen, LOOK.sea);
      for (const [i, [u, v]] of spots(n, across).entries()) wrasse(pen, 34 + u * 250, 46 + v * (n > across ? 84 : 60) + 5 * seed(i), k);
      number(pen, day.counted);
    }) });
  }
  if (Number.isInteger(day.seen)) out.push({ id: "seen", says: day.seen >= 8 ? words.seenAll : words.seen(day.seen), canvas: leaf(pen => {
    pen.fillStyle = LOOK.sand[0]; pen.fillRect(0, 0, W, H);
    pen.fillStyle = LOOK.star; for (let i = 0; i < 9; i++) { pen.beginPath(); pen.arc(24 + 250 * seed(i), 24 + 34 * seed(i + 9), 2 + seed(i + 3), 0, 7); pen.fill(); }
    pen.fillStyle = LOOK.sand[1]; pen.beginPath(); pen.moveTo(0, 84); pen.quadraticCurveTo(80, 60, 160, 76); pen.quadraticCurveTo(240, 92, W, 68); pen.lineTo(W, H); pen.lineTo(0, H); pen.fill();
    for (const [i, [u, v]] of spots(day.seen, day.seen < 7 ? 3 : 4).entries()) cucumber(pen, 22 + u * 252, 104 + v * 54 + 6 * seed(i + 5), day.seen < 7 ? 1.1 : .95, .9 * (seed(i) - .5));
    number(pen, day.seen);
  }) });
  const won = challenges.filter(id => day[id] === "found");
  out.push({ id: "marks", says: won.length ? won.map(id => words.marks[id]).join(". ") + "." : words.shut, canvas: leaf(pen => {
    pen.fillStyle = LOOK.sea[0]; pen.globalAlpha = .45; pen.fillRect(0, 0, W, H); pen.globalAlpha = 1;
    challenges.forEach((id, i) => pen.drawImage(markPicture(id, won.includes(id)), 62 + (i % 2) * 94, 21 + (i >> 1) * 86, 82, 82));
  }) });
  return out;
}
