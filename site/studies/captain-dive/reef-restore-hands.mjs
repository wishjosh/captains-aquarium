// Chapter four done with the captain's own hands: where he comes to rest beside a bed, how his
// body goes down to it, how the young kelp takes root while the thumb is held against the
// current, and when the small fish are close enough for the photograph.
// Only rules live here: no page, no drawing.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- The body ----
// The gliding captain as the model has it, measured from the feet. Each place is [along the
// body, before it]: the palms with the arms stretched past the head, the shoulders, the hips,
// and the middle of the helmet (the head is thrown back in the glide). `arm`: shoulder to palm.
export const BODY = Object.freeze({ hands: [2.27, .36], shoulder: [1.664, .06], hips: [1.024, 0], helmet: [2.095, -.488],
  arm: .62, helmetRadius: .645 });
// A place of the body, ahead of the feet and above them, when it is tipped forward by `tilt`.
export const placeAt = ([along, front], tilt) => ({
  ahead: along * Math.sin(tilt) + front * Math.cos(tilt), up: along * Math.cos(tilt) - front * Math.sin(tilt),
});
// Tipped by LEVEL the captain lies flat in the water.
export const LEVEL = Math.PI / 2;
// Two ways down to a bed.
// `dive`, for the flag: head low and feet up, the stretched arms bring the palms to the rock.
// `kneel`, for planting: feet by the sea floor, body leaning in, the arms reach forward and down
//   to the near edge of the bed. His head stays high and behind his hands, so that from the
//   north side the whole bed lies clear of his helmet in the look-down picture.
const dive = 2.05, kneel = 1.1, rise = .25;
export const WAYS = Object.freeze({
  dive: Object.freeze({ tilt: dive, ...placeAt(BODY.hands, dive), arms: false }),
  kneel: Object.freeze({ tilt: kneel, arms: true, up: rise,
    ahead: placeAt(BODY.shoulder, kneel).ahead + Math.sqrt(BODY.arm ** 2 - (placeAt(BODY.shoulder, kneel).up - rise) ** 2) }),
});
// Both hands on a thing before him, `drop` below his shoulders, the body tipped forward by `tilt`.
export function holdWay(tilt, drop) {
  const shoulder = placeAt(BODY.shoulder, tilt);
  return { tilt, arms: true, up: shoulder.up - drop, ahead: shoulder.ahead + Math.sqrt(Math.max(0, (BODY.arm * .97) ** 2 - drop ** 2)) };
}
// How far from what his hands are on the captain's middle is.
export const standOff = way => way.ahead - placeAt(BODY.hips, way.tilt).ahead;
// Planting, the hands are on the near edge of the bed and the young kelp is in its middle.
export const EDGE = .42;

