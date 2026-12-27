// Autumn's shoal game: the horse mackerel take in a captain who swims beside them, lean before they turn,
// ring a captain who has turned with them three times, and never punish a miss. Nothing of it is saved,
// and no other season loads it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const previous = globalThis.location;
globalThis.location = { search: "?who=kid" };
const dive = "../site/studies/captain-dive/";
const M = await import(dive + "reef-mackerel.mjs");
const { newSwimmer, swimFromBoat, routeDepth, SPEED } = await import(dive + "reef-motion.mjs");
const { steerFine, swimGain, AIM } = await import(dive + "reef-aim.mjs");
const { stickAxes, STICK_RANGE } = await import(dive + "reef-controls.mjs");
const { MIDDLE_BUOY, BUOYS } = await import(dive + "reef-buoys.mjs");
const { zAt, rocks } = await import(dive + "reef-sea.mjs");
const { reefSpecies } = await import(dive + "reef-species.mjs");
const { seasonOf } = await import(dive + "reef-season.mjs");
if (previous === undefined) delete globalThis.location;
else globalThis.location = previous;

const { SHOAL, places, newShoal, stepShoal, turnTo, tellOf, turnPlan, shoalEase, shoalClear, shoalNear, besideShoal, shoalWords } = M;
const RAD = Math.PI / 180;
const read = name => fs.readFileSync(new URL(dive + name, import.meta.url), "utf8");
const ahead = h => [Math.sin(h), -Math.cos(h)], right = h => [Math.cos(h), Math.sin(h)];

// A captain held in the place beside the shoal, heading wherever `heading(state)` says.
function ghost(state, heading, { pace = .8, b = 2.5, a = 0 } = {}) {
  const [fx, fz] = ahead(state.frame), [rx, rz] = right(state.frame);
  return { x: state.x + fx * a + rx * b, z: state.z + fz * a + rz * b, heading: typeof heading === "function" ? heading(state) : heading, pace };
}
// The heading of a captain who turns as the fish do, and of one who never turns.
const withFish = s => s.turn ? (s.clock - s.turn.at >= s.turn.tell ? s.turn.to : s.turn.from) : s.h;
const never = s => s.turn ? s.turn.from : s.h;
// Runs the shoal with a captain made anew each frame; returns every event with its time.
function play(state, captain, seconds, hz = 60, until) {
  const log = [];
  let held = null;
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    // In the ring and after it the captain stays where it is.
    if (state.mode === "cruise" || state.mode === "scatter" || !held) held = captain ? captain(state) : null;
    else held = { ...held, pace: 0 };
    for (const e of stepShoal(state, held, 1 / hz)) log.push([e, +state.clock.toFixed(2)]);
    if (until && log.some(([e]) => e === until)) break;
  }
  return log;
}
const names = log => log.map(([e]) => e);
const timeOf = (log, name, nth = 0) => log.filter(([e]) => e === name)[nth]?.[1];

test("the shoal has the wide water to itself, clear of the buoy, the weed and the rocks", () => {
  const { x0, x1, z0, z1 } = SHOAL.field;
  // Between the kelp, which ends 51 m out, and the island rocks, which begin 81 m out.
  assert.ok(z1 <= zAt(56) && z0 >= zAt(78));
  assert.ok(x1 - x0 >= 30);
  assert.ok(shoalClear(SHOAL.start.x, SHOAL.start.z));
  assert.ok(!shoalClear(MIDDLE_BUOY.x, MIDDLE_BUOY.z));
  assert.ok(!shoalClear(MIDDLE_BUOY.x + SHOAL.buoy - .3, MIDDLE_BUOY.z));
  // The buoy's ring takes a captain up from about a metre: the captain beside the shoal stays out of it.
  assert.ok(SHOAL.buoy - SHOAL.gap[0] - 1.2 > 2);
  for (const buoy of BUOYS) if (buoy !== MIDDLE_BUOY) assert.ok(!shoalClear(buoy.x, buoy.z) || Math.hypot(buoy.x - MIDDLE_BUOY.x, buoy.z - MIDDLE_BUOY.z) < .01, "another buoy in the shoal's water");
  // No rock stands where the shoal's middle may be, with the shoal's half width to spare.
  for (const [x, z, wide, deep] of rocks) {
    const nx = Math.max(x0, Math.min(x1, x)), nz = Math.max(z0, Math.min(z1, z));
    assert.ok(Math.hypot(x - nx, z - nz) > Math.max(wide, deep) + SHOAL.width + 1, `rock at ${x}, ${z}`);
  }
});

