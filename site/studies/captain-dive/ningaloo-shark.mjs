// The whale shark of Ningaloo as the rules know it: the outline of its body, the band of water it wants free about it, how it swims,
// how it shows that someone is too close, and how it goes down into the deep. No page, no drawing: later chapters build on this file.
// It always swims north (-z, up the screen). Along the body a place is `u`: 0 at the snout, 1 at the tips of the tail; below 0 is
// ahead of it and above 1 behind it. `side` is 1 on its right (east) and -1 on its left (west).
import { SWIM } from "./yaeyama-sea.mjs?v=kid74";

const { PI, abs, min, max, sin, cos, hypot, exp } = Math;
const clamp = (v, low, high) => max(low, min(high, v)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const toward = (now, goal, rate, dt) => now + (goal - now) * (1 - exp(-rate * dt));

// ---- The body ----
// `long`: from snout to tail, some eight and a half times the captain. `deep`: how far under the water its middle swims.
export const SHARK = Object.freeze({ long: 16.6, deep: -1.9, pace: 1.55, rise: 6.4, from: -9 });
// Half its width along the body, in lengths. The head is broad and blunt; behind the gills it narrows all the way to the tail.
const WIDTH = [[0, .066], [.01, .08], [.03, .092], [.075, .099], [.13, .101], [.2, .099], [.28, .093], [.36, .084], [.45, .072], [.55, .058], [.65, .044], [.75, .031], [.82, .021], [.88, .013], [1, .008]];
// How high its back and how deep its belly are, from its middle line. The head is flat, the body behind it rounder.
export const TOP = [[0, .02], [.01, .028], [.03, .036], [.075, .045], [.13, .054], [.2, .064], [.28, .071], [.36, .072], [.45, .068], [.55, .057], [.65, .044], [.75, .032], [.82, .023], [.88, .017], [.94, .008]];
export const BELLY = [[0, .022], [.01, .034], [.03, .043], [.075, .051], [.13, .059], [.2, .067], [.3, .073], [.4, .071], [.5, .061], [.6, .047], [.7, .034], [.8, .022], [.88, .016], [.94, .007]];
export function along(list, u) {
  if (u <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (u <= list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return mix(p, q, (u - a) / (b - a)); }
  return list.at(-1)[1];
}
export const halfWidth = u => along(WIDTH, clamp(u, 0, 1)) * SHARK.long;
// What one keeps clear of: the body, and its breast fins, which stand out behind the gills.
export const reach = u => halfWidth(u) + .062 * SHARK.long * ease(.2, .33, u) * ease(.56, .42, u);

// ---- The band of water ----
// Three parts from head and body, four from the sweeping tail: the distances asked for at Ningaloo, in the game's own measure.
// Ahead of the snout the free water is longest, for that is its way.
export const BAND = Object.freeze({ body: 2.1, tail: 2.8, ahead: 3.6 });
export const needAt = u => u < 0 ? mix(BAND.body, BAND.ahead, ease(0, -.12, u)) : mix(BAND.body, BAND.tail, ease(.6, .84, u));
/** Where someone is beside the shark: { u, side, gap (to its body), need (the band there), close: 0 outside the band, 1 at its skin }. */
export function beside(shark, p) {
  const dx = p.x - shark.x, u = (p.z - shark.z) / SHARK.long + .5, off = max(0, abs(dx) - reach(u));
  const gap = u < 0 ? hypot(off, u * SHARK.long) : u > 1 ? hypot(off, (u - 1) * SHARK.long) : off, need = needAt(u);
  return { u, dx, side: dx < 0 ? -1 : 1, gap, need, close: clamp((need - gap) / need, 0, 1) };
}
// The line of the band round the body, for drawing it: [across, u], from ahead of the snout down one side and back up the other.
export function bandLine(steps = 44) {
  const half = [], corner = (from, a) => {
    // Round a corner of the snout or the tail: as far out as is asked for just there.
    let far = needAt(from);
    for (let i = 0; i < 9; i++) far = needAt(from - cos(a) * far / SHARK.long);
    return [reach(from) + sin(a) * far, from - cos(a) * far / SHARK.long];
  };
  for (let i = 0; i < 4; i++) half.push([i / 4 * reach(0), corner(0, 0)[1]]);
  for (let i = 0; i <= 10; i++) half.push(corner(0, i / 10 * PI / 2));
  for (let i = 1; i < steps; i++) { const u = i / steps; half.push([reach(u) + needAt(u), u]); }
  for (let i = 10; i <= 20; i++) half.push(corner(1, i / 10 * PI / 2));
  half.push([0, corner(1, PI)[1]]);
  return [...half, ...half.slice(1, -1).reverse().map(([x, u]) => [-x, u])];
}
// Nobody swims into its body: a place inside is moved out to its skin.
export const SKIN = .55;
export function keepOff(shark, p) {
  if (shark.y < -4.2) return false; // it is still far below
  const at = beside(shark, p);
  if (at.u < 0 || at.u > 1 || at.gap >= SKIN) return false;
  p.x = shark.x + at.side * (reach(at.u) + SKIN);
  return true;
}

// ---- How it swims ----
// One slow wave runs from the head to the tail; the tail goes farthest. The model bends by the same numbers.
export const WAVE = Object.freeze({ still: .005, tail: .083, power: 2.3, lag: 4.4, beat: 1.42 });
export const swing = u => WAVE.still + WAVE.tail * Math.pow(max(u, 0), WAVE.power);
/** How far a place on the body is aside now, in lengths, and how much it is turned there. */
export function bend(u, phase, much = 1) {
  const a = swing(u), t = phase - WAVE.lag * u, slope = WAVE.tail * WAVE.power * Math.pow(max(u, 0), WAVE.power - 1);
  return { x: much * a * sin(t), turn: much * (slope * sin(t) - a * WAVE.lag * cos(t)) };
}

// ---- What it does ----
// "come": up from below, behind the swimmer. "cruise": on its way. "leave": someone would not give it room, and it goes. "onward": it swims on ahead, faster
// than anyone follows. "bow": its head goes down, and it sinks slowly for as long as he comes with it. "away": down into the deep. "gone": out of sight.
// A scene may ask two things of it while it cruises: `drift`, how fast it eases aside (it keeps its way north), and `feeds`, 0 to 1, how wide its mouth is.
export const TROUBLE = Object.freeze({ roll: .3, bank: .55, leave: 1 });
// Its place (`x`, `y`, `z`) is that of the middle of its body.
export const newShark = (x, z) => ({
  x, z, y: SHARK.from, mode: "come", age: 0, pace: SHARK.pace + .9, phase: 0, trouble: 0, roll: 0, bank: 0, pitch: 0, aside: 0, sunk: 1, small: .5, waits: 0, blocked: 0, push: 0, drift: 0, feeds: 0, mouth: 0,
});
const begin = (shark, mode) => Object.assign(shark, { mode, age: 0 });
export const startOnward = shark => { if (shark.mode === "cruise") begin(shark, "onward"); };
export const startBow = shark => { if (shark.mode === "cruise") begin(shark, "bow"); };
// The bow: `least` it lasts before a hand that lets go counts, `alone` when there was no hand, `rest` how long the hand has been away then, `most` after which it goes even so.
export const BOW = Object.freeze({ least: 2.2, alone: 6.5, rest: .35, most: 13, away: 13, small: .6 });
// Beside someone already, on its even pace: for a scene that begins in the middle of the way.
export const cruisingShark = (x, z) => ({ ...newShark(x, z), mode: "cruise", y: SHARK.deep, pace: SHARK.pace, small: 1, sunk: 0 });

// One step. `him`: { x, z, idle: seconds since he last pushed }. Afterwards `shark.push` is how fast the water moves him aside.
export function stepShark(shark, him, dt) {
  const at = beside(shark, him), { mode } = shark;
  shark.age += dt;
  shark.push = 0;
  let pace = SHARK.pace, bank = 0, roll = 0, beat = 1;
  if (mode === "come") {
    // It is quicker while it is still far, and slows down to its even pace beside him.
    pace += .9 * ease(-1, 5, -at.u * SHARK.long);
    shark.y = mix(SHARK.from, SHARK.deep, ease(0, SHARK.rise, shark.age));
    shark.small = mix(.5, 1, ease(0, SHARK.rise * .9, shark.age));
    if (shark.age > SHARK.rise && (at.u > -.02 || shark.age > SHARK.rise + 2)) begin(shark, "cruise");
  }
  if (mode === "come" || mode === "cruise") {
    // In its way: it slows down, and the water it pushes before it carries him to the nearer side.
    const ahead = -at.u * SHARK.long, wide = reach(.1) + 1.1, way = abs(at.dx) < wide ? ease(wide, wide - 1.2, abs(at.dx)) * ease(8.5, 5.5, ahead) * (at.u < .02 && shark.y > SHARK.deep - 3 ? 1 : 0) : 0;
    shark.blocked = way > .2 ? shark.blocked + dt : 0;
    pace *= (1 - .6 * way * ease(6.5, 4, ahead)) * (1 - .22 * shark.mouth);
    // Beside it the water slips off its flank, so that only a thumb that keeps pressing stays too near.
    shark.push = at.side * max(1.7 * way * ease(6.5, 3.6, ahead), shark.y > SHARK.deep - 1.4 ? .55 * at.close : 0);
    // Too close: the trouble grows, the sooner the nearer he is; with room again it goes by.
    const grows = shark.y > SHARK.deep - 1.4 && at.close > .04;
    // Someone who keeps swimming in its way troubles it as well; whoever only floats there is moved aside, and that is all.
    shark.trouble = clamp(shark.trouble + dt * (shark.blocked > 1.2 && him.idle < .6 ? .26 : grows ? .02 + .3 * at.close : -.16), 0, mode === "come" ? .5 : 1);
    roll = ease(TROUBLE.roll, TROUBLE.roll + .15, shark.trouble);
    bank = at.side * ease(TROUBLE.bank - .1, TROUBLE.bank + .3, shark.trouble) - .5 * (mode === "cruise" ? shark.drift : 0);
    if (shark.trouble >= TROUBLE.leave) { begin(shark, "leave"); shark.off = at.side; }
  } else if (mode === "leave") {
    // Unhurried: it leans away, turns aside and sinks.
    pace = SHARK.pace + 1.1 * ease(.4, 2.5, shark.age);
    shark.aside = toward(shark.aside, -shark.off * .85, .8, dt);
    shark.y -= dt * 2.7 * ease(.5, 3, shark.age);
    shark.pitch = toward(shark.pitch, .2, .8, dt);
    bank = shark.off * ease(3.6, 1.6, shark.age);
    beat = 1.35;
    if (shark.age > 6) begin(shark, "gone");
  } else if (mode === "onward") {
    // Its tail beats wider and it draws ahead, up the screen and out of it.
    pace = SHARK.pace + 2.7 * ease(.3, 6, shark.age);
    beat = 1 + .5 * ease(.3, 4, shark.age);
    if (shark.age > 10 || at.u > 2.3) begin(shark, "gone");
  } else if (mode === "bow") {
    // Its head is down. While someone comes along it sinks slowly with him; when he lets go it goes its way.
    shark.drift = 0;
    shark.pitch = toward(shark.pitch, .24, .75, dt);
    shark.y -= dt * .34 * ease(.8, 3, shark.age);
    pace = SHARK.pace * .85;
    beat = .8;
    shark.waits += dt;
    // Someone who had not laid a hand on the water when it began is given a little longer to do so.
    if (him.idle < .1) shark.joined = true;
    if (shark.age > (shark.joined ? BOW.least : BOW.alone) && him.idle > BOW.rest || shark.age > BOW.most) begin(shark, "away");
  } else if (mode === "away") {
    // Its head stays down while it can be made out; far below its whole length is seen again.
    shark.pitch = toward(shark.pitch, mix(.27, 0, ease(3, 9, shark.age)), .8, dt);
    shark.y -= dt * mix(.5, 2.3, ease(0, 5, shark.age));
    pace = mix(SHARK.pace * .85, 1.95, ease(0, 4, shark.age));
    shark.small = mix(1, BOW.small, ease(1, BOW.away - .5, shark.age));
    beat = .85;
    if (shark.age > BOW.away) begin(shark, "gone");
  } else if (mode === "gone") {
    // Nobody sees it any more, but it is still there, and swims on.
    pace = .55;
    beat = .8;
    shark.y -= dt * .5;
  }
  if (mode !== "leave") shark.aside = toward(shark.aside, mode === "cruise" ? shark.drift : 0, 1.2, dt);
  shark.mouth = toward(shark.mouth, mode === "cruise" ? shark.feeds : 0, 1.1, dt);
  if (mode !== "bow" && mode !== "away" && mode !== "leave") shark.pitch = toward(shark.pitch, 0, 1, dt);
  shark.pace = toward(shark.pace, pace, 1.6, dt);
  shark.bank = toward(shark.bank, bank, 1.6, dt);
  shark.roll = toward(shark.roll, roll, 3, dt);
  shark.phase += dt * WAVE.beat * beat * clamp(shark.pace / SHARK.pace, .6, 1.4);
  shark.z -= shark.pace * dt;
  shark.x += shark.aside * dt;
  shark.sunk = mode === "gone" ? 1 : mode === "come" ? ease(SHARK.deep - .8, -7, shark.y) : ease(SHARK.deep - .5, -11.5, shark.y);
  return at;
}

// ---- The swimmer beside it ----
// The stick asks for a way and a speed. Near the shark that is understood as a place along its body: any middling push keeps him level with
// it, a full push takes him slowly toward the head, a light one or none lets him fall back to the tail. He need not be exact.
export const LEVEL = Object.freeze({ low: .22, high: .8, most: .86, lane: 5 });
export const inLane = at => abs(at.dx) < reach(clamp(at.u, 0, 1)) + needAt(at.u) + LEVEL.lane && at.u > -.4 && at.u < 1.3;
export function pushBeside(intent, at, shark) {
  if (intent.mode !== "walk" || !at || !["come", "cruise", "bow"].includes(shark.mode) || shark.y < SHARK.deep - (shark.mode === "bow" ? 6 : 3.5)) return intent;
  const off = Math.atan2(intent.x, -intent.z), wide = abs(off), pace = shark.pace / SWIM.speed, outward = off * at.side > 0;
  let x = intent.x * intent.speed, forward = -intent.z * intent.speed;
  if (shark.mode !== "come" && inLane(at)) {
    if (wide > 1.9) { x *= .6; forward = max(forward, -.45); } // back along the body, but not in a rush
    else {
      // More or less along the body. A thumb that leans aside carries him there gently; only out of the band he goes at once.
      const { speed } = intent, way = outward && at.gap < at.need + .2 ? min(off * at.side, 1.2) * at.side : off * ease(.15, 1.05, wide), raw = ease(.85, 1.2, wide);
      const even = speed < LEVEL.low ? pace * .55 * speed / LEVEL.low : speed < LEVEL.high ? pace * (1 - .14 * ease(.05, -.07, at.u)) : mix(pace, LEVEL.most, ease(LEVEL.high, 1, speed));
      x = mix(clamp(Math.tan(clamp(way, -1.25, 1.25)) * even, -.8, .8), x, raw);
      forward = mix(even, forward, raw);
      // Straight along but rather far off: the water it draws with it brings him a little nearer.
      if (wide < .5) x -= at.side * .11 * ease(1.5, 2.6, abs(at.dx) - reach(clamp(at.u, 0, 1)) - at.need);
    }
  }
  // The farther he is off to the side, the less a push carries him farther: it stays in sight.
  if (outward && at.u > -1 && at.u < 1.4) x *= 1 - .96 * ease(at.need + 1.4, at.need + 4.4, abs(at.dx) - reach(clamp(at.u, 0, 1)));
  // Nobody outruns it: before its snout he goes forward a little slower than it does, and comes back beside the head.
  if (at.u < .03 && at.u > -1.2 && abs(at.dx) < 9) forward = min(forward, mix(pace * (shark.mode === "come" ? .6 : shark.mode === "bow" ? .45 : .86), max(pace, LEVEL.most), ease(-.18, .02, at.u)));
  const speed = hypot(x, forward);
  return speed < .01 ? { ...intent, speed: 0 } : { ...intent, x: x / speed, z: -forward / speed, speed };
}

// ---- What there is to see, and from where ----
// A place is a stretch of the body. `u`: its middle, `reach`: how far off along the body it can still be seen, `side`: only from there.
// Things wake by themselves when someone is at their place and leaves the band free; nothing tells him to go.
export const PLACES = Object.freeze({
  fish: { u: -.1, reach: .1 }, eye: { u: .065, reach: .075 }, gill: { u: .195, reach: .065 }, spots: { u: .35, reach: .085 },
  remora: { u: .56, reach: .085 }, scar: { u: .93, reach: .13 },
});
export const LOOK = Object.freeze({ near: 3.4, close: .5, wake: .95, rest: 2.4, fades: 1.6 });
/** Whether someone at `at` (see `beside`) sees the place `u`. */
export const sees = (at, u, reach) => abs(at.u - u) < reach && at.gap < at.need + LOOK.near && at.close < LOOK.close;
