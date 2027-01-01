// The weir's sea: where the water is shallow and deep at each height of the tide, walking that turns to swimming
// without flicking back and forth, a captain who goes round what stands there, and the way in from Jeju's map.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid74";
import { steps, taskOf, againRecord, yaeyamaKey } from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid74";
import { items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid74";
import { keys } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid74";
import { walk, newWalker, WALK } from "../site/studies/captain-dive/harbor-rules.mjs?v=kid74";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const LEVELS = [S.TIDE.low, S.TIDE.evening, S.TIDE.full];
const push = (x, z, speed = 1) => { const d = Math.hypot(x, z); return { mode: "walk", x: x / d, z: z / d, speed }; };
const weir = { depthAt: S.depthAt, shelves: S.wallShut }, floats = (was, p, level) => S.afloat(was, S.wadingOut(weir, p, level), level);
// Goes about as the page does: walking in the shallows, swimming in the deep.
function goer(x, z, level = 0) {
  let walker = newWalker(x, z, 0), floater = floats(false, walker, level) ? S.newFloater(x, z, 0, 0, 0, level) : null, changes = 0;
  return {
    get at() { return floater ?? walker; },
    get swimming() { return !!floater; },
    get changes() { return changes; },
    step(intent, dt) {
      if (floater) {
        S.swim(floater, intent, dt, level);
        if (!floats(true, floater, level)) { walker = Object.assign(newWalker(floater.x, floater.z, floater.heading), { vx: floater.vx, vz: floater.vz }); floater = null; changes++; }
      } else {
        walk(walker, intent, dt, { clear: p => S.keepClear(p, level), run: WALK.run });
        if (floats(false, walker, level)) { floater = S.newFloater(walker.x, walker.z, walker.heading, 0, 0, level); changes++; }
      }
    },
  };
}

test("the floor: ankle deep at the start, a pool to swim in, deeper beyond the wall", () => {
  assert.ok(S.depthAt(S.START.x, S.START.z) < .35, "the start is shallow");
  assert.ok(S.depthAt(S.POOL.x, S.POOL.z) > S.WADE.low.swim, "the pool is deep enough to swim");
  assert.ok(S.depthAt(0, -6) > S.WADE.low.swim, "outside the wall it is deep");
  assert.ok(S.depthAt(0, S.FIELD.surf - 4) > 4, "past the surf the sea drops away");
  assert.ok(S.bottom(0, S.FIELD.south + 1.5) > 0, "the beach is dry");
});

test("one number raises the water everywhere, and in the evening he still stands where the shoal comes", () => {
  for (const [x, z] of [[S.START.x, S.START.z], [S.POOL.x, S.POOL.z], [0, -6]])
    for (const level of LEVELS) assert.ok(Math.abs(S.depthAt(x, z, level) - S.depthAt(x, z) - level) < 1e-9);
  const { x, z } = S.PLACES.tide;
  assert.equal(S.afloat(false, S.depthAt(x, z, S.TIDE.evening), S.TIDE.evening), false, "he walks there in the evening");
  assert.equal(S.afloat(false, S.depthAt(x, z, S.TIDE.full), S.TIDE.full), true, "and swims there at high water");
});

test("walking turns to swimming at one depth and back at a shallower one", () => {
  for (const level of LEVELS) {
    const { swim, walk } = S.wading(level);
    assert.equal(S.afloat(false, swim - .01, level), false);
    assert.equal(S.afloat(false, swim + .01, level), true);
    assert.equal(S.afloat(true, swim - .01, level), true, "once swimming he stays so a little shallower");
    assert.equal(S.afloat(true, walk - .01, level), false);
    assert.ok(swim - walk >= .2);
  }
  // With the water out he walks up to his chest. At high water he swims from the hip on, for the way leads over the wall.
  assert.equal(S.afloat(false, 1.24, S.TIDE.low), false, "waist deep he walks");
  assert.equal(S.afloat(false, 1.24, S.TIDE.evening), false);
  assert.equal(S.afloat(false, 1.24, S.TIDE.full), true);
  // Into the pool and out the far side: one change each way, no flicker at the edge.
  for (const level of [S.TIDE.low, S.TIDE.evening]) {
    const g = goer(S.START.x, S.START.z, level), way = push(S.POOL.x - S.START.x, S.POOL.z - S.START.z);
    let swam = false;
    for (let i = 0; i < 60 * 3; i++) { g.step(way, 1 / 60); swam ||= g.swimming; }
    assert.ok(swam, "he swims in the pool");
    assert.ok(g.changes <= 2, "changes " + g.changes);
  }
});

test("the swimmer rides just under the water and clear of the floor at every tide", () => {
  for (const level of LEVELS) for (let x = -12; x <= 12; x += 1.5) for (let z = -13; z <= 12; z += 1.5) {
    if (S.depthAt(x, z, level) <= S.wading(level).walk) continue; // there he walks
    const y = S.swimHeight(x, z, level);
    assert.ok(y < level && y - S.bottom(x, z) >= S.SWIM.clear - 1e-9, `height ${y} at ${x},${z}, tide ${level}`);
    // At high water he comes up a little to pass over the wall.
    if (level < S.WALL.over) assert.ok(y >= level - S.SWIM.level - 1e-9);
  }
});

test("he never stands on a coral or in the wall, at any tide, at 60 and at 30 pictures a second", () => {
  for (const level of LEVELS) for (const rate of [60, 30]) {
    let far = 0, swum = 0;
    for (let run = 0; run < 5; run++) {
      const g = goer(S.START.x, S.START.z, level);
      let way = push(1, 0);
      for (let i = 0; i < rate * 40; i++) {
        // A thumb that goes somewhere new every second or so, pressing on into whatever is there.
        if (i % rate === 0) { const a = S.seed(run * 131 + i / rate) * Math.PI * 2; way = push(Math.sin(a), -Math.cos(a), .5 + .5 * S.seed(run * 17 + i)); }
        g.step(way, 1 / rate);
        const p = g.at;
        assert.ok(Number.isFinite(p.x + p.z + (p.y ?? 0)));
        assert.equal(S.blocked(p.x, p.z, 0, level), null, `at ${p.x.toFixed(2)},${p.z.toFixed(2)} (${rate}, tide ${level})`);
        assert.ok(p.x >= S.FIELD.west - 1e-6 && p.x <= S.FIELD.east + 1e-6 && p.z >= S.FIELD.north - 1e-6 && p.z <= (level < S.WALL.over ? S.FIELD.south : S.FIELD.shore) + 1e-6, "inside the field");
        far = Math.max(far, Math.hypot(p.x - S.START.x, p.z - S.START.z));
        swum += g.swimming ? 1 : 0;
      }
    }
    assert.ok(far > 8, "he gets about: " + far.toFixed(1));
    // With the water out only the middle of the pool is over his chest, and the sea beyond the gap.
    assert.ok(swum > rate * (level < S.WALL.over ? 2 : 12), `and swims part of the time: ${(swum / rate).toFixed(1)}s at tide ${level}`);
  }
});

test("the gap lets him through at low water; the wall does not, until the water stands over it", () => {
  const a = S.WEIR.gap.at, gapX = S.WEIR.x + Math.sin(a) * S.WEIR.r, gapZ = S.WEIR.z - Math.cos(a) * S.WEIR.r;
  const inside = { x: S.WEIR.x + Math.sin(a) * (S.WEIR.r - 2.4), z: S.WEIR.z - Math.cos(a) * (S.WEIR.r - 2.4) };
  const g = goer(inside.x, inside.z), out = push(gapX - inside.x, gapZ - inside.z);
  for (let i = 0; i < 60 * 5; i++) g.step(out, 1 / 60);
  assert.ok(S.weirAt(g.at.x, g.at.z).off > 1, "through the gap: " + JSON.stringify(S.weirAt(g.at.x, g.at.z)));
  for (const level of LEVELS) {
    const h = goer(S.WEIR.x - 3, S.WEIR.z - S.WEIR.r + 3, level);
    for (let i = 0; i < 60 * 6; i++) h.step(push(-.25, -1), 1 / 60);
    const { off } = S.weirAt(h.at.x, h.at.z);
    assert.ok(level < S.WALL.over ? off < 0 : off > 1, `tide ${level}: ${off.toFixed(2)}`);
  }
});

test("every step's place can be stood at and reached from where the step before it ended", () => {
  // A walk over a grid of .4 m by the captain's own width.
  const reachable = (from, to, reach) => {
    const s = .4, key = (i, j) => i + "," + j, seen = new Set(), queue = [[Math.round(from.x / s), Math.round(from.z / s)]];
    seen.add(key(...queue[0]));
    for (const [i, j] of queue) {
      if (Math.hypot(i * s - to.x, j * s - to.z) < reach) return true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (i + a) * s, z = (j + b) * s, k = key(i + a, j + b);
        if (seen.has(k) || x < S.FIELD.west || x > S.FIELD.east || z < S.FIELD.north || z > S.FIELD.south) continue;
        seen.add(k);
        if (!S.blocked(x, z, .48) && !S.solids.some(o => Math.hypot(o.x - x, o.z - z) < o.r + .48)) queue.push([i + a, j + b]);
      }
    }
    return false;
  };
  let at = S.STARTS.arrive;
  for (const { id } of steps) {
    const post = S.POSTS[id], start = S.STARTS[id];
    assert.ok(post && start, id);
    assert.ok(S.depthAt(post.x, post.z, S.TIDE.evening) < S.WADE.full.swim, "Nagi stands in the shallows: " + id);
    assert.equal(S.blocked(start.x, start.z, S.BODY - .02), null, "the start is clear: " + id);
    const { place } = taskOf(againRecord(id)), to = S.PLACES[place] ?? post, reach = to.reach ?? 1.8;
    assert.ok(reachable(at, to, reach), "a way to " + id);
    assert.ok(reachable(start, to, reach), "a way from its own start to " + id);
    at = to;
  }
  for (const spot of [S.PLACES.puffer, S.PLACES.star, ...S.NOOKS]) assert.ok(reachable(S.STARTS.pool, spot, 1.7), JSON.stringify(spot));
});

