// How the mantas of chapter three behave, and how someone who keeps still comes to be under one. Rules only: no page, no drawing.
// `captain` is { x, z, speed }. Two mantas go round over their rock, one on each side of the ring. While he keeps still the ring
// comes nearer each time one of them has passed him, and the third to pass goes over his head. While he moves the ring goes
// back a little: they never leave, nothing is lost, and there is no time limit.
import { GREAT } from "./yaeyama3-land.mjs?v=kid77";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const headTo = (dx, dz) => Math.atan2(dx, -dz); // 0 is north, like the captain's

// ring: its half width. far: how far back it goes at most. gaps: how far the ring's near side stays from him for the first, the second and the third to pass.
// calm: his usual speed over the last moments, below which they come nearer. They grow used to him: after `tame` seconds more only
// someone who swims about without a pause keeps them away. wait: so long he keeps still before the first shadow comes; anyway it comes
// when he has been there for `there` seconds.
// high: where the first one goes by, near the water's face; post: where one hangs over the rock; low: on its way round; over: above his head,
// clear of both helmets with its wings bent down. stay: how long one hangs over the rock.
export const MANTA = Object.freeze({ ring: 3.4, far: 5.6, gaps: [3.2, 1.6, 0], calm: [.9, 3], tame: 20, wait: .8, there: 5, speed: 2.75, slow: 1.25, aim: .55, high: 15, post: 3.35, low: 4, over: 3.9, near: .95, within: 10.6, come: 3.1, stay: 4.2 });
// The way of the light: a thing `y` high throws its shadow this far aside (see SUN in yaeyama-view.mjs).
export const CAST = Object.freeze({ x: .4615, z: -.1923 });
// Over his head on the screen is a little nearer the viewer than over his head in the sea.
const SEEN = 1.15;
// Where one hangs to be cleaned, and the way it comes down to it, out of the north east.
export const POST = Object.freeze({ x: GREAT.x + .1, z: GREAT.z + .1, y: MANTA.post });
const WAY = Object.freeze([{ x: 11, y: 10.5, z: -13.5 }, { x: POST.x + 6.2, y: 4.2, z: POST.z - 4 }, POST]);

export function newMantas() {
  const one = id => ({ id, a: 0, r: 0, x: 0, y: MANTA.high, z: -20, heading: 0, bank: 0, pace: 0, mode: "away", state: "glide", t: 0, here: 0, passed: false });
  return { stage: "none", t: 0, there: 0, still: 0, pace: 0, stir: false, passes: 0, missed: 0, gap: MANTA.gaps[0], x: GREAT.x, z: GREAT.z - 3, mantas: [one(0), one(1)], from: null, overhead: null };
}
// ---- The first shadow ----
// A great shadow comes over the sand from the south west, straight across the place where he waits, and goes out to the north east.
// Only the shadow is in the picture: the manta itself is far up in the light.
export const SHADE = Object.freeze({ seconds: 4.8, from: { x: -7.6, z: 6.6 }, to: { x: 10.6, z: -5.6 } });

