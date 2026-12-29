// Autumn's horse mackerel: a shoal that crosses the wide water, and the game of swimming beside it.
// The shoal goes its own way in straight legs. Before each turn it leans to the side it will take and a
// glint runs through it from the front fish to the last. A captain who swims beside it the same way is
// taken in: the shoal closes up and a few fish cross to the captain's other side. Turned together three
// times, the shoal rings the captain and one fish comes into a bubble. Swum into, the shoal scatters and
// gathers again; a turn that is missed costs nothing but the place beside it.
// That horse mackerel go about in shoals is from the sources of the season notes. The lean, the glint and
// the ring are staging for the game, not a description of the animal.
// Everything here is plain numbers: the dive and the tests step the same rules. Nothing is saved.
import { zAt } from "./reef-sea.mjs?v=kid58";
import { MIDDLE_BUOY } from "./reef-buoys.mjs?v=kid58";

const RAD = Math.PI / 180;
// Headings are the captain's: 0 swims away from the shore (up the screen) and a larger heading turns clockwise.
export const SHOAL = Object.freeze({
  count: 16,
  // Where the middle of the shoal may be: the wide water between the kelp and the island rocks, and
  // clear of the middle buoy, whose ring would take a passing captain up to the boat.
  field: Object.freeze({ x0: -22, x1: 22, z0: zAt(76), z1: zAt(58) }),
  buoy: 6.5,        // metres the shoal's middle keeps from the middle buoy
  onward: 40,       // the last turn heads where a captain can swim straight on this far, through the ring, without meeting the buoy
  start: Object.freeze({ x: 6, z: zAt(66), h: 100 * RAD }),
  // Speeds, metres a second. The captain swims 1.4 where the stick begins to swim and 3.5 at its rim.
  cruise: 1.9,      // alone
  swim: 2.5,        // the most the shoal swims of its own accord with the captain beside it
  hurry: .8,        // and what it adds to stay beside a captain who swims faster
  wait: 1.2,        // the slowest it goes for a captain who has dropped behind
  slide: 1.4,       // sideways, closing up to the captain or making room
  // The place beside the shoal, measured from the line through its middle.
  length: 2.1,      // half the shoal from its first fish to its last
  width: 1.15,      // half of it across
  reach: 3.2,       // beside it: no farther ahead of or behind its middle than this
  inner: 1.0,       // and from this far out from the line
  outer: 4.4,       // to this
  join: 1.5,        // seconds beside it, swimming its way, until it takes the captain in
  fade: 1.2,        // seconds of swimming another way, or not at all, until that is all lost
  drop: .35,        // taken in, the captain is let go when the trust falls below this
  joinAngle: 35 * RAD, // "its way": within this of the shoal's heading to be taken in
  keepAngle: 48 * RAD, // and within this to stay
  far: 6.5,         // let go at once this far from the shoal's middle
  slack: 1.2,       // taken in, the captain may be this far ahead of or behind the middle before the shoal shifts
  gap: [2.5, 2.15, 1.85],  // how far from its line the shoal keeps the captain, by turns swum together
  wrap: [2, 5, 9],         // and how many fish swim on the captain's other side
  // A turn. Three are swum together; each is wider, comes after a different wait and leaves less time.
  turns: 3,
  angle: [55 * RAD, 80 * RAD, 105 * RAD],
  jitter: 8 * RAD,
  widest: 115 * RAD,        // where the water asks for another turn than the stage's, a turn together is still no wider than this
  calm: [[3.0, 3.8], [4.4, 5.4], [2.3, 2.9]], // seconds beside the shoal before it leans
  tell: [1.25, 1.05, .9],   // seconds from the lean to the turn
  late: [.9, .75, .62],     // seconds after the turn begins by which the captain has to be heading the new way
  widerLate: .2,            // and this much more for every 30 degrees the water makes a turn wider than its stage
  match: 35 * RAD,          // "the new way": within this of the shoal's new heading
  hold: .3,                 // for this long
  // Two misses make it a little kinder, up to three times: a longer lean, more time and a wider match.
  easeEvery: 2, easeMost: 3, easeTell: .2, easeLate: .25, easeMatch: 5 * RAD,
  snap: .5,         // seconds one fish takes to come round
  wave: .5,         // seconds the lean and the glint take from the first fish to the last
  waveTurn: .18,    // and the turn itself
  lone: [4.5, 6.5], // seconds of a leg with nobody beside
  ahead: 3,         // the shoal leans this many metres before the end of its water, however long the leg has been
  // Swum into: the fish leave the captain's way and gather again.
  core: .75,        // this near the shoal's line, with nobody taken in
  burst: 2.6,       // metres a fish springs aside
  apart: 1.5,       // seconds they stay apart
  gather: 1.6,      // seconds to close up again; nobody is taken in meanwhile
  // The fish themselves.
  pull: 1.7,        // each second a fish closes this share of the way to its place
  catchUp: 1.3,     // and no faster than this over the shoal's own speed
  dash: 2.8,        // scattered, ringing or coming home it may go this much faster
  veer: 5.2,        // radians a second a fish can turn
  room: .95,        // a fish keeps this far from the captain's body
  body: [-2.3, .7], // the captain's body along its heading, from the feet to past the helmet
  // The ring.
  ringWait: .9,     // seconds after the third turn before the fish close round
  ring: 5.6,        // seconds the ring swims with the captain
  round: 2.7,       // its radius: sixteen fish, nose to tail, close the circle
  ringPull: 3.2,    // in the ring a fish closes this share of the way to its place each second
  ringDash: 4.5,    // and may go this much faster than the captain
  ringBack: .9,     // the ring's middle lies this far behind the helmet, over the captain's body
  spin: .62,        // radians a second it turns
  met: 6.5,         // seconds the one fish stays in its bubble beside the captain
  beside: [1.7, .2],// where: this far to the side and this far ahead
  rest: 8,          // seconds after that before the game can begin again
  seen: 11,         // metres from the shoal's middle within which this game has the water to itself
});
const TICK = 1 / 120;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const ahead = h => [Math.sin(h), -Math.cos(h)], right = h => [Math.cos(h), Math.sin(h)];

