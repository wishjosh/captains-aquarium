// The way to the dark window: one more card among the tanks, for a captain who has been to the floor of the trench. It only reads the record.
import { finished, normalize } from "./mariana-record.mjs?v=kid66";
import { windowWord } from "./mariana-words.mjs?v=kid66";
import { paint } from "./palette.mjs?v=kid66";

const LOOK = paint.mariana, W = 320, H = 104;
// The window in small: a screen in a dim room, and lights in it that belong to somebody.
function drawn() {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d"), room = pen.createLinearGradient(0, 0, 0, H), sea = pen.createLinearGradient(0, 8, 0, H - 18);
  canvas.width = W; canvas.height = H;
  canvas.className = "land";
  canvas.style.objectFit = "cover";
  room.addColorStop(0, LOOK.sky.nightLow); room.addColorStop(1, LOOK.sky.water[0]);
  pen.fillStyle = room; pen.fillRect(0, 0, W, H);
  const box = (x, y, w, h, r, fill) => { pen.fillStyle = fill; pen.beginPath(); pen.roundRect(x, y, w, h, r); pen.fill(); };
  // On a wide card its upper and lower edge are cut off: the screen stands well inside.
  box(146, 82, 28, 6, 0, LOOK.sub.steel); box(130, 87, 60, 5, 2, LOOK.sub.band);
  box(84, 14, 152, 69, 11, LOOK.sub.band);
  sea.addColorStop(0, LOOK.water[4][1]); sea.addColorStop(1, LOOK.water[4][2]);
  box(90, 20, 140, 57, 7, sea);
  const spot = (x, y, r, colour, core) => { const g = pen.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, core); g.addColorStop(.3, colour); g.addColorStop(1, colour + "00"); pen.fillStyle = g; pen.beginPath(); pen.arc(x, y, r * 3, 0, 7); pen.fill(); };
  for (let i = 0; i < 10; i++) spot(152 + i * 7.6, 50 - 16 * Math.sin(i * .3 + .3) + 2.5 * Math.sin(i * 1.7), 1.8, LOOK.chain.glow, LOOK.chain.core);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const v = i / 5, w = 11 * Math.sin(Math.PI * (.12 + .76 * v)); spot(124 + w * (k - 1.5) / 1.5, 35 + 31 * v, 1.4, LOOK.comb.glow, LOOK.comb.core); }
  spot(196, 64, 2.7, LOOK.angler.glow, LOOK.angler.core);
  // The sign of a film.
  pen.fillStyle = LOOK.sub.body; pen.beginPath(); pen.moveTo(96, 25); pen.lineTo(96, 35); pen.lineTo(104, 30); pen.fill();
  return canvas;
}
export function windowDoor(raw, before) {
  let record = null;
  try { record = normalize(JSON.parse(raw)); } catch { /* Nothing that can be read. */ }
  if (!record || !finished(record)) return null;
  const card = document.createElement("a"), view = document.createElement("span"), caption = document.createElement("span"), name = document.createElement("b"), place = document.createElement("span");
  card.id = "window-door";
  card.className = "key card";
  card.href = "mariana-window.html";
  view.className = "preview";
  view.setAttribute("aria-hidden", "true");
  view.append(drawn());
  caption.className = "caption";
  name.textContent = windowWord;
  place.className = "tally";
  place.textContent = "마리아나";
  caption.append(name, place);
  card.append(view, caption);
  before.before(card);
  return card;
}
