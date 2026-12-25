import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { GLTFLoader } from '../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js';
import { createLionfish, LIONFISH_LENGTH, LIONFISH_SOURCE } from '../site/studies/faceted-habitat/lionfish-model.mjs';

const here = path => new URL(path, import.meta.url);
const glb = readFileSync(here('../site/studies/faceted-habitat/assets/Lionfish-source.glb'));
const asset = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), '');

const BODY = ['body-dark-bands', 'body-light-bands'];
const NAMES = [...BODY, 'tail-and-soft-fins', 'eyes', 'dorsal-spines-and-mouth', 'pectoral-fans'];
const SPREADS = [0, .25, .5, .75, 1];
const part = (fish, name) => fish.getObjectByName(name);
const parts = fish => NAMES.map(name => part(fish, name));

function usingFish(run, length) {
  const fish = createLionfish(asset, length ? { length } : undefined);
  try {
    run(fish);
  } finally {
    fish.userData.dispose();
  }
}

// Posed corners of some parts, in the fish's own space: nose +Z, up +Y.
function points(fish, names) {
  const list = [];
  fish.userData.eachPoint(point => list.push(point.clone()), names);
  return list;
}
function box(fish, names) {
  const b = new T.Box3();
  fish.userData.eachPoint(point => b.expandByPoint(point), names);
  return b;
}
// Middle of the corners that sit ahead of or behind a station when the fish is straight.
function follower(fish, names, keep) {
  fish.userData.setPose(0, .5, 0, 0);
  const chosen = new Set();
  let n = 0;
  fish.userData.eachPoint(point => { if (keep(point)) chosen.add(n); n++; }, names);
  assert.ok(chosen.size > 3);
  return () => {
    const mid = new T.Vector3();
    let i = 0;
    fish.userData.eachPoint(point => { if (chosen.has(i)) mid.addScaledVector(point, 1 / chosen.size); i++; }, names);
    return mid;
  };
}

test('the source model is the unchanged CC0 file the attribution names', () => {
  const hash = createHash('sha256').update(glb).digest('hex');
  assert.equal(hash, 'a5f3a720efcec68d34afd1677b6e30a7d7577aeb020ace127f561ad3527ab2e2');
  const notes = readFileSync(here('../site/studies/faceted-habitat/jeju-sea-attribution.md'), 'utf8');
  assert.ok(notes.includes(hash) && notes.includes('https://poly.pizza/m/czsz9Baw86') && /Lionfish[^\n]*CC0/.test(notes));
  assert.match(LIONFISH_SOURCE, /Quaternius Lionfish.*CC0/);
});

test('lionfish length is one value: snout at +Z, tail tip at -Z, on every supported scale', () => {
  assert.ok(Math.abs(LIONFISH_LENGTH * 48.4 - 65) < .01);
  for (const length of [.5, LIONFISH_LENGTH, 2.4]) {
    usingFish(fish => {
      // The tail swings as it swims, so its tip is at the full length only when it passes the middle.
      let front = 0, tail = 0;
      for (let i = 0; i < 16; i++) {
        fish.userData.setPose(i * fish.userData.cycleDuration / 16, 0, 0, 1);
        const b = box(fish);
        front = Math.max(front, b.max.z);
        tail = Math.max(tail, -b.min.z);
        assert.ok(b.max.z > .48 * length && -b.min.z > .40 * length, `${b.max.z / length} ${-b.min.z / length}`);
      }
      assert.ok(Math.abs(front - length / 2) < .012 * length);
      assert.ok(Math.abs(tail - length / 2) < .012 * length);
      const eyes = box(fish, ['eyes']);
      assert.ok(eyes.min.z > .2 * length);
      assert.equal(fish.userData.inspect().length, length);
    }, length);
  }
  assert.throws(() => createLionfish(asset, { length: 0 }), RangeError);
  assert.throws(() => createLionfish(asset, { length: Infinity }), RangeError);
  assert.throws(() => createLionfish({ length: 1 }), TypeError);
});

