import test from "node:test";
import assert from "node:assert/strict";
import { stickAxes, stickCenter, nearWand } from "../site/studies/captain-dive/reef-controls.mjs";

test("the floating stick reaches full travel at 48 pixels without changing direction", () => {
  assert.deepEqual(stickAxes(0, 0), { length: 0, x: 0, z: 0 });
  assert.deepEqual(stickAxes(0, -24), { length: 24, x: 0, z: -0.5 });
  for (const length of [48, 70, 350]) {
    const p = stickAxes(-0.6 * length, 0.8 * length);
    assert.equal(p.length, length);
    assert.ok(Math.abs(p.x + .6) < 1e-12 && Math.abs(p.z - .8) < 1e-12);
  }
});

test("only the drawing is clamped at the four edges", () => {
  for (const [w,h] of [[320,568],[390,844],[844,390]]) {
    for (const x of [0, w/2, w]) for (const y of [0, h/2, h]) {
      const center = stickCenter(x, y, w, h);
      assert.ok(Math.min(center.x, center.y, w-center.x, h-center.y) >= 74);
    }
    assert.deepEqual(stickCenter(w/2,h/2,w,h), { x:w/2, y:h/2 });
  }
});

test("the drawing fits below the chart and notes and clears the live wand", () => {
  const map = {left:226, right:306, bottom:230}, notes = {left:16,right:217,bottom:183};
  const wand = {left:115,top:439,width:90};
  for (let x=0;x<=320;x+=4) for(const y of [0,280,568]){
    const p=stickCenter(x,y,320,568,{map,notes,wand});
    assert.ok(p.x>=74 && p.x<=246 && p.y>=257 && p.y<=494);
    if(p.x>=152)assert.ok(p.y>=304);
    assert.ok(Math.hypot(p.x-160,p.y-484)>=131-1e-8);
  }
  assert.deepEqual(stickCenter(160,560,320,568,{map,notes}),{x:160,y:494});
});

test("wand clearance includes twelve pixels outside the circular hit area", () => {
  const box = { left: 150, top: 715, width: 90 };
  for (const [x,y] of [[195,760],[252,760],[195,703],[235,800]]) {
    assert.ok(nearWand(x,y,box));
  }
  assert.ok(!nearWand(253,760,box));
  assert.ok(!nearWand(236,801,box));
});

test("a hidden wand reserves neither its center nor its 12px margin", () => {
  for (const x of [195, 240, 251]) assert.equal(nearWand(x, 760, false), false);
});
