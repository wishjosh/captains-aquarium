// Under grandpa's big boat in chapter five. The picture is the one a diver under the boat sees
// looking up at it, held the other way up: the boat's bottom lies below like the sea floor of
// chapters one to four, and the captain swims over it with his back to the view. The view looks
// one way from start to end and only moves along with the captain; the thumb steers by the screen.
// Come close to a job, press its one button, and the captain takes hold of it: then the finger works.
// Only rules live here: no page, no drawing.
import { blend, swim } from "./reef-motion.mjs?v=kid49";
import { steerFine, swimGain } from "./reef-aim.mjs?v=kid49";

export const hullWords = Object.freeze({
  // Grandpa on the radio as the captain goes in, so that nobody takes the boat for capsized.
  speaker: "할아버지", start: "배 밑으로 들어가 보렴.\n저게 배 밑바닥이란다.",
  done: "배 밑이 깨끗해졌어요!",
  // With the four jobs done, where to go next; and the small button that lets go of a job.
  next: "추진기를 돌려 봐요.", leave: "그만",
});

// The view has the slant, height and width of the look down of chapters one to four. `yaw` is a
// heading like the captain's (0 looks north, -z) and `pitch` how far up it looks: below zero, down.
// Neither changes during the stage, and the picture has no perspective to change either.
const SLANT = [13.6, 13];
export const VIEW = Object.freeze({ yaw: 0, pitch: -Math.atan2(...SLANT), back: Math.hypot(...SLANT), ease: 5 });
// The sea the captain may swim, and where the boat lies in it. Lengths of the boat are its own
// model's lengths times `scale`; `x` is its keel line. `water` is the height, in this picture, of
// the sea's surface that the boat floats in: the boat is drawn keel up, so its waterline lies
// below the captain and its bottom rises from there to within `SEA.swim - SEA.bed` of him.
export const SEA = Object.freeze({ north: -18.5, south: 22.5, swim: -3.79, bed: -6.4 });
export const SHIP = Object.freeze({ scale: 1.75, x: 0, water: -9.78 });
export const captainStart = Object.freeze({ x: -.4, y: SEA.swim, z: 20.6, heading: 0 });

// The shadow the captain and the robot lay on the boat's bottom, as on the sea floor of chapters
// one to four: the same darkness over the planks, thinning where the bottom falls away at the
// sides, and none over open water. `gap` is how far below the swimmer the boat is, or null.
export const SHADE = Object.freeze({ dark: .18, full: 3.6, none: 5.4, length: .51, width: .31 });
export function shadeFor(gap) {
  if (gap == null || !(gap > 0)) return 0;
  const u = Math.max(0, Math.min(1, (gap - SHADE.full) / (SHADE.none - SHADE.full)));
  return SHADE.dark * (1 - u * u * (3 - 2 * u));
}

// The three kinds of work of the record, as places to swim to. One press takes the captain to
// the work; from there the finger does it (far-hull-work.mjs). `rows` are the barnacle rows of
// the record that a place stands for; `how` is the one line that says what the finger does.
export const JOBS = Object.freeze([
  { id: "net", kind: "net", work: "tug", name: "폐그물", press: "풀기", how: "당겼다 놓았다 해요.", said: "그물을 풀었어요!" },
  { id: "shellsAft", kind: "barnacles", work: "scrub", rows: [0, 1, 2], name: "따개비", press: "떼기", how: "문질러서 떼요.", said: "따개비를 뗐어요!" },
  { id: "shellsFore", kind: "barnacles", work: "scrub", rows: [3, 4], name: "따개비", press: "떼기", how: "문질러서 떼요.", said: "따개비를 뗐어요!" },
  { id: "anchor", kind: "anchor", work: "haul", name: "걸린 닻", press: "빼기", how: "배가 들릴 때 당겨요.", said: "닻을 빼냈어요!" },
]);
// With all of it done the propeller is free to be turned. The record has no box for it: whoever
// comes back before the boat has sailed turns it once more.
export const LAST = Object.freeze({ id: "spin", kind: "propeller", work: "spin", name: "추진기", press: "돌리기", how: "빙글빙글 돌려요.", said: "추진기가 힘차게 돌아요!" });
// A job counts once every box of it in the record is 1. A box left part filled (a knot half
// loose, a shell half rubbed off) is work not yet done, and the hand takes it up from there.
export function jobDone(work, job) {
  if (job.kind === "net") return work.knots.every(v => v === 1);
  if (job.kind === "anchor") return work.anchor === 1;
  return job.rows.every(row => work.barnacles[row].every(v => v === 1));
}
export function finishJob(work, job) {
  if (jobDone(work, job)) return false;
  if (job.kind === "net") work.knots.fill(1);
  else if (job.kind === "anchor") work.anchor = 1;
  else for (const row of job.rows) work.barnacles[row].fill(1);
  return true;
}
export const openJobs = work => JOBS.filter(job => !jobDone(work, job));
// The three badges: net, barnacles, anchor. Each fills as its work goes.
const mean = list => list.reduce((sum, v) => sum + v, 0) / list.length;
export const shipFill = work => [mean(work.knots), mean(work.barnacles.flat()), work.anchor];

