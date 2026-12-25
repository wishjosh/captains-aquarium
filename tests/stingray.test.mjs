
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { createStingray } from '../site/studies/faceted-habitat/stingray-model.mjs';

const EPS = 0.000002;
const meshes = root => root.children[0].children;
const discOf = root => root.getObjectByName('disc').geometry;
const discProfile = root => discOf(root).userData.top;
const pose = root => [
  root.children[0].position.y, root.children[0].rotation.z,
  ...meshes(root).flatMap(mesh => [...mesh.geometry.attributes.position.array]),
];

function usingRay(run, width = 1.4) {
  const ray = createStingray({ width });
  try {
    run(ray);
  } finally {
    ray.userData.dispose();
  }
}

function bounds(mesh) {
  const box = new T.Box3();
  const vertex = new T.Vector3();
  const position = mesh.geometry.attributes.position;
  mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < position.count; i++) {
    box.expandByPoint(vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
  }
  return box;
}

test('stingray actual flat span, disc ratio and forward axis on supported scales', () => {
  for (const width of [.4, 1.4, 2.7]) {
    usingRay(ray => {
      const disc = bounds(ray.getObjectByName('disc'));
      const size = disc.getSize(new T.Vector3());
      assert.ok(Math.abs(size.x - width) < EPS);
      assert.ok(size.x / size.z >= 1.06 && size.x / size.z <= 1.16);
      assert.ok(disc.max.z > 0);
      assert.ok(Math.abs((disc.max.z + disc.min.z) / 2) < EPS);
      assert.ok(bounds(ray.getObjectByName('tail-and-spine')).max.z < 0);
    }, width);
  }
});

test('stingray two eyes protrude above the dorsal disc, with pelvic fins and no dorsal, anal or caudal fins', () => {
  usingRay(ray => {
    const data = ray.userData.inspect();
    assert.deepEqual(data.fins, { pectoralCount: 2, pelvicCount: 2, dorsalCount: 0, analCount: 0, caudalCount: 0 });
    assert.equal(data.eyes, 2);
    assert.equal(data.spiracles, 2);
    assert.equal(data.gillSlitsPerSide, 5);
    const { geometry } = ray.getObjectByName('eyes');
    const pos = geometry.attributes.position;
    const disc = discOf(ray).attributes.position;
    for (const [start, end] of geometry.userData.eyeRanges) {
      const eye = new T.Box3();
      for (let i = start; i < end; i++) eye.expandByPoint(new T.Vector3().fromBufferAttribute(pos, i));
      let localDiscTop = -Infinity;
      for (let i = 0; i < disc.count; i++) {
        const x = disc.getX(i), z = disc.getZ(i);
        if (x >= eye.min.x && x <= eye.max.x && z >= eye.min.z && z <= eye.max.z) {
          localDiscTop = Math.max(localDiscTop, disc.getY(i));
        }
      }
      assert.ok(Number.isFinite(localDiscTop) && eye.max.y > localDiscTop);
    }
    assert.deepEqual(meshes(ray).map(mesh => mesh.name), ['disc', 'tail-and-spine', 'markings', 'eyes']);
  });
});

test('stingray stays within local bounds at all sampled turns, lift stages and phases', () => {
  usingRay(ray => {
    const { width, cycleDuration, bellyY } = ray.userData.inspect();
    for (const turn of [-1, 0, 1]) {
      ray.userData.setTurn(turn);
      for (const lift of [0, .5, 1]) {
        ray.userData.setLift(lift);
        for (let i = 0; i < 16; i++) {
          ray.userData.setTime(i * cycleDuration / 16);
          for (const mesh of meshes(ray)) {
            const { array } = mesh.geometry.attributes.position;
            assert.ok(array.every(Number.isFinite));
            const box = bounds(mesh);
            assert.ok(box.min.x >= -.53 * width && box.max.x <= .53 * width);
            assert.ok(box.min.z >= -1.9 * width && box.max.z <= .46 * width);
            assert.ok(box.min.y >= bellyY - EPS && box.max.y <= .86 * width);
          }
        }
      }
    }
  });
});

