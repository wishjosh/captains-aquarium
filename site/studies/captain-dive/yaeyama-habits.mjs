// How the animals of the weir behave, and how a careful hand comes near them. Rules only: no page, no drawing.
// `captain` is { x, z, speed }: where he is and how fast he goes over the ground, in metres a second.
// Nothing here has a time limit and nothing is ever lost: an animal that was startled only makes the wait longer,
// and after two startles it makes it shorter again.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const headTo = (dx, dz) => Math.atan2(dx, -dz); // 0 is north, like the captain's
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const step = (from, to, most) => from + clamp(to - from, -most, most);

// ---- Wrapping in the bubble: a ring that fills while he is beside the animal ----
export const RING = Object.freeze({ seconds: 1.25, grace: .25, drain: .5 });
export const newRing = () => ({ fill: 0, off: 0 });
// True once, when the ring is full.
export function stepRing(ring, inside, dt, seconds = RING.seconds) {
  if (inside) { ring.fill += dt; ring.off = 0; }
  else { ring.off += dt; if (ring.off > RING.grace) ring.fill = Math.max(0, ring.fill - RING.drain * dt); }
  if (ring.fill < seconds) return false;
  ring.fill = seconds;
  return true;
}

// ---- A fish let go after measuring: a span further off than where it was taken, so that he does not brush it with his feet as he turns about ----
// The nearest place to its own that is so far from him and still in its water (`holds`), or as far as that water goes.
export const LOOSE = 1.4;
function letLoose(fish, captain, holds) {
  const d = apart(fish, captain), from = d > .01 ? Math.atan2(fish.z - captain.z, fish.x - captain.x) : 0;
  for (let far = LOOSE; far > d; far -= .05) for (let k = 0; k < 64; k++) {
    const a = from + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .1, x = captain.x + Math.cos(a) * far, z = captain.z + Math.sin(a) * far;
    if (holds(x, z)) return Object.assign(fish, { x, z });
  }
  return fish;
}

