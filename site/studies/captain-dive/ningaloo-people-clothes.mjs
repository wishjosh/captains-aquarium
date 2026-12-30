// Joey, the ranger and the turtle volunteer are dressed on the body of Nagi's model, whose joints, hands and shoes they keep. Nagi's hat and hair
// are left out; the new hats, hair, collars and freckles are cut here in broad flat faces and join the same skin, so a person is one draw.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid64";

const LOOK = paint.ningalooPeople, { PI, sin, cos, abs, hypot, min, max } = Math;
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const colour = hex => new T.Color(hex), wild = n => { const x = sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
// Two tones laid over the faces of a piece, so that a plain hat still reads as folded cloth.
const folded = (a, b, seed = 0) => { const soft = colour(a).lerp(colour(b), .42); return (m, i) => wild((i >> 1) * 1.31 + seed) > .5 ? a : soft; };
const HEAD = [0, .785, .03]; // the middle of the head of the resting body

export const PEOPLE = {
  joey: { ...LOOK.joey, top: LOOK.joey.shirt, topLow: LOOK.joey.shirtLow, legs: LOOK.joey.shorts, tall: 1, head: 1, open: true, hatted: flapCap, haired: long, extra: freckles },
  ranger: { ...LOOK.ranger, top: LOOK.ranger.shirt, topLow: LOOK.ranger.shirtLow, legs: LOOK.ranger.trousers, cuff: LOOK.ranger.trousers, waist: LOOK.ranger.belt, shoe: LOOK.ranger.boot, sock: LOOK.ranger.boot, tall: 1.44, head: .80, longLegs: true, collared: true, hatted: wideHat, haired: ponytail, extra: collar },
  volunteer: { ...LOOK.volunteer, top: LOOK.volunteer.jacket, topLow: LOOK.volunteer.jacketLow, legs: LOOK.volunteer.trousers, cuff: LOOK.volunteer.trousers, waist: LOOK.volunteer.jacketLow, tall: 1.30, head: .86, longLegs: true, longArms: true, hatted: cap, haired: curls, extra: windbreaker },
};

export function dressed(source, who) {
  const look = PEOPLE[who], g = source.geometry, { position: p, normal: nn, color: cc, skinIndex: si, skinWeight: sw } = g.attributes;
  const names = source.skeleton.bones.map(b => b.name), joint = Object.fromEntries(names.map((n, i) => [n, i]));
  const at = [], normal = [], tint = [], ids = [], weights = [], index = [];
  const v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), a4 = new T.Vector4(), b4 = new T.Vector4();
  // Nagi's colours name the panels of the clothes.
  const cloth = { d8874a: look.skin, ffd169: look.top, f2b84b: look.topLow, fff6e0: look.top, "48659a": look.waist, "5677b0": look.legs, a9c1e4: look.cuff, "5cc4bd": look.shoe, "3f9f9b": look.sock, f7efdc: look.sole };
  const face = { d8874a: look.skin, bf6c38: look.ear, "33261f": look.ink, "3d2f2a": look.brow, "8a4527": look.mouth };
  const smaller = q => { if (look.head !== 1) { q.x *= look.head; q.y = .668 + (q.y - .668) * look.head; q.z = .008 + (q.z - .008) * look.head; } return q; };
  const kept = new Int32Array(p.count).fill(-1);
  for (let k = 0; k < g.index.count; k += 3) {
    const first = g.index.getX(k), key = c.fromBufferAttribute(cc, first).getHexString(), bone = names[si.getX(first)], onHead = bone === "Head";
    let shade = (onHead ? face : cloth)[key];
    if (!shade) continue;
    const leg = /^(thigh|calf)/.test(bone), arm = /^(upperarm|lowerarm)/.test(bone);
    // Long trousers and Joey's open mouth are new pieces.
    if (look.longLegs && leg && (key === "d8874a" || key === "a9c1e4") || look.open && key === "8a4527" || look.collared && key === "f2b84b" && /^(spine_03|neck)/.test(bone)) continue;
    if (key === "f2b84b" && look.longArms && arm) shade = look.top;
    if (key === "d8874a" && look.longArms && arm) shade = look.top;
    for (let j = 0; j < 3; j++) {
      const i = g.index.getX(k + j);
      if (kept[i] < 0) {
        v.fromBufferAttribute(p, i);
        n.fromBufferAttribute(nn, i);
        if (onHead) smaller(v);
        // A long sleeve is wider than the arm in it.
        if (key === "d8874a" && look.longArms && arm) { const s = Math.sign(v.x), t = ease(.42, .62, v.y), x = s * mix(.181, .074, t), w = 1.26; v.x = x + (v.x - x) * w; v.z = -.014 + (v.z + .014) * w; }
        // Under long trousers the shorts draw in toward their hem.
        if (key === "5677b0" && look.longLegs && v.y < .35) { const s = Math.sign(v.x) || 1, w = mix(1, .80, ease(.35, .27, v.y)); v.x = s * .0615 + (v.x - s * .0615) * w; v.z *= w; }
        if (look.tall > 1.2 && /^spine|^clav/.test(bone)) v.x *= 1 + .07 * ease(.5, .62, v.y);
        kept[i] = at.length / 3;
        at.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z); c.set(shade); tint.push(c.r, c.g, c.b);
        ids.push(...a4.fromBufferAttribute(si, i)); weights.push(...b4.fromBufferAttribute(sw, i));
      }
      index.push(kept[i]);
    }
  }
  const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()], e = new T.Vector3(), f = new T.Vector3();
  // A new piece, flat faces, moving with one joint, or with two by `share(place)`: the part the first one takes.
  function add(shape, paintOf, bone = "Head", other, share, round = false) {
    const s = shape.index ? shape.toNonIndexed() : shape, q = s.attributes.position, smooth = round && s.attributes.normal;
    for (let i = 0; i < q.count; i += 3) {
      corner.forEach((w, j) => { w.fromBufferAttribute(q, i + j); if (bone === "Head") smaller(w); });
      n.crossVectors(e.subVectors(corner[1], corner[0]), f.subVectors(corner[2], corner[0]));
      if (n.lengthSq() < 1e-14) continue;
      n.normalize();
      const m = [0, 1, 2].map(k => (corner[0].getComponent(k) + corner[1].getComponent(k) + corner[2].getComponent(k)) / 3);
      c.set(typeof paintOf === "function" ? paintOf(m, i / 3) : paintOf);
      for (const [j, w] of corner.entries()) {
        if (smooth) n.fromBufferAttribute(smooth, i + j);
        index.push(at.length / 3); at.push(w.x, w.y, w.z); normal.push(n.x, n.y, n.z); tint.push(c.r, c.g, c.b);
        const t = share ? share(w) : 1; ids.push(joint[bone], other ? joint[other] : 0, 0, 0); weights.push(t, 1 - t, 0, 0);
      }
    }
    s.dispose();
  }
  // How far forward the clothes reach at a place on the chest, for what lies on them: the first face met by a line that comes from ahead.
  const cloths = index.length;
  function front(x, y) {
    let best = 0;
    for (let i = 0; i < cloths; i += 3) {
      const [a, b, d] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3], ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], wx = at[d] - at[a], wy = at[d + 1] - at[a + 1], area = ux * wy - wx * uy;
      if (abs(area) < 1e-12) continue;
      const px = x - at[a], py = y - at[a + 1], s = (px * wy - wx * py) / area, t = (ux * py - px * uy) / area;
      if (s >= -1e-4 && t >= -1e-4 && s + t <= 1.0001) best = max(best, at[a + 2] + s * (at[b + 2] - at[a + 2]) + t * (at[d + 2] - at[a + 2]));
    }
    return best;
  }
  if (look.longLegs) for (const s of ["l", "r"]) add(trouser(s === "l" ? 1 : -1), look.legs, "thigh_" + s, "calf_" + s, w => ease(.20, .27, w.y), true);
  look.haired(add, look);
  look.hatted(add, look);
  look.extra(add, look, front);
  add(new T.ConeGeometry(.012, .02, 5).rotateX(PI / 2).translate(0, .753, .140), colour(look.skin).multiplyScalar(1.04));
  // One finger that opens to point.
  add(new T.SphereGeometry(1, 7, 5).scale(.013, .038, .013).rotateZ(-.503).translate(-.221, .359, -.006), look.skin, "index_01_r");
  const made = new T.BufferGeometry();
  made.setIndex(index);
  for (const [name, list, size] of [["position", at, 3], ["normal", normal, 3], ["color", tint, 3], ["skinWeight", weights, 4]]) made.setAttribute(name, new T.Float32BufferAttribute(list, size));
  made.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  return made;
}

