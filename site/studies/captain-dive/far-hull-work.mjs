// The four kinds of handwork under grandpa's big boat, as rules only: no page, no drawing.
// Once the captain has hold of a job, the finger does it. Each kind asks for a different
// movement of the hand: the net is pulled and let go, barnacles are rubbed off, the anchor is
// pulled as the swell lifts the boat. Buoy takes over at the propeller.
// Lengths are lengths of the sea as the screen shows them; a finger's movement is given as
// (right, down) on the screen. Nothing is ever undone, nothing fails, and nothing ends by itself.

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
// The finger's pull as a line from where the pull began. It stops at `reach` along `way` and
// slides there, so that the hand never has to come back further than it went out.
function draw(o, hand, way, reach, any, spring, dt) {
  if (!hand.down) {
    const k = Math.exp(-spring * dt);
    o.x *= k;
    o.y *= k;
  } else {
    o.x += hand.dx;
    o.y += hand.dy;
    if (any) {
      const far = Math.hypot(o.x, o.y);
      if (far > reach) { o.x *= reach / far; o.y *= reach / far; }
    } else {
      const along = clamp(o.x * way[0] + o.y * way[1], 0, reach);
      let ax = o.x - (o.x * way[0] + o.y * way[1]) * way[0], ay = o.y - (o.x * way[0] + o.y * way[1]) * way[1];
      const aside = Math.hypot(ax, ay), most = .45 * reach;
      if (aside > most) { ax *= most / aside; ay *= most / aside; }
      o.x = along * way[0] + ax;
      o.y = along * way[1] + ay;
    }
  }
  return clamp((any ? Math.hypot(o.x, o.y) : o.x * way[0] + o.y * way[1]) / reach, 0, 1);
}

// ---- The net: pull it tight, let it go slack, pull again, and a knot gives. Three knots. ----
export const TUG = Object.freeze({
  reach: 1.7, slack: .4, notches: 2, spring: 14,
  // Which way each knot of the record is pulled loose. The record keeps a knot only when the
  // later ones are done, so the last comes first: away from the left knot, then the right, then down.
  ways: Object.freeze([Object.freeze([0, 1]), Object.freeze([-.6, .8]), Object.freeze([.6, .8])]),
  // After so many seconds without a knot giving, a shorter pull will do, and then any way at all.
  ease: Object.freeze([Object.freeze({ after: 9, reach: .72 }), Object.freeze({ after: 18, reach: .5, any: true })]),
});
const eased = (list, quiet) => list.reduce((best, level) => quiet >= level.after ? level : best, { reach: 1 });
function takeKnot(tug) {
  let knot = tug.knots.length - 1;
  while (knot >= 0 && tug.knots[knot] === 1) knot--;
  tug.knot = knot;
  tug.done = knot < 0;
  // A knot left part done by the old way of working is half loose, or not yet.
  tug.notch = knot >= 0 && tug.knots[knot] >= 1 / TUG.notches ? 1 : 0;
}
export function newTug(knots) {
  const tug = { knots, knot: -1, notch: 0, pull: 0, o: { x: 0, y: 0 }, armed: true, taut: false, quiet: 0, done: false };
  takeKnot(tug);
  return tug;
}
export function tugStep(tug, hand, dt) {
  const events = [];
  if (tug.done) return events;
  const level = eased(TUG.ease, tug.quiet);
  tug.quiet += dt;
  tug.pull = draw(tug.o, hand, TUG.ways[tug.knot], TUG.reach * level.reach, !!level.any, TUG.spring, dt);
  tug.any = !!level.any;
  if (tug.pull <= TUG.slack) tug.armed = true;
  const taut = tug.pull >= 1 - 1e-9;
  if (taut && tug.armed && hand.down && (hand.dx || hand.dy)) {
    tug.armed = false;
    tug.quiet = 0;
    tug.notch++;
    if (tug.notch < TUG.notches) {
      tug.knots[tug.knot] = tug.notch / TUG.notches;
      events.push({ type: "notch", knot: tug.knot });
    } else {
      const knot = tug.knot;
      tug.knots[knot] = 1;
      // The knot is off and the net falls slack by itself: the next pull starts where the hand is.
      tug.o.x = tug.o.y = tug.pull = 0;
      tug.armed = true;
      takeKnot(tug);
      events.push({ type: tug.done ? "free" : "pop", knot });
    }
  }
  tug.taut = tug.pull >= 1 - 1e-9;
  return events;
}

