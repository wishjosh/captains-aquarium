// The day in Palau: its thirteen scenes in order, what each leaves in the record, and what to do now. No page and no drawing.
// The record has one key of its own. Those of Jeju and Yaeyama are only read, and not here.
import { own, plain, whole } from "./yaeyama-values.mjs?v=kid75";
import { recordStore } from "./yaeyama-rules.mjs?v=kid75";
import { along } from "./palau-along.mjs?v=kid75";
import { sequence } from "./yaeyama-later.mjs?v=kid75";

export const palauKey = "captain-palau-v1";

// `short`: the name in the list of scenes. `skip`: a challenge that may be left for later. `page`: scenes of the lake have a page of their own.
// `time` and `place` stand on the curtain before it, `when` in the words of it if they say more than the light does. Every scene has two parts: before its opening talk, and after it.
export const scenes = Object.freeze([
  { id: "promise", chapter: 1, short: "도착의 약속", time: "dawn", place: "boat" },
  { id: "cucumber", chapter: 1, short: "어린 해삼 놓기", time: "dawn", place: "meadow" },
  { id: "trail", chapter: 1, short: "듀공이 지나간 길", time: "sunrise", place: "meadow", skip: true },
  { id: "morning", chapter: 1, short: "아침의 해파리 호수", time: "morning", place: "lake", page: "lake" },
  { id: "count", chapter: 2, short: "큰 놀래기 세기", time: "noon", place: "reef" },
  { id: "whole", chapter: 2, short: "흩뜨리지 않고 세기", time: "noon", place: "reef", skip: true },
  { id: "afternoon", chapter: 3, short: "떼와 함께 돌아오기", time: "afternoon", place: "lake", page: "lake" },
  { id: "still", chapter: 3, short: "한 마리도 밀지 않기", time: "afternoon", place: "lake", page: "lake", skip: true },
  { id: "night", chapter: 4, short: "밤에 바뀐 자리", time: "night", place: "reef" },
  { id: "mandarin", chapter: 4, short: "만다린피시 찾기", time: "night", when: "dusk", place: "inner", skip: true },
  { id: "again", chapter: 4, short: "해삼 다시 찾기", time: "night", place: "meadow" },
  { id: "swap", chapter: 4, short: "노트 한 쪽 바꾸기", time: "night", place: "boat" },
  { id: "dawn", chapter: 5, short: "다시 새벽", time: "dawn", place: "outer" },
].map(scene => Object.freeze({ parts: 2, ...scene })));
export const challenges = Object.freeze(scenes.filter(scene => scene.skip).map(scene => scene.id));
export const sceneOf = id => scenes.find(scene => scene.id === id);
export const chapters = Object.freeze([
  { chapter: 1, name: "새벽과 아침" }, { chapter: 2, name: "한낮" }, { chapter: 3, name: "늦은 오후" }, { chapter: 4, name: "밤" }, { chapter: 5, name: "다시 새벽" },
].map(Object.freeze));

// The cards, in the order of the notebook. `how`: what the captain has of each. Nothing here comes along with him.
export const species = Object.freeze({
  cucumber: { name: "어린 해삼", how: "돌봄" }, dugong: { name: "듀공이 지나간 길", how: "흔적" },
  golden: { name: "황금해파리", how: "그림" }, moonjelly: { name: "보름달\u200b물해파리", how: "그림" }, anemone: { name: "해파리를 먹는 말미잘", how: "그림" },
  snapper: { name: "붉은 큰 돔 떼", how: "사진" }, wrasse: { name: "혹이 난 큰 놀래기", how: "사진" },
  soldier: { name: "눈이 큰 밤 물고기", how: "사진" }, mandarin: { name: "만다린피시", how: "사진" }, bumphead: { name: "이마가 불룩한 비늘돔 떼", how: "사진" },
});
export const speciesIds = Object.freeze(Object.keys(species));
// What comes into the notebook when a scene is over.
export const found = Object.freeze({
  cucumber: ["cucumber"], trail: ["dugong"], morning: ["golden", "moonjelly"], count: ["snapper", "wrasse"], afternoon: ["golden", "anemone"],
  night: ["soldier"], mandarin: ["mandarin"], dawn: ["bumphead"],
});
export const PLACED = 8, SEEN = 5, COUNTED = 7, CELLS = Object.freeze(["morning", "noon", "afternoon", "night"]);

