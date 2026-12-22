import { test } from "node:test";
import assert from "node:assert/strict";
import { edgeContact, edgeFrame, EDGE_DURATION } from "../site/studies/captain-dive/reef-edge.mjs?v=kid36";
import { CaptureAudio } from "../site/studies/faceted-habitat/audio.mjs";

test("repeated edge hits (default strong) still squeeze and leak, with alerts only after a two-second gap", () => {
  const cues = [], taps = [];
  const hit = (time, prev) => edgeContact(time, prev, null,
    { cue: type => cues.push(type) }, { vibrate: pattern => taps.push(pattern) });
  const first = hit(0, null), repeat = hit(1.25, first), again = hit(3, repeat);
  for (const contact of [repeat, again]) {
    const frame = edgeFrame(contact, contact.start + .18);
    assert.equal(frame.count, 8);
    assert.ok(frame.squeeze > 0);
    assert.equal(frame.flash, 0);
  }
  assert.deepEqual(cues, ["edge"]);
  assert.deepEqual(taps, [[32, 64, 32]]);
  assert.ok(hit(5, again).alert);
  assert.equal(taps.length, 2);
  assert.deepEqual(cues, ["edge", "edge"]);
});

test("both levels rebound and flash twice without vibration support, respecting mute", () => {
  const audio = new CaptureAudio();
  const tones = [];
  audio.ctx = {};
  audio.tone = (...args) => tones.push(args);
  const normal = edgeContact(0, null, "1", audio, {});
  assert.equal(tones.length, 3);
  audio.setEnabled(false);
  const strong = edgeContact(0, null, "2", audio, { vibrate() { throw Error("unsupported"); } });
  assert.equal(tones.length, 3);
  assert.equal(strong.count, 8);
  for (const property of ["squeeze", "flash"]) {
    assert.ok(edgeFrame(strong, .16)[property] > edgeFrame(normal, .16)[property]);
  }
  for (const hit of [normal, strong]) {
    let lit = false, times = 0;
    for (let i = 0; i < 120; i++) {
      const frame = edgeFrame(hit, i / 100);
      if (!lit && frame.flash > 0) times++;
      lit = frame.flash > 0;
      assert.ok(frame.squeeze < .5);
    }
    assert.equal(times, 2);
    assert.ok(edgeFrame(hit, .35).squeeze < 0);
    assert.equal(edgeFrame(hit, EDGE_DURATION), null);
  }
});
