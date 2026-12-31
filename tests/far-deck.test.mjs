import test from "node:test";
import assert from "node:assert/strict";
import { drawn, newWalker, walkIntent } from "../site/studies/captain-dive/harbor-rules.mjs";
import { normalizeFar, stage, finCount } from "../site/studies/captain-dive/far-gate.mjs";
import { AWAY, BODY, CABIN, LEAP, LEAVE, LOOK, NEAR, PACE, PASS, SHIP, START, SWIM, VIEW, beamAt, deckEdge, deckWalk, deckWords,
  keepOnDeck, leanFor, leapAt, leapPlace, leapPose, nextVisitor, passAt, passOver, pixelsPer, placeFor, places, finWindow, leapWindow,
  railAt, railSpot, raiseDue, raiseStep, RAISE, recordFin, swimAt, things, wayTo, deckAt, footing, shadeRoom } from "../site/studies/captain-dive/far-deck-rules.mjs";

const inside = (p, poly, slack = 1e-6) => poly.every(([ax, az], i) => {
  const [bx, bz] = poly[(i + 1) % poly.length];
  return (bx - ax) * (p.z - az) - (bz - az) * (p.x - ax) <= slack;
});
// How far the point is from the box: nothing inside its own width of anything that stands on the deck.
const inBox = (p, poly, pad) => Math.hypot(Math.max(poly[0][0] - p.x, 0, p.x - poly[1][0]), Math.max(poly[0][1] - p.z, 0, p.z - poly[2][1])) < pad;
function walkFor(p, x, z, seconds, hz = 60) {
  for (let i = 0; i < seconds * hz; i++) deckWalk(p, walkIntent(x * 48, z * 48, p.walking), 1 / hz);
  return p;
}

test("the deck's edge is convex, inside the rail, and the captain starts on it clear of everything", () => {
  let turn = 0;
  for (let i = 0; i < deckEdge.length; i++) {
    const [ax, az] = deckEdge[i], [bx, bz] = deckEdge[(i + 1) % deckEdge.length], [cx, cz] = deckEdge[(i + 2) % deckEdge.length];
    const cross = (bx - ax) * (cz - bz) - (bz - az) * (cx - bx);
    if (Math.abs(cross) > 1e-9) { turn ||= Math.sign(cross); assert.equal(Math.sign(cross), turn); }
    assert.ok(Math.abs(az) <= railAt(ax) + 1e-9);
  }
  const p = { x: START.x, z: START.z };
  assert.equal(keepOnDeck(p), false);
  assert.deepEqual(p, { x: START.x, z: START.z });
});

test("pushed any way for a long time the captain stays on the deck and out of what stands on it", () => {
  const way = deckEdge[0][0] * deckEdge[1][1] - deckEdge[1][0] * deckEdge[0][1] > 0 ? [...deckEdge].reverse() : deckEdge;
  for (let k = 0; k < 16; k++) {
    const p = newWalker(START.x, START.z, START.heading), a = k * Math.PI / 8;
    for (let leg = 0; leg < 4; leg++) {
      walkFor(p, Math.sin(a + leg * 2.1), -Math.cos(a + leg * 2.1), 5);
      assert.ok(inside(p, way, 1e-4), `off the deck at ${p.x},${p.z}`);
      assert.ok(Math.abs(p.z) <= beamAt(p.x), "past the rail");
      for (const thing of things) assert.ok(!inBox(p, thing.poly, BODY - 1e-3), `inside something at ${p.x},${p.z}`);
    }
  }
});

test("a push at a slant into the rail slides along it, and a push straight at the wheelhouse steps round it", () => {
  const p = walkFor(newWalker(START.x, START.z, START.heading), .6, .8, 3);
  assert.ok(p.x > START.x + 2, "slid forward along the rail");
  assert.ok(Math.abs(p.z - railAt(p.x)) < .05);
  // From the fore deck straight aft: the wheelhouse is in the way, the near rail's walk is open.
  const q = walkFor(newWalker(1.2, .4, 0), -1, 0, 9);
  assert.ok(q.x < CABIN.x0, `reached the after deck, at ${q.x}`);
});

