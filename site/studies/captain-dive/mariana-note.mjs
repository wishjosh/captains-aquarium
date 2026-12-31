// The notebook of the deepest dive: one tall picture from the face of the sea to the floor. Whoever was met has a card at that depth, with the face in
// the dark over the face in the lamp. Where no fish was seen any more he draws a line himself. It shows what the record holds and decides nothing.
import { heading, key, make } from "./sea-note.mjs?v=kid71";
import { drawHalf } from "./mariana-cards.mjs?v=kid71";
import { FISH_END, KINDS, ZONES, dropAt, idsOf, zoneOf } from "./mariana-rules.mjs?v=kid71";
import { FLOOR, depths, finished, readLine } from "./mariana-record.mjs?v=kid71";
import { book, cards, depthNames, words } from "./mariana-words.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

const look = paint.mariana, faces = ["dark", "body"];
// How far down each depth lies in the picture. The way down is as long as what there is to tell of it, as in the dive.
const marks = [[0, 104], [200, 214], [1000, 690], [4000, 1010], [6000, 1160], [7600, 1470], [FISH_END, 1540], [FLOOR, 1850]], END = 1966;
export function heightAt(metres) {
  const i = Math.max(1, marks.findIndex(([m]) => m >= metres)), [m0, a] = marks[i - 1], [m1, b] = marks[i];
  return a + (b - a) * Math.min(1, (metres - m0) / (m1 - m0));
}
// The places for cards at each depth, from above: [left or right, how far down]. Those met first come first.
const places = {
  dusk: [["left", 230], ["right", 306], ["left", 416], ["right", 492]], night: [["left", 712], ["right", 836]], slope: [["left", 1180], ["right", 1284]], floor: [["left", 1672], ["right", 1672]],
};
const usual = { comb: 330, hatchet: 480, lantern: 620, chain: 850, angler: 1300, atolla: 3000, amphipod: 6400, snailfish: 7200, holothurian: FLOOR, xeno: FLOOR };
/** Which card lies where: for the picture, and for the tests. */
export function layout(record) {
  return Object.entries(places).flatMap(([zone, slots]) => idsOf(zone).sort((a, b) => (record.cards[a]?.at ?? usual[a]) - (record.cards[b]?.at ?? usual[b])).map((id, i) => ({ id, side: slots[i][0], top: slots[i][1] })));
}
/** The picture is as long as he has been deep: to the end of the depth he has seen last. */
export const lengthOf = record => record.deepest >= FLOOR ? END : Math.round(heightAt((ZONES.findLast(zone => zone.from <= Math.max(1, record.deepest))).to)) + 14;

