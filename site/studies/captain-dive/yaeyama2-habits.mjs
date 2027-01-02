// How the animals of chapter two behave, and how a careful hand comes near them. Rules only: no page, no drawing.
// `captain` is { x, z, speed, heading }, as in yaeyama-habits.mjs, whose ring fills beside them. Nothing here has a time limit
// and nothing is lost: an animal that was startled only makes the wait longer, and after two startles it makes it shorter again.
import { ANEMONES, IDOLS, PECKS, STATION } from "./yaeyama2-sea.mjs?v=kid78";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const headTo = (dx, dz) => Math.atan2(dx, -dz); // 0 is north, like the captain's
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- The two moorish idols: side by side on a long round before the corals ----
// Someone who swims the same way beside them is kept company. Someone who comes straight at them is left behind.
export const IDOL = Object.freeze({ cruise: 1.45, near: 1, away: 4.1, shy: .8, see: 2.1, beside: 2.6, least: 28 * Math.PI / 180, same: 70 * Math.PI / 180, moving: .6, low: .8, high: 3.3, seconds: 1.4, pair: .62 });
const onRound = a => ({ x: IDOLS.x + Math.cos(a) * IDOLS.rx, z: IDOLS.z + Math.sin(a) * IDOLS.rz });
export const newIdols = (a = 0) => ({ a, ...onRound(a), heading: 0, pace: IDOL.cruise, shy: 0, startled: 0 });
// Where he is from them: how far, how far round from their nose, and whether he goes their way.
function from(idols, captain) {
  const d = apart(idols, captain), round = Math.abs(turnTo(idols.heading, headTo(captain.x - idols.x, captain.z - idols.z)));
  return { d, round, same: captain.speed > IDOL.moving && Math.abs(turnTo(idols.heading, captain.heading)) < IDOL.same };
}
export function idolsNear(idols, captain) {
  if (idols.shy > 0) return false;
  const { d, round, same } = from(idols, captain);
  return same && d < IDOL.beside && round > IDOL.least && round < Math.PI - IDOL.least;
}
export function stepIdols(idols, captain, dt) {
  const { d, round } = from(idols, captain), beside = idolsNear(idols, captain);
  const at = Math.abs(turnTo(captain.heading, headTo(idols.x - captain.x, idols.z - captain.z))) < .6;
  if (!beside && d < IDOL.see && captain.speed > 1.8 && (at || round > Math.PI - IDOL.least && d < 1.4)) {
    if (idols.shy <= 0) idols.startled++;
    idols.shy = idols.startled > 2 ? IDOL.shy * .5 : IDOL.shy;
  } else idols.shy = Math.max(0, idols.shy - dt);
  let want = d < 4.6 ? IDOL.near : IDOL.cruise;
  if (idols.shy > 0) want = IDOL.away;
  else if (beside) {
    // They keep level with him: a little quicker when he draws ahead, a little slower when he falls back.
    const ahead = Math.cos(round) * d;
    want = clamp(captain.speed * Math.cos(turnTo(idols.heading, captain.heading)) + 1.6 * ahead, IDOL.low, IDOL.high);
  }
  idols.pace += (want - idols.pace) * blend(idols.shy > 0 ? 6 : 3.5, dt);
  const way = Math.hypot(Math.sin(idols.a) * IDOLS.rx, Math.cos(idols.a) * IDOLS.rz);
  idols.a += idols.pace * dt / Math.max(.9, way);
  const next = onRound(idols.a);
  if (apart(next, idols) > 1e-5) idols.heading += turnTo(idols.heading, headTo(next.x - idols.x, next.z - idols.z)) * blend(5, dt);
  return Object.assign(idols, next);
}

