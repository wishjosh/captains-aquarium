import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { GLTFLoader } from '../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid49';
import { createGrouper, GROUPER_LENGTH, GROUPER_PALETTE, GROUPER_SOURCE } from '../site/studies/faceted-habitat/grouper-model.mjs?v=kid49';
import { createCoastalFish } from '../site/studies/faceted-habitat/coastal-fish-models.mjs?v=kid49';
import { reefSizes } from '../site/studies/captain-dive/reef-size.mjs?v=kid49';
import { GROUPER_ID } from '../site/studies/captain-dive/reef-grouper.mjs?v=kid49';
import { layBlow } from '../site/studies/captain-dive/kid-brace.mjs?v=kid49';

const here = path => new URL(path, import.meta.url);
const read = name => {
  const file = readFileSync(here('../site/studies/faceted-habitat/assets/' + name));
  return { file, buffer: file.buffer.slice(file.byteOffset, file.byteOffset + file.length) };
};
const glb = read('CoralGrouper-source.glb');
const asset = await new GLTFLoader().parseAsync(glb.buffer, '');
const snapper = await new GLTFLoader().parseAsync(read('RedSnapper-source.glb').buffer, '');
const NAMES = ['body', 'fins', 'eyes', 'dorsal-fin', 'lower-fins'];
// One game unit in centimetres, and the sea's multiplier for the grouper.
const CM = 48.4, SEA = reefSizes[GROUPER_ID].scale;

function usingFish(run, length) {
  const fish = createGrouper(asset, length ? { length } : undefined);
  try {
    run(fish);
  } finally {
    fish.userData.dispose();
  }
}
const part = (fish, name) => fish.getObjectByName(name);
function points(fish, names) {
  const list = [];
  fish.userData.eachPoint(point => list.push(point.clone()), names);
  return list;
}
// Largest reach of the drawn corners over the swim, at the model root, as reef-size.mjs lists it.
function envelope(fish, steps = 96) {
  const r = { radius: 0, width: 0, below: 0, above: 0, front: 0, tail: 0 };
  for (let i = 0; i < steps; i++) {
    fish.userData.setTime(fish.userData.cycleDuration * i / steps);
    fish.userData.eachPoint(p => {
      r.radius = Math.max(r.radius, p.length());
      r.width = Math.max(r.width, Math.abs(p.x));
      r.below = Math.max(r.below, -p.y);
      r.above = Math.max(r.above, p.y);
      r.front = Math.max(r.front, p.z);
      r.tail = Math.max(r.tail, -p.z);
    });
  }
  return r;
}
// Rest corners of a part, in the source's own axes: X sideways, +Y toward the tail, +Z up.
function restPoints(mesh) {
  const p = mesh.geometry.attributes.position, used = new Set(mesh.geometry.index.array);
  return [...used].map(i => ({ i, v: new T.Vector3().fromBufferAttribute(p, i) }));
}
// Height of the trunk's surface over (x, y) in rest space, seen from above.
function backAt(body, x, y) {
  const p = body.geometry.attributes.position, index = body.geometry.index.array, kind = body.geometry.attributes.bodyPart;
  const ray = new T.Ray(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)), hit = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  let top = -Infinity;
  for (let i = 0; i < index.length; i += 3) {
    if (kind.getX(index[i])) continue;
    a.fromBufferAttribute(p, index[i]); b.fromBufferAttribute(p, index[i + 1]); c.fromBufferAttribute(p, index[i + 2]);
    if (ray.intersectTriangle(a, b, c, false, hit)) top = Math.max(top, hit.z);
  }
  return top;
}
// Middle of the corners ahead of or behind a station, followed through later poses.
function follower(fish, keep) {
  fish.userData.setTime(0);
  const chosen = new Set();
  let n = 0;
  fish.userData.eachPoint(point => { if (keep(point)) chosen.add(n); n++; }, ['body']);
  assert.ok(chosen.size > 3);
  return () => {
    const mid = new T.Vector3();
    let i = 0;
    fish.userData.eachPoint(point => { if (chosen.has(i)) mid.addScaledVector(point, 1 / chosen.size); i++; }, ['body']);
    return mid;
  };
}

