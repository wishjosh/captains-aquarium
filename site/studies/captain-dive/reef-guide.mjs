// One rule for "what to do now", from the first deck to the last revisit.
// Every screen shows the value this module returns and writes no sentence of its own.
import { reefSpecies as species, homeOf, FOREST_EDGE, storyIds, laterIds, storyCollected, collectionProgress } from "./reef-species.mjs?v=kid69";
import { SEASON } from "./reef-season.mjs?v=kid69";
import { forestSpecies, GOAL, seaOpen } from "./reef-story.mjs?v=kid69";
import { phase } from "./reef-restore-state.mjs?v=kid69";
import { stage as farStage, finCount, shipDone, turtleDone } from "./far-gate.mjs?v=kid69";
import { journeyGeneration, journeyKey } from "./reef-settings.mjs?v=kid69";

export const guideKey = journeyKey + "-guide";
// Buoy returns that come before the shortcut back to the boat is offered.
export const RETURNS = 3;
export const STUCK = { point: 60, tell: 120 };
// The same ids as reef-compare.mjs and reef-field-memos.mjs; a test keeps them in step.
export const CREVICES = 3;
export const placeIds = ["white", "forest"];
export const memoIds = ["abalone", "young", "coral", "grouper"];

export const names = { grandpa: "할아버지", haenyeo: "해녀 삼촌", morgan: "감태 박사님", harbor: "포구 삼촌" };
export const faces = { grandpa: "talk-grandpa.webp", haenyeo: "talk-haenyeo.webp", morgan: "talk-morgan.webp", harbor: "talk-harbor.webp" };
export const words = {
  find: name => name + " 찾기",
  listen: who => names[who] + " 이야기 듣기",
  all: "다 모았어요!", buoy: "부표로 가요", full: "가득 찼어요! 부표로",
  places: "같은 곳 찾기", crevices: "바위틈 살피기", young: "어린 물고기 찾기", coral: "새로운 것 찾기",
  grouper: "자바리 사진 찍기", seen: "다 봤어요! 배로",
  sites: "심을 자리 찾기", nursery: "감태 기르러 배로", grow: "어린 감태 기르기", plant: "감태 심기",
  planted: "다 심었어요! 배로", revisit: "심은 감태 보러 가기", far: "더 먼 바다로 가요",
  ship: "배 밑 손보기", turtle: ["거북 머리 찍기", "거북 앞발 찍기", "거북 등딱지 찍기"], dolphin: "돌고래 찾기", fins: "등지느러미 찍기", leap: "뛰어오를 때 찍기",
  home: "제주 바다로 돌아가요", free: "자유롭게 둘러보기",
  why: "왜", left: "남은 것", next: "끝나면", chart: "해도 보기", go: "계속하기", tank: "수조", note: "노트",
  boat: "배로 돌아가기", todo: "할 일", animals: "바다 생물", past: "지난 이야기", replay: "다시 보기",
  hunt: name => name + " 찾으러 가기",
  // Spoken only where the captain is still in the water.
  afloat: { gift: "꼬마 선장, 내 말 들리니?", debrief: "꼬마 선장, 바다는 어떻더냐?" },
};
const reasons = {
  shore: ["할아버지 노트의 빈 그림을 채워요.", "일곱 종을 다 모으면 할아버지가 부르세요."],
  beyond: ["숲 너머 물고기도 노트에 채워요.", "열세 종을 다 모으면 할아버지가 부탁을 해요."],
  compare: ["할아버지 메모가 지금 바다와 맞는지 봐요.", "두 곳을 보면 할아버지께 알려요."],
  memo: [null, "사진 다섯 장을 모으면 수족관에 걸어요."],
  sites: ["어린 감태를 심을 단단한 바위를 찾아요.", "다섯 자리를 찾으면 해녀 삼촌이 성게를 거둬요."],
  grow: ["어린 감태를 바다로 갈 만큼 키워요.", "다 자라면 하얀 바위에 심으러 가요."],
  plant: ["찾아 둔 자리에 어린 감태를 심어요.", "다 심고 시간이 흐르면 다시 보러 와요."],
  revisit: ["심은 감태가 잘 자랐는지 봐요.", "사진을 찍으면 감태 박사님께 알려요."],
  ship: ["큰 배가 다시 나가도록 배 밑을 손봐요.", "다 고치면 부이가 추진기를 돌려요."],
  far: ["큰 배를 타고 더 먼 바다로 나가요.", "큰 생물들을 사진과 영상에 담아 와요."],
  photo: ["큰 생물은 데려오지 않고 사진에 담아요.", "세 장을 찍으면 돌고래를 찾으러 가요."],
  film: ["큰 생물은 데려오지 않고 사진과 영상에 담아요.", "다 담으면 할아버지께 보여 드려요."],
  after: ["제주 바다 이야기를 마쳤어요.", "거북과 돌고래를 다시 만날 수 있어요."],
  later: ["산호 벽에 새 물고기가 왔어요.", "수집하면 노트의 빈 그림을 채워요."],
};
// Grandpa's own memo is the reason for each field note.
export const memoReasons = [
  "바위틈마다 전복과 소라가 붙어 있다.", "감태 사이에 어린 물고기가 바글바글하다.",
  "메모에 없는 것도 찾아봐요.", "깊은 바위굴에 자바리가 숨어 산다.",
];

