// The order here is also the order of Previous and Next.
import { keys, chapters, stepOf, beyondRecord, stepDone, readRecords } from "./jeju-rules.mjs?v=kid79";
import { initialRecord } from "./reef-motion.mjs?v=kid79";
import { places, storedProgress, exhibition, forestNoteChecked } from "./reef-compare.mjs?v=kid79";
import { fieldMemos } from "./reef-field-memos.mjs?v=kid79";
import { reefSpecies, storyIds, collectionSlot, STINGRAY_ID, LIONFISH_ID, GREATER_AMBERJACK_ID, YELLOWTAIL_ID, HORSE_MACKEREL_ID } from "./reef-species.mjs?v=kid79";
import { normalizeRestore, phase } from "./reef-restore-state.mjs?v=kid79";
import { normalizeFar, stage } from "./far-gate.mjs?v=kid79";
import { normalizeCare, careKey } from "./care-rules.mjs?v=kid79";
import { homeRecord, notes } from "./homecoming-rules.mjs?v=kid79";
import { normalizeYear, seasonAddress, yearKey, yearSeasons } from "./reef-year.mjs?v=kid79";
import { dayOf, normalizeToday, todayKey, todayPhotoKey } from "./reef-today.mjs?v=kid79";
import { guideStore } from "./reef-guide.mjs?v=kid79";
import { JOBS as forestJobs, forestAfter } from "./forest-rules.mjs?v=kid79";
import { againRecord, orderOf, yaeyamaKey } from "./yaeyama-rules.mjs?v=kid79";
import { steps3, stepOver3 } from "./yaeyama3-rules.mjs?v=kid79";
import { steps4, stepOver4 } from "./yaeyama4-rules.mjs?v=kid79";
import { steps5, stepOver5 } from "./yaeyama5-rules.mjs?v=kid79";
import { AGAIN, OVER, crossed, dipped, drawAgain, orderOf2, sawLost } from "./yaeyama2-rules.mjs?v=kid79";
import { againRecord as palauAgain, chapters as palauChapters, palauKey, scenes as palauScenes, stepOver as palauStepOver } from "./palau-rules.mjs?v=kid79";
import { againRecord as ningalooAgain, told as ningalooTold, chapters as ningalooChapters, ningalooKey, scenes as ningalooScenes, stepOver as ningalooStepOver } from "./ningaloo-rules.mjs?v=kid79";
import { againRecord as marianaAgain, depthOver, marianaKey, upRecord, wholeRecord } from "./mariana-record.mjs?v=kid79";
import { pastEntry } from "./reef-past.mjs?v=kid79";
import { assignFlows } from "./check-flow.mjs?v=kid79";
import { forestSpecies } from "./reef-story.mjs?v=kid79";
import { addPhotoSteps } from "./check-photo-steps.mjs?v=kid79";
import { addSeaSteps, seedSeaStep } from "./check-sea-steps.mjs?v=kid79";
import { addLateSteps, seedLateStep } from "./check-late-steps.mjs?v=kid79";
import { animalsOf } from "./check-life.mjs?v=kid79";

export const edition = new URL(import.meta.url).searchParams.get("v") ?? "kid79";
// The newest edition with changes to look at; `changes` are those of the one before, kept with its name.
export const changedEdition = "kid65";
// Editions that play as this one does: what was marked in them still holds. An edition that changes the game is not named here, and starts clean.
export const playsAs = ({ kid65: ["kid64"], kid69: ["kid68"], kid70: ["kid69", "kid68"], kid71: ["kid70", "kid69", "kid68"], kid72: ["kid71", "kid70", "kid69", "kid68"], kid73: ["kid72", "kid71", "kid70", "kid69", "kid68"], kid74: ["kid73", "kid72", "kid71", "kid70", "kid69", "kid68"], kid75: ["kid74", "kid73", "kid72", "kid71", "kid70", "kid69", "kid68"], kid76: ["kid75", "kid74", "kid73", "kid72", "kid71", "kid70", "kid69", "kid68"], kid77: ["kid76", "kid75", "kid74", "kid73", "kid72", "kid71", "kid70", "kid69", "kid68"], kid78: ["kid77", "kid76", "kid75", "kid74", "kid73", "kid72", "kid71", "kid70", "kid69", "kid68"], kid79: ["kid78", "kid77", "kid76", "kid75", "kid74", "kid73", "kid72", "kid71", "kid70", "kid69", "kid68"] })[edition] ?? [];
const changes = [
  "첫 화면", "할아버지와 첫 이야기", "큰 물방울 이야기", "감태 박사님의 사진 부탁", "사진을 보여 드려요",
  "노트를 걸어요", "박사님과 하얀 바위 이야기", "해녀 삼촌과 만남", "깃발 꽂을 자리 찾기", "자리를 다 찾았어요",
  "해녀들이 성게를 거두는 그림", "할아버지와 어린 감태 이야기", "다시 가서 사진 찍기", "감태가 자랐어요",
  "해녀 삼촌의 약속", "이야기가 멀리 알려져요", "포구에 사람들이 모여요", "성게 거두기",
  "포구의 큰 배", "할아버지와 큰 배 이야기", "포구에 모인 사람들과 이야기", "큰 배를 고쳤어요",
  "바다거북을 찾으러 가요", "바다거북 사진 찍기", "할아버지와 돌고래 이야기", "박사님과 돌고래 이야기",
  "등지느러미 이야기", "돌고래 사진 찍기", "할아버지와 돌고래를 본 이야기", "노트 표지 이야기",
  "감태숲 사진 찍기", "바위틈 사진 찍기", "어린 물고기 사진 찍기", "산호 사진 찍기", "자바리 사진 찍기",
  "오늘의 바다 · 쏠배감펭", "오늘의 바다 · 자바리", "오늘의 바다 · 수수께끼", "봄 · 멜 몰기",
  "자바리 바다로 돌려보내기", "성대", "쏠배감펭",
];

