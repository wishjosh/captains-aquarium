// How the people of Palau keep Jin company, reckoned without a page and without a drawing. On the sand and in the boat they look first and turn after,
// and they never come to a stop looking past him. In the lake Sils swims beside him, by strokes of her own.
import { newSwimmer, swimOn, stirs } from "./palau-swim-rules.mjs?v=kid74";
import { newWater, strike, stepWater } from "./palau-ripple-rules.mjs?v=kid74";
import { halfWidth, middle, keepAfloat } from "./palau-lake.mjs?v=kid74";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), { abs, hypot, sign, PI } = Math;
export const near = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---- Standing: the head, then the body ----
// `look`: how far the head and the shoulders go round by themselves. `off`: from here the body comes after them at once; `late`: a smaller turn is made
// up for after this long. `close`: whoever is this near is faced squarely. `spin`: how fast a body goes round, `gather`: how quickly it gets there.
export const STANCE = Object.freeze({ look: 1.1, off: .5, late: .9, first: .14, square: .1, close: 2.4, spin: 2.7, gather: 11 });
// Angles as a node is turned: 0 looks to the front (+z), a quarter to +x. `look` is told from the body.
export const newStance = (turn = 0) => ({ turn, look: 0, spin: 0, turning: false, late: 0 });
// `to`: the way to what is looked at, `body`: the way the body is to stand, if that is another. `slow`: an old woman takes her time.
export function stand(s, to, dt, { body = to, far = 0, slow = 1 } = {}) {
  const rest = near(body - s.turn);
  s.late = abs(rest) > STANCE.square ? s.late + dt : 0;
  if (s.late > (abs(rest) > STANCE.off || far < STANCE.close ? STANCE.first : STANCE.late)) s.turning = true;
  if (s.turning) {
    // Whoever goes all the way round them is followed all the way round, not lost and picked up on the other side.
    const way = abs(rest) > 2.5 && s.spin * rest < 0 && abs(s.spin) > .4 ? rest + sign(s.spin) * 2 * PI : rest, most = STANCE.spin * slow;
    s.spin += clamp(clamp(way * 3.6, -most, most) - s.spin, -STANCE.gather * dt, STANCE.gather * dt);
    s.turn = near(s.turn + s.spin * dt);
    if (abs(near(body - s.turn)) < .03 && abs(s.spin) < .3) s.turning = false;
  } else s.spin = 0;
  const side = near(to - s.turn);
  s.look = abs(side) > 2.2 && abs(s.spin) > .4 ? sign(s.spin) * STANCE.look : clamp(side, -STANCE.look, STANCE.look);
  return s;
}

