import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beyondRecord, chapters, farEnds, jejuProgress, journeyAddress, keys, lockLine, mapAddress, mapOnDeck, plainJourney,
  readRecords, readVisit, stepDone, steps, visitHere, visitKey, visitNote, visitNow, visitOver, visitPlan,
} from "../site/studies/captain-dive/jeju-rules.mjs";
import { comparisonMode, memoTrial, chapterKey, chapterNotebookKey } from "../site/studies/captain-dive/reef-compare.mjs";
import { restoreMode, restoreKey, phase, restoreStore } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { farMode, farStore, stage, chapter5Key } from "../site/studies/captain-dive/far-gate.mjs";
import { forestCount, needsGift, seaOpen } from "../site/studies/captain-dive/reef-story.mjs";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs";
import { guideKey } from "../site/studies/captain-dive/reef-guide.mjs";
import { urchinKey, urchinOpen } from "../site/studies/captain-dive/urchin-rules.mjs";
import { journeyKey } from "../site/studies/captain-dive/reef-settings.mjs";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const source = name => readFileSync(new URL(name, dir), "utf8");
const photo = "data:image/jpeg;base64,AAAA";
const J = journeyKey;
const record = ids => JSON.stringify({ counts: Array.from({ length: 13 }, (_, i) => Number(ids.includes(i))), runs: ids.length,
  giftSeen: ids.length >= 7, tutorial: { opening: true } });
const seven = [0, 1, 2, 4, 5, 6, 7], all = [...Array(13).keys()];
const note = (ids, more = {}) => JSON.stringify({ asked: true, seen: Object.fromEntries(ids.map(id => [id, photo])), ...more });
const memos = ["white", "forest", "abalone", "young", "coral", "grouper"];
const restore = (at, more = {}) => JSON.stringify({ phase: at, found: Array(5).fill(at >= phase.found), planted: Array(5).fill(at >= phase.interlude),
  work: Array(5).fill(0), grow: at >= phase.plant ? 36 : 0, photo: at >= phase.report, photoSite: 1, beforeSite: 0, visits: 0, ...more });
const far = at => JSON.stringify({ stage: at, ship: { knots: at > 1 ? [1, 1, 1] : [0, 0, 0], barnacles: Array.from({ length: 5 }, () => at > 1 ? [1, 1, 1] : [0, 0, 0]), anchor: Number(at > 1) },
  turtle: at > 5 ? [1, 1, 1] : [0, 0, 0], fins: at > 7 ? [1, 1, 1, 0, 0, 0] : Array(6).fill(0), found: at > 7, leap: at > 7 });
const chapter3 = { [J]: record(all), [keys.notebook]: note(memos, { reported: true, ending: 4 }) };
const saves = {
  new: {}, mid2: { [J]: record([...seven, 8]) },
  mid3: { [J]: record(all), [keys.notebook]: note(["white", "forest", "abalone"], { reported: true }) },
  grow4: { ...chapter3, [keys.chapter4]: restore(phase.grow, { grow: 12 }) },
  done5: { ...chapter3, [keys.chapter4]: restore(phase.done), [keys.chapter5]: far(stage.done) },
};
const progress = save => jejuProgress(readRecords(key => save[key] ?? null));
const states = save => Object.values(progress(save).states).map(s => s[0]).join("");
const store = (data = {}) => ({
  data, getItem: key => Object.hasOwn(data, key) ? data[key] : null, setItem(key, value) { data[key] = String(value); },
  removeItem(key) { delete data[key]; }, key: i => Object.keys(data)[i] ?? null, get length() { return Object.keys(data).length; },
});

test("지도의 이름표가 게임의 열쇠와 같다", () => {
  assert.equal(keys.chapter3, chapterKey);
  assert.equal(keys.notebook, chapterNotebookKey);
  assert.equal(keys.chapter4, restoreKey);
  assert.equal(keys.chapter5, chapter5Key);
  assert.equal(keys.guide, guideKey);
  assert.equal(keys.urchin, urchinKey);
  assert(source("reef.mjs").includes('key + "-turn-tip"'));
  assert(source("reef-chase.mjs").includes(`"${keys.chase}"`));
  assert(!visitKey.startsWith(J), "처음부터 다시 하기가 방문 표시를 지우지 않는다");
});

