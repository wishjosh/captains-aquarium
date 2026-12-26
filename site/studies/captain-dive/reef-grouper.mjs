// The grouper lives out in front of its den. It bolts for the den when the
// captain comes near, and only a captain braced in its way stops it: blocked
// two or three times it is spent, and the press-and-hold opens.
import { DEN, corals, rocks, routeDepth, zAt, HALF_WIDTH } from "./reef-sea.mjs?v=kid49";
import { HIDE, blend, deltaAngle, fishBodyClear, fishBodyFloor, fishPlace, rockBlocksTrack, smooth } from "./reef-motion.mjs?v=kid49";
import { reefSizes } from "./reef-size.mjs?v=kid49";
import { BRACE, fishBlow, part, strike, touch } from "./kid-brace.mjs?v=kid49";

export const GROUPER_ID = 8;
export const DEN_RUN = Object.freeze({
  notice: 5.6, // how near the captain comes before it stops and looks to the den
  tell: 1.25, patient: .35, // the crouch, and how much longer after two escapes
  windup: 1.6, regroup: 1.9, veer: .45, // how far it backs off to run from, at first and after a block, and how far round to one side
  door: 1, // after a block it makes for the door this far to that side of its middle
  dash: 3.9, slowed: .88, weary: .24, // speed of the run; after two escapes; lost when spent
  porch: 1.5, // this near the mouth it is home
  front: [.4, .1], graze: [.12, .08], spent: .2, // what a blow costs, and when it gives up
  daze: [.62, .5], gather: .75, // seconds dizzy (more when weary), then pulling itself together
  rest: 7.5, wind: .42, // spent this long without a hold, it finds this much strength again
  berth: .42, // room it leaves round a swimmer it has seen
  nudge: 5.5, // how fast its nose moves a swimmer out of the doorway
  hide: 1.6, peek: .9, shy: 2.3, wait: 3.2, out: 1.6, roam: 5.2, // in the den, and out again
});

const body = reefSizes[GROUPER_ID];
const mouth = { x: HIDE.x, z: HIDE.z };
const inside = { x: HIDE.x, z: HIDE.z - .42 };
const gate = { x: HIDE.x, z: HIDE.z + 1.3 };
export const denDoor = Object.freeze({ x: HIDE.x, z: HIDE.z + .9 }); // where the light gathers
// The roof of the den is not in the way of a fish going in under it.
const obstacles = [...rocks.filter(rock => rock !== DEN), ...corals.map(([x, d, w, r]) => [x, zAt(d), w, r, 1.54])];
const level = (x, z) => -routeDepth(z, x) + .52;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Under the roof of the den, on the way in or out.
export const atDoor = place => place.z < gate.z && Math.abs(place.x - mouth.x) < 1.1;
export function grouperOpen(place, heading) {
  if (Math.abs(place.x) + body.width > HALF_WIDTH || place.z < mouth.z + .55) return false;
  const y = Math.max(place.y ?? -Infinity, fishBodyFloor(place, heading, body));
  return fishBodyClear({ x: place.x, y, z: place.z }, heading, body, undefined, obstacles);
}

export function newGrouper(entry, clock = 0) {
  const p = fishPlace(entry, clock), q = fishPlace(entry, clock + .05);
  return {
    mode: "roam", t: 0, clock, x: p.x, y: p.y, z: p.z, heading: Math.atan2(q.x - p.x, q.z - p.z), speed: 0,
    energy: 1, blocks: 0, misses: 0, side: 1, ghost: null, hit: null, hitAge: 0, vx: 0, vz: 0, spin: 0, nosing: false,
    drift: null, stuck: 0, squash: 0, bow: 0, lean: 0, roll: 0, daze: 0, pant: 0, beat: 1,
  };
}

// What the rest of the dive asks of a hiding fish.
export const denView = g => ({
  elapsed: g.mode === "roam" || g.mode === "tired" ? 0 : 1, ready: g.mode === "tired" && g.t >= .45,
  turning: g.mode === "tell", hidden: g.mode === "hidden", emerging: g.mode === "peek" || g.mode === "out",
  blocked: g.mode === "stun", waiting: g.mode === "berth",
});
export const weariness = g => clamp(1 - g.energy, 0, 1);

