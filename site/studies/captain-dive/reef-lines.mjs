export const portraits = {
  kid: { name: "꼬마 선장", smile: "talk-smile.webp", curious: "talk-curious.webp" },
  grandpa: { name: "할아버지", radio: "talk-grandpa.webp" },
};

// Side, expression, text, optional speaker label and optional shot.
export const opening = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "제주도 바닷가에 사는 진이는 할아버지가 들려주는 바닷속 이야기를 제일 좋아했어요.", "제주 1장 · 할아버지의 바다", "shore"],
    ["left", "curious", "‘나도 물고기처럼 저 바위 밑으로 쏙 들어가 보고 싶다. 안에는 뭐가 있을까?’", "진", "wish"],
    ["right", "smile", "진아, 오늘부터 네가 이 배의 선장이다! 어디부터 가 볼까?"],
    ["left", "curious", "저기 까만 바위요! 물고기들이 왜 날마다 저기 모이는지 궁금해요."],
    ["right", "smile", "좋아, 꼬마 선장! 이 친구는 부이야. 네가 잠수할 때 배를 몰아 줄 로봇이란다.", null, "buoy"],
    ["left", "smile", "반가워, 부이! 우리 같이 바다를 탐험하자!", null, "buoy"],
    ["right", "smile", "내가 쓰던 바다 생물 노트도 챙겨 가렴."],
    ["left", "smile", "할아버지, 빈칸은 제가 채워도 돼요? 오늘 만난 물고기를 그릴래요!"],
    ["right", "smile", "그럼! 이제 그 노트는 네 거란다."],
    ["left", "curious", "그런데 물속에선 숨을 어떻게 쉬어요?"],
    ["right", "smile", "목걸이가 네 얼굴을 물방울로 감싸 줄 거야. 그 안에서 숨을 쉬면 돼."],
    ["left", "curious", "물고기도 물방울에 담아 데려와도 돼요?"],
    ["right", "curious", "제주 바다를 알리거나 줄어드는 물고기를 지킬 때만 데려오렴."],
    ["left", "smile", "네! 다른 물고기들은 노트에 그려 올게요."],
    ["right", "smile", "그래. 앞바다에 사는 물고기들을 모두 만나 보렴."],
    ["left", "smile", "드디어 물고기랑 같이 헤엄친다! 부이, 나 다녀올게!"],
  ],
};

export const giftCall = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "꼬마 선장, 잘 다녀왔니?"],
    ["left", "smile", "네! 앞바다 물고기들을 모두 만났어요. 이제 더 멀리도 가 보고 싶어요!"],
    ["right", "curious", "그 목걸이로 더 큰 물방울을 만들면 멀리까지 갈 수 있단다."],
    ["left", "curious", "그럼 저 감태숲 너머에도 가 볼 수 있어요?"],
    ["right", "curious", "그럼! 큰 물방울은 자꾸 위로 떠오르지만, 이젠 잘 다룰 수 있을 게다. 목걸이를 톡 눌러 보렴."],
    ["left", "smile", "와, 물방울이 커졌어요!"],
    ["right", "smile", "감태숲 너머에 사는 물고기들도 만나 보렴. 데려올 때는 이유를 잊지 말고."],
  ],
};
