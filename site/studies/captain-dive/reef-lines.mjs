export const portraits = {
  kid: { name: "꼬마 선장", smile: "talk-smile.webp", curious: "talk-curious.webp" },
  grandpa: { name: "할아버지", radio: "talk-grandpa.webp" },
};

// Side, expression, text, optional speaker label and optional shot.
export const opening = {
  left: portraits.kid, right: portraits.grandpa, lines: [
    ["right", "smile", "제주도 바닷가에 사는 진이는 할아버지가 들려주는 바닷속 이야기를 제일 좋아했어요.", "제주 1장 · 할아버지의 바다", "shore"],
    ["left", "curious", "‘나도 물고기처럼 저 바위 밑으로 쏙 들어가 보고 싶다. 안에는 뭐가 있을까?’", "진", "wish"],
    ["right", "smile", "진아, 내 말 들리니? 여기는 등대 집이다."],
    ["left", "smile", "네, 할아버지! 정말 오늘부터 제가 이 배의 선장이에요?"],
    ["right", "smile", "그럼! 우리 꼬마 선장, 어디부터 가 보고 싶으냐?"],
    ["left", "curious", "저기 까만 바위요! 날마다 물고기들이 모여들거든요. 왜 꼭 저기만 모이는지 궁금해요."],
    ["right", "smile", "허허, 벌써 가 보고 싶은 곳을 정해 뒀구나."],
    ["left", "smile", "가 보고 싶은 데가 얼마나 많은데요!"],
    ["right", "smile", "그럼 선원이 있어야겠구나. 이 친구는 부이야. 네가 잠수하는 동안 배를 몰아 줄 로봇이란다.", null, "buoy"],
    ["left", "smile", "반가워, 부이! 우리 같이 바다를 탐험하자!", null, "buoy"],
    ["right", "smile", "진아, 배에 있는 노트도 한번 펼쳐 보렴."],
    ["left", "curious", "어? 제가 맨날 보던 할아버지의 바다 생물 노트잖아요!"],
    ["right", "curious", "그래. 제주 바다를 다니며 적어 뒀는데, 아직 그림을 못 그린 칸이 많단다."],
    ["left", "smile", "그럼 빈칸은 제가 채워도 돼요? 제가 새로 발견한 것도 적고요!"],
    ["right", "smile", "물론이지. 이제 그 노트는 네 거란다."],
    ["left", "curious", "그런데 바위 밑까지 잠수하면 숨은 어떻게 쉬어요?"],
    ["right", "curious", "목에 건 물방울 목걸이가 네 얼굴을 물방울로 감싸 줄 거야. 그 안에서 숨을 쉬면 돼."],
    ["left", "curious", "물고기를 물방울에 담아 데려와도 돼요?"],
    ["right", "curious", "데려올 때는 이유가 있어야 한단다. 사람들에게 제주 바다를 알리거나, 줄어드는 물고기를 지키거나. 이유가 없으면 눈으로만 보렴."],
    ["left", "smile", "알겠어요! 바위에 모인 물고기들부터 만나 볼래요."],
    ["right", "smile", "그래. 앞바다에 사는 물고기들을 모두 만나 보렴. 헤엄치기도 한결 익숙해질 거야."],
    ["left", "smile", "드디어 물고기랑 같이 헤엄칠 수 있겠네요! 부이, 나 다녀올게!"],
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
