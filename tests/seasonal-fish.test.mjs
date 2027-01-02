import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { GLTFLoader } from '../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js';
import { createSeasonalFish, createSeasonalSchool, SEASONAL_FORMS, SEASONAL_LENGTHS } from '../site/studies/faceted-habitat/seasonal-fish-models.mjs';
import { createCoastalFish } from '../site/studies/faceted-habitat/coastal-fish-models.mjs?v=kid79';
import { createCoastalSchool } from '../site/studies/faceted-habitat/coastal-fish-school.mjs?v=kid79';

const here = path => new URL(path, import.meta.url);
const glb = readFileSync(here('../site/studies/faceted-habitat/assets/RedSnapper-source.glb'));
const asset = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), '');
const KINDS = Object.keys(SEASONAL_FORMS);

// What the design standard asks of each: body height over length (fins left out) and separate dorsal fins.
const EXPECT = {
  amberjackGreater: { name: '잿방어', depth: [.28, .34], dorsals: 2 },
  horseMackerel: { name: '전갱이', depth: [.26, .32], dorsals: 2 },
  spinefoot: { name: '독가시치', depth: [.37, .46], dorsals: 1 },
  rockfish: { name: '볼락', depth: [.32, .40], dorsals: 1 },
  scorpionfish: { name: '쏨뱅이', depth: [.38, .46], dorsals: 1 },
  anchovy: { name: '멜', depth: [.20, .26], dorsals: 1 },
  filefish: { name: '쥐치', depth: [.54, .64], dorsals: 2 },
  tuskfish: { name: '호박돔', depth: [.42, .50], dorsals: 1 },
};

// Posed corners in the fish's own space: nose +Z, up +Y.
function boxes(fish) {
  fish.updateMatrixWorld(true);
  const all = new T.Box3(), body = new T.Box3(), eye = new T.Box3(), v = new T.Vector3();
  let triangles = 0;
  fish.traverse(o => {
    if (o.isSkinnedMesh) o.skeleton.update();
    if (!o.isMesh || !o.visible) return;
    const p = o.geometry.attributes.position;
    triangles += (o.geometry.index?.count ?? p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld);
      assert.ok(Number.isFinite(v.x + v.y + v.z));
      all.expandByPoint(v);
      if (o.userData.breamBody) body.expandByPoint(v);
      if (o.userData.sourceMaterial === 'Eyes' && v.x > 0) eye.expandByPoint(v);
    }
  });
  return { all, body, eye, triangles };
}
function using(kind, run, options = {}) {
  const fish = createSeasonalFish(asset, { kind, ...options });
  try { run(fish); } finally { fish.userData.dispose(); }
}
// Runs of dorsal roots that carry a fin, read from the membrane itself.
function dorsalFins(fish) {
  let count = 0, open = false;
  const mesh = fish.getObjectByName('Bream dorsal'), p = mesh.geometry.attributes.position, a = new T.Vector3(), b = new T.Vector3();
  for (let i = 1; i < p.count; i += 2) {
    const tall = a.fromBufferAttribute(p, i - 1).distanceTo(b.fromBufferAttribute(p, i)) > 1e-5;
    if (tall && !open) count++;
    open = tall;
  }
  return count;
}

test('the eight seasonal fish are named and sized, smallest to largest as in life', () => {
  assert.deepEqual(KINDS.map(k => SEASONAL_FORMS[k].name).sort(), Object.values(EXPECT).map(e => e.name).sort());
  const order = ['anchovy', 'filefish', 'scorpionfish', 'rockfish', 'tuskfish', 'spinefoot', 'horseMackerel', 'amberjackGreater'];
  for (let i = 1; i < order.length; i++) assert.ok(SEASONAL_LENGTHS[order[i]] > SEASONAL_LENGTHS[order[i - 1]], order[i]);
  // No fish shorter than 36 cm; one unit is 48.4 cm.
  for (const kind of KINDS) assert.ok(SEASONAL_LENGTHS[kind] * 48.4 >= 36, kind);
});

