// The photographs on Joey's wall: the whale shark of the sea itself (ningaloo-shark-view.mjs) seen from its left, each time from a little
// elsewhere and in the water of another day, printed on paper with a white border and the stamp of the year. For each print also: the figure
// of its large spots as a second picture, and where on the paper its marks and its stamp are.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { createShark, placeOn, skin } from "./ningaloo-shark-view.mjs?v=kid72";
import { dice, girth, HIDE, spotsOf } from "./ningaloo-spots.mjs?v=kid72";
import { TOP, along } from "./ningaloo-shark.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const LOOK = paint.ningalooRoom, SEA = paint.ningaloo, { PI, sin, cos, abs, max, min, floor, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
// The paper: how wide for its height, and the picture on it. Pixels of the canvas.
export const PRINT = Object.freeze({ wide: 640, tall: 470, edge: 24, foot: 58 });
const PIC = { x: PRINT.edge, y: PRINT.edge, w: PRINT.wide - PRINT.edge * 2, h: PRINT.tall - PRINT.edge - PRINT.foot };
export const STAMP = Object.freeze({ x: PRINT.wide - 74, y: PRINT.tall - 70, r: 58 });

// The hide as ningaloo-spots.mjs lays it out, drawn with the browser's own circles: only the left side and the fins are seen here.
function hideOf(number) {
  const { wide, side, fins } = HIDE, canvas = document.createElement("canvas"), c = canvas.getContext("2d"), { dots, bars, stars } = spotsOf(number, -1);
  canvas.width = wide;
  canvas.height = side * 2 + fins;
  c.fillStyle = "#000";
  c.fillRect(0, 0, wide, canvas.height);
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  c.strokeStyle = "rgb(0,216,0)";
  for (const b of bars) {
    c.lineWidth = 6;
    c.beginPath();
    for (let i = 0; i <= 14; i++) { const v = mix(b.from, b.to * 1.02, i / 14); c.lineTo((b.u + b.lean * v + .0035 * sin(v * 17 + b.wave)) * wide, v * side); }
    c.stroke();
  }
  c.fillStyle = "rgb(255,0,0)";
  const dot = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 2 * PI); c.fill(); };
  // White blooms a little in a photograph, most of all the great spots by which they are told apart.
  for (const [i, d] of dots.entries()) { const r = d.r * (stars.includes(i) ? 1.24 : 1.08); dot(d.u * wide, d.v * side, r * wide, r * side / girth(d.u)); }
  const roll = dice(number + 401);
  for (let x = .008; x < 1; x += .0215) for (let y = .008; y < fins / wide; y += .0215) {
    const u = x + (roll() - .5) * .011, g = y + (roll() - .5) * .011, r = mix(.0026, .0052, roll());
    dot(u * wide, side * 2 + g * wide, r * wide, r * wide);
  }
  const map = new T.CanvasTexture(canvas);
  Object.assign(map, { flipY: false, colorSpace: T.NoColorSpace, anisotropy: 4 });
  return map;
}

