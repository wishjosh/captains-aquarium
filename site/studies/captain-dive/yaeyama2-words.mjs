// What is said and written in the second chapter of Yaeyama. A line of talk is as in yaeyama-words.mjs; the captain too may
// have a face, "worried", with which he does not smile. Only what the survey confirmed is written as a fact on a card.
export const talks2 = Object.freeze({
  over: [
    ["kid", "어, 돌담이 물에 잠겼어!"],
    ["nagi", "지금은 물이 가득 찬 때야. 오늘은 헤엄쳐서 넘어갈 수 있어."],
    ["nagi", "그런데 요즘 물이 너무 뜨거워. 먼저 온도를 재 볼래?", "worried"],
  ],
  sawWhite: [
    ["kid", "저 산호는 왜 하얗지? 초여름에는 색이 있었는데."],
    ["nagi", "하얘진 산호가 생겼네. 아직 살아 있어. 만지지 말고 둘러보자.", "worried"],
  ],
  net: [
    ["nagi", "한 달 전에 넣은 어린 조개야. 이제 그물을 걷을 때가 됐어."],
    ["kid", "모두 잘 있을까?"],
  ],
  netDone: [
    ["kid", "빈 구멍도 있네.", "worried"],
    ["nagi", "어린 조개가 모두 살아남지는 못해.", "worried"],
    ["nagi", "남은 조개는 바위에 꼭 붙었어. 이제 그물이 없어도 쓸려 가지 않아."],
  ],
  thicket: [
    ["nagi", "산호가 하얘졌어도 물고기들은 찾아와. 산호 가지는 아직 물고기의 집이거든."],
    ["nagi", "여기 물고기는 잠깐 보고 놓아주자."],
  ],
  anemone: [
    ["nagi", "말미잘 속에 흰동가리가 살아. 두 가지가 저마다 다른 말미잘에 살아."],
    ["nagi", "너무 다가가면 싫어해. 조금 떨어져서 가만히 기다려 봐."],
  ],
  white: [["nagi", "초여름에 색을 적은 산호야. 지금은 어떤지 보자.", "worried"]],
  radio: [
    ["kid", "감태 박사님, 산호가 하얘졌어요!", "worried"],
    ["morgan", "산호 몸속에는 아주 작은 바닷말이 살아요. 산호의 색은 그 바닷말의 색이에요."],
    ["morgan", "물이 너무 뜨거우면 바닷말이 크게 줄어서 흰 뼈대가 비쳐 보여요."],
    ["kid", "그럼 죽은 거예요?", "worried"],
    ["morgan", "아직 살아 있어요. 물이 식고 바닷말이 다시 늘면 색이 돌아올 수 있어요."],
    ["nagi", "가을에 다시 와서 보자. 지금 적은 색이 있으니까 견줄 수 있어.", "worried"],
  ],
  storm: [
    ["grandpa", "배는 단단히 묶었단다. 오늘은 바다에 나가지 말고 여기서 기다리자꾸나."],
    ["kid", "산호는 괜찮을까요?", "worried"],
    ["nagi", "물통으로 보여 줄게. 위는 뜨거운 물, 아래는 찬물이야."],
  ],
  stormDone: [
    ["nagi", "태풍도 바다를 이렇게 저어 준대. 그래서 산호가 덜 힘들 수도 있대."],
    ["grandpa", "하지만 센 물결에 산호가 부러지고 돌담이 무너지기도 한단다."],
    ["kid", "태풍이 지나가면 보러 가요!"],
  ],
  wall: [
    ["kid", "돌담이 무너졌어!", "worried"],
    ["nagi", "태풍이 지나가면 이럴 때가 있어. 여긴 마을이 허락을 받아 고치는 돌담이야. 같이 쌓자!"],
    ["nagi", "큰 돌은 아래에, 작은 돌은 위에 놓아."],
  ],
  wallDone: [
    ["kid", "벌써 작은 물고기가 들어왔어!"],
    ["nagi", "돌담 틈에는 작은 생물이 모여들어."],
  ],
  lost: [
    ["nagi", "이 산호는 색이 돌아오지 않았어.", "worried"],
    ["kid", "…이 산호도 적어 둘게.", "worried"],
    ["nagi", "응. 돌아온 산호도, 돌아오지 못한 산호도 다 적자."],
  ],
  end: [
    ["kid", "내가 적은 산호는 색이 돌아왔어!"],
    ["nagi", "다 돌아온 건 아니야. 그래도 버텨 낸 산호가 이렇게 많아."],
    ["grandpa", "세 장의 그림이 있으니, 바다가 어떻게 달라졌는지 말해 줄 수 있겠구나."],
  ],
});
export const calls2 = Object.freeze({
  ahead: "나는 돌담 너머 산호 앞에서 기다릴게!",
  above: "우아, 돌담이 발아래로 지나가!",
  lost: "나는 산호 덤불 앞에 있을게!",
});
// What the hand should do now, by the animal and what it is doing.
export const hints2 = Object.freeze({
  idolFar: "산호 앞을 도는 깃대돔에게 가요", idolGo: "옆에서 같은 쪽으로 헤엄쳐요", idolBeside: "나란히 헤엄치고 있어요", idolShy: "멀어졌어요. 옆쪽으로 가요",
  peckNext: "반짝이는 자리로 먼저 가요", peckWait: "여기서 가만히 기다려요", peckNear: "곁에 왔어요. 가만히 있어요",
  cleanGuest: "손님이 떠날 때까지 기다려요", cleanSpot: "손님이 있던 자리에 가만히 서요", cleanHid: "숨었어요. 가만히 기다려요", cleanNear: "다가왔어요. 가만히 있어요",
  hostGo: "둥근 선 앞에서 멈춰요", hostWait: "선 밖에서 가만히 기다려요", hostLook: "얼굴을 내밀었어요. 사진을 찍어요",
  bars: "앞을 막아서요. 뒤로 물러나요", hides: "촉수 속으로 들어갔어요. 물러나요",
});
export const cards2 = Object.freeze({
  butterfly: { text: "바닥의 작은 먹이를 콕콕 쪼아 먹어요." },
  idol: { text: "두세 마리가 함께 다녀요. 등에 깃발처럼 긴 지느러미가 있어요." },
  cleaner: { text: "다른 물고기의 몸에 붙은 작은 벌레를 떼어 먹어요. 꼬리를 위아래로 흔들며 손님을 불러요." },
  clarkii: { text: "흰동가리는 자기 말미잘을 지켜요. 너무 다가가면 앞으로 나와 막아서요. 제주 바다에도 살아요." },
  ocellaris: { latin: "Amphiprion ocellaris", text: "몸이 까맣고 꼬리가 노란 쪽이 흰동가리, 온몸이 주황인 쪽이 주황 흰동가리예요. 저마다 다른 말미잘에 살아요." },
});
export const seen2 = Object.freeze({
  butterfly: "나비고기가 곁으로 왔어요!", idol: "깃대돔과 나란히 헤엄쳤어요!", cleaner: "청줄청소놀래기가 다가왔어요!",
  clarkii: "흰동가리가 얼굴을 내밀었어요!", ocellaris: "주황 흰동가리가 얼굴을 내밀었어요!",
});
export const words2 = Object.freeze({
  start: "2장 시작하기", scenes: "2장 · 하얘진 산호", scenes1: "1장 · 물 빠진 돌담",
  season: "한여름, 물이 가득 찬 낮", heat: "유난히 뜨거운 해예요",
  stormName: "며칠 뒤, 태풍이 와요", stormHeat: "오늘은 바다에 나가지 않아요",
  autumn: "태풍이 지나간 가을, 물이 빠진 낮", autumnHeat: "바닷물이 28℃로 내려갔어요",
  late: "한 달 뒤, 깊은 가을", lateHeat: "바닷물이 26℃예요",
  dip: "바닷물 온도 재기", early: "초여름", than: temp => `초여름에 적은 온도는 ${temp}℃였어요.`,
  times: Object.freeze({ 1: "초여름", 2: "한여름", 3: "가을" }), sheets: "산호 그림 세 장", pair: "산호 그림 두 장",
  clams: alive => `한 달 뒤 그물을 걷었어요. 조개 ${alive === 7 ? "일곱" : alive} 개가 바위에 붙어 있었어요.`, wall: "태풍에 무너진 돌담을 함께 쌓았어요.",
  over: "2장을 마쳤어요", next: "3장 ‘만타와 한밤의 돌담’은 준비하고 있어요.",
});
