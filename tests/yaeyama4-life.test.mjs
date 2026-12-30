import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { T } from "../site/studies/captain-dive/yaeyama-view.mjs?v=kid66";
import { loadLife4 } from "../site/studies/captain-dive/yaeyama4-life.mjs?v=kid66";
import { bottom, TIDE } from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid66";

globalThis.ProgressEvent ??= class extends Event {
  constructor(type, more) { super(type); Object.assign(this, more); }
};
const opened = [], web = globalThis.fetch;
globalThis.fetch = async request => {
  const url = request.url ?? String(request);
  if (!url.startsWith("file:")) return web(request);
  opened.push(url);
  return new Response(readFileSync(fileURLToPath(url)));
};
const make = await loadLife4(["sergeant","boxfish","eggs","villager"]);
const step = (node, pose, n = 45) => {
  for (let i = 0; i < n; i++) node.userData.update(1/30,pose);
  node.updateMatrixWorld(true);
};
const meshes = root => {
  const list = [];
  root.traverse(o => { if (o.isMesh) list.push(o); });
  return list;
};
function cost(node) {
  const list = meshes(node);
  let triangles = 0;
  for (const m of list) {
    const g = m.geometry;
    triangles += (g.index?.count ?? g.attributes.position.count)/3 * (g.instanceCount ?? m.count ?? 1);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
  }
  return { draws: list.length, triangles };
}
const world = (node,name) => node.userData.bones[name].getWorldPosition(new T.Vector3()).divideScalar(node.userData.height);

test("only the two shared rigs are fetched and eggs can open on their own", async () => {
  assert.equal(opened.length,2);
  const eggs = await loadLife4(["eggs"]);
  assert.equal(opened.length,2);
  assert.throws(() => eggs("villager"),/Not loaded/);
  assert.throws(() => make("dummy"),/Not loaded/);
  assert.throws(() => make("villager",{who:6}), RangeError);
});

test("the nose is +Z, eyes high on both sides, five-bar school and boxfish cost one draw each", () => {
  for (const [id,count] of [["sergeant",1],["sergeant",24],["boxfish",1]]) {
    const n = make(id,{count}), m = meshes(n)[0], { position,detail,swim } = m.geometry.attributes;
    assert.equal(n.userData.inspect().latin,id==="boxfish" ? "Ostracion cubicum" : "Abudefduf vaigiensis");
    const c = cost(n);
    assert.ok(c.draws === 1 && c.triangles <= 1150*count);
    const eyes = [new T.Box3(), new T.Box3()];
    for (let i=0; i<position.count; i++) if (detail.getX(i) === 1) {
      eyes[+(position.getX(i)>0)].expandByPoint(new T.Vector3().fromBufferAttribute(position,i));
    }
    for (const b of eyes) {
      const p = b.getCenter(new T.Vector3());
      assert.ok(p.z > .26 && p.y > .04 && Math.abs(p.x) > .08);
    }
    const start = swim.array.slice();
    step(n,"swim",12);
    assert.notDeepEqual(swim.array,start);
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    if (count>1) {
      assert.notEqual(swim.getW(0),swim.getW(1));
      const target = new T.Matrix4().makeTranslation(2,3,4), at = new T.Matrix4();
      n.userData.setMatrixAt(3,target);
      n.userData.commit();
      step(n,"hold",3);
      m.getMatrixAt(3,at);
      assert.deepEqual(at,target);
    }
    n.userData.dispose();
  }
});

test("six independently dressed villagers keep their own geometry and one skin per person", () => {
  const cast = Array.from({length:6}, (_,who) => make("villager",{who}));
  const skins = cast.map(n => meshes(n)[0]);
  assert.equal(new Set(skins.map(s => s.geometry)).size,6);
  assert.equal(new Set(skins.map(s => s.skeleton)).size,6);
  const heights = cast.map(n => n.userData.height);
  assert.equal(new Set(heights).size,6);
  assert.ok(Math.min(...heights.slice(0,3))>Math.max(...heights.slice(3)));
  let total = 0;
  for (let i=0;i<6;i++) {
    const c = cost(cast[i]);
    total += c.triangles;
    assert.equal(cast[i].userData.who,i);
    assert.equal(cast[i].userData.inspect().triangles,c.triangles);
    assert.ok(c.draws===1 && c.triangles<=10500);
    if (i) assert.notDeepEqual(skins[i].geometry.attributes.color.array,skins[i-1].geometry.attributes.color.array);
  }
  assert.ok(total < 40000, total+" triangles for all six");
  cast.forEach(n => n.userData.dispose());
});

