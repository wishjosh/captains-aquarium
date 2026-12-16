import { FOREST_EDGE } from "./reef-species.mjs?v=kid18";
export { FOREST_EDGE };
import { brightRock, RADIO_Z } from "./reef-sea.mjs?v=kid18";
import { duelEntries, BRAKE, swimFromBoat, smooth } from "./reef-motion.mjs?v=kid18";

export const story = {
  memo: "할아버지의 메모",
  radio: "할아버지 무전",
  forest: "앞바다에는 일곱 식구가 산다.",
  promise: "먼저 식구 다섯을 만나고 오렴.\n그러면 감태숲 너머에도 보내 주마.",
  progress: n => `앞바다 도감 ${n}/${forestSpecies.length}종 · 목표 ${GOAL}종`,
  edge: (n, name, full) => full
    ? `물방울이 떨려요. 앞바다 ${n}/${forestSpecies.length}종\n부표에서 큰 어항으로 옮기고 배에 올라요.`
    : n >= GOAL
    ? `물방울이 떨려요. 앞바다 ${n}/${forestSpecies.length}종\n${name ? `부표로 갈까요? 다음은 ${name}!` : "부표에서 배에 올라 무전을 들어요."}`
    : `물방울이 떨려요. 앞바다 ${n}/${GOAL}종\n해도의 ${name}부터 만나 봐요.`,
  gift: "다섯 식구를 다 알아보는구나! 이제 숲 너머를 맡겨도 되겠다. 네 장치를 더 깊은 바다에 맞춰 두었다. 숲 너머도 내 메모에 적어 두었단다. 가서 네 눈으로 보렴.",
  white: "갯바위 아래는 온통 감태숲이다.",
  question: "아까 허연 바위 봤지? 그 아래엔 감태가 남아 있더냐? 내가 어릴 땐 저 위에도 무성했는데….",
};

const residents = forest => [...new Set(duelEntries.filter(e => (e.z > FOREST_EDGE) === forest).map(e => e.s))];
export const forestSpecies = residents(true);
const beyond = residents(false);
export const GOAL = 5;
export const forestCount = record => forestSpecies.filter(id => record.counts[id]).length;
export const seaOpen = record => !record.awaitingBoard && (forestCount(record) >= GOAL || beyond.some(id => record.counts[id]));
export const needsGift = record => seaOpen(record) && !record.giftSeen;
export const showMemo = (record,z,x) => brightRock(x,z) && !record.rockMemoSeen;
export const showRadio = (record,z) => z <= RADIO_Z && seaOpen(record) && !record.kelpRadioSeen;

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
