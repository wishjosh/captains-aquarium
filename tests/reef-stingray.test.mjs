import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "../site/studies/faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { createStingray } from "../site/studies/faceted-habitat/stingray-model.mjs?v=kid61";
import { stingrayResidents, newStingray, stepStingray, stingrayClear, stingrayCanTrack, stingrayDuelPose, stingrayStation }
  from "../site/studies/captain-dive/reef-stingray.mjs?v=kid61";
import { reefSpecies, STINGRAY_ID, homeOf, contains, photoOnly, photoText } from "../site/studies/captain-dive/reef-species.mjs?v=kid61";
import { bottom, rocks, corals, zAt } from "../site/studies/captain-dive/reef-sea.mjs?v=kid61";
import { bubbleFishScale, STINGRAY_TUCKED_RADIUS } from "../site/studies/captain-dive/reef-size.mjs?v=kid61";
import { Outing, companionSize } from "../site/studies/captain-dive/reef-companions.mjs?v=kid61";
import { tripSize } from "../site/studies/captain-dive/reef-story.mjs?v=kid61";
import { initialRecord, DUEL_PROFILES, newDuel, advanceDuel, makeDuelPlan, registerReturn }
  from "../site/studies/captain-dive/reef-motion.mjs?v=kid61";

const [entry] = stingrayResidents;
const clearance = .0658;
function trace(hz, near = false) {
  const state = newStingray(entry, -clearance);
  const snapshot = [];
  for (let frame = 1; frame <= hz * 48; frame++) {
    const prev = { ...state.position };
    stepStingray(state, near ? { x: entry.x + .4, z: entry.z } : null, 1 / hz);
    const p = state.position;
    assert.ok(contains(homeOf(STINGRAY_ID), p.x, p.z) && stingrayClear(prev, p));
    assert.ok(p.y >= bottom(p.x, p.z) + clearance - 1e-8);
    assert.ok(p.y - bottom(p.x, p.z) < .8);
    assert.ok(Math.hypot(p.x - prev.x, p.z - prev.z) < 1.65 / hz);
    if (frame % (hz / 10) === 0) {
      snapshot.push([p.x, p.y, p.z, state.lift, stingrayCanTrack(state)]);
    }
  }
  return snapshot;
}
test("stingray rests, rises, shifts 2.55m and settles along the same path at 20/30/60fps", () => {
  const route = trace(60);
  assert.deepEqual(trace(20), route);
  assert.deepEqual(trace(30), route);
  assert.deepEqual(route[80], [entry.x, -24.7 + clearance, entry.z, 0, true]);
  assert.ok(route[135][3] > .65 && !route[135][4]);
  assert.ok(Math.abs(Math.hypot(route[165][0] - entry.x, route[165][2] - entry.z) - 2.55) < 1e-7);
  assert.ok(route[165][4] && route[165][3] === 0);
  assert.deepEqual(trace(20, true), trace(60, true));
  // With the captain close by it lies still until its rest has run down to 8 s, then moves aside.
  const shy = trace(30, true);
  assert.ok(shy[38][4] && shy[38][0] === entry.x);
  assert.ok(shy[57][0] < entry.x - .9);
});

test("a captain who never leaves still finds the ray lying on the sand after every move", () => {
  for (const hz of [20, 30, 60]) {
    const state = newStingray(entry, -clearance);
    const spells = [];
    let still = 0;
    for (let frame = 0; frame < hz * 60; frame++) {
      // Stays right on top of it the whole time.
      stepStingray(state, { x: state.position.x + .3, z: state.position.z }, 1 / hz);
      if (stingrayCanTrack(state)) still += 1 / hz;
      else if (still) { spells.push(still); still = 0; }
    }
    assert.ok(spells.length >= 7, hz + "fps " + spells.length);
    for (const seconds of spells) assert.ok(seconds > 2.3 && seconds < 4.5, hz + "fps " + seconds);
  }
});

test("the captain steps beside a ray he would hide, clear of rock, and otherwise stays", () => {
  for (const x of [entry.x - 2.55, entry.x, entry.x + 2.55]) {
    const ray = { x, z: entry.z };
    for (const [dx, dz, side] of [[0, 0, 2], [-.4, 1, -2], [.6, 2.5, 2], [-1, -.3, -2]]) {
      const place = stingrayStation(ray, { x: x + dx, y: -23, z: entry.z + dz });
      assert.ok(Math.abs(place.x - x - side) < 1e-9 && Math.abs(place.z - entry.z - .3) < 1e-9 && place.y === -23);
      assert.ok(rocks.every(([rx, rz, w, r]) => Math.hypot((place.x - rx) / (w + .5), (place.z - rz) / (r + .5)) > 1));
    }
    for (const [dx, dz] of [[0, -.6], [0, -3], [3.5, 0], [0, 3.5]])
      assert.equal(stingrayStation(ray, { x: x + dx, y: -23, z: entry.z + dz }), null);
  }
});

test("stingray path rejects habitat edges, coral and rock footprints", () => {
  const inside = { x: entry.x, z: entry.z };
  for (const edge of [{ x: -30, z: entry.z }, { x: -17, z: entry.z }, { x: -23, z: zAt(125) }]) {
    assert.ok(!stingrayClear(inside, edge));
  }
  for (const [x, z] of rocks) assert.ok(!stingrayClear(inside, { x, z }));
  for (const [x, d] of corals) assert.ok(!stingrayClear(inside, { x, z: zAt(d) }));
});

