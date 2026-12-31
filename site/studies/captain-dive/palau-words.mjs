// All that is said and written in Palau, but for the lines of the hand scenes themselves. Jin asks; Sils says a word or two and points; the grandmother
// speaks softly to the children; everyone else is polite. The lines name what is to be reached, never the answer first.
import { COUNTED } from "./palau-rules.mjs?v=kid73";

export const names = Object.freeze({ kid: "진", sils: "실스", grandma: "할머니", ranger: "레인저", researcher: "호수 연구자", fisher: "어부", morgan: "감태 박사님" });
const count = n => ["영", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][n] ?? n;
export const animals = n => n > 0 && n < 11 ? count(n) + " 마리" : n + "마리";

// `open`: before the scene, `done`: after it. A line is [who, words, face, pose]. A talk that depends on the record is a function of the day.
export const talks = Object.freeze({
  promise: {
    open: [
      ["morgan", "진, 팔라우에 도착했어요! 야에야마에선 계절이 바뀔 때마다 같은 곳을 찾아갔지요?"],
      ["kid", "네! 여기도 계절이 바뀌면 또 올까요?"],
      ["morgan", "여긴 오늘 밤에 다시 와 봐요. 참, 배에서 내리기 전에 할 일이 하나 있어요."],
      ["morgan", "이곳에 오는 사람은 모두 약속 글에 이름을 적어요. 팔라우 어린이들과 함께 쓴 글이에요."],
    ],
    done: [
      ["kid", "이름도 쓰고 주머니에 든 모래도 다 털었어요!"],
      ["morgan", "얕은 물에 누가 나와 있네요. 가서 인사해요."],
    ],
  },
  cucumber: {
    open: [
      ["grandma", "일찍 왔구나. 얘는 실스란다."],
      ["kid", "실스? 무슨 뜻이야?"],
      ["sils", "해.", "calm", "sky"],
      ["grandma", "바구니에 든 건 마을에서 기른 어린 해삼이란다. 살기 좋은 자리를 찾아 하나씩 놓아 보렴."],
    ],
    done: [
      ["kid", "다 어디 갔지? 방금 여기 있었는데!"],
      ["sils", "모래 속.", "smile", "water"],
      ["grandma", "금세 숨었구나. 밤에 다시 와 보렴."],
    ],
  },
  trail: {
    open: [
      ["sils", "저기.", "calm", "point"],
      ["kid", "저기 풀밭에 길이 있어? 누가 지나간 거야?"],
      ["sils", "듀공."],
      ["kid", "바다풀을 뜯으면서 지나간 길이구나. 어디까지 갔을까?"],
    ],
    done: [
      ["kid", "깊은 물로 갔나 봐. 못 만났네."],
      ["sils", "길은 만났어.", "smile"],
    ],
  },
  morning: {
    open: [
      ["ranger", "저는 해파리 호수를 지키는 레인저예요. 주머니를 비우고 장비도 씻고 들어가요."],
      ["ranger", "만지거나 데려가지 않고, 보기만 하기로 해요."],
      ["kid", "해파리들이 다 같은 쪽으로 가요! 어디 가는 거지?"],
      ["sils", "해.", "calm", "sky"],
    ],
    done: [
      ["kid", "다들 그늘 앞에서 멈췄어!"],
      ["sils", "그늘이니까.", "calm", "point"],
    ],
  },
  count: {
    open: [
      ["fisher", "저는 여기서 고기를 잡는 어부예요. 요즘 물고기가 줄어서 추장들과 의논했어요."],
      ["grandma", "오늘 해가 지면 이 자리의 고기잡이를 한동안 멈춘단다."],
      ["grandma", "팔라우 말로는 ‘불’이라고 한단다. 타는 불이 아니라, 바다를 쉬게 한다는 말이지."],
      ["kid", "바다도 쉬는 시간이 있네요!"],
      ["fisher", "쉬기 전의 모습을 적어 두려고 해요. 이마에 혹이 난 큰 놀래기를 세어 줄래요?"],
    ],
    done: day => [
      ["kid", day.counted < COUNTED ? `저는 ${animals(day.counted)}를 봤어요.` : `모두 ${animals(day.counted)}였어요!`],
      ["fisher", "고마워요. 오늘 진이 본 수를 적어 둘게요."],
      ["sils", "해파리들, 지금쯤 돌아섰겠다.", "calm", "sky"],
      ["kid", "안 보고도 알아?"],
      ["sils", "해가 꼭대기야.", "smile", "sky"],
    ],
  },
  whole: {
    open: day => [
      ["kid", day.scattered > 0 ? "아까는 떼가 흩어졌어. 이번에는 그대로 두고 세어 볼래." : "아직 못 센 물고기가 있을까? 이번엔 가만히 보고 셀래."],
      ["sils", "기다릴게."],
    ],
    done: [
      ["kid", "내가 지나간 줄도 모르나 봐!"],
      ["sils", "조용했어.", "smile"],
    ],
  },
  afternoon: {
    open: [
      ["ranger", "이제 해파리들이 돌아가고 있어요."],
      ["kid", "이번에는 틈이 없어! 어떻게 지나가지?"],
      ["sils", "같이 가.", "calm", "water"],
    ],
    done: [
      ["kid", "어느새 다 왔네."],
      ["sils", "응.", "smile"],
    ],
  },
  still: {
    open: [
      ["kid", "한 마리도 안 밀고 돌아올 수 있을까?"],
      ["sils", "해 봐."],
    ],
    done: [
      ["sils", "물이 조용했어.", "smile", "water"],
    ],
  },
  night: {
    open: [
      ["grandma", "해가 졌으니 이 자리는 이제 쉰단다. 배는 바깥에 대자꾸나."],
      ["kid", "실스, 낮에 본 물고기들은 다 어디 갔어?"],
      ["sils", "자고 있어."],
      ["kid", "그럼 지금은 누가 나와 있을까?"],
    ],
    done: [
      ["kid", "같은 자리인데 다른 바다 같아!"],
      ["sils", "밤이니까.", "calm", "sky"],
    ],
  },
  mandarin: {
    open: [
      ["sils", "작은 거."],
      ["kid", "작은 거? 어디에?"],
      ["sils", "산호 틈.", "calm", "water"],
    ],
    done: [
      ["kid", "이렇게 작은데 색이 이렇게 많아!"],
      ["sils", "천천히 봤으니까.", "smile"],
    ],
  },
  again: {
    open: [
      ["grandma", "새벽에 놓은 해삼을 보러 가자꾸나."],
      ["kid", "다 나와 있을까요?"],
      ["grandma", "가서 보자꾸나. 등불은 낮게 들렴."],
    ],
    // How many were seen is what the night gave, and no more is asked of it.
    done: day => [
      ...(day.seen ? [["kid", `${animals(day.seen)} 보였어요. ${day.seen < 8 ? "나머지는 어디 있을까요?" : "다 나와 있어요!"}`],
        ["grandma", day.seen < 8 ? "모래 속에 있는지, 멀리 갔는지 오늘은 알 수 없단다. 오늘 보인 수라고 적으렴." : "그렇구나. 오늘 보인 수라고 적으렴."]]
        : [["kid", "오늘은 한 마리도 보이지 않았어요."], ["grandma", "모래 속에 있을지도 모르지. 오늘 보인 수라고 적으렴."]]),
      ["sils", "또 보면 돼."],
    ],
  },
  swap: {
    open: [
      ["sils", "이거."],
      ["kid", "해파리 호수의 하루네! 그런데 밤 칸이 비었어."],
      ["researcher", "저는 이 호수에서 일하는 연구자예요. 밤에 세어 보니 해파리가 호수 곳곳에 있었어요."],
      ["researcher", "마지막 칸에 그려 볼래요?"],
    ],
    done: [
      ["researcher", "해파리가 호수에서 사라진 해도 있었어요. 호수 가장자리에 붙어 사는 2mm짜리 어린 해파리에서 다시 늘어났지요."],
      ["kid", "또 사라질 수도 있어요?"],
      ["researcher", "그래서 달마다 보러 와요."],
      ["sils", "이건 물 시계네.", "smile"],
      ["kid", "응, 야에야마의 물때야. 너는 해, 나는 물이다!"],
    ],
  },
  dawn: {
    open: [
      ["grandma", "저기 보렴. 이마가 불룩한 비늘돔들이 모여드는구나."],
      ["kid", "고기잡이를 쉬어서 모인 거예요?"],
      ["grandma", "아니란다. 원래 이맘때 모이는 물고기야. 우리는 비켜 주는 거란다."],
    ],
    done: [
      ["sils", "지금쯤 떠났겠다.", "calm", "sky"],
      ["kid", "해파리?"],
      ["sils", "응.", "smile"],
      ["kid", "해가 떴으니까 벌써 출발했겠다!"],
    ],
  },
});
// After the last scene: a picture comes from Dr Morgan.
export const last = Object.freeze({
  open: [["morgan", "진, 잘 잤어요? 사진 한 장을 보낼게요."]],
  done: [
    ["kid", "어젯밤 하늘이랑 똑같네요!"],
    ["morgan", "하늘이 아니에요. 누군가의 옆구리랍니다. 만나러 가려면 3월까지 기다려야 해요."],
    ["morgan", "그동안 별이 하나도 없는 바다에 가 볼래요?"],
    ["kid", "별이 없으면 깜깜하잖아요."],
    ["morgan", "거기서는 생물이 빛나요."],
  ],
  photo: "하얀 점무늬",
  // The deepest sea waits between Palau and the one of March. Whoever goes on without it finds it among the seas at any time.
  offer: "별이 하나도 없는 바다에 갈까요?", go: "가 볼래요", march: "3월로 가요", later: "나중에 갈래요",
});