test('lionfish keeps the source body, rig and swim and drops the sticks, rods and small fins', () => {
  usingFish(fish => {
    const data = fish.userData.inspect();
    assert.deepEqual(parts(fish).map(mesh => mesh?.name), NAMES);
    assert.equal(data.clip, 'Fish_Armature|Swimming_Normal');
    // Every part, ours included, hangs on the source's six bones.
    const bones = part(fish, 'body-dark-bands').skeleton.bones;
    assert.deepEqual(bones.map(bone => bone.name), ['Main1', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6']);
    for (const mesh of parts(fish)) {
      assert.ok(mesh.isSkinnedMesh);
      mesh.skeleton.bones.forEach((bone, i) => assert.equal(bone, bones[i]));
    }
    // 1,938 source triangles; what was removed plus what is left of the four source parts adds up.
    const kept = NAMES.slice(0, 4).reduce((n, name) => n + part(fish, name).geometry.index.count / 3, 0);
    assert.equal(kept + data.sourceTrianglesRemoved, 1938);
    assert.ok(data.sourceTrianglesRemoved > 500 && data.sourceTrianglesRemoved < 700);
    // Straight and folded, nothing of the source stands above the back any more: the sticks reached .62.
    fish.userData.setPose(0, 0, 0, 0);
    assert.ok(box(fish, BODY).max.y < .25 * data.length);
    // Nor ahead of the snout, where the rods over the eyes ended.
    assert.ok(box(fish, BODY).max.z <= box(fish).max.z + 1e-9);
    assert.ok(box(fish, BODY).max.x < .26 * data.length);
  });
});

test('lionfish has the fins and marks of the species within the design numbers', () => {
  usingFish(fish => {
    const data = fish.userData.inspect();
    assert.equal(data.fins.dorsalSpines, 11);
    assert.equal(data.fins.pectoralCount, 2);
    assert.equal(data.fins.pectoralRays, 7);
    assert.equal(data.fins.caudalCount, 1);
    // At most seven dark bands, none thinner than 2.4 cm on a 65 cm fish.
    assert.ok(data.darkBands >= 5 && data.darkBands <= 7);
    assert.ok(data.narrowestBand * 65 >= 2.4);
    assert.ok(data.eyeWhiteHeight >= .13 && data.eyeWhiteHeight <= .23);
    assert.ok(data.eyeWhiteHeight * 65 >= 7.5);
    assert.ok(data.triangles <= 2100 && data.calls <= 7);
  });
});

test('lionfish eyes are the breams\' eye: smooth round white balls that stand out past the head', () => {
  usingFish(fish => {
    const eyes = part(fish, 'eyes'), material = eyes.material;
    // The very material the breams get, not a look-alike.
    assert.equal(material.name, 'Chromis expressive eyes');
    assert.equal(material.customProgramCacheKey(), 'snapper-eye-v1');
    assert.equal(material.flatShading, false);
    assert.equal(material.roughness, .28);
    const p = eyes.geometry.attributes.position;
    for (const side of [-1, 1]) {
      const own = [];
      for (let i = 0; i < p.count; i++) if (p.getX(i) * side > 0) own.push(new T.Vector3().fromBufferAttribute(p, i));
      assert.equal(own.length, p.count / 2);
      // Round: every corner sits on one ball. The middle is found from four spread corners.
      const b = new T.Box3().setFromPoints(own), size = b.getSize(new T.Vector3());
      const centre = new T.Sphere().setFromPoints(own).center;
      const radii = own.map(point => point.distanceTo(centre));
      // A half ball: its box is about two radii across and one deep, never a flat disc or a faceted gem.
      assert.ok(Math.max(size.y, size.z) / Math.min(size.y, size.z) < 1.25);
      assert.ok(Math.max(...radii) / Math.min(...radii) < 2.3);
      assert.ok(own.length >= 120);
    }
    fish.userData.setPose(0, .5, 0, 1);
    const length = fish.userData.inspect().length;
    for (const side of [-1, 1]) {
      const eye = new T.Box3();
      fish.userData.eachPoint(point => { if (point.x * side > 0) eye.expandByPoint(point); }, ['eyes']);
      const outer = side > 0 ? eye.max.x : -eye.min.x;
      // The head beside the eye, at the eye's own height and station.
      let head = 0, above = 0;
      fish.userData.eachPoint(point => {
        if (point.x * side <= 0 || point.z < eye.min.z || point.z > eye.max.z) return;
        above = Math.max(above, point.x * side);
        if (point.y > eye.min.y && point.y < eye.max.y) head = Math.max(head, point.x * side);
      }, ['body-light-bands']);
      assert.ok(outer > head + .02 * length);
      // Seen from straight above, part of the ball is outside the head's outline.
      assert.ok(outer > above + .01 * length);
    }
  });
});

// A point is outside the body when no body face lies further out on its own side.
function bodyFaces(fish) {
  const corners = points(fish, BODY), faces = [];
  for (let i = 0; i < corners.length; i += 3) faces.push([corners[i], corners[i + 1], corners[i + 2]]);
  return faces;
}
function faceBeyond(faces, point, side, margin) {
  for (const [a, b, c] of faces) {
    const d = (b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((point.y - a.y) * (c.z - a.z) - (c.y - a.y) * (point.z - a.z)) / d;
    const v = ((b.y - a.y) * (point.z - a.z) - (point.y - a.y) * (b.z - a.z)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const x = a.x + u * (b.x - a.x) + v * (c.x - a.x);
    if ((x - point.x) * side > margin) return true;
  }
  return false;
}

test('lionfish fans never enter the body or cross the middle, hovering, cruising or turning', () => {
  usingFish(fish => {
    const { fanPoints, fanLevels, rays } = fish.userData.validation;
    const perSide = fanPoints.length, length = fish.userData.inspect().length;
    // One corner for each point of the fan past its root level.
    const watch = [];
    for (let s = 0; s < 2; s++) {
      const seen = new Set();
      fanPoints.forEach((id, k) => {
        const level = id < rays * fanLevels * 2 ? (id >> 1) % fanLevels : 3;
        if (level === 0 || seen.has(id)) return;
        seen.add(id);
        watch.push([s * perSide + k, s ? 1 : -1]);
      });
    }
    assert.equal(watch.length, 2 * (rays * (fanLevels - 1) * 2 + rays - 1));
    const { cycleDuration } = fish.userData;
    for (const spread of [0, .5, 1]) {
      for (const turn of [-1, 0, 1]) {
        for (const swim of [0, 1]) {
          for (let i = 0; i < 4; i++) {
            fish.userData.setPose(i * cycleDuration / 4 + .1, spread, turn, swim);
            const faces = bodyFaces(fish), fan = points(fish, ['pectoral-fans']);
            for (const [corner, side] of watch) {
              const point = fan[corner];
              assert.ok(Number.isFinite(point.x + point.y + point.z));
              assert.ok(!faceBeyond(faces, point, side, .002 * length), `fan in body: spread ${spread} turn ${turn} swim ${swim} at ${i}`);
            }
          }
        }
      }
    }
    // Straight, each fan keeps to its own side.
    for (const spread of SPREADS) {
      fish.userData.setPose(0, spread, 0, 0);
      const fan = points(fish, ['pectoral-fans']);
      for (const [corner, side] of watch) assert.ok(fan[corner].x * side > .05 * length);
    }
  });
});

test('lionfish dorsal spines stand in a row on the back, tips up, and never cross', () => {
  usingFish(fish => {
    const { spineFaces, spineCorners } = fish.userData.validation;
    const per = spineFaces.length, count = spineCorners / per, length = fish.userData.inspect().length;
    assert.equal(count, 11);
    const { cycleDuration } = fish.userData;
    for (const spread of SPREADS) {
      for (const turn of [-1, 0, 1]) {
        for (const swim of [0, 1]) {
          for (let i = 0; i < 4; i++) {
            fish.userData.setPose(i * cycleDuration / 4 + .1, spread, turn, swim);
            const all = points(fish, ['dorsal-spines-and-mouth']);
            // The sixteen points of each spine: four levels of front, side, web edge, other side.
            const spines = Array.from({ length: count }, (_, n) => {
              const list = [];
              for (let k = 0; k < per; k++) list[spineFaces[k]] = all[n * per + k];
              return list;
            });
            const top = box(fish, BODY).max.y;
            spines.forEach((spine, n) => {
              const root = spine[0], tip = spine[12];
              assert.ok(tip.y > root.y + .03 * length, 'tip above its root');
              assert.ok(Math.abs(tip.x - root.x) < .09 * length, 'blade near the middle line');
              // An open blade clears the back; a folded one lies along it.
              if (spread === 1) assert.ok(tip.y > top - .02 * length);
              if (!n) return;
              const before = spines[n - 1];
              // Each blade starts and ends behind the one before it.
              assert.ok(root.z < before[0].z && tip.z < before[12].z + 1e-9, 'row keeps its order');
            });
          }
        }
      }
    }
  });
});

test('lionfish dorsal spines stay clear of the soft dorsal fin behind them', () => {
  usingFish(fish => {
    const { spineFaces, spineCorners } = fish.userData.validation;
    // Both lie on the fish's middle plane, so look at them from the side, in the source's own space:
    // +Y toward the tail, +Z up. The soft dorsal fin is the part of the fin mesh marked 1.
    const fins = part(fish, 'tail-and-soft-fins').geometry, f = fins.attributes.position, kind = fins.attributes.finPart;
    const faces = [];
    for (let i = 0; i < fins.index.count; i += 3) {
      const ids = [0, 1, 2].map(k => fins.index.getX(i + k));
      if (ids.every(id => kind.getX(id) === 1)) faces.push(ids.map(id => [f.getY(id), f.getZ(id)]));
    }
    assert.ok(faces.length >= 30);
    const inside = ([a, b, c], y, z) => {
      const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      const u = ((y - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d;
      const v = ((b[0] - a[0]) * (z - a[1]) - (y - a[0]) * (b[1] - a[1])) / d;
      return u > .02 && v > .02 && u + v < .98;
    };
    const p = part(fish, 'dorsal-spines-and-mouth').geometry.attributes.position;
    for (const spread of SPREADS) {
      for (let i = 0; i < 8; i++) {
        fish.userData.setPose(i * fish.userData.cycleDuration / 8, spread, 0, i % 2);
        for (let k = 0; k < spineCorners; k++) {
          // The root level sits inside the back; every corner above it must miss the fin.
          if (spineFaces[k % spineFaces.length] < 4) continue;
          assert.ok(!faces.some(face => inside(face, p.getY(k), p.getZ(k))), `spine over the soft fin at spread ${spread}`);
        }
      }
    }
  });
});

test('lionfish spread is one value from folded to open', () => {
  usingFish(fish => {
    const widths = [], heights = [], length = fish.userData.inspect().length;
    for (const spread of SPREADS) {
      fish.userData.setPose(0, spread, 0, 1);
      const b = box(fish);
      widths.push((b.max.x - b.min.x) / length);
      heights.push(b.max.y / length);
      assert.equal(fish.userData.inspect().spread, spread);
    }
    for (let i = 1; i < SPREADS.length; i++) {
      assert.ok(widths[i] > widths[i - 1]);
      assert.ok(heights[i] >= heights[i - 1]);
    }
    assert.ok(heights.at(-1) > heights[0] + .05);
    // Open fans are the part made large: wider than the fish is long.
    assert.ok(widths.at(-1) > 1 && widths.at(-1) > 1.5 * widths[0]);
    fish.userData.setSpread(7);
    assert.equal(fish.userData.inspect().spread, 1);
    fish.userData.setSpread(-3);
    assert.equal(fish.userData.inspect().spread, 0);
    assert.throws(() => fish.userData.setSpread(NaN), RangeError);
  });
});

test('lionfish bends toward the turn, the two turns mirror each other, and it rests straight', () => {
  usingFish(fish => {
    const length = fish.userData.inspect().length;
    const head = follower(fish, ['body-light-bands'], point => point.z > .44 * length);
    const tail = follower(fish, ['tail-and-soft-fins'], point => point.z < -.42 * length);
    const mean = (turn, swim) => {
      const sum = [0, 0];
      for (let i = 0; i < 16; i++) {
        fish.userData.setPose(i * fish.userData.cycleDuration / 16, .5, turn, swim);
        sum[0] += head().x / 16 / length;
        sum[1] += tail().x / 16 / length;
      }
      return sum;
    };
    for (const swim of [0, 1]) {
      const [headLeft, tailLeft] = mean(1, swim), [headRight, tailRight] = mean(-1, swim);
      const [headStraight, tailStraight] = mean(0, swim);
      // Hovering or cruising with no turn, the tail swings about the middle line and the head stays on it.
      assert.ok(Math.abs(tailStraight) < .008 && Math.abs(headStraight) < .004);
      assert.ok(headLeft > headStraight + .02 && tailLeft > tailStraight + .06);
      assert.ok(headRight < headStraight - .02 && tailRight < tailStraight - .06);
      assert.ok(Math.abs(headLeft + headRight) < .01 && Math.abs(tailLeft + tailRight) < .03);
    }
    fish.userData.setTurn(5);
    assert.equal(fish.userData.inspect().turn, 1);
    assert.throws(() => fish.userData.setTurn(NaN), RangeError);
    assert.throws(() => fish.userData.setTime(Infinity), RangeError);
    assert.throws(() => fish.userData.update(NaN), RangeError);
  });
});

test('lionfish cruise beats the tail harder than the hover and keeps the body level', () => {
  usingFish(fish => {
    const length = fish.userData.inspect().length;
    const tail = follower(fish, ['tail-and-soft-fins'], point => point.z < -.42 * length);
    const sweep = swim => {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < 32; i++) {
        fish.userData.setPose(i * fish.userData.cycleDuration / 32, .5, 0, swim);
        const x = tail().x;
        assert.ok(Number.isFinite(x));
        low = Math.min(low, x);
        high = Math.max(high, x);
      }
      return (high - low) / length;
    };
    const hover = sweep(0), cruise = sweep(1);
    assert.ok(hover > .02 && cruise > 3 * hover);
    fish.userData.setPose(0, .5, 0, 1);
    assert.equal(fish.children[0].rotation.x, 0);
    fish.userData.setPose(0, .5, 0, 0);
    assert.ok(fish.children[0].rotation.x > 0);
  });
});

test('lionfish pose is a pure function of its inputs and reuses its buffers', () => {
  usingFish(fish => {
    const { setPose, setTime, update, cycleDuration } = fish.userData;
    const pose = () => [fish.children[0].position.y, fish.children[0].rotation.x, ...points(fish).flatMap(point => point.toArray())];
    const list = parts(fish);
    const buffers = list.map(mesh => mesh.geometry.attributes.position.array);
    const geometries = list.map(mesh => mesh.geometry);
    setPose(.285, .8, -1, .6);
    const first = pose();
    update(cycleDuration);
    assert.ok(pose().every((v, i) => Math.abs(v - first[i]) < 1e-5));
    setTime(7.3);
    setPose(1.9, .2, 1, 0);
    setPose(.285, .8, -1, .6);
    assert.deepEqual(pose(), first);
    for (let i = 0; i < 40; i++) update(1 / 60);
    list.forEach((mesh, i) => {
      assert.equal(mesh.geometry, geometries[i]);
      assert.equal(mesh.geometry.attributes.position.array, buffers[i]);
    });
  });
  // Two fish from one loaded file do not share a pose.
  const a = createLionfish(asset), b = createLionfish(asset);
  a.userData.setPose(.4, 1, 1, 1);
  b.userData.setPose(1.7, 0, -1, 0);
  const wide = box(a, ['pectoral-fans']), narrow = box(b, ['pectoral-fans']);
  assert.ok(wide.max.x - wide.min.x > 1.5 * (narrow.max.x - narrow.min.x));
  a.userData.dispose();
  b.userData.dispose();
  const source = readFileSync(here('../site/studies/faceted-habitat/lionfish-model.mjs'), 'utf8');
  assert.doesNotMatch(source, /Math\.random|Date\.now|new Date|performance\.now/);
});

test('lionfish triangle and draw-call budgets, cleanup and repeated dispose', () => {
  usingFish(fish => {
    const parent = new T.Group();
    parent.add(fish);
    const list = parts(fish);
    const triangles = list.reduce((sum, mesh) =>
      sum + (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3, 0);
    const info = fish.userData.inspect();
    assert.equal(triangles, info.triangles);
    assert.equal(list.length, info.calls);
    assert.ok(triangles >= 1100 && triangles <= 2100 && info.calls <= 7);
    const resources = [...list.map(mesh => mesh.geometry), ...new Set(list.map(mesh => mesh.material))];
    let disposed = 0;
    resources.forEach(resource => resource.addEventListener('dispose', () => disposed++));
    // The loaded file's own geometry and materials are another fish's to use: they stay.
    let shared = 0;
    asset.scene.traverse(node => {
      if (!node.isMesh) return;
      node.geometry.addEventListener('dispose', () => shared++);
      node.material.addEventListener('dispose', () => shared++);
    });
    fish.userData.dispose();
    fish.userData.dispose();
    fish.userData.update(1);
    fish.userData.setPose(1, 1, 1, 1);
    assert.equal(disposed, resources.length);
    assert.equal(shared, 0);
    assert.equal(fish.parent, null);
    assert.equal(fish.children.length, 0);
    assert.equal(fish.userData.inspect().triangles, 0);
    assert.equal(fish.userData.inspect().calls, 0);
  });
});
