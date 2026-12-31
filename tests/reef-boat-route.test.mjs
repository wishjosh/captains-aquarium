import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "../site/studies/faceted-habitat/runtime/vendor/GLTFLoader.js";
import { HOME, MIDDLE_BUOY, DEEP_BUOY, BUOYS, BoatRoute, SAIL, SAIL_SPEED, nearestBuoy, settleSway } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid71";
import { sailingSignal } from "../site/studies/captain-dive/reef-boat-light.mjs?v=kid71";

const saved = globalThis.location;
globalThis.location = { search: "?who=kid" };
const { boatPlace, reef, BOAT } = await import("../site/studies/captain-dive/reef-motion.mjs?v=kid71");
const { makeBoat, setBuoyAboard } = await import("../site/studies/captain-dive/reef-boat.mjs?v=kid71");
const { T, makeBuoy } = await import("../site/studies/captain-dive/reef-world.mjs?v=kid71");
const { Parrot, FLIGHT } = await import("../site/studies/captain-dive/kid-parrot.mjs?v=kid71");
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
  for (let i = 0; route.moving && i < 12 * 60; i++) route.follow(HOME, 1 / 60);
  assert.equal(route.moving, false);
  const berth = boatPlace(HOME, 0);
  assert.deepEqual([route.x, route.z, route.yaw], [berth.x, berth.z, 0]);
  route.follow(DEEP_BUOY, 1);
  route.reset();
  assert.equal(route.target, HOME);
  assert.equal(route.moving, false);
  assert.deepEqual([route.x, route.z], [berth.x, berth.z]);
});

test("a U-turn keeps its way round a wide circle and runs straight into the berth", () => {
  const route = new BoatRoute(boatPlace);
  const dt = .02;
  for (let i = 0; i < 150; i++) route.follow(DEEP_BUOY, dt);
  const speed = route.speed;
  assert.ok(speed > 12);
  let turned = 0, last = 0, slowest = Infinity;
  for (let i = 0; route.moving && i < 600; i++) {
    const before = route.yaw;
    route.follow(HOME, dt);
    const delta = Math.abs(Math.atan2(Math.sin(route.yaw - before), Math.cos(route.yaw - before)));
    turned += delta;
    if (i === 0) assert.ok(Math.abs(route.speed - speed) < .5);
    if (route.remaining < 4) last += delta;
    else slowest = Math.min(slowest, route.speed);
  }
  assert.equal(route.moving, false);
  // It never stops to turn, and the last lengths are straight.
  assert.ok(slowest > 4, `slowest ${slowest}`);
  assert.ok(turned > Math.PI * .9 && last < .12, `turned ${turned}, last ${last}`);
});

// Speed along the keel, sideways drift and turning, frame by frame.
function log(route, goals, hz, seconds = 45) {
  const dt = 1 / hz, rows = [];
  let t = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const { x, z, yaw } = route;
    t += dt;
    route.follow(goals(t), dt);
    const mid = (route.yaw + yaw) / 2, vx = (route.x - x) / dt, vz = (route.z - z) / dt;
    rows.push({ t, x: route.x, z: route.z, v: vx * Math.cos(mid) - vz * Math.sin(mid), side: vx * Math.sin(mid) + vz * Math.cos(mid),
      w: Math.atan2(Math.sin(route.yaw - yaw), Math.cos(route.yaw - yaw)) / dt, drive: route.drive, eta: route.eta, moving: route.moving });
    if (!route.moving && rows.length > 2 && !rows.at(-2).moving) break;
  }
  const worst = { kick: 0, swing: 0, side: 0, gap: Infinity, lamp: 0, top: 0, turn: 0 };
  for (let i = 2; i < rows.length; i++) {
    const a = rows[i - 2], b = rows[i - 1], c = rows[i];
    // Change of acceleration and of the rate of turn from one frame to the next.
    worst.kick = Math.max(worst.kick, Math.abs(c.v - 2 * b.v + a.v) / dt);
    worst.swing = Math.max(worst.swing, Math.abs(c.w - b.w));
    worst.side = Math.max(worst.side, Math.abs(c.side));
    worst.lamp = Math.max(worst.lamp, Math.abs(c.drive - b.drive));
    worst.top = Math.max(worst.top, c.v);
    worst.turn = Math.max(worst.turn, Math.abs(c.w));
  }
  for (const row of rows) for (const b of BUOYS) worst.gap = Math.min(worst.gap, Math.hypot(row.x - b.x, row.z - b.z));
  return { rows, worst, seconds: rows.filter(row => row.moving).length * dt };
}