// A new stage is one entry here, and one more for each of its chapters below. Its animals come from check-life.mjs.
export const stages = Object.freeze([{ id: "jeju", label: "제주" }, { id: "okinawa", label: "오키나와" }, { id: "palau", label: "팔라우" }, { id: "mariana", label: "마리아나 해구" }, { id: "ningaloo", label: "닝갈루" }]);
const chapterGroups = [
  ...chapters.map(({ n, name }) => ({ stage: "jeju", id: String(n), label: n + "장", title: n + "장 · " + name })),
  { stage: "jeju", id: "year", label: "사계절", title: "사계절" },
  { stage: "okinawa", id: "yaeyama", label: "1장", title: "1장 · 물 빠진 돌담" },
  { stage: "okinawa", id: "yaeyama2", label: "2장", title: "2장 · 하얘진 산호" },
  { stage: "okinawa", id: "yaeyama3", label: "3장", title: "3장 · 만타와 한밤의 돌담" },
  { stage: "okinawa", id: "yaeyama4", label: "4장", title: "4장 · 보름밤" },
  { stage: "okinawa", id: "kume", label: "구메섬", title: "보너스 · 구메섬의 겨울 바다" },
  ...palauChapters.map(({ chapter, name }) => ({ stage: "palau", id: "palau" + chapter, label: chapter + "장", title: chapter + "장 · " + name })),
  { stage: "mariana", id: "trench", label: "잠수", title: "잠수 · 가장 깊은 바다로" },
  ...ningalooChapters.map(({ chapter, name }) => ({ stage: "ningaloo", id: "ningaloo" + chapter, label: chapter + "장", title: chapter + "장 · " + name })),
];
// The animals of a stage stand at the end of its row.
export const lifeGroup = stage => stage + "-life";
export const groups = Object.freeze(stages.flatMap(({ id }) => [...chapterGroups.filter(it => it.stage === id), { stage: id, id: lifeGroup(id), label: "생물", title: "생물" }]));
export const groupOf = it => groups.find(({ id }) => id === it.group);
export const stageOf = it => groupOf(it).stage;
/** The place in words: "오키나와 2장". */
export const placeName = (it, part = "label") => {
  const group = groupOf(it);
  return stages.find(({ id }) => id === group.stage).label + " " + group[part];
};

const reef = "reef.html?deck=1", far = "far.html";
const defs = [];
function add(group, kind, name, address, options = {}) {
  defs.push({ group, kind, name, address, ...(changes.includes(name) && { changed: "kid54" }), ...options });
}
const talk = (group, name, scene, address, options) => add(group, "talk", name, address, { ...options, talk: scene });
const play = (group, name, address, options) => add(group, "play", name, address, options);
const scene = (group, name, address, options) => add(group, "scene", name, address, options);
const stepAddress = id => { const { page, query } = stepOf(id); return page + "?" + query; };
const over = (key, test, area = "localStorage") => records => test(JSON.parse(records[area].get(key) ?? "null"));
const mapStep = id => records => stepDone(id, readRecords(key => records.localStorage.get(key)));
const over4 = at => over(keys.chapter4, value => value?.phase > at);
const over5 = at => over(keys.chapter5, value => value?.stage > at);
const overNote = test => over(keys.notebook, test);
const notePhotos = [...places, ...fieldMemos].map(({ id }) => id);

// Encounters use their original keys both from the chapter and from a species card.
function encounter(group, id, title) {
  const fish = reefSpecies[id];
  const season = id === YELLOWTAIL_ID ? "winter" : id === HORSE_MACKEREL_ID ? "autumn" : null;
  const address = "reef.html?target=" + id + (season ? "&season=" + season : "");
  play(group, fish.name, address, { title: title ?? fish.name + " 수집하기",
    seed: season ? { year: true, day: season === "winter" ? 3 : 2, fish: id, heard: true } : { beyond: group !== "1", practiceFish: true, fish: id },
    enter: "#start", verify: { sea: true, target: id, ...(season && { season }) },
    ...(!season && { feedback: "#note" }),
    done: season ? over(yearKey, value => value?.sea?.[season]?.done)
      : records => records.caught === id,
  });
}

