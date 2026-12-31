// The arrow of chapter two leads round the corals: whoever goes where it points comes there.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid69";
import * as Q from "../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid69";
import { newWay, standsFree } from "../site/studies/captain-dive/yaeyama2-way.mjs?v=kid69";

// A hand that does nothing but push to where the arrow points.
function follow(from, goal, level, reach) {
  const p = S.newFloater(from.x, from.z, from.heading ?? 0, 0, 0, level), way = newWay();
  let far = 0;
  for (let t = 0; t < 40; t += 1 / 30) {
    const found = way.find(p, goal, level);
    if (!t) far = found.far;
    if (Math.hypot(p.x - goal.x, p.z - goal.z) < reach) return { t, far };
    const x = found.at.x - p.x, z = found.at.z - p.z, l = Math.hypot(x, z) || 1;
    S.swim(p, { mode: "walk", x: x / l, z: z / l, speed: 1 }, 1 / 30, level);
  }
  return { t: Infinity, far, x: p.x, z: p.z };
}
const full = S.TIDE.full;
// Every place he can swim to: the small hollows shut in by corals all round are not among them.
const G = .2, key = (i, j) => i + "," + j, reached = new Set();
for (let q = [[22, 8]]; q.length;) { const [i, j] = q.pop(); if (reached.has(key(i, j)) || !standsFree(i * G, j * G, full)) continue; reached.add(key(i, j)); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
const goals = { ...Object.fromEntries(Q.PECKS.map((p, i) => ["peck" + i, p])), station: Q.STATION, corals: Q.PLACES2.corals, clam: Q.PLACES2.clam };

test("from the hollow between two corals where he once stuck, the arrow leads out and on", () => {
  const got = follow({ x: -3.45, z: -1.27 }, Q.STATION, full, 1);
  assert.ok(got.t < 12, JSON.stringify(got));
});
test("at high water the arrow leads from every open place to every place of the scenes", () => {
  let slow = 0, n = 0;
  for (let x = -12; x <= 12; x += 2) for (let z = -12; z <= 12; z += 2) {
    if (!reached.has(key(Math.round(x / G), Math.round(z / G)))) continue;
    for (const [name, goal] of Object.entries(goals)) {
      const got = follow({ x, z }, goal, full, 1);
      assert.ok(got.t < 25, `${x},${z} -> ${name} ${JSON.stringify(got)}`);
      slow = Math.max(slow, got.t); n++;
    }
    for (const [name, goal] of Object.entries(Q.ANEMONES)) assert.ok(follow({ x, z }, goal, full, 3.2).t < 25, `${x},${z} -> ${name}`);
  }
  assert.ok(n > 300 && slow < 25);
});
test("with nothing between, the arrow points at the place itself", () => {
  const goal = Q.PLACES2.corals, found = newWay().find({ x: -6.3, z: 2.6 }, goal, full);
  assert.equal(found.at, goal);
});
