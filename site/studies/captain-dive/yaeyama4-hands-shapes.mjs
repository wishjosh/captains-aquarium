// Shapes for the handwork of Yaeyama's fourth chapter: a child's hand, the small ceramic rest young corals settle on,
// the young corals themselves, and what else has come to live on a rest in three months.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid70";
import { colour, put } from "./yaeyama-hands-shapes.mjs?v=kid70";
import { clamp, mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid70";

export const LOOK4 = paint.okinawaHands4;

// ---- A hand as the people of this game have it: a soft mitten on a round arm. Fingers toward -Z, the back of it up. ----
// `side`: 1 for the left hand (its thumb to the right as it lies palm down), -1 for the right one.
const ARM = [[4.4, .4, .37], [2.6, .37, .33], [1.3, .31, .27], [.62, .245, .205], [.34, .225, .185], [.12, .25, .19], [-.12, .335, .2], [-.36, .39, .205], [-.6, .4, .2], [-.8, .375, .185], [-.96, .32, .16], [-1.08, .235, .125], [-1.15, .13, .075], [-1.17, .001, .001]];
export function handShape(side = 1) {
  const look = LOOK4.wash, at = [], tint = [], index = [], n = 26, skin = colour(look.skin), tip = colour(look.skinTip), pale = colour(look.skinPale), c = new T.Color();
  // One tube through rings of [z, half width, half height, middle x, middle y].
  const tube = (rings, lay, creased) => {
    const from = at.length / 3;
    rings.forEach(([z, w, h, mx = 0, my = 0], r) => {
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = 1 / (Math.abs(ca) ** 2.5 + Math.abs(sa) ** 2.5) ** .4;
        const x = ca * k * w;
        let y = sa * k * h;
        // The fingers are only hinted at: three soft dents that run in from the tips.
        if (creased && z < -.42) for (const lane of [-.5, 0, .5]) y *= 1 - .3 * smooth((-.42 - z) / .3) * Math.exp(-(((x / Math.max(w, .01) - lane) / .11) ** 2));
        const p = lay(x + mx, y + my, z);
        at.push(p[0] * side, p[1], p[2]);
        c.copy(skin).lerp(tip, creased ? .5 * smooth((-.75 - z) / .35) : .35).lerp(pale, sa < -.2 ? .45 : 0);
        tint.push(c.r, c.g, c.b);
      }
      if (r) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = from + (r - 1) * n + i, b = from + (r - 1) * n + j, d = from + r * n + i, e = from + r * n + j;
        if (side < 0) index.push(a, b, d, b, e, d); else index.push(a, d, b, b, d, e);
      }
    });
  };
  tube(ARM, (x, y, z) => [x, y, z], true);
  // The thumb, a small lobe of its own beside the palm: its root lies wholly inside the hand, so that no edge of the one cuts the other.
  const out = .74, ct = Math.cos(out), st = Math.sin(out);
  tube([[.2, .001, .001], [.17, .07, .06], [.06, .115, .098], [-.08, .142, .122], [-.2, .142, .122], [-.3, .118, .102], [-.37, .07, .062], [-.395, .001, .001]], (x, y, z) => [.27 + x * ct - z * st, y - .01, -.2 + x * st + z * ct], false);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---- The rest: a ceramic round with eight straight grooves on one face and a leg in the middle of it, a hole in the other ----