// Pressed, the captain goes to the work by himself, from any side, and slower as he arrives. He
// goes little faster than he swims, so that the view is not rushed along after him; pressed from
// the far side of the work, he is still on his way when `limit` is up and works as he arrives.
export const REACH = Object.freeze({ speed: 4.4, close: .12, limit: 2.4 });
export function reachStep(player, stand, dt) {
  const dx = stand.x - player.x, dz = stand.z - player.z, left = Math.hypot(dx, dz);
  const step = Math.min(left, REACH.speed * Math.min(1, .15 + left / 1.6) * dt);
  if (left > 1e-6) { player.x += dx / left * step; player.z += dz / left * step; }
  Object.assign(player, { vx: 0, vy: 0, vz: 0, driveX: 0, driveZ: 0, yaw: 0, stroke: null, cruise: 0 });
  return left - step <= REACH.close;
}

export function viewOf(view = VIEW) {
  const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  // Across the screen, up the screen and into it, as world directions [x, y, z].
  return { ...view, right: [cos, 0, sin], up: [-sin * sp, cp, cos * sp], forward: [sin * cp, sp, -cos * cp] };
}
// How many of the sea's lengths the screen is tall: the same rule as the look down.
export const viewTall = (width, height) => Math.max(9.9, Math.min(21.6, 9.65 * height / Math.max(width, 1)));
// The same drawing the page does, for rules and tests: pixels from the top left. `centre` is the
// point on the swimming level that the view follows.
export function screenPoint(point, centre, width, height, view = VIEW) {
  const v = viewOf(view), d = [point.x - centre.x, point.y - SEA.swim, point.z - centre.z], scale = height / viewTall(width, height);
  const dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return { x: width / 2 + scale * dot(v.right), y: height / 2 - scale * dot(v.up) };
}

// Where a thing on the hull shows for a swimmer on the level: the place on the swimming level
// that the view draws on the same spot of the screen. Nearness is judged there, as it looks.
export function levelImage(point, view = VIEW) {
  const { forward } = viewOf(view), t = (point.y - SEA.swim) / forward[1];
  return { x: point.x - forward[0] * t, z: point.z - forward[2] * t };
}
// Where the captain works from, on the level: `below` lengths down the screen from the work's
// image and `aside` across it, so that the work stays in sight beside his hands.
export function standFor(place, below, aside, view = VIEW) {
  const [ax, az] = steer(aside, below / Math.abs(Math.sin(view.pitch)), view);
  return { x: place.x + ax, z: place.z + az };
}

// Thumb to swimming with the screen as the frame: right on the screen is the view's right, and up
// on the screen is the way a swimmer on the level goes to move up the picture: away from the
// view when it looks down, as here.
export function steer(sx, sz, view = VIEW) {
  const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), up = view.pitch > 0 ? -1 : 1;
  return [sx * cos - sz * up * sin, sx * sin + sz * up * cos];
}
// The thumb's push that takes a swimmer along (dx, dz): the other way round.
export function pushFor(dx, dz, view = VIEW) {
  const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), up = view.pitch > 0 ? -1 : 1;
  return [dx * cos + dz * sin, up * (-dx * sin + dz * cos)];
}
const openWater = [], terrain = { bottom: () => SEA.bed, waterPose: () => 1, routeDepth: () => -SEA.swim };
export function swimStep(player, sx, sz, dt, view = VIEW) {
  let [ax, az] = steer(sx, sz, view);
  if (steerFine(player, ax, az, dt)) ax = az = 0;
  else if (player.driving) {
    const length = Math.hypot(ax, az);
    if (length > 0 && length < 1) { const gain = swimGain(length); ax *= gain; az *= gain; }
  }
  swim(player, ax, az, dt, undefined, openWater, SEA.north, SEA.south, terrain);
}

// The view's followed point eases to its goal and never jumps: a flick of the thumb moves the
// goal at once, the picture only as fast as `ease` lets it.
export function followStep(center, goal, dt, view = VIEW) {
  const k = blend(view.ease, dt);
  center.x += (goal.x - center.x) * k;
  center.z += (goal.z - center.z) * k;
  return center;
}