test("villager silhouettes differ in the mesh and every outfit follows all five poses", () => {
  const heights = [], heads = [], tones = new Set(), v = new T.Vector3(), w = new T.Vector4();
  for (let who=0;who<6;who++) {
    const n = make("villager",{who}), mesh = meshes(n)[0], head = new T.Box3();
    const { position, skinIndex, skinWeight, color } = mesh.geometry.attributes;
    for (let i=0;i<position.count;i++) {
      w.fromBufferAttribute(skinWeight,i);
      assert.ok(Math.abs(w.x+w.y+w.z+w.w-1)<1e-5);
      const joint = mesh.skeleton.bones[skinIndex.getX(i)];
      if (joint.name==="Head") head.expandByPoint(v.fromBufferAttribute(position,i));
      if (joint.name==="hand_l") tones.add(new T.Color().fromBufferAttribute(color,i).getHex());
    }
    // Measure relative to the skeleton before scaling, including the hats.
    heads.push(head.getSize(v).y);
    for (const pose of ["walk","stand","wash","sit","look"]) {
      step(n,{pose});
      const bounds = new T.Box3().setFromObject(n,true);
      assert.ok(Math.abs(bounds.min.y/n.userData.height)<.016,who+" "+pose);
      if (pose==="stand") {
        heights.push(bounds.max.y);
        assert.ok(who===0 ? world(n,"Head").z>.035 : world(n,"Head").z<.02);
      }
      if (pose==="wash") {
        const a = world(n,"index_03_l"), b = world(n,"index_03_r");
        assert.ok(a.y<.10 && a.z>.22 && a.distanceTo(b)<.08);
      }
      if (pose==="sit") assert.ok(world(n,"pelvis").y<.12);
    }
    n.userData.dispose();
  }
  assert.equal(tones.size,6);
  assert.ok(Math.max(...heads.slice(0,3))<Math.min(...heads.slice(3)));
  assert.ok(Math.min(...heights.slice(0,3))>heights[4] && heights[4]>heights[3] && heights[3]>heights[5]);
});

test("the tallest adult's fingertips meet the shallows during the whole rub", () => {
  const n = make("villager",{who:1}), point = new T.Vector3();
  // Chapter four's shore at low tide, with the mobile scale used by the captain.
  n.scale.setScalar(1.25);
  n.rotation.y = Math.PI+.3;
  n.position.set(2.75,bottom(2.75,11.25),11.25);
  step(n,"wash",60);
  for (let i=0;i<120;i++) {
    step(n,"wash",1);
    for (const side of ["l","r"]) {
      n.userData.bones["index_03_"+side].getWorldPosition(point);
      assert.ok(point.y<=TIDE.low && point.y>bottom(point.x,point.z));
    }
  }
  n.userData.dispose();
});

test("feet stay grounded, the walk alternates, fingers meet low in front and the seated hips settle", () => {
  const n = make("villager",{who:2});
  step(n,"stand");
  const tall = world(n,"Head").y;
  let low = 0, high = 0;
  for (let i=0;i<45;i++) {
    step(n,"walk",1);
    const gap = world(n,"foot_r").z-world(n,"foot_l").z;
    low=Math.min(low,gap); high=Math.max(high,gap);
  }
  assert.ok(low < -.22 && high > .22);
  for (const pose of ["wash","sit","look","stand"]) {
    step(n,pose);
    const floor = new T.Box3().setFromObject(n,true).min.y/n.userData.height;
    assert.ok(Math.abs(floor) < .016, pose+" foot height "+floor);
    if (pose==="wash") {
      const a = world(n,"index_03_l"), b = world(n,"index_03_r");
      assert.ok(a.distanceTo(b)<.08 && a.y<.10 && a.z>.22);
      assert.ok(world(n,"Head").z>.18);
      // Sample an entire rub. A single pair of frames can land at equal offsets on the return stroke.
      let reach = 0;
      for (let i=0;i<24;i++) {
        step(n,pose,1);
        const next = world(n,"index_03_l");
        assert.ok(next.y < .11 && next.z > .2);
        reach = Math.max(reach,next.distanceTo(a));
      }
      assert.ok(reach>.016);
    }
    if (pose==="sit") assert.ok(world(n,"pelvis").y<.12 && world(n,"foot_l").z>.26);
    if (pose==="look") assert.ok(world(n,"Head").z>.018);
    if (pose==="stand") assert.ok(Math.abs(world(n,"Head").y-tall)<.01);
  }
  n.userData.dispose();
});