test("the dinghy gathers way, rounds its turns and glides in, the same at 60 and 30 frames", () => {
  for (const [from, to] of [[HOME, MIDDLE_BUOY], [MIDDLE_BUOY, HOME], [MIDDLE_BUOY, DEEP_BUOY], [DEEP_BUOY, MIDDLE_BUOY], [HOME, DEEP_BUOY], [DEEP_BUOY, HOME]]) {
    const times = [];
    for (const hz of [60, 30]) {
      const route = new BoatRoute(boatPlace);
      route.reset(false, from);
      const { rows, worst, seconds } = log(route, () => to, hz);
      times.push(seconds);
      assert.equal(route.moving, false);
      assert.deepEqual([route.x, route.z, route.yaw], [boatPlace(to, 0).x, boatPlace(to, 0).z, 0]);
      // No frame where the push or the swing of the bow breaks off.
      assert.ok(worst.kick < 1.2 * 60 / hz, `push changes by ${worst.kick} in a frame at ${hz}`);
      assert.ok(worst.swing < .30 * 60 / hz, `swing changes by ${worst.swing} in a frame at ${hz}`);
      assert.ok(worst.lamp < .05 * 60 / hz);
      // It goes where the bow points, never faster than the cruise, and clear of the floats.
      assert.ok(worst.side < .12 * 60 / hz, `sideways ${worst.side}`);
      assert.ok(worst.top <= SAIL_SPEED && worst.turn < 2.75);
      assert.ok(worst.gap > 2.8, `gap ${worst.gap}`);
      // About two seconds to gather way and three to lose it.
      const at = s => rows[Math.round(s * hz) - 1].v;
      assert.ok(at(.5) < 5 && at(2) > 9 && at(seconds - 2.2) > at(seconds - 1.1) && at(seconds - 1.1) > at(seconds - .3));
      assert.ok(at(seconds - .3) < 1.6 && at(seconds - 3) > 6);
      // The remaining seconds count down to the stop.
      for (const row of rows) if (row.moving) assert.ok(Math.abs(row.eta - (seconds - row.t)) < 1.5 / hz);
    }
    assert.ok(Math.abs(times[0] - times[1]) < 1 / 30 + 1e-9);
    if (from === HOME && to === MIDDLE_BUOY) assert.ok(times[0] > 7 && times[0] < 8, `first to middle ${times[0]}`);
    assert.ok(times[0] < 10.7);
  }
});

test("a new goal on the way keeps the speed, swings wide and stays clear of the floats", () => {
  const legs = [[HOME, MIDDLE_BUOY], [MIDDLE_BUOY, DEEP_BUOY], [HOME, DEEP_BUOY], [DEEP_BUOY, HOME], [MIDDLE_BUOY, HOME], [DEEP_BUOY, MIDDLE_BUOY]];
  for (const hz of [60, 30]) for (const [from, to] of legs) for (let k = 1; k <= 13; k++) {
    const turnAt = k * .81 - (hz === 30 ? .27 : 0);
    const route = new BoatRoute(boatPlace);
    route.reset(false, from);
    const { rows, worst } = log(route, t => t < turnAt ? to : from, hz);
    const note = `${BUOYS.indexOf(from)} to ${BUOYS.indexOf(to)}, back at ${turnAt.toFixed(2)}, ${hz} frames`;
    assert.equal(route.moving, false, note);
    assert.equal(route.target, rows.at(-1).t < turnAt ? to : from, note);
    assert.ok(rows.at(-1).t < turnAt + 12.2, note);
    assert.ok(worst.kick < 4 * 60 / hz, `push changes by ${worst.kick}: ${note}`);
    assert.ok(worst.swing < .62 * 60 / hz, `swing changes by ${worst.swing}: ${note}`);
    assert.ok(worst.lamp < .06 * 60 / hz, note);
    // Half the beam and the float need 1.87 from the keel line.
    assert.ok(worst.gap > 2.2, `gap ${worst.gap}: ${note}`);
  }
});

test("a hull that has only just cast off backs into its berth", () => {
  for (const hz of [60, 30]) {
    const route = new BoatRoute(boatPlace), berth = boatPlace(HOME, 0);
    const { rows, worst } = log(route, t => t < .3 ? MIDDLE_BUOY : HOME, hz);
    assert.equal(route.moving, false);
    assert.deepEqual([route.x, route.z, route.yaw], [berth.x, berth.z, 0]);
    assert.ok(rows.at(-1).t < 3.2 && worst.kick < 4 * 60 / hz);
    assert.ok(rows.every(row => Math.hypot(row.x - berth.x, row.z - berth.z) < 2.5));
    // A second change of mind waits for the stop, then the hull sets out.
    route.follow(MIDDLE_BUOY, .3);
    route.follow(HOME, .1);
    assert.ok(route.passage.astern);
    route.follow(MIDDLE_BUOY, .1);
    assert.equal(route.target, HOME);
    for (let i = 0; i < 4 * hz && route.target === HOME; i++) route.follow(MIDDLE_BUOY, 1 / hz);
    assert.equal(route.target, MIDDLE_BUOY);
    assert.ok(Math.hypot(route.x - berth.x, route.z - berth.z) < .05);
  }
});

