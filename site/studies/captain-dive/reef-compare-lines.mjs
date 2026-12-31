// Chapter 3's talks, kept apart from the dive so the notebook of any page can replay them.
import { portraits } from "./reef-lines.mjs?v=kid71";
import { journeyKey } from "./reef-settings.mjs?v=kid71";

export const chapterNotebookKey = journeyKey + "-chapter-3-notebook";

const scene = lines => ({ left: portraits.kid, right: portraits.grandpa, lines });
export const request = scene([
  ["right", "smile", "꼬마 선장, 부탁이 하나 있단다."],
  ["left", "smile", "네, 할아버지! 뭔데요?"],
  ["right", "curious", "네가 본 하얀 바위가 마음에 걸리는구나. 예전에는 그곳에 감태숲이 있었단다."],
  ["left", "curious", "감태숲이요? 어떤 모습이에요?"],
  ["right", "curious", "감태는 바위에 붙어 자라는 갈색 바닷말이야. 키 큰 감태가 모이면 바닷속 숲처럼 보이지."],
  ["right", "curious", "갯바위는 바닷가에 드러난 바위야. 그 아래를 찍어서 내 그림 속 바위와 견주어 보렴."],
  ["right", "curious", "나는 이제 물에 들어갈 수 없으니, 네가 대신 살펴봐 주렴."],
  ["left", "smile", "네! 바위에 감태가 얼마나 남았는지 보고 올게요."],
]);
export const debrief = scene([
  ["right", "smile", "잘 다녀왔니? 바다는 어떻더냐?"],
  ["left", "curious", "갯바위 바로 아래는 달라졌어요. 감태가 거의 없고 바위가 하얬어요."],
  ["right", "curious", "그랬구나…. 내가 어릴 땐 거기가 가장 무성했는데."],
  ["left", "smile", "그래도 조금 더 나가면 감태숲이 그대로 있어요!"],
  ["right", "smile", "남아 있다니 다행이구나. 달라진 것도, 그대로인 것도 노트에 적어 두자."],
  ["left", "curious", "그런데 왜 달라졌을까요?"],
  ["right", "curious", "나도 궁금하단다. 이번엔 바위틈과 어린 물고기 떼도 살펴보렴. 메모에 없는 것을 발견하면 그것도 찍어 와 다오."],
]);
export const finale = scene([
  ["right", "smile", "자바리도 찍었구나. 바위틈에서 본 것부터 들려주겠니?"],
  ["left", "curious", "바위틈에 전복과 소라가 거의 없었어요."],
  ["left", "smile", "그래도 어린 물고기들이랑 자바리는 그대로 있었어요! 메모에 없는 산호도 찾았어요."],
  ["right", "smile", "달라진 것도, 그대로인 것도 다 귀한 기록이구나. 이 노트를 수족관에 걸어 두면 어떻겠니?"],
  ["left", "smile", "좋아요! 사람들도 이 바다를 보면 좋겠어요."],
]);
export const morgan = {
  left: portraits.kid, right: { name: "모건", radio: "talk-morgan.webp" },
  lines: [
    ["right", "curious", "안녕하세요, 꼬마 선장님. 저는 바다기억 연구소에서 감태를 연구하는 모건이에요."],
    ["left", "smile", "감태를 연구해요? 그럼 감태 박사님이네요!"],
    ["right", "smile", "좋아요, 감태 박사님! 이 바위 아래가 예전에 어땠는지 아는 사람이 드물어요. 할아버지 메모가 그걸 알려 주네요.", "감태 박사님"],
    ["left", "curious", "바위가 왜 하얗게 변했는지 아세요?"],
    ["right", "smile", "아직 다는 몰라요. 그래서 함께 알아보고 싶어요. 우리 같이 되살려 봐요.", "감태 박사님"],
    ["left", "smile", "네! 좋아요!"],
  ],
};