test("다섯 장과 열여섯 단계가 이야기 순서대로 놓인다", () => {
  assert.deepEqual(chapters.map(c => c.name), ["할아버지의 바다", "감태숲 너머", "달라진 바다", "되살리는 바다", "더 먼 바다"]);
  assert.deepEqual(chapters.map(c => c.steps.length), [1, 1, 5, 6, 3]);
  assert.equal(new Set(steps.map(s => s.id)).size, 16);
});

test("해낸 것, 지금 하는 것, 못 간 것을 기록에서 읽는다", () => {
  assert.equal(states(saves.new), "nlllllllllllllll");
  assert.equal(states(saves.mid2), "dnllllllllllllll");
  assert.equal(states(saves.mid3), "ddddnlllllllllll");
  assert.equal(states(saves.grow4), "ddddddddnlllllll");
  assert.equal(states(saves.done5), "dddddddddddooddd");
  assert.equal(progress(saves.mid3).now, "c3-young");
  assert.equal(progress(saves.done5).now, null);
  assert(progress(saves.done5).finished);
  assert(!progress(saves.grow4).finished);
});

test("3장을 마쳤어도 전시와 박사님 이야기를 듣기 전에는 4장이 지금 할 일이다", () => {
  const waiting = { [J]: record(all), [keys.notebook]: note(memos, { reported: true, ending: 2 }) };
  assert.equal(progress(waiting).now, "c4-find");
  assert.equal(journeyAddress(readRecords(key => waiting[key] ?? null)), "reef.html");
  const promise = { ...chapter3, [keys.chapter4]: restore(phase.promise) };
  assert.equal(progress(promise).now, "c5-ship");
  assert.equal(journeyAddress(readRecords(key => promise[key] ?? null)), "reef.html", "4장의 남은 이야기는 작은 배에서 듣는다");
  const sailing = { ...chapter3, [keys.chapter4]: restore(phase.done), [keys.chapter5]: far(stage.turtle) };
  assert.equal(progress(sailing).now, "c5-turtle");
  assert.equal(journeyAddress(readRecords(key => sailing[key] ?? null)), "far.html");
  assert.equal(journeyAddress(readRecords(key => saves.done5[key] ?? null)), "far.html?revisit=1");
});

test("성게 거두기는 게임이 여는 때에 지도에서도 열린다", () => {
  for (let at = phase.morgan; at <= phase.done; at++) {
    const save = { ...chapter3, [keys.chapter4]: restore(at) };
    const open = progress(save).states["c4-urchin"] === "open";
    assert.equal(open, urchinOpen(restoreStore(() => store(save)).read()), "phase " + at);
  }
  assert.equal(progress({ [keys.chapter4]: restore(phase.done) }).states["c4-urchin"], "locked", "앞 장을 마치지 않았다");
});

test("깨진 기록, 빈 기록, 옛 기록에서도 오류 없이 읽는다", () => {
  for (const bad of ["", "{", "null", "[]", "7", '"x"', '{"counts":"x","runs":-1}', '{"phase":"x"}', '{"stage":99,"ship":7}', '{"seen":5,"asked":true}']) {
    const save = Object.fromEntries(Object.values(keys).map(key => [key, bad]));
    assert.equal(states(save), "nlllllllllllllll", bad);
  }
  assert.equal(states({}), "nlllllllllllllll");
  const refuses = jejuProgress(readRecords(() => { throw new Error("no storage"); }));
  assert.equal(refuses.now, "c1-shore");
  // 다섯 종에서 큰 물방울을 받은 옛 기록은 받은 바다를 그대로 갖는다.
  const old = { [J]: JSON.stringify({ counts: [1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0], giftSeen: true, runs: 3 }) };
  assert.equal(states(old), "dnllllllllllllll");
  // 종 수가 적던 때의 기록
  assert.equal(states({ [J]: JSON.stringify({ counts: [1, 1], runs: 1 }) }), "nlllllllllllllll");
  // 앞 장의 기록이 사라졌으면 뒤 장은 게임처럼 닫힌다.
  assert.equal(states({ [keys.chapter5]: far(stage.done), [keys.chapter4]: restore(phase.done) }), "nlllllllllllllll");
});