// `spare` is what a timed stretch ran over by, so that a slow frame rate keeps the same clock.
const over = (past, speed, dt) => clamp(past / Math.max(speed, .5), 0, dt); // how long ago it crossed a line it is `past` beyond
function enter(g, mode, spare = 0) {
  g.mode = mode;
  g.t = spare;
  g.from = { x: g.x, y: g.y, z: g.z, heading: g.heading };
}

// Turn as far as the body has room to. Against rock it shoves off as it comes round.
function face(g, to, share) {
  const gap = deltaAngle(g.heading, to) * share;
  if (Math.abs(gap) < 1e-5) return;
  for (const part of [1, .5, .2]) {
    if (!grouperOpen(g, g.heading + gap * part)) continue;
    g.heading += gap * part;
    return;
  }
  if (atDoor(g)) return;
  const heading = g.heading + gap * .5;
  for (const reach of [.02, .05, .1]) {
    for (let i = 0; i < 8; i++) {
      const x = g.x + reach * Math.sin(i * Math.PI / 4), z = g.z + reach * Math.cos(i * Math.PI / 4);
      if (!grouperOpen({ x, y: g.y, z }, heading)) continue;
      g.x = x;
      g.z = z;
      g.heading = heading;
      return;
    }
  }
}
// Should rock ever hold the body, slip out by the shortest way.
function free(g) {
  if (atDoor(g) || grouperOpen(g, g.heading)) return;
  for (const reach of [.06, .15, .3, .6, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = g.x + reach * Math.sin(i * Math.PI / 6), z = g.z + reach * Math.cos(i * Math.PI / 6);
      if (!grouperOpen({ x, y: g.y, z }, g.heading)) continue;
      g.x = x;
      g.z = z;
      if (g.from) Object.assign(g.from, { x, z });
      return;
    }
  }
}

// The cheapest way on: towards the goal, clear of rock and of the swimmer as
// last seen, with a lean to the side already chosen.
function course(g, to, ghost, side) {
  const want = Math.atan2(to.x - g.x, to.z - g.z), length = far(g, to);
  let best = Infinity, pick = want;
  // Nearest the straight line first: a turn of `turn` steps costs .07 a step at the least.
  for (let turn = 0; turn <= 8 && .07 * turn < best; turn++) {
    for (const i of turn ? [-turn, turn] : [0]) {
      const angle = want + i * Math.PI / 16, x = Math.sin(angle), z = Math.cos(angle);
      let cost = .11 * turn - .04 * side * i + .06 * Math.abs(deltaAngle(g.heading, angle));
      if (ghost) {
        const along = (ghost.x - g.x) * x + (ghost.z - g.z) * z;
        const pass = (ghost.z - g.z) * x - (ghost.x - g.x) * z, off = Math.abs(pass);
        if (along > -.2 && along < length + .3 && off < ghost.r) cost += 1.2 + 4 * (1 - off / ghost.r);
        // The side it showed is the side it takes.
        if (side && along > .3 && pass * side < 0) cost += 3;
      }
      for (const reach of [.7, 1.5]) {
        if (reach > length + .2 || cost >= best) break;
        if (!grouperOpen({ x: g.x + x * reach, y: g.y, z: g.z + z * reach }, angle)) cost += reach < 1 ? 6 : 2.5;
      }
      if (cost < best) {
        best = cost;
        pick = angle;
      }
    }
  }
  return pick;
}

// Swim on: turn towards the course, gather or lose way, and never into rock.
function swim(g, to, speed, dt, { ghost = null, side = 0, turn = 3.4, gain = 14 } = {}) {
  const aim = course(g, to, ghost, side);
  const gap = deltaAngle(g.heading, aim);
  face(g, g.heading + clamp(gap, -turn * dt, turn * dt), 1);
  const wish = speed * (1 - .7 * smooth((Math.abs(gap) - .5) / 1.2));
  g.speed += clamp(wish - g.speed, -18 * dt, gain * dt);
  return advance(g, Math.sin(g.heading) * g.speed * dt, Math.cos(g.heading) * g.speed * dt, dt);
}

// Tail first, away from where it means to go, as far as `reach` from where it began.
// Held up by rock, it catches up at a swim once there is room, not in a jump.
function backOff(g, aim, reach, dt) {
  let x = g.from.x - Math.sin(aim) * reach, z = g.from.z - Math.cos(aim) * reach;
  const d = Math.hypot(x - g.x, z - g.z), share = Math.min(1, 6 * dt / (d || 1));
  x = g.x + (x - g.x) * share;
  z = g.z + (z - g.z) * share;
  if (!grouperOpen({ x, y: g.y, z }, g.heading)) return;
  g.x = x;
  g.z = z;
}

