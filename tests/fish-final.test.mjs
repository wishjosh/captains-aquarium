// The third round of the fish review (2026-12-26): what was added to five of the fourteen fish, measured on the models the game builds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GLTFLoader } from '../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid78';
import { createSnapperClay } from '../site/studies/faceted-habitat/snapper-clay-model.mjs?v=kid78';
import { createCoastalFish } from '../site/studies/faceted-habitat/coastal-fish-models.mjs?v=kid78';
import { createGardenResident } from '../site/studies/faceted-habitat/garden-resident.mjs?v=kid78';
import { prepareSpeciesAsset } from '../site/studies/faceted-habitat/runtime/species-fish.js?v=kid78';
import { SPECIES_INFO } from '../site/studies/faceted-habitat/runtime/species.js?v=kid78';
import { reefSizes, puffRadius } from '../site/studies/captain-dive/reef-size.mjs?v=kid78';
import { Ray, Vector3 } from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';

const read = path => { const f = readFileSync(new URL(path, import.meta.url)); return f.buffer.slice(f.byteOffset, f.byteOffset + f.length); };
const snapper = await new GLTFLoader().parseAsync(read('../site/studies/faceted-habitat/assets/RedSnapper-source.glb'), '');
const pufferBytes = read('../site/studies/faceted-habitat/runtime/assets/fish/' + SPECIES_INFO.puffer.model + '.glb');
const puffer = prepareSpeciesAsset(await new GLTFLoader().parseAsync(pufferBytes, ''), pufferBytes, 'puffer');
// Rest corners of one part. The snapper rig lies with its tail toward +Y and its back toward +Z.
function points(root, name) {
  const part = root.getObjectByName(name), p = part.geometry.attributes.position, list = [];
  for (let i = 0; i < p.count; i++) list.push([p.getX(i), p.getY(i), p.getZ(i)]);
  return list;
}
const triangles = part => (part.geometry.index ? part.geometry.index.count : part.geometry.attributes.position.count) / 3;
const span = (list, axis) => [Math.min(...list.map(p => p[axis])), Math.max(...list.map(p => p[axis]))];
const BODY = ['RedSnapper_3', 'RedSnapper_4'], TAIL = 'RedSnapper_1';
// The outline of a coastal fish at rest: body height over whole length, how far the dorsal fin stands
// over the back, and how far the middle of the tail's edge is cut in, as a share of the length.
function outline(kind, length) {
  const fish = createCoastalFish(snapper, { kind, length });
  try {
    const body = BODY.flatMap(name => points(fish, name)), all = [...body, ...points(fish, TAIL)], dorsal = points(fish, 'Bream dorsal');
    const [nose, end] = span(all, 1), [belly, back] = span(body, 2), tail = points(fish, TAIL).filter(p => p[1] > .02);
    const [low, high] = span(tail, 2), middle = Math.max(...tail.filter(p => Math.abs(p[2] - (low + high) / 2) < .002).map(p => p[1]));
    // The dorsal fin's height over its roots, in twenty steps from its first root to its last.
    const roots = fish.userData.inspect().newFins[0].roots, from = roots[0][1], to = roots.at(-1)[1], profile = Array(20).fill(0);
    const rootHeight = y => {
      for (let i = 0; i < roots.length - 1; i++) if (y <= roots[i + 1][1]) {
        const t = Math.max(0, (y - roots[i][1]) / (roots[i + 1][1] - roots[i][1]));
        return roots[i][2] + (roots[i + 1][2] - roots[i][2]) * t;
      }
      return roots.at(-1)[2];
    };
    for (const p of dorsal) {
      const step = Math.min(19, Math.max(0, Math.floor((p[1] - from) / (to - from) * 20)));
      profile[step] = Math.max(profile[step], p[2] - rootHeight(p[1]));
    }
    return { depth: (back - belly) / (end - nose), dorsal: Math.max(...dorsal.map(p => p[2])) - back, notch: (end - middle) / (end - nose), profile };
  } finally {
    fish.userData.dispose();
  }
}