// ---- The goatfish: digs with its head down, then lifts it and looks round ----
// While it digs it sees only the sand before it. A captain who moves while it looks sends it a little way off.
export const GOAT = Object.freeze({
  dig: 2.3, digLong: 4.2, lift: .4, look: 1.7, see: 3.8, moving: .75, near: 1.3, calm: 1.15,
  away: 1.9, flee: 3.6, settle: .5, creep: .2, hop: .8,
});
export function newGoat(home) {
  return { home, x: home.x - .4, z: home.z + .1, heading: 1.2, mode: "dig", t: 0, startled: 0, toX: 0, toZ: 0, turn: 1, down: 1 };
}
// Keeps a place inside the deep middle of its pool.
function inPool(home, x, z) {
  const u = (x - home.x) / (home.rx * .52), w = (z - home.z) / (home.rz * .5), far = Math.hypot(u, w);
  return far <= 1 ? { x, z } : { x: home.x + (x - home.x) / far, z: home.z + (z - home.z) / far };
}
// Let go, it digs away from him, and stays clear of him until he walks on.
export const letGoat = (goat, captain) => {
  letLoose(goat, captain, (x, z) => { const kept = inPool(goat.home, x, z); return kept.x === x && kept.z === z; });
  return Object.assign(goat, { loose: true, mode: "dig", t: 0, heading: headTo(goat.x - captain.x, goat.z - captain.z) });
};
export const digTime = goat => goat.startled >= 2 ? GOAT.digLong : GOAT.dig;
export function stepGoat(goat, captain, dt) {
  goat.t += dt;
  const d = apart(goat, captain);
  if (captain.speed > GOAT.moving) goat.loose = false;
  if (goat.mode === "dig") {
    const { x, z } = goat;
    goat.x += Math.sin(goat.heading) * GOAT.creep * dt;
    goat.z -= Math.cos(goat.heading) * GOAT.creep * dt;
    // At the edge of the deep it noses round, back toward the middle.
    const kept = inPool(goat.home, goat.x, goat.z);
    if (kept.x !== goat.x || kept.z !== goat.z) {
      goat.x = kept.x; goat.z = kept.z;
      goat.heading += turnTo(goat.heading, headTo(goat.home.x - goat.x, goat.home.z - goat.z)) * blend(2.5, dt);
    }
    // Just let go, it does not dig its way back to his feet.
    if (goat.loose && apart(goat, captain) < Math.min(d, LOOSE)) {
      Object.assign(goat, { x, z });
      goat.heading += turnTo(goat.heading, headTo(x - captain.x, z - captain.z)) * blend(2.5, dt);
    }
    if (goat.t >= digTime(goat)) { goat.mode = "look"; goat.t = 0; }
  } else if (goat.mode === "look") {
    // The head comes up first; only then does it see.
    if (goat.t > GOAT.lift && d < GOAT.see && captain.speed > GOAT.moving) {
      goat.startled++;
      goat.mode = "away";
      goat.t = 0;
      const k = 1 / Math.max(d, .01);
      let to = inPool(goat.home, goat.x + (goat.x - captain.x) * k * GOAT.away, goat.z + (goat.z - captain.z) * k * GOAT.away);
      // With its back to the edge it slips round him to the other side of the pool.
      if (Math.hypot(to.x - goat.x, to.z - goat.z) < .8) {
        goat.turn = -goat.turn;
        to = inPool(goat.home, 2 * goat.home.x - goat.x, 2 * goat.home.z - goat.z + goat.turn * .6);
      }
      goat.toX = to.x;
      goat.toZ = to.z;
    } else if (goat.t >= GOAT.look) {
      goat.mode = "hop";
      goat.t = 0;
      goat.turn = -goat.turn;
      const a = goat.heading + goat.turn * 1.1, to = inPool(goat.home, goat.x + Math.sin(a) * GOAT.hop, goat.z - Math.cos(a) * GOAT.hop), stays = goat.loose && apart(to, captain) < LOOSE;
      goat.toX = stays ? goat.x : to.x;
      goat.toZ = stays ? goat.z : to.z;
    }
  } else {
    const dx = goat.toX - goat.x, dz = goat.toZ - goat.z, left = Math.hypot(dx, dz), speed = goat.mode === "away" ? GOAT.flee : .9;
    if (left > .06) {
      const go = Math.min(left, speed * dt);
      goat.x += dx / left * go;
      goat.z += dz / left * go;
      goat.heading += turnTo(goat.heading, headTo(dx, dz)) * blend(9, dt);
    }
    if (left <= .06 || goat.t > 2) { goat.t = goat.mode === "away" ? -GOAT.settle : 0; goat.mode = "dig"; }
  }
  goat.down += ((goat.mode === "dig" && goat.t < digTime(goat) - .12 ? 1 : 0) - goat.down) * blend(7, dt);
  return goat;
}
// Beside it and not pushing on: that is when the ring fills.
export const goatNear = (goat, captain) => goat.mode !== "away" && apart(goat, captain) < GOAT.near && captain.speed < GOAT.calm;