scene("1", "첫 화면", "reef.html", { title: "시작 화면에서 배에 오르기", verify: { image: "#entry-sea", file: "entry-sea.webp" }, done: records => !!records.embarked });
talk("1", "할아버지와 첫 이야기", "opening", "reef.html", { title: "제주 바닷가에서 진이가 품은 궁금증", seed: { openingRange: [0, 2] }, enter: "#embark", done: over(keys.journey, value => value?.tutorial?.opening) });
// Each topic begins with its own first line.
for (const [name, from, to] of [
  ["진이 고른 까만 바위", 2, 4], ["로봇 선원 부이와 인사", 4, 6], ["바다 생물 노트 받기", 6, 9],
  ["물방울로 숨 쉬는 법", 9, 11], ["물고기를 데려오는 이유와 출발", 11, 16],
]) add("1", "talk", name, "reef.html", { enter: "#embark", seed: { openingRange: [from, to] },
  done: over(keys.journey, value => value?.tutorial?.opening) });
play("1", "갑판에서 뛰어들어 첫 무전 듣기", reef, { seed: { shore: true }, enter: "#start", verify: { sea: true },
  waitForCall: true, done: records => !!records.heardDive });
scene("1", "앞바다에서 수집하기", reef, { title: "첫 수집 안내 보기", seed: { shore: true, approach: true }, enter: "#start", verify: { sea: true },
  feedback: "#note", done: over(keys.journey, value => value?.tutorial?.near || value?.tutorial?.joined) });
for (const id of forestSpecies) encounter("1", id);
play("1", "첫 물고기를 데리고 배로 돌아오기", reef, { seed: { shore: true, returnFish: true }, enter: "#start", verify: { sea: true },
  feedback: "#transfer-text", done: over(keys.journey, value => !!value?.tutorial?.bowl) });
play("1", "하얀 바위에서 할아버지 메모 읽기", reef, { seed: { shore: true, byRock: true }, enter: "#start", verify: { sea: true },
  feedback: "#white-memo", done: over(keys.journey, value => value?.rockMemoSeen) });
talk("1", "큰 물방울 이야기", "gift", reef, { seed: { gift: true }, done: over(keys.journey, value => value?.giftSeen) });

play("2", "감태숲 너머", reef, { title: "감태숲을 지나 할아버지 무전 듣기", seed: { beyond: true, byKelp: true }, enter: "#start", verify: { sea: true },
  waitForCall: true, done: over(keys.journey, value => value?.kelpRadioSeen) });
for (const id of storyIds) if (!forestSpecies.includes(id) && id !== YELLOWTAIL_ID) encounter("2", id);
encounter("2", GREATER_AMBERJACK_ID);
encounter("2", LIONFISH_ID);
play("2", "마지막 한 종을 수집하고 배로 돌아오기", reef, { title: "마지막 한 종과 함께 배로 돌아오기", seed: { beyond: true, lastFish: true }, enter: "#start", verify: { sea: true },
  done: mapStep("c2-beyond") });
