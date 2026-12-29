import { BUOYS } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid57";
import { DINGHY_LAYOUT, nearGunwale } from "../site/studies/captain-dive/reef-dinghy-layout.mjs?v=kid57";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { makeKidHelmet } from "../site/studies/captain-dive/kid-helmet.mjs?v=kid57";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { KidCaptain } = await import("../site/studies/captain-dive/kid-captain.mjs");
const { Parrot, FLIGHT } = await import("../site/studies/captain-dive/kid-parrot.mjs");
const m = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid57");
const { LARGE } = await import("../site/studies/captain-dive/reef-story.mjs?v=kid57");
const { makeBuoy } = await import("../site/studies/captain-dive/reef-world.mjs");
const { makeBoat } = await import("../site/studies/captain-dive/reef-boat.mjs?v=kid57");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;
const { BOAT, HOME, DEEP_BUOY, CAPTAIN, KID_UNIT } = m;
const glb = await readFile(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb", import.meta.url));
async function setup() {
  const asset = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), "");
  const kid = new KidCaptain(asset, new T.Scene());
  kid.root.scale.setScalar(CAPTAIN.scale);
  return kid;
}
const near = (x, y, eps = 1e-6) => assert.ok(Math.abs(x - y) < eps, x + " vs " + y);
const point = node => node.getWorldPosition(new T.Vector3());

test("kid42 ships the Blender 14 diver with the rigid neck ring and all 19 clips", async () => {
  const kid = await setup();
  assert.equal(glb.length, 1685908);
  assert.equal(createHash("sha256").update(glb).digest("hex"),
    "527893a2ef44047f0fe5e124de54c8eec4eca56eb34a55f6e218b843eaad2f72");
  assert.equal(kid.mesh.geometry.index.count / 3, 10418);
  assert.equal(kid.mesh.skeleton.bones.length, 65);
  assert.equal(Object.keys(kid.clips).length, 19);
  const world = await readFile(new URL("../site/studies/captain-dive/reef-world.mjs", import.meta.url), "utf8");
  assert.ok(world.includes("kid-captain-rigged.glb?v=kid57"));
});

test("the moving film starts on all 24 skinned band vertices at both sizes", async t => {
  const kid = await setup();
  const { mesh, update } = makeKidHelmet(new T.MeshBasicMaterial());
  const positions = mesh.geometry.attributes.position;
  const edge = mesh.getObjectByName("Film edge");
  const v = new T.Vector3(), w = new T.Vector3();
  let maxGap = 0, maxRingError = 0, poses = 0;
  const rim = Array.from({length:24}, () => new T.Vector3());
  const origin = new T.Vector3(), normal = new T.Vector3();
  const bandRadius = .04904181930264289 * KID_UNIT;
  // Each of the 24 sections has 10 pairs of triangles (60 unshared vertices).
  // The first bright edge runs from vertex 15181 to 15180.
  for (const [name, action] of Object.entries(kid.clips)) {
    const samples = Math.ceil(action.getClip().duration * 30);
    for (let i = 0; i < samples; i++) {
      kid.sample(name, i / 30, 0, 0);
      kid.root.position.set(-3.1, -18 + i / 30, -50);
      kid.root.rotation.y = i / 30;
      kid.root.updateMatrixWorld(true);
      const center = point(kid.equipment.center);
      poses++;
      for (const size of [1, LARGE]) {
        const r = size * CAPTAIN.radius;
        update(kid.bones, center, r, 1);
        assert.equal(mesh.geometry.attributes.position, positions);
        near(v.fromBufferAttribute(positions, positions.count - 1).length(), r);
        for (let k = 0; k < 24; k++) {
          kid.mesh.getVertexPosition(k ? 15180 + (k - 1) * 60 : 15181, v);
          v.applyMatrix4(kid.mesh.matrixWorld);
          w.fromBufferAttribute(positions, k * 2).add(mesh.position);
          maxGap = Math.max(maxGap, w.distanceTo(v));
          rim[k].copy(w);
        }
        // The bright band must keep a constant radius in a single plane.
        origin.lerpVectors(rim[0], rim[12], .5);
        normal.crossVectors(v.subVectors(rim[0], origin), w.subVectors(rim[6], origin)).normalize();
        for (const point of rim) {
          v.subVectors(point, origin);
          maxRingError = Math.max(maxRingError, Math.abs(v.length() - bandRadius), Math.abs(v.dot(normal)));
        }
      }
    }
  }
  t.diagnostic(`${poses} poses × 2 radii × 24 anchors, max gap ${maxGap}, max ring error ${maxRingError}`);
  assert.ok(maxRingError < 1e-5);
  assert.ok(maxGap < 1e-5);
  assert.ok(!edge.visible);
  const base = positions.array.slice(0, 48 * 3);
  let count = mesh.geometry.drawRange.count;
  for (const f of [0.9,0.5,0.24,0.01]) {
    update(kid.bones, point(kid.equipment.center), CAPTAIN.radius, f);
    assert.deepEqual(positions.array.slice(0, base.length), base);
    assert.ok(mesh.visible && edge.visible && mesh.geometry.drawRange.count < count);
    count = mesh.geometry.drawRange.count;
  }
  update(kid.bones, point(kid.equipment.center), CAPTAIN.radius, 0);
  assert.ok(!mesh.visible);
});