for (const kind of KINDS) test(`${EXPECT[kind].name}: length, body height, eye, fins and triangles meet the standard`, () => {
  using(kind, fish => {
    const { all, body, eye, triangles } = boxes(fish), size = all.getSize(new T.Vector3()), length = size.z;
    assert.ok(Math.abs(length / SEASONAL_LENGTHS[kind] - 1) < .03, `length ${length}`);
    const depth = body.getSize(new T.Vector3()).y / length, [low, high] = EXPECT[kind].depth;
    assert.ok(depth >= low && depth <= high, `body height ${depth.toFixed(3)}`);
    const white = eye.getSize(new T.Vector3()).y;
    assert.ok(white / length >= .13 && white / length <= .23, `eye ${(white / length).toFixed(3)}`);
    // At least 6 px (7.2 cm) tall on a 390 px phone.
    assert.ok(white * 48.4 >= 7.2, `eye ${white * 48.4} cm`);
    assert.ok(triangles >= 1100 && triangles <= 1600, `triangles ${triangles}`);
    assert.equal(dorsalFins(fish), EXPECT[kind].dorsals);
    assert.equal(fish.userData.inspect().kind, kind);
  });
});

test('the filefish has no pelvic fins and the others keep both', () => {
  for (const kind of KINDS) using(kind, fish => {
    const seen = [-1, 1].map(side => fish.getObjectByName('Bream pelvic ' + side).visible);
    assert.deepEqual(seen, kind === 'filefish' ? [false, false] : [true, true]);
  });
});

test('they swim with the snapper’s own clip: the tail swings and the nose stays', () => {
  for (const kind of KINDS) using(kind, fish => {
    const tail = fish.getObjectByName('RedSnapper_1'), v = new T.Vector3(), at = [];
    let far = 0, index = 0;
    const p = tail.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > far) { far = p.getY(i); index = i; }
    for (const time of [0, .8, 1.6, 2.4]) {
      fish.userData.setTime(time); fish.updateMatrixWorld(true); tail.skeleton.update();
      at.push(tail.getVertexPosition(index, v).applyMatrix4(tail.matrixWorld).x);
    }
    const swing = Math.max(...at) - Math.min(...at);
    assert.ok(swing > .04 * SEASONAL_LENGTHS[kind], `${kind} swing ${swing}`);
    assert.ok(swing < .6 * SEASONAL_LENGTHS[kind]);
    assert.equal(fish.userData.inspect().clip.endsWith('Swimming_Normal'), true);
  });
});

test('a requested length is the fish’s own length', () => {
  using('anchovy', fish => assert.ok(Math.abs(boxes(fish).all.getSize(new T.Vector3()).z - .9) < .03), { length: .9 });
});

test('a baked school keeps the paint of a seasonal fish and leaves the coastal fish as they were', () => {
  const root = createSeasonalFish(asset, { kind: 'anchovy', length: .88 });
  const school = createCoastalSchool(asset, { kind: 'anchovy', count: 12, root });
  assert.equal(school.report.batches, 4);
  assert.equal(school.report.triangles, 12 * boxes(root).triangles);
  for (const mesh of school.meshes) assert.ok(mesh.geometry.attributes.seasonUV, mesh.name);
  const body = school.meshes.find(mesh => mesh.name.endsWith('body')).geometry.attributes.seasonUV;
  let high = 0; for (let i = 0; i < body.count; i++) high = Math.max(high, body.getY(i));
  assert.ok(high > .8);
  school.dispose();
  const coastal = createCoastalSchool(asset, { kind: 'blue', count: 3 });
  for (const mesh of coastal.meshes) assert.equal(mesh.geometry.attributes.seasonUV, undefined);
  assert.equal(coastal.report.kind, 'blue');
  coastal.dispose();
  const yellowtail = createCoastalFish(asset, { kind: 'amberjack', length: 1 });
  assert.equal(yellowtail.userData.inspect().form.name, '방어');
  yellowtail.userData.dispose();
});

