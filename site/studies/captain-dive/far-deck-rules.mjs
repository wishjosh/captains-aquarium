// The stopped boat, looked down on from a fixed side: where the captain may walk on its deck,
// where the dolphins pass in the sea beside it, and what one press of the camera does once it
// is raised at the rail.
// Everything here is a rule that can be checked without a screen.
import { stations } from "./far-ship.mjs?v=kid70";
import { WALK, clearPolygon, walk } from "./harbor-rules.mjs?v=kid70";
import { viewTall } from "./far-hull-swim.mjs?v=kid70";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// The boat is as large beside the captain as it is under the water in the mending.
export const SHIP = Object.freeze({ scale: 1.75, deck: .84 * 1.75 });
// The captain's own width, and the pace on deck: the view never moves faster than under the boat.
export const BODY = .35, PACE = 3.6;
const S = SHIP.scale, RAIL = .98, ROOM = BODY + .1;

const along = (x, pick) => {
  const at = clamp(x / S, stations[0][0], stations.at(-1)[0]);
  let i = 1;
  while (i < stations.length - 1 && stations[i][0] < at) i++;
  const a = stations[i - 1], b = stations[i], t = (at - a[0]) / (b[0] - a[0]);
  return pick(a) + (pick(b) - pick(a)) * t;
};
// Half the boat's width at the deck there, and how far from the middle the captain's feet may go.
export const beamAt = x => along(x, s => s[1]) * S;
export const railAt = x => beamAt(x) * RAIL - ROOM;
// The deck rises toward the bow and the stern, as the planks of the boat's own model do.
export const deckAt = x => SHIP.deck + along(x, s => s[2]) * S;
export const deckSlope = x => (deckAt(x + .3) - deckAt(x - .3)) / .6;
// Where he is drawn: the same place, moved in from the rail by as much as the toes of a step
// (`stride` 0 standing, 1 walking) would otherwise stand in the wood of the side.
export function footing(p, stride = 0) {
  const step = .4 + .28 * stride, wide = .46 - .06 * stride, sin = Math.sin(p.heading), cos = Math.cos(p.heading), at = { x: p.x, z: p.z };
  for (const side of [-1, 1]) {
    let most = 0, lean = 0;
    for (const foot of [-wide, wide]) {
      const x = p.x + sin * step + cos * foot, over = side * (p.z - cos * step + sin * foot) + .02 - beamAt(x);
      if (over > most) { most = over; lean = (beamAt(x + .3) - beamAt(x - .3)) / .6; }
    }
    at.x += lean * most / (1 + lean * lean);
    at.z -= side * most / (1 + lean * lean);
  }
  return at;
}
// How large a round shadow may be there before it shows through the planks of the side.
export function shadeRoom(x, z) {
  const lean = (beamAt(x + .3) - beamAt(x - .3)) / .6;
  return Math.max(0, Math.min((beamAt(x) - Math.abs(z)) / Math.hypot(1, lean), x - stations[0][0] * S) - .03);
}

// Where the feet may be: inside the rail all round, and not in the point of the bow.
const BOW = .3;
export const deckEdge = (() => {
  const half = stations.map(([x, beam]) => [x * S, beam * S * RAIL - ROOM]);
  const side = [[half[0][0] + ROOM, half[0][1]], ...half.slice(1).filter(([, z]) => z >= BOW)];
  const [ax, az] = side.at(-1), [bx, bz] = half[side.length];
  side.push([ax + (bx - ax) * (az - BOW) / (az - bz), BOW]);
  return [...side, ...side.map(([x, z]) => [x, -z]).reverse()];
})();
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// What stands on the deck, as the boat's own model has it. The wheelhouse hides the walk behind
// it from this side, so that walk is closed: the way fore and aft is along the near rail.
export const CABIN = Object.freeze({ x0: -7.4, x1: -.52, z1: 2.27 });
export const LANE = (CABIN.z1 + BODY + railAt(-4)) / 2;
export const things = Object.freeze([
  { x: -4, z: -2, side: 1, poly: box(CABIN.x0, CABIN.x1, -6, CABIN.z1) },
  { x: -9.66, z: 0, poly: box(-10.4, -8.92, -1.29, 1.29) },
  { x: 4.22, z: 0, poly: box(2.86, 5.58, -1.34, 1.34) },
]);

