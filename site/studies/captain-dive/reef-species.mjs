import { HALF_WIDTH, FOREST_EDGE, zAt } from "./reef-sea.mjs?v=kid25";
export { HALF_WIDTH, FOREST_EDGE };
const habitat = (name, x, near, far, ...ids) => ({name,x,z:[zAt(far),zAt(near)],ids});
export const HABITATS = [
  habitat("해조류 난 갯바위",[-33,-9],0,16,7),
  habitat("큰 돌 밑 그늘",[9,33],0,16,4),
  habitat("모래 물길",[-16,-9],16,35,2),
  habitat("자갈과 돌 가장자리",[8,12],16,35,5),
  habitat("큰 바위 틈과 입구",[12,33],16,35,1,6),
  habitat("바위턱 위",[-33,-16],16,35,0),
  habitat("잎이 드문 밝은 바위",[-8,8],16,35),
  habitat("남은 감태숲",[-33,33],35,52),
  habitat("섬 바위턱",[-14,14],79,85,3),
  habitat("넓은 바다",[-33,33],52,79,9),
  habitat("산호 벽",[-30,-16],85,112),
  habitat("깊은 바위의 그늘진 틈",[6,20],116,128,8),
];
export const homeOf = id => HABITATS.find(h => h.ids.includes(id));
export const contains = (h, x, z) =>
  x >= h.x[0] && x <= h.x[1] && z >= h.z[0] && z <= h.z[1];

