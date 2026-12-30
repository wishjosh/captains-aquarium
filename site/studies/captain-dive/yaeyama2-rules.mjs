import { own, plain, whole } from "./yaeyama-values.mjs?v=kid66";

// Chapter two of Yaeyama, "the corals that turned white": its eight steps in order, what each one leaves in the record, and
// what to do now. No page and no drawing. It keeps one part of the record of yaeyama-rules.mjs, `two`, and touches none of chapter one's.
//   two: { step, part, temp, met, clams, anemone, wall }
//   `part`: how far within the step, so that a page opened again goes on from there. `temp`: what the thermometer said.
//   `met`: the creatures of this chapter. They are kept here and not in chapter one's `met`, from which an older page drops the names it does not know.
//   `clams`: how many young clams were alive under the net. `anemone`: "found" or "skipped". `wall`: the wall was built up again.
// The two drawings of the corals go into the record's own `corals`, as "2" and "3".
// `skip`: a challenge that may be left for later.
export const steps2 = Object.freeze([
  { id: "over", short: "물에 잠긴 돌담", parts: 4 },
  { id: "net", short: "어린 조개의 그물 걷기", parts: 1 },
  { id: "thicket", short: "산호 덤불의 물고기", parts: 2 },
  { id: "anemone", short: "말미잘 속 흰동가리", parts: 2, skip: true },
  { id: "white", short: "하얀 산호", parts: 2 },
  { id: "storm", short: "태풍", parts: 1 },
  { id: "wall", short: "무너진 돌담 쌓기", parts: 2 },
  { id: "again", short: "산호 다시 적기", parts: 3 },
].map(Object.freeze));
const ids = steps2.map(step => step.id);
export const orderOf2 = id => id === "done" ? ids.length : ids.indexOf(id);
export const nextOf2 = id => ids[orderOf2(id) + 1] ?? "done";
export const isStep2 = id => ids.includes(id);
// The parts of the steps that have more than one.
export const OVER = Object.freeze({ talk: 0, dip: 1, cross: 2, corals: 3 });
export const TALK = 0, MEET = 1;                                    // thicket and anemone: Nagi's words, then the animals
export const WHITE = Object.freeze({ draw: 0, radio: 1 });
export const WALLS2 = Object.freeze({ build: 0, fish: 1 });
export const AGAIN = Object.freeze({ lost: 0, draw: 1, sheet: 2 });

// The creatures of this chapter in the order of the notebook. None of them is taken along.
export const species2 = Object.freeze({
  butterfly: { name: "나비고기" }, idol: { name: "깃대돔" }, cleaner: { name: "청줄청소놀래기" },
  clarkii: { name: "흰동가리" }, ocellaris: { name: "주황 흰동가리" },
});
export const speciesIds2 = Object.freeze(Object.keys(species2));
export const thicketFish = Object.freeze(["idol", "butterfly", "cleaner"]), anemoneFish = Object.freeze(["clarkii", "ocellaris"]);
export const ALIVE = 7;
// The corals inside the wall as they are drawn, as steps down from the deepest colour, and how ten corals of the sea did each time.
export const DRAWINGS = Object.freeze({
  2: Object.freeze({ branch: 4, table: 3, mound: 3, temp: 31 }), 3: Object.freeze({ branch: 2, table: 1, mound: 1, temp: 26 }),
});
export const TENS = Object.freeze({ 2: Object.freeze({ well: 1, pale: 6, white: 3, lost: 0 }), 3: Object.freeze({ well: 5, pale: 3, white: 0, lost: 2 }) });

