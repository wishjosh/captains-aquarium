import test from "node:test";
import assert from "node:assert/strict";
import { SHADOW_GAP, layShadow } from "../site/studies/captain-dive/reef-world.mjs?v=kid67";
import { bottom } from "../site/studies/captain-dive/reef-sea.mjs?v=kid67";

// Lays a shadow and returns the places of its rim and middle.
function laid(bed, at, length, width, heading) {
  let m;
  const mesh = { matrix: { set: (...row) => { m = row; } } };
  layShadow(mesh, bed, at, length, width, heading);
  assert.equal(mesh.matrixWorldNeedsUpdate, true);
  return Array.from({ length: 25 }, (_, i) => {
    const r = i ? 1 : 0, a = i * Math.PI / 12, x = r * Math.cos(a), y = r * Math.sin(a);
    return { x: m[0] * x + m[1] * y + m[3], y: m[4] * x + m[5] * y + m[7], z: m[8] * x + m[9] * y + m[11] };
  });
}

test("on a slope a shadow lies along the slope, the same small gap over the bed everywhere", () => {
  const slope = (x, z) => -3 + .4 * x - .25 * z;
  for (const heading of [0, .7, 2, -1.3]) for (const p of laid(slope, { x: 2, z: -5 }, .9, .5, heading))
    assert.ok(Math.abs(p.y - slope(p.x, p.z) - SHADOW_GAP) < 1e-9);
});

test("its long way follows the heading", () => {
  const flat = () => -3;
  for (const heading of [0, .7, 2, -1.3]) {
    const rim = laid(flat, { x: 1, z: 1 }, .9, .5, heading), tip = rim[6];
    assert.ok(Math.abs(tip.x - 1 - .9 * Math.sin(heading)) < 1e-9 && Math.abs(tip.z - 1 - .9 * Math.cos(heading)) < 1e-9);
  }
});

test("on the bed of Jeju no shadow is cut off by the bed or hangs over it", () => {
  let places = 0, under = 0, high = 0;
  for (let x = -10; x <= 10; x += 1) for (let z = 8; z >= -44; z -= 1) for (const heading of [0, 1.1]) {
    const heights = laid(bottom, { x, z }, .65, .4, heading).map(p => p.y - bottom(p.x, p.z));
    places++;
    if (heights.filter(h => h < 0).length > 4) under++;
    if (Math.max(...heights) > .3) high++;
  }
  assert.ok(under / places < .01, "cut off: " + under + " of " + places);
  assert.ok(high / places < .01, "hanging: " + high + " of " + places);
});
