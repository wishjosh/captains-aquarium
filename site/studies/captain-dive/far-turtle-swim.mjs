// The turtle of chapter five, seen from above like chapters one to four.
// It swims on at an easy pace, the captain swims alongside, and three photographs
// are taken with the camera of chapter three. Only rules live here: no page, no drawing.
import { blocksAscent, turtleAvoids, turtleClearance } from "./far-film.mjs?v=kid42";
import { blend, deltaAngle, smooth, swim } from "./reef-motion.mjs?v=kid42";
import { steerFine, swimGain } from "./reef-aim.mjs?v=kid42";

export const turtleWords = Object.freeze({
  name: "바다거북",
  parts: ["머리", "앞발", "등딱지"],
  taken: ["머리를 찍었어요!", "앞발을 찍었어요!", "등딱지를 찍었어요!"],
  close: "조금 떨어져서 봐요.",
  blocked: "숨 쉬러 올라가요. 길을 비켜 줘요.",
  done: "바다거북 사진을 다 찍었어요!",
});

// A part counts once its box in the record is 1. A box left half filled by the
// old filming is not yet a photograph.
export const nextPart = film => film.findIndex(value => value !== 1);
export const photosTaken = film => film.filter(value => value === 1).length;
export function recordPhoto(film, index) {
  if (index !== nextPart(film)) return false;
  film[index] = 1;
  return true;
}

export const TURTLE = Object.freeze({
  depth: -4.02, surface: -.62,
  // The captain covers 3.5 a second: the turtle is overtaken slowly, and waits when left far behind.
  cruise: 3, wait: .6, far: 9.5,
  // Where it settles for each photograph, measured along its course, and where it leaves at the end.
  stations: [0, 15, 30, 47], circle: 1.3, lap: .5,
  // Nearer than `close` it glides aside. Pushing on for `patience` seconds hides the camera for `shy`.
  close: 2.1, push: 2.45, patience: .4, shy: .5,
  // It keeps this far inside the rocks at the sides, however it is crowded.
  wall: 3.9,
  // It starts up soon after the second photograph and stays up longer than it stays down.
  // At the top it waits for a captain farther than `meet`, so the breath is there to be seen.
  linger: .3, rise: 3.6, breath: 5, dive: 3.8, rest: 3, meet: 5.5,
});
// The sea the captain may swim: the same corridor width as the other chapters, far to the north.
export const SEA = Object.freeze({ north: -57, south: 9, bed: -6.4, swim: -3.79, grass: [6, 26] });
export const captainStart = Object.freeze({ x: -.4, y: SEA.swim, z: 3.3, heading: 0 });

export function coursePoint(s) {
  return { x: 2.2 * Math.sin(.19 * s + .8), z: -3.5 - .94 * s };
}
// 0 at depth, 1 with the nose at the surface.
export function breathLift(air) {
  if (air < 0) return 0;
  const { rise, breath, dive, rest } = TURTLE, phase = air % (rise + breath + dive + rest);
  if (phase < rise) return smooth(phase / rise);
  if (phase < rise + breath) return 1;
  return 1 - smooth((phase - rise - breath) / dive);
}
export const breathing = air => {
  const phase = air % (TURTLE.rise + TURTLE.breath + TURTLE.dive + TURTLE.rest);
  return { rising: air >= 0 && phase < TURTLE.rise * .6,
    up: air >= 0 && phase >= TURTLE.rise * .9 && phase < TURTLE.rise + TURTLE.breath };
};

// Coming back with photographs already taken, the captain starts as far behind the turtle as the first time.
export function startFor(taken = 0) {
  const first = coursePoint(0), at = coursePoint(TURTLE.stations[Math.min(taken, 2)]);
  return { ...captainStart, x: Math.max(-3.6, Math.min(3.6, captainStart.x + (at.x - first.x))), z: captainStart.z + (at.z - first.z) };
}

export function newTurtle(taken = 0) {
  // Met again with photographs already taken, it waits where the next one belongs.
  const s = TURTLE.stations[Math.min(taken, 2)], at = coursePoint(s);
  return { s, pace: 0, loop: 0, offX: 0, offZ: 0, shyX: 0, shyZ: 0, crowd: 0, shy: 0,
    air: -TURTLE.linger, lift: 0, rising: false, blocked: false, up: false, heading: -Math.PI / 2, turn: 0, speed: 0,
    x: at.x, y: TURTLE.depth, z: at.z };
}