test("노트에 붙은 사진만 작은 사진으로 쓴다", () => {
  const save = { ...saves.done5, [keys.chapter4 + "-fish"]: photo, [keys.chapter5 + "-turtle"]: "javascript:alert(1)" };
  const records = readRecords(key => save[key] ?? null), of = id => records.photo(steps.find(s => s.id === id));
  assert.equal(of("c3-kelp"), photo);
  assert.equal(of("c3-grouper"), photo);
  assert.equal(of("c4-return"), photo);
  assert.equal(of("c4-find"), null);
  assert.equal(of("c5-turtle"), null);
  assert.equal(of("c1-shore"), null);
});

test("배 위의 단추는 첫 잠수 뒤에 나온다", () => {
  const shown = save => mapOnDeck(readRecords(key => save[key] ?? null));
  assert(!shown({}));
  assert(!shown({ [J]: JSON.stringify({ counts: Array(13).fill(0), runs: 0, tutorial: { opening: true } }) }));
  assert(shown({ [J]: JSON.stringify({ counts: Array(13).fill(0), runs: 1 }) }));
  assert(shown(saves.mid2));
});

test("못 간 단계는 먼저 할 일을 한 줄로 알려 준다", () => {
  assert.equal(lockLine("앞바다"), "‘앞바다’를 먼저 해요.");
  assert.equal(lockLine("감태숲"), "‘감태숲’을 먼저 해요.");
  assert.equal(lockLine("바위틈"), "‘바위틈’을 먼저 해요.");
  assert.equal(lockLine("어린 물고기"), "‘어린 물고기’를 먼저 해요.");
  assert.equal(lockLine("큰 배 고치기"), "‘큰 배 고치기’를 먼저 해요.");
  assert.equal(lockLine(""), "조금 더 가면 열려요.");
});

test("단계마다 여는 주소가 게임의 주소 검사를 통과한다", () => {
  const query = id => new URLSearchParams(visitPlan(id).query);
  assert.equal(comparisonMode(query("c3-kelp")), "trial");
  assert.equal(memoTrial(query("c3-kelp")), 0);
  ["c3-holes", "c3-young", "c3-coral", "c3-grouper"].forEach((id, i) => {
    assert.equal(comparisonMode(query(id)), "trial");
    assert.equal(memoTrial(query(id)), i + 1);
  });
  for (const [id, part] of [["c4-find", "find"], ["c4-grow", "grow"], ["c4-plant", "plant"], ["c4-return", "return"]])
    assert.deepEqual(restoreMode(query(id)), { trial: true, part });
  for (const [id, part] of [["c5-ship", "ship"], ["c5-turtle", "turtle"], ["c5-dolphin", "dolphin"]])
    assert.deepEqual(farMode(query(id)), { trial: true, part });
  // 1장과 2장은 탭 안에서만 남는 기록으로 연다. 3장과 4장으로 넘어가지 않는다.
  for (const id of ["c1-shore", "c2-beyond"]) {
    assert.equal(query(id).get("habitsTrial"), "1");
    assert.equal(comparisonMode(query(id)), null);
    assert.equal(restoreMode(query(id)), null);
  }
  assert(source("reef.mjs").includes('const habitsTrial = duelStudy && query.get("habitsTrial") === "1";'));
  assert(/const sessionOnly = [^;]*habitsTrial/u.test(source("reef.mjs")));
  // 성게 거두기는 아이에게는 본편, 점검용에서는 시험판이다.
  assert.equal(visitPlan("c4-urchin").address, "urchin.html");
  assert.equal(visitPlan("c4-urchin", true).address, "urchin.html?try=1");
  assert.equal(visitPlan("nope"), null);
});