test('the source model is the unchanged CC0 file the attribution names', () => {
  const hash = createHash('sha256').update(glb.file).digest('hex');
  assert.equal(hash, 'b569df4b15d5a7444888b57718a653ada9f5c5e00c80f8879ec7669d2adf8c60');
  const notes = readFileSync(here('../site/studies/faceted-habitat/jeju-sea-attribution.md'), 'utf8');
  assert.ok(notes.includes(hash) && notes.includes('https://poly.pizza/m/Q2GNw9TRzF') && /Coral Grouper[^\n]*CC0/.test(notes));
  assert.match(GROUPER_SOURCE, /Quaternius Coral Grouper.*CC0/);
});

test('the length is the one reef-size.mjs lists, scales, and bad arguments are refused', () => {
  assert.equal(+(GROUPER_LENGTH * SEA).toFixed(4), +reefSizes[GROUPER_ID].length.toFixed(4));
  usingFish(fish => {
    assert.equal(fish.name, 'Grouper');
    assert.equal(fish.userData.inspect().length, GROUPER_LENGTH);
    // Straightened, the fish is the stated length; a swimming pose is a little shorter.
    const e = envelope(fish);
    assert.ok(e.front + e.tail <= GROUPER_LENGTH + 1e-6 && e.front + e.tail > GROUPER_LENGTH * .97);
    usingFish(twice => {
      const big = envelope(twice);
      for (const key of Object.keys(e)) assert.ok(Math.abs(big[key] - 2 * e[key]) < 1e-6, key);
    }, GROUPER_LENGTH * 2);
  });
  assert.throws(() => createGrouper(), TypeError);
  assert.throws(() => createGrouper({}), TypeError);
  for (const length of [0, -1, NaN, Infinity]) assert.throws(() => createGrouper(asset, { length }), RangeError);
});

test('the swimming fish stays inside the sizes the game already uses for the grouper', () => {
  const book = reefSizes[GROUPER_ID];
  usingFish(fish => {
    const e = envelope(fish);
    for (const [mine, theirs] of [['radius', 'radius'], ['width', 'width'], ['below', 'below'], ['front', 'front'], ['tail', 'tail']]) {
      assert.ok(e[mine] <= book[theirs] / SEA + 1e-9, `${mine} ${e[mine].toFixed(3)} over ${(book[theirs] / SEA).toFixed(3)}`);
    }
    // And it is not much smaller either: the nose and the tail are where the game expects them.
    assert.ok(e.front > book.front / SEA * .96 && e.tail > book.tail / SEA * .93 && e.radius > book.radius / SEA * .9);
    // In the sea it stands about 45 cm high and 40 cm wide at rest, long and heavy rather than round.
    fish.userData.setTime(0);
    const box = new T.Box3().setFromPoints(points(fish)), size = box.getSize(new T.Vector3()).multiplyScalar(CM * SEA);
    assert.ok(size.y > 41 && size.y < 48, 'height ' + size.y.toFixed(1));
    const body = new T.Box3().setFromPoints(points(fish, ['body'])).getSize(new T.Vector3()).multiplyScalar(CM * SEA);
    assert.ok(body.y < .44 * size.z && body.y > .34 * size.z, 'body height ' + body.y.toFixed(1));
  });
});

