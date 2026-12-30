// The room of light played without a page: some seconds of it, and what can be read from it. Shared by the two tests of the room.
const { ROOM, newRoom, stepRoom } = await import("../site/studies/captain-dive/palau-light-rules.mjs");
export const DT = 1 / 60, QUARTER = Math.PI / 2;

// `seconds` of play; `each(t)` may move the hand.
export function run(room, seconds, each, more) {
  for (let i = 0, n = Math.round(seconds / DT); i < n; i++) { each?.(i * DT, i); stepRoom(room, DT, more); }
  return room;
}
// The sun is put somewhere and stays there. The same wait is played once, and every test gets a copy of its own.
const waited = new Map();
export function rest(a, seconds = 14) {
  const key = `${a} ${seconds}`;
  if (!waited.has(key)) waited.set(key, run(newRoom({ at: a }), seconds));
  const { flock: { throw: _, ...flock }, ...room } = waited.get(key), copy = structuredClone({ ...room, flock });
  let s = 7;
  copy.flock.throw = () => (s = s * 16807 % 2147483647) / 2147483647;
  return copy;
}
export const all = (room, f) => Array.from({ length: room.flock.count }, (_, i) => f(room.x[i], room.y[i], i));
export const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
// How far they have come to the side of the sun, -1 to 1.
export const sunward = room => mean(all(room, (x, y) => x * Math.cos(room.sun.at) + y * Math.sin(room.sun.at))) / ROOM.r;
export const pace = room => mean(all(room, (x, y, i) => Math.hypot(room.vx[i], room.vy[i])));