test("sixteen fish in five rows, as long as the screen is wide enough to show", () => {
  assert.equal(places.length, SHOAL.count);
  assert.equal(SHOAL.count, 16);
  for (const p of places) {
    // One fish leads the shoal and one closes it, half a metre out.
    assert.ok(Math.abs(p.a) <= SHOAL.length + .8 && Math.abs(p.b) <= SHOAL.width + .01);
  }
  // No two fish share a place.
  for (const p of places) for (const q of places) if (p !== q) assert.ok(Math.hypot(p.a - q.a, p.b - q.b) > .7, `${p.a}, ${p.b} and ${q.a}, ${q.b}`);
  assert.deepEqual(places.map(p => p.order).sort((a, b) => a - b), [...places.keys()]);
  // 390 px show 9.6 m across: the shoal, the gap and the captain fit side by side, and so does the ring.
  assert.ok(2 * SHOAL.width + SHOAL.gap[0] + 1 < 9.6 * .7);
  assert.ok(2 * SHOAL.round + 1.2 < 9.6 * .75);
});

test("alone, the shoal keeps to its water for ten minutes and no fish jumps or strays", () => {
  for (const seed of [1, 2, 3]) {
    const state = newShoal(seed);
    let before = state.fish.map(f => ({ x: f.x, z: f.z, h: f.h })), turns = 0, worst = 0, stray = 0;
    for (let i = 0; i < 600 * 60; i++) {
      for (const e of stepShoal(state, null, 1 / 60)) if (e === "turn") turns++;
      assert.ok(state.x > SHOAL.field.x0 - 1.5 && state.x < SHOAL.field.x1 + 1.5 && state.z > SHOAL.field.z0 - 1.5 && state.z < SHOAL.field.z1 + 1.5, `left its water at ${i / 60}s`);
      assert.ok(Math.hypot(state.x - MIDDLE_BUOY.x, state.z - MIDDLE_BUOY.z) > SHOAL.buoy - 1.5);
      const [fx, fz] = ahead(state.frame), [rx, rz] = right(state.frame);
      state.fish.forEach((f, n) => {
        worst = Math.max(worst, Math.hypot(f.x - before[n].x, f.z - before[n].z) * 60);
        assert.ok(Math.abs(turnTo(before[n].h, f.h)) <= SHOAL.veer / 60 + 1e-6);
        const p = places[n];
        stray = Math.max(stray, Math.hypot(f.x - (state.x + fx * p.a + rx * p.b), f.z - (state.z + fz * p.a + rz * p.b)));
        before[n] = { x: f.x, z: f.z, h: f.h };
      });
      assert.equal(state.taken, false);
      assert.equal(state.mode, "cruise");
    }
    // It turns again and again, never faster than a fish swims, and stays a shoal through every turn.
    assert.ok(turns >= 60 && turns <= 140, `turns ${turns}`);
    assert.ok(worst <= SHOAL.cruise + SHOAL.catchUp + .01, `fastest ${worst}`);
    // Through a wide turn the fish come round where they are and the rows close up after them.
    assert.ok(stray < 4.2, `farthest from its place ${stray}`);
    assert.equal(state.misses + state.scatters + state.turns, 0);
  }
});

test("thirty and sixty frames a second give the same shoal", () => {
  // Alone: the same turns at the same moments, the same place.
  const alone60 = newShoal(7), alone30 = newShoal(7);
  const l60 = play(alone60, null, 60, 60), l30 = play(alone30, null, 60, 30);
  assert.ok(l60.length >= 8);
  assert.deepEqual(names(l60), names(l30));
  l60.forEach(([, at], n) => assert.ok(Math.abs(at - l30[n][1]) < .04));
  assert.ok(Math.hypot(alone60.x - alone30.x, alone60.z - alone30.z) < .05);
  alone60.fish.forEach((f, n) => assert.ok(Math.hypot(f.x - alone30.fish[n].x, f.z - alone30.fish[n].z) < .05));
  // With a captain, who is seen once a frame: the same game, within a step of the captain's.
  const a = newShoal(7), b = newShoal(7);
  const la = play(a, s => ghost(s, withFish), 20, 60), lb = play(b, s => ghost(s, withFish), 20, 30);
  assert.deepEqual(names(la), names(lb));
  la.forEach(([name, at], n) => assert.ok(Math.abs(at - lb[n][1]) < .25, `${name} at ${at} and ${lb[n][1]}`));
  assert.ok(Math.abs(a.clock - b.clock) < .02);
  // Up to the first turn together the two are in the same place; after it a turn may be chosen a little otherwise.
  const c60 = newShoal(7), c30 = newShoal(7);
  play(c60, s => ghost(s, withFish), 20, 60, "together");
  play(c30, s => ghost(s, withFish), 20, 30, "together");
  assert.ok(Math.abs(c60.clock - c30.clock) < .1);
  assert.ok(Math.hypot(c60.x - c30.x, c60.z - c30.z) < .4, `apart ${Math.hypot(c60.x - c30.x, c60.z - c30.z)}`);
  // A stalled frame is not made up for all at once.
  const c = newShoal(7), before = c.clock;
  stepShoal(c, null, 5);
  assert.ok(c.clock - before <= .26);
});