talk("3", "감태 박사님의 사진 부탁", "request", reef, { title: "할아버지의 사진 부탁", seed: { note: 0 }, done: overNote(value => value?.asked) });
add("3", "talk", "바위 메모를 못 봤을 때의 사진 부탁", reef, { seed: { note: 0, noRock: true }, done: overNote(value => value?.asked) });
play("3", "하얀 바위 사진 찍기", reef, { seed: { note: 1 }, enter: "#start", verify: { sea: true }, done: overNote(value => !!value?.seen?.white) });
const forestPhoto = "감태숲 사진 찍기";
play("3", forestPhoto, reef, { seed: { note: 1, compared: ["white"] }, enter: "#start", verify: { sea: true }, done: overNote(value => !!value?.seen?.forest) });
play("3", forestPhoto + " · 옛 그림과 비교하기", reef, {
  title: "감태숲과 옛 그림 비교하기", seed: { note: 1, compared: ["white"], forestCheck: "compare" },
  verify: { selector: "#compare-prompt:not([hidden])" }, done: overNote(value => !!value?.seen?.forest),
});
play("3", forestPhoto + " · 노트 확인하기", reef, {
  title: "감태숲 사진을 노트에서 확인하기", seed: { note: 2, forestCheck: "note" },
  verify: { selector: '#compare-dialog[data-mode="note"][open]' }, done: ({ sessionStorage }) => sessionStorage.has(forestNoteChecked),
});
talk("3", "사진을 보여 드려요", "debrief", reef, { seed: { note: 2 }, done: overNote(value => value?.reported) });
for (const [index, [id, name]] of [["holes", "바위틈"], ["young", "어린 물고기"], ["coral", "산호"], ["grouper", "자바리"]].entries()) {
  const { id: memo } = fieldMemos[index], memoKey = keys.notebook + "-memo-" + (index + 1);
  play("3", name + " 사진 찍기", stepAddress("c3-" + id), {
    seed: { memo: index + 1 }, verify: { sea: true, memo },
    done: over(memoKey, value => value?.seen?.[memo], "sessionStorage"),
  });
  if (id === "holes") play("3", "바위틈 사진 찍기 · 마지막 바위틈 찍기", stepAddress("c3-holes"), {
    title: "마지막 바위틈 찍기", seed: { memo: 1, lastCrevice: true },
    verify: { sea: true, memo }, done: over(memoKey, value => value?.seen?.[memo], "sessionStorage"),
  });
}
talk("3", "노트를 걸어요", "finale", reef, { seed: { note: 3 }, done: overNote(value => value?.ending >= 1) });
for (const [index, name] of ["수족관에 기록을 걸어요", "손님들이 기록을 보러 와요"].entries()) {
  scene("3", name, reef, { seed: { note: 3, ending: index + 1 },
    verify: { selector: "#compare-exhibit-line", text: exhibition[index] },
    done: overNote(value => value?.ending > index + 1) });
}
talk("3", "박사님과 하얀 바위 이야기", "morgan", reef, { seed: { note: 3, ending: 3 }, done: overNote(value => value?.ending === 4) });

addPhotoSteps({ defs, play });

const part4 = [
  ["talk", "감태 박사님의 부탁", "restoreMorgan", phase.morgan],
  ["talk", "해녀 삼촌과 만남", "haenyeo", phase.haenyeo],
  ["play", "깃발 꽂을 자리 찾기", null, phase.find, { sea: true }],
  ["talk", "자리를 다 찾았어요", "found", phase.found],
  ["scene", "해녀들이 성게를 거두는 그림", null, phase.work, { image: ".restore-picture img", file: "haenyeo-work.webp" }],
  ["talk", "할아버지와 어린 감태 이야기", "restoreGrandpa", phase.grandpa],
  ["play", "어린 감태 기르기", null, phase.grow, { selector: ".restore-scene[open]" }],
  ["play", "감태 심기", null, phase.plant, { sea: true }],
  ["scene", "시간이 흘러요", null, phase.interlude, { selector: ".restore-interlude[open] .restore-passage" }],
  ["play", "다시 가서 사진 찍기", null, phase.revisit, { sea: true }],
  ["talk", "감태가 자랐어요", "report", phase.report],
  ["talk", "해녀 삼촌의 약속", "promise", phase.promise],
  ["scene", "이야기가 멀리 알려져요", null, phase.news, { image: ".restore-picture img", file: "harbor-repair.webp" }],
  ["scene", "포구에 사람들이 모여요", null, phase.harbor, { image: ".restore-picture img", file: "harbor-repair.webp" }],
];
for (const [kind, name, speech, at, verify] of part4) {
  add("4", kind, name, reef, { seed: { restore: at }, talk: speech, verify, enter: verify?.sea ? "#start" : undefined, done: over4(at) });
}
play("4", "성게 거두기", stepAddress("c4-urchin"), { verify: { selector: "#water" },
  done: over(keys.urchin, value => value?.rounds > 0, "sessionStorage") });
const forestCare = "감태숲 돌보기", forestAddress = stepAddress("c4-forest");
play("4", forestCare, forestAddress, { verify: { selector: "#water" },
  done: over(keys.forest, value => value?.jobs >= forestJobs, "sessionStorage") });
for (const [title, visits] of [["첫 물고기가 돌아온 숲", 1], ["무성해진 숲", 12]]) play("4", forestCare + " · " + title, forestAddress, {
  title, seed: { forestVisits: visits }, verify: { selector: "#water" },
  done: over(keys.forest, value => value?.jobs >= (visits + 1) * forestJobs, "sessionStorage"),
});
for (const [subject, name] of [["lionfish", "쏠배감펭"], ["grouper", "자바리"], ["riddle-0", "수수께끼"]]) {
  play("4", "오늘의 바다 · " + name, reef, { seed: { today: subject }, enter: "#start", verify: { sea: true, today: subject },
    done: over(todayKey, value => value?.count > 0) });
}

const farScene = (name, at, verify, extra) =>
  scene("5", name, far, { seed: { far: at }, verify, done: over5(at), ...extra });
const farPlay = (name, at, swim) =>
  play("5", name, far, { seed: { far: at }, verify: { swim }, done: over5(at) });
const farTalk = (name, speech, at, extra) =>
  talk("5", name, speech, far, { seed: { far: at }, done: over5(at), ...extra });