// Laid into `b` (pieces) in lengths of its own half width, the grooved face up: the plain face at y 0, the leg's end at 1.02.
export const REST = Object.freeze({ plain: .2, ridge: .46, boss: .6, leg: 1, grooves: 8, wide: .17, inner: .43 });
export function restShape(b, matrix, look = LOOK4.plate, { fine = 1, tint } = {}) {
  const m = matrix?.clone() ?? new T.Matrix4(), side = colour(look.side ?? look.claySide), own = new T.Matrix4(), step = Math.PI * 2 / REST.grooves;
  const paintOf = (top, low) => tint ?? ((p, c) => c.set(low ? side : top));
  const add = (g, t, by) => b.add(g, t, by ? own.multiplyMatrices(m, by) : m);
  // The round itself, its edge a little worn.
  const ground = colour(look.groove), clay = colour(look.clay);
  let corner = 0, upper = false;
  // The floor of the grooves lies in shade; the edge and the plain face are the clay's own colour.
  add(new T.CylinderGeometry(1, .96, REST.plain, 32 * fine, 1), tint ?? ((p, c) => { if (corner++ % 3 === 0) upper = corner > 32 * fine * 6 && corner <= 32 * fine * 9; return c.copy(upper ? ground : clay); }), put(0, REST.plain / 2, 0));
  for (let i = 0; i < REST.grooves; i++) {
    // One ridge between two grooves: straight sides along them, round ends.
    const half = step / 2, s = new T.Shape(), arc = (r, from, to, n, move) => { for (let k = 0; k <= n; k++) { const a = mix(from, to, k / n), x = Math.cos(a) * r, y = Math.sin(a) * r; if (move && !k) s.moveTo(x, y); else s.lineTo(x, y); } };
    const lip = r => half - Math.asin(REST.wide / 2 / r) - .03 / r;
    arc(.965, -lip(.965), lip(.965), 4 * fine, true);
    arc(REST.inner, lip(REST.inner), -lip(REST.inner), 1, false);
    const g = new T.ExtrudeGeometry(s, { depth: REST.ridge - REST.plain - .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 1 });
    // Every other ridge has a small round hole through it, drawn as a dark spot.
    add(g, paintOf(look.clay, false), put(0, REST.plain, 0, -Math.PI / 2, 0, i * step));
    if (i % 2) add(new T.CircleGeometry(.065, 10), paintOf(look.groove, false), put(Math.cos(i * step) * .76, REST.ridge + .004, -Math.sin(i * step) * .76, -Math.PI / 2));
  }
  add(new T.CylinderGeometry(REST.inner - .015, REST.inner + .01, REST.boss - REST.plain, 20 * fine, 1), paintOf(look.clay, false), put(0, (REST.boss + REST.plain) / 2, 0));
  add(new T.CylinderGeometry(.15, .19, REST.leg - REST.boss, 14 * fine, 1), paintOf(look.knob, false), put(0, (REST.leg + REST.boss) / 2, 0));
  // The hole in the plain face, which the next one's leg goes into.
  add(new T.CircleGeometry(.21, 16), paintOf(look.groove, false), put(0, -.004, 0, Math.PI / 2));
  add(new T.RingGeometry(.21, .3, 16), paintOf(side, false), put(0, -.003, 0, Math.PI / 2));
}