// ---- Barnacles: rub, and the ones the hand passes over come off one after another. ----
export const SCRUB = Object.freeze({
  reach: .62, need: 1.5, most: 1.2,
  // The last few are easy to reach, and the hand reaches further the longer nothing comes off.
  last: 3, wide: 1.5, ease: Object.freeze({ after: 7, rate: .09, most: .9 }),
});
// `rows` are the rows of the record that this bed stands for: a shell for each box.
export function newScrub(rows) {
  const grip = rows.flatMap(row => row.map(v => 1 - clamp(v, 0, 1)));
  return { rows, grip, quiet: 0, left: grip.filter(v => v > 0).length, done: grip.every(v => v <= 0) };
}
export const scrubReach = scrub => SCRUB.reach * (scrub.left <= SCRUB.last ? SCRUB.wide : 1) +
  clamp((scrub.quiet - SCRUB.ease.after) * SCRUB.ease.rate, 0, SCRUB.ease.most);
// `hand` is where the hand is and how far it moved in this frame; `shells` are where the shells
// show, in the same lengths.
export function scrubStep(scrub, hand, shells, dt) {
  const events = [];
  if (scrub.done) return events;
  scrub.quiet += dt;
  const moved = hand.down ? Math.min(hand.moved, SCRUB.most) : 0;
  if (!(moved > 0)) return events;
  const reach = scrubReach(scrub), width = scrub.rows[0].length;
  for (let i = 0; i < scrub.grip.length; i++) {
    if (scrub.grip[i] <= 0) continue;
    const away = Math.hypot(shells[i].x - hand.x, shells[i].y - hand.y);
    if (away > reach) continue;
    // Right under the hand it comes off soonest: they go one after another, not all at once.
    scrub.grip[i] -= moved * (.35 + .65 * (1 - away / reach)) / SCRUB.need;
    const off = scrub.grip[i] <= 0;
    if (off) scrub.grip[i] = 0;
    scrub.rows[Math.floor(i / width)][i % width] = off ? 1 : Math.round((1 - scrub.grip[i]) * 100) / 100;
    if (off) {
      scrub.quiet = 0;
      scrub.left--;
      events.push({ type: "off", shell: i });
    }
  }
  if (scrub.left === 0) {
    scrub.done = true;
    events.push({ type: "clean" });
  }
  return events;
}

// ---- The anchor: the boat rises and falls on the swell. Pulled as it rises, the anchor gives. ----
export const HAUL = Object.freeze({
  period: 3.4, pulls: 3, reach: 1.5, slack: .4, spring: 14, grace: .35,
  // The swell lifts the boat fastest a quarter of the way through. The right time is this far
  // either side of that, as a share of the swell, and wider after every two pulls at the wrong time.
  mid: .25, open: Object.freeze([.17, .27, .38, .5]),
});
const turn = v => v - Math.floor(v);
// How high the swell holds the boat: -1 at its lowest, 1 at its highest.
export const swell = clock => -Math.cos(2 * Math.PI * clock / HAUL.period);
export const haulOpen = misses => HAUL.open[Math.min(HAUL.open.length - 1, Math.floor(misses / 2))];
// How far from the middle of the right time the swell is, as a share of it: 0 in the middle, .5 opposite.
const offMid = clock => Math.abs(turn(clock / HAUL.period - HAUL.mid + .5) - .5);
export const lifting = haul => offMid(haul.clock) <= haulOpen(haul.misses);
// `work` is the ship's record; `way` is the way the line is pulled, on the screen.
export function newHaul(work, way = [0, 1]) {
  const hits = work.anchor === 1 ? HAUL.pulls : clamp(Math.floor(work.anchor * HAUL.pulls + 1e-6), 0, HAUL.pulls - 1);
  return { work, way, hits, misses: 0, clock: 0, pull: 0, o: { x: 0, y: 0 }, armed: true, taut: false, early: null,
    missed: -9, hit: -9, done: hits >= HAUL.pulls };
}
export function haulStep(haul, hand, dt) {
  const events = [];
  if (haul.done) return events;
  haul.clock += dt;
  haul.pull = draw(haul.o, hand, haul.way, HAUL.reach, false, HAUL.spring, dt);
  haul.taut = haul.pull >= 1 - 1e-9;
  if (haul.pull <= HAUL.slack) { haul.armed = true; haul.early = null; }
  const open = lifting(haul);
  let pulled = false, wrong = false;
  if (haul.taut && haul.armed) {
    haul.armed = false;
    if (open || hand.assisted) pulled = true;
    // A pull a moment too soon is held until the boat begins to rise.
    else if (turn((HAUL.mid - haulOpen(haul.misses)) - haul.clock / HAUL.period) * HAUL.period <= HAUL.grace) haul.early = haul.clock;
    else wrong = true;
  } else if (haul.early !== null) {
    if (haul.pull < .85) haul.early = null;
    else if (open) pulled = true;
    else if (haul.clock - haul.early > HAUL.grace + .1) wrong = true;
    if (pulled || wrong) haul.early = null;
  }
  if (pulled) {
    haul.hits++;
    haul.hit = haul.clock;
    haul.work.anchor = haul.hits >= HAUL.pulls ? 1 : haul.hits / HAUL.pulls;
    haul.done = haul.hits >= HAUL.pulls;
    events.push({ type: haul.done ? "out" : "hit", hits: haul.hits });
  } else if (wrong) {
    haul.misses++;
    haul.missed = haul.clock;
    events.push({ type: "miss", misses: haul.misses });
  }
  return events;
}

