// The lionfish's own rules: a fast captain opens the fans, a slow one is let near,
// a short stay beside it collects, and nothing ever fails.
import test from "node:test";
import assert from "node:assert/strict";
import {
  LION, lionfishResidents, lionfishClear, newLionfish, stepLionfish, lionfishSpread, lionfishLean,
  lionfishCalmPace, lionfishCalmStick, lionfishDistance, lionWords, arrivalLine,
} from "../site/studies/captain-dive/reef-lionfish.mjs";
import { LIONFISH_ID, reefSpecies as species, homeOf, contains } from "../site/studies/captain-dive/reef-species.mjs";
import { duelEntries, SPEED } from "../site/studies/captain-dive/reef-motion.mjs";
import { BUOYS } from "../site/studies/captain-dive/reef-buoys.mjs";
import { corals, rocks, zAt, swimFoot, SHARK_ROCK } from "../site/studies/captain-dive/reef-sea.mjs";
import { stingrayResidents } from "../site/studies/captain-dive/reef-stingray.mjs";
import { AIM, swimGain } from "../site/studies/captain-dive/reef-aim.mjs";
import { STICK_RANGE } from "../site/studies/captain-dive/reef-controls.mjs";

const FULL = SPEED.water;
// The share of full thrust a stick pushed `px` pixels asks for (reef.mjs: player.pace).
const paceOf = px => { const l = px / STICK_RANGE; return l < AIM.swim ? 0 : Math.min(1, l * swimGain(l)); };
const at = (state, dx, dz, pace = 0) => ({ x: state.entry.x + dx, z: state.entry.z + dz, pace });
const run = (state, captain, seconds, hz = 60, open = true) => {
  for (let i = 0; i < Math.round(seconds * hz); i++) stepLionfish(state, typeof captain === "function" ? captain(i / hz) : captain, 1 / hz, open);
  return state;
};
// A hand that always steers at the fish: `stick(t)` gives the pixels pushed.
function hand(stick, hz = 60, limit = 90, from = [1.5, 5.5]) {
  const state = newLionfish(lionfishResidents[0]), captain = at(state, ...from);
  let startles = 0, farthest = 0;
  for (let i = 0; i < limit * hz; i++) {
    const t = i / hz, pace = paceOf(stick(t, state, captain)), p = state.position;
    const dx = p.x - captain.x, dz = p.z - captain.z, d = Math.hypot(dx, dz);
    captain.pace = pace;
    if (d > .35) {
      const step = Math.min(d - .3, FULL * pace / hz);
      captain.x += dx / d * step;
      captain.z += dz / d * step;
    }
    stepLionfish(state, captain, 1 / hz);
    startles = state.startles;
    farthest = Math.max(farthest, Math.hypot(p.x - state.entry.x, p.z - state.entry.z));
    if (state.caught) return { seconds: t, startles, farthest };
  }
  return { seconds: Infinity, startles, farthest };
}

test("the lionfish lives on open ground below the coral wall, clear of everything else", () => {
  assert.ok(lionfishResidents.length >= 1 && lionfishResidents.length <= 2);
  assert.equal(species[LIONFISH_ID].gesture, "sneak");
  const habitat = homeOf(LIONFISH_ID);
  assert.equal(habitat.name, "산호 벽");
  for (const home of lionfishResidents) {
    assert.equal(home.s, LIONFISH_ID);
    assert.ok(contains(habitat, home.x, home.z));
    // Below the foot of the wall, in the deep water, with room to step back.
    assert.ok(home.z <= swimFoot(home.x) - 3);
    assert.ok(lionfishClear(home.x, home.z));
    // No coral patch keeps a stem here: reef-world.mjs leaves `bare` metres open around each place.
    assert.ok(LION.bare >= LION.leash + .5);
    // Away from the buoys, the ray, the shark's boulder, the coral of chapter three and every other animal.
    for (const buoy of BUOYS) assert.ok(Math.hypot(home.x - buoy.x, home.z - buoy.z) > 10);
    for (const ray of stingrayResidents) assert.ok(Math.hypot(home.x - ray.x, home.z - ray.z) > 9);
    assert.ok(Math.hypot(home.x - SHARK_ROCK[0], home.z - SHARK_ROCK[1]) > 15);
    assert.ok(Math.hypot(home.x - 8.3, home.z - zAt(87.4)) > 20);
    for (const other of duelEntries) if (other.s !== LIONFISH_ID)
      assert.ok(Math.hypot(home.x - other.x, home.z - other.z) > LION.leash + 3, "clear of species " + other.s);
    // From the deep buoy the fish lies to the right of the ray: the way there leaves the ray's sand.
    for (const ray of stingrayResidents) assert.ok(home.x > ray.x + 3);
  }
  // The dark boulder stands right behind the first one, as seen from the shore.
  const [first] = lionfishResidents;
  assert.ok(rocks.some(([x, z, w, r]) => Math.abs(first.x - x) < w && z < first.z && first.z - z < r + 1.6));
  assert.ok(corals.length > 0);
  assert.equal(duelEntries.filter(e => e.s === LIONFISH_ID).length, lionfishResidents.length);
});