const SVG = "http://www.w3.org/2000/svg";
const svg = (name, about, ...children) => { const node = document.createElementNS(SVG, name); for (const [k, v] of Object.entries(about)) node.setAttribute(k, v); node.append(...children); return node; };
// The water, the slope on one side and the mud: they are drawn wide or narrow with the page.
function water() {
  const stops = [[0, look.sky.top], [marks[0][1] - 1, look.sky.low], ...look.water.map(([metres, colour]) => [heightAt(Math.min(metres, FLOOR)), colour])], top = heightAt(6000), mud = heightAt(FLOOR);
  const fill = svg("linearGradient", { id: "note-water", x1: 0, x2: 0, y1: 0, y2: 1 }, ...stops.map(([y, colour]) => svg("stop", { offset: y / END, "stop-color": colour })));
  const back = svg("svg", { class: "note-water", viewBox: `0 0 100 ${END}`, preserveAspectRatio: "none", "aria-hidden": "true" }, svg("defs", {}, fill),
    svg("rect", { width: 100, height: END, fill: "url(#note-water)" }),
    svg("path", { d: `M100 ${top - 60}C96 ${top} 92 ${top + 60} 93 ${top + 130}S86 ${top + 250} 88 ${top + 340}S80 ${mud - 170} 82 ${mud - 90}S66 ${mud - 20} 60 ${mud + 6}H100Z`, fill: look.ground.rockDeep, opacity: .62 }),
    svg("path", { d: `M0 ${mud + 8}Q24 ${mud - 4} 50 ${mud + 6}T100 ${mud - 2}V${END}H0Z`, fill: look.ground.mud }),
    svg("path", { d: `M0 ${mud + 8}Q24 ${mud - 4} 50 ${mud + 6}T100 ${mud - 2}`, fill: "none", stroke: look.ground.mudTop, "stroke-width": 3, "vector-effect": "non-scaling-stroke" }),
    svg("path", { d: `M0 ${marks[0][1]}q6 -7 12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0`, fill: "none", stroke: look.ray, "stroke-width": 2.5, "vector-effect": "non-scaling-stroke" }));
  // The flakes that fall like snow, thickest where hardly anybody lives.
  let s = 11;
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647, flakes = make("i", "note-snow");
  flakes.style.boxShadow = Array.from({ length: 70 }, (_, i) => { const y = i < 40 ? heightAt(4000) + (heightAt(6000) - heightAt(4000)) * dice() : heightAt(1000) + (END - 120 - heightAt(1000)) * dice(); return `${(dice() * 100 - 50).toFixed(1)}cqw ${y.toFixed(0)}px 0 ${(dice() * .9).toFixed(1)}px ${look.snow}${i < 40 ? "cc" : "66"}`; }).join(",");
  return [back, flakes];
}
const boat = () => svg("svg", { class: "note-boat", viewBox: "0 0 90 52", "aria-hidden": "true" },
  svg("path", { d: "M26 30V14h22l8 16Z", fill: look.sub.band }), svg("rect", { x: 31, y: 18, width: 7, height: 7, rx: 2, fill: look.sub.steel }), svg("rect", { x: 41, y: 18, width: 7, height: 7, rx: 2, fill: look.sub.steel }),
  svg("path", { d: "M50 14V3", stroke: look.sub.dark, "stroke-width": 2.5, "stroke-linecap": "round" }), svg("circle", { cx: 50, cy: 3.5, r: 3, fill: look.sub.lens }),
  svg("path", { d: "M6 30H84L74 47Q72 50 68 50H22Q17 50 15 46Z", fill: look.sub.body }), svg("path", { d: "M10 36H81", stroke: look.sub.band, "stroke-width": 3 }));
const submersible = () => svg("svg", { class: "note-sub", viewBox: "0 0 44 36", "aria-hidden": "true" },
  svg("ellipse", { cx: 22, cy: 19, rx: 20, ry: 14, fill: look.sub.body }), svg("path", { d: "M2.500 21Q22 27 41.500 21", fill: "none", stroke: look.sub.band, "stroke-width": 3 }), svg("circle", { cx: 26, cy: 17, r: 9, fill: look.sub.glass, stroke: look.sub.ring, "stroke-width": 2.5 }),
  svg("circle", { cx: 23, cy: 14, r: 2.4, fill: look.sub.lens }));
export const plasticBag = () => svg("svg", { class: "note-bag", viewBox: "0 0 60 64", "aria-hidden": "true" },
  svg("path", { d: "M15 22Q13 6 20 5Q26 5 25 20H35Q34 5 40 5Q47 6 45 22Q53 34 50 52Q49 60 41 60H19Q11 60 10 52Q7 34 15 22Z", fill: look.snowLit, "fill-opacity": .82, stroke: look.comb.rim, "stroke-width": 2.5, "stroke-linejoin": "round" }),
  svg("path", { d: "M19 30Q25 42 20 54M31 27Q29 40 34 55M42 31Q38 43 42 52", fill: "none", stroke: look.ground.rock, "stroke-width": 1.8, "stroke-linecap": "round", opacity: .8 }));

