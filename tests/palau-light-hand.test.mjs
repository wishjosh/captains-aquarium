// The room of light in the hand: a slow turn, a fast one, a finger among the lights, and nobody at all.
import test from "node:test";
import assert from "node:assert/strict";
import { DT, all, mean, rest, run } from "./palau-light-kit.mjs";
const { ROOM, newRoom, hold, letGo, touch, stepRoom, gathered } = await import("../site/studies/captain-dive/palau-light-rules.mjs");

test("only a fast turn takes them all along, and they come to rest after it", () => {
  const turn = (room, speed, seconds) => { const from = room.sun.at; return run(room, seconds, t => hold(room, from + speed * t)); };
  assert.ok(turn(rest(.3, 6), .9, 3).whirl < .02, "a slow turn");
  for (const way of [1, -1]) {
    const room = turn(rest(.3, 6), way * 6, 3);
    assert.ok(room.whirl > .85, `${room.whirl}`);
    const round = mean(all(room, (x, y, i) => (x * room.vy[i] - y * room.vx[i]) / (x * x + y * y + .2)));
    assert.ok(round * way > .8, `they go the way of the sun: ${round}`);
    letGo(room);
    run(room, 9);
    assert.ok(room.whirl < .02 && Math.abs(room.sun.spin) < .05, "it dies down by itself");
  }
});

test("however fast the hand is, no light flickers and nothing jumps", () => {
  const room = rest(.3, 4), was = [...room.light];
  let most = 0, leap = 0, glow = 0;
  const x = room.x.slice(), y = room.y.slice(), g = room.glow.slice();
  run(room, 8, t => {
    room.light.forEach((v, i) => { most = Math.max(most, Math.abs(v - was[i])); was[i] = v; });
    for (let i = 0; i < x.length; i++) { leap = Math.max(leap, Math.hypot(room.x[i] - x[i], room.y[i] - y[i])); glow = Math.max(glow, Math.abs(room.glow[i] - g[i])); }
    x.set(room.x); y.set(room.y); g.set(room.glow);
    hold(room, t * 9);
  });
  assert.ok(most < .04, `the light of the room changes by ${most} in a picture`);
  assert.ok(leap < .8, `a light moves ${leap} in a picture`);
  assert.ok(glow < .2, `a light changes by ${glow} in a picture`);
});

test("a finger among them makes a ring, and they gather again", () => {
  const room = rest(.3), sunk = () => room.flock.blow.reduce((a, b) => Math.max(a, b), 0);
  const x = mean(all(room, x => x)), y = mean(all(room, (x, y) => y));
  // Those that lie near the finger when it comes down.
  const near = all(room, (px, py, i) => Math.hypot(px - x, py - y) < 1.6 ? i : -1).filter(i => i >= 0), rush = () => mean(near.map(i => Math.hypot(room.vx[i], room.vy[i]))), quiet = rush();
  assert.ok(near.length > 20);
  const first = touch(room, x, y), second = touch(room, x, y);
  assert.ok(second.power > first.power, "one after another grows greater");
  let blown = 0, moved = 0;
  run(room, 2.5, () => { blown = Math.max(blown, sunk()); moved = Math.max(moved, rush()); });
  assert.ok(blown > .1 && moved > 2 * quiet, `${blown} ${moved} ${quiet}`);
  run(room, 14);
  assert.ok(gathered(room) > .8, `${gathered(room)}`);
});

test("left in peace they breathe together, then the day goes on by itself", () => {
  const room = rest(.3, 9);
  assert.ok(room.rest > .9);
  let low = 9, high = 0;
  run(room, 4.5, () => { const now = mean([...room.glow]); low = Math.min(low, now); high = Math.max(high, now); });
  assert.ok(high - low > .1, `${low} to ${high}`);
  const was = room.sun.at;
  run(room, 14);
  assert.ok(room.sun.at - was > .1 && room.sun.spin > 0, "the sun has gone on");
  const asleep = room.idle;
  hold(room, room.sun.at);
  stepRoom(room, DT);
  assert.ok(asleep > ROOM.alone && room.idle === 0 && Math.abs(room.sun.spin) < .1, "a hand stops it");
});

test("with less motion wished for, nothing whirls, rolls on or goes by itself", () => {
  const room = run(newRoom({ reduced: true }), 3), from = room.sun.at;
  run(room, 3, t => hold(room, from + 6 * t));
  assert.equal(room.whirl, 0);
  letGo(room);
  const there = room.sun.at;
  run(room, 40);
  assert.equal(room.sun.at, there);
});
