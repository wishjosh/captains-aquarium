// The promise on arriving: a name drawn with the finger under what the promise means, then the sand of Yaeyama shaken out of the pocket into a
// tin, so that none of it comes into this sea.
import { paperStage, leaf, font } from "./palau-frame-paper.mjs?v=kid62";
import { drawName, promise } from "./palau-frame-name.mjs?v=kid62";
import { BENDS, LINES } from "./palau-rules.mjs?v=kid62";
import { paint } from "./palette.mjs?v=kid62";

const LOOK = paint.palauPromise, clamp = (v, low, high) => Math.max(low, Math.min(high, v)), seed = i => { const s = Math.sin(i * 91.7 + 1.3) * 43758.5453; return s - Math.floor(s); };
const words = { sign: "손가락으로 이름을 적어요", more: "천천히 적어도 돼요", full: "종이가 가득 찼어요", afresh: "다시 쓰기", signed: "다 적었어요", shake: "주머니를 흔들어 모래를 털어요", still: "주머니를 잡고 옆으로 흔들어 봐요", clean: "주머니가 비었어요!", go: "다음으로" };
export const GRAINS = 26;

export async function open(host, { reduced = false, onDone, onLeave, audio } = {}) {
  const paper = await paperStage(host, { reduced, onLeave, audio }, "도착의 약속");
  const { stage } = paper, lines = [];
  if (stage.closed) return { close() {} };
  let part = "sign", line = null, turn = 0, gone = 0, pocket = { x: 0, vx: 0 }, held = false, out = 0, shaken = 0, stuck = 0;
  const grains = [];
  const page = () => { const w = Math.min(paper.w * .9, 430, paper.h * 1.15), h = Math.min(paper.h - 170, w * 1.12); return { w, h, x: paper.w / 2, y: Math.max(h / 2 + 100, paper.h * .47) }; };
  const wide = () => paper.w > paper.h;
  // Where the name goes: on a low screen beside the words, else under them.
  function field() {
    const { w, h, x, y } = sheet();
    return wide() ? { x: x - w / 2 + w * .5, y: y - h / 2 + 20, w: w * .46, h: h - 52 } : { x: x - w / 2 + 22, y: y - h / 2 + h * .52, w: w - 44, h: h * .38 };
  }
  function sheet() { return wide() ? { w: Math.min(paper.w * .84, 660), h: paper.h - 140, x: paper.w / 2, y: paper.h / 2 + 2 } : page(); }
  const written = () => { ready.hidden = afresh.hidden = part !== "sign" || !lines.length; };
  const ready = paper.action(words.signed, () => { if (part !== "sign") return; part = "turn"; written(); stage.cue("stamp" in stage ? "stamp" : "signal"); }, { side: 1 });
  const afresh = paper.action(words.afresh, () => { if (part !== "sign") return; lines.length = 0; line = null; written(); }, { side: -1, quiet: true });
  const over = paper.action(words.go, () => { over.hidden = true; onDone?.({ lines }); });
  function writes(hand) {
    if (part !== "sign" || !line) return;
    const f = field(), at = [clamp((hand.x - f.x) / f.w * 99, 0, 99), clamp((hand.y - f.y) / f.h * 99, 0, 99)].map(Math.round), last = line.at(-1);
    if (last && Math.hypot((last[0] - at[0]) * f.w, (last[1] - at[1]) * f.h) <= 420) return;
    // A very long stroke goes on as the next one, so that what is seen is what is kept.
    if (line.length === BENDS) { if (lines.length === LINES) return; line = [last]; lines.push(line); }
    line.push(at);
  }
  function tin() { return { x: paper.w / 2, y: paper.h - (wide() ? 84 : 128), w: wide() ? 170 : 190, h: wide() ? 52 : 74 }; }
  const home = () => ({ x: paper.w / 2, y: paper.h * (wide() ? .33 : .36) });
  stage.play({
    take(hand) {
      if (part === "sign") { stage.hint(null); if (lines.length < LINES) { line = []; lines.push(line); writes(hand); } }
      if (part === "shake") { const h = home(); held = Math.hypot(hand.x - h.x - pocket.x, hand.y - h.y) < 130; if (held) stage.hint(null); }
    },
    move(hand, dx) {
      writes(hand);
      if (part !== "shake" || !held) return;
      pocket.x = clamp(pocket.x + dx, -96, 96);
      shaken += Math.abs(dx);
      // Every hand's breadth of shaking lets a few grains go.
      while (shaken > 26 && out < GRAINS) { shaken -= 26; drop(); if (out < GRAINS) drop(); }
    },
    drop() {
      if (line && line.length < 2) lines.pop();
      line = null;
      held = false;
      written();
    },
    frame(dt, time) {
      if (part === "sign") stage.say(lines.length === LINES ? words.full : lines.length ? words.more : words.sign);
      if (part === "turn") { turn = Math.min(1, turn + dt * (reduced ? 9 : 1.5)); if (turn === 1) { part = "shake"; stage.say(words.shake); stage.hint(() => { const h = home(); return { x: h.x - 60, y: h.y + 20 }; }, () => { const h = home(); return { x: h.x + 60, y: h.y + 20 }; }); } }
      if (part === "shake" && out < GRAINS) { stuck += dt; if (stuck > 9 && !out) stage.say(words.still); }
      if (!held) pocket.x += -pocket.x * Math.min(1, dt * 9);
      const t = tin();
      for (const g of grains) {
        if (g.rest) continue;
        g.vy += 900 * dt;
        g.y += g.vy * dt;
        g.x += (g.to - g.x) * Math.min(1, dt * 3.4);
        if (g.y > t.y - 6 - g.pile) { g.y = t.y - 6 - g.pile; g.rest = true; gone++; if (gone % 5 === 0) stage.cue("notch"); }
      }
      if (part === "shake" && gone >= GRAINS) { part = "clean"; stage.say(words.clean, true); stage.cue("signal"); over.hidden = false; }
      paper.picture(pen => {
        if (turn < 1) drawSheet(pen, 1 - turn);
        if (turn > 0) drawPocket(pen, turn, time);
      });
    },
  });
  function drop() {
    const h = home(), t = tin(), i = out++;
    grains.push({ x: h.x + pocket.x + 40 * (seed(i) - .5), y: h.y + 66, vy: 30 * seed(i + 3), to: t.x + (t.w - 40) * (seed(i + 7) - .5), pile: 13 * seed(i + 11), size: 2.6 + 2.2 * seed(i + 5), tone: LOOK.grain[i % 4], star: i % 6 === 0 });
  }
  const text = (pen, says, x, y, size, weight, colour = paint.palauNote.line) => { pen.font = font(stage, size, weight); pen.fillStyle = colour; pen.fillText(says, x, y); };
  function drawSheet(pen, k) {
    const s = sheet(), side = wide(), away = (1 - k) * (1 - k) * paper.w * 1.2;
    leaf(pen, s.x - away, s.y, s.w, s.h, -.012 - (1 - k) * .16, () => {
      const size = Math.max(16, Math.min(21, s.w / 17)), left = side ? 26 : s.w / 2, top = side ? 42 : s.h * .115;
      pen.textAlign = side ? "left" : "center";
      pen.textBaseline = "middle";
      text(pen, promise.title, left, top, size * 1.16, 850);
      promise.lines.forEach((says, i) => text(pen, says, left, top + size * (2.1 + 1.55 * i), size, 700));
      // A stamp of a round island with the sun over it.
      const sx = side ? 60 : s.w - 50, sy = side ? s.h - 46 : s.h * .115;
      pen.strokeStyle = pen.fillStyle = LOOK.stamp;
      pen.globalAlpha = .75;
      pen.lineWidth = 2;
      pen.beginPath(); pen.arc(sx, sy, 23, 0, 7); pen.stroke();
      pen.beginPath(); pen.arc(sx, sy + 7, 11, Math.PI, 0); pen.fill();
      pen.beginPath(); pen.arc(sx + 8, sy - 9, 4, 0, 7); pen.fill();
      pen.globalAlpha = 1;
      const f = field(), fx = f.x - s.x + s.w / 2, fy = f.y - s.y + s.h / 2;
      pen.textAlign = "left";
      text(pen, promise.name, fx, fy + 12, 14, 750, paint.palauNote.soft);
      pen.strokeStyle = LOOK.leafEdge;
      pen.lineWidth = 2;
      pen.beginPath(); pen.moveTo(fx, fy + f.h * .88); pen.lineTo(fx + f.w, fy + f.h * .88); pen.stroke();
      drawName(pen, lines, fx, fy, f.w, f.h, 5);
    });
  }
  function drawPocket(pen, k, time) {
    const h = home(), t = tin(), rise = (1 - k) * (1 - k) * paper.h;
    pen.save();
    pen.translate(0, rise);
    // The tin, with what has fallen into it.
    pen.fillStyle = LOOK.tinDark;
    pen.beginPath(); pen.ellipse(t.x, t.y - t.h * .34, t.w / 2, 13, 0, 0, 7); pen.fill();
    for (const g of grains) if (g.rest) grain(pen, g);
    pen.fillStyle = LOOK.tin;
    pen.beginPath(); pen.moveTo(t.x - t.w / 2, t.y - t.h * .34); pen.ellipse(t.x, t.y - t.h * .34, t.w / 2, 13, 0, Math.PI, 0, true); pen.lineTo(t.x + t.w * .46, t.y + t.h * .5); pen.ellipse(t.x, t.y + t.h * .5, t.w * .46, 11, 0, 0, Math.PI); pen.closePath(); pen.fill();
    pen.strokeStyle = LOOK.tinDark;
    pen.lineWidth = 2;
    pen.beginPath(); pen.ellipse(t.x, t.y - t.h * .34, t.w / 2, 13, 0, 0, Math.PI); pen.stroke();
    // The pocket, turned out: it swings with the hand.
    pen.translate(h.x + pocket.x, h.y);
    pen.rotate(pocket.x * .0028 + (part === "shake" && !held && !reduced ? .02 * Math.sin(time * 2) : 0));
    const [cloth, dark, light] = LOOK.cloth, s = wide() ? .8 : 1;
    pen.scale(s, s);
    pen.fillStyle = dark;
    pen.beginPath(); pen.moveTo(-78, -86); pen.lineTo(78, -86); pen.quadraticCurveTo(86, 20, 46, 70); pen.quadraticCurveTo(0, 92, -46, 70); pen.quadraticCurveTo(-86, 20, -78, -86); pen.fill();
    pen.fillStyle = cloth;
    pen.beginPath(); pen.moveTo(-68, -80); pen.lineTo(64, -80); pen.quadraticCurveTo(72, 14, 38, 60); pen.quadraticCurveTo(0, 78, -40, 60); pen.quadraticCurveTo(-74, 14, -68, -80); pen.fill();
    pen.fillStyle = light;
    pen.fillRect(-84, -98, 168, 22);
    pen.strokeStyle = LOOK.leaf;
    pen.globalAlpha = .7;
    pen.setLineDash([7, 6]);
    pen.lineWidth = 2;
    pen.beginPath(); pen.moveTo(-78, -87); pen.lineTo(78, -87); pen.stroke();
    pen.setLineDash([]);
    pen.globalAlpha = 1;
    // The hole at the foot of it, where the sand comes out, and how much is left inside.
    pen.fillStyle = dark;
    pen.beginPath(); pen.ellipse(0, 68, 26, 8, 0, 0, 7); pen.fill();
    for (let i = 0; i < (GRAINS - out); i++) grain(pen, { x: 46 * (seed(i + 60) - .5), y: 50 - 40 * seed(i + 30), size: 3 + 2 * seed(i), tone: LOOK.grain[i % 4], star: i % 6 === 0 });
    pen.restore();
    for (const g of grains) if (!g.rest) grain(pen, g);
  }
  function grain(pen, { x, y, size, tone, star }) {
    pen.fillStyle = tone;
    pen.beginPath();
    if (star) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = size * (i % 2 ? 1 : 2.1); if (i) pen.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); else pen.moveTo(x + r, y); }
    else pen.arc(x, y, size, 0, 7);
    pen.fill();
  }
  stage.hint(() => { const f = field(); return { x: f.x + f.w * .2, y: f.y + f.h * .5 }; }, () => { const f = field(); return { x: f.x + f.w * .75, y: f.y + f.h * .5 }; });
  return { close: stage.close, get state() { return { part, lines: lines.length, out, gone, field: field(), pocket: { ...home(), dx: pocket.x } }; } };
}
