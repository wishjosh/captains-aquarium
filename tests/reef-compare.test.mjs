import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  chapterKey, chapterNotebookKey, chapterRecord, collectedAll, comparisonMode, correct, debrief, edgeMark, faceSubject, finished, LEAVE, NEAR,
  nearStep, openPlaces, places, recorded, request, storedProgress, words,
} from "../site/studies/captain-dive/reef-compare.mjs";
import { story } from "../site/studies/captain-dive/reef-story.mjs";
import { requestFor } from "../site/studies/captain-dive/reef-compare-lines.mjs";
import { pastEntry } from "../site/studies/captain-dive/reef-past.mjs";
import { bottom } from "../site/studies/captain-dive/reef-sea.mjs";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs";

const swimmer = (spot, dx, dz, heading = Math.atan2(-dx, dz)) => {
  const x = spot.x + dx, z = spot.z + dz;
  return { x, z, heading, y: bottom(x,z) + 1.83 };
};
const step = (state, seen, p) => nearStep(state, openPlaces(seen, p), p);

test("두 자리 모두 어느 쪽에서 다가가 어디를 보고 있어도 사진 단추가 나오고, 조금 벗어나도 깜빡이지 않는다", () => {
  for (const spot of places) for (let i = 0; i < 16; i++) for (const turn of [0, 1.6, 3.1]) {
    const at = d => swimmer(spot, Math.sin(i * Math.PI / 8) * d, Math.cos(i * Math.PI / 8) * d, turn);
    const near = step(null, {}, at(NEAR - .1));
    assert.equal(near.spot, spot);
    assert.equal(near.near, true);
    assert.equal(step(null, {}, at(NEAR + .1)).near, false);
    assert.equal(step(near, {}, at(LEAVE - .1)).near, true);
    assert.equal(step(near, {}, at(LEAVE + .1)).near, false);
  }
});

test("사진을 찍을 때 선장은 가까운 쪽으로 돌아 대상을 본다", () => {
  for (const spot of places) for (let h = -7; h <= 7; h += .5) {
    const p = swimmer(spot, 2, -1, h), to = Math.atan2(spot.x - p.x, p.z - spot.z);
    const faced = faceSubject(h, p, spot, 1);
    assert.ok(Math.abs(Math.sin((faced - to) / 2)) < 1e-9);
    assert.ok(Math.abs(faced - h) <= Math.PI + 1e-9);
    assert.equal(faceSubject(h, p, spot, 0), h);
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
    const done = step(null, resumed.seen, swimmer(first,0,1));
    assert.equal(done.spot, second);
    assert.equal(done.near, false);
    assert.equal(step(null, resumed.seen, swimmer(second,0,1)).near, true);
    resumed.seen[second.id] = "다음 사진";
    assert.ok(finished(resumed.seen));
    assert.equal(storage.get(journeyKey), "기존 기록");
    assert.notEqual(chapterKey, journeyKey);
    const record = initialRecord(chapterRecord(14));
    assert.deepEqual(record.counts, [...Array(14).fill(1), 0, 0]);
    assert.equal(record.giftSeen && record.rockMemoSeen && record.kelpRadioSeen, true);
  }
});

test("가까움은 바닥 자리가 아니라 화면에 보이는 자리를 기준으로 한다", () => {
  const onScreen = p => ({ ...p, z: p.z + 1.03 });
  for (const spot of places) {
    assert.equal(nearStep(null, [spot], swimmer(spot, 0, 1.03 + NEAR - .1), onScreen).near, true);
    assert.equal(nearStep(null, [spot], swimmer(spot, 0, 1.03 - NEAR - .1), onScreen).near, false);
  }
  assert.equal(nearStep(null, [], swimmer(places[0], 0, 0)), null);
});

test("하얀 바위에서 곧장 먼 바다로 나가면 감태숲 표시가 화면 가장자리에 남는다", () => {
  const [white, forest] = places;
  const p = { ...swimmer(white, 0, forest.z - white.z), z: forest.z };
  assert.equal(step(null, { white: "사진" }, p).spot, forest);
  // Either kelp bed leads on to the last place.
  for (const x of [8, 14]) assert.equal(step(null, { white: "사진" }, { ...p, x }).spot, forest);
  assert.equal(step(null, {}, { ...p, x: 8 }).spot, forest);
  assert.equal(recorded({ white: "사진" }), words.farther);
  assert.equal(recorded({ forest: "사진" }), words.nearer);
  assert.equal(recorded({ white: "사진", forest: "사진" }), words.both);
  const left = edgeMark({ x: -120, y: 420 }, 390, 844);
  assert.ok(left.away && left.x === 34 && Math.abs(Math.abs(left.turn) - Math.PI) < .01);
  assert.equal(edgeMark({ x: 200, y: 420 }, 390, 844).away, false);
});

test("바위 메모를 본 뒤의 사진 부탁과 보고가 검토한 대본과 일치한다", () => {
  const doc = readFileSync(new URL("./reef-compare-script.txt", import.meta.url), "utf8").trimEnd();
  const lines = [...request.lines, ...debrief.lines].map(line => line[2]);
  assert.equal([...lines, story.white, ...Object.values(words), ...places.map(p => p.line)].join("\n"), doc);
});