export function stepMantas(sea, captain, dt, { waiting = true, aiming = false } = {}) {
  sea.t += dt;
  // `pace`: how fast he has been of late, so that a short push or one long glide does not count for much.
  sea.pace += (captain.speed - sea.pace) * blend(1.5, dt);
  const stir = sea.stir = sea.pace > mix(...MANTA.calm, sea.stage === "round" ? clamp((sea.t - 4) / MANTA.tame, 0, 1) : 0);
  sea.still = stir ? 0 : sea.still + dt;
  const [first, second] = sea.mantas;
  if (sea.stage === "none") {
    if (waiting) sea.there += dt;
    if (waiting && (sea.still > MANTA.wait || sea.there > MANTA.there)) { Object.assign(sea, { stage: "shadow", t: 0, from: { x: captain.x, z: captain.z } }); first.mode = "shade"; }
    return sea;
  }
  if (sea.stage === "shadow") {
    // It goes over him in the middle of its way; the manta is where it must be to throw it there.
    const k = sea.t / SHADE.seconds, { from: at } = sea, { from, to } = SHADE;
    const x = k < .5 ? mix(from.x, at.x, k * 2) : mix(at.x, to.x, k * 2 - 1), z = k < .5 ? mix(from.z, at.z, k * 2) : mix(at.z, to.z, k * 2 - 1);
    const one = headTo(at.x - from.x, at.z - from.z), then = headTo(to.x - at.x, to.z - at.z);
    Object.assign(first, { x: x - CAST.x * MANTA.high, z: z - CAST.z * MANTA.high, y: MANTA.high, heading: one + turnTo(one, then) * smooth((k - .3) / .4) });
    if (k >= 1) { Object.assign(sea, { stage: "round", t: 0 }); Object.assign(first, { mode: "come", t: 0, ...WAY[0], heading: headTo(WAY[1].x - WAY[0].x, WAY[1].z - WAY[0].z) }); centre(sea, captain, 1); }
    return sea;
  }
  // While he keeps still the ring's near side comes to where the next to pass should be; while he moves it goes back.
  const far = Math.hypot(captain.x - GREAT.x, captain.z - GREAT.z) > MANTA.within;
  if (stir) sea.gap = Math.min(MANTA.far, sea.gap + 1.2 * dt);
  else sea.gap += clamp((far ? MANTA.far : MANTA.gaps[Math.min(sea.passes, 2)]) - sea.gap, -1.05 * dt, 1.5 * dt);
  centre(sea, captain, blend(3, dt));
  sea.overhead = null;
  for (const m of sea.mantas) {
    m.t += dt;
    if (m.mode === "come") come(sea, m, dt);
    else if (m.mode === "stay") stay(sea, m, dt);
    else if (m.mode === "ring") ring(sea, m, captain, dt, aiming);
  }
  // The second comes when the first has left the rock, on the other side of the ring.
  if (second.mode === "away" && first.mode === "ring" && first.r > .5) {
    Object.assign(second, { mode: "ring", t: 0, a: first.a + Math.PI, r: 1, here: 0, y: 9 });
    ring(sea, second, captain, dt, aiming);
    second.heading = headTo(-3, 13);
  }
  return sea;
}
// The middle of the ring lies on the line from the rock to him, so that its near side is `gap` from him; but it stays about the rock.
function centre(sea, captain, k) {
  const dx = captain.x - GREAT.x, dz = captain.z + SEEN * (1 - clamp(sea.gap / 2, 0, 1)) - GREAT.z, d = Math.hypot(dx, dz) || 1, out = Math.max(-MANTA.ring, d - sea.gap - MANTA.ring);
  sea.x += (GREAT.x + dx / d * out - sea.x) * k;
  sea.z += (GREAT.z + dz / d * out - sea.z) * k;
}
function go(m, x, y, z, dt, quick = 4) {
  const dx = x - m.x, dz = z - m.z;
  if (Math.hypot(dx, dz) > 1e-4 * dt + 1e-5) m.heading += clamp(turnTo(m.heading, headTo(dx, dz)) * blend(quick, dt), -2.6 * dt, 2.6 * dt);
  Object.assign(m, { x, y, z });
}
function come(sea, m, dt) {
  const t = clamp(m.t / MANTA.come, 0, 1), k = 1 - (1 - t) ** 1.8, q = 1 - k, [p0, p1, p2] = WAY, at = key => q * q * p0[key] + 2 * q * k * p1[key] + k * k * p2[key];
  go(m, at("x"), at("y"), at("z"), dt, 9);
  m.here = 1;
  if (t > .7) m.state = "clean";
  if (t >= 1) Object.assign(m, { mode: "stay", t: 0 });
}
// It hangs over the rock, hardly moving, while the small fish pick at it.
function stay(sea, m, dt) {
  const k = .16 * dt;
  m.x += Math.sin(m.heading) * k;
  m.z -= Math.cos(m.heading) * k;
  m.y = POST.y + .1 * Math.sin(m.t * .9);
  if (m.t < MANTA.stay) return;
  // From here it winds outward into the ring, the way it is looking.
  Object.assign(m, { mode: "ring", t: 0, a: Math.atan2(-Math.cos(m.heading), Math.sin(m.heading)), r: 0, pace: .5, state: "glide", x0: m.x, z0: m.z });
}
function ring(sea, m, captain, dt, aiming) {
  // Against the clock as it is seen from above: so they pass him from the west, with their shadow before them.
  const near = Math.atan2(captain.z - sea.z, captain.x - sea.x), d = Math.hypot(m.x - captain.x, m.z - captain.z - SEEN), third = sea.passes >= 2 && sea.gap < MANTA.near && m.here === 1;
  // Over his head it takes its time, and longer while he holds the camera or when he has missed it before.
  const over = third && d < 3.6, pace = over ? (aiming ? MANTA.aim : MANTA.slow * (sea.missed > 1 ? .75 : 1)) : MANTA.speed;
  m.pace += (pace - m.pace) * blend(over ? 2.6 : 1.4, dt);
  m.r = Math.min(1, m.r + m.pace / MANTA.speed * dt / 2.1);
  m.here = Math.min(1, m.here + (m.id ? dt / 3.2 : 1));
  const k = smooth(m.r), wide = MANTA.ring * k;
  m.a -= m.pace / MANTA.ring * dt * (.35 + .65 * k);
  const off = (1 - m.here) ** 2, x = mix(m.x0 ?? sea.x, sea.x, k) + Math.cos(m.a) * wide + 3 * off, z = mix(m.z0 ?? sea.z, sea.z, k) + Math.sin(m.a) * wide - 13 * off;
  const height = (third && d < 5 ? mix(MANTA.over, MANTA.low, smooth((d - 2) / 3)) : MANTA.low + .85 * m.id) + 6 * off;
  go(m, x, m.y + (height - m.y) * blend(m.here < 1 ? 3 : 1.6, dt), z, dt);
  m.bank += (.24 * k * (m.pace / MANTA.speed) - m.bank) * blend(2, dt);
  m.state = over ? "over" : "glide";
  // Has it gone by him just now?
  const to = turnTo(m.a, near);
  if (to > 0 && to < 1.2) {
    if (!m.passed && m.here > .9 && k > .7) {
      m.passed = true;
      if (sea.passes >= 2) { if (sea.gap < MANTA.near) sea.missed++; }
      // It counts when it came as near as it should; if he sent the ring back the next one tries again.
      else if (sea.gap < MANTA.gaps[sea.passes] + 1.2) sea.passes++;
    }
  } else if (to < 0) m.passed = false;
  if (over && d < OVERHEAD) sea.overhead = m;
}
const OVERHEAD = 2.8;
// Now is the time for the picture: one of them is over his head.
export const mantaOver = sea => sea.stage === "round" ? sea.overhead : null;