// What to do now: [before the opening talk, after it].
export const tasks = Object.freeze({
  promise: ["도착의 약속을 들어요", "도착의 약속에 이름을 적어요", "팔라우에 오는 사람은 모두 이름을 적어요."],
  cucumber: ["물가의 두 사람에게 가요", "어린 해삼을 모래에 놓아요", "마을에서 기른 어린 해삼을 바다풀밭에 놓아주는 날이에요."],
  trail: ["실스가 가리키는 곳으로 가요", "듀공이 지나간 길을 따라가요", "듀공이 바다풀을 뜯고 지나간 자리가 길로 남았어요."],
  morning: ["해파리 호수로 가요", "건너편 나루까지 가요", "아침에는 황금해파리들이 해를 따라가요."],
  count: ["실스에게 가요", "이마에 혹이 난 큰 놀래기를 세요", "바다가 쉬기 전의 모습을 적어 두려고 해요."],
  whole: ["실스에게 가요", "떼를 흩뜨리지 않고 세요", "떼가 그대로 있으면 물고기가 더 잘 보여요."],
  afternoon: ["해파리 호수로 가요", "해 쪽 나루로 돌아가요", "오후에는 황금해파리들이 서쪽으로 돌아가요."],
  still: ["해파리 호수로 가요", "한 마리도 밀지 않고 돌아가요", "이루면 노트의 호수에 잔잔한 물결이 그려져요."],
  night: ["실스에게 가요", "밤의 산호초를 둘러봐요", "낮 물고기가 들어간 자리에 밤 물고기가 나와요."],
  mandarin: ["실스에게 가요", "산호 틈의 만다린피시를 찾아요", "해가 지면 산호 틈에서 나와요."],
  again: ["할머니에게 가요", "새벽에 놓은 해삼을 찾아요", "새벽에 모래로 숨은 해삼들이에요."],
  swap: ["실스에게 가요", "실스와 노트 한 쪽을 바꿔요", "실스는 해를 읽고, 진은 물때를 읽어요."],
  dawn: ["배 앞쪽으로 가요", "쉬는 바다를 바라봐요", "해가 뜨면 하루가 한 바퀴를 다 돌아요."],
  done: ["다른 바다에도 가 봐요", "다른 바다에도 가 봐요", "노트에서 하고 싶은 장면을 다시 할 수 있어요."],
});
// A challenge is offered once, and may be done later from the notebook.
export const offers = Object.freeze({
  trail: ["듀공의 길을 따라가 볼까요?", "따라가 볼래요"], whole: ["떼를 흩뜨리지 않고 세어 볼까요?", "세어 볼래요"],
  still: ["한 마리도 밀지 않고 돌아가 볼까요?", "해 볼래요"], mandarin: ["만다린피시를 찾아볼까요?", "찾아볼래요"],
});
export const times = Object.freeze({ dawn: "새벽", sunrise: "해가 떠요", morning: "아침", noon: "한낮", afternoon: "늦은 오후", dusk: "해가 진 뒤", night: "밤" });
export const places = Object.freeze({ boat: "배 위", meadow: "바다풀밭", lake: "해파리 호수", reef: "바깥 산호초", inner: "안쪽 산호", outer: "쉬는 바다의 바깥" });

