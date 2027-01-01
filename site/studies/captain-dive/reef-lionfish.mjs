// The luna lionfish hovers before a rock below the coral wall. The irregular
// approach, warning and stop rhythm is play choreography for collection.
import { LIONFISH_ID, contains, homeOf, storyCollected } from "./reef-species.mjs?v=kid74";
import { bottom, zAt, rocks, swimFoot, plungeAt, cliffPitch } from "./reef-sea.mjs?v=kid74";

export const LION = Object.freeze({
  seen: 6,
  steps: 3,
  near: 3.4,
  rest: .22,      // at rest the fans stand a little open; a full bubble folds them flat
  lean: .5,       // radians the open fish tips its back to the camera, to show the fans
  front: .45,     // open, it turns its face to the shore side within this many radians
  aside: 1.6,     // where it joins a captain who waits: this far to the left or right
  // On the screen the fish keeps clear of the captain's helmet and body. Metres as the screen shows them:
  helmet: .65,    // the helmet's radius (CAPTAIN.radius in reef-motion.mjs)
  girth: .45,     // half the folded fish across
  fan: .5,        // and what the open fans add to it
  margin: .4,     // water left between the two
  body: 2.4,      // from the helmet's middle down to the captain's feet
  ahead: 1.5,     // it starts to step aside while the helmet is still this far below it
  give: 5,        // it yields this many metres a second for each metre of overlap: a soft step, no dart
  yield: 1.6,     // and never faster than this, about a slow captain's own speed
  dart: 2.4,      // startled, with the fans open, it may step aside this fast
  room: 4.2,      // giving way it may leave the leash this far from its place; then it drifts home
  retreat: 1.25,  // stepping away, metres a second: well under half the captain's speed
  flinch: .76,    // a single short step
  patience: .9,   // seconds it looks for clear water beside the captain before it raises its fins all the same
  beside: 1.7,    // with a captain this close and still, it eases off to `apart`, so there is water to cross again
  apart: 2.3,
  leash: 3,       // never farther than this from its place
  drift: .5,      // back to its place, or toward a captain who waits
  wait: 1.2,      // seconds of a still captain before it drifts closer
  hover: 1.02,    // height of the body above the bed
  turn: 1.9,      // radians a second
  bare: 3.6,      // no coral grows this near its place: open ground as far as the leash, past the coral's own width
});
// Bare ground below the wall, four metres and more out from the foot of the cliff:
// the first before the dark boulder at 109 m, the second on the open bed past the
// coral. No coral grows within `bare` of either (reef-world.mjs). Clear of the buoys,
// the ray's sand (121 m), the shark's boulder and the coral of chapter three (x 8).
// From the deep buoy both lie to the right of the ray, so the way there leaves its sand.
// A heading of 0 faces the shore, where the camera stands.
export const lionfishResidents = [
  { s: LIONFISH_ID, x: -18.2, z: zAt(106), heading: -.62, sway: 0 },
  { s: LIONFISH_ID, x: -20.3, z: zAt(111.2), heading: .62, sway: 1.9 },
];

const habitat = homeOf(LIONFISH_ID);
const TICK = 1 / 120;
const BODY = .78; // room the body and its open fans need beside a rock
const clamp01 = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// The foot of the wall is where the deep water begins: the fish keeps below it,
// in the same water as a captain who has come down.
export function lionfishClear(x, z) {
  if (!contains(habitat, x, z) || z > swimFoot(x) - .9) return false;
  return !rocks.some(([rx, rz, w, r]) => ((x - rx) / (w + BODY)) ** 2 + ((z - rz) / (r + BODY)) ** 2 < 1);
}

const height = (x, z, clock, sway) => bottom(x, z) + LION.hover + .07 * Math.sin(clock * .9 + sway);

export function newLionfish(entry, random = Math.random) {
  const { x, z, heading, sway = 0 } = entry;
  return {
    entry, clock: 0, remainder: 0,
    position: { x, z, y: height(x, z, 0, sway), heading },
    alarm: 0, startled: false, startles: 0, hurried: 0, bold: false, idle: 0, rush: 0, ease: null, flinch: null,
    phase: "rest", elapsed: 0, laps: 0, duration: 0, random,
    previous: null, advance: 0, progress: 0, fill: 0, still: 0, side: 0, rise: 0, turn: 0, moving: 0, caught: false,
  };
}

