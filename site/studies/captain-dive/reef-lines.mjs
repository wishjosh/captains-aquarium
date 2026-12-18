export const portraits = {
  kid: { name: "꼬마 선장", smile: "talk-smile.webp", curious: "talk-curious.webp" },
  grandpa: { name: "할아버지", radio: "talk-grandpa.webp" },
};

// Each row gives the speaker, the left portrait and the exact spoken line.
export const opening = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "꼬마 선장, 내 말 들리니? 여기는 등대 집이다."],
    ["left", "smile", "네, 할아버지! 이 배, 정말 제가 타도 돼요?"],
    ["right", "smile", "그럼. 이제 네 배란다. 배에 내 도감도 있지?"],
    ["left", "curious", "어? 빈칸이 많아요."],
    ["right", "curious", "내가 다 채우지 못한 도감이란다. 나머지는 네가 채워 다오."],
    ["left", "curious", "제가요? 그런데 바닷속에서 숨은 어떻게 쉬어요?"],
    ["right", "curious", "목에 두른 장치가 물방울을 만들어 준단다. 그 안에서 숨을 쉬면 돼."],
    ["left", "curious", "물고기를 물방울에 담아 데려와도 돼요?"],
    ["right", "curious", "데려올 때는 이유가 있어야 한단다. 사람들에게 제주 바다를 알리거나, 줄어드는 물고기를 지키거나. 이유가 없으면 눈으로만 보렴."],
    ["left", "smile", "알겠어요! 그럼 누구부터 만나요?"],
    ["right", "smile", "먼저 바닷속에 익숙해져야 한단다. 앞바다에 사는 다섯 가지 물고기들을 만나 보겠니? 그러고 나면 더 많은 바다 생물을 만날 힘이 생길 거다."],
    ["left", "smile", "네, 다녀올게요!"],
  ],
};

export const giftCall = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "다섯 가지를 다 만나고 왔구나!"],
    ["left", "smile", "네! 이제 바닷속이 하나도 낯설지 않아요!"],
    ["right", "curious", "장하구나. 그만큼 익숙해졌으니, 네 장치도 이제 더 큰 물방울을 만들 거란다."],
    ["left", "smile", "와, 물방울이 커졌어요!"],
    ["right", "smile", "이제 감태숲 너머까지 갈 수 있단다. 그곳 물고기도 메모에 적어 두었으니, 가서 네 눈으로 보렴."],
  ],
};