test("2장은 앞바다 일곱 종을 모으고 큰 물방울을 받은 기록에서 시작한다", () => {
  const start = initialRecord(JSON.parse(visitPlan("c2-beyond").seed[J]));
  assert.equal(forestCount(start), 7);
  assert(seaOpen(start) && !needsGift(start));
  assert.equal(start.counts.filter(Boolean).length, 7);
  assert.deepEqual(start, initialRecord(beyondRecord()));
  assert.deepEqual(visitPlan("c1-shore").seed, {});
  assert(visitPlan("c1-shore").cover && !visitPlan("c2-beyond").cover);
});

test("다시 하기는 하다 만 시험 기록을 지우고 처음부터 시작한다", () => {
  const left = {
    [J]: record(all), [J + "-guide"]: "{}", [J + "-turn-tip"]: "1", [J + "-berth"]: "2", ["reset-" + J]: "3",
    [J + "-chapter-3"]: record(all), [J + "-chapter-3-notebook"]: "{}", [J + "-chapter-3-notebook-memo-2"]: "{}", [J + "-chapter-3-notebook-memo-3"]: "{}",
    [J + "-chapter-4-journey-grow"]: "{}", [J + "-chapter-4-grow"]: "{}", [J + "-chapter-4-grow-before"]: photo, [J + "-chapter-4-plant"]: "{}",
    [J + "-chapter-5-trial-turtle"]: "{}", [J + "-chapter-5-trial-turtle-turtle"]: photo, [J + "-chapter-5-trial-ship"]: "{}",
    [J + "-urchin"]: "{}", [keys.chase]: photo, other: "1",
  };
  const gone = (id, check) => Object.keys(left).filter(visitPlan(id, check).stale).sort();
  assert.deepEqual(gone("c1-shore"), [J, J + "-guide", J + "-turn-tip"].sort());
  assert.deepEqual(gone("c2-beyond"), gone("c1-shore"));
  assert.deepEqual(gone("c3-kelp"), [keys.chase, J + "-chapter-3", J + "-chapter-3-notebook", J + "-guide", J + "-turn-tip"].sort());
  assert.deepEqual(gone("c3-young"), [keys.chase, J + "-chapter-3", J + "-chapter-3-notebook-memo-2", J + "-guide", J + "-turn-tip"].sort());
  assert.deepEqual(gone("c4-grow"), [J + "-chapter-4-grow", J + "-chapter-4-grow-before", J + "-chapter-4-journey-grow", J + "-guide"].sort());
  assert.deepEqual(gone("c5-turtle"), [J + "-chapter-5-trial-turtle", J + "-chapter-5-trial-turtle-turtle"]);
  assert.deepEqual(gone("c4-urchin"), [], "아이의 성게 거두기는 본편이라 지울 것이 없다");
  assert.deepEqual(gone("c4-urchin", true), [J + "-urchin"]);
  for (const { id } of steps) for (const check of [false, true]) {
    const stale = visitPlan(id, check).stale;
    assert(!stale(J + "-berth") && !stale("reset-" + J) && !stale("other") && !stale(visitKey), id);
  }
});