const all = (met, list) => list.every(id => met[id]);
// What the record itself shows to have been done, for a step that was lost.
function stepFrom({ temp, met, clams, anemone, wall }, corals) {
  if (corals["3"]) return ["again", AGAIN.sheet];
  if (wall) return ["again", AGAIN.lost];
  if (corals["2"]) return ["storm", 0];
  if (anemone) return ["white", WHITE.draw];
  if (all(met, thicketFish)) return ["anemone", TALK];
  if (clams !== undefined) return ["thicket", TALK];
  return ["over", temp !== null ? OVER.cross : OVER.talk];
}
// Any value in; a whole part of the record out, or null when the chapter was not begun. What was not done yet has no
// entry, and names not known here are kept for a later edition. `corals`: the drawings of the whole record.
export function readTwo(value, corals = {}) {
  if (!plain(value)) return null;
  const { step: _step, part: _part, temp: _temp, met: _met, clams: _clams, anemone: _anemone, wall: _wall, ...later } = value;
  const met = {}, seen = own(value, "met");
  for (const id of speciesIds2) if (Array.isArray(seen) ? seen.includes(id) : own(seen, id)) met[id] = {};
  const temp = whole(own(value, "temp"), 0, 40), said = own(value, "step"), known = said === "done" || isStep2(said);
  const two = { ...later, step: "over", part: 0, temp };
  if (Object.keys(met).length) two.met = met;
  const clams = whole(own(value, "clams"), 0, 10), anemone = own(value, "anemone");
  if (clams !== null) two.clams = clams;
  if (["found", "skipped"].includes(anemone)) two.anemone = anemone;
  if (own(value, "wall") === true) two.wall = true;
  const [step, part] = known ? [said, whole(own(value, "part"), 0, (steps2[orderOf2(said)]?.parts ?? 1) - 1) ?? 0] : stepFrom({ ...two, met }, corals);
  return whole2(Object.assign(two, { step, part }));
}
// Two pages can each meet the last creature the other was missing: with all of them met the step is over.
function whole2(two) {
  if (two.step === "thicket" && all(two.met ?? {}, thicketFish)) Object.assign(two, { step: "anemone", part: TALK });
  if (two.step === "anemone" && all(two.met ?? {}, anemoneFish)) Object.assign(two, { step: "white", part: WHITE.draw, anemone: "found" });
  return two;
}
const ahead = (a, b) => orderOf2(a.step) - orderOf2(b.step) || a.part - b.part;
// Of two pages open on one record the one that has come further is kept, with whatever only the other has. Nothing in this chapter is undone.
export function togetherTwo(a, b) {
  if (!a || !b) return a ?? b ?? null;
  const [first, second] = ahead(a, b) >= 0 ? [a, b] : [b, a], two = { ...second, ...first, temp: first.temp ?? second.temp };
  if (a.met || b.met) two.met = { ...second.met, ...first.met };
  if ([a.anemone, b.anemone].includes("found")) two.anemone = "found";
  return two;
}

// ---- What a step leaves behind ----
// Each takes the whole record and returns a new one. What is done twice, or out of turn, changes nothing.
export const canStart2 = record => record.step === "done" && !record.two;
export const start2 = record => canStart2(record) ? { ...record, two: { step: "over", part: 0, temp: null } } : record;
const onto = (record, two) => record.two && ahead({ part: 0, ...two }, record.two) > 0 ? { ...record, two: { ...record.two, part: 0, ...two } } : record;
export const heard = record => onto(record, { step: "over", part: OVER.dip });
export const dipped = (record, temp) => onto(record, { step: "over", part: OVER.cross, temp: whole(temp, 0, 40) });
export const crossed = record => onto(record, { step: "over", part: OVER.corals });
export const sawWhite = record => onto(record, { step: "net" });
export const uncovered = (record, alive = ALIVE) => onto(record, { step: "thicket", clams: whole(alive, 0, 10) ?? ALIVE });
// Nagi's words before the fish are over.
export const introduced = (record, step) => record.two?.step === step ? onto(record, { step, part: MEET }) : record;
export const met2 = (record, id) => !!record.two?.met?.[id];
// A creature of this chapter was seen close. The one that makes the step whole ends it.
export function meet2(record, id) {
  if (!record.two || !species2[id] || met2(record, id)) return record;
  const met = { ...record.two.met, [id]: {} }, next = { ...record, two: { ...record.two, met } };
  if (all(met, anemoneFish)) next.two.anemone = "found";
  if (next.two.step === "thicket" && all(met, thicketFish)) return onto(next, { step: "anemone" });
  if (next.two.step === "anemone" && next.two.anemone === "found") return onto(next, { step: "white" });
  return next;
}
export const skipAnemone = record => record.two?.step === "anemone" ? onto(record, { step: "white", anemone: record.two.anemone ?? "skipped" }) : record;
const sheetOf = (sheet, number) => Object.fromEntries(Object.entries(DRAWINGS[number]).map(([key, want]) => [key, whole(sheet?.[key], 0, key === "temp" ? 40 : 5) ?? want]));
const drawn = (record, number, sheet, two) => { const next = onto(record, two); return next === record ? record : { ...next, corals: { ...record.corals, [number]: sheetOf(sheet, number) } }; };
export const drawWhite = (record, sheet) => drawn(record, 2, sheet, { step: "white", part: WHITE.radio });
export const explained = record => onto(record, { step: "storm" });
export const stirred = record => onto(record, { step: "wall" });
export const built = record => onto(record, { step: "wall", part: WALLS2.fish, wall: true });
export const cameIn = record => onto(record, { step: "again" });
export const sawLost = record => onto(record, { step: "again", part: AGAIN.draw });
export const drawAgain = (record, sheet) => drawn(record, 3, sheet, { step: "again", part: AGAIN.sheet });
export const finish2 = record => onto(record, { step: "done" });
export const stepOver2 = (record, step) => orderOf2(record.two?.step) > orderOf2(step);

