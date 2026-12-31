import { HALF_WIDTH, FOREST_EDGE, zAt } from "./reef-sea.mjs?v=kid73";
export { HALF_WIDTH, FOREST_EDGE };
const habitat = (name, x, near, far, ...ids) => ({name,x,z:[zAt(far),zAt(near)],ids});
export const YELLOWTAIL_ID = 9;
export const GURNARD_ID = 10;
export const CATSHARK_ID = 11;
export const STINGRAY_ID = 12;
export const LIONFISH_ID = 13;
export const GREATER_AMBERJACK_ID = 14;
export const HORSE_MACKEREL_ID = 15;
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
  habitat("넓은 바다",[-33,33],52,79,YELLOWTAIL_ID),
  habitat("감태숲 가장자리",[-2,20],52,63,GREATER_AMBERJACK_ID),
  habitat("가을 물길",[-22,22],58,76,HORSE_MACKEREL_ID),
  habitat("산호 벽",[-30,-16],85,112,LIONFISH_ID),
  habitat("깊은 바위의 그늘진 틈",[6,20],116,128,8),
  habitat("깊은 모래 바닥",[-13,3],117,125,GURNARD_ID),
  habitat("깊은 바위 둘레",[-2,8],104,113,CATSHARK_ID),
  habitat("고운 모래밭",[-30,-17],117,125,STINGRAY_ID),
];
export const homeOf = id => HABITATS.find(h => h.ids.includes(id));
export const contains = (h, x, z) =>
  x >= h.x[0] && x <= h.x[1] && z >= h.z[0] && z <= h.z[1];