function keepWithin(p, poly) {
  let area = 0, moved = false;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    area += ax * bz - bx * az;
  }
  const way = Math.sign(area) || 1;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const ux = bx - ax, uz = bz - az, length = Math.hypot(ux, uz);
    const nx = uz * way / length, nz = -ux * way / length, out = (p.x - ax) * nx + (p.z - az) * nz;
    if (out <= 1e-9) continue;
    p.x -= nx * out;
    p.z -= nz * out;
    moved = true;
  }
  return moved;
}
// A push straight into a wall would stop the captain there. The feet step along it instead,
// toward the end that is open, so that a child need not steer round a corner.
function sidestep(p, from, thing) {
  const wish = p.wish;
  if (!wish?.speed) return;
  const nx = p.x - from.x, nz = p.z - from.z, depth = Math.hypot(nx, nz);
  if (depth < 1e-9) return;
  const acrossX = Math.abs(nx) > Math.abs(nz), into = -(wish.x * nx + wish.z * nz) / depth;
  const beside = Math.abs(acrossX ? wish.z : wish.x);
  // A push at a slant toward the end that is shut would wedge the captain between wall and rail:
  // that too goes along the wall to the open end.
  const shut = acrossX && !!thing.side && Math.sign(wish.z) === -thing.side;
  if (into < .2 || !shut && beside >= .6 * into) return;
  // Along the wall the way the thumb leans, if it leans; else toward the nearer end.
  const lean = acrossX ? wish.z : wish.x, nearer = acrossX ? from.z >= thing.z : from.x >= thing.x;
  const way = acrossX && thing.side || (Math.abs(lean) > .05 ? Math.sign(lean) : nearer ? 1 : -1);
  const step = PACE * wish.speed * (shut ? beside + .8 * into : .8 * (1 - beside / (.6 * into))) * WALK.step;
  if (acrossX) p.z += way * step; else p.x += way * step;
}
// Keeps the captain on the deck and out of what stands on it. A push at a slant into a rail or
// a wall is left with its part along it, so the captain slides.
export function keepOnDeck(p) {
  let touched = false;
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const thing of things) {
      const from = { x: p.x, z: p.z };
      if (!clearPolygon(p, BODY, thing.poly)) continue;
      moved = true;
      if (pass === 0) sidestep(p, from, thing);
    }
    moved = keepWithin(p, deckEdge) || moved;
    touched ||= moved;
    if (!moved) break;
  }
  return touched;
}
export const START = Object.freeze({ x: .9, z: .4, heading: Math.PI / 2 });
// The harbour's own walk, at the deck's pace and between the deck's rails.
export function deckWalk(p, intent, dt) {
  p.wish = intent;
  return walk(p, intent, dt, { clear: keepOnDeck, run: PACE });
}
// The way to push the thumb: straight there, or to the corner of the wheelhouse first.
export function wayTo(p, to) {
  const part = q => q.x > CABIN.x1 ? 1 : q.x < CABIN.x0 ? -1 : 0, from = part(p), goal = part(to);
  if (!from || !goal || from === goal) return to;
  const fore = { x: CABIN.x1 + .9, z: LANE }, aft = { x: CABIN.x0 - .9, z: LANE };
  const [first, second] = from > 0 ? [fore, aft] : [aft, fore];
  return p.z > LANE - .45 ? second : first;
}

// ---- Where the dolphins come up ----
// They pass in the open water off the two sides, well clear of the planks: farther on the far
// side, where the screen has room, and a little nearer on the side toward the eye.
export const AWAY = Object.freeze({ port: 7.4, starboard: 6.1 });
// The stretch of rail that faces that water is short, so that the captain stands abeam of the
// dolphin and the whole of it is on the screen.
const REACH = .8;
function place(id, x, side) {
  const [x0, x1] = [x - REACH, x + REACH];
  return Object.freeze({ id, side, x, rail: [{ x: x0, z: side * railAt(x0) }, { x: x1, z: side * railAt(x1) }],
    sea: { x, z: side * (beamAt(x) + (side < 0 ? AWAY.port : AWAY.starboard)) } });
}
// Fore and aft, far side and near side, in an order that crosses the deck and walks its length.
export const places = Object.freeze([
  place("fore-port", 6.2, -1), place("aft-starboard", -10.9, 1), place("aft-port", -10.9, -1), place("fore-starboard", 6.2, 1),
]);
export const placeFor = turn => places[turn % places.length];
export const leapPlace = places[0];
// The place at the rail to walk to: the nearest point of that stretch of rail.
export function railSpot(place, p, spot = {}) {
  const [a, b] = place.rail, ux = b.x - a.x, uz = b.z - a.z;
  const t = clamp(((p.x - a.x) * ux + (p.z - a.z) * uz) / (ux * ux + uz * uz), 0, 1);
  spot.x = a.x + ux * t;
  spot.z = a.z + uz * t;
  return spot;
}
// Near is measured to the rail, not to the dolphin: the captain is at that rail within NEAR of that
// stretch of it and until LEAVE; the name shows from TAG. The deck is narrower than the
// sea of chapter three, so these two are the deck's own: the middle of the deck is not near.
export const NEAR = 2.3, LEAVE = 3.1;

