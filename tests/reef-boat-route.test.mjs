import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js";
import { HOME, DEEP_BUOY, BoatRoute, SAIL_SPEED, nearestBuoy } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid18";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { boatPlace, reef, BOAT } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid18");
const { makeBoat } = await import("../site/studies/captain-dive/reef-boat.mjs?v=kid18");
const { T, makeBuoy } = await import("../site/studies/captain-dive/reef-world.mjs?v=kid18");
const { Parrot, FLIGHT } = await import("../site/studies/captain-dive/kid-parrot.mjs?v=kid18");
if (saved === undefined) delete globalThis.location;
else globalThis.location = saved;

test("the boat can reverse from its current position, pause, and reset", () => {
  const route = new BoatRoute(boatPlace);
  route.follow(DEEP_BUOY, 1.75);
  const { x, z } = route;
  route.follow(HOME, 0);
  assert.equal(route.target, HOME);
  assert.deepEqual([route.x, route.z], [x, z]);
  route.follow(HOME, .02);
  assert.ok(Math.hypot(route.x - x, route.z - z) <= SAIL_SPEED * .02 + 1e-9);
  route.follow(HOME, 5);
  assert.equal(route.moving, false);
  const berth = boatPlace(HOME, 0);
  assert.deepEqual([route.x, route.z, route.yaw], [berth.x, berth.z, 0]);
  route.follow(DEEP_BUOY, 1);
  route.reset();
  assert.equal(route.target, HOME);
  assert.equal(route.moving, false);
  assert.deepEqual([route.x, route.z], [berth.x, berth.z]);
});

test("a U-turn ends with the short rotation into the berth", () => {
  const route = new BoatRoute(boatPlace);
  const dt = .02;
  for (let i = 0; i < 72; i++) route.follow(DEEP_BUOY, dt);
  let angle = 0;
  for (let i = 0; route.moving && i < 120; i++) {
    const before = route.yaw;
    route.follow(HOME, dt);
    if (route.remaining < 5) {
      const delta = route.yaw - before;
      angle += Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    }
  }
  assert.equal(route.moving, false);
  assert.ok(angle > 0 && angle < Math.PI);
});

test("no oars or locks remain on the dinghy or its underwater outline", () => {
  const scene = new T.Scene();
  makeBoat(scene, [makeBuoy(scene, HOME, reef.bottom)]);
  const boat = scene.getObjectByName("Dinghy");
  const { position, color } = boat.geometry.attributes;
  // The two old handles and locking pins were baked into the coloured planks.
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const paint = tint.fromBufferAttribute(color, i).getHexString();
    assert.ok(paint !== "eba85e" && paint !== "54545c");
    // No orange blades above the painted stripe on the stern.
    if (paint === "f77939" && position.getX(i) < -1) assert.ok(position.getY(i) <= 0.31 + 0.11 + 1e-6);
  }
  const outline = scene.getObjectByName("Passing shadow").geometry;
  outline.computeBoundingBox();
  const { min, max } = outline.boundingBox;
  assert.ok(Math.max(-min.z, max.z) <= BOAT.beam / 2 + 1e-6);
  assert.ok(min.x < -BOAT.length / 2);
  boat.updateMatrixWorld(true);
  for (const name of ["Stern motor", "Propeller", "Bow lantern", "Guide lights"]) {
    const part = boat.getObjectByName(name);
    assert.equal(part.parent, boat);
    const box = new T.Box3().setFromObject(part);
    assert.ok(Math.max(-box.min.z, box.max.z) < BOAT.beam / 2);
    if (name === "Stern motor") assert.ok(box.max.x < -BOAT.length * 0.45 && box.min.y < 0);
    if (name === "Bow lantern") assert.ok(box.min.x > BOAT.length * 0.40 && box.min.y > 0);
  }
});

