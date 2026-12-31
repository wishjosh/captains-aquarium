// The coast of Ningaloo as one picture: red earth, a thin white beach, the pale lagoon with its corals, the reef, and the deep. It lies under the page
// while no scene is open: when he has left one, and after the last, when every place of it leads back to what was done there.
//   ningalooCoast(canvas, places) -> { draw(), at(id): the middle of a place in pixels }
import { paint } from "./palette.mjs?v=kid73";

const LAND = paint.ningalooShore, SEA = paint.ningalooLagoon, OPEN = paint.ningaloo, { sin, cos, PI, floor, max, min } = Math;
const seed = n => { const v = sin(n * 12.9898 + 4.1) * 43758.5453; return v - floor(v); };
// Where each place lies, in shares of the picture; on a low wide one they stand farther apart to the sides.
const PLACES = { beach: [.3, .735, .2, .7], lagoon: [.68, .575, .4, .56], room: [.7, .8, .83, .76], reef: [.34, .375, .6, .36], deep: [.64, .185, .8, .16] };
// The edges between the bands, from the top: the deep, the slope, the reef, the lagoon, the beach, the red earth. `sway`: how far each line wanders.
const EDGES = [[.27, .014, 5], [.445, .012, 7], [.488, .008, 11], [.655, .008, 6], [.70, .006, 6], [.79, .012, 8]];

