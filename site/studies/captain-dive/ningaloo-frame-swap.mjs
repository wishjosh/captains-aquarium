// The last evening on the beach: two leaves change hands. Jin's leaf, the belly of a manta from Yaeyama, goes over to Joey by hand; Joey's leaf holds the
// three things nobody knows yet. Then the calendar of the whale shark of the picture is made ready for the notebook: this year's photo is laid in its
// place, the year to come stays empty, and the leaf is pressed down till its tape holds.
import { paperStage, leaf, font } from "./sea-paper.mjs?v=kid78";
import { mantaBelly, scarsIn, unknownPicture } from "./ningaloo-frame-pictures.mjs?v=kid78";
import { flank } from "./ningaloo-photo.mjs?v=kid78";
import { PHOTO } from "./ningaloo-cast.mjs?v=kid78";
import { CALENDAR } from "./ningaloo-rules.mjs?v=kid78";
import { swap as words } from "./ningaloo-words.mjs?v=kid78";
import { paint } from "./palette.mjs?v=kid78";

const ROOM = paint.ningalooRoom, SHORE = paint.ningalooShore.sunset, { min, max, hypot, sin, PI } = Math;
const smooth = x => { const t = min(1, max(0, x)); return t * t * (3 - 2 * t); }, HOLD = 1.1;
// The sand they sit on, in the last light: broad facets, a few shells.
function sand(pen, w, h) {
  pen.fillStyle = SHORE.sand;
  pen.fillRect(0, 0, w, h);
  const wide = 96, tall = 74, at = (i, j) => [i * wide + 30 * sin(i * 7.1 + j * 3.3), j * tall + 24 * sin(i * 2.7 + j * 5.9)];
  for (let j = -1; j * tall < h + tall; j++) for (let i = -1; i * wide < w + wide; i++) for (const [k, list] of [[0, [[i, j], [i + 1, j], [i, j + 1]]], [1, [[i + 1, j], [i + 1, j + 1], [i, j + 1]]]]) {
    const tone = (i * 5 + j * 3 + k * 2 & 3);
    if (!tone) continue;
    pen.globalAlpha = tone * .07;
    pen.fillStyle = tone & 1 ? SHORE.lit : SHORE.damp;
    pen.beginPath(); list.forEach((p, n) => n ? pen.lineTo(...at(...p)) : pen.moveTo(...at(...p))); pen.fill();
  }
  pen.globalAlpha = 1;
}

