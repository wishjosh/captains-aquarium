import assert from "node:assert/strict";
import { test } from "node:test";
import { focusFrame, focusTime, releasePhoto } from "../site/studies/captain-dive/hand-photo-rules.mjs?v=kid64";
import { measureLine, plantInCurrent, readLeaf } from "../site/studies/captain-dive/forest-hand-rules.mjs?v=kid64";

test("The frame settles on a moving part and keeps its corners within the viewport", () => {
  for (const [w, h] of [[412, 720], [320, 568], [844, 390]]) {
    const point = { x: w * .63, y: h * .39 };
    const wide = focusFrame(point, w, h, 0, 130), tight = focusFrame(point, w, h, 1, 130);
    assert.ok(wide.w > tight.w);
    assert.equal(tight.x, point.x);
    assert.equal(tight.y, point.y);
    assert.equal(tight.fits, true);
    for (const target of [{ x: -30, y: -30 }, { x: w + 30, y: h + 30 }]) {
      const frame = focusFrame(target, w, h, 0, 156);
      assert.ok(frame.x - frame.w / 2 >= 0 && frame.x + frame.w / 2 <= w);
      assert.ok(frame.y - frame.h / 2 >= 0 && frame.y + frame.h / 2 <= h);
      assert.equal(frame.fits, false);
    }
  }
});

test("Only a ready release takes a picture and early releases make the next try easier", () => {
  assert.equal(releasePhoto(false), false);
  assert.equal(releasePhoto(true, false), false);
  assert.equal(releasePhoto(true), true);
  assert.ok(focusTime(1) < focusTime(0));
  assert.ok(focusTime(3) > 0);
  assert.equal(focusTime(4), 0, "after four short releases, a tap can take a ready picture");
});

test("A wide frame stays within a narrow screen and above the shutter", () => {
  const point = { x: 135, y: 286 };
  const frame = focusFrame(point, 320, 568, 1, 400, { top: 122, bottom: 388, subjectHeight: 172 });
  assert.equal(frame.w, 296);
  assert.equal(frame.x - frame.w / 2, 12);
  assert.ok(frame.y - frame.h / 2 >= 122 && frame.y + frame.h / 2 <= 388);
  assert.ok(frame.fits);
});

test("Reading a leaf needs a stroke up the length and a shaky hand gets a wider guide", () => {
  const base = { x: 70, y: 120 }, tip = { x: 64, y: 62 };
  assert.equal(readLeaf(0, base, tip, base), 0);
  const halfway = readLeaf(0, base, tip, { x: 67, y: 91 });
  assert.ok(Math.abs(halfway - .5) < 1e-9);
  assert.equal(readLeaf(halfway, base, tip, base), halfway);
  assert.equal(readLeaf(halfway, base, tip, { x: 110, y: 56 }), halfway);
  assert.equal(readLeaf(halfway, base, tip, { x: 110, y: 56 }, 58), 1);
});

test("The leaf ruler leaves at least 110 pixels of upward travel even by the screen edge", () => {
  for (const [width, height] of [[412, 720], [320, 568], [844, 390]]) {
    for (const base of [{ x: 12, y: 15 }, { x: width - 8, y: height - 10 }]) {
      const { from, to } = measureLine(base, width, height, 135);
      assert.equal(from.x, to.x);
      assert.ok(to.x > 0 && to.x < width && to.y > 135 && from.y < height);
      assert.ok((from.y - to.y) * .9 >= 110);
    }
  }
});

test("Chapter four's current takes hold at both refresh rates after the player presses", () => {
  function plant(hz, pressed, held) {
    let amount = 0;
    for (let i = 0; i < hz * 6; i++) amount = plantInCurrent(amount, held, i / hz, 1 / hz, 0, 20, pressed).amount;
    return amount;
  }
  assert.equal(plant(30, true, true), 1);
  assert.equal(plant(60, true, true), 1);
  assert.equal(plant(60, false, false), 0);
});
