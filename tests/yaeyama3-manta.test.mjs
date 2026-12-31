import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const web = globalThis.fetch;
globalThis.fetch = async request => {
  const url = request.url ?? String(request);
  return url.startsWith("file:") ? new Response(readFileSync(fileURLToPath(url.split("?")[0]))) : web(request);
};
const H = await import("../site/studies/captain-dive/yaeyama3-manta-habits.mjs?v=kid70");
const L = await import("../site/studies/captain-dive/yaeyama3-land.mjs?v=kid70");
const { PATTERNS } = await import("../site/studies/captain-dive/yaeyama3-patterns.mjs?v=kid70");
const { loadManta, bent } = await import("../site/studies/captain-dive/yaeyama3-manta.mjs?v=kid70");
const { createRock, rockTop, GROWTH, BOAT } = await import("../site/studies/captain-dive/yaeyama3-rock.mjs?v=kid70");
const { otherGround } = await import("../site/studies/captain-dive/yaeyama-ground.mjs?v=kid70");
const { mantaWords } = await import("../site/studies/captain-dive/yaeyama3-manta-words.mjs?v=kid70");
const make = await loadManta(), DT = 1 / 60, away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Somebody at the rock, on the real swimmer. `beat`: [seconds he pushes, seconds he lets go], each push `turn` further round.
const sea3 = otherGround(L.ground);
function wait(seconds, beat, { turn = 2.2, start = L.WAIT, aim = null, each } = {}) {
  const sea = H.newMantas(), p = sea3.newFloater(start.x, start.z, 0, 0, 0, L.LEVEL), captain = { x: p.x, z: p.z, speed: 0 };
  let first = null, pushes = 0, was = false;
  for (let t = 0; t < seconds; t += DT) {
    const push = !!beat && t % (beat[0] + beat[1]) < beat[0];
    if (push && !was) pushes++;
    was = push;
    const way = aim ? aim(t) : pushes * turn;
    sea3.swim(p, push ? { mode: "walk", speed: 1, x: Math.cos(way), z: Math.sin(way) } : { mode: "idle", speed: 0, x: 0, z: 0 }, DT, L.LEVEL);
    Object.assign(captain, { x: p.x, z: p.z, speed: Math.hypot(p.driveX, p.driveZ) });
    H.stepMantas(sea, captain, DT, { waiting: away(captain, L.GREAT) < 7.2 });
    if (H.mantaOver(sea)) first ??= t;
    each?.(sea, captain, t);
  }
  return { sea, captain, first };
}