test("the shoal is slower than the captain swims comfortably, and waits or hurries a little", () => {
  // Measured with the dive's own swim: metres a second under a stick held `px` pixels up.
  const speedAt = px => {
    const p = { ...newSwimmer(), x: 0, z: zAt(66), air: 1, heading: 0 };
    p.y = -routeDepth(p.z, p.x);
    for (let i = 0; i < 4 * 60; i++) captainStep(p, [0, -px], 1 / 60);
    const from = p.z;
    for (let i = 0; i < 4 * 60; i++) captainStep(p, [0, -px], 1 / 60);
    return (from - p.z) / 4;
  };
  const full = speedAt(STICK_RANGE), easy = speedAt(STICK_RANGE * .75), slowest = speedAt(STICK_RANGE * AIM.swim + 2);
  assert.ok(Math.abs(full - SPEED.water * SPEED.factor) < .25, `full ${full}`);
  assert.ok(SHOAL.cruise < easy - .3 && SHOAL.cruise > slowest, `alone ${SHOAL.cruise}: between the slowest swim ${slowest} and an easy one ${easy}`);
  assert.ok(SHOAL.swim < easy, "beside the captain it still swims slower than an easy push");
  assert.ok(SHOAL.swim + SHOAL.hurry < full, "and it never outruns a captain at the rim");
  assert.ok(SHOAL.wait <= slowest + .05, `it waits for the slowest swim ${slowest}`);
});

test("swimming beside it the same way is taken in; standing, or swimming another way, is not", () => {
  const state = newShoal(3);
  const log = play(state, s => ghost(s, s.h), 4, 60, "joined");
  assert.ok(Math.abs(timeOf(log, "joined") - SHOAL.join) < .1);
  assert.ok(state.taken && state.side === 1);
  // Not standing still, not against it, not from too far, not on the far side of its reach.
  for (const [heading, options] of [[s => s.h, { pace: 0 }], [s => s.h + Math.PI, {}], [s => s.h + 60 * RAD, {}], [s => s.h, { b: SHOAL.outer + .6 }], [s => s.h, { a: SHOAL.reach + 1 }]]) {
    const other = newShoal(3);
    play(other, s => ghost(s, heading, options), 6);
    assert.equal(other.taken, false);
    assert.equal(other.trust, 0);
  }
  // On its left as well as on its right.
  const left = newShoal(3);
  play(left, s => ghost(s, s.h, { b: -2.5 }), 4, 60, "joined");
  assert.ok(left.taken && left.side === -1);
  // Taken in, the shoal closes up: fish cross to the captain's other side, more with every turn together.
  assert.deepEqual(SHOAL.wrap, [...SHOAL.wrap].sort((a, b) => a - b));
  assert.deepEqual(SHOAL.gap, [...SHOAL.gap].sort((a, b) => b - a));
  assert.ok(SHOAL.gap.at(-1) >= SHOAL.width + .6, "never so close that the fish swim through the captain");
});

test("before a turn the fish lean to the side they will take and a glint runs from the first to the last", () => {
  const state = newShoal(5);
  play(state, s => ghost(s, withFish), 30, 60, "lean");
  const turn = state.turn;
  assert.ok(turn && turn.judged && !turn.turned);
  const first = places.findIndex(p => p.a === Math.max(...places.map(q => q.a))), last = places.findIndex(p => p.a === Math.min(...places.map(q => q.a)));
  const seen = { [first]: { lean: null, glint: null }, [last]: { lean: null, glint: null } };
  let best = { [first]: 0, [last]: 0 };
  for (let i = 0; i < 60 * 3 && !state.turn?.turned; i++) {
    stepShoal(state, ghost(state, withFish), 1 / 60);
    for (const n of [first, last]) {
      const t = tellOf(state, n), since = state.clock - turn.at;
      assert.ok(t.lean === 0 || Math.sign(t.lean) === turn.side, "leans the way it will turn");
      if (seen[n].lean === null && Math.abs(t.lean) > .5) seen[n].lean = since;
      if (t.glint > best[n]) { best[n] = t.glint; seen[n].glint = since; }
    }
  }
  assert.ok(seen[first].lean < .2, "the first fish leans at once");
  assert.ok(seen[last].lean - seen[first].lean > SHOAL.wave * .8, "the last fish half a second later");
  assert.ok(seen[last].lean < turn.tell, "and every fish has leaned before the shoal turns");
  assert.ok(best[first] > .9 && best[last] > .9 && seen[last].glint - seen[first].glint > SHOAL.wave * .8);
  // The fish come round one after another too, and the lean lets go.
  assert.equal(state.turn.turned, true);
  assert.ok(Math.abs(turnTo(state.h, turn.to)) < 1e-9);
  while (state.clock - turn.at < turn.tell + SHOAL.waveTurn + .64) stepShoal(state, ghost(state, withFish), 1 / 60);
  assert.equal(state.turn, turn);
  for (const n of places.keys()) assert.ok(Math.abs(tellOf(state, n).lean) < 1e-9);
});