// The view looks north and down. `dive`: a captain due south of a bed would lie over it, so he
// never comes to rest within `south` of due south. `kneel`: he comes to rest within `north` of
// due north, facing the eye, the bed before him.
export const ARC = Object.freeze({ south: 1.1, north: .55 });
const TURNS = [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4, 2.8, -2.8];
// Where the captain's middle rests: `reach` from `touch`, on the side he came from if he may.
// `most`: how far from due north that may be. `blocked(spot)`: a rock stands there.
// Bearings are compass bearings from the bed (0 north, -z; east positive).
export function standFor(touch, from, blocked = () => false, reach = 1, most = Math.PI - ARC.south) {
  const came = gap(from, touch) > .05 ? Math.atan2(from.x - touch.x, touch.z - from.z) : 0;
  const wish = clamp(came, -most, most);
  let first = null;
  for (const turn of TURNS) {
    const bearing = wish + turn;
    if (Math.abs(bearing) > most + 1e-9) continue;
    const spot = { x: touch.x + Math.sin(bearing) * reach, z: touch.z - Math.cos(bearing) * reach, bearing };
    first ??= spot;
    // The feet trail behind the middle: that water is to be clear too.
    const feet = { x: touch.x + Math.sin(bearing) * (reach + .8), z: touch.z - Math.cos(bearing) * (reach + .8) };
    if (!blocked(spot) && !blocked(feet)) return spot;
  }
  return first;
}
// The way to a stand on the far side of a bed goes round the bed, not over it: first to a place
// beside it, on the side the captain is on.
export function wayRound(from, stand, bed, clear = 1.45) {
  const far = gap(stand, bed) || 1, nx = (stand.x - bed.x) / far, nz = (stand.z - bed.z) / far;
  const along = (from.x - bed.x) * nx + (from.z - bed.z) * nz, across = (from.x - bed.x) * -nz + (from.z - bed.z) * nx;
  // How near the straight way comes to the bed.
  const dx = stand.x - from.x, dz = stand.z - from.z;
  const t = clamp(((bed.x - from.x) * dx + (bed.z - from.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  const miss = Math.hypot(from.x + dx * t - bed.x, from.z + dz * t - bed.z);
  if (along >= .5 || miss >= Math.min(clear * .7, far - .05)) return [stand];
  const side = across < 0 ? -1 : 1;
  return [{ x: bed.x + side * -nz * clear + nx * .5, z: bed.z + side * nx * clear + nz * .5 }, stand];
}

// Pressed, the captain goes the rest of the way by himself: from rest up to his swimming pace
// and slower as he arrives, so that he neither jumps nor slides. `path`: the places to pass, the
// stand last; one reached is taken off it. `move` takes the step and keeps him out of the rocks;
// held up by one for `limit`, he works from where he is. A `pace` may bring its own `speed` and `gain`.
// Returns how far is left, 0 once there.
export const GLIDE = Object.freeze({ speed: 3.4, gain: 9, close: .07, pass: .3, limit: 3.2 });
export function glideStep(player, path, dt, pace = { v: 0, age: 0 }, move = (p, dx, dz) => { p.x += dx; p.z += dz; }) {
  while (path.length > 1 && gap(player, path[0]) <= GLIDE.pass) path.shift();
  const next = path[0], dx = next.x - player.x, dz = next.z - player.z, near = Math.hypot(dx, dz);
  let left = near;
  for (let i = 1; i < path.length; i++) left += gap(path[i - 1], path[i]);
  pace.v = Math.min((pace.speed ?? GLIDE.speed) * Math.min(1, .1 + left / 1.3), pace.v + (pace.gain ?? GLIDE.gain) * dt);
  pace.age += dt;
  const step = Math.min(near, pace.v * dt);
  if (near > 1e-6) move(player, dx / near * step, dz / near * step);
  Object.assign(player, { vx: 0, vz: 0, turn: 0, cruise: 0, driveX: 0, driveZ: 0, yaw: 0 });
  left -= step;
  return (path.length === 1 && gap(player, next) <= GLIDE.close) || pace.age >= GLIDE.limit ? 0 : Math.max(left, GLIDE.close);
}

// The body on that way: into the glide over the first moment, then down to the work over the last stretch, as `left` runs out.
export function settleStep(work, left, dt) {
  work.ramp = Math.min(1, work.ramp + dt / .18);
  work.down += (clamp(1 - (left - .15) / 1.5, 0, 1) - work.down) * (1 - Math.exp(-dt * 10));
}
// How far the arms have left the glide for what he takes hold of.
export const armsOut = down => smooth(down * 1.6 - .6);

// Where the model's feet are and how far it is tipped. `lean` 0: flat in the water with his middle
// where the swimmer is. `lean` 1: down at the bed in the given way, hands on `touch`. `ramp`
// brings the whole of it in from the swimming pose over the first moment, as the model changes clips.
export function reachPose(player, touch, lean, ramp = 1, way = WAYS.dive) {
  const s = smooth(lean), fx = Math.sin(player.heading), fz = -Math.cos(player.heading), hips = BODY.hips[0];
  const flat = { x: player.x - fx * hips, y: player.y, z: player.z - fz * hips };
  const down = { x: touch.x - fx * way.ahead, y: touch.y - way.up, z: touch.z - fz * way.ahead };
  const at = k => player[k] + ramp * (flat[k] + (down[k] - flat[k]) * s - player[k]);
  return { x: at("x"), y: at("y"), z: at("z"), bend: ramp * (LEVEL + (way.tilt - LEVEL) * s) };
}
// The middle of the helmet of a captain down at a bed, from what his hands are on: back from it
// along his heading, and above it. A check for the picture: how far the helmet stays from the bed.
export function helmetFrom(way = WAYS.kneel) {
  const head = placeAt(BODY.helmet, way.tilt);
  return { back: way.ahead - head.ahead, up: head.up - way.up };
}

// ---- Planting ----
// The current comes over the bed in waves. Each is seen coming for `lead` (lines on the water,
// the young kelp starting to lean) and passes over the bed for `hit`. While one passes, a thumb
// held down makes the roots shoot out; in still water they creep. A wave let go by lays the young
// kelp right over and does nothing else: what has taken hold stays. The first bed's waves come
// evenly from one side; later beds change the side and the pauses between them.
export const WAVES = Object.freeze({ lead: .7, hit: .9, first: .3,
  // One row for each bed in the order planted: [pause before the wave, the side it comes from] in turn.
  beds: Object.freeze([
    [[.5, 1], [.5, 1], [.5, 1]],
    [[.55, -1], [.55, -1], [.55, -1]],
    [[.5, 1], [.5, -1], [.5, 1], [.5, -1]],
    [[.35, -1], [.95, 1], [.35, 1], [.95, -1]],
    [[.3, 1], [.3, -1], [1.05, -1], [.3, 1]],
  ]),
});
// The water at a bed, `age` seconds after the young kelp was set down on it; `done` beds are planted.
// `push` 0 to 1: how hard a wave is on the bed. `coming` 0 to 1: how near the next one is (1 as it
// arrives). `side`: the way it runs, 1 toward +x. `count`: how many have arrived.
export function waveAt(age, done = 0) {
  const row = WAVES.beds[clamp(Math.floor(done) || 0, 0, WAVES.beds.length - 1)];
  const cycle = row.reduce((sum, [pause]) => sum + pause + WAVES.hit, 0);
  const t = Math.max(0, age - WAVES.first), turn = Math.floor(t / cycle);
  let left = t - turn * cycle, count = turn * row.length;
  // Before the first wave the water is still, and that one is seen coming.
  if (age < WAVES.first) return { push: 0, coming: clamp(1 - (WAVES.first + row[0][0] - age) / WAVES.lead, 0, 1), side: row[0][1], count: 0, u: 0 };
  for (const [pause, side] of row) {
    if (left < pause) return { push: 0, coming: clamp(1 - (pause - left) / WAVES.lead, 0, 1), side, count, u: 0 };
    left -= pause;
    if (left < WAVES.hit) return { push: Math.sin(Math.PI * left / WAVES.hit) ** .7, coming: 1, side, count: count + 1, u: left / WAVES.hit };
    left -= WAVES.hit;
    count++;
  }
  return { push: 0, coming: 0, side: row[0][1], count, u: 0 };
}
// How fast the roots take hold, as shares of the whole each second: `surge` under a wave with the
// thumb down (three waves held are a bed, a little more on the first one), `creep` in still water.
// Left alone for `wait`, Buoy leans on the young kelp too, at `help` of the pace.
export const ROOT = Object.freeze({ surge: .34, easy: .4, creep: .06, wait: 8, help: .6 });
// `part`: how far the roots have come, 0 to 1. `waited`: seconds at the bed since the thumb was last down.
export function rootStep(part, held, wave, dt, done = 0, waited = 0) {
  const hold = held ? 1 : waited >= ROOT.wait ? ROOT.help : 0;
  const surge = (done > 0 ? ROOT.surge : ROOT.easy) / WAVES.hit;
  return Math.min(1, part + hold * dt * (ROOT.creep + (surge - ROOT.creep) * clamp(wave.push, 0, 1) ** .5));
}
// The record keeps a bed's work as seconds of the old planting, 0 to `full`: its shape stays.
export const partOf = (work, full) => clamp((Number.isFinite(work) ? work : 0) / full, 0, 1);
export const workOf = (part, full) => clamp(part, 0, 1) * full;
// How far over the young kelp is laid, in radians toward the lee: hardly at all under the
// captain's hands, right over without them, and less as its roots take hold.
export function seedlingLean(wave, held, part) {
  const rebound = Math.sin(Math.PI * clamp((wave.u - .71) / .29, 0, 1)) ** 2;
  const lean = .1 + .35 * wave.coming * (1 - Math.min(1, wave.push * 3)) + 1.15 * wave.push;
  return (lean - rebound * .94) * (held ? .33 : 1) * (1 - .45 * clamp(part, 0, 1));
}

// ---- The photograph ----
// Stopped beside the small fish for DWELL, the captain raises the camera. Passing by does not.
export const DWELL = .4;
export const dwellStep = (dwell, still, dt) => still ? Math.min(DWELL, dwell + dt) : 0;
// A child often keeps the thumb pushing at the fish and goes nowhere: over them, or against a
// rock. Kept within STAY of one place for HELD beside them counts as stopped too. Swimming by, he
// is out of that circle in a third of a second.
export const HELD = 1, STAY = 1;
// `stay`: the place he has kept to and for how long, or nothing yet.
export const stayStep = (stay, at, dt) =>
  !stay || gap(stay, at) > STAY ? { x: at.x, z: at.z, t: 0 } : { x: stay.x, z: stay.z, t: stay.t + dt };
// Where he takes it from: `near` to `far` from the fish, and never within `south` of due south of
// them, where he would lie over them in the look-down picture. `frame`: the side of the camera's
// frame, in lengths of the sea; it is laid over the kelp and its fish, and the captain's helmet
// stays outside it.
export const SHOT = Object.freeze({ near: 3.05, far: 3.3, south: 1.15, frame: 2.6 });
// Where he takes it from: on the side he came from if that water is free, else the same place on
// the other side, else further round to the north.
export function shotStand(fish, from, blocked = () => false, reach = SHOT.near) {
  const most = Math.PI - SHOT.south, came = gap(from, fish) > .05 ? Math.atan2(from.x - fish.x, fish.z - from.z) : most;
  const wish = clamp(came, -most, most), side = wish < 0 ? -1 : 1, wide = Math.abs(wish);
  const tries = [wish, -wish, ...[1.6, 1.2, .8, .4].filter(b => b < wide).flatMap(b => [side * b, -side * b]), 0];
  const spots = tries.map(bearing => ({ x: fish.x + Math.sin(bearing) * reach, z: fish.z - Math.cos(bearing) * reach, bearing }));
  return spots.find(spot => !blocked(spot)) ?? spots[0];
}
// The fish drift apart and draw together again, over and over. A press while they are together
// takes the photograph; too soon costs nothing. After `easy` early presses they stay together
// longer, and after `any` the next press takes them as they are.
export const SHOAL = Object.freeze({ apart: 2, together: 2.4, turn: .6, first: 1.1, more: .9, easy: 2, any: 4, close: .62, said: 2.4 });
export function shoalAt(age, misses = 0) {
  const together = SHOAL.together + SHOAL.more * clamp(misses, 0, SHOAL.easy), cycle = SHOAL.apart + together;
  // The first gathering comes soon after the camera is up.
  const t = ((age + SHOAL.apart - SHOAL.first) % cycle + cycle) % cycle;
  const close = smooth((t - SHOAL.apart) / SHOAL.turn + 1) * (1 - smooth((t - cycle) / SHOAL.turn + 1));
  return { close, together: close >= SHOAL.close };
}
export const pressShoal = (age, misses = 0) => misses >= SHOAL.any || shoalAt(age, misses).together ? "hit" : "early";
// How wide the fish swim: 1 as they always did, less together, more apart.
export const shoalSpread = close => 1.75 - 1.3 * clamp(close, 0, 1);