test("the thumb's way leads fore and aft round the wheelhouse and every rail place can be walked to", () => {
  for (const place of places) {
    const p = newWalker(START.x, START.z, START.heading), spot = {};
    let steps = 0;
    for (; steps < 60 * 25; steps++) {
      railSpot(place, p, spot);
      if (Math.hypot(spot.x - p.x, spot.z - p.z) < NEAR - .2) break;
      const to = wayTo(p, spot), d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
      deckWalk(p, walkIntent((to.x - p.x) / d * 48, (to.z - p.z) / d * 48, p.walking), 1 / 60);
    }
    assert.ok(steps < 60 * 25, `${place.id} not reached`);
  }
});

test("pushed straight toward the next place, as the arrow at the edge points, the captain is never wedged", () => {
  for (const from of places) for (const to of places) {
    if (from === to) continue;
    const start = railSpot(from, { x: from.x, z: from.side * 9 }), p = newWalker(start.x, start.z, 0), spot = {};
    let steps = 0;
    for (; steps < 60 * 30; steps++) {
      railSpot(to, p, spot);
      const d = Math.hypot(spot.x - p.x, spot.z - p.z);
      if (d < NEAR - .2) break;
      // Toward the water itself, through whatever stands between.
      const dx = to.sea.x - p.x, dz = to.sea.z - p.z, far = Math.hypot(dx, dz);
      deckWalk(p, walkIntent(dx / far * 48, dz / far * 48, p.walking), 1 / 60);
    }
    assert.ok(steps < 60 * 30, `${from.id} to ${to.id}: stopped at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  }
});

test("the dolphins keep well clear of the planks, and near is measured to the rail", () => {
  for (const place of places) {
    const off = Math.abs(place.sea.z) - beamAt(place.x);
    assert.ok(off >= Math.min(AWAY.port, AWAY.starboard) - 1e-9);
    for (let age = 0; age < 30; age += .1) {
      const pose = passAt(place, age);
      assert.ok(Math.abs(pose.z) - beamAt(pose.x) > 5, "a dolphin came to the boat's side");
      assert.ok(Math.abs(pose.x - place.sea.x) <= PASS.travel / 2 + 1e-9);
    }
    const spot = railSpot(place, { x: place.x, z: 0 });
    assert.ok(Math.abs(Math.abs(spot.z) - railAt(spot.x)) < .05);
    assert.ok(Math.hypot(spot.x - place.x, spot.z) > NEAR, "the middle of the deck is not near");
    // Abeam of that water: the stretch of rail is short.
    assert.ok(Math.abs(spot.x - place.sea.x) <= .8 + 1e-9);
  }
  assert.ok(NEAR < LEAVE);
  assert.equal(leapPlace, places[0]);
  assert.notEqual(placeFor(0).side, placeFor(1).side);
  assert.equal(placeFor(places.length), placeFor(0));
});

test("a visit stays long enough to be walked to, longer at the rail, and ends under the water", () => {
  const longest = (2 * 14 + 8) / PACE;
  assert.ok(PASS.stay > longest, "time to walk the whole deck");
  assert.equal(passOver(PASS.lead + PASS.stay - .1, false), false);
  assert.equal(passOver(PASS.lead + PASS.stay + .1, false), true);
  assert.equal(passOver(PASS.lead + PASS.stay + .1, true), false);
  assert.equal(passAt(places[0], 0).under, true);
  assert.ok(passAt(places[0], PASS.lead + PASS.length / 2).rise > .9);
});

test("the next visitor is one not yet photographed, and once one already photographed comes back", () => {
  assert.equal(nextVisitor([0, 0, 0, 0, 0, 0]), 0);
  assert.equal(nextVisitor([1, 0, 0, 0, 0, 0], 0), 1);
  assert.equal(nextVisitor([1, 1, 0, 0, 0, 0], 1, true), 0);
  assert.equal(nextVisitor([1, 1, 0, 0, 0, 0], 0), 2);
  assert.equal(nextVisitor([1, 1, 1, 1, 1, 1], 5), 0);
  // A box the old filming left part full is not a photograph yet, and becomes one whole.
  const state = normalizeFar({ stage: stage.dolphin, fins: [.4, 1, 0, 0, .7, 0] }, stage.dolphin);
  assert.equal(finCount(state.fins), 1);
  assert.equal(nextVisitor(state.fins, 1), 2);
  assert.equal(recordFin(state, 0), true);
  assert.equal(recordFin(state, 1), false);
  assert.deepEqual(state.fins, [1, 1, 0, 0, .7, 0]);
});

test("through the camera the fin is out for a generous time, comes again soon, and the same at 60 and 30 frames", () => {
  assert.ok(SWIM.up >= 2.5);
  assert.ok(SWIM.under + SWIM.stir <= 3);
  const mid = swimAt(SWIM.stir + SWIM.up / 2);
  assert.equal(mid.up, true);
  assert.ok(mid.rise > .99 && Math.abs(mid.x) < 1e-9);
  assert.equal(swimAt(SWIM.stir - .01).up, false);
  assert.equal(swimAt(SWIM.stir + SWIM.up + .01).rise, 0);
  // The next pass goes the other way, through the same middle.
  const cycle = SWIM.stir + SWIM.up + SWIM.under;
  assert.equal(swimAt(cycle + SWIM.stir + .5).way, -swimAt(SWIM.stir + .5).way);
  for (let t = 0; t < cycle * 2; t += .05) assert.ok(Math.abs(swimAt(t).x) <= SWIM.travel / 2 + 1e-9);
  assert.equal(finWindow(swimAt(.3), 10), false);
  assert.equal(finWindow(swimAt(SWIM.stir + SWIM.up + .6), 10), false);
  let a = 0, b = 0;
  for (let i = 0; i < 180; i++) a += 1 / 60;
  for (let i = 0; i < 90; i++) b += 1 / 30;
  assert.ok(Math.abs(swimAt(a).rise - swimAt(b).rise) < 1e-9);
});

test("the leap gives about two and a half seconds, repeats without end, and the print is of its high part", () => {
  assert.ok(LEAP.length >= 2.4 && LEAP.length <= 2.7);
  const cycle = LEAP.cue + LEAP.length + LEAP.wait;
  assert.equal(leapAt(0).air, false);
  assert.equal(leapAt(LEAP.cue + .01).air, true);
  assert.equal(leapAt(cycle * 7 + LEAP.cue + 1).attempt, 7);
  assert.equal(leapWindow(leapAt(.2), 10), false);
  assert.equal(leapWindow(leapAt(LEAP.cue + LEAP.length + .5), 10), false);
  assert.ok(Math.abs(leapAt(LEAP.cue + LEAP.length / 2).height - 1) < 1e-9);
  assert.equal(leapPose(.02), .34);
  assert.equal(leapPose(.5), .5);
  assert.equal(leapPose(.99), .66);
});

test("each look through the camera is one fixed setting, longer than the old lens for the fin", () => {
  assert.ok(Object.isFrozen(LOOK) && Object.isFrozen(LOOK.fin) && Object.isFrozen(LOOK.leap));
  assert.ok(LOOK.fin.lens < 6.1, "the fin is larger than it was");
  assert.equal(LOOK.bearings.length, 6);
  assert.ok(LOOK.shade > .2 && LOOK.shade < .45);
  // Wide enough for the leap to begin and end in the picture on a phone held upright.
  for (const [w, h] of [[390, 844], [320, 640]]) {
    const wide = 2 * 64 * Math.tan(LOOK.leap.lens * Math.PI / 360) * w / h;
    assert.ok(LEAP.travel + 1.6 < wide, `${w}: the leap leaves the picture`);
    assert.ok(2.4 / wide > .6, `${w}: the dolphin is small`);
  }
});

test("the deck's view only slides, toward the dolphin's water, no faster on the screen than under the boat", () => {
  const p = { x: 6, z: -3 };
  assert.deepEqual(leanFor(p, null), { x: 0, z: 0 });
  for (const place of places) for (let x = -14; x <= 14; x += .5) for (const z of [-3, 0, 3]) {
    const lean = leanFor({ x, z }, place.sea);
    assert.ok(Math.abs(lean.x) <= VIEW.across + 1e-9 && Math.abs(lean.z) <= VIEW.most + 1e-9);
  }
  assert.ok(Math.hypot(leanFor({ x: -12, z: 0 }, places[0].sea).x, leanFor({ x: -12, z: 0 }, places[0].sea).z) < 1e-9, "far along the boat it does not lean");
  for (const [w, h] of [[390, 844], [320, 640]]) {
    assert.ok(PACE * pixelsPer(w, h) <= 149, `${w}: walking moves the screen too fast`);
    assert.ok(VIEW.pace * pixelsPer(w, h) <= 149, `${w}: the view moves too fast`);
  }
  assert.ok(VIEW.pace >= PACE, "the view keeps up with the captain");
});

test("walking is the same at 60 and 30 frames a second", () => {
  const a = walkFor(newWalker(START.x, START.z, START.heading), .7, -.7, 4, 60), b = walkFor(newWalker(START.x, START.z, START.heading), .7, -.7, 4, 30);
  assert.ok(Math.hypot(drawn(a).x - drawn(b).x, drawn(a).z - drawn(b).z) < .05);
});

test("stopped at the dolphin's rail the camera comes up by itself; walking by, or no dolphin, changes nothing", () => {
  const stand = (state, seconds, hz = 60, walked = true) => {
    let wait = 0, t = 0;
    for (; t < seconds; t += 1 / hz) {
      wait = raiseStep(wait, state, 1 / hz);
      if (raiseDue(wait, { pushed: state.pushed, walked })) return +t.toFixed(2);
    }
    return null;
  };
  const at = { near: true, present: true, pushed: false, speed: 0 };
  // Thumb off and feet at rest: about four tenths of a second, the same at 60 and 30 frames.
  assert.ok(Math.abs(stand(at, 3) - RAISE.still) < .04 && Math.abs(stand(at, 3, 30) - RAISE.still) < .07);
  // Held against the rail with the thumb still pushing, creeping at most: about a second.
  assert.ok(Math.abs(stand({ ...at, pushed: true, speed: .6 }, 3) - RAISE.blocked) < .04);
  // Walking along the rail, pushed or coasting to a stop, never.
  assert.equal(stand({ ...at, pushed: true, speed: PACE * .6 }, 20), null);
  assert.equal(stand({ ...at, pushed: true, speed: 1.2 }, 20), null);
  assert.equal(stand({ ...at, speed: .5 }, 20), null);
  // Not at that rail, or no dolphin in that water: never, however long he stands.
  assert.equal(stand({ ...at, near: false }, 20), null);
  assert.equal(stand({ ...at, present: false }, 20), null);
  assert.equal(stand({ ...at, present: false, pushed: true }, 20), null);
  // A step, a glance away, and the count begins again.
  let wait = raiseStep(0, at, .3);
  wait = raiseStep(wait, { ...at, speed: 2 }, 1 / 60);
  assert.equal(wait, 0);
  // Not having walked since the camera was last down he waits longer, so a talk's end does not change the screen.
  assert.ok(Math.abs(stand(at, 5, 60, false) - RAISE.rested) < .04);
  assert.ok(Math.abs(stand({ ...at, pushed: true }, 5, 60, false) - RAISE.rested) < .04);
  assert.ok(RAISE.still >= .3 && RAISE.still <= .5 && RAISE.lift <= .7 && RAISE.held < PACE / 3);
});

test("the deck's words are short, say 찍다 and not 잡다, and the deck has no word for a button", () => {
  const all = Object.values(deckWords).flat();
  for (const line of all) {
    assert.ok(line.length <= 24, line);
    assert.doesNotMatch(line, /잡|친구|식구/u);
  }
  assert.equal(deckWords.raise, undefined, "no button raises the camera");
  assert.equal(deckWords.stop, "뱃전에서 멈추면 사진기를 들어요.");
  assert.equal(deckWords.taken.length, 3);
  assert.equal(SHIP.deck, .84 * SHIP.scale);
});

test("the deck is walked at the height of its planks, and no toe or shadow is drawn past them", () => {
  assert.ok(Math.abs(deckAt(0) - SHIP.deck) < .1);
  assert.ok(deckAt(12) > SHIP.deck + .3 && deckAt(-12) > SHIP.deck + .1, "the planks rise toward both ends");
  for (let x = -13; x <= 13; x += .5) for (const side of [-1, 1]) for (let turn = 0; turn < 24; turn++) for (const stride of [0, 1]) {
    const z = side * Math.max(0, railAt(x)), heading = turn * Math.PI / 12, at = footing({ x, z, heading }, stride);
    assert.ok(Math.hypot(at.x - x, at.z - z) < .5, "only a little further in");
    assert.ok(Math.abs(at.z) <= Math.abs(z) + 1e-9, "never further out");
    const toe = .4 + .28 * stride;
    assert.ok(Math.abs(at.z - Math.cos(heading) * toe) - beamAt(at.x + Math.sin(heading) * toe) < .06);
  }
  assert.deepEqual(footing({ x: 0, z: 0, heading: 1 }, 1), { x: 0, z: 0 }, "nothing changes away from the rail");
  assert.ok(shadeRoom(0, 0) > .62 && shadeRoom(0, railAt(0)) < .62 && shadeRoom(0, beamAt(0)) === 0);
});
