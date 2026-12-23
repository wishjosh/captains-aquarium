import { STEERING } from "./reef-motion.mjs?v=kid37";
import { AIM } from "./reef-aim.mjs?v=kid37";
import { STICK_RANGE } from "./reef-controls.mjs?v=kid37";
import { finCount } from "./far-gate.mjs?v=kid37";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const rad = Math.PI / 180;
export const TURTLE_RANGE = [2.9, 7.1];
export const FRAME = { x: .71, y: .33 };
export const inFrame = (x, y) => Math.abs(x) <= FRAME.x && Math.abs(y) <= FRAME.y;
export const JUMP = { length: 2.12, cue: 2.4, wait: 2.0, window: .175 };
export function turtlePartAngle(index, along, side, height) {
  return [(along >= -.16 && side >= .40) || along >= .47, side >= .59 && along >= -.55 && along < .32, height > .39 || along < -.55][index];
}
export function stepFilm(film, index, { distance, aimed, blocked, visible }, dt) {
  if (blocked || !aimed || !visible || distance < TURTLE_RANGE[0] || distance > TURTLE_RANGE[1]) return false;
  if (film[index] === 1) return false;
  film[index] = Math.min(1, film[index] + dt / 1.65);
  return film[index] === 1;
}
export function blocksAscent(player, turtle, heading) {
  const dx = player.x - turtle.x, dz = player.z - turtle.z;
  const forward = dx * Math.cos(heading) + dz * Math.sin(heading);
  const side = dz * Math.cos(heading) - dx * Math.sin(heading);
  return forward > -.3 && forward < 3.2 && Math.abs(side) < 1.35 && player.y > turtle.y - .75;
}
export function turtleAvoids(player,place,heading) {
  const x=place.x-player.x, z=place.z-player.z;
  const distance=Math.hypot(x,z);
  return distance<6.5 && (distance<4.6 || x*Math.cos(heading)+z*Math.sin(heading)>.12) &&
    (player.vx*x+player.vz*z)>.48;
}
export function turtleClearance(player,place,heading) {
  const y=place.y-player.y;
  const reach=Math.sqrt(Math.max(0,(TURTLE_RANGE[0]+.018)**2-y*y));
  const x=place.x-player.x,z=place.z-player.z,distance=Math.hypot(x,z);
  if (distance>=reach) return place;
  const angle=distance>.001 ? Math.atan2(z,x) : heading;
  return {...place,x:player.x+reach*Math.cos(angle),z:player.z+reach*Math.sin(angle)};
}
export function turtlePath(age) {
  const a = age * .155;
  const x = 5.15 * Math.sin(a), z = -3 + 3.45 * Math.cos(a);
  const heading = Math.atan2(-3.45 * Math.sin(a), 5.15 * Math.cos(a));
  const lap = a % (Math.PI * 2);
  const breath = lap > 3.6 && lap < 5.15 ? Math.sin((lap - 3.6) / 1.55 * Math.PI) ** 1.7 : 0;
  return { x, z, y: -4.02 + 3.99 * breath, heading, rising: lap > 3.6 && lap < 4.37 };
}
export function filmHeading(heading, yaw, dt, limit = .96, gain = 1) {
  const dead = AIM.deadPixels / STICK_RANGE;
  const length = Math.abs(yaw);
  const strength = clamp((length - dead) / (1 - dead));
  const speed = length < dead ? 0 : (STEERING.slowDegrees + strength * (STEERING.fastDegrees - STEERING.slowDegrees)) * rad;
  const precision = gain<1 ? .23 + .77 * strength * strength : 1;
  return clamp(heading + Math.sign(yaw) * speed * dt * gain * precision, -limit, limit);
}
// Rates are measured in screen pixels with the current lens, not world degrees.
export function filmPan(heading, axis, target, focal, frameHalf, dt, limit = .98) {
  const thumb=Math.abs(axis), dead=AIM.deadPixels/STICK_RANGE;
  if (thumb<=dead) return heading;
  const direction=Math.sign(axis);
  const gap=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  const error=Math.abs(gap)*focal;
  let speed=thumb<=.5 ? 20+230*(thumb-dead)/(.5-dead) : 250+170*(thumb-.5)/.5;
  if (error>frameHalf*4) speed+=Math.min(1650, (error-frameHalf*4)*1.55)*Math.sqrt(thumb);
  if (error<frameHalf) {
    // A driven approach settles at the mark. Releasing the stick leaves aim where it was.
    if (Math.sign(gap)===direction) speed=Math.min(speed,error*3.1);
    else speed*=.20+.8*error/frameHalf;
  }
  return clamp(heading+direction*speed/focal*dt,-limit,limit);
}
export function stepFin(state, index, { framed, surfaced }, dt) {
  if (!state.found || !framed || !surfaced || finCount(state.fins) >= 3) return null;
  if (state.fins[index] === 1) return "repeat";
  state.fins[index] = Math.min(1, state.fins[index] + dt / .86);
  return state.fins[index] === 1 ? "new" : null;
}
export function jumpAt(age) {
  const cycle = JUMP.cue + JUMP.length + JUMP.wait;
  const attempt = Math.floor(age / cycle);
  const time = age % cycle - JUMP.cue;
  const bearing = [.25, .07, .22, .04, .16][attempt % 5];
  const u = clamp(time / JUMP.length);
  return { attempt, time, bearing, height: Math.sin(Math.PI * u), pitch: Math.cos(Math.PI * u), u };
}
export function catchesJump(jump, held, aimed) {
  return held >= .25 && aimed &&
    Math.abs(jump.time - JUMP.length / 2) <= JUMP.window + 1e-8;
}