test("지도와 다시 하기는 아이의 기록에 쓰지 않는다", () => {
  for (const name of ["jeju.mjs", "jeju-visit.mjs", "jeju-rules.mjs"]) {
    const text = source(name);
    assert(!/localStorage\s*\.\s*(setItem|removeItem|clear)|localStorage\s*\[/u.test(text), name);
    assert(!/clearJourney|saveBerth|\.save\(/u.test(text), name);
  }
  // 지도에서 단계를 여는 일을 그대로 흉내 낸다: 탭의 기록만 바뀐다.
  const local = store({ ...saves.done5, [keys.chapter4 + "-fish"]: photo }), before = JSON.stringify(local.data);
  const tab = store({ [J + "-berth"]: "2", [J + "-chapter-4-grow"]: restore(phase.grow, { grow: 20 }) });
  for (const { id } of steps) for (const check of [false, true]) {
    jejuProgress(readRecords(key => local.getItem(key)));
    const plan = visitPlan(id, check);
    for (const key of Object.keys(tab.data)) if (plan.stale(key)) tab.removeItem(key);
    for (const [key, value] of Object.entries(plan.seed)) tab.setItem(key, value);
    tab.setItem(visitKey, visitNote(plan));
    visitOver(readVisit(tab.getItem(visitKey)), key => tab.getItem(key));
  }
  assert.equal(JSON.stringify(local.data), before);
  assert.equal(tab.data[J + "-berth"], "2");
  assert(!(J + "-chapter-4-grow" in tab.data));
});

test("방문 표시는 그 단계의 화면에서만 통한다", () => {
  const visit = (id, check) => readVisit(visitNote(visitPlan(id, check)));
  const here = (v, page, search = "") => visitHere(v, page, new URLSearchParams(search));
  assert(here(visit("c1-shore"), "reef.html", "habitsTrial=1"));
  assert(here(visit("c2-beyond"), "reef.html", "habitsTrial=1&target=3"));
  assert(here(visit("c2-beyond"), "tank.html", "habitsTrial=1&new=3,4"));
  assert(!here(visit("c2-beyond"), "reef.html", ""), "아이의 배에서는 방문이 아니다");
  assert(!here(visit("c2-beyond"), "tank.html", ""));
  assert(here(visit("c3-young"), "reef.html", "chapter=3&memo=2"));
  assert(!here(visit("c3-young"), "reef.html", "chapter=3&memo=3"));
  assert(!here(visit("c3-young"), "reef.html", "chapter=3"));
  assert(here(visit("c4-plant"), "tank.html", "chapter=4&part=plant"));
  assert(!here(visit("c4-plant"), "far.html", "chapter=4&part=plant"));
  assert(here(visit("c5-ship"), "far.html", "chapter=5&part=ship"));
  assert(!here(visit("c5-ship"), "tank.html", "embed=1"));
  assert(here(visit("c4-urchin"), "urchin.html", ""));
  assert(!here(visit("c4-urchin"), "urchin.html", "try=1"));
  assert(here(visit("c4-urchin", true), "urchin.html", "try=1"));
  assert(!here(visit("c4-urchin", true), "urchin.html", ""));
  assert(!here(null, "reef.html", "habitsTrial=1"));
  for (const bad of ["", "{", "null", '{"id":"x"}', '{"id":7}', "[]"]) assert.equal(readVisit(bad), null);
  assert.equal(visit("c3-young").map, "jeju.html?at=c3-young");
  assert.equal(visit("c3-young", true).map, "jeju.html?check=1&at=c3-young");
  assert.equal(mapAddress(false), "jeju.html");
  assert.equal(mapAddress(true), "jeju.html?check=1");
  // 저장소나 주소를 읽을 수 없는 곳(시험, 막힌 브라우저)에서는 방문이 아니다.
  assert.equal(visitNow({}), null);
  assert.equal(visitNow({ sessionStorage: store({ [visitKey]: visitNote(visitPlan("c3-young")) }), location: { pathname: "/dive/reef.html", search: "?chapter=3&memo=2" } }).id, "c3-young");
  assert.equal(visitNow({ sessionStorage: store({ [visitKey]: visitNote(visitPlan("c3-young")) }), location: { pathname: "/dive/reef.html", search: "" } }), null);
});

test("아이의 배에서만 지도 단추와 점검용 문을 둔다", () => {
  const plain = search => plainJourney(new URLSearchParams(search));
  assert(plain("") && plain("target=3") && plain("deck=1"));
  for (const q of ["chapter=3", "habitsTrial=1", "study=shoal", "chapter=4&part=find", "who=captain", "chase=1"]) assert(!plain(q), q);
});

test("방문은 그 단계를 해냈을 때 끝난다", () => {
  const over = (id, tab) => visitOver(readVisit(visitNote(visitPlan(id))), key => tab[key] ?? null);
  assert(!over("c1-shore", {}));
  assert(!over("c1-shore", { [J]: JSON.stringify({ counts: beyondRecord().counts, awaitingBoard: true }) }), "할아버지의 무전을 듣기 전");
  assert(over("c1-shore", { [J]: JSON.stringify(beyondRecord()) }));
  assert(!over("c2-beyond", visitPlan("c2-beyond").seed));
  assert(over("c2-beyond", { [J]: record(all) }));
  assert(!over("c3-kelp", { [keys.notebook]: note(["white", "forest"]) }), "할아버지께 알리기 전");
  assert(over("c3-kelp", { [keys.notebook]: note(["white", "forest"], { reported: true }) }));
  const memo2 = keys.notebook + "-memo-2";
  assert(!over("c3-young", { [memo2]: note(["white", "forest", "abalone"], { reported: true }) }));
  assert(over("c3-young", { [memo2]: note(["white", "forest", "abalone", "young"], { reported: true }) }));
  assert(!over("c3-young", { [keys.notebook]: note(memos, { reported: true }) }), "다른 방문의 노트는 세지 않는다");
  const ends = { "c4-find": phase.grow, "c4-grow": phase.plant, "c4-plant": phase.revisit, "c4-return": phase.promise };
  for (const [id, end] of Object.entries(ends)) {
    const key = keys.chapter4 + "-" + new URLSearchParams(visitPlan(id).query).get("part");
    assert(!over(id, {}), id);
    assert(!over(id, { [key]: restore(end - 1) }), id);
    assert(over(id, { [key]: restore(end) }), id);
    assert(!over(id, { [keys.chapter4]: restore(phase.done) }), "아이의 기록은 방문의 기록이 아니다");
  }
  // 성게 거두기는 제 결과 화면에서 지도로 돌아간다.
  assert(!over("c4-urchin", { [keys.urchin]: JSON.stringify({ best: 9, total: 9, rounds: 1 }) }));
  // 5장은 다음 단계로 넘어가려는 순간에 끝난다.
  assert(!farEnds("c5-ship", stage.ship) && farEnds("c5-ship", stage.repair), "배를 고치고 포구 삼촌의 말을 들은 뒤");
  assert(!farEnds("c5-turtle", stage.turtleTalk) && farEnds("c5-turtle", stage.turtle));
  assert(!farEnds("c5-dolphin", stage.dolphinTalk) && farEnds("c5-dolphin", stage.dolphin));
  assert(!farEnds("c3-young", stage.done));
  // 시험판의 처음 단계가 끝나는 단계보다 앞이어야 한 단계만 하게 된다.
  for (const [id, part] of [["c5-ship", "ship"], ["c5-turtle", "turtle"], ["c5-dolphin", "dolphin"]])
    assert(!farEnds(id, farStore(() => store(), { trial: true, part }).read().stage - 1), id);
});

test("해낸 것의 기준이 아이의 기록과 방문의 기록에서 같다", () => {
  const records = readRecords(key => saves.done5[key] ?? null);
  for (const item of steps) if (!item.bonus) assert(stepDone(item.id, records), item.id);
  assert(!stepDone("c4-urchin", records));
});

test("게임 화면에 지도 모듈이 기대는 자리가 그대로 있다", () => {
  const reef = source("reef.html"), urchin = source("urchin.html"), farPage = source("far.html");
  for (const id of ["intro", "intro-info", "settings", "settings-menu", "rest", "choose-mode", "transfer-text", "result", "talk", "entrance"])
    assert(reef.includes(`id="${id}"`), id);
  assert(reef.includes('src="jeju-visit.mjs?v=kid44"') && source("tank.html").includes('src="jeju-visit.mjs?v=kid44"'));
  assert(reef.indexOf("jeju-visit.mjs") < reef.indexOf('src="reef.mjs'));
  assert(source("reef.mjs").includes('"큰 어항으로 옮겼어요. " + (storageOK ? "노트에 적었어요."'));
  assert(source("jeju-visit.mjs").includes('" 노트에 적었어요."'));
  assert(source("reef-compare.mjs").includes('dialog.id = "compare-dialog"'));
  assert(urchin.includes("data-boat") && farPage.includes('id="far-return"') && farPage.includes('id="far-paused"'));
  assert(source("far.mjs").includes("if (visitEnds(current)) return;"));
  assert(source("far.mjs").includes('const deck = visit?.map ?? "reef.html";'));
  assert(source("urchin.mjs").includes('const boatAddress = visit?.map ?? "reef.html";'));
});