test("the kid sits, stands, jumps and lands at the same swim start within the extra 0.8 seconds", async () => {
  const c = await setup();
  assert.equal(Object.keys(c.clips).length, 19);
  near(c.clips.Rope_Pull_Loop.getClip().duration, 0.8);
  near(c.clips.Rope_Rise_Loop.getClip().duration, 1.20);
  near(c.clips.Boat_Grab_Pull.getClip().duration, 0.90);
  assert.ok(BOAT.prepare > 0 && BOAT.prepare <= 0.8);
  near(BOAT.seat, KID_UNIT * (0.15311 + 0.00657));
  const names = new Set();
  for (let i = -20; i < 170; i++) {
    const t = i / 60;
    const p = i <= 0 ? m.onDeck(HOME, t, 1) : m.jumpPlace(t, t);
    c.draw(p, t, 1/60, p.pose, 0);
    names.add(c.lastName);
  }
  assert.deepEqual([...names], ["Sitting_Idle_Loop", "Sitting_Exit", "Jump_Start", "Dive_Reach", "Dive_Glide_Loop", "Dive_Open", "Swim_Idle_Loop"]);
  near(m.jumpPlace(BOAT.prepare + 0.75, 1).y, 0);
  near(m.jumpPlace(BOAT.prepare + BOAT.launch, 1).z, 4.2525);
});

test("the dive keeps the splash, cut and control clocks and carries idle past the handoff", async () => {
  const c = await setup();
  near(BOAT.prepare, 0.68);
  near(BOAT.splash, 0.64);
  near(BOAT.cut, 0.74);
  near(BOAT.launch, 2.05);
  near(BOAT.prepare + BOAT.launch, 2.73);
  const start = 17.84;
  function draw(t) {
    const p = m.jumpPlace(BOAT.prepare + t, start + t);
    c.draw(p, start + t, 1/60, p.pose, 0);
    return p;
  }
  for (const [t, name, phase] of [
    [0, "Jump_Start", 0.20], [0.38, "Dive_Reach", 0.13],
    [0.64, "Dive_Glide_Loop", 0.09], [0.74, "Dive_Glide_Loop", 0.19],
    [1.2, "Dive_Glide_Loop", 0.65], [1.6, "Dive_Open", 0.35], [2, "Swim_Idle_Loop", 0.05],
  ]) {
    const p = draw(t);
    assert.equal(c.lastName, name);
    near(c.lastTime, phase);
    near(p.spray, t - BOAT.splash);
  }
  const {x,y,z} = draw(BOAT.launch);
  near(x, m.HOME.x + 1.52);
  near(y, -m.routeDepth(z,x));
  near(z, 4.2525);
  near(c.tilt.rotation.x, 0);
  near(c.actor.position.y, 0);
  c.draw({...m.newSwimmer(), x, y, z, air:1}, start + BOAT.launch + 1/60, 1/60, 1, 0);
  assert.equal(c.lastName, "Swim_Idle_Loop");
  near(c.lastTime, 0.10 + 1/60);
});