const whole = value => Number.isInteger(value) && value >= 0;
export function normalizeGuide(value) {
  const pick = value?.pick;
  return {
    returns: whole(value?.returns) ? Math.min(value.returns, RETURNS) : 0,
    pick: whole(pick) && pick < species.length ? pick : null,
  };
}
// Kept beside the journey record: its own reader drops fields it does not know.
export function guideStore(storage) {
  let generation;
  const belongs = store => {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  };
  let memory = normalizeGuide(null);
  return {
    read() {
      try {
        const store = storage();
        if (belongs(store)) memory = normalizeGuide(JSON.parse(store.getItem(guideKey)));
      } catch { /* Keep this page's value. */ }
      return { ...memory };
    },
    save(value) {
      memory = normalizeGuide(value);
      try {
        const store = storage();
        if (belongs(store)) store.setItem(guideKey, JSON.stringify(memory));
      } catch { /* The choice still lasts for this page. */ }
      return { ...memory };
    },
  };
}

const count = list => Array.isArray(list) ? list.filter(Boolean).length : 0;
export const reachable = (record, id) => forestSpecies.includes(id) || seaOpen(record);
const item = (id, line, more = {}) => ({
  id, line, count: null, icon: "spot", target: null, why: null, next: null, left: null,
  talk: null, speaker: null, boat: null, flash: null, cancel: false, memo: null, ...more,
});
const reason = ([why, next]) => ({ why, next });
const hear = (talk, speaker, more) => item("talk-" + talk, words.listen(speaker), { icon: "talk", talk, speaker, ...more });
const fishTarget = id => ({ kind: species[id].clue ? "area" : "fish", id });

function chapters(s) {
  const note = s.note;
  if (!note || !s.chapters) return null;
  if (!note.asked) return hear("request", "grandpa");
  const seen = id => !!note.seen?.[id];
  if (!note.reported) {
    const places = placeIds.filter(seen).length;
    if (places === placeIds.length) return hear("debrief", "grandpa");
    return item("places", words.places, { count: [places, placeIds.length],
      target: { kind: "places", left: placeIds.filter(id => !seen(id)) }, ...reason(reasons.compare) });
  }
  const memo = memoIds.findIndex(id => !seen(id));
  const photos = 1 + (memo < 0 ? memoIds.length : memo);
  if (memo >= 0) {
    const line = [words.crevices, words.young, words.coral, words.grouper][memo];
    return item("memo-" + memoIds[memo], line, {
      count: memo === 0 ? [Math.min(CREVICES, s.crevices || 0), CREVICES] : [photos, 5],
      target: { kind: "memo", index: memo }, why: memoReasons[memo], next: reasons.memo[1],
    });
  }
  if (note.ending !== 4) return item("seen", words.seen, { icon: "check", count: [5, 5], boat: "now",
    target: { kind: "boat" }, next: reasons.memo[1] });
  return restoration(s);
}

function restoration(s) {
  const r = s.restore;
  if (!r) return null;
  const found = count(r.found), planted = count(r.planted), all = 5;
  const boat = (id, line, more) => item(id, line, { icon: "boat", boat: "now", target: { kind: "boat" }, ...more });
  if (r.phase === phase.morgan) return hear("morgan", "morgan");
  if (r.phase === phase.haenyeo) return hear("haenyeo", "haenyeo");
  if (r.phase === phase.find && found < all) return item("sites", words.sites, { count: [found, all],
    target: { kind: "sites", of: "find" }, ...reason(reasons.sites) });
  if (r.phase === phase.find || r.phase === phase.found) return hear("found", "haenyeo");
  if (r.phase === phase.work || r.phase === phase.grandpa) return boat("nursery", words.nursery, reason(reasons.grow));
  if (r.phase === phase.grow) return item("grow", words.grow, reason(reasons.grow));
  if (r.phase === phase.plant && planted < all) return item("plant", words.plant, { count: [planted, all],
    target: { kind: "sites", of: "plant" }, ...reason(reasons.plant) });
  if (r.phase === phase.plant || r.phase === phase.interlude) return boat("planted", words.planted,
    { icon: "check", count: [all, all], next: reasons.plant[1] });
  if (r.phase === phase.revisit && !r.photo) return item("revisit", words.revisit, {
    target: { kind: "sites", of: "revisit" }, ...reason(reasons.revisit) });
  if (r.phase === phase.revisit || r.phase === phase.report) return hear("report", "morgan");
  if (r.phase === phase.promise) return hear("promise", "haenyeo");
  if (r.phase < phase.done || !s.farDone) return boat("far", words.far, reason(reasons.far));
  return null;
}

