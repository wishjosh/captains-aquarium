// Bounds are in the same coordinates as the dive. Negative z points offshore.
export const FOREST_EDGE = -15.7;
export const HALF_WIDTH = 15;
export const HABITATS = [
  { name: "갯바위 앞 물살", x: [-HALF_WIDTH, -5], z: [5, 12], ids: [7] },
  { name: "바위 처마 밑", x: [5, HALF_WIDTH], z: [6, 12], ids: [4] },
  { name: "모래 물길과 자갈밭", x: [-5, 5], z: [-9, 8], ids: [2, 5] },
  { name: "굴이 있는 큰 바위", x: [6, HALF_WIDTH], z: [-8, 3], ids: [1, 6] },
  { name: "바위턱 위 물 가운데", x: [-HALF_WIDTH, -5], z: [-9, 1], ids: [0] },
  { name: "감태숲", x: [-HALF_WIDTH, HALF_WIDTH], z: [FOREST_EDGE, -10], ids: [] },
  { name: "하얀 바위 지대", x: [-5, 5], z: [-27, -19], ids: [9] },
  { name: "깊은 바위 사이 물길", x: [-5, 5], z: [-40, -32], ids: [3] },
  { name: "깊은 바위 안쪽 그늘", x: [-5, 5], z: [-49, -41], ids: [8] },
];
export const homeOf = id => HABITATS.find(h => h.ids.includes(id));
export const contains = (h, x, z) =>
  x >= h.x[0] && x <= h.x[1] && z >= h.z[0] && z <= h.z[1];

// The dive, its rules and the tank share this list. A species' position is the
// number saved in the record, so new species go at the end.
// gesture: "follow" keeps the fish inside the forward sector; "hold" opens a
// press-and-release duel whose warning shows as `tell`. `shoal` is how many of
// one species the tank shows at once (three unless stated).
export const reefSpecies = [
  {
    name: "자리돔",
    gesture: "follow",
    halfAngle: 21,
    description:
      "제주 연안에서 무리 지어 살아요. 수조에서도 이웃 자리돔과 나란히 헤엄쳐요.",
  },
  {
    name: "가시복",
    gesture: "hold",
    tell: "puff",
    halfAngle: 17,
    description:
      "놀라면 몸을 둥글게 부풀려요. 수조에서도 가끔 통통하게 부푼 모습을 볼 수 있어요.",
  },
  {
    name: "용치놀래기",
    gesture: "follow",
    halfAngle: 12,
    description:
      "길쭉한 몸에 알록달록한 무늬가 있어요. 방향을 틀 때 옆모습을 살펴보세요.",
  },
  {
    name: "돌돔",
    gesture: "hold",
    tell: "shake",
    halfAngle: 15,
    description:
      "높고 납작한 몸에 검은 세로 띠가 일곱 줄 있어요. 힘이 세서 몸을 세차게 흔들어요.",
  },
  {
    name: "범돔",
    gesture: "follow",
    halfAngle: 15,
    description:
      "노란 몸에 비스듬한 검은 띠가 있어요. 둥근 옆모습을 살펴보세요.",
  },
  {
    name: "파랑돔",
    gesture: "follow",
    halfAngle: 18,
    description:
      "작은 파란 몸에 노란 꼬리가 달렸어요. 여럿이 모여 재빠르게 헤엄쳐요.",
  },
  {
    name: "줄도화돔",
    gesture: "follow",
    halfAngle: 20,
    description:
      "분홍빛 작은 몸에 큰 눈과 검은 줄이 있어요. 바위 그늘에 여럿이 모여 가만히 떠 있어요.",
  },
  {
    name: "벵에돔",
    gesture: "follow",
    halfAngle: 13,
    shoal: 2,
    description:
      "검푸른 몸에 비늘마다 점이 있어요. 바위 가까이에서 재빠르게 방향을 바꿔요.",
  },
  {
    name: "자바리",
    gesture: "hold",
    tell: "burrow",
    halfAngle: 16,
    shoal: 1,
    description:
      "제주에서 다금바리라고 부르는 큰 물고기예요. 놀라면 바위틈으로 파고들어 버텨요.",
  },
  {
    name: "방어",
    gesture: "follow",
    halfAngle: 14,
    shoal: 1,
    description:
      "길고 날쌘 몸에 노란 옆줄이 있어요. 넓은 물을 크게 돌며 빠르게 헤엄쳐요.",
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
    warning: "몸을 흔들기 시작해요, 손을 떼요.",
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
export const SPECIES_COUNT = reefSpecies.length;
export const isSpeciesId = (value) =>
  Number.isInteger(value) && value >= 0 && value < SPECIES_COUNT;
// Accepts only the exact text of a known ID, as it appears in an address.
export const speciesIdFrom = (text) =>
  /^\d$/.test(text ?? "") && isSpeciesId(Number(text)) ? Number(text) : null;
// The subject particle follows the last letter: 가시복이, 자바리가.
export const asSubject = (name) =>
  name + ((name.charCodeAt(name.length - 1) - 0xac00) % 28 ? "이" : "가");
export const methodText = (species) =>
  species.gesture === "hold"
    ? "꾹 누르기 · " + tells[species.tell].method
    : "따라붙기 · 앞쪽 부채꼴 안에 두기";