test("three turns together, each wider and sooner, and the shoal rings the captain; then one fish comes", () => {
  const state = newShoal(11);
  const log = play(state, s => ghost(s, withFish), 80, 60, "again");
  assert.deepEqual(names(log).filter(e => !["turn", "lean-alone"].includes(e)), ["joined", "lean", "together", "lean", "together", "lean", "together", "ring", "met", "released", "again"]);
  assert.equal(state.misses, 0);
  assert.equal(state.rounds, 1);
  // The whole of it takes about half a minute.
  assert.ok(timeOf(log, "met") > 18 && timeOf(log, "met") < 40, `met at ${timeOf(log, "met")}`);
  assert.ok(Math.abs(timeOf(log, "met") - timeOf(log, "ring") - SHOAL.ring) < .1);
  // The stages: wider, with a shorter lean and less time, after waits that differ.
  assert.deepEqual(SHOAL.angle, [...SHOAL.angle].sort((a, b) => a - b));
  assert.deepEqual(SHOAL.tell, [...SHOAL.tell].sort((a, b) => b - a));
  assert.deepEqual(SHOAL.late, [...SHOAL.late].sort((a, b) => b - a));
  assert.ok(SHOAL.angle[2] - SHOAL.angle[0] >= 40 * RAD && SHOAL.angle[2] <= 110 * RAD);
  assert.ok(SHOAL.tell.at(-1) >= .85, "the shortest lean is still most of a second");
  const waits = SHOAL.calm.map(([a, b]) => (a + b) / 2);
  assert.ok(new Set(waits.map(w => w.toFixed(1))).size === 3 && Math.max(...waits) - Math.min(...waits) > 1.5);
  // Afterwards it can be played again, and nothing was counted against the captain.
  assert.equal(state.mode, "cruise");
  assert.equal(state.turns, 0);
  const again = play(state, s => ghost(s, withFish), 80, 60, "met");
  assert.ok(names(again).includes("met"));
  assert.equal(state.rounds, 2);
});

test("the ring closes round the captain, goes with the captain and covers no more than its own round", () => {
  const state = newShoal(11);
  play(state, s => ghost(s, withFish), 60, 60, "ring");
  // The captain swims on through the ring.
  let c = { ...state.captain, pace: .6 }, widest = 0, nearest = Infinity;
  const [fx, fz] = ahead(c.heading);
  for (let i = 0; i < Math.round((SHOAL.ring - .2) * 60); i++) {
    c = { x: c.x + fx * 1.6 / 60, z: c.z + fz * 1.6 / 60, heading: c.heading, pace: .6 };
    stepShoal(state, c, 1 / 60);
    if (i > 2.2 * 60) for (const f of state.fish) {
      const d = Math.hypot(f.x - state.x, f.z - state.z);
      widest = Math.max(widest, d);
      nearest = Math.min(nearest, d);
    }
  }
  assert.equal(state.mode, "ring");
  assert.ok(widest < SHOAL.round + .7 && nearest > SHOAL.round - .7, `ring between ${nearest} and ${widest}`);
  // Its middle is the captain, and the fish are spread all the way round.
  assert.ok(Math.hypot(state.x - c.x, state.z - c.z) < SHOAL.ringBack + .6);
  const angles = state.fish.map(f => Math.atan2(f.x - state.x, f.z - state.z)).sort((a, b) => a - b);
  const gaps = angles.map((a, i) => (i ? a - angles[i - 1] : a + 2 * Math.PI - angles.at(-1)));
  assert.ok(Math.max(...gaps) < 2 * Math.PI / SHOAL.count * 2.2, `widest gap ${Math.max(...gaps) / RAD}`);
  // Then one fish, in a bubble, beside the captain.
  for (let i = 0; i < 60 * 3; i++) { c = { ...c, x: c.x + fx * 1.6 / 60, z: c.z + fz * 1.6 / 60 }; stepShoal(state, c, 1 / 60); }
  assert.equal(state.mode, "met");
  const one = state.fish[state.chosen];
  assert.ok(state.bubble > .9);
  assert.ok(Math.hypot(one.x - c.x, one.z - c.z) < SHOAL.beside[0] + 1);
});

