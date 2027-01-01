// Joey, the ranger and the turtle volunteer are dressed on the body of Nagi's model, whose face, joints, hands and shoes they keep. Nagi's hat and hair
// are left out; the new hats, hair, sleeves, trousers, collars and freckles are cut here in broad flat faces and join the same skin, so a person is one draw.
// The two of Palau (palau-people-clothes.mjs) are cut with the same tools.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid75";

const LOOK = paint.ningalooPeople, { PI, sin, cos, abs, hypot, min, max } = Math;
export const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const colour = hex => new T.Color(hex), wild = n => { const x = sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
// Two tones laid over the faces of a piece, so that a plain hat still reads as folded cloth.
export const folded = (a, b, seed = 0) => { const soft = colour(a).lerp(colour(b), .42); return (m, i) => wild((i >> 1) * 1.31 + seed) > .5 ? a : soft; };
const HEAD = [0, .785, .03]; // the middle of the head of the resting body

// A grown-up's arm is longer than a child's: 1.18 times, as the haenyeo's.
const GROWN = 1.18;
// sleeves: the colour of long sleeves, longLegs: long trousers, arms: how much longer than Nagi's.
export const PEOPLE = {
  joey: { ...LOOK.joey, top: LOOK.joey.shirt, topLow: LOOK.joey.shirtLow, legs: LOOK.joey.shorts, tall: 1, head: 1, open: true, hatted: flapCap, haired: long, extra: freckles },
  ranger: { ...LOOK.ranger, top: LOOK.ranger.shirt, topLow: LOOK.ranger.shirtLow, collar: LOOK.ranger.skin, legs: LOOK.ranger.trousers, waist: LOOK.ranger.belt, shoe: LOOK.ranger.boot, sock: LOOK.ranger.boot, tall: 1.44, head: .80, broad: .07, arms: GROWN, longLegs: true, hatted: wideHat, haired: ponytail, extra: collar },
  volunteer: { ...LOOK.volunteer, top: LOOK.volunteer.jacket, topLow: LOOK.volunteer.jacketLow, legs: LOOK.volunteer.trousers, waist: LOOK.volunteer.jacketLow, tall: 1.30, head: .86, broad: .07, arms: GROWN, longLegs: true, sleeves: LOOK.volunteer.jacket, hatted: cap, haired: curls, extra: windbreaker, face: (v, key) => { if (key === "3d2f2a") v.y -= .008; } },
};

// Where the shoulder, the elbow and the wrist of the resting body are, on the side `s`.
function armOf({ bones, boneInverses }, s) {
  const [shoulder, elbow, wrist] = ["upperarm_", "lowerarm_", "hand_"].map(n => new T.Vector3().setFromMatrixPosition(boneInverses[bones.findIndex(b => b.name === n + s)].clone().invert()));
  return { shoulder, elbow, wrist, upper: elbow.clone().sub(shoulder), lower: wrist.clone().sub(elbow) };
}
// Lengthens the arm bones of one person `k` times, to go with a body that `dressed` made with `arms: k`.
export function lengthen(mesh, k = 1) {
  const { skeleton } = mesh, arms = ["l", "r"].map(s => [s, armOf(skeleton, s)]), back = new T.Matrix4();
  // The clones of one model share their list of inverses.
  skeleton.boneInverses = skeleton.boneInverses.map(m => m.clone());
  for (const [s, arm] of arms) for (const [name, part] of [["lowerarm_", arm.upper], ["hand_", arm.lower]]) {
    const bone = skeleton.bones.find(b => b.name === name + s);
    bone.position.multiplyScalar(k);
    back.makeTranslation(part.x * (1 - k), part.y * (1 - k), part.z * (1 - k));
    bone.traverse(b => { const i = skeleton.bones.indexOf(b); if (i >= 0) skeleton.boneInverses[i].multiply(back); });
  }
}

export function dressed(source, look) {
  const g = source.geometry, { position: p, normal: nn, color: cc, skinIndex: si, skinWeight: sw } = g.attributes;
  const names = source.skeleton.bones.map(b => b.name), joint = Object.fromEntries(names.map((n, i) => [n, i]));
  const at = [], normal = [], tint = [], ids = [], weights = [], index = [];
  const v = new T.Vector3(), n = new T.Vector3(), c = new T.Color(), a4 = new T.Vector4(), b4 = new T.Vector4();
  // Nagi's colours name the panels of the clothes. `band`: the stripe across the chest, `collar`: the ring at the neck.
  const cloth = { d8874a: look.skin, ffd169: look.top, f2b84b: look.topLow, fff6e0: look.top, "48659a": look.waist, "5677b0": look.legs, a9c1e4: look.cuff, "5cc4bd": look.shoe, "3f9f9b": look.sock, f7efdc: look.sole };
  const face = { d8874a: look.skin, bf6c38: look.ear, "33261f": look.ink, "3d2f2a": look.brow, "8a4527": look.mouth };
  // The neck keeps its breadth under a smaller head, so that it fills the collar.
  const smaller = q => { const k = mix(1, look.head, ease(.670, .692, q.y)); q.x *= k; q.y = .668 + (q.y - .668) * look.head; q.z = .008 + (q.z - .008) * k; return q; };
  const kept = new Map();
  function corner(i, shade, key, onHead, bone) {
    const name = i + "," + shade;
    if (!kept.has(name)) {
      v.fromBufferAttribute(p, i);
      n.fromBufferAttribute(nn, i);
      if (onHead) { look.face?.(v, key); smaller(v); }
      if (look.broad && /^(spine|clav|neck)/.test(bone)) v.x *= 1 + look.broad * ease(.5, .62, v.y) * ease(.676, .655, v.y);
      c.set(shade);
      kept.set(name, put(v, n, c, a4.fromBufferAttribute(si, i).toArray(), b4.fromBufferAttribute(sw, i).toArray()));
    }
    return kept.get(name);
  }
  function put(v, n, c, bones, share) { at.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z); tint.push(c.r, c.g, c.b); ids.push(...bones); weights.push(...share); return at.length / 3 - 1; }
  for (let k = 0; k < g.index.count; k += 3) {
    const three = [0, 1, 2].map(j => g.index.getX(k + j)), [first] = three, key = c.fromBufferAttribute(cc, first).getHexString(), bone = names[si.getX(first)], onHead = bone === "Head";
    let shade = (onHead ? face : cloth)[key];
    if (!shade) continue;
    const y = three.map(i => p.getY(i)), arm = /^(upperarm|lowerarm|hand)/.test(bone);
    // Long trousers, long sleeves and Joey's open mouth are new pieces. Under a sleeve only the wrist is left of the arm.
    if (look.longLegs && (/^(5677b0|a9c1e4)$/.test(key) || key === "d8874a" && (/^(pelvis|thigh|calf)/.test(bone) || bone.startsWith("spine") && min(...y) < .46)) || look.open && key === "8a4527") continue;
    if (look.sleeves && arm && (key !== "d8874a" || max(...y) > .482)) continue;
    if (key === "f2b84b" && look.collar && max(...y) > .6) shade = look.collar;
    if (look.raglan && !arm && /^(ffd169|fff6e0)$/.test(key) && seam(three, key, shade)) continue;
    for (const i of three) index.push(corner(i, shade, key, onHead, bone));
  }
  // A raglan sleeve begins at a straight seam from the collar to the armpit. Faces that lie across the seam are cut along it.
  function seam(three, key, shade) {
    const over = three.map(i => abs(p.getX(i)) - .049 - (.652 - p.getY(i)) * .46);
    if (over.every(d => d <= 0)) return false;
    if (over.every(d => d >= 0)) { for (const i of three) index.push(corner(i, look.raglan, key, false, "")); return true; }
    for (const [side, tone] of [[1, look.raglan], [-1, shade]]) {
      const ring = [];
      for (let j = 0; j < 3; j++) {
        const a = three[j], b = three[(j + 1) % 3], da = over[j], db = over[(j + 1) % 3];
        if (da * side >= 0) ring.push(corner(a, tone, key, false, ""));
        if (da * db < 0) ring.push(between(a, b, da / (da - db), tone));
      }
      for (let j = 2; j < ring.length; j++) index.push(ring[0], ring[j - 1], ring[j]);
    }
    return true;
  }
  function between(a, b, t, tone) {
    const share = new Map(), of = i => new T.Vector3().fromBufferAttribute(p, i), up = i => new T.Vector3().fromBufferAttribute(nn, i);
    for (const [i, part] of [[a, 1 - t], [b, t]]) for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j) * part; if (w) share.set(si.getComponent(i, j), (share.get(si.getComponent(i, j)) ?? 0) + w); }
    const most = [...share].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = most.reduce((s, x) => s + x[1], 0);
    return put(of(a).lerp(of(b), t), up(a).lerp(up(b), t).normalize(), c.set(tone), [0, 1, 2, 3].map(j => most[j]?.[0] ?? 0), [0, 1, 2, 3].map(j => (most[j]?.[1] ?? 0) / sum));
  }

  const three = [new T.Vector3(), new T.Vector3(), new T.Vector3()], e = new T.Vector3(), f = new T.Vector3();
  // A new piece in flat faces. `paintOf`: its colour, or (middle, face, corner) => colour. `hold`: the joint it moves with, or (place, corner) => [[joint, share], ...]. `round`: it keeps its own smooth normals.
  function add(shape, paintOf, hold = "Head", round = false) {
    const order = shape.index?.array, s = order ? shape.toNonIndexed() : shape, q = s.attributes.position, smooth = round && s.attributes.normal;
    for (let i = 0; i < q.count; i += 3) {
      const shares = three.map((w, j) => { w.fromBufferAttribute(q, i + j); return typeof hold === "function" ? hold(w, order?.[i + j] ?? i + j) : [[hold, 1]]; });
      if (shares[0][0][0] === "Head") three.forEach(smaller);
      n.crossVectors(e.subVectors(three[1], three[0]), f.subVectors(three[2], three[0]));
      if (n.lengthSq() < 1e-14) continue;
      n.normalize();
      const m = [0, 1, 2].map(k => (three[0].getComponent(k) + three[1].getComponent(k) + three[2].getComponent(k)) / 3);
      for (const [j, w] of three.entries()) {
        c.set(typeof paintOf === "function" ? paintOf(m, i / 3, j) : paintOf);
        if (smooth) n.fromBufferAttribute(smooth, i + j);
        index.push(put(w, n, c, [0, 1, 2, 3].map(k => joint[shares[j][k]?.[0]] ?? 0), [0, 1, 2, 3].map(k => shares[j][k]?.[1] ?? 0)));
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
  if (look.longLegs) { const { shape, hold } = slacks(); add(shape, look.legs, hold, true); }
  if (look.sleeves) for (const s of ["l", "r"]) for (const [part, tone] of [[SLEEVE, look.sleeves], [HEM, look.topLow]]) { const { shape, hold } = sleeve(armOf(source.skeleton, s), s, part); add(shape, tone, hold, true); }
  look.haired(add, look);
  look.hatted?.(add, look);
  look.extra?.(add, look, front);
  add(new T.ConeGeometry(.012, .02, 5).rotateX(PI / 2).translate(0, .753, .140), colour(look.skin).multiplyScalar(1.04));
  // One finger that opens to point.
  add(new T.SphereGeometry(1, 7, 5).scale(.013, .038, .013).rotateZ(-.503).translate(-.221, .359, -.006), look.skin, "index_01_r");
  if (look.arms) for (const s of ["l", "r"]) longer(armOf(source.skeleton, s), s, look.arms - 1);
  // The skin and the sleeves are drawn out along the arm, and the hand goes with its end as it is.
  function longer({ shoulder, elbow, upper, lower }, s, k) {
    const part = names.map(n => n === "upperarm_" + s ? 1 : n === "lowerarm_" + s ? 2 : /^(hand|thumb|index|middle|ring|pinky)_/.test(n) && n.endsWith("_" + s) ? 3 : 0), along = (from, way) => max(0, min(1, v.clone().sub(from).dot(way) / way.lengthSq()));
    for (let i = 0; i < at.length / 3; i++) {
      v.fromArray(at, i * 3);
      e.set(0, 0, 0);
      for (let j = 0; j < 4; j++) {
        const w = weights[i * 4 + j] * k, of = w && part[ids[i * 4 + j]];
        if (of) e.addScaledVector(upper, w * (of > 1 ? 1 : along(shoulder, upper))).addScaledVector(lower, of > 1 ? w * (of > 2 ? 1 : along(elbow, lower)) : 0);
      }
      v.add(e).toArray(at, i * 3);
    }
  }
  const made = new T.BufferGeometry();
  made.setIndex(index);
  for (const [name, list, size] of [["position", at, 3], ["normal", normal, 3], ["color", tint, 3], ["skinWeight", weights, 4]]) made.setAttribute(name, new T.Float32BufferAttribute(list, size));
  made.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  return made;
}

// ---- Pieces ----
// Turned round the upright line. Its faces look outward where the outline runs from the top down, and down where it runs from the edge in.
export function lathe(profile, sides = 12) {
  const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides).toNonIndexed(), q = g.attributes.position, a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < q.count; i += 3) { a.fromBufferAttribute(q, i + 1); b.fromBufferAttribute(q, i + 2); q.setXYZ(i + 1, b.x, b.y, b.z); q.setXYZ(i + 2, a.x, a.y, a.z); }
  return g;
}
// The bare skull under all hair: how far it reaches from the middle of the head toward `x, y, z`. It fits the face, and closes the back that Nagi's hair hid.
const SKULL = { side: .110, up: .115, front: .1085, back: .121 }, bulge = z => mix(2.4, 3, ease(-.4, .3, z));
const round = (x, z) => ((abs(x) / SKULL.side) ** 2.1 + (abs(z) / (z > 0 ? SKULL.front : SKULL.back)) ** 2.1) ** (-1 / 2.1);
const skullAt = (x, y, z) => { const wide = max(1e-6, hypot(x, z)), p = bulge(z / wide); return ((wide / round(x / wide, z / wide)) ** p + (abs(y) / SKULL.up) ** p) ** (-1 / p); };
// The place on the head at an angle (0 ahead, turning to its left) and a height, `off` it. Below the cheeks hair hangs straight.
function onHead(angle, y, off = 0, hang = .752) {
  const x = sin(angle), z = cos(angle), p = bulge(z), high = max(0, 1 - (abs(max(y, hang) - HEAD[1]) / SKULL.up) ** p) ** (1 / p), r = high * round(x, z) + off;
  return new T.Vector3(HEAD[0] + r * x, y, HEAD[2] + r * z);
}
// A lock of hair laid on the head from `a` to its tip `b`, each [angle, height]. Its two edges touch the head and its middle stands off by `thick`, less at the root, which lies under a hat.
export function lock(a, b, w, { thick = .012, tip = .25, bow = 0, off = .001, rows = 4, hang } = {}) {
  const list = [], place = t => onHead(mix(a[0], b[0], t) + bow * sin(PI * t), mix(a[1], b[1], t), off, hang), hug = q => onHead(Math.atan2(q.x - HEAD[0], q.z - HEAD[2]), q.y, off - .003, hang);
  const rings = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows, m = place(t), way = place(min(1, t + .05)).sub(place(max(0, t - .05))).normalize(), out = m.clone().sub(new T.Vector3(HEAD[0], mix(m.y, HEAD[1], .4), HEAD[2])).normalize(), across = way.clone().cross(out).normalize(), half = w / 2 * mix(1, tip, t * t);
    return [hug(m.clone().addScaledVector(across, half)), m.clone().addScaledVector(out, thick * mix(.1, 1, ease(0, .45, t)) * mix(1, .55, t)), hug(m.clone().addScaledVector(across, -half))];
  });
  const tri = (...q) => q.forEach(r => list.push(r.x, r.y, r.z));
  for (let j = 1; j <= rows; j++) for (let i = 0; i < 3; i++) { const k = (i + 1) % 3; tri(rings[j - 1][i], rings[j][k], rings[j - 1][k]); tri(rings[j - 1][i], rings[j][i], rings[j][k]); }
  tri(rings[rows][0], rings[rows][2], rings[rows][1]);
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3));
}
// Hair in one mass over the skull, down to the height line(angle). `lumps`: how finely it is gathered in clumps, `high`: how far a clump stands out, `thick(over, y)`: how far
// the hair stands off the head, so much `over` its edge. Above the height pressed(angle) a hat holds it flat. `comb`: so many broad locks run down round the head instead. The second thing given back tells how deep between the clumps
// the corner of a face lies, 0 to 1; it is -1 where the piece is skin: Nagi's head has none behind the ears.
export function mass({ lumps, fine = 4, high, thick, line, pressed = () => 9, comb = 0, seed = 0, flat = () => .006 }) {
  const tips = [], known = new Set(), q = new T.IcosahedronGeometry(1, lumps - 1).attributes.position, d = new T.Vector3(), list = [], deep = [];
  for (let i = 0; i < q.count; i++) { d.fromBufferAttribute(q, i); const name = d.toArray().map(x => x.toFixed(3)).join(); if (!known.has(name)) { known.add(name); const k = known.size + seed; tips.push([d.clone().add(new T.Vector3(wild(k) - .5, wild(k + 50) - .5, wild(k + 90) - .5).multiplyScalar(.12 / lumps)).normalize(), mix(.8, 1.15, wild(k + 7))]); } }
  const ball = new T.IcosahedronGeometry(1, lumps * fine - 1).attributes.position, reach = .70 / lumps;
  const over = d => { const r = skullAt(d.x, d.y, d.z), angle = Math.atan2(d.x, d.z), y = HEAD[1] + r * d.y; return { r, angle, y, h: y - line(angle) }; };
  // A corner that lies next to the hairline is drawn onto it, so that the edge runs clean.
  const a = new T.Vector3(), b = new T.Vector3(), step = .01, cell = 1.1 / lumps / fine;
  const settle = () => { const at = over(d); if (abs(at.h) > .05) return at; a.set(-d.y, d.x, 0).normalize(); b.crossVectors(d, a);
    const [u, w] = [a, b].map(q => (over(q.clone().multiplyScalar(step).add(d).normalize()).h - at.h) / step), slope = hypot(u, w), far = -at.h / slope;
    if (abs(far) > cell * .55) return at;
    d.addScaledVector(a, far * u / slope).addScaledVector(b, far * w / slope).normalize();
    return { ...over(d), h: 0 }; };
  // Six faces meet at a corner, which is worked out once.
  const corners = new Map(), key = i => [ball.getX(i), ball.getY(i), ball.getZ(i)].map(x => Math.round(x * 1e4)).join();
  for (let i = 0; i < ball.count; i += 3) {
    const face = [0, 1, 2].map(j => {
      const name = key(i + j);
      if (corners.has(name)) return corners.get(name);
      d.fromBufferAttribute(ball, i + j).normalize();
      const { r, angle, y, h } = settle();
      let near = 9, size = 1;
      if (comb) { const u = angle / 2 / PI * comb, k = Math.round(u); near = abs(u - k) * 2 * reach; size = mix(.6, 1.2, wild((k + comb) % comb + seed)); }
      else for (const [tip, big] of tips) { const far = Math.acos(min(1, tip.dot(d))); if (far < near) { near = far; size = big; } }
      const dome = Math.sqrt(max(0, 1 - (near / reach) ** 2)) * size, free = 1 - ease(pressed(angle) - .030, pressed(angle), y), full = mix(flat(angle), thick(h, y) + high * (dome - .5), free);
      const corner = { at: d.clone().multiplyScalar(r + (h < 0 ? mix(-.026, -.002, ease(-.30, -.55, d.z)) : mix(d.z < -.2 ? .004 : -.006, full, ease(0, .010, h)))), hair: h > 0, bare: h < 0, ahead: d.z > -.30, dome, under: free === 0 && y > pressed(angle) + .02 };
      corners.set(name, corner);
      return corner;
    });
    if (face.every(c => !c.hair && c.ahead) || face.every(c => c.under)) continue;
    face.forEach(c => list.push(HEAD[0] + c.at.x, HEAD[1] + c.at.y, HEAD[2] + c.at.z));
    deep.push(face.some(c => c.bare) && !face.some(c => c.hair) ? [-1, -1, -1] : face.map(c => max(0, 1 - c.dome)));
  }
  return [softened(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3))), (i, j) => deep[i][j]];
}
// Normals that run on across the faces which meet at a corner.
function softened(g) {
  const p = g.attributes.position, sums = new Map(), name = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(4)).join(), n = new T.Vector3();
  g.computeVertexNormals();
  const q = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = name(i); if (!sums.has(k)) sums.set(k, new T.Vector3()); sums.get(k).add(n.fromBufferAttribute(q, i)); }
  for (let i = 0; i < p.count; i++) { n.copy(sums.get(name(i))).normalize(); q.setXYZ(i, n.x, n.y, n.z); }
  return g;
}
// The height of a hairline round the head, the same on both sides, from its turning points [angle, height].
export const hairline = points => angle => { const t = abs(angle), k = points.findIndex(q => q[0] >= t); if (k < 1) return points.at(k)[1]; const [a, b] = [points[k - 1], points[k]]; return mix(a[1], b[1], ease(a[0], b[0], t)); };