test("the dive joins on matched poses even at float32 clip endpoints", async () => {
  const c = await setup();
  const landmarks = [c.bones.pelvis, c.equipment.center, ...c.equipment.hands, c.bones.foot_l];
  function at(t) {
    const p = m.jumpPlace(BOAT.prepare + t, t);
    c.draw(p, t, 0, p.pose, 0);
    return landmarks.map(point);
  }
  for (const t of [0.25, 0.55, 1.25, 1.95]) {
    const previous = at(t - 1e-6);
    for (const pose of [at(t), at(t + 1e-6)]) {
      pose.forEach((p,i) => assert.ok(p.distanceTo(previous[i]) < 1e-4, "pose seam at " + t));
    }
  }
});

test("both fingertips reach the surface before the hat and either helmet", async () => {
  const c = await setup();
  const film = makeKidHelmet(new T.MeshBasicMaterial());
  const vertex = new T.Vector3();
  const height = i => c.mesh.getVertexPosition(i, vertex).applyMatrix4(c.mesh.matrixWorld).y;
  // Vertex indices on the two hands and the water plane in shoreline().
  const surface = 0.012;
  for (const clock of [0, 1.5, 3.2, 6.7]) {
    let lo = 0.58, hi = BOAT.splash;
    for (let i = 0; i < 20; i++) {
      const t = (lo + hi) / 2, p = m.jumpPlace(BOAT.prepare + t, clock + t);
      c.draw(p, clock + t, 0, p.pose, 0);
      if (height(4801) > surface) lo = t;
      else hi = t;
    }
    assert.ok(hi < BOAT.splash);
    near(height(4801), surface);
    near(height(3741), surface);
    const bind = c.mesh.geometry.attributes.position;
    for (let i = 0; i < bind.count; i++) {
      if (bind.getY(i) > 0.76) assert.ok(height(i) > surface);
    }
    for (const size of [1, LARGE]) {
      film.update(c.bones, point(c.equipment.center), CAPTAIN.radius * size, 1);
      const pos = film.mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) assert.ok(pos.getY(i) + film.mesh.position.y > surface);
    }
  }
});

