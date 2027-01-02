// The body in the water of Okinawa: what he does at the depth he is in, and who and what he goes round.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
const saved = globalThis.location, stub = { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null };
globalThis.self ??= globalThis;
globalThis.window ??= globalThis;
globalThis.document ??= { ...stub, documentElement: { style: {}, classList: { add() {} } }, createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ style: {} }) };
if (saved === undefined) globalThis.location = { href: "file:///x", search: "" };
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.addEventListener ??= () => {};
const v = "?v=kid79", dir = "../site/studies/captain-dive/", { GLTFLoader } = await import("../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js" + v);
const T = await import("../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1");
const load = name => import(dir + name + ".mjs" + v);
const [S, S2, S4, L5, L3, H3] = await Promise.all(["yaeyama-sea", "yaeyama2-sea", "yaeyama4-sea", "yaeyama5-land", "yaeyama3-land", "yaeyama3-habits"].map(load));
const [{ otherGround }, { comeRound }, { walkIntent, newWalker, walk }, { newWay }, { seaCaptain }, { moonlight }, { GRANDFATHER }] =
  await Promise.all(["yaeyama-ground", "reef-motion", "harbor-rules", "yaeyama2-way", "sea-captain", "yaeyama3-night", "yaeyama3-lantern"].map(load));
if (saved === undefined) delete globalThis.location;

const D = 1 / 60, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), still = [0, 0];
const thumb = (from, to, hard = 46) => { const d = far(from, to) || 1; return [(to.x - from.x) / d * hard, (to.z - from.z) / d * hard]; };
const weir = { bottom: S.bottom, depthAt: S.depthAt, groundUnder: S.groundUnder, newFloater: S.newFloater, swim: S.swim, keepClear: S.keepClear, blocked: S.blocked, afloat: S.afloat, footing: S.footing, shelves: S.wallShut };
const around = (at, r, n = 16) => Array.from({ length: n }, (_, i) => ({ x: at.x + r * Math.cos(i / n * 2 * Math.PI), z: at.z + r * Math.sin(i / n * 2 * Math.PI) }));

// Swims at someone from all round, as hard as the thumb can, then away again.
function meets(who, starts, { swim, keepClear, newFloater }, level) {
  let nearest = 9, idle = 0, runs = 0;
  for (const from of starts) {
    const at = { ...from };
    if (keepClear(at, level)) continue;
    const p = newFloater(at.x, at.z, Math.atan2(who.x - at.x, at.z - who.z), 0, 0, level);
    let strokes = 0;
    for (let t = 0; t < 5; t += D) {
      swim(p, walkIntent(...thumb(p, who), true), D, level);
      nearest = Math.min(nearest, far(p, who));
      if (far(p, who) < 1.5 && !p.held && p.stroke) strokes += D;
    }
    // He can speak to her from there, and he is not caught by her.
    assert.ok(far(p, who) < 2.3 || S.blocked(p.x, p.z, S.BODY + .1, level), `${from.x.toFixed(1)},${from.z.toFixed(1)} stays ${far(p, who).toFixed(2)} from ${who.x},${who.z}`);
    idle = Math.max(idle, strokes);
    // Straight away from her, or the way that is open where a coral is behind him.
    const was = far(p, who), left = around(p, 4, 5).map(to => {
      const q = structuredClone(p);
      for (let t = 0; t < 1.7; t += D) swim(q, walkIntent(...thumb(q, to), true), D, level);
      return far(q, who) - was;
    });
    assert.ok(Math.max(...left) > 1.2, `comes away again: ${Math.max(...left).toFixed(2)}`);
    runs++;
  }
  return { nearest, idle, runs };
}

test("he keeps off Nagi in the water wherever she is posted, stops stroking at her, and comes away again", () => {
  const { shore, storm, ...posts2 } = S2.POSTS2; // these two stand on the beach
  const { village, summer, ...posts4 } = S4.POSTS4;
  for (const post of [...Object.values(posts2), ...Object.values(posts4)]) {
    if (S.depthAt(post.x, post.z, S.TIDE.full) < 1) continue;
    const body = { x: post.x, z: post.z, r: .4 };
    S.people.push(body);
    S.solids.push(body);
    try {
      const { nearest, idle, runs } = meets(post, around(post, 3.4, 10), { ...S }, S.TIDE.full);
      assert.ok(runs > 3, `${runs} ways to ${post.x},${post.z}`);
      assert.ok(nearest > S.ROOM.side - .06, `${nearest.toFixed(2)} at ${post.x},${post.z}`);
      assert.ok(idle < 1.2, `strokes on for ${idle.toFixed(1)} s`);
    } finally { S.people.pop(); S.solids.pop(); }
  }
});

