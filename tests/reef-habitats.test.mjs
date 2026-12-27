import { BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid52";
import test from "node:test";
import assert from "node:assert/strict";
import { HABITATS, HALF_WIDTH, FOREST_EDGE, homeOf, contains, reefSpecies } from "../site/studies/captain-dive/reef-species.mjs";
import { forestSwim, forestSpecies, GOAL } from "../site/studies/captain-dive/reef-story.mjs";
import {
  BOAT, BRAKE, HOME, SHORE, CAPTAIN, GROTTO, EAVE, seaweedRocks, newSwimmer, routeDepth, coast, bottom,
  FOLLOW_SWIM, escapeClear, fishClear, fishPlace, schoolPlace, shyFish, pufferPlace, DUEL, duelEntries, placeName, shoreLimit,
  swimFromBoat, boatPlace, returnDwell, upRope, riseSeconds, boardPlace,
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid52";

const here = (x, z) => ({ ...newSwimmer(), x, z, y: -routeDepth(z,x) });
test("the atlas, habitat names and patrols agree, including the puffer's escape and every shy fish", () => {
  assert.equal(GOAL, 7);
  assert.equal(forestSpecies.length, 7);
  assert.equal(HABITATS.flatMap(h => h.ids).length, reefSpecies.length);
  for (const h of HABITATS.slice(0, 6)) {
    const x = (h.x[0] + h.x[1]) / 2, z = (h.z[0] + h.z[1]) / 2;
    assert.equal(placeName(z, false, x), h.name);
    assert.equal(placeName(z, true, x), h.name);
  }
  const shoals = reefSpecies.map(() => 0);
  for (const e of duelEntries) {
    const h = homeOf(e.s);
    assert.equal(reefSpecies[e.s].habitat, h.name);
    shoals[e.s] += 1 + (e.school?.length ?? 0);
    if (e.s >= 10) continue; // Seabed gait and catshark loop have their own patrol tests.
    for (let i = 0; i < 160; i++) {
      const t = i * 0.18, f = fishPlace(e, t);
      assert.ok(contains(h, f.x, f.z));
      assert.ok(fishClear(f, f, e.s));
      for (const [x, z] of e.school ?? []) {
        const young = schoolPlace(f, e.s, x, z, i);
        if (young) assert.ok(contains(h, young.x, young.z) && fishClear(f, young, e.s));
      }
      if (reefSpecies[e.s].gesture === "hold") {
        const retreat = pufferPlace(e, t, DUEL.fleeSeconds * (i % 17) / 16);
        assert.ok(fishClear(f, retreat, e.s));
      } else {
        let patrol = { time: t }, p = f;
        for (let j = 0; j < 50; j++) {
          const pursuer = { x: p.x - Math.cos(i), z: p.z - Math.sin(i) };
          patrol = shyFish(e, patrol, pursuer, 0.04);
          const previous = p;
          p = patrol.position;
          assert.ok(FOLLOW_SWIM[e.s] ? escapeClear(previous, p, e.s) : fishClear(previous, p, e.s));
        }
      }
    }
  }
  assert.deepEqual(shoals, [13, 1, 2, 1, 6, 6, 6, 5, 1, 4, 2, 1, 1, 2, 1, 0]);
});
test("both banks slow the inward component and the widened shore preserves the boat lane", () => {
  for (const sign of [-1, 1]) {
    assert.equal(shoreLimit(5 * sign), BOAT.southLimit);
    assert.equal(shoreLimit(12 * sign), SHORE.end);
    const p = here(sign * (HALF_WIDTH - 0.48), 2);
    const { vx, vz } = coast(p, 2 * sign, 1);
    assert.ok(sign * vx > 0 && sign * vx < 2);
    assert.equal(vz, 1);
    for (let i = 0; i < 180; i++) swimFromBoat(p, sign, 0, 1 / 60);
    assert.ok(Math.abs(p.x) <= HALF_WIDTH && Math.abs(p.x) >= HALF_WIDTH - BRAKE.stop);
    const shore = here(sign * 10, 7);
    for (let i = 0; i < 240; i++) swimFromBoat(shore, 0, 1, 1 / 60);
    assert.ok(shore.z > SHORE.end - 0.01 && shore.z <= SHORE.end);
    for (let i = 0; i < 180; i++) {
      swimFromBoat(shore, -sign, 0, 1 / 60);
      assert.ok(shore.z <= shoreLimit(shore.x));
    }
  }
  for (const [x, z, w] of [GROTTO, EAVE]) {
    const p = { x: x - w - CAPTAIN.padding, y: bottom(x, z) + 0.65, z };
    // The entrance pillars are on the shore side. Slide towards open water.
    const out = coast(p, 1, -1);
    assert.ok(Math.abs(out.vx) < 1e-9 && Math.abs(out.vz + 1) < 1e-9);
  }
});
test("the forest turns the captain on either flank, the whole width opens after the gift", () => {
  for (const x of [-33,-22,-11,0,11,22,33]) {
    let p = here(x, FOREST_EDGE+2);
    for (let i = 0; i < 220 && !p.atEdge; i++) p = forestSwim(p, 0, -1, 1 / 60);
    assert.equal(p.z, FOREST_EDGE);
    assert.ok(p.atEdge && p.turnLeft > 0);
    p = here(x, FOREST_EDGE+2);
    for (let i = 0; i < 160; i++) swimFromBoat(p, 0, -1, 1 / 60);
    assert.ok(p.z < FOREST_EDGE-5 && Math.abs(p.x - x) < .1);
  }
});
test("steering straight towards the guided buoy reaches the rope and deck from all four corners", () => {
  for (const x of [-HALF_WIDTH, HALF_WIDTH]) for (const z of [FOREST_EDGE, SHORE.end]) {
    const route = new BoatRoute(boatPlace);
    route.reset(true);
    const p = { ...here(x, z), buoy: [HOME.x, HOME.z] };
    let dwell = 0;
    for (let i = 0; i < 1500 && dwell < 0.46; i++) {
      route.follow(p,1/60);
      const h = route.target;
      assert.equal(h, HOME);
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      swimFromBoat(p, (h.x - p.x) / d, (h.z - p.z) / d, 1 / 60);
      dwell = returnDwell(p, h, true, dwell, 1 / 60);
    }
    assert.ok(dwell >= 0.46);
    const top = upRope(p, HOME, riseSeconds(-p.y));
    assert.ok(top.y > -1);
    const aboard = boardPlace(HOME, BOAT.board, 1);
    assert.ok(aboard.y > 0 && aboard.air === 0);
  }
});
test("reef residents keep their distinct cover and height during a full patrol", () => {
  for (const e of duelEntries) {
    for (let t = 0; t < 20; t += 0.05) {
      const p = fishPlace(e, t), gap = p.y - bottom(p.x, p.z);
      if (e.s === 5) assert.ok(Math.abs(p.x) > 3 && gap > 0.5 && gap < 1.25);
      if (e.s === 7) assert.ok(seaweedRocks.some(([x, z, w, d]) =>
        Math.hypot(p.x - x, p.z - z) < Math.min(w, d) + 2.1));
      if (e.s === 1) assert.ok(Math.abs(p.x - GROTTO[0]) < 0.4 && p.z > GROTTO[1]+3 && p.z < GROTTO[1]+3.6);
      if (e.s === 6) assert.ok(p.z > GROTTO[1]+GROTTO[3] && p.z < GROTTO[1]+7);
      if (e.s === 0 || e.s === 9) assert.ok(gap > 1.9);
    }
  }
});