// ---- The cleaner wrasses of the rock ----
// Three of them. Each goes up to a manta that passes over the rock, picks at its back for a while, and goes home.
// `spots`: where on the manta, as shares of its half span: across, and toward the nose.
export const CLEANERS = Object.freeze([
  { x: GREAT.x + 1.0, z: GREAT.z + .9, spot: [.17, .06] }, { x: GREAT.x - .9, z: GREAT.z + .4, spot: [-.2, .2] }, { x: GREAT.x + .2, z: GREAT.z - .8, spot: [.05, -.22] },
].map(Object.freeze));
export const newCleaners = () => CLEANERS.map((home, i) => ({ home, i, x: home.x, y: 2.5, z: home.z, heading: i * 2, mode: "home", t: -i * .9, who: null }));
export function stepCleaners(list, sea, half, dt) {
  for (const c of list) {
    c.t += dt;
    if (c.mode === "home" && c.t > .4 && sea.stage === "round") {
      const who = sea.mantas.find(m => m.state === "clean" && Math.hypot(m.x - c.x, m.z - c.z) < 4);
      if (who) Object.assign(c, { mode: "clean", t: 0, who });
    } else if (c.mode === "clean" && (c.who.mode === "ring" && c.t > 5 + .7 * c.i || Math.hypot(c.who.x - c.home.x, c.who.z - c.home.z) > 5.4)) Object.assign(c, { mode: "home", t: 0, who: null });
    let x = c.home.x + .3 * Math.sin(c.t * .9 + c.i), y = 2.45 + .12 * Math.sin(c.t * 1.3), z = c.home.z + .25 * Math.cos(c.t * .7 + c.i), speed = 2.1;
    if (c.who) {
      const m = c.who, [across, along] = c.home.spot, a = (across + .05 * Math.sin(c.t * 1.1)) * half, b = (along + .07 * Math.sin(c.t * .8 + c.i)) * half, sin = Math.sin(m.heading), cos = Math.cos(m.heading);
      x = m.x + cos * a + sin * b; z = m.z + sin * a - cos * b; y = m.y + .42; speed = 4.6;
    }
    const dx = x - c.x, dy = y - c.y, dz = z - c.z, left = Math.hypot(dx, dy, dz), go = Math.min(left, speed * dt);
    if (left > 1e-4) { c.x += dx / left * go; c.y += dy / left * go; c.z += dz / left * go; }
    c.at = !!c.who && left < .3;
    const want = c.at ? c.who.heading + .9 * Math.sin(c.t * .9 + c.i * 2) : left > .08 ? headTo(dx, dz) : c.heading + .2 * Math.sin(c.t);
    c.heading += turnTo(c.heading, want) * blend(5, dt);
  }
  return list;
}
