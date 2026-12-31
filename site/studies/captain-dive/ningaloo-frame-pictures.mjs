// What the notebook of Ningaloo draws itself: the whale shark from its side with the places he has seen, the calendars of the years, the marks of the
// challenges, and the leaves that change hands. Everything about a whale shark comes from its own spots and outline.
import { along, BELLY, TOP } from "./ningaloo-shark.mjs?v=kid70";
import { spotsOf } from "./ningaloo-spots.mjs?v=kid70";
import { flankScars, wears, RIM } from "./ningaloo-scars.mjs?v=kid70";
import { flank } from "./ningaloo-photo.mjs?v=kid70";
import { wallOf } from "./ningaloo3-calendar-rules.mjs?v=kid70";
import { LEFT, VISITOR } from "./ningaloo-cast.mjs?v=kid70";
import { PATTERNS } from "./yaeyama3-patterns.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";

const LOOK = paint.ningaloo, SKIN = LOOK.shark, ROOM = paint.ningalooRoom, { PI, sin, cos, min, max } = Math;
function sheet(w, h, name) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  if (name) canvas.className = name;
  canvas.setAttribute("aria-hidden", "true");
  return [canvas, canvas.getContext("2d")];
}
const shape = (pen, points) => { pen.beginPath(); points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.closePath(); };