// Rings [way down the arm from the shoulder, half its width]: a long sleeve in one cloth from the shoulder to the wrist, and the even hem round its end.
const SLEEVE = [[-.046, 0], [-.043, .0135], [-.036, .0245], [-.024, .0345], [-.008, .0408], [.018, .0436], [.050, .0432], [.080, .0412], [.108, .0400], [.136, .0388], [.164, .0374], [.190, .0364]];
const HEM = [[.188, .0360], [.189, .0384], [.1915, .0394], [.2005, .0394], [.2035, .0380], [.2030, .0315], [.196, .0285]];
function sleeve({ shoulder, elbow, upper, lower }, side, rows, around = 14) {
  const list = [], index = [], bend = upper.length(), all = bend + lower.length(), a = upper.clone().normalize(), b = lower.clone().normalize(), ahead = new T.Vector3(0, 0, 1);
  for (const [t, r] of rows) {
    const m = t < bend ? shoulder.clone().addScaledVector(a, t) : elbow.clone().addScaledVector(b, t - bend), way = a.clone().lerp(b, ease(bend - .03, bend + .03, t)).normalize(), across = ahead.clone().cross(way).normalize(), out = way.clone().cross(across);
    for (let i = 0; i <= around; i++) { const u = i / around * 2 * PI; list.push(...m.clone().addScaledVector(across, r * cos(u)).addScaledVector(out, r * sin(u))); }
  }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < around; i++) { const o = (around + 1) * j + i, u = o - around - 1; index.push(u, u + 1, o + 1, u, o + 1, o); }
  // The elbow bends softly, as the arm in the sleeve does; the end goes a little with the hand.
  const hold = (w, i) => { const t = rows[Math.floor(i / (around + 1))][0], fore = ease(.058, .166, t), hand = .45 * ease(all - .05, all, t); return [["upperarm_" + side, 1 - fore], ["lowerarm_" + side, fore * (1 - hand)], ["hand_" + side, fore * hand]]; };
  return { shape: turned(list, index, around, rows.length), hold };
}
// Smooth normals for a tube whose first and last column lie on each other.
function turned(list, index, around, rows) {
  const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3)).setIndex(index), a = new T.Vector3(), b = new T.Vector3();
  g.computeVertexNormals();
  const q = g.attributes.normal;
  for (let j = 0; j < rows; j++) { const i = j * (around + 1); a.fromBufferAttribute(q, i).add(b.fromBufferAttribute(q, i + around)).normalize(); q.setXYZ(i, a.x, a.y, a.z); q.setXYZ(i + around, a.x, a.y, a.z); }
  return g;
}
// Long trousers in one cloth: rings round the hips from under the shirt, which part at the crotch into two legs that run down to the shoes.
function slacks() {
  const HIPS = [[.452, .0950, .0925, -.0760], [.425, .0985, .0915, -.0825], [.398, .1035, .0905, -.0880], [.370, .1070, .0885, -.0915], [.344, .1085, .0830, -.0900]];
  const LEGS = [[.300, .0565, .0570, .0755], [.258, .0625, .0572, .0735], [.215, .0690, .0570, .0705], [.170, .0755, .0560, .0670], [.125, .0800, .0548, .0635], [.082, .0830, .0545, .0610], [.044, .0840, .0560, .0625], [.041, .0840, .0520, .0585], [.052, .0835, .0450, .0500], [.074, .0830, .0300, .0330]];
  const half = 11, inner = 5, turn = half * 2, list = [], share = [], index = [], calf = y => 1 - ease(.195, .278, y);
  const put = (x, y, z, w) => { list.push(x, y, z); share.push(w); return share.length - 1; };
  const hip = ([y, w, front, back]) => Array.from({ length: turn }, (_, i) => { const u = i / turn * 2 * PI, x = w * sin(u), t = 1 - ease(.300, .420, y), left = ease(-.05, .05, x); return put(x, y, mix(back, front, .5) + (front - back) / 2 * cos(u), [["pelvis", 1 - t], ["thigh_l", t * left], ["thigh_r", t * (1 - left)]]); });
  const rings = HIPS.map(hip), last = rings.at(-1), [cy, , cf, cb] = HIPS.at(-1);
  const band = (a, b, closed = true) => { for (let i = 0; i < a.length - (closed ? 0 : 1); i++) { const k = (i + 1) % a.length; index.push(a[i], b[k], a[k], a[i], b[i], b[k]); } };
  for (let j = 1; j < rings.length; j++) band(rings[j - 1], rings[j]);
  // The seam between the legs, from the front to the back; it hangs a little lower in the middle.
  const between = Array.from({ length: inner }, (_, i) => { const t = (i + 1) / (inner + 1); return put(0, cy - .020 * sin(PI * t) ** .5, mix(cf, cb, t), [["pelvis", .5], ["thigh_l", .25], ["thigh_r", .25]]); });
  for (const s of [1, -1]) {
    const thigh = s > 0 ? "thigh_l" : "thigh_r", shin = s > 0 ? "calf_l" : "calf_r";
    // Counted from the front over the outside to the back, and home along the seam.
    const top = [...Array.from({ length: half + 1 }, (_, i) => last[(s * i + turn) % turn]), ...between.slice().reverse()];
    let before = top;
    for (const [y, x, w, d] of LEGS) {
      const ring = top.map((_, i) => { const u = i <= half ? -.62 + i / half * (PI + 1.24) : PI + .62 + (i - half) / (inner + 1) * (PI - 1.24), t = 1 - ease(.300, .420, y), k = calf(y); return put(s * (x + w * sin(u)), y, -.007 + d * cos(u), [[thigh, t * (1 - k)], [shin, t * k], ["pelvis", 1 - t]]); });
      s > 0 ? band(before, ring) : band(before.slice().reverse(), ring.slice().reverse());
      before = ring;
    }
  }
  const shape = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3)).setIndex(index);
  shape.computeVertexNormals();
  return { shape, hold: (w, i) => share[i] };
}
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
  const list = [], place = (i, j) => { const t = i / turns, way = mix(a, b, t), y = j < 2 ? mix(top, low + .02, j / 2) : low + (i % 2 ? .012 : -.006) + .008 * wild(i * 3.1 + a); const r = mix(r0, r1, j / 2) * (1 + .018 * (i % 2)); return [HEAD[0] + r * sin(way), y, HEAD[2] + r * .95 * cos(way)]; };
  for (let i = 0; i < turns; i++) for (let j = 0; j < 2; j++) { const [p, q, r, u] = [place(i, j), place(i + 1, j), place(i + 1, j + 1), place(i, j + 1)]; list.push(...p, ...u, ...r, ...p, ...r, ...q, ...p, ...r, ...u, ...p, ...q, ...r); }
  return new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(list, 3));
}
function long(add, look) {
  add(skull(.70, { wide: 1.02 }), strands(look));
  // The fringe is swept to one side, from under the cap.
  [[-.86, -1.02, .770, .058], [-.52, -.74, .790, .058], [-.16, -.36, .806, .058], [.20, .06, .815, .052], [.52, .60, .806, .050], [.84, .98, .786, .050]].forEach(([a, b, low, w]) => add(lock([a, .834], [b, low], w, { off: .003 }), strands(look)));
  // One broad lock before each ear, and straight hair behind the ears down to the chin.
  for (const s of [-1, 1]) add(lock([1.14 * s, .838], [1.13 * s, .694], .052, { tip: .42, thick: .014, off: .004, rows: 5 }), strands(look));
  add(sheet(1.80, 2 * PI - 1.80, .835, .678, 14), strands(look));
}
function ponytail(add, look) {
  add(skull(.71, { wide: 1.03, brow: .835, side: .80 }), strands(look));
  // Parted in the middle and drawn back over the temples.
  for (const s of [-1, 1]) [[.07, .46, .826, .068], [.46, .88, .806, .062], [.86, 1.20, .782, .050]].forEach(([a, b, low, w]) => add(lock([a * s, .836], [b * s, low], w, { off: .003 }), strands(look)));
  // Curls gathered low at the back.
  [[0, .735, -.105, .034], [.026, .700, -.125, .038], [-.026, .702, -.122, .036], [0, .668, -.135, .042], [.022, .636, -.125, .034], [-.020, .640, -.122, .032], [0, .610, -.115, .028]].forEach(([x, y, z, r], i) => add(new T.IcosahedronGeometry(r, 1).rotateY(i).translate(x, y, z), strands(look)));
}
// White hair in a few broad clumps, pressed flat under the cap and full below its edge, over the ears and round to the neck.
function curls(add, look) {
  const line = hairline([[0, .844], [.5, .836], [.84, .806], [1.12, .774], [1.38, .768], [1.56, .782], [2.02, .780], [2.25, .738], [2.6, .712], [PI, .708]]);
  const [shape, deep] = mass({ lumps: 2, fine: 4, high: .026, seed: 3, line, pressed: angle => mix(.820, .840, ease(1.2, 1.9, abs(angle))), thick: over => mix(.012, .027, ease(0, .035, over)), flat: angle => mix(0, .009, ease(.9, 1.4, abs(angle))) });
  const [light, dark] = [look.hair, look.hairLight].map(x => new T.Color(x)), tone = new T.Color();
  add(shape, (m, i, j) => deep(i, j) < 0 ? look.skin : tone.lerpColors(light, dark, ease(.25, .85, deep(i, j))), "Head", true);
}