// ---- The butterflyfish: pecks at three places one after another ----
// Followed, it goes on to the next place. Someone who is there before it and stays still is come to.
export const PECK = Object.freeze({ long: 3.2, stay: 6, soon: 1, go: 1.9, flee: 3.9, scare: .95, see: 2.1, near: 1.75, calm: .6, room: .95, seconds: 1.25 });
export const newButterfly = (at = 0) => ({ at, x: PECKS[at].x, z: PECKS[at].z, heading: 1, mode: "peck", t: 0, fled: false, startled: 0, down: 0 });
export const nextPeck = fish => (fish.at + (fish.mode === "go" ? 0 : 1)) % PECKS.length; // where it goes, or is going
export function stepButterfly(fish, captain, dt) {
  fish.t += dt;
  const d = apart(fish, captain);
  const leave = fled => { fish.at = (fish.at + 1) % PECKS.length; Object.assign(fish, { mode: "go", t: 0, fled }); };
  if (fish.mode === "peck") {
    const waited = d < PECK.near && captain.speed < PECK.calm;
    if (d < PECK.see && captain.speed > PECK.scare) { fish.startled++; leave(true); }
    // Where someone waits quietly, it goes sooner.
    else if (!waited && fish.t > PECK.soon && captain.speed < PECK.calm && apart(PECKS[nextPeck(fish)], captain) < PECK.near) leave(false);
    else if (fish.t > (waited ? PECK.stay : fish.startled > 2 ? PECK.long * .5 : PECK.long)) leave(false);
  }
  const spot = PECKS[fish.at];
  let toX = spot.x, toZ = spot.z;
  // It comes beside someone who stands on the very place, not into him.
  const near = apart(spot, captain);
  if (near < PECK.room) { const k = near > .05 ? 1 / near : 0; toX = captain.x + (k ? (spot.x - captain.x) * k : 0) * PECK.room; toZ = captain.z + (k ? (spot.z - captain.z) * k : -1) * PECK.room; }
  if (fish.mode === "peck") { toX += .22 * Math.sin(fish.t * .9); toZ += .16 * Math.cos(fish.t * 1.3); }
  const dx = toX - fish.x, dz = toZ - fish.z, left = Math.hypot(dx, dz), go = Math.min(left, (fish.mode === "go" ? fish.fled ? PECK.flee : PECK.go : .5) * dt);
  if (left > 1e-4) { fish.x += dx / left * go; fish.z += dz / left * go; }
  if (fish.mode === "go") {
    if (left > .1) fish.heading += turnTo(fish.heading, headTo(dx, dz)) * blend(8, dt);
    else Object.assign(fish, { mode: "peck", t: 0, fled: false });
  } else fish.heading += .35 * dt * Math.sin(fish.t * .8);
  fish.down += ((fish.mode === "peck" ? 1 : 0) - fish.down) * blend(6, dt);
  return fish;
}
export const butterflyBeside = (fish, captain) => fish.mode === "peck" && apart(fish, captain) < PECK.near;
export const butterflyNear = (fish, captain) => butterflyBeside(fish, captain) && captain.speed < PECK.calm;
// Where to be to meet it: the place it goes to next, but where it is while it is beside him, so that nothing calls him away.
export const butterflySpot = (fish, captain) => PECKS[butterflyBeside(fish, captain) ? fish.at : nextPeck(fish)];

// ---- The cleaner wrasse: keeps its place, cleans a guest, and dances for the next one ----
// Where the guest was, someone who stands quite still is a guest too.
export const CLEAN = Object.freeze({ away: 4.2, come: 1.9, stay: 3.4, room: 2.3, fast: 1.5, see: 2.3, hide: 1, spot: 1.25, still: .55, seconds: 1.3, off: .62, from: 3.4 });
export const newCleaner = (t = 0) => ({ x: STATION.x, z: STATION.z + CLEAN.off, heading: 1.5, hidden: 0, startled: 0, t: 0, guest: { mode: "stay", t, x: STATION.x, z: STATION.z, heading: STATION.heading } });
export function stepCleaner(fish, captain, dt) {
  const { guest } = fish, d = apart(STATION, captain);
  fish.t += dt;
  guest.t += dt;
  if (d < CLEAN.see && captain.speed > CLEAN.fast) { if (!fish.hidden) fish.startled++; fish.hidden = fish.startled > 2 ? CLEAN.hide * .5 : CLEAN.hide; }
  else fish.hidden = Math.max(0, fish.hidden - dt);
  const to = mode => { guest.mode = mode; guest.t = 0; };
  if (guest.mode === "away") { if (guest.t > CLEAN.away && d > CLEAN.room) to("come"); }
  else if (guest.mode === "come") { if (d < CLEAN.spot + .4) to("leave"); else if (guest.t > CLEAN.come) to("stay"); }
  else if (guest.mode === "stay") { if (guest.t > CLEAN.stay || fish.hidden || d < CLEAN.spot) to("leave"); }
  else if (guest.t > CLEAN.come) to("away");
  // The guest comes along the coral from the east and goes on to the west.
  const s = guest.mode === "come" ? 1 - guest.t / CLEAN.come : guest.mode === "leave" ? guest.t / CLEAN.come : guest.mode === "stay" ? 0 : 1, far = CLEAN.from * s * s, way = guest.mode === "come" ? 1 : -1;
  guest.x = STATION.x + way * far;
  guest.z = STATION.z + (way > 0 ? .5 : -.2) * far;
  guest.heading += turnTo(guest.heading, guest.mode === "stay" ? STATION.heading - 1.4 : headTo(-1, way > 0 ? -.5 : -.2)) * blend(5, dt);
  // The cleaner: round its guest, up to someone who stands there, or dancing over its place.
  const met = cleanerNear(fish, captain), a = fish.t * (guest.mode === "stay" ? 1.7 : .8);
  let x = STATION.x + .3 * Math.sin(a), z = STATION.z + CLEAN.off + .12 * Math.cos(a * 1.3);
  if (guest.mode === "stay") { x = guest.x + .55 * Math.cos(a); z = guest.z + .32 * Math.sin(a); }
  else if (met) { const k = 1 / Math.max(.05, apart(fish, captain)); x = captain.x + (fish.x - captain.x) * k * .75; z = captain.z + (fish.z - captain.z) * k * .75; }
  if (fish.hidden) { x = STATION.x - .35; z = STATION.z - 1.25; }
  const dx = x - fish.x, dz = z - fish.z, left = Math.hypot(dx, dz), go = Math.min(left, (fish.hidden ? 4 : 1.2) * dt);
  if (left > 1e-4) { fish.x += dx / left * go; fish.z += dz / left * go; }
  if (left > .06) fish.heading += turnTo(fish.heading, headTo(dx, dz)) * blend(5, dt);
  return fish;
}
export const guestThere = fish => fish.guest.mode === "stay" || fish.guest.mode === "come";
export const cleanerNear = (fish, captain) => !fish.hidden && !guestThere(fish) && apart(STATION, captain) < CLEAN.spot && captain.speed < CLEAN.still;