test("the shadow comes first, one hangs over the rock, and the third to pass goes over his head", () => {
  const stages = [], hung = [], near = [];
  let shadeOverHim = 99, before = 0;
  const { first, sea } = wait(34, null, { each(sea, captain, t) {
    if (stages.at(-1) !== sea.stage) stages.push(sea.stage);
    const [one] = sea.mantas;
    if (sea.stage === "shadow") shadeOverHim = Math.min(shadeOverHim, Math.hypot(one.x + H.CAST.x * one.y - captain.x, one.z + H.CAST.z * one.y - captain.z));
    if (one.mode === "stay") hung.push({ x: one.x, z: one.z, y: one.y, state: one.state });
    for (const m of sea.mantas) if (m.passed && !m.was) near.push(+away(m, captain).toFixed(2));
    for (const m of sea.mantas) m.was = m.passed;
    if (sea.passes > before) before = sea.passes;
  } });
  assert.deepEqual(stages, ["none", "shadow", "round"]);
  assert.ok(shadeOverHim < .3, "the shadow goes over him: " + shadeOverHim);
  assert.ok(hung.length > 3.5 / DT, "it hangs there for some seconds");
  assert.ok(hung.every(p => away(p, L.GREAT) < 1 && p.y > L.GREAT.top + 1 && p.state === "clean"));
  assert.ok(away(hung[0], hung.at(-1)) < 1, "and hardly moves");
  assert.ok(near[0] > near[1] && near[1] > near[2], "each comes nearer than the one before: " + near);
  assert.ok(first > 15 && first < 27, "over his head after " + first);
  assert.equal(sea.passes, 2);
});
test("moving only widens the ring: they never leave, and they come when he is still again", () => {
  let widest = 0, farthest = 0, over = false;
  const chase = wait(60, [9, 0], { aim: t => t * 1.4, each(sea, captain, t) {
    if (sea.stage !== "round" || t < 14) return;
    widest = Math.max(widest, sea.gap);
    for (const m of sea.mantas) if (["stay", "ring"].includes(m.mode) && m.here === 1) farthest = Math.max(farthest, away(m, L.GREAT));
    over ||= !!sea.overhead;
  } });
  assert.equal(over, false, "nobody chases one down");
  assert.ok(widest > 5 && widest <= H.MANTA.far);
  assert.ok(farthest < 13, "they stay about their rock: " + farthest);
  const { sea } = chase, captain = { x: L.WAIT.x, z: L.WAIT.z, speed: 0 };
  let took = 0;
  while (!H.mantaOver(sea) && took < 40) { H.stepMantas(sea, captain, DT); took += DT; }
  assert.ok(took < 25, "then over his head after " + took);
});
test("unsteady hands beside the rock meet one within a minute", () => {
  for (const beat of [[1, 3], [1.4, 1.6], [.3, 1.2], [1, 1], [.12, .13], [2, 1.4], [.5, .5]]) for (const turn of [2.2, 3.14]) {
    const { first } = wait(62, beat, { turn });
    assert.ok(first !== null && first < 60, `${beat} turning ${turn}: ${first}`);
  }
});
test("whoever misses it gets another, and it takes longer over him while he holds the camera", () => {
  const visits = aiming => {
    const sea = H.newMantas(), captain = { x: L.WAIT.x, z: L.WAIT.z, speed: 0 }, list = [];
    let on = false;
    for (let t = 0; t < 75; t += DT) {
      H.stepMantas(sea, captain, DT, { aiming: aiming && on });
      const now = !!H.mantaOver(sea);
      if (now && !on) list.push(0);
      if (now) list[list.length - 1] += DT;
      on = now;
    }
    return list;
  };
  const free = visits(false).slice(0, -1), held = visits(true).slice(0, -1); // the last may be cut short by the end
  assert.ok(free.length >= 3, "they come again and again");
  assert.ok(free.every(s => s > 3), "each stays long enough for a picture: " + free);
  assert.ok(held[0] > free[0] * 1.4);
});
test("they move smoothly: no leap, no sudden turn", () => {
  const last = [];
  wait(60, [1.4, 1.6], { each(sea) {
    sea.mantas.forEach((m, i) => {
      const was = last[i];
      if (was && was.mode === m.mode && !["away", "shade"].includes(m.mode)) {
        assert.ok(Math.hypot(m.x - was.x, m.y - was.y, m.z - was.z) < 12 * DT, `${m.mode} leaps ${Math.hypot(m.x - was.x, m.y - was.y, m.z - was.z) / DT}`);
        const turn = Math.abs(Math.atan2(Math.sin(m.heading - was.heading), Math.cos(m.heading - was.heading)));
        assert.ok(turn < 2.7 * DT, `${m.mode} turns ${turn / DT}`);
      }
      last[i] = { mode: m.mode, x: m.x, y: m.y, z: m.z, heading: m.heading };
    });
  } });
});
test("the cleaner wrasses go up to the one that hangs there, and come home", () => {
  const list = H.newCleaners(), up = new Set();
  let ends = null;
  wait(40, null, { each(sea) {
    H.stepCleaners(list, sea, 3.2, DT);
    for (const c of list) if (c.at && c.who.state === "clean") up.add(c.i);
    ends = list.map(c => c.mode);
  } });
  assert.equal(up.size, 3);
  assert.ok(ends.every(mode => mode === "home"));
});