// ---- A young coral, three months old: a flat round with a ring of small arms. ----
// Every corner has two places, drawn in and spread out; the shader goes from one to the other (`youngMaterial`).
export function youngCorals(list) {
  const open = [], shut = [], tint = [], tip = [], salt = [], who = [], c = new T.Color(), p = new T.Vector3(), q = new T.Vector3();
  const push = (g, colourAt, placeOpen, placeShut, bendAt, n, i) => {
    const flat = g.index ? g.toNonIndexed() : g, a = flat.attributes.position;
    for (let k = 0; k < a.count; k++) {
      p.fromBufferAttribute(a, k);
      const share = bendAt(p);
      colourAt(p, c);
      tint.push(c.r, c.g, c.b);
      placeOpen(q.copy(p));
      open.push(q.x, q.y, q.z);
      placeShut(q.copy(p));
      shut.push(q.x, q.y, q.z);
      tip.push(share);
      salt.push(n);
      who.push(i);
    }
    g.dispose();
    if (flat !== g) flat.dispose();
  };
  list.forEach((young, i) => {
    const look = LOOK4.lens.young[i % LOOK4.lens.young.length], [cup, flesh, arm, tipOf, mouth] = ["cup", "flesh", "arm", "tip", "mouth"].map(k => colour(look[k]));
    // One flat round, no branches yet: a thin crust with a head in the middle, and round it the first small ones that have budded from it.
    const buds = young.heads - 1, foot = buds ? 1.95 : 1.5, r = young.wide / foot, still = v => v.set(young.x + v.x * r, young.y + v.y * r, young.z + v.z * r);
    const crust = new T.LatheGeometry([[.001, .17], [foot * .62, .17], [foot * .84, .145], [foot * .95, .09], [foot, .001]].map(p => new T.Vector2(...p)).reverse(), 40), at = crust.attributes.position;
    for (let k = 0; k < at.count; k++) { const a = Math.atan2(at.getZ(k), at.getX(k)), wave = 1 + .016 * Math.sin(a * 3 + i * 2) + .012 * Math.sin(a * 7 + i); at.setXYZ(k, at.getX(k) * wave, at.getY(k), at.getZ(k) * wave); }
    push(crust, (v, k) => { const far = Math.hypot(v.x, v.z) / foot; return k.copy(cup).lerp(arm, .55 * smooth((.92 - far) / .5)).lerp(tipOf, .6 * smooth((far - .84) / .1)); }, still, still, () => 0, 0, i);
    const heads = [[0, 0, 1, 12], ...Array.from({ length: buds }, (_, h) => { const a = h * 6.283 / buds + i * 1.3 + .5; return [Math.cos(a) * 1.5, Math.sin(a) * 1.5, .25 + .05 * seed(h * 3 + i), 6]; })];
    heads.forEach(([hx, hz, big, arms], h) => {
      const s = r * big, n = i * 40 + h * 13, lay = v => v.set(young.x + hx * r + v.x * s, young.y + .15 * r + v.y * s, young.z + hz * r + v.z * s);
      // The cup, low, its wall ribbed.
      const wall = new T.CylinderGeometry(.84, .95, .3, 36, 1, true), list = wall.attributes.position;
      for (let k = 0; k < list.count; k++) { const a = Math.atan2(list.getZ(k), list.getX(k)), rib = 1 + .05 * Math.cos(a * 12); list.setXYZ(k, list.getX(k) * rib, list.getY(k), list.getZ(k) * rib); }
      push(wall.translate(0, .15, 0), (v, k) => k.copy(cup).lerp(arm, .35).multiplyScalar(mix(.9, 1.02, clamp(v.y / .3, 0, 1))), lay, lay, () => 0, n, i);
      // The living disc in it, six soft folds running to the mouth.
      const disc = new T.SphereGeometry(.84, 30, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .26, 1).translate(0, .28, 0);
      push(disc, (v, k) => { const far = Math.hypot(v.x, v.z) / .84, fold = .5 + .5 * Math.cos(Math.atan2(v.z, v.x) * 6); return k.copy(flesh).lerp(arm, .2 + .62 * smooth((far - .35) / .5) + .18 * fold * smooth(far * 2)); }, lay, v => lay(v.set(v.x, .28 + (v.y - .28) * 1.8, v.z)), () => 0, n, i);
      push(new T.SphereGeometry(.17, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, .5, .8).translate(0, .475, 0), (v, k) => k.copy(mouth).lerp(flesh, .25 + smooth((v.y - .5) / .05) * .4), lay, v => lay(v.set(v.x * .5, v.y + .04, v.z * .5)), () => 0, n, i);
      // The arms all round it, every other one a little longer: plump, and round at the end.
      for (let t = 0; t < arms; t++) {
        const a = (t + .5) / arms * Math.PI * 2, long = t % 2 ? .36 : .52, thick = arms > 6 ? .142 : .24, parts = 4;
        const along = (v, spread) => {
          // Before this `v.y` runs 0 to 1 along the arm, x and z across it.
          const u = v.y, wide = 1 - .22 * u, reach = spread ? .74 + long * u : .74 - .3 * u, high = spread ? .3 + long * (.75 * u - .4 * u * u) : .3 + .26 * u, k = spread ? 1 : .7;
          const up = v.z * wide * k, sideways = v.x * wide * k, slope = spread ? .75 - .8 * u : 1.4, bend = Math.atan(slope);
          const out = reach - up * Math.sin(bend);
          return lay(v.set(Math.cos(a) * out - Math.sin(a) * sideways, high + up * Math.cos(bend), Math.sin(a) * out + Math.cos(a) * sideways));
        };
        const armShape = new T.CylinderGeometry(thick, thick, 1, 8, parts, true).translate(0, .5, 0);
        push(armShape, (v, k) => k.copy(flesh).lerp(arm, .35 + .65 * smooth(v.y * 1.8)).lerp(tipOf, smooth((v.y - .62) / .38) * .6), v => along(v, true), v => along(v, false), v => v.y * v.y * s, n + t, i);
        const bead = new T.SphereGeometry(thick * .9, 8, 6), end = (v, spread) => { const at = along(q2.set(0, 1, 0), spread), k = spread ? 1 : .74; return v.set(at.x + v.x * s * k, at.y + v.y * s * k, at.z + v.z * s * k); };
        push(bead, (v, k) => k.copy(tipOf), v => end(v, true), v => end(v, false), () => s, n + t, i);
      }
    });
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(open, 3));
  g.setAttribute("shut", new T.Float32BufferAttribute(shut, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setAttribute("tip", new T.Float32BufferAttribute(tip, 1));
  g.setAttribute("salt", new T.Float32BufferAttribute(salt, 1));
  g.setAttribute("who", new T.Float32BufferAttribute(who, 1));
  g.computeVertexNormals();
  return g;
}
const q2 = new T.Vector3();

// ---- What else lives on it ----
// A patch of the pink algae that grow as a thin crust: a paler rim, a surface with low bumps. Laid flat at the origin, `r` wide.
// `put` lends one and the same matrix every time: the place is copied before the next is asked for.
export function algaePatch(b, place, r, n) {
  const matrix = place.clone();
  const look = LOOK4.lens, base = colour(look.algae[n % 3]), rim = colour(look.algaeRim), own = new T.Matrix4(), corners = 20, c0 = new T.Color();
  // Soft lobes at the edge; rings of growth, each a shade apart, up to a low middle.
  const edge = a => r * (.86 + .1 * Math.sin(a * 3 + n * 1.7) + .06 * Math.sin(a * 5 + n * 2.9)), rings = [[1, .001, 1], [.93, .02, .8], [.78, .027, .25], [.52, .026, .04], [.28, .032, .22]];
  const at = [], tint = [], place3 = ([k, high], i) => { const a = i / corners * Math.PI * 2; return [Math.cos(a) * edge(a) * k, high, Math.sin(a) * edge(a) * k]; };
  const corner = (p, pale) => { at.push(...p); c0.copy(base).lerp(rim, pale); tint.push(c0.r, c0.g, c0.b); };
  for (let i = 0; i < corners; i++) {
    for (let k = 1; k < rings.length; k++) {
      const [o, q] = [rings[k - 1], rings[k]], a = place3(o, i), b1 = place3(o, i + 1), c = place3(q, i), d = place3(q, i + 1);
      corner(a, o[2]); corner(c, q[2]); corner(b1, o[2]); corner(b1, o[2]); corner(c, q[2]); corner(d, q[2]);
    }
    const last = rings.at(-1);
    corner(place3(last, i), last[2]); corner([0, .032, 0], .1); corner(place3(last, i + 1), last[2]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  let k = 0;
  b.add(g, (p, c) => { c.setRGB(tint[k], tint[k + 1], tint[k + 2]); k += 3; return c; }, matrix);
  const bumps = Math.round(clamp(r * r * 180, 4, 12));
  for (let i = 0; i < bumps; i++) {
    const a = i * 2.4 + n, far = Math.sqrt((i + .6) / bumps) * r * .62, size = r * (.05 + .045 * seed(n + i * 5));
    b.add(new T.SphereGeometry(size, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), c0.copy(base).lerp(rim, .3 + .3 * seed(i + n)).getHex(), own.multiplyMatrices(matrix, put(Math.cos(a) * far, .024, Math.sin(a) * far, 0, 0, 0, 1, .7, 1)));
  }
}
// Small shells: a turret, a limpet, half of a bivalve. Laid on a flat, `r` large.
export function shellBit(b, place, r, n) {
  const matrix = place.clone();
  const look = LOOK4.lens.shell, kind = n % 3, own = new T.Matrix4(), [base, other] = (kind === 1 ? [2, 1] : [n % 4, (n + 1) % 4]).map(k => colour(look[k]));
  const add = (g, tint, by) => b.add(g, tint, own.multiplyMatrices(matrix, by));
  if (kind === 0) {
    // A coil of round whorls, each smaller, lying on its side.
    for (let i = 0; i < 6; i++) { const k = .76 ** i, along = (1 - k) * 2.35; add(new T.SphereGeometry(r * .62 * k, 12, 8), (p, c) => c.copy(i % 2 ? other : base), put(r * (along - 1), r * .5 * k, r * .12 * (i % 2 ? 1 : -1) * k, 0, 0, .1, .78, 1, 1)); }
    add(new T.SphereGeometry(r * .34, 10, 6), look[2], put(-r * 1.02, r * .3, r * .3, 0, .5, 0, .5, .8, 1));
  } else if (kind === 1) {
    const g = new T.ConeGeometry(r, r * .72, 16, 1, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = p.getY(i) < 0 ? 1 + .09 * Math.cos(a * 8) : 1; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k * .84); }
    let k = 0;
    add(g, (q, c) => { k++; return c.copy(Math.floor((k - 1) / 6) % 2 ? base : other); }, put(0, r * .36, 0));
    add(new T.SphereGeometry(r * .16, 8, 5), look[0], put(0, r * .68, 0));
  } else {
    const fan = 9, at = [], tint = [], hinge = [-.8 * r, r * .1, 0], bow = (i, u) => { const a = (i / fan - .5) * 2.3, far = r * 1.75 * u * (.93 + (i % 2 ? .07 : 0)); return [-.8 * r + Math.cos(a) * far, r * (.1 + .62 * Math.sin(Math.PI * clamp(u, 0, 1) * .8) * Math.cos(a * .8) + (i % 2 ? .07 : 0) * u), Math.sin(a) * far]; };
    for (let i = 0; i < fan; i++) for (const [u0, u1, tone] of [[0, .45, 0], [.45, .8, 1], [.8, 1, 0]]) {
      const [p, q, s, t] = [bow(i, u0), bow(i + 1, u0), bow(i, u1), bow(i + 1, u1)], c = tone ? other : base;
      if (u0) { at.push(...p, ...q, ...s, ...q, ...t, ...s); for (let k = 0; k < 6; k++) tint.push(c.r, c.g, c.b); } else { at.push(...hinge, ...t, ...s); for (let k = 0; k < 3; k++) tint.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    let k = 0;
    b.add(g, (p, c) => { c.setRGB(tint[k], tint[k + 1], tint[k + 2]); k += 3; return c; }, matrix);
  }
}

// ---- Nagi's arms: the bones are laid toward what the hands reach for ----
export function reacher(bones) {
  const from = new T.Vector3(), to = new T.Vector3(), way = new T.Vector3(), by = new T.Quaternion(), above = new T.Quaternion(), own = new T.Quaternion(), sideways = new T.Vector3(1, 0, 0);
  const turn = (bone, q) => {
    bone.getWorldQuaternion(own).premultiply(q);
    bone.quaternion.copy(bone.parent.getWorldQuaternion(above).invert().multiply(own));
    bone.updateMatrixWorld(true);
  };
  const aim = (bone, child, goal, share) => {
    bone.getWorldPosition(from);
    child.getWorldPosition(to).sub(from).normalize();
    way.copy(goal).sub(from).normalize();
    turn(bone, by.setFromUnitVectors(to, way.lerp(to, 1 - share).normalize()));
  };
  return {
    bend(angle) { for (const name of ["spine_01", "spine_02"]) turn(bones[name], by.setFromAxisAngle(sideways, angle)); },
    // `side`: "l" or "r".
    reach(side, goal, share = 1) { aim(bones["upperarm_" + side], bones["lowerarm_" + side], goal, share); aim(bones["lowerarm_" + side], bones["hand_" + side], goal, share); },
  };
}