// Today's Sea also renders its photo actor with this pose.
export function lionfishSpread(state) {
  const calm = LION.rest * (1 - ease(state.fill));
  return calm + (1 - calm) * ease(state.alarm);
}
// Only the collection encounter separates the crest from the fans. The
// photo actor and tank keep the shared opening they have always supplied.
export function lionfishReadingPose(state) {
  if (!state.phase) {
    const opened = lionfishSpread(state);
    return { fans: opened, dorsal: opened };
  }
  const t = state.elapsed, folded = .04 * (1 - state.fill);
  if (state.phase === "warning") {
    const fans = folded + .41 * ease((t - .1) / .38);
    return { fans: fans + .022 * ease(t / .28) * Math.sin(t * 34), dorsal: .92 * ease(t / .27) };
  }
  if (state.phase === "open") {
    const opening = ease(t / .25);
    return { fans: .45 + .55 * opening, dorsal: .92 + .08 * opening };
  }
  if (state.phase === "fold" || state.phase === "yield") {
    const closure = ease(state.alarm);
    return { fans: folded + (state.phase === "yield" ? .45 : .96) * closure, dorsal: closure };
  }
  return { fans: folded, dorsal: folded };
}
// Radians the back tips toward the shore-side camera while the fans are open.
export const lionfishLean = state => LION.lean * ease(state.alarm);
export const lionfishDistance = (state, captain) =>
  captain ? Math.hypot(captain.x - state.position.x, captain.z - state.position.z) : Infinity;

function phase(state, name, duration) {
  state.phase = name;
  state.elapsed = 0;
  state.duration = duration;
}

function flinch(state, captain, d) {
  if (state.startled) return;
  state.startled = true;
  state.startles++;
  const p = state.position;
  const side = state.side || (p.x > captain.x + .15 ? 1 : -1);
  const dx = (p.x - captain.x) / (d || 1) + side * .8;
  const dz = (p.z - captain.z) / (d || 1) * .7;
  const n = Math.hypot(dx, dz) || 1;
  state.flinch = { x: p.x + dx / n * LION.flinch, z: p.z + dz / n * LION.flinch };
}