/** The card of one, with its two faces. `picture`: { dark, body } of mariana-view's portraits. */
export function kindCard(id, card, picture, tag = "div") {
  const node = tag === "button" ? key("card note-kind", "") : make(tag, "note-kind"), known = !!card;
  node.dataset.id = id;
  for (const face of faces) {
    const half = make("canvas");
    half.width = 184;
    half.height = 119;
    half.dataset.face = face;
    drawHalf(half, id, picture?.[face], face, !!card?.[face]);
    node.append(half);
  }
  node.classList.toggle("full", !!card?.dark && !!card.body);
  node.classList.toggle("unknown", !known);
  node.append(make("b", "", card?.body ? KINDS[id].short ?? KINDS[id].name : "?"));
  node.setAttribute("aria-label", card?.body ? KINDS[id].name : words.unseen);
  return node;
}

// The strip where he draws. A finger that goes sideways draws, one that goes up or down turns the page.
function lineStrip(record, onLine) {
  const strip = make("div", "note-draw"), canvas = make("canvas"), says = make("p", ""), again = key("quiet-key compact", book.redraw), pen = canvas.getContext("2d");
  let points = record.line ?? null, now = null;
  function draw() {
    const { width: w, height: h } = canvas, line = now ?? points;
    pen.clearRect(0, 0, w, h);
    if (!line) return;
    const put = (wide, colour) => {
      pen.strokeStyle = colour; pen.lineWidth = wide * w / 320; pen.lineCap = pen.lineJoin = "round";
      pen.beginPath();
      line.forEach(([x, y], i) => { const at = [x / 1000 * w, y / 1000 * h]; if (i) pen.lineTo(...at); else pen.moveTo(...at); });
      pen.stroke();
    };
    put(8, look.snowLit + "55");
    put(3.5, look.snowLit);
  }
  function show(text = points ? book.drawn : book.ask) {
    says.textContent = text;
    strip.classList.toggle("empty", !points);
    again.hidden = !points;
    draw();
  }
  const fit = new ResizeObserver(() => { const box = canvas.getBoundingClientRect(); if (!box.width) return; canvas.width = Math.round(box.width * 2); canvas.height = Math.round(box.height * 2); draw(); });
  fit.observe(canvas);
  const place = event => { const box = canvas.getBoundingClientRect(); return [(event.clientX - box.left) / box.width * 1000, (event.clientY - box.top) / box.height * 1000].map(v => Math.round(Math.max(0, Math.min(1000, v)))); };
  canvas.addEventListener("pointerdown", event => {
    if (points || now || event.button > 0) return;
    now = [place(event)];
    try { canvas.setPointerCapture(event.pointerId); } catch { /* The finger is gone already. */ }
  });
  canvas.addEventListener("pointermove", event => {
    if (!now) return;
    const at = place(event), last = now.at(-1);
    if (Math.abs(at[0] - last[0]) + Math.abs(at[1] - last[1]) > 26) { now.push(at); draw(); }
  });
  const end = drawn => {
    if (!now) return;
    const line = now, xs = line.map(([x]) => x);
    now = null;
    // Only a line that goes across the picture parts what is over it from what is under it.
    if (drawn && Math.max(...xs) - Math.min(...xs) > 450) {
      const every = Math.ceil(line.length / 38);
      points = readLine(line.filter((_, i) => i % every === 0 || i === line.length - 1));
      onLine(points);
      return show();
    }
    show(drawn && line.length > 1 ? book.short : undefined);
  };
  canvas.addEventListener("pointerup", () => end(true));
  for (const name of ["pointercancel", "lostpointercapture"]) canvas.addEventListener(name, () => end(false));
  again.onclick = () => { points = null; show(); };
  strip.append(canvas, says, again);
  show();
  return strip;
}

