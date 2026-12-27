import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js";
import { toScreen, BEYOND } from "../site/studies/captain-dive/reef-project.mjs";

const above = (x, z) => {
  const eye = new T.PerspectiveCamera(50, 412 / 915, .1, 200);
  eye.position.set(x, 9, z + 7);
  eye.lookAt(x, 0, z - 2);
  eye.updateMatrixWorld();
  return eye;
};
const turn = (from, to, eye) => {
  const a = toScreen(new T.Vector3(...from), eye).clone(), b = toScreen(new T.Vector3(...to), eye);
  return Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI;
};

test("the arrow to a goal never flips as the captain swims away from it", () => {
  for (const x of [-12, 0, 12]) for (let z = -84; z <= -30; z += 1.5) {
    const home = turn([x, 0, z], [x, 0, -20], above(x, z)), out = turn([x, 0, z], [x, 0, -140], above(x, z));
    assert.ok(Math.abs(home) > 170, `shoreward at ${x},${z}: ${home}`);
    assert.ok(Math.abs(out) < 10, `seaward at ${x},${z}: ${out}`);
  }
});
test("a goal behind and to one side stays on that side, off the screen", () => {
  const eye = above(0, -80), left = turn([0, 0, -80], [-25, 0, -30], eye), right = turn([0, 0, -80], [25, 0, -30], eye);
  assert.ok(left < -90 && right > 90, `${left} ${right}`);
  const at = toScreen(new T.Vector3(3, 0, -30), eye);
  assert.ok(Math.abs(Math.hypot(at.x, at.y) - BEYOND) < 1e-6);
});
test("in front of the camera nothing changes", () => {
  const eye = above(0, -40), p = new T.Vector3(2, 0, -45), q = p.clone().project(eye);
  toScreen(p, eye);
  assert.ok(p.distanceTo(q) < 1e-9);
});