// ---- The porcupinefish: blows itself up when someone comes on fast ----
export const PUFF = Object.freeze({ see: 3.1, fast: 2.45, alarm: .28, still: 1.2, settle: 2.0, near: 1.5, drift: .45 });
export const newPuffer = home => ({ home, x: home.x, z: home.z, heading: 1.6, puffed: false, alarm: 0, calm: 0, swell: 0, startled: 0, a: 0 });
export function stepPuffer(puffer, captain, dt) {
  const d = apart(puffer, captain);
  if (!puffer.puffed) {
    puffer.alarm = clamp(puffer.alarm + (d < PUFF.see && captain.speed > PUFF.fast ? dt : -dt), 0, PUFF.alarm);
    if (puffer.alarm >= PUFF.alarm) { puffer.puffed = true; puffer.calm = 0; puffer.startled++; }
    // It idles round its hollow.
    puffer.a += dt * .42;
    const x = puffer.home.x + Math.cos(puffer.a) * puffer.home.r * .42, z = puffer.home.z + Math.sin(puffer.a) * puffer.home.r * .34;
    const go = PUFF.drift * dt, dx = x - puffer.x, dz = z - puffer.z;
    // With him beside it, it stays and looks at him.
    if (d > PUFF.near) { puffer.x = step(puffer.x, x, go); puffer.z = step(puffer.z, z, go); puffer.heading += turnTo(puffer.heading, headTo(dx, dz)) * blend(2, dt); }
    else puffer.heading += turnTo(puffer.heading, headTo(captain.x - puffer.x, captain.z - puffer.z)) * blend(1.6, dt);
  } else {
    puffer.calm = captain.speed < PUFF.still || d > PUFF.see * 1.4 ? puffer.calm + dt : Math.max(0, puffer.calm - 2 * dt);
    if (puffer.calm >= PUFF.settle) { puffer.puffed = false; puffer.alarm = 0; }
  }
  puffer.swell += ((puffer.puffed ? 1 : 0) - puffer.swell) * blend(puffer.puffed ? 11 : 3.2, dt);
  return puffer;
}
export const pufferNear = (puffer, captain) => !puffer.puffed && puffer.swell < .35 && apart(puffer, captain) < PUFF.near && captain.speed < PUFF.fast;

// Its hollow is small and shoals to the sides: `depthAt` says how much water there is.
export const letPuffer = (puffer, captain, depthAt) => letLoose(puffer, captain, (x, z) => Math.hypot(x - puffer.home.x, z - puffer.home.z) <= puffer.home.r && depthAt(x, z) > .55);

// ---- The blue star does nothing at all: stand by it and look ----
export const STAR = Object.freeze({ near: 1.35, calm: .8, seconds: 1.2 });
export const starNear = (star, captain) => apart(star, captain) < STAR.near && captain.speed < STAR.calm;

// ---- The all-blue damselfish: keeps to its heap of rubble, hides from what moves, comes out to what stays ----
export const NOOK = Object.freeze({ see: 3.4, fast: 1.0, hide: 9, wait: 1.15, peep: .95, near: 1.8, calm: .8, bold: .55 });
// `home` is its place in the rubble { x, z }, `out` the way it faces from it.
export const newNook = home => ({ home, x: home.x, z: home.z, heading: home.out, out: .5, calm: 0, hidden: false, startled: 0, t: home.x * 3 });
export function stepNook(fish, captain, dt) {
  fish.t += dt;
  const d = apart(fish.home, captain), moving = d < NOOK.see && captain.speed > NOOK.fast;
  if (moving) { if (!fish.hidden) { fish.hidden = true; fish.startled++; } fish.calm = 0; }
  else fish.calm += dt;
  // After two scares it comes out sooner.
  if (fish.hidden && fish.calm > (fish.startled >= 3 ? NOOK.bold : NOOK.wait)) fish.hidden = false;
  const want = fish.hidden ? 0 : d < NOOK.see ? 1 : .55 + .25 * Math.sin(fish.t * .7);
  fish.out += (want - fish.out) * blend(fish.hidden ? NOOK.hide : 2.6, dt);
  // Out of the rubble it comes toward him, never far from home.
  const way = d < NOOK.see && !fish.hidden ? headTo(captain.x - fish.home.x, captain.z - fish.home.z) : fish.home.out;
  fish.heading += turnTo(fish.heading, fish.hidden ? way + Math.PI : way) * blend(fish.hidden ? 12 : 4, dt);
  const x = fish.home.x + Math.sin(way) * NOOK.peep * fish.out + .1 * Math.sin(fish.t * 1.7);
  const z = fish.home.z - Math.cos(way) * NOOK.peep * fish.out + .08 * Math.cos(fish.t * 1.3);
  fish.x += (x - fish.x) * blend(8, dt);
  fish.z += (z - fish.z) * blend(8, dt);
  return fish;
}
export const nookNear = (fish, captain) => !fish.hidden && fish.out > .6 && apart(fish.home, captain) < NOOK.near && captain.speed < NOOK.calm;
// The yellow-bellied ones go about over the coral and do not mind him: he goes along beside one.
export const SHOAL_NEAR = 1.55;
export const nearestIn = (list, captain, reach = SHOAL_NEAR) => {
  let best = -1, least = reach;
  list.forEach((fish, i) => { const d = apart(fish, captain); if (d < least) { least = d; best = i; } });
  return best;
};