test("the last turn does not point the captain at the buoy: the ring can be swum straight through", () => {
  const { pastBuoy } = M;
  assert.ok(pastBuoy(0, 0, 0) && !pastBuoy(MIDDLE_BUOY.x, MIDDLE_BUOY.z + 20, 0) && pastBuoy(MIDDLE_BUOY.x, MIDDLE_BUOY.z + 20, Math.PI));
  assert.ok(!pastBuoy(MIDDLE_BUOY.x + SHOAL.buoy - .5, MIDDLE_BUOY.z + 30, 0) && pastBuoy(MIDDLE_BUOY.x + SHOAL.buoy + .5, MIDDLE_BUOY.z + 30, 0));
  assert.ok(SHOAL.onward >= (SHOAL.ringWait + SHOAL.ring + SHOAL.met) * 2.5, "as far as an easy swim goes from the turn to the end of the meeting");
  // The game's own shoal, met after it has swum alone for five seconds to seventy-five.
  let nearest = Infinity, close = 0;
  for (let n = 0; n < 48; n++) {
    const state = newShoal();
    for (let i = 0; i < Math.round((5 + n * 1.5) * 60); i++) stepShoal(state, null, 1 / 60);
    const side = n % 2 ? -2.5 : 2.5, log = play(state, s => ghost(s, withFish, { b: side }), 80, 60, "ring");
    assert.ok(names(log).includes("ring"), `wait ${5 + n * 1.5}`);
    // Straight on from where the ring closed, the way the captain was heading.
    const c = state.captain, [fx, fz] = ahead(c.heading);
    let least = Infinity;
    for (let d = 0; d <= SHOAL.onward - 8; d += .5) least = Math.min(least, Math.hypot(c.x + fx * d - MIDDLE_BUOY.x, c.z + fz * d - MIDDLE_BUOY.z));
    nearest = Math.min(nearest, least);
    if (least < 3) close++;
  }
  assert.equal(close, 0, `nearest ${nearest}`);
});

test("a turn swum together is never wider than a captain who reads the lean can make", () => {
  assert.ok(SHOAL.widest >= SHOAL.angle.at(-1) + SHOAL.jitter && SHOAL.widest <= 120 * RAD);
  let judged = 0, widest = 0;
  for (let n = 0; n < 40; n++) {
    const state = newShoal(n % 2 ? n : undefined);
    for (let i = 0; i < Math.round((5 + n * 1.7) * 60); i++) stepShoal(state, null, 1 / 60);
    let seen = null;
    for (let i = 0; i < 60 * 60 && state.mode === "cruise"; i++) {
      stepShoal(state, ghost(state, withFish, { b: n % 3 ? 2.5 : -2.5 }), 1 / 60);
      if (state.turn?.judged && state.turn !== seen) {
        seen = state.turn;
        judged++;
        widest = Math.max(widest, Math.abs(turnTo(seen.from, seen.to)));
        assert.ok(seen.late >= SHOAL.late[seen.stage] - 1e-9);
      }
    }
    assert.equal(state.misses, 0);
  }
  assert.ok(judged >= 110, `judged ${judged}`);
  assert.ok(widest <= SHOAL.widest + 1e-6, `widest ${widest / RAD}`);
  // Led out of its water, the shoal swings home as wide as it must; that swing is not held against the captain.
  const state = newShoal(3);
  play(state, s => ghost(s, s.h), 4, 60, "joined");
  state.x = SHOAL.field.x1 + 4; state.h = state.frame = 90 * RAD; state.legLeft = 0;
  for (const f of state.fish) { f.x += 30; }
  const log = play(state, s => ghost(s, never), 6);
  assert.ok(!names(log).includes("missed"));
  assert.equal(state.misses, 0);
});