// The places of the fish in the shoal: `a` metres ahead of its middle, `b` to the right, `u` above.
// Five rows, the middle one widest. `order` is the order in which they cross to the captain's other side:
// the outer fish of each row first, front and back in turn, so the shoal thins evenly.
export const places = (() => {
  const rows = [[2.1, [-.4, .4, 0]], [1.05, [-.78, 0, .78]], [0, [-1.15, -.38, .38, 1.15]], [-1.05, [-.78, 0, .78]], [-2.1, [-.4, .4, 0]]];
  const list = [];
  rows.forEach(([a, across], row) => across.forEach((b, i) => {
    const n = list.length;
    // The last of the front row leads the shoal and the last of the back row closes it, each a little higher.
    const lone = across.length === 3 && row % 4 === 0 && i === 2;
    list.push({ a: a + (lone ? (row ? -.52 : .8) : 0) + .12 * Math.sin(n * 2.4), b, u: (lone ? .34 : 0) + .2 * Math.sin(n * 1.7 + 1), phase: n * 2.1 });
  }));
  const rank = [...list.keys()].sort((p, q) => Math.abs(list[q].b) - Math.abs(list[p].b) || Math.abs(list[p].a) - Math.abs(list[q].a));
  rank.forEach((n, i) => { list[n].order = i; });
  return Object.freeze(list.map(Object.freeze));
})();

// Whether the shoal's middle may be at a place.
export function shoalClear(x, z) {
  const { x0, x1, z0, z1 } = SHOAL.field;
  return x >= x0 && x <= x1 && z >= z0 && z <= z1 && Math.hypot(x - MIDDLE_BUOY.x, z - MIDDLE_BUOY.z) >= SHOAL.buoy;
}
// Metres of open water from a place along a heading, counted to `most`.
export function shoalRoom(x, z, h, most = 16) {
  const [fx, fz] = ahead(h);
  let d = 0;
  while (d < most && shoalClear(x + fx * (d + .5), z + fz * (d + .5))) d += .5;
  return d;
}
// Whether swimming straight on from a place along a heading stays clear of the middle buoy.
export function pastBuoy(x, z, h, most = SHOAL.onward) {
  const [fx, fz] = ahead(h), along = clamp((MIDDLE_BUOY.x - x) * fx + (MIDDLE_BUOY.z - z) * fz, 0, most);
  return Math.hypot(x + fx * along - MIDDLE_BUOY.x, z + fz * along - MIDDLE_BUOY.z) >= SHOAL.buoy;
}

