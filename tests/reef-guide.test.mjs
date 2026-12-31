import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  guideFor, farGuide, pastTalks, berthFor, guideStore, normalizeGuide, guideKey, reachable,
  placeIds, memoIds, memoReasons, words, names, faces, RETURNS, STUCK, GOAL,
} from "../site/studies/captain-dive/reef-guide.mjs";
import { guideLabel } from "../site/studies/captain-dive/reef-guide-view.mjs";
import { talkScenes, pastEntry } from "../site/studies/captain-dive/reef-past.mjs";
import { reefSpecies as species, collectionSlot } from "../site/studies/captain-dive/reef-species.mjs";
import { forestSpecies } from "../site/studies/captain-dive/reef-story.mjs";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs";
import { places, debrief, request } from "../site/studies/captain-dive/reef-compare.mjs";
import { fieldMemos } from "../site/studies/captain-dive/reef-field-memos.mjs";
import { giftCall } from "../site/studies/captain-dive/reef-lines.mjs";
import { phase } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { stage, normalizeFar } from "../site/studies/captain-dive/far-gate.mjs";
import { BUOYS } from "../site/studies/captain-dive/reef-buoys.mjs";
import { journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const source = name => readFileSync(new URL(name, dir), "utf8");
// The story's own species: the first thirteen. The lionfish (13) arrived after it.
const beyond = species.map((_, id) => id).filter(id => id < 13 && !forestSpecies.includes(id));
const counts = ids => species.map((_, id) => Number(ids.includes(id)));
const rec = (ids, more = {}) => initialRecord({ counts: counts(ids), ...more });
const everyone = species.map((_, id) => id).filter(id => id < 13);
const all = (more = {}) => rec(everyone, { giftSeen: true, ...more });
const note = (seen = [], more = {}) => ({
  asked: true, reported: false, ending: 0, seen: Object.fromEntries(seen.map(id => [id, true])), ...more,
});
const five = n => Array.from({ length: 5 }, (_, i) => i < n);
const r4 = (at, more = {}) => ({ phase: at, found: five(at > phase.find ? 5 : 0), planted: five(at > phase.plant ? 5 : 0),
  grow: at > phase.grow ? 36 : 0, photo: at > phase.revisit, ...more });
const ended = { asked: true, reported: true, ending: 4, seen: Object.fromEntries([...placeIds, ...memoIds].map(id => [id, true])) };
const base = (record, more = {}) => ({ record, chapters: true, note: null, crevices: 0, restore: null, farDone: false,
  carried: 0, full: false, has: [], nextId: null, pick: null, returns: 0, homing: false, ...more });
const sound = guide => {
  assert.equal(typeof guide.id, "string");
  assert.ok(guide.id);
  assert.equal(typeof guide.line, "string");
  assert.ok(guide.line.trim());
  // The strip is one short line, also on a 320 px screen.
  assert.ok(guide.line.length <= 14, guide.line);
  assert.ok(guideLabel(guide));
  if (guide.count) {
    assert.equal(guide.count.length, 2);
    assert.ok(guide.count[0] >= 0 && guide.count[0] <= guide.count[1], guide.line + " " + guide.count);
  }
  if (guide.talk) {
    assert.equal(guide.icon, "talk");
    assert.ok(faces[guide.speaker] && names[guide.speaker]);
    assert.ok(talkScenes[guide.talk] ?? talkScenes[{ morgan: "restoreMorgan", grandpa: "farGrandpa" }[guide.talk]], guide.talk);
  }
  assert.ok([null, "now", "panel"].includes(guide.boat));
  return guide;
};

test("A: 1장은 일곱 종 가운데 다음 물고기를 n/7로 이르고, 가득·일곱째·옮긴 뒤가 한 가지로 정해진다", () => {
  for (let n = 0; n < GOAL; n++) {
    const got = forestSpecies.slice(0, n), guide = sound(guideFor(base(rec(got))));
    assert.deepEqual(guide.count, [n, 7]);
    assert.match(guide.line, / 찾기$/u);
    assert.equal(guide.icon, "fish");
    assert.ok(forestSpecies.includes(guide.fish) && !got.includes(guide.fish));
    assert.equal(guide.target.id, guide.fish);
    assert.equal(guide.left.length, 7);
    assert.equal(guide.left.filter(f => f.got).length, n);
    assert.equal(guide.left.filter(f => f.now).length, 1);
    assert.ok(guide.why && guide.next);
    assert.equal(guide.boat, null);
    assert.equal(guide.talk, null);
  }
  // The chart's own next fish is the one the strip names.
  assert.equal(guideFor(base(rec([0]), { nextId: 6 })).fish, 6);
  assert.notEqual(guideFor(base(rec([0]), { nextId: 0 })).fish, 0);
  // A fish in the bubble already counts.
  assert.deepEqual(guideFor(base(rec([0]), { has: [1, 2], carried: 2 })).count, [3, 7]);

  const full = sound(guideFor(base(rec([0]), { full: true, carried: 6, has: [1] })));
  assert.equal(full.line, "가득 찼어요! 부표로");
  assert.equal(full.target.kind, "buoy");

  const last = sound(guideFor(base(rec(forestSpecies.slice(0, 6)), { has: [forestSpecies[6]], carried: 1 })));
  assert.equal(last.line, "부표로 가요");
  assert.deepEqual(last.count, [7, 7]);
  assert.equal(last.flash, "다 모았어요!");
  assert.equal(last.target.kind, "buoy");

  const moved = sound(guideFor(base(rec(forestSpecies))));
  assert.equal(moved.talk, "gift");
  assert.equal(moved.line, "할아버지 이야기 듣기");
  assert.equal(moved.boat, null);
  // Old records: moved but never boarded.
  assert.equal(guideFor(base({ ...rec(forestSpecies), awaitingBoard: true })).talk, "gift");
  assert.equal(guideFor(base({ counts: counts(forestSpecies), awaitingBoard: true })).talk, "gift");
});

test("B: 2장은 n/13이고 메모가 있는 종은 해도에 점이 없고, 열세 종 뒤에는 부탁을 듣는다", () => {
  const open = rec(forestSpecies, { giftSeen: true });
  for (let n = 0; n <= beyond.length - 1; n++) {
    const got = [...forestSpecies, ...beyond.slice(0, n)], guide = sound(guideFor(base(rec(got, { giftSeen: true }))));
    assert.deepEqual(guide.count, [7 + n, 13]);
    assert.ok(beyond.includes(collectionSlot(guide.fish)));
    assert.equal(guide.target.kind, species[guide.fish].clue ? "area" : "fish");
    assert.equal(guide.memo, species[guide.fish].clue ?? null);
  }
  const clued = species.findIndex(s => s.clue);
  assert.ok(clued >= 0);
  // Fish that need no memo come first.
  assert.equal(species[guideFor(base(open)).fish].clue, undefined);
  assert.equal(guideFor(base(open, { nextId: clued })).target.kind, "area");

  const last = sound(guideFor(base(rec(everyone.slice(0, 12), { giftSeen: true }), { has: [12], carried: 1 })));
  assert.equal(last.line, "부표로 가요");
  assert.deepEqual(last.count, [13, 13]);
  assert.equal(last.boat, "now");

  assert.equal(sound(guideFor(base(all(), { note: { asked: false, reported: false, ending: 0, seen: {} } }))).talk, "request");
  // Thirteen collected in an old record that never heard the gift: the gift comes first, then the request.
  assert.equal(guideFor(base(rec(everyone), { note: note([], { asked: false }) })).talk, "gift");
  // No chapter 3 on this address: the sea is simply free.
  const free = sound(guideFor(base(rec([...everyone, 13], { giftSeen: true }), { chapters: false })));
  assert.equal(free.line, "자유롭게 둘러보기");
  assert.deepEqual(free.count, [14, 14]);
});

test("C: 3장은 두 자리, 첫 보고, 메모 넷, 다 본 뒤 배로", () => {
  const at = (seen, more, extra) => sound(guideFor(base(all(), { note: note(seen, more), ...extra })));
  assert.deepEqual([at([]).line, at([]).count], ["같은 곳 찾기", [0, 2]]);
  assert.deepEqual(at([]).target, { kind: "places", left: ["white", "forest"] });
  assert.deepEqual(at(["white"]).count, [1, 2]);
  assert.deepEqual(at(["forest"]).target.left, ["white"]);
  // Two photographs and no report: the record a player may be sitting on today.
  const two = at(["white", "forest"]);
  assert.equal(two.talk, "debrief");
  assert.equal(two.boat, null);
  const reported = { reported: true };
  const lines = ["바위틈 살피기", "어린 물고기 찾기", "새로운 것 찾기", "자바리 사진 찍기"];
  memoIds.forEach((id, i) => {
    const guide = at([...placeIds, ...memoIds.slice(0, i)], reported, { crevices: 2 });
    assert.equal(guide.line, lines[i]);
    assert.deepEqual(guide.count, i === 0 ? [2, 3] : [i + 1, 5]);
    assert.deepEqual(guide.target, { kind: "memo", index: i });
    assert.equal(guide.why, memoReasons[i]);
    assert.equal(guide.boat, null);
  });
  // A crevice count past three never shows as 4/3.
  assert.deepEqual(at(placeIds, reported, { crevices: 9 }).count, [3, 3]);
  for (const ending of [0, 1, 2, 3]) {
    const seen = at([...placeIds, ...memoIds], { reported: true, ending });
    assert.equal(seen.line, "다 봤어요! 배로");
    assert.deepEqual(seen.count, [5, 5]);
    assert.equal(seen.boat, "now");
    assert.equal(seen.target.kind, "boat");
  }
});

test("D: 4장의 모든 단계에 할 일이 있고, 배가 필요한 곳에서만 '배로 돌아가기'가 나온다", () => {
  const at = restore => sound(guideFor(base(all(), { note: ended, restore })));
  const expect = {
    [phase.morgan]: ["감태 박사님 이야기 듣기", "morgan", null],
    [phase.haenyeo]: ["해녀 삼촌 이야기 듣기", "haenyeo", null],
    [phase.found]: ["해녀 삼촌 이야기 듣기", "found", null],
    [phase.work]: ["감태 기르러 배로", null, "now"],
    [phase.grandpa]: ["감태 기르러 배로", null, "now"],
    [phase.grow]: ["어린 감태 기르기", null, null],
    [phase.interlude]: ["다 심었어요! 배로", null, "now"],
    [phase.report]: ["감태 박사님 이야기 듣기", "report", null],
    [phase.promise]: ["해녀 삼촌 이야기 듣기", "promise", null],
    [phase.news]: ["더 먼 바다로 가요", null, "now"],
    [phase.harbor]: ["더 먼 바다로 가요", null, "now"],
    [phase.done]: ["더 먼 바다로 가요", null, "now"],
  };
  for (const [at4, [line, talk, boat]] of Object.entries(expect)) {
    const guide = at(r4(Number(at4)));
    assert.deepEqual([guide.line, guide.talk, guide.boat], [line, talk, boat], "phase " + at4);
  }
  for (let n = 0; n < 5; n++) {
    const find = at(r4(phase.find, { found: five(n) }));
    assert.deepEqual([find.line, find.count, find.target], ["심을 자리 찾기", [n, 5], { kind: "sites", of: "find" }]);
    const plant = at(r4(phase.plant, { planted: five(n) }));
    assert.deepEqual([plant.line, plant.count, plant.target], ["감태 심기", [n, 5], { kind: "sites", of: "plant" }]);
    assert.equal(find.boat ?? plant.boat, null);
  }
  // Found or planted all five, the phase not yet moved on (a reload in between).
  assert.equal(at(r4(phase.find, { found: five(5) })).talk, "found");
  assert.equal(at(r4(phase.plant, { planted: five(5) })).line, "다 심었어요! 배로");
  assert.deepEqual(at(r4(phase.revisit, { photo: false })).target, { kind: "sites", of: "revisit" });
  assert.equal(at(r4(phase.revisit, { photo: false })).line, "심은 감태 보러 가기");
  assert.equal(at(r4(phase.revisit, { photo: true })).talk, "report");
  // Every phase number answers, also one a newer build might write.
  for (let p = 0; p <= phase.done; p++) at(r4(p));
  assert.ok(sound(guideFor(base(all(), { note: ended, restore: r4(99) }))));
  // Chapter 4 not on this address, or its record missing.
  assert.equal(sound(guideFor(base(rec([...everyone, 13], { giftSeen: true }), { note: ended, restore: null }))).line, "자유롭게 둘러보기");
});

test("E·F: 5장의 단계마다 한 줄이 있고, 다 끝난 뒤 제주 바다는 자유롭다", () => {
  const far = (at, more = {}) => sound(farGuide({ ...normalizeFar(null, at), stage: at, ...more }));
  const lines = {};
  for (let at = stage.harbor; at <= stage.done; at++) lines[at] = far(at);
  assert.equal(lines[stage.harbor].talk, "harborGrandpa");
  assert.equal(far(stage.ship, { ship: normalizeFar({}).ship }).line, "배 밑 손보기");
  assert.deepEqual(far(stage.ship, { ship: normalizeFar({}).ship }).count, [0, 3]);
  const ship = normalizeFar({ ship: { knots: [1, 1, 1], barnacles: [], anchor: 1 } }).ship;
  assert.deepEqual(far(stage.ship, { ship }).count, [2, 3]);
  assert.equal(lines[stage.repair].talk, "repair");
  assert.equal(lines[stage.departure].line, "더 먼 바다로 가요");
  assert.equal(lines[stage.turtleTalk].talk, "turtle");
  assert.deepEqual([far(stage.turtle, { turtle: [1, 0, .5] }).line, far(stage.turtle, { turtle: [1, 0, .5] }).count], ["거북 앞발 찍기", [1, 3]]);
  // A box the old filming left half full is not a photograph: its part is still the next one.
  assert.equal(far(stage.turtle, { turtle: [.4, 0, 0] }).line, "거북 머리 찍기");
  assert.equal(far(stage.turtle, { turtle: [1, 1, .9] }).line, "거북 등딱지 찍기");
  assert.match(far(stage.turtle, { turtle: [0, 0, 0] }).why, /사진/u);
  assert.match(far(stage.dolphin, { found: true }).why, /영상/u);
  assert.equal(lines[stage.dolphinTalk].talk, "dolphinGrandpa");
  const sea = { found: false, fins: [0, 0, 0, 0, 0, 0], leap: false };
  assert.equal(far(stage.dolphin, sea).line, "돌고래 찾기");
  assert.deepEqual([far(stage.dolphin, { ...sea, found: true, fins: [1, 0, 1, 0, 0, 0] }).line,
    far(stage.dolphin, { ...sea, found: true, fins: [1, 0, 1, 0, 0, 0] }).count], ["등지느러미 찍기", [2, 3]]);
  assert.equal(far(stage.dolphin, { found: true, fins: [1, 1, 1, 0, 0, 0], leap: false }).line, "뛰어오를 때 찍기");
  assert.equal(lines[stage.grandpa].talk, "grandpa");
  assert.equal(lines[stage.coverTalk].talk, "cover");
  for (const at of [stage.map, stage.done]) assert.equal(lines[at].line, "제주 바다로 돌아가요");
  // A broken or empty record still answers.
  for (const bad of [null, undefined, {}, normalizeFar("x")]) {
    assert.ok(farGuide(bad?.ship ? bad : normalizeFar(bad)).line);
  }
  assert.ok(farGuide(null).line);

  const after = sound(guideFor(base(all(), { note: ended, restore: r4(phase.done), farDone: true })));
  // The story is over: the fish that arrived after it is offered, and with it home the sea is free.
  assert.equal(after.line, "쏠배감펭 찾기");
  assert.deepEqual(after.count, [13, 14]);
  assert.equal(after.boat, "panel");
  const whole = sound(guideFor(base(rec([...everyone, 13], { giftSeen: true }), { note: ended, restore: r4(phase.done), farDone: true })));
  assert.equal(whole.line, "자유롭게 둘러보기");
  assert.deepEqual(whole.count, [14, 14]);
  assert.equal(whole.boat, "panel");
  // Before the voyage the same record still points at the boat.
  assert.equal(guideFor(base(all(), { note: ended, restore: r4(phase.done), farDone: false })).line, "더 먼 바다로 가요");
  // Its card is never empty: it says why to go and what follows.
  const leaving = guideFor(base(all(), { note: ended, restore: r4(phase.done), farDone: false }));
  assert.equal(leaving.id, "far");
  assert.ok(leaving.why && leaving.next);
});

test("G: 고른 물고기는 ×가 달린 띠가 되고, 기다리는 대화와 갈 수 없는 바다는 이기지 못한다", () => {
  const pick = sound(guideFor(base(rec([0, 1]), { pick: 1 })));
  assert.equal(pick.line, species[1].name + " 찾기");
  assert.equal(pick.cancel, true);
  assert.equal(pick.count, null);
  assert.equal(pick.target.id, 1);
  // Beyond the kelp before the sea opens: the ordinary task stays.
  assert.equal(reachable(rec([0]), beyond[0]), false);
  assert.equal(guideFor(base(rec([0]), { pick: beyond[0] })).cancel, false);
  assert.equal(guideFor(base(rec(forestSpecies, { giftSeen: true }), { pick: beyond[0] })).fish, beyond[0]);
  // In every chapter the pick shows, but never over a waiting talk, a full bubble or a finished set in the bubble.
  assert.equal(guideFor(base(all(), { note: note(["white"]), pick: 3 })).cancel, true);
  assert.equal(guideFor(base(all(), { note: ended, restore: r4(phase.plant, { planted: five(2) }), pick: 3 })).id, "pick-3");
  assert.equal(guideFor(base(all(), { note: note(placeIds), pick: 3 })).talk, "debrief");
  assert.equal(guideFor(base(rec(forestSpecies), { pick: 0 })).talk, "gift");
  assert.equal(guideFor(base(rec([0]), { pick: 1, full: true, carried: 6 })).id, "full");
  for (const bad of [-1, 15, 2.5, "3", NaN]) assert.equal(guideFor(base(rec([0]), { pick: bad })).cancel, false);
  // 'To the buoy' from the card can be put away again.
  const homing = sound(guideFor(base(rec([0]), { homing: true, carried: 1 })));
  assert.deepEqual([homing.line, homing.cancel, homing.target.kind], ["부표로 가요", true, "buoy"]);
});

test("배로 돌아가기는 데리고 있을 때만, 1장은 부표로 세 번 돌아온 뒤부터, 2장부터는 처음부터 나온다", () => {
  const shore = rec([0]), open = rec(forestSpecies, { giftSeen: true });
  assert.equal(RETURNS, 3);
  assert.equal(guideFor(base(shore, { carried: 2, returns: 2 })).boat, null);
  assert.equal(guideFor(base(shore, { carried: 0, returns: 3 })).boat, null);
  assert.equal(guideFor(base(shore, { carried: 2, returns: 3 })).boat, "panel");
  assert.equal(guideFor(base(shore, { carried: 6, full: true, returns: 3 })).boat, "now");
  assert.equal(guideFor(base(shore, { carried: 6, full: true, returns: 0 })).boat, null);
  assert.equal(guideFor(base(open, { carried: 0 })).boat, null);
  assert.equal(guideFor(base(open, { carried: 1 })).boat, "panel");
  assert.equal(guideFor(base(open, { carried: 1, homing: true })).boat, "now");
  // Chapters 3 and 4 offer it only with fish aboard, or where the boat is the task itself.
  assert.equal(guideFor(base(all(), { note: note([]) })).boat, null);
  assert.equal(guideFor(base(all(), { note: note([]), carried: 1 })).boat, "panel");
  assert.equal(STUCK.point < STUCK.tell, true);
});

test("비는 상태가 없다: 잘못되거나 오래된 기록의 어떤 조합에서도 한 줄이 나온다", () => {
  const records = [
    undefined, null, {}, { counts: null }, { counts: "x" }, { counts: [1, "a", null, -2] }, { counts: [] },
    rec([]), rec([0, 3]), rec(forestSpecies), rec(forestSpecies, { giftSeen: true }), rec(everyone), all(),
    { ...rec(everyone), awaitingBoard: true }, { counts: counts(beyond) }, { counts: counts(everyone), giftSeen: true, target: 99 },
  ];
  const notes = [null, undefined, {}, { asked: true }, { asked: true, seen: null }, note(["white"]), note(placeIds),
    note(placeIds, { reported: true }), note([...placeIds, "young"], { reported: true }), ended,
    { ...ended, ending: 7 }, { asked: false, reported: true, seen: {} }];
  const restores = [null, {}, { phase: -1 }, { phase: "2" }, { phase: phase.find }, { phase: phase.plant, planted: null },
    ...Array.from({ length: phase.done + 1 }, (_, p) => r4(p))];
  let seen = 0;
  for (const record of records) for (const n of notes) for (const restore of restores) {
    for (const extra of [{}, { carried: 2, has: [1] }, { full: true, carried: 6 }, { pick: 9, homing: true }, { farDone: true, chapters: false }]) {
      const guide = guideFor({ record, chapters: true, note: n, restore, ...extra });
      sound(guide);
      seen++;
    }
  }
  assert.ok(seen > 1500);
  assert.ok(sound(guideFor({})));
});

test("지난 이야기는 이미 있는 표시에서만 나오고, 다시 볼 장면이 모두 있다", () => {
  assert.deepEqual(pastTalks({ record: rec([]) }), []);
  assert.deepEqual(pastTalks({ record: {} }), []);
  assert.deepEqual(pastTalks({ record: rec([0]) }), ["opening"]);
  assert.deepEqual(pastTalks({ record: rec([], { tutorial: { opening: true } }) }), ["opening"]);
  assert.deepEqual(pastTalks({ record: all(), note: note([]) }), ["opening", "gift", "request"]);
  assert.deepEqual(pastTalks({ record: all(), note: note(placeIds, { reported: true, ending: 2 }) }),
    ["opening", "gift", "request", "debrief", "finale"]);
  const four = phaseAt => pastTalks({ record: all(), note: ended, restore: r4(phaseAt) });
  assert.deepEqual(four(phase.morgan), ["opening", "gift", "request", "debrief", "finale", "morgan"]);
  assert.deepEqual(four(phase.find).slice(-2), ["restoreMorgan", "haenyeo"]);
  assert.deepEqual(four(phase.done).slice(-6), ["restoreMorgan", "haenyeo", "found", "restoreGrandpa", "report", "promise"]);
  // Chapter 4's record without chapter 3's ending shows none of its talks.
  assert.deepEqual(pastTalks({ record: all(), note: note([]), restore: r4(phase.done) }), ["opening", "gift", "request"]);
  let before = 0;
  for (let at = stage.harbor; at <= stage.done; at++) {
    const list = pastTalks({ record: {}, far: { stage: at, finRadio: at > stage.dolphin } });
    assert.ok(list.length >= before);
    before = list.length;
  }
  assert.deepEqual(pastTalks({ record: {}, far: { stage: stage.done, finRadio: true } }),
    ["harborGrandpa", "harborCrew", "repair", "turtle", "dolphinGrandpa", "dolphinMorgan", "finRadio", "farGrandpa", "cover"]);
  const everything = pastTalks({ record: all(), note: ended, restore: r4(phase.done), far: { stage: stage.done, finRadio: true } });
  assert.equal(new Set(everything).size, everything.length);
  assert.deepEqual([...everything].sort(), Object.keys(talkScenes).sort());
  for (const name of everything) {
    const entry = pastEntry(name);
    assert.ok(entry.who && entry.first && entry.scene.lines.length);
  }
});

test("물속에서 들을 때만 첫 줄이 바뀌고, 대사 자체는 그대로다", () => {
  assert.equal(giftCall.lines[0][2], "꼬마 선장, 잘 다녀왔니?");
  assert.equal(debrief.lines[0][2], "잘 다녀왔니? 바다는 어떻더냐?");
  assert.equal(request.lines[0][2], "꼬마 선장, 부탁이 하나 있단다.");
  assert.deepEqual(words.afloat, { gift: "꼬마 선장, 내 말 들리니?", debrief: "꼬마 선장, 바다는 어떻더냐?" });
  const reef = source("reef-trip.mjs") + source("reef-task.mjs");
  assert.match(reef, /greeted\(giftCall, guideWords\.afloat\.gift\)/u);
  assert.match(reef, /first: guideWords\.afloat\.debrief/u);
});

test("자리와 메모의 이름이 3장과 어긋나지 않는다", () => {
  assert.deepEqual(placeIds, places.map(p => p.id));
  assert.deepEqual(memoIds, fieldMemos.map(m => m.id));
  assert.deepEqual(memoReasons, fieldMemos.map(m => m.memo));
});

test("띠의 기억은 따로 저장하고, 깨진 값과 지운 기록과 막힌 저장소를 견딘다", () => {
  assert.deepEqual(normalizeGuide(null), { returns: 0, pick: null });
  assert.deepEqual(normalizeGuide({ returns: 99, pick: 12 }), { returns: RETURNS, pick: 12 });
  for (const bad of [{ returns: -1, pick: 16 }, { returns: "2", pick: "1" }, { returns: 1.5, pick: -1 }, [], "x", 4]) {
    assert.deepEqual(normalizeGuide(bad), { returns: 0, pick: null });
  }
  const data = new Map();
  const store = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const memo = guideStore(() => store);
  assert.deepEqual(memo.read(), { returns: 0, pick: null });
  assert.deepEqual(memo.save({ returns: 2, pick: 4 }), { returns: 2, pick: 4 });
  assert.deepEqual(JSON.parse(data.get(guideKey)), { returns: 2, pick: 4 });
  // Another tab's choice is read back.
  data.set(guideKey, JSON.stringify({ returns: 3, pick: null }));
  assert.deepEqual(memo.read(), { returns: 3, pick: null });
  data.set(guideKey, "{broken");
  assert.deepEqual(memo.read(), { returns: 3, pick: null });
  // Records cleared in another tab: this page neither reads nor writes the new journey.
  data.set(journeyResetKey, "next");
  data.set(guideKey, JSON.stringify({ returns: 1, pick: 1 }));
  assert.deepEqual(memo.read(), { returns: 3, pick: null });
  memo.save({ returns: 0, pick: 5 });
  assert.deepEqual(JSON.parse(data.get(guideKey)), { returns: 1, pick: 1 });
  const closed = guideStore(() => { throw new Error("closed"); });
  assert.deepEqual(closed.read(), { returns: 0, pick: null });
  assert.deepEqual(closed.save({ returns: 1, pick: 2 }), { returns: 1, pick: 2 });
  assert.deepEqual(closed.read(), { returns: 1, pick: 2 });
});

test("찾으러 갈 물고기에 가까운 부표를 고른다", () => {
  for (const id of forestSpecies) assert.equal(berthFor(id, BUOYS), 0);
  for (const id of beyond) {
    const berth = berthFor(id, BUOYS);
    assert.ok(berth >= 0 && berth < BUOYS.length);
  }
  assert.ok(beyond.some(id => berthFor(id, BUOYS) > 0));
  assert.equal(berthFor(99, BUOYS), 0);
});

test("화면의 글: 수심과 부르는 단추가 없고, 설명 다시 보기는 설정 안에 있다", () => {
  const html = source("reef.html"), far = source("far.html");
  assert.doesNotMatch(html, /수심|id="depth"|id="gift-call"/u);
  assert.match(html, /<span id="with" hidden>함께 <b id="count">0마리<\/b><\/span>/u);
  const settings = html.slice(html.indexOf('id="settings-menu"'));
  assert.match(settings.slice(0, settings.indexOf("</dialog>")), /id="review-intro"/u);
  for (const page of [html, far]) assert.match(page, /reef-guide\.css\?v=kid73/u);
  // Creatures are collected, never caught, and never called family or friends.
  const text = JSON.stringify(words) + source("reef-guide-view.mjs") + source("reef-guide.mjs");
  assert.doesNotMatch(text, /잡기|잡아|식구|친구/u);
  // New modules load under the same tag as the rest.
  for (const name of ["reef-guide.mjs", "reef-guide-view.mjs", "reef-past.mjs", "reef-compare-lines.mjs"]) {
    for (const [, address] of source(name).matchAll(/from "(\.\/[^"]+)"/gu)) assert.match(address, /\?v=kid73$/u, name + " " + address);
    assert.doesNotMatch(source(name), /\r/u, name);
  }
  assert.doesNotMatch(source("reef-guide.css"), /\r/u);
  // The strip is spoken once per task: its arrow and metres are hidden from screen readers.
  const view = source("reef-guide-view.mjs");
  assert.match(view, /dir\.setAttribute\("aria-hidden", "true"\)/u);
  assert.match(view, /if \(say\.textContent !== label\) say\.textContent = label/u);
});
