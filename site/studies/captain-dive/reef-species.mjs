// The dive, its rules and the tank share this list. A species' position is the
// number saved in the record, so new species go at the end.
// gesture: "follow" keeps the fish inside the forward sector; "hold" opens a
// press-and-release duel whose warning shows as `tell`.
export const reefSpecies = [
  {
    name: "자리돔",
    gesture: "follow",
    halfAngle: 21,
    habitat: "모래 물길",
    description:
      "제주 연안에서 무리 지어 살아요. 수조에서도 이웃 자리돔과 나란히 헤엄쳐요.",
  },
  {
    name: "가시복",
    gesture: "hold",
    tell: "puff",
    halfAngle: 17,
    habitat: "현무암 바위턱",
    description:
      "놀라면 몸을 둥글게 부풀려요. 수조에서도 가끔 통통하게 부푼 모습을 볼 수 있어요.",
  },
  {
    name: "용치놀래기",
    gesture: "follow",
    halfAngle: 12,
    habitat: "감태숲 안쪽",
    description:
      "길쭉한 몸에 알록달록한 무늬가 있어요. 방향을 틀 때 옆모습을 살펴보세요.",
  },
  {
    name: "돌돔",
    gesture: "hold",
    tell: "shake",
    halfAngle: 15,
    habitat: "바위 사이 물길",
    description:
      "높고 납작한 몸에 검은 세로 띠가 일곱 줄 있어요. 힘이 세서 몸을 세차게 흔들어요.",
  },
  {
    name: "범돔",
    gesture: "follow",
    halfAngle: 15,
    habitat: "감태숲 끝 바위 앞",
    description:
      "노란 몸에 비스듬한 검은 띠가 있어요. 둥근 옆모습을 살펴보세요.",
  },
  {
    name: "파랑돔",
    gesture: "follow",
    halfAngle: 18,
    habitat: "얕은 바위 곁",
    description:
      "작은 파란 몸에 노란 꼬리가 달렸어요. 여럿이 모여 재빠르게 헤엄쳐요.",
  },
];
export const SPECIES_COUNT = reefSpecies.length;
export const isSpeciesId = (value) =>
  Number.isInteger(value) && value >= 0 && value < SPECIES_COUNT;
// Accepts only the exact text of a known ID, as it appears in an address.
export const speciesIdFrom = (text) =>
  /^\d$/.test(text ?? "") && isSpeciesId(Number(text)) ? Number(text) : null;
export const methodText = (species) =>
  species.gesture === "hold"
    ? species.tell === "shake"
      ? "꾹 누르기 · 몸을 흔들면 손 떼기"
      : "꾹 누르기 · 부풀면 손 떼기"
    : "따라붙기 · 앞쪽 부채꼴 안에 두기";
