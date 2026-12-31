import { portraits } from "./reef-lines.mjs?v=kid73";
const morgan = { name: "감태 박사님", radio: "talk-morgan.webp" };
const haenyeo = { name: "해녀 삼촌", radio: "talk-haenyeo.webp" };
const scene = (right, lines) => ({ left: portraits.kid, right, lines });
const r = (text, expression = "smile") => ["right", expression, text];
const l = (text, expression = "smile") => ["left", expression, text];
export const restoreTalk = {
  morgan: scene(morgan, [
    r("꼬마 선장님, 하얀 바위를 살펴봤어요. 큰 바닷말이 줄고, 딱딱한 바닷말이 바위에 얇게 붙어 있어요. 그래서 하얗게 보여요.", "curious"),
    l("큰 바닷말은 왜 줄었어요?", "curious"),
    r("바닷물이 따뜻해진 것도, 성게가 많이 먹는 것도 까닭일 수 있어요. 아직 더 알아보고 있어요. 우리는 되살릴 방법을 함께 찾아볼까요?", "curious"),
    l("네! 감태를 다시 심으면 돼요?"),
    r("심기 전에 자리부터 찾아야 해요. 감태는 모래가 아니라 단단한 바위에 붙어 살거든요.", "curious"),
    l("이 넓은 바다에서 어떻게 찾아요?", "curious"),
    r("이 바다를 가장 잘 아는 분께 여쭤봐요. 이번에는 부이도 함께 잠수하면 어때요?"),
    l("부이, 같이 가자!"),
  ]),
  haenyeo: scene(haenyeo, [
    r("네가 꼬마 선장이구나. 수족관에 걸린 노트, 우리도 보았단다."),
    l("정말요? 삼촌, 예전에는 감태가 어디에 많았어요?", "curious"),
    r("저 하얀 바위에 다섯 군데가 있었지. 우리가 바닷속에 들어가 일하던 자리란다.", "curious"),
    l("부이랑 같이 찾아볼게요!"),
    r("자리를 찾으면 성게는 우리가 거두마. 성게가 많으면 어린 감태를 많이 먹어 버리거든."),
  ]),
  found: scene(haenyeo, [
    r("다섯 자리를 다 찾았구나. 눈썰미가 좋네."),
    l("부이가 깜빡깜빡 알려 줬어요!"),
    r("이제 성게는 우리에게 맡기렴."),
  ]),
  grandpa: scene(portraits.grandpa, [
    r("해녀 삼촌들이 나섰으니 든든하구나. 이제 어린 감태를 키울 차례란다."),
    l("수족관에서 키워요?", "curious"),
    r("그래. 연구소에서 어린 감태를 보내 주었으니 잘 돌봐 주렴."),
  ]),
  report: scene(morgan, [
    l("우리가 심은 감태 사이로 작은 물고기가 들어갔어요! 다음에 와도 있을까요?", "curious"),
    r("궁금하네요! 감태가 자라서 숲이 될 때까지 어떤 물고기가 찾아오는지 자주 살펴봐요."),
    l("그럼 계속 보러 올래요."),
  ]),
  promise: scene(haenyeo, [
    r("우리도 물질하러 바다에 들어갈 때마다 들여다보마."),
    l("고맙습니다, 삼촌!"),
  ]),
};
export const restoreWords = {
  find: "빛나는 자리로 헤엄쳐요.",
  pushFlag: "깃발을 잡고 아래로 밀어요.",
  flagTip: "아래로 밀어요.",
  found: "다섯 자리를 찾았어요! 배로 돌아가요.",
  work: "해녀 삼촌들이 다섯 자리의 성게를 거두었어요.",
  grow: "꾹 눌러 물살을 알맞게 맞춰요.",
  letters: ["감태야, 바다에서도 잘 자라!", "나중에 꼭 숲이 되면 좋겠어요.", "꼬마 선장님, 부이, 힘내세요!"],
  grown: "여러 달이 지나 어린 감태가 바다로 갈 만큼 자랐어요.",
  fish: "작은 물고기가 찾아왔어요!",
  stay: "곁에서 멈추면 사진기를 들어요.",
  planting: "깃발로 가서 감태를 심어요.",
  press: "물살이 오면 꾹 눌러요.",
  helping: "부이가 같이 눌러 줘요.",
  photographed: "작은 물고기를 사진에 담았어요!",
  planted: "다 심었어요! 배로 돌아가요.",
  interlude: "시간이 흘렀어요. 감태가 잘 있는지 보러 가요.",
  revisit: "심은 감태를 살펴봐요.",
  return: "배로 돌아가요.",
  news: "꼬마 선장과 해녀 삼촌들의 이야기가 먼 곳까지 알려졌어요.",
  harbor: "할아버지의 큰 배를 고치겠다고 사람들이 포구로 모였어요.",
  title: "되살리는 바다",
  note: "하얀 바위 다섯 자리에 어린 감태를 심었다. 작은 물고기가 찾아왔다.",
  next: "다음 이야기: 더 먼 바다",
};