// The cards. `text`: what is known of each; what the count of the day was comes from the record.
export const cards = Object.freeze({
  cucumber: { latin: "Holothuria scabra", text: "어릴 때는 모래 속에 숨어 지내는 때가 많아요. 모래를 먹고, 먹을 것을 골라낸 뒤 다시 내보내요." },
  dugong: { latin: "Dugong dugon", text: "바다풀을 뜯으며 지나가면 풀밭에 구불구불한 길이 남아요. 오늘은 몸 대신 지나간 길을 만났어요." },
  golden: { latin: "Mastigias papua etpisoni", text: "해를 따라 헤엄치고, 나무 그늘 앞에서 멈춰요. 이 무리는 이 호수에만 살아요." },
  moonjelly: { latin: "Aurelia sp.", text: "하얗고 둥근 해파리예요. 황금해파리와 달리 해를 따라 호수를 건너지 않아요." },
  anemone: { latin: "Entacmaea medusivora", text: "호숫가 그늘에 붙어 살아요. 팔에 닿은 해파리를 먹어요." },
  snapper: { latin: "Lutjanus bohar", text: "몸이 붉은 큰 돔이에요. 보름 직전 이른 아침에는 수천 마리가 모이기도 해요." },
  wrasse: { latin: "Cheilinus undulatus · 팔라우 말로 maml", text: "다 자라면 이마에 큰 혹이 생겨요. 몸길이가 1m를 넘어요. 팔라우에서 보호하는 물고기예요." },
  soldier: { latin: "Myripristis murdjan", text: "눈이 아주 커요. 낮에는 틈에 있다가, 밤이 되면 나와요." },
  mandarin: { latin: "Synchiropus splendidus", text: "손가락만 한 물고기예요. 그림보다 훨씬 작아요. 해가 지면 산호 틈에서 나와요." },
  bumphead: { latin: "Bolbometopon muricatum · 팔라우 말로 kemedukl", text: "달이 없는 무렵의 이른 아침에 떼로 모여요. 몸길이가 1m를 넘어요. 팔라우에서 보호하는 물고기예요." },
});

