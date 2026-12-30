// The slow boat over the lagoon: the water follows the boat, nobody is touched, every hand gets to the reef's edge.
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../site/studies/captain-dive/ningaloo1-slow-rules.mjs";
import { words } from "../site/studies/captain-dive/ningaloo1-slow-words.mjs";

const toLane = (s, k) => { const w = Math.atan2(R.laneAt(s.z - 5) - s.x, 5); return { x: k * Math.sin(w), z: -k * Math.cos(w) }; };
function play(hand, max = 420, view) {
  const s = R.newSlow(), events = [];
  let near = 9, heads = 9, clear = 0, time = 0;
  for (; time < max && !(s.mode === "end" && s.t > 7); time += 1 / 30) {
    for (const e of R.stepSlow(s, hand(s, time), 1 / 30, view)) events.push({ ...e, at: time });
    if (s.mode === "sail") { for (const a of s.life) near = Math.min(near, R.gapTo(s, a).gap); for (const h of R.HEADS) heads = Math.min(heads, R.gapTo(s, h, h.r).gap); }
    clear += s.stir < .45 ? 1 / 30 : 0;
  }
  return { s, events, near, heads, clear: clear / time, time, met: s.life.filter(a => a.seen).map(a => a.id) };
}
const hands = {
  rest: () => ({ x: 0, z: 0 }),
  rush: () => ({ x: 0, z: -1 }),
  quickAlongTheLane: s => toLane(s, 1),
  slow: s => toLane(s, .42),
  // Hurries, and slows when somebody could be ahead.
  looks: s => toLane(s, s.life.some(a => !a.seen && s.z - a.z > -4 && s.z - a.z < 9) ? .4 : 1),
  jerky: (s, t) => { const n = Math.floor(t / .8), p = toLane(s, n % 5 ? .4 + .6 * R.seed(n) : 0), a = (R.seed(n * 3) - .5) * 1.8; return { x: p.x * Math.cos(a) - p.z * Math.sin(a), z: p.x * Math.sin(a) + p.z * Math.cos(a) }; },
};
const runs = Object.fromEntries(Object.entries(hands).map(([name, hand]) => [name, play(hand)]));

test("quick, the water breaks; slow, it lies still again", () => {
  const s = R.newSlow();
  s.life = [];
  for (let t = 0; t < 3; t += 1 / 60) R.stepSlow(s, { x: 0, z: -1 }, 1 / 60);
  assert.ok(s.stir > .9, "stirred " + s.stir);
  for (let t = 0; t < 4.5; t += 1 / 60) R.stepSlow(s, { x: 0, z: -.35 }, 1 / 60);
  assert.ok(s.speed < R.BOAT.calm && s.stir < .15, "settled " + s.stir);
});
test("every hand comes to the edge of the reef, also one that does nothing", () => {
  for (const [name, r] of Object.entries(runs)) {
    assert.equal(r.s.mode, "end", name);
    assert.ok(r.time > 60 && r.time < 200, `${name}: ${r.time.toFixed(0)} s`);
    assert.deepEqual(r.events.filter(e => ["end", "plane", "radio"].includes(e.name)).map(e => e.name), ["end", "plane", "radio"], name);
  }
});
test("the boat never comes over anybody and never touches the coral", () => {
  for (const [name, r] of Object.entries(runs)) {
    // Even at the nearest the boat's side is still most of the kept distance away.
    assert.ok(r.near > -.45, `${name}: ${r.near.toFixed(2)}`);
    assert.ok(r.heads > .1, `${name}: heads ${r.heads.toFixed(2)}`);
  }
});
test("the lane the current follows keeps clear of the coral heads", () => {
  for (let z = 0; z > R.WAY.end; z -= .5) for (const h of R.HEADS) assert.ok(Math.hypot(R.laneAt(z) - h.x, z - h.z) - h.r - R.BOAT.wide > .9, `z ${z}, head ${h.i}`);
});
test("slowing down shows more: who never slows misses the dugong", () => {
  assert.deepEqual(runs.slow.met.length, 6);
  assert.deepEqual(runs.looks.met.length, 6);
  assert.ok(!runs.rush.met.includes("dugong"));
  assert.ok(runs.rush.clear < runs.slow.clear - .2);
  // Hurrying all the way is not even quicker: the boat has to wait more often.
  assert.ok(runs.rush.time > runs.looks.time - 4, `${runs.rush.time.toFixed(0)} and ${runs.looks.time.toFixed(0)}`);
});
test("quick over the sea grass is asked about, and slowing down then shows the dugong", () => {
  // What an upright phone shows of the sea.
  const phone = { x: 6.3, z: 15.5, ahead: 4.6, share: .55 };
  const ask = calms => {
    const s = R.newSlow();
    let asked = null, times = 0, was = false, seen = null, t = 0;
    for (; t < 200 && s.mode === "sail"; t += 1 / 60) {
      const over = R.overGrass(s);
      if (over && !was) times++;
      was = over;
      if (over) asked ??= t;
      // It is read for not quite two seconds; then the hand goes slowly for a while.
      const heeds = calms && asked !== null && t - asked > 1.8 && t - asked < 8;
      for (const e of R.stepSlow(s, heeds ? toLane(s, .42) : { x: 0, z: -1 }, 1 / 60, phone)) if (e.name === "seen" && e.kind === "dugong") seen = t - asked;
    }
    return { asked, times, seen };
  };
  const on = ask(false), slows = ask(true);
  assert.ok(on.asked !== null && on.seen === null, "who hurries on is asked and does not see it");
  assert.ok(slows.seen > 1.8 && slows.seen < 8, "seen after " + slows.seen);
  // Who is slow anyway, or rests, sees it without being asked.
  for (const hand of [hands.slow, hands.rest]) {
    const s = R.newSlow();
    for (let t = 0; t < 200 && s.mode === "sail"; t += 1 / 60) { assert.ok(!R.overGrass(s)); R.stepSlow(s, hand(s, t), 1 / 60, phone); }
    assert.ok(s.seen.includes("dugong"));
  }
});
test("near somebody the boat stops by itself and goes on when they have passed", () => {
  const s = R.newSlow(), turtle = s.life.find(a => a.id === "turtle2");
  s.life = [turtle];
  Object.assign(turtle, { x: 0, z: -12, home: { x: 0, z: -12 }, clock: 0 });
  s.x = 0;
  let waited = 0, stopped = false, t = 0;
  for (; t < 40 && s.z > -20; t += 1 / 60) { for (const e of R.stepSlow(s, { x: 0, z: -1 }, 1 / 60)) if (e.name === "wait") stopped = true; if (s.waiting) { waited += 1 / 60; assert.ok(s.speed < 3.2); } }
  assert.ok(stopped && waited > .5 && waited < 14, `waited ${waited.toFixed(1)}`);
  assert.ok(s.z <= -20, "it went on");
});
test("what is said is short, and claims nothing that is not known", () => {
  const lines = Object.values(words).flatMap(w => typeof w === "string" ? [w] : Object.values(w));
  for (const line of lines) { assert.ok(line.length <= 24, line); assert.doesNotMatch(line, /친구|가족|식구|잡아|잡기|쉬움|어려움|부딪|알을 먹|건강/, line); }
});