test("the parrot flies two complete wingbeats and lands on the moving supports", async () => {
  const scene = new T.Scene();
  const buoys = BUOYS.map(h => makeBuoy(scene, h, m.reef.bottom));
  const bytes = await readFile(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/parrot-ernest.glb", import.meta.url));
  // Node has no image decoder. Skip only the embedded colour map.
  const loader = new GLTFLoader().register(() => ({
    name: "testNoTexture", loadTexture: () => Promise.resolve(null),
  }));
  const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  const bird = new Parrot(scene, buoys, asset);
  const mesh = bird.root.getObjectByProperty("isSkinnedMesh", true);
  assert.equal(mesh.skeleton.bones.length, 8);
  const soles = [[], []];
  const vertices = mesh.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    if (Math.abs(vertices.getY(i)) < 1e-6 && Math.abs(x) > 0.02) soles[Number(x > 0)].push(i);
  }
  assert.ok(soles.every(side => side.length > 0));
  for (const duration of [FLIGHT.outbound, FLIGHT.inbound]) {
    assert.ok(duration >= 0.9 && duration <= 1.6);
    const rate = 2 * bird.actions.Fly_Loop.getClip().duration / (duration - FLIGHT.takeoff - FLIGHT.landing);
    assert.ok(rate >= 0.85 && rate <= 1.15);
  }
  const up = new T.Vector3(0, 1, 0);
  function draw(p, t, support) {
    for (const buoy of buoys) buoy.update(t);
    bird.draw(p,t);
    const s = bird.state;
    assert.equal(s.support, support);
    assert.equal(bird.action.getClip().name, {
      perch: "Perch_Idle_Loop", takeoff: "Takeoff", flight: "Fly_Loop", landing: "Land",
    }[s.phase]);
    if (s.phase === "flight") near(bird.action.time, (s.phaseProgress * 2 % 1) / 3);
    assert.ok(s.phaseProgress >= 0 && s.phaseProgress <= 1);
    const foot = point(bird.root);
    assert.ok(foot.y > 0);
    const home = m.nearestBuoy(p);
    const contact = support ?? (s.seconds <= FLIGHT.crouch ? (s.route === "outbound" ? "bench" : "buoy") :
      s.seconds >= FLIGHT[s.route] - FLIGHT.settle ? (s.route === "outbound" ? "buoy" : "bench") : null);
    if (contact === "bench") {
      const b = m.boatPlace(home,t);
      const local = foot.sub(new T.Vector3(b.x,b.y,b.z)).applyAxisAngle(new T.Vector3(0,0,1),-b.roll);
      assert.ok(local.y > BOAT.deck + BOAT.seat);
      near(local.distanceTo(new T.Vector3(...FLIGHT.bench)),0);
    } else if (contact === "buoy") {
      const {float} = buoys.find(b => b.home === home);
      const local = float.worldToLocal(foot.clone());
      near(local.distanceTo(new T.Vector3(...FLIGHT.buoy)),0);
      const down = up.clone().negate().applyQuaternion(float.getWorldQuaternion(new T.Quaternion()));
      const ray = new T.Raycaster(foot.clone().sub(down),down);
      float.children[0].updateWorldMatrix(true,false);
      near(ray.intersectObject(float.children[0])[0].distance,1);
    }
    if (support) {
      // The body origin alone cannot reveal a lifted foot on a curved float.
      bird.root.updateMatrixWorld(true);
      const { float } = buoys.find(b => b.home === home);
      const down = up.clone().negate().applyQuaternion(float.getWorldQuaternion(new T.Quaternion()));
      for (const side of soles) {
        const gaps = side.map(i => {
          const vertex = mesh.getVertexPosition(i, new T.Vector3()).applyMatrix4(mesh.matrixWorld);
          if (support === "bench") return bird.root.worldToLocal(vertex).y;
          const ray = new T.Raycaster(vertex.sub(down), down);
          return ray.intersectObject(float.children[0])[0].distance - 1;
        });
        near(Math.min(...gaps), 0);
        assert.ok(Math.max(...gaps) < 0.005);
      }
    }
    return s.phase;
  }
  const phases = new Set();
  for (let i = 0; i <= 205; ++i) {
    const t = i / 100, p = m.jumpPlace(BOAT.prepare + t,t);
    phases.add(draw(p,t,t === 0 ? "bench" : t >= FLIGHT.outbound ? "buoy" : undefined));
  }
  assert.deepEqual([...phases], ["perch","takeoff","flight","landing"]);
  for (let i = 0; i < 120; i++) {
    draw({x:0, y:-10, z:6 - i * 0.5}, 3+i/12, "buoy");
  }
  for (const home of BUOYS) {
    draw(m.onDeck(home,0),0,"bench");
    const from = {...home, y:home === HOME ? -5.2 : -18.6};
    from.ascent = m.ropeAscent(from.y);
    for (let i=0; i<=60; ++i) {
      const t = i * from.ascent.duration / 60;
      draw(m.upRope(from,home,t), t, "buoy");
    }
    const back = new Set();
    for (let i=0; i<=BOAT.board*100; ++i) {
      const t = i/100, elapsed = t - m.RETURN.breath - m.RETURN.turn;
      const support = elapsed <= 0 ? "buoy" : elapsed >= FLIGHT.inbound - 1e-9 ? "bench" : undefined;
      back.add(draw(m.boardPlace(home,t,t),t,support));
    }
    assert.deepEqual([...back], [...phases]);
  }
});

