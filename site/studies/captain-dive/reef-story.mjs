import { FOREST_EDGE } from "./reef-species.mjs?v=kid5";
export { FOREST_EDGE };
import { WHITE_Z, duelEntries, BRAKE, swimFromBoat, smooth } from "./reef-motion.mjs?v=kid5";

export const story = {
  memo: "할아버지의 메모",
  radio: "할아버지 무전",
  forest: "감태숲에는 일곱 식구가 산다.",
  promise: "감태숲 다섯 식구를 알아보게 되면, 숲 너머에 갈 준비가 된 거다.",
  progress: n => `감태숲 도감 ${n}/${forestSpecies.length}종 · 목표 ${GOAL}종`,
  edge: "물방울이 떨려요. 아직은 여기까지예요. 감태숲 식구를 더 만나고 와요.",
  gift: "다섯 식구를 다 알아보는구나! 이제 숲 너머를 맡겨도 되겠다. 네 장치를 더 깊은 바다에 맞춰 두었다. 숲 너머도 내 메모에 적어 두었단다. 가서 네 눈으로 보렴.",
  white: "숲 너머에도 감태가 우거져 있다.",
  question: "숲 너머가 하얗더냐? 내가 적을 때는 감태가 우거져 있었는데… 왜 그렇게 됐을까.",
};

const residents = forest => [...new Set(duelEntries.filter(e => (e.z > WHITE_Z) === forest).map(e => e.s))];
export const forestSpecies = residents(true);
const beyond = residents(false);
export const GOAL = 5;
export const forestCount = record => forestSpecies.filter(id => record.counts[id]).length;
export const seaOpen = record => forestCount(record) >= GOAL || beyond.some(id => record.counts[id]);
export const needsGift = record => seaOpen(record) && !record.giftSeen;
export const showMemo = (record, z) =>
  z <= WHITE_Z && seaOpen(record) && !!record.giftSeen && !record.whiteMemoSeen;
export const showRadio = (record, readThisDive) =>
  readThisDive && !!record.whiteMemoSeen && !record.whiteRadioSeen;

export const GIFT_SECONDS = 3.2, MEMO_SECONDS = 5, LARGE = 1.32;
export function giftScale(seconds) {
  const u = smooth((seconds - 0.65) / 1.25);
  return 1 + (LARGE - 1) * u + 0.04 * Math.sin(Math.PI * u);
}

export const TURN_SECONDS = 0.58, EDGE_SECONDS = 4;
export function forestSwim(player, x, z, dt, facing) {
  const p = { ...player };
  const duel = facing !== undefined;
  p.turnLeft = duel ? 0 : Math.max(0, (player.turnLeft || 0) - dt);
  // A held stick turns the captain once. Steering back or sideways works immediately.
  p.atEdge = !duel && !!player.atEdge && z < 0;
  if (p.atEdge) z = 0;
  if (p.turnLeft > 0 && Math.abs(x) < 0.5 && !z) facing = Math.PI;
  swimFromBoat(p, x, z, dt, facing, FOREST_EDGE);
  if (p.z <= FOREST_EDGE || (z < 0 && p.z <= FOREST_EDGE + BRAKE.stop)) {
    p.z = FOREST_EDGE;
    p.driveZ = p.vz = Math.max(0, p.vz);
    if (!duel && !p.turnLeft && z < 0) {
      p.turnLeft = TURN_SECONDS;
      p.atEdge = true;
    }
  }
  return p;
}
export function tremble(left) {
  const t = 1 - left / TURN_SECONDS;
  return left > 0 ? Math.sin(10 * Math.PI * t) * Math.sin(Math.PI * t) : 0;
}
