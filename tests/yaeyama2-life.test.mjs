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
const { loadLife2 } = await import('../site/studies/captain-dive/yaeyama2-life.mjs?v=kid71');
const FISH = ['ocellaris', 'clarkii', 'idol', 'butterfly', 'cleaner'], BEDS = ['anemoneLong', 'anemoneCarpet'];
const make = await loadLife2([...FISH, ...BEDS]), firstRead = opened.length;

const run = (node, state, seconds = 3) => { for (let t = 0; t < seconds; t += 1 / 30) node.userData.update(1 / 30, state); node.updateMatrixWorld(true); return node; };
const box = node => new T.Box3().setFromObject(node, true), size = b => b.getSize(new T.Vector3());
function cost(node) {
  let draws = 0, triangles = 0;
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry; draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3; });
  return { draws, triangles };
}
const eyes = node => { const b = new T.Box3(); node.traverse(o => { if (o.isMesh && o.userData.sourceMaterial === 'Eyes') b.expandByObject(o, true); }); return b; };

test('one file for each body, nothing for the anemones, and an unknown name says so', async () => {
  assert.equal(firstRead, 4, 'both anemonefish share one body');
  opened.length = 0;
  const beds = await loadLife2(BEDS);
  assert.equal(opened.length, 0);
  assert.ok(beds('anemoneLong').isObject3D);
  assert.throws(() => beds('idol'), /idol/);
  assert.throws(() => make('whale'), /whale/);
});

test('every one stays within its cost and moves on without breaking', () => {
  for (const id of [...FISH, ...BEDS]) {
    const node = make(id), { draws, triangles } = cost(node), bed = id.startsWith('anemone');
    assert.ok(draws <= (bed ? 1 : 2) && triangles <= (bed ? 6500 : 1700), `${id}: ${draws} draws, ${triangles} triangles`);
    for (const state of [undefined, 'swim', 'peek', 'hide', 'guard', 'peck', 'dance', 'clean', { calm: .5 }]) run(node, state, .3);
    const b = box(node);
    assert.ok([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite), id);
    node.traverse(o => { if (o.isMesh) for (const [name, a] of Object.entries(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), id + ' ' + name); });
    node.userData.dispose();
  }
});

test('the fish face +Z with big eyes on both sides, near their set length', () => {
  for (const id of FISH) {
    const fish = run(make(id), 'swim', .2), all = box(fish), e = eyes(fish), length = fish.userData.length, s = size(all);
    assert.ok(e.getCenter(new T.Vector3()).z > length * .15, id + ' looks to +Z');
    // The idol's streamer trails far behind its tail.
    assert.ok(id === 'idol' ? s.z > length * 1.2 : Math.abs(s.z - length) < length * .12, `${id} is ${s.z} long`);
    assert.ok(e.min.x < 0 && e.max.x > 0, id);
    assert.ok(size(e).y > length * .1, id + ' has big eyes');
    fish.userData.dispose();
  }
  assert.ok(make('ocellaris').userData.length < make('clarkii').userData.length);
  assert.ok(Math.abs(size(box(run(make('cleaner', { length: 2 }), 'swim', .2))).z - 2) < .3);
});

test('an anemonefish hides low, shows its face high, and guards from side to side', () => {
  for (const id of ['ocellaris', 'clarkii']) {
    const fish = make(id), high = state => eyes(run(fish, state)).getCenter(new T.Vector3()).y;
    const swim = high('swim'), peek = high('peek'), hide = high('hide');
    assert.ok(peek > swim + .1 && hide < swim - .4, `${id}: ${hide} ${swim} ${peek}`);
    let left = 0, right = 0;
    run(fish, 'guard', 2); for (let i = 0; i < 90; i++) { fish.userData.update(1 / 30, 'guard'); left = Math.min(left, fish.userData.body.position.x); right = Math.max(right, fish.userData.body.position.x); }
    assert.ok(left < -.4 * fish.userData.length && right > .4 * fish.userData.length, `${left}..${right}`);
    run(fish, 'swim', 3); assert.ok(Math.abs(fish.userData.body.position.x) < .02, 'back home');
  }
});

test('the butterflyfish pecks nose down and the cleaner swings its tail end up and down', () => {
  const fish = make('butterfly'), nose = state => run(fish, state).userData.body.localToWorld(new T.Vector3(0, 0, fish.userData.length / 2)).y;
  const level = nose('swim'), down = nose('peck');
  assert.ok(down < level - .35, `${down} under ${level}`);
  const cleaner = make('cleaner'), low = [], high = [];
  for (const state of ['swim', 'dance']) {
    run(cleaner, state, 2); let a = 9, b = -9;
    for (let i = 0; i < 60; i++) { cleaner.userData.update(1 / 30, state); cleaner.updateMatrixWorld(true); const y = cleaner.userData.body.localToWorld(new T.Vector3(0, 0, -.475)).y; a = Math.min(a, y); b = Math.max(b, y); }
    low.push(a); high.push(b);
  }
  assert.ok(high[1] - low[1] > .5 && high[0] - low[0] < .1, `${low} ${high}`);
});

test('two idols swim side by side, noses the same way', () => {
  const pair = run(make('idol', { count: 2 }), 'swim', 2), [a, b] = pair.userData.fish;
  assert.equal(pair.userData.count, 2);
  assert.equal(cost(pair).draws, 4);
  assert.ok(Math.abs(a.position.x - b.position.x) > .64 * a.userData.length);
  assert.ok(Math.abs(a.rotation.y - b.rotation.y) < .15);
});

test('the anemones stand on the ground, are 1.3 to 1.8 across, and take calm and a guest', () => {
  for (const id of BEDS) {
    const bed = make(id), b = box(bed), s = size(b);
    assert.ok(b.min.y > -.03 && b.min.y < .03, `${id} stands at ${b.min.y}`);
    assert.ok(s.x > 1.3 && s.x < 2 && s.z > 1.3 && s.z < 2, `${id}: ${s.x} by ${s.z}`);
    assert.ok(bed.userData.nest.y > .2 && bed.userData.nest.y < s.y);
    const s2 = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
    bed.userData.mesh.material.onBeforeCompile(s2);
    bed.userData.update(.05, { calm: .7, guest: { x: .1, y: .4, z: 0, wide: .3 } });
    assert.equal(s2.uniforms.anemoneCalm.value, .7);
    assert.ok(s2.uniforms.anemoneGuest.value.w > 0 && s2.uniforms.anemoneTime.value > 0);
    bed.userData.update(.05, { guest: null });
    assert.equal(s2.uniforms.anemoneGuest.value.w, 0);
    assert.equal(s2.uniforms.anemoneCalm.value, .7, 'calm stays until told otherwise');
  }
  // A fish itself may be the guest, wherever the two stand.
  const sea = new T.Group(), bed = make('anemoneCarpet'), fish = make('ocellaris'), seen = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  sea.position.set(40, -6, 9); sea.add(bed, fish); bed.position.set(3, 0, 1); bed.rotation.y = 1; fish.position.copy(bed.position).add(bed.userData.nest);
  bed.userData.mesh.material.onBeforeCompile(seen); bed.userData.update(.05, { guest: fish });
  const g = seen.uniforms.anemoneGuest.value; assert.ok(Math.hypot(g.x, g.z) < .1 && Math.abs(g.y * bed.userData.size - bed.userData.nest.y) < .05, g.toArray().join());
  // They must not be taken for one another: the long arms rise well over the carpet.
  assert.ok(size(box(make('anemoneLong'))).y > 1.4 * size(box(make('anemoneCarpet'))).y);
});
