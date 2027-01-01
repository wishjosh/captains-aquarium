import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';

// The page fetches its models; here the same addresses are read off the disk.
globalThis.ProgressEvent ??= class extends Event { constructor(type, more) { super(type); Object.assign(this, more); } };
const opened = [], web = globalThis.fetch;
globalThis.fetch = async request => {
  const url = request.url ?? String(request);
  if (!url.startsWith('file:')) return web(request);
  opened.push(url.split('/').pop().split('?')[0]);
  return new Response(readFileSync(fileURLToPath(url.split('?')[0])));
};
const game = '../site/studies/captain-dive/';
const { CAPTAIN } = await import(game + 'reef-motion.mjs?v=kid75');
const { NINGALOO_LIFE, loadNingalooLife } = await import(game + 'ningaloo-life.mjs?v=kid75');
const make = await loadNingalooLife(NINGALOO_LIFE), firstRead = [...opened];
const { makeJoey, makeRanger, makeVolunteer } = await import(game + 'ningaloo-people.mjs?v=kid75');
const PEOPLE = { joey: makeJoey, ranger: makeRanger, volunteer: makeVolunteer };

const run = (node, state, seconds = 2) => { for (let t = 0; t < seconds; t += 1 / 30) node.userData.update(1 / 30, state); node.updateMatrixWorld(true); return node; };
const meshes = node => { const list = []; node.traverse(o => { if (o.isMesh) list.push(o); }); return list; };
function cost(node) {
  let draws = 0, triangles = 0;
  for (const o of meshes(node)) { if (!o.visible) continue; const g = o.geometry; draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1); }
  return { draws, triangles };
}
// The corners of the eyes at rest, and of everything else.
function parts(node) {
  const eyes = new T.Box3(), all = new T.Box3(), v = new T.Vector3();
  for (const o of meshes(node)) { const { position: p, skin } = o.geometry.attributes; if (!skin) continue; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); all.expandByPoint(v); if (skin.getX(i) === 6) eyes.expandByPoint(v); } }
  return { eyes, all };
}

test('only what is asked for is opened, and an unknown name says so', async () => {
  assert.deepEqual([...NINGALOO_LIFE].sort(), ['crab', 'dugong', 'hatchling', 'humpback', 'krill', 'lamp', 'manta', 'plane', 'turtle']);
  assert.deepEqual(firstRead, ['manta-rest.glb'], 'only the manta has a file of its own');
  const some = await loadNingalooLife(['crab', 'lamp']);
  assert.ok(some('crab').isObject3D);
  assert.throws(() => some('turtle'), /turtle/);
  await assert.rejects(loadNingalooLife(['penguin']), /penguin/);
});

test('every one moves on with time, stays finite and keeps to its cost', () => {
  const limits = { hatchling: [1, 720], lamp: [3, 1000], turtle: [1, 1600], manta: [2, 11700], dugong: [1, 950], crab: [1, 1250], humpback: [1, 1500], plane: [1, 560], krill: [1, 16500] };
  for (const id of NINGALOO_LIFE) {
    const node = make(id), { draws, triangles } = cost(node);
    assert.ok(draws <= limits[id][0] && triangles <= limits[id][1], `${id}: ${draws} draws, ${triangles} triangles`);
    run(node, undefined, .5);
    for (const o of meshes(node)) {
      for (const name of Object.keys(o.geometry.attributes)) assert.ok(o.geometry.attributes[name].array.every(Number.isFinite), `${id} ${name}`);
      for (const u of Object.values(o.material.uniforms ?? {})) if (typeof u.value === 'number') assert.ok(Number.isFinite(u.value), id);
    }
    const b = new T.Box3().setFromObject(node);
    assert.ok([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite), id);
    assert.equal(typeof node.userData.inspect().triangles, 'number');
    node.userData.dispose();
  }
});

test('the animals look to +Z with an eye on both sides', () => {
  for (const id of ['hatchling', 'turtle', 'dugong', 'crab', 'humpback', 'krill']) {
    const { eyes, all } = parts(make(id, id === 'crab' ? { hole: false } : {})), size = all.getSize(new T.Vector3());
    assert.ok((eyes.min.z + eyes.max.z) / 2 > (all.min.z + all.max.z) / 2 + size.z * .1, id + ' looks to +Z');
    assert.ok(eyes.min.x < 0 && eyes.max.x > 0 && Math.abs(eyes.min.x + eyes.max.x) < 1e-6, id + ' has one on each side');
    assert.ok(all.max.y > all.min.y);
  }
});