test("a fast captain opens the fans in a quarter second; the fish steps aside, never far", () => {
  const state = newLionfish(lionfishResidents[0]);
  assert.ok(Math.abs(lionfishSpread(state) - LION.rest) < 1e-9);
  // Outside what it sees nothing happens, however fast.
  run(state, at(state, 0, LION.seen + .5, 1), 2);
  assert.equal(state.startles, 0);
  const rush = at(state, .4, 4.5, 1);
  run(state, rush, .25);
  assert.ok(state.startled && state.alarm > .98 && lionfishSpread(state) > .98);
  assert.ok(lionfishLean(state) > .45);
  run(state, rush, 4);
  const p = state.position, gone = Math.hypot(p.x - state.entry.x, p.z - state.entry.z);
  assert.ok(gone > .8 && gone <= LION.room + 1e-6);
  assert.ok(lionfishClear(p.x, p.z));
  // Open, it faces the shore side, where the camera stands, within `front`.
  assert.ok(Math.abs(Math.atan2(Math.sin(p.heading), Math.cos(p.heading))) <= LION.front + 1e-6);
  assert.equal(state.fill, 0);
  // The captain slows: the fans stay open for `hold`, then fold slowly.
  const slow = { ...rush, pace: .5 };
  run(state, slow, LION.hold - .2);
  assert.ok(state.startled && lionfishSpread(state) > .98);
  run(state, slow, .3);
  assert.ok(!state.startled);
  run(state, slow, LION.fold * .5);
  assert.ok(lionfishSpread(state) > LION.rest + .1 && lionfishSpread(state) < .9);
  run(state, slow, LION.fold);
  assert.equal(state.alarm, 0);
  assert.equal(state.startles, 1);
});

test("a slow captain is let near; a short stay folds the fins flat, turns the fish and collects", () => {
  const state = newLionfish(lionfishResidents[0]);
  const beside = at(state, 2, .4, paceOf(30));
  assert.ok(beside.pace > .4 && beside.pace < LION.slow);
  let last = LION.rest, turned = -1;
  for (let i = 0; i < 6; i++) {
    run(state, beside, LION.dwell / 7);
    assert.ok(!state.startled && !state.caught);
    // The fins fold a little more each moment: how long is left reads without words.
    assert.ok(lionfishSpread(state) < last);
    last = lionfishSpread(state);
    const toCaptain = Math.atan2(beside.x - state.position.x, beside.z - state.position.z);
    const facing = Math.cos(state.position.heading - toCaptain);
    assert.ok(facing >= turned - 1e-6);
    turned = facing;
  }
  assert.ok(last < LION.rest * .4);
  run(state, beside, LION.dwell / 3);
  assert.ok(state.caught);
  assert.equal(state.startles, 0);
  // A trip that cannot take it (bubble full, already with the captain) never fills.
  const closed = newLionfish(lionfishResidents[0]);
  run(closed, beside, 6, 60, false);
  assert.ok(!closed.caught && closed.fill === 0);
  // Leaving empties the bubble slowly; it is not lost at once.
  const left = newLionfish(lionfishResidents[0]);
  run(left, beside, LION.dwell * .7);
  const had = left.fill;
  run(left, at(left, 5, 2, paceOf(30)), .4);
  assert.ok(left.fill > had - .25 && left.fill < had);
});