farScene("포구의 큰 배", stage.harbor, { image: "#far-art img", file: "harbor-repair.webp" });
farTalk("할아버지와 큰 배 이야기", "harborGrandpa", stage.harbor, { endOnTalk: true });
farTalk("포구에 모인 사람들과 이야기", "harborCrew", stage.harbor, { afterTalk: "harborGrandpa" });
farPlay("큰 배 고치기", stage.ship, "ship");
farTalk("큰 배를 고쳤어요", "repair", stage.repair);
farScene("배가 먼 바다로 나가요", stage.departure, { selector: "#far-water" });
farTalk("바다거북을 찾으러 가요", "turtle", stage.turtleTalk);
farPlay("바다거북 사진 찍기", stage.turtle, "turtle");
farTalk("할아버지와 돌고래 이야기", "dolphinGrandpa", stage.dolphinTalk, { endOnTalk: true });
farTalk("박사님과 돌고래 이야기", "dolphinMorgan", stage.dolphinTalk, { afterTalk: "dolphinGrandpa" });
farPlay("돌고래 사진 찍기", stage.dolphin, "deck");
farTalk("등지느러미 이야기", "finRadio", stage.dolphin, {
  seed: { far: stage.dolphin, fins: true }, done: over(keys.chapter5, value => value?.finRadio),
});
farScene("부이와 돌고래", stage.buoy, { selector: "#far-water" });
farTalk("할아버지와 돌고래를 본 이야기", "farGrandpa", stage.grandpa);
farScene("디지털 수조 전시", stage.exhibit, { selector: "#far-gallery canvas" });
talk("5", "노트 표지 이야기", "cover", reef, { seed: { year: true }, replay: true, endOnTalk: true });
farScene("바다 생물 노트 표지", stage.cover, { image: "#far-art img", file: "note-cover.webp" }, { farPicture: true });
farScene("세계 지도", stage.map, { image: "#far-art img", file: "world-map.webp" }, { farPicture: true });
scene("5", "수조", "tank.html", { seed: { year: true }, verify: { selector: "#catalog" } });
scene("5", "노트", reef, { seed: { year: true, albums: true }, enter: "#deck-note", untilClosed: "#guide-note", verify: { selector: "#guide-note[open] .guide-pages img" } });
scene("5", "모두 열린 제주도 지도", "jeju.html?check=1", { verify: { selector: "#jeju" } });

for (const season of yearSeasons) {
  if (season.day > 1) {
    add("year", "talk", ({ autumn: "가을 · 전갱이 떼", winter: "겨울 · 방어 기다리기", spring: "봄 · 멜 몰기" })[season.id],
      seasonAddress(season.id), { title: season.name + " 무전 듣기", seed: { year: true, day: season.day }, verify: { season: season.id, talk: season.line },
        done: over(yearKey, value => value?.heard?.[season.id]) });
  }
  if (season.id === "autumn") encounter("year", HORSE_MACKEREL_ID, "전갱이 떼와 나란히 헤엄치기");
  if (season.id === "winter") encounter("year", YELLOWTAIL_ID, "길목에서 방어 기다리기");
  if (season.id === "spring") play("year", "멜 떼를 원담에 몰아넣기", seasonAddress(season.id), {
    seed: { year: true, day: season.day, heard: true }, enter: "#start", verify: { season: season.id }, done: over(yearKey, value => value?.sea?.spring?.done),
  });
  if (season.day) {
    const { day } = season;
    play("year", "돌보기 " + day + "일", "care.html?day=" + day, {
      seed: { year: true, day, shoreDone: true }, verify: { day },
      done: over(careKey, value => value?.cared[day - 1]),
    });
  }
}
const homecoming = "다시 여름 · 사진을 놓아요";
play("year", homecoming, seasonAddress("homecoming"), {
  seed: { year: true, day: 5 }, verify: { selector: "#home-note" }, done: over(careKey, value => ["sea", "release", "cover"].includes(value?.homecoming?.part)),
});
play("year", "자바리를 데리고 잠수해요", seasonAddress("homecoming"), {
  seed: { year: true, day: 5, home: "sea" }, verify: { selector: "#home-water" },
  done: over(careKey, value => ["release", "cover"].includes(value?.homecoming?.part)),
});
play("year", "자바리 바다로 돌려보내기", seasonAddress("homecoming"), {
  seed: { year: true, day: 5, home: "release" }, verify: { selector: "#home-water" }, done: over(careKey, value => value?.released),
});
scene("year", "다시 여름 · 마지막 사진", seasonAddress("homecoming"), {
  seed: { year: true, day: 5, home: "cover" }, verify: { selector: "#home-ending" },
  done: over(careKey, value => value?.homecoming?.finished),
});

// The first chapter of Yaeyama. Each scene opens in a record that stands at its step.
addLateSteps({ defs, over, keys });

