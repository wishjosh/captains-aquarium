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
const { CAPTAIN } = await import('../site/studies/captain-dive/reef-motion.mjs?v=kid68');
const { loadLife } = await import('../site/studies/captain-dive/yaeyama-life.mjs?v=kid68');
const IDS = ['goatfish', 'cyanea', 'linckia', 'clam', 'rabbitfishShoal', 'nagi', 'getto', 'field'];
const make = await loadLife(IDS), firstRead = [...opened];

const run = (node, state, seconds = 3) => { for (let t = 0; t < seconds; t += 1 / 30) node.userData.update(1 / 30, state); node.updateMatrixWorld(true); return node; };
const box = node => new T.Box3().setFromObject(node, true);
function cost(node) {
  let draws = 0, triangles = 0;
  node.traverse(o => { if (!o.isMesh || !o.visible) return; const g = o.geometry; draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
  return { draws, triangles };
}
const eyes = node => { const b = new T.Box3(); node.traverse(o => { if (o.isMesh && o.userData.sourceMaterial === 'Eyes') b.expandByObject(o, true); }); return b; };

test('only what is asked for is opened, and an unknown name says so', async () => {
  assert.equal(firstRead.length, 2, 'one fish rig and one person');
  opened.length = 0;
  const shore = await loadLife(['clam', 'getto']);
  assert.equal(opened.length, 0);
  assert.ok(shore('clam').isObject3D);
  assert.throws(() => shore('nagi'), /nagi/);
  assert.throws(() => make('whale'), /whale/);
});

test('every one is an object that moves on with time and stays within its cost', () => {
  const limits = { goatfish: [9, 1700], cyanea: [9, 1700], linckia: [1, 1200], clam: [1, 2600], rabbitfishShoal: [4, 24 * 700], nagi: [1, 10500], getto: [1, 3200], field: [1, 3200] };
  for (const id of IDS) {
    const node = make(id), { draws, triangles } = cost(node);
    assert.ok(draws <= limits[id][0] && triangles <= limits[id][1], `${id}: ${draws} draws, ${triangles} triangles`);
    run(node, undefined, .5);
    const b = box(node);
    assert.ok([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite), id);
    node.userData.dispose();
  }
});

test('the fish face +Z with big eyes on both sides, near their set length', () => {
  for (const [id, options, length] of [['goatfish', {}, 1.45], ['cyanea', {}, .93], ['cyanea', { female: true }, .93]]) {
    const fish = run(make(id, options), 'swim', .2), b = box(fish), e = eyes(fish), size = b.getSize(new T.Vector3());
    assert.ok(e.getCenter(new T.Vector3()).z > b.getCenter(new T.Vector3()).z + size.z * .15, id + ' looks to +Z');
    assert.ok(Math.abs(size.z - length) < length * .12, `${id} is ${size.z} long`);
    assert.ok(e.min.x < 0 && e.max.x > 0);
    assert.ok(e.getSize(new T.Vector3()).y > length * .1, id + ' has big eyes');
    fish.userData.dispose();
  }
});

test('the goatfish digs nose down with its barbels in the sand and lifts its head to look', () => {
  const fish = make('goatfish'), mouth = state => run(fish, state).userData.mouth.getWorldPosition(new T.Vector3()).y;
  const swim = mouth('swim'), dig = mouth('dig'), look = mouth('look');
  assert.ok(dig < swim - .12, `${dig} under ${swim}`);
  assert.ok(look > swim, `${look} over ${swim}`);
  fish.userData.dispose();
});

test('the female blue devil has a clear tail and the male a blue one', () => {
  const tail = node => { let found; node.traverse(o => { if (o.isMesh && o.userData.sourceMaterial === 'RedSnapper_Fins') found = o.material; }); return found; };
  const male = tail(make('cyanea')), female = tail(make('cyanea', { female: true }));
  assert.ok(!male.transparent && male.color.b > male.color.r * 3);
  assert.ok(female.transparent && female.opacity < .6);
  const group = make('cyanea', { count: 6 });
  assert.equal(group.userData.count, 6);
  assert.equal(cost(group).draws, 8);
});

test('the clam opens and shuts by itself, on order and to a set width', () => {
  const clam = make('clam'), wide = () => box(clam).getSize(new T.Vector3()).z;
  run(clam, 'shut'); const shut = wide(); assert.ok(clam.userData.open < .02);
  run(clam, 'open'); assert.ok(clam.userData.open > .8 && wide() > shut * 1.08, `${wide()} over ${shut}`);
  clam.userData.update(0, { open: .5 }); assert.equal(clam.userData.open, .5);
  let low = 1, high = 0; for (let i = 0; i < 300; i++) { clam.userData.update(1 / 30); low = Math.min(low, clam.userData.open); high = Math.max(high, clam.userData.open); }
  assert.ok(low < .1 && high > .85, `${low}..${high}`);
  assert.ok(box(make('clam', { young: true })).getSize(new T.Vector3()).x < .4 * box(make('clam')).getSize(new T.Vector3()).x);
});

test('Nagi stands on the ground, as tall as the captain, waves high and points ahead', () => {
  const nagi = make('nagi'), b = box(run(nagi, 'stand')), size = b.getSize(new T.Vector3());
  assert.ok(Math.abs(b.min.y) < .03, 'soles at ' + b.min.y);
  assert.ok(Math.abs(size.y / CAPTAIN.height - 1) < .1, `${size.y} beside a captain of ${CAPTAIN.height}`);
  const hand = state => { run(nagi, state); let far = null; nagi.traverse(o => { if (o.isBone && /hand/i.test(o.name) && /(^|[^a-z])r($|[^a-z])|right/i.test(o.name)) far ??= o; }); return far.getWorldPosition(new T.Vector3()).divideScalar(CAPTAIN.height); };
  const rest = hand('stand'), high = hand('wave'), ahead = hand('point');
  assert.ok(high.y > rest.y + .2, `waving hand at ${high.y}, resting at ${rest.y}`);
  assert.ok(ahead.z > rest.z + .12 && ahead.y > rest.y + .1, 'the arm reaches ahead');
  nagi.userData.dispose();
});

test('getto and the star stand on the ground; the seedling keeps only its root ball below', () => {
  const grown = box(make('getto')), young = box(make('getto', { young: true })), bare = box(make('getto', { young: true, roots: false })), star = box(run(make('linckia')));
  assert.ok(grown.min.y >= -.001 && grown.max.y > 2.2);
  assert.ok(young.min.y < -.1 && young.min.y > -.25 && young.max.y > .6 && young.max.y < 1.2);
  assert.ok(bare.min.y >= -.001);
  assert.ok(star.min.y > -.02 && star.min.y < .03 && star.max.y < .3);
  assert.equal(make('field').userData.spots.length, 3);
});

test('the shoal keeps its number, and going round every nose follows its way', () => {
  const shoal = make('rabbitfishShoal', { count: 18 }), mesh = shoal.children[0].children[0], m = new T.Matrix4(), at = i => { mesh.getMatrixAt(i, m); return new T.Vector3().setFromMatrixPosition(m); };
  assert.equal(shoal.userData.count, 18);
  assert.equal(mesh.count, 18);
  const nose = i => { mesh.getMatrixAt(i, m); return new T.Vector3().setFromMatrixColumn(m, 2).normalize(); };
  run(shoal, 'swim', 1);
  for (let i = 0; i < 18; i++) assert.ok(nose(i).z > .8);
  run(shoal, 'circle', 6);
  const before = Array.from({ length: 18 }, (_, i) => [at(i), nose(i)]);
  shoal.userData.update(1 / 30, 'circle');
  before.forEach(([p, n], i) => assert.ok(at(i).sub(p).normalize().dot(n) > .75, 'fish ' + i));
});

test('no real village and no old names stand in the new files', () => {
  for (const f of ['captain-dive/yaeyama-life.mjs', 'captain-dive/yaeyama-nagi.mjs', 'faceted-habitat/yaeyama-fish.mjs', 'faceted-habitat/yaeyama-shore.mjs', 'faceted-habitat/yaeyama-shoal.mjs'])
    assert.doesNotMatch(readFileSync(new URL('../site/studies/' + f, import.meta.url), 'utf8'), /노랑촉수/i, f);
});