// The part of the record a scene done again begins with: all that comes before it is done.
export function againTwo(step) {
  const before = id => orderOf2(id) < orderOf2(step), two = { step, part: 0, temp: before("over") ? 31 : null }, corals = {};
  if (before("net")) two.clams = ALIVE;
  if (before("thicket")) two.met = Object.fromEntries((before("anemone") ? speciesIds2 : thicketFish).map(id => [id, {}]));
  if (before("anemone")) two.anemone = "found";
  if (before("white")) corals[2] = { ...DRAWINGS[2] };
  if (before("wall")) two.wall = true;
  if (before("again")) corals[3] = { ...DRAWINGS[3] };
  return { two, corals };
}

// ---- What to do now ----
// One thing and one line of why. `place` names a spot of yaeyama2-sea.mjs, `who` creatures to be found where they are.
const tasks = {
  over: [
    { line: "나기에게 가 봐요", why: "얕은 물가에 서 있어요.", place: "nagi" },
    { line: "온도계를 물에 담가요", why: "요즘 물이 너무 뜨겁대요.", place: "nagi" },
    { line: "돌담 위를 헤엄쳐 넘어요", why: "물이 차서 돌담이 발아래 있어요.", place: "cross" },
    { line: "산호 덤불로 가요", why: "산호가 잘 있는지 살펴봐요.", place: "corals" },
  ],
  net: [{ line: "납작한 바위로 가요", why: "어린 조개의 그물을 걷을 때예요.", place: "clam" }],
  thicket: [
    { line: "나기에게 가 봐요", why: "산호 덤불의 물고기를 보여 준대요.", place: "nagi" },
    { line: "산호 덤불의 물고기 만나기", why: "산호 가지는 물고기의 집이에요.", who: thicketFish },
  ],
  anemone: [
    { line: "나기의 이야기를 들어요", why: "말미잘에 사는 물고기 이야기예요.", place: null },
    { line: "말미잘 속 물고기 사진 찍기", why: "둥근 선 밖에서 가만히 기다려요.", who: anemoneFish, skip: "다음에 하기" },
  ],
  white: [
    { line: "돌담 안 산호로 가요", why: "초여름에 색을 적은 산호예요.", place: "coral" },
    { line: "감태 박사님께 여쭤봐요", why: "산호가 왜 하얘졌는지 궁금해요.", place: null },
  ],
  storm: [{ line: "태풍이 지나가길 기다려요", why: "오늘은 바다에 나가지 않아요.", place: null }],
  wall: [
    { line: "무너진 돌담으로 가요", why: "나기가 돌담 앞에 서 있어요.", place: "breach" },
    { line: "되쌓은 돌담을 봐요", why: "작은 물고기가 찾아왔어요.", place: null },
  ],
  again: [
    { line: "산호 덤불로 가요", why: "나기가 산호 곁에 서 있어요.", place: "lost" },
    { line: "돌담 안 산호로 가요", why: "가을의 색을 적을 차례예요.", place: "coral" },
    { line: "그림 세 장을 견줘 봐요", why: "초여름부터 가을까지 적은 산호예요.", place: "coral" },
  ],
};
const free = { line: "3장을 시작해요", why: "이웃 섬의 바위로 만타를 보러 가요.", place: null };
export function taskOf2(two) {
  const task = tasks[two.step]?.[two.part] ?? free, count = task.who && [task.who.filter(id => two.met?.[id]).length, task.who.length];
  return { id: `two-${two.step}-${two.part}`, ...task, ...(count && { count }) };
}
