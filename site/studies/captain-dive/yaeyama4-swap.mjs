// The end of the fourth chapter by hand: two notebooks lie open on the table, the captain's and Nagi's, and a page goes
// from each into the other. The kelp of Jeju is carried over to Nagi's, then the corals of this sea into his own.
// Both drawings are made of the game's own shapes: the kelp is the one that grows in Jeju's sea.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid73";
import { LOOK, closeCoral, colour, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid73";
import { carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid73";
import { eckloniaGeometry } from "../faceted-habitat/jeju-life-geometry.mjs?v=kid73";
import { words4 } from "./yaeyama4-words.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";

const words = { give: "제주 감태 그림을 나기 노트로 옮겨요.", take: "나기의 산호 그림을 내 노트로 옮겨요.", done: "한 쪽씩 바꾸었어요!", mine: "진의 노트", hers: "나기의 노트", kelp: "제주의 감태 · 진" };
// The page to be carried stands up a little from the paper; the other stays where it is until its turn.
export const SWAP = Object.freeze({ near: .62, rise: 1.06, done: 1.5 });

// A flat with round corners, its middle at (x, y).
function card(b, x, y, w, h, r, tint, z = 0) {
  const s = new T.Shape(), l = x - w / 2, d = y - h / 2;
  s.moveTo(l + r, d).lineTo(l + w - r, d).quadraticCurveTo(l + w, d, l + w, d + r).lineTo(l + w, d + h - r).quadraticCurveTo(l + w, d + h, l + w - r, d + h).lineTo(l + r, d + h).quadraticCurveTo(l, d + h, l, d + h - r).lineTo(l, d + r).quadraticCurveTo(l, d, l + r, d);
  b.add(new T.ShapeGeometry(s, 5), tint, put(0, 0, z));
}
// A small stand of kelp, one drawing: each corner keeps how far it may sway.
function kelps(look) {
  const b = pieces(), low = colour(look.kelp[0]), mid = colour(look.kelp[1]), tip = colour(look.kelp[2]);
  [[-.42, -.5, 1.02, 1.1, 1], [.4, -.45, 1.1, 2.2, 0], [-.86, -.1, .8, .5, 0], [.84, -.05, .84, 2.6, 1], [0, .1, 1.24, 1.4, 1], [-.5, .5, .62, 2.9, 0], [.48, .5, .56, .4, 1]].forEach(([x, z, size, turn, kind]) => {
    const g = eckloniaGeometry(kind), one = g.index ? g.toNonIndexed() : g, at = one.attributes.position, shade = one.attributes.color, tones = [];
    for (let i = 0; i < at.count; i++) tones.push([at.getY(i), Math.abs(at.getX(i)), shade ? shade.getX(i) : 1]);
    let i = 0;
    b.add(one, (p, c) => { const [y, side, tone] = tones[i++]; return c.copy(low).lerp(mid, smooth((y - .15) / .8)).lerp(tip, .85 * Math.max(smooth((side - .2) / .35), smooth((y - 1.2) / .4))).multiplyScalar(.86 + .16 * tone); }, put(x, -.16 * z, z, 0, turn, 0, size * 1.12, size, size));
  });
  const g = b.geometry(), n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) { const light = clamp(.86 + .2 * Math.abs(n.getZ(i)) * .6 + .1 * n.getY(i), .74, 1.05); c.setXYZ(i, Math.min(1, c.getX(i) * light), Math.min(1, c.getY(i) * light), Math.min(1, c.getZ(i) * light)); }
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })), still = g.attributes.position.array.slice();
  return { mesh, sway(time, much) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = still[i * 3], y = still[i * 3 + 1], up = Math.max(0, y - .2); p.setX(i, x + much * up * up * .075 * Math.sin(time * 1.5 + x * 1.3)); }
    p.needsUpdate = true;
  } };
}

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "노트 한 쪽씩 바꾸기", reduced, onLeave, audio, flat: true });
  if (stage.closed) return { close() {} };
  const { scene } = stage, look = paint.okinawaHands4.swap, flat = new T.MeshBasicMaterial({ vertexColors: true });
  scene.background = colour(look.table);
  const font = getComputedStyle(stage.over).fontFamily;
  const hostBox = stage.over.parentElement;
  const instruction = hostBox.querySelector(".hands-line");
  const instructionBottom = () => instruction.getBoundingClientRect().bottom - hostBox.getBoundingClientRect().top + 4;

  // ---- The table and the two books ----
  const table = new T.Mesh(new T.BufferGeometry(), flat);
  scene.add(table);
  const names = [words.mine, words.hers].map(text => { const node = stage.el("b", ""); node.textContent = text; node.style.cssText = "position:absolute;left:0;top:0;white-space:nowrap;font-size:15px;font-weight:850;line-height:1.2"; return node; });

  // ---- The two pages, each with its drawing and what is written under it ----
  function written(text) {
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
    canvas.width = 512;
    canvas.height = 72;
    pen.font = `800 44px ${font}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = look.ink;
    pen.fillText(text, 256, 38, 500);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(1, 72 / 512), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  }
  const kelp = kelps(look), corals = new T.Group();
  for (const [kind, x, y, size, step] of [["mound", .86, .2, .84, 2], ["table", -.74, .3, .86, 2], ["branch", .02, -.12, 1.02, 2]]) {
    const coral = closeCoral(kind, LOOK.ramps[kind][step]);
    coral.position.set(x, y, y < 0 ? .6 : 0);
    coral.rotation.x = .34;
    coral.scale.setScalar(size);
    corals.add(coral);
  }
  const pages = [[kelp.mesh, words.kelp, look.kelpWater], [corals, words4.caption, look.coralWater]].map(([drawing, text, water], i) => {
    const group = new T.Group(), paper = new T.Mesh(new T.BufferGeometry(), flat), label = written(text);
    group.add(paper, drawing, label);
    scene.add(group);
    return { group, paper, drawing, label, water, i, lift: 0, carry: null, home: { x: 0, y: 0 }, goal: { x: 0, y: 0 } };
  });
  let w = 1, h = 1, step = "give", age = 0, ended = 0, held = false, let_ = false, sent = false;
  let headingBottom = 0;
  const now = () => step === "give" ? pages[0] : step === "take" ? pages[1] : null;

  function layout(width, height) {
    const r = stage.room, W = r.right - r.left, wide = width >= height, title = 25;
    headingBottom = Math.max(r.top, instructionBottom());
    const extra = headingBottom - r.top, H = r.bottom - headingBottom;
    const bw = Math.min(wide ? (W - 22) / 2 : W - 4, (wide ? H - title - 6 : (H - title * 2 - 14) / 2) * 1.52, 470), bh = bw / 1.52;
    stage.look(0, extra / 2, 0, W, r.bottom - r.top, true);
    // Nagi sits across the table, so hers lies further off; on a phone lying down the two lie side by side.
    const at = wide ? [{ x: -bw / 2 - 9, y: -title / 2 }, { x: bw / 2 + 9, y: -title / 2 }] : [{ x: 0, y: -bh / 2 - title - 5 }, { x: 0, y: bh / 2 + 5 }];
    const b = pieces();
    for (let i = -9; i <= 9; i++) b.add(new T.PlaneGeometry(74, 2400), (p, c) => c.set(look.table).lerp(colour(look.tableLine), .08 + .16 * Math.abs(Math.sin(i * 7.3))), put(i * 76, 0, -39));
    b.add(new T.PlaneGeometry(2400, 2400), colour(look.table).lerp(colour(look.tableLine), .75).getHex(), put(0, 0, -39.5));
    w = bw * .455;
    h = bh * .9;
    at.forEach(({ x, y }, i) => {
      card(b, x + 3, y - 5, bw, bh, 14, look.shade, -38);
      card(b, x, y, bw, bh, 14, look.covers[i], -37);
      for (const s of [-1, 1]) card(b, x + s * bw * .2375, y, bw * .467, bh * .93, 7, look.page, -36);
      b.add(new T.PlaneGeometry(5, bh * .93), look.leaf, put(x, y, -35.5));
      // The left page has its own small notes: a fish of its owner and lines of writing.
      const l = x - bw * .2375, tint = look.notes[i];
      b.add(new T.CircleGeometry(1, 14), tint, put(l - w * .05, y + h * .27, -35, 0, 0, 0, w * .2, h * .085, 1)).add(new T.CircleGeometry(1, 3), tint, put(l + w * .2, y + h * .27, -35, 0, 0, Math.PI, w * .11, h * .09, 1)).add(new T.CircleGeometry(1, 10), look.page, put(l - w * .15, y + h * .285, -34.8, 0, 0, 0, w * .04, w * .04, 1)).add(new T.CircleGeometry(1, 8), look.ink, put(l - w * .155, y + h * .285, -34.6, 0, 0, 0, w * .02, w * .02, 1));
      for (let n = 0; n < 5; n++) { const long = w * [.74, .66, .72, .5, .3][(n + i * 2) % 5]; card(b, l - w * .39 + long / 2, y + h * (.07 - n * .1), long, Math.max(2, h * .016), 1, look.pencil, -35); }
      // Where a page will lie: a dashed frame on the paper.
      const gx = x + bw * .2375;
      for (let n = 0; n < 11; n++) for (const s of [-1, 1]) b.add(new T.PlaneGeometry(w * .05, 2), look.pencil, put(gx + w * .9 * ((n + .5) / 11 - .5), y + s * h * .46, -35));
      for (let n = 0; n < 13; n++) for (const s of [-1, 1]) b.add(new T.PlaneGeometry(2, h * .045), look.pencil, put(gx + s * w * .46, y + h * .9 * ((n + .5) / 13 - .5), -35));
      const p = { x: gx, y };
      Object.assign(pages[i].home, p);
      Object.assign(pages[1 - i].goal, p);
      names[i].style.color = "var(--text)";
      names[i].at = { x: x - bw / 2 + 8, y: y + bh / 2 + title / 2 };
    });
    table.geometry.dispose();
    table.geometry = b.geometry();
    for (const page of pages) {
      const p = pieces(), room = h * .82;
      card(p, 2.5, -3.5, w, h, 7, look.shade, -.4);
      card(p, 0, 0, w, h, 7, look.sheet, -.2);
      card(p, 0, h * .075, w * .91, h * .78, 6, page.water[0], 0);
      card(p, 0, h * .075 - h * .29, w * .91, h * .2, 6, page.water[1], .1);
      // What swims there, drawn as small as a thumb: a fish of its own sea, and the light coming in from above.
      for (const [x, y, size, way] of page.i ? [[-.24, .33, .07, 1], [-.02, .27, .055, 1], [.27, .36, .06, -1]] : [[.29, .37, .06, -1], [-.3, .3, .05, 1]]) p.add(new T.CircleGeometry(1, 12), look.fish[page.i], put(x * w, y * h, 1, 0, 0, 0, size * w, size * w * .56, 1)).add(new T.CircleGeometry(1, 3), look.fish[page.i], put((x - way * size * 1.15) * w, y * h, 1, 0, 0, way > 0 ? Math.PI * 0 : Math.PI, size * w * .5, size * w * .52, 1)).add(new T.CircleGeometry(1, 8), look.ink, put((x + way * size * .5) * w, y * h + size * w * .1, 2, 0, 0, 0, size * w * .13, size * w * .13, 1));
      p.add(new T.PlaneGeometry(w * .3, h * .055), look.tape, put(0, h * .5, 26, 0, 0, .05));
      page.paper.geometry.dispose();
      page.paper.geometry = p.geometry();
      const size = page.i ? w * .262 : Math.min(w * .345, h * .37);
      page.drawing.position.set(0, h * .075 - room * (page.i ? .26 : .38), 6);
      page.drawing.scale.set(size, size, Math.min(size, 9));
      page.label.position.set(0, -h * .4, .4);
      page.label.scale.setScalar(w * .98);
      const old = page.carry, done = old?.done;
      page.carry = newCarry(done ? page.goal : page.home, page.goal, Math.min(w, h) * SWAP.near);
      page.carry.done = !!done;
    }
  }

  const point = hand => stage.onto(hand.x, hand.y, "z", 0);
  const seen = p => stage.project(p.x, p.y, 0);
  function ask() {
    const page = now();
    stage.say(words[step]);
    if (step === "take" && instructionBottom() > headingBottom) {
      const { width, height } = stage.size;
      layout(width, height);
    }
    stage.hint(() => seen(page.carry), () => seen(page.goal));
  }
  function arrived(page) {
    held = false;
    stage.cue("notch", .3);
    stage.audio.noise(.12, .09, 2100);
    page.drop = .5;
    if (step === "give") { step = "take"; ask(); }
    else {
      step = "done";
      stage.hint(null);
      stage.say(words.done, true);
      stage.cue("free");
    }
  }
  const game = {
    take(hand) {
      const page = now(), p = page && point(hand);
      if (!p) return;
      // Anywhere near the page will do, for a small hand or a small screen.
      if (Math.abs(p.x - page.carry.x) < w * .75 && Math.abs(p.y - page.carry.y) < h * .65) { held = true; carryTake(page.carry, p); stage.audio.noise(.07, .06, 2600); }
    },
    move(hand) { const p = held && point(hand); if (p) carryTo(now().carry, p); },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      age += dt;
      const { hand } = stage, page = now(), touch = { held, let: hand.let && let_, moved: hand.moved, taps: hand.taps };
      let_ = false;
      if (page && carryStep(page.carry, touch, dt)) arrived(page);
      for (const each of pages) {
        if (each.carry.done) carryStep(each.carry, touch, dt);
        const up = each === now() ? held ? 1 : .35 + (reduced ? 0 : .2 * Math.sin(time * 2.6)) : 0;
        each.lift = mix(each.lift, up, toward(9, dt));
        each.group.position.set(each.carry.x, each.carry.y + each.lift * 3, each === now() ? 20 : each.carry.done ? 1 : 0);
        each.group.scale.setScalar(mix(1, SWAP.rise, each.lift));
        each.group.rotation.z = reduced ? 0 : each.lift * .03 * Math.sin(time * 2.1);
        if (each.i) corals.rotation.z = 0;
      }
      // The kelp dances once it has come to her.
      if (!reduced) kelp.sway(time, pages[0].carry.done ? 1.5 : .6);
      names.forEach(node => { const p = seen(node.at); node.style.transform = `translate(${p.x}px, ${p.y}px) translate(0, -50%)`; });
      if (step === "done" && !sent) { ended += dt; if (ended > SWAP.done) { sent = true; onDone?.({}); } }
    },
  };
  stage.onSize = layout;
  ask();
  stage.play(game);
  if (again) stage.hint(null);
  return { close: stage.close, stage, get state() { const page = now() ?? pages[1]; return { step, share: closeness(page.carry), at: seen(page.carry), to: seen(page.goal), held }; } };
}
