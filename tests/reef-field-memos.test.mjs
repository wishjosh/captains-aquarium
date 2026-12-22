import assert from "node:assert/strict";
import test from "node:test";
import { chapterNotebookKey, comparisonMode, exhibition, finale, memoTrial, morgan, nextMemo, photoCount, recordMemo, storedProgress } from "../site/studies/captain-dive/reef-compare.mjs";
import { coralSite, crevices, denSite, fieldHints, fieldMemos, meadow, newFieldState, SCHOOL_ANGLE, stepField, trialStarts } from "../site/studies/captain-dive/reef-field-memos.mjs";
import { rockBlocksTrack, slideRocks } from "../site/studies/captain-dive/reef-motion.mjs";
import { bottom, HALF_WIDTH, LIMIT_Z } from "../site/studies/captain-dive/reef-sea.mjs";
import { clearJourney } from "../site/studies/captain-dive/reef-settings.mjs";

function storage() {
  const records = new Map();
  return {
    get length() { return records.size; },
    key: i => [...records.keys()][i],
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key),
  };
}
const old = { asked: true, reported: true, seen: { white: true, forest: true } };
const jpeg = "data:image/jpeg;base64,YQ==";

test("a reported kelp notebook opens memo one and only accepts the next page", () => {
  const store = storage(), progress = storedProgress(() => store);
  store.setItem(chapterNotebookKey, JSON.stringify(old));
  const value = progress.read();
  assert.deepEqual(value, old);
  assert.equal(nextMemo(value), 0);
  assert.equal(photoCount(value), 1);
  for (let i = 0; i < 4; i++) {
    assert.equal(nextMemo(value), i);
    for (const { id } of fieldMemos.filter((_, j) => j !== i)) assert.equal(recordMemo(value, id, jpeg), false);
    assert.equal(recordMemo(value, fieldMemos[i].id, jpeg), true);
  }
  assert.equal(nextMemo(value), -1);
  assert.equal(photoCount(value), 5);
  value.ending = 4;
  progress.save(value);
  assert.deepEqual(progress.read(), value);
});

test("only the consecutive recognized entries and valid ending survive malformed storage", () => {
  const store = storage(), progress = storedProgress(() => store);
  progress.save({ ...old, ending: 4, seen: { ...old.seen, young: jpeg, coral: true, unknown: true } });
  assert.deepEqual(progress.read(), old);
  progress.save({ ...old, ending: 1, seen: { ...old.seen, abalone: "broken", young: jpeg } });
  assert.deepEqual(progress.read(), old);
  progress.save({ ...old, reported: false, seen: { ...old.seen, abalone: true } });
  assert.equal(nextMemo(progress.read()), -1);
});

test("quota fallback preserves the full route and reset clears the expanded keys", () => {
  const store = storage(), put = store.setItem;
  store.setItem = (key, value) => {
    if (value.includes("base64")) throw new Error("quota");
    put(key, value);
  };
  const progress = storedProgress(() => store);
  const value = { ...old, seen: { ...old.seen } };
  for (const { id } of fieldMemos) assert.equal(recordMemo(value, id, jpeg), true);
  value.ending = 4;
  progress.save(value);
  assert.equal(progress.read().ending, 4);
  assert.equal(photoCount(progress.read()), 5);
  assert.equal(progress.read().seen.grouper, true);
  const key = chapterNotebookKey + "-memo-3";
  storedProgress(() => store, key).save(value);
  clearJourney(true, { sessionStorage: store, get localStorage() { assert.fail("read localStorage"); } });
  assert.equal(store.getItem(chapterNotebookKey), null);
  assert.equal(store.getItem(key), null);
});

test("memo starts attach only to the isolated chapter address", () => {
  for (let i = 1; i <= 4; i++) {
    const query = new URLSearchParams("chapter=3&memo=" + i);
    assert.equal(comparisonMode(query), "trial");
    assert.equal(memoTrial(query), i);
  }
  for (const query of ["chapter=3&chase=1", "chapter=3&cliff=down", "chapter=3&study=duel", "chapter=3&edgeStart=1",
    "chapter=3&habitsTrial=1", "memo=3", "chapter=3&textTrial=gift"]) {
    assert.equal(comparisonMode(new URLSearchParams(query)), null);
    assert.equal(memoTrial(new URLSearchParams(query)), 0);
  }
});

test("field sites, trial starts and open approaches fit inside the swimmable sea", () => {
  for (const p of [...crevices, meadow, coralSite, denSite, ...trialStarts.map(([x,z]) => ({ x,z,y:bottom(x,z)+2 }))]) {
    assert.ok(Math.abs(p.x) < HALF_WIDTH - .4 && p.z > LIMIT_Z + .4);
    assert.ok(p.y > bottom(p.x,p.z));
    const copy = { ...p };
    slideRocks(copy, .31);
    assert.deepEqual(copy, p);
  }
  for (const p of crevices) {
    const swimmer = { x:p.x+Math.sin(p.opening)*2.4, y:p.y+1.5, z:p.z+Math.cos(p.opening)*2.4 };
    const copy = { ...swimmer };
    slideRocks(copy, .31);
    assert.deepEqual(swimmer, copy);
    assert.equal(rockBlocksTrack(swimmer,p), false);
  }
});