test('thirty hatchlings are one draw, each goes its own way, and those in the sea can be left out', () => {
  const crowd = make('hatchling', { count: 30 }), { place, list } = crowd.userData, [mesh] = meshes(crowd), m = new T.Matrix4(), at = new T.Vector3(), nose = new T.Vector3();
  assert.equal(cost(crowd).draws, 1);
  assert.ok(cost(crowd).triangles < 22000);
  assert.equal(list.length, 30);
  place(7, { x: 3, y: .1, z: -2, turn: Math.PI / 2, walk: 1, pace: .4 });
  mesh.getMatrixAt(7, m);
  at.setFromMatrixPosition(m);
  nose.set(0, 0, 1).transformDirection(m);
  assert.ok(at.distanceTo(new T.Vector3(3, .1, -2)) < 1e-6 && nose.x > .999, 'a turn of a quarter looks to +X');
  const beat = () => mesh.geometry.attributes.gait.getX(7), before = beat();
  run(crowd, undefined, .3);
  assert.notEqual(beat(), before);
  // One that stands still keeps its legs still.
  place(8, { walk: 0, swim: 0 });
  run(crowd, undefined, .1);
  const still = mesh.geometry.attributes.gait.getX(8);
  run(crowd, undefined, .3);
  assert.equal(mesh.geometry.attributes.gait.getX(8), still);
  crowd.userData.count = 12;
  assert.equal(mesh.count, 12);
  crowd.userData.count = 99;
  assert.equal(mesh.count, 30);
  for (const count of [0, 1.5, 61]) assert.throws(() => make('hatchling', { count }), RangeError);
  // Each crowd has its own steps: another one is not moved by this one.
  assert.notEqual(meshes(make('hatchling', { count: 2 }))[0].geometry.attributes.gait, mesh.geometry.attributes.gait);
});

test('a lamp is put out or covered, and says how much light is left', () => {
  const lamp = make('lamp'), { userData: it } = lamp, shine = state => { it.update(1 / 30, state); return it.shine; };
  assert.equal(shine({ lit: 1, cover: 0 }), 1);
  assert.equal(shine({ cover: .5 }), .5, 'what is not told stays as it was');
  assert.equal(shine({ cover: 1 }), 0);
  assert.equal(shine({ lit: 0, cover: 0 }), 0);
  assert.equal(shine({ lit: 4, cover: -2 }), 1);
  lamp.position.set(5, 0, 2);
  lamp.updateMatrixWorld(true);
  const from = it.light();
  assert.ok(from.x === 5 && from.y > .5 && from.y < it.height, 'the light comes from its glass');
  assert.ok(meshes(lamp).find(o => o.name === 'lamp-glass').material.userData.shines, 'the glass keeps its light in the dark');
});

test('the mother pulls herself on with both flippers: she goes on only while they pull', () => {
  const turtle = make('turtle'), it = turtle.userData, seen = [];
  run(turtle, { crawl: 1 }, 2.3);
  for (let i = 0; i < 690; i++) { it.update(1 / 300, { crawl: 1 }); seen.push(it.push); }
  const mean = seen.reduce((a, b) => a + b, 0) / seen.length;
  assert.ok(Math.abs(mean - 1) < .12, `the push is ${mean.toFixed(2)} on the average`);
  assert.ok(seen.filter(v => v < .01).length > seen.length * .4, 'she rests between two pulls');
  assert.equal(it.pulled, 2);
  it.update(1 / 30, { swim: 1 });
  assert.equal(it.push, 0);
  it.update(1 / 30, {});
  assert.equal(it.push, 0);
});

test('the crab stands beside its burrow, goes over it, and is gone', () => {
  const crab = make('crab'), it = crab.userData, where = hide => { it.update(1 / 30, { hide }); return it.at; };
  const way = [0, .1, .2, .3, .42, .7, 1].map(where);
  assert.ok(way[0] > .3);
  for (let i = 1; i < way.length; i++) assert.ok(way[i] <= way[i - 1]);
  assert.equal(way[4], 0);
  assert.equal(way[6], 0);
  assert.equal(where(0), way[0], 'it comes out again');
  const bare = make('crab', { hole: false });
  bare.userData.update(1 / 30, { hide: 0 });
  assert.equal(bare.userData.at, 0);
  assert.ok(cost(bare).triangles < cost(crab).triangles);
});

