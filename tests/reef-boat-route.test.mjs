import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js";
import { HOME, DEEP_BUOY, BoatRoute, SAIL_SPEED, nearestBuoy } from "../site/studies/captain-dive/reef-buoys.mjs";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { boatPlace, reef } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid4");
const { makeBoat } = await import("../site/studies/captain-dive/reef-boat.mjs?v=kid4");
const { T, makeBuoy } = await import("../site/studies/captain-dive/reef-world.mjs?v=kid4");
const { Parrot, FLIGHT } = await import("../site/studies/captain-dive/kid-parrot.mjs?v=kid4");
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

test("three buoys share one hull, a single mooring and one flying parrot", async () => {
  const middle = { x: 7, z: -20 };
  const homes = [HOME, middle, DEEP_BUOY];
  assert.equal(nearestBuoy({ x: 3.5, z: -7 }, homes), HOME);
  assert.equal(nearestBuoy({ x: 3.5, z: -7.01 }, homes), middle);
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
      assert.equal(shade.visible, route.moving);
      if (shade.visible) assert.deepEqual([shade.position.x, shade.position.z], [route.x, route.z]);
      bird.draw(p, t, route);
      phases.add(bird.state.phase);
      assert.ok(++ticks < 400);
    } while (route.moving);
    const berth = boatPlace(goal, t);
    assert.deepEqual([route.x, route.z, route.yaw], [berth.x, berth.z, 0]);
    assert.deepEqual([...phases], ["takeoff", "flight", "landing", "perch"]);
    const { float } = buoys.find(b => b.home === goal);
    const feet = float.localToWorld(new T.Vector3(...FLIGHT.buoy));
    assert.ok(feet.distanceTo(bird.root.position) < 1e-7);
  }
});