// ---- Raising the camera ----
// There is no button on the deck. At that rail, with the dolphin in that water, the thumb off the
// stick and the feet at rest for `still`, the captain turns to the water by himself and brings the
// camera up for `lift`; then the screen changes. Walking by, along the rail or across the deck,
// changes nothing. A child often keeps pushing toward the dolphin with the rail in the way: held
// there for `blocked`, going nowhere, counts as stopped too. A captain who has not taken a step
// since the camera was last down (he may already be standing at the next rail) waits `rested`
// instead, so that the screen does not change the moment a talk ends.
// `rest`: the feet are at rest below this pace. `held`: pushed against the rail he may still creep
// along it, below this pace; the walk along a rail is several times faster.
export const RAISE = Object.freeze({ still: .4, blocked: 1, rested: 2, lift: .55, rest: .2, held: .9 });
// `wait`: how long he has stood so. `near`: at that rail. `present`: the dolphin is in that water.
// `pushed`: the thumb pushes the stick. `speed`: how fast the feet go.
export const raiseStep = (wait, { near, present, pushed, speed }, dt) =>
  near && present && speed <= (pushed ? RAISE.held : RAISE.rest) ? wait + dt : 0;
export const raiseDue = (wait, { pushed = false, walked = true } = {}) =>
  wait >= (pushed ? Math.max(RAISE.blocked, walked ? 0 : RAISE.rested) : walked ? RAISE.still : RAISE.rested);

// Which dolphin comes next: one not yet photographed, in turn. Once, when two are taken, one of
// those two comes back first, so that its fin can be known again.
export function nextVisitor(fins, last = -1, again = false) {
  const taken = fins.flatMap((v, i) => v === 1 ? [i] : []);
  if (again && taken.length) return taken.find(i => i !== last) ?? taken[0];
  for (let k = 1; k <= fins.length; k++) {
    const i = ((last + k) % fins.length + fins.length) % fins.length;
    if (fins[i] !== 1) return i;
  }
  return 0;
}
// A photograph of this dolphin: new, or one already in the notebook. A box left part filled by
// the old filming is not yet a photograph.
export function recordFin(state, id) {
  const fresh = state.fins[id] !== 1;
  state.fins[id] = 1;
  state.found = true;
  return fresh;
}

// One visit: the water stirs for `lead`, then the dolphin goes to and fro along the boat's side,
// its back and fin out of the water for most of each length. It stays for `stay` after it first
// shows, and for as long as `late` while the captain is at that rail.
export const PASS = Object.freeze({ lead: 1.3, length: 3.4, travel: 3.4, stay: 24, late: 50, gone: .9, gap: 1.5, missed: 2.4 });
export function passAt(place, age) {
  const t = Math.max(0, age - PASS.lead), n = Math.floor(t / PASS.length), u = t / PASS.length - n;
  const way = (n % 2 ? -1 : 1) * -place.side;
  const rise = age < PASS.lead ? 0 : Math.sin(Math.PI * clamp((u - .08) / .84, 0, 1)) ** .6;
  return { x: place.sea.x + way * (u - .5) * PASS.travel, z: place.sea.z + .35 * Math.sin(n * 2.4), way, u, rise,
    pitch: .09 * Math.cos(Math.PI * u), under: rise < .05 };
}
export const passOver = (age, near) => age - PASS.lead > (near ? PASS.late : PASS.stay);

