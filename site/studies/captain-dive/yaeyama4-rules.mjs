import { own, whole } from "./yaeyama-values.mjs?v=kid63";
import { sequence, sightings, currentTask } from "./yaeyama-later.mjs?v=kid63";

export const steps4 = Object.freeze([
  { id: "village", short: "마을이 바다로 내려오는 날", parts: 2 },
  { id: "measure", short: "조개 재기와 봄 산호", parts: 2 },
  { id: "plates", short: "산호 받침 놓기", parts: 2 },
  { id: "gather", short: "비늘돔이 모이는 곳", parts: 2 },
  { id: "moon", short: "산호가 알을 낳는 밤", parts: 2 },
  { id: "drift", short: "알이 흘러가는 곳", parts: 3, skip: true },
  { id: "summer", short: "다시 여름, 작은 산호", parts: 3 },
].map(Object.freeze));
export const species4 = Object.freeze({ sergeant: { name: "해포리고기" }, boxfish: { name: "노랑거북복" } });
export const speciesIds4 = Object.freeze(Object.keys(species4));
export const ALIVE = 4, POLYPS = 3, CLAM_CM = 2.5;
function lengthOf(cm) {
  const length = Number.isFinite(cm) ? Math.round(cm * 10) / 10 : 0;
  return length > 0 && length < 100 ? length : null;
}
export const SPRING = Object.freeze({ branch: 1, table: 1, mound: 1, temp: 24 });
const seq = sequence("four", steps4, species4, "drift", (four, met, corals) => {
  const cm = lengthOf(own(four, "cm"));
  if (cm === null) delete four.cm; else { four.cm = cm; four.clams = ALIVE; }
  // The overview is saved after the lens. A missing count must not trap the reader
  // between the four drawings and the exchange, nor a lost page undo the ending.
  if (four.step === "summer" && four.part === 2) four.polyps = POLYPS;
  if (four.step === "done") four.page = "coral";
  if (four.page === "coral") { four.polyps = POLYPS; return seq.at("done"); }
  if (four.polyps) return seq.at("summer", 2);
  if (four.drift) return seq.at("summer");
  if (four.gather) return seq.at("moon");
  if (four.plates) return seq.at("gather");
  if (corals?.[4]) return seq.at("plates");
  if (four.clams) return seq.at("measure", 1);
  if (speciesIds4.every(id => met[id])) return seq.at("measure");
  if (speciesIds4.some(id => met[id])) return seq.at("village", 1);
});
export const { order: orderOf4, next: nextOf4, isStep: isStep4, over: stepOver4, meet: meet4 } = seq;
export const readFour = (value, corals) => seq.read(value, { clams: ALIVE, plates: true, gather: true, polyps: POLYPS, page: "coral" }, corals);
export const togetherFour = (a, b) => readFour(seq.together(a, b));

export const canStart4 = record => record.three?.step === "done" && !record.four;
export const start4 = record => canStart4(record) ? { ...record, four: seq.at("village") } : record;
export const introduced = (record, step) => seq.advance(record, step, {}, 1);
export const measured = record => seq.advance(record, "measure", { clams: ALIVE, cm: CLAM_CM }, 1);
export function drawSpring(record, sheet = SPRING) {
  if (record.four?.part !== 1) return record;
  const next = seq.advance(record, "measure");
  if (next === record) return record;
  const drawing = Object.fromEntries(Object.entries(SPRING).map(([key, fallback]) => [key, whole(sheet?.[key], 0, key === "temp" ? 40 : 5) ?? fallback]));
  return { ...next, corals: { ...next.corals, 4: drawing } };
}
export const placed = record => seq.advance(record, "plates", { plates: true });
export const gathered = record => seq.advance(record, "gather", { gather: true });
export const rose = record => seq.advance(record, "moon");
export const skipDrift = record => seq.advance(record, "drift", { drift: "skipped" });
export const passed = record => record.four?.part < 2 ? seq.advance(record, "drift", {}, record.four.part + 1) : seq.advance(record, "drift", { drift: "found" });
export const found = record => seq.advance(record, "summer", { polyps: POLYPS }, 2);
export const finish4 = record => record.four?.polyps === POLYPS ? seq.advance(record, "summer", { page: "coral" }) : record;
export function againFour(step) {
  const before = id => orderOf4(id) < orderOf4(step), four = seq.at(step), corals = {};
  if (before("village")) four.met = sightings(speciesIds4);
  if (before("measure")) { four.clams = ALIVE; four.cm = CLAM_CM; corals[4] = { ...SPRING }; }
  if (before("plates")) four.plates = true;
  if (before("gather")) four.gather = true;
  if (before("drift")) four.drift = "found";
  if (before("summer")) { four.polyps = POLYPS; four.page = "coral"; }
  return { four, corals };
}

const plate = { line: "받침을 바다에 놓아요", why: "어린 산호가 붙을 자리예요." };
const gather = { line: "비늘돔이 모이는 곳을 봐요", why: "이른 아침마다 모여 알을 낳아요." };
const moon = { line: "등불을 가리고 기다려요", why: "보름밤에 산호가 알을 띄워요." };
const drift = { line: "알이 흘러갈 곳에 먼저 가요", why: "산호의 알은 물을 따라 흘러가요.", skip: "다음에 하기" };
const lens = { line: "받침에서 작은 산호를 찾아요", why: "받침 밑면의 홈을 돋보기로 봐요." };
const tasks = {
  village: [
    { line: "바닷물에 손을 씻어요", why: "올해도 건강하기를 비는 날이에요." },
    { line: "아이들에게 물고기를 보여 줘요", why: "기다리면 물고기가 곁을 지나가요.", who: speciesIds4 },
  ],
  measure: [
    { line: "조개 바위로 가요", why: "여름에 1cm이던 조개가 얼마나 자랐는지 봐요." },
    { line: "봄 산호의 색을 적어요", why: "지난 그림 세 장과 견줘 봐요." },
  ],
  plates: [plate, plate], gather: [gather, gather], moon: [moon, moon], drift: [drift, drift, drift],
  summer: [lens, lens, { line: "그림 네 장을 견줘 봐요", why: "한 해 동안 함께 그린 산호예요." }],
  done: [{ line: "야에야마 바다 둘러보기", why: "노트에서 계절을 골라 다시 가요." }],
};
export function taskOf4(four) {
  const task = currentTask("four", four, tasks);
  if (four.step === "village" && four.part === 1 && four.met?.sergeant) {
    return { ...task, line: "바위 옆에서 기다려요", why: "노랑거북복이 지나는 모습을 함께 봐요." };
  }
  return task;
}