test("two rear flicks each push once, then rest, without yaw or extra translation", async () => {
  const c = await setup();
  const p = { ...m.newSwimmer(), x: 0, y: -5, z: -1 };
  for (let i = 0; i < 100; i++) {
    const phase = i % 50;
    m.swim(p, 0, phase < 20 ? 1 : 0, 0.01);
    c.draw(p, (i + 1) / 100, 0.01, 1, 0);
    near(p.heading, 0);
    near(c.root.position.z, p.z);
    if (phase === 19) {
      assert.equal(c.lastName, "Swim_Back_Push");
      near(c.action.time, 0.30);
    }
    if (phase >= 41) assert.equal(c.lastName, "Swim_Idle_Loop");
  }
});

test("each float stays above the sinker and one slack line follows the active boat", () => {
  const scene = new T.Scene();
  const buoys = [HOME, DEEP_BUOY].map(home => makeBuoy(scene, home, m.reef.bottom));
  const draw = makeBoat(scene, buoys);
  const line = scene.getObjectByName("Mooring");
  assert.equal(scene.children.filter(n => n.name === "Mooring").length, 1);
  function end(i, side) {
    const matrix = new T.Matrix4();
    line.getMatrixAt(i, matrix);
    const length = new T.Vector3().setFromMatrixColumn(matrix, 1).length();
    return new T.Vector3(0, side * (0.5 - 0.002 / length), 0).applyMatrix4(matrix);
  }
  for (let i = 0; i <= 120; i++) {
    const t = i / 12;
    for (const {home, float, update} of buoys) {
      update(t);
      const center = point(float.children[0]);
      near(center.x, home.x);
      near(center.z, home.z);
      near(center.y, 0.075 * Math.sin(t * 1.7) - 0.05);
      const rope = float.parent.children.find(n => n.geometry?.type === "CylinderGeometry");
      near(point(rope).x, center.x);
      near(point(rope).z, center.z);
    }
    for (const {home, float} of buoys) {
      draw(m.onDeck(home,t), t);
      assert.ok(line.visible);
      const start = float.worldToLocal(end(0,-1));
      near(start.y, 0.085, 1e-5);
      near(Math.hypot(start.x,start.z), 0.388, 1e-5);
      const boat = m.boatPlace(home,t);
      const stern = end(line.count-1,1).sub(new T.Vector3(boat.x,boat.y,boat.z))
        .applyAxisAngle(new T.Vector3(0,0,1), -boat.roll);
      const [x, y, z] = DINGHY_LAYOUT.mooring.map(value => value * BOAT.scale);
      near(stern.x, x, 1e-5);
      near(stern.y, y, 1e-5);
      near(stern.z, z, 1e-5);
      assert.ok(end(line.count/2,-1).y < 0.2);
      for (let j = 1; j < line.count; j++) near(end(j,-1).distanceTo(end(j-1,1)),0,1e-5);
    }
    draw({x:0,y:-10,z:-22},t);
    assert.equal(line.visible,false);
  }
});