test("the damselfish stay in the water, above the floor, off their rock, and face the way they go", () => {
  assert.equal(S.FISH.length, 14);
  assert.equal(S.NOOKS.length, 6);
  assert.equal(S.NOOKS.filter(nook => nook.male).length, 1, "one male");
  for (const f of S.FISH) for (let t = 0; t < 60; t += .7) {
    const p = S.fishAt(f, t), q = S.fishAt(f, t + .05);
    assert.ok(p.y < -.1, "under the water");
    assert.ok(p.y > S.bottom(p.x, p.z) + .1, "above the floor at " + p.x.toFixed(1) + "," + p.z.toFixed(1));
    const went = Math.atan2(q.x - p.x, -(q.z - p.z));
    assert.ok(Math.abs(Math.atan2(Math.sin(went - p.heading), Math.cos(went - p.heading))) < .2, "heading");
  }
});

test("only the chapter's own record is written, from one file; Jeju's pages lead here from one hidden key", async () => {
  const names = (await readdir(dir)).filter(name => /^yaeyama.*\.(mjs|html|css)$/u.test(name));
  for (const name of names) {
    const text = await readFile(new URL(name, dir), "utf8");
    assert.ok(!text.includes("\r"), name + " has plain line ends");
    if (name !== "yaeyama-rules.mjs") assert.ok(!/localStorage|sessionStorage|indexedDB/u.test(text), name + " keeps no record");
  }
  const rules = await readFile(new URL("yaeyama-rules.mjs", dir), "utf8");
  assert.equal(rules.match(/setItem/gu).length, 1);
  assert.ok(!Object.values(keys).includes(yaeyamaKey));
  const page = await readFile(new URL("jeju.html", dir), "utf8");
  assert.match(page, /<button id="to-seas"[^>]* hidden>/u, "hidden until the map has read the record; tests/seas.test.mjs says when it opens");
  for (const name of ["reef.html", "index.html", "far.html"]) {
    const text = await readFile(new URL(name, dir), "utf8").catch(() => "");
    assert.ok(!text.includes("yaeyama"), name + " does not lead here");
  }
});