// What the screen shows, as the rule sees it: metres across, and metres up past the helmet's middle.
const helmetOf = captain => ({ x: captain.x, y: 0, z: captain.z - .5 });
const onScreen = (state, captain) => {
  const p = state.position, h = captain.helmet, pitch = Math.atan2(13.6, 13);
  return { across: p.x - h.x, up: (h.z - p.z) * Math.sin(pitch) + (p.y - h.y) * Math.cos(pitch) };
};
const clearOf = spread => LION.helmet + LION.girth + LION.fan * spread;

test("on the screen it keeps clear of the captain's helmet: a soft step to the side while the bubble fills", () => {
  for (const dx of [-.1, 0, .1]) {
    const state = newLionfish(lionfishResidents[0]);
    // The captain creeps up from the shore side, straight at the fish: the helmet would cover it.
    const captain = t => { const c = at(state, dx, Math.max(1.6, 4.4 - .6 * t), paceOf(26)); c.helmet = { ...helmetOf(c), y: state.position.y + 3.3 }; return c; };
    let fastest = 0, before = state.position.x;
    for (let i = 0; i < 60 * 6 && !state.caught; i++) {
      stepLionfish(state, captain(i / 60), 1 / 60);
      fastest = Math.max(fastest, Math.abs(state.position.x - before) * 60);
      before = state.position.x;
    }
    assert.ok(state.caught, "the bubble filled while it gave way");
    assert.equal(state.startles, 0);
    const seen = onScreen(state, captain(6));
    assert.ok(seen.across <= -clearOf(0), "to the left of the helmet: " + seen.across);
    // A soft step, never a dart, and it stays within the collecting distance and its room.
    assert.ok(fastest <= LION.yield + 1e-6);
    assert.ok(lionfishDistance(state, captain(6)) < LION.near);
    assert.ok(Math.hypot(state.position.x - state.entry.x, state.position.z - state.entry.z) <= LION.room + 1e-6);
  }
  // Already on the right, it keeps to the right and never crosses behind the captain.
  const right = newLionfish(lionfishResidents[0]), c = at(right, -.8, 3, paceOf(26));
  c.helmet = { ...helmetOf(c), y: right.position.y + 3.3 };
  run(right, c, 2);
  assert.ok(onScreen(right, c).across >= clearOf(lionfishSpread(right)));
  // A captain farther from the shore stands behind the fish on the screen: nothing to step away from.
  const behind = newLionfish(lionfishResidents[0]), b = at(behind, 0, -2.2, paceOf(26));
  b.helmet = { ...helmetOf(b), y: behind.position.y + 3.3 };
  run(behind, b, 1);
  assert.ok(Math.abs(behind.position.x - behind.entry.x) < .05);
  // Startled with the fans open it needs more room, and takes it faster.
  const open = newLionfish(lionfishResidents[0]), r = at(open, 0, 2.6, 1);
  r.helmet = { ...helmetOf(r), y: open.position.y + 3.3 };
  run(open, r, 1.2);
  assert.ok(open.startled && Math.abs(onScreen(open, r).across) >= clearOf(1));
  // Past its room a rock or the leash stops it: it never leaves the habitat's clear water.
  assert.ok(lionfishClear(open.position.x, open.position.z));
});

test("it grows used to a hasty captain, and a captain who waits is joined", () => {
  assert.ok(Math.abs(lionfishCalmPace(0) - LION.slow) < 1e-9);
  assert.ok(lionfishCalmPace(LION.patience) > 1);
  for (let s = 0; s < LION.patience; s += 3) assert.ok(lionfishCalmPace(s + 3) > lionfishCalmPace(s));
  // The stick's pale disc: a little past three quarters of its travel at first, all of it in the end.
  const first = lionfishCalmStick(0);
  assert.ok(first > 34 && first < 40);
  assert.ok(Math.abs(paceOf(first) - LION.slow) < 1e-6);
  assert.equal(lionfishCalmStick(LION.patience), STICK_RANGE);
  // Waiting four metres away without touching the stick: the fish comes over and the bubble fills.
  const state = newLionfish(lionfishResidents[0]), still = at(state, 1, 4.6, 0);
  assert.ok(lionfishDistance(state, still) > LION.near);
  let seconds = 0;
  while (!state.caught && seconds < 30) { run(state, still, .5); seconds += .5; }
  assert.ok(state.caught && seconds < 12, "joined after " + seconds + " s");
  assert.equal(state.startles, 0);
});

