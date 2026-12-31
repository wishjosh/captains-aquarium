// What is written in the dive. One line at a time, and first what it is for; how it is done only for the one who is lost.
export const words = Object.freeze({
  top: "물방울을 창밖에 매달고 떠나요.",
  goal: "깊은 바다에 누가 사는지 보러 가요.",
  never: "잠수정을 꾹 누르면 등불이 켜져요.",
  always: "등불을 끄면 보이는 빛이 있어요.",
  slope: "빛이 없어도 누가 있어요. 찾아봐요.",
  slopeHint: "옆새우가 몰려간 쪽으로 가 봐요.",
  two: "등불을 한 번만 더 켜고 찾을 수 있을까요?",
  bag: "비닐봉지에 누가 사는지 비춰 봐요.",
  clear: "붙어 있는 생물이 안 보여요. 바구니에 담아 가요.",
  pull: "천천히 끌면 따라와요.",
  packed: "비닐봉지를 담았어요.",
  over: "깊은 바다에서 만났어요.",
  left: "다음에 여기부터 내려가요.",
  feat: "등불을 두 번만 켜고 꼼치를 찾았어요.",
  wait: "인터넷 연결을 기다리고 있어요",
  unseen: "아직 다 보지 못한 생물",
  // Said once to whoever goes on in the middle: what he came for. The blue water and the slope have such a line at any time.
  resume: Object.freeze({
    dusk: "어스름이에요. 여기서 누가 빛나는지 보러 왔어요.",
    night: "햇빛이 닿지 않는 한밤이에요. 빛나는 생물을 만나러 왔어요.",
    quiet: "가루가 눈처럼 내려요. 바닥까지 내려가는 길이에요.",
    below: "여기부턴 물고기가 안 보여요. 바닥까지 가 봐요.",
    floor: "가장 깊은 바닥이에요. 여기에 무엇이 있는지 보러 왔어요.",
  }),
});