function settleDepth(g, dt, sink = 0) {
  const floor = fishBodyFloor(g, g.heading, body);
  g.y += (Math.max(level(g.x, g.z) - sink, floor) - g.y) * blend(5, dt);
  g.y = Math.max(g.y, floor);
}

// Move if the water is open: whole, or along either axis, or not at all.
function advance(g, dx, dz, dt) {
  for (const [x, z] of [[dx, dz], [dx, 0], [0, dz], [dx * .4, dz * .4]]) {
    if ((!x && !z) || !grouperOpen({ x: g.x + x, y: g.y, z: g.z + z }, g.heading)) continue;
    g.x += x;
    g.z += z;
    g.stuck = 0;
    return true;
  }
  g.stuck += dt;
  g.speed = 0;
  return false;
}

function clearWay(g, to, p) {
  if (!p) return true;
  // The swimmer must not stand in the last stretch to the mouth.
  const reach = BRACE.radius + body.width + .05;
  const dx = to.x - g.x, dz = to.z - g.z, length = dx * dx + dz * dz || 1;
  const t = clamp(((p.x - g.x) * dx + (p.z - g.z) * dz) / length, 0, 1);
  return Math.hypot(p.x - g.x - dx * t, p.z - g.z - dz * t) >= reach;
}

function remember(g, p) {
  g.ghost = p ? { x: p.x, z: p.z, r: BRACE.radius + body.width + DEN_RUN.berth } : null;
  if (!p) return;
  // Take the side it was thrown to, unless rock closes the way round the swimmer there.
  const dx = mouth.x - g.x, dz = mouth.z - g.z, length = Math.hypot(dx, dz) || 1;
  const heading = Math.atan2(dx, dz), reach = g.ghost.r + .15;
  const open = side => [0, 1.2].every(before => grouperOpen({
    x: p.x + (side * dz * reach - dx * before) / length, y: g.y, z: p.z - (side * dx * reach + dz * before) / length }, heading));
  if (!open(g.side) && open(-g.side)) g.side = -g.side;
  // The side of the door it will make for.
  const west = Math.sign(g.side * dz) || g.side;
  g.door = { x: gate.x + west * DEN_RUN.door, z: gate.z };
}

function toDen(g, p, dt, speed) {
  const near = far(g, mouth) <= DEN_RUN.porch;
  // Only a braced swimmer keeps it out of its own door.
  if (near && (clearWay(g, inside, p) || !p.guard?.on)) {
    enter(g, "enter", over(DEN_RUN.porch - far(g, mouth), g.speed, dt));
    return "enter";
  }
  // Straight for the door: the middle of it at first, and after a block the
  // side of it that it backed off towards. It does not steer round a swimmer:
  // whoever stands on that line stops it. Only one it has just scraped past
  // is given room.
  const door = g.door ?? gate;
  const to = near || far(g, door) < .5 ? mouth : door;
  const shoulder = g.slip > 0 ? g.ghost : null;
  swim(g, to, speed, dt, { ghost: shoulder, side: shoulder ? g.side : 0 });
  if (g.stuck > .7) {
    // Nothing gives on this line: the middle of the door after all.
    g.door = null;
    g.stuck = 0;
  }
  return null;
}

// One step of the fish. `p` is the swimmer in the same water (or null), `wary`
// whether the fish may react to them. The swimmer is moved out of the fish's
// body here; a blow comes back as { type: "front" | "graze", hit } for the
// dive to answer with the brace, the sound and the sand.
// The dive steps it finely; anyone stepping it coarsely gets the same fish, in halves.
export function stepGrouper(g, entry, p, dt, wary = true) {
  if (dt <= .025) return step(g, entry, p, dt, wary);
  const first = stepGrouper(g, entry, p, dt / 2, wary), second = stepGrouper(g, entry, p, dt / 2, wary);
  return first?.hit ? first : second?.hit ? second : first ?? second;
}

