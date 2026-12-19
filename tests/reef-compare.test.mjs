import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chapterKey, chapterRecord, correct, debrief, edgeMark, finished, places, recorded,
  request, SHINE_TIME, shineStep, storedProgress, words,
} from "../site/studies/captain-dive/reef-compare.mjs";
import { story } from "../site/studies/captain-dive/reef-story.mjs";
import { bottom } from "../site/studies/captain-dive/reef-sea.mjs";
import { DUEL_SEARCH_ANGLE, initialRecord } from "../site/studies/captain-dive/reef-motion.mjs";
import { journeyKey } from "../site/studies/captain-dive/reef-settings.mjs";

const swimmer = (spot, dx, dz, heading = Math.atan2(-dx, dz)) => {
  const x = spot.x + dx, z = spot.z + dz;
  return { x, z, heading, y: bottom(x,z) + 1.83 };
};
const step = (state, seen, p, dt, busy = false) =>
  shineStep(state, seen, p, dt, DUEL_SEARCH_ANGLE, busy);

test("두 자리에서 네 방향과 바짝 붙은 거리의 비추기, 시야 이탈과 따라붙기 중 초기화", () => {
  for (const spot of places) {
    for (const [dx,dz] of [[0,3], [0,-3], [3,0], [-3,0], [.1,.1]]) {
      const p = swimmer(spot,dx,dz);
      const lit = step(null, {}, p, 1.18);
      assert.equal(lit.spot, spot);
      assert.ok(lit.seconds < SHINE_TIME);
      assert.equal(step(lit, {}, p, .03).seconds, SHINE_TIME);
      assert.equal(step(lit, {}, p, .03, true).seconds, 0);
      const passed = step(lit, {}, swimmer(spot,0,5), .5);
      assert.ok(!passed.lit && passed.seconds > 1 && passed.seconds < lit.seconds);
      assert.equal(step(lit, {}, swimmer(spot,0,5), 5).seconds, 0);
      assert.equal(step(lit, {}, swimmer(spot,0,spot.range + 1), .03).spot, undefined);
      const facingAway = { ...p, heading: p.heading + Math.PI };
      assert.equal(step(lit, {}, facingAway, .03).lit, dx === .1);
    }
  }
});

test("어느 자리부터든 오답을 다시 고를 수 있고, 한 자리 기록으로 배에서 다시 시작할 수 있다", () => {
  for (const order of [places, [...places].reverse()]) {
    const storage = new Map([[journeyKey, "기존 기록"]]);
    const useStore = () => storedProgress(() => ({
      getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v),
    }));
    const state = { asked: true, seen: {} };
    const [first, second] = order;
    assert.equal(correct(first, second.answer), false);
    assert.equal(finished(state.seen), false);
    assert.equal(correct(first, first.answer), true);
    state.seen[first.id] = "첫 사진";
    useStore().save(state);
    const resumed = useStore().read();
    assert.equal(finished(resumed.seen), false);
    const done = step(null, resumed.seen, swimmer(first,0,1), SHINE_TIME);
    assert.equal(done.spot, second);
    assert.equal(done.seconds, 0);
    assert.equal(step(null, resumed.seen, swimmer(second,0,1), SHINE_TIME).spot, second);
    resumed.seen[second.id] = "다음 사진";
    assert.ok(finished(resumed.seen));
    assert.equal(storage.get(journeyKey), "기존 기록");
    assert.notEqual(chapterKey, journeyKey);
    const record = initialRecord(chapterRecord(13));
    assert.deepEqual(record.counts, Array(13).fill(1));
    assert.equal(record.giftSeen && record.rockMemoSeen && record.kelpRadioSeen, true);
  }
});

test("비추기는 바닥 자리가 아니라 화면에 보이는 표시를 기준으로 한다", () => {
  const onScreen = p => ({ ...p, z: p.z + 1.03 });
  for (const spot of places)
    for (const heading of [0, 1.6, 3.1, 4.7]) {
      const p = { ...swimmer(spot, 0, 1.03), heading };
      assert.equal(shineStep(null, {}, p, SHINE_TIME, DUEL_SEARCH_ANGLE, false, onScreen).seconds, SHINE_TIME);
      const beyond = { ...swimmer(spot, 0, 1.03 + 4.2), heading: 0 };
      assert.equal(shineStep(null, {}, beyond, SHINE_TIME, DUEL_SEARCH_ANGLE, false, onScreen).seconds, 0);
    }
});

test("하얀 바위에서 곧장 먼 바다로 나가면 감태숲 표시가 화면 가장자리에 남는다", () => {
  const [white, forest] = places;
  const p = { ...swimmer(white, 0, forest.z - white.z), z: forest.z };
  assert.equal(step(null, { white: "사진" }, p, .03).spot, forest);
  // Either kelp bed leads on to the last place.
  for (const x of [8, 14]) assert.equal(step(null, { white: "사진" }, { ...p, x }, .03).spot, forest);
  assert.equal(step(null, {}, { ...p, x: 8 }, .03).spot, forest);
  assert.equal(recorded({ white: "사진" }), words.farther);
  assert.equal(recorded({ forest: "사진" }), words.nearer);
  assert.equal(recorded({ white: "사진", forest: "사진" }), words.both);
  const left = edgeMark({ x: -120, y: 420 }, 390, 844);
  assert.ok(left.away && left.x === 34 && Math.abs(Math.abs(left.turn) - Math.PI) < .01);
  assert.equal(edgeMark({ x: 200, y: 420 }, 390, 844).away, false);
});

test("감태숲 시험판의 대사와 글이 기획 문서에서 발췌한 원문과 일치한다", () => {
  // This workbench document is the source of the fixture beside this test.
  const doc = readFileSync(new URL("./reef-compare-script.txt", import.meta.url), "utf8").trimEnd();
  const lines = [...request.lines, ...debrief.lines].map(line => line[2]);
  assert.equal([...lines, story.white, ...Object.values(words), ...places.map(p => p.line)].join("\n"), doc);
});