test("after the stop the hull rocks for a moment and comes to rest", () => {
  const route = new BoatRoute(boatPlace);
  assert.deepEqual(settleSway(route.settle), { yaw: 0, pitch: 0 });
  for (let i = 0; i < 9 * 60; i++) route.follow(MIDDLE_BUOY, 1 / 60);
  assert.equal(route.moving, false);
  assert.ok(route.settle > 0 && route.settle < 1.2);
  let most = 0, before = settleSway(0);
  assert.deepEqual(before, { yaw: 0, pitch: 0 });
  for (let s = 1 / 60; s < SAIL.settle + .1; s += 1 / 60) {
    const now = settleSway(s);
    most = Math.max(most, Math.abs(now.yaw));
    assert.ok(Math.abs(now.yaw - before.yaw) < .004 && Math.abs(now.pitch - before.pitch) < .004);
    before = now;
  }
  assert.ok(most > .015 && most < .05);
  assert.deepEqual(settleSway(SAIL.settle), { yaw: 0, pitch: 0 });
  // A pause adds no time; a reload starts at rest in the berth.
  const { settle } = route;
  route.follow(MIDDLE_BUOY, 0);
  assert.equal(route.settle, settle);
  route.reset(false, MIDDLE_BUOY);
  assert.deepEqual(settleSway(route.settle), { yaw: 0, pitch: 0 });
  assert.deepEqual([route.x, route.z, route.speed, route.drive], [boatPlace(MIDDLE_BUOY, 0).x, boatPlace(MIDDLE_BUOY, 0).z, 0, 0]);
  // A restored dive brings the boat over in one long step: it is in its berth, at rest and not rocking.
  const restored = new BoatRoute(boatPlace);
  restored.follow(DEEP_BUOY, 20);
  assert.equal(restored.moving, false);
  assert.deepEqual(settleSway(restored.settle), { yaw: 0, pitch: 0 });
  assert.deepEqual([restored.x, restored.z, restored.yaw, restored.speed], [boatPlace(DEEP_BUOY, 0).x, boatPlace(DEEP_BUOY, 0).z, 0, 0]);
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
  for (const name of ["Stern motor", "Steering cradle", "Bow lantern", "Guide lights"]) {
    const part = boat.getObjectByName(name);
    assert.equal(part.parent, boat);
    const box = new T.Box3().setFromObject(part);
    assert.ok(Math.max(-box.min.z, box.max.z) < BOAT.beam / 2);
    if (name === "Stern motor") assert.ok(box.min.x < -BOAT.length / 2 && box.min.y < 0);
    if (name === "Steering cradle") assert.ok(box.min.x < -BOAT.length / 2 && part.getObjectByName("Buoy pilot"));
    if (name === "Bow lantern") assert.ok(box.min.x > BOAT.length * 0.35 && box.min.y > 0);
  }
});

test("the lamps, foam trail and one underwater glint follow the passage", () => {
  const scene = new T.Scene(), route = new BoatRoute(boatPlace);
  const draw = makeBoat(scene, [HOME, DEEP_BUOY].map(h => makeBuoy(scene,h,reef.bottom)));
  const boat = scene.getObjectByName("Dinghy"), light = boat.getObjectByName("Guide lights");
  const glint = scene.getObjectByName("Motor glint");
  const trail = scene.getObjectByName("Foam trail"), belt = scene.getObjectByName("Hull foam");
  const pilot = boat.getObjectByName("Buoy pilot"), cradle = boat.getObjectByName("Pilot seat");
  light.geometry.computeBoundingBox();
  assert.ok(light.geometry.boundingBox.min.x > 1.25 && light.geometry.boundingBox.max.x < 1.8);
  let dim, t = 0;
  for (const dt of [0,1,0.25,10]) {
    t += dt;
    if (dt) route.follow(DEEP_BUOY, dt);
    const p = { x: route.x, z: route.z, y: 0 };
    draw(p, t, null, route);
    assert.ok(boat.visible && !glint.visible && belt.visible && trail.visible === route.moving);
    if (!dt) dim = light.material.color.clone();
    if (route.moving) assert.ok(light.material.color.g > dim.g && light.material.color.r > dim.r);
    else assert.ok(light.material.color.equals(dim));
    p.y = -5;
    draw(p, t, null, route);
    assert.ok(!boat.visible && glint.parent.visible);
    assert.ok(glint.visible && !belt.visible && trail.visible === route.moving);
    p.rope = 0.1;
    draw(p, t, null, route);
    assert.ok(boat.visible && !glint.parent.visible && !glint.visible);
  }
  assert.ok(!route.moving);
  setBuoyAboard(scene, false);
  assert.ok(!pilot.visible && cradle.visible);
  route.follow(HOME, 1);
  for (const t of [0.35, 1.13]) {
    draw({ x: route.x, y: -3, z: route.z }, t, null, route);
    assert.ok(Math.abs(glint.material.opacity - (0.24 + 0.73 * sailingSignal(t))) < 1e-8);
  }
  setBuoyAboard(scene, true);
  assert.ok(pilot.visible);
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
      assert.ok(shade.getObjectByName("Motor glint").visible);
      assert.ok(Math.abs(shade.material.opacity - (0.24 + 0.32 * (route.moving ? route.drive : 0))) < 1e-9);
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
