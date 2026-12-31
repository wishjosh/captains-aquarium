// The way into the room of light: one more card among the tanks, for a captain who has seen the whole day in Palau. It only reads the record.
import { finished, normalize } from "./palau-rules.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";

const LOOK = paint.palauLight, W = 320, H = 104;
// The room in small: the round, the sun beside it and the lights on their way there.
function drawn() {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  canvas.className = "land";
  canvas.style.objectFit = "cover";
  const back = pen.createRadialGradient(W / 2, H * .5, 30, W / 2, H * .5, W * .62), x = W / 2, y = H * .52, r = 45;
  back.addColorStop(0, LOOK.door[0]); back.addColorStop(1, LOOK.door[1]);
  pen.fillStyle = back; pen.fillRect(0, 0, W, H);
  const water = pen.createLinearGradient(x - r, y, x + r, y);
  water.addColorStop(0, LOOK.far[0]); water.addColorStop(1, LOOK.near[0]);
  pen.fillStyle = water; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill();
  let s = 5;
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647, dot = (x, y, r) => {
    pen.fillStyle = LOOK.dotRim; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill();
    pen.fillStyle = LOOK.dot; pen.beginPath(); pen.arc(x, y, r * .6, 0, 7); pen.fill();
  };
  for (let i = 0; i < 70; i++) { const u = dice() ** .5, v = (dice() + dice() - 1) * .8; dot(x - r * .7 + u * r * 1.25, y + v * r * Math.sqrt(1 - (u * 1.25 - .7) ** 2) * .95, 2.2 + 1.8 * dice()); }
  for (let i = 0; i < 16; i++) { const left = i % 2; dot(left ? 14 + 70 * dice() : W - 14 - 60 * dice(), 14 + (H - 28) * dice(), 1.6 + 2.4 * dice()); }
  pen.fillStyle = LOOK.sunRim; pen.beginPath(); pen.arc(x + r * .94, y - r * .36, 12, 0, 7); pen.fill();
  pen.fillStyle = LOOK.sun; pen.beginPath(); pen.arc(x + r * .94, y - r * .36, 9, 0, 7); pen.fill();
  return canvas;
}
export function lightDoor(raw, before) {
  let record = null;
  try { record = normalize(JSON.parse(raw)); } catch {}
  if (!record || !finished(record)) return null;
  const card = document.createElement("a"), view = document.createElement("span"), caption = document.createElement("span"), name = document.createElement("b"), place = document.createElement("span");
  card.id = "light-door";
  card.className = "key card";
  card.href = "palau-light.html";
  view.className = "preview";
  view.setAttribute("aria-hidden", "true");
  view.append(drawn());
  caption.className = "caption";
  name.textContent = "빛의 방";
  place.className = "tally";
  place.textContent = "팔라우";
  caption.append(name, place);
  card.append(view, caption);
  before.before(card);
  return card;
}
