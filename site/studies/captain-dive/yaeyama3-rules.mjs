import { sequence, sightings, currentTask } from "./yaeyama-later.mjs?v=kid79";

export const steps3 = Object.freeze([
  { id: "moor", short: "부표에 배 묶기", parts: 2 },
  { id: "manta", short: "만타 기다리기", parts: 2 },
  { id: "spots", short: "배 무늬로 알아보기", parts: 2 },
  { id: "lamp", short: "등불을 들고 돌담 걷기", parts: 2 },
  { id: "octopus", short: "돌 사이의 작은 문어", parts: 2, skip: true },
  { id: "bloom", short: "밤에 피는 산호와 조개", parts: 2 },
].map(Object.freeze));
export const species3 = Object.freeze({
  manta: { name: "만타" }, parrot: { name: "비늘돔" }, lionfish: { name: "점쏠배감펭" }, octopus: { name: "작은 문어" },
});
export const speciesIds3 = Object.freeze(Object.keys(species3));
export const lampFish = Object.freeze(["parrot", "lionfish"]), ALIVE = 5;
const seq = sequence("three", steps3, species3, "octopus", (three, met) => {
  if (met.octopus) three.octopus = "found";
  if (three.octopus === "found") (three.met ??= {}).octopus = {};
  if (three.clams) return seq.at("done");
  if (three.octopus) return seq.at("bloom");
  if (lampFish.every(id => met[id])) return seq.at("octopus");
  if (lampFish.some(id => met[id])) return seq.at("lamp", 1);
  if (three.spots) return seq.at("lamp");
  if (met.manta) return seq.at("spots");
});
export const { order: orderOf3, next: nextOf3, isStep: isStep3, over: stepOver3, meet: meet3 } = seq;
export const readThree = value => seq.read(value, { clams: ALIVE, spots: true });
export const togetherThree = (a, b) => readThree(seq.together(a, b));

export const canStart3 = record => record.two?.step === "done" && !record.three;
export const start3 = record => canStart3(record) ? { ...record, three: seq.at("moor") } : record;
export const introduced = (record, step) => seq.advance(record, step, {}, 1);
export const moored = record => seq.advance(record, "moor");
export const matched = record => seq.advance(record, "spots", { spots: true });
export const skipOctopus = record => seq.advance(record, "octopus", { octopus: "skipped" });
export const finish3 = record => seq.advance(record, "bloom", { clams: ALIVE });
export function againThree(step) {
  const before = id => orderOf3(id) < orderOf3(step), three = seq.at(step);
  if (before("manta")) three.met = sightings(["manta"]);
  if (before("spots")) three.spots = true;
  if (before("lamp")) Object.assign(three.met, sightings(lampFish));
  if (before("octopus")) { three.met.octopus = {}; three.octopus = "found"; }
  if (before("bloom")) three.clams = ALIVE;
  return three;
}

const buoy = { line: "부표에 배를 묶어요", why: "닻을 내리면 산호가 다칠 수 있어요." };
const wait = { line: "바위 옆 모래에서 기다려요", why: "만타가 먼저 다가오기도 해요." };
const spots = { line: "같은 만타를 찾아요", why: "배에 있는 점 무늬가 저마다 달라요." };
const stone = { line: "움직인 돌을 찾아요", why: "등불로 비추면 색이 달라져요.", skip: "다음에 하기" };
const bloom = { line: "산호와 조개를 비춰 봐요", why: "산호는 밤에 촉수를 펴요." };
const tasks = {
  moor: [buoy, buoy], manta: [wait, wait], spots: [spots, spots],
  lamp: [
    { line: "나기와 함께 등불을 들어요", why: "밤바다는 꼭 어른과 함께 걸어요." },
    { line: "떨어져서 가만히 봐요", why: "살금살금 걸어야 깨우지 않아요.", who: lampFish },
  ],
  octopus: [stone, { ...stone, line: "문어를 한 번 더 찾아요", why: "작은 문어가 몸빛을 바꾸고 숨었어요." }], bloom: [bloom, bloom],
  done: [{ line: "4장을 시작해요", why: "봄이 오고 마을 사람들이 바다에 모여요." }],
};
export const taskOf3 = three => currentTask("three", three, tasks);