for (const [kind, step, name] of [
  ["scene", "arrive", "야에야마 첫 풍경"], ["play", "pool", "웅덩이의 손님"], ["play", "coral", "산호 색 첫 그림"], ["play", "getto", "월도 심기"],
  ["play", "clam", "어린 대왕조개"], ["play", "blue", "닮은 파란 물고기 둘"], ["play", "turtle", "푸른바다거북 사진 찍기"],
  ["play", "tide", "물이 돌아오는 저녁"], ["scene", "end", "뜨거워진 한여름"],
]) add("yaeyama", kind, name, "yaeyama.html", {
  changed: "kid60",
  seed: { yaeyama: step }, verify: { selector: "#yaeyama canvas" }, done: over(yaeyamaKey, value => orderOf(value?.step) > orderOf(step)),
});

// Saved parts of the longer chapter-two scenes start after the earlier actions.
const laterYaeyama = {
  over: [["산호를 살피기", OVER.corals, record => crossed(dipped(record, 31))]],
  again: [["산호 새로 그리기", AGAIN.draw, sawLost], ["두 그림 맞춰 보기", AGAIN.sheet, record => drawAgain(sawLost(record))]],
};
// The second chapter, in the same record: one item for each scene that can be played.
for (const [kind, step, name] of [
  ["play", "over", "물에 잠긴 돌담"], ["play", "net", "어린 조개의 그물 걷기"], ["play", "thicket", "산호 덤불의 물고기"], ["play", "anemone", "말미잘 속 흰동가리"],
  ["play", "white", "하얀 산호"], ["play", "storm", "태풍"], ["play", "wall", "무너진 돌담 쌓기"], ["play", "again", "산호 다시 적기"],
]) {
  add("yaeyama2", kind, name, "yaeyama.html", {
    changed: "kid60", seed: { yaeyama: step }, verify: { selector: "#yaeyama canvas" },
    done: over(yaeyamaKey, value => orderOf2(value?.two?.step) > orderOf2(step)),
  });
  for (const [title, part, yaeyamaAfter] of laterYaeyama[step] ?? []) play("yaeyama2", name + " · " + title, "yaeyama.html", {
    title, seed: { yaeyama: step, yaeyamaAfter }, verify: { selector: "#yaeyama canvas" },
    done: over(yaeyamaKey, value => orderOf2(value?.two?.step) > orderOf2(step) || value?.two?.step === step && value.two.part > part),
  });
}

for (const [group, steps, done] of [["yaeyama3", steps3, stepOver3], ["yaeyama4", steps4, stepOver4], ["kume", steps5, stepOver5]]) {
  for (const { id, short } of steps) add(group, "play", short, group === "kume" ? "yaeyama.html?sea=kume" : "yaeyama.html", {
    changed: "kid60",
    seed: { yaeyama: id }, verify: { selector: "#yaeyama canvas" }, done: over(yaeyamaKey, value => !!value && done(value, id)),
  });
}
// The day in Palau: every scene from its curtain, in a record of the day up to there. The lake has a page of its own.
for (const { id, chapter, short, page } of palauScenes) add("palau" + chapter, "play", short, page ? "palau-lake.html" : "palau.html", {
  changed: "kid62",
  seed: { palau: id }, verify: { selector: "#yaeyama canvas" }, done: over(palauKey, value => !!value && palauStepOver(value, id)),
});
scene("palau5", "수족관 · 빛의 방", "palau-light.html", { changed: "kid62", seed: { palau: "done" }, verify: { selector: "#light" } });

// The complete dive and direct checks at its depths share a place in the list.
for (const [name, at, from] of [["물 위에서 바닥까지", "top"], ["빛이 사라지는 곳", "blue"], ["어스름의 빛 무늬", "dusk"], ["한밤의 작은 빛", "night"], ["눈처럼 내리는 가루", "quiet"], ["해구의 비탈", "slope"], ["꼼치를 만나는 곳", "slope", "meet"], ["물고기가 없는 깊이", "below"], ["가장 깊은 바닥", "floor"], ["비닐봉지 담기", "floor", "bag"]])
  play("trench", "마리아나 해구 · " + name, "mariana.html" + (from ? "?from=" + from : ""), {
    title: at === "top" ? "잠수정으로 출발하기" : name === "물고기가 없는 깊이" ? "물고기가 안 보이는 깊이" : name, changed: "kid63", seed: { mariana: at },
    verify: { selector: "#mariana canvas" }, done: over(marianaKey, value => {
      if (from === "bag") return !!value?.bag;
      if (from === "meet") return !!value?.cards?.snailfish?.body;
      return !!value && depthOver(value, at);
    }),
  });
for (const [name, at, address, selector] of [["다시 물 위로", "up", "mariana.html", "#mariana canvas"], ["노트의 세로 그림", "done", "mariana.html?note", "#mariana canvas"], ["수족관의 어두운 창", "done", "mariana-window.html", "#film"]])
  scene("trench", "마리아나 해구 · " + name, address, {
    title: name, changed: "kid63", seed: { mariana: at }, verify: { selector },
    ...(address.includes("?note") && { untilClosed: "#guide-note" }),
    ...(at === "up" && { done: over(marianaKey, value => value?.told) }),
  });