function step(g, entry, p, dt, wary) {
  g.t += dt;
  g.clock += dt;
  let event = null;
  const tired = weariness(g);
  const runSpeed = DEN_RUN.dash * (1 - DEN_RUN.weary * tired) * (g.misses >= 2 ? DEN_RUN.slowed : 1);
  const sees = wary && p && far(g, p) <= DEN_RUN.notice && !rockBlocksTrack(p, g);
  if (g.hit) g.hitAge += dt;
  g.beat = 1;
  let crouch = 0, lean = 0;

  if (g.mode === "roam") {
    const home = fishPlace(entry, g.clock), ahead = fishPlace(entry, g.clock + .05);
    if (g.drift) {
      // Ease back on to the round from wherever it came out.
      const fade = Math.exp(-1.8 * dt);
      g.drift.x *= fade;
      g.drift.y *= fade;
      g.drift.z *= fade;
      if (Math.hypot(g.drift.x, g.drift.z) < .01) g.drift = null;
    }
    const x = home.x + (g.drift?.x ?? 0), z = home.z + (g.drift?.z ?? 0);
    g.heading += deltaAngle(g.heading, Math.atan2(ahead.x - home.x, ahead.z - home.z)) * blend(g.drift ? 3 : 8, dt);
    g.x = x;
    g.z = z;
    g.y = home.y + (g.drift?.y ?? 0);
    g.speed = 0;
    if (sees) {
      enter(g, "tell");
      event = "notice";
    }
  } else if (g.mode === "tell") {
    const length = DEN_RUN.tell + (g.misses >= 2 ? DEN_RUN.patient : 0);
    const aim = Math.atan2(gate.x - g.x, gate.z - g.z), gap = deltaAngle(g.heading, aim);
    face(g, aim, blend(6, dt));
    // The head comes round first, then the body gathers itself.
    lean = clamp(gap * .9, -.8, .8);
    crouch = smooth((g.t - .32) / .5);
    // Back off to spring from.
    backOff(g, aim, DEN_RUN.windup * smooth((g.t - .4) / (length - .55)), dt);
    settleDepth(g, dt, .14 * crouch);
    g.beat = 1 + 1.9 * crouch;
    if (g.t >= length) {
      enter(g, "dash", g.t - length);
      g.ghost = g.door = null;
      event = "dash";
    }
  } else if (g.mode === "dash") {
    g.beat = 2.8;
    settleDepth(g, dt);
    event = toDen(g, p, dt, runSpeed);
  } else if (g.mode === "stun") {
    // Thrown back, turning as it goes, then dizzy for a moment.
    const slow = Math.exp(-4.6 * dt), travel = (1 - slow) / 4.6;
    if (!advance(g, g.vx * travel, g.vz * travel, dt)) g.vx = g.vz = 0;
    g.vx *= slow;
    g.vz *= slow;
    face(g, g.heading + g.spin * travel, 1);
    g.spin *= slow;
    g.speed = 0;
    settleDepth(g, dt, .1);
    g.beat = .6;
    const daze = DEN_RUN.daze[0] + DEN_RUN.daze[1] * tired;
    g.dazeFor = daze;
    if (g.t >= daze) {
      if (g.energy <= DEN_RUN.spent) {
        enter(g, "tired");
        event = "tired";
      } else {
        enter(g, "gather", g.t - daze);
        remember(g, p);
      }
    }
  } else if (g.mode === "gather") {
    // Pull itself together: a shake, then the nose to the side it will take.
    const dx = mouth.x - g.x, dz = mouth.z - g.z;
    const round = Math.atan2(dx, dz) + (g.ghost ? g.side * .55 : 0);
    face(g, round, blend(7, dt));
    lean = g.side * .45 * smooth(g.t / .2) + .5 * Math.sin(g.t * 30) * (1 - smooth(g.t / .25));
    crouch = .5 * smooth(g.t / DEN_RUN.gather);
    // And back off again for room to run, out to the side it means to pass on.
    const away = Math.atan2(dx, dz) - (g.ghost ? g.side * DEN_RUN.veer : 0);
    backOff(g, away, DEN_RUN.regroup * smooth((g.t - .12) / (DEN_RUN.gather - .18)), dt);
    settleDepth(g, dt);
    g.beat = 2;
    if (g.t >= DEN_RUN.gather) {
      enter(g, "dash", g.t - DEN_RUN.gather);
      event = "dash";
    }
  } else if (g.mode === "tired") {
    // Back off from the den and get its breath, mouth working.
    const away = Math.atan2(g.x - mouth.x, g.z - mouth.z);
    const room = far(g, mouth), near = p ? far(g, p) : Infinity;
    const backing = (room < 4.9 || near < 2.5) && g.t < 2.4 ? .95 * smooth(g.t / .3) * dt : 0;
    face(g, away + Math.PI, blend(2.5, dt));
    // Tail first, round whatever rock is behind it.
    if (backing) for (const bend of [0, .7, -.7, 1.3, -1.3]) {
      if (advance(g, Math.sin(away + bend) * backing, Math.cos(away + bend) * backing, dt)) break;
    }
    g.speed = 0;
    settleDepth(g, dt, .2);
    g.beat = .7;
    if (g.t >= DEN_RUN.rest) {
      // Left alone it finds a second wind.
      g.energy = DEN_RUN.wind;
      enter(g, "gather");
      remember(g, p);
      event = "wind";
    }
  } else if (g.mode === "enter") {
    const u = smooth(g.t / .36), { from } = g;
    g.x = from.x + (inside.x - from.x) * u;
    g.z = from.z + (inside.z - from.z) * u;
    g.y = from.y - .65 * u;
    g.heading = from.heading + deltaAngle(from.heading, Math.atan2(inside.x - from.x, inside.z - from.z)) * smooth(g.t / .2);
    g.beat = 2.4;
    if (g.t >= .36) {
      enter(g, "hidden", g.t - .36);
      g.misses++;
      g.energy = 1;
      g.blocks = 0;
      g.hit = g.ghost = null;
      event = "missed";
    }
  } else if (g.mode === "hidden") {
    if (g.t >= DEN_RUN.hide) {
      enter(g, "peek", g.t - DEN_RUN.hide);
      g.heading = 0;
      event = "peek";
    }
  } else if (g.mode === "peek") {
    // Nose out, looking. With the swimmer at the door it waits a while longer.
    const out = smooth(g.t / .5);
    g.x = mouth.x + .12 * Math.sin(g.t * 1.7);
    g.z = inside.z + .62 * out;
    g.y = level(mouth.x, gate.z) - .65 + .2 * out;
    g.heading = .22 * Math.sin(g.t * 1.3);
    g.beat = .7;
    const close = p && far(p, mouth) < DEN_RUN.shy;
    if (g.t >= DEN_RUN.peek && (!close || g.t >= DEN_RUN.wait)) {
      enter(g, "out", close ? 0 : g.t - DEN_RUN.peek);
      event = "out";
    }
  } else if (g.mode === "out") {
    // Out past the door, with a wide berth round the swimmer, and back to its round.
    const home = fishPlace(entry, g.clock);
    const ghost = p ? { x: p.x, z: p.z, r: BRACE.radius + body.width + .7 } : null;
    const door = g.z < gate.z - .05;
    if (door) {
      // Straight out from under the roof before it turns for home.
      g.heading += deltaAngle(g.heading, 0) * blend(4, dt);
      g.speed += clamp(DEN_RUN.out - g.speed, -18 * dt, 6 * dt);
      g.stuck = 0;
      g.x += Math.sin(g.heading) * g.speed * dt;
      g.z += Math.cos(g.heading) * g.speed * dt;
    } else swim(g, home, DEN_RUN.out, dt, { ghost, side: g.side, turn: 2.2, gain: 5 });
    settleDepth(g, dt);
    const out = far(g, mouth);
    if (far(g, home) < .3) {
      enter(g, "roam");
      g.drift = { x: g.x - home.x, y: g.y - home.y, z: g.z - home.z };
    } else if (sees && out >= DEN_RUN.roam) {
      enter(g, "tell", over(out - DEN_RUN.roam, g.speed, dt));
      event = "notice";
    }
  }

  // The two bodies. A fish at speed strikes; otherwise each just keeps out of the other.
  const solid = !["hidden", "enter"].includes(g.mode);
  // It noses out against a swimmer who came to the door while it was hidden:
  // that one is eased aside, never thrown, until the two are first apart.
  if (g.mode === "peek") g.nosing = true;
  else if (!solid || g.mode === "dash") g.nosing = false;
  if (p && solid) {
    g.slip = Math.max(0, (g.slip || 0) - dt);
    const hit = g.mode === "dash" && !g.slip ? strike(g, g.heading, g.speed, body, p, g.side) : null;
    if (hit?.kind === "brush") {
      // Nobody braced in its way: it shoulders past and loses nothing.
      g.side = hit.side;
      g.speed *= .8;
      g.ghost = { x: p.x, z: p.z, r: BRACE.radius + body.width + .15 };
      g.slip = .7;
      g.lane = null;
      event = { type: "brush", hit };
    } else if (hit) {
      const full = hit.kind === "front", cost = full ? DEN_RUN.front : DEN_RUN.graze;
      g.energy = Math.max(0, g.energy - cost[0] - cost[1] * hit.power);
      g.hit = hit;
      g.hitAge = 0;
      g.side = hit.side;
      g.blocks++;
      const hx = Math.sin(g.heading), hz = Math.cos(g.heading), lx = hz, lz = -hx;
      if (full || g.energy <= DEN_RUN.spent) {
        // Stopped: back off the swimmer and away to one side.
        const back = 5.6 + 3.4 * hit.power, aside = 3.2 + 2.2 * hit.power;
        g.vx = -hx * back + lx * hit.side * aside;
        g.vz = -hz * back + lz * hit.side * aside;
        g.spin = hit.side * (2.4 + 1.4 * hit.power);
        enter(g, "stun");
      } else {
        // Scraped: knocked off its line, slower, still going.
        face(g, g.heading + hit.side * (.3 + .25 * (1 - Math.abs(hit.off))), 1);
        g.speed *= .55;
        g.ghost = { x: p.x, z: p.z, r: BRACE.radius + body.width + .15 };
        // It shoulders past: no second blow from the same pass.
        g.slip = .7;
        g.lane = null;
      }
      event = { type: hit.kind, hit };
    }
    // A swimmer held by rock gives no more: then the fish gives, where it has room.
    const left = part(g, g.heading, body, p, undefined, g.nosing ? DEN_RUN.nudge * dt : Infinity);
    if (g.nosing && g.mode !== "peek" && touch(g, g.heading, body, p).gap >= -.01) g.nosing = false;
    if ((left.x || left.z) && !g.nosing && !atDoor(g) && grouperOpen({ x: g.x + left.x, y: g.y, z: g.z + left.z }, g.heading)) {
      g.x += left.x;
      g.z += left.z;
    }
  }
  // Going in past a swimmer who is in the doorway, it eases them aside.
  if (p && g.mode === "enter") part(g, g.heading, body, p, undefined, DEN_RUN.nudge * dt);
  // Every move above was into open water; only a fish put down by other hands needs looking at.
  if (solid && g.mode !== "peek" && (g.loose || g.drift)) {
    free(g);
    g.loose = false;
  }

  // The pose over its swimming.
  const blow = fishBlow(g.hit, g.hitAge, g.dazeFor);
  const spent = g.mode === "tired" ? 1 : 0;
  g.pant += (spent - g.pant) * blend(4, dt);
  g.squash = blow.squash + .42 * crouch - (g.mode === "dash" ? .12 * smooth(g.speed / 2) : 0);
  g.bow = blow.bow;
  g.lean = lean;
  g.roll = blow.roll + (g.mode === "gather" ? g.side * .22 : 0) + .16 * g.pant * Math.sin(g.clock * 2.1);
  g.daze = blow.daze;
  if (g.hit && g.hitAge > 2) g.hit = null;
  return event;
}

