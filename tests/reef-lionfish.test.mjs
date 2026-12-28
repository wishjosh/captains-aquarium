import test from "node:test";
import assert from "node:assert/strict";
import {
  LION, lionfishResidents, lionfishClear, newLionfish, stepLionfish, lionfishSpread, lionfishLean, lionfishReadingPose,
  lionfishDistance, arrivalLine,
} from "../site/studies/captain-dive/reef-lionfish.mjs";
import { LIONFISH_ID, reefSpecies as species, homeOf, contains, methodText } from "../site/studies/captain-dive/reef-species.mjs";
import { duelEntries } from "../site/studies/captain-dive/reef-motion.mjs";
import { BUOYS } from "../site/studies/captain-dive/reef-buoys.mjs";
import { corals, rocks, zAt, swimFoot, SHARK_ROCK } from "../site/studies/captain-dive/reef-sea.mjs";
import { stingrayResidents } from "../site/studies/captain-dive/reef-stingray.mjs";

const newFish = () => newLionfish(lionfishResidents[0], () => .47);
const at = (state, dx, dz, pace = 0) => ({ x: state.entry.x + dx, z: state.entry.z + dz, pace });
const run = (state, captain, seconds, hz = 60, open = true) => {
  for (let i = 0; i < Math.round(seconds * hz); i++) stepLionfish(state, typeof captain === "function" ? captain(i / hz) : captain, 1 / hz, open);
  return state;
};
function until(state, phase, captain) {
  for (let i = 0; i < 1200 && state.phase !== phase; i++) stepLionfish(state, captain, 1 / 120);
  assert.equal(state.phase, phase);
}

test("the lionfish lives on open ground below the coral wall, clear of other encounters", () => {
  assert.ok(lionfishResidents.length >= 1 && lionfishResidents.length <= 2);
  assert.equal(species[LIONFISH_ID].gesture, "sneak");
  const habitat = homeOf(LIONFISH_ID);
  assert.equal(habitat.name, "산호 벽");
  for (const home of lionfishResidents) {
    assert.equal(home.s, LIONFISH_ID);
    assert.ok(contains(habitat, home.x, home.z));
    assert.ok(home.z <= swimFoot(home.x) - 3);
    assert.ok(lionfishClear(home.x, home.z));
    assert.ok(LION.bare >= LION.leash + .5);
    for (const buoy of BUOYS) assert.ok(Math.hypot(home.x - buoy.x, home.z - buoy.z) > 10);
    for (const ray of stingrayResidents) {
      assert.ok(Math.hypot(home.x - ray.x, home.z - ray.z) > 9);
      assert.ok(home.x > ray.x + 3);
    }
    assert.ok(Math.hypot(home.x - SHARK_ROCK[0], home.z - SHARK_ROCK[1]) > 15);
    assert.ok(Math.hypot(home.x - 8.3, home.z - zAt(87.4)) > 20);
    for (const other of duelEntries) if (other.s !== LIONFISH_ID)
      assert.ok(Math.hypot(home.x - other.x, home.z - other.z) > LION.leash + 3, "clear of species " + other.s);
  }
  const [first] = lionfishResidents;
  assert.ok(rocks.some(([x, z, w, r]) => Math.abs(first.x - x) < w && z < first.z && first.z - z < r + 1.6));
  assert.ok(corals.length > 0);
  assert.equal(duelEntries.filter(e => e.s === LIONFISH_ID).length, lionfishResidents.length);
});

test("the first warning visibly raises the fins with time to stop", () => {
  const state = newFish(), captain = at(state, .9, 4);
  assert.ok(Math.abs(lionfishSpread(state) - LION.rest) < 1e-9);
  until(state, "warning", captain);
  const first = state.duration;
  run(state, captain, .55);
  assert.equal(state.phase, "warning");
  assert.ok(first >= 1.4);
  assert.ok(lionfishSpread(state) > .52);
  assert.ok(lionfishLean(state) > 0);
  until(state, "open", captain);
  run(state, captain, .25);
  assert.ok(lionfishSpread(state) > .98);
  until(state, "fold", captain);
  until(state, "rest", captain);
  assert.equal(state.alarm, 0);
  assert.equal(state.progress, 0, "waiting beside the fish did not earn a drop");
});

