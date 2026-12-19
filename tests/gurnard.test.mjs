import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { createGurnard } from '../site/studies/faceted-habitat/gurnard-model.mjs';

const meshList = root => {
  const nodes = [];
  root.traverse(node => { if (node.isMesh) nodes.push(node); });
  return nodes;
};
const EPS = 1e-6;

test('two dorsal membranes and six separate walking rays', () => {
  const fish = createGurnard();
  assert.equal(fish.userData.inspect().state, 'glide');
  const sections = fish.getObjectByName('dorsal-anal-pelvic').geometry.userData.sections;
  assert.deepEqual(sections.filter(n => n.startsWith('dorsal')), ['dorsal-front','dorsal-rear']);
  const feet = fish.userData.inspect().feet;
  for (const side of [-1,1]) {
    assert.deepEqual(feet.filter(f => f.side === side).map(f => f.ray),[0,1,2]);
  }
  assert.equal(fish.getObjectByName('walking-rays').geometry.attributes.position.count, 6*5*6);
  fish.userData.dispose();
});

test('finite vertex positions, triangle budget and fan sweep at 21 openings', () => {
  const fish = createGurnard({length:1.4});
  const v = new T.Vector3();
  const meshes = meshList(fish);
  const triangles = meshes.reduce((total,node)=>total+node.geometry.index.count/3,0);
  assert.equal(triangles, fish.userData.inspect().triangles);
  assert.ok(triangles <= 3000);
  for (let opening = 0; opening <= 20; opening++) {
    fish.userData.setSpread(opening/20);
    for (const time of [0,.21,.44,.73,1.08]) {
      fish.userData.setTime(time);
      fish.updateMatrixWorld(true);
      for (const mesh of meshes) {
        const {position,normal} = mesh.geometry.attributes;
        assert.ok(normal.array.every(Number.isFinite));
        for (let i=0;i<position.count;i++) {
          v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
          assert.ok(v.toArray().every(Number.isFinite));
          assert.ok(Math.abs(v.x) <= .46*1.4+EPS);
          assert.ok(Math.abs(v.z) <= .50*1.4+EPS);
          assert.ok(v.y >= fish.userData.footY-EPS && v.y <= .18*1.4+EPS);
        }
        if (!mesh.name.startsWith('pectoral')) continue;
        // Within each fan the pose preserves the signed area of every triangle in XZ.
        // The opposite fin intentionally has the opposite sign.
        const xy = i => [position.getX(i),position.getZ(i)];
        const index = mesh.geometry.index.array;
        let sign;
        for (let i=0;i<index.length;i+=3) {
          const [a,b,c] = [xy(index[i]),xy(index[i+1]),xy(index[i+2])];
          const area = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
          if (sign === undefined) sign = Math.sign(area);
          assert.ok(area*sign > 1e-8, 'fan triangle reverses or collapses');
          assert.ok(a[0]*Number(mesh.name.slice('pectoral-'.length)) >= .095-EPS);
        }
      }
    }
  }
  fish.userData.dispose();
});

test('walking rays alternate and planted ends stay put when the root advances', () => {
  const fish = createGurnard();
  const {setSpread,setTime,inspect,footY,strideLength,strideDuration} = fish.userData;
  setSpread(0);
  let previous;
  let foremostLeft = 0, foremostRight = 0;
  let maxLift = 0;
  for (let i=0;i<=360;i++) {
    const t = i*strideDuration/180;
    setTime(t);
    const {feet} = inspect();
    for (let j=0;j<feet.length;j++) {
      const foot = feet[j];
      assert.ok(foot.y >= footY-EPS);
      maxLift = Math.max(maxLift,foot.y-footY);
      if (!foot.planted) continue;
      assert.ok(Math.abs(foot.y-footY) <= EPS);
      if (previous?.feet[j].planted) {
        const groundZ = foot.z + t/strideDuration*strideLength;
        const lastZ = previous.feet[j].z + previous.t/strideDuration*strideLength;
        assert.ok(Math.abs(groundZ-lastZ) <= EPS);
        assert.equal(foot.x,previous.feet[j].x);
      }
    }
    if (feet[0].planted && !feet[3].planted) foremostLeft++;
    if (feet[3].planted && !feet[0].planted) foremostRight++;
    assert.ok(feet.some(f => f.planted));
    previous = {feet,t};
  }
  assert.ok(foremostLeft > 100 && foremostRight > 100);
  assert.ok(maxLift > .07*inspect().length);
  assert.ok(strideLength > .16*inspect().length);
  const body = fish.getObjectByName('body').geometry.attributes.position;
  const heightAboveSand = Math.min(...Array.from({length:body.count},(_,i)=>body.getY(i))) * inspect().length - footY;
  assert.ok(heightAboveSand > .035*inspect().length && heightAboveSand < .065*inspect().length);
  setSpread(1);
  assert.ok(inspect().feet.every(foot=>Math.abs(foot.x) <= .08*inspect().length));
  fish.userData.dispose();
});

test('a pose depends only on explicit time and spread', () => {
  const first = createGurnard(), second = createGurnard();
  const snapshot = fish => meshList(fish).map(node => [...node.geometry.attributes.position.array]);
  first.userData.setTime(.53);
  first.userData.setSpread(.5);
  second.userData.setTime(20);
  second.userData.setSpread(0);
  second.userData.setSpread(.5);
  second.userData.setTime(.53);
  assert.deepEqual(snapshot(first),snapshot(second));
  assert.deepEqual(first.userData.inspect(),second.userData.inspect());
  first.userData.update(.2);
  second.userData.setTime(.53+.2);
  assert.deepEqual(snapshot(first),snapshot(second));
  first.userData.dispose();
  second.userData.dispose();
});

test('dispose releases all owned geometry, materials and texture exactly once', () => {
  const scene = new T.Scene();
  const fish = createGurnard();
  scene.add(fish);
  const resources = new Set();
  for (const node of meshList(fish)) {
    resources.add(node.geometry);
    resources.add(node.material);
    if (node.material.map) resources.add(node.material.map);
  }
  let count = 0;
  for (const resource of resources) resource.addEventListener('dispose',() => count++);
  fish.userData.dispose();
  fish.userData.dispose();
  fish.userData.update(1);
  assert.equal(count,resources.size);
  assert.equal(scene.children.length,0);
  assert.equal(fish.children.length,0);
  assert.equal(fish.userData.inspect().calls,0);
});

