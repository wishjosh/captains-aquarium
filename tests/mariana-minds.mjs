// Hands that play by what is on the screen. Each is made anew for a dive and answers one moment: { x, d, lamp, grab }.
const still = () => ({ x: 0, d: 0, lamp: false }), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Whoever pulls: hangs the drop, and draws the bag at so many units a second.
function pull(s, m, speed) {
  if (s.zone === "top" && s.phase === "dive" && !s.hung && s.step.t > 1.5) {
    m.at ??= { x: s.bead.x, y: s.bead.y }; const dx = 1.93 - m.at.x, dy = .72 - m.at.y, f = Math.hypot(dx, dy), by = Math.min(f, 3 / 30);
    if (f > .01) { m.at.x += dx / f * by; m.at.y += dy / f * by; }
    return { id: 1, x: s.x + m.at.x, y: -s.d + m.at.y };
  }
  if (s.zone === "floor" && s.bag?.arm >= 1 && !s.bag.packed && speed) {
    const side = s.seaside, home = [s.x + side * .42, s.d + 2.0];
    m.f ??= { x: s.bag.gx, d: s.bag.gd };
    const dx = home[0] - m.f.x, dd = home[1] - m.f.d, f = Math.hypot(dx, dd), by = Math.min(f, speed / 30);
    if (f > .01) { m.f.x += dx / f * by; m.f.d += dd / f * by; }
    if (s.bag.cloud > .4 || f <= .01 && Math.hypot(s.bag.gx - home[0], s.bag.gd - home[1]) > .6 && s.bag.speed < .05) { m.f = null; m.n = (m.n ?? 1) + 1; return null; }
    return { id: m.n ?? 1, x: m.f.x, y: -m.f.d };
  }
  return null;
}
function careful({ long = 2.4, wait = 1.2, speed = 1.0, slow = 1 } = {}) {
  const m = { on: null, off: -9 };
  return (s, R) => {
    const t = s.time, h = still();
    h.grab = pull(s, m, speed);
    if (s.phase !== "dive") return h;
    const lit = m.on !== null, start = () => { m.on = t; h.lamp = true; }, keep = secs => { if (t - m.on < secs) h.lamp = true; else { m.on = null; m.off = t; } };
    if (lit) { keep(s.meet && s.meet.stage !== "gather" ? 30 : s.zone === "floor" && !s.bag.clear && Math.abs(s.bag.x - s.x) < 4 ? 4 : long); return h; }
    if (t - m.off < wait) return h;
    if (s.zone === "blue") { if (s.step.asked !== undefined && !s.step.lit && s.step.t - s.step.asked > 1.5 * slow) start(); return h; }
    if (s.zone === "slope") {
      const { trail, meet } = s;
      if (meet) { if (["gather", "pink", "come", "face"].includes(meet.stage) && t - m.off > 1.5) start(); return h; }
      if (trail.leg < 0) { if (s.d - s.top > 4.5) start(); return h; }
      // It goes the way they went for a while, then looks again.
      m.go ??= { dir: trail.dir, t };
      h.x = m.go.dir;
      if (t - m.go.t > 1.9 * slow) { m.go = null; start(); h.x = 0; }
      return h;
    }
    if (s.zone === "floor") {
      if (s.bag.clear) return h;
      if (Math.abs(s.bag.x - s.x) < 3.4) { start(); return h; }
      m.walk ??= t; h.x = s.seaside; if (t - m.walk > 2) { m.walk = null; start(); h.x = 0; }
      return h;
    }
    const list = s.animals.filter(it => !it.gone && !R.full(s.cards[it.id]) && it.homeD - s.d < 9 && it.homeD - s.d > -3.4).sort((a, b) => a.homeD - b.homeD), it = list[0];
    if (!it) return h;
    const big = it.id === "angler", ps = R.partsOf(it, t), near = big ? { x: it.x, d: it.d } : ps.sort((a, b) => Math.hypot(a.x - s.x, a.d - s.d) - Math.hypot(b.x - s.x, b.d - s.d))[0];
    const dx = near.x - s.x, dd = near.d - s.d, gap = Math.hypot(dx, dd - 1.1);
    const ready = big ? dd < 2.7 : gap < 3.0;
    if (ready && (s.cards[it.id].dark >= 1 || it.id === "atolla") && it.mode === "home" && t - m.off > 2.6) { start(); return h; }
    if (Math.abs(dx) > (big ? 1.2 : 1.0)) h.x = clamp(dx / 1.5, -1, 1);
    return h;
  };
}
export const hands = {
  careful: () => careful(), slow: () => careful({ long: 3.4, wait: 3.2, speed: .8, slow: 1.8 }), quick: () => careful({ long: 1.7, wait: .6, speed: 1.8, slow: .6 }),
  always: () => () => ({ x: 0, d: 0, lamp: true }),
  never: () => still,
  neverpull: () => { const m = {}; return s => ({ ...still(), grab: pull(s, m, 1) }); },
  tapping: () => s => ({ x: 0, d: 0, lamp: s.time % 2 < .8 }),
  trembling: () => s => ({ x: 0, d: 0, lamp: s.time % 8.3 < 8 }),
  left: () => () => ({ x: -1, d: 0, lamp: false }), right: () => () => ({ x: 1, d: 0, lamp: false }), down: () => () => ({ x: 0, d: 1, lamp: false }),
  yank: () => { const m = {}, c = careful({ speed: 6 }); return (s, R) => c(s, R); },
};
// The third challenge: one look for the way, then only the drifting flakes and the few that pass in the faint light, and one look for the fish.
hands.two = () => { const c = careful(), m = {}; return (s, R) => { if (s.zone !== "slope" || !s.trail || s.meet || s.trail.leg < 0) return c(s, R); const h = still(); if (s.lampOn && s.lamp < 1) return { ...h, lamp: true }; if (s.trail.leg === 1 && Math.abs(s.trail.to - s.x) < 1.2) return h; h.x = s.trail.gather > 0 ? 0 : s.trail.dir; return h; }; };