// The dive, its rules and the tank share this list. A species' position is the
// number saved in the record, so new species go at the end.
// gesture: "follow" keeps the fish inside the forward sector; "hold" opens a
// press-and-release duel whose warning shows as `tell`; "sneak" is a slow
// approach with no sector and no button (reef-lionfish.mjs). `shoal` is how many of
// one species the tank shows at once (three unless stated). `memo` is what
// grandpa had written in the note before the captain filled in the picture.
// `why` is the captain's own line on why this species was brought along.
// `livesIn` and `trait` describe the real animal (sources: the habitat survey of
// 12-14); `habitat` and `tip` are about this game. The note shows them apart.
export const reefSpecies = [
  {
    name: "자리돔",
    size: "크면 17cm까지 자라요.",
    memo: "바위턱 위에 모여 산다. 늘 여럿이 함께 다닌다.",
    observation: "여기선 여럿이 모여서 헤엄쳐. 다른 바위에서도 그럴까?",
    why: "제주의 여름 음식인 자리물회를 알리고 싶어요.",
    gesture: "follow",
    halfAngle: 21,
    livesIn: "바위가 많은 얕은 바다. 바위 위쪽 물 가운데에서 지내요.",
    trait: "여럿이 무리 지어 헤엄쳐요. 물에 떠다니는 아주 작은 동물을 먹어요.",
  },
  {
    name: "가시복",
    size: "보통 15cm쯤이고, 크면 50cm까지 자라요.",
    memo: "큰 바위 틈에 산다. 놀라면 몸을 둥글게 부풀린다.",
    why: "놀라면 가시를 세우는 모습을 보여 주고 싶어요.",
    gesture: "hold",
    tell: "puff",
    halfAngle: 17,
    livesIn: "바위틈과 굴이 있는 바다.",
    trait: "낮에는 바위틈에서 쉬고 밤에 먹이를 찾아요. 놀라면 물을 들이켜 몸을 부풀려요.",
  },
  {
    name: "용치놀래기",
    size: "크면 34cm까지 자라요.",
    memo: "모래 물길에 산다. 길쭉한 몸에 무늬가 알록달록하다.",
    why: "밤이면 모래 속에 들어가 쉬는 모습을 보여 주고 싶어요.",
    gesture: "follow",
    halfAngle: 12,
    livesIn: "바위 옆의 자갈과 모래 바닥.",
    trait: "낮에 바닥의 작은 동물을 먹어요. 자라면서 암컷이 수컷으로 바뀌기도 해요.",
  },
  {
    name: "돌돔",
    size: "크면 80cm까지 자라요.",
    memo: "섬 바위턱에 산다. 검은 세로 띠가 일곱 줄이다.",
    why: "단단한 이빨로 성게를 깨 먹는 모습을 보여 주고 싶어요.",
    gesture: "hold",
    tell: "shake",
    hint: "돌돔은 몇 번이고 몸을 흔든단다. 멈출 때마다 다시 꾹 누르렴.",
    halfAngle: 15,
    livesIn: "바위가 많은 얕은 바다.",
    trait: "검은 세로 띠가 일곱 줄이에요. 바위에 붙은 따개비와 소라도 깨 먹어요.",
    tip: "멈출 때마다 다시 꾹 눌러요.",
  },
  {
    name: "범돔",
    size: "크면 16cm쯤까지 자라요.",
    memo: "큰 돌 밑 그늘에 산다. 노란 몸에 검은 띠가 비스듬하다.",
    why: "바위 그늘에 여럿이 모여 지내는 모습을 보여 주고 싶어요.",
    gesture: "follow",
    halfAngle: 15,
    livesIn: "바위 턱 밑과 굴.",
    trait: "노란 몸에 비스듬한 검은 띠가 있어요. 새우와 조개, 갯지렁이를 먹어요.",
  },
  {
    name: "파랑돔",
    size: "크면 9cm까지 자라요.",
    memo: "자갈과 돌 가장자리에 산다. 작고 파란데 꼬리만 노랗다.",
    why: "작은 바위 조각 사이에 모여 사는 모습을 보여 주고 싶어요.",
    gesture: "follow",
    halfAngle: 18,
    livesIn: "부서진 돌이 깔린 얕은 바다 바닥.",
    trait: "몸은 파랗고 꼬리는 노란색이에요. 물에 떠다니는 아주 작은 동물을 먹어요.",
  },
  {
    name: "줄도화돔",
    size: "보통 8cm쯤이고, 크면 12cm까지 자라요.",
    memo: "큰 바위 틈 그늘에 산다. 여럿이 모여 가만히 떠 있다.",
    why: "아빠가 알을 입에 물고 돌보는 모습을 보여 주고 싶어요.",
    gesture: "follow",
    halfAngle: 20,
    livesIn: "바위가 많은 바다의 그늘.",
    trait: "낮에는 그늘에 모여 있고, 밤에는 흩어져 한 마리씩 헤엄쳐요.",
  },
  {
    name: "벵에돔",
    size: "크면 50cm까지 자라요.",
    memo: "해조류 난 갯바위에 산다. 검푸른 몸으로 재빠르게 방향을 바꾼다.",
    why: "어릴 때 바위 웅덩이에서도 산다는 걸 알리고 싶어요.",
    gesture: "follow",
    halfAngle: 13,
    shoal: 2,
    livesIn: "해조류가 많은 바위와 자갈 바닷가.",
    trait: "검푸른 몸에 비늘마다 점이 있어요. 해조류와 작은 동물을 먹어요.",
  },
  {
    name: "자바리",
    size: "보통 60cm쯤이고, 크면 136cm까지 자라요.",
    memo: "섬 너머 깊은 바위 그늘에 산다. 굴로 잘 숨는다.",
    why: "수가 줄어 걱정되는 물고기라 지켜 주고 싶어요.",
    gesture: "hold",
    tell: "burrow",
    hint: "자바리는 굴로 숨는단다. 네가 먼저 굴 앞을 막아 보렴.",
    clue: "해도 맨 위, 깊은 바위 그늘을 보렴.",
    reason: "protect",
    halfAngle: 16,
    shoal: 1,
    livesIn: "바위 구멍과 그늘. 다 자라면 깊은 곳에서도 살아요.",
    trait: "제주에서는 다금바리라고 불러요. 낮에는 바위 구멍에서 쉬고 저녁에 작은 물고기를 먹어요.",
    tip: "굴로 숨기 전에 굴 앞을 막고 다가가요.",
  },
  {
    name: "방어",
    size: "크면 150cm까지 자라요.",
    memo: "넓은 바다를 크게 돈다. 지나가도 다시 온다.",
    why: "겨울이 제철인 제주 방어를 알리고 싶어요.",
    hint: "방어는 크게 돌아 다시 온단다. 길목에서 기다려 보렴.",
    gesture: "follow",
    halfAngle: 18,
    shoal: 1,
    livesIn: "가까운 바다와 먼바다를 오가요.",
    trait: "따뜻한 바닷물을 따라 무리 지어 다녀요. 작은 물고기를 먹어요.",
    tip: "크게 돌아올 길목에서 기다려요.",
  },
  {
    name: "성대",
    size: "크면 40cm까지 자라요.",
    gesture: "follow",
    halfAngle: 15,
    shoal: 1,
    memo: "깊은 모래 바닥에 산다. 걷는 것처럼 바닥을 짚고 다닌다.",
    why: "지느러미로 바닥을 짚고 다니는 모습을 보여 주고 싶어요.",
    livesIn: "모래나 펄이 깔린 바다 바닥.",
    trait: "가슴지느러미를 펴면 파란색이 보여요. 새우와 게, 작은 물고기를 먹어요.",
    tip: "기우는 쪽으로 먼저 가서 앉을 때 곁에 있어요.",
    hint: "성대가 몸을 기울인 쪽으로 먼저 가 보렴. 앉을 때 세 번 곁에 있으면 된단다.",
  },
  {
    name: "두툽상어",
    size: "보통 50cm쯤이고, 크면 78cm까지 자라요.",
    gesture: "follow",
    halfAngle: 15,
    shoal: 1,
    memo: "깊은 바위 둘레를 천천히 돈다. 작지만 상어다.",
    why: "주머니처럼 생긴 알집에 알을 낳는다는 걸 알리고 싶어요.",
    livesIn: "바다 바닥 가까이. 얕은 곳부터 깊은 곳까지 살아요.",
    trait: "등에 구름 같은 갈색 띠가 있어요. 작은 물고기와 갯지렁이를 먹어요.",
    tip: "바위를 따라 함께 돌아요.",
    hint: "두툽상어는 바위 둘레를 빙 돈단다. 너도 바위를 따라 함께 돌아 보렴.",
  },
  {
    name: "노랑가오리",
    gesture: "hold",
    tell: "rise",
    reason: "protect",
    shoal: 1,
    halfAngle: 16,
    memo: "깊은 모래에 납작 엎드려 있다. 눈만 보일 때도 있다.",
    why: "세계 바다에서 줄고 있어서 지켜 주고 싶어요.",
    size: "크면 꼬리 끝까지 200cm쯤 돼요.",
    livesIn: "모래나 펄이 깔린 바다 바닥.",
    trait: "모래에 몸을 숨기고 눈만 내놓기도 해요. 꼬리에 독가시가 있으니 만지지 않고 떨어져서 봐요.",
    tip: "모래에 엎드려 있을 때 꾹 누르고, 떠오르면 손을 떼요.",
    hint: "노랑가오리는 떠오를 때 힘이 세단다. 다시 엎드리면 그때 꾹 눌러 보렴.",
    clue: "해도 왼쪽 위, 산호 벽 아래 모래밭을 보렴.",
  },
  {
    name: "쏠배감펭",
    gesture: "sneak",
    shoal: 1,
    halfAngle: 16,
    memo: "산호 벽 아래 바위 곁에 떠 있다. 놀라면 긴 지느러미를 세운다.",
    why: "부채처럼 펼치는 지느러미를 보여 주고 싶어요.",
    size: "보통 25cm쯤이고, 크면 35cm까지 자라요.",
    livesIn: "바위와 해조류가 있는 바다 바닥.",
    trait: "연한 붉은 몸에 어두운 띠가 있어요. 등과 배의 가시에 독이 있으니 만지지 않고 떨어져서 봐요.",
    tip: "지느러미를 접으면 다가가고, 세우면 멈춰요.",
    hint: "지느러미가 접힐 때 다가가고 펴기 시작하면 멈추렴. 세 번이면 된단다.",
  },
  {
    name: "잿방어",
    size: "보통 100cm쯤이고, 크면 190cm까지 자라요.",
    memo: "제주 연안에 여름철 전후로 많이 온다. 바닷말이 많은 바위 곁을 좋아한다.",
    why: "방어와 꼭 닮았지만 여름에 오는 물고기를 알리고 싶어요.",
    hint: "감태숲 가장자리를 보렴. 잿방어를 앞쪽 부채꼴에 두고 따라가 보렴.",
    gesture: "follow",
    halfAngle: 18,
    shoal: 1,
    livesIn: "바닷말이 많은 암초 지대를 좋아해요.",
    trait: "제주 연안에는 여름철 전후에 많이 와요.",
    tip: "감태숲 가장자리에서 앞쪽 부채꼴에 두고 따라가요.",
  },
  {
    name: "전갱이",
    memo: "가을 물길을 떼 지어 지나간다.",
    why: "떼가 나란히 헤엄치는 모습을 보여 주고 싶어요.",
    gesture: "season",
    halfAngle: 0,
    shoal: 1,
    livesIn: "물 위쪽과 가운데에서 떼 지어 헤엄쳐요.",
    trait: "제주 귀덕에서는 10월에 전갱이가 가장 많이 그물에 들었어요.",
    tip: "가을 바다에서 전갱이 떼 곁을 나란히 헤엄쳐요.",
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
  rise: {
    method: "떠오르면 손 떼기",
    warning: "몸 가장자리를 들어요. 지금 손을 떼요.",
    peak: "모래 위로 떠올라요, 손을 떼고 기다려요.",
    lost: "떠오를 때는 손을 떼요.",
  },
};
// Why the captain brings a species along (direction doc, 12-18): to show the
// Jeju sea to people, or to protect a fish that is growing scarce. Species
// without a `reason` are shown to people. A protected species comes to the aquarium once; after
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
// A collection slot can have two species. The record and the cards still use
// the actual species IDs, so past collections can be shown exactly as saved.
export const STORY_SPECIES = 13;
export const storyIds = Object.freeze([...Array(STORY_SPECIES).keys()]);
export const collectionSlot = id => id === GREATER_AMBERJACK_ID ? YELLOWTAIL_ID : id;
const collectionIds = [...storyIds, LIONFISH_ID];
export const laterIds = Object.freeze(collectionIds.filter(id => id >= STORY_SPECIES));
const amberjacks = [YELLOWTAIL_ID, GREATER_AMBERJACK_ID];

export function collectionProgress(counts, { ids = collectionIds, carried = [], away = [] } = {}) {
  const saved = Array.isArray(counts) ? counts : [];
  const has = id => saved[id] > 0 || carried.includes(id);
  const slots = [...new Set(ids.map(collectionSlot))].map(slot => {
    const members = slot === YELLOWTAIL_ID ? amberjacks : [slot];
    const owned = members.find(has);
    const available = members.find(id => !away.includes(id));
    return { id: owned ?? available ?? slot, got: owned !== undefined, here: available !== undefined };
  });
  return { slots, count: slots.filter(slot => slot.got).length, total: slots.length };
}
export function storyCollected(counts) {
  const { count, total } = collectionProgress(counts, { ids: storyIds });
  return count === total;
}
export function notebookCollection(counts) {
  const story = collectionProgress(counts, { ids: storyIds });
  const other = collectionProgress(counts, { ids: [...laterIds, HORSE_MACKEREL_ID] });
  return "이야기 " + collectionText(story) + "종 · 그 밖의 생물 " + other.count + "종";
}
export const collectionText = ({ count, total }) => count + "/" + total;
export const isSpeciesId = (value) =>
  Number.isInteger(value) && value >= 0 && value < SPECIES_COUNT;
// Accepts only the exact text of a known ID, as it appears in an address.
export const speciesIdFrom = (text) =>
  typeof text === "string" && String(Number(text)) === text && isSpeciesId(Number(text)) ? Number(text) : null;
const hasFinalConsonant = (name) =>
  (name.charCodeAt(name.length - 1) - 0xac00) % 28 !== 0;
export const asSubject = (name) => name + (hasFinalConsonant(name) ? "이" : "가");
export const asObject = (name) => name + (hasFinalConsonant(name) ? "을" : "를");
export const methodText = (species) =>
  species.gesture === "season" ? "떼와 나란히 헤엄치기"
    : species.gesture === "hold"
    ? "꾹 누르기 · " + tells[species.tell].method
    : species.gesture === "sneak" ? "살금살금 · 다가가고 멈추기를 세 번"
    : species === reefSpecies[GURNARD_ID] ? "먼저 가기 · 앉을 때 세 번 곁에 있기"
    : "따라붙기 · 앞쪽 부채꼴 안에 두기";
