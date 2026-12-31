// Two leaves change hands in the boat at night. Sils' leaf is the lake through the day: its last cell, the night, is drawn here by hand. Then Jin's
// leaf, the tides of Yaeyama, goes over to Sils, and the four cells laid on one another are leafed through: the golden flock goes round the lake.
import { paperStage, leaf, font } from "./sea-paper.mjs?v=kid73";
import { drawLake, inLake } from "./palau-frame-lake.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";

const NOTE = paint.palauNote, clamp = (v, low, high) => Math.max(low, Math.min(high, v)), smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const words = { draw: "밤의 호수에 해파리를 그려요", more: "호수 곳곳에 콕콕 찍어요", drawn: "다 그렸어요", give: "내 물때 그림을 실스에게 건네요", flip: "그림을 옆으로 넘겨 봐요", turned: "해파리의 하루가 한 바퀴 돌았어요!", go: "다음으로",
  mine: "야에야마의 물때 · 진", summer: "여름 낮", winter: "겨울 밤", cells: ["아침", "한낮", "늦은 오후", "밤"] };
const CELLS = 4, FEW = 5, MOST = 40;

export async function open(host, { reduced = false, onDone, onLeave, audio } = {}) {
  const paper = await paperStage(host, { reduced, onLeave, audio }, "노트 한 쪽 바꾸기");
  const { stage } = paper, dots = [];
  if (stage.closed) return { close() {} };
  let part = "draw", k = 0, mine = { x: 0, y: 0, held: false, given: 0 }, t = 3, far = 0, turned = 0, seen = new Set(), tapped = -9;
  const wide = () => paper.w > paper.h;
  // The leaf with its four cells: two by two on a tall screen, in a row on a low one.
  function sheet() {
    if (wide()) { const w = Math.min(paper.w * .94, 900), cell = (w - 50) / 4; return { x: paper.w / 2, y: paper.h * .5 + 8, w, h: cell * .64 + 48, cell, cols: 4 }; }
    const w = Math.min(paper.w * .94, 460, (paper.h - 210) * .92), cell = (w - 30) / 2;
    return { x: paper.w / 2, y: Math.max(paper.h * .45, 118 + (cell * .64 + 30)), w, h: 2 * (cell * .64 + 30) + 16, cell, cols: 2 };
  }
  function cellAt(i, s = sheet()) { return { x: 10 + (i % s.cols) * (s.cell + 10), y: 12 + Math.floor(i / s.cols) * (s.cell * .64 + 30), w: s.cell, h: s.cell * .64 }; }
  // The night cell comes near to be drawn in.
  function big() { const w = Math.min(paper.w - 46, 560, (paper.h - 190) * 1.55), h = w * .64; return { x: paper.w / 2 - w / 2, y: Math.max(98, paper.h * .45 - h / 2), w, h }; }
  const card = () => { const w = wide() ? 210 : Math.min(paper.w * .56, 230); return { w, h: w * .74, x: paper.w * (wide() ? .3 : .5), y: paper.h - (wide() ? 90 : 130) }; };
  const done = paper.action(words.drawn, () => { if (part !== "draw") return; part = "back"; k = 1; done.hidden = true; stage.cue("signal"); });
  const go = paper.action(words.go, () => { go.hidden = true; onDone?.({ dots }); });
  // The finger that shows how. A touch puts it away; it comes back when the hand lets go and the part is still to do.
  const hints = {
    give: () => stage.hint(() => { const c = card(); return { x: c.x, y: c.y }; }, () => { const c = card(); return { x: c.x, y: c.y - paper.h * .28 }; }),
    flip: () => stage.hint(() => ({ x: paper.w * .66, y: paper.h * .5 }), () => ({ x: paper.w * .34, y: paper.h * .5 })),
  };
  function put(hand) {
    const b = big(), x = (hand.x - b.x) / b.w, y = (hand.y - b.y) / b.h;
    if (!inLake(x, y) || dots.length >= MOST || dots.some(([a, c]) => Math.hypot((a / 99 - x) * 1.55, c / 99 - y) < .055)) return;
    dots.push([Math.round(x * 99), Math.round(y * 99)]);
    tapped = stage.time;
    stage.hint(null);
    stage.cue("notch");
    done.hidden = dots.length < FEW;
  }
  stage.play({
    take(hand) {
      if (part === "draw") put(hand);
      if (part === "give") { const c = card(); mine.held = Math.abs(hand.x - c.x - mine.x) < c.w * .7 && Math.abs(hand.y - c.y - mine.y) < c.h * .8; if (mine.held) stage.hint(null); }
      if (part === "flip") stage.hint(null);
    },
    move(hand, dx, dy) {
      if (part === "draw") put(hand);
      if (part === "give" && mine.held) { mine.x += dx; mine.y = Math.min(20, mine.y + dy); if (mine.y < -paper.h * .24) { part = "given"; mine.held = false; stage.cue("signal"); } }
      if (part === "flip" || part === "turned") { far += Math.abs(dx); t = (t + Math.abs(dx) / (paper.w * .24)) % CELLS; }
    },
    drop() { if (mine.held || part === "flip") hints[part]?.(); mine.held = false; },
    frame(dt, time) {
      if (part === "draw") stage.say(dots.length ? words.more : words.draw);
      if (part === "back") { k = Math.max(0, k - dt * (reduced ? 9 : 1.6)); if (!k) { part = "give"; stage.say(words.give); hints.give(); } }
      if (part === "give" && !mine.held) { mine.x += -mine.x * Math.min(1, dt * 8); mine.y += -mine.y * Math.min(1, dt * 8); }
      if (part === "given") { mine.given = Math.min(1, mine.given + dt * (reduced ? 9 : 1.3)); if (mine.given === 1) { part = "flip"; t = 0; stage.say(words.flip); hints.flip(); } }
      if (part === "flip") { seen.add(Math.floor(t)); if (far > paper.w * .9 && seen.size === CELLS) { part = "turned"; stage.say(words.turned, true); stage.cue("signal"); go.hidden = false; } }
      // Once leafed through, it goes on by itself.
      if (part === "turned") { turned += dt; if (!reduced && !stage.hand.held) t = (t + dt * .62) % CELLS; }
      paper.picture(pen => {
        if (part === "draw" || part === "back") return drawNight(pen, part === "draw" ? 1 : smooth(k));
        if (part === "flip" || part === "turned") return drawFlip(pen);
        drawSils(pen);
        drawMine(pen);
      });
    },
  });
  const label = (pen, says, x, y, size = 14, weight = 750) => { pen.font = font(stage, size, weight); pen.fillStyle = NOTE.line; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(says, x, y); };
  function lake(pen, x, y, w, h, at, options) { pen.save(); pen.translate(x, y); pen.beginPath(); pen.rect(0, 0, w, h); pen.clip(); drawLake(pen, w, h, at, options); pen.restore(); }
  function drawSils(pen, hide = false) {
    const s = sheet(), up = smooth(mine.given) * -10;
    leaf(pen, s.x, s.y + up, s.w, s.h, .008, () => {
      for (let i = 0; i < CELLS; i++) {
        const c = cellAt(i, s);
        if (i < 3) lake(pen, c.x, c.y, c.w, c.h, i); else lake(pen, c.x, c.y, c.w, c.h, 3, hide ? { empty: true } : { dots, flock: dots.length });
        label(pen, words.cells[i], c.x + c.w / 2, c.y + c.h + 13);
      }
    });
  }
  function drawNight(pen, near) {
    drawSils(pen, true);
    const s = sheet(), c = cellAt(3, s), b = big(), x0 = s.x - s.w / 2 + c.x, y0 = s.y - s.h / 2 + c.y, mix = (a, z) => a + (z - a) * near;
    const x = mix(x0, b.x), y = mix(y0, b.y), w = mix(c.w, b.w), h = mix(c.h, b.h);
    pen.globalAlpha = .55 * near;
    pen.fillStyle = NOTE.dark[1];
    pen.fillRect(0, 0, paper.w, paper.h);
    pen.globalAlpha = 1;
    leaf(pen, x + w / 2, y + h / 2 + 14 * near, w + 20 * near, h + 48 * near, 0, () => {
      lake(pen, 10 * near, 10 * near, w, h, 3, { dots, flock: dots.length, empty: !dots.length });
      if (near > .5) label(pen, words.cells[3], w / 2 + 10, h + 28, 16, 800);
    });
  }
  // Jin's leaf: by day in summer the water is out, by night in winter.
  function drawMine(pen) {
    const c = card(), g = smooth(mine.given);
    pen.globalAlpha = 1 - g;
    leaf(pen, c.x + mine.x, c.y + mine.y - g * paper.h * .7, c.w, c.h, -.03, () => {
      const w = (c.w - 24) / 2, h = c.h - 56;
      [[words.summer, NOTE.water, NOTE.sun], [words.winter, NOTE.dark, NOTE.star]].forEach(([says, water, light], i) => {
        const x = 8 + i * (w + 8), y = 10, low = y + h * .74;
        pen.fillStyle = i ? NOTE.dark[1] : NOTE.water[0];
        pen.fillRect(x, y, w, h);
        pen.fillStyle = light;
        pen.beginPath(); pen.arc(x + w * .72, y + h * .24, w * .11, 0, 7); pen.fill();
        if (i) { pen.fillStyle = NOTE.dark[1]; pen.beginPath(); pen.arc(x + w * .67, y + h * .21, w * .095, 0, 7); pen.fill(); }
        pen.fillStyle = NOTE.paper;
        pen.fillRect(x, low, w, y + h - low);
        // The wall of stones stands dry in it.
        pen.fillStyle = NOTE.soft;
        for (let j = 0; j < 6; j++) { pen.beginPath(); pen.arc(x + w * (.14 + .144 * j), low - 3 + 2 * Math.sin(j * 2), w * .085, 0, 7); pen.fill(); }
        pen.strokeStyle = i ? NOTE.water[1] : NOTE.calm;
        pen.lineWidth = 2;
        pen.beginPath(); for (let j = 0; j <= 12; j++) { const px = x + w * j / 12, py = y + h * .5 + 3 * Math.sin(j * 1.6); if (j) pen.lineTo(px, py); else pen.moveTo(px, py); } pen.setLineDash([4, 4]); pen.stroke(); pen.setLineDash([]);
        label(pen, says, x + w / 2, y + h + 13, 13);
      });
      label(pen, words.mine, c.w / 2, c.h - 13, 13, 800);
    });
    pen.globalAlpha = 1;
  }
  function drawFlip(pen) {
    const b = big(), i = Math.floor(t), turn = t - i, shown = Math.min(3, t);
    // Leaves lie under it, one for each cell.
    for (let j = 3; j > 0; j--) leaf(pen, b.x + b.w / 2 + j * 3, b.y + b.h / 2 + 14 + j * 4, b.w + 20, b.h + 48, .006 * j, () => {});
    leaf(pen, b.x + b.w / 2, b.y + b.h / 2 + 14, b.w + 20, b.h + 48, 0, () => {
      // From the night the flock gathers again in the east.
      lake(pen, 10, 10, b.w, b.h, shown, { dots, flock: 34 });
      if (t > 3 && turn > .35) { pen.globalAlpha = smooth((turn - .35) / .65); lake(pen, 10, 10, b.w, b.h, 0); pen.globalAlpha = 1; }
      label(pen, words.cells[t > 3.6 ? 0 : Math.min(3, Math.round(t))], b.w / 2 + 10, b.h + 28, 16, 800);
    });
  }
  stage.hint(() => { const b = big(); return { x: b.x + b.w * .4, y: b.y + b.h * .5 }; }, undefined, "taps");
  return { close: stage.close, get state() { return { part, dots: dots.length, t, far, big: big(), card: card() }; } };
}
