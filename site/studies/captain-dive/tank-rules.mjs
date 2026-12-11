import { initialRecord } from "./reef-motion.mjs?v=duel4";

export const guide = [
  {
    name: "자리돔",
    habitat: "모래 물길",
    description:
      "제주 연안에서 무리 지어 살아요. 수조에서도 이웃 자리돔과 나란히 헤엄쳐요.",
  },
  {
    name: "가시복",
    habitat: "현무암 바위턱",
    description:
      "놀라면 몸을 둥글게 부풀려요. 수조에서도 가끔 통통하게 부푼 모습을 볼 수 있어요.",
  },
  {
    name: "용치놀래기",
    habitat: "감태숲 안쪽",
    description:
      "길쭉한 몸에 알록달록한 무늬가 있어요. 방향을 틀 때 옆모습을 살펴보세요.",
  },
];

export function tankCollection(raw, arrivals = "") {
  const { counts } = initialRecord(raw);
  const fresh = new Set(
    (arrivals || "")
      .split(",")
      .filter((v) => /^[012]$/.test(v))
      .map(Number),
  );
  return guide.map((entry, id) => ({
    ...entry,
    id,
    count: counts[id],
    visible: Math.min(3, counts[id]),
    fresh: counts[id] > 0 && fresh.has(id),
    method:
      id === 1
        ? "꾹 누르기 · 부풀면 손 떼기"
        : "따라붙기 · 앞쪽 부채꼴 안에 두기",
  }));
}