// The way it is about to run, as it will with nobody braced in it: every
// stretch of the run to come, from where it starts to inside the den, just
// under its belly. The light in the water shows this, so it is the run
// itself, taken ahead of time. Stopped by a swimmer, it already knows which
// way it will go next: that shows from the moment of the blow.
export const running = g => g.mode === "tell" || g.mode === "gather" || g.mode === "dash";
export const minded = g => running(g) || g.mode === "stun";
export function denLane(g, entry, p = null) {
  if (!minded(g) || (g.mode === "stun" && g.energy <= DEN_RUN.spent)) return g.lane = null;
  if (g.lane && g.laneOf === g.from) return g.lane;
  const ahead = { ...g, from: { ...g.from }, ghost: g.ghost && { ...g.ghost }, door: g.door && { ...g.door }, hit: null, drift: null, lane: null };
  const points = [], under = body.below + .08;
  for (let i = 0; i < 400 && minded(ahead); i++) {
    // Where the swimmer stands settles the side it takes; after that the way is its own.
    step(ahead, entry, ahead.mode === "stun" && p ? { ...p } : null, .025, false);
    if (ahead.mode === "dash" && (!points.length || far(points.at(-1), ahead) > .3)) points.push({ x: ahead.x, y: ahead.y - under, z: ahead.z });
  }
  if (ahead.mode === "enter") points.push({ x: ahead.x, y: ahead.y - under, z: ahead.z }, { x: inside.x, y: ahead.y - under, z: inside.z });
  // A new run, or the same one seen again from further along?
  const last = g.lane?.at(-3), now = points.at(-3);
  if (!last || !now || far(last, now) > .3) g.laneRun = (g.laneRun ?? 0) + 1;
  g.laneOf = g.from;
  return g.lane = points;
}

