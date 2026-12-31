export const plateTalk = remembers => [
  ["nagi", "산호가 알을 낳기 전에 받침을 놓자. 미리 허락도 받았어."],
  ["kid", remembers ? "제주에선 어린 감태를 심었는데, 여긴 왜 빈 받침을 놔?" : "그런데 왜 빈 받침을 놔?"],
  ["nagi", "어린 산호가 붙어 살 자리야. 가운데 다리를 아래쪽 받침의 구멍에 끼워 봐."],
];
export const talks4 = Object.freeze({
  village: [["nagi", "진, 오늘은 손발을 씻으며 바다에 고마워하고 건강을 비는 날이야."]],
  washed: [
    ["nagi", "아이들이 물고기를 보여 달래. 가만히 서 있으면 떼가 곁을 지나가."],
    ["kid", "저 노란 등에 검은 줄무늬! 제주에도 사는 해포리고기야!"],
    ["nagi", "노랑거북복은 저 바위 뒤를 돌아 나와. 놀라면 몸에서 독이 나오니까 눈으로만 보자."],
  ],
  measure: [["nagi", "열 개 가운데 넷이 자리를 잡았어. 껍데기의 가장 긴 쪽을 재 볼까?"]],
  spring: [["kid", "2.5cm야! 여름에는 1cm였는데 이만큼 자랐네."], ["nagi", "산호 그림도 한 장 더 그리자. 이번에는 봄이야."]],
  plates: plateTalk(false),
  gather: [["nagi", "비늘돔이 알을 낳으려고 모이는 중이야. 길을 막지 말자."]],
  moon: [["nagi", "등불을 가리고 기다리자. 달빛에 눈이 익으면 산호의 알이 보여."]],
  moonDone: [
    ["kid", "…눈이 거꾸로 내리는 것 같아."],
    ["nagi", "산호가 알을 낳는 밤은 일 년에 며칠뿐이야."],
    ["morgan", "하얘졌던 산호는 다음 해에 알을 적게 낳기도 한대요. 올해는 어떤지 함께 적어 봐요."],
  ],
  drift: [["nagi", "산호의 알이 분홍 띠가 됐어! 거품을 따라 먼저 가서 기다리자."]],
  driftDone: [
    ["nagi", "알에서 나온 어린 산호는 며칠 동안 떠다니다가 살 곳을 찾는대."],
    ["kid", "우리가 놓은 받침에도 어린 산호가 붙을까?"],
  ],
  summer: [["nagi", "봄에 놓은 받침을 할아버지가 바닷물 그릇에 담아 오셨어. 뒤집어서 밑면을 들여다볼래?"]],
  summerDone: [
    ["nagi", "받침마다 다 붙은 건 아니야. 크게 자라려면 몇 해가 걸려."],
    ["kid", "또 보러 올게. 그때도 적자."],
  ],
  end: [
    ["nagi", "진, 우리 노트를 한 쪽씩 바꿀까? 이건 내가 그린 우리 바다 산호야."],
    ["kid", "그럼 나기는 내가 그린 제주 감태를 가져. 물결에 살랑살랑 춤추는 거야."],
    ["nagi", "고마워! 노트를 펼치면 제주 바다도 볼 수 있겠네."],
    ["grandpa", "진아, 바다는 달라도 돌보는 마음은 같구나."],
  ],
});
export const cards4 = Object.freeze({
  sergeant: { text: "등이 노랗고 검은 줄이 있어요. 아이들과 기다리니 떼가 곁을 지나갔어요." },
  boxfish: { text: "몸이 네모난 상자 같아요. 놀라면 몸에서 독이 나와서, 떨어져서 가만히 봤어요." },
});
export const seen4 = Object.freeze({ sergeant: "해포리고기 떼가 지나갔어요!", boxfish: "노랑거북복이 나왔어요!" });
export const words4 = Object.freeze({
  captain: "꼬마 선장 진", start: "4장 시작하기", scenes: "4장 · 보름밤",
  season: "봄, 마을이 바다로 내려오는 날", heat: "바닷물이 24℃예요",
  plates: "5월, 보름을 앞둔 날", platesHeat: "산호가 알을 낳기 전에 받침을 놓아요",
  gather: "다음 날, 이른 아침", gatherHeat: "물이 가득 찬 바다예요",
  moon: "5월, 보름밤", moonHeat: "물이 가득 찬 밤이에요",
  summer: "석 달 뒤, 다시 여름", summerHeat: "물이 빠진 돌담으로 돌아왔어요",
  children: "물고기 보여 줘!", sheets: "산호 그림 네 장", spring: "봄",
  clams: (n, cm) => `봄에는 조개 ${n === 4 ? "네" : n} 개가 남았어요.${cm ? " 하나를 재 보니 " + cm + "cm였어요." : ""}`,
  placed: "산호가 찾아올 받침을 놓았어요.",
  gathered: "봄 아침, 비늘돔이 함께 솟아오르는 모습을 찍었어요.",
  spawned: "보름밤에 산호가 알을 낳는 모습을 봤어요.",
  found: "받침에서 새 산호 셋을 찾았어요.",
  gift: "나기에게 받은 한 쪽", caption: "야에야마의 산호 · 나기",
  over: "야에야마 이야기를 마쳤어요", seasons: "계절 고르기", palau: "팔라우로",
  kids: "아이들", rise: "함께 솟아오르는 비늘돔", rose: "비늘돔이 함께 솟아올랐어요!", roseNote: "봄이면 이른 아침마다 한자리에 모여요. 여러 마리가 함께 물 위쪽으로 솟구치며 알을 낳아요.",
  passed: n => `알이 곁을 지나갔어요. ${n} / 3`, overNote: "계절을 골라 야에야마 바다를 다시 볼 수 있어요.",
});
// What the strip says at the moment, while he is about it.
export const hints4 = Object.freeze({
  sergeantGo: "아이들 곁으로 가요", sergeantStill: "아이들 곁에 가만히 서 있어요", sergeantStay: "해포리고기 떼가 다가와요", sergeantShy: "해포리고기가 놀랐어요. 가만히 있어요",
  boxGo: "노랑거북복이 돌아 나올 자리로 먼저 가요", boxWait: "가만히 있으면 노랑거북복이 나와요", boxLook: "노랑거북복이 나왔어요! 눈으로만 봐요", boxShy: "노랑거북복이 놀랐어요. 앞쪽에서 기다려요",
  parrotAway: "비늘돔이 모이게 하얀 선 밖으로 나가요", parrotWait: "비늘돔이 모일 때까지 기다려요", parrotSoon: "비늘돔이 곧 함께 솟아올라요", parrotNow: "비늘돔이 솟아올라요! 사진을 찍어요",
  cover: "등불을 손으로 꾹 덮어요",
  driftLook: "거품이 흐르는 쪽을 봐요", driftGo: "알 띠보다 먼저 가서 기다려요", driftStay: "알 띠가 곁을 지나가요. 그대로 있어요", driftLate: "알 띠가 지나갔어요. 다음 길을 찾아요", driftHelp: "동그라미에서 알 띠를 기다려요",
});