// ---- Pieces ----
// Turned round the upright line. Its faces look outward where the outline runs from the top down, and down where it runs from the edge in.
function lathe(profile, sides = 12) {
  const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides).toNonIndexed(), q = g.attributes.position, a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < q.count; i += 3) { a.fromBufferAttribute(q, i + 1); b.fromBufferAttribute(q, i + 2); q.setXYZ(i + 1, b.x, b.y, b.z); q.setXYZ(i + 2, a.x, a.y, a.z); }
  return g;
}
// A flat lock of straight hair from `a` to its tip `b`, `w` wide at the root, bowed out by `bow` in the middle.
function lock(a, b, w, { thick = .012, bow = .008, tip = .25 } = {}) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), out = from.clone().add(to).multiplyScalar(.5).sub(new T.Vector3(HEAD[0], from.y - .02, HEAD[2])).setY(0).normalize(), way = to.clone().sub(from).normalize(), across = way.clone().cross(out).normalize(), list = [];
  const ring = (t, half, lift) => { const m = from.clone().lerp(to, t).addScaledVector(out, lift); return [m.clone().addScaledVector(across, half), m.clone().addScaledVector(out, thick), m.clone().addScaledVector(across, -half), m.clone().addScaledVector(out, -thick * .6)]; };
  const rings = [ring(0, w / 2, 0), ring(.5, w * .5, bow), ring(1, w * tip / 2, 0)];
  const tri = (...q) => q.forEach(r => list.push(r.x, r.y, r.z));
  for (let j = 1; j < 3; j++) for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; tri(rings[j - 1][i], rings[j][k], rings[j - 1][k]); tri(rings[j - 1][i], rings[j][i], rings[j][k]); }
  tri(rings[2][0], rings[2][2], rings[2][1]); tri(rings[2][0], rings[2][3], rings[2][2]);
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3));
}
// A leg of long trousers, from under the hem of the shorts to the shoe.
function trouser(s) {
  const g = new T.CylinderGeometry(1, 1, 1, 14, 5, true), q = g.attributes.position, rows = [[.318, .044, .056], [.272, .0590, .073], [.19, .0575, .069], [.13, .054, .061], [.08, .0535, .059], [.045, .055, .061]];
  for (let i = 0; i < q.count; i++) { const j = Math.round((.5 - q.getY(i)) * 5), [y, w, d] = rows[j]; q.setXYZ(i, s * mix(.084, .0615, ease(.05, .27, y)) + q.getX(i) * w, y, -.008 + q.getZ(i) * d); }
  g.computeVertexNormals();
  return g;
}
const onHead = (angle, y, r = .121) => [HEAD[0] + r * sin(angle), y, HEAD[2] + r * .95 * cos(angle)];
const strands = look => (m, i) => wild(i * 1.7) > .55 ? look.hairLight : look.hair;
// The hair that lies close on the skull: over the ears it is cut at `side`, before them at `brow`, behind them it reaches down to `nape`.
function skull(nape, { wide = 1, side = .802, brow = .85 } = {}) {
  const around = 20, down = 6, list = [], edge = a => { const t = abs(a); return t < 1.3 ? mix(brow, side, ease(.8, 1.3, t)) : mix(side, nape, ease(1.62, 2.1, t)); };
  const at = (i, j) => { const a = -PI + i / around * 2 * PI, low = Math.acos(max(-1, min(1, (edge(a) - HEAD[1]) / .122))), b = low * j / down; return [HEAD[0] + .121 * wide * sin(b) * sin(a), HEAD[1] + .122 * cos(b), HEAD[2] + .117 * wide * sin(b) * cos(a)]; };
  for (let i = 0; i < around; i++) for (let j = 0; j < down; j++) { const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; list.push(...a, ...d, ...c, ...a, ...c, ...b); }
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3));
}
// A sheet of straight hair from the angle `a` to `b`, cut to points of uneven length.
function sheet(a, b, top, low, turns, r0 = .121, r1 = .127) {
  const list = [], place = (i, j) => { const t = i / turns, way = mix(a, b, t), y = j < 2 ? mix(top, low + .02, j / 2) : low + (i % 2 ? .012 : -.006) + .008 * wild(i * 3.1 + a); return onHead(way, y, mix(r0, r1, j / 2) * (1 + .018 * (i % 2))); };
  for (let i = 0; i < turns; i++) for (let j = 0; j < 2; j++) { const [p, q, r, u] = [place(i, j), place(i + 1, j), place(i + 1, j + 1), place(i, j + 1)]; list.push(...p, ...u, ...r, ...p, ...r, ...q, ...p, ...r, ...u, ...p, ...q, ...r); }
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3));
}
function long(add, look) {
  add(skull(.70, { wide: 1.02 }), strands(look));
  // The fringe is swept to one side, from under the cap.
  [[-.86, -1.02, .770, .058], [-.52, -.74, .790, .058], [-.16, -.36, .806, .058], [.20, .06, .815, .052], [.52, .60, .806, .050], [.84, .98, .786, .050]].forEach(([a, b, low, w]) => add(lock(onHead(a, .840, .108), onHead(b, low, .1255), w, { bow: .004 }), strands(look)));
  // One broad lock before each ear, and straight hair behind the ears down to the chin.
  for (const s of [-1, 1]) add(lock(onHead(1.12 * s, .846, .106), onHead(1.10 * s, .694, .122), .050, { tip: .42, bow: .014, thick: .014 }), strands(look));
  add(sheet(1.80, 2 * PI - 1.80, .835, .678, 14), strands(look));
}
function ponytail(add, look) {
  add(skull(.71, { wide: 1.03, brow: .835, side: .80 }), strands(look));
  // Parted in the middle and drawn back over the temples.
  for (const s of [-1, 1]) [[.10, .46, .826, .062], [.46, .88, .806, .062], [.86, 1.20, .782, .050]].forEach(([a, b, low, w]) => add(lock(onHead(a * s, .836, .105), onHead(b * s, low, .1235), w, { bow: .005 }), strands(look)));
  // Curls gathered low at the back.
  [[0, .735, -.105, .034], [.026, .700, -.125, .038], [-.026, .702, -.122, .036], [0, .668, -.135, .042], [.022, .636, -.125, .034], [-.020, .640, -.122, .032], [0, .610, -.115, .028]].forEach(([x, y, z, r], i) => add(new T.IcosahedronGeometry(r, 1).rotateY(i).translate(x, y, z), strands(look)));
}
function curls(add, look) {
  add(skull(.715, { wide: 1.02 }), strands(look));
  const puffs = [];
  for (const s of [-1, 1]) puffs.push([s * .072, .835, .105, .020], [s * .100, .815, .072, .026], [s * .124, .800, -.005, .030], [s * .122, .765, -.030, .032], [s * .096, .735, -.062, .034], [s * .108, .795, -.055, .034], [s * .050, .715, -.082, .034], [s * .060, .770, -.092, .034]);
  puffs.push([0, .735, -.098, .036], [0, .79, -.102, .034], [.034, .832, .126, .017], [-.040, .830, .123, .017]);
  puffs.forEach(([x, y, z, r], i) => add(new T.IcosahedronGeometry(r, 1).rotateY(i * 1.3).scale(1, .92, 1).translate(x, y, z), strands(look)));
}