// ---- The stamps: one for each year, each with a shape and a colour of its own ----
export function stampOn(c, kind, x, y, r, faint = 1) {
  const tone = LOOK.stamps[kind], put = (dx, dy) => [x + dx * r, y + dy * r];
  c.save();
  c.globalAlpha = faint;
  c.fillStyle = tone.ring;
  c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill();
  c.fillStyle = tone.paper;
  c.beginPath(); c.arc(x, y, r * .86, 0, 2 * PI); c.fill();
  c.fillStyle = c.strokeStyle = tone.ring;
  c.lineWidth = r * .15;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  if (kind === "star") {
    for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, k = i % 2 ? .3 : .68; c.lineTo(...put(cos(a) * k, sin(a) * k + .03)); }
    c.closePath(); c.fill(); c.stroke();
  } else if (kind === "crab") {
    c.ellipse(...put(0, .16), r * .4, r * .28, 0, 0, 2 * PI); c.fill();
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(...put(s * .32, .12 + k * .12)); c.lineTo(...put(s * .6, .12 + k * .19)); c.lineWidth = r * .09; c.stroke(); }
      c.beginPath(); c.moveTo(...put(s * .3, 0)); c.lineTo(...put(s * .46, -.28)); c.lineWidth = r * .11; c.stroke();
      c.beginPath(); c.arc(...put(s * .46, -.42), r * .19, 0, 2 * PI); c.fill();
      c.fillStyle = tone.paper; c.beginPath(); c.moveTo(...put(s * .46, -.4)); c.lineTo(...put(s * .36, -.68)); c.lineTo(...put(s * .56, -.68)); c.fill(); c.fillStyle = tone.ring;
      c.fillStyle = tone.paper; c.beginPath(); c.arc(...put(s * .13, .06), r * .055, 0, 2 * PI); c.fill(); c.fillStyle = tone.ring;
    }
  } else if (kind === "shell") {
    c.moveTo(...put(0, .56));
    c.bezierCurveTo(...put(-.9, .1), ...put(-.62, -.62), ...put(0, -.56));
    c.bezierCurveTo(...put(.62, -.62), ...put(.9, .1), ...put(0, .56));
    c.fill();
    c.fillRect(x - r * .22, y + r * .42, r * .44, r * .17);
    c.strokeStyle = tone.paper; c.lineWidth = r * .07;
    for (const s of [-.36, -.13, .13, .36]) { c.beginPath(); c.moveTo(...put(s * .3, .42)); c.lineTo(...put(s, -.4)); c.stroke(); }
  } else if (kind === "leaf") {
    // Three blades of sea grass, bent by the water.
    for (const [s, h, b] of [[-.28, .3, -.24], [0, .62, .16], [.28, .16, .3]]) {
      c.lineWidth = r * .17; c.beginPath(); c.moveTo(...put(s * .45, .56)); c.quadraticCurveTo(...put(s * .9 - b * .4, 0), ...put(s + b, -h)); c.stroke();
    }
  } else {
    for (const k of [-.26, .06, .38]) {
      c.beginPath(); c.moveTo(...put(-.56, k)); c.bezierCurveTo(...put(-.34, k - .34), ...put(-.16, k - .3), ...put(0, k)); c.bezierCurveTo(...put(.16, k + .3), ...put(.34, k + .26), ...put(.56, k - .04)); c.lineWidth = r * .13; c.stroke();
    }
  }
  c.restore();
}

// ---- The marks: { u, v } on its left flank, or on the fin of its back ----
const MARK = {
  slash: { line: [[.447, .17], [.468, .24], [.488, .325], [.503, .42], [.51, .52]], wide: [.0026, .0076, .0092, .0072, .0024], ring: [.482, .34], r: .055 },
  nicks: { lines: [[[.232, .42], [.242, .575]], [[.2525, .41], [.2625, .57]], [[.273, .4], [.283, .56]]], ring: [.257, .49], r: .04 },
  fin: { cut: [[.462, .062], [.482, .049], [.5, .052], [.518, .038], [.55, .034]], ring: [.513, .052], r: .046 },
};

/** Draws the photographs of `list` one after another; `ready(photo, print)` is called for each as soon as it is there.
 *  A print: { paper: canvas, lines: canvas, marks: { name: { x, y, r } }, stamp: { x, y, r } | null, stars: [{ x, y, r }] }, places from 0 to 1 over the paper, y down. */