// What the record itself shows to have been done, for a step that was lost. A creature in the book proves nothing: a scene done again fills it too.
function repair(day) {
  const done = {
    promise: !!day.named, cucumber: day.placed >= PLACED, trail: !!day.trail, morning: !!day.cells?.morning, count: day.counted > 0, whole: !!day.whole,
    afternoon: !!day.cells?.afternoon, still: !!day.still, night: day.night === true, mandarin: !!day.mandarin, again: Number.isInteger(day.seen), swap: !!day.cells?.night, dawn: day.dawn === true,
  };
  const last = scenes.findLastIndex(scene => done[scene.id]);
  return last < 0 ? null : { step: scenes[last + 1]?.id ?? "done", part: 0 };
}
const book = sequence("day", scenes, species, challenges, repair);
export const { order: orderOf, next: nextOf, isStep: isPalauStep } = book;
export const stepOver = (record, id) => book.over(record, id);

// Places on a small drawing, from 0 to 99 each way: [x, y].
function point(value) {
  const at = Array.isArray(value) ? [value[0], value[1]].map(v => whole(v, 0, 99)) : [null];
  return at.includes(null) ? null : at;
}
const points = (value, most) => Array.isArray(value) ? value.map(point).filter(Boolean).slice(0, most) : [];
// A name of three syllables takes some fifteen strokes. `BENDS`: the points kept of one stroke.
export const LINES = 40, BENDS = 120;
const DOTS = 40;
export const lines = value => (Array.isArray(value) ? value : []).map(line => points(line, BENDS)).filter(line => line.length > 1).slice(0, LINES);
const spot = value => plain(value) && Number.isFinite(value.x) && Number.isFinite(value.z) && Math.abs(value.x) < 99 && Math.abs(value.z) < 99
  ? { x: Math.round(value.x * 100) / 100, z: Math.round(value.z * 100) / 100 } : null;
function readDay(value) {
  const from = plain(value) ? value : {}, known = { ...from };
  const keep = (name, read) => { if (read === null || read === undefined) delete known[name]; else known[name] = read; };
  // A promise made in an older record, or one whose drawing was lost, is still a promise.
  keep("named", own(from, "named") ? lines(from.named) : null);
  keep("placed", whole(own(from, "placed"), 1, PLACED));
  const spots = Array.isArray(own(from, "spots")) ? from.spots.map(spot).filter(Boolean).slice(0, PLACED) : [];
  keep("spots", spots.length ? spots : null);
  keep("counted", whole(own(from, "counted"), 1, 99));
  keep("scattered", whole(own(from, "scattered"), 0, 999));
  // None seen is a count too: only a night that has not been yet leaves nothing here.
  keep("seen", whole(own(from, "seen"), 0, PLACED));
  const cells = {}, old = own(from, "cells");
  for (const cell of CELLS) if (own(old, cell)) cells[cell] = cell === "night" ? points(old.night, DOTS) : true;
  keep("cells", Object.keys(cells).length ? cells : null);
  return book.read(known, { night: true, dawn: true });
}
// Any value in, a whole record out. Names this edition does not know are kept as they are.
export const normalize = value => ({ ...(plain(value) ? value : {}), v: 1, day: readDay(own(value, "day")) });