// ---- Through the camera ----
// At the rail the captain raises the camera, and the far sea fills the screen. That look is set
// once and then stays as it is: which way, how long a lens, how high.
export const LOOK = Object.freeze({
  fin: Object.freeze({ lens: 5.4, tilt: .6 }), leap: Object.freeze({ lens: 6.5, tilt: 1.7, bearing: .16 }),
  bearings: Object.freeze([.455, .318, .475, .326, .478, .383]),
  // Only the back and the fin come out of the water, the back arched; the belly and the tail stay under.
  back: .5, arch: .8, roll: .2, school: .42, finPrint: .9,
  // The screen goes dark for this long between the deck and the camera, and the print is looked at for `hold`.
  shade: .3, hold: 1.4 });
// One dolphin goes by: the water stirs for `stir`, the back and the fin are out for `up`, and it
// is under for `under` before it comes again, the other way.
export const SWIM = Object.freeze({ stir: 1.2, up: 2.8, under: 1.3, travel: 1.5 });
export function swimAt(age) {
  const cycle = SWIM.stir + SWIM.up + SWIM.under, round = Math.floor(age / cycle), time = age - round * cycle - SWIM.stir;
  const u = clamp(time / SWIM.up, 0, 1), way = round % 2 ? -1 : 1, up = time >= 0 && time <= SWIM.up;
  return { round, time, u, way, up, rise: up ? Math.sin(Math.PI * u) ** .6 : 0, x: (u - .5) * SWIM.travel * way,
    // The head comes up first and goes down first: the back rolls forward through the water.
    pitch: .2 * Math.cos(Math.PI * u) };
}
// Keep the cue on the visible fin. Repeated passes widen it toward the ends of the rise.
export const finWindow = (pose, help) => pose.up && pose.rise >= Math.max(.28, .56 - help * .07);

// The leap: the water boils for `cue`, the dolphin is in the air for `length`, and the sea
// rests for `wait` before it boils again.
export const LEAP = Object.freeze({ cue: 1.7, length: 2.5, wait: 1.5, height: 2.9, travel: 1.4 });
export function leapAt(age) {
  const cycle = LEAP.cue + LEAP.length + LEAP.wait, attempt = Math.floor(age / cycle), time = age - attempt * cycle - LEAP.cue;
  const u = clamp(time / LEAP.length, 0, 1);
  return { attempt, time, u, height: Math.sin(Math.PI * u), pitch: Math.cos(Math.PI * u), air: time >= 0 && time <= LEAP.length };
}
// The middle 1.4 s of the arc is available on the first leap, leaving time to react.
export function leapWindow(jump, help) {
  const edge = Math.max(.1, .22 - help * .035);
  return jump.air && jump.u >= edge && jump.u <= 1 - edge;
}
// The notebook picture is of the high part of the leap.
export const leapPose = u => clamp(u, .34, .66);

// ---- The view ----
// It follows the captain and leans, slowly, toward the water where the dolphin is, so that
// captain and dolphin both stand clear of the words above and the button below.
// Along the boat it comes to stand over that water, so that the dolphin is not cut by the edge.
export const VIEW = Object.freeze({ lean: .5, most: 4.2, across: 3.3, rate: 1.7, pace: 3.65 });
export function leanFor(p, sea) {
  if (!sea) return { x: 0, z: 0 };
  const off = sea.x - p.x, close = 1 - smooth((Math.abs(off) - VIEW.across) / 5);
  return { x: clamp(off, -VIEW.across, VIEW.across) * close, z: clamp(VIEW.lean * (sea.z - p.z), -VIEW.most, VIEW.most) * close };
}
// Screen pixels to one length of the sea, by the same rule as the look down of chapters one to four.
export const pixelsPer = (width, height) => height / viewTall(width, height);

export const deckWords = Object.freeze({
  name: "남방큰돌고래",
  stop: "뱃전에서 멈추면 사진기를 들어요.",
  find: "휘파람이 들리는 쪽 뱃전으로 가요.",
  fins: "서로 다른 돌고래 셋을 찍어요.",
  taken: ["첫 번째 돌고래예요!", "두 번째 돌고래예요!", "세 번째 돌고래예요!"],
  again: "아까 찍은 돌고래예요!",
  three: "등지느러미가 서로 달라요!",
  foam: "큰 거품이 이는 쪽 뱃전으로 가요.",
  done: "뛰어오르는 돌고래를 찍었어요!",
});
