import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { createCatshark } from '../site/studies/faceted-habitat/catshark-model.mjs';

const meshList = (root) => {
  const nodes = [];
  root.traverse((node) => {
    if (node.isMesh) nodes.push(node);
  });
  return nodes;
};

const EPS = 1e-5;

function worldBounds(root) {
  root.updateMatrixWorld(true);
  const box = new T.Box3();
  const v = new T.Vector3();
  for (const mesh of meshList(root)) {
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      box.expandByPoint(v);
    }
  }
  return box;
}

test('fin counts, rear-set dorsals behind pelvic origin, gill slits, and budgets', () => {
  const shark = createCatshark();
  const info = shark.userData.inspect();
  assert.equal(info.length, 1.75);
  assert.equal(info.gillSlitsPerSide, 5);
  assert.equal(info.fins.pectoralCount, 2);
  assert.equal(info.fins.pelvicCount, 2);
  assert.equal(info.fins.dorsalCount, 2);
  assert.equal(info.fins.analCount, 1);
  assert.equal(info.fins.caudalCount, 1);

  // First dorsal origin must be behind pelvic fin origin, and second dorsal behind first.
  assert.ok(info.fins.origins.dorsal1 > info.fins.origins.pelvic);
  assert.ok(info.fins.origins.dorsal2 > info.fins.origins.dorsal1);
  assert.ok(info.fins.origins.dorsal1 >= 0.48);

  // Verify actual geometry sections match anatomical placement (in model rest Z, larger Z = further back).
  const dorsalsAnal = shark.getObjectByName('dorsals-anal');
  const pelvics = shark.getObjectByName('pelvics');
  const dorsalSections = dorsalsAnal.geometry.userData.sections;
  assert.deepEqual(
    dorsalSections.map((s) => s.name),
    ['dorsal-1', 'dorsal-2', 'anal'],
  );
  const pelvicRest = pelvics.geometry.attributes.restPos;
  let pelvicOriginZ = Infinity;
  for (let i = 0; i < pelvicRest.count; i++) {
    pelvicOriginZ = Math.min(pelvicOriginZ, pelvicRest.getZ(i));
  }
  const dorsalRest = dorsalsAnal.geometry.attributes.restPos;
  let dorsal1OriginZ = Infinity;
  for (let i = 0; i < dorsalRest.count; i++) {
    if (dorsalRest.getY(i) > 0) {
      dorsal1OriginZ = Math.min(dorsal1OriginZ, dorsalRest.getZ(i));
    }
  }
  assert.ok(
    dorsal1OriginZ > pelvicOriginZ,
    `Expected dorsal1 origin Z (${dorsal1OriginZ}) > pelvic origin Z (${pelvicOriginZ})`,
  );

  // Triangle and draw call budgets.
  const meshes = meshList(shark);
  const triangles = meshes.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
  assert.equal(triangles, info.triangles);
  assert.equal(meshes.length, info.calls);
  assert.ok(triangles <= 2000, `Expected <= 2000 triangles, got ${triangles}`);
  assert.ok(meshes.length <= 7, `Expected <= 7 draw calls, got ${meshes.length}`);

  shark.userData.dispose();
});