// A hat sits back on the head, its front edge lifted off the eyes.
const setHat = (g, back = -.10, up = 0) => g.translate(0, -.84, 0).rotateX(back).translate(0, .84 + up, .018);
// The brim is wavy cloth: its edge rises and falls a little round the head.
function wavy(g, depth, count = 3) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = hypot(x, z); if (r > .125) q.setY(i, q.getY(i) + depth * (r - .125) / .07 * cos(count * Math.atan2(x, z) + .5)); } return g; }
// A peaked cap with a cloth that covers the neck.
function flapCap(add, look) {
  add(setHat(lathe([[.0, .952], [.066, .945], [.106, .908], [.124, .856], [.125, .838]], 11), -.05), folded(look.hat, look.hatLow, 5));
  add(setHat(lathe([[.126, .853], [.128, .834]], 11), -.05), look.band);
  peak(add, look, .118, .118);
  const flap = [], turns = 9, rows = [[.129, .848], [.143, .780], [.154, .710], [.164, .652]], at = (i, j) => { const a = PI * .66 + i / turns * PI * .68, fold = 1 + .035 * cos(i * 2.1) * j / 3; return [rows[j][0] * fold * sin(a), rows[j][1] + .012 * cos((i / turns - .5) * PI) * -j / 3, .018 + rows[j][0] * .96 * fold * cos(a)]; };
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < turns; i++) { const [a, b, c, d] = [at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j)]; flap.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a); }
  add(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(flap, 3)), (m, i) => (i >> 2) % 3 === 1 ? look.hatLow : look.hat);
}
function peak(add, look, wide, reach) {
  const list = [], n = 10, y = .843, edge = i => { const a = -1.28 + 2.56 * i / n, c = cos(a * 1.13); return [[.126 * sin(a), y, .126 * cos(a)], [wide * sin(a) * 1.16, y + .010 - .034 * sin(a) ** 2, .126 * cos(a) + reach * max(0, c) ** .6]]; };
  for (let i = 0; i < n; i++) { const [a, d] = edge(i), [b, c] = edge(i + 1), low = q => [q[0], q[1] - .011, q[2]]; list.push(...a, ...d, ...c, ...a, ...c, ...b, ...low(a), ...low(c), ...low(d), ...low(a), ...low(b), ...low(c), ...d, ...low(d), ...low(c), ...d, ...low(c), ...c); }
  add(setHat(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3)), -.02), (m, i) => i % 6 < 2 ? look.hat : i % 6 < 4 ? look.band : look.hatLow);
}
function cap(add, look) {
  add(setHat(lathe([[.0, .958], [.060, .950], [.104, .912], [.126, .862], [.128, .838]], 12), -.07), folded(look.hat, look.hatLow, 2));
  add(setHat(lathe([[.129, .853], [.131, .832]], 12), -.07), look.band);
  add(setHat(new T.CylinderGeometry(.014, .018, .012, 7).translate(0, .962, 0), -.07), look.hatLow);
  peak(add, look, .116, .100);
}
function wideHat(add, look) {
  add(setHat(lathe([[.0, .985], [.040, .990], [.082, .968], [.104, .915], [.120, .862]], 11), -.05), folded(look.hat, look.hatLow, 7));
  add(setHat(lathe([[.119, .876], [.125, .846]], 11), -.05), look.band);
  add(setHat(wavy(lathe([[.124, .848], [.180, .842], [.236, .824]], 16), .010, 2), -.05), folded(look.hat, look.hatLow, 1));
  add(setHat(wavy(lathe([[.234, .818], [.180, .835], [.120, .840]], 16), .010, 2), -.05), look.hatLow);
}