test("a missed turn costs only the place beside the shoal, and two misses make the next turn kinder", () => {
  const state = newShoal(9);
  const lean = timeOf(play(state, s => ghost(s, never), 40, 60, "lean"), "lean"), { tell, late } = state.turn;
  assert.equal(tell, SHOAL.tell[0]);
  // The time allowed after the turn: that of the stage, and more only where the water made the turn wider.
  assert.ok(late >= SHOAL.late[0] && late <= SHOAL.late[0] + .8);
  const missed = timeOf(play(state, s => ghost(s, never), 40, 60, "missed"), "missed");
  // Judged a little after the turn: the lean's time and the time allowed after it.
  assert.ok(Math.abs(missed - lean - tell - late) < .12, `missed ${missed - lean}s after the lean`);
  assert.equal(state.taken, false);
  assert.equal(state.misses, 1);
  assert.equal(state.turns, 0);
  assert.equal(state.mode, "cruise");
  assert.equal(shoalEase(state), 0);
  const plain = turnPlan(state);
  // Beside it again, the captain is taken in again.
  const back = play(state, s => ghost(s, never), 40, 60, "missed");
  assert.ok(names(back).includes("joined"));
  assert.equal(shoalEase(state), 1);
  const kind = turnPlan(state);
  assert.ok(kind.tell > plain.tell && kind.late > plain.late && kind.match > plain.match);
  assert.equal(kind.angle, plain.angle);
  // Never kinder than three steps, and never so kind that the turn need not be made.
  state.misses = 40;
  assert.equal(shoalEase(state), SHOAL.easeMost);
  const most = turnPlan(state);
  assert.ok(most.match <= 55 * RAD && most.match < SHOAL.angle[0] - 2 * RAD);
  const stubborn = newShoal(9);
  stubborn.misses = 40;
  play(stubborn, s => ghost(s, never), 60);
  assert.equal(stubborn.turns, 0);
  // A turn made late, but within the time allowed, counts.
  const tardy = newShoal(9);
  const slow = s => s.turn ? (s.clock - s.turn.at >= s.turn.tell + s.turn.late - .15 ? s.turn.to : s.turn.from) : s.h;
  assert.ok(names(play(tardy, s => ghost(s, slow), 40, 60, "together")).includes("together"));
  // And one made the wrong way does not.
  const wrong = newShoal(9);
  const other = s => s.turn ? s.turn.from - s.turn.side * 60 * RAD : s.h;
  assert.ok(names(play(wrong, s => ghost(s, other), 40, 60, "missed")).includes("missed"));
});

test("swum into, the shoal parts and gathers again, and can be joined afterwards", () => {
  const state = newShoal(4);
  for (let i = 0; i < 60; i++) stepShoal(state, null, 1 / 60);
  const log = play(state, s => ({ x: s.x, z: s.z, heading: s.h + 90 * RAD, pace: 1 }), 1, 60, "scattered");
  assert.ok(names(log).includes("scattered"));
  assert.equal(state.mode, "scatter");
  // The fish go both ways along the shoal, out of the captain's way.
  const c = { x: state.x, z: state.z, heading: state.h + 90 * RAD, pace: 0 }, [fx, fz] = ahead(state.frame);
  let jump = 0, before = state.fish.map(f => ({ x: f.x, z: f.z }));
  const rest = [];
  for (let i = 0; i < Math.round((SHOAL.apart + SHOAL.gather + .2) * 60); i++) {
    for (const e of stepShoal(state, c, 1 / 60)) rest.push(e);
    state.fish.forEach((f, n) => { jump = Math.max(jump, Math.hypot(f.x - before[n].x, f.z - before[n].z) * 60); before[n] = { x: f.x, z: f.z }; });
    if (i === 50) {
      const along = state.fish.map(f => (f.x - c.x) * fx + (f.z - c.z) * fz);
      assert.ok(along.filter(a => a > 1.2).length >= 4 && along.filter(a => a < -1.2).length >= 4, "parts in two");
      for (const f of state.fish) assert.ok(Math.hypot(f.x - c.x, f.z - c.z) > .7);
    }
  }
  assert.ok(rest.includes("gathered"));
  assert.ok(jump < SHOAL.cruise + SHOAL.dash + 3.1, `fastest fish ${jump}`);
  assert.equal(state.misses, 0);
  assert.equal(state.scatters, 1);
  assert.ok(names(play(state, s => ghost(s, s.h), 6, 60, "joined")).includes("joined"));
});