test('the school\'s lighter anchovy keeps its outline and round eyes on under half the triangles', () => {
  const full = createSeasonalFish(asset, { kind: 'anchovy' }), light = createSeasonalFish(asset, { kind: 'anchovy', light: true });
  const a = boxes(full), b = boxes(light), v = new T.Vector3(), w = new T.Vector3();
  assert.equal(a.triangles, 1436);
  assert.ok(b.triangles <= a.triangles / 2, `triangles ${b.triangles}`);
  assert.equal(light.userData.inspect().triangles, b.triangles);
  // Length, height and width, fins and eyes included, stay within 2% of the full fish's length.
  const size = a.all.getSize(v), slim = b.all.getSize(w);
  for (const axis of ['x', 'y', 'z']) assert.ok(Math.abs(size[axis] - slim[axis]) < .02 * size.z, `${axis} ${size[axis]} ${slim[axis]}`);
  const white = a.eye.getSize(v).y, kept = b.eye.getSize(w).y;
  assert.ok(Math.abs(white - kept) < .03 * white, `eye ${white} ${kept}`);
  // Each eye keeps enough faces to stay a smooth ball, and no triangle is a sliver of nothing.
  const eyes = light.getObjectByName('RedSnapper_2').geometry;
  assert.ok(eyes.index.count / 3 >= 200, `eye triangles ${eyes.index.count / 3}`);
  light.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const p = o.geometry.attributes.position, index = o.geometry.index, c = new T.Vector3();
    for (let i = 0; i < index.count; i += 3) {
      v.fromBufferAttribute(p, index.getX(i)); w.fromBufferAttribute(p, index.getX(i + 1)); c.fromBufferAttribute(p, index.getX(i + 2));
      assert.ok(w.sub(v).cross(c.sub(v)).length() > 1e-12, o.name);
    }
  });
  // It still swims: the tail tip swings as far as the full fish's.
  const swing = fish => { const tail = fish.getObjectByName('RedSnapper_1'), p = tail.geometry.attributes.position, used = new Set(tail.geometry.index.array), at = [];
    let far = -1, index = 0; for (const i of used) if (p.getY(i) > far) { far = p.getY(i); index = i; }
    for (const time of [0, .8, 1.6, 2.4]) { fish.userData.setTime(time); fish.updateMatrixWorld(true); tail.skeleton.update(); at.push(tail.getVertexPosition(index, v).applyMatrix4(tail.matrixWorld).x); }
    return Math.max(...at) - Math.min(...at); };
  assert.ok(Math.abs(swing(full) - swing(light)) < .1 * swing(full));
  full.userData.dispose(); light.userData.dispose();
});

test('a seasonal school is light for the anchovy and unchanged for the horse mackerel', () => {
  const anchovy = createSeasonalSchool(asset, { kind: 'anchovy', count: 40, length: SEASONAL_LENGTHS.anchovy * .75 });
  assert.equal(anchovy.report.batches, 4);
  assert.ok(anchovy.report.triangles < 57440 / 2, `triangles ${anchovy.report.triangles}`);
  for (const mesh of anchovy.meshes) assert.ok(mesh.geometry.attributes.seasonUV, mesh.name);
  anchovy.dispose();
  const mackerel = createSeasonalSchool(asset, { kind: 'horseMackerel', count: 18 });
  assert.equal(mackerel.report.triangles, 18 * 1436);
  mackerel.dispose();
  const asked = createSeasonalSchool(asset, { kind: 'horseMackerel', count: 18, light: true });
  assert.ok(asked.report.triangles < 18 * 1436 / 2);
  asked.dispose();
});

test('the game loads seasonal models for the summer resident, passing shoals and winter play', () => {
  const dive = here('../site/studies/captain-dive/');
  // The check room shows the shoal by itself; no page of the game loads that file (check-life.test.mjs).
  for (const name of readdirSync(dive)) if (/\.(mjs|js|html)$/.test(name) && !['reef-world.mjs', 'reef-fish.mjs', 'check-life.mjs'].includes(name)) {
    assert.ok(!readFileSync(new URL(name, dive), 'utf8').includes('seasonal-fish-models'), name);
  }
  const residents = readFileSync(new URL('reef-fish.mjs', dive), 'utf8');
  assert.match(residents, /ids\.includes\(GREATER_AMBERJACK_ID\) \|\| ids\.includes\(HORSE_MACKEREL_ID\)\) \? import\([^)]*seasonal-fish-models/);
  assert.match(residents, /kind: "amberjackGreater"/);
  // The scene also loads the module for passing shoals and for winter play.
  const world = readFileSync(new URL('reef-world.mjs', dive), 'utf8');
  assert.equal(world.split('seasonal-fish-models').length, 2);
  assert.match(world, /const winter = SEASON\.id === "winter";\s*const passers = \(SEASON\.fish\.passing\.length \|\| winter\) \? await Promise\.all\(\[[^\]]*import\("\.\.\/faceted-habitat\/seasonal-fish-models\.mjs\?v=kid79"\)/);
});
