// The Yaeyama trial's rules: where the water is shallow and deep, walking that turns to swimming
// without flicking back and forth, and a captain who goes round the corals and the wall.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as S from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid46";
import { walk, newWalker, WALK } from "../site/studies/captain-dive/harbor-rules.mjs?v=kid46";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const push = (x, z, speed = 1) => { const d = Math.hypot(x, z); return { mode: "walk", x: x / d, z: z / d, speed }; };
// Goes about as the page does: walking in the shallows, swimming in the deep.
function goer(x, z) {
  let walker = newWalker(x, z, 0), floater = null, changes = 0;
  return {
    get at() { return floater ?? walker; },
    get swimming() { return !!floater; },
    get changes() { return changes; },
    step(intent, dt) {
      if (floater) {
        S.swim(floater, intent, dt);
        if (!S.afloat(true, S.depthAt(floater.x, floater.z))) { walker = newWalker(floater.x, floater.z, floater.heading); floater = null; changes++; }
      } else {
        walk(walker, intent, dt, { clear: S.keepClear, run: WALK.run });
        if (S.afloat(false, S.depthAt(walker.x, walker.z))) { floater = S.newFloater(walker.x, walker.z, walker.heading); changes++; }
      }
    },
  };
}

test("the floor: ankle deep at the start, a pool to swim in, deeper beyond the wall", () => {
  assert.ok(S.depthAt(S.START.x, S.START.z) < .35, "the start is shallow");
  assert.ok(S.depthAt(S.POOL.x, S.POOL.z) > S.WADE.swim, "the pool is deep enough to swim");
  assert.ok(S.depthAt(0, -6) > S.WADE.swim, "outside the wall it is deep");
  assert.ok(S.depthAt(0, S.FIELD.surf - 4) > 4, "past the surf the sea drops away");
  assert.ok(S.bottom(0, S.FIELD.south + 1.5) > 0, "the beach is dry");
  assert.equal(S.blocked(S.START.x, S.START.z, S.BODY), null, "nothing stands on the start");
});

test("walking turns to swimming at one depth and back at a shallower one", () => {
  assert.equal(S.afloat(false, S.WADE.swim - .01), false);
  assert.equal(S.afloat(false, S.WADE.swim + .01), true);
  assert.equal(S.afloat(true, S.WADE.swim - .01), true, "once swimming he stays so a little shallower");
  assert.equal(S.afloat(true, S.WADE.walk - .01), false);
  assert.ok(S.WADE.swim - S.WADE.walk >= .2);
  // Into the pool and out the far side: one change each way, no flicker at the edge.
  const g = goer(S.START.x, S.START.z), way = push(S.POOL.x - S.START.x, S.POOL.z - S.START.z);
  let swam = false;
  for (let i = 0; i < 60 * 3; i++) { g.step(way, 1 / 60); swam ||= g.swimming; }
  assert.ok(swam, "he swims in the pool");
  assert.ok(g.changes <= 2, "changes " + g.changes);
});

test("the swimmer rides just under the water and clear of the floor", () => {
  for (let x = -12; x <= 12; x += 1.5) for (let z = -13; z <= 12; z += 1.5) {
    if (S.depthAt(x, z) <= S.WADE.walk) continue; // there he walks
    const y = S.swimHeight(x, z);
    assert.ok(y < 0 && y >= -S.SWIM.level - 1e-9, "level " + y);
    assert.ok(y - S.bottom(x, z) >= S.SWIM.clear - 1e-9, "clear of the floor at " + x + "," + z);
  }
});