// The season at Ningaloo: every scene from its curtain, in a record of the season up to there.
for (const { id, chapter, short } of ningalooScenes) add("ningaloo" + chapter, "play", short, "ningaloo.html", {
  changed: "kid64", seed: { ningaloo: id }, verify: { selector: "#ningaloo canvas" }, done: over(ningalooKey, value => !!value && ningalooStepOver(value, id)),
});
for (const [name, address, selector] of [["닝갈루 노트와 다시 하기", "ningaloo.html?note=scenes", "#ningaloo canvas"], ["수족관 · 고래상어의 영상", "ningaloo-film.html", "#film"]])
  scene("ningaloo5", name, address, { changed: "kid64", seed: { ningaloo: "done" }, verify: { selector }, ...(address.includes("?note") && { untilClosed: "#guide-note" }) });

addSeaSteps({ defs, over });

// Every animal of a stage. `name` is its key, as one animal may live in two seas; `title` is what is read. It opens no scene of its own:
// `life` says which animal the page of the animals is to show, and `meet` which item here is the scene where it is met.
for (const { id: stage } of stages) for (const { id, name, noted, meet } of animalsOf(stage))
  add(lifeGroup(stage), "life", stages.find(it => it.id === stage).label + " 생물 · " + name, "check-life.html", { changed: "kid65", title: name, life: id, noted, meet });
assignFlows(defs);
const sizes = new Map();
for (const it of defs) {
  it.order = (sizes.get(it.group) ?? 0) + 1;
  sizes.set(it.group, it.order);
}
export const items = Object.freeze(defs);
export const byName = name => items.find(item => item.name === name);
export { pastEntry };

const pictures = {
  forest: "compare-forest-past.png", white: "compare-white-past.png", abalone: "home-note-abalone.webp",
  young: "home-note-young.webp", coral: "compare-forest-past.png", grouper: "home-note-grouper.webp",
  before: "home-note-white.webp", after: "compare-forest-past.png", fish: "home-note-young.webp",
  ship: "harbor-repair.webp", turtle: "world-map.webp", dolphin: "world-map.webp",
  lionfish: "home-note-grouper.webp", "riddle-0": "home-note-young.webp",
};
export const photoFiles = Object.freeze([...new Set(Object.values(pictures))]);

