// The room of light: the four times, how the lights follow the sun, where everything stands, and that the record is only read.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DT, QUARTER, all, mean, pace, rest, run, sunward } from "./palau-light-kit.mjs";
const at = "../site/studies/captain-dive/";
const { ROOM, TIMES, timeAt, lightAt, newRoom, hold, letGo, touch, stepRoom, gathered } = await import(at + "palau-light-rules.mjs");
const { roomPlaces } = await import(at + "palau-light-places.mjs");
const { lightDoor } = await import(at + "palau-light-door.mjs");
const { againRecord, finish, finished, normalize } = await import(at + "palau-rules.mjs");

test("once round is a day: morning, noon, late afternoon, night", () => {
  const seen = [];
  for (let i = 0; i < 360; i++) { const now = timeAt(-.2 + i / 360 * 2 * Math.PI); if (seen.at(-1) !== now) seen.push(now); }
  assert.deepEqual(seen, TIMES);
  for (let a = -7; a < 7; a += .01) {
    const light = lightAt(a);
    assert.ok(light.every(v => v >= 0 && v <= 1) && Math.abs(light.reduce((x, y) => x + y) - 1) < 1e-9, `the four make one light at ${a}`);
  }
  for (const [i, a] of [.35, QUARTER, Math.PI - .35, -QUARTER].entries()) { assert.equal(timeAt(a), TIMES[i]); assert.ok(lightAt(a)[i] > .95); }
});

test("the lights go to the sun and lie in a heap just before the shade", () => {
  for (const a of [.3, Math.PI - .3]) {
    const room = rest(a);
    assert.ok(gathered(room) > .85, `${gathered(room)} are close before the shade`);
    assert.ok(sunward(room) > .3 && sunward(room) < ROOM.shade, `${sunward(room)}`);
    const over = all(room, (x, y) => x * Math.cos(a) + y * Math.sin(a) > room.edge + .1).filter(Boolean).length;
    assert.equal(over, 0, "none lies in the shade");
  }
});

test("dragged across, they follow to the other side", () => {
  const room = rest(.3), before = mean(all(room, x => x));
  run(room, 3, t => hold(room, .3 + (Math.PI - .6) * Math.min(1, t / 2.6)));
  letGo(room);
  const halfway = pace(room);
  run(room, 10);
  assert.ok(before > 1.5 && mean(all(room, x => x)) < -1.5, "from the right side to the left");
  assert.ok(halfway > 3 * pace(room), "they flow while they are on their way and lie quiet when they are there");
  assert.equal(room.whirl, 0);
});

test("at the top of the day they gather in the middle and go slowly round", () => {
  const room = rest(QUARTER), cx = mean(all(room, x => x)), cy = mean(all(room, (x, y) => y));
  assert.ok(Math.hypot(cx, cy) < 2.2, `${cx} ${cy}`);
  const round = all(room, (x, y, i) => ((x - cx) * room.vy[i] - (y - cy) * room.vx[i]) / ((x - cx) ** 2 + (y - cy) ** 2 + .1));
  assert.ok(Math.abs(mean(round)) > .1 && Math.abs(mean(round)) < 1, `${mean(round)}`);
});

test("by night they are all over the room, and the morning brings them back", () => {
  const room = rest(.3), of = room => all(room, (x, y, i) => room.out[i] > .9).filter(Boolean).length / room.flock.count;
  assert.equal(of(room), 0);
  const wide = room => { const xs = all(room, x => x), ys = all(room, (x, y) => y); return Math.hypot(...[xs, ys].map(l => Math.sqrt(mean(l.map(v => (v - mean(l)) ** 2))))); }, heap = wide(room);
  run(room, 9, () => hold(room, -QUARTER));
  assert.equal(timeAt(room.sun.at), "night");
  assert.ok(of(room) > .5 && of(room) < .75, `${of(room)} have left the round`);
  assert.ok(wide(room) > 1.8 * heap, "those that stay lie all over it");
  run(room, 14, () => hold(room, .3));
  assert.equal(of(room), 0);
  assert.ok(gathered(room) > .8);
});

