// The way to the digital tank: one more card among the tanks, for a captain whose season at Ningaloo is over. It only reads the record.
import { finished, normalize } from "./ningaloo-rules.mjs?v=kid70";
import { film as words } from "./ningaloo-words.mjs?v=kid70";
import { sharkSide } from "./ningaloo-frame-pictures.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";

const LOOK = paint.ningaloo, W = 320, H = 104;
// The wall in small: a screen of panels with a whale shark on its way through it, and the sign of a film.
function drawn() {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  canvas.className = "land";
  canvas.style.objectFit = "cover";
  pen.fillStyle = paint.ningalooRoom.wall; pen.fillRect(0, 0, W, H);
  const water = pen.createLinearGradient(0, 10, 0, 92);
  water.addColorStop(0, LOOK.high); water.addColorStop(1, LOOK.deep);
  pen.fillStyle = paint.ningalooRoom.ink; pen.beginPath(); pen.roundRect(65, 8, 190, 84, 8); pen.fill();
  pen.save();
  pen.beginPath(); pen.roundRect(69, 12, 182, 76, 5); pen.clip();
  pen.fillStyle = water; pen.fillRect(69, 12, 182, 76);
  pen.drawImage(sharkSide(), 84, 5, 192, 90);
  pen.strokeStyle = LOOK.night; pen.globalAlpha = .3; pen.lineWidth = 1;
  for (const x of [129.5, 190.5]) { pen.beginPath(); pen.moveTo(x, 12); pen.lineTo(x, 88); pen.stroke(); }
  pen.beginPath(); pen.moveTo(69, 50.5); pen.lineTo(251, 50.5); pen.stroke();
  pen.restore();
  pen.fillStyle = paint.ningalooRoom.print; pen.beginPath(); pen.moveTo(76, 18); pen.lineTo(76, 30); pen.lineTo(86, 24); pen.fill();
  return canvas;
}
export function filmDoor(raw, before) {
  let record = null;
  try { record = normalize(JSON.parse(raw)); } catch { /* Nothing that can be read. */ }
  if (!record || !finished(record)) return null;
  const card = document.createElement("a"), view = document.createElement("span"), caption = document.createElement("span"), name = document.createElement("b"), place = document.createElement("span");
  card.id = "film-door";
  card.className = "key card";
  card.href = "ningaloo-film.html";
  view.className = "preview";
  view.setAttribute("aria-hidden", "true");
  view.append(drawn());
  caption.className = "caption";
  name.textContent = words.door;
  place.className = "tally";
  place.textContent = words.place;
  caption.append(name, place);
  card.append(view, caption);
  before.before(card);
  return card;
}