// After a hold that did not finish: it shakes free where the bubble left it.
export function releaseGrouper(g, place, heading, p, fresh = false) {
  g.x = place.x;
  g.y = place.y;
  g.z = place.z;
  g.heading = heading;
  g.speed = 0;
  g.energy = fresh ? 1 : DEN_RUN.wind;
  g.blocks = 0;
  g.hit = null;
  g.loose = true;
  enter(g, "gather");
  remember(g, p);
}

// Before a chase that begins at a place of its own, it waits there and minds
// no one. Unwatched it is simply there; watched, it swims over.
export function berthGrouper(g, place, dt, watched) {
  g.t += dt;
  g.clock += dt;
  if (g.mode !== "berth") {
    enter(g, "berth");
    g.energy = 1;
    g.blocks = g.stuck = 0;
    g.hit = g.ghost = g.drift = null;
  }
  if (!watched || far(g, place) < .08 || g.stuck > .7) {
    g.x = place.x;
    g.z = place.z;
    g.speed = 0;
    g.heading = watched ? g.heading + deltaAngle(g.heading, 0) * blend(4, dt) : 0;
  } else swim(g, place, DEN_RUN.out, dt, { turn: 2.2, gain: 5 });
  g.y = watched ? g.y + (place.y - g.y) * blend(3, dt) : place.y;
  g.pant *= 1 - blend(4, dt);
  g.squash = g.bow = g.lean = g.roll = g.daze = 0;
  g.beat = 1;
}