test("at the manta rock and at Kume too", () => {
  const rock = otherGround({ ...L3.ground, people: [L3.NAGI], turns: S.gently });
  const at = meets(L3.NAGI, around(L3.NAGI, 3.4), rock, L3.LEVEL);
  assert.ok(at.runs > 3 && at.nearest > S.ROOM.side - .06, at.nearest.toFixed(2));
  // From the far side of the low rock too he comes to where he waits, straight at it: she and the rock leave no pocket between them.
  let ways = 0;
  for (let x = 3.6; x <= 6.4; x += .4) for (let z = -1.5; z <= 5.7; z += .4) {
    if (rock.blocked(x, z, .55, L3.LEVEL) || far({ x, z }, L3.NAGI) < 1.2) continue;
    const p = rock.newFloater(x, z, 0, 0, 0, L3.LEVEL);
    let t = 0;
    for (; t < 8 && far(p, L3.WAIT) > L3.WAIT.reach; t += D) rock.swim(p, walkIntent(...thumb(p, L3.WAIT), true), D, L3.LEVEL);
    assert.ok(t < 8, `caught at ${p.x.toFixed(1)},${p.z.toFixed(1)} from ${x.toFixed(1)},${z.toFixed(1)}`);
    ways++;
  }
  assert.ok(ways > 60, `${ways} ways`);
  const kume = otherGround({ ...L5.ground, people: [L5.NAGI], turns: S.gently });
  const there = meets(L5.NAGI, around(L5.NAGI, 3.2), kume, L5.LEVEL);
  assert.ok(there.runs > 3 && there.nearest > 1.2, there.nearest.toFixed(2));
  // The place to look into the cleft is beside her.
  const p = kume.newFloater(L5.START.x, L5.START.z, L5.START.heading, 0, 0, L5.LEVEL);
  let t = 0;
  for (; t < 9 && far(p, L5.LOOK_IN) > L5.LOOK_IN.reach; t += D) kume.swim(p, walkIntent(...thumb(p, L5.LOOK_IN, 30), true), D, L5.LEVEL);
  assert.ok(t < 6, `${t.toFixed(1)} s`);
});

test("he comes round in the water of Okinawa as in the home sea; the other seas keep their own way", () => {
  const turned = (swim, make, level) => {
    const p = make(0, 0, 0, 0, 0, level);
    for (let t = 0; t < 9; t += D) { swim(p, walkIntent(0, 46, true), D, level); if (Math.abs(p.heading) > .9 * Math.PI) return t; }
    return 9;
  };
  const flat = { bottom: () => -3, keepClear: () => false };
  const home = { x: 0, z: 0, heading: 0, turn: 0, yaw: 0 };
  let jeju = 0;
  for (; Math.abs(home.heading) < .9 * Math.PI && jeju < 9; jeju += D) for (let i = 0; i < 2; i++) comeRound(home, Math.PI, D / 2);
  const here = turned(otherGround({ ...flat, turns: S.gently }).swim, otherGround(flat).newFloater, 1.2), other = turned(otherGround(flat).swim, otherGround(flat).newFloater, 1.2);
  assert.ok(Math.abs(here - jeju) < .06, `${here.toFixed(2)} s, at home ${jeju.toFixed(2)} s`);
  assert.ok(other < here - .1 && other < .4, `elsewhere ${other.toFixed(2)} s`);
});