const label = metres => metres.toLocaleString("ko-KR") + "m";
const nearly = metres => label(metres >= 1000 ? Math.round(metres / 100) * 100 : Math.max(10, Math.round(metres / 10) * 10));
export function tallPicture(record, portraits, { onLine, onKind }) {
  const picture = make("div", "note-deep"), whole = lengthOf(record);
  picture.style.height = whole + "px";
  picture.append(...water());
  const put = (node, top, side) => { node.style.top = top + "px"; if (side) node.classList.add(side); picture.append(node); return node; };
  put(boat(), marks[0][1] - 45);
  // The drop on its line shows how deep it is, smaller and smaller.
  for (const metres of [200, 1000, 4000, 6000, FLOOR]) {
    if (metres > record.deepest) continue;
    const mark = make("div", "note-depth"), drop = make("i"), size = 34 * dropAt(metres), floor = metres === FLOOR;
    drop.style.width = drop.style.height = size.toFixed(1) + "px";
    mark.append(drop, ...(floor ? [] : [make("span", "", label(metres))]));
    put(mark, heightAt(metres) - (floor ? 118 : 17));
    if (floor) put(make("p", "note-floor", book.floor), heightAt(FLOOR) + 78);
  }
  for (const { id, side, top } of layout(record)) {
    if (zoneOf(KINDS[id].zone).from > record.deepest) continue;
    const card = record.cards[id], node = kindCard(id, card, portraits?.[id], "button");
    node.disabled = !card?.body;
    node.onclick = () => onKind(id, node);
    put(node, top, side);
  }
  if (record.deepest >= FISH_END) put(lineStrip(record, onLine), heightAt(FISH_END) - 60);
  if (record.two) { const lamps = make("div", "note-lamps"); lamps.append(make("i"), make("i")); lamps.setAttribute("role", "img"); lamps.setAttribute("aria-label", book.two); put(lamps, heightAt(6000) + 34); }
  if (record.bag) { const bag = make("figure", "note-got"); bag.append(plasticBag(), make("figcaption", "", book.bag)); put(bag, heightAt(FLOOR) - 30); }
  if (record.dive && record.deepest < FLOOR) put(submersible(), Math.min(whole - 40, heightAt(record.deepest) - 14));
  return picture;
}

export function marianaNote({ enableTap = () => {}, portraits, onLine, onClose }) {
  const dialog = make("dialog", "mariana-note");
  dialog.id = "guide-note";
  document.body.append(dialog);
  let after = null;
  dialog.addEventListener("close", () => { const run = after; after = null; dialog.replaceChildren(); onClose?.(run); });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `at`: "line" opens it where the line is drawn, "scenes" at the depths to do again, which are there only with `onDepth(id)`.
    show({ record, onDepth, at }) {
      const top = make("div", "guide-note-top"), title = make("h2", "", book.title), close = key("quiet-key compact", book.close), about = make("div", "note-about");
      title.id = "guide-note-title";
      close.onclick = () => dialog.close();
      top.append(title, close);
      let shown = null;
      const picture = tallPicture(record, portraits(), {
        onLine,
        onKind(id, node) {
          for (const other of picture.querySelectorAll(".now")) other.classList.remove("now");
          shown = shown === id ? null : id;
          about.replaceChildren();
          if (!shown) return;
          node.classList.add("now");
          const name = make("h3", "", KINDS[id].name), deep = record.cards[id].at;
          if (deep) name.append(make("b", "", deep >= FLOOR ? book.floor : nearly(deep) + "쯤"));
          about.append(name, make("i", "", cards[id].latin), make("p", "", cards[id].text));
        },
      });
      const parts = [top, make("p", "note-grandpa", book.grandpa), picture];
      if (record.deepest < FLOOR) parts.push(make("p", "note-line", book.deeper));
      if (record.two) parts.push(make("p", "note-line", book.two));
      if (onDepth && finished(record)) {
        const list = make("section", "note-scenes"), keys = make("div", "scene-keys");
        list.id = "scene-list";
        for (const id of depths) {
          const item = key("sky compact", depthNames[id]);
          item.dataset.zone = id;
          item.onclick = () => { after = () => onDepth(id); dialog.close(); };
          enableTap(item);
          keys.append(item);
        }
        list.append(heading(book.scenes), keys);
        parts.push(list);
      }
      parts.push(make("p", "note-names", book.names), about);
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(...parts);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      close.focus({ preventScroll: true });
      const there = at === "scenes" ? dialog.querySelector("#scene-list") : at === "line" ? picture.querySelector(".note-draw") : null;
      if (there) there.scrollIntoView({ block: at === "line" ? "center" : "start" });
    },
  };
}
