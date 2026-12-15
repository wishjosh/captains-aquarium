import test from "node:test";
import assert from "node:assert/strict";
import { stickAxes, stickCenter, nearWand } from "../site/studies/captain-dive/reef-controls.mjs";

test("the floating stick preserves the fixed stick's sensitivity and direction", () => {
  assert.deepEqual(stickAxes(0, 0), { length: 0, x: 0, z: 0 });
  assert.deepEqual(stickAxes(0, -17.5), { length: 17.5, x: 0, z: -0.5 });
  for (const length of [35, 70, 350]) {
    assert.deepEqual(stickAxes(-0.6 * length, 0.8 * length), { length, x: -0.6, z: 0.8 });
  }
});

test("only the drawing is clamped at the four edges", () => {
  for (const [w,h] of [[320,568],[390,844],[844,390]]) {
    for (const x of [0, w/2, w]) for (const y of [0, h/2, h]) {
      const center = stickCenter(x, y, w, h);
      assert.ok(Math.min(center.x, center.y, w-center.x, h-center.y) >= 56);
    }
    assert.deepEqual(stickCenter(w/2,h/2,w,h), { x:w/2, y:h/2 });
  }
});

test("wand clearance includes twelve pixels outside the circular hit area", () => {
  const box = { left: 150, top: 715, width: 90 };
  for (const [x,y] of [[195,760],[252,760],[195,703],[235,800]]) {
    assert.ok(nearWand(x,y,box));
  }
  assert.ok(!nearWand(253,760,box));
  assert.ok(!nearWand(236,801,box));
});
