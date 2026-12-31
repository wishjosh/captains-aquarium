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
  opened.push(url);
  return new Response(readFileSync(fileURLToPath(url.split('?')[0])));
};
const { loadLife3 } = await import('../site/studies/captain-dive/yaeyama3-life.mjs?v=kid69');
const IDS = ['parrot', 'lionfish2', 'octopus', 'octopusStone'], make = await loadLife3(IDS), firstRead = opened.length;
const PART = { body: 0, eye: 6, arm: 8, horn: 11 };

const run = (node, state, seconds = 3) => { for (let t = 0; t < seconds; t += 1 / 30) node.userData.update(1 / 30, state); node.updateMatrixWorld(true); return node; };
function cost(node) {
  let draws = 0, triangles = 0;
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry; draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
  return { draws, triangles };
}
// The corners of one part, where they lie at rest.
function part(node, kind) {
  const g = node.userData.mesh.geometry, b = new T.Box3(), v = new T.Vector3();
  for (let i = 0; i < g.attributes.skin.count; i++) if (g.attributes.skin.getX(i) === kind) b.expandByPoint(v.fromBufferAttribute(g.attributes.position, i));
  return b;
}
// The shader as the renderer would get it.
function shader(node) {
  const s = { uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader };
  node.userData.mesh.material.onBeforeCompile(s);
  return s;
}

test('one file for each fish, none for the octopus, and an unknown name says so', async () => {
  assert.equal(firstRead, 2);
  opened.length = 0;
  const sea = await loadLife3(['octopus']);
  assert.equal(opened.length, 0);
  assert.ok(sea('octopus').isObject3D);
  assert.throws(() => sea('parrot'), /parrot/);
  assert.throws(() => make('whale'), /whale/);
});

test('every one is a single draw within its cost and moves on without breaking', () => {
  const most = { parrot: 1600, lionfish2: 3000, octopus: 3400, octopusStone: 3400 };
  for (const id of IDS) {
    const node = make(id), { draws, triangles } = cost(node);
    assert.ok(draws === 1 && triangles <= most[id], `${id}: ${draws} draws, ${triangles} triangles`);
    for (const state of [undefined, 'swim', 'sleep', 'rise', 'hold', 'spread', 'awake', 'crawl', 'stone', { rise: .5 }, { spread: .3 }, { stone: .4 }]) run(node, state, .3);
    const g = node.userData.mesh.geometry;
    for (const [name, a] of Object.entries(g.attributes)) assert.ok(a.array.every(Number.isFinite), id + ' ' + name);
    const last = g.attributes.position.count;
    assert.ok(g.index.array.every(i => i < last), id);
    for (const u of Object.values(shader(node).uniforms)) for (const v of [u.value].flat()) assert.ok((typeof v === 'number' ? [v] : v.toArray()).every(Number.isFinite), id);
    node.userData.dispose();
  }
  const shoal = make('parrot', { count: 14 });
  assert.equal(cost(shoal).draws, 1);
  assert.ok(cost(shoal).triangles <= 16000, String(cost(shoal).triangles));
});