test("thousands of bundles stay at supplied tips until their own release, then enter one band", () => {
  const tips = [new T.Vector3(1,0,2),new T.Vector3(3,.1,3)];
  const n = make("eggs",{tips,centre:{x:1,z:2},radius:2.5,count:4096,level:2.5});
  const { start,grain,tide } = n.geometry.attributes;
  assert.deepEqual(cost(n),{draws:1,triangles:8192});
  const release = new Set();
  let first=1,last=0;
  for (let i=0;i<4096;i++) {
    assert.ok(new T.Vector3().fromBufferAttribute(start,i).distanceTo(tips[i%2])<.09);
    const tick = grain.getY(i);
    assert.ok(tick>0 && tick+grain.getZ(i)+.123<1);
    release.add(tick);
    if (i%2===0) first=Math.min(first,tick); else last=Math.max(last,tick);
    assert.ok(Math.abs(tide.getX(i))<=4.8);
  }
  assert.ok(release.size>4000 && last-first>.2);
  const u = n.material.uniforms, data = start.array;
  for (const x of [-2,.5,1.5,0]) {
    step(n,{rise:x,drift:.75,level:2},1);
    assert.equal(u.rise.value,T.MathUtils.clamp(x,0,1));
    assert.equal(u.level.value,2); assert.equal(u.drift.value,.75);
    assert.equal(start.array,data);
  }
  n.userData.dispose();
});

test("only the upper caps of nearby healthy branches get beads", () => {
  const g = new T.CylinderGeometry(.04,.05,.3,4).translate(0,.5,0).toNonIndexed();
  const b = new T.InstancedMesh(g,new T.MeshBasicMaterial(),4);
  g.setAttribute("health",new T.InstancedBufferAttribute(new Float32Array([0,0, 1,0, 0,1, 0,0]),2));
  [0,.5,1,8].forEach((x,i)=>b.setMatrixAt(i,new T.Matrix4().makeTranslation(x,1,0)));
  const n = make("eggs",{branches:b, count:128});
  const tips = n.userData.getTips();
  assert.equal(tips.length,1); assert.ok(Math.abs(tips[0].y-1.65)<1e-5);
  const none = make("eggs",{branches:b, centre:{x:500,z:0}});
  assert.equal(none.geometry.instanceCount,0);
  n.userData.dispose(); none.userData.dispose(); b.dispose(); b.material.dispose(); g.dispose();
});

test("explicit thicket numbers switch whole bushes on and off even beyond the preview radius", () => {
  // In the branching instances the first three hero colonies belong to thickets 0, 4, 6.
  const g = new T.CylinderGeometry(.04,.05,.3,4).translate(0,.5,0).toNonIndexed();
  const branches = new T.InstancedMesh(g,new T.MeshBasicMaterial(),3);
  [0,10,-11].forEach((x,i)=>branches.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0)));
  for (const thickets of [[],[4],[0,6],[0,4,6]]) {
    const n = make("eggs",{branches,thickets,count:96});
    const tips = n.userData.getTips();
    assert.deepEqual(tips.map(p=>p.thicket),thickets);
    const {start} = n.geometry.attributes;
    assert.equal(start.count,thickets.length ? 96 : 0);
    for (let i=0;i<start.count;i++) assert.ok(tips.some(t=>Math.abs(t.x-start.getX(i))<.09));
    n.userData.dispose();
  }
  branches.dispose(); g.dispose(); branches.material.dispose();
});
