// What is said and written in the first chapter of Yaeyama. Only what the survey of the species confirmed is written as
// a fact; what an animal does only for the sake of the game (a goatfish that looks about) is told nowhere.
// A line of talk: who says it, what, and for Nagi the face when it is not the calm one. The captain and his grandfather speak by radio, Nagi stands before him.
export const blueTalk = remembers => [
  ["nagi", "돌담 밖에 파란 물고기가 두 종류나 있어."],
  ["kid", remembers ? "제주에서 본 건 꼬리가 노랬는데, 얘도 그럴까?" : "둘 다 파랗네. 어떻게 구별하지?"],
  ["nagi", "산호 부스러기 사이에 숨은 애도 찾아봐. 꼬리를 잘 봐!"],
];
export const talks = Object.freeze({
  radio: [
    ["grandpa", "꼬마 선장, 여기가 야에야마란다. 제주보다 한참 남쪽에 있는 산호 바다지."],
    ["kid", "할아버지, 바다가 저만치 물러났어요!"],
    ["grandpa", "여름에는 이른 오후에 물이 크게 빠진단다. 걸어서 바다를 볼 수 있지. 산호는 살아 있으니 밟지 말고 돌아가렴."],
  ],
  arrive: [
    ["nagi", "안녕! 나는 나기야. 잔잔한 바다라는 뜻이야."],
    ["kid", "난 진이야. 제주에서 왔어."],
    ["nagi", "이 돌담 안에 물고기가 남아 있어. 같이 볼래?"],
    ["kid", "응! 여기 물고기도 내 노트에 그려도 돼?"],
    ["nagi", "그럼 한 마리씩 재고 적자. 우리도 그렇게 해."],
  ],
  coral: [
    ["nagi", "진, 이 산호는 무슨 색으로 보여?"],
    ["kid", "다음에 올 때도 이 색일까? 지금 그려 둘래."],
  ],
  getto: [
    ["nagi", "여기 좀 봐. 바닥이 붉지? 비가 많이 오면 밭의 흙이 바다로 흘러와.", "worried"],
    ["kid", "산호 위에도 쌓여?"],
    ["nagi", "응. 그래서 우리가 밭 둘레에 월도를 심어. 월도 줄이 빗물을 천천히 흐르게 하고 흙을 걸러 줘."],
    ["nagi", "구멍은 조그맣게 파. 많이 파면 흙이 흘러가거든."],
  ],
  gettoDone: [["grandpa", "바다를 돌보는 일이 밭에서 시작되는구나."]],
  clam: [
    ["nagi", "이건 대왕조개 무리의 어린 조개야. 많이 잡아서 줄어들었대. 그래서 다시 넣어 주고 있어."],
    ["kid", "손톱만 하네! 엄청 커져?"],
    ["nagi", "다 자라도 네 손보다 조금 커. 그렇게 크는 데 다섯 해도 더 걸린대. 얼마나 자랐는지 다음에 또 보자!"],
  ],
  blue: blueTalk(false),
  turtle: [["grandpa", "어린 푸른바다거북이구나. 쫓아가지 말고 기다려 보렴."]],
  tide: [["nagi", "물이 들어온다! 가만히 서 봐. 어린 독가시치 떼가 올 거야."]],
  end: [
    ["nagi", "요즘 물이 유난히 뜨거워. 산호 색이 조금 옅어진 것 같아.", "worried"],
    ["kid", "초여름에 그린 그림이랑 비교해 볼까?"],
    ["grandpa", "꼬마 선장, 그 그림을 잘 두렴. 이제 그 그림이 필요하겠구나."],
  ],
});
// Why the village lets a fish go along. The first time the rule itself is told before it.
export const village = "돌담 물고기는 마음대로 가져가면 안 돼. 어른들이 이 물고기는 너한테 맡겨도 된대.";
export const reasons = Object.freeze({
  goatfish: "돌담에 오는 물고기야. 바다 건너 사람들한테도 돌담 이야기를 들려줘.",
  porcupine: "제주에도 가시복이 있다며? 두 바다의 가시복을 나란히 보여 줘.",
  rabbitfish: "바닷속 풀밭에서 자라는 물고기야. 풀밭도 소중하다고 전해 줘.",
});
export const reasonTalk = (id, first) => [...(first ? [["nagi", village]] : []), ["nagi", reasons[id]]];