test('stingray disc is a closed surface with stable face orientation and separation', () => {
  usingRay(ray => {
    const disc = discOf(ray);
    const { top, bottom } = disc.userData;
    const pos = disc.attributes.position;
    const rest = disc.attributes.restPos;
    const index = disc.index.array;
    const edges = new Map();
    for (let i = 0; i < index.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const ids = [index[i + j], index[i + (j + 1) % 3]];
        const key = [Math.min(...ids), Math.max(...ids)].join(',');
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    assert.ok([...edges.values()].every(count => count === 2));
    const signed = (p, a, b, c) => {
      const x = p.getX(a), z = p.getZ(a);
      return (p.getZ(b) - z) * (p.getX(c) - x) - (p.getX(b) - x) * (p.getZ(c) - z);
    };
    for (const lift of [0, .5, 1]) {
      ray.userData.setLift(lift);
      for (const turn of [-1, 0, 1]) {
        ray.userData.setTurn(turn);
        for (const t of [0, .27, .56, .85, 1.15, 1.42]) {
          ray.userData.setTime(t);
          for (let i = 0; i < index.length; i += 3) {
            const [a, b, c] = index.subarray(i, i + 3);
            assert.ok(signed(pos, a, b, c) * signed(rest, a, b, c) > 0);
          }
          for (let i = 0; i < top.length; i++) {
            for (let j = 0; j < top[i].length; j++) {
              const a = top[i][j], b = bottom[i][j];
              assert.equal(pos.getX(a), pos.getX(b));
              assert.equal(pos.getZ(a), pos.getZ(b));
              if (a !== b) assert.ok(pos.getY(a) > pos.getY(b));
            }
          }
        }
      }
    }
  });
});

test('stingray edges rise early and their wave peaks move from front to back', () => {
  usingRay(ray => {
    const geometry = discOf(ray);
    const { position, restPos } = geometry.attributes;
    const rows = discProfile(ray);
    const mid = rows[8][Math.floor(rows[8].length / 2)];
    const fore = rows[5].at(-1), rear = rows[9].at(-1);
    const delta = id => position.getY(id) - restPos.getY(id);
    ray.userData.setLift(.16);
    ray.userData.setTime(0);
    assert.ok(delta(fore) > .02 && Math.abs(delta(mid)) < EPS);

    ray.userData.setLift(1);
    const peaks = [fore, rear].map(id => {
      let peak = -Infinity, when = -1;
      for (let i = 0; i < 150; i++) {
        ray.userData.setTime(i / 100);
        assert.ok(Math.abs(delta(mid)) < EPS);
        if (delta(id) > peak) {
          peak = delta(id);
          when = i / 100;
        }
      }
      assert.ok(peak > .09);
      return when;
    });
    const lag = (peaks[1] - peaks[0] + 1.5) % 1.5;
    assert.ok(lag > .35 && lag < .65);
  });
});

test('stingray deterministic loop and update preserve pose and buffers', () => {
  usingRay(ray => {
    const { setLift, setTurn, setTime, update, cycleDuration } = ray.userData;
    const buffers = meshes(ray).map(mesh => mesh.geometry.attributes.position.array);
    setLift(.91);
    setTurn(-1);
    setTime(.285);
    const first = pose(ray);
    update(cycleDuration);
    assert.ok(pose(ray).every((v, i) => Math.abs(v - first[i]) < EPS));
    setTime(7.3);
    setTime(.285);
    assert.deepEqual(pose(ray), first);
    meshes(ray).forEach((mesh, i) => assert.equal(mesh.geometry.attributes.position.array, buffers[i]));
  });
});

test('stingray draw-call and triangle budgets, resource cleanup and repeated dispose', () => {
  usingRay(ray => {
    const parent = new T.Group();
    parent.add(ray);
    const list = meshes(ray);
    const triangles = list.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0);
    const info = ray.userData.inspect();
    assert.equal(triangles, info.triangles);
    const calls = list.reduce((sum, mesh) => sum + (Array.isArray(mesh.material) ? mesh.geometry.groups.length : 1), 0);
    assert.equal(calls, info.calls);
    // The two round eyes (sea-eye.mjs) are 240 triangles each, as on the breams.
    assert.ok(triangles <= 2300 && calls <= 7);
    const resources = [...list.map(mesh => mesh.geometry), ...new Set(list.map(mesh => mesh.material))];
    let disposed = 0;
    resources.forEach(resource => resource.addEventListener('dispose', () => disposed++));
    ray.userData.dispose();
    ray.userData.dispose();
    ray.userData.update(1);
    assert.equal(disposed, resources.length);
    assert.equal(ray.parent, null);
    assert.equal(ray.children.length, 0);
    assert.equal(ray.userData.inspect().triangles, 0);
    assert.equal(ray.userData.inspect().calls, 0);
  });
});

