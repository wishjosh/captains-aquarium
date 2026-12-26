// The third round of the fish review (2026-12-26): what was added to five of the fourteen fish, measured on the models the game builds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GLTFLoader } from '../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid49';
import { createSnapperClay } from '../site/studies/faceted-habitat/snapper-clay-model.mjs?v=kid49';
import { createCoastalFish } from '../site/studies/faceted-habitat/coastal-fish-models.mjs?v=kid49';
import { createGardenResident } from '../site/studies/faceted-habitat/garden-resident.mjs?v=kid49';
import { prepareSpeciesAsset } from '../site/studies/faceted-habitat/runtime/species-fish.js?v=kid49';
import { SPECIES_INFO } from '../site/studies/faceted-habitat/runtime/species.js?v=kid49';
import { reefSizes } from '../site/studies/captain-dive/reef-size.mjs?v=kid49';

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

test('the game builds the grouper from the free model and no longer from the snapper rig', () => {
  const source = readFileSync(new URL('../site/studies/captain-dive/reef-fish.mjs', import.meta.url), 'utf8');
  assert.match(source, /if \(id === GROUPER\) node = createGrouper\(grouper\);/);
  assert.doesNotMatch(source, /kind: "grouper"/);
  assert.match(source, /7: \{ kind: "opaleye", length: 1\.133 \}/);
});
