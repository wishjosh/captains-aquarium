// The end of the second chapter: the three pictures of the same corals side by side, early summer, midsummer and autumn,
// each coral with its number, and under them ten corals of the thicket as they were in summer and as they are now.
// One that did not come back is another shape: broken stubs under dull green fur. A touch ends it.
// The fourth chapter ends with four pages, a year of them, and no tens: the pages are taller then, and lie in the middle.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid61";
import { LOOK, closeCoral, colour, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid61";
import { CARD, clamp, mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid61";
import { paint } from "./palette.mjs?v=kid61";

const KINDS = ["branch", "table", "mound"], STATES = ["well", "pale", "white", "lost"];
const words = { laid: "세 장을 나란히 놓았어요.", year: "네 계절을 나란히 놓았어요.", both: "돌아오지 못한 산호도 있어요.", thicket: name => `${name} 덤불`, lost: "돌아오지 못한 산호 ▾" };
// When each thing comes: the pages one after another, then the ten corals of each season.
const COMES = { page: .32, tens: 1.5, row: .55, read: 3.2 };

// A coral as small as a fingertip, `state` as it is told apart by shape as well as by colour.
function little(state) {
  const b = pieces(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), m = new T.Matrix4(), one = new T.Vector3(1, 1, 1), lost = state === "lost", white = state === "white", coral = paint.okinawaCoral;
  const base = colour(lost ? LOOK.sheet.fur[0] : white ? coral.white : LOOK.ramps.branch[state === "well" ? 1 : 3]), tip = colour(lost ? LOOK.sheet.fur[2] : LOOK.ramps.branch[5]), cool = colour(white ? coral.whiteShade : lost ? LOOK.sheet.furDark : LOOK.ramps.branch[state === "well" ? 0 : 2]);
  const limb = (x, lean, long, thick, n) => {
    const way = new T.Vector3(Math.sin(lean), Math.cos(lean), .12 * (n % 3 - 1)).normalize(), from = new T.Vector3(x, 0, .1 * (n % 2));
    b.add(new T.CylinderGeometry(thick * .78, thick, long, 6, lost ? 3 : 1), (p, c) => {
      c.copy(cool).lerp(base, clamp((p.y + .1) / .5, 0, 1));
      // Fur lies on a dead one in dark and light rings.
      return lost ? c.set(LOOK.sheet.fur[Math.floor(p.y * 9 + n) % 2 ? 1 : 2]) : c;
    }, m.compose(from.clone().addScaledVector(way, long / 2), q.setFromUnitVectors(up, way), one));
    const end = from.clone().addScaledVector(way, long);
    if (!lost) { b.add(new T.IcosahedronGeometry(thick * .9, 0), (p, c) => c.copy(tip), m.compose(end, q, one)); if (long > .8) for (const side of [-1, 1]) { const w2 = new T.Vector3(Math.sin(lean + side * .75), Math.cos(lean + side * .75), 0), f2 = from.clone().addScaledVector(way, long * .55); b.add(new T.CylinderGeometry(thick * .6, thick * .75, long * .42, 5), base, m.compose(f2.clone().addScaledVector(w2, long * .21), q.setFromUnitVectors(up, w2), one)); b.add(new T.IcosahedronGeometry(thick * .7, 0), tip, m.compose(f2.addScaledVector(w2, long * .42), q, one)); } }
    else for (let i = 0; i < 5; i++) { const a = i * 2.4 + n, y = long * (.25 + .15 * i); b.add(new T.ConeGeometry(.05, .3, 4), LOOK.sheet.fur[i % 3], put(from.x + way.x * y + Math.cos(a) * thick, way.y * y - .06, from.z + .16, 0, 0, Math.cos(a) > 0 ? -2.5 : 2.5)); }
  };
  if (lost) { [[-.44, -.42, .5], [-.12, -.08, .82], [.22, .2, .42], [.5, .5, .62]].forEach(([x, lean, long], i) => limb(x, lean, long, .17, i)); b.add(new T.CylinderGeometry(.07, .09, .6, 5), LOOK.sheet.fur[1], put(.75, .06, .3, 0, .4, 1.45)); }
  else [[-.4, -.55, .95], [-.14, -.18, 1.25], [.14, .16, 1.12], [.4, .52, .9]].forEach(([x, lean, long], i) => limb(x, lean, long, .12, i));
  // The light is laid into the colour, as on the corals seen close.
  const g = b.geometry(), n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) { const k = clamp(.84 + .2 * (n.getY(i) * .7 + n.getZ(i) * .5 - n.getX(i) * .45), .66, 1.03); c.setXYZ(i, Math.min(1, c.getX(i) * k), Math.min(1, c.getY(i) * k), Math.min(1, c.getZ(i) * k)); }
  return g;
}
// A flat with round corners, its middle at (x, y).
function card(b, x, y, w, h, r, tint, z = 0) {
  const s = new T.Shape(), l = x - w / 2, d = y - h / 2;
  s.moveTo(l + r, d).lineTo(l + w - r, d).quadraticCurveTo(l + w, d, l + w, d + r).lineTo(l + w, d + h - r).quadraticCurveTo(l + w, d + h, l + w - r, d + h).lineTo(l + r, d + h).quadraticCurveTo(l, d + h, l, d + h - r).lineTo(l, d + r).quadraticCurveTo(l, d, l + r, d);
  b.add(new T.ShapeGeometry(s, 5), tint, put(0, 0, z));
}

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio, drawings = [], tens = [] } = {}) {
  const year = drawings.length > 3;
  const stage = await handStage(host, { name: year ? "네 계절의 산호 그림" : "세 장의 산호 그림", reduced, onLeave, audio, flat: true });
  const { scene } = stage, look = LOOK.sheet;
  if (stage.closed) return { close() {} };
  scene.background = colour(look.desk);
  const flatPaint = new T.MeshBasicMaterial({ vertexColors: true }), cellOf = value => clamp(Math.round(value) || 0, 0, CARD.cells - 1);
  const text = (content, css, parent) => { const node = stage.el("b", "", parent); node.textContent = content; node.style.cssText = "position:absolute;left:0;top:0;white-space:nowrap;line-height:1.2;opacity:0;" + css; return node; };

  const pages = drawings.map((d, i) => {
    const group = new T.Group(), paper = new T.Mesh(new T.BufferGeometry(), flatPaint);
    group.add(paper);
    const corals = KINDS.map(kind => { const mesh = closeCoral(kind, LOOK.ramps[kind][cellOf(d[kind])]); mesh.rotation.x = .3; group.add(mesh); return mesh; });
    scene.add(group);
    return { group, paper, corals, x: 0, y: 0, name: text(d.name, "font-size:16px;font-weight:850;text-align:center" + (year ? ";letter-spacing:-.06em" : "")), temp: d.temp ? text(d.temp + "℃", "font-size:14px;font-weight:750;text-align:center") : null,
      numbers: KINDS.map(kind => text(CARD.cells - cellOf(d[kind]), "min-width:22px;box-sizing:border-box;padding:1px 5px;border-radius:9px;background:var(--paper);border:2px solid var(--butter-edge);font-size:15px;font-weight:850;text-align:center")), at: [], shown: 0, heard: false, i };
  });
  // The ten corals of a season in the order of how they are, so that each stands over the same one of the next.
  const rows = tens.map((t, i) => ({ list: STATES.flatMap((state, n) => Array(Math.max(0, t[state] ?? 0)).fill(n)), name: text(words.thicket(t.name), "font-size:14px;font-weight:800"), lost: t.lost ? text(words.lost, "font-size:12.5px;font-weight:750;color:var(--text-soft)") : null, strip: new T.Mesh(new T.BufferGeometry(), flatPaint), at: [], w: 0, shown: 0, i }));
  for (const row of rows) scene.add(row.strip);
  const kinds = STATES.map((state, n) => { const mesh = new T.InstancedMesh(little(state), flatPaint, Math.max(1, rows.reduce((sum, row) => sum + row.list.filter(k => k === n).length, 0))); mesh.frustumCulled = false; scene.add(mesh); return mesh; });
  const dummy = new T.Object3D();

  // ---- Where everything lies: a length is a pixel, the middle of the free part of the screen is 0 ----
  function layout(width, height) {
    const r = stage.room, W = width - 20, H = r.bottom - r.top - 6, wide = width >= height, big = parseFloat(getComputedStyle(pages[0]?.name ?? stage.play).fontSize) / 16 || 1;
    const alone = year && !rows.length, area = alone && wide ? Math.min(W, 620) : wide ? W * .58 : W, gap = wide ? 12 : 7, pw = (area - gap * (pages.length - 1)) / Math.max(1, pages.length), head = Math.round(46 * big), label = 21 * big;
    // Ten in one line, or five over five where the screen has the height for it.
    const tight = Math.min((W - 12) / 10, 40), spare = (H - head - pw * .84 * 3 - 22) / Math.max(1, rows.length) - label - 10, double = wide || spare / 2 > tight * 1.25, lines = double ? 2 : 1, per = 10 / lines;
    const icon = wide ? Math.min((W - area - 34) / 5, (H - 2 * label - 26) / 4) : double ? Math.min((W - 12) / 5, spare / 2, 62) : tight, step = wide ? icon : (W - 12) / per, rowTall = label + 10 + icon * (double ? 2 : 1.22);
    const under = wide ? 0 : rows.length * rowTall + 12, cell = Math.min((H - under - head - 14) / 3, pw * (alone ? 1.34 : wide ? .72 : double ? .84 : 1.02)), ph = head + cell * 3 + 8, total = wide ? Math.max(ph, rows.length * rowTall) : ph + under, top = total / 2;
    stage.look(0, 0, 0, r.right - r.left, r.bottom - r.top, true);
    pages.forEach((page, i) => {
      const b = pieces();
      page.x = (wide && !alone ? -W / 2 : -area / 2) + pw / 2 + i * (pw + gap);
      page.y = wide ? 0 : top - ph / 2;
      card(b, 0, -3, pw, ph, 12, look.edge, -30);
      card(b, 0, 0, pw, ph, 12, look.paper, -29.5);
      card(b, 0, ph / 2 - head / 2 - 2, pw - 8, head - 6, 9, look.bands[Math.min(i, look.bands.length - 1)], -29);
      page.at = KINDS.map((kind, k) => {
        const y = ph / 2 - head - cell * (k + .5) - 1, s = cell - 5;
        card(b, 0, y, pw - 8, s, 8, look.water, -29);
        card(b, 0, y - s * .34, pw - 8, s * .32, 8, look.bed, -28.8);
        b.add(new T.CircleGeometry(1, 20), look.shade, put(2, y - s * .3, -28.6, 0, 0, 0, Math.min(pw, cell * 1.2) * .33, s * .06, 1));
        const size = Math.min((pw - 14) / 2.35, s / (kind === "mound" ? 1.75 : 1.62)) * (kind === "table" ? .92 : 1);
        page.corals[k].position.set(0, y - s * .33 + (kind === "mound" ? size * .26 : 0), 0);
        page.corals[k].scale.set(size, size, Math.min(size, 24));
        return { x: pw / 2 - 19, y: alone && !wide ? y + s / 2 - 15 : y - s / 2 + 13 };
      });
      page.paper.geometry.dispose();
      page.paper.geometry = b.geometry();
      Object.assign(page, { head: ph / 2 - head / 2 - 2, apart: 9 * big });
    });
    rows.forEach((row, i) => {
      const b = pieces(), w = step * per + 12, x0 = wide ? W / 2 - w / 2 : 0, y0 = wide ? rows.length * rowTall / 2 - i * rowTall : top - ph - 12 - i * rowTall, h = rowTall - label - 6;
      card(b, x0, y0 - label - h / 2, w, h, 9, look.water, -30);
      for (let l = 0; l < lines; l++) card(b, x0, y0 - label - h / lines * (l + 1) + h / lines * .16, w, h / lines * .32, 9, look.bed, -29.8);
      row.strip.geometry.dispose();
      row.strip.geometry = b.geometry();
      row.at = row.list.map((kind, n) => ({ kind, x: x0 - w / 2 + 6 + step * (n % per + .5), y: y0 - label - h / lines * (Math.floor(n / per) + 1) + icon * .16, size: icon * .52 }));
      row.label = { x: x0 - w / 2 + 2, y: y0 - label / 2 + 1, right: x0 + w / 2 - 2 };
    });
  }

  let age = 0, sent = false, said = 0;
  const last = () => COMES.tens + rows.length * COMES.row + .5;
  const set = (node, x, y, shown, shift = "-50%") => { if (!node) return; const p = stage.project(x, y, 0); node.style.opacity = shown; node.style.transform = `translate(${p.x}px, ${p.y}px) translate(${shift}, -50%)`; };
  const game = {
    take() { if (age > 1.1 && age < last()) age = last(); else game.drop(); },
    // A finger that was already down when the last of it came ends it as it leaves.
    drop() { if (age >= last() + .25 && !sent) { sent = true; stage.cue("notch", .3); game.leaving = true; } },
    frame(dt, time) {
      if (game.leaving) { game.leaving = false; onDone?.({}); return; }
      age += dt;
      for (const page of pages) {
        const u = reduced ? 1 : smooth((age - .1 - page.i * COMES.page) / .4);
        if (u > .1 && !page.heard) { page.heard = true; stage.audio.noise(.09, .09, 2200 - 300 * page.i); stage.audio.tone(420 + 70 * page.i, 460 + 80 * page.i, .1, .06, .05); }
        page.group.position.set(page.x, page.y - 60 * (1 - u), 0);
        page.group.visible = u > .01;
        const y = page.y - 60 * (1 - u);
        set(page.name, page.x, y + page.head + (page.temp ? page.apart : 0), u);
        set(page.temp, page.x, y + page.head - page.apart, u);
        page.numbers.forEach((node, k) => set(node, page.x + page.at[k].x, y + page.at[k].y, u));
        // The three of a kind sway together, so that the eye goes across.
        page.corals.forEach((coral, k) => { coral.rotation.z = reduced ? 0 : .025 * Math.sin(time * 1.1 + k * 1.4); });
      }
      const counts = [0, 0, 0, 0];
      for (const row of rows) {
        const u = reduced ? 1 : smooth((age - COMES.tens - row.i * COMES.row) / .35);
        row.strip.visible = u > .01;
        set(row.name, row.label.x, row.label.y, u, "0");
        set(row.lost, row.label.right, row.label.y, u, "-100%");
        row.at.forEach((c, n) => {
          const k = reduced ? 1 : smooth((age - COMES.tens - row.i * COMES.row - .1 - n * .045) / .22);
          if (k > .5 && !(c.heard ?? false)) { c.heard = true; stage.audio.tone(c.kind === 3 ? 240 : 420 + 24 * n, c.kind === 3 ? 215 : 450 + 24 * n, .06, .045); }
          dummy.position.set(c.x, c.y, 0);
          dummy.rotation.set(.12, .3 * (seed(n * 3) - .5), reduced || c.kind === 3 ? 0 : .04 * Math.sin(time * 1.3 + n));
          dummy.scale.set(Math.max(.001, c.size * k * (n % 2 ? 1 : -1) ** 2), Math.max(.001, c.size * k * mix(.92, 1.06, seed(n * 5))), Math.max(.001, c.size * k));
          dummy.updateMatrix();
          kinds[c.kind].setMatrixAt(counts[c.kind]++, dummy.matrix);
        });
      }
      kinds.forEach((mesh, n) => { mesh.count = counts[n]; mesh.instanceMatrix.needsUpdate = true; });
      if (said < 1 && age > .3) { said = 1; stage.say(year ? words.year : words.laid); }
      if (said < 2 && age > last() + .4 && tens.at(-1)?.lost) { said = 2; stage.say(words.both); }
      if (said < 3 && age > COMES.read + 1.6) { said = 3; if (!again) stage.hint(() => ({ x: stage.size.width / 2, y: stage.room.bottom - 58 }), undefined, true); }
    },
  };
  stage.onSize = layout;
  stage.play(game);
  return { close: stage.close, stage, get state() { const at = { x: stage.size.width / 2, y: stage.size.height * .6 }; return { step: "look", age, ready: age >= last() + .25, at, to: at, moving: age < last() + .4 }; } };
}
