// The same at low water after the typhoon: round the corals and the wall, and through the place that fell.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid71";
import * as Q from "../site/studies/captain-dive/yaeyama2-sea.mjs?v=kid71";
import { newWay, standsFree } from "../site/studies/captain-dive/yaeyama2-way.mjs?v=kid71";

function follow(from, goal, level, reach) {
  const p = S.newFloater(from.x, from.z, 0, 0, 0, level), way = newWay();
  for (let t = 0; t < 45; t += 1 / 30) {
    if (Math.hypot(p.x - goal.x, p.z - goal.z) < reach) return t;
    const { at } = way.find(p, goal, level), x = at.x - p.x, z = at.z - p.z, l = Math.hypot(x, z) || 1;
    S.swim(p, { mode: "walk", x: x / l, z: z / l, speed: 1 }, 1 / 30, level);
  }
  return Infinity;
}
for (const [name, open] of [["fallen", true], ["mended", false]]) test(`at low water with the wall ${name} the arrow leads from every open place to every place`, () => {
  S.setBreach(open, open ? Q.RUBBLE : []);
  const G = .2, low = S.TIDE.low, reached = new Set();
  for (let q = [[-21, 51]]; q.length;) { const [i, j] = q.pop(), k = i + "," + j; if (reached.has(k) || !standsFree(i * G, j * G, low)) continue; reached.add(k); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  let n = 0;
  for (let x = -12; x <= 12; x += 3) for (let z = -12; z <= 14; z += 2) {
    if (!reached.has(Math.round(x / G) + "," + Math.round(z / G))) continue;
    for (const place of ["breach", "lost", "coral"]) { const goal = Q.PLACES2[place], t = follow({ x, z }, goal, low, goal.reach); assert.ok(t < 40, `${x},${z} -> ${place} ${t}`); n++; }
  }
  assert.ok(n > 100, String(n));
  S.setBreach(false);
});