// `s` holds plain values only: the journey record, the chapter notes and what
// this dive carries. A damaged or missing part still yields a task.
// `s.away` lists the species not in the sea this season: none of them is asked for, and the record is not touched.
export function guideFor(s = {}) {
  const raw = s.record && typeof s.record === "object" ? s.record : {};
  const record = { ...raw, counts: Array.isArray(raw.counts) ? raw.counts : [] };
  const away = Array.isArray(s.away) ? s.away : SEASON.fish.away;
  const pickedUp = Array.isArray(s.has) ? s.has : [];
  const here = id => !away.includes(id);
  const carried = Math.max(0, s.carried || 0);
  const open = seaOpen(record);
  const everything = storyCollected(record.counts);
  const shortcut = carried > 0 && (open || (s.returns || 0) >= RETURNS);
  const withBoat = guide => guide.boat || !shortcut ? guide : { ...guide, boat: guide.target?.kind === "buoy" ? "now" : "panel" };
  const buoy = { kind: "buoy" };

  let story;
  if (record.awaitingBoard || (open && !record.giftSeen)) story = hear("gift", "grandpa");
  else if (everything) story = chapters(s);
  if (story?.talk) return story;
  const goal = open ? storyIds : forestSpecies;
  const { slots, count: n, total } = collectionProgress(record.counts, { ids: goal, carried: pickedUp, away });
  const text = open ? reasons.beyond : reasons.shore;
  const missing = slots.filter(slot => !slot.got);
  // The last one is in the bubble: nothing is left to find, only to bring home.
  if (!everything && !missing.length && carried) return withBoat(item(open ? "all-13" : "all-7", words.buoy, {
    icon: "buoy", count: [n, total], target: buoy, flash: words.all, next: text[1] }));
  if (s.full) return withBoat(item("full", words.full, { icon: "buoy", target: buoy }));
  // The fish the scene is about follows in its bubble: it is put down first, and is then met at home.
  if (s.holds) return withBoat(item("down", words.buoy, { icon: "buoy", target: buoy }));
  if (s.homing) return withBoat(item("homing", words.buoy, { icon: "buoy", target: buoy, cancel: true }));
  if (s.pick != null && species[s.pick] && reachable(record, s.pick) && here(s.pick)) {
    return withBoat(item("pick-" + s.pick, words.find(species[s.pick].name), {
      icon: "fish", fish: s.pick, target: fishTarget(s.pick), cancel: true, memo: species[s.pick].clue ?? null }));
  }
  // Today's sea (reef-today.mjs). A request the captain has heard is his own choice, like a picked fish;
  // one not heard yet is offered only when the story and the fish that came after it ask for nothing.
  const today = s.today;
  if (today && !today.hear && here(today.fish)) return withBoat(item("today-" + today.subject, today.line, {
    icon: today.fish != null ? "fish" : "spot", fish: today.fish, target: { kind: "today" }, cancel: true, today: true,
    why: today.why, next: today.next, memo: today.memo ?? null, tip: today.tip }));
  if (story) return withBoat(story);
  if (everything || !missing.length) {
    // The story is over. A species that arrived after it is offered, never required.
    const home = collectionProgress(record.counts);
    const later = everything ? collectionProgress(record.counts, { ids: laterIds, away }).slots.filter(slot => !slot.got) : [];
    const wanted = later.find(slot => slot.here && !pickedUp.includes(slot.id))?.id;
    if (wanted !== undefined) return withBoat(item("find-" + wanted, words.find(species[wanted].name), {
      icon: "fish", fish: wanted, count: [home.count, home.total], target: fishTarget(wanted), later: true, boat: "panel",
      memo: species[wanted].clue ?? null, ...reason(reasons.later) }));
    if (later.some(slot => pickedUp.includes(slot.id))) return withBoat(item("all-later", words.buoy, { icon: "buoy", later: true,
      count: [collectionProgress(record.counts, { carried: pickedUp }).count, home.total],
      target: buoy, flash: words.all, next: reasons.later[1] }));
    if (today?.hear) return item("today-hear", today.line, { icon: "talk", talk: "today", speaker: "grandpa", today: true });
    return item("free", words.free, { icon: "free",
      count: [home.count, home.total], boat: "panel", ...reason(reasons.after) });
  }
  const shown = slots.filter(slot => slot.here && (!open || !slot.got || !forestSpecies.includes(slot.id)));
  const sought = missing.filter(slot => slot.here).map(slot => slot.id);
  // Only fish of another season are left: nothing to find today.
  if (!sought.length) return withBoat(item("free", words.free, { icon: "free", count: [n, total], boat: "panel" }));
  const next = sought.includes(s.nextId) ? s.nextId : sought.find(id => !species[id].clue) ?? sought[0];
  return withBoat(item("find-" + next, words.find(species[next].name), {
    icon: "fish", fish: next, count: [n, total], target: fishTarget(next), ...reason(text),
    memo: species[next].clue ?? null,
    left: shown.map(({ id, got }) => ({ name: species[id].name, got, now: id === next })),
  }));
}