test("the check room opens each of the nine scenes at its own step, in a record that holds nothing of Jeju", () => {
  const mine = items.filter(item => !item.seed?.seaStep && item.group === "yaeyama");
  assert.deepEqual(mine.map(item => item.seed.yaeyama), steps.map(step => step.id));
  for (const item of mine) {
    const { localStorage, sessionStorage } = makeRecords(item);
    assert.deepEqual([...localStorage.keys()], [yaeyamaKey]);
    assert.equal(sessionStorage.size, 0);
    assert.equal(JSON.parse(localStorage.get(yaeyamaKey)).step, item.seed.yaeyama);
    assert.equal(item.done({ localStorage, sessionStorage }), false);
    localStorage.set(yaeyamaKey, JSON.stringify({ step: "done" }));
    assert.equal(item.done({ localStorage, sessionStorage }), true);
  }
});

test("a hand that only follows the arrow gets to every place of the chapter, from either side of the weir", () => {
  const goals = [...Object.values(S.PLACES), S.POOL, ...Object.values(S.POSTS)], starts = [...Object.values(S.STARTS), S.PLACES.turtle, { x: -8, z: 3 }, { x: -2, z: 1.2 }, { x: 0, z: 2.3 }, { x: -12.5, z: 11 }, { x: 11.5, z: 6 }, { x: 2, z: -12 }];
  for (const level of [S.TIDE.low, S.TIDE.evening]) for (const [i, from] of starts.entries()) for (const [j, goal] of goals.entries()) {
    const p = { x: from.x, z: from.z };
    S.keepClear(p, level);
    let t = 0, aside = 0, tries = 0, best = { x: p.x, z: p.z, t: 0 };
    for (; t < 40 && Math.hypot(p.x - goal.x, p.z - goal.z) > 1.4; t += .05) {
      const to = S.nextOnWay(p, goal, level), d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
      // The thumb is never exact.
      const a = Math.atan2(to.z - p.z, to.x - p.x) + .35 * Math.sin(t * 2.1 + i + j) + (t < aside ? (tries % 2 ? 1.4 : -1.4) : 0);
      // Stopped by a coral or a rock he can see, he goes a little to one side, then to the other.
      if (Math.hypot(p.x - best.x, p.z - best.z) > .5) best = { x: p.x, z: p.z, t };
      else if (t - best.t > .6) { aside = t + .7 + .3 * tries++; best = { x: p.x, z: p.z, t: aside }; }
      const step = Math.min(d, 2.4 * .05);
      p.x += Math.cos(a) * step;
      p.z += Math.sin(a) * step;
      S.keepClear(p, level);
    }
    assert.ok(t < 40, `${i} to ${j} at ${level}: stopped at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});
