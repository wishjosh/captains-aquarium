// The skeleton pandas off Kume: their model, the rock they stand on, the search with the glass and the picture of the four.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { LAY, halfWide, pandaColony } from "../site/studies/captain-dive/yaeyama5-panda.mjs?v=kid72";
import { LEDGE, kumeRock } from "../site/studies/captain-dive/yaeyama5-panda-wall.mjs?v=kid72";
import { GLASS, PLACES, RING, TALL, blurOf, huntStep, huntTake, huntTo, newHunt, newRing, nextSpot, ringStep, seen } from "../site/studies/captain-dive/yaeyama5-panda-rules.mjs?v=kid72";

const folder = new URL("../site/studies/captain-dive/", import.meta.url), read = name => readFileSync(new URL(name, folder), "utf8");
const mine = readdirSync(folder).filter(name => name.startsWith("yaeyama5-panda") || name.startsWith("yaeyama5-look"));
const DT = 1 / 60, still = { held: false, let: false, moved: 0, taps: 0, to: null };
const far = (h, i) => Math.hypot(h.spots[i].x - h.x, h.spots[i].y + TALL / 2 - h.y);

test("one to four stand on a foot at the origin, each up toward +Y and facing +Z", () => {
  for (const count of [1, 2, 3, 4]) {
    const colony = pandaColony(count, { seed: count }), { geometry, material } = colony.userData.mesh, who = geometry.attributes.who.array, kind = geometry.attributes.kind.array;
    assert.equal(colony.userData.count, count);
    assert.equal(new Set([...who].filter((_, i) => kind[i] !== 3)).size, count);
    assert.ok([...geometry.attributes.position.array, ...geometry.attributes.normal.array].every(Number.isFinite));
    // The place of each body holds it up from the foot, never upside down.
    for (const m of material.uniforms.place.value.slice(0, count)) { const up = new T.Vector3(0, 1, 0).transformDirection(m), front = new T.Vector3(0, 0, 1).transformDirection(m); assert.ok(up.y > .85 && front.z > .85); }
    assert.ok(halfWide(count) < 1.4);
    colony.userData.dispose();
  }
  assert.equal(pandaColony(0).userData.count, 1);
  assert.equal(pandaColony(9).userData.count, 4);
});
test("they draw in at once, come out slowly, and never leave 0 to 1", () => {
  const { userData } = pandaColony(4), run = (open, seconds) => { for (let t = 0; t < seconds; t += DT) { userData.update(DT, { open }); for (const v of userData.uniforms.opens.value) assert.ok(v >= 0 && v <= 1); } return userData.open; };
  assert.ok(run(1, 1) > .98);
  assert.ok(run(0, .35) < .1, "in within a third of a second");
  const half = run(1, .35);
  assert.ok(half < .75, "still coming out: " + half);
  assert.ok(run(1, 2.5) > .97);
  // One of them starts back by itself and comes out again.
  userData.nudge(2);
  assert.ok(run(1, .35) < .92);
  assert.ok(run(1, 2.5) > .97);
  userData.update(5, { open: 0 });
  assert.ok(userData.open < .01);
});
test("the bodies are laid down from far to near, whichever side the eye is on", () => {
  const colony = pandaColony(4), { mesh } = colony.userData, { index, attributes } = mesh.geometry, camera = new T.PerspectiveCamera(), order = () => { const list = []; for (let i = 0; i < index.count; i += 3) { const v = index.getX(i); if (attributes.kind.getX(v) !== 3 && list.at(-1) !== attributes.who.getX(v)) list.push(attributes.who.getX(v)); } return list; };
  colony.updateMatrixWorld(true);
  for (const [x, z] of [[0, 9], [0, -9], [9, 0], [-6, 6]]) {
    camera.position.set(x, 2, z);
    camera.lookAt(0, .5, 0);
    camera.updateMatrixWorld(true);
    mesh.onBeforeRender(null, null, camera);
    const depth = order().map(i => LAY[4][i].x * x + LAY[4][i].z * z);
    assert.equal(depth.length, 4, "each in one piece");
    assert.deepEqual(depth, [...depth].sort((a, b) => a - b), `from ${x}, ${z}`);
  }
  // Drawn once more, it is moved by the same numbers; for the eye alone it is made of fewer facets.
  const small = pandaColony(4, { small: true }), twin = small.userData.twin(m => m).children[0];
  assert.equal(twin.material.uniforms.opens, small.userData.mesh.material.uniforms.opens);
  assert.ok(small.userData.mesh.geometry.index.count < twin.geometry.index.count / 2);
});
test("they stand apart, inside the reach of the glass, on ledges with nothing before them and room behind", () => {
  const spots = newHunt([1, 2, 4]).spots, { geometry } = kumeRock(spots), p = geometry.attributes.position;
  for (const s of spots) {
    assert.ok(Math.abs(s.x) < GLASS.edge.x && s.y + TALL / 2 < GLASS.edge.y && s.y + TALL / 2 > -GLASS.edge.y);
    assert.ok(spots.every(o => o === s || Math.hypot(o.x - s.x, o.y - s.y) > 1.2));
    assert.ok(s.wide >= halfWide(s.count) * TALL - .012, "the cleft is as wide as " + s.count);
  }
  for (let i = 0; i < p.count; i++) for (const s of spots) if (Math.abs(p.getX(i) - s.x) < halfWide(s.count) * TALL && p.getY(i) > s.y + .06 && p.getY(i) < s.y + TALL * 1.1) assert.ok(p.getZ(i) < LEDGE.z, "something stands before " + s.count);
  // Twice in the picture, with all the bodies: well inside what the phone is given.
  assert.ok(p.count / 3 * 2 < 150000, p.count / 3 + " facets");
  for (const name of ["position", "normal", "color", "dim", "tip"]) assert.ok(geometry.attributes[name].array.every(Number.isFinite), name);
});