test("chapter three requires all current species and is isolated from the trial URLs", () => {
  const roster = Array.from({length: 13}, (_, i) => i);
  assert.ok(!collectedAll(initialRecord(), roster));
  for (const missing of roster) {
    const almost = initialRecord({ counts: roster.map(i => i === missing ? 0 : 2) });
    assert.ok(!collectedAll(almost, roster), String(missing));
  }
  assert.ok(collectedAll(initialRecord(chapterRecord(roster.length)), roster));
  for (const query of ["", "target=12"]) assert.equal(comparisonMode(new URLSearchParams(query)), "journey");
  assert.equal(comparisonMode(new URLSearchParams("chapter=3")), "trial");
  for (const query of ["habitsTrial=1"]) {
    assert.equal(comparisonMode(new URLSearchParams(query)), null, query);
  }
});

function notebookStorage(maxLength = Infinity) {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key(i) { return [...entries.keys()][i]; },
    getItem(key) { return entries.get(key) ?? null; },
    removeItem(key) { entries.delete(key); },
    setItem(key, value) {
      if (value.length > maxLength) throw new Error("QuotaExceededError");
      entries.set(key, value);
    },
  };
}

test("바위 메모를 놓치면 사진 부탁 때 본 적을 묻지 않고, 뒤늦게 봐도 다시보기는 처음 문답을 지킨다", () => {
  const before = requestFor(false), after = requestFor(true);
  assert.equal(before.lines[0][2], after.lines[0][2]);
  assert.ok(before.lines.some(line => line[2].includes("갯바위가 뭐예요?")));
  assert.ok(!before.lines.some(line => /제가 본|기억나니/u.test(line[2])));
  assert.ok(after.lines.some(line => line[2].includes("제가 본 바위")));
  const store = notebookStorage(), progress = storedProgress(() => store);
  for (const missed of [true, false]) {
    progress.save({ asked: true, seen: { white: true }, missedRockMemo: missed });
    const replay = pastEntry("request", progress.read()).scene;
    assert.deepEqual(replay.lines, missed ? before.lines : after.lines);
  }
  assert.deepEqual(pastEntry("request", { asked: true }).scene.lines, after.lines);
});

test("chapter observations survive a photo quota failure and remain usable after reload", () => {
  const store = notebookStorage(100);
  const photo = "data:image/jpeg;base64," + "A".repeat(128);
  storedProgress(() => store).save({ asked: true, seen: { white: photo } });
  const resumed = storedProgress(() => store).read();
  assert.deepEqual(resumed, { asked: true, seen: { white: true }, reported: false });
  assert.equal(recorded(resumed.seen), words.farther);
  storedProgress(() => store).save({ ...resumed, seen: { ...resumed.seen, forest: photo }, reported: true });
  assert.deepEqual(storedProgress(() => store).read(), {
    asked: true, seen: { white: true, forest: true }, reported: true,
  });
});

test("broken or unknown storage values do not report a finished chapter", () => {
  const store = notebookStorage();
  const read = () => storedProgress(() => store).read();
  for (const value of ["{", "null", "42", "[]", '{"asked":"yes","seen":[1,2],"reported":true}']) {
    store.setItem(chapterNotebookKey, value);
    assert.deepEqual(read(), { asked: false, seen: {}, reported: false });
  }
  store.setItem(chapterNotebookKey, '{"asked":true,"seen":{"white":{},"forest":true,"unknown":true},"reported":true}');
  assert.deepEqual(read(), { asked: true, seen: { forest: true }, reported: false });
  assert.deepEqual(storedProgress(() => { throw new Error("storage blocked"); }).read(),
    { asked: false, seen: {}, reported: false });
});

test("both notebook stores are isolated, and journey reset clears chapter progress", () => {
  const localStorage = notebookStorage(), sessionStorage = notebookStorage();
  const local = storedProgress(() => localStorage), trial = storedProgress(() => sessionStorage);
  localStorage.setItem(journeyKey, "original record");
  local.save({ asked:true, seen:{ white:true } });
  trial.save({ asked:true, seen:{ forest:true } });
  assert.deepEqual(local.read().seen, { white:true });
  assert.deepEqual(trial.read().seen, { forest:true });
  clearJourney(true, { sessionStorage, get localStorage() { assert.fail("trial opened localStorage"); } });
  assert.deepEqual(trial.read().seen, {});
  assert.deepEqual(local.read().seen, { white:true });
  assert.equal(localStorage.getItem(journeyKey), "original record");
  clearJourney(false, { localStorage, sessionStorage });
  assert.equal(localStorage.getItem(chapterNotebookKey), null);
  assert.equal(localStorage.getItem(journeyKey), null);
});

test("the off-screen arrow uses the current bottom of the notices", () => {
  const point = { x: 10, y: -120 };
  const mark = edgeMark(point, 320, 568, 315);
  assert.equal(mark.y, 315);
  assert.ok(mark.turn < 0);
  const visible = { x: 80, y: 270 };
  assert.deepEqual(edgeMark(visible, 320, 568, 315), { ...visible, away: false });
});