test("the crest rises before the half-open warning fans shiver, and the photo pose keeps a shared opening", () => {
  const state = newFish(), captain = at(state, 1, 4);
  assert.ok(lionfishReadingPose(state).fans < .07);
  until(state, "warning", captain);
  run(state, captain, .19);
  const early = lionfishReadingPose(state);
  assert.ok(early.dorsal > .5 && early.fans < .16);
  run(state, captain, .39);
  const warning = lionfishReadingPose(state);
  assert.ok(warning.dorsal > .85 && warning.fans > .38 && warning.fans < .51);
  run(state, captain, .08);
  assert.notEqual(lionfishReadingPose(state).fans, warning.fans);
  until(state, "open", captain);
  run(state, captain, .27);
  assert.deepEqual(lionfishReadingPose(state), { fans: 1, dorsal: 1 });
  const photo = { alarm: .68, fill: 0 };
  const opened = lionfishSpread(photo);
  assert.deepEqual(lionfishReadingPose(photo), { fans: opened, dorsal: opened });
});

function approachOnce(state, captain) {
  until(state, "approach", captain);
  for (let i = 0; i < 120; i++) {
    captain.z -= .009;
    captain.pace = .6;
    run(state, captain, 1 / 60);
  }
  assert.ok(state.advance > .62);
  captain.pace = 0;
  until(state, "open", captain);
  until(state, "fold", captain);
  until(state, "rest", captain);
}

test("each fresh approach and stop earns one drop, and the third folds the fins toward the captain", () => {
  const state = newFish();
  for (let i = 1; i <= LION.steps; i++) {
    const captain = at(state, 2.2, 2.7 - i * .16);
    approachOnce(state, captain);
    assert.equal(state.progress, i);
    assert.equal(state.caught, i === LION.steps);
    if (state.caught) {
      const face = Math.atan2(captain.x - state.position.x, captain.z - state.position.z);
      assert.ok(Math.cos(face - state.position.heading) > .94);
      assert.equal(lionfishSpread(state), 0);
    }
  }
});

test("rushing when the fins are open causes one flinch and never spends earned drops", () => {
  const state = newFish();
  const captain = at(state, 2.5, 2.9);
  approachOnce(state, captain);
  assert.equal(state.progress, 1);
  let oldWarning, oldHold;
  for (let i = 0; i < 4; i++) {
    until(state, "warning", captain);
    if (i === 0) oldWarning = state.duration;
    if (i === 3) assert.ok(state.duration > oldWarning);
    until(state, "open", captain);
    if (i === 0) oldHold = state.duration;
    if (i === 3) assert.ok(state.duration < oldHold);
    captain.pace = 1;
    run(state, captain, .5);
    assert.ok(state.startled);
    assert.equal(state.startles, i + 1);
    until(state, "fold", captain);
    assert.equal(state.progress, 1);
    assert.equal(state.caught, false);
    assert.ok(lionfishClear(state.position.x, state.position.z));
    captain.pace = 0;
    until(state, "rest", captain);
  }
});

test("a still captain nearby or closed collection cannot fill the drops", () => {
  for (const dz of [2, 5]) {
    const state = newFish();
    run(state, at(state, 1, dz), 60);
    assert.equal(state.progress, 0);
    assert.equal(state.startles, 0);
    assert.equal(state.caught, false);
  }
  const closed = newFish();
  run(closed, t => at(closed, 2, 4 - .4 * t, 1), 6, 60, false);
  assert.equal(closed.phase, "rest");
  assert.equal(closed.progress, 0);
  assert.equal(closed.alarm, 0);
});

test("it makes room to the same side of the captain's helmet and stays inside clear water", () => {
  for (const dx of [-.1, 0, .1, -.8]) {
    const state = newFish();
    const captain = at(state, dx, 2.6, 1);
    captain.helmet = { x: captain.x, y: state.position.y + 3.3, z: captain.z - .5 };
    until(state, "open", captain);
    run(state, captain, .6);
    const span = state.position.x - captain.helmet.x;
    assert.equal(Math.sign(span), dx === -.8 ? 1 : -1);
    assert.ok(Math.abs(span) >= LION.helmet + LION.girth + LION.fan * lionfishSpread(state));
    assert.ok(Math.hypot(state.position.x - state.entry.x, state.position.z - state.entry.z) <= LION.room + 1e-6);
    assert.ok(lionfishClear(state.position.x, state.position.z));
    assert.ok(lionfishDistance(state, captain) < LION.seen);
  }
});