function finRhythm(state, captain, collecting, d, dt) {
  const { position: p } = state;
  const pace = captain?.pace ?? 0;
  const last = state.previous;
  state.previous = captain ? { x: captain.x, z: captain.z } : null;
  if (state.progress < LION.steps && (!collecting || d >= LION.seen)) {
    phase(state, "rest", 0);
    state.advance = 0;
    state.startled = false;
    state.flinch = null;
    state.side = 0;
    state.bold = false;
    state.alarm = Math.max(0, state.alarm - dt * 1.5);
    return;
  }
  // Swimming into the warning is a hurried try just as much as swimming on under the open fins.
  const help = Math.min(6, Math.floor((state.startles + state.hurried) / 2));
  // After several startles a short push under the open fins is forgiven. Swimming on all the way never is.
  const forgiven = help >= 2 ? .14 * help : 0;
  const warning = () => (state.laps === 0 ? 1.4 : .98) + state.random() * .25 + .18 * Math.min(4, help);
  // The signal never waits for good: a captain who stays close, or keeps coming, still sees all of it.
  if ((state.phase === "approach" || state.phase === "yield") && state.elapsed > state.duration + LION.patience) state.bold = true;
  const plain = state.bold || help >= 2 || !captain?.room;
  const readable = plain || captain.room.clear(p, 1.03, 18);
  const stayingClear = plain || captain.room.clear(p, 1.02, 9);
  if (state.phase === "rest") phase(state, "approach", 2.55 + state.random() * .8);
  state.elapsed += dt;
  const t = clamp01(state.elapsed / state.duration);
  if (!stayingClear && (state.phase === "warning" || state.phase === "open")) {
    // Fold before the captain passes across the fins. A rush during the
    // open signal still counts as one startle.
    if (state.phase === "open" && pace > .12) flinch(state, captain, d);
    else if (state.phase === "warning") state.hurried++;
    phase(state, "yield", .36);
  }
  if (state.phase === "approach") {
    if (last && pace > .12) {
      const gain = Math.hypot(last.x - p.x, last.z - p.z) - d;
      // A swimming step toward the fish counts. Very close in, a small sideways
      // step also counts while the fish is making space beside the helmet.
      const step = Math.hypot(last.x - captain.x, last.z - captain.z);
      const give = d < LION.beside ? step : d < 2.8 && gain >= -.01 ? step * .52 : 0;
      if (step < .22) state.advance += Math.max(0, gain, give);
    }
    if (t === 1 && readable) phase(state, "warning", warning());
  } else if (state.phase === "yield") {
    state.alarm = Math.max(0, state.alarm - dt * 5);
    if (state.elapsed >= state.duration && readable) {
      if (state.startled) {
        state.laps++;
        state.idle++;
        state.bold = false;
        state.advance = 0;
        state.startled = false;
        state.flinch = null;
        phase(state, "rest", 0);
      } else phase(state, "warning", warning());
    }
  } else if (state.phase === "warning") {
    // Flare quickly enough to read the silhouette, then pause halfway open.
    state.alarm = (state.laps === 0 ? .8 : .69) * ease(t / .54);
    if (t === 1) phase(state, "open", 1.42 + state.random() * .53 - .13 * Math.min(4, help));
    state.rush = 0;
  } else if (state.phase === "open") {
    state.alarm = Math.min(1, state.alarm + dt * 4);
    if (pace > .12) state.rush += dt;
    if (state.rush > forgiven) flinch(state, captain, d);
    if (t === 1) {
      const near = LION.near + (LION.steps - 1 - state.progress) * .42 + .12 * Math.min(4, help);
      if (!state.startled && d <= near && state.advance >= .62 - .07 * Math.min(4, help)) {
        state.progress++;
        state.fill = state.progress / LION.steps;
        state.idle = -1;
      }
      phase(state, "fold", state.progress === LION.steps ? 1.05 : .82);
    }
  } else {
    state.alarm = 1 - ease(t);
    state.flinch = null;
    if (t === 1) {
      state.laps++;
      state.idle++;
      state.bold = false;
      state.advance = 0;
      state.startled = false;
      state.caught = state.progress === LION.steps;
      phase(state, "rest", 0);
    }
  }
}

// Too close to come any nearer: with the captain still, the folded fish eases off to clear water, straight
// away if it can, else round the captain. The place is kept until it gets there or the captain swims.
function easeOff(state, captain, d) {
  if (state.phase !== "approach" || captain.pace > .12) return null;
  const { position: p, entry } = state;
  if (state.ease) return Math.hypot(state.ease.x - p.x, state.ease.z - p.z) > .05 ? state.ease : null;
  if (state.still <= .5 || d >= LION.beside) return null;
  const away = Math.atan2(p.z - captain.z, p.x - captain.x);
  for (const turn of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, Math.PI]) {
    const x = captain.x + Math.cos(away + turn) * LION.apart, z = captain.z + Math.sin(away + turn) * LION.apart;
    if (Math.hypot(x - entry.x, z - entry.z) <= LION.leash && lionfishClear(x, z)) return { x, z };
  }
  return null;
}

