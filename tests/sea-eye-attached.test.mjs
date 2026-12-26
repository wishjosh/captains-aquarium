// While a creature swims, each eye keeps its place on the head: it neither lifts off nor sinks in.
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { createGurnard } from "../site/studies/faceted-habitat/gurnard-model.mjs";
import { createCatshark } from "../site/studies/faceted-habitat/catshark-model.mjs";
import { createStingray } from "../site/studies/faceted-habitat/stingray-model.mjs";
import { createTurtle } from "../site/studies/captain-dive/far-turtle.mjs?v=kid46";
import { createDolphin } from "../site/studies/captain-dive/far-dolphin.mjs?v=kid46";

// A vertex as it is drawn: morph targets added, then the mesh's place in the creature.
function point(mesh, i, out) {
  const g = mesh.geometry;
  out.fromBufferAttribute(g.attributes.position, i);
  const morphs = g.morphAttributes.position, v = new T.Vector3();
  if (morphs) morphs.forEach((m, k) => out.addScaledVector(v.fromBufferAttribute(m, i), mesh.morphTargetInfluences[k]));
  return mesh.localToWorld(out);
}
function gaps(root, eyes, anchors) {
  root.updateMatrixWorld(true);
  const centre = new T.Vector3(), v = new T.Vector3();
  return eyes.geometry.userData.eyeRanges.map(([start, end], e) => {
    centre.set(0, 0, 0);
    for (let i = start; i < end; i++) centre.add(point(eyes, i, v));
    centre.divideScalar(end - start);
    if (!anchors[e]) {
      // The three nearest head vertices at rest are the places the eye must keep its distance from.
      const all = [];
      root.traverse(mesh => { if (!mesh.isMesh || mesh === eyes) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) all.push([point(mesh, i, v).distanceTo(centre), mesh, i]); });
      anchors[e] = all.sort((a, b) => a[0] - b[0]).slice(0, 3);
    }
    return anchors[e].map(([, mesh, i]) => point(mesh, i, v).distanceTo(centre));
  });
}
function holds(name, root, step, slack = .04) {
  const eyes = root.getObjectByName("eyes"), anchors = [];
  assert.ok(eyes, `${name} has an eye mesh`);
  const box = new T.Box3(), v = new T.Vector3(), [start, end] = eyes.geometry.userData.eyeRanges[0];
  for (let i = start; i < end; i++) box.expandByPoint(point(eyes, i, v));
  const size = box.getSize(new T.Vector3()).length();
  step(0);
  const rest = gaps(root, eyes, anchors);
  let worst = 0;
  for (let t = .05; t < 3; t += .05) {
    step(t);
    gaps(root, eyes, anchors).forEach((eye, e) => eye.forEach((d, k) => { worst = Math.max(worst, Math.abs(d - rest[e][k]) / size); }));
  }
  assert.ok(worst < slack, `${name}: an eye moved ${(worst * 100).toFixed(1)}% of its size against the head`);
}

test("the gurnard's eyes stay on its head through the swim and with the fins spread", () => {
  const fish = createGurnard();
  holds("gurnard", fish, t => { fish.userData.setSpread(t % 1); fish.userData.setTime(t); });
  fish.userData.dispose();
});
test("the catshark's eyes stay on its head while the body bends and turns", () => {
  const shark = createCatshark();
  holds("catshark", shark, t => { shark.userData.setTurn(Math.sin(t * 2)); shark.userData.setTime(t); });
  shark.userData.dispose();
});
test("the stingray's eyes stay on the disc while the wings beat", () => {
  const ray = createStingray();
  holds("stingray", ray, t => { ray.userData.setTurn(Math.sin(t * 2)); ray.userData.setTime(t); });
  ray.userData.dispose();
});
test("the turtle's eyes stay on its head while it strokes and turns", () => {
  const turtle = createTurtle(T);
  holds("turtle", turtle.root, t => turtle.update(t, .05, { speed: 1, turn: Math.sin(t * 2), pitch: .2 * Math.sin(t) }));
});
test("the dolphin's eyes stay on its head through the tail stroke and a leap", () => {
  const dolphin = createDolphin(T);
  holds("dolphin", dolphin.root, t => dolphin.update(t, .05, { speed: 1, turn: Math.sin(t * 2), leap: t % 1 }));
});
