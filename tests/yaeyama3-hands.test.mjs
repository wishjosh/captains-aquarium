// Winter handwork. The browser checks gestures on the actual stage; these check the rules behind it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crossing, differentSpot, eyeAt, feeding, haul, HOLES, LIVING, newLine, RESTING } from "../site/studies/captain-dive/yaeyama3-hands-rules.mjs";
import { PATTERNS } from "../site/studies/captain-dive/yaeyama3-patterns.mjs";

test("the eye is clear for over half a swell, and two near misses open the whole swell", () => {
  const swell = Array.from({ length: 360 }, (_, i) => i * Math.PI / 180 / 2.18);
  const open = swell.filter(t => eyeAt(t, 0, false).ready).length;
  assert.ok(open > 180 && open < 270);
  for (const t of swell) {
    const now = eyeAt(t, 0), next = eyeAt(t, 1);
    assert.ok(next.reach > now.reach && (next.ready || !now.ready));
    assert.ok(eyeAt(t, 2).ready);
    assert.deepEqual(eyeAt(t, 0, true), eyeAt(t + 1, 0, true));
  }
});
test("a long draw can win only half, and the next draw needs a return or a lift", () => {
  const line = newLine();
  assert.equal(haul(line, 1700), .5);
  for (let i = 0; i < 900; i++) {
    haul(line, 0);
    haul(line, -3);
    haul(line, 3);
  }
  assert.equal(line.amount, .5);
  haul(line, -30);
  haul(line, 78);
  assert.equal(line.amount, 1);
  assert.equal(line.pulls, 2);
  assert.equal(haul(line, 60), 0);
});
test("three ordinary draws, or a child's short draws, take in the whole line without losing distance", () => {
  for (const length of [52, 13, 6]) {
    const line = newLine();
    for (let i = 0; i < 156 / length; i++) {
      const previous = line.amount;
      assert.ok(haul(line, length) > 0);
      haul(line, -30);
      assert.ok(line.amount > previous);
    }
    assert.equal(line.amount, 1);
    assert.equal(line.pulls, 156 / length);
  }
});
test("all four prints show only one identity; each wrong pair has a real spot absent on the other belly", () => {
  assert.equal(PATTERNS.length, 4);
  assert.equal(PATTERNS[3].length, 3);
  assert.ok(PATTERNS.every(a => a.some(p => Math.abs(p.x) > .3) && a.some(p => p.z > .12)));
  for (const a of PATTERNS) {
    for (const p of a) {
      assert.ok(Math.abs(p.x) + p.r < .48 && Math.abs(p.z) + p.r < .457);
      assert.ok(p.r >= .019);
    }
    for (const b of PATTERNS) {
      const p = differentSpot(a, b);
      if (a === b) { assert.equal(p, null); continue; }
      assert.ok(a.includes(p) || b.includes(p));
      const gap = Math.min(...(a.includes(p) ? b : a).map(q => Math.hypot(q.x - p.x, q.z - p.z) - q.r));
      assert.ok(gap > p.r, "the mark is over bare skin in the other picture");
    }
  }
});
test("a rapid sweep sees every crossed branch in order, including both end points", () => {
  const a = { x: 0, y: 1 }, b = { x: 5, y: 1 };
  for (const x of [0, 1, 2, 3, 4, 5]) assert.equal(crossing(a, b, { x, y: 1.26 }, .3), x / 5);
  assert.equal(crossing(a, b, { x: 1, y: 1.5 }, .3), Infinity);
  assert.equal(crossing(a, a, a, .2), 0);
  assert.equal(crossing(a, a, b, .2), Infinity);
});
test("the polyps are already spread in darkness; a meal, not a visit, draws them in", () => {
  const starts = new Set();
  for (let i = 0; i < 15; i++) {
    assert.equal(feeding(0, i).open, 1);
    const cycle = Array.from({ length: 260 }, (_, frame) => feeding(frame / 100, i));
    const closed = cycle.findIndex(p => p.open < .3);
    starts.add(closed);
    assert.ok(closed > 0);
    assert.ok(cycle[closed].approach > .98);
    assert.ok(cycle.some(p => p.size === 1 && p.open === 1));
    assert.ok(cycle.some(p => p.approach === 1 && p.size === 0 && p.tuck === 1));
    assert.equal(feeding(2.6, i).open, 1);
  }
  assert.ok(starts.size >= 6);
});
test("five clams and five empty sockets; none have returned to the three already empty in autumn", () => {
  assert.equal(HOLES.length, 10);
  assert.equal(new Set(LIVING).size, 5);
  assert.equal(HOLES.filter((_, i) => !LIVING.includes(i)).length, 5);
  const net = readFileSync(new URL("../site/studies/captain-dive/yaeyama2-net.mjs", import.meta.url), "utf8");
  const empty = JSON.parse(net.match(/export const EMPTY = Object.freeze\((\[.*?\])\)/)[1]);
  for (const i of LIVING) assert.ok(HOLES[i] && !empty.includes(i));
  assert.equal(RESTING, .5);
  const art = readFileSync(new URL("../site/studies/captain-dive/yaeyama3-bloom-art.mjs", import.meta.url), "utf8");
  assert.equal(art.match(/body\.userData\.update\(/g)?.length, 1);
  assert.match(art, /body\.userData\.update\(0, \{ open: RESTING \}\)/);
});
