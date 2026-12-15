import { test } from "node:test";
import assert from "node:assert/strict";
import { sendFish, bowlPlace, bubblePose, DELIVERY_SECONDS, bowlSlot, sentText } from "../site/studies/captain-dive/reef-delivery.mjs?v=kid8";
import { HOME, DEEP_BUOY, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid8";
import { boatPlace, duelEntries, initialRecord, registerReturn } from "../site/studies/captain-dive/reef-motion.mjs?v=kid8";

function checkTrip(from, boat) {
  const send = sendFish(from, boat, 10, 0);
  const start = bubblePose(send, 10);
  assert.deepEqual([start.x, start.y, start.z], [from.x, from.y, from.z]);
  const remaining = p => Math.hypot(p.x - boat.x, p.z - boat.z);
  let last = start;
  for (let tick = 1; tick < 96; tick++) {
    const pose = bubblePose(send, 10 + tick / 60);
    assert.ok(pose && pose.y >= last.y && pose.y < 0 && pose.scale > 0);
    assert.ok(remaining(pose) <= remaining(last) + 1e-9);
    const cross = (pose.x - from.x) * (boat.z - from.z) - (pose.z - from.z) * (boat.x - from.x);
    assert.ok(Math.abs(cross) < 1e-8);
    if (tick > 40) assert.ok(pose.radius < last.radius && pose.scale < last.scale);
    last = pose;
  }
  assert.ok(last.y > start.y && remaining(last) < remaining(start) && last.scale < 0.01);
  assert.equal(bubblePose(send, 10 + DELIVERY_SECONDS), null);
  assert.equal(bubblePose(send, 90), null);
}

test("fish rise inside the bubble toward the floating bowl at either berth, then disappear", () => {
  checkTrip({ x: 11, y: -5, z: 0 }, bowlPlace(boatPlace(HOME, 0), 10));
  checkTrip({ x: -1, y: -18, z: -36 }, bowlPlace(boatPlace(DEEP_BUOY, 0), 10));
});

test("a moving hull sets the bearing at collection, even if it doubles back", () => {
  const route = new BoatRoute(boatPlace);
  route.follow(DEEP_BUOY, 1.5);
  const from = { x: 0, y: -5, z: -24 };
  const destination = bowlPlace(route, 1);
  const sent = sendFish(from, destination, 1, 0);
  checkTrip(from, destination);
  assert.ok(route.moving && route.target.z < from.z && sent.dz > 0);
  const before = bubblePose(sent, 1.9);
  route.follow(HOME, 1);
  assert.deepEqual(bubblePose(sent, 1.9), before);
  const second = sendFish(from, bowlPlace(route, 1.8), 1.8, 1);
  assert.equal(bubblePose(sent, 2.7), null);
  assert.ok(bubblePose(second, 2.7).scale > 0);
});

test("a nearby hull cannot be overshot and a fish directly below it just rises", () => {
  const boat = { x: 3, z: 8 };
  checkTrip({ x: 3.1, y: -2, z: 8 }, boat);
  const pose = bubblePose(sendFish({ ...boat, y: -2 }, boat, 0, 0), 1);
  assert.deepEqual([pose.x, pose.z], [3, 8]);
  assert.ok(pose.y > -2);
});

test("all sent fish fit into the bowl and repeated species still count on return", () => {
  for (let n = 1; n <= duelEntries.length; n++) {
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < 5.62; t += 0.08) {
        const p = bowlSlot(i, n, t);
        assert.ok(Math.hypot(p.x, p.y, p.z) + 0.725 * p.scale < 1);
      }
    }
  }
  const next = registerReturn(initialRecord(), [2, 1, 2]);
  assert.equal(next.counts[2], 2);
  assert.equal(next.counts[1], 1);
});

test("the collection message uses the object particle for each fish", () => {
  assert.equal(sentText("가시복"), "가시복을 물방울에 담아 배로 보냈어요.");
  assert.equal(sentText("용치놀래기"), "용치놀래기를 물방울에 담아 배로 보냈어요.");
});