// A hat sits back on the head, its front edge lifted off the eyes.
export const setHat = (g, back = -.10, up = 0) => g.translate(0, -.84, 0).rotateX(back).translate(0, .84 + up, .018);
// The brim is wavy cloth: its edge rises and falls a little round the head.
function wavy(g, depth, count = 3) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = hypot(x, z); if (r > .125) q.setY(i, q.getY(i) + depth * (r - .125) / .07 * cos(count * Math.atan2(x, z) + .5)); } return g; }
// A peaked cap with a cloth that covers the neck.
function flapCap(add, look) {
  add(setHat(lathe([[.0, .952], [.066, .945], [.106, .908], [.124, .856], [.125, .838]], 11), -.05), folded(look.hat, look.hatLow, 5));
  add(setHat(lathe([[.126, .853], [.128, .834]], 11), -.05), look.band);
  peak(add, look, .118, .118);
  // The cloth is sewn in under the band, falls behind the ears, and bends in toward the neck. Its lower edge stays a little with the shoulders when the head turns.
  const flap = [], turns = 15, rows = [[.868, .1130], [.832, .1245], [.790, .1345], [.745, .1405], [.700, .1400], [.660, .1335]];
  const at = (i, j) => { const u = i / turns, a = PI * (.645 + .71 * u), low = j / (rows.length - 1), r = rows[j][1] * (1 + .055 * low * [0, 1, .2][i % 3]); return [r * sin(a), rows[j][0] - .014 * low * sin(PI * u), r * .97 * cos(a)]; };
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < turns; i++) { const [a, b, c, d] = [at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j)]; flap.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a); }
  add(setHat(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(flap, 3)), -.05), (m, i) => (i >> 2) % 3 === 1 ? look.hatLow : look.hat, w => { const t = .4 * ease(.80, .68, w.y); return [["Head", 1 - t], ["spine_03", t]]; });
}
function peak(add, look, wide, reach) {
  const list = [], n = 10, y = .843, edge = i => { const a = -1.28 + 2.56 * i / n, c = cos(a * 1.13); const out = max(0, c) ** .6; return [[.126 * sin(a), y, .126 * cos(a)], [mix(.126, wide * 1.16, min(1, out * 1.3)) * sin(a), y + .010 * out - .034 * sin(a) ** 2 * min(1, c * 2), .126 * cos(a) + reach * out]]; };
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
  add(setHat(lathe([[.119, .876], [.126, .842]], 11), -.05), look.band);
  brim(add, [[.108, .852], [.180, .842], [.236, .824], [.236, .816], [.180, .834], [.100, .846]], look, { depth: .010, count: 2, back: -.05 });
}
// A brim with two sides and a rim. It begins inside the band, so that nothing shows between the two.
export function brim(add, outline, look, { depth = 0, count = 3, back = -.10, sides = 16, up = 0, under = look.hatLow } = {}) {
  const above = folded(look.hat, look.hatLow, 1), over = outline.findIndex((q, i) => i && q[0] <= outline[i - 1][0]);
  add(setHat(wavy(lathe(outline, sides), depth, count), back, up), (m, i) => (i >> 1) % (outline.length - 1) < over - 1 ? above(m, i) : under);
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
const chest = ({ y }) => { const t = ease(.46, .6, y); return [["spine_03", t], ["spine_01", 1 - t]]; };
// A narrow band down the middle of the chest.
function strip(add, front, low, high, half, tint) {
  const list = [], n = 9, at = i => { const y = mix(low, high, i / n); return [y, front(0, y) + .0035]; };
  for (let i = 0; i < n; i++) { const [a, za] = at(i), [b, zb] = at(i + 1); list.push([[-half, a, za], [half, a, za], [half, b, zb], [-half, b, zb]]); }
  add(quads(list), tint, chest);
}
// The open collar of a shirt, the band its buttons sit on, and two flat pockets.
function collar(add, look, front) {
  const inner = [], outer = [], n = 9, both = [];
  // Half of it, from the point at the throat round to the nape: it stands up round the neck and folds down over the shirt.
  for (let i = 0; i <= n; i++) {
    const a = mix(.30, PI, i / n), [x, y] = i === 0 ? [.030, .598] : i === 1 ? [.055, .614] : [.084 * sin(a), .637 - .010 * max(0, cos(a))];
    inner.push([.055 * sin(a), .682 - .018 * max(0, cos(a)), .005 + .056 * cos(a)]);
    outer.push([x, y, cos(a) > .1 ? front(x, y) + .009 : -.004 + .070 * cos(a)]);
  }
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const [a, b, c, d] = [inner[i], outer[i], outer[i + 1], inner[i + 1]].map(q => [q[0] * s, q[1], q[2]]); both.push([a, b, c, d], [d, c, b, a]); }
  add(quads(both), (m, i) => (i >> 2) % 2 ? look.top : colour(look.top).lerp(colour(look.topLow), .35), "spine_03");
  for (const s of [-1, 1]) { const at = (x, y) => [x * s, y, front(x * s, y) + .004], q = [at(.030, .568), at(.064, .568), at(.064, .598), at(.030, .598)]; add(quads([s > 0 ? q : q.reverse()]), look.topLow, "spine_03"); }
  strip(add, front, .455, .612, .008, look.topLow);
  for (const y of [.595, .56, .525, .49]) add(new T.CircleGeometry(.0048, 6).translate(0, y, front(0, y) + .0055), look.button, () => chest({ y }));
}
// A high collar, the zip down the front and the elastic hem.
function windbreaker(add, look, front) {
  add(lathe([[.062, .640], [.060, .668], [.052, .690]], 10).scale(1, 1, .95).translate(0, 0, .006), folded(look.top, look.topLow, 4), "spine_03");
  add(lathe([[.050, .688], [.056, .664], [.056, .640]], 10).scale(1, 1, .95).translate(0, 0, .006), look.topLow, "spine_03");
  strip(add, front, .442, .632, .0065, look.zip);
  const z = front(0, .625) + .006;
  add(quads([[[-.0085, .618, z], [.0085, .618, z], [.007, .646, z - .008], [-.007, .646, z - .008]]]), look.zip, "spine_03");
}
