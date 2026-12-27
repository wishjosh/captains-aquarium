// A captain who collected all thirteen species before the lionfish arrived keeps
// every chapter that was open. Records are written here as they were saved then:
// thirteen counts, no lionfish.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reefSpecies as species, LIONFISH_ID, STORY_SPECIES, storyIds, laterIds, storyCollected, SPECIES_COUNT, homeOf }
  from "../site/studies/captain-dive/reef-species.mjs";
import { initialRecord, registerReturn } from "../site/studies/captain-dive/reef-motion.mjs";
import { jejuProgress, readRecords, stepDone, keys, journeyAddress, mapOnDeck, beyondRecord } from "../site/studies/captain-dive/jeju-rules.mjs";
import { guideFor, pastTalks, normalizeGuide, words } from "../site/studies/captain-dive/reef-guide.mjs";
import { collectedAll, chapterRecord } from "../site/studies/captain-dive/reef-compare.mjs";
import { forestSpecies, seaOpen, tripSize, shoreDone, forestCount, needsGift } from "../site/studies/captain-dive/reef-story.mjs";
import { phase } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { stage } from "../site/studies/captain-dive/far-gate.mjs";
import { tankCollection } from "../site/studies/captain-dive/tank-rules.mjs";
import { journeyKey } from "../site/studies/captain-dive/reef-settings.mjs";
import { newArrival, arrivalLine } from "../site/studies/captain-dive/reef-lionfish.mjs";

const dir = new URL("../site/studies/captain-dive/", import.meta.url);
const source = name => readFileSync(new URL(name, dir), "utf8");
const J = journeyKey, photo = "data:image/jpeg;base64,AAAA";
const tutorial = { opening: true, near: true, joined: true, bowl: true };
// The record exactly as the game wrote it with thirteen species.
const old = (ids, more = {}) => ({ counts: Array.from({ length: 13 }, (_, i) => ids.includes(i) ? 3 : 0), runs: ids.length ? 6 : 0,
  target: null, ...(ids.length ? { tutorial } : {}), ...(ids.length >= 7 ? { giftSeen: true, rockMemoSeen: true, kelpRadioSeen: true } : {}), ...more });
const seven = [0, 1, 2, 4, 5, 6, 7], thirteen = [...Array(13).keys()];
const memos = ["white", "forest", "abalone", "young", "coral", "grouper"];
const note = (ids, more = {}) => ({ asked: true, reported: false, seen: Object.fromEntries(ids.map(id => [id, photo])), ...more });
const ended = note(memos, { reported: true, ending: 4 });
const restore = (at, more = {}) => ({ phase: at, found: Array(5).fill(at >= phase.found), planted: Array(5).fill(at >= phase.interlude),
  work: Array(5).fill(0), grow: at >= phase.plant ? 36 : 0, photo: at >= phase.report, photoSite: 1, beforeSite: 0, visits: 0, ...more });
const far = at => ({ stage: at, ship: { knots: at > 1 ? [1, 1, 1] : [0, 0, 0], barnacles: Array.from({ length: 5 }, () => at > 1 ? [1, 1, 1] : [0, 0, 0]), anchor: Number(at > 1) },
  turtle: at > 5 ? [1, 1, 1] : [0, 0, 0], fins: at > 7 ? [1, 1, 1, 0, 0, 0] : Array(6).fill(0), found: at > 7, leap: at > 7 });
const saves = {
  one: { [J]: old([0]) },
  mid2: { [J]: old([...seven, 8, 9]) },
  thirteen: { [J]: old(thirteen) },
  mid3: { [J]: old(thirteen), [keys.notebook]: note(["white", "forest", "abalone"], { reported: true }) },
  end3: { [J]: old(thirteen), [keys.notebook]: ended },
  mid4: { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(phase.grow, { grow: 12 }) },
  end4: { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(phase.done) },
  mid5: { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(phase.done), [keys.chapter5]: far(stage.turtle) },
  end5: { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(phase.done), [keys.chapter5]: far(stage.done) },
};
const text = save => Object.fromEntries(Object.entries(save).map(([k, v]) => [k, JSON.stringify(v)]));
const records = save => readRecords(key => text(save)[key] ?? null);
const states = save => Object.values(jejuProgress(records(save)).states).map(s => s[0]).join("");
// What the dive hands the guide (guideState in reef-task.mjs).
const guide = (save, more = {}) => {
  const r = records(save);
  return guideFor({ record: initialRecord(save[J]), chapters: true, note: save[keys.notebook] ? r.note : { asked: false, reported: false, ending: 0, seen: {} },
    crevices: 0, restore: r.restore, farDone: r.far?.stage === stage.done, carried: 0, full: false, has: [], nextId: null, pick: null, returns: 0, homing: false, ...more });
};