export function makeRecords(item, photos = {}) {
  const options = item.seed ?? {};
  const { shore, gift, beyond, note, memo, ending, restore, far: farAt, fins, year, day = 1, heard, home, today, albums, fish, yaeyama, palau, mariana, ningaloo } = options;
  const localStorage = new Map(), sessionStorage = new Map();
  const put = (key, value, store = localStorage) => store.set(key, JSON.stringify(value));
  const jpeg = id => photos[pictures[id]];
  const putPhotos = (key, ids) => {
    for (const id of ids) if (jpeg(id)) localStorage.set(key + "-" + id, jpeg(id));
  };
  const start = beyondRecord();
  const later = note !== undefined || restore !== undefined || farAt !== undefined || year || today;
  const counts = reefSpecies.map((_, i) => Number(storyIds.includes(i) || today && i < 15));
  if (fish !== undefined) {
    counts[fish] = 0;
    if (collectionSlot(fish) !== fish) counts[collectionSlot(fish)] = 0;
  }
  const base = later ? { ...start, counts } : beyond || gift ? { ...start } : {};
  if (beyond && fish !== undefined) base.counts[fish] = 0;
  if (options.practiceFish && !beyond) {
    base.tutorial = { opening: true, near: true, joined: true, bowl: true };
    base.runs = 1;
  }
  if (options.lastFish) {
    base.counts = counts;
    base.counts[STINGRAY_ID] = 0;
  }
  if (options.noRock) base.rockMemoSeen = false;
  if (shore) base.tutorial = { opening: true };
  if (options.returnFish) base.tutorial = { opening: true, near: true };
  if (options.practiceFish || options.approach || options.returnFish) base.rockMemoSeen = true;
  if ((options.practiceFish && beyond) || options.lastFish) base.kelpRadioSeen = true;
  if (gift) base.giftSeen = false;
  if (fish !== undefined) {
    base.target = fish;
    const guide = guideStore(() => ({
      getItem: key => localStorage.get(key) ?? null,
      setItem: (key, value) => localStorage.set(key, value),
    }));
    guide.save({ pick: fish });
  }
  if (Object.keys(base).length) put(keys.journey, initialRecord(base));

  function seedNote(level, end, area = localStorage, key = keys.notebook, ids = notePhotos) {
    const value = {
      asked: level > 0, reported: level >= 3, ending: end,
      seen: Object.fromEntries(ids.map(id => [id, jpeg(id) || true])),
    };
    const rules = storedProgress(() => ({
      getItem: name => name === key ? JSON.stringify(value) : null,
    }), key);
    put(key, rules.read(), area);
  }
  if (later) seedNote(note ?? 3, ending ?? (note === undefined ? 4 : 0), localStorage, keys.notebook,
    note === 0 || note === 1 ? options.compared ?? [] : note === 2 ? places.map(({ id }) => id) : notePhotos);
  if (memo) seedNote(3, 0, sessionStorage, keys.notebook + "-memo-" + memo, notePhotos.slice(0, places.length + memo - 1));

  if (restore !== undefined || farAt !== undefined || year || today) {
    const at = restore ?? phase.done;
    const value = [phase.found, phase.work, phase.grandpa].includes(at)
      ? normalizeRestore({ ...normalizeRestore(null, phase.grow), phase: at })
      : at === phase.interlude ? normalizeRestore({ ...normalizeRestore(null, phase.revisit), phase: at })
      : normalizeRestore(null, at);
    put(keys.chapter4, value);
    if (at >= phase.found) putPhotos(keys.chapter4, ["before"]);
    if (at >= phase.interlude) putPhotos(keys.chapter4, ["after"]);
    if (at >= phase.report) putPhotos(keys.chapter4, ["fish"]);
  }
  if (farAt !== undefined || year) {
    const at = farAt ?? stage.done;
    const value = fins ? normalizeFar({ ...normalizeFar(null, stage.buoy), stage: at, leap: false }) : normalizeFar(null, at);
    put(keys.chapter5, value);
    if (at >= stage.repair) putPhotos(keys.chapter5, ["ship"]);
    if (at >= stage.dolphinTalk) putPhotos(keys.chapter5, ["turtle"]);
    if (at >= stage.buoy) putPhotos(keys.chapter5, ["dolphin"]);
  }
  if (year) {
    const sea = Object.fromEntries(yearSeasons.filter(season => season.day < day || options.shoreDone && season.day === day)
      .map(({ id }) => [id, { done: true, photo: jpeg("young") }]));
    const known = Object.fromEntries(yearSeasons.filter(season => season.day < day || heard && season.day === day)
      .map(({ id }) => [id, true]));
    put(yearKey, normalizeYear({ sea, heard: { summer: true, ...known } }));
    put(careKey, normalizeCare({
      cared: Array.from({ length: day - 1 }, () => true), released: home === "cover",
      homecoming: homeRecord({ part: home, matched: home ? notes.map(n => n.id) : [], photo: jpeg("grouper") }),
    }));
  }
  if (today || albums) {
    const date = dayOf(), subjects = today ? [today] : ["lionfish", "grouper", "riddle-0"];
    put(todayKey, normalizeToday({ day: date, open: today ? { subject: today, heard: true } : null,
      pages: subjects.map(subject => ({ subject, day: date })) }));
    for (const subject of subjects) if (jpeg(subject)) localStorage.set(todayPhotoKey(subject), jpeg(subject));
  }
  if (options.forestVisits) put(keys.forest, forestAfter(options.forestVisits), sessionStorage);
  if (yaeyama) {
    const record = againRecord(yaeyama);
    put(yaeyamaKey, options.yaeyamaAfter ? options.yaeyamaAfter(record) : record);
  }
  if (palau) put(palauKey, palauAgain(palau));
  // Whoever dives has had the day in Palau.
  if (mariana) {
    put(palauKey, palauAgain("done"));
    if (mariana !== "top") put(marianaKey, mariana === "up" ? upRecord() : mariana === "done" ? wholeRecord() : marianaAgain(mariana));
  }
  // And whoever is at Ningaloo.
  if (ningaloo) {
    put(palauKey, palauAgain("done"));
    put(ningalooKey, ningalooTold(ningalooAgain(ningaloo)));
  }
  seedSeaStep(options, localStorage);
  seedLateStep(options, localStorage);
  return { localStorage, sessionStorage,
    ...(options.practiceFish && { diveAt: { fish } }),
    ...(options.approach && { diveAt: { fish: 0, approach: true } }),
    ...(options.returnFish && { diveAt: { returning: 0 } }),
    ...(options.lastFish && { diveAt: { returning: STINGRAY_ID } }),
    ...(options.byRock && { diveAt: { rock: true } }),
    ...(options.byKelp && { diveAt: { kelp: true } }),
    ...(options.openingRange && { openingRange: options.openingRange }),
    ...(options.photoCheck && { photoCheck: { ...options.photoCheck, image: jpeg(options.photoCheck.id) } }),
    ...(options.secondCrevice && { secondCrevice: true }),
    ...(options.forestCheck && { forestCheck: options.forestCheck }), ...(options.lastCrevice && { lastCrevice: true }) };
}