test("the pull clock interpolates the measured palm path, repeats and joins the free rise", () => {
  for (const rate of [1, 1.25, 1.4]) {
    const speed = Math.min(1.3, rate);
    const a = m.ropeAscent(-18.6, rate);
    for (const n of [0, 1, 4]) {
      const t = n * 0.8 / speed;
      near(a.heightAt(t), -18.6 + n * 2.055023546);
      near(a.heightAt(t + 0.5 / (60 * speed)) - a.heightAt(t), (0.666648382 - 0.599381622) / 2);
      near(a.pullTimeAt(t), 14 / 60 + n * 0.8);
    }
    const t = a.releaseAt, h = 1e-6;
    near(a.heightAt(t), m.RETURN.releaseY);
    near(a.pullTimeAt(t + 0.2), a.pullTimeAt(t));
    near((a.heightAt(t) - a.heightAt(t - h)) / h, (a.heightAt(t + h) - a.heightAt(t)) / h, 1e-4);
    near(a.heightAt(a.duration), -0.14);
  }
});

test("both ascents grip until the film is just below water, then open the hands and crest", async () => {
  const c = await setup();
  for (const home of [HOME, DEEP_BUOY]) {
    const from = { ...m.newSwimmer(), x: home.x, z: home.z - 0.95, y: home === HOME ? -5.2 : -18.6,
      heading: Math.PI, buoy: [home.x, home.z] };
    from.ascent = m.ropeAscent(from.y);
    const { duration } = from.ascent;
    const holds = new Map();
    const feet = [];
    const draw = (p,t) => c.draw(p, t, 1/60, p.pose ?? 1, 0);
    const gap = n => Math.hypot(point(n).x - home.x, point(n).z - home.z);
    for (let i = -30; i < duration * 60; i++) {
      const t = i / 60;
      const p = i < 0 ? from : { ...from, ...m.upRope(from, home, t) };
      draw(p,t);
      if (i < 0) {
        assert.equal(c.lastName, "Rope_Pull_Loop");
        near(c.lastTime, m.RETURN.pullStart);
        continue;
      }
      if (p.surfaceIn >= m.RETURN.settle + m.RETURN.crestRise) near(p.y, from.ascent.heightAt(t));
      near(c.actor.position.y, 0);
      if (t <= from.ascent.releaseAt) {
        assert.equal(c.lastName, "Rope_Pull_Loop");
        near(c.lastTime, from.ascent.pullTimeAt(t));
        near(p.release, 0);
        near(gap(c.root), 0.21 * KID_UNIT);
        let held = 0;
        c.equipment.palms.forEach((hand, side) => {
          const frame = p.pullTime * 60 - side * 24;
          const cycle = Math.floor((frame + 1e-8) / 48);
          if (frame - cycle * 48 > 26 + 1e-8) return;
          ++held;
          assert.ok(gap(hand) < 0.020);
          const key = 2 * cycle + side, pos = point(hand);
          if (!holds.has(key)) holds.set(key, []);
          for (const prev of holds.get(key)) {
            assert.ok(Math.abs(prev.y - pos.y) < 0.03);
            assert.ok(Math.hypot(prev.x - pos.x, prev.z - pos.z) < 0.03);
          }
          holds.get(key).push(pos);
        });
        assert.ok(held > 0);
        feet.push(c.root.worldToLocal(point(c.bones.foot_l)).z);
      } else {
        assert.equal(c.lastName, "Swim_Idle_Loop");
        if (p.y >= m.RETURN.releaseY + m.RETURN.clearRise) {
          near(p.release, 1);
          for (const hand of c.equipment.palms) assert.ok(gap(hand) > 0.8);
        }
      }
      const center = point(c.equipment.center);
      const buoyY = T.MathUtils.clamp(center.y, -0.125, 0.025);
      assert.ok(center.distanceTo(new T.Vector3(home.x, buoyY, home.z)) > 0.42 + CAPTAIN.radius * 1.32 * 1.016);
    }
    assert.ok(Math.max(...feet) - Math.min(...feet) > 0.10);
    const top = m.upRope(from, home, duration);
    const start = m.boardPlace(home, 0, duration);
    // Recheck the near side of the flag at the extreme roll that brings
    // its upper corner toward the large helmet, independently of game time.
    const flag = new T.Vector3(0.23, 0.94, 0);
    const loFlag = new T.Vector3(-0.25, -0.135, 0), hiFlag = new T.Vector3(0.25, 0.135, 0);
    for (let i = -30; i <= 40; i++) {
      const elapsed = i / 60, t = duration + elapsed;
      const p = i < 0 ? m.upRope(from, home, t) : m.boardPlace(home, elapsed, t);
      c.draw(p, t, i === -30 ? 0 : 1/60, 1, 0);
      const center = point(c.equipment.center);
      for (const height of [-0.125, -0.05, 0.025]) {
        const local = center.clone().sub(new T.Vector3(home.x, height, home.z))
          .applyAxisAngle(new T.Vector3(0, 0, 1), 0.06).sub(flag)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, 0.25);
        assert.ok(local.distanceTo(local.clone().clamp(loFlag, hiFlag)) > CAPTAIN.radius * 1.32 * 1.016);
      }
    }
    const swimStart = m.boardPlace(home, m.RETURN.breath + m.RETURN.turn, duration);
    near(swimStart.x, home.x + m.RETURN.surfaceX);
    near(swimStart.z, home.z + m.RETURN.surfaceZ);
    const peak = m.upRope(from, home, duration - m.RETURN.settle);
    near(peak.y - top.y, m.RETURN.crest);
    const lo = from.ascent.releaseAt - 1e-8;
    const held = m.upRope(from, home, lo);
    c.draw(held, lo, 0, 1, 0);
    near(held.y, home === HOME ? -2.6 : m.RETURN.releaseY);
    for (const size of [1, 1.32]) {
      const centerY = point(c.equipment.center).y;
      assert.ok(centerY + CAPTAIN.radius * size * 1.016 <= (home === HOME ? -.7 : -1));
      // The pull leans the head back. Keep the original root threshold,
      // and check both helmet sizes at that precise release pose.
      assert.ok(centerY + CAPTAIN.radius * size * 0.984 >= -1.45);
    }
    for (const k of ["x","y","z","heading"]) near(top[k], start[k]);
    const a = m.boatCamera(top, 10), b = m.boatCamera(start, 10);
    for (const key of ["eye", "look"]) a[key].forEach((n,i) => near(n, b[key][i]));
    near(a.fov, b.fov);
    near(a.near, b.near);
  }
});