// ---- A finger that shows the movement, before any words: where it is at time `t`. ----
// Lengths from the place of the work on the screen (right, down); `press` is how hard it presses, 0 to 1.
const ease = u => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };
export const HINT = Object.freeze({ times: 2, again: 6, tug: 1.9, scrub: 2.2 });
export function hintAt(kind, t, { way = [0, 1], clock = 0, misses = 0 } = {}) {
  if (kind === "tug") {
    const u = t % HINT.tug / HINT.tug, out = ease((u - .12) / .36) - ease((u - .62) / .22);
    return { x: way[0] * TUG.reach * out, y: way[1] * TUG.reach * out, press: ease(u / .1) * (1 - ease((u - .9) / .1)) };
  }
  if (kind === "scrub") {
    const u = t % HINT.scrub / HINT.scrub * 2 * Math.PI;
    return { x: 1.25 * Math.sin(u * 2), y: .55 * Math.sin(u), press: 1 };
  }
  if (kind === "haul") {
    // It pulls as the boat begins to rise and lets go as it comes down, in time with the swell.
    const open = haulOpen(misses), u = turn(clock / HAUL.period - HAUL.mid + open + .06);
    const out = ease(u / .12) - ease((u - .4) / .16);
    return { x: way[0] * HAUL.reach * out, y: way[1] * HAUL.reach * out, press: ease((u + .04) / .06) * (1 - ease((u - .56) / .08)) };
  }
  return { x: 0, y: 0, press: 0 };
}

// Small sounds, played with the page's own two voices: [voice, ...values].
export const SOUNDS = Object.freeze({
  grab: [["tone", 300, 360, .07, .05]],
  // The line draws straight as the boat begins to rise.
  rise: [["tone", 196, 294, .3, .045]],
  taut: [["tone", 260, 330, .09, .06]],
  notch: [["noise", .05, .07, 1800], ["tone", 430, 560, .09, .09]],
  pop: [["noise", .07, .1, 2400], ["tone", 520, 940, .12, .12]],
  free: [["noise", .2, .1, 1100], ["tone", 520, 780, .14, .1], ["tone", 780, 1040, .16, .1, .1]],
  off: [["noise", .06, .1, 2600], ["tone", 760, 430, .07, .05]],
  wrong: [["tone", 230, 200, .16, .07]],
  clunk: [["noise", .14, .2, 520], ["tone", 150, 92, .2, .16]],
  out: [["noise", .3, .2, 700], ["tone", 180, 420, .3, .14], ["tone", 420, 640, .2, .1, .22]],
  signal: [["tone", 570, 740, .13, .10], ["tone", 750, 980, .16, .08, .15]],
  run: [["noise", .55, .15, 900], ["tone", 125, 390, .53, .13]],
  wake: [["noise", .43, .16, 1160], ["tone", 390, 680, .37, .10]],
});