test("three hands all collect: slow at once, full push and a shaky thumb within a minute, the same at 30 and 60 Hz", () => {
  const hands = {
    slow: () => 30,
    full: () => STICK_RANGE,
    // A thumb that cannot hold still: full push, a pause, a gentle push, over and over.
    shaky: t => [48, 48, 0, 31, 48, 26, 0, 48][Math.floor(t / .45) % 8],
  };
  const times = {};
  for (const [name, stick] of Object.entries(hands)) {
    const sixty = hand(stick, 60), thirty = hand(stick, 30);
    times[name] = sixty.seconds;
    assert.ok(Number.isFinite(sixty.seconds), name + " collects");
    assert.ok(Math.abs(sixty.seconds - thirty.seconds) < .12, name + ": " + sixty.seconds + " at 60 Hz, " + thirty.seconds + " at 30 Hz");
    assert.equal(sixty.startles, thirty.startles);
    assert.ok(sixty.farthest <= LION.room + 1e-6);
  }
  assert.ok(times.slow < 6, "slow: " + times.slow);
  assert.ok(times.full > 8 && times.full < 45, "full push: " + times.full);
  assert.ok(times.shaky < 60, "shaky: " + times.shaky);
  // The full push is slower than the slow hand: coming slowly is what pays.
  assert.ok(times.full > times.slow * 2);
});

test("the fish is the same at any frame rate and survives a stalled frame", () => {
  const path = t => ({ x: lionfishResidents[0].x + 1 + Math.sin(t), z: lionfishResidents[0].z + 4 - .4 * t, pace: t < 2 ? 1 : .5 });
  const a = run(newLionfish(lionfishResidents[0]), path, 6, 60), b = run(newLionfish(lionfishResidents[0]), path, 6, 30);
  assert.ok(Math.abs(a.position.x - b.position.x) < .08 && Math.abs(a.position.z - b.position.z) < .08);
  assert.ok(Math.abs(a.alarm - b.alarm) < .08 && Math.abs(a.fill - b.fill) < .08);
  const stalled = newLionfish(lionfishResidents[0]);
  stepLionfish(stalled, path(0), 3);
  for (const v of [stalled.position.x, stalled.position.z, stalled.position.y, stalled.alarm, stalled.fill]) assert.ok(Number.isFinite(v));
  assert.ok(stalled.clock <= .26);
  // No captain in its water: it drifts home and folds.
  const alone = run(newLionfish(lionfishResidents[0]), at(newLionfish(lionfishResidents[0]), .4, 3, 1), 3);
  run(alone, null, 12);
  assert.ok(Math.hypot(alone.position.x - alone.entry.x, alone.position.z - alone.entry.z) < .05);
  assert.equal(alone.alarm, 0);
});

test("the words stay short and say what to do, never a failure", () => {
  for (const line of [lionWords.fast, lionWords.calm, lionWords.label, arrivalLine]) assert.ok(line.length <= 26);
  assert.equal(lionWords.fast, "천천히 다가가요");
  assert.equal(lionWords.calm, "곁에 가만히 있어요");
  const card = species[LIONFISH_ID];
  assert.equal(card.name, "쏠배감펭");
  assert.equal(card.why, "부채처럼 펼치는 지느러미를 보여 주고 싶어요.");
  assert.match(card.trait, /독이 있으니 만지지 않고/);
  for (const text of [card.memo, card.why, card.size, card.livesIn, card.trait, card.tip, card.hint]) assert.doesNotMatch(text, /잡/);
});