// The dive's own swim under a stick, as reef.mjs feeds it.
function captainStep(p, [dx, dy], dt) {
  const { length, x, z } = stickAxes(dx, dy);
  let ax = length < AIM.deadPixels ? 0 : x, az = length < AIM.deadPixels ? 0 : z;
  if (!length) { p.rearTime = 0; p.driving = false; }
  if (steerFine(p, ax, az, dt, false)) ax = az = 0;
  else if (p.driving && Math.hypot(ax, az) < 1) { const gain = swimGain(Math.hypot(ax, az)); ax *= gain; az *= gain; }
  p.pace = !p.driving ? 0 : Math.min(1, Math.hypot(ax, az));
  swimFromBoat(p, ax, az, dt, undefined);
}
const rng = seed => () => { let t = (seed = (seed + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const toward = (h, px) => [Math.sin(h) * px, -Math.cos(h) * px];
// A hand that keeps beside the shoal. `lag`: seconds until it acts on what it sees. `reads`: it turns on the
// lean, the way and as far as the ripple shows; else it copies the fish once they have turned.
function follower({ lag, reads, px, wobble = 0 }) {
  const hand = (s, p, t, random, memo) => {
    memo.noise ??= 0;
    if (random() < .03) memo.noise = (random() * 2 - 1) * wobble;
    const dx = p.x - s.x, dz = p.z - s.z, f = ahead(s.frame), r = right(s.frame), a = dx * f[0] + dz * f[1], b = dx * r[0] + dz * r[1];
    if (s.mode === "ring" || s.mode === "closing" || s.mode === "met") return toward(p.heading, 30);
    if (s.mode === "scatter" || s.mode === "rest") return [0, 0];
    const side = b >= 0 ? 1 : -1, want = SHOAL.gap[0];
    const gx = s.x + r[0] * side * want - f[0] - p.x, gz = s.z + r[1] * side * want - f[1] - p.z;
    if (!s.taken && s.trust <= 0 && Math.hypot(gx, gz) > 1.6) return toward(Math.atan2(gx, -gz) + memo.noise, STICK_RANGE);
    let h = s.h;
    if (s.turn) {
      const since = t - lag - s.turnAt;
      if (reads && since >= s.turn.tell - .05) h = s.turn.to;
      else if (since < s.turn.tell) h = s.turn.from;
    }
    return toward(h - Math.max(-1, Math.min(1, (b - side * want) * .22)) + memo.noise, typeof px === "function" ? px(a) : px);
  };
  hand.lag = lag;
  return hand;
}
const hands = {
  skilled: follower({ lag: .22, reads: true, px: a => a > 1 ? 30 : a < -1 ? 48 : 38 }),
  clumsy: follower({ lag: .55, reads: false, px: a => 32 + 16 * Math.abs(Math.sin(a * 3.1)), wobble: .3 }),
  full: follower({ lag: .4, reads: true, px: STICK_RANGE }),
  still: () => [0, 0],
  random: (s, p, t, random, memo) => { if (!(t < memo.until)) { memo.until = t + .3 + .7 * random(); memo.v = toward(random() * 2 * Math.PI, 12 + 36 * random()); } return memo.v; },
  straight: (s, p, t, random, memo) => memo.v ??= toward(s.h, 44),
  circle: (s, p, t) => toward(t * .9, STICK_RANGE),
};
function handPlay(name, { hz = 60, seed = 1, limit = 200 } = {}) {
  const random = rng(seed * 7919 + 13), s = newShoal(seed), hand = hands[name], memo = {}, history = [];
  const p = { ...newSwimmer(), x: s.x + (random() * 2 - 1) * 9, z: s.z + 7 + random() * 3, air: 1, heading: 0 };
  p.y = -routeDepth(p.z, p.x);
  const dt = 1 / hz, steps = Math.ceil(dt / .025), log = { met: null, misses: 0, scatters: 0, together: 0 };
  for (let t = 0; t < limit && log.met === null; t += dt) {
    history.push({ t, x: s.x, z: s.z, h: s.h, frame: s.frame, mode: s.mode, taken: s.taken, trust: s.trust, turn: s.turn && { ...s.turn }, turnAt: s.turn ? t - (s.clock - s.turn.at) : 0 });
    if (history.length > 200) history.shift();
    let i = history.length - 1;
    while (i > 0 && history[i].t > t - (hand.lag ?? 0)) i--;
    const stick = hand(history[i], p, t, random, memo);
    for (let n = 0; n < steps; n++) {
      captainStep(p, stick, dt / steps);
      for (const e of stepShoal(s, { x: p.x, z: p.z, heading: p.heading, pace: p.pace }, dt / steps)) {
        if (e === "missed") log.misses++;
        if (e === "scattered") log.scatters++;
        if (e === "together") log.together++;
        if (e === "met") log.met = t;
      }
    }
  }
  return log;
}
const median = list => [...list].sort((a, b) => a - b)[list.length >> 1];

test("a hand that reads the lean meets the fish in about half a minute, at sixty frames and at thirty", () => {
  const at = {};
  for (const hz of [60, 30]) {
    const runs = [1, 2, 3, 4, 5, 6].map(seed => handPlay("skilled", { hz, seed }));
    for (const run of runs) assert.ok(run.met !== null && run.met < 70, `skilled at ${hz}: ${run.met}`);
    at[hz] = median(runs.map(r => r.met));
    assert.ok(at[hz] > 15 && at[hz] < 40, `median ${at[hz]}`);
    assert.ok(runs.reduce((n, r) => n + r.misses, 0) <= 4);
  }
  assert.ok(Math.abs(at[60] - at[30]) < 4, `60: ${at[60]}, 30: ${at[30]}`);
});

test("a late and wobbly hand, and one that only ever pushes to the rim, get there too, with misses that cost time only", () => {
  for (const [name, most] of [["clumsy", 150], ["full", 110]]) {
    const runs = [1, 2, 3, 4, 5, 6].map(seed => handPlay(name, { seed }));
    for (const run of runs) assert.ok(run.met !== null && run.met < most, `${name}: ${run.met}`);
    const skilled = median([1, 2, 3, 4, 5, 6].map(seed => handPlay("skilled", { seed }).met));
    assert.ok(median(runs.map(r => r.met)) > skilled, `${name} is slower than the hand that reads the lean`);
  }
});

test("standing still, pushing anyhow, pushing one way and going in circles never meet the fish", () => {
  for (const name of ["still", "random", "straight", "circle"]) for (const seed of [1, 2, 3, 4]) {
    const run = handPlay(name, { seed, limit: 240 });
    assert.equal(run.met, null, `${name} ${seed}`);
    assert.ok(run.together <= 1, `${name} ${seed} turned with the shoal ${run.together} times`);
  }
});

test("near the shoal the game has the water to itself, and far from it nothing changes", () => {
  const state = newShoal(2);
  assert.equal(shoalNear(state, null), false);
  assert.equal(shoalNear(state, { x: state.x + SHOAL.seen + 1, z: state.z }), false);
  assert.equal(shoalNear(state, { x: state.x + SHOAL.seen - 1, z: state.z }), true);
  assert.ok(SHOAL.seen > SHOAL.far);
  const b = besideShoal(state, { x: state.x + 3 * Math.cos(state.frame), z: state.z + 3 * Math.sin(state.frame) });
  assert.ok(Math.abs(b.b - 3) < 1e-9 && Math.abs(b.a) < 1e-9);
});

test("the words are short, speak of meeting and never of catching, and the hints are grandpa's one line", () => {
  const lines = [shoalWords.near, shoalWords.joined, ...shoalWords.together, shoalWords.missed, shoalWords.released, shoalWords.scattered, shoalWords.met, shoalWords.hintTurn, shoalWords.hintSide];
  for (const line of lines) {
    assert.ok([...line].length <= 21, `${line}: ${[...line].length}`);
    assert.doesNotMatch(line, /잡|실패|틀렸|빨리|점|초/);
  }
  assert.equal(shoalWords.together.length, SHOAL.turns);
  for (const word of [shoalWords.tag, shoalWords.beside, shoalWords.taken, shoalWords.lean]) assert.ok([...word].length <= 8);
  assert.match(shoalWords.hintTurn, /렴\.$/);
  assert.match(shoalWords.hintSide, /렴\.$/);
});

test("nothing is saved, no species is added, and only autumn loads the game", () => {
  const rules = read("reef-mackerel.mjs"), view = read("reef-mackerel-view.mjs"), reef = read("reef.mjs");
  for (const text of [rules, view]) {
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB|writeSave|saveGame|records?\b|reef-species|reef-keep|reef-tank|reef-guide/);
    // Colours come from the palette by role.
    assert.doesNotMatch(text, /0x[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,6}\b/);
  }
  // The rules are plain numbers: no page, no drawing.
  assert.doesNotMatch(rules, /document|window|from "three|reef-page|reef-state/);
  assert.deepEqual([...rules.matchAll(/from "([^"]+)"/g)].map(m => m[1]), ["./reef-sea.mjs?v=kid51", "./reef-buoys.mjs?v=kid51"]);
  assert.ok(!Object.values(reefSpecies).some(s => /전갱이/.test(s.name ?? "")));
  // The dive names the game once, behind the season, and loads it only then; no other file names it.
  assert.equal(reef.match(/reef-mackerel/g).length, 1);
  assert.match(reef, /if \(SEASON\.id === "autumn"\) sea\.shoal = \(await import\("\.\/reef-mackerel-view\.mjs\?v=kid51"\)\)\.createShoalPlay\(sea\.world\);/);
  assert.match(reef, /sea\.shoal\?\.frame\(dt\);/);
  const others = fs.readdirSync(new URL(dive, import.meta.url)).filter(f => /\.(mjs|html|js)$/.test(f) && !["reef.mjs", "reef-mackerel.mjs", "reef-mackerel-view.mjs"].includes(f));
  for (const file of others) assert.doesNotMatch(read(file), /["'`]\.\/reef-mackerel/, file);
  // The game's shoal is the season's own passing fish, and the wide water is left to it.
  const autumn = seasonOf("autumn");
  assert.ok(autumn.fish.passing.length >= 1);
  for (const shoal of autumn.fish.passing) {
    assert.ok(shoal.d + shoal.rz < 56 || shoal.d - shoal.rz > 78, `a passing shoal ${shoal.d} m out swims through the game's water`);
  }
  assert.equal(seasonOf("summer").fish.passing.length, 0);
});