test('the damselfish carries its dorsal fin back to the tail stalk', () => {
  const fish = createSnapperClay(snapper, { length: .96, appearance: 'fins' });
  try {
    const rear = fish.getObjectByName('Chromis dorsal rear'), info = fish.userData.inspect();
    assert.ok(rear?.isSkinnedMesh);
    assert.equal(triangles(rear), 9);
    assert.equal(info.dorsalRearRoots.length, 6);
    assert.ok(info.dorsalRearRoots.every(root => root[0] === 0));
    // It starts under the source sail and ends where the body narrows to the tail.
    const sail = points(fish, TAIL).filter(p => p[2] > .012), stalk = span(points(fish, 'RedSnapper_3'), 1)[1];
    const [from, to] = span(points(fish, 'Chromis dorsal rear'), 1);
    assert.ok(from < span(sail, 1)[1] - .005, 'joins the sail');
    assert.ok(to > .85 * stalk && to < stalk, 'to the tail stalk: ' + to);
    // It grows out of the back: every root lies on the body's top line, the free edge above it.
    assert.ok(span(points(fish, 'Chromis dorsal rear'), 2)[1] > info.dorsalRearRoots[0][2] + .009);
    assert.equal(info.addedTriangles, 33);
    assert.equal(info.rigChanged, false);
  } finally {
    fish.userData.dispose();
  }
});

test('the yellowtail has a short low dorsal fin, a gap, and a long second one', () => {
  const { profile, depth } = outline('amberjack', 1.45);
  const first = Math.max(...profile.slice(0, 9)), second = Math.max(...profile.slice(9));
  assert.ok(first > .0010 && first < .0022, 'first fin ' + first);
  assert.ok(second > .0030 && second > 1.8 * first, 'second fin ' + second);
  // Nothing stands between the two.
  assert.ok(profile.slice(5, 10).filter(height => height < .0003).length >= 3, profile.map(v => v.toFixed(4)).join(' '));
  // The second fin runs low to the tail stalk.
  assert.ok(profile.slice(15).some(height => height > .0012 && height < .0028));
  // Still the slimmest body of the coastal fish: this is what tells it from a greater amberjack.
  assert.ok(depth < .30, 'depth ' + depth);
});

test('the blackfish and the rock bream differ in body depth, dorsal fin and tail without their colours', () => {
  const black = outline('opaleye', 1.133), rock = outline('rockbream', 1.3);
  assert.ok(black.depth < .47 && rock.depth > .57, `depths ${black.depth} ${rock.depth}`);
  assert.ok(black.dorsal < .0036 && rock.dorsal > .0044, `dorsal ${black.dorsal} ${rock.dorsal}`);
  assert.ok(black.notch > rock.notch + .008, `tail ${black.notch} ${rock.notch}`);
  // In the sea the three stay in their order: lionfish, blackfish, rock bream.
  assert.ok(reefSizes[13].length < reefSizes[7].length && reefSizes[7].length < reefSizes[3].length);
});

test('the porcupinefish has one dorsal and one anal fin in front of the tail stalk', () => {
  const fish = createGardenResident(puffer);
  try {
    const fins = fish.root.getObjectByName('Garden puffer dorsal and anal fins'), body = fish.root.getObjectByName('Cube002');
    assert.ok(fins?.isSkinnedMesh);
    // They ride on the body's own bones, so they swell and swim with it.
    assert.equal(fins.skeleton, body.skeleton);
    assert.equal(fins.parent, body.parent);
    assert.deepEqual(fish.inspect().rearFins, { dorsal: 1, anal: 1, triangles: 16 });
    assert.equal(triangles(fins), 16);
    const list = points(fish.root, 'Garden puffer dorsal and anal fins'), bodyPoints = points(fish.root, 'Cube002');
    assert.ok(list.every(p => p[0] === 0), 'on the midline');
    // One above and one below, the same size, behind the middle and short of the tail's end.
    const [low, high] = span(list, 1), [rear, front] = span(list, 2), [tailEnd] = span(bodyPoints, 2);
    assert.ok(high > .9 && Math.abs(high + low) < 1e-6);
    assert.ok(front < -.9 && rear > tailEnd + .25, `${rear} ${front} ${tailEnd}`);
  } finally {
    fish.root.userData.dispose?.();
  }
});