// The dive, its rules and the tank share this list. A species' position is the
// number saved in the record, so new species go at the end.
// gesture: "follow" keeps the fish inside the forward sector; "hold" opens a
// press-and-release duel whose warning shows as `tell`. `shoal` is how many of
// one species the tank shows at once (three unless stated). `memo` is what
// grandpa had written in the note before the captain filled in the picture.
export const reefSpecies = [
  {
    name: "자리돔",
    memo: "바위턱 위에 모여 산다. 늘 여럿이 함께 다닌다.",
    gesture: "follow",
    halfAngle: 21,
    description:
      "제주 연안에서 무리 지어 살아요. 수조에서도 이웃 자리돔과 나란히 헤엄쳐요.",
  },
  {
    name: "가시복",
    memo: "큰 바위 틈에 산다. 놀라면 몸을 둥글게 부풀린다.",
    gesture: "hold",
    tell: "puff",
    halfAngle: 17,
    description:
      "놀라면 몸을 둥글게 부풀려요. 수조에서도 가끔 통통하게 부푼 모습을 볼 수 있어요.",
  },
  {
    name: "용치놀래기",
    memo: "모래 물길에 산다. 길쭉한 몸에 무늬가 알록달록하다.",
    gesture: "follow",
    halfAngle: 12,
    description:
      "길쭉한 몸에 알록달록한 무늬가 있어요. 방향을 틀 때 옆모습을 살펴보세요.",
  },
  {
    name: "돌돔",
    memo: "섬 바위턱에 산다. 검은 세로 띠가 일곱 줄이다.",
    gesture: "hold",
    tell: "shake",
    hint: "돌돔은 몇 번이고 몸을 흔든단다. 멈출 때마다 다시 꾹 누르렴.",
    halfAngle: 15,
    description:
      "검은 세로 띠가 일곱 줄이에요. 여러 번 몸을 흔들어요. 멈출 때마다 다시 꾹 눌러요.",
  },
  {
    name: "범돔",
    memo: "큰 돌 밑 그늘에 산다. 노란 몸에 검은 띠가 비스듬하다.",
    gesture: "follow",
    halfAngle: 15,
    description:
      "노란 몸에 비스듬한 검은 띠가 있어요. 둥근 옆모습을 살펴보세요.",
  },
  {
    name: "파랑돔",
    memo: "자갈과 돌 가장자리에 산다. 작고 파란데 꼬리만 노랗다.",
    gesture: "follow",
    halfAngle: 18,
    description:
      "작은 파란 몸에 노란 꼬리가 달렸어요. 여럿이 모여 재빠르게 헤엄쳐요.",
  },
  {
    name: "줄도화돔",
    memo: "큰 바위 틈 그늘에 산다. 여럿이 모여 가만히 떠 있다.",
    gesture: "follow",
    halfAngle: 20,
    description:
      "분홍빛 작은 몸에 큰 눈과 검은 줄이 있어요. 바위 그늘에 여럿이 모여 가만히 떠 있어요.",
  },
  {
    name: "벵에돔",
    memo: "해조류 난 갯바위에 산다. 검푸른 몸으로 재빠르게 방향을 바꾼다.",
    gesture: "follow",
    halfAngle: 13,
    shoal: 2,
    description:
      "검푸른 몸에 비늘마다 점이 있어요. 바위 가까이에서 재빠르게 방향을 바꿔요.",
  },
  {
    name: "자바리",
    memo: "섬 너머 깊은 바위 그늘에 산다. 굴로 잘 숨는다.",
    gesture: "hold",
    tell: "burrow",
    hint: "자바리는 굴로 숨는단다. 네가 먼저 굴 앞을 막아 보렴.",
    clue: "섬 너머 깊은 바위 그늘을 보렴.",
    reason: "protect",
    halfAngle: 16,
    shoal: 1,
    description:
      "제주에서 다금바리라고 부르는 큰 물고기예요. 굴로 숨기 전에 굴 앞을 막고 다가가요.",
  },
  {
    name: "방어",
    memo: "넓은 바다를 크게 돈다. 지나가도 다시 온다.",
    hint: "방어는 크게 돌아 다시 온단다. 길목에서 기다려 보렴.",
    gesture: "follow",
    halfAngle: 14,
    shoal: 1,
    description:
      "길고 날쌘 몸에 노란 옆줄이 있어요. 물살이 일면 곧 빨라져요. 크게 돌아올 길목에서 기다려요.",
  },
].map((species, id) => ({ ...species, habitat: homeOf(id).name }));
// How each hold species warns, in the guide and during the duel.
export const tells = {
  puff: {
    method: "부풀면 손 떼기",
    warning: "몸이 부풀고 있어요, 손을 떼요.",
    peak: "부풀었어요, 손을 떼고 기다려요.",
    lost: "몸이 부풀 때는 손을 떼요.",
  },
  shake: {
    method: "몸을 흔들면 손 떼기",
    warning: "몸을 비틀어요. 지금 손을 떼요.",
    peak: "세차게 흔들어요, 손을 떼고 기다려요.",
    lost: "몸을 흔들 때는 손을 떼요.",
  },
  burrow: {
    method: "바위로 달아나면 손 떼기",
    warning: "바위로 달아나요, 손을 떼요.",
    peak: "바위틈에서 버텨요, 손을 떼고 기다려요.",
    lost: "바위로 달아날 때는 손을 떼요.",
  },
};
// Why the captain brings a species along (direction doc, 12-18): to show the
// Jeju sea to people, or to protect a fish that is growing scarce. Species
// without a `reason` are shown to people; which ones need protecting waits on
// the species research. A protected species comes to the aquarium once; after
// that a won duel only takes its photo and the fish stays in the sea.
export const reasons = {
  share: "제주 바다를 알리러 함께 가요.",
  protect: "귀한 물고기라 한 마리만 데려가 사람들에게 보여 줘요.",
};
export const caughtText = (species) =>
  asObject(species.name) + " 수집했어요! " + reasons[species.reason ?? "share"];
export const photoText = (species) =>
  asObject(species.name) + " 사진에 담았어요! 수족관에 이미 있으니 바다에 그대로 둬요.";
export const photoOnly = (record, id) =>
  reefSpecies[id]?.reason === "protect" && record.counts[id] > 0;
export const countText = ({ count, photos = 0 }) =>
  count + "번 수집" + (photos ? " · 사진 " + photos + "장" : "");
export const SPECIES_COUNT = reefSpecies.length;
export const isSpeciesId = (value) =>
  Number.isInteger(value) && value >= 0 && value < SPECIES_COUNT;
// Accepts only the exact text of a known ID, as it appears in an address.
export const speciesIdFrom = (text) =>
  /^\d$/.test(text ?? "") && isSpeciesId(Number(text)) ? Number(text) : null;
const hasFinalConsonant = (name) =>
  (name.charCodeAt(name.length - 1) - 0xac00) % 28 !== 0;
export const asSubject = (name) => name + (hasFinalConsonant(name) ? "이" : "가");
export const asObject = (name) => name + (hasFinalConsonant(name) ? "을" : "를");
export const methodText = (species) =>
  species.gesture === "hold"
    ? "꾹 누르기 · " + tells[species.tell].method
    : "따라붙기 · 앞쪽 부채꼴 안에 두기";