// ---- The whale shark from its left side, head to the left ----
const W = 640, H = 300, LONG = 500, X = 78, Y = 136;
const steps = Array.from({ length: 21 }, (_, i) => i / 20 * .93), x = u => X + u * LONG;
const height = (u, v) => { const c = cos(v * PI); return Y - (c > 0 ? c * along(TOP, u) : c * along(BELLY, u)) * LONG * 1.12; };
const body = [...steps.map(u => [x(u), height(u, 0)]), ...steps.toReversed().map(u => [x(u), height(u, 1)])];
// Fins as they stand: the great one on its back, the small one behind it, the breast fin, the small ones under the tail, and the tail itself.
const fins = {
  back: [[.405, 0, 0], [.47, 0, -.086], [.505, 0, -.082], [.487, 0, -.03], [.52, 0, 0]], small: [[.69, 0, 0], [.725, 0, -.034], [.745, 0, -.032], [.745, 0, 0]],
  breast: [[.235, .66, 0], [.33, 1, .115], [.362, 1, .122], [.345, .8, .02]], under: [[.6, 1, -.006], [.64, 1, .034], [.655, 1, .03], [.648, 1, -.004]], last: [[.735, 1, -.004], [.768, 1, .026], [.78, 1, .022], [.774, 1, 0]],
  tail: [[.9, 0, 0], [1.02, 0, -.15], [1.05, 0, -.152], [.985, .5, -.02], [1.02, 1, .066], [.995, 1, .07], [.9, 1, 0]],
};
// Where the tip of its great fin is gone, as on the living one.
const torn = [[.452, 0, -.062], [.47, 0, -.049], [.482, 0, -.053], [.494, 0, -.044]], whether = wears(VISITOR, "fin");
if (whether) fins.back = [fins.back[0], ...torn, ...fins.back.slice(3)];
const fin = list => list.map(([u, v, off]) => [x(u), height(min(u, .93), v) + off * LONG]);
// Where each sight lies: along the body, how far down from its spine, and how much of it is lit.
export const PLACES = Object.freeze({ eye: [.062, .5, .062], gill: [.2, .46, .075], spots: [.375, .33, .118], remora: [.565, .76, .08], scar: [.955, .1, .1], fish: [-.062, .5, .062] });
function whole(pen) {
  const { dots, bars } = spotsOf(VISITOR, LEFT);
  for (const name of ["breast", "back", "small", "under", "last", "tail"]) {
    pen.fillStyle = name === "breast" || name === "under" ? SKIN.back : SKIN.dome;
    shape(pen, fin(fins[name]));
    pen.fill();
  }
  // Facets from the back down to the belly.
  for (let i = 1; i < steps.length; i++) for (const [a, b, tone] of [[0, .3, SKIN.back], [.3, .52, SKIN.dome], [.52, .66, SKIN.back], [.66, 1, i % 2 ? SKIN.belly : SKIN.bellyShade]]) {
    const [p, q] = [steps[i - 1], steps[i]];
    pen.fillStyle = tone;
    shape(pen, [[x(p) - .5, height(p, a)], [x(q) + .5, height(q, a)], [x(q) + .5, height(q, b) + .7], [x(p) - .5, height(p, b) + .7]]);
    pen.fill();
  }
  pen.strokeStyle = SKIN.bar;
  pen.globalAlpha = .4;
  pen.lineWidth = 1.6;
  for (const b of bars) { pen.beginPath(); for (let i = 0; i <= 6; i++) { const v = b.from + (min(b.to, .6) - b.from) * i / 6; pen[i ? "lineTo" : "moveTo"](x(b.u + b.lean * v), height(b.u, v)); } pen.stroke(); }
  pen.globalAlpha = 1;
  pen.fillStyle = SKIN.dot;
  for (const d of dots) { const r = d.r * LONG * 1.1; pen.beginPath(); pen.ellipse(x(d.u), height(d.u, d.v), r, r * max(.5, sin(d.v * PI)), 0, 0, 7); pen.fill(); }
  // Its scars: first the dark rim, then the healed skin.
  pen.lineCap = pen.lineJoin = "round";
  for (const { line, wide } of flankScars(VISITOR, LEFT)) for (const [tone, more] of [[SKIN.markEdge, RIM * 2.4], [SKIN.mark, 0]]) for (let i = 1; i < line.length; i++) {
    pen.strokeStyle = tone; pen.lineWidth = max(1.6, (wide[i - 1] + (wide[i] ?? 0) + more) * LONG);
    pen.beginPath(); pen.moveTo(x(line[i - 1][0]), height(...line[i - 1])); pen.lineTo(x(line[i][0]), height(...line[i])); pen.stroke();
  }
  if (whether) { pen.strokeStyle = SKIN.mark; pen.lineWidth = 3.4; pen.beginPath(); fin(torn).forEach((p, i) => pen[i ? "lineTo" : "moveTo"](...p)); pen.stroke(); }
  // Mouth, eye, gills.
  pen.strokeStyle = SKIN.mouth;
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(x(.002), height(0, .62)); pen.lineTo(x(.05), height(.05, .68)); pen.stroke();
  pen.lineWidth = 3.4;
  for (let i = 0; i < 5; i++) { const u = .172 + i * .0155; pen.beginPath(); pen.moveTo(x(u), height(u, .36)); pen.quadraticCurveTo(x(u + .006), height(u, .5), x(u - .001), height(u, .62)); pen.stroke(); }
  pen.fillStyle = SKIN.belly; pen.beginPath(); pen.arc(x(.062), height(.062, .5), 8.5, 0, 7); pen.fill();
  pen.fillStyle = SKIN.mouth; pen.beginPath(); pen.arc(x(.059), height(.062, .5), 5.2, 0, 7); pen.fill();
  pen.fillStyle = SKIN.belly; pen.beginPath(); pen.arc(x(.056), height(.062, .47), 1.9, 0, 7); pen.fill();
  // The healed scar on the tail, the sucker fish, the small yellow ones before its head.
  pen.strokeStyle = SKIN.scar; pen.lineWidth = 6;
  pen.beginPath(); pen.moveTo(x(.965), height(.93, 0) - 44); pen.lineTo(x(.99), height(.93, 0) - 30); pen.stroke();
  const swimmer = (cx, cy, k, tone, dark) => { pen.fillStyle = tone; pen.beginPath(); pen.ellipse(cx, cy, 13 * k, 5.4 * k, 0, 0, 7); pen.fill(); shape(pen, [[cx + 10 * k, cy], [cx + 19 * k, cy - 6 * k], [cx + 19 * k, cy + 6 * k]]); pen.fill();
    pen.strokeStyle = dark; pen.lineWidth = 2; return [cx, cy]; };
  { const [cx, cy] = swimmer(x(.565), height(.565, .8), 1.5, paint.ningaloo.remora.back, paint.ningaloo.remora.stripe); pen.beginPath(); pen.moveTo(cx - 17, cy); pen.lineTo(cx + 22, cy); pen.stroke(); }
  for (const [dx, dy, k] of [[-.052, -14, .95], [-.075, 4, 1.05], [-.045, 18, .85]]) { const [cx, cy] = swimmer(x(dx), Y + dy, k, LOOK.fry.body, LOOK.fry.bar); for (const s of [-5, 1, 7]) { pen.beginPath(); pen.moveTo(cx + s * k, cy - 4 * k); pen.lineTo(cx + s * k, cy + 4 * k); pen.stroke(); } }
}
/** The whole of it on nothing, as it lies in the map: 640 by 300. */
export function sharkSide() { const [canvas, pen] = sheet(W, H); whole(pen); return canvas; }
/** `sights`: what he has seen of it. The rest of the body stays a shadow in the water, with a question where something is still to be seen. */
export function sideMap(sights = []) {
  const [canvas, pen] = sheet(W, H, "side-map"), water = pen.createLinearGradient(0, 0, 0, H), all = Object.keys(PLACES).every(id => sights.includes(id));
  water.addColorStop(0, LOOK.reef);
  water.addColorStop(1, LOOK.deep);
  pen.fillStyle = water;
  pen.fillRect(0, 0, W, H);
  pen.fillStyle = LOOK.lump;
  for (const list of [body, ...Object.values(fins).map(fin)]) { shape(pen, list); pen.fill(); }
  const lit = Object.entries(PLACES).filter(([id]) => sights.includes(id)), at = ([u, v]) => [x(u), height(min(max(u, 0), .93), v)];
  if (lit.length) {
    pen.save();
    if (!all) { pen.beginPath(); for (const [, place] of lit) { const [cx, cy] = at(place), r = place[2] * LONG * 1.25; pen.moveTo(cx + r, cy); pen.arc(cx, cy, r, 0, 7); } pen.clip(); }
    whole(pen);
    pen.restore();
  }
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = "800 24px system-ui, sans-serif";
  for (const [id, place] of Object.entries(PLACES)) {
    if (sights.includes(id)) continue;
    const [cx, cy] = at(place);
    pen.fillStyle = LOOK.dusk; pen.globalAlpha = .55; pen.beginPath(); pen.arc(cx, cy, 19, 0, 7); pen.fill(); pen.globalAlpha = 1;
    pen.fillStyle = SKIN.belly; pen.fillText("?", cx, cy + 1);
  }
  return canvas;
}