export function ningalooCoast(canvas) {
  const pen = canvas.getContext("2d");
  let w = 1, h = 1;
  const edge = (i, x) => { const [y, sway, waves] = EDGES[i], t = x / w; return (y + sway * sin(t * waves + i * 1.9) + sway * .5 * sin(t * waves * 2.3 + i)) * h; };
  const shape = points => { pen.beginPath(); points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y)); pen.closePath(); };
  // Between two edges the ground is a net of triangles, each a little lighter or darker than the next.
  function band(top, bottom, tones, size, salt) {
    const nx = Math.ceil(w / size) + 1, rows = [];
    let tallest = 0;
    for (let x = 0; x <= w; x += 20) tallest = max(tallest, bottom(x) - top(x));
    const ny = max(1, Math.round(tallest / size));
    for (let j = 0; j <= ny; j++) rows.push(Array.from({ length: nx + 1 }, (_, i) => {
      const inside = j > 0 && j < ny, x = (i + (j % 2) * .5 - .25) * size + (inside ? (seed(i * 7 + j * 31 + salt) - .5) * size * .5 : 0), a = top(x), b = bottom(x);
      return [x, a + (b - a) * (j / ny) + (inside ? (seed(i * 13 + j * 17 + salt) - .5) * size * .4 : 0)];
    }));
    const tone = n => tones[floor(seed(n + salt) * tones.length)];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]];
      for (const [k, tri] of [[a, b, d], [b, c, d]].entries()) { pen.fillStyle = pen.strokeStyle = tone(j * 101 + i * 2 + k); pen.lineWidth = .8; shape(tri); pen.fill(); pen.stroke(); }
    }
  }
  const mix = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
  const shades = (tone, light, dark, much = .16) => [tone, tone, mix(tone, light, much), mix(tone, dark, much)];
  const blob = (x, y, r, tones, n, flat = .8) => { const side = 7, at = Array.from({ length: side }, (_, i) => { const a = i / side * 2 * PI + seed(n) * 6, k = r * (.76 + .4 * seed(n + i)); return [x + cos(a) * k, y + sin(a) * k * flat]; }); at.forEach((p, i) => { pen.fillStyle = tones[(i * 2 + n) % tones.length]; shape([[x, y - r * .22], p, at[(i + 1) % side]]); pen.fill(); }); };

  function draw() {
    const ratio = min(2, devicePixelRatio || 1), box = canvas.getBoundingClientRect(), day = LAND.morning, unit = min(w = max(1, box.width), (h = max(1, box.height)) * 1.2) / 100;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const size = max(26, unit * 9.5), top = () => -2, foot = () => h + 2, line = i => x => edge(i, x);
    band(top, line(0), shades(OPEN.abyss, OPEN.deep, OPEN.night, .3), size * 1.25, 1);
    band(line(0), line(1), shades(OPEN.deep, OPEN.far, OPEN.abyss, .34), size, 2);
    band(line(1), line(2), shades(day.reef, SEA.shallow, OPEN.far, .34), size * .55, 3);
    band(line(2), line(3), shades(day.lagoon, SEA.shallow, day.reef, .26), size * .8, 4);
    band(line(3), line(4), shades(day.shoal, SEA.net, day.lagoon, .4), size * .5, 5);
    band(line(4), line(5), shades(day.sand, day.lit, day.damp, .5), size * .7, 6);
    band(line(5), foot, shades(day.red, day.redLit, day.redDark, .42), size * .95, 7);
    // The swell breaks along the reef, and small waves along the beach.
    pen.lineCap = pen.lineJoin = "round";
    for (const [i, off, thick, bits] of [[1, 2, 1.5, .8], [1, 7, .8, .5], [3, 0, .9, .85], [4, -1, 1.2, 1]]) {
      pen.strokeStyle = day.foam;
      pen.lineWidth = unit * thick;
      pen.globalAlpha = .82;
      for (let x = -10, n = 0; x < w + 10; n++) { const long = unit * (7 + 9 * seed(n + i * 40)); if (seed(n * 3 + i + off) < bits) { pen.beginPath(); for (let k = 0; k <= 5; k++) { const px = x + long * k / 5; pen[k ? "lineTo" : "moveTo"](px, edge(i, px) + off * unit * .32 + (k % 2) * unit * .35); } pen.stroke(); } x += long + unit * (1 + 3 * seed(n + 9)); }
      pen.globalAlpha = 1;
    }
    // Corals in the lagoon and on the reef, some of them pale or white; dark beds of sea grass.
    for (let i = 0; i < 46; i++) {
      const x = seed(i + 300) * w, on = i % 3 === 0, y = on ? edge(1, x) + (edge(2, x) - edge(1, x)) * (.3 + .6 * seed(i + 5)) : edge(2, x) + (edge(3, x) - edge(2, x)) * (.08 + .62 * seed(i + 5) ** 1.3), r = unit * (1.1 + 1.7 * seed(i + 77));
      const own = SEA.corals[i % 5], pale = i % 4 === 1 ? SEA.pale[0] : i % 7 === 2 ? SEA.white : own;
      blob(x, y, r, [pale, mix(pale, SEA.rockLow, .16), mix(pale, SEA.white, .4)], i);
    }
    for (let i = 0; i < 9; i++) { const x = seed(i + 500) * w, y = edge(2, x) + (edge(3, x) - edge(2, x)) * (.62 + .26 * seed(i + 51)); blob(x, y, unit * (3 + 2.6 * seed(i + 8)), SEA.grass.slice(0, 2).map(t => mix(t, day.lagoon, .45)), i + 60, .42); }
    // Tufts and stones on the red earth.
    for (let i = 0; i < 34; i++) {
      const x = seed(i + 700) * w, y = edge(5, x) + (h - edge(5, x)) * (.06 + .9 * seed(i + 31)), r = unit * (1.3 + 1.3 * seed(i + 12));
      if (i % 4 === 3) { blob(x, y, r * .8, LAND.stone, i, .7); continue; }
      const tone = i % 5 === 1 ? LAND.bush : LAND.grass;
      pen.fillStyle = mix(day.redDark, day.red, .3); pen.globalAlpha = .4; pen.beginPath(); pen.ellipse(x + r * .4, y + r * .35, r * 1.2, r * .5, 0, 0, 7); pen.fill(); pen.globalAlpha = 1;
      for (let k = 0; k < 7; k++) { const a = -PI * (.12 + .76 * k / 6), l = r * (1.2 + .5 * seed(i + k)); pen.fillStyle = tone[k % tone.length]; shape([[x - r * .22, y + r * .2], [x + r * .22, y + r * .2], [x + cos(a) * l, y + sin(a) * l]]); pen.fill(); }
    }
    // The way of a turtle up the beach and back.
    pen.strokeStyle = day.dark;
    for (const [from, lean] of [[.2, .05], [.245, .02]]) for (let k = 0; k < 9; k++) { const t = k / 8, x = (from + lean * sin(t * 2.4)) * w, y = edge(4, x) + (edge(5, x) - edge(4, x)) * (.08 + .72 * t); pen.lineWidth = unit * .5; for (const s of [-1, 1]) { pen.beginPath(); pen.moveTo(x + s * unit * .7, y); pen.lineTo(x + s * unit * 1.9, y + unit * .6); pen.stroke(); } }
    house();
    boat();
  }
  // Joey's house: a low one with a wide roof, a water tank beside it.
  function house() {
    const p = at("room"), u = min(w, h * 1.2) / 100, [x, y] = [p.x, p.y - u * 4], ROOM = paint.ningalooRoom, day = LAND.morning;
    pen.globalAlpha = .35; pen.fillStyle = day.redDark; shape([[x - u * 8, y + u * 5], [x + u * 11, y + u * 5], [x + u * 13, y + u * 7], [x - u * 6, y + u * 7]]); pen.fill(); pen.globalAlpha = 1;
    pen.fillStyle = ROOM.wall; pen.fillRect(x - u * 7, y, u * 14, u * 5.6);
    pen.fillStyle = ROOM.wallLow; pen.fillRect(x + u * 2, y, u * 5, u * 5.6);
    pen.fillStyle = ROOM.stamps.wave.ring; pen.fillRect(x - u * 5, y + u * 1.6, u * 2.6, u * 2.2); pen.fillRect(x + u * 3.4, y + u * 1.6, u * 2.4, u * 2.2);
    pen.fillStyle = ROOM.boardEdge; pen.fillRect(x - u * 1.2, y + u * 1.7, u * 2.2, u * 3.9);
    pen.fillStyle = LAND.stakeBand; shape([[x - u * 9, y + u * .7], [x - u * 5.5, y - u * 4], [x + u * 1.5, y - u * 4], [x + u * 2.6, y + u * .7]]); pen.fill();
    pen.fillStyle = mix(LAND.stakeBand, day.redDark, .22); shape([[x + u * 2.6, y + u * .7], [x + u * 1.5, y - u * 4], [x + u * 6, y - u * 4], [x + u * 9, y + u * .7]]); pen.fill();
    pen.fillStyle = ROOM.stamps.leaf.paper; pen.fillRect(x + u * 9.4, y + u * 1.6, u * 3.2, u * 4); pen.fillStyle = mix(ROOM.stamps.leaf.paper, ROOM.stamps.leaf.ring, .3); pen.fillRect(x + u * 11.2, y + u * 1.6, u * 1.4, u * 4);
  }
  // The boat waits off the beach.
  function boat() {
    const p = at("lagoon"), u = min(w, h * 1.2) / 100, x = p.x + u * 13, y = p.y + u * 1.5, B = OPEN.boat;
    pen.globalAlpha = .3; pen.fillStyle = SEA.cast; pen.beginPath(); pen.ellipse(x + u, y + u * 1.5, u * 5.6, u * 2.1, 0, 0, 7); pen.fill(); pen.globalAlpha = 1;
    pen.fillStyle = B.band; shape([[x - u * 5.2, y - u * 1.9], [x + u * 2.4, y - u * 1.9], [x + u * 6.2, y], [x + u * 2.4, y + u * 1.9], [x - u * 5.2, y + u * 1.9]]); pen.fill();
    pen.fillStyle = B.hull; shape([[x - u * 4.8, y - u * 1.4], [x + u * 2.1, y - u * 1.4], [x + u * 5, y], [x + u * 2.1, y + u * 1.4], [x - u * 4.8, y + u * 1.4]]); pen.fill();
    pen.fillStyle = B.inside; shape([[x - u * 4, y - u * .8], [x + u * 1.7, y - u * .8], [x + u * 3.4, y], [x + u * 1.7, y + u * .8], [x - u * 4, y + u * .8]]); pen.fill();
    pen.fillStyle = B.floor; pen.fillRect(x - u * 1.4, y - u * .8, u * .9, u * 1.6);
  }
  const at = id => { const [x, y, wx, wy] = PLACES[id], low = w > h * 1.2; return { x: (low ? wx : x) * w, y: (low ? wy : y) * h }; };
  return { draw, at, places: Object.keys(PLACES) };
}