// A hand that draws the glass to a place at `speed` lengths a second and holds it there.
function draw(h, to, speed, hold = 2, opens = h.spots.map(() => 1)) {
  const start = { x: h.x, y: h.y }, way = Math.hypot(to.x - start.x, to.y - start.y), all = [];
  huntTake(h, start);
  for (let t = 0; t < way / speed + hold; t += DT) {
    const k = Math.min(1, t * speed / Math.max(way, 1e-6));
    huntTo(h, { x: start.x + (to.x - start.x) * k, y: start.y + (to.y - start.y) * k });
    const next = nextSpot(h), r = huntStep(h, { ...still, held: true, moved: k < 1 ? speed * DT * 2.3 : 0 }, DT, opens[next] ?? 1);
    // As the model does: in at once, out slowly.
    h.spots.forEach((s, i) => { const want = s.shy > 0 ? 0 : 1; opens[i] += (want - opens[i]) * (1 - Math.exp(-(want < opens[i] ? 11 : 2.1) * DT)); });
    all.push(r);
    if (r.found >= 0) break;
  }
  return all;
}
test("before a hand has touched it, the first one shows in the glass and nothing is counted", () => {
  const h = newHunt();
  for (let t = 0; t < 30; t += DT) assert.equal(huntStep(h, still, DT).found, -1);
  // Its whole body lies inside the round of the glass, but not in the middle.
  const off = far(h, 0) * GLASS.low;
  assert.ok(off > .5 && off + TALL / 2 * GLASS.low < GLASS.size + .06, "at " + off);
  assert.equal(h.focus, 1);
});
test("a calm hand finds all seven, in whatever order", () => {
  for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    const h = newHunt();
    for (const i of order) { const s = h.spots[i], done = draw(h, { x: s.x + .06, y: s.y + TALL / 2 - .05 }, 1.2, 3); assert.equal(done.at(-1).found, i); }
    assert.equal(seen(h), 7);
    assert.equal(nextSpot(h), -1);
    assert.equal(huntStep(h, still, DT).found, -1);
  }
});
test("brought up in haste they draw in, and come out for a glass that waits; never more than twice", () => {
  const h = newHunt(), s = h.spots[1], to = { x: s.x, y: s.y + TALL / 2 }, done = draw(h, to, 6, 6);
  assert.equal(done.filter(r => r.scared).length, 1);
  assert.equal(done.at(-1).found, 1, "found in the end");
  assert.ok(done.length * DT > 1.8 && done.length * DT < 5, "after a wait: " + done.length * DT);
  // To and fro over them without end: they start back twice and no more.
  const g = newHunt();
  let scared = 0;
  for (let i = 0; i < 14; i++) scared += draw(g, i % 2 ? { x: g.spots[1].x, y: g.spots[1].y + .1 } : { x: 0, y: .3 }, 6, .12).filter(r => r.scared).length;
  assert.ok(scared >= 1 && scared <= GLASS.most * 2, "started back " + scared);
  // A calm hand scares nobody.
  assert.equal(draw(newHunt(), to, 1.2, 3).filter(r => r.scared).length, 0);
});
test("moving, the glass is out of focus; still, it clears", () => {
  const h = newHunt([1, 2, 4], { x: 0, y: .3 });
  h.touched = true;
  draw(h, { x: .3, y: -.4 }, 2.5, 0);
  draw(h, { x: 1.2, y: -.9 }, 2.5, 0);
  assert.ok(h.focus < .2, "moving " + h.focus);
  for (let t = 0; t < 1.3; t += DT) huntStep(h, still, DT);
  assert.equal(h.focus, 1);
});
test("only taps, only rubbing about, a shaking hand: each gets there", () => {
  const run = hand => { const h = newHunt(); let t = 0; for (; seen(h) < 7 && t < 100; t += DT) huntStep(h, hand(h, t), DT); return [seen(h), t]; };
  const beat = (t, every) => Math.floor(t / every) !== Math.floor((t - DT) / every);
  // Taps always at one and the same wrong place.
  const taps = run((h, t) => ({ ...still, taps: beat(t, .35) ? 1 : 0, to: beat(t, .35) ? null : null }));
  assert.equal(taps[0], 7, "taps");
  assert.ok(taps[1] < 90, "taps took " + taps[1]);
  const rubs = run((h, t) => { const p = { x: 1.5 * Math.sin(t * 5.1), y: 1.6 * Math.sin(t * 3.7 + 1) }; if (t % 2 < 1.7) huntTo(h, p); return { ...still, held: t % 2 < 1.7, moved: .15 }; });
  assert.equal(rubs[0], 7, "rubbing");
  assert.ok(rubs[1] < 90, "rubbing took " + rubs[1]);
  const shakes = run((h, t) => { const s = h.spots[Math.max(0, nextSpot(h))]; huntTo(h, { x: s.x + .1 * Math.sin(t * 31), y: s.y + .1 + .1 * Math.cos(t * 27) }); return { ...still, held: true, moved: .05 }; });
  assert.equal(shakes[0], 7, "shaking");
  assert.ok(shakes[1] < 40, "shaking took " + shakes[1]);
});
test("a long step of time or a wild finger leaves only good numbers", () => {
  const h = newHunt();
  for (let i = 0; i < 400; i++) { huntTo(h, { x: (i % 7 - 3) * 1e4, y: (i % 5 - 2) * 1e4 }); huntStep(h, { ...still, held: i % 3 > 0, moved: 900, taps: i % 4, to: { x: 1e5, y: -1e5 } }, i % 9 ? .05 : 0); for (const v of [h.x, h.y, h.raw.x, h.raw.y, h.pace, h.focus]) assert.ok(Number.isFinite(v)); assert.ok(Math.abs(h.x) < 2.2 && Math.abs(h.y) < 2.2); }
});

