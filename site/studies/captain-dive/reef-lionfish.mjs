// The luna lionfish hovers before a rock below the coral wall and is never chased.
// A captain who comes fast makes it open its fans and back away a little; a slow
// one leaves the fins at rest, and a short stay beside it fills the bubble while
// the fins fold all the way and the fish turns to the captain.
// Everything here is plain numbers: the dive and the tests step the same rules.
import { LIONFISH_ID, contains, homeOf, storyCollected } from "./reef-species.mjs?v=kid48";
import { bottom, zAt, rocks, swimFoot, plungeAt, cliffPitch } from "./reef-sea.mjs?v=kid48";

// `pace` is the share of full thrust the stick asks for: 0 at rest, .4 where the
// swim begins (22 px) and 1 at the rim (48 px).
export const LION = Object.freeze({
  seen: 6,        // inside this the fish minds how fast the captain swims
  near: 2.8,      // inside this, with calm fins, the bubble fills
  slow: .74,      // pace it takes calmly at first: the stick up to 37 px of 48
  any: 1.05,      // pace it takes once it has grown used to the captain
  patience: 30,   // seconds of startle that bring it from `slow` to `any`
  bump: 3,        // seconds of patience a new startle is worth
  hold: 1.5,      // seconds the fans stay open after the captain slows down
  open: .25,      // seconds to snap the fans open
  fold: 1.3,      // seconds to fold them again
  rest: .22,      // how far the fans stand open at rest; a full bubble folds them flat
  lean: .5,       // radians the open fish tips its back to the camera, to show the fans
  front: .45,     // open, it turns its face to the shore side within this many radians
  dwell: 1.2,     // seconds beside it to collect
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
  drain: 2.4,     // seconds for a full bubble to empty when the captain leaves
  startleDrain: .7,
  retreat: 1.25,  // stepping away, metres a second: well under half the captain's speed
  flinch: 1.5,    // how far from its place a startle takes it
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

export function newLionfish(entry) {
  const { x, z, heading, sway = 0 } = entry;
  return {
    entry, clock: 0, remainder: 0,
    position: { x, z, y: height(x, z, 0, sway), heading },
    alarm: 0, startled: false, hold: 0, patience: 0, startles: 0,
    fill: 0, still: 0, turn: 0, moving: 0, caught: false,
  };
}

// How fast it lets the captain come, after `patience` seconds of having been startled.
export const lionfishCalmPace = patience => LION.slow + (LION.any - LION.slow) * ease(patience / LION.patience);
// 0 folded, 1 fully open. At rest the fans stand a little open; they fold flat as the bubble fills.
export function lionfishSpread(state) {
  const calm = LION.rest * (1 - ease(state.fill));
  return calm + (1 - calm) * ease(state.alarm);
}
// Radians the back tips toward the shore-side camera while the fans are open.
export const lionfishLean = state => LION.lean * ease(state.alarm);
// Pixels of the stick's travel inside which this fish stays calm (the stick: reef-aim.mjs).
export function lionfishCalmStick(patience, range = 48, swim = 22) {
  const pace = lionfishCalmPace(patience);
  return pace >= 1 ? range : swim + (pace - .4) / .6 * (range - swim);
}
export const lionfishDistance = (state, captain) =>
  captain ? Math.hypot(captain.x - state.position.x, captain.z - state.position.z) : Infinity;

function tick(state, captain, open, dt) {
  const { position: p, entry } = state;
  state.clock += dt;
  const d = lionfishDistance(state, captain);
  const minded = d < LION.seen;
  const pace = minded ? captain.pace ?? 0 : 0;
  const fast = minded && pace > lionfishCalmPace(state.patience);
  if (fast) {
    if (!state.startled) {
      state.startled = true;
      state.startles++;
      state.patience += LION.bump;
    }
    state.hold = LION.hold;
  } else if (state.startled) {
    state.hold -= dt;
    if (state.hold <= 0) state.startled = false;
  }
  // Every second with the fans open it grows a little more used to this captain.
  if (state.startled) state.patience += dt;
  state.alarm = clamp01(state.alarm + (state.startled ? dt / LION.open : -dt / LION.fold));
  state.still = minded && pace === 0 && !state.startled ? state.still + dt : 0;

  // Where it would like to be: backing off from a fast captain, drifting to one
  // who waits, else home. Always inside the leash and clear of the rocks.
  let tx = entry.x, tz = entry.z, speed = LION.drift, face = entry.heading, aside = 0, give = 0;
  if (minded) {
    const ux = (p.x - captain.x) / (d || 1), uz = (p.z - captain.z) / (d || 1);
    const toCaptain = Math.atan2(-ux, -uz);
    // Open, it shows both fans to the shore side; calm, it turns to the captain as the bubble fills.
    face = state.startled || state.alarm > .5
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
    const side = sx > .15 ? 1 : -1;
    // How far the fish reaches under the helmet or the body below it.
    const overlap = sy < LION.helmet + girth + LION.ahead && sy > -LION.body ? LION.helmet + girth + LION.margin - Math.abs(sx) : 0;
    if (state.startled) {
      // A short step away from the captain and out to the side, where the open fans show past the helmet.
      const rx = ux + side * .8, rz = uz * .7, r = Math.hypot(rx, rz) || 1;
      tx = entry.x + rx / r * LION.flinch;
      tz = entry.z + rz / r * LION.flinch;
      speed = LION.retreat * ease(state.alarm * 1.6);
    } else if (state.still > LION.wait && d > LION.near * .8) {
      // A captain who waits is joined: the fish drifts to that place beside, as far as its leash lets it.
      const hx = captain.x + side * LION.aside - entry.x;
      const hz = captain.z + Math.max(-1.2, Math.min(1.2, p.z - captain.z)) - entry.z, h = Math.hypot(hx, hz) || 1;
      const far = Math.min(LION.leash, h);
      tx = entry.x + hx / h * far;
      tz = entry.z + hz / h * far;
    } else if (d < LION.near) {
      // Beside a captain who moves gently it stays where it is.
      tx = p.x;
      tz = p.z;
    }
    if (overlap > 0) {
      // It gives way sideways, only as far and as fast as the overlap asks; the bubble goes on filling.
      aside = side * overlap;
      give = Math.min(state.startled ? LION.dart : LION.yield, overlap * LION.give);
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
    for (const [sx, sz] of [[Math.sign(aside) * step, 0], [0, -step]]) {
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
  p.y = height(p.x, p.z, state.clock, entry.sway ?? 0);

  const filling = open && d < LION.near && !state.startled && state.alarm < .4;
  state.fill = clamp01(state.fill + (filling ? dt / LION.dwell : -dt / (state.startled ? LION.startleDrain : LION.drain)));
  if (state.fill >= 1) state.caught = true;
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

export const lionWords = {
  fast: "천천히 다가가요",
  calm: "곁에 가만히 있어요",
  label: "살금살금",
};