// The puffer as it is drawn: every corner after swelling and swimming, by part. `still`: without its swimming.
function swollen(root, k, beat = 0, still = false) {
  root.userData.setSwell(k);
  if (still) root.userData.setSwim(0);
  root.userData.update(beat);
  root.updateMatrixWorld(true);
  const parts = {};
  root.traverse(o => {
    if (!o.isSkinnedMesh) return;
    o.skeleton.update();
    parts[o.name] = Array.from({ length: o.geometry.attributes.position.count }, (_, i) => o.getVertexPosition(i, new Vector3()).applyMatrix4(o.matrixWorld));
  });
  return parts;
}
// Its skin alone: the largest piece of the back and of the belly, as corners and faces.
function skinOf(root) {
  return ['Cube002', 'Cube002_1'].map(name => {
    const g = root.getObjectByName(name).geometry, index = [...g.index.array], p = g.attributes.position, up = Array.from({ length: p.count }, (_, i) => i), first = new Map();
    const top = i => { while (up[i] !== i) i = up[i]; return i; };
    for (let i = 0; i < p.count; i++) { const at = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(4)).join(); if (first.has(at)) up[top(i)] = top(first.get(at)); else first.set(at, i); }
    for (let i = 0; i < index.length; i += 3) { up[top(index[i])] = top(index[i + 1]); up[top(index[i])] = top(index[i + 2]); }
    const sizes = new Map(), spines = [];
    for (let i = 0; i < p.count; i++) sizes.set(top(i), [...sizes.get(top(i)) ?? [], i]);
    const all = [...sizes.values()].sort((a, b) => b.length - a.length);
    for (const one of all) if (one.length === 57) spines.push(one);
    const skin = new Set(all[0]), faces = [];
    for (let i = 0; i < index.length; i += 3) if (skin.has(index[i])) faces.push(index.slice(i, i + 3));
    return { name, faces, spines, corners: all[0] };
  });
}

test('blown up, only the body of the porcupinefish becomes a ball, and its spines stand out of it', () => {
  const root = createGardenResident(puffer).root;
  try {
    const skin = skinOf(root), calm = swollen(root, 0, 0, true), ball = swollen(root, 1, 0, true);
    const size = list => ['x', 'y', 'z'].map(axis => Math.max(...list.map(p => p[axis])) - Math.min(...list.map(p => p[axis])));
    // In front of the tail stalk, seen from the side: from two thirds as high as long to a ball.
    const body = parts => skin.flatMap(({ name, corners }) => corners.filter(i => root.getObjectByName(name).geometry.attributes.position.getZ(i) > -1.5).map(i => parts[name][i]));
    const [, high0, long0] = size(body(calm)), [wide, high, long] = size(body(ball)), whole = size(Object.values(calm).flat())[2];
    assert.ok(high0 / long0 < .82 && high / long > .95 && high / long < 1.06 && wide / long > .95 && wide / long < 1.06, [high0 / long0, high / long, wide / long].join());
    assert.ok(Math.abs(long / whole - 1) < .08, 'as wide as the calm fish is long: ' + long / whole);
    // Eyes, fins and tail keep their size, and go outward.
    for (const name of ['Cube002_3', 'Cube001', 'Cube001_1']) {
      const side = parts => parts[name].filter((_, i) => root.getObjectByName(name).geometry.attributes.position.getX(i) > 0), a = side(calm), b = side(ball);
      size(a).forEach((n, i) => assert.ok(Math.abs(size(b)[i] / n - 1) < .03, name + ' ' + size(b)[i] / n));
      assert.ok(Math.max(...b.map(p => p.x)) > Math.max(...a.map(p => p.x)) + .02, name);
    }
    const fins = 'Garden puffer dorsal and anal fins', length = list => list[0].distanceTo(list[10]);
    assert.ok(Math.abs(length(ball[fins]) / length(calm[fins]) - 1) < .02);
    // Each spine shows half as much again to twice as much over the skin, and stands straight out of it.
    const ray = new Ray(), hit = new Vector3();
    const shows = (parts, name, ids) => {
      const tip = ids.map(i => parts[name][i]).reduce((a, p) => p.length() > a.length() ? p : a), root = ids.map(i => parts[name][i]).reduce((a, p) => p.length() < a.length() ? p : a);
      ray.origin.set(0, 0, 0).lerp(root, .5);
      ray.direction.copy(tip).sub(ray.origin).normalize();
      for (const { name, faces } of skin) for (const [i, j, l] of faces) if (ray.intersectTriangle(parts[name][i], parts[name][j], parts[name][l], false, hit)) return { out: tip.distanceTo(hit), way: tip.clone().sub(root).normalize(), foot: hit.clone() };
      throw Error('a spine misses the skin');
    };
    const [lowest, highest] = [1, 2].map(axis => Math.min(...body(ball).map(p => p.getComponent(axis)))), centre = new Vector3(0, lowest + high / 2, highest + long / 2), grown = [];
    for (const { name, spines } of skin) for (const ids of spines) {
      const before = shows(calm, name, ids), after = shows(ball, name, ids);
      grown.push(after.out / before.out);
      assert.ok(after.way.dot(after.foot.sub(centre).normalize()) > .97, 'stands straight out');
    }
    assert.equal(grown.length, 32);
    assert.ok(Math.min(...grown) > 1.4 && Math.max(...grown) < 2.2, grown.map(n => n.toFixed(2)).join());
  } finally { root.userData.dispose(); }
});