test("a crevice needs its open side, and third closed-side attempt prompts once", () => {
  const p = crevices[0], state = newFieldState();
  const aim = sign => ({
    x: p.x + sign * Math.sin(p.opening) * 2, y: p.y + 2, z: p.z + sign * Math.cos(p.opening) * 2,
    heading: sign === 1 ? p.opening : p.opening + Math.PI,
  });
  // The swimmer heading uses negative z as forward at zero.
  const closed = aim(-1);
  closed.heading = Math.atan2(p.x-closed.x,closed.z-p.z);
  let hints = [];
  for (let attempt=0;attempt<5;attempt++) {
    for (let i=0;i<25;i++) {
      const step = stepField(0,state,closed,.1,1.1);
      if (step.radio) hints.push(step.radio);
    }
    stepField(0,state,{...closed,heading:closed.heading+Math.PI},.1,1.1);
  }
  assert.deepEqual(hints,[fieldHints[0]]);
  assert.equal(state.seen.size,0);
  const open = aim(1);
  open.heading = Math.atan2(p.x-open.x,open.z-p.z);
  for (let i=0;i<12;i++) stepField(0,state,open,.1,1.1);
  assert.equal(state.seen.size,1);
});

test("the school needs five continuous seconds and three lost holds trigger one hint", () => {
  const state=newFieldState();
  const dt=.1;
  const follow = (distance, step=dt) => {
    const time=state.elapsed+step;
    const x=meadow.x+1.06*Math.sin(time*.38);
    const z=meadow.z+.65*Math.sin(time*.29)+distance;
    return stepField(1,state,{x,z,y:meadow.y,heading:0},step,SCHOOL_ANGLE);
  };
  const notices=[];
  for (let i=0;i<5;i++) {
    for (let hold=0;hold<8;hold++) assert.equal(follow(2.7).lit,true);
    const lost=follow(9);
    if (lost.radio) notices.push(lost.radio);
    assert.equal(lost.fill,0);
  }
  assert.deepEqual(notices,[fieldHints[1]]);
  for (let i=0;i<8;i++) assert.equal(follow(.4).lit,false);
  assert.ok(state.spread>2);
  for (let i=0;i<49;i++) assert.equal(follow(2.7).capture,undefined);
  let photo;
  for (let i=0;i<12&&!photo;i++) photo=follow(2.7).capture;
  assert.ok(photo);
});

test("the coral has staged hints and never has a location marker", () => {
  const state = newFieldState(), swimmer = { x:0, z:0, y:-2, heading:0 };
  const results = [59.9,.2,60,120].map(dt => stepField(2,state,swimmer,dt,1));
  assert.deepEqual(results.map(r=>r.radio),[undefined,fieldHints[2],fieldHints[3],undefined]);
  assert.ok(results.every(r=>!r.mark));
});

test("specified draft copy and speaker expressions stay in order", () => {
  assert.deepEqual(finale.lines, [
    ["right","smile","메모를 다 맞춰 봤구나. 바다는 어떻더냐?"],
    ["left","curious","바위틈에 전복과 소라가 거의 없었어요."],
    ["left","smile","그래도 어린 물고기들이랑 자바리는 그대로 있었어요! 메모에 없는 산호도 찾았어요."],
    ["right","smile","달라진 것도, 그대로인 것도 다 귀한 기록이구나. 이 노트를 수족관에 걸어 두면 어떻겠니?"],
    ["left","smile","좋아요! 사람들도 이 바다를 보면 좋겠어요."],
  ]);
  assert.deepEqual(morgan.lines, [
    ["right","curious","안녕하세요, 꼬마 선장님. 저는 바다기억 연구소에서 감태를 연구하는 모건이에요."],
    ["left","smile","감태를 연구해요? 그럼 감태 박사님이네요!"],
    ["right","smile","좋아요, 감태 박사님! 이 바위 아래가 예전에 어땠는지 아는 사람이 드물어요. 할아버지 메모가 그걸 알려 주네요.","감태 박사님"],
    ["left","curious","바위가 왜 하얗게 변했는지 아세요?"],
    ["right","smile","아직 다는 몰라요. 그래서 함께 알아보고 싶어요. 우리 같이 되살려 봐요.","감태 박사님"],
    ["left","smile","네! 좋아요!"],
  ]);
  assert.deepEqual(exhibition, ["수족관에 '달라진 바다' 기록을 걸었어요.", "손님들이 기록을 보러 모였어요."]);
});

test("the grouper chase photo also counts on the aquarium card, once, for finished notebooks too", async () => {
  const { tankCollection } = await import("../site/studies/captain-dive/tank-rules.mjs");
  const counts = Array(13).fill(1), photos = Array(13).fill(0);
  photos[8] = 2;
  const seen = { white: true, forest: true, abalone: true, young: true, coral: true };
  const notebook = { asked: true, reported: true, seen };
  assert.equal(tankCollection({ counts, photos }, "", notebook)[8].photos, 2);
  assert.equal(recordMemo(notebook, "grouper", null), true);
  const cards = tankCollection({ counts, photos }, "", notebook);
  assert.equal(cards[8].photos, 3);
  assert.equal(cards[8].count, 1);
  assert.ok(cards.every(card => card.id === 8 || card.photos === 0));
  assert.equal(tankCollection({ counts }, "", notebook)[8].photos, 1);
  assert.equal(tankCollection({ counts, photos })[8].photos, 2);
});