// The open sand of its yard, from the den mouth out past its round to where
// it backs off to run: 1 in the middle, 0 beyond the rim. The bed is drawn from this.
// To the south it fades out before the lip of the slope, which would cut it off in a line.
export function yardSand(x, z) {
  const rim = Math.hypot((x - 10.6) / 3.5, (z + 98.6) / (z > -98.6 ? 3 : 5.2)) + .07 * Math.sin(x * 1.9 + z * .8);
  return 1 - smooth((rim - .52) / .48);
}

// During the hold its warning is a short run for the den: as far that way as
// the rock lets its body go from where it is.
export function denPull(g) {
  const dx = mouth.x - g.x, dz = mouth.z - g.z, length = Math.hypot(dx, dz) || 1;
  const x = dx / length, z = dz / length, heading = Math.atan2(dx, dz);
  // It shakes its head as it pulls: room for that too.
  const fits = (place, facing) => [-.17, 0, .17].every(sway => grouperOpen(place, facing + sway));
  const turned = fits(g, heading);
  let travel = 0;
  for (let reach = .1; reach <= .921; reach += .1) {
    const place = { x: g.x + x * reach, y: g.y, z: g.z + z * reach };
    if (!fits(place, turned ? heading : g.heading) || far(place, mouth) < DEN_RUN.porch) break;
    travel = reach;
  }
  return { x, z, travel, heading: turned ? heading : g.heading };
}
// How much of that run keeps it inside the bubble's reach of a swimmer who,
// held up by a rock, cannot follow.
export function pullRoom(fish, pull, captain, reach = 3.85) {
  // Measured as the fan shows it: on the swimmer's own level, along the line of sight.
  const lift = ((captain.y ?? 0) - (fish.y ?? captain.y ?? 0) - .28) * 13 / 13.6;
  for (let travel = pull.travel; travel > 0; travel -= .05) {
    if (Math.hypot(fish.x + pull.x * travel - captain.x, fish.z + pull.z * travel + lift - captain.z) <= reach) return travel;
  }
  return 0;
}