// Two pages may be open on one record. Nothing of this day is ever undone: the one kept holds whatever either has.
export function together(stored, next) {
  const day = book.together(stored.day, next.day), a = stored.day, b = next.day;
  for (const name of ["placed", "counted", "seen"]) if (name in a || name in b) day[name] = Math.max(a[name] ?? 0, b[name] ?? 0);
  if (a.cells || b.cells) day.cells = { ...b.cells, ...a.cells };
  if (a.named || b.named) day.named = a.named?.length ? a.named : b.named ?? a.named;
  return normalize({ ...next, ...stored, day });
}
// A scene done again adds only what is new: a creature met, a challenge managed.
function replay(saved, before, after) {
  if (!plain(saved)) return saved;
  const known = normalize(saved).day, met = Object.keys(after.day.met ?? {}).filter(id => !before.day.met?.[id] && !known.met?.[id]);
  const won = challenges.filter(id => after.day[id] === "found" && before.day[id] !== "found" && known[id] !== "found");
  if (!met.length && !won.length) return saved;
  return { ...saved, v: 1, day: { ...known, ...Object.fromEntries(won.map(id => [id, "found"])),
    ...((met.length || known.met) && { met: { ...known.met, ...Object.fromEntries(met.map(id => [id, {}])) } }) } };
}
export const palauStore = (storage, tab) => along(recordStore({ key: palauKey, normalize, together, replay }, storage), { normalize, together }, storage, tab);

// ---- What a scene leaves behind ----
// `result`: what the scene itself tells when it is over. A challenge ends "found" or "skipped".
const leaves = {
  promise: result => ({ named: lines(result.lines) }),
  cucumber: result => ({ placed: PLACED, spots: result.spots }),
  morning: (_, day) => ({ cells: { ...day.cells, morning: true } }),
  count: (result, day) => ({ counted: whole(result.counted, 1, 99) ?? 1, scattered: whole(result.scattered, 0, 999) ?? 1, cells: { ...day.cells, noon: true } }),
  afternoon: (_, day) => ({ cells: { ...day.cells, afternoon: true } }),
  night: () => ({ night: true }),
  again: result => ({ seen: whole(result.seen, 0, PLACED) ?? 0 }),
  swap: (result, day) => ({ cells: { ...day.cells, night: points(result.dots, DOTS) } }),
  dawn: () => ({ dawn: true }),
};
// Doing the scene before a challenge so well that the challenge itself is already managed.
// Whoever wrote down fewer than there were has not managed the challenge of the school.
const few = result => result.counted < COUNTED;
const already = { count: result => result.scattered === 0 && !few(result) && "whole", afternoon: result => result.pushed === 0 && "still" };
export function finish(record, id, result = {}) {
  const { day } = record, skipped = result.skipped === true;
  if (day.step !== id) return record;
  const fields = sceneOf(id).skip ? { [id]: (skipped || few(result)) && day[id] !== "found" ? "skipped" : "found" } : leaves[id]?.(result, day) ?? {};
  const won = already[id]?.(result);
  if (won) fields[won] = "found";
  let next = book.advance(record, id, fields);
  if (!skipped) for (const who of found[id] ?? []) next = book.meet(next, who);
  if (won && next.day.step === won) next = book.advance(next, won);
  return normalize(next);
}
export const heard = (record, id) => book.advance(record, id, {}, 1);
export const meet = (record, id) => book.meet(record, id);
export const finished = record => record.day.step === "done";

// A scene done again opens as it did the first time, on a record made for it: all before it is done.
export function againRecord(id) {
  let record = normalize(null);
  for (const scene of scenes) {
    if (scene.id === id) break;
    record = finish(record, scene.id, { ...AGAIN[scene.id], ...(scene.skip && { skipped: true }) });
  }
  return record;
}
const AGAIN = {
  cucumber: { spots: [[-1.9, -1.2], [-.4, -1.7], [1.2, -1.1], [2.2, .1], [-2.3, .6], [-.7, .3], [.9, .9], [-1.2, 1.9]].map(([x, z]) => ({ x, z })) },
  count: { counted: 7, scattered: 2 }, again: { seen: SEEN },
  swap: { dots: [[20, 30], [38, 62], [55, 24], [71, 55], [84, 36], [30, 78], [62, 80]] },
};