test("the surface stroke leads into a single pull on the moving rail and cuts to sitting", async () => {
  const c = await setup();
  const { breath, turn, swim, rail, seated } = m.RETURN;
  assert.ok(rail >= 0.8 && rail <= 1);
  assert.ok(breath >= 0.3 && breath <= 0.4);
  near(BOAT.board, breath + turn + swim + rail + seated);
  near(BOAT.board - breath, 0.32 + 4/3 + 0.90 + 0.24);
  for (const home of [HOME, DEEP_BUOY]) {
    const steps = new Set(), clips = new Set();
    let prev;
    for (let i = 0; i <= Math.ceil(BOAT.board*60); i++) {
      const t = Math.min(BOAT.board, i / 60);
      const p = m.boardPlace(home, t, t);
      c.draw(p, t, i ? 1/60 : 0, p.pose, 0);
      steps.add(p.returnStage);
      clips.add(c.lastName);
      if (p.returnStage === "seated") {
        assert.equal(c.lastName, "Sitting_Idle_Loop");
        near(p.z, m.onDeck(home, t).z);
        continue;
      }
      assert.ok(point(c.equipment.center).y > 0.6);
      if (t < breath) {
        assert.equal(p.returnStage, "breath");
        near(p.surface, 0);
        near(p.x, home.x + m.RETURN.surfaceX + m.RETURN.flagGap);
        near(p.z, home.z + m.RETURN.surfaceZ);
        near(p.heading, -Math.PI / 2);
        assert.equal(c.lastName, "Swim_Idle_Loop");
      }
      if (p.returnStage !== "rail") assert.ok(point(c.bones.pelvis).y < 0);
      if (prev) assert.ok(p.z >= prev.z - 1e-9);
      if (p.returnStage === "rail") {
        near(p.heading, -Math.PI);
        near(p.railZ-p.z, m.RETURN.railGap);
        assert.equal(c.lastName, "Boat_Grab_Pull");
        near(c.action.time, p.railTime, 2e-6);
        near(c.actor.position.y, 0);
        if (p.railTime >= m.RETURN.catchTime) {
          const b = m.boatPlace(home,t);
          for (const hand of c.equipment.palms) {
            const h = point(hand).sub(new T.Vector3(b.x, b.y, b.z));
            h.applyAxisAngle(new T.Vector3(0,0,1), -b.roll);
            const rim = nearGunwale(h.x / BOAT.scale);
            assert.ok(h.x >= -0.36 * BOAT.length / 2 && h.x <= 0.54 * BOAT.length / 2);
            assert.ok(Math.hypot(h.y - rim.y * BOAT.scale, h.z - rim.z * BOAT.scale) < 0.072);
          }
        }
      }
      prev = p;
    }
    assert.deepEqual([...steps], ["breath","turn","swim","rail","seated"]);
    assert.ok(clips.has("Swim_Fwd_Short") && !clips.has("Sitting_Exit"));
    assert.equal(c.lastName, "Sitting_Idle_Loop");
    const hip = elapsed => {
      const t = breath + turn + swim + elapsed;
      c.draw(m.boardPlace(home,t,t), t, 0, 1, 0);
      assert.equal(c.lastName, "Boat_Grab_Pull");
      return c.tilt.worldToLocal(point(c.bones.pelvis)).multiplyScalar(CAPTAIN.scale);
    };
    const start = hip(0), end = hip(rail);
    near(end.y - start.y, 0.236 * KID_UNIT, 0.001);
    near(end.z - start.z, 0.094 * KID_UNIT, 0.001);
  }
});

