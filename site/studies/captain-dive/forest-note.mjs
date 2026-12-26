// The kelp forest in the notebook: how often it was looked after, the small picture of the
// rock, who came, and the leaf lengths. It uses the notebook's own frames.
import { beds, FIELD, forestStore, guests as guestList, isGrown, sites, stones, words } from "./forest-rules.mjs?v=kid49";
import { paint } from "./palette.mjs?v=kid49";

// ---- The small picture of the rock: green where kelp stands ----
// `fresh`: places that came up just now, drawn brighter. North (the open sea) is up, as on the screen.
export function drawForestMap(canvas, record, fresh = []) {
  const ink = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
  const span = { x: 8.6, far: -14.2, near: 4.8 }, pad = w * .04;
  const sx = (w - pad * 2) / (span.x * 2), sz = (h - pad * 2) / (span.near - span.far), unit = Math.min(sx, sz);
  const at = p => [w / 2 + p.x * unit, pad + (p.z - span.far) * unit + (h - pad * 2 - (span.near - span.far) * unit) / 2];
  ink.clearRect(0, 0, w, h);
  ink.fillStyle = paint.surface;
  ink.fillRect(0, 0, w, h);
  // The pale rock.
  const [left, top] = at({ x: -8.3, z: span.far + .4 }), [right, low] = at({ x: 8.3, z: span.near - .4 });
  ink.fillStyle = paint.paper;
  ink.strokeStyle = paint.stone[2];
  ink.lineWidth = Math.max(1.5, w / 150);
  ink.beginPath();
  ink.roundRect(left, top, right - left, low - top, unit * 2.2);
  ink.fill();
  ink.stroke();
  const dot = (p, radius, color) => {
    const [x, y] = at(p);
    ink.fillStyle = color;
    ink.beginPath();
    ink.arc(x, y, radius * unit, 0, Math.PI * 2);
    ink.fill();
  };
  // The stones that stand on the rock: no kelp grows on those.
  ink.fillStyle = paint.stone[1];
  for (const [x, z, rx, rz] of stones) {
    if (Math.abs(x) > FIELD.x || z > FIELD.near || z < FIELD.far) continue;
    const [cx, cy] = at({ x, z });
    ink.beginPath();
    ink.ellipse(cx, cy, rx * unit, rz * unit, 0, 0, Math.PI * 2);
    ink.fill();
  }
  const bright = new Set(fresh);
  for (const site of sites) if (isGrown(record, site.i) && !bright.has(site.i)) dot(site, .74 * site.size, paint.kelp[0]);
  for (const site of sites) if (bright.has(site.i)) dot(site, .78 * site.size, paint.weed[0]);
  for (const bed of beds) dot(bed, .74, paint.kelp[2]);
  for (const site of sites) if (isGrown(record, site.i) && !bright.has(site.i)) dot(site, .3, paint.kelp[1]);
  // Who has come: a small fish in each one's own colours (the colours a child knows the fish by, kept as they are).
  const coats = { 0: ["#948774", "#735247"], 5: ["#2685eb", "#ffda39"], 7: ["#2b485c", "#223547"], 3: ["#e9e4d4", "#2a2d33"] };
  for (const guest of record.guests) {
    const [x, y] = at(guest), r = unit * .95, [body, tail] = coats[guest.s] ?? [paint.butter, paint.coral];
    ink.fillStyle = tail;
    ink.beginPath();
    ink.moveTo(x - r * .7, y);
    ink.lineTo(x - r * 1.6, y - r * .7);
    ink.lineTo(x - r * 1.6, y + r * .7);
    ink.fill();
    ink.fillStyle = body;
    ink.strokeStyle = paint.text;
    ink.lineWidth = Math.max(1, w / 240);
    ink.beginPath();
    ink.ellipse(x, y, r, r * .66, 0, 0, Math.PI * 2);
    ink.fill();
    ink.stroke();
    ink.fillStyle = paint.paper;
    ink.beginPath();
    ink.arc(x + r * .42, y - r * .12, r * .3, 0, Math.PI * 2);
    ink.fill();
    ink.stroke();
    ink.fillStyle = paint.text;
    ink.beginPath();
    ink.arc(x + r * .48, y - r * .12, r * .13, 0, Math.PI * 2);
    ink.fill();
  }
}
export const guestName = s => guestList.find(g => g.s === s)?.name ?? "";

function loadStyles() {
  if (document.querySelector('link[href^="forest-note.css"]')) return;
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = "forest-note.css?v=kid49";
  document.head.append(sheet);
}
const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
};
// The lengths of one kelp, oldest first: "15cm → 21cm".
export const lengthRows = record => Object.values(record.lengths)
  .sort((a, b) => a[0][0] - b[0][0])
  .map((list, i) => `잰 감태 ${i + 1}: ` + list.map(pair => pair[1] + "cm").join(" → "));
// The page after chapter four's, once the forest has been looked after at least once.
export function forestNotePage(storage) {
  const store = forestStore(storage), record = store.read();
  if (!record.jobs) return null;
  loadStyles();
  const page = make("section", "forest-note"), map = make("canvas", "forest-map");
  map.width = 344;
  map.height = 380;
  map.setAttribute("role", "img");
  map.setAttribute("aria-label", "하얀 바위에 감태가 퍼진 그림");
  drawForestMap(map, record);
  page.append(make("h2", "", words.title), make("p", "compare-progress", words.visits(record.visits)), map);
  const shots = record.guests.map(guest => [guest, store.photo(guest.s)]).filter(pair => pair[1]);
  if (shots.length) {
    const pair = make("div", "compare-pictures");
    for (const [guest, photo] of shots) {
      const figure = make("figure"), frame = make("div", "compare-photo"), image = new Image();
      image.onerror = () => image.remove();
      image.src = photo;
      image.alt = "";
      frame.append(image);
      figure.append(frame, make("figcaption", "", guestName(guest.s)));
      pair.append(figure);
    }
    page.append(pair);
  }
  const rows = lengthRows(record);
  if (rows.length) {
    const list = make("ul", "forest-lengths");
    for (const row of rows) list.append(make("li", "", row));
    page.append(list);
  }
  page.append(make("p", "", words.note));
  return page;
}
