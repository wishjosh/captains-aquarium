import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { focusFrame, focusTime, releasePhoto } from "../site/studies/captain-dive/hand-photo-rules.mjs?v=kid74";
import { measureLine, NET, netWay, plantInCurrent, readLeaf } from "../site/studies/captain-dive/forest-hand-rules.mjs?v=kid74";
import { BODY, placeAt, standOff } from "../site/studies/captain-dive/reef-restore-hands.mjs?v=kid74";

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

test("A subject under a note or a button, or at the edge of the screen, can still be taken", () => {
  // The notes reach down to 280 on a phone held upright, and to below the button's top on the smallest one.
  for (const [w, h, top, bottom] of [[412, 785, 296, 610], [320, 568, 287, 397], [320, 568, 300, 280], [844, 390, 40, 251]]) {
    for (const y of [top - 90, top - 20, (top + bottom) / 2, bottom + 15, bottom + 60].filter(y => y > 25 && y < h - 25)) {
      const point = { x: w / 2, y }, frame = focusFrame(point, w, h, 1, 157, { top, bottom, over: true });
      assert.ok(frame.fits, `${w}x${h}, ${y}`);
      assert.ok(Math.abs(y - frame.y) < frame.h * .42, "it is in the frame, near its middle");
      assert.ok(frame.h >= 157 * .7 * .6 - 1e-9 && frame.y - frame.h / 2 >= 10 && frame.y + frame.h / 2 <= h - 10);
    }
    // The turtle he looks at from the north end lies below the edge of a phone held sideways: the frame waits at that edge.
    for (const [x, y] of [[w / 2, -30], [w / 2, h + 30], [4, h / 2], [w - 4, h / 2]]) {
      const frame = focusFrame({ x, y }, w, h, 1, 157, { top, bottom, over: true });
      assert.ok(frame.fits, `${w}x${h}, ${x}, ${y}`);
      assert.ok(Math.abs(frame.x - w / 2) <= w / 2 - 12 - frame.w / 2 + 1e-9 && Math.abs(frame.y - h / 2) <= h / 2 - 10 - frame.h / 2 + 1e-9, "the frame stays on the screen");
      assert.equal(focusFrame({ x, y }, w, h, 1, 157, { top, bottom }).fits, false);
    }
  }
  // Out in the open water it is the frame it always was.
  const open = { top: 200, bottom: 600 }, point = { x: 206, y: 400 };
  assert.deepEqual(focusFrame(point, 412, 785, 1, 157, { ...open, over: true }), focusFrame(point, 412, 785, 1, 157, open));
  // A picture that was never in the way of anything keeps to the clear part of the screen.
  assert.equal(focusFrame({ x: 206, y: 260 }, 412, 785, 1, 157, { top: 330, bottom: 610 }).fits, false);
});

test("The pictures whose subject can lie under a note use it, and the others do not", () => {
  const read = name => readFileSync(new URL(`../site/studies/captain-dive/${name}.mjs`, import.meta.url), "utf8");
  for (const name of ["reef-compare", "forest", "far-turtle-view"]) assert.match(read(name), /handPhoto\(hud, \w+, \{ over: true,/);
  // One camera serves the sea of Yaeyama and the hand scenes of Palau: what is photographed says it.
  assert.match(read("yaeyama-photo"), /height: 78, over: !!subject\?\.over \}/);
  for (const name of ["yaeyama-play", "yaeyama2-play", "yaeyama4-play", "palau4-night-mandarin"]) assert.match(read(name), /\bover: true,/, name);
  for (const name of ["yaeyama3-manta-play", "palau5-dawn", "far-deck-view", "ningaloo2-left"]) assert.doesNotMatch(read(name), /\bover: true/, name);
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

test("At the net his hands reach it through the whole pull, and he straightens against it", () => {
  for (const tension of [0, .3, .7, 1]) for (const recoil of [0, .5, 1]) {
    const way = netWay(tension, recoil), shoulder = placeAt(BODY.shoulder, way.tilt);
    assert.ok(Math.hypot(way.ahead - shoulder.ahead, way.up - shoulder.up) <= BODY.arm);
    assert.ok(way.tilt > 0 && way.tilt <= netWay(0).tilt);
  }
  assert.ok(netWay(1).tilt < netWay(.5).tilt && netWay(1, 1).tilt < netWay(1).tilt);
  // He stands an arm's length off, not over the net and not metres away from it.
  const off = standOff(netWay(0)) + NET.edge;
  assert.ok(off > .8 && off < 1.8, off.toFixed(2));
});
