export const portraits = {
  kid: { name: "꼬마 선장", smile: "talk-smile.webp", curious: "talk-curious.webp" },
  grandpa: { name: "할아버지", radio: "talk-grandpa.webp" },
};

// Each row gives the speaker, the left portrait and the exact spoken line.
export const opening = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "꼬마 선장, 내 말 들리느냐? 여기는 등대 집이다."],
    ["left", "smile", "네, 할아버지! 이 배, 정말 제가 타도 돼요?"],
    ["right", "smile", "그럼. 이제 네 배란다. 배 안에 내 도감도 있지?"],
    ["left", "curious", "어? 빈칸이 많아요."],
    ["right", "curious", "내가 다 채우지 못한 도감이란다. 나머지는 네가 채워 다오."],
    ["left", "curious", "제가요? 그런데 바닷속에서 숨은 어떻게 쉬어요?"],
    ["right", "curious", "목에 찬 장치가 물방울을 만들어 준단다. 그 안에서 숨을 쉬면 돼."],
    ["left", "smile", "와! 그럼 누구부터 만나요?"],
    ["right", "smile", "앞바다에는 일곱 가지 물고기가 산다. 먼저 다섯 가지를 만나고 오렴. 그러면 감태숲 너머에도 보내 주마."],
    ["left", "smile", "다녀올게요!"],
  ],
};

export const giftCall = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "다섯 가지를 다 만나고 왔구나!"],
    ["left", "smile", "네! 이제 감태숲 너머에도 갈 수 있어요?"],
    ["right", "curious", "그럼. 네 장치가 더 큰 물방울을 만들도록 고쳐 두었단다."],
    ["left", "smile", "와, 물방울이 커졌어요!"],
    ["right", "smile", "숲 너머 물고기도 메모에 적어 두었으니, 가서 네 눈으로 보렴."],
  ],
};
