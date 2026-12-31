export const portraits = {
  kid: { name: "꼬마 선장", smile: "talk-smile.webp", curious: "talk-curious.webp" },
  grandpa: { name: "할아버지", radio: "talk-grandpa.webp" },
};

// Each row gives the speaker, the left portrait and the exact spoken line.
export const opening = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "꼬마 선장, 내 말 들리니? 여기는 등대 집이다."],
    ["left", "smile", "네, 할아버지! 이 배, 정말 제가 타도 돼요?"],
    ["right", "smile", "그럼. 이 친구는 부이야. 작은 로봇 선원이지. 네가 잠수하는 동안 배를 몰아 줄 거란다."],
    ["left", "smile", "반가워, 부이!"],
    ["right", "smile", "이제 네 배란다. 배에 내 바다 생물 노트도 있지?"],
    ["left", "curious", "어? 그림이 비어 있는 칸이 많아요."],
    ["right", "curious", "적어만 두고 다 채우지 못한 노트란다. 나머지는 네가 직접 보고 채워 다오."],
    ["left", "curious", "제가요? 그런데 바닷속에서 숨은 어떻게 쉬어요?"],
    ["right", "curious", "목에 건 물방울 목걸이 덕분이란다. 목걸이가 만든 물방울 안에서 숨을 쉬면 돼."],
    ["left", "curious", "물고기를 물방울에 담아 데려와도 돼요?"],
    ["right", "curious", "데려올 때는 이유가 있어야 한단다. 사람들에게 제주 바다를 알리거나, 줄어드는 물고기를 지키거나. 이유가 없으면 눈으로만 보렴."],
    ["left", "smile", "알겠어요! 그럼 누구부터 만나요?"],
    ["right", "smile", "먼저 바닷속에 익숙해져야 한단다. 앞바다에 사는 물고기들을 모두 만나 보겠니? 그러고 나면 더 많은 바다 생물을 만날 힘이 생길 거다."],
    ["left", "smile", "네, 다녀올게요!"],
  ],
};

export const giftCall = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "꼬마 선장, 잘 다녀왔니?"],
    ["left", "smile", "네! 앞바다 물고기들을 모두 만났어요. 이제 더 멀리도 가 보고 싶어요!"],
    ["right", "curious", "그래, 이제 알려 줄 때가 됐구나. 사실 그 목걸이는 더 큰 물방울도 만들 수 있단다."],
    ["left", "curious", "정말요? 왜 이제 알려 주세요?"],
    ["right", "curious", "큰 물방울은 둥둥 잘 떠서, 바닷속에 익숙해져야 다룰 수 있거든. 이제 너라면 할 수 있을 거다. 목걸이를 톡 눌러 보렴."],
    ["left", "smile", "와, 물방울이 커졌어요!"],
    ["right", "smile", "이제 감태숲 너머까지 갈 수 있단다. 그곳 물고기들도 만나 보렴. 데려올 때는 이유를 잊지 말고."],
  ],
};