test('no face of the porcupinefish turns over or tears on its way to a ball, and all of it stays in the bubble', () => {
  const root = createGardenResident(puffer).root, skin = skinOf(root), a = new Vector3(), b = new Vector3(), scale = 1.45 * .94;
  try {
    for (let step = 0; step <= 10; step++) for (const beat of [0, .5, .6, .7]) {
      const k = step / 10, parts = swollen(root, k, beat), inside = new Vector3(0, .04, -.05);
      for (const { name, faces } of skin) {
        const rest = root.getObjectByName(name).geometry.attributes.position;
        for (const [i, j, l] of faces) {
          // The lips and the hollow of the mouth fold inward on the calm fish too.
          if (rest.getZ(i) > 1.1 && Math.abs(rest.getX(i)) < .3) continue;
          const p = parts[name], normal = a.copy(p[j]).sub(p[i]).cross(b.copy(p[l]).sub(p[i]));
          assert.ok(normal.length() > 1e-6, 'a face shrinks to nothing');
          if (rest.getZ(i) > -1.3) assert.ok(normal.normalize().dot(b.copy(p[i]).sub(inside).normalize()) > -.05, `${name} ${i} at ${k}`);
        }
      }
      // Back and belly part nowhere: the corners they shared stay one.
      const at = new Map(), calmAt = (name, i) => { const p = root.getObjectByName(name).geometry.attributes.position; return [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(4)).join(); };
      for (const { name, corners } of skin) for (const i of corners) { const key = calmAt(name, i), p = parts[name][i]; if (at.has(key)) assert.ok(at.get(key).distanceTo(p) < .02, 'a seam opens at ' + k); else at.set(key, p); }
      for (const p of Object.values(parts).flat()) assert.ok(p.length() * scale <= puffRadius(k) + .004, `${k} reaches ${p.length() * scale}`);
    }
  } finally { root.userData.dispose(); }
});

test('the game builds the grouper from the free model and no longer from the snapper rig', () => {
  const source = readFileSync(new URL('../site/studies/captain-dive/reef-fish.mjs', import.meta.url), 'utf8');
  assert.match(source, /if \(id === GROUPER\) node = createGrouper\(grouper\);/);
  assert.doesNotMatch(source, /kind: "grouper"/);
  assert.match(source, /7: \{ kind: "opaleye", length: 1\.133 \}/);
});
