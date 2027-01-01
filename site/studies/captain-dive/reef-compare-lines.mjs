// Chapter 3's talks, kept apart from the dive so the notebook of any page can replay them.
import { portraits } from "./reef-lines.mjs?v=kid75";
import { journeyKey } from "./reef-settings.mjs?v=kid75";

export const chapterNotebookKey = journeyKey + "-chapter-3-notebook";

const scene = lines => ({ left: portraits.kid, right: portraits.grandpa, lines });
const photoRequest = sawMemo => scene([
  ["right", "smile", "꼬마 선장, 부탁이 하나 있단다."],
  ["left", "curious", "무슨 부탁인데요?"],
  ...(sawMemo ? [
    ["right", "curious", "내 노트에 그려 둔 갯바위가 기억나니? 바닷가에 드러난 바위 말이야."],
    ["left", "curious", "네! 노트엔 감태숲이 있는데 제가 본 바위는 하얬어요."],
    ["right", "curious", "그랬구나. 예전엔 그 아래에 감태가 빽빽했는데, 지금은 얼마나 남았을까?"],
  ] : [
    ["right", "curious", "내 노트에 그려 둔 갯바위가 있단다. 지금은 어떤 모습일까?"],
    ["left", "curious", "갯바위가 뭐예요?"],
    ["right", "smile", "바닷가에 드러난 바위야. 그 아래엔 긴 갈색 바닷말인 감태가 빽빽했지."],
  ]),
  ["left", "smile", "제가 사진을 찍어 볼게요! 할아버지 그림이랑 나란히 놓고 봐요."],
  ["right", "smile", "좋지! 갯바위 바로 아래랑 조금 더 먼 데도 찍어 주겠니?"],
  ["left", "curious", "두 군데 다 감태가 남아 있을까요?"],
]);
export const request = photoRequest(true);
const unseenRequest = photoRequest(false);
export const requestFor = sawMemo => sawMemo ? request : unseenRequest;
export const debrief = scene([
  ["right", "smile", "잘 다녀왔니? 바다는 어떻더냐?"],
  ["left", "curious", "갯바위 바로 아래는 달라졌어요. 감태가 거의 없고 바위가 하얬어요."],
  ["right", "curious", "그랬구나…. 내가 어릴 땐 거기가 가장 무성했는데."],
  ["left", "smile", "그래도 조금 더 나가면 감태숲이 그대로 있어요!"],
  ["right", "smile", "남아 있다니 다행이구나. 달라진 것도, 그대로인 것도 노트에 적어 두자."],
  ["left", "curious", "감태가 남은 데랑 사라진 데엔 사는 생물도 다를까요?"],
  ["right", "curious", "바위틈부터 볼까? 내 노트에 그때 본 걸 적어 놨단다."],
  ["left", "smile", "감태 사이에 어린 물고기들도 있는지 살펴볼게요!"],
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
    ["right", "smile", "그렇게 불러 줘요! 진이 찍은 사진이랑 할아버지 그림을 나란히 보니, 바위가 참 많이 달라졌네요.", "감태 박사님"],
    ["left", "curious", "바위가 왜 하얗게 변했는지 아세요?"],
    ["right", "smile", "아직 다는 몰라요. 그래서 함께 알아보고 싶어요. 우리 같이 되살려 봐요.", "감태 박사님"],
    ["left", "smile", "네! 좋아요!"],
  ],
};
