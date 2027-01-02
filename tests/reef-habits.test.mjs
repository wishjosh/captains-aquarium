import test from "node:test";
import assert from "node:assert/strict";
import {
  LAP, LAP_SECONDS, FOLLOW_TRACK, HIDE, SPEED, CAPTAIN, lapAt, duelEntries, fishPlace,
  DUEL, DUEL_PROFILES, DUEL_HALF_ANGLES, inTrackRange,
  makeDuelPlan, newDuel, advanceDuel, rockBlocksTrack, initialRecord
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid78";
import { DEN, reef } from "../site/studies/captain-dive/reef-sea.mjs?v=kid78";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs?v=kid78";
import { homeOf, reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid78";
import { forestSpecies } from "../site/studies/captain-dive/reef-story.mjs?v=kid78";
import { expedition, chartTarget } from "../site/studies/captain-dive/reef-chart.mjs?v=kid78";
import { tankCollection } from "../site/studies/captain-dive/tank-rules.mjs?v=kid78";

const entry = id => duelEntries.find(e => e.s === id);
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
test("the yellowtail laps at nearly the captain's speed, warns before both dashes and comes back", () => {
  const e = entry(9), dt = 1/120, full = SPEED.water*SPEED.factor, home = homeOf(9);
  let peak = 0, slowest = full, rest = e.phase, warns = 0, bursts = 0, windup = 0;
  let previous = lapAt(0,e.phase);
  for (let i=1; i*dt <= LAP_SECONDS; i++) {
    const t = dt*i, now = lapAt(t,e.phase);
    const p = fishPlace(e,t), before = fishPlace(e,t-dt);
    const speed = distance(p,before)/dt;
    if (now.winding) windup += dt;
    if (!previous.winding && now.winding) warns++;
    if (!previous.darting && now.darting) {
      assert.ok(Math.abs(windup-LAP.warn) < dt*1.5);
      windup = 0;
      bursts++;
    }
    peak = Math.max(peak,speed);
    assert.ok(now.angle > previous.angle);
    rest = now.darting ? 0 : rest + dt;
    // Right after a dash it tires and can be caught up with; the rest of the way it keeps its pace.
    if (rest > LAP.tired) assert.ok(speed > .97*full && speed < 1.03*full, "even pace " + speed);
    else if (rest > dt) { assert.ok(speed > .59*full && speed < 1.03*full); slowest = Math.min(slowest,speed); }
    assert.ok(p.z > home.z[0] && p.z < home.z[1] && p.x > home.x[0] && p.x < home.x[1]);
    previous = now;
  }
  assert.deepEqual([warns,bursts],[2,2]);
  assert.ok(slowest < full*.70);
  assert.ok(peak > full*1.9 && peak < full*2.4);
  assert.ok(distance(fishPlace(e,0),fishPlace(e,LAP_SECONDS)) < 1e-6);
});

test("a yellowtail missed on its way comes past a captain who stays put, near enough to be held a while", () => {
  const e = entry(9), place = fishPlace(e,3), dt = 1/60;
  let seen = 0;
  for (let t=4; t<4+LAP_SECONDS; t+=dt) if (distance(fishPlace(e,t),place) < FOLLOW_TRACK.reach) seen += dt;
  assert.ok(seen > 2, "within reach for " + seen);
});

test("the grouper keeps its round two to three body lengths out, with the den side open to the captain", () => {
  assert.deepEqual([HIDE.x,HIDE.z],[DEN[0],DEN[1]+DEN[3]]);
  const p = { x:12, z:-101.2, y:-reef.routeDepth(-101.2,12) }, length = reefSizes[8].length;
  for(let i=0;i<=600;i++) {
    const fish = fishPlace(entry(8),i/10), out = distance(fish,HIDE);
    assert.ok(out >= 2*length && out <= 3*length, "round at " + out.toFixed(2));
    assert.ok(!rockBlocksTrack(p,fish,CAPTAIN.padding,1));
  }
});

test("a more demanding hold keeps the same warning plan and needs more calm time", () => {
  const plan = [{ speed: "normal", calm: 5, warning: .35, puff: .8 }];
  const shore = advanceDuel(newDuel(plan), true, 3);
  const beyond = advanceDuel(newDuel(plan, 3.65), true, 3);
  assert.equal(shore.outcome, "caught");
  assert.equal(beyond.outcome, null);
  assert.equal(advanceDuel(beyond, true, .65).outcome, "caught");
});

test("rock bream always warns three times for timely releases, and holding through the second fails", () => {
  for (const r of [0,.5,.999999]) {
    const plan = makeDuelPlan(()=>r,null,DUEL_PROFILES.shake);
    assert.ok(plan.every(c => c.warning >= .7 && c.speed !== "sudden"));
    for (const fail of [true,false]) {
      let s = newDuel(plan);
      while (!s.outcome)
        s = advanceDuel(s,s.phase==="calm" || (fail && s.index===1),1/30);
      assert.equal(s.index,fail?1:3);
      assert.equal(s.outcome,fail?"burst":"caught");
      assert.ok(s.elapsed < DUEL.limitSeconds);
    }
  }
});

test("only a missing species with a clue replaces its chart target with a memo, even on direct selection", () => {
  const counts = reefSpecies.map(()=>1);
  for (const id of reefSpecies.keys()) {
    const record = initialRecord({counts:counts.map((v,i)=>i===id?0:v),target:id,giftSeen:true});
    const book = expedition(record,{x:0,z:5},false);
    const summerTarget = id === 9 ? null : id;
    assert.equal(book.next,summerTarget);
    assert.equal(chartTarget(book),id===8 || id===12 ? null : summerTarget);
    assert.equal(!!reefSpecies[id].clue,id===8 || id===12);
    assert.equal(chartTarget({...book,full:true}),null);
  }
  assert.equal(chartTarget(expedition(initialRecord({counts}),{x:0,z:5},false)),null);
  assert.equal(DUEL_PROFILES.puff,DUEL);
  assert.deepEqual(duelEntries.filter(e=>e.lap).map(e=>e.s),[9,14]);
  assert.deepEqual(reefSpecies.flatMap((s,i)=>s.hint?[i]:[]),[3,8,9,10,11,12,13,14]);
  assert.equal(forestSpecies.length,7);
  const cards = tankCollection({counts});
  assert.match(cards[3].tip,/멈출 때마다/);
  assert.match(cards[8].tip,/굴 앞/);
  assert.match(cards[9].tip,/길목/);
});

import { noticeSlots, dartObservation, trimDart, fishHabitTarget } from "../site/studies/captain-dive/reef-habit-cues.mjs?v=kid78";

test("tracking a damselfish skips special cues and restores them after tracking ends", () => {
  const unexpected = () => assert.fail("should not look for other fish while tracking");
  assert.equal(fishHabitTarget({ s: 0 }, unexpected, unexpected, unexpected), null);
  const lion = { s: 13, label: { hidden: false } };
  const gurnard = { s: 10, gurnard: { plan: {} }, label: { hidden: false } };
  const nearby = () => fishHabitTarget(null, () => lion, () => gurnard, () => true);
  assert.equal(nearby(), gurnard);
  gurnard.gurnard.plan = null;
  assert.equal(nearby(), lion);
  lion.lionBusy = true;
  assert.equal(nearby(), gurnard);
  assert.equal(fishHabitTarget(null, () => null, () => null, () => true), null);
});

test("an urgent instruction and a memo share the available slots", () => {
  const busy = { urgent: true, memo: true, buoy: true, note: true };
  assert.deepEqual(noticeSlots({ ...busy, chart: true }), ["note"]);
  assert.deepEqual(noticeSlots(busy), ["note", "white-memo"]);
  assert.deepEqual(noticeSlots({ ...busy, urgent: false, chart: true }), ["white-memo"]);
  assert.deepEqual(noticeSlots({ ...busy, urgent: false, memo: false }), ["home-text", "note"]);
});

test("a dash starting in frame shortens at the visible boundary without pulling an unseen fish into view", () => {
  const from = { x: 2, y: 0, z: 0 }, to = { x: 12, y: 0, z: 0 };
  const visible = p => p.x >= 0 && p.x <= 8;
  const end = trimDart(from, to, visible);
  assert.ok(end.x <= 8 && end.x > 7.95);
  assert.equal(trimDart(from, from, visible), from);
  assert.equal(trimDart({ x: 10, y: 0, z: 0 }, to, visible), to);
});

test("only two uninterrupted visible dashes qualify, and walking away ends a sighting", () => {
  let state;
  const sample = (darting, seen) => state = dartObservation(state, darting, seen);
  sample(true, true); sample(true, false); sample(false, true);
  sample(true, true); sample(false, false);
  assert.equal(state.count, 0);
  for (let n = 1; n <= 2; n++) {
    sample(true, true); sample(true, true); sample(false, true); sample(false, true);
    assert.equal(state.count, n);
  }
});