test("whatever is done, every light stays in the round and every number is a number", () => {
  let s = 11;
  const dice = () => (s = s * 16807 % 2147483647) / 2147483647, room = newRoom();
  for (let i = 0; i < 1500; i++) {
    if (dice() < .1) hold(room, dice() * 20 - 10);
    if (dice() < .05) letGo(room);
    if (dice() < .2) touch(room, dice() * 12 - 6, dice() * 12 - 6);
    stepRoom(room, dice() < .1 ? .05 : DT, dice() < .3 ? { finger: { x: dice() * 8 - 4, y: dice() * 8 - 4 } } : {});
    if (i % 25 === 0) for (let j = 0; j < room.flock.count; j++) assert.ok(Math.hypot(room.x[j], room.y[j]) < ROOM.r && Number.isFinite(room.glow[j] + room.vx[j] + room.vy[j] + room.flock.y[j]), `${i} ${j}`);
  }
  const at = room.sun.at;
  stepRoom(room, 0);
  assert.equal(room.sun.at, at);
});

test("on every screen the round, the frames and the words have their own places", () => {
  for (const [w, h, head, side] of [[412, 785, 100, 412], [320, 568, 118, 320], [844, 390, 196, 225], [740, 360, 196, 210], [360, 640, 100, 360], [768, 1024, 90, 768], [320, 568, 160, 320]]) for (const frames of [1, 2, 3]) {
    const p = roomPlaces(w, h, { head, side, frames }), name = `${w}x${h} head ${head}, ${frames}`, { round } = p, sun = 26;
    assert.equal(p.frames.length, frames);
    assert.ok(round.r >= 80 && round.x - round.r - sun >= 0 && round.x + round.r + sun <= w && round.y - round.r - sun >= 0 && round.y + round.r + sun <= h, `the sun stays on the screen: ${name}`);
    if (w < h) assert.ok(round.y - round.r - sun >= head, `below the words: ${name}`); else assert.ok(round.x - round.r - sun >= side - 1, `beside the words: ${name}`);
    for (const [i, f] of p.frames.entries()) {
      assert.ok(f.x >= 4 && f.y >= 4 && f.x + f.w <= w - 4 && f.y + f.h <= h - 4 && f.w >= 70, `a whole frame: ${name}`);
      const dx = Math.max(f.x - round.x, 0, round.x - f.x - f.w), dy = Math.max(f.y - round.y, 0, round.y - f.y - f.h);
      assert.ok(Math.hypot(dx, dy) > round.r + 20, `clear of the sun's way: ${name}`);
      for (const g of p.frames.slice(i + 1)) assert.ok(f.x + f.w <= g.x || f.y + f.h <= g.y, `apart: ${name}`);
    }
  }
});

test("there is a door only for a captain who has seen the whole day in Palau", () => {
  const made = [], node = () => ({ style: {}, append() {}, setAttribute() {}, getContext: () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => (t[k] = v, true) }) });
  globalThis.document = { createElement: () => node() };
  const tank = { before: card => made.push(card) }, whole = finish(againRecord("dawn"), "dawn");
  try {
    assert.ok(finished(whole));
    for (const raw of [null, undefined, "", "{", "null", "[]", JSON.stringify(normalize(null)), JSON.stringify(againRecord("dawn"))]) assert.equal(lightDoor(raw, tank), null, String(raw));
    assert.equal(made.length, 0);
    const card = lightDoor(JSON.stringify(normalize(whole)), tank);
    assert.equal(made[0], card);
    assert.equal(card.href, "palau-light.html");
  } finally { delete globalThis.document; }
});

test("the room only reads what was written down", () => {
  const dir = new URL(at, import.meta.url), files = fs.readdirSync(dir).filter(name => /^palau-light.*\.(mjs|html)$/u.test(name));
  assert.ok(files.length >= 8);
  for (const name of files) assert.doesNotMatch(fs.readFileSync(new URL(name, dir), "utf8"), /setItem|removeItem|\.write\(|localStorage|sessionStorage|indexedDB/u, name);
});