export async function open(host, { reduced = false, onDone, onLeave, onMoment, audio } = {}) {
  const paper = await paperStage(host, { reduced, onLeave, audio }, words.name, sand);
  const { stage } = paper;
  if (stage.closed) return { close() {} };
  const wide = () => paper.w > paper.h, moment = async name => { await onMoment?.(name); return !stage.closed; };
  // `t`: seconds in this part. `mine`: how far Jin's leaf, then the photo, was carried.
  let part = "give", t = 0, held = false, done = false, talked = false, press = 0;
  const mine = { x: 0, y: 0 };
  const label = (pen, says, x, y, size = 14, weight = 750, align = "center", tone = ROOM.ink) => { pen.font = font(stage, size, weight); pen.fillStyle = tone; pen.textAlign = align; pen.textBaseline = "middle"; pen.fillText(says, x, y); };

  // ---- Where everything lies ----
  const joeys = () => wide() ? { w: min(400, paper.w * .47), h: min(268, paper.h - 96), x: paper.w * .7, y: paper.h * .5 + 26 } : (() => { const w = min(paper.w * .88, 380), h = min(w * .84, paper.h * .44); return { w, h, x: paper.w / 2, y: 113 + h / 2 + max(0, paper.h - 660) * .13 }; })();
  const card = () => { const w = wide() ? min(250, paper.w * .3) : min(paper.w * .56, 226, (paper.h - joeys().y - joeys().h / 2 - 40) / .84); return { w, h: w * .84, x: paper.w * (wide() ? .23 : .5), y: wide() ? paper.h * .5 + 26 : paper.h - w * .42 - 24 }; };
  // The page of the years, the oldest first and the year to come last.
  function page() {
    const cols = wide() ? 6 : 2, rows = 6 / cols, w = wide() ? min(paper.w - 40, 860) : min(paper.w * .9, 400, (paper.h - 280) * .95), cell = (w - 16 - 8 * cols) / cols, ch = cell * .72;
    const h = rows * (ch + 25) + 14;
    return { cols, w, h, cell, ch, x: paper.w / 2, y: wide() ? paper.h * .44 + 14 : 109 + h / 2 + max(0, paper.h - 660) * .09 };
  }
  const years = [4, 3, 2, 1, 0, null];
  const cellAt = i => { const p = page(); return { x: p.x - p.w / 2 + 12 + i % p.cols * (p.cell + 8), y: p.y - p.h / 2 + 10 + Math.floor(i / p.cols) * (p.ch + 25), w: p.cell, h: p.ch }; };
  const middle = c => ({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
  // The photo of this year waits under the page.
  const photo = () => { const p = page(), w = p.cell * .86; return { w, h: p.ch * .86, x: paper.w * (wide() ? .3 : .5), y: min(paper.h - p.ch * .43 - 18, p.y + p.h / 2 + p.ch * .43 + 26) }; };
  const inside = (hand, c, grow = 1.25) => Math.abs(hand.x - c.x - mine.x) < c.w / 2 * grow && Math.abs(hand.y - c.y - mine.y) < c.h / 2 * grow;

  const turn = paper.action(words.turn, () => { if (part !== "read") return; turn.hidden = true; set("turning"); stage.cue("signal"); });
  turn.classList.add("aside"); // on a low wide screen it stands beside the leaf
  const keep = paper.action(words.keep, () => { if (done) return; done = true; keep.hidden = true; onDone?.({}); });
  function set(next) { part = next; t = 0; }
  // The finger that shows how. A touch puts it away; it comes back when the hand lets go and the part is still to do.
  const hints = {
    give: () => stage.hint(() => { const c = card(); return { x: c.x, y: c.y }; }, () => { const j = joeys(); return { x: j.x, y: j.y }; }),
    paste: () => stage.hint(() => { const f = photo(); return { x: f.x, y: f.y }; }, () => middle(cellAt(4))),
    tape: () => stage.hint(() => ({ x: page().x, y: page().y + 10 }), undefined, true),
  };
  async function given() {
    set("given");
    stage.cue("signal");
    stage.hint(null);
    stage.say("");
    if (!await moment("given")) return;
    set("read");
    stage.say(words.read);
    turn.hidden = false;
  }
  function taped() {
    set("taped");
    stage.cue("signal", 24);
    stage.hint(null);
    stage.say(words.taped);
  }
  // What becomes of the year to come they say in the talk, and only then the line says it.
  async function agreed() {
    talked = true;
    if (!await moment("pasted")) return;
    stage.say(words.done, true);
    keep.hidden = false;
  }
  const near = () => { const c = middle(cellAt(4)), f = photo(); return hypot(f.x + mine.x - c.x, f.y + mine.y - c.y) < page().cell * .6; };
  stage.play({
    take(hand) {
      held = part === "give" ? inside(hand, card()) : part === "paste" ? inside(hand, photo(), 1.4) : part === "tape" && Math.abs(hand.x - page().x) < page().w / 2 && Math.abs(hand.y - page().y) < page().h / 2;
      if (held) { stage.hint(null); stage.cue("notch"); }
    },
    move(hand, dx, dy) {
      if (!held || !["give", "paste"].includes(part)) return;
      mine.x += dx;
      mine.y += dy;
      if (part === "give") { const c = card(), j = joeys(); if (wide() ? c.x + mine.x > j.x - j.w * .42 : c.y + mine.y < j.y + j.h * .36) { held = false; given(); } }
    },
    drop() {
      if (part === "paste" && held && near()) { set("tape"); mine.x = mine.y = 0; stage.cue("notch"); stage.say(words.tape); }
      if (held) hints[part]?.();
      held = false;
    },
    frame(dt) {
      t += dt;
      if (["give", "paste"].includes(part) && !held) { const k = min(1, dt * 8); mine.x -= mine.x * k; mine.y -= mine.y * k; }
      if (part === "turning" && t > (reduced ? .05 : .7)) { set("paste"); mine.x = mine.y = 0; stage.say(words.paste); hints.paste(); }
      if (part === "tape") { press = held ? press + dt : max(0, press - dt * .7); if (press >= HOLD) taped(); }
      // The whole calendar for a moment, and time to lift the finger, before the talk lies over it.
      if (part === "taped" && !talked && t > 1.3) agreed();
      paper.picture(pen => {
        if (["give", "given", "read"].includes(part)) { drawJoeys(pen, 0); drawMine(pen); }
        else { const k = part === "turning" ? smooth(t / .7) : 1; drawPage(pen, (1 - k) * paper.w); if (k < 1) drawJoeys(pen, -k * paper.w); }
      });
    },
  });

  // ---- The leaves ----
  function drawJoeys(pen, aside) {
    const j = joeys(), up = part === "read" ? smooth(t * 2) * 6 : 0;
    leaf(pen, j.x + aside, j.y - up, j.w, j.h, .012, () => {
      // Two rings and lines, as a leaf out of her notebook.
      pen.strokeStyle = ROOM.line; pen.lineWidth = 1.2;
      const row = (j.h - 50) / 3, size = max(13.5, min(17, j.w * .046));
      label(pen, words.got, j.w / 2, 24, size + .5, 850);
      words.unknown.forEach((says, i) => {
        const y = 44 + i * row;
        pen.beginPath(); pen.moveTo(14, y); pen.lineTo(j.w - 14, y); pen.stroke();
        unknownPicture(pen, i, 18, y + 5, min(row * 1.5, j.w * .27), row - 10);
        label(pen, says, 30 + min(row * 1.5, j.w * .27), y + row / 2, size, 750, "left");
      });
    });
  }
  function drawMine(pen) {
    const c = card(), g = part === "give" ? 0 : smooth(part === "given" ? t / .6 : 1), j = joeys();
    if (g >= 1) return;
    pen.globalAlpha = 1 - g;
    leaf(pen, c.x + mine.x + (j.x - c.x - mine.x) * g * .5, c.y + mine.y + (j.y - c.y - mine.y) * g * .5, c.w, c.h, -.03, () => {
      label(pen, words.mine, c.w / 2, 19, max(13, c.w * .066), 850);
      mantaBelly(pen, c.w / 2, c.h * .52, c.w * .74);
      label(pen, words.belly, c.w / 2, c.h - 14, 13, 700, "center", ROOM.soft);
    });
    pen.globalAlpha = 1;
  }
  function print(pen, x, y, w, h, ago, tilt = 0, up = 0) {
    pen.save();
    pen.translate(x, y); pen.rotate(tilt);
    pen.fillStyle = ROOM.shade; pen.globalAlpha = .3; pen.fillRect(-w / 2 + 2 + up, -h / 2 + 4 + up * 2, w, h); pen.globalAlpha = 1;
    pen.fillStyle = up ? ROOM.mine : ROOM.print; pen.fillRect(-w / 2, -h / 2, w, h);
    const b = w * .045; flank(pen, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b, PHOTO, { figure: true, scars: scarsIn(PHOTO, ago) });
    pen.restore();
  }
  function drawPage(pen, aside) {
    const p = page(), squeeze = part === "tape" ? smooth(press / HOLD) : part === "taped" ? 1 : 0;
    leaf(pen, p.x + aside, p.y + squeeze * 2, p.w, p.h, 0, () => {
      years.forEach((ago, i) => {
        const c = cellAt(i), x = c.x - p.x + p.w / 2, y = c.y - p.y + p.h / 2;
        pen.fillStyle = ROOM.slot; pen.fillRect(x, y, c.w, c.h);
        pen.strokeStyle = ago === 0 && part === "paste" ? ROOM.ring : ROOM.slotEdge; pen.lineWidth = ago === 0 && part === "paste" ? 3 : 1.6;
        pen.setLineDash([6, 5]); pen.strokeRect(x, y, c.w, c.h); pen.setLineDash([]);
        const here = ago !== null && (CALENDAR.photo.years.includes(ago) || ago === 0 && ["tape", "taped"].includes(part));
        if (here) print(pen, x + c.w / 2, y + c.h / 2, c.w * .86, c.h * .86, ago, (i % 3 - 1) * .02);
        else if (CALENDAR.photo.empty.includes(ago)) { const s = c.h * .5; pen.fillStyle = ROOM.note; pen.fillRect(x + c.w / 2 - s / 2, y + c.h / 2 - s / 2, s, s); label(pen, "?", x + c.w / 2, y + c.h / 2 + 1, s * .62, 850); }
        label(pen, ago === null ? words.next : words.years[ago], x + c.w / 2, y + c.h + 12, 13.5, ago === null || ago === 0 ? 850 : 700);
      });
      // Tape over the corners, as far as it has been pressed down.
      if (squeeze) for (const [x, y, a, tone] of [[6, 6, -PI / 4, 0], [p.w - 6, 6, PI / 4, 2], [6, p.h - 6, PI / 4, 1], [p.w - 6, p.h - 6, -PI / 4, 3]]) {
        pen.save(); pen.translate(x, y); pen.rotate(a); pen.globalAlpha = .4 + .5 * squeeze; pen.fillStyle = ROOM.tape[tone]; const l = 26 + 34 * squeeze; pen.fillRect(-l / 2, -9, l, 18); pen.restore();
      }
    });
    if (part === "paste") { const f = photo(); print(pen, f.x + mine.x + aside, f.y + mine.y, f.w, f.h, 0, held ? 0 : -.04, held ? 5 : 2); }
    if (part === "tape" && press > 0) {
      const { x, y } = stage.hand.held ? stage.hand : { x: p.x, y: p.y };
      pen.lineWidth = 7; pen.lineCap = "round";
      pen.strokeStyle = ROOM.print; pen.beginPath(); pen.arc(x, y, 40, 0, 7); pen.stroke();
      pen.strokeStyle = ROOM.ring; pen.beginPath(); pen.arc(x, y, 40, -PI / 2, -PI / 2 + 2 * PI * min(1, press / HOLD)); pen.stroke();
      pen.lineCap = "butt";
    }
  }
  stage.say(words.give);
  hints.give();
  return { close: stage.close, get state() { return { part, held, press, card: card(), joeys: joeys(), photo: photo(), cell: middle(cellAt(4)), page: page() }; } };
}