test("he can go all round the great rock but not onto it, and the waiting place is open sand", () => {
  for (let a = 0; a < 6.28; a += .05) for (const far of [0, .3, .7, 1]) {
    const p = { x: L.GREAT.x + Math.cos(a) * L.GREAT.rx * far, z: L.GREAT.z + Math.sin(a) * L.GREAT.rz * far };
    L.keepClear(p);
    assert.ok(Math.hypot((p.x - L.GREAT.x) / L.GREAT.rx, (p.z - L.GREAT.z) / L.GREAT.rz) > 1.1);
    assert.equal(L.blocked(p.x, p.z), null, "and is not pushed any further");
  }
  for (const p of [L.WAIT, L.START, { x: L.WAIT.x - 1, z: L.WAIT.z }, { x: L.GREAT.x, z: L.GREAT.z - 3 }, { x: L.GREAT.x - 3.6, z: L.GREAT.z }]) assert.equal(L.blocked(p.x, p.z), null);
  assert.ok(away(BOAT, L.GREAT) > 8, "the boat lies over the sand, not over the rock");
  assert.ok(away(L.MOOR, L.GREAT) > L.GREAT.rx + 3);
  for (const c of GROWTH) assert.ok(Math.hypot(c.x - L.WAIT.x, c.z - L.WAIT.z) > .65 + c.size / 2, "no coral stands where he waits");
});
test("the ground costs little and stays whole", () => {
  const scene = new T.Scene();
  for (const name of ["coral-branching", "coral-table", "coral-mound"]) {
    const g = new T.IcosahedronGeometry(.5, 1), n = g.attributes.position.count;
    g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    g.setAttribute("tip", new T.Float32BufferAttribute(new Float32Array(n), 1));
    const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial(), 1);
    mesh.name = name;
    scene.add(mesh);
  }
  const mantas = [make("manta"), make("manta", { pattern: 2 })], rock = createRock({ scene }, mantas), sea = H.newMantas();
  Object.assign(sea.mantas[0], { mode: "ring", y: 3 });
  rock.draw(1, sea.mantas);
  let triangles = 0;
  for (const name of ["manta sand", "manta rock", "mooring line"]) { const g = rock.root.getObjectByName(name).geometry; triangles += (g.index?.count ?? g.attributes.position.count) / 3; for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v)); }
  assert.ok(rock.root.children.length <= 7 && triangles < 9000, triangles + " triangles");
  // The rock's own faces look outward.
  const p = rock.root.getObjectByName("manta rock").geometry.attributes, up = Array.from({ length: p.normal.count }, (_, i) => p.normal.getY(i));
  assert.ok(up.filter(y => y < -.05).length < up.length * .04);
  assert.ok(rockTop(L.GREAT, L.GREAT.x, L.GREAT.z) > 1.5 && rockTop(L.GREAT, L.GREAT.x + 4, L.GREAT.z) < .3);
  assert.equal(rock.sky.visible, false, "the water's face is only in the picture");
  rock.dispose();
});

test("four bellies, each with its own spots, on the belly, about the gills and on the wings", () => {
  assert.equal(PATTERNS.length, 4);
  for (const list of PATTERNS) {
    assert.ok(list.length >= 3 && list.length <= 8);
    assert.ok(list.some(p => p.z > .1 && Math.abs(p.x) < .23), "one about the gills");
    assert.ok(list.some(p => Math.abs(p.x) > .3), "one on a wing");
    for (const p of list) assert.ok(p.r >= .018 && Math.abs(p.x) < .42 && p.z < .3 && p.z > -.4);
    for (const [i, p] of list.entries()) for (const q of list.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > p.r + q.r + .01, "spots stand apart");
  }
  for (const [i, a] of PATTERNS.entries()) for (const b of PATTERNS.slice(i + 1)) assert.ok(a.filter(p => !b.some(q => Math.hypot(p.x - q.x, p.z - q.z) < p.r + q.r)).length >= 2, "two bellies are told apart");
  assert.ok(Math.min(...PATTERNS.map(p => p.length)) === 3, "one is nearly white");
});
test("the manta: wide wings, a cheap body, and wings that keep their length as they bend", () => {
  const node = make("manta", { span: 6 }), box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), seen = node.userData.inspect();
  assert.ok(Math.abs(size.x - 6) < .2, "from tip to tip " + size.x);
  assert.ok(size.z > 3 && size.y < 1.4);
  assert.ok(seen.triangles < 13000 && seen.draws === 2);
  let low = 9, high = 0;
  for (let t = 0; t < 20; t += 1 / 30) { node.userData.update(1 / 30, "glide"); low = Math.min(low, node.userData.reach); high = Math.max(high, node.userData.reach); }
  assert.ok(high > .95 && high <= 1.0001 && low > .7 && low < .92, `reach from ${low} to ${high}`);
  // The way along a bent wing is as long as the wing.
  for (const phase of [0, 1, 2.5, 4]) { let way = 0, last = { x: 0, y: 0 }; for (let s = .01; s <= 1.0001; s += .01) { const at = bent(s, { phase, far: .74, rise: .06 }); way += Math.hypot(at.x - last.x, at.y - last.y); last = at; } assert.ok(Math.abs(way - 1) < .06, way); }
  for (const state of ["clean", "over"]) { for (let t = 0; t < 5; t += 1 / 30) node.userData.update(1 / 30, state); assert.ok(node.userData.reach > .9, state); }
  assert.throws(() => make("whale"), /whale/);
  node.userData.dispose();
});
test("what is said is short, and says only what is so", () => {
  for (const line of Object.values(mantaWords)) {
    assert.ok(line.length <= 26, line);
    assert.doesNotMatch(line, /잡|친구|식구|가족|꼭 와|청줄/);
  }
});