export function stepTurtle(t, player, taken, dt) {
  if (!(dt > 0)) return t;
  const goal = TURTLE.stations[Math.min(taken, TURTLE.stations.length - 1)], left = goal - t.s;
  const apart = Math.hypot(player.x - t.x, player.z - t.z);
  let pace = left > 0 ? TURTLE.cruise * Math.min(1, .16 + left / 2.4) : 0;
  if (apart > TURTLE.far && taken < 3) pace = Math.min(pace, TURTLE.wait);
  t.pace += (pace - t.pace) * blend(2.2, dt);
  const arrived = left > 0 && t.s + t.pace * dt >= goal;
  t.s = Math.min(goal, t.s + t.pace * dt);
  if (arrived) t.loop = 0;
  // At a station it turns a slow circle toward the middle of the corridor; under way it rejoins its course.
  const base = coursePoint(t.s), settled = t.s >= goal;
  if (settled) t.loop += TURTLE.lap * dt;
  const side = coursePoint(goal).x > 0 ? -1 : 1;
  const wantX = settled ? side * TURTLE.circle * (1 - Math.cos(t.loop)) : 0;
  const wantZ = settled ? -TURTLE.circle * Math.sin(t.loop) : 0;
  const ease = blend(settled ? 2.4 : .45, dt);
  t.offX += (wantX - t.offX) * ease;
  t.offZ += (wantZ - t.offZ) * ease;
  const routeX = base.x + t.offX, routeZ = base.z + t.offZ;

  // The third photograph is taken while it goes up for air. It never rises through the captain.
  const wantsAir = taken >= 2;
  const cycle = breathing(t.air);
  t.rising = wantsAir && cycle.rising;
  t.blocked = t.rising && blocksAscent(player, t, t.heading);
  const waits = t.lift >= 1 && apart > TURTLE.meet;
  if (wantsAir && !t.blocked && !waits) t.air += dt;
  t.lift = wantsAir ? breathLift(t.air) : 0;
  t.up = wantsAir && breathing(t.air).up;
  const y = TURTLE.depth + (TURTLE.surface - TURTLE.depth) * t.lift;

  const place = { x: routeX + t.shyX, y, z: routeZ + t.shyZ };
  const level = Math.abs(y - player.y) < TURTLE.close;
  const pushed = level && turtleAvoids(player, place, t.heading, TURTLE.push, TURTLE.push);
  t.crowd = pushed ? t.crowd + dt : Math.max(0, t.crowd - 2 * dt);
  t.shy = t.crowd >= TURTLE.patience ? TURTLE.shy : Math.max(0, t.shy - dt);
  if (t.shy > 0) {
    place.x += Math.cos(t.heading) * 1.1 * dt;
    place.z += Math.sin(t.heading) * 1.1 * dt;
  } else {
    const back = 1 - blend(.52, dt);
    place.x = routeX + t.shyX * back;
    place.z = routeZ + t.shyZ * back;
  }
  const safe = turtleClearance(player, place, t.heading, TURTLE.close);
  // Crowded against the rocks it slips along them instead of into them.
  if (Math.abs(safe.x) > TURTLE.wall) {
    safe.x = Math.sign(safe.x) * TURTLE.wall;
    const across = safe.x - player.x, rise = y - player.y;
    const along = Math.sqrt(Math.max(0, TURTLE.close ** 2 - rise * rise - across * across));
    if (Math.abs(safe.z - player.z) < along) safe.z = player.z + (safe.z < player.z ? -along : along);
  }
  t.shyX = safe.x - routeX;
  t.shyZ = safe.z - routeZ;

  const dx = safe.x - t.x, dz = safe.z - t.z, moved = Math.hypot(dx, dz);
  t.speed += (moved / dt - t.speed) * blend(6, dt);
  if (moved > 1e-5) {
    const gap = deltaAngle(t.heading, Math.atan2(dz, dx));
    const step = gap * blend(5, dt);
    t.turn += (Math.max(-1, Math.min(1, gap * 1.4)) - t.turn) * blend(4, dt);
    t.heading += step;
  } else t.turn *= 1 - blend(4, dt);
  t.x = safe.x; t.y = y; t.z = safe.z;
  return t;
}

// Where the turtle shows on the screen for a swimmer at `y`: higher things draw farther up.
export const SLANT = 13 / 13.6;
export const onScreenPlane = (p, y) => ({ x: p.x, z: p.z + (y - p.y) * SLANT });

// What the camera does this frame. A missing button always comes with its reason.
export function shutter({ near, taken, shy, blocked, printing }) {
  if (taken >= 3) return { button: false, reason: "" };
  if (blocked) return { button: false, reason: turtleWords.blocked };
  if (shy) return { button: false, reason: turtleWords.close };
  return { button: !!near && !printing, reason: "" };
}

// The photograph is drawn from where its part shows best, on the captain's side of the turtle.
// Offsets are in the model's own lengths: +x the nose, +y up, +z its right flipper.
const SHOTS = [
  { eye: [1.62, .50, 1.02], look: [.47, .03, .04], fov: 31 },
  { eye: [.84, .70, 2.02], look: [.04, -.03, .34], fov: 33 },
  { eye: [-1.0, 2.36, .46], look: [.02, .08, 0], fov: 33 },
];
export function photoView(index, turtle, side, scale) {
  const shot = SHOTS[index], cos = Math.cos(turtle.heading), sin = Math.sin(turtle.heading);
  const world = ([x, y, z]) => [turtle.x + scale * (x * cos - z * side * sin), turtle.y + scale * y,
    turtle.z + scale * (x * sin + z * side * cos)];
  return { eye: world(shot.eye), look: world(shot.look), fov: shot.fov };
}
// Which side of the turtle the captain is on: 1 its right, -1 its left.
export const sideOf = (turtle, player) =>
  (player.z - turtle.z) * Math.cos(turtle.heading) - (player.x - turtle.x) * Math.sin(turtle.heading) < 0 ? -1 : 1;

// Thumb to swimming, with the screen as the frame: the same steps as chapters one to four.
const openWater = [], terrain = { bottom: () => SEA.bed, waterPose: () => 1, routeDepth: () => -SEA.swim };
export function swimStep(player, ax, az, dt) {
  if (steerFine(player, ax, az, dt)) ax = az = 0;
  else if (player.driving) {
    const length = Math.hypot(ax, az);
    if (length > 0 && length < 1) { const gain = swimGain(length); ax *= gain; az *= gain; }
  }
  swim(player, ax, az, dt, undefined, openWater, SEA.north, SEA.south, terrain);
}