// ---- His body ----
const glb = await readFile(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb", import.meta.url));
async function captain(ground, level) {
  const asset = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), "");
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 90), view = { scene: new T.Scene(), level, camera, follow() {}, centre: { x: 0, z: 0 } };
  camera.position.set(0, 13.6, 13);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const body = seaCaptain(asset, view, { terrain: () => ground, shade: "#345", foam: "#eef" }), at = new T.Vector3();
  let time = 0;
  return { body, view, rig: body.rig,
    go(seconds, pad, each, o = {}) { for (let i = 0; i < Math.round(seconds / D); i++) { time += D; body.move(D, pad); body.draw(time, D, { gesture: 0, ...o }); each?.(i * D); } },
    get helmet() { return body.helmetParts.some(p => p.visible); },
    // How far he leans from upright, in degrees.
    get lean() { const a = body.rig.bones.pelvis.getWorldPosition(new T.Vector3()), b = body.rig.bones.Head.getWorldPosition(at); return Math.atan2(Math.hypot(b.x - a.x, b.z - a.z), b.y - a.y) * 57.3; },
    get soles() { let low = 9; const { mesh } = body.rig; for (let i = 0; i < mesh.geometry.attributes.position.count; i += 2) low = Math.min(low, mesh.localToWorld(mesh.getVertexPosition(i, at)).y); return low; } };
}

test("at low tide he walks into the pool, swims where it is deep, and is on his feet before he is out", async () => {
  const him = await captain(weir, 0), { body } = him, seen = [];
  body.place(6.4, 8.1, -Math.PI / 2);
  him.go(.3, still);
  him.go(3, [-46, 0], () => seen.push({ swims: body.swims, depth: S.depthAt(body.now.x, body.now.z), lean: him.lean }));
  assert.ok(seen.some(s => s.swims) && !seen.at(-1).swims);
  assert.ok(seen.slice(1).filter((s, i) => s.swims !== seen[i].swims).length === 2, "one time in, one time out");
  assert.ok(seen.filter(s => s.swims).every(s => s.depth > S.WADE.low.walk));
  for (const s of seen) if (s.depth < 1) assert.ok(s.lean < 34, `leans ${s.lean.toFixed(0)} degrees in ${s.depth.toFixed(2)}`);
});

test("the bubble is on while he swims off and comes off once he is still with his face out, or talks; his shoes are not in the sand", async () => {
  const him = await captain(weir, S.TIDE.full), { body, view } = him, floor = () => S.bottom(body.now.x, body.now.z);
  body.place(0, 5, 0);
  him.go(1, still);
  assert.ok(body.swims && !him.helmet, "he waits without it");
  assert.ok(him.soles > floor() - .02, `${(him.soles - floor()).toFixed(2)} at the floor`);
  him.go(1, [0, -46]);
  assert.ok(him.helmet, "he swims with it");
  let off = 9, changes = 0, was = true;
  him.go(2.4, still, t => { if (him.helmet !== was) { changes++; was = him.helmet; off = t; } });
  assert.ok(changes === 1 && off > .5 && off < 1.9, `${changes} changes, ${off.toFixed(2)} s`);
  assert.ok(him.soles > floor() - .02, `${(him.soles - floor()).toFixed(2)} at the floor`);
  him.go(1, [0, -46]);
  him.go(1, still, null, { talking: true });
  assert.ok(!him.helmet);
  assert.equal(view.level, S.TIDE.full);
});

test("where the sea stands far over him the bubble stays on", async () => {
  const him = await captain(otherGround({ ...L5.ground, people: [L5.NAGI], turns: S.gently }), L5.LEVEL);
  him.body.place(L5.START.x, L5.START.z, L5.START.heading);
  him.go(2, still);
  assert.ok(him.helmet);
  him.go(1, still, null, { talking: true });
  assert.ok(him.helmet);
  assert.ok(L3.ground.deep && L5.ground.deep);
});

test("his legs leave rings in ankle-deep water, in the draw of his shadow, and none on dry sand", async () => {
  const him = await captain(weir, .16), foot = him.view.scene.children.find(o => o.renderOrder === 1 && o.geometry?.attributes.color?.itemSize === 4);
  const rings = () => { const c = foot.geometry.attributes.color; let most = 0; for (let i = 21; i < c.count; i++) most = Math.max(most, c.getW(i)); return most; };
  assert.ok(foot.material.forceSinglePass, "both sides in one draw");
  him.body.place(-2.2, 12.4, 0);
  him.go(1.5, still);
  him.go(.8, [0, -40]);
  assert.ok(rings() > .3, rings().toFixed(2));
  him.go(1.5, still);
  assert.equal(+rings().toFixed(2), 0);
  him.view.level = -1;
  him.go(1, [40, 0]);
  assert.equal(+rings().toFixed(2), 0);
});