test("the lamp, drive band, wake and one underwater glint switch with motion", () => {
  const scene = new T.Scene(), route = new BoatRoute(boatPlace);
  const draw = makeBoat(scene, [HOME, DEEP_BUOY].map(h => makeBuoy(scene,h,reef.bottom)));
  const boat = scene.getObjectByName("Dinghy"), light = boat.getObjectByName("Guide lights");
  const glint = scene.getObjectByName("Motor glint");
  const wakes = boat.children.filter(c => c.name === "Motor wake");
  assert.equal(wakes.length, 2);
  light.geometry.computeBoundingBox();
  assert.ok(light.geometry.boundingBox.min.x < -2 && light.geometry.boundingBox.max.x > 1.8);
  let dim;
  for (const dt of [0,1,0.25,10]) {
    if (dt) route.follow(DEEP_BUOY, dt);
    const p = { x: route.x, z: route.z, y: 0 };
    draw(p, route.age, null, route);
    assert.ok(boat.visible && !glint.visible && wakes.every(w => w.visible === route.moving));
    if (!dt) dim = light.material.color.clone();
    if (route.moving) assert.ok(light.material.color.g > dim.g && light.material.color.r > dim.r);
    else assert.ok(light.material.color.equals(dim));
    p.y = -5;
    draw(p, route.age, null, route);
    assert.ok(!boat.visible && glint.parent.visible);
    assert.equal(glint.visible, route.moving);
    p.rope = 0.1;
    draw(p, route.age, null, route);
    assert.ok(boat.visible && !glint.parent.visible && !glint.visible);
  }
  assert.ok(!route.moving);
});

test("three buoys share one hull, a single mooring and one flying parrot", async () => {
  const middle = { x: 7, z: -20 };
  const homes = [HOME, middle, DEEP_BUOY];
  assert.equal(nearestBuoy({ x: 2.5, z: -7 }, homes), HOME);
  assert.equal(nearestBuoy({ x: 2.5, z: -7.01 }, homes), middle);
  const route = new BoatRoute(boatPlace, homes);
  const scene = new T.Scene();
  const buoys = homes.map(h => makeBuoy(scene, h, reef.bottom));
  const draw = makeBoat(scene, buoys);
  const hull = scene.getObjectByName("Dinghy"), line = scene.getObjectByName("Mooring");
  const shade = scene.getObjectByName("Passing shadow");
  const bytes = await readFile(new URL("../site/studies/faceted-habitat/runtime/assets/pirate/parrot-ernest.glb", import.meta.url));
  const loader = new GLTFLoader().register(() => ({ name: "noTexture", loadTexture: () => Promise.resolve(null) }));
  const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "");
  const bird = new Parrot(scene, buoys, asset);
  let t = 0;
  for (const goal of [middle, DEEP_BUOY, HOME, DEEP_BUOY, middle, HOME]) {
    const dt = 1 / 60;
    let ticks = 0;
    const phases = new Set();
    do {
      const { x, z } = route;
      route.follow(goal, dt);
      assert.equal(route.target, goal);
      assert.ok(Math.hypot(route.x - x, route.z - z) <= SAIL_SPEED * dt + 1e-9);
      t += dt;
      for (const b of buoys) b.update(t);
      // Check the line at the surface and the shadow underwater.
      const p = { x: route.x, z: route.z, y: 0 };
      draw(p, t, null, route);
      assert.equal(hull.visible, true);
      assert.equal(line.visible, !route.moving);
      assert.deepEqual(scene.children.filter(child => child.name === "Dinghy"), [hull]);
      assert.deepEqual(hull.position.toArray(), [route.x, boatPlace(goal, t).y, route.z]);
      p.y = -4;
      draw(p, t, null, route);
      assert.ok(shade.visible);
      assert.equal(shade.getObjectByName("Motor glint").visible, route.moving);
      assert.deepEqual([shade.position.x, shade.position.z], [route.x, route.z]);
      bird.draw(p, t, route);
      phases.add(bird.state.phase);
      assert.ok(++ticks < 640);
    } while (route.moving);
    const berth = boatPlace(goal, t);
    assert.deepEqual([route.x, route.z, route.yaw], [berth.x, berth.z, 0]);
    assert.deepEqual([...phases], ["takeoff", "flight", "landing", "perch"]);
    const { float } = buoys.find(b => b.home === goal);
    const feet = float.localToWorld(new T.Vector3(...FLIGHT.buoy));
    assert.ok(feet.distanceTo(bird.root.position) < 1e-7);
  }
});