// The screen never finds clear water for the fins: the worst place a captain can stop.
const crowded = { clear: () => false, sidestep: () => 0, belowHead: () => false };

test("a captain who stops where the fins have no clear water still sees the whole signal", () => {
  const state = newFish(), captain = { ...at(state, .4, 2), room: crowded };
  for (let lap = 1; lap <= 3; lap++) {
    until(state, "warning", captain);
    until(state, "open", captain);
    until(state, "fold", captain);
    until(state, "rest", captain);
    assert.equal(state.laps, lap);
  }
  assert.equal(state.progress, 0);
  assert.ok(state.idle >= 2, "the words come back after two turns without a drop");
});

test("swimming into the warning counts as hurrying, and hurrying twice over keeps the warning whole", () => {
  let clear = true;
  const room = { clear: () => clear, sidestep: () => 0, belowHead: () => false };
  const state = newFish(), captain = { ...at(state, .4, 2.4), room };
  until(state, "warning", captain);
  clear = false;
  until(state, "yield", captain);
  assert.equal(state.hurried, 1);
  assert.equal(state.startles, 0);
  state.hurried = 4;
  until(state, "warning", captain);
  until(state, "open", captain);
  assert.equal(state.hurried, 4);
});

test("a fish with the captain right beside it eases off, so there is water to cross again", () => {
  for (const [dx, dz] of [[.5, .3], [-.5, .3], [0, .7], [.4, -.4]]) {
    const state = newFish(), captain = at(state, dx, dz);
    let widest = 0;
    run(state, () => { widest = Math.max(widest, lionfishDistance(state, captain)); return captain; }, 8);
    assert.ok(widest >= LION.beside, `${dx}, ${dz}: ${widest}`);
    assert.ok(lionfishClear(state.position.x, state.position.z));
    assert.equal(state.progress, 0, "standing still still earns nothing");
  }
});

test("swimming on without a stop never collects the fish, however often it startles", () => {
  const state = newFish();
  run(state, () => ({ x: state.position.x + .9, z: state.position.z + 2, pace: 1 }), 90);
  assert.ok(state.startles >= 6);
  assert.equal(state.progress, 0);
});

test("fixed ticks give the same fin rhythm at 30 and 60 Hz and tolerate a stalled frame", () => {
  const path = t => ({ x: lionfishResidents[0].x + 1 + Math.sin(t), z: lionfishResidents[0].z + 4 - .4 * t, pace: t < 2 ? 1 : .5 });
  const a = run(newFish(), path, 6), b = run(newFish(), path, 6, 30);
  assert.equal(a.phase, b.phase);
  assert.ok(Math.abs(a.position.x - b.position.x) < .08 && Math.abs(a.position.z - b.position.z) < .08);
  assert.ok(Math.abs(a.alarm - b.alarm) < .08);
  const stalled = newFish();
  stepLionfish(stalled, path(0), 3);
  assert.ok(stalled.clock <= .26);
  for (const v of [stalled.position.x, stalled.position.z, stalled.position.y, stalled.alarm, stalled.fill]) assert.ok(Number.isFinite(v));
});

test("the notebook still separates the game directions from the species facts", () => {
  assert.ok(arrivalLine.length <= 26);
  const card = species[LIONFISH_ID];
  assert.equal(card.name, "쏠배감펭");
  assert.equal(card.why, "부채처럼 펼치는 지느러미를 보여 주고 싶어요.");
  assert.match(card.trait, /독이 있으니 만지지 않고/);
  assert.match(card.tip, /접으면 다가가고, 세우면 멈춰요/);
  assert.match(methodText(card), /세 번/);
  for (const text of [card.memo, card.why, card.size, card.livesIn, card.trait, card.tip, card.hint]) assert.doesNotMatch(text, /잡/);
});