// ---- The green turtle: goes to and fro along one way through the coral ----
// A captain who swims at it is left behind. One who stays off and stops sees it turn and pass before him.
export const LANE = Object.freeze([[-17, -4.4], [-9.8, -5], [-4.6, -7.1], [0, -7.5], [5, -8.5], [10, -7.3], [17, -6]]);
export const TURTLE = Object.freeze({ y: -.86, cruise: 1.55, pass: .95, away: 4.1, push: 4.6, moving: 1.1, shy: 1.5, still: .5,
  near: 4.9, min: 2.35, home: 7.5, end: 16 });
export function laneAt(x) {
  let i = 1;
  while (i < LANE.length - 1 && LANE[i][0] < x) i++;
  const [ax, az] = LANE[i - 1], [bx, bz] = LANE[i], t = clamp((x - ax) / (bx - ax), 0, 1), s = t * t * (3 - 2 * t);
  return az + (bz - az) * s;
}
export const newTurtleLane = (x = -8.5) => ({ s: x, x, z: laneAt(x), way: 1, pace: TURTLE.cruise, shy: 0, still: 0, side: 0, heading: Math.PI / 2, turn: 0, chased: 0 });
export function stepTurtleLane(t, captain, dt) {
  const d = apart(t, captain), moving = captain.speed > TURTLE.moving;
  t.still = moving ? 0 : t.still + dt;
  if (moving && d < TURTLE.push) {
    if (t.shy <= 0) t.chased++;
    t.shy = TURTLE.shy;
    // Away along its own way, whichever end of it that is.
    const away = Math.sign(t.x - captain.x) || t.way;
    if (Math.abs(t.x - captain.x) > .6 || t.pace < .5) t.way = away;
  } else t.shy = Math.max(0, t.shy - dt);
  if (!t.shy && t.still > TURTLE.still) {
    // Going away from someone who has stopped, it comes about and passes before him.
    if (Math.sign(captain.x - t.s) !== t.way && Math.abs(captain.x - t.s) > 3.6) t.way = Math.sign(captain.x - t.s) || t.way;
  } else if (!t.shy && Math.abs(t.s) > TURTLE.home) t.way = -Math.sign(t.s);
  if (Math.abs(t.s) > TURTLE.end) t.s = Math.sign(t.s) * TURTLE.end;
  const passing = !t.shy && d < TURTLE.near;
  const want = t.way * (t.shy > 0 ? TURTLE.away : passing ? TURTLE.pass : TURTLE.cruise);
  t.pace += (want - t.pace) * blend(t.shy > 0 ? 3.6 : 1.8, dt);
  t.s = clamp(t.s + t.pace * dt, -TURTLE.end, TURTLE.end);
  // It gives a captain in its way a wide berth to the north.
  const line = laneAt(t.s), dx = t.s - captain.x, gap = Math.abs(dx) < TURTLE.min ? Math.sqrt(TURTLE.min ** 2 - dx * dx) : 0;
  const berth = gap && captain.z - gap < line ? captain.z - gap - line : 0;
  t.side += (berth - t.side) * blend(2.6, dt);
  const x = t.s, z = line + t.side, mx = x - t.x, mz = z - t.z;
  if (Math.hypot(mx, mz) > 1e-5) {
    const gapTurn = turnTo(t.heading, headTo(mx, mz));
    t.heading += gapTurn * blend(3.2, dt);
    t.turn += (clamp(gapTurn * 1.4, -1, 1) - t.turn) * blend(4, dt);
  }
  t.x = x;
  t.z = z;
  return t;
}
export const turtleNear = (t, captain) => t.shy <= 0 && apart(t, captain) < TURTLE.near && captain.speed < TURTLE.moving;

