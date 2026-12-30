import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { moonlight } from "../site/studies/captain-dive/yaeyama3-night.mjs?v=kid66";
import { carryLamp, GRANDFATHER, LAMP, lantern, shoreLamp } from "../site/studies/captain-dive/yaeyama3-lantern.mjs?v=kid66";
import { bottom, TIDE } from "../site/studies/captain-dive/yaeyama-sea.mjs?v=kid66";

test("Night keeps the original material hooks, even after a new animal enters, and returns daylight intact", () => {
  const scene = new T.Scene(), tide = { value: 2 }, lights = moonlight(scene, tide);
  const fish = new T.Mesh(), material = fish.material;
  const colour = s => { s.uniforms.tide = tide; }, key = () => "fish";
  material.onBeforeCompile = colour;
  material.customProgramCacheKey = key;
  assert.equal(scene.children.length, 0);
  lights.season("night");
  const man = scene.getObjectByName("grandfather");
  assert.ok(man?.parent.visible);
  lights.prepare();
  scene.add(fish);
  lights.lamp = { x: 3, z: 7, y: 1, reach: 4, warm: .75 };
  lights.prepare();
  const compiled = { uniforms: {}, vertexShader: "#include <project_vertex>", fragmentShader: "#include <opaque_fragment>" };
  material.onBeforeCompile(compiled);
  assert.equal(compiled.uniforms.tide, tide);
  assert.equal(compiled.uniforms.warmth.value, .75);
  assert.deepEqual(compiled.uniforms.handLight.value.toArray(), [3, 1, 7, .25]);
  assert.match(compiled.vertexShader, /instanceMatrix/);
  const wrapped = material.onBeforeCompile;
  lights.season("moon");
  lights.lamp = 0;
  lights.prepare();
  assert.equal(material.onBeforeCompile, wrapped);
  assert.equal(compiled.uniforms.warmth.value, 0);
  assert.equal(compiled.uniforms.highMoon.value, 1);
  assert.equal(man.parent.visible, false);
  lights.season("late");
  assert.equal(lights.active, false);
  assert.equal(material.onBeforeCompile, colour);
  assert.equal(material.customProgramCacheKey, key);
  lights.season("night");
  assert.equal(scene.getObjectByName("grandfather"), man);
});

test("The cap of the lantern comes down over the glass as its light goes, and the light goes with it", () => {
  const lamp = lantern(), part = name => lamp.getObjectByName(name), cap = part("lantern-cap"), air = part("lantern-air"), glass = part("lantern-glass");
  const under = node => new T.Box3().setFromObject(node, true).min.y;
  assert.equal(glass.material.userData.shines, true);
  let last = 1;
  for (const power of [1, .75, .36, .1, 0]) {
    lamp.userData.update(1 / 60, power);
    assert.equal(air.material.uniforms.strength.value, power);
    assert.equal(air.visible, power > 0);
    assert.equal(cap.visible, power < 1);
    if (power < 1) assert.ok(under(cap) < last, "lower than before");
    last = power < 1 ? under(cap) : 1;
  }
  assert.ok(under(cap) < under(glass), "closed, the cap hides all of the glass");
  lamp.userData.update(1 / 60, .5);
  assert.equal(air.material.uniforms.strength.value, .5);
  lamp.userData.dispose();
});

// A captain of a few joints: enough to hold a lamp.
function holder(x, z) {
  const root = new T.Group(), upper = new T.Group(), lower = new T.Group(), hand = new T.Group();
  root.add(upper);
  upper.add(lower);
  lower.add(hand);
  upper.position.set(-.3, 1.2, 0);
  lower.position.set(-.2, -.1, .2);
  hand.position.set(-.1, -.1, .3);
  root.position.set(x, bottom(x, z), z);
  root.updateMatrixWorld(true);
  return { root, bones: { upperarm_r: upper, lowerarm_r: lower }, equipment: { palms: [new T.Group(), hand] }, body: { count: 0, reach() {} } };
}