test("쏠배감펭은 번호 13이고 이야기에서 선택 종으로 남는다", () => {
  assert.equal(LIONFISH_ID, 13);
  assert.equal(species[13].name, "쏠배감펭");
  assert.equal(species.length, 16);
  assert.equal(SPECIES_COUNT, 16);
  assert.equal(STORY_SPECIES, 13);
  assert.deepEqual([...storyIds], thirteen);
  assert.deepEqual([...laterIds], [13]);
  // The first thirteen names are in the order the saved numbers mean.
  assert.deepEqual(species.slice(0, 13).map(s => s.name),
    ["자리돔", "가시복", "용치놀래기", "돌돔", "범돔", "파랑돔", "줄도화돔", "벵에돔", "자바리", "방어", "성대", "두툽상어", "노랑가오리"]);
  assert.equal(homeOf(13).name, "산호 벽");
  assert.ok(!forestSpecies.includes(13));
});

test("storyCollected 하나가 이야기를 여는 셈을 맡고, 쏠배감펭은 세지 않는다", () => {
  assert.equal(storyCollected(old(thirteen).counts), true);
  assert.equal(storyCollected(initialRecord(old(thirteen)).counts), true);
  assert.equal(storyCollected([...Array(13).fill(1), 0]), true);
  assert.equal(storyCollected([...Array(13).fill(1), 5]), true);
  assert.equal(storyCollected([...Array(12).fill(1), 0, 1]), false);
  assert.equal(storyCollected(Array(12).fill(1)), false);
  for (const bad of [null, undefined, {}, "x", []]) assert.equal(storyCollected(bad), false);
  // The four places that used to count every species all go through it.
  assert.equal(collectedAll(initialRecord(old(thirteen))), true);
  assert.equal(collectedAll(initialRecord(old(thirteen.slice(1)))), false);
  const dive = ["reef.mjs", "reef-page.mjs", "reef-screen.mjs", "reef-collect.mjs", "reef-cues.mjs", "reef-task.mjs", "reef-chapters.mjs"];
  for (const name of ["jeju-rules.mjs", "reef-trip.mjs", "reef-guide.mjs", "reef-compare.mjs", ...dive]) {
    const code = source(name);
    assert.ok(dive.includes(name) || code.includes("storyCollected"), name);
    assert.ok(!/species\.every\(\(_, ?i(d)?\) => ((sea\.)?record\.)?counts/.test(code), name + " still counts every species");
    assert.ok(!code.includes("counts.every(Boolean)"), name);
  }
});

test("열세 칸짜리 옛 기록을 읽으면 다른 값은 그대로이고 쏠배감펭과 잿방어는 0이다", () => {
  for (const ids of [[0], seven, [...seven, 8, 9], thirteen]) {
    const saved = old(ids, { photos: Array.from({ length: 13 }, (_, i) => i === 12 ? 2 : 0) }), read = initialRecord(saved);
    assert.equal(read.counts.length, 16);
    assert.deepEqual(read.counts.slice(0, 13), saved.counts);
    assert.deepEqual(read.counts.slice(13), [0, 0, 0]);
    assert.equal(read.photos.length, 16);
    assert.deepEqual(read.photos.slice(0, 13), saved.photos);
    assert.deepEqual(read.photos.slice(13), [0, 0, 0]);
    const { counts, photos, ...rest } = read, { counts: c, photos: p, ...before } = saved;
    assert.deepEqual(rest, before);
    // Read twice, nothing moves.
    assert.deepEqual(initialRecord(read), read);
  }
  // Bringing the lionfish home adds to its own count only.
  const after = registerReturn(old(thirteen), [13]);
  assert.deepEqual(after.counts, [...Array(13).fill(3), 1, 0, 0]);
  assert.equal(after.runs, 7);
});

// tests/reef-lionfish-old-records.json was printed by the code before the lionfish (commit 70fc00c,
// thirteen species) from the records below: every chapter 3 note, every phase of chapter 4 and every
// stage of chapter 5. The same records must read the same now.
const golden = JSON.parse(readFileSync(new URL("./reef-lionfish-old-records.json", import.meta.url), "utf8"));
const everySave = {
  fresh: {}, one: { [J]: old([0]) }, six: { [J]: old(seven.slice(0, 6)) }, seven: { [J]: old(seven) }, mid2: { [J]: old([...seven, 8, 9]) },
  twelve: { [J]: old(thirteen.slice(0, 12)) }, thirteen: { [J]: old(thirteen) },
  asked3: { [J]: old(thirteen), [keys.notebook]: note([]) }, places3: { [J]: old(thirteen), [keys.notebook]: note(["white", "forest"]) },
  mid3: { [J]: old(thirteen), [keys.notebook]: note(["white", "forest", "abalone"], { reported: true }) },
  seen3: { [J]: old(thirteen), [keys.notebook]: note(memos, { reported: true }) }, end3: { [J]: old(thirteen), [keys.notebook]: ended },
  ...Object.fromEntries(Object.entries(phase).map(([name, at]) => ["c4-" + name,
    { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(at, at === phase.grow ? { grow: 12 } : {}) }])),
  ...Object.fromEntries(Object.entries(stage).map(([name, at]) => ["c5-" + name,
    { [J]: old(thirteen), [keys.notebook]: ended, [keys.chapter4]: restore(phase.done), [keys.chapter5]: far(at) }])),
};
function reading(save) {
  const r = records(save), record = initialRecord(save[J]), p = jejuProgress(r);
  const g = more => {
    const v = guide(save, { away: [14], ...more });
    return [v.id, v.line, v.count, v.talk, v.boat, v.target?.kind ?? null, v.left?.map(l => l.name + (l.got ? "+" : "")) ?? null];
  };
  return {
    states: Object.values(p.states).map(s => s[0]).join(""), now: p.now, finished: p.finished, started: p.started,
    address: journeyAddress(r), deck: mapOnDeck(r), first13: record.counts.slice(0, 13), collectedAll: collectedAll(record, species),
    seaOpen: seaOpen(record), shoreDone: shoreDone(record), forest: forestCount(record), gift: needsGift(record),
    guide: g(), noChapters: g({ chapters: false }), carried: g({ carried: 1, has: [9] }), full: g({ full: true, carried: 6 }),
    homing: g({ homing: true, carried: 1 }), picked: g({ pick: 9 }),
    talks: pastTalks({ record, note: save[keys.notebook], restore: r.restore, far: r.far }),
  };
}

test("옛 기록 42가지: 지도, 길잡이, 지난 이야기가 쏠배감펭 전과 같다", () => {
  assert.deepEqual(Object.keys(everySave), Object.keys(golden));
  let free = 0;
  for (const [name, save] of Object.entries(everySave)) {
    const now = reading(save), before = golden[name];
    for (const key of Object.keys(before)) {
      const was = before[key];
      if (Array.isArray(was) && was[0] === "free") {
        // The one change: where the sea used to be simply free, the new fish is offered.
        free++;
        assert.deepEqual(now[key], ["find-13", "쏠배감펭 찾기", [13, 14], null, "panel", "fish", null], name + " " + key);
      } else assert.deepEqual(now[key], was, name + " " + key);
    }
    // The lionfish brought home changes no chapter and replays no talk.
    const more = { ...save, ...(save[J] && { [J]: { ...save[J], counts: [...save[J].counts, 2] } }) };
    // (Only where the sea beyond the kelp is open: before that the fish cannot be reached.)
    if (save[J] && before.seaOpen) {
      const after = reading(more);
      for (const key of ["states", "now", "finished", "address", "collectedAll", "seaOpen", "talks"]) assert.deepEqual(after[key], before[key], name + " " + key);
      for (const key of ["guide", "noChapters"]) {
        if (before[key][0] === "free") assert.deepEqual(after[key].slice(0, 3), ["free", "자유롭게 둘러보기", [14, 14]], name);
        else assert.deepEqual(after[key].slice(0, 4), [before[key][0], before[key][1], before[key][2], before[key][3]], name + " " + key);
      }
    }
  }
  assert.ok(free > 30);
  // Spot checks a reader can follow: d done, n now, l locked, o open.
  assert.equal(golden.thirteen.states, "ddnlllllllllllll");
  assert.equal(golden["c4-grow"].states, "ddddddddnlllllll");
  assert.equal(golden["c5-done"].states, "dddddddddddooddd");
  assert.equal(golden["c5-done"].finished, true);
  assert.equal(golden.thirteen.guide[3], "request");
  assert.equal(golden.mid3.guide[0], "memo-young");
  assert.equal(golden["c4-grow"].guide[0], "grow");
});

test("길잡이: 열세 종을 못 모은 기록은 n/13으로 세고 쏠배감펭이 막지 않는다", () => {
  const first = guide(saves.one);
  assert.deepEqual(first.count, [1, 7]);
  const mid = guide(saves.mid2);
  assert.deepEqual(mid.count, [9, 13]);
  assert.ok(mid.fish < 13);
  assert.deepEqual(mid.left.map(item => item.name), ["돌돔", "자바리", "방어", "성대", "두툽상어", "노랑가오리"]);
  assert.ok(mid.left.every(item => item.name !== "쏠배감펭"));
  // Twelve at home and the thirteenth in the bubble: bring it home, whether or not the lionfish swims along.
  for (const has of [[12], [12, 13]]) {
    const last = guide({ [J]: old(thirteen.slice(0, 12)) }, { has, carried: has.length });
    assert.equal(last.line, words.buoy);
    assert.deepEqual(last.count, [13, 13]);
  }
  // The lionfish alone never ends the second chapter.
  const early = guide({ [J]: { ...old([...seven, 8]), counts: [...old([...seven, 8]).counts, 1] } });
  assert.deepEqual(early.count, [8, 13]);
  assert.equal(early.talk, null);
  // It can still be chosen from its card once the sea beyond the kelp is open.
  assert.equal(guide(saves.mid2, { pick: 13 }).line, words.find("쏠배감펭"));
  assert.equal(guide(saves.one, { pick: 13 }).id.startsWith("pick"), false);
  assert.equal(normalizeGuide({ returns: 1, pick: 13 }).pick, 13);
  assert.equal(normalizeGuide({ returns: 1, pick: 16 }).pick, null);
});

test("이야기를 마친 뒤: 쏠배감펭이 없으면 찾으러 가자고 하고, 있으면 자유롭게 둘러본다", () => {
  const free = guide(saves.end5);
  assert.equal(free.id, "find-13");
  assert.equal(free.later, true);
  assert.equal(free.boat, "panel");
  assert.equal(free.line, words.find("쏠배감펭"));
  assert.deepEqual(free.count, [13, 14]);
  assert.equal(free.fish, 13);
  const home = guide({ ...saves.end5, [J]: { ...saves.end5[J], counts: [...Array(13).fill(3), 1] } });
  assert.equal(home.id, "free");
  assert.deepEqual(home.count, [14, 14]);
  // In the bubble on the way home.
  const carried = guide(saves.end5, { has: [13], carried: 1 });
  assert.equal(carried.line, words.buoy);
  assert.deepEqual(carried.count, [14, 14]);
});

test("새 물고기 소식은 열세 종을 다 모은 기록에만, 쏠배감펭을 데려오기 전까지만 있다", () => {
  assert.equal(newArrival(initialRecord(old(thirteen))), 13);
  assert.equal(newArrival(initialRecord(old(thirteen.slice(1)))), null);
  assert.equal(newArrival(initialRecord(old([0]))), null);
  assert.equal(newArrival(initialRecord({ counts: [...Array(13).fill(1), 1] })), null);
  assert.equal(newArrival(initialRecord(null)), null);
  assert.match(arrivalLine, /쏠배감펭/);
  assert.ok(arrivalLine.length <= 30);
});

test("바다: 숲 너머가 열리는 조건과 한 번에 데려오는 수", () => {
  assert.equal(seaOpen(initialRecord(old([0]))), false);
  assert.equal(seaOpen(initialRecord(old(seven))), true);
  assert.equal(shoreDone(initialRecord(old(seven))), true);
  // One place for each species beyond the kelp, the lionfish included.
  assert.equal(tripSize(initialRecord(old(seven))), 7);
  assert.equal(tripSize(initialRecord(old([0]))), 7);
  // A visit to chapter two starts as it always did, without the lionfish.
  assert.deepEqual(beyondRecord().counts, [1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  // A chapter done again starts with every species home, so the news is not told there.
  assert.deepEqual(initialRecord(chapterRecord(species.length)).counts, Array(16).fill(1));
  assert.equal(newArrival(initialRecord(chapterRecord(species.length))), null);
});

test("수조: 옛 기록에는 쏠배감펭 카드가 빈 채로 있다", () => {
  const cards = tankCollection(old(thirteen));
  assert.equal(cards.length, 16);
  assert.equal(cards[13].name, "쏠배감펭");
  assert.equal(cards[13].count, 0);
  assert.equal(cards[13].visible, 0);
  assert.ok(cards.slice(0, 13).every(card => card.count === 3));
  const home = tankCollection({ counts: [...Array(13).fill(3), 2] });
  assert.equal(home[13].count, 2);
  assert.equal(home[13].visible, 1);
});
