import test from "node:test";
import assert from "node:assert/strict";
import { callPressAllowed, callQueue } from "../site/studies/captain-dive/reef-call.mjs?v=kid72";

const idle = () => true;

test("a call waits through work and asks for a new quiet interval between speakers", () => {
  const queue = callQueue();
  queue.add({ id: "one", text: "첫째" });
  queue.add({ id: "two", text: "둘째" });
  assert.equal(queue.next(.3, idle), null);
  assert.equal(queue.next(4, () => false), null);
  assert.equal(queue.next(.3, idle), null);
  assert.equal(queue.next(.2, idle).id, "one");
  assert.equal(queue.next(.3, idle), null);
  assert.equal(queue.next(.2, idle).id, "two");
});

test("a stale queued call is dropped, and a heard call repeats only on another dive", () => {
  const queue = callQueue();
  let needed = true;
  queue.add({ id: "old", valid: () => needed });
  queue.add({ id: "next" });
  queue.add({ id: "next" });
  needed = false;
  assert.equal(queue.next(.5, idle).id, "next");
  queue.add({ id: "next" });
  assert.equal(queue.next(.5, idle), null);
  queue.reset();
  queue.add({ id: "next" });
  assert.equal(queue.next(.5, idle).id, "next");
});

test("opening and holding a touch through the 400 ms guard cannot dismiss a call", () => {
  assert.equal(callPressAllowed(1000, undefined, 2000), false);
  assert.equal(callPressAllowed(1000, 990, 2000), false);
  assert.equal(callPressAllowed(1000, 1399, 2000), false);
  assert.equal(callPressAllowed(1000, 1400, 1400), true);
});

test("the call waits for the same quiet interval at 30 and 60 frames per second", () => {
  for (const hz of [30, 60]) {
    const queue = callQueue();
    queue.add({ id: "one" });
    let elapsed = 0;
    while (elapsed < 1) {
      elapsed += 1 / hz;
      if (queue.next(1 / hz, idle)) break;
    }
    assert.ok(elapsed >= .45 - 1e-9 && elapsed < .45 + 1 / hz + 1e-9);
  }
});