// Chapter 5 keeps its own record and its three badges; the words come from here.
export function farGuide(state) {
  const at = state?.stage ?? farStage.harbor;
  const film = reason(reasons.film), parts = list => [list.filter(v => v === 1).length, 3];
  if (at === farStage.harbor) return hear("harborGrandpa", "grandpa");
  if (at === farStage.ship && !shipDone(state.ship)) {
    const ship = state.ship;
    return item("ship", words.ship, { count: parts([Number(ship.knots.every(v => v === 1)),
      Number(ship.barnacles.every(row => row.every(v => v === 1))), ship.anchor]), ...reason(reasons.ship) });
  }
  if (at === farStage.ship || at === farStage.repair) return hear("repair", "harbor");
  if (at === farStage.departure) return item("far", words.far, { icon: "boat" });
  if (at === farStage.turtleTalk) return hear("turtle", "morgan");
  // The strip names the part the next photograph is of.
  if (at === farStage.turtle && !turtleDone(state.turtle)) return item("turtle", words.turtle[state.turtle.findIndex(v => v !== 1)],
    { count: parts(state.turtle), ...reason(reasons.photo) });
  if (at === farStage.turtle || at === farStage.dolphinTalk) return hear("dolphinGrandpa", "grandpa");
  if (at === farStage.dolphin) {
    const fins = finCount(state.fins);
    if (!state.found) return item("dolphin", words.dolphin, film);
    if (fins < 3) return item("fins", words.fins, { count: [fins, 3], ...film });
    if (!state.leap) return item("leap", words.leap, film);
  }
  if (at === farStage.grandpa) return hear("grandpa", "grandpa");
  if (at === farStage.coverTalk) return hear("cover", "grandpa");
  return item("home", words.home, { icon: "boat", ...reason(reasons.after) });
}

// Which talks the notebook can replay. Nothing is stored for this list:
// every entry follows from flags the chapters already keep.
export function pastTalks(s) {
  const record = s.record ?? {}, note = s.note, r = s.restore, far = s.far, list = [];
  const collected = (record.counts ?? []).some(n => n > 0);
  if (record.tutorial?.opening || collected) list.push("opening");
  if (record.giftSeen) list.push("gift");
  if (note?.asked) list.push("request");
  if (note?.reported) list.push("debrief");
  if (note?.ending >= 1) list.push("finale");
  if (note?.ending === 4) list.push("morgan");
  if (r) {
    for (const [name, after] of [["restoreMorgan", phase.morgan], ["haenyeo", phase.haenyeo], ["found", phase.found],
      ["restoreGrandpa", phase.grandpa], ["report", phase.report], ["promise", phase.promise]]) {
      if (note?.ending === 4 && r.phase > after) list.push(name);
    }
  }
  if (far) {
    for (const [name, after] of [["harborGrandpa", farStage.harbor], ["harborCrew", farStage.harbor], ["repair", farStage.repair],
      ["turtle", farStage.turtleTalk], ["dolphinGrandpa", farStage.dolphinTalk], ["dolphinMorgan", farStage.dolphinTalk]]) {
      if (far.stage > after) list.push(name);
    }
    if (far.finRadio) list.push("finRadio");
    if (far.stage > farStage.grandpa) list.push("farGrandpa");
    if (far.stage > farStage.coverTalk) list.push("cover");
  }
  return list;
}

// The buoy nearest to where a species lives, for a hunt that starts on the boat.
export function berthFor(id, buoys) {
  const home = homeOf(id);
  if (!home || home.z[1] > FOREST_EDGE) return 0;
  const x = (home.x[0] + home.x[1]) / 2, z = (home.z[0] + home.z[1]) / 2;
  let best = 0;
  buoys.forEach((b, i) => {
    if (Math.hypot(b.x - x, b.z - z) < Math.hypot(buoys[best].x - x, buoys[best].z - z)) best = i;
  });
  return best;
}
export { GOAL };
