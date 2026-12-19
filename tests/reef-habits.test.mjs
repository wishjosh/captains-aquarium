import test from "node:test";
import assert from "node:assert/strict";
import {
  LAP, HIDE, SPEED, CAPTAIN, lapAt, denStep, blocksDen, duelEntries, fishPlace,
  DUEL, DUEL_PROFILES, DUEL_REACH, DUEL_HALF_ANGLES, TRACK_SECONDS, inTrackRange,
  makeDuelPlan, newDuel, advanceDuel, rockBlocksTrack, initialRecord
} from "../site/studies/captain-dive/reef-motion.mjs?v=kid31";
import { DEN, reef } from "../site/studies/captain-dive/reef-sea.mjs?v=kid31";
import { reefSpecies } from "../site/studies/captain-dive/reef-species.mjs?v=kid31";
import { forestSpecies } from "../site/studies/captain-dive/reef-story.mjs?v=kid31";
import { expedition, chartTarget } from "../site/studies/captain-dive/reef-chart.mjs?v=kid31";
import { tankCollection } from "../site/studies/captain-dive/tank-rules.mjs?v=kid31";

const entry = id => duelEntries.find(e => e.s === id);
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
test("yellowtail returns through a stationary sector and telegraphs both fast straights", () => {
  const e = entry(9), half = (Math.PI - LAP.burstArc)/LAP.slow + LAP.burst;
  const dt = 1/120;
  let inside = 0, longest = 0, peak = 0, warns = 0, bursts = 0, windup = 0;
  let previous = lapAt(0,e.phase);
  for (let i=1; i*dt <= half*2; i++) {
    const t = dt*i, now = lapAt(t,e.phase);
    const p = fishPlace(e,t), before = fishPlace(e,t-dt);
    const speed = distance(p,before)/dt;
    if (now.winding) windup += dt;
    if (!previous.winding && now.winding) warns++;
    if (!previous.darting && now.darting) {
      assert.ok(Math.abs(windup-LAP.warn) < dt);
      windup = 0;
      bursts++;
    }
    peak = Math.max(peak,speed);
    assert.ok(speed < 15 && now.angle > previous.angle);
    if (!now.darting && !previous.darting) assert.ok(speed < SPEED.water);
    inside = inTrackRange("duel",p.x+1.5,p.z+50,-Math.PI/2,DUEL_REACH,DUEL_HALF_ANGLES[9]) ? inside+dt : 0;
    longest = Math.max(longest,inside);
    previous = now;
  }
  assert.deepEqual([warns,bursts],[2,2]);
  assert.ok(peak > SPEED.water*SPEED.factor*2);
  assert.ok(longest >= TRACK_SECONDS);
  assert.ok(distance(fishPlace(e,0),fishPlace(e,half*2)) < 1e-8);
});

test("the captain can reach the den side throughout the grouper's patrol", () => {
  assert.deepEqual([HIDE.x,HIDE.z],[DEN[0],DEN[1]+DEN[3]]);
  const p = { x:12, z:-101.2, y:-reef.routeDepth(-101.2,12) };
  for(let i=0;i<=200;i++) {
    const fish = fishPlace(entry(8),i/10);
    assert.ok(blocksDen(p,fish));
    assert.ok(!blocksDen({x:fish.x,z:fish.z+2},fish));
    assert.ok(!blocksDen({x:fish.x-2,z:fish.z-.5},fish));
    assert.ok(!rockBlocksTrack(p,fish,CAPTAIN.padding,1));
    assert.ok(denStep(0,fish,p,.025).ready);
  }
});

test("the open side causes a turn, escape, wait and return, with an intercept before the dash", () => {
  const fish = fishPlace(entry(8),0);
  const front = {x:12,z:-101}, open = {x:12,z:-97};
  assert.equal(denStep(0,fish,{x:12,z:-92},.1).elapsed,0);
  assert.equal(denStep(0,fish,null,.1).elapsed,0);
  const turn = denStep(0,fish,open,.5);
  assert.ok(turn.turning && !turn.ready && !turn.hidden);
  assert.ok(denStep(turn.elapsed,fish,front,.025).ready);
  let step = turn, hidden = 0;
  for (let i=0;i<200;i++) {
    step = denStep(step.elapsed,fish,step.elapsed < HIDE.turn ? open : front,.025);
    if (!step.elapsed) break;
    assert.ok(!step.ready);
    if (step.hidden) {
      assert.ok(step.position.z < HIDE.z);
      hidden += .025;
    }
  }
  assert.ok(Math.abs(hidden-HIDE.wait)<.026);
  assert.deepEqual(step.position,fish);
  assert.equal(step.elapsed,0);
  assert.ok(denStep(0,fish,front,.025).ready);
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
    assert.equal(book.next,id);
    assert.equal(chartTarget(book),id===8 || id===10 || id===11 || id===12 ? null : id);
    assert.equal(!!reefSpecies[id].clue,id===8 || id===10 || id===11 || id===12);
    assert.equal(chartTarget({...book,full:true}),null);
  }
  assert.equal(chartTarget(expedition(initialRecord({counts}),{x:0,z:5},false)),null);
  assert.equal(DUEL_PROFILES.puff,DUEL);
  assert.deepEqual(duelEntries.filter(e=>e.lap).map(e=>e.s),[9]);
  assert.deepEqual(reefSpecies.flatMap((s,i)=>s.hint?[i]:[]),[3,8,9,10,11,12]);
  assert.equal(forestSpecies.length,7);
  const cards = tankCollection({counts});
  assert.match(cards[3].tip,/멈출 때마다/);
  assert.match(cards[8].tip,/굴 앞/);
  assert.match(cards[9].tip,/길목/);
});

import { noticeSlots, dartObservation, trimDart } from "../site/studies/captain-dive/reef-habit-cues.mjs?v=kid31";

test("the chart prompt reserves a slot and radios win over duel, memo and buoy copy", () => {
  const busy = { radio: true, urgent: true, memo: true, buoy: true, note: true };
  assert.deepEqual(noticeSlots({ ...busy, chart: true }), ["white-radio"]);
  assert.deepEqual(noticeSlots(busy), ["white-radio", "note"]);
  assert.deepEqual(noticeSlots({ ...busy, radio: false, urgent: false, chart: true }), ["white-memo"]);
  assert.deepEqual(noticeSlots({ ...busy, radio: false, urgent: false, memo: false }), ["home-text", "note"]);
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