test("he never stands on a coral or in the wall, at 60 and at 30 pictures a second", () => {
  for (const rate of [60, 30]) {
    let worst = 0, far = 0, swum = 0;
    for (let run = 0; run < 8; run++) {
      const g = goer(S.START.x, S.START.z);
      let way = push(1, 0);
      for (let i = 0; i < rate * 40; i++) {
        // A thumb that goes somewhere new every second or so, pressing on into whatever is there.
        if (i % rate === 0) { const a = S.seed(run * 131 + i / rate) * Math.PI * 2; way = push(Math.sin(a), -Math.cos(a), .5 + .5 * S.seed(run * 17 + i)); }
        g.step(way, 1 / rate);
        const p = g.at;
        assert.equal(S.blocked(p.x, p.z), null, `on ${S.blocked(p.x, p.z)} at ${p.x.toFixed(2)},${p.z.toFixed(2)} (${rate})`);
        for (const c of S.CORALS) worst = Math.max(worst, c.r + S.BODY - Math.hypot(p.x - c.x, p.z - c.z));
        assert.ok(p.x >= S.FIELD.west - 1e-6 && p.x <= S.FIELD.east + 1e-6 && p.z >= S.FIELD.north - 1e-6 && p.z <= S.FIELD.south + 1e-6, "inside the field");
        far = Math.max(far, Math.hypot(p.x - S.START.x, p.z - S.START.z));
        swum += g.swimming ? 1 : 0;
      }
    }
    assert.ok(far > 8, "he gets about: " + far.toFixed(1));
    assert.ok(swum > rate * 20, "and swims part of the time");
    // Where two corals crowd together his side may touch one a little, never his middle.
    assert.ok(worst < S.BODY, "deepest into a coral's edge " + worst.toFixed(2));
  }
});

test("the gap in the wall lets him through; the wall itself does not", () => {
  const a = S.WEIR.gap.at, gapX = S.WEIR.x + Math.sin(a) * S.WEIR.r, gapZ = S.WEIR.z - Math.cos(a) * S.WEIR.r;
  const inside = { x: S.WEIR.x + Math.sin(a) * (S.WEIR.r - 2.4), z: S.WEIR.z - Math.cos(a) * (S.WEIR.r - 2.4) };
  const g = goer(inside.x, inside.z), out = push(gapX - inside.x, gapZ - inside.z);
  for (let i = 0; i < 60 * 5; i++) g.step(out, 1 / 60);
  assert.ok(S.weirAt(g.at.x, g.at.z).off > 1, "through the gap: " + JSON.stringify(S.weirAt(g.at.x, g.at.z)));
  // Straight north from the middle of the pen, there is wall.
  const h = goer(S.WEIR.x - 3, S.WEIR.z - S.WEIR.r + 3);
  for (let i = 0; i < 60 * 6; i++) h.step(push(-.25, -1), 1 / 60);
  assert.ok(S.weirAt(h.at.x, h.at.z).off < 0, "stopped by the wall");
});

test("the fish stay in the water, above the floor, and face the way they go", () => {
  assert.equal(S.FISH.filter(f => f.id === 5).length, 14);
  assert.equal(S.FISH.filter(f => f.id === 1).length, 2);
  for (const f of S.FISH) for (let t = 0; t < 60; t += .7) {
    const p = S.fishAt(f, t), q = S.fishAt(f, t + .05);
    assert.ok(p.y < -.1, "under the water");
    assert.ok(p.y > S.bottom(p.x, p.z) + .1, "above the floor at " + p.x.toFixed(1) + "," + p.z.toFixed(1));
    const went = Math.atan2(q.x - p.x, -(q.z - p.z));
    assert.ok(Math.abs(Math.atan2(Math.sin(went - p.heading), Math.cos(went - p.heading))) < .2, "heading");
  }
});

test("the trial keeps to itself: no saving, and no way in from the Jeju pages", async () => {
  for (const name of ["yaeyama.html", "yaeyama-play.mjs", "yaeyama-view.mjs", "yaeyama-sea.mjs"]) {
    const text = await readFile(new URL(name, dir), "utf8");
    assert.ok(!/localStorage|sessionStorage|indexedDB/.test(text), name + " keeps no record");
    assert.ok(!text.includes("\r"), name + " has plain line ends");
  }
  for (const name of ["reef.html", "jeju.html", "index.html"]) {
    const text = await readFile(new URL(name, dir), "utf8").catch(() => "");
    assert.ok(!text.includes("yaeyama"), name + " does not lead here");
  }
});