test("a shallow grip precedes the lift and the head clears the water before the orbit", async () => {
  const c = await setup();
  for (const depth of [1.4,1.5,2.8,3.07,3.5,5,7.707,8]) {
    const from = { ...m.newSwimmer(), x:HOME.x,z:HOME.z-.95,y:-depth,heading:Math.PI,buoy:[HOME.x,HOME.z] };
    const a = from.ascent = m.ropeAscent(from.y);
    assert.ok(a.duration>=2 && a.releaseAt>=.32 && a.sideAt>a.releaseAt);
    const shot=m.boatCamera(m.upRope(from,HOME,0),10);
    let surfaced, drift=0;
    const grips=new Map();
    for(let i=0;i<a.duration*60;i++) {
      const t=i/60,p=m.upRope(from,HOME,t);
      c.draw(p,t,i?1/60:0,1,0);
      const center=point(c.equipment.center);
      if(center.y>=0) surfaced??=t;
      if(t<a.sideAt){
        near(p.x, HOME.x);
        assert.deepEqual(m.boatCamera(p,10).eye,shot.eye);
      }
      if(t>a.releaseAt)continue;
      c.equipment.palms.forEach((hand,side)=>{
        const frame=p.pullTime*60-side*24, cycle=Math.floor((frame+1e-8)/48);
        if(frame-cycle*48>26+1e-8)return;
        const pos=point(hand), key=2*cycle+side;
        if(!grips.has(key))grips.set(key,[]);
        for(const other of grips.get(key))drift=Math.max(drift,Math.abs(pos.y-other.y));
        grips.get(key).push(pos);
        assert.ok(Math.hypot(pos.x-HOME.x,pos.z-HOME.z)<.02);
      });
    }
    console.log({depth,duration:a.duration,release:a.releaseAt,surfaced,side:a.sideAt,drift});
    assert.ok(grips.size>0&&drift<.03&&surfaced+.1<a.sideAt);
  }
});