const turn = (r, by, seconds, more = {}) => { let done = false; for (let t = 0; t < seconds && !done; t += DT) done = ringStep(r, { held: true, let: false, by, moved: Math.abs(by), taps: 0, ...more }, DT); return done; };
test("the ring brings them from a blur to sharp, too far blurs them again, and letting go takes the picture", () => {
  const r = newRing(), up = RING.long / 60 * .25;
  assert.ok(blurOf(r) > .9);
  // Let go while it is a blur: nothing is taken.
  assert.equal(ringStep(r, { held: false, let: true, by: 0, moved: 0, taps: 0 }, DT), false);
  let before = blurOf(r);
  while (!r.sharp) { assert.equal(turn(r, up, DT), false); assert.ok(blurOf(r) <= before + 1e-9); before = blurOf(r); }
  // On past the place, and it is a blur again.
  turn(r, up * 4, .45);
  assert.ok(!r.sharp && blurOf(r) > .2);
  while (!r.sharp) turn(r, -up, DT);
  assert.equal(turn(r, 0, .3), false);
  assert.ok(blurOf(r) < .12);
  assert.equal(ringStep(r, { held: false, let: true, by: 0, moved: 0, taps: 0 }, DT), true);
  assert.equal(ringStep(r, { held: false, let: true, by: 0, moved: 0, taps: 0 }, DT), false, "once");
});
test("the picture also comes to a hand that keeps holding, only taps, or only rubs", () => {
  const held = newRing();
  while (!held.sharp) turn(held, .1, DT);
  assert.equal(turn(held, 0, RING.stay + .3), true);
  const tapped = newRing();
  let t = 0, done = false;
  for (; !done && t < 40; t += DT) done = ringStep(tapped, { held: false, let: false, by: 0, moved: 0, taps: Math.floor(t / .4) !== Math.floor((t - DT) / .4) ? 1 : 0 }, DT);
  assert.ok(done && t < 25, "taps took " + t);
  const rubbed = newRing();
  for (t = 0, done = false; !done && t < 40; t += DT) { const by = .3 * Math.cos(t * 9); done = ringStep(rubbed, { held: true, let: false, by, moved: Math.abs(by), taps: 0 }, DT); }
  assert.ok(done && t < 30, "rubbing took " + t);
});
test("a finger that only lies on the glass takes no picture", () => {
  const still = newRing(), from = still.raw;
  assert.equal(turn(still, 0, 60), false);
  assert.equal(still.raw, from);
  assert.ok(!still.sharp);
});
test("the work opens and ends as the bonus scene waits for it, and the picture is drawn once a frame", () => {
  const look = read("yaeyama5-look.mjs");
  assert.match(look, /export async function open\(host, \{ reduced = false, again = false, colonies = \[1, 2, 4\], onDone, onLeave, audio \} = \{\}\)/);
  assert.ok(look.includes("onDone?.({ seen: seen(hunt), photo: true })"));
  assert.match(look, /return \{ close: stage\.close/);
  // No second picture for the blur or the glass: only the print asks for one, once.
  const code = mine.filter(name => name.endsWith(".mjs")).map(read).join("\n");
  assert.equal(code.match(/\.render\(/g).length, 1);
  assert.doesNotMatch(code, /RenderTarget|EffectComposer|shadowMap|filter = /);
  assert.doesNotMatch(read("yaeyama5-look.css"), /blur\(|backdrop-filter/);
});
test("what the screen says keeps to the limits, and the colours stand in one place", () => {
  const said = mine.map(name => read(name).split("\n").filter(line => !line.trim().startsWith("//")).join("\n")).join("\n");
  for (const word of ["잡아", "잡기", "친구", "식구", "가족", "쉬움", "어려움", "겨울에만", "사라지", "독이", "식물"]) assert.ok(!said.includes(word), word);
  for (const name of mine) assert.ok(!/["'`]#[0-9a-f]{3,8}["'`]|0x[0-9a-f]{6}|:\s*#[0-9a-f]{3,8}/i.test(read(name)), name + " has a colour of its own");
  assert.deepEqual(readdirSync(folder).filter(name => name.includes("panda-try")), []);
  assert.equal(PLACES[4].wide > PLACES[2].wide && PLACES[2].wide > PLACES[1].wide, true);
});