// ---- The night ----
test("Grandfather stands in the way only while he is there, and the way along the shore is open", () => {
  const before = S.solids.length, lights = moonlight(new T.Scene(), { value: 0 });
  lights.season("night");
  assert.equal(S.solids.length, before + 2);
  try {
    let nearest = 9;
    for (const from of around(GRANDFATHER, 3, 24)) {
      const p = newWalker(from.x, from.z, 0);
      if (from.z > S.FIELD.south) continue;
      for (let t = 0; t < 2.5; t += D) { walk(p, walkIntent(...thumb(p, GRANDFATHER), p.walking), D, { clear: q => S.keepClear(q, 0) }); nearest = Math.min(nearest, far(p, GRANDFATHER)); }
      assert.ok(far(p, GRANDFATHER) < 2.3, "near enough to speak to him");
    }
    assert.ok(nearest > 1.1, nearest.toFixed(2));
    for (const z of [13.2, 13.8, 14.3]) for (const way of [-1, 1]) {
      const p = newWalker(GRANDFATHER.x - 3 * way, z, 0), goal = { x: GRANDFATHER.x + 3.4 * way, z };
      for (let t = 0; t < 2.4; t += D) walk(p, walkIntent(...thumb(p, goal), p.walking), D, { clear: q => S.keepClear(q, 0) });
      assert.ok((p.x - GRANDFATHER.x) * way > 2.4, `along ${z}: ${p.x.toFixed(2)}`);
    }
  } finally { lights.season("summer"); }
  assert.equal(S.solids.length, before);
});

test("the great rocks of the hollows and the octopus's stones are gone round, and the mark leads past them to every animal", async () => {
  const text = await readFile(new URL(dir + "yaeyama3-cast.mjs", import.meta.url), "utf8");
  const [, great] = text.match(/round\.push\((.*)\);/), rocks = H3.HOLLOWS.flatMap(({ x, z }) => new Function("x", "z", `return [${great}]`)(x, z));
  const heaps = H3.STONES.map(({ x, z }) => ({ x, z, r: +text.match(/const heaps = .*r: ([.\d]+)/)[1] })), before = S.solids.length;
  assert.equal(rocks.length, 6);
  const goes = (from, goal, there) => {
    const ways = newWay(), clear = q => S.keepClear(q, 0);
    let w = newWalker(from.x, from.z, 0), f = null, t = 0;
    for (; t < 9; t += D) {
      const p = f ?? w;
      if (there(p)) return t;
      const push = walkIntent(...thumb(p, ways.find(p, goal(p), 0, S.solids.length).at, far(p, goal(p)) < 3 ? 26 : 46), f ? f.cruise > .05 : w.walking);
      if (f) { S.swim(f, push, D, 0); if (!S.afloat(true, S.wadingOut(weir, f, 0), 0)) { w = Object.assign(newWalker(f.x, f.z, f.heading), { vx: f.driveX, vz: f.driveZ }); f = null; } }
      else { walk(w, push, D, { clear }); if (S.afloat(false, S.wadingOut(weir, w, 0), 0)) f = S.newFloater(w.x, w.z, w.heading, w.vx * .6, w.vz * .6, 0); }
    }
    return t;
  };
  const free = p => p.z < 14.2 && S.weirAt(p.x, p.z).off < -1.05 && !S.keepClear({ ...p }, 0);
  try {
    S.solids.push(...rocks);
    for (const [i, h] of H3.HOLLOWS.entries()) for (const from of [H3.NIGHT_START, ...around(h, 4.5, 12)].filter(free))
      assert.ok(goes(from, () => h, p => H3.bySleeper(h, p)) < 5, `the sleeper ${i} from ${from.x.toFixed(1)},${from.z.toFixed(1)}`);
    for (const from of [H3.NIGHT_START, ...around(H3.DEEP, 5, 16)].filter(free))
      assert.ok(goes(from, p => H3.bank(p), H3.beside) < 5, `the lionfish from ${from.x.toFixed(1)},${from.z.toFixed(1)}`);
    S.solids.push(...heaps);
    for (const [i, h] of H3.STONES.entries()) assert.ok(goes(H3.SEARCH_START, () => h, p => far(p, h) <= 1.7) < 5, `the octopus ${i}`);
  } finally { S.solids.length = before; }
});