// ---- The years ----
const PRINT = { w: 132, h: 96 };
// The older a photograph, the fewer scars it shows: just those of the photograph of that year on Joey's wall.
const { cord, sent, mine } = wallOf(), wall = [...cord, sent, mine];
export const scarsIn = (number, ago) => { const one = wall.find(photo => photo.pattern === number && photo.ago === ago); return one?.order.slice(0, one.marks); };
function print(pen, px, py, number, ago, turn = 0) {
  const { w, h } = PRINT;
  pen.save();
  pen.translate(px + w / 2, py + h / 2);
  pen.rotate(turn);
  pen.fillStyle = ROOM.shade; pen.globalAlpha = .25; pen.fillRect(-w / 2 + 3, -h / 2 + 5, w, h); pen.globalAlpha = 1;
  pen.fillStyle = ROOM.print; pen.fillRect(-w / 2, -h / 2, w, h);
  flank(pen, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, number, { figure: true, scars: scarsIn(number, ago) });
  pen.restore();
}
/** One year of a calendar: with a photo of `number`, `empty` with a question nobody can answer, or blank for the year to come. */
export function yearCell({ number, ago = 0, empty = false }) {
  const [canvas, pen] = sheet(160, 122, "year-print");
  pen.fillStyle = ROOM.slot;
  pen.fillRect(4, 4, 152, 114);
  pen.strokeStyle = ROOM.slotEdge;
  pen.lineWidth = 2.5;
  pen.setLineDash([7, 6]);
  pen.strokeRect(4, 4, 152, 114);
  pen.setLineDash([]);
  if (number) print(pen, 14, 13, number, ago, (number * 13 % 7 - 3) * .008);
  else if (empty) {
    pen.fillStyle = ROOM.note; pen.fillRect(46, 25, 70, 70);
    pen.fillStyle = ROOM.ink; pen.font = "800 44px system-ui, sans-serif"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText("?", 81, 62);
  }
  return canvas;
}