// ---- The two anemonefish, each in an anemone of its own ----
// Round each anemone lies a circle. From outside it, someone who keeps still sees the fish look out, and that is the time for a
// picture. Inside it the one with the yellow tail comes forward and bars the way; the orange one goes down among the tentacles.
// `aiming`: the camera is held; while it is, the fish goes on looking for a while.
export const HOST = Object.freeze({ ring: 2, far: 5.4, calm: .8, wait: .9, look: 3, more: .9, longest: 5.6, rest: 1.1, aim: 3.5, guard: 1.1, sweep: .5 });
export const newHostFish = id => ({ id, home: ANEMONES[id], x: ANEMONES[id].x, z: ANEMONES[id].z, heading: 0, mode: "home", t: 0, calm: 0, out: 0, tries: 0, startled: 0 });
export const lookTime = fish => Math.min(HOST.longest, HOST.look + HOST.more * fish.tries);
export function stepHostFish(fish, captain, dt, aiming = false) {
  const d = apart(fish.home, captain), to = headTo(captain.x - fish.home.x, captain.z - fish.home.z);
  fish.t += dt;
  if (d < HOST.ring) {
    if (fish.mode !== "bar") { fish.startled++; fish.mode = "bar"; fish.t = 0; }
    fish.calm = 0;
  } else {
    if (fish.mode === "bar") { fish.mode = "home"; fish.t = 0; }
    fish.calm = captain.speed < HOST.calm ? fish.calm + dt : Math.max(0, fish.calm - 3 * dt);
    if (fish.mode === "home") { if (d < HOST.far && fish.calm > HOST.wait && fish.t > HOST.rest) { fish.mode = "look"; fish.t = 0; } }
    else if (!fish.calm || d > HOST.far) { fish.mode = "home"; fish.t = 0; }
    // Each time nobody took a picture it looks out longer.
    else if (fish.t > lookTime(fish) + (aiming ? HOST.aim : 0)) { fish.tries++; fish.mode = "home"; fish.t = 0; }
  }
  const bars = fish.mode === "bar" && fish.id === "clarkii", want = fish.mode === "look" ? 1 : fish.mode === "bar" ? 0 : .45;
  fish.out += (want - fish.out) * blend(fish.mode === "bar" ? 9 : 4, dt);
  const a = fish.t * (bars ? 5 : .7), sin = Math.sin(to), cos = Math.cos(to), fore = bars ? Math.min(HOST.guard, d * .6) : .34 * fish.out, side = bars ? HOST.sweep * Math.sin(a) : (fish.mode === "home" ? .26 : .07) * Math.sin(a);
  const x = fish.home.x + sin * fore + cos * side, z = fish.home.z - cos * fore + sin * side, k = blend(bars ? 9 : 4, dt);
  fish.x += (x - fish.x) * k;
  fish.z += (z - fish.z) * k;
  fish.heading += turnTo(fish.heading, fish.mode === "home" ? to + .9 * Math.sin(a) : to) * blend(5, dt);
  return fish;
}
export const hostReady = (fish, captain) => fish.mode === "look" && fish.out > .75 && apart(fish.home, captain) >= HOST.ring && apart(fish.home, captain) < HOST.far - .3 && captain.speed < HOST.calm;