export async function makePrints(list, stampOf, ready, { closed = () => false } = {}) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.setSize(PIC.w, PIC.h, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, PIC.w / PIC.h, .5, 200), sky = new T.HemisphereLight(), sun = new T.DirectionalLight();
  sun.position.set(-7, 13, 1.5);
  scene.add(sky, sun);
  const shark = createShark({ pattern: 1 }), body = shark.children[0], hide = { value: null }, first = body.material.onBeforeCompile;
  // One body for all of them; only what it is painted with changes.
  body.material.onBeforeCompile = (s, r) => { first(s, r); s.uniforms.hideMap = hide; };
  scene.add(shark);
  const hides = new Map(), point = new T.Vector3(), centre = new T.Vector3();
  try {
    for (const p of list) {
      if (closed()) return;
      if (!hides.has(p.pattern)) hides.set(p.pattern, hideOf(p.pattern));
      hide.value = hides.get(p.pattern);
      ready(p, print(p));
      await new Promise(done => setTimeout(done, 0));
    }
  } finally {
    for (const map of hides.values()) map.dispose();
    shark.userData.dispose();
    // The shape is kept for the next whale shark; this lets go of the one that drew it here.
    body.geometry.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  function print(p) {
    const { yaw, pitch, far, roll, light, phase } = p.eye, day = LOOK.days[light], { wave } = shark.userData;
    sky.color.set(day.sky); sky.groundColor.set(day.bounce); sky.intensity = day.soft;
    sun.color.set(day.sun); sun.intensity = day.hard;
    shark.userData.draw({ x: 0, y: 0, z: 0, phase, bank: 0, pitch: 0, small: 1, sunk: 0, roll: 0 }, { glow: [0, 0], gill: 0, scar: 0, eye: 0, side: 1, net: .55 }, phase * 3, 1);
    // A place of its left side in the scene, from its place round the body.
    const place = (u, v, lift = 0) => { const [out, up, nx, ny] = skin(u, v); return shark.localToWorld(point.fromArray(placeOn(wave, -(out + nx * lift), up + ny * lift, u))); };
    const spine = (u, up) => shark.localToWorld(point.fromArray(placeOn(wave, 0, up, u)));
    centre.copy(place(.334, .36));
    const back = 13.2 * far;
    camera.position.set(-cos(yaw) * cos(pitch), sin(pitch), sin(yaw) * cos(pitch)).multiplyScalar(back).add(centre);
    // A slanted picture keeps the gills and the great spots in sight; a straight one stands a little toward the fin of its back.
    camera.up.set(0, cos(roll), sin(roll));
    camera.lookAt(centre.x, centre.y + .28, centre.z);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    const paper = document.createElement("canvas"), c = paper.getContext("2d");
    paper.width = PRINT.wide;
    paper.height = PRINT.tall;
    const on = v => { v.project(camera); return { x: PIC.x + (v.x + 1) / 2 * PIC.w, y: PIC.y + (1 - v.y) / 2 * PIC.h }; };
    // How many pixels a body length is at a place, across the view.
    const span = u => { const a = on(place(u, .3).clone()), b = on(place(u, .42).clone()); return hypot(a.x - b.x, a.y - b.y) / (.12 * girth(u)); };

    c.beginPath(); c.roundRect(2, 2, PRINT.wide - 4, PRINT.tall - 4, 14);
    c.fillStyle = p.mine ? LOOK.mine : p.sent ? LOOK.sent : LOOK.print; c.fill();
    if (p.mine || p.sent) { c.beginPath(); c.roundRect(12, 12, PRINT.wide - 24, PRINT.tall - 24, 9); c.fillStyle = LOOK.print; c.fill(); }
    c.save();
    c.beginPath(); c.roundRect(PIC.x, PIC.y, PIC.w, PIC.h, 7); c.clip();
    const water = c.createLinearGradient(PIC.x + PIC.w * .3, PIC.y, PIC.x + PIC.w * .55, PIC.y + PIC.h);
    day.water.forEach((hex, i) => water.addColorStop(i / (day.water.length - 1), hex));
    c.fillStyle = water;
    c.fillRect(PIC.x, PIC.y, PIC.w, PIC.h);
    // Sunlight coming down, another each day.
    c.fillStyle = day.ray;
    for (let i = 0; i < 4; i++) { const x = PIC.x + PIC.w * ((i * .31 + phase * .13) % 1.1 - .05), w = 20 + 26 * ((i * .37 + phase) % 1); c.globalAlpha = .1; c.beginPath(); c.moveTo(x, PIC.y); c.lineTo(x + w, PIC.y); c.lineTo(x + w * 2.4 - 70, PIC.y + PIC.h); c.lineTo(x - 90, PIC.y + PIC.h); c.fill(); }
    c.globalAlpha = 1;
    const cut = document.createElement("canvas"), k = cut.getContext("2d");
    cut.width = PRINT.wide; cut.height = PRINT.tall;
    k.drawImage(renderer.domElement, PIC.x, PIC.y);
    const marks = {}, shown = p.order.slice(0, p.marks), seen = (ring, r) => { const at = on(ring); return { x: at.x / PRINT.wide, y: at.y / PRINT.tall, r: r * span(.35) / PRINT.wide }; };
    k.lineCap = "round";
    if (shown.includes("fin")) {
      // Its tip is gone; the edge has healed pale.
      const edge = MARK.fin.cut.map(([u, up]) => on(spine(u, along(TOP, .46) + up).clone())), line = () => { k.beginPath(); for (const e of edge) k.lineTo(e.x, e.y); };
      k.globalCompositeOperation = "source-atop";
      k.lineJoin = "round";
      for (const [tone, wide] of [[LOOK.markEdge, .021], [LOOK.mark, .0165]]) { k.strokeStyle = tone; k.lineWidth = wide * span(.5) + (tone === LOOK.markEdge ? 3 : 0); line(); k.stroke(); }
      k.globalCompositeOperation = "destination-out";
      line();
      k.lineTo(edge.at(-1).x + 90, edge.at(-1).y - 160); k.lineTo(edge[0].x - 20, edge[0].y - 160); k.fill();
      k.globalCompositeOperation = "source-over";
    }
    const stroke = (line, widths) => {
      const at = line.map(p => on(place(...p, .001).clone()));
      // Healed skin: a pale rose line with a darker rim.
      for (const [tone, more] of [[LOOK.markEdge, 3.2], [LOOK.mark, 0]]) for (let i = 1; i < line.length; i++) {
        k.strokeStyle = tone; k.lineWidth = max(3, (widths[i - 1] + widths[i]) * span(line[i][0])) + more;
        k.beginPath(); k.moveTo(at[i - 1].x, at[i - 1].y); k.lineTo(at[i].x, at[i].y); k.stroke();
      }
    };
    if (shown.includes("slash")) stroke(MARK.slash.line, MARK.slash.wide);
    if (shown.includes("nicks")) for (const line of MARK.nicks.lines) stroke(line, [.0046, .0038]);
    // Every place where a mark could be, for holding two photographs against each other.
    for (const name of Object.keys(MARK)) { const { ring, r } = MARK[name]; marks[name] = name === "fin" ? seen(spine(ring[0], along(TOP, .46) + ring[1]).clone(), r) : seen(place(...ring).clone(), r); }
    c.drawImage(cut, 0, 0);
    // The water of the day lies over it all, thicker over what is farther off.
    c.globalAlpha = day.veil + (far - 1) * .5;
    c.fillStyle = day.water[1];
    c.fillRect(PIC.x, PIC.y, PIC.w, PIC.h);
    c.restore();
    if (p.stamp) stampOn(c, stampOf(p.ago), STAMP.x, STAMP.y, STAMP.r);

    // The figure of its large spots, as it lights up on the whale shark itself.
    const lines = document.createElement("canvas"), g = lines.getContext("2d"), { dots, stars } = spotsOf(p.pattern, -1), at = [];
    lines.width = PRINT.wide; lines.height = PRINT.tall;
    g.save(); g.beginPath(); g.roundRect(PIC.x, PIC.y, PIC.w, PIC.h, 7); g.clip();
    const path = [];
    for (const [i, id] of stars.entries()) {
      const d = dots[id], here = on(place(d.u, d.v, .002).clone());
      at.push({ x: here.x / PRINT.wide, y: here.y / PRINT.tall, r: d.r * span(d.u) / PRINT.wide });
      path.push(here);
    }
    // Dark beneath and light above, so that the figure stands out among all the other spots without covering them.
    g.lineCap = g.lineJoin = "round";
    for (const [tone, wide, more] of [[LOOK.night[2], 17, 6], [SEA.shark.star, 7.5, 0]]) {
      g.strokeStyle = g.fillStyle = tone; g.lineWidth = wide;
      g.beginPath(); for (const here of path) g.lineTo(here.x, here.y); g.stroke();
      for (const [i, here] of path.entries()) { g.beginPath(); g.arc(here.x, here.y, max(8, at[i].r * PRINT.wide * .96) + more, 0, 2 * PI); g.fill(); }
    }
    g.restore();
    return { paper, lines, marks, stars: at, stamp: p.stamp ? { x: STAMP.x / PRINT.wide, y: STAMP.y / PRINT.tall, r: STAMP.r / PRINT.wide } : null };
  }
}