test('one leap of the humpback starts and ends in the water', () => {
  const whale = make('humpback'), it = whale.userData, body = whale.children[0], seen = [];
  for (let i = 0; i <= 100; i++) { it.update(1 / 30, { breach: i / 100 }); seen.push({ out: it.out, y: body.position.y, fell: it.fell, up: -body.rotation.x }); }
  assert.ok(seen[0].out === 0 && seen[100].out === 0 && Math.abs(seen[0].y) < .01 && Math.abs(seen[100].y) < .01);
  const top = seen.reduce((a, b) => b.y > a.y ? b : a);
  assert.ok(top.out > .95 && top.y > it.surface * 1.8, 'the middle of its body is well over the sea');
  assert.ok(seen[35].up > .9, 'it comes out nose first');
  assert.ok(seen.some(s => s.fell) && !seen[30].fell && !seen[100].fell);
  for (let i = 1; i < seen.length; i++) assert.ok(Math.abs(seen[i].y - seen[i - 1].y) < it.long * .03, 'no jump in its way');
  it.update(1 / 30, {});
  assert.ok(Math.abs(body.rotation.z) < 1e-9);
});

test('the krill are one draw and go into the mouth; one cloud given back leaves the others whole', () => {
  const a = make('krill', { count: 60 }), b = make('krill', { count: 200, wide: 9 }), [mesh] = meshes(b);
  assert.deepEqual([cost(a).draws, cost(b).draws], [1, 1]);
  assert.equal(mesh.geometry.instanceCount, 200);
  const home = mesh.geometry.attributes.home, v = new T.Vector3();
  for (let i = 0; i < home.count; i++) assert.ok(v.fromBufferAttribute(home, i).length() <= 1.0001);
  a.userData.update(1 / 30, { pull: 2, mouth: [0, 0, 3] });
  a.userData.dispose();
  assert.ok(mesh.geometry.attributes.position.count > 0 && mesh.geometry.attributes.home);
  assert.throws(() => make('krill', { count: 0 }), RangeError);
});

test('the three people are each one skinned draw, stand on the ground and are told apart by height', () => {
  const heights = {};
  for (const [who, make] of Object.entries(PEOPLE)) {
    const node = run(make(), 'stand', .5), { draws, triangles } = cost(node), b = new T.Box3().setFromObject(node, true);
    assert.ok(draws <= (who === 'joey' ? 2 : 1) && triangles < 10500, `${who}: ${draws} draws, ${triangles} triangles`);
    assert.ok(Math.abs(b.min.y) < .06 * CAPTAIN.height, `${who} stands at ${b.min.y}`);
    heights[who] = node.userData.height;
    for (const pose of ['walk', 'wave', 'point', 'low', 'look', 'crouch', 'sit', 'stand']) { run(node, pose, .4); assert.ok(new T.Box3().setFromObject(node, true).getSize(new T.Vector3()).toArray().every(n => Number.isFinite(n) && n < 9), `${who} ${pose}`); }
    node.userData.dispose();
  }
  assert.ok(Math.abs(heights.joey / CAPTAIN.height - .93) < .1, 'as tall as the captain');
  assert.ok(heights.volunteer > heights.joey * 1.2 && heights.ranger > heights.volunteer * 1.05);
});

test('Joey lifts the camera from the chest to the eye with both hands, and lets it down again', () => {
  const joey = run(makeJoey(), 'stand', .5), { bones } = joey.userData, camera = meshes(joey).find(o => !o.isSkinnedMesh), middle = () => new T.Box3().setFromObject(camera, true).max.y, hand = s => bones['hand_' + s].getWorldPosition(new T.Vector3()), head = bones.Head.getWorldPosition(new T.Vector3()).y;
  const low = middle(), rest = hand('r').y;
  assert.equal(joey.userData.camera, 0);
  run(joey, { camera: 1 }, 1.4);
  assert.equal(joey.userData.camera, 1);
  assert.ok(middle() > low + .1 * CAPTAIN.height, 'it is higher');
  assert.ok(middle() > head, 'as high as the face');
  for (const s of ['l', 'r']) assert.ok(hand(s).y > rest + .2 * CAPTAIN.height && hand(s).z > 0, 'the hand is with it');
  run(joey, { camera: 0 }, 1.6);
  assert.ok(Math.abs(middle() - low) < .03 * CAPTAIN.height);
  assert.ok(Math.abs(hand('r').y - rest) < .06 * CAPTAIN.height);
});

test('the new files write no colour of their own and name nobody', () => {
  for (const file of ['life', 'life-shape', 'life-hatchling', 'life-lamp', 'life-turtle', 'life-dugong', 'life-crab', 'life-humpback', 'life-whale-shape', 'life-plane', 'life-krill', 'people', 'people-clothes', 'people-camera']) {
    const text = readFileSync(new URL(`${game}ningaloo-${file}.mjs`, import.meta.url), 'utf8');
    assert.deepEqual((text.match(/["'`]#[0-9a-f]{6}["'`]/gi) ?? []), [], file + ' takes its colours from palette.mjs');
    for (const at of text.matchAll(/from "(\.[^"]+)"/g)) assert.match(at[1], /\?v=/, file + ' ' + at[1]);
  }
});