test("the whole loose tail and wings stay inside the habitat above its bottom", () => {
  const ray = createStingray();
  const state = newStingray(entry, ray.userData.bellyY);
  const p = new T.Vector3();
  for (let i = 0; i < 780; i++) {
    stepStingray(state, null, 1 / 20);
    if (i % 3) continue;
    const { x, y, z, heading } = state.position;
    ray.position.set(x, y, z);
    ray.rotation.y = heading;
    ray.userData.setPose(state.clock, state.lift, state.turn);
    ray.updateMatrixWorld(true);
    ray.traverse(mesh => {
      if (!mesh.isMesh) return;
      const verts = mesh.geometry.attributes.position;
      for (let j = 0; j < verts.count; j++) {
        p.fromBufferAttribute(verts, j).applyMatrix4(mesh.matrixWorld);
        assert.ok(contains(homeOf(STINGRAY_ID), p.x, p.z));
        assert.ok(p.y >= bottom(p.x, p.z) - .002);
      }
    });
  }
  ray.userData.dispose();
});

test("tucked tail and face stay inside actual hold, carry and bowl envelopes", () => {
  const ray = createStingray();
  const p = new T.Vector3();
  let farthest = 0;
  for (const lift of [0, .5, 1]) {
    for (let i = 0; i < 30; i++) {
      ray.userData.setPose(i / 20, lift, 0, 1);
      ray.updateMatrixWorld(true);
      ray.traverse(node => {
        if (!node.isMesh) return;
        const pos = node.geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          p.fromBufferAttribute(pos, j).applyMatrix4(node.matrixWorld);
          farthest = Math.max(farthest, p.length());
        }
      });
    }
  }
  assert.ok(farthest <= STINGRAY_TUCKED_RADIUS, String(farthest));
  const hold = bubbleFishScale(STINGRAY_ID, 1, 1.04);
  assert.ok(hold >= .96 && hold * farthest <= 1.04 * .96);
  const rayCargo = { s: STINGRAY_ID, node: { position: new T.Vector3() }, heading: 0 };
  const grouperCargo = { s: 8, node: { position: new T.Vector3() }, heading: 0 };
  const outing = new Outing(6);
  assert.ok(outing.join(rayCargo, 0) && outing.join(grouperCargo, 0));
  assert.ok(rayCargo.orb.radius <= grouperCargo.orb.radius && rayCargo.orb.radius <= 1.06);
  for (let i = 0; i <= 42; i++) {
    const size = companionSize(rayCargo.orb, i / 100, 0);
    const fit = bubbleFishScale(STINGRAY_ID, size.scale, size.radius, .04);
    assert.ok(fit * farthest + .04 <= size.radius * .96 + 1e-8);
  }
  for (const [radius, bob] of [[.50, .04], [.60, .035], [.85, .07], [1.04, .03]]) {
    assert.ok(bubbleFishScale(STINGRAY_ID, 1, radius, bob) * farthest + bob <= radius * .96 + 1e-8);
  }
  ray.userData.dispose();
});

test("both rounded wing tips keep an obtuse interior angle throughout the wave", () => {
  const ray = createStingray();
  const disc = ray.getObjectByName("disc").geometry;
  const directions = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let i = 0; i < 60; i++) {
    ray.userData.setPose(i / 40, 1, Math.sin(i / 12));
    for (let j = 6; j <= 10; j++) {
      for (const side of [0, 1]) {
        const ids = disc.userData.rim.slice(j - 1, j + 2).map(row => row[side]);
        directions.forEach((v, k) => v.fromBufferAttribute(disc.attributes.position, ids[k]));
        const [a, b, c] = directions;
        assert.ok(a.sub(b).angleTo(c.sub(b)) >= 2.00);
      }
    }
  }
  ray.userData.dispose();
});

test("rise signals lift first, release wins, holding at peak bursts", () => {
  const early = stingrayDuelPose(.26), full = stingrayDuelPose(1);
  assert.ok(early.lift > .2 && early.height < .06 && early.sand > .1);
  assert.equal(full.height, .92);
  const plan = makeDuelPlan(() => .4, null, DUEL_PROFILES.rise);
  let state = newDuel(plan);
  for (let i = 0; i < 840 && !state.outcome; i++) state = advanceDuel(state, state.phase === "calm", 1 / 60);
  assert.equal(state.outcome, "caught");
  assert.ok(state.elapsed >= 3 && state.elapsed <= 7);
  assert.equal(advanceDuel(newDuel(plan), true, 7).outcome, "burst");
});

test("the thirteenth slot was new, the next meeting is photography, and offshore holds seven", () => {
  const counts = Array(12).fill(3), photos = Array(12).fill(2);
  const existing = initialRecord({ counts, photos, giftSeen: true });
  assert.deepEqual(existing.counts, [...counts, 0, 0, 0, 0]);
  assert.deepEqual(existing.photos, [...photos, 0, 0, 0, 0]);
  assert.equal(tripSize(existing), 7);
  assert.equal(photoOnly(existing, STINGRAY_ID), false);
  const first = registerReturn(existing, [STINGRAY_ID]);
  assert.equal(first.counts[STINGRAY_ID], 1);
  assert.equal(photoOnly(first, STINGRAY_ID), true);
  assert.match(photoText(reefSpecies[STINGRAY_ID]), /노랑가오리를 사진에 담았어요/);
});