function freckles(add, look, front) {
  smile(add, look, front);
  for (const s of [-1, 1]) [[.034, .756], [.050, .750], [.066, .757], [.043, .741], [.059, .739], [.024, .748]].forEach(([x, y], i) => {
    const r = .0040 - .0005 * (i % 3), dx = x * s / .1155, dy = (y - .785) / .1135;
    add(new T.CircleGeometry(r, 6).rotateY(Math.asin(dx) * .9).rotateX(-dy * .7).translate(x * s, y, front(x * s, y) + .0018), look.freckle);
  });
}
// An open, wondering mouth: a half round with the tongue in it.
function smile(add, look, front) {
  const y = .7365, w = .0185, h = .0205, bend = (x, dy) => [x, y + dy, front(x, y + dy) + .0024];
  const half = (size, drop, lift) => { const list = [], n = 8, p = i => { const a = PI + PI * i / n; const q = bend(w * size * cos(a), drop + h * size * sin(a)); q[2] += lift; return q; }; for (let i = 0; i < n; i++) list.push(...bend(0, drop).map((v, k) => k === 2 ? v + lift : v), ...p(i), ...p(i + 1)); return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3)); };
  add(half(1, 0, 0), look.mouth);
  add(half(.60, -.0085, .0012), look.tongue);
}
function quads(list) { const q = []; for (const [a, b, c, d] of list) q.push(...a, ...b, ...c, ...a, ...c, ...d); return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(q, 3)); }
// A narrow band down the middle of the chest.
function strip(add, front, low, high, half, tint) {
  const list = [], n = 9, at = i => { const y = mix(low, high, i / n); return [y, front(0, y) + .0035]; };
  for (let i = 0; i < n; i++) { const [a, za] = at(i), [b, zb] = at(i + 1); list.push([[-half, a, za], [half, a, za], [half, b, zb], [-half, b, zb]]); }
  add(quads(list), tint, "spine_03", "spine_01", w => ease(.46, .6, w.y));
}
// The open collar of a shirt, the band its buttons sit on, and two flat pockets.
function collar(add, look, front) {
  const list = [], n = 16, ring = i => {
    const a = .30 + (2 * PI - .60) * i / n, ahead = max(0, cos(a)), tip = i === 1 || i === n - 1 ? 1 : i === 0 || i === n ? .45 : 0;
    const x = .076 * sin(a), y = .650 - .012 * ahead - .034 * tip, z = tip ? front(x * .8, y) + .009 : -.004 + .062 * cos(a);
    return [[.047 * sin(a), .678 - .016 * ahead, .004 + .046 * cos(a)], [x * (tip ? .8 : 1.04), y, z]];
  };
  for (let i = 0; i < n; i++) { const [a, d] = ring(i), [b, c] = ring(i + 1); list.push([a, d, c, b]); }
  add(quads(list), look.top, "spine_03");
  for (const s of [-1, 1]) { const at = (x, y) => [x * s, y, front(x * s, y) + .004], q = [at(.030, .568), at(.064, .568), at(.064, .598), at(.030, .598)]; add(quads([s > 0 ? q : q.reverse()]), look.topLow, "spine_03"); }
  strip(add, front, .455, .612, .008, look.topLow);
  for (const y of [.595, .56, .525, .49]) add(new T.CircleGeometry(.0048, 6).translate(0, y, front(0, y) + .0055), look.button, "spine_03", "spine_01", () => ease(.46, .6, y));
}
// A high collar, the zip down the front and the elastic hem.
function windbreaker(add, look, front) {
  add(lathe([[.062, .640], [.060, .668], [.052, .690]], 10).scale(1, 1, .95).translate(0, 0, .006), folded(look.top, look.topLow, 4), "spine_03");
  add(lathe([[.050, .688], [.056, .664], [.056, .640]], 10).scale(1, 1, .95).translate(0, 0, .006), look.topLow, "spine_03");
  strip(add, front, .442, .632, .0065, look.zip);
  const z = front(0, .625) + .006;
  add(quads([[[-.0085, .618, z], [.0085, .618, z], [.007, .646, z - .008], [-.007, .646, z - .008]]]), look.zip, "spine_03");
}