test('actual length, forward +Z orientation, and bellyY match geometry', () => {
  for (const len of [1.0, 1.75, 2.2]) {
    const shark = createCatshark({ length: len });
    shark.userData.setTurn(0);
    shark.userData.setTime(0);
    const box = worldBounds(shark);
    const zSpan = box.max.z - box.min.z;
    assert.ok(
      Math.abs(zSpan - len) <= 0.015 * len,
      `Expected length ~${len}, got ${zSpan}`,
    );
    // Snout is at +Z (narrow, eyes near +0.43 * len); caudal is at -Z.
    const eyes = shark.getObjectByName('eyes');
    shark.updateMatrixWorld(true);
    const v = new T.Vector3();
    let eyeZSum = 0;
    const [start, end] = eyes.geometry.userData.eyeRanges[0];
    for (let i = start; i < end; i++) {
      v.fromBufferAttribute(eyes.geometry.attributes.position, i).applyMatrix4(eyes.matrixWorld);
      eyeZSum += v.z;
    }
    const eyeMeanZ = eyeZSum / (end - start);
    assert.ok(eyeMeanZ > 0.35 * len, `Expected eyes near +Z forward, got ${eyeMeanZ}`);

    // BellyY equals lowest body vertex Y.
    const body = shark.getObjectByName('body');
    let minBodyY = Infinity;
    for (let i = 0; i < body.geometry.attributes.position.count; i++) {
      v.fromBufferAttribute(body.geometry.attributes.position, i).applyMatrix4(body.matrixWorld);
      minBodyY = Math.min(minBodyY, v.y);
    }
    assert.ok(Math.abs(minBodyY - shark.userData.bellyY) <= 1e-4);

    shark.userData.dispose();
  }
});

test('finite values and bounded volume across times and turns (-1, 0, 1)', () => {
  const len = 1.75;
  const shark = createCatshark({ length: len });
  const cycle = shark.userData.inspect().cycleDuration;
  assert.ok(cycle >= 1.6 && cycle <= 2.2, `Expected cycle in [1.6, 2.2], got ${cycle}`);

  const meshes = meshList(shark);
  const v = new T.Vector3();
  for (const turn of [-1, 0, 1]) {
    shark.userData.setTurn(turn);
    for (let step = 0; step < 8; step++) {
      shark.userData.setTime((step / 8) * cycle);
      shark.updateMatrixWorld(true);
      for (const mesh of meshes) {
        const { position, normal } = mesh.geometry.attributes;
        assert.ok(normal.array.every(Number.isFinite));
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
          assert.ok(v.toArray().every(Number.isFinite));
          assert.ok(Math.abs(v.x) <= 0.38 * len, `x out of bounds: ${v.x}`);
          assert.ok(Math.abs(v.z) <= 0.56 * len, `z out of bounds: ${v.z}`);
          assert.ok(v.y >= -0.14 * len && v.y <= 0.16 * len, `y out of bounds: ${v.y}`);
        }
      }
    }
  }

  // Turn left (+1) vs right (-1) bends snout/tail in opposite X directions.
  const caudal = shark.getObjectByName('caudal');
  const tailTipIndex = caudal.geometry.attributes.position.count - 1;
  shark.userData.setTime(0);
  shark.userData.setTurn(1);
  shark.updateMatrixWorld(true);
  const leftTip = new T.Vector3()
    .fromBufferAttribute(caudal.geometry.attributes.position, tailTipIndex)
    .applyMatrix4(caudal.matrixWorld);
  shark.userData.setTurn(-1);
  shark.updateMatrixWorld(true);
  const rightTip = new T.Vector3()
    .fromBufferAttribute(caudal.geometry.attributes.position, tailTipIndex)
    .applyMatrix4(caudal.matrixWorld);
  assert.ok(leftTip.x > rightTip.x + 0.1 * len);

  shark.userData.dispose();
});