test("The light goes round the captain softly when he turns about, and is where the lamp is once he stands", () => {
  const view = { scene: new T.Scene(), lamp: 0, level: TIDE.low, stood: null, stands(i, at) { this.stood = [i, at]; } }, rig = holder(0, 11), held = carryLamp(view, rig), dt = 1 / 60;
  const go = (seconds, warm = 1, each) => { for (let t = 0; t < seconds; t += dt) { rig.root.updateMatrixWorld(true); held.release(); held.draw(1, dt, false, warm); each?.(); } };
  const away = () => { const from = held.lamp.userData.light(); return Math.hypot(from.x - view.lamp.x, from.z - view.lamp.z); };
  go(dt);
  assert.ok(away() < 1e-6, "from its first picture the light is by him, and does not come over the sand from elsewhere");
  assert.deepEqual([view.lamp.warm, view.lamp.reach], [1, LAMP.walk]);
  assert.equal(view.stood[0], 0);
  assert.ok(view.stood[1].x === 0 && view.stood[1].z === 11 && view.stood[1].h > 1);
  rig.root.rotation.y = 3; // about at once
  let last = { ...view.lamp }, most = 0, near = 9;
  go(1.2, 1, () => { most = Math.max(most, Math.hypot(view.lamp.x - last.x, view.lamp.z - last.z)); near = Math.min(near, Math.hypot(view.lamp.x, view.lamp.z - 11)); last = { ...view.lamp }; });
  assert.ok(most < .35, "in one picture it moves " + most.toFixed(2));
  assert.ok(near > .3, "it goes round him, not through him: " + near.toFixed(2));
  assert.ok(away() < .03);
  go(dt, .5);
  assert.ok(view.lamp.warm === .5 && view.lamp.reach < LAMP.walk * .8, "half covered, it reaches less far");
  held.release();
  assert.ok(rig.bones.upperarm_r.quaternion.equals(new T.Quaternion()), "the arm is given back to his walk");
});

test("Held up over the lip of the pool the lantern stands upright on his palm, and never upside down", () => {
  const view = { scene: new T.Scene(), lamp: 0, level: TIDE.low, stands() {} }, rig = holder(0, 11), held = carryLamp(view, rig);
  const hand = rig.equipment.palms[1], palm = new T.Vector3(), foot = () => new T.Box3().setFromObject(held.lamp.getObjectByName("lantern-brass"), true);
  for (const deep of [0, .6, 1.2, 1.8]) {
    rig.root.position.y = bottom(0, 11) - deep;
    rig.root.updateMatrixWorld(true);
    held.draw(0, 1 / 60, true, 1);
    hand.getWorldPosition(palm);
    assert.ok(new T.Vector3(0, 1, 0).applyQuaternion(held.lamp.quaternion).y > .99);
    if (!deep) assert.ok(foot().max.y < palm.y + .1, "it hangs from his hand");
    if (deep > 1.7) assert.ok(foot().min.y > palm.y - .1, "it stands on his palm");
    held.release();
  }
});

test("Grandfather stands on dry sand at the edge of the low water, and his light is over it", () => {
  const light = new T.Vector4(), shore = shoreLamp(light), ground = bottom(GRANDFATHER.x, GRANDFATHER.z);
  assert.ok(Math.abs(ground - TIDE.low) < .3 && bottom(GRANDFATHER.x, GRANDFATHER.z - 2.5) < TIDE.low);
  assert.ok(Math.hypot(light.x - GRANDFATHER.x, light.z - GRANDFATHER.z) < 1.2 && light.y > ground + .8 && light.y < ground + 2);
  assert.ok(1 / light.w >= 3 && 1 / light.w <= 5);
  assert.ok(shore.getObjectByName("grandfather") && shore.getObjectByName("hand-lantern"));
});