test('the light of a scene can be laid over them, and nothing shines by itself', () => {
  for (const id of IDS) {
    const node = make(id), s = shader(node), m = node.userData.mesh.material;
    assert.ok(s.vertexShader.includes('#include <project_vertex>') && s.fragmentShader.includes('#include <opaque_fragment>'), id);
    assert.equal(m.emissive.getHex(), 0, id);
    // Edges the wrong way round are undefined in GLSL: some phones draw them, some do not.
    for (const [, a, b] of (s.vertexShader + s.fragmentShader).matchAll(/smoothstep\(\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,/g)) assert.ok(+a < +b, `${id}: smoothstep(${a},${b}`);
  }
});

test('they face +Z, with big eyes on both sides', () => {
  for (const id of ['parrot', 'lionfish2', 'octopus']) {
    const node = make(id), eyes = part(node, PART.eye), body = part(node, PART.body), size = body.getSize(new T.Vector3());
    assert.ok(eyes.getCenter(new T.Vector3()).z > body.getCenter(new T.Vector3()).z + size.z * .15, id);
    assert.ok(eyes.min.x < 0 && eyes.max.x > 0 && Math.abs(eyes.min.x + eyes.max.x) < .02, id);
    assert.ok(eyes.max.y - eyes.min.y > .1, id + ' has big eyes');
  }
  const long = make('parrot').userData.mesh.geometry; long.computeBoundingBox();
  assert.ok(Math.abs(long.boundingBox.max.z - long.boundingBox.min.z - 1) < .02, 'one long before it is scaled');
  assert.ok(make('parrot', { plain: true }).userData.length < make('parrot').userData.length);
});

const spot = (fish, i, v = new T.Vector3()) => { const m = new T.Matrix4(); fish.userData.mesh.getMatrixAt(i, m); return v.setFromMatrixPosition(m); };
const lean = (fish, i = 0) => { const m = new T.Matrix4(); fish.userData.mesh.getMatrixAt(i, m); const e = m.elements; return Math.acos(e[5] / Math.hypot(e[4], e[5], e[6])); };

test('a sleeping parrotfish leans, lies almost still, and wakes drowsily', () => {
  const fish = run(make('parrot'), 'swim'), stir = state => { let far = 0; const was = spot(fish, 0); for (let i = 0; i < 90; i++) { fish.userData.update(1 / 30, state); far = Math.max(far, spot(fish, 0).distanceTo(was)); } return far; };
  assert.ok(lean(fish) < .3);
  const awake = stir('swim'); run(fish, 'sleep', 6);
  assert.ok(lean(fish) > .4 && lean(fish) < .75, `leans ${lean(fish)}`);
  assert.ok(stir('sleep') < awake * .2);
  run(fish, 'swim', .5); assert.ok(fish.userData.inspect().asleep > .3, 'not at once');
  run(fish, 'swim', 6); assert.ok(fish.userData.inspect().asleep === 0 && lean(fish) < .3);
  // Two of them lie side by side at one height, the bright one and a plain one.
  const two = run(make('parrot', { count: 2 }), 'sleep', 8), a = spot(two, 0), b = spot(two, 1), kinds = two.userData.mesh.geometry.attributes.live;
  assert.ok(Math.abs(a.y - b.y) < .02 && a.distanceTo(b) > .5 && a.distanceTo(b) < 1.4, `${a.toArray()} ${b.toArray()}`);
  assert.deepEqual([kinds.getX(0), kinds.getX(1)], [0, 1]);
});

test('five to eight go up together, bright and plain, and come back to the shoal', () => {
  const shoal = make('parrot', { count: 14, height: 3 }), kinds = shoal.userData.mesh.geometry.attributes.live, n = shoal.userData.risers, all = [...Array(14).keys()];
  assert.ok(n >= 5 && n <= 8);
  run(shoal, 'swim', 1);
  assert.equal(shoal.userData.inspect().bright, 2);
  shoal.userData.update(1 / 30, { rise: shoal.userData.crest });
  const up = all.filter(i => spot(shoal, i).y > 2), bright = up.filter(i => kinds.getX(i) === 0).length;
  assert.deepEqual([up.length, bright], [n, 2]);
  assert.ok(all.filter(i => !up.includes(i)).every(i => spot(shoal, i).y < 1.3), 'the others stay');
  shoal.userData.update(1 / 30, { rise: 1 });
  assert.ok(all.every(i => spot(shoal, i).y < 1.3));
  // Asked for again and again; let go, the last flight is flown to its end.
  run(shoal, 'swim', .1); run(shoal, 'rise', 2.6); assert.ok(shoal.userData.flight() > .4);
  run(shoal, 'swim', .3); assert.ok(shoal.userData.flight() > .4); run(shoal, 'swim', 3); assert.equal(shoal.userData.flight(), 0);
  // No two of them inside one another while they swim about.
  for (let i = 0; i < 14; i++) for (let j = 0; j < i; j++) assert.ok(spot(shoal, i).distanceTo(spot(shoal, j)) > .45, `${i} and ${j}`);
  shoal.userData.show(4); assert.ok(shoal.userData.mesh.count === 4 && cost(shoal).triangles < 5000);
  // It grows: the new ones come swimming in from behind, those that were there stay.
  run(shoal, 'swim', .1); const old = spot(shoal, 3); shoal.userData.show(7); shoal.userData.update(1 / 30, 'swim');
  assert.ok([4, 5, 6].every(i => spot(shoal, i).z < -6) && spot(shoal, 3).distanceTo(old) < .1);
  run(shoal, 'swim', 5); assert.ok([4, 5, 6].every(i => spot(shoal, i).z > -4.5));
  shoal.userData.show(99, true); shoal.userData.update(1 / 30, 'swim'); assert.equal(shoal.userData.mesh.count, 14); assert.ok(all.every(i => spot(shoal, i).z > -4.5));
});

test('a scene may set the places of the shoal itself', () => {
  const shoal = make('parrot', { count: 3 }), at = new T.Matrix4().makeTranslation(5, 1, -2);
  run(shoal, 'hold', .2); shoal.userData.setMatrixAt(1, at); shoal.userData.commit(); run(shoal, 'hold', 1);
  assert.deepEqual(spot(shoal, 1).toArray(), [5, 1, -2]);
});

test('the spotted lionfish opens its fans and half shuts them', () => {
  const fish = make('lionfish2'), open = () => fish.userData.inspect().spread;
  run(fish, 'swim'); const half = open(); run(fish, 'spread');
  assert.ok(half < .5 && open() > .95);
  run(fish, { spread: .2 }, .1); assert.equal(open(), .2);
  fish.userData.setTurn(1); run(fish, 'swim'); assert.ok(shader(fish).uniforms.bend.value > .9);
});

test('the octopus is a stone like the others until it wakes, step by step', () => {
  const sea = make('octopus', { kind: 2, tint: 1 }), stone = make('octopusStone', { kind: 2, tint: 1 });
  assert.equal(sea.userData.mesh.geometry, stone.userData.mesh.geometry, 'the very same shape');
  run(sea, { stone: 1 }, 1); run(stone, 'awake', 5);
  const a = shader(sea).uniforms, b = shader(stone).uniforms, now = u => [u.how.value.toArray(), u.dusk.value, u.peep.value, u.stone.value.getHex()];
  assert.deepEqual(now(a), now(b)); assert.deepEqual(a.how.value.toArray(), [1, 0, 0, 0]); assert.equal(stone.userData.stone(), 1);
  // Woken: it darkens and an arm's tip looks out, then the eyes come up and open, then the colour runs over it, and last the arms.
  const when = {}, looks = { dusk: () => a.dusk.value > .5, tip: () => a.peep.value > .5, eyes: () => a.how.value.z > .5, open: () => a.lid.value > .6, colour: () => a.how.value.w > .5, arms: () => a.how.value.x < .3 };
  for (let s = 1; s >= 0; s -= .01) { sea.userData.update(1 / 60, { stone: s }); for (const [k, is] of Object.entries(looks)) if (!(k in when) && is()) when[k] = s; }
  assert.deepEqual(Object.keys(when), ['dusk', 'tip', 'eyes', 'open', 'colour', 'arms'], JSON.stringify(when));
  assert.ok(when.open > .5 && a.how.value.x < .01);
  // Left to itself it wakes in about two seconds, and hides again.
  run(sea, 'stone', 3); assert.equal(sea.userData.stone(), 1); run(sea, 'awake', 2.5); assert.equal(sea.userData.stone(), 0);
});

test('it stands on the ground, its arms are long, and it goes on them one after another', () => {
  const sea = run(make('octopus'), 'awake', 4), joints = shader(sea).uniforms.joints.value, tips = () => Array.from({ length: 8 }, (_, i) => joints[i * 10 + 9].clone());
  const long = tips().map(v => Math.hypot(v.x, v.z)), horn = part(sea, PART.horn), eyes = part(sea, PART.eye);
  assert.ok(Math.min(...long) > .6, long.map(v => v.toFixed(2)).join());
  assert.ok(joints.every(v => v.y > 0 && v.y < .5));
  assert.ok(horn.max.y + (eyes.min.y + eyes.max.y) / 2 > eyes.max.y + .05, 'the horns stand over the eyes');
  // Carried along by the scene, an arm that stands keeps its place on the ground while others step.
  const lifted = new Set(); let still = 0;
  for (let i = 0; i < 180; i++) {
    const was = Array.from({ length: 8 }, (_, k) => joints[k * 10 + 6].clone()); sea.position.z += .4 / 60; sea.userData.update(1 / 60, 'crawl'); sea.updateMatrixWorld(true);
    let down = 0; joints.forEach((v, k) => { if (k % 10 === 6) { const n = (k - 6) / 10; if (v.y > .10) lifted.add(n); else if (Math.abs(v.z - was[n].z + .4 / 60 / sea.userData.size) < .004) down++; } });
    still += down;
  }
  assert.equal(lifted.size, 8, 'every arm takes its turn');
  assert.ok(still / 180 > 3, `${still / 180} arms stand at a time`);
});
