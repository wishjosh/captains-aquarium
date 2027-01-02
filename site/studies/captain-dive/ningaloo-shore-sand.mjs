// The sand as a thing that takes marks. Its height is kept in numbers, forty to a metre, and handed to the picture as slopes, so that one low light
// shows every mark and a finger can press a new one at any moment. Nothing here knows of a page.
// The picture reads four bytes for each place: the slope east, the slope south, how far a mark has been followed (or lit), and its tone: over
// the middle damp sand from below, under it a hollow.
import { seed, SHORE } from "./ningaloo-shore.mjs?v=kid78";
import { GAIT } from "./ningaloo-shore-tracks.mjs?v=kid78";

export const FINE = 40;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const soft = t => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const SLOPE = 1.6; // the steepest slope that is kept

export function newSand({ x = 0, wide = 38.4, north = -.8, south = 11.6 } = {}) {
  const W = Math.round(wide * FINE), H = Math.round((south - north) * FINE), west = x - wide / 2;
  const high = new Float32Array(W * H), lit = new Uint8Array(W * H), damp = new Float32Array(W * H), bytes = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { bytes[i * 4] = bytes[i * 4 + 1] = bytes[i * 4 + 3] = 128; }
  // What has changed since the picture last took it: a few boxes of columns and rows. Marks that lie close share one; many small ones far apart do not
  // drag the whole beach along.
  let dirty = [];
  const area = b => (b.x1 - b.x0 + 3) * (b.z1 - b.z0 + 3);
  function touched(x0, x1, z0, z1) {
    const own = { x0, x1, z0, z1 };
    let best = null, least = Infinity;
    for (const b of dirty) { const both = { x0: Math.min(b.x0, x0), x1: Math.max(b.x1, x1), z0: Math.min(b.z0, z0), z1: Math.max(b.z1, z1) }, more = area(both) - area(b) - area(own); if (more < least) { least = more; best = [b, both]; } }
    if (best && (least < 500 || dirty.length >= 16)) Object.assign(best[0], best[1]);
    else dirty.push(own);
  }
  // Calls `change(i, x, z)` for every place in a box round a middle.
  function each(cx, cz, rx, rz, change) {
    const x0 = Math.max(1, Math.floor((cx - rx - west) * FINE)), x1 = Math.min(W - 2, Math.ceil((cx + rx - west) * FINE));
    const z0 = Math.max(1, Math.floor((cz - rz - north) * FINE)), z1 = Math.min(H - 2, Math.ceil((cz + rz - north) * FINE));
    if (x1 < x0 || z1 < z0) return;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) change(j * W + i, west + (i + .5) / FINE, north + (j + .5) / FINE);
    touched(x0, x1, z0, z1);
  }
  const it = {
    W, H, west, north, wide, tall: south - north, high, lit, damp, bytes,
    heightAt(px, pz) { const i = Math.floor((px - west) * FINE), j = Math.floor((pz - north) * FINE); return i < 0 || j < 0 || i >= W || j >= H ? 0 : high[j * W + i]; },
    // A round hollow (deep > 0) or a heap (deep < 0), long one way.
    dent(px, pz, rx, rz, turn, deep, { wet = 0, flat = 0 } = {}) {
      const c = Math.cos(turn), s = Math.sin(turn), r = Math.max(rx, rz);
      each(px, pz, r, r, (i, x, z) => {
        const dx = x - px, dz = z - pz, d = Math.hypot((dx * c + dz * s) / rx, (-dx * s + dz * c) / rz);
        if (d >= 1) return;
        const k = soft((1 - d) / (1 - flat));
        high[i] -= deep * k;
        if (wet) damp[i] = Math.max(damp[i], wet * k);
      });
      return it;
    },
    // A groove along some points [x, z, r], with the sand it pushed up along both sides.
    groove(points, deep, { rim = .3, light = 0 } = {}) {
      const r = Math.max(...points.map(p => p[2])) * 1.9, xs = points.map(p => p[0]), zs = points.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      each((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + r, (z1 - z0) / 2 + r, (i, x, z) => {
        let best = 9, wide = .1;
        for (let k = 0; k < points.length - 1 || k === 0; k++) {
          const [ax, az, ar] = points[k], [bx, bz, br] = points[k + 1] ?? points[k], ux = bx - ax, uz = bz - az, l = ux * ux + uz * uz;
          const t = l ? clamp(((x - ax) * ux + (z - az) * uz) / l, 0, 1) : 0, w = ar + (br - ar) * t, d = Math.hypot(x - ax - ux * t, z - az - uz * t) / w;
          if (d < best) { best = d; wide = w; }
        }
        if (best >= 1.9) return;
        const down = -deep * soft(1 - best), up = rim * deep * soft(1 - Math.abs(best - 1.3) / .6);
        // Deeper than what is there already, never dug twice.
        high[i] = best < 1 ? Math.min(high[i], down + .35 * high[i]) : high[i] + up * (1 - clamp(high[i] / (deep * rim + 1e-6), 0, 1));
        if (light && best < 1.15) lit[i] = Math.max(lit[i], 255 * light * soft((1.15 - best) * 2.4));
        void wide;
      });
      return it;
    },
    // Loose sand thrown over a place: clods, and the damp colour of what came from below.
    thrown(px, pz, r, { n = 60, big = .1, wet = .5, salt = 0, rz = r } = {}) {
      for (let k = 0; k < n; k++) {
        const a = seed(salt + k * 2.7) * 6.283, d = Math.sqrt(seed(salt + k * 4.9)), s = big * (.45 + .8 * seed(salt + k * 7.3)) * (1.15 - .5 * d);
        it.dent(px + Math.cos(a) * d * r, pz + Math.sin(a) * d * rz, s * 1.15, s, a, -s * (.42 + .3 * seed(salt + k)));
      }
      each(px, pz, r * 1.1, rz * 1.1, (i, x, z) => {
        const d = Math.hypot((x - px) / r, (z - pz) / rz), n2 = .5 + .5 * Math.sin(x * 9.1 + 2 * Math.sin(z * 7.3)) * Math.sin(z * 8.3 + 1.7 * Math.sin(x * 5.9));
        damp[i] = Math.max(damp[i], wet * soft((1.06 - d) * (1.3 + .9 * n2)));
      });
      return it;
    },
    // The marks one row of a track leaves. `share`: how clear they still are.
    row(m, gait, share = 1) {
      const f = [Math.sin(m.turn), -Math.cos(m.turn)], o = [-f[1], f[0]], half = gait.half, p = (a, b, r) => [m.x + f[0] * a + o[0] * b, m.z + f[1] * a + o[1] * b, r];
      const k = share * (1 - m.over);
      if (gait.pair) {
        for (const s of [-1, 1]) {
          // The front flipper: a long hook, its end drawn back at the outer edge; the hind flipper: a scoop near the middle.
          it.groove([p(-.17, s * half, .035), p(.03, s * half * .92, .075), p(.085, s * half * .66, .085), p(.03, s * half * .42, .06)], .135 * k, { rim: .55 });
          it.dent(...p(-.07, s * half * .5, 0).slice(0, 2), .13, .1, 0, .05 * k);
        }
      } else {
        // One comma: a deep round scoop, swept back and in to a point.
        const s = m.side;
        it.groove([p(.12, s * half * .86, .1), p(.13, s * half * .62, .155), p(-.04, s * half * .46, .115), p(-.27, s * half * .52, .05), p(-.42, s * half * .62, .02)], .19 * k, { rim: .5 });
        it.dent(...p(.03, s * half * 1.2, 0).slice(0, 2), .09, .045, m.turn + s * .5, .04 * k);
      }
      return it;
    },
    // A whole crawl: the smooth drag of the belly, the tail's line, every row, and what was dug.
    crawl(c) {
      const share = 1 - .5 * c.age;
      for (const { way, marks } of c.legs) {
        for (let i = 0; i < way.length; i += 4) {
          const p = way[i], over = marks[clamp(Math.floor(i * .05 / c.gait.row), 0, marks.length - 1)].over;
          it.dent(p.x, p.z, c.gait.half * .34, .2, p.turn, .013 * share * (1 - over), { flat: .4 });
        }
        for (const m of marks) it.row(m, c.gait, share);
        if (c.gait.tail) for (let i = 0; i + 5 < way.length; i += 9) {
          const a = way[i], b = way[i + 5], over = marks[clamp(Math.floor(i * .05 / c.gait.row), 0, marks.length - 1)].over;
          it.groove([[a.x, a.z, .034], [b.x, b.z, .045]], .07 * share * (1 - over), { rim: .3 });
        }
      }
      if (c.nest) it.nest(c.nest, c.side, c.legs[0].way.at(-1), c.age);
      if (c.pit) it.pit(c.pit);
      return it;
    },
    // The filled place: a broad uneven heap of turned sand with a ragged edge, a steep step above it, sand thrown back over the way up, and the last
    // hollow, where the way down begins. `old`: how far wind has smoothed it.
    nest({ x, z, turn }, side, up, old = 0) {
      const k = 1 - .62 * old, wet = 1 - old, lump = (a, b) => Math.sin(a * 2.1 + 1.3 * Math.sin(b * 1.7)) * Math.sin(b * 2.6 + 1.1 * Math.sin(a * 1.9 + 1)) + .5 * Math.sin(a * 4.7 + b * 1.3) * Math.sin(b * 5.3 - a);
      each(x, z, 2.7, 2.1, (i, px, pz) => {
        const dx = px - x, dz = pz - z, a = Math.atan2(dz, dx), ragged = 1 + .06 * Math.sin(a * 3 + x) + .045 * Math.sin(a * 5 + 2) + .03 * Math.sin(a * 11), d = Math.hypot(dx / 2.15, dz / 1.5) / ragged;
        if (d >= 1) return;
        const inside = soft((1 - d) * 3), top = soft((1 - d) * 1.9);
        // What was there before is gone under the turned sand.
        high[i] = high[i] * (1 - inside) + k * (.56 * top + (.13 * lump(dx * 1.25, dz * 1.25) + .05 * lump(dx * 3.1 + 4, dz * 3.1)) * inside);
        damp[i] = Math.max(damp[i] * (1 - inside), wet * inside * clamp(.5 + .42 * lump(dx * 1.6 + 2, dz * 1.6), .12, .95));
      });
      void turn;
      // Broad soft sweeps of a flipper on both sides, and the last hollow.
      for (const [r, a0, a1, w0] of [[1.05, 2.35, 3.7, .3], [1.62, 2, 3.1, .22], [1.45, -.35, .75, .24]]) for (let i = 0; i <= 10; i++) {
        const a = a0 + (a1 - a0) * i / 10, w = w0 * Math.sin(Math.PI * (.16 + .7 * i / 10));
        it.dent(x + Math.cos(a) * r * side, z + Math.sin(a) * r * .7, w, w, 0, .075 * k);
      }
      it.dent(x + .95 * side, z - .5, .82, .62, 0, .6 * k, { wet: .75 * wet, flat: .12 });
      if (up) it.thrown(up.x - .1 * side, up.z - .5, 1.05, { n: 40 - 36 * old | 0, big: .12, wet: .4 * wet, salt: x * 5, rz: 1.2 });
      it.thrown(x - .2 * side, z, 1.95, { n: 64 - 52 * old | 0, big: .17, wet: .34 * wet, salt: x * 3, rz: 1.35 });
      return it;
    },
    // Dug and left: a smooth open bowl with a clean rim, and nothing thrown over it.
    pit({ x, z }) {
      it.dent(x, z, .98, .86, 0, -.13, { flat: .55 });
      it.dent(x, z, .72, .62, 0, .5, { wet: .5, flat: .12 });
      it.dent(x + .02, z + .04, .2, .2, 0, .16, { wet: .4 });
      it.thrown(x, z - .95, .62, { n: 14, big: .08, wet: .22, salt: x * 7, rz: .3 });
      return it;
    },
    // A footprint: a heel and a ball of the foot. `turn` as the walker's heading.
    print(px, pz, turn, side, deep = .055, size = 1) {
      const f = [Math.sin(turn), -Math.cos(turn)], o = [-f[1] * side, f[0] * side], at = (a, b) => [px + (f[0] * a + o[0] * b) * size, pz + (f[1] * a + o[1] * b) * size];
      it.dent(...at(.12, 0), .1 * size, .125 * size, turn, deep, { flat: .3 }).dent(...at(-.13, 0), .078 * size, .09 * size, turn, deep, { flat: .3 }).dent(...at(0, .012), .06 * size, .14 * size, turn, deep * .6);
      return it;
    },
    // Toes, for bare feet seen close.
    toes(px, pz, turn, side, deep = .05, size = 1) {
      const f = [Math.sin(turn), -Math.cos(turn)], o = [-f[1] * side, f[0] * side];
      for (let i = 0; i < 5; i++) { const a = .285 - .018 * i * i * .55, b = -.085 + i * .044, r = (i ? .024 : .036) * size; it.dent(px + (f[0] * a + o[0] * b) * size, pz + (f[1] * a + o[1] * b) * size, r, r, 0, deep); }
      return it;
    },
    // A crab's hole, with the little balls of sand it carried out.
    hole(px, pz, r = .17, salt = 1) {
      it.dent(px, pz, r * 1.9, r * 1.7, 0, -.06, { flat: .4 }).dent(px, pz, r, r * .92, 0, .42, { wet: 1, flat: .35 });
      for (let i = 0; i < 26; i++) { const a = -2.6 + 2.2 * seed(salt + i * 3.3), d = r * (2.1 + 2.6 * seed(salt + i * 5.1)); it.dent(px + Math.cos(a) * d, pz - Math.sin(a) * d, .042, .042, 0, -.05); }
      return it;
    },
    // Small sharp steps in two rows: a crab went by sideways.
    steps(way, every = .17) {
      const n = Math.round(every / .05);
      for (let i = 0; i < way.length; i += n) {
        const p = way[i], o = [Math.cos(p.turn), Math.sin(p.turn)];
        for (const s of [-1, 1]) for (const k of [0, 1]) it.dent(p.x + o[0] * s * (.09 + .075 * k) + Math.sin(p.turn) * (.05 * k), p.z + o[1] * s * (.09 + .075 * k) - Math.cos(p.turn) * .05 * k, .026, .03, p.turn, .052);
      }
      return it;
    },
    // Lights the marks round a place, or lets them go again.
    light(px, pz, r, value = 1) {
      each(px, pz, r, r, (i, x, z) => { const k = soft((r - Math.hypot(x - px, z - pz)) / (r * .55)); if (k > 0) lit[i] = Math.max(lit[i], 255 * value * k); });
      return it;
    },
    // The sea has been here: everything below the line is smooth again.
    smooth(line, x0 = west, x1 = west + wide) {
      const j1 = Math.min(H - 2, Math.ceil((SHORE.wet - north) * FINE)), i0 = clamp(Math.floor((x0 - west) * FINE), 1, W - 2), i1 = clamp(Math.ceil((x1 - west) * FINE), 1, W - 2);
      let any = false;
      // In strips, so that one footprint does not send the whole edge of the sea.
      for (let from = i0; from <= i1; from += 48) {
        const till = Math.min(i1, from + 47);
        let a = W, b = -1, c = H, d = -1;
        for (let i = from; i <= till; i++) {
          const to = Math.min(j1, Math.floor((line(west + (i + .5) / FINE) - north) * FINE));
          for (let j = 1; j <= to; j++) { const n = j * W + i; if (high[n] || lit[n]) { high[n] = 0; lit[n] = 0; damp[n] = 0; a = Math.min(a, i); b = i; c = Math.min(c, j); d = Math.max(d, j); } }
        }
        if (b >= 0) { touched(a, b, c, d); any = true; }
      }
      return any;
    },
    // Writes the bytes of what has changed. Returns those boxes, or null.
    settle() {
      if (!dirty.length) return null;
      const boxes = dirty.map(one => it.write(one));
      dirty = [];
      return boxes;
    },
    write(one) {
      const x0 = Math.max(1, one.x0 - 1), x1 = Math.min(W - 2, one.x1 + 1), z0 = Math.max(1, one.z0 - 1), z1 = Math.min(H - 2, one.z1 + 1), k = FINE / 2 / SLOPE * 127;
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
        const n = j * W + i, b = n * 4;
        bytes[b] = clamp(Math.round(128 + (high[n + 1] - high[n - 1]) * k), 0, 255);
        bytes[b + 1] = clamp(Math.round(128 + (high[n + W] - high[n - W]) * k), 0, 255);
        bytes[b + 2] = lit[n];
        bytes[b + 3] = clamp(Math.round(128 + 120 * damp[n] - 420 * Math.max(0, -high[n] - .02) * (1 - .5 * damp[n])), 0, 255);
      }
      return { x: x0, z: z0, w: x1 - x0 + 1, h: z1 - z0 + 1 };
    },
  };
  return it;
}
export const SLOPES = SLOPE;
export { GAIT };