test('tail sways significantly more than head and wave repeats cleanly after one cycle', () => {
  const shark = createCatshark();
  const cycle = shark.userData.inspect().cycleDuration;
  const body = shark.getObjectByName('body');
  const caudal = shark.getObjectByName('caudal');
  const bodyRest = body.geometry.attributes.restPos;
  const caudalRest = caudal.geometry.attributes.restPos;

  // Find a snout vertex (smallest rest Z) and a caudal tip vertex (largest rest Z).
  let headIdx = 0;
  for (let i = 1; i < bodyRest.count; i++) {
    if (bodyRest.getZ(i) < bodyRest.getZ(headIdx)) headIdx = i;
  }
  let tailIdx = 0;
  for (let i = 1; i < caudalRest.count; i++) {
    if (caudalRest.getZ(i) > caudalRest.getZ(tailIdx)) tailIdx = i;
  }

  let headMinX = Infinity;
  let headMaxX = -Infinity;
  let tailMinX = Infinity;
  let tailMaxX = -Infinity;
  for (let k = 0; k < 32; k++) {
    shark.userData.setTime((k / 32) * cycle);
    const hx = body.geometry.attributes.position.getX(headIdx);
    const tx = caudal.geometry.attributes.position.getX(tailIdx);
    headMinX = Math.min(headMinX, hx);
    headMaxX = Math.max(headMaxX, hx);
    tailMinX = Math.min(tailMinX, tx);
    tailMaxX = Math.max(tailMaxX, tx);
  }
  const headSpan = headMaxX - headMinX;
  const tailSpan = tailMaxX - tailMinX;
  assert.ok(headSpan < 0.015, `Expected head sway tiny, got ${headSpan}`);
  assert.ok(tailSpan > 0.12, `Expected substantial tail sway, got ${tailSpan}`);
  assert.ok(tailSpan > headSpan * 15, `Expected tail sway >> head sway`);

  // One full cycle later gives identical vertex positions.
  const snapshot = () =>
    meshList(shark).map((m) => Array.from(m.geometry.attributes.position.array));
  shark.userData.setTime(0.41);
  const atT = snapshot();
  shark.userData.setTime(0.41 + cycle);
  const atTPlusCycle = snapshot();
  assert.equal(atT.length, atTPlusCycle.length);
  for (let m = 0; m < atT.length; m++) {
    for (let i = 0; i < atT[m].length; i++) {
      assert.ok(
        Math.abs(atT[m][i] - atTPlusCycle[m][i]) <= EPS,
        `Cycle mismatch at mesh ${m} idx ${i}: ${atT[m][i]} vs ${atTPlusCycle[m][i]}`,
      );
    }
  }
  shark.userData.dispose();
});

test('pose is deterministic for identical time and turn', () => {
  const first = createCatshark();
  const second = createCatshark();
  const snapshot = (s) =>
    meshList(s).map((m) => Array.from(m.geometry.attributes.position.array));

  first.userData.setTurn(0.45);
  first.userData.setTime(0.73);

  second.userData.setTime(15.2);
  second.userData.setTurn(-0.8);
  second.userData.setTurn(0.45);
  second.userData.setTime(0.73);

  assert.deepEqual(snapshot(first), snapshot(second));
  assert.deepEqual(first.userData.inspect(), second.userData.inspect());

  first.userData.update(0.25);
  second.userData.setTime(0.73 + 0.25);
  assert.deepEqual(snapshot(first), snapshot(second));

  // Combined setTime(t, turn) and update(dt, turn) produce identical vertices in a single deform pass.
  first.userData.setTime(1.15, -0.32);
  second.userData.setTurn(-0.32);
  second.userData.setTime(1.15);
  assert.deepEqual(snapshot(first), snapshot(second));
  assert.deepEqual(first.userData.inspect(), second.userData.inspect());

  first.userData.update(0.18, 0.27);
  second.userData.setTurn(0.27);
  second.userData.setTime(1.15 + 0.18);
  assert.deepEqual(snapshot(first), snapshot(second));

  first.userData.dispose();
  second.userData.dispose();
});

test('dispose releases all owned geometries and materials once and detaches from scene', () => {
  const scene = new T.Scene();
  const shark = createCatshark();
  scene.add(shark);
  const resources = new Set();
  for (const mesh of meshList(shark)) {
    resources.add(mesh.geometry);
    resources.add(mesh.material);
    if (mesh.material.map) resources.add(mesh.material.map);
  }
  let disposedCount = 0;
  for (const res of resources) {
    res.addEventListener('dispose', () => disposedCount++);
  }
  shark.userData.dispose();
  shark.userData.dispose();
  shark.userData.update(0.5);
  shark.userData.setTurn(1);
  assert.equal(disposedCount, resources.size);
  assert.equal(scene.children.length, 0);
  assert.equal(shark.children.length, 0);
  assert.equal(shark.userData.inspect().calls, 0);
  assert.equal(shark.userData.inspect().triangles, 0);
  assert.equal(shark.userData.inspect().disposed, true);
});
