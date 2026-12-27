import { FOREST_EDGE, collectionProgress } from "./reef-species.mjs?v=kid52";
export { FOREST_EDGE };
import { brightRock, RADIO_Z } from "./reef-sea.mjs?v=kid52";
import { duelEntries, BRAKE, swimFromBoat, smooth } from "./reef-motion.mjs?v=kid52";

export const edgeWarning = "물방울이 떨려요. 더 큰 물방울이 필요해요.";
export const story = {
  memo: "할아버지의 메모",
  radio: "할아버지 무전",
  progress: n => `앞바다 물고기 ${n}/${GOAL}종`,
  edge: (n, name, full) => full
    ? `${edgeWarning}\n앞바다 ${n}/${GOAL}종\n부표에서 큰 어항으로 옮기고 배에 올라요.`
    : n >= GOAL
    ? `${edgeWarning}\n앞바다 ${n}/${GOAL}종\n부표에서 배에 올라 무전을 들어요.`
    : `${edgeWarning}\n앞바다 ${n}/${GOAL}종\n해도의 ${name}부터 수집해 봐요.`,
  white: "갯바위 아래는 온통 감태숲이다.",
  question: "아까 허연 바위 봤지? 그 아래엔 감태가 남아 있더냐? 내가 어릴 땐 저 위에도 무성했는데….",
};

const residents = forest => [...new Set(duelEntries.filter(e => (e.z > FOREST_EDGE) === forest).map(e => e.s))];
export const forestSpecies = residents(true);
const beyond = residents(false);
// Grandpa hands over the larger bubble once every near-shore resident is home
// (user, 12-19). Before that five were enough, so a record that already heard
// him keeps the sea it was given.
export const GOAL = forestSpecies.length;
const OLD_GOAL = 5;
export const forestCount = record => collectionProgress(record.counts, { ids: forestSpecies }).count;
export const shoreDone = record => forestCount(record) >= (record.giftSeen ? OLD_GOAL : GOAL);
export const seaOpen = record => !record.awaitingBoard && (shoreDone(record) || collectionProgress(record.counts, { ids: beyond }).count > 0);
// One trip has room for every animal of the mission (user, 12-19): the seven
// near-shore residents first, then those beyond the forest. A new resident adds its own place.
export const tripSize = record => collectionProgress(record.counts, { ids: seaOpen(record) ? beyond : forestSpecies }).total;
export const needsGift = record => seaOpen(record) && !record.giftSeen;
export const showMemo = (record,z,x) => brightRock(x,z) && !record.rockMemoSeen;
export const showRadio = (record,z) => z <= RADIO_Z && seaOpen(record) && !record.kelpRadioSeen;

export const GIFT_SECONDS = 3.2, MEMO_SECONDS = 5, LARGE = 1.32;
export const GIFT_HOLD = .65;
export function giftScale(seconds) {
  const u = smooth((seconds - GIFT_HOLD) / 1.25);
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