// ---- What is said on the way down and up ----
// Jin sits in the submersible, the others are on the ship. The captain of the submersible speaks shortly, like Sils; the doctor and the sailor are polite.
export const names = Object.freeze({ kid: "진", sils: "실스", morgan: "감태 박사님", pilot: "잠수정 조종사", crew: "배의 대원" });
// A talk is [who, words, face], five lines at the most, by the moment of mariana-moments.mjs it belongs to. While the snailfish is there nobody speaks.
// One that depends on the dive is a function of { whole, met }: he comes from the floor; whom he has met.
export const talks = Object.freeze({
  start: [
    ["morgan", "바다에서 가장 깊은 골짜기, 마리아나 해구예요. 목걸이의 물방울로는 끝까지 갈 수 없어요."],
    ["kid", "제주에서 쓰던 큰 물방울도 안 돼요?"],
    ["morgan", "내려갈수록 물이 사방에서 꾹꾹 눌러요. 그래서 연구소의 단단한 잠수정을 타요."],
    ["pilot", "불은 짧게 켜. 얼굴에 바로 비추지 말고."],
    ["sils", "여기서 부를게."],
  ],
  hung: [
    ["kid", "이 작은 물방울은 왜 매달아요?"],
    ["morgan", "얼마나 깊이 왔는지 물방울이 알려 줄 거예요. 잘 지켜봐요."],
    ["kid", "할아버지 노트에는 한 줄뿐이에요. ‘아주 깊은 데는 나도 모름.’"],
    ["morgan", "그럼 이번에는 진이 알려 드리면 되겠네요."],
  ],
  grey: [
    ["kid", "어? 잠수정이 잿빛이 됐어요!"],
    ["morgan", "깊어지면 붉은빛부터 물에 걸러져요. 여기까지 온 빛은 거의 파란빛이에요."],
  ],
  light: [
    ["kid", "실스, 여기는 벌써 저녁 같아."],
    ["sils", "여긴 아직 환해."],
    ["kid", "어, 멀리서 뭐가 반짝여! 별인가?"],
    ["morgan", "꼭 별처럼 반짝이네요. 저렇게 제 몸에서 빛을 내는 생물이 있어요."],
  ],
  body: [
    ["kid", "실스, 뭐가 반짝였는지 찾았어! 근데 불을 켜니까 그 빛이 안 보여."],
    ["sils", "밝아서 그래."],
  ],
  night: [
    ["kid", "이제 정말 깜깜해요."],
    ["pilot", "여기부터는 햇빛이 닿지 않아. 올라오고 싶으면 언제든 올라와."],
    ["kid", "괜찮아요. 부이가 옆에 있어요."],
  ],
  angler: [
    ["kid", "작은 빛 뒤에 이렇게 큰 물고기가 있었어요!"],
    ["morgan", "깊은 바다에 사는 아귀예요. 저 빛으로 먹이를 꾀나 봐요."],
    ["kid", "빛만 보고는 몰랐어요."],
  ],
  quiet: [
    ["kid", "눈이 와!"],
    ["sils", "눈?"],
    ["kid", "응. 하얀 가루가 끝없이 내려."],
    ["morgan", "위에 살던 생물들이 남긴 부스러기예요. 깊은 바다의 먹이가 된답니다."],
  ],
  sunset: [
    ["sils", "지금 위는 해가 졌어."],
    ["kid", "벌써? 여기서는 하나도 몰랐어."],
    ["sils", "또 알려 줄게.", "smile"],
  ],
  slope: [
    ["pilot", "해구에 들어섰어. 여기서부터는 천천히 봐."],
    ["kid", "엄청 큰 비탈이에요! 그런데 아무 빛도 안 보여요."],
  ],
  // The fish has turned and gone: what the dark was for, while it is still fresh.
  afterMeet: [
    ["kid", "실스, 꼼치를 만났어! 불을 꺼도 앞에 있다는 걸 알았어."],
    ["sils", "어떻게?"],
    ["kid", "물방울이 살짝 흔들렸거든."],
  ],
  fishend: [["morgan", "여기서부터는 물고기가 안 보이네요. 나중에 노트에 이 깊이를 표시해 볼까요?"]],
  floor: [
    ["kid", "바닥이에요! 물방울이 콩알만 해졌어요."],
    ["pilot", "잘 왔어. 1만 900m가 넘는 곳이야."],
    ["kid", "대답이 왜 이렇게 늦게 와요?"],
    ["morgan", "소리도 이 깊은 곳까지 내려가야 하거든요."],
  ],
  bag: [
    ["kid", "여기까지 비닐봉지가 내려왔어요! 잠깐, 뭐가 붙어 있나 봐도 돼요?"],
    ["morgan", "좋아요. 담기 전에 살짝 비춰 봐요."],
  ],
  packed: [
    ["kid", "비닐봉지를 담았어. 이제 올라갈게!"],
    ["crew", "배에 불을 켜 두고 기다릴게요."],
    ["sils", "응. 기다릴게.", "smile"],
  ],
  stars: ({ whole }) => whole ? [
    ["sils", "왔다!", "smile"],
    ["kid", "실스! 이번에는 대답이 바로 왔어."],
    ["sils", "옆이니까.", "smile"],
  ] : [
    ["sils", "왔다."],
    ["kid", "별이 떴네! 조금 쉬었다가 다시 갈래."],
    ["sils", "응."],
  ],
  back: [
    ["sils", "왔다."],
    ["kid", "조금 쉬었다가 다시 갈래."],
    ["sils", "응."],
  ],
});
// Whoever goes down again has heard all that.
export const laterTalks = Object.freeze({
  start: [["sils", "또 가?"], ["kid", "응. 더 보고 올게!"]],
  sunset: [["sils", "지금 위는 해가 졌어."]],
  stars: ({ whole }) => whole ? [["sils", "왔다!", "smile"], ["kid", "다녀왔어!"]] : talks.back,
  back: talks.back,
});
// What Jin says to himself, over the sea: one line, and the submersible goes on.
export const alone = Object.freeze({ colour: "주황색이 돌아왔어요!", lure: "작은 빛 하나가 흔들려요.", amphipods: "다들 어디로 가는 걸까?" });
// Under the stars, with the picture that came in Palau. Whoever has met the one with the white dots already says something else.
export const last = Object.freeze({
  photo: "밤하늘에 사진을 대 봤어요", next: "다음",
  done: [
    ["kid", "진짜 별이랑 닮았어요! 이 무늬가 있는 동물은 어디 가면 만날 수 있어요?"],
    ["morgan", "3월이면 호주 서쪽 바다에 찾아와요. 올해도 올지 같이 보러 갈까요?"],
  ],
  known: [["sils", "아래에도 별이 있었어?"], ["kid", "응. 다 살아 있었어."]],
});

