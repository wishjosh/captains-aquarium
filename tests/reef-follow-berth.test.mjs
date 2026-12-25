
import test from "node:test";
import assert from "node:assert/strict";
import { BUOYS, BoatRoute } from "../site/studies/captain-dive/reef-buoys.mjs?v=kid44";
import { journeyKey, clearJourney, readBerth, saveBerth } from "../site/studies/captain-dive/reef-settings.mjs?v=kid44";
import {
  SPEED,
  BOAT, CAPTAIN, bottom, boatCamera, boatPlace, jumpPlace, onDeck, splashAt, rockBlocksTrack,
  returnDwell, DUEL, FOLLOW_SWIM, FOLLOW_TRACK, TRACK_SECONDS, followTrackStep,
  duelEntries, fishPlace, fishBodyClear, shyFish, deltaAngle, blend,
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid44";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid44";

test("all three berths align the launch, splash, route and deck camera", () => {
  const route = new BoatRoute(boatPlace);
  for (const home of BUOYS) {
    route.reset(false, home);
    const deck = onDeck(home, 0, BOAT.inflate), boat = boatPlace(home, 0);
    assert.equal(route.target, home);
    assert.equal(route.x, boat.x);
    assert.equal(route.z, boat.z);
    assert.equal(route.moving, false);
    assert.equal(jumpPlace(0, 0, home).z, deck.z);
    assert.equal(splashAt(home).x, deck.x);
    assert.ok(Math.abs(boatCamera(jumpPlace(.1, 0, home), 4).look[2] - boat.z) < 8);
    for (let t = BOAT.prepare + BOAT.splash; t < BOAT.prepare + BOAT.launch; t += .01) {
      const diver = jumpPlace(t, t, home);
      assert.ok(diver.y >= bottom(diver.x, diver.z) + CAPTAIN.floor - 1e-7);
      assert.ok(!rockBlocksTrack(diver, diver, CAPTAIN.padding, 1));
    }
    const end = jumpPlace(BOAT.prepare + BOAT.launch, 0, home);
    assert.ok(Math.hypot(end.x-home.x,end.z-home.z)>1.16);
    assert.equal(returnDwell(end, home, false, 0, 1), 0);
  }
  route.reset(true, BUOYS[2]);
  assert.equal(route.target, BUOYS[0]);
});

test("only a valid berth from this session survives the tank visit", () => {
  const map = new Map();
  const storage = {
    get length() { return map.size; },
    key: i => [...map.keys()][i],
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
  const host = { sessionStorage: storage };
  assert.equal(readBerth(true, 3, host), 0);
  saveBerth(2, host);
  assert.equal(readBerth(true, 3, host), 2);
  assert.equal(readBerth(false, 3, host), 0);
  for (const bad of ["", " 2", "2.0", "03", "-1", "NaN", "5", "{}"]) {
    storage.setItem(journeyKey+"-berth", bad);
    assert.equal(readBerth(true, 3, host), 0);
  }
  saveBerth(1, host);
  storage.setItem("other", "kept");
  clearJourney(true, host);
  assert.equal(readBerth(true, 3, host), 0);
  assert.equal(storage.getItem("other"),"kept");
  const unavailable = { get sessionStorage() { throw Error("blocked"); } };
  assert.equal(readBerth(true, 3, unavailable), 0);
  assert.doesNotThrow(() => saveBerth(2, unavailable));
});

test("six follow fish keep their meter through brief aim loss and then decay", () => {
  assert.deepEqual(Object.keys(FOLLOW_SWIM).map(Number), [0,2,4,5,6,7]);
  assert.equal(TRACK_SECONDS,1.2); // Yellowtail, gurnard and catshark.
  assert.equal(DUEL.hookSeconds,.4);
  const grace = followTrackStep(1,0,false,.2);
  assert.equal(grace.fill,1);
  const decay = followTrackStep(grace.fill,grace.off,false,.2);
  assert.ok(decay.fill<1 && decay.fill>.8);
  const back = followTrackStep(decay.fill,decay.off,true,.2);
  assert.equal(back.off,0);
  assert.ok(back.fill>1);
  assert.equal(followTrackStep(2,0,true,1).fill,FOLLOW_TRACK.seconds);
});

test("the six residents keep moving in clear water near a resting captain and return afterward", () => {
  const dt = 1/60;
  for (const s of Object.keys(FOLLOW_SWIM).map(Number)) {
    const e = duelEntries.find(e => e.s === s);
    let p = fishPlace(e,0), patrol = { time:0 };
    const next = fishPlace(e,dt);
    let heading = Math.atan2(next.x-p.x,next.z-p.z);
    const captain = { x: p.x, z: p.z+2.9 };
    let still = 0;
    for (let i = 0; i < 360; i++) {
      patrol = shyFish(e,patrol,captain,dt,heading);
      const q = patrol.position;
      const horizontal = Math.hypot(q.x-p.x,q.z-p.z);
      if (patrol.turnInPlace != null) heading = patrol.turnInPlace;
      else if (horizontal > .0003) heading += deltaAngle(heading,Math.atan2(q.x-p.x,q.z-p.z))*blend(8,dt);
      else still++;
      assert.ok(fishBodyClear(q,heading,reefSizes[s]),"overlaps terrain for species "+s);
      p=q;
    }
    assert.ok(still <= 18,"stationary frames for species "+s+": "+still);
    for(let i=0;i<600&&patrol.place;i++){
      patrol=shyFish(e,patrol,null,dt,heading);
      const q=patrol.position;
      if(patrol.turnInPlace!=null) heading=patrol.turnInPlace;
      else if(Math.hypot(q.x-p.x,q.z-p.z)>.0003) heading+=deltaAngle(heading,Math.atan2(q.x-p.x,q.z-p.z))*blend(8,dt);
      p=q;
    }
    assert.ok(!patrol.place,"did not return for species "+s);
  }
});

test("follow swimmers turn smoothly without jumping, sliding backward or stalling at banks", () => {
  const dt = 1 / 60;
  for (const e of duelEntries.filter(e => FOLLOW_SWIM[e.s])) {
    for (const [start, mode, angle] of [[0, "rest", 0], [2.7, "push", 1.2], [5, "pulse", -2]]) {
      let patrol = { time: start }, p = fishPlace(e, start);
      const next = fishPlace(e, start + dt);
      let face = Math.atan2(next.x - p.x, next.z - p.z);
      const c = { x: p.x + 5 * Math.sin(angle), z: p.z + 5 * Math.cos(angle) };
      let resting = false, still = 0, flips = 0, last = 0;
      const label = e.s + " at " + e.x + ", " + mode;
      const sprint = SPEED.water * SPEED.factor * FOLLOW_SWIM[e.s].dash * 1.01;
      for (let frame = 0; frame < 480; frame++) {
        const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z);
        if (mode === "rest" && d < 2.8) resting = true;
        if (mode === "pulse") resting = frame % 96 >= 48;
        if (!resting && d > (mode === "push" ? 1 : 2.2)) {
          c.x += 3.5 * dt * x / d;
          c.z += 3.5 * dt * z / d;
        }
        patrol = shyFish(e, patrol, c, dt, face);
        const q = patrol.position, dx = q.x - p.x, dz = q.z - p.z;
        const travel = Math.hypot(dx, dz), bearing = Math.atan2(dx, dz);
        const before = face;
        if (patrol.turnInPlace != null) face = patrol.turnInPlace;
        else if (travel > .0003) face += deltaAngle(face, bearing) * blend(8, dt);
        const rate = deltaAngle(before, face) / dt;
        // No faster than its own sprint.
        assert.ok(Math.hypot(travel, q.y - p.y) <= sprint * dt + 1e-8, label + " jumped");
        assert.ok(Math.abs(rate) <= 6, label + " spun");
        assert.ok(travel < .1 * dt || Math.cos(face - bearing) >= 0, label + " slid backward");
        still = travel < .05 * dt ? still + 1 : 0;
        assert.ok(still <= 30, label + " stalled");
        if (Math.abs(rate) > 1.5) {
          if (last && rate * last < 0) flips++;
          last = rate;
        }
        p = q;
      }
      // A sprint turns to one side and comes back, a swerve once more: no jitter beyond that.
      const sprints = patrol.dashes ?? 0, each = FOLLOW_SWIM[e.s].swerve ? 4 : 3;
      assert.ok(flips <= 6 + each * sprints, label + " reversed turn " + flips + " times in " + sprints + " sprints");
    }
  }
});