function tick(state, captain, collecting, dt) {
  const { position: p, entry } = state;
  state.clock += dt;
  const d = lionfishDistance(state, captain);
  const minded = d < LION.seen;
  finRhythm(state, captain, collecting, d, dt);
  state.still = minded && !(captain.pace > .12) && state.phase === "approach" ? state.still + dt : 0;
  state.ease = minded ? easeOff(state, captain, d) : null;

  // Move one step if startled and keep the fins beside the helmet throughout.
  let tx = entry.x, tz = entry.z, speed = LION.drift, face = entry.heading, aside = 0, give = 0;
  if (minded) {
    const ux = (p.x - captain.x) / (d || 1), uz = (p.z - captain.z) / (d || 1);
    const toCaptain = Math.atan2(-ux, -uz);
    // Open, it shows both fans to the shore side; calm, it turns to the captain as the bubble fills.
    face = state.alarm > .5
      ? Math.max(-LION.front, Math.min(LION.front, turnTo(0, toCaptain)))
      : entry.heading + turnTo(entry.heading, toCaptain) * ease(state.fill);
    // Where the fish stands on the screen beside the captain's helmet, in metres across and up.
    // The camera looks out from the shore (+z) and down by `pitch` (reef-world.mjs).
    const helmet = captain.helmet ?? { x: captain.x, y: p.y + 3.3, z: captain.z - .5 };
    const pitch = cliffPitch(plungeAt(captain.x, captain.z));
    const sx = p.x - helmet.x, sy = (helmet.z - p.z) * Math.sin(pitch) + (p.y - helmet.y) * Math.cos(pitch);
    const girth = LION.girth + LION.fan * lionfishSpread(state);
    // The side it is on already, and the left (-x) when it is straight ahead, for the chart stands
    // on the right. It never crosses behind the captain to the other side.
    // Keep the chosen side through the approach and the signal. Switching
    // under an advancing helmet would drag the fins right through it.
    if (captain.room) {
      const sameSide = sx > .15 ? 1 : -1;
      const next = p.x + state.side * .62;
      const roomLeft = Math.hypot(next - entry.x, p.z - entry.z) <= LION.room && lionfishClear(next, p.z);
      const folded = state.phase === "approach" || state.phase === "yield";
      if (!state.side || folded && sameSide !== state.side && (Math.abs(sx) > 1 || !roomLeft))
        state.side = sameSide;
    }
    const side = state.side || (sx > .15 ? 1 : -1);
    // How far the fish reaches under the helmet or the body below it.
    const helmetOverlap = sy < LION.helmet + girth + LION.ahead && sy > -LION.body
      ? LION.helmet + girth + LION.margin - Math.abs(sx) : 0;
    // Swimming stretches the body behind the helmet. Keep the warning fin
    // outside that silhouette too, even when the stick is turning across it.
    const torsoX = p.x - captain.x;
    const torsoY = (captain.z - p.z) * Math.sin(pitch) + (p.y - helmet.y + .75) * Math.cos(pitch);
    const torsoOverlap = captain.pace > .12 && Math.abs(torsoY) < girth + 1.25
      ? .6 + girth + LION.margin - side * torsoX : 0;
    const projectedRoom = captain.room?.sidestep(p, .98, side) ?? 0;
    const overlap = Math.max(helmetOverlap, torsoOverlap, projectedRoom);
    if (state.flinch) {
      ({ x: tx, z: tz } = state.flinch);
      speed = LION.retreat * ease(state.alarm * 1.6);
    } else if (state.still > LION.wait && d > LION.near * .8) {
      // A captain who waits is joined: the fish drifts to that place beside, as far as its leash lets it.
      const hx = captain.x + side * LION.aside - entry.x;
      const hz = captain.z + Math.max(-1.2, Math.min(1.2, p.z - captain.z)) - entry.z, h = Math.hypot(hx, hz) || 1;
      const far = Math.min(LION.leash, h);
      tx = entry.x + hx / h * far;
      tz = entry.z + hz / h * far;
    } else if (state.ease) {
      ({ x: tx, z: tz } = state.ease);
      speed = LION.retreat;
    } else if (d < LION.near) {
      // It stays where it is while the captain acts.
      tx = p.x;
      tz = p.z;
    }
    if (state.ease) state.side = 0; // it may come out on the captain's other side
    else if (overlap > 0) {
      // It gives way sideways, only as far and as fast as the overlap asks.
      aside = side * overlap;
      const cap = projectedRoom > .4 ? 3.6 : state.startled && state.phase === "open" ? LION.dart : LION.yield;
      give = Math.min(cap, overlap * LION.give);
    }
  }
  const gx = tx - p.x, gz = tz - p.z, gap = Math.hypot(gx, gz);
  let moved = 0;
  if (gap > 1e-4 && speed > 0) {
    const step = Math.min(gap, speed * dt);
    for (const [sx, sz] of [[gx, gz], [gx, 0], [0, gz]]) {
      const length = Math.hypot(sx, sz);
      if (length < 1e-6) continue;
      const nx = p.x + sx / length * step * (length / gap), nz = p.z + sz / length * step * (length / gap);
      // Never past the leash, unless the step brings it back toward its place.
      const out = Math.hypot(nx - entry.x, nz - entry.z);
      if ((out > LION.leash + 1e-6 && out > Math.hypot(p.x - entry.x, p.z - entry.z)) || !lionfishClear(nx, nz)) continue;
      moved = Math.hypot(nx - p.x, nz - p.z) / dt;
      p.x = nx;
      p.z = nz;
      break;
    }
  }
  if (give > 0) {
    // The step aside, on top of whatever else it does. Stopped by a rock or the end of its room, it
    // backs away from the shore instead.
    const step = Math.min(Math.abs(aside), give * dt), was = Math.hypot(p.x - entry.x, p.z - entry.z);
    const down = captain.room?.belowHead(p) ? 1 : -1;
    const inward = Math.sign(entry.x - p.x);
    const along = [[0, step * down], [0, -step * down]];
    if (captain.room) along.push([inward * step * .24, step * down * .95], [inward * step * .24, -step * down * .95]);
    for (const [sx, sz] of [[Math.sign(aside) * step, 0], [Math.sign(aside) * step * .7, -step * .7], ...along]) {
      const nx = p.x + sx, nz = p.z + sz, out = Math.hypot(nx - entry.x, nz - entry.z);
      if ((out > LION.room + 1e-6 && out > was) || !lionfishClear(nx, nz)) continue;
      p.x = nx;
      p.z = nz;
      moved = Math.max(moved, step / dt);
      break;
    }
  }
  state.moving += (Math.min(1, moved / LION.yield) - state.moving) * Math.min(1, dt * 5);
  const swing = turnTo(p.heading, face), rate = Math.sign(swing) * Math.min(Math.abs(swing), LION.turn * dt);
  p.heading += rate;
  state.turn += (Math.max(-1, Math.min(1, swing * 1.4)) - state.turn) * Math.min(1, dt * 6);
  const base = height(p.x, p.z, state.clock, entry.sway ?? 0);
  let rise = state.phase === "warning" || state.phase === "open" ? state.rise : 0;
  if (captain?.room && (state.phase === "yield" || state.phase === "approach" && state.elapsed > state.duration)) {
    // A rock can stop the sideways step. Find enough room above or below
    // the helmet while the fins are folded, then keep that height in the cue.
    rise = [-.47, .55, 1.1, 1.65, 2.2, 2.75].find(dy => captain.room.clear({ ...p, y: base + dy }, 1.04, 23)) ?? state.rise;
  }
  state.rise += Math.sign(rise - state.rise) * Math.min(Math.abs(rise - state.rise), .96 * dt);
  p.y = base + state.rise;

}

// `captain`: { x, z, pace, helmet: { x, y, z } } in the same water, or null; `helmet` is the middle
// of the helmet in the world. `open`: this trip can take the fish.
// Stepped in fixed ticks, so thirty and sixty frames a second give the same fish.
export function stepLionfish(state, captain, dt, open = true) {
  state.remainder += dt;
  let ticks = Math.min(30, Math.floor(state.remainder / TICK + 1e-9));
  state.remainder -= ticks * TICK;
  if (state.remainder > TICK) state.remainder = 0;
  while (ticks-- > 0 && !state.caught) tick(state, captain, open, TICK);
  return state;
}

// A captain who had every species before the lionfish came hears it from grandpa
// once, on the first dive after the game opens. Nothing is saved for it: it stops
// once the fish is home.
export const newArrival = record =>
  storyCollected(record?.counts) && !(record.counts[LIONFISH_ID] > 0) ? LIONFISH_ID : null;
export const arrivalLine = "산호 벽에 새 물고기가 왔단다. 쏠배감펭이란다.";