// ---- Swimming beside him ----
// `bank`: how far she keeps from the rock, so that her feet stay out of it when she turns round there.
// `rate`: her strokes are a little longer than his, so that the two never fall into one beat. `side`, `back`: where she keeps, from him.
export const BESIDE = Object.freeze({ rate: .9, side: 2.3, back: .7, behind: 3.3, apart: 1.6, ring: .42, glide: 1.8, bank: 1.4 });
const clear = p => keepAfloat(p, BESIDE.bank);
export const newFriend = (x, z, heading) => Object.assign(newSwimmer(x, z, heading), { side: 1, water: newWater(), wayX: 0, wayZ: 0, still: 9, glide: 0 });
// Where she would be: on the side with more room, a little behind. Coming over from the other side she goes round behind his feet.
function berth(f, him, sun) {
  const off = him.x - middle(him.z), room = halfWidth(him.z) - BESIDE.bank;
  if (abs(off) > 1.6) f.side = off > 0 ? -1 : 1;
  const x = clamp(him.x + f.side * BESIDE.side, middle(him.z) - room, middle(him.z) + room);
  if ((f.x - him.x) * f.side > 1.2) return { x, z: him.z - sun * BESIDE.back, wait: 1.2 };
  return { x: (him.z - f.z) * sun > 2.5 ? x : f.x, z: him.z - sun * BESIDE.behind, wait: .3 };
}
export function placeFriend(him, sun) {
  const f = newFriend(him.x, him.z, sun > 0 ? PI : 0);
  f.x = him.x + 9;
  berth(f, him, sun);
  f.x = clamp(him.x + f.side * BESIDE.side, middle(him.z) - halfWidth(him.z) + BESIDE.bank, middle(him.z) + halfWidth(him.z) - BESIDE.bank);
  f.z = him.z - sun * BESIDE.back;
  clear(f);
  Object.assign(f, { fromX: f.x, fromZ: f.z });
  return f;
}
// How near two swimmers come to one another, from hands to feet, and which way she has to give.
function closest(f, him) {
  let least = Infinity, x = 0, z = 0;
  for (const a of [-1.2, -.4, .4, 1.2]) for (const b of [-1.2, -.4, .4, 1.2]) {
    const dx = f.x + Math.sin(f.heading) * a - him.x - Math.sin(him.heading) * b, dz = f.z - Math.cos(f.heading) * a - him.z + Math.cos(him.heading) * b, far = hypot(dx, dz);
    if (far < least) { least = far; x = dx; z = dz; }
  }
  return { least, x, z };
}
// `him`: the swimmer of palau-swim-rules.mjs. What she stirs is kept in `f.water`, apart from his: the jellyfish never hear of it.
// `talking`: she turns farther to him as she floats.
export function swimBeside(f, him, sun, dt, talking = false) {
  const to = berth(f, him, sun), ease = 1 - Math.exp(-4 * dt);
  // His way without the surge of each stroke, and how far she has fallen behind. A little ahead of him she only waits; to come over she lets him pass.
  f.wayX += (him.vx - f.wayX) * ease;
  f.wayZ += (him.vz - f.wayZ) * ease;
  const ahead = (f.z - to.z) * sun, gapX = to.x - f.x, gapZ = ahead > 0 ? -sun * Math.max(0, ahead - to.wait) : to.z - f.z;
  const short = Math.max(0, hypot(gapX, gapZ) - .5) / (hypot(gapX, gapZ) || 1) * .85, x = f.wayX + gapX * short, away = f.wayZ + gapZ * short;
  // She turns back only if he does; else she waits for him where she is.
  const z = away * sun < 0 && f.wayZ * sun > -.6 && ahead < 7 ? 0 : away, speed = hypot(x, z);
  const go = speed > (f.stroke ? .4 : .7);
  // Out in front of him she lets her legs hang and soon lies still.
  if (!go && !f.stroke && ahead > 0) { const k = Math.exp(-2 * dt); f.vx *= k; f.vz *= k; }
  // Her strokes being fewer, she glides a little farther on each when he draws away.
  f.glide += (Math.min(BESIDE.glide, Math.max(0, -ahead - .3) * .8) * f.cruise - f.glide) * ease;
  f.rideX = him.rideX / BESIDE.rate + Math.sin(f.heading) * f.glide;
  f.rideZ = him.rideZ / BESIDE.rate - Math.cos(f.heading) * f.glide;
  const strokes = swimOn(f, go ? { mode: "walk", x: x / speed, z: z / speed, speed: clamp(speed / 3.1, .34, 1.2) } : { mode: "idle", x: 0, z: 0, speed: 0 }, dt * BESIDE.rate, 0, clear);
  for (let i = 0; i < strokes; i++) { const ring = strike(f.water, f.x, f.z, f.push); ring.power = Math.min(BESIDE.ring, ring.power); }
  stepWater(f.water, dt, stirs(f));
  f.still = f.stroke ? 0 : f.still + dt;
  // Floating she comes round to lie along the lake, a little toward him, and gives way when he comes at her.
  if (f.still > .4) {
    const along = sun > 0 ? PI : 0, side = near(Math.atan2(him.x - f.x, f.z - him.z) - along), most = talking ? .75 : .35;
    f.heading += near(along + clamp(side, -most, most) - f.heading) * (1 - Math.exp(-(talking ? 1.4 : .7) * dt));
  }
  const { least, x: ox, z: oz } = closest(f, him);
  if (least < BESIDE.apart) {
    const give = (BESIDE.apart - least) * (1 - Math.exp(-7 * dt)), k = give / (least || 1);
    f.x += ox * k;
    f.z += oz * k;
    // Between him and the bank there is no room to the side: she lets him go by.
    if (clear(f)) f.z -= sign(him.vz || 1) * give;
  }
  return f;
}