// ---- The evening shoal: comes in through the gap, round his feet, and over the bowl ----
// While he stands still it closes round him; a step parts it, and it comes together again.
export const SHOAL = Object.freeze({ still: .55, round: 2.6, roundShort: 1.4, over: 3.4, overLong: 5.0, pause: 1.6, speed: 2.3, spread: 1.5, regather: 1.1, lift: .3, tap: .36, sink: .22 });
export const newShoal = (from, level = 0) => ({ mode: "out", x: from.x, z: from.z, heading: 2.6, t: 0, calm: 0, split: 0, misses: 0, turns: 0, a: 0, from, level });
export function stepShoal(shoal, captain, bowl, ready, dt) {
  shoal.t += dt;
  const still = captain.speed < SHOAL.still;
  shoal.calm = still ? shoal.calm + dt : 0;
  if (!still && shoal.mode !== "out" && shoal.mode !== "in") {
    shoal.split = Math.min(1, shoal.split + dt * 5);
    if (shoal.mode === "over" || shoal.t > .2) { shoal.mode = "round"; shoal.t = 0; }
  } else shoal.split = Math.max(0, shoal.split - dt / SHOAL.regather);
  shoal.a += dt * 1.15;
  let toX = shoal.from.x, toZ = shoal.from.z, speed = SHOAL.speed;
  if (shoal.mode === "out") {
    if (ready) { shoal.mode = "in"; shoal.t = 0; }
  } else if (shoal.mode === "in") {
    toX = captain.x; toZ = captain.z;
    if (Math.hypot(shoal.x - captain.x, shoal.z - captain.z) < 1.4) { shoal.mode = "round"; shoal.t = 0; }
  } else if (shoal.mode === "round") {
    toX = captain.x + Math.cos(shoal.a) * .5; toZ = captain.z + Math.sin(shoal.a) * .5;
    if (still && shoal.split < .15 && shoal.t > (shoal.misses >= 2 ? SHOAL.roundShort : SHOAL.round)) { shoal.mode = "over"; shoal.t = 0; shoal.turns++; }
  } else {
    toX = bowl.x; toZ = bowl.z; speed = 3;
    if (shoal.t > (shoal.misses >= 2 ? SHOAL.overLong : SHOAL.over)) { shoal.mode = "round"; shoal.t = shoal.misses >= 2 ? 0 : -SHOAL.pause + 1; }
  }
  const dx = toX - shoal.x, dz = toZ - shoal.z, left = Math.hypot(dx, dz), go = Math.min(left, speed * dt * clamp(left / .5, .12, 1));
  if (left > 1e-4) { shoal.x += dx / left * go; shoal.z += dz / left * go; }
  if (left > .3) shoal.heading += turnTo(shoal.heading, headTo(dx, dz)) * blend(4, dt);
  return shoal;
}
// Over the bowl and together: now is the time.
export const shoalOver = shoal => shoal.mode === "over" && shoal.t > .35 && shoal.split < .3;
// The bowl came up. True if the shoal was over it; otherwise it parts and comes back.
export function liftBowl(shoal) {
  if (shoalOver(shoal)) return true;
  shoal.misses++;
  if (shoal.mode !== "out" && shoal.mode !== "in") { shoal.mode = "round"; shoal.t = 0; shoal.split = 1; }
  return false;
}
// Taking hold of a thing in the water and drawing it: how far it has come, from 0 to 1. Light taps move it too,
// a third of the way each, and it sinks back only slowly.
export const HAUL = Object.freeze({ reach: 74, tap: .36, sink: .2, tapTime: 260, tapSlop: 12 });
export const newHaul = () => ({ pulled: 0, held: false });
export const drag = (haul, pixels) => { haul.pulled = Math.max(haul.pulled, clamp(pixels / HAUL.reach, 0, 1)); return haul.pulled >= 1; };
export const tapHaul = haul => { haul.pulled = Math.min(1, haul.pulled + HAUL.tap); return haul.pulled >= .99; };
export const restHaul = (haul, dt) => { if (!haul.held) haul.pulled = Math.max(0, haul.pulled - HAUL.sink * dt); };