// ---- The marks of the challenges, each in a round of 40 units: a crawl with its flippers one after the other, a bundle of photos, a still band of water ----
const drawn = {
  loggerhead(pen) {
    pen.strokeStyle = paint.ningalooShore.morning.redDark;
    pen.beginPath(); pen.moveTo(20, 35); pen.quadraticCurveTo(16, 21, 21, 5); pen.stroke();
    pen.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, cy = 33 - i * 5, cx = 19 + s * 6; pen.beginPath(); pen.moveTo(cx, cy); pen.lineTo(cx + s * 5, cy - 3.4); pen.stroke(); }
  },
  bundle(pen) {
    for (const [dx, dy, a] of [[-3, 2, -.22], [2, 0, .14], [0, -1, -.03]]) {
      pen.save(); pen.translate(20 + dx, 20 + dy); pen.rotate(a);
      pen.fillStyle = ROOM.print; pen.fillRect(-10, -7.5, 20, 15); pen.strokeStyle = ROOM.soft; pen.lineWidth = .8; pen.strokeRect(-10, -7.5, 20, 15);
      pen.fillStyle = SKIN.back; pen.fillRect(-8, -5.5, 16, 11); pen.restore();
    }
    pen.fillStyle = pen.strokeStyle = SKIN.star; pen.lineWidth = 1;
    const at = [[14, 21], [18, 17], [22, 20], [26, 16]];
    pen.beginPath(); at.forEach((p, i) => i ? pen.lineTo(...p) : pen.moveTo(...p)); pen.stroke();
    for (const p of at) { pen.beginPath(); pen.arc(...p, 1.5, 0, 7); pen.fill(); }
  },
  quiet(pen) {
    pen.fillStyle = SKIN.back;
    pen.beginPath(); pen.ellipse(20, 18, 4.6, 11, 0, 0, 7); pen.fill();
    shape(pen, [[20, 27], [15.5, 33], [24.5, 33]]); pen.fill();
    shape(pen, [[16, 15], [9.5, 20], [16.5, 20]]); pen.fill(); shape(pen, [[24, 15], [30.5, 20], [23.5, 20]]); pen.fill();
    pen.fillStyle = SKIN.dot; for (const [cx, cy] of [[18.5, 12], [21.5, 14], [18.7, 17.5], [21.3, 20], [19.5, 23]]) { pen.beginPath(); pen.arc(cx, cy, .9, 0, 7); pen.fill(); }
    pen.strokeStyle = LOOK.far; pen.lineWidth = 1.2; pen.setLineDash([2, 3]); pen.beginPath(); pen.ellipse(20, 20, 13.5, 16, 0, 0, 7); pen.stroke(); pen.setLineDash([]);
  },
};
export function markPicture(id, won) {
  const [canvas, pen] = sheet(120, 120);
  pen.scale(3, 3);
  pen.lineCap = pen.lineJoin = "round";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(20, 20, 18.6, 0, 7);
  if (won) { pen.fillStyle = ROOM.sheet; pen.fill(); pen.strokeStyle = ROOM.stamps.star.ring; pen.stroke(); drawn[id](pen); }
  else { pen.strokeStyle = ROOM.soft; pen.setLineDash([1, 4]); pen.stroke(); }
  return canvas;
}

