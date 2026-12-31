import { sequence, currentTask } from "./yaeyama-later.mjs?v=kid70";

// The winter dive off Kume Island, a short scene that opens once all four chapters are over. It may be put off for ever: nothing waits
// for it. Its part of the record is `kume`: { step, part, seen, photo }. Whether he is there just now the record
// does not say (see yaeyama5-play.mjs).
export const steps5 = Object.freeze([
  { id: "panda", short: "해골 판다 멍게 찾기", parts: 2 },
  { id: "share", short: "먼저 알아본 사람들", parts: 1 },
].map(Object.freeze));
// Met off Kume and kept apart from the animals of Yaeyama: it is in none of their counts.
export const species5 = Object.freeze({ panda: { name: "해골 판다 멍게" } });
export const COLONIES = Object.freeze([1, 2, 4]), SEEN = 7;
const seq = sequence("kume", steps5, {}, "", kume => {
  if (kume.step === "done") Object.assign(kume, { seen: SEEN, photo: true });
  if (kume.seen && kume.photo) return seq.at("share");
});
export const { order: orderOf5, isStep: isStep5, over: stepOver5 } = seq;
export const readKume = value => seq.read(value, { seen: SEEN, photo: true });
export const togetherKume = (a, b) => readKume(seq.together(a, b));

export const canStart5 = record => record.four?.step === "done" && record.kume?.step !== "done";
export const start5 = record => canStart5(record) && !record.kume ? { ...record, kume: seq.at("panda") } : record;
export const introduced = record => seq.advance(record, "panda", {}, 1);
export const looked = record => seq.advance(record, "panda", { seen: SEEN, photo: true });
export const finish5 = record => seq.advance(record, "share");
export const againKume = step => ({ ...seq.at(step), ...(orderOf5(step) > 0 && { seen: SEEN, photo: true }) });

const look = { line: "바위틈의 하얀 점을 찾아요", why: "하얀 점이 해골 판다 멍게의 얼굴이에요.", skip: "다음에 하기" };
const share = { line: "나기 이야기를 들어요", why: "이 멍게를 먼저 알아본 사람들이 있대요.", skip: "다음에 하기" };
const done = { line: "야에야마 바다로 돌아가요", why: "특별 카드를 노트에 적었어요." };
const tasks = { panda: [look, look], share: [share], done: [done] };
export const taskOf5 = kume => currentTask("kume", kume, tasks);