export const words = Object.freeze({
  place: "팔라우", note: "노트", met: "만난 바다 생물", unmet: "아직 못 만남", scenes: "장면 골라 다시 하기", close: "닫기", go: "가 볼래요", later: "다음에 하기", write: "노트에 적기",
  lake: "실스의 해파리 호수", lakeEmpty: "호수에 다녀오면 때마다 해와 해파리 떼의 자리가 그려져요.", promise: "도착의 약속", kept: "팔라우에서 한 일", challenges: "이룬 도전",
  cells: { morning: "아침", noon: "한낮", afternoon: "늦은 오후", night: "밤" },
  drawn: { morning: "호수에 아침을 그렸어요", noon: "호수에 한낮을 그렸어요", afternoon: "호수에 늦은 오후를 그렸어요" }, metOne: "노트에 새로 적었어요", won: "노트에 표시가 생겼어요",
  marks: { trail: "듀공의 길을 끝까지 따라갔어요", whole: "떼를 흩뜨리지 않고 세었어요", still: "한 마리도 밀지 않고 돌아왔어요", mandarin: "만다린피시를 찾았어요" },
  stirred: "물결이 크면 해파리들이 밀려나요", calm: "손을 떼면 물이 잔잔해져요", crossed: "호수를 건넜어요", pushed: "물결에 밀린 해파리가 있었어요. 다시 해 볼까요?", retry: "다시 해 볼래요",
  shut: "이 도전은 하루를 마친 뒤 노트에서 할 수 있어요.",
  lost: "이 휴대폰에 기록을 남기지 못했어요. 놀이는 이어서 할 수 있어요.", stale: "다른 화면에서 기록이 바뀌었어요. 게임을 새로 열어 주세요.",
  over: "팔라우의 하루", next: "‘다른 바다’에서 가고 싶은 바다를 고를 수 있어요. 노트에서 하루를 다시 볼 수도 있어요.", around: "바다 둘러보기", home: "제주도로", back: "오키나와로",
  againOver: "다시 해 봤어요", againNote: "먼저 적은 기록은 그대로 있어요.", filled: "노트의 빈칸을 채웠어요.", resume: "여기를 눌러 이어 해요",
  ask: "이름을 적을까요?",
  placed: n => `어린 해삼 ${animals(n)}를 바다풀밭에 놓았어요.`,
  counted: n => `바다가 쉬기 전, 큰 놀래기를 ${animals(n)} 세었어요.`,
  seen: n => n ? `그날 밤에 보인 해삼은 ${animals(n)}예요. 나머지는 모래 속에 있을지도 몰라요.` : "그날 밤에는 해삼이 보이지 않았어요. 모래 속에 있을지도 몰라요.",
  seenAll: "그날 밤에 여덟 마리가 다 보였어요.",
});