// ---- The belly of a manta as he drew it in Yaeyama: nose up, wing tip to wing tip in the box ----
export function mantaBelly(pen, cx, cy, wide) {
  const k = wide / 2, at = (a, b) => [cx + a * k, cy - b * k];
  const half = [[0, .37], [.1, .4], [.13, .5], [.19, .49], [.2, .36], [.42, .22], [.72, .05], [1, -.12], [.72, -.14], [.4, -.24], [.16, -.42], [.05, -.46]];
  pen.fillStyle = ROOM.print;
  pen.strokeStyle = ROOM.ink;
  pen.lineWidth = max(1.6, wide * .012);
  pen.lineJoin = pen.lineCap = "round";
  shape(pen, [...half, ...half.toReversed().map(([a, b]) => [-a, b])].map(p => at(...p)));
  pen.fill(); pen.stroke();
  pen.beginPath(); pen.moveTo(...at(0, -.46)); pen.quadraticCurveTo(...at(.04, -.62), ...at(-.02, -.82)); pen.stroke();
  pen.lineWidth *= .8;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { pen.beginPath(); pen.moveTo(...at(s * (.07 + i * .006), .27 - i * .045)); pen.lineTo(...at(s * (.17 + i * .008), .25 - i * .045)); pen.stroke(); }
  pen.fillStyle = ROOM.ink;
  for (const p of PATTERNS[0]) { pen.beginPath(); pen.arc(...at(p.x, p.z), p.r * k, 0, 7); pen.fill(); }
}

// ---- The three things nobody knows, as Joey drew them: where it goes, where the young are born, how many there are ----
function fish(pen, cx, cy, long, tone) {
  const k = long / 100;
  pen.fillStyle = tone;
  shape(pen, [[-50, 0], [-46, -8], [-34, -13], [-8, -14], [-2, -26], [6, -13], [24, -7], [34, -4], [50, -22], [44, 0], [48, 11], [34, 3], [10, 9], [-14, 13], [-10, 24], [-22, 13], [-38, 10]].map(([a, b]) => [cx + a * k, cy + b * k]));
  pen.fill();
  pen.fillStyle = SKIN.dot;
  for (const [a, b] of [[-26, -6], [-16, -2], [-8, -8], [0, -2], [9, -6], [18, -2], [-22, 4], [-4, 5]]) { pen.beginPath(); pen.arc(cx + a * k, cy + b * k, max(.8, 2 * k), 0, 7); pen.fill(); }
  pen.fillStyle = SKIN.belly; pen.beginPath(); pen.arc(cx - 41 * k, cy - 2 * k, 3.4 * k, 0, 7); pen.fill();
  pen.fillStyle = SKIN.mouth; pen.beginPath(); pen.arc(cx - 41.6 * k, cy - 2 * k, 2 * k, 0, 7); pen.fill();
}
export function unknownPicture(pen, which, px, py, w, h) {
  const ask = (cx, cy, size) => { pen.fillStyle = ROOM.markEdge; pen.font = `850 ${size}px system-ui, sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText("?", cx, cy); };
  const my = py + h / 2;
  pen.save();
  if (which === 0) {
    fish(pen, px + w * .7, my + h * .16, w * .56, SKIN.back);
    pen.strokeStyle = LOOK.far; pen.lineWidth = 2; pen.lineCap = "round"; pen.setLineDash([1, 5]);
    pen.beginPath(); pen.moveTo(px + w * .38, my + h * .14); pen.quadraticCurveTo(px + w * .24, my + h * .1, px + w * .2, my - h * .06); pen.stroke();
    ask(px + w * .17, my - h * .24, h * .42);
  } else if (which === 1) {
    fish(pen, px + w * .5, my - h * .12, w * .8, SKIN.back);
    fish(pen, px + w * .36, my + h * .32, w * .26, SKIN.dome);
    ask(px + w * .72, my + h * .28, h * .4);
  } else {
    for (const [a, b, tone] of [[.28, -.26, SKIN.dome], [.7, -.2, SKIN.back], [.34, .22, SKIN.back]]) fish(pen, px + w * a, my + h * b, w * .4, tone);
    ask(px + w * .74, my + h * .26, h * .42);
  }
  pen.restore();
}