function random(state) {
  let t = (state.seed = (state.seed + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (state, [a, b]) => a + (b - a) * random(state);

export function newShoal(seed = 20261226) {
  const { x, z, h } = SHOAL.start, [fx, fz] = ahead(h), [rx, rz] = right(h);
  const state = {
    seed: seed >>> 0, clock: 0, remainder: 0,
    x, z, h, frame: h, speed: SHOAL.cruise,
    // cruise: going its way, beside the captain or not. scatter: swum into. ring: round the captain.
    // met: one fish in its bubble. rest: afterwards, until the game can begin again.
    mode: "cruise", since: 0,
    trust: 0, taken: false, side: 0,   // side: 1 with the captain on the shoal's right, -1 on its left
    turns: 0, misses: 0, scatters: 0, rounds: 0,
    leg: 0, legLeft: 0, calm: 0, lastSide: 0, sameSide: 0,
    turn: null, chosen: -1, bubble: 0,
    captain: null, events: [],
    fish: places.map(p => ({ x: x + fx * p.a + rx * p.b, z: z + fz * p.a + rz * p.b, h, lean: 0, glint: 0, pushX: 0, pushZ: 0, gait: 1 })),
  };
  state.legLeft = between(state, SHOAL.lone);
  return state;
}

// How kind the game has become: 0 at first, one more for every two missed turns.
export const shoalEase = state => Math.min(SHOAL.easeMost, Math.floor(state.misses / SHOAL.easeEvery));
// The turn the shoal will make next: how wide, how long it leans and how late the captain may be.
export function turnPlan(state) {
  const stage = Math.min(SHOAL.turns - 1, state.turns), kind = shoalEase(state);
  return {
    stage, angle: SHOAL.angle[stage], tell: SHOAL.tell[stage] + SHOAL.easeTell * kind,
    late: SHOAL.late[stage] + SHOAL.easeLate * kind, match: SHOAL.match + SHOAL.easeMatch * kind,
  };
}
// Where the captain is beside the shoal: `a` metres ahead of its middle, `b` to its right.
export function besideShoal(state, captain) {
  const dx = captain.x - state.x, dz = captain.z - state.z, [fx, fz] = ahead(state.frame), [rx, rz] = right(state.frame);
  return { a: dx * fx + dz * fz, b: dx * rx + dz * rz, far: Math.hypot(dx, dz) };
}
const gapOf = state => SHOAL.gap[Math.min(SHOAL.gap.length - 1, state.turns)];
const wrapOf = state => state.taken ? SHOAL.wrap[Math.min(SHOAL.wrap.length - 1, state.turns)] : 0;

// The shoal picks its next heading: the turn of its stage to the side with more water, and a wider turn
// when neither side has enough. Not the same side a third time running when the other will do.
function chooseTurn(state, plan) {
  const [fx, fz] = ahead(state.h), run = state.speed * plan.tell;
  const px = state.x + fx * run, pz = state.z + fz * run, need = 7.5;
  const wide = plan.angle + (random(state) * 2 - 1) * SHOAL.jitter;
  let first = random(state) < .5 ? 1 : -1;
  if (state.sameSide >= 2) first = -state.lastSide;
  // The ring goes wherever the captain swims: the turn before it does not point the captain at the buoy.
  const last = state.taken && plan.stage === SHOAL.turns - 1;
  let best = null;
  if (!shoalClear(px, pz)) {
    // Carried out of its water (the captain can lead it there): straight back toward the middle.
    const { x0, x1, z0, z1 } = SHOAL.field, to = Math.atan2((x0 + x1) / 2 - px, -((z0 + z1) / 2 - pz));
    const by = turnTo(state.h, to);
    return { side: Math.sign(by) || 1, to: state.h + by, angle: Math.abs(by) };
  }
  // The turn of the stage if it leaves water enough; else a little narrower or wider, as little as will do.
  // A turn swum together is never wider than a captain who reads the lean can make in the time.
  const widest = state.taken ? SHOAL.widest : 170 * RAD;
  for (const more of [0, -15, 20, -30, 40, -45, 60, -60, 80, 100]) {
    for (const side of [first, -first]) {
      const angle = clamp(wide + more * RAD, 35 * RAD, widest), room = shoalRoom(px, pz, state.h + side * angle);
      // A little to either side as well: nobody swims quite straight.
      const open = !last || [-14, 0, 14].every(off => pastBuoy(px, pz, state.h + side * angle + off * RAD));
      if (room >= need && open) return { side, to: state.h + side * angle, angle };
      if (!best || room + (open ? 100 : 0) > best.score) best = { side, to: state.h + side * angle, score: room + (open ? 100 : 0), angle };
    }
  }
  return best;
}

function beginTurn(state) {
  const plan = turnPlan(state), { side, to, angle } = chooseTurn(state, plan);
  // A turn the water made wider than its stage leaves the captain more time in proportion.
  plan.late += SHOAL.widerLate * Math.max(0, angle - plan.angle - SHOAL.jitter) / (30 * RAD);
  state.sameSide = side === state.lastSide ? state.sameSide + 1 : 1;
  state.lastSide = side;
  // Judged only for a captain the shoal has taken in, and only a turn that can be made: when the shoal has been
  // led out of its water and swings home wider than that, the captain may follow or fall behind, and nothing is counted.
  state.turn = { at: state.clock, side, from: state.h, to, tell: plan.tell, late: plan.late, match: plan.match, stage: plan.stage,
    judged: state.taken && angle <= SHOAL.widest + 1e-6, entered: null, together: false, turned: false };
  state.events.push(state.taken ? "lean" : "lean-alone");
}
function letGo(state) {
  state.taken = false;
  state.trust = 0;
  state.side = 0;
}
function miss(state) {
  state.misses++;
  if (state.turn) state.turn.judged = false;
  letGo(state);
  state.events.push("missed");
}
const nextCalm = state => between(state, SHOAL.calm[Math.min(SHOAL.turns - 1, state.turns)]);

// The captain's heading against the shoal's, while a turn is on: before it the old way, after it the
// new way, and from the lean until the turn is settled anything on the arc between the two.
function headingFits(state, heading, keep) {
  const turn = state.turn;
  if (!turn || !turn.judged) return Math.abs(turnTo(state.h, heading)) <= keep;
  if (turn.together) return Math.abs(turnTo(turn.to, heading)) <= keep;
  const swung = turn.side * turnTo(turn.from, heading), whole = turn.side * turnTo(turn.from, turn.to);
  return swung >= -keep && swung <= (whole < 0 ? whole + 2 * Math.PI : whole) + keep;
}

function stepCaptain(state, captain, dt) {
  const was = state.captain;
  if (!captain) return void (state.captain = null);
  const vx = was ? (captain.x - was.x) / dt : 0, vz = was ? (captain.z - was.z) / dt : 0, k = Math.min(1, dt * 7);
  state.captain = { x: captain.x, z: captain.z, heading: captain.heading, pace: captain.pace ?? 0,
    vx: was ? was.vx + (vx - was.vx) * k : 0, vz: was ? was.vz + (vz - was.vz) * k : 0 };
}

// Trust, the place beside the shoal and the judging of a turn.
function stepCompany(state, dt) {
  const c = state.captain, turn = state.turn;
  if (state.mode !== "cruise" || !c) {
    if (state.taken && state.mode === "cruise") {
      if (turn?.judged && !turn.together) miss(state); else letGo(state);
    }
    if (state.mode !== "cruise") state.trust = 0;
    return;
  }
  const { a, b, far } = besideShoal(state, c), swimming = c.pace >= .3;
  if (!state.taken) {
    // Swum into: the fish spring out of the way.
    if (swimming && Math.abs(a) <= SHOAL.length + .3 && Math.abs(b) <= SHOAL.core) return void scatter(state);
    const beside = Math.abs(a) <= SHOAL.reach && Math.abs(b) >= SHOAL.inner && Math.abs(b) <= SHOAL.outer;
    const fits = swimming && Math.abs(turnTo(state.h, c.heading)) <= SHOAL.joinAngle;
    // The shoal is not joined in the middle of a turn of its own: the lean was not for this captain.
    const busy = !!turn;
    state.trust = clamp(state.trust + (beside && fits && !busy ? dt / SHOAL.join : -dt / SHOAL.fade), 0, 1);
    if (beside && state.trust > 0) state.side = Math.sign(b) || 1;
    if (state.trust >= 1) {
      state.taken = true;
      state.side = Math.sign(b) || 1;
      // A quiet stretch together before the first lean, as far as the water allows.
      state.legLeft = state.calm = nextCalm(state);
      state.events.push("joined");
    }
    return;
  }
  const fits = swimming && far <= SHOAL.far && headingFits(state, c.heading, SHOAL.keepAngle);
  state.trust = clamp(state.trust + (fits ? dt / SHOAL.join : -dt / SHOAL.fade), 0, 1);
  if (turn?.judged && !turn.together) {
    const since = state.clock - turn.at, inside = swimming && Math.abs(turnTo(turn.to, c.heading)) <= turn.match;
    // Heading the new way: counted from when the captain came round, if that was in time.
    if (!inside) turn.entered = null;
    else turn.entered ??= state.clock;
    if (turn.entered !== null && turn.entered - turn.at <= turn.tell + turn.late && state.clock - turn.entered >= SHOAL.hold && since >= turn.tell) {
      turn.together = true;
      state.turns++;
      state.trust = 1;
      state.events.push("together");
      if (state.turns >= SHOAL.turns) {
        state.mode = "closing";
        state.since = state.clock;
      } else state.legLeft = state.calm = nextCalm(state);
    } else if (since > turn.tell + turn.late && (turn.entered === null || turn.entered - turn.at > turn.tell + turn.late)) return void miss(state);
  }
  if (state.trust < SHOAL.drop || far > SHOAL.far) {
    if (turn?.judged && !turn.together) miss(state);
    else {
      letGo(state);
      state.events.push("left");
    }
  }
}

function scatter(state) {
  const c = state.captain;
  state.scatters++;
  state.mode = "scatter";
  state.since = state.clock;
  letGo(state);
  if (state.turn) state.turn.judged = false;
  const [fx, fz] = ahead(state.frame);
  state.fish.forEach((f, i) => {
    // The shoal parts where the captain came in: the fish ahead of the captain spring on, those behind fall back,
    // and each a little out from the captain as well.
    const dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz) || 1, by = SHOAL.burst * (.75 + .5 * ((i * 7) % 5) / 4);
    const along = dx * fx + dz * fz >= 0 ? 1 : -1;
    f.pushX = (fx * along * .8 + dx / d * .6) * by;
    f.pushZ = (fz * along * .8 + dz / d * .6) * by;
  });
  state.events.push("scattered");
}

// The shoal's middle: along its heading, and beside a captain it has taken in.
function stepMiddle(state, dt) {
  const c = state.captain, [fx, fz] = ahead(state.h);
  if (state.mode === "ring") {
    // Round the captain: the middle is the captain, and the heading is kept for when the ring opens.
    if (c) {
      const [cx, cz] = ahead(c.heading);
      state.x += (c.x - cx * SHOAL.ringBack - state.x) * Math.min(1, dt * 12) + c.vx * dt;
      state.z += (c.z - cz * SHOAL.ringBack - state.z) * Math.min(1, dt * 12) + c.vz * dt;
      if (c.pace > 0) state.h += turnTo(state.h, c.heading) * Math.min(1, dt * 2);
    }
    state.frame = state.h;
    state.speed = c ? Math.hypot(c.vx, c.vz) : 0;
    return;
  }
  let speed = state.mode === "scatter" ? SHOAL.wait : SHOAL.cruise, slideA = 0, slideB = 0;
  if (state.taken && c) {
    const [rx, rz] = right(state.frame), { a, b } = besideShoal(state, c);
    // As fast as the captain swims its way, between its own slowest and fastest; a little more or less to keep its place.
    const along = c.vx * fx + c.vz * fz;
    speed = clamp(along, SHOAL.cruise, SHOAL.swim);
    const off = a - clamp(a, -SHOAL.slack, SHOAL.slack);
    slideA = clamp(off * 1.6, SHOAL.wait - speed, SHOAL.hurry);
    slideB = clamp((b - state.side * gapOf(state)) * 1.6, -SHOAL.slide, SHOAL.slide);
    state.x += rx * slideB * dt;
    state.z += rz * slideB * dt;
  } else if (state.trust > 0 && c && state.side) {
    // Not yet taken in, it already edges toward a captain who swims beside it.
    const [rx, rz] = right(state.frame), { b } = besideShoal(state, c);
    slideB = clamp((b - state.side * gapOf(state)) * 1.2, -SHOAL.slide, SHOAL.slide) * state.trust * state.trust;
    state.x += rx * slideB * dt;
    state.z += rz * slideB * dt;
  }
  state.speed += (speed - state.speed) * Math.min(1, dt * 2.5);
  const go = Math.max(.6, state.speed + slideA);
  state.x += fx * go * dt;
  state.z += fz * go * dt;
  // The formation comes round more slowly than the fish do: they turn where they are, then close up.
  state.frame += turnTo(state.frame, state.h) * Math.min(1, dt * 2.2);
}

// Legs and turns: the lean begins when the leg is swum or the water ends, and the heading changes when the lean is over.
function stepCourse(state, dt) {
  const turn = state.turn;
  if (turn) {
    const since = state.clock - turn.at;
    if (!turn.turned && since >= turn.tell) {
      turn.turned = true;
      state.h = turn.to;
      state.events.push("turn");
    }
    // Over when the last fish is round and a judged turn is settled.
    if (turn.turned && since >= turn.tell + SHOAL.waveTurn + SHOAL.snap + .45 && (!turn.judged || turn.together)) {
      state.turn = null;
      if (!state.taken) state.legLeft = between(state, SHOAL.lone);
      else if (!turn.together) state.legLeft = state.calm = nextCalm(state);
    }
    return;
  }
  if (state.mode !== "cruise" && state.mode !== "rest" && state.mode !== "met" && state.mode !== "scatter") return;
  state.legLeft -= dt;
  if (!shoalClear(state.x, state.z)) {
    // Out of its water: once it heads home it keeps on until it is back.
    const { x0, x1, z0, z1 } = SHOAL.field, home = Math.atan2((x0 + x1) / 2 - state.x, -((z0 + z1) / 2 - state.z));
    if (Math.abs(turnTo(state.h, home)) > 30 * RAD) beginTurn(state);
    else state.legLeft = Math.max(state.legLeft, 1);
    return;
  }
  const room = shoalRoom(state.x, state.z, state.h, SHOAL.ahead + 6);
  const plan = turnPlan(state);
  if (state.legLeft <= 0 || room < state.speed * plan.tell + SHOAL.ahead) beginTurn(state);
}

// What each fish shows of a turn: the lean to the side it will take (-1 to 1) and the glint (0 to 1).
// Both run from the front fish to the last.
export function tellOf(state, i) {
  const turn = state.turn;
  if (!turn) return { lean: 0, glint: 0 };
  const back = (SHOAL.length - places[i].a) / (2 * SHOAL.length), t = state.clock - turn.at - SHOAL.wave * back;
  const round = turn.tell + SHOAL.waveTurn * back - SHOAL.wave * back;
  // The lean lets go as the fish comes round: its head has pointed the new way all along.
  const lean = ease(t / .22) * (1 - ease((t - round) / .38));
  const bump = (x, w) => x <= 0 || x >= w ? 0 : Math.sin(Math.PI * x / w) ** 2;
  return { lean: turn.side * lean, glint: Math.max(bump(t, .34), bump(t - round + .1, .4)) };
}

function stepFish(state, dt) {
  const c = state.captain, [fx, fz] = ahead(state.frame), [rx, rz] = right(state.frame);
  const wrap = wrapOf(state), gap = gapOf(state), turn = state.turn, t = state.clock;
  const ringed = state.mode === "ring" || state.mode === "closing", closing = state.mode === "closing";
  const shut = state.mode === "ring" ? ease((t - state.since) / 1.4) : 0;
  const gathering = state.mode === "scatter" ? 1 - ease((t - state.since - SHOAL.apart) / SHOAL.gather) : 0;
  state.fish.forEach((f, i) => {
    const p = places[i];
    let tx, tz, vx, vz, most = SHOAL.catchUp, heading = state.h;
    if (turn && !turn.turned) heading = turn.from;
    if (turn?.turned) {
      // Each fish comes round a moment after the one ahead.
      const back = (SHOAL.length - p.a) / (2 * SHOAL.length);
      if (t - turn.at < turn.tell + SHOAL.waveTurn * back) heading = turn.from;
    }
    const [hx, hz] = ahead(heading);
    if (i === state.chosen && state.mode === "met" && c) {
      // In its bubble: beside the captain, wherever the captain goes.
      const [cx, cz] = ahead(c.heading), [sx, sz] = right(c.heading), side = state.metSide;
      tx = c.x + sx * side * SHOAL.beside[0] + cx * SHOAL.beside[1];
      tz = c.z + sz * side * SHOAL.beside[0] + cz * SHOAL.beside[1];
      vx = c.vx; vz = c.vz; most = SHOAL.dash + 1;
    } else if (ringed && c && !closing) {
      // The ring: the fish in one round, turning about the captain, drawn in from wherever each was.
      const radius = SHOAL.round, turnOf = state.spinSide * SHOAL.spin, angle = state.ringFrom + i * 2 * Math.PI / SHOAL.count + turnOf * (t - state.since);
      tx = state.x + Math.sin(angle) * radius;
      tz = state.z - Math.cos(angle) * radius;
      vx = c.vx + Math.cos(angle) * radius * turnOf * shut;
      vz = c.vz + Math.sin(angle) * radius * turnOf * shut;
      most = SHOAL.ringDash;
    } else {
      let b = p.b;
      // Its turn to swim on the captain's other side.
      if (p.order < wrap && state.side) b = state.side * 2 * gap - p.b;
      tx = state.x + fx * p.a + rx * b + f.pushX * gathering;
      tz = state.z + fz * p.a + rz * b + f.pushZ * gathering;
      vx = hx * state.speed; vz = hz * state.speed;
      if (state.mode === "scatter" || state.mode === "rest" || state.mode === "met") most = SHOAL.dash;
    }
    // Out of the captain's body, sideways.
    if (c && !(i === state.chosen && state.mode === "met")) {
      const [cx, cz] = ahead(c.heading), dx = tx - c.x, dz = tz - c.z, along = dx * cx + dz * cz;
      const near = clamp(along, SHOAL.body[0], SHOAL.body[1]), ox = dx - cx * near, oz = dz - cz * near, d = Math.hypot(ox, oz);
      if (d < SHOAL.room) {
        const [sx, sz] = right(c.heading), sign = d > .01 ? 0 : (ox * sx + oz * sz >= 0 ? 1 : -1);
        const ux = sign ? sx * sign : ox / d, uz = sign ? sz * sign : oz / d;
        tx += ux * (SHOAL.room - d);
        tz += uz * (SHOAL.room - d);
      }
    }
    // To its place, no faster than a fish swims; then along with the shoal.
    const pull = ringed && !closing ? SHOAL.ringPull : SHOAL.pull;
    let px = (tx - f.x) * pull, pz = (tz - f.z) * pull;
    const pulled = Math.hypot(px, pz);
    if (pulled > most) { px *= most / pulled; pz *= most / pulled; }
    let mx = vx + px, mz = vz + pz;
    if (c) {
      // A fish that is nevertheless at the captain's body is carried out of it.
      const [cx, cz] = ahead(c.heading), dx = f.x - c.x, dz = f.z - c.z, near = clamp(dx * cx + dz * cz, SHOAL.body[0], SHOAL.body[1]);
      const ox = dx - cx * near, oz = dz - cz * near, d = Math.hypot(ox, oz);
      if (d < SHOAL.room * .8 && d > .01 && !(i === state.chosen && state.mode === "met")) {
        const out = Math.min(3, (SHOAL.room * .8 - d) * 7);
        mx += ox / d * out;
        mz += oz / d * out;
      }
    }
    const speed = Math.hypot(mx, mz);
    f.x += mx * dt;
    f.z += mz * dt;
    // It faces the way it swims; hardly moving, the way the shoal faces.
    // In the ring it faces the way it goes round the captain, however the captain carries the ring along.
    const rx0 = ringed && !closing && c ? mx - c.vx : mx, rz0 = ringed && !closing && c ? mz - c.vz : mz;
    const face = Math.hypot(rx0, rz0) > .35 ? Math.atan2(rx0, -rz0) : heading, swing = turnTo(f.h, face);
    f.h += Math.sign(swing) * Math.min(Math.abs(swing), SHOAL.veer * dt) * Math.min(1, .25 + Math.abs(swing) * 3);
    f.gait += (clamp(speed / SHOAL.cruise, .7, 2.2) - f.gait) * Math.min(1, dt * 4);
    const tell = tellOf(state, i);
    f.lean = tell.lean;
    f.glint = tell.glint;
    // In the ring a glint runs round the fish, against the way they turn.
    if (state.mode === "ring") {
      const round = ((i / SHOAL.count + (t - state.since) * .55 * state.spinSide) % 1 + 1) % 1;
      f.glint = shut * Math.max(0, 1 - Math.min(round, 1 - round) * 7);
    }
  });
}

function stepModes(state) {
  const t = state.clock - state.since, c = state.captain;
  if (state.mode === "scatter" && t >= SHOAL.apart + SHOAL.gather) {
    state.mode = "cruise";
    state.fish.forEach(f => { f.pushX = f.pushZ = 0; });
    state.events.push("gathered");
  } else if (state.mode === "closing" && t >= SHOAL.ringWait) {
    state.mode = "ring";
    state.since = state.clock;
    state.turn = null;
    // The ring begins where the first fish already is, and turns the way the shoal last turned.
    const f = state.fish[0];
    state.ringFrom = c ? Math.atan2(f.x - state.x, -(f.z - state.z)) : 0;
    state.spinSide = state.lastSide || 1;
    letGo(state);
    state.events.push("ring");
  } else if (state.mode === "ring" && t >= SHOAL.ring) {
    // The fish just ahead of the captain is the one that comes.
    let best = 0, score = -Infinity;
    if (c) {
      const [cx, cz] = ahead(c.heading), [sx, sz] = right(c.heading);
      state.fish.forEach((f, i) => {
        const s = (f.x - c.x) * cx + (f.z - c.z) * cz - .6 * Math.abs((f.x - c.x) * sx + (f.z - c.z) * sz);
        if (s > score) { score = s; best = i; }
      });
      state.metSide = (state.fish[best].x - c.x) * sx + (state.fish[best].z - c.z) * sz >= 0 ? 1 : -1;
    } else state.metSide = 1;
    state.chosen = best;
    state.mode = "met";
    state.since = state.clock;
    state.rounds++;
    state.speed = SHOAL.cruise;
    state.legLeft = 0; // the shoal swims off: a new leg from where it is
    state.events.push("met");
  } else if (state.mode === "met" && t >= SHOAL.met) {
    state.mode = "rest";
    state.since = state.clock;
    state.chosen = -1;
    state.events.push("released");
  } else if (state.mode === "rest" && t >= SHOAL.rest) {
    state.mode = "cruise";
    state.turns = 0;
    state.events.push("again");
  }
  // The bubble closes round the chosen fish and opens again.
  state.bubble = state.mode === "met" ? Math.min(ease(t / .7), 1 - ease((t - SHOAL.met + .6) / .6)) : 0;
}

function tick(state, captain, dt) {
  state.clock += dt;
  stepCaptain(state, captain, dt);
  stepModes(state);
  stepCompany(state, dt);
  stepCourse(state, dt);
  stepMiddle(state, dt);
  stepFish(state, dt);
}

// `captain`: { x, z, heading, pace } in the same water, or null. `pace` is the share of full thrust the stick asks for.
// Stepped in fixed ticks, so thirty and sixty frames a second give the same shoal.
// Returns what happened: "joined", "lean", "turn", "together", "missed", "left", "scattered", "gathered", "ring", "met", "released", "again".
export function stepShoal(state, captain, dt) {
  state.events.length = 0;
  state.remainder += dt;
  let ticks = Math.min(30, Math.floor(state.remainder / TICK + 1e-9));
  state.remainder -= ticks * TICK;
  if (state.remainder > TICK) state.remainder = 0;
  while (ticks-- > 0) tick(state, captain, TICK);
  return state.events;
}

// Whether this game has the water round the captain to itself: the sector for following stays away.
export const shoalNear = (state, captain) => !!captain && (state.taken || state.mode === "ring" || state.mode === "closing" || state.mode === "met" ||
  Math.hypot(captain.x - state.x, captain.z - state.z) < SHOAL.seen);

// The words. One line at a time; the hints are grandpa's, about this game and not about the animal.
export const shoalWords = Object.freeze({
  tag: "전갱이 떼", beside: "나란히 헤엄쳐요", taken: "함께 가요", lean: "곧 돌아요!",
  near: "떼 옆에서 나란히 헤엄쳐요.",
  joined: "떼가 반짝이면 같은 쪽으로 돌아요.",
  together: ["함께 돌았어요! 한 번 더.", "또 함께 돌았어요!", "떼가 선장을 둘러싸요!"],
  missed: "놓쳤어요. 다시 옆으로 붙어요.",
  released: "전갱이가 떼로 돌아가요.",
  scattered: "앗, 흩어졌어요. 옆으로 다가가요.",
  met: "전갱이를 만났어요!",
  hintTurn: "떼가 기우는 쪽으로 미리 돌아 보렴.",
  hintSide: "가운데 말고 옆에서 같이 헤엄치렴.",
});