test('the source body, rig and swim are kept; the short dorsal sail and the rear pair of fins are replaced', () => {
  usingFish(fish => {
    const info = fish.userData.inspect();
    assert.equal(info.clip, 'Fish_Armature|Swimming_Normal');
    assert.equal(info.rigChanged, false);
    const count = name => part(fish, name).geometry.index.count / 3;
    assert.deepEqual(NAMES.map(count), [826, 184, 480, 28, 22]);
    assert.equal(info.triangles, 1540);
    assert.ok(info.triangles <= 2100);
    assert.equal(info.calls, 5);
    const bones = [];
    fish.traverse(o => { if (o.isBone && /^Main[1-6]$/.test(o.name)) bones.push(o.name); });
    assert.deepEqual(bones.sort(), ['Main1', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6']);
    for (const name of NAMES) {
      const names = part(fish, name).skeleton.bones.map(bone => bone.name);
      assert.deepEqual(names, ['Main1', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6'], name);
      assert.equal(part(fish, name).skeleton.bones[0], part(fish, 'body').skeleton.bones[0]);
    }
    assert.deepEqual(info.fins, { dorsalRoots: 16, pectoralCount: 2, pelvicCount: 2, analCount: 1, caudalCount: 1 });
    // The swim is the file's own slow swim at the breams' pace: every bone is where its track puts it.
    const { clip, spine } = fish.userData.validation;
    assert.equal(clip, asset.animations.find(a => a.name.endsWith('Swimming_Normal')));
    for (const t of [0, .4, 1.3, 2.9, 5.5]) {
      fish.userData.setTime(t);
      let checked = 0;
      for (const track of clip.tracks) {
        const [name, property] = track.name.split('.');
        const bone = spine.find(b => b.name === name);
        if (!bone || property !== 'quaternion') continue;
        const want = track.createInterpolant().evaluate((t * .72) % clip.duration);
        bone.quaternion.toArray().forEach((value, k) => assert.ok(Math.abs(value - want[k]) < 1e-6, `${name} at ${t}`));
        checked++;
      }
      assert.equal(checked, 6);
    }
  });
});

test('the colours are those of the grouper the game has now', () => {
  const now = readFileSync(here('../site/studies/faceted-habitat/coastal-fish-models.mjs'), 'utf8');
  const palette = /grouper:\{palette:\[([^\]]+)\]/.exec(now)[1].replace(/'/g, '').split(',');
  assert.deepEqual(Object.values(GROUPER_PALETTE), palette);
  const fin = /grouper:\{[^}]*fins:\['(#[0-9a-f]+)'/.exec(now)[1];
  usingFish(fish => {
    assert.equal(part(fish, 'body').material.name, 'Grouper body');
    assert.equal(part(fish, 'body').material.flatShading, true);
    assert.equal('#' + part(fish, 'fins').material.color.getHexString(), fin);
    assert.equal(part(fish, 'dorsal-fin').material, part(fish, 'fins').material);
    assert.equal(part(fish, 'lower-fins').material, part(fish, 'fins').material);
  });
});

test('the eyes are the breams\' smooth round eyes, closed behind by a low ring of body', () => {
  usingFish(fish => {
    const eyes = part(fish, 'eyes'), body = part(fish, 'body');
    assert.equal(eyes.material.name, 'Chromis expressive eyes');
    assert.equal(eyes.material.flatShading, false);
    assert.equal(eyes.material.roughness, .28);
    const p = eyes.geometry.attributes.position, index = eyes.geometry.index.array;
    const key = i => p.getX(i).toFixed(6) + ',' + p.getY(i).toFixed(6) + ',' + p.getZ(i).toFixed(6);
    const ring = restPoints(body).filter(({ i }) => body.geometry.attributes.bodyPart.getX(i) === 2).map(({ v }) => v);
    const trunk = restPoints(body).filter(({ i }) => body.geometry.attributes.bodyPart.getX(i) === 0).map(({ v }) => v);
    for (const side of [-1, 1]) {
      const mine = restPoints(eyes).filter(({ v }) => v.x * side > 0).map(({ v }) => v);
      const box = new T.Box3().setFromPoints(mine), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3());
      // A ball: every corner is the same distance from one middle, and the half that shows is round.
      const centre = mid.clone();
      let r = 0;
      for (let n = 0; n < 40; n++) {
        r = mine.reduce((sum, v) => sum + v.distanceTo(centre), 0) / mine.length;
        const pull = new T.Vector3();
        for (const v of mine) pull.addScaledVector(v.clone().sub(centre), (1 - r / v.distanceTo(centre)) / mine.length);
        centre.add(pull);
      }
      for (const v of mine) assert.ok(Math.abs(v.distanceTo(centre) - r) < r * .03);
      assert.ok(Math.max(size.x, size.y, size.z) / Math.min(size.y, size.z) < 1.25);
      // The open edge of the half ball: every point of it meets the ring, so no hollow back shows.
      const edges = new Map();
      for (let i = 0; i < index.length; i += 3) {
        if (p.getX(index[i]) * side < 0) continue;
        for (let k = 0; k < 3; k++) {
          const a = key(index[i + k]), b = key(index[i + (k + 1) % 3]), e = a < b ? a + '|' + b : b + '|' + a;
          edges.set(e, (edges.get(e) || 0) + 1);
        }
      }
      const open = new Set([...edges].filter(([, n]) => n === 1).flatMap(([e]) => e.split('|')));
      assert.ok(open.size >= 12);
      const mineRing = ring.filter(v => v.x * side > 0);
      for (const k of open) {
        const v = new T.Vector3(...k.split(',').map(Number));
        assert.ok(Math.min(...mineRing.map(q => q.distanceTo(v))) < r * .06, 'edge point is not on the ring');
      }
      // The ring is thin: at most a quarter of the ball's radius outside the ball, and its foot is in the head.
      // On the tail side the foot is drawn back along the head, so that from behind the eye sits on a
      // slope and not on a post; it does not rise over the ball as a brow.
      for (const q of mineRing) assert.ok(q.distanceTo(centre) < r * (q.y < centre.y ? 1.42 : 2.3));
      assert.ok(Math.max(...mineRing.map(q => q.y - centre.y)) > r * 1.8, 'the ring has no slope behind the eye');
      assert.ok(Math.max(...mineRing.map(q => q.z - centre.z)) < r * 1.3, 'the ring rises over the eye');
      const foot = mineRing.reduce((a, q) => Math.abs(q.x) < Math.abs(a.x) ? q : a);
      const head = trunk.filter(v => Math.abs(v.y - foot.y) < .004 && Math.abs(v.z - foot.z) < .004 && v.x * side > 0);
      assert.ok(Math.max(...head.map(v => Math.abs(v.x))) > Math.abs(foot.x));
      // The white stands out past the head, so the eye shows from the front and from above.
      const cheek = Math.max(...trunk.filter(v => v.y < -.004).map(v => v.x * side));
      assert.ok(Math.max(box.max.x * side, box.min.x * side) > cheek);
    }
    // Eye height in the sea, beside the breams' big eyes.
    const all = new T.Box3().setFromPoints(restPoints(eyes).filter(({ v }) => v.x > 0).map(({ v }) => v)).getSize(new T.Vector3());
    const whole = new T.Box3().setFromPoints(NAMES.flatMap(name => restPoints(part(fish, name)).map(({ v }) => v))).getSize(new T.Vector3());
    const cm = all.z / whole.y * GROUPER_LENGTH * SEA * CM;
    assert.ok(cm > 11 && cm < 16, 'eye ' + cm.toFixed(1));
  });
});

test('each eye stands out of the head a tenth less than the source eye would', () => {
  usingFish(fish => {
    const [left, right] = fish.userData.inspect().eyeStand;
    assert.ok(Math.abs(left - right) < 1e-4);
    // 6.1% of the length; the source eye at this size stood 6.8% out.
    assert.ok(left > .058 && left < .064, 'stand ' + left);
    // Measured on the model: from the head's side at the eye to the tip of the white.
    const eyes = part(fish, 'eyes'), body = part(fish, 'body');
    const whole = new T.Box3().setFromPoints(NAMES.flatMap(name => restPoints(part(fish, name)).map(({ v }) => v))).getSize(new T.Vector3());
    const tip = Math.max(...restPoints(eyes).map(({ v }) => v.x));
    const trunk = restPoints(body).filter(({ i }) => body.geometry.attributes.bodyPart.getX(i) === 0).map(({ v }) => v);
    const mid = new T.Box3().setFromPoints(restPoints(eyes).filter(({ v }) => v.x > 0).map(({ v }) => v)).getCenter(new T.Vector3());
    const side = Math.max(...trunk.filter(v => Math.abs(v.y - mid.y) < .004 && Math.abs(v.z - mid.z) < .004).map(v => v.x));
    assert.ok(tip > side && (tip - side) / whole.y < .09, 'the eye stands ' + ((tip - side) / whole.y).toFixed(3) + ' beyond the head');
  });
});

test('one anal fin under the soft dorsal fin, and the pelvic pair on the chest under the pectoral fins', () => {
  usingFish(fish => {
    const lower = restPoints(part(fish, 'lower-fins')).map(({ v }) => v), body = part(fish, 'body');
    const anal = lower.filter(v => v.x === 0), right = lower.filter(v => v.x > 0), left = lower.filter(v => v.x < 0);
    assert.equal(anal.length, 12);
    assert.equal(right.length, 8);
    assert.equal(left.length, 8);
    // The pair mirrors.
    for (const v of right) assert.ok(left.some(q => Math.abs(q.x + v.x) < 1e-7 && Math.abs(q.y - v.y) < 1e-7 && Math.abs(q.z - v.z) < 1e-7));
    const span = list => [Math.min(...list.map(v => v.y)), Math.max(...list.map(v => v.y))];
    const dorsal = restPoints(part(fish, 'dorsal-fin')).map(({ v }) => v);
    // Rest axis Y runs from the nose (negative) to the tail. The soft lobe of the dorsal fin is its last third.
    const [d0, d1] = span(dorsal), soft = d0 + (d1 - d0) * .62, [a0, a1] = span(anal);
    assert.ok(a0 > soft - .002 && a1 < d1 + .002, 'anal fin ' + a0 + '..' + a1 + ' against soft dorsal from ' + soft);
    // The pectoral bases are the blocks pressed against the side (bodyPart 1).
    const bases = restPoints(body).filter(({ i }) => body.geometry.attributes.bodyPart.getX(i) === 1).map(({ v }) => v), [b0, b1] = span(bases);
    const roots = right.filter(v => Math.abs(v.x - right[0].x) < 1e-7), [p0, p1] = span(roots);
    assert.equal(roots.length, 5);
    assert.ok(p0 > b0 - .001 && p0 < b1 && p1 < b1 + .004, 'pelvic roots ' + p0 + '..' + p1 + ' against pectoral base ' + b0 + '..' + b1);
    assert.ok(p1 < a0 - .004, 'the pelvic fins stand well in front of the anal fin');
    // All three hang under the belly and no lower than the fins they replace did.
    const trunkLow = Math.min(...restPoints(body).map(({ v }) => v.z));
    for (const v of lower) assert.ok(v.z < 0 && v.z > trunkLow - .0012, 'fin corner at ' + v.z);
    // Roots are in the belly: each root lies above the belly's lowest line and inside the body's width.
    for (const v of roots) assert.ok(Math.abs(v.x) < Math.max(...restPoints(body).map(({ v: q }) => q.x)) * .5);
  });
});

test('the tail ends in a rounded edge, not in two points', () => {
  usingFish(fish => {
    const tail = restPoints(part(fish, 'fins')).map(({ v }) => v).filter(v => v.y > .0222 && Math.abs(v.x) < 1e-4);
    const end = Math.max(...tail.map(v => v.y)), high = Math.max(...tail.map(v => Math.abs(v.z)));
    const last = tail.filter(v => v.y > end - .0004);
    assert.ok(last.every(v => Math.abs(v.z) < .45 * high));
    for (const sign of [-1, 1]) {
      const corner = tail.filter(v => v.z * sign > .9 * high);
      assert.ok(corner.length > 0 && corner.every(v => v.y - .0222 < .8 * (end - .0222)));
    }
  });
});

test('the dorsal fin runs from behind the head to the tail stalk, spines first, and sits on the back', () => {
  usingFish(fish => {
    const fin = part(fish, 'dorsal-fin'), body = part(fish, 'body'), p = fin.geometry.attributes.position;
    const roots = [], tips = [];
    for (let i = 0; i < p.count; i += 2) {
      roots.push(new T.Vector3().fromBufferAttribute(p, i));
      tips.push(new T.Vector3().fromBufferAttribute(p, i + 1));
    }
    const all = NAMES.flatMap(name => restPoints(part(fish, name)).map(({ v }) => v));
    const nose = Math.min(...all.map(v => v.y)), length = Math.max(...all.map(v => v.y)) - nose;
    assert.ok((roots[0].y - nose) / length < .28 && (roots.at(-1).y - nose) / length > .62);
    assert.ok((roots.at(-1).y - roots[0].y) / length > .4);
    const heights = roots.map((root, k) => tips[k].z - root.z);
    // Saw teeth in the front: tips rise and fall by turns at least four times; then one taller soft lobe.
    let teeth = 0;
    for (let k = 1; k < 9; k++) if (heights[k] > heights[k - 1] && heights[k] > heights[k + 1]) teeth++;
    assert.ok(teeth >= 4);
    assert.ok(Math.max(...heights.slice(10)) > Math.max(...heights.slice(0, 10)) * 1.3);
    assert.equal(heights[0] < .0005 && heights.at(-1) < .0005, true);
    // Every root is just under the surface of the back, never above it.
    for (const root of roots) {
      const back = backAt(body, .00005, root.y);
      assert.ok(root.z <= back && root.z > back - .0008, 'root at ' + root.y.toFixed(4));
    }
    // Through the swim the roots stay on the back: each keeps its distance to the nearest body corner.
    const gap = () => {
      const bodyPoints = points(fish, ['body']), mine = points(fish, ['dorsal-fin']);
      const index = fin.geometry.index.array;
      // The first root carries no triangle of its own: its tip stands on it.
      return roots.slice(1).map((_, k) => {
        const at = mine[index.indexOf(2 * (k + 1))];
        return Math.min(...bodyPoints.map(q => q.distanceTo(at)));
      });
    };
    fish.userData.setTime(0);
    const still = gap();
    for (const t of [.5, 1.1, 1.7, 2.3, 2.9]) {
      fish.userData.setTime(t);
      gap().forEach((d, k) => assert.ok(Math.abs(d - still[k]) < .02 * GROUPER_LENGTH, `root ${k} at ${t}`));
    }
  });
});

test('the game\'s own blow poses bend it as they bend the present grouper', () => {
  const book = reefSizes[GROUPER_ID];
  const now = createCoastalFish(snapper, { kind: 'grouper', length: 1.4 });
  usingFish(fish => {
    const read = (node, isNew) => {
      const mid = keep => {
        const sum = new T.Vector3();
        let n = 0;
        node.updateMatrixWorld(true);
        // Each model's own body, nose (0) to the end of the tail stalk (1), in its rest space.
        const span = { min: Infinity, max: -Infinity };
        node.traverse(o => {
          if (!o.isSkinnedMesh || !(isNew ? o.name === 'body' : o.userData.breamBody)) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) { span.min = Math.min(span.min, p.getY(i)); span.max = Math.max(span.max, p.getY(i)); }
        });
        node.traverse(o => {
          o.skeleton?.update();
          if (!o.isSkinnedMesh || !(isNew ? o.name === 'body' : o.userData.breamBody)) return;
          const v = new T.Vector3(), rest = new T.Vector3(), count = o.geometry.attributes.position.count;
          for (let i = 0; i < count; i++) {
            rest.fromBufferAttribute(o.geometry.attributes.position, i);
            if (!keep((rest.y - span.min) / (span.max - span.min))) continue;
            sum.add(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld));
            n++;
          }
        });
        return sum.divideScalar(n);
      };
      // Which way the head points and which way the tail stalk trails, seen from above.
      const nose = mid(at => at < .1), neck = mid(at => at > .28 && at < .38), stalk = mid(at => at > .78 && at < .86), end = mid(at => at > .94);
      return { head: Math.atan2(nose.x - neck.x, nose.z - neck.z), tail: Math.atan2(end.x - stalk.x, stalk.z - end.z), nose, end };
    };
    const run = (node, pose) => {
      layBlow(node, new T.Vector3(1, 1, 1), { x: 0, y: 0, z: 0 }, 0, pose, book);
      node.userData.update(0);
      return read(node, node === fish);
    };
    for (const node of [now, fish]) {
      const calm = run(node, {});
      const left = run(node, { lean: .6 }), right = run(node, { lean: -.6 });
      const bowed = run(node, { bow: .6 }), back = run(node, { bow: -.6 });
      const again = run(node, {});
      // The clean swim comes back exactly once the blow is off.
      assert.ok(again.nose.distanceTo(calm.nose) < 1e-9 && again.end.distanceTo(calm.end) < 1e-9);
      node.userData.result = {
        leanHead: left.head - right.head, leanTail: left.tail - right.tail,
        bowHead: bowed.head - back.head, bowTail: bowed.tail - back.tail,
      };
      assert.equal(node.userData.blow.worn, false);
    }
    const a = now.userData.result, b = fish.userData.result;
    // A lean turns the head; a bow turns the head one way and the tail the other. Same sides, like amounts.
    for (const key of ['leanHead', 'bowHead', 'bowTail']) {
      assert.equal(Math.sign(a[key]), Math.sign(b[key]), key);
      assert.ok(Math.abs(a[key]) > .15, key);
      assert.ok(Math.abs(b[key]) > .6 * Math.abs(a[key]) && Math.abs(b[key]) < 1.6 * Math.abs(a[key]), `${key} ${a[key].toFixed(3)} ${b[key].toFixed(3)}`);
    }
    assert.ok(Math.abs(a.leanTail) < .12 && Math.abs(b.leanTail) < .12);
    // Squash, roll and the panting breath are laid on the node itself and need nothing from the model.
    layBlow(fish, new T.Vector3(1, 1, 1), { x: 1, y: 2, z: 3 }, .5, { squash: .5, roll: .2, pant: 1, clock: .2 }, book);
    assert.ok(fish.scale.x > 1 && fish.scale.z < 1 && Math.abs(fish.rotation.z - .2) < 1e-9);
  });
  now.userData.dispose();
});

test('a pose depends on the time alone, the tail beats, and two fish do not share state', () => {
  usingFish(fish => {
    const u = fish.userData;
    assert.ok(Math.abs(u.cycleDuration - 2.2916667 / .72) < 1e-3);
    u.setTime(1.234);
    const a = points(fish);
    u.setTime(7);
    u.setTime(1.234);
    const b = points(fish);
    a.forEach((p, i) => assert.ok(p.distanceTo(b[i]) < 1e-12));
    u.setTime(1);
    u.update(.234);
    points(fish).forEach((p, i) => assert.ok(p.distanceTo(a[i]) < 1e-9));
    // One swim later the body is where it was; the pectoral blades keep their own, faster beat.
    const kept = ['body', 'eyes', 'dorsal-fin'], before = points(fish, kept);
    u.setTime(1.234 + u.cycleDuration);
    points(fish, kept).forEach((p, i) => assert.ok(p.distanceTo(before[i]) < 1e-6));
    assert.throws(() => u.setTime(NaN), RangeError);
    assert.throws(() => u.update(Infinity), RangeError);
    // The tail swings to both sides and further than the head.
    const head = follower(fish, p => p.z > .55), tail = follower(fish, p => p.z < -.6);
    const xs = { head: [], tail: [] };
    for (let i = 0; i < 48; i++) {
      u.setTime(u.cycleDuration * i / 48);
      xs.head.push(head().x);
      xs.tail.push(tail().x);
    }
    const swing = list => Math.max(...list) - Math.min(...list);
    assert.ok(Math.min(...xs.tail) < 0 && Math.max(...xs.tail) > 0);
    assert.ok(swing(xs.tail) > 1.5 * swing(xs.head) && swing(xs.tail) > .08 * GROUPER_LENGTH);
    // The pectoral blades swing a little about their roots.
    const fins = part(fish, 'fins'), p = fins.geometry.attributes.position;
    u.setTime(0);
    const still = Float32Array.from(p.array);
    u.setTime(Math.PI / 7.2);
    let moved = 0;
    for (let i = 0; i < still.length; i++) moved = Math.max(moved, Math.abs(still[i] - p.array[i]));
    assert.ok(moved > .0003 && moved < .0025);
    usingFish(other => {
      other.userData.setTime(2.5);
      u.setTime(1.234);
      points(fish).forEach((q, i) => assert.ok(q.distanceTo(a[i]) < 1e-9));
    });
  });
  const code = readFileSync(here('../site/studies/faceted-habitat/grouper-model.mjs'), 'utf8');
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(code));
});

test('dispose frees the fish\'s own resources and leaves the loaded file usable', () => {
  const fish = createGrouper(asset), freed = [];
  const own = new Set();
  fish.traverse(o => { if (o.isMesh) { own.add(o.geometry); own.add(o.material); } });
  for (const item of own) item.addEventListener('dispose', () => freed.push(item));
  const shared = [];
  asset.scene.traverse(o => { if (o.isMesh) { shared.push(o.geometry, o.material); } });
  let lost = 0;
  for (const item of shared) item.addEventListener('dispose', () => lost++);
  fish.userData.dispose();
  fish.userData.dispose();
  assert.equal(freed.length, own.size);
  assert.equal(lost, 0);
  assert.equal(fish.children.length, 0);
  assert.equal(fish.userData.inspect().triangles, 0);
  fish.userData.update(1);
  usingFish(next => assert.equal(next.userData.inspect().triangles, 1540));
});