// One line of Nagi's over the sea, without stopping the game.
export const calls = Object.freeze({
  goatfish: "저기 모래가 뽀얗지? 수염촉수가 수염으로 먹이를 찾는 거야.",
});
// What the hand should do now, by the animal and what it is doing.
export const hints = Object.freeze({
  goatDig: "모래를 헤집어요. 지금 다가가요", goatLook: "고개를 들었어요. 멈춰요", goatBeside: "옆에 가만히 있어요",
  puffCalm: "천천히 다가가요", puffed: "몸을 부풀렸어요. 가만히 기다려요", puffBeside: "옆에 가만히 있어요",
  star: "불가사리 옆에 가만히 서요", nookHidden: "부스러기로 숨었어요. 멈춰서 기다려요", nookOut: "나왔어요. 가만히 있어요",
  damsel: "파란 물고기 옆을 따라가요", turtleShy: "거북이 멀어져요. 멈춰요", turtleWait: "멈춰서 기다려요",
  release: "물방울을 끌어 놓아줘요", bowl: "그릇을 위로 끌어 올려요", missed: "떼가 다시 모여요. 가만히 기다려요", resume: "여기를 눌러 이어 해요",
});

// The cards of the notebook. `latin` only where the name is one this game gave.
export const cards = Object.freeze({
  goatfish: { latin: "Parupeneus barberinus", text: "촉수 무리의 물고기예요. 수염으로 모래 속 먹이를 찾아요." },
  porcupine: { text: "놀라면 물을 들이켜 몸을 부풀려요. 제주 바다에도 살아요." },
  linckia: { text: "돌담 아래에서 만난 파란빛 불가사리예요. 들어 올리지 않고 눈으로 봤어요." },
  coelestis: { text: "꼬리 쪽에 노란빛이 돌아요. 바위 가까이에 작은 무리로 모여요." },
  cyanea: { latin: "Chrysiptera cyanea", text: "산호 부스러기와 가지 산호 곁에 살아요. 꼬리까지 파란 것은 수컷, 꼬리가 투명한 것은 암컷이에요." },
  turtle: { text: "얕은 바닷속 풀밭에서 풀을 뜯어요. 여름이면 어른 거북이 모래밭에 알을 낳으러 와요." },
  rabbitfish: { text: "초여름, 달이 거의 안 보이는 무렵 얕은 바다로 들어와요. 아직 은빛이고, 바닥에 자리 잡으면 얼룩무늬가 생겨요." },
  clam: { text: "손톱만 한 어린 조개예요. 다 자라도 15cm쯤이라 대왕조개 무리 가운데 가장 작아요." },
});
// Said on the sheet when an animal has been seen close.
export const seen = Object.freeze({
  coelestis: "이쪽은 꼬리가 노랗네요. 파랑돔이에요.",
  cyanea: "노란빛이 없어요. 파랑점자돔이에요!",
  linckia: "돌담 아래에 푸른불가사리가 있어요.",
  turtle: "거북이 앞을 지나갔어요!",
});
export const words = Object.freeze({
  place: "야에야마", home: "제주도로", note: "노트", write: "노트에 적기", look: "살펴보기", later: "다음에 하기", go: "계속하기",
  met: "만난 생물", unmet: "아직", carried: "함께 가는 물고기", noCarried: "마을이 맡긴 물고기가 여기에 모여요.",
  corals: "초여름의 산호", noCorals: "산호 색을 적으면 여기에 남아요.", clams: "어린 대왕조개", scenes: "장면 골라 다시 하기", around: "바다 둘러보기",
  season: "한 달쯤 지난 한여름", heat: "바닷물 30℃", over: "1장을 마쳤어요", next: "이제 유난히 뜨거운 한여름 이야기, 2장을 할 수 있어요.",
  againOver: "다시 해 봤어요", againNote: "먼저 적은 기록은 그대로 있어요.", lost: "이 휴대폰에 기록을 남기지 못했어요. 놀이는 이어서 할 수 있어요.",
  stale: "다른 화면에서 기록이 바뀌었어요. 게임을 새로 열어 주세요.",
  shoot: "사진 찍기", print: "푸른바다거북",
});
