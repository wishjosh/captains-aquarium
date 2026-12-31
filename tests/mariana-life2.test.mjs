// The other animals of the trench: what every model promises to the dive (mariana-life2.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { lifeIds, loadMarianaLife } from "../site/studies/captain-dive/mariana-life2.mjs?v=kid71";
import { paint } from "../site/studies/captain-dive/palette.mjs?v=kid71";

const make = await loadMarianaLife(), glowing = ["hatchet", "lantern", "atolla"];
const run = (node, state, seconds = 2) => { for (let t = 0; t < seconds; t += 1 / 30) node.userData.update(1 / 30, state); };
const seen = (node, kind) => { let any = false; node.traverse(o => { if (o[kind] && o.visible) any = true; }); return any; };

test("dark, only the three that make light are there; in the lamp each has its body", () => {
  for (const id of lifeIds) {
    const node = make(id);
    run(node, { lit: 0 });
    assert.equal(seen(node, "isMesh"), false, `${id} shows a body in the dark`);
    assert.equal(seen(node, "isPoints"), glowing.includes(id), `${id} in the dark`);
    assert.equal(!!paint.mariana[{ snailfish: "snail" }[id] ?? id].glow, glowing.includes(id), `${id}: a colour of light in the palette`);
    run(node, { lit: 1 });
    assert.equal(seen(node, "isMesh"), true, `${id} in the lamp`);
    assert.equal(seen(node, "isPoints"), false, `${id}: its light is lost in the lamp`);
    node.userData.dispose();
  }
});

test("shapes hold real numbers, look along +X, and stay light to draw", () => {
  let triangles = 0, draws = 0;
  for (const id of lifeIds) {
    const node = make(id), box = new T.Box3();
    run(node, { lit: 1, near: .5, rush: .5, startle: .5, lift: .5 }, .5);
    node.traverse(o => { if (o.geometry) for (const [name, a] of Object.entries(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), `${id} ${name}`); if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
    assert.ok(box.getSize(new T.Vector3()).x > 0, id);
    const { draws: d, triangles: n } = node.userData.inspect();
    assert.ok(d <= 3 && n < 20000, `${id}: ${d} draws, ${n} triangles`);
    triangles += n; draws += d;
    node.userData.dispose();
  }
  assert.ok(triangles < 70000 && draws <= 24, `${draws} draws, ${triangles} triangles for one of each`);
});

test("a model lets go of all it held, and another of its kind still works", () => {
  for (const id of lifeIds) {
    const scene = new T.Scene(), one = make(id), other = make(id), held = new Set(), freed = new Set();
    scene.add(one, other);
    one.traverse(o => { for (const thing of [o.geometry, o.material]) if (thing) { held.add(thing); thing.addEventListener("dispose", () => freed.add(thing)); } });
    one.userData.dispose();
    assert.equal(one.parent, null, id);
    assert.deepEqual([...held].filter(thing => !freed.has(thing)), [], id);
    run(other, { lit: 1 }, .1);
    other.userData.dispose();
  }
});

test("only what is asked for is loaded, and a wrong name is told", async () => {
  const some = await loadMarianaLife(["amphipod"]);
  assert.throws(() => some("snailfish"));
  await assert.rejects(loadMarianaLife(["whale"]));
});

test("the models write no colour of their own", () => {
  const folder = new URL("../site/studies/captain-dive/", import.meta.url);
  for (const file of fs.readdirSync(folder).filter(name => name.startsWith("mariana-life2"))) assert.doesNotMatch(fs.readFileSync(new URL(file, folder), "utf8"), /#[0-9a-f]{6}\b/iu, file);
});

test("the bag's handles lie low on the mud and come up over it when it is lifted", () => {
  const bag = make("bag"), { grip, length } = bag.userData;
  run(bag, { lit: 1, lift: 0 });
  assert.ok(grip.y > 0 && grip.y < .4 * length && Math.abs(grip.x) > .4 * length, grip.toArray().join());
  run(bag, { lit: 1, lift: 1 }, 3);
  assert.ok(grip.y > .95 * length && Math.abs(grip.x) < .1 * length, grip.toArray().join());
  bag.userData.dispose();
});
