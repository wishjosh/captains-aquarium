// The small cards of the dive. The upper half of a card is what an animal shows in the dark, the lower half its body in the lamp.
// Those that make no light are known in the dark by what they do to the water and the mud.
import { paint } from "./palette.mjs?v=kid70";
import { KINDS, ids, idsOf, full } from "./mariana-rules.mjs?v=kid70";
import { words } from "./mariana-words.mjs?v=kid70";

const look = paint.mariana, faces = ["dark", "body"];
const blank = { dark: look.water.at(-1)[2], body: look.cardLit };

// The dark face of the four without a light, in a field of 96 by 62.
const line = (c, colour, wide, draw) => { c.strokeStyle = colour; c.lineWidth = wide; c.lineCap = "round"; c.beginPath(); draw(c); c.stroke(); };
const mud = c => { c.fillStyle = look.ground.mudDeep; c.globalAlpha = .55; c.fillRect(0, 44, 96, 18); c.globalAlpha = 1; };
const signs = {
  // Flakes that all drift one way.
  amphipod(c) {
    for (const [x, y, l] of [[14, 14, 20], [46, 9, 15], [62, 23, 22], [22, 31, 25], [57, 39, 17], [12, 48, 17], [42, 53, 25]]) {
      const g = c.createLinearGradient(x, 0, x + l, 0);
      g.addColorStop(0, look.snow + "00"); g.addColorStop(1, look.snow);
      line(c, g, 2.4, p => { p.moveTo(x, y); p.lineTo(x + l, y - 1); });
      c.fillStyle = look.snowLit; c.beginPath(); c.arc(x + l, y - 1, 2.6, 0, 7); c.fill();
    }
  },
  // The hung drop that swings, and nobody there.
  snailfish(c) {
    line(c, look.sub.line, 2, p => { p.moveTo(48, 0); p.lineTo(60, 30); });
    c.globalAlpha = .35;
    line(c, look.sub.line, 1.6, p => { p.moveTo(48, 0); p.lineTo(36, 30); });
    c.fillStyle = look.sub.drop; c.beginPath(); c.arc(33, 38, 9, 0, 7); c.fill();
    c.globalAlpha = 1;
    c.fillStyle = look.sub.drop; c.beginPath(); c.arc(63, 38, 10, 0, 7); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(59.5, 34, 2.8, 0, 7); c.fill();
    line(c, look.snow, 1.8, p => { p.arc(48, 2, 50, 1.02, 1.28); });
  },
  // A track of small feet in the mud.
  holothurian(c) {
    mud(c);
    c.fillStyle = look.holothurian.back;
    for (let i = 0; i < 9; i++) { c.globalAlpha = .30 + .07 * i; c.beginPath(); c.ellipse(10 + i * 9.4, i % 2 ? 49 : 55, 2.7, 1.7, 0, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  },
  // A dark lump on the mud that could be a stone.
  xeno(c) {
    mud(c);
    c.fillStyle = look.ground.rockDeep;
    c.beginPath(); c.moveTo(28, 47); c.lineTo(33, 31); c.lineTo(43, 35); c.lineTo(50, 25); c.lineTo(60, 33); c.lineTo(67, 31); c.lineTo(70, 47); c.closePath(); c.fill();
  },
};

export function drawHalf(canvas, id, picture, face, seen, part = 0) {
  const c = canvas.getContext("2d"), { width: w, height: h } = canvas, put = () => c.drawImage(picture, 0, (picture.height - picture.width * h / w) / 2, picture.width, picture.width * h / w, 0, 0, w, h);
  c.clearRect(0, 0, w, h);
  c.fillStyle = blank[face];
  c.fillRect(0, 0, w, h);
  if (seen && face === "dark" && signs[id]) { c.save(); c.scale(w / 96, h / 62); signs[id](c); c.restore(); }
  else if (seen && picture) put();
  // Only so much of the great body stood in the light.
  else if (part && picture) { c.save(); c.beginPath(); c.arc(w * .30, h * .36, w * (.16 + .30 * part), 0, 7); c.clip(); put(); c.restore(); }
  else {
    // Not seen yet: an empty night with one star of light, or the round light of the lamp with nobody in it.
    c.fillStyle = face === "dark" ? signs[id] ? look.snow : look.answer : look.snowLit;
    c.globalAlpha = face === "dark" ? signs[id] ? .28 : .5 : .55;
    c.beginPath();
    c.arc(w / 2, h / 2, face === "dark" ? h * .07 : h * .3, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
}

export function createCards(shelf, { reduced = false } = {}) {
  let portraits = null, zone = null;
  const cards = {};
  const make = (id, wide) => {
    const card = document.createElement("div"), name = document.createElement("b"), halves = {};
    card.className = "sea-card";
    card.dataset.id = id;
    for (const face of faces) {
      const half = halves[face] = document.createElement("canvas");
      half.width = wide * 2;
      half.height = wide * 1.3;
      half.dataset.face = face;
      card.append(half);
      drawHalf(half, id, null, face, false);
    }
    card.append(name);
    return { card, halves, name, seen: {} };
  };
  const show = (one, id, face) => { one.seen[face] = true; drawHalf(one.halves[face], id, portraits?.[id][face], face, true); };
  const label = (one, id, done) => {
    one.card.classList.toggle("full", done);
    one.name.textContent = one.seen.body ? KINDS[id].short ?? KINDS[id].name : "";
    one.card.setAttribute("aria-label", one.seen.body ? KINDS[id].name : words.unseen);
  };
  for (const id of ids) {
    cards[id] = make(id, 48);
    cards[id].card.setAttribute("role", "img");
    cards[id].card.hidden = true;
    label(cards[id], id, false);
    shelf.append(cards[id].card);
  }
  const news = card => { card.classList.remove("news"); void card.offsetWidth; card.classList.add("news"); };
  return {
    set portraits(value) { portraits = value; },
    /** What was seen in `known` (mariana-rules cards) is shown at once. */
    reset(known) {
      zone = null;
      for (const id of ids) {
        const one = cards[id];
        one.seen = {};
        for (const face of faces) if (known[id][face] >= 1) show(one, id, face); else drawHalf(one.halves[face], id, portraits?.[id][face], face, false);
        label(one, id, full(known[id]));
      }
    },
    /** Only those that live here are on the shelf. */
    zone(id) {
      if (id === zone) return;
      zone = id;
      const here = idsOf(id);
      for (const one of ids) { const was = cards[one].card.hidden; cards[one].card.hidden = !here.includes(one); if (was && here.includes(one)) news(cards[one].card); }
    },
    /** A part of the great body has been in the light. */
    part(id, share) { drawHalf(cards[id].halves.body, id, portraits?.[id].body, "body", false, share); news(cards[id].card); },
    /** A face has been seen: its picture flies from the sea to the card. */
    fill(id, face, from, done) {
      const one = cards[id], half = one.halves[face], land = () => { show(one, id, face); label(one, id, done); news(one.card); };
      if (!portraits || reduced || !half.animate || one.card.hidden) return land();
      const box = half.getBoundingClientRect(), fly = document.createElement("canvas");
      fly.width = half.width; fly.height = half.height;
      fly.className = "sea-fly";
      drawHalf(fly, id, portraits[id][face], face, true);
      Object.assign(fly.style, { left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px" });
      shelf.parentElement.append(fly);
      const dx = from.x - box.left - box.width / 2, dy = from.y - box.top - box.height / 2;
      fly.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(1.5)`, opacity: 0 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.9)`, opacity: 1, offset: .3 },
        { transform: "none", opacity: 1 },
      ], { duration: 1150, easing: "ease-in-out" }).finished.catch(() => {}).then(() => { fly.remove(); land(); });
    },
    /** The cards of the end, with their names. */
    large(known) {
      return ids.map(id => {
        const one = make(id, 72);
        for (const face of faces) if (known[id][face] >= 1) show(one, id, face);
        label(one, id, full(known[id]));
        return one.card;
      });
    },
  };
}