// ---- The notebook ----
// What is known of each. That a lamp drives them away and they come back, the blue answer of the sea, who makes no light: that is the game's, and is not written here.
export const cards = Object.freeze({
  comb: { latin: "Ctenophora", text: "털줄을 움직여 헤엄쳐요. 털줄에 흐르는 무지개는 스스로 내는 빛이 아니라 등불 빛이 흩어진 거예요." },
  chain: { latin: "Siphonophorae", text: "작은 몸 여럿이 길게 이어져 한 몸으로 살아요." },
  hatchet: { latin: "Sternoptychidae", text: "납작한 은빛 물고기예요. 배의 옅은 푸른빛으로 제 그림자를 감춰요." },
  lantern: { latin: "Myctophidae", text: "손가락만 한 물고기예요. 그림보다 훨씬 작아요. 몸에 빛나는 점이 여럿 있어요." },
  angler: { latin: "Cryptopsaras couesii", text: "암컷만 머리의 미끼에서 빛을 내요. 그 빛으로 먹이를 꾀는 듯해요. 가장 큰 암컷이 44cm쯤이에요. 그림보다 훨씬 작아요." },
  atolla: { latin: "Atolla", text: "깊은 곳에서는 새빨간 몸이 검게 보여 잘 숨어요. 들키면 푸른빛을 바람개비처럼 돌려요." },
  amphipod: { latin: "Amphipoda", text: "먹이가 내려오면 여럿이 모여들어요. 가장 깊은 바닥에도 살아요. 그곳에서 잰 것은 2~5cm였어요. 그림보다 훨씬 작아요." },
  snailfish: { latin: "Pseudoliparis swirei", text: "분홍빛이 도는 흰 물고기예요. 피부가 얇고 투명해서 속이 비쳐요. 지금까지 이 해구에서만 알려져 있어요. 이름을 붙일 때 잰 것은 9~24cm였어요. 그림보다 훨씬 작아요." },
  holothurian: { latin: "Elpidiidae", text: "팔라우에서 만난 해삼의 먼 친척이에요. 깊은 바닥의 진흙 위에서 살아요." },
  xeno: { latin: "Xenophyophorea", text: "진흙 덩이처럼 보이지만 살아 있어요. 이렇게 커도 몸이 세포 하나예요." },
});
export const book = Object.freeze({
  title: "마리아나 해구 노트", close: "닫기", grandpa: "할아버지의 노트: “아주 깊은 데는 나도 모름.”",
  deeper: "더 깊은 곳은 아직 그리지 못했어요.", names: "우리말 이름에는 뜻을 풀어 쓴 것도 있어요.",
  ask: "물고기가 보이지 않게 된 자리에 줄을 그어요.", short: "옆으로 길게 그어 봐요.", drawn: "이 아래에서는 물고기를 만나지 못했어요.", redraw: "다시 긋기",
  bag: "가져온 비닐봉지", floor: "1만 900m가 넘는 바닥", two: "등불을 두 번만 켜고 꼼치를 찾았어요.", scenes: "깊이 골라 다시 하기",
  dark: "끄면", lit: "켜면",
});
export const depthNames = Object.freeze({ blue: "빛이 사라지는 곳", dusk: "어스름", night: "한밤", quiet: "가루가 내리는 곳", slope: "해구의 비탈", below: "물고기가 안 보이는 깊이", floor: "가장 깊은 바닥" });
// The sheets over the sea.
export const sheets = Object.freeze({
  left: "다음에 여기부터 내려가요", on: "이어서 내려가기", note: "노트 보기", from: "물 위에서 다시 가기",
  over: "가장 깊은 바다에 다녀왔어요", window: "수족관에 어두운 창이 생겼어요.", unmet: "아직 못 만난 생물은 등불을 끄고 기다리면 만날 수 있어요.", tank: "수족관으로", down: "다시 내려가기", other: "다른 바다",
  again: "다시 해 봤어요", kept: "먼저 적은 기록은 그대로 있어요.", filled: "노트의 빈칸을 채웠어요.", around: "바다로",
  lost: "이 휴대폰에 기록을 남기지 못했어요. 놀이는 이어서 할 수 있어요.", stale: "다른 화면에서 기록이 바뀌었어요. 게임을 새로 열어 주세요.",
});
// The dark window in the aquarium.
export const windowWord = "어두운 창";
export const film = Object.freeze({ ask: "불을 켜면 누가 보일까요?", dark: "불을 끄면 빛 무늬가 돌아와요.", nobody: "불을 끄면 안 보여요. 그래도 거기 있어요.", wait: "영상을 준비하고 있어요.", net: "인터넷 연결을 기다리고 있어요" });
