// Every line of the scenes beside the whale shark of Ningaloo.
export const words = Object.freeze({
  leave: "돌아가기", sea: "화면을 밀어 고래상어 옆에서 헤엄쳐요.",
  blocked: "고래상어가 지나갈 길이에요.",
  // The first time the band lights up it is told what it means, later only how the whale shark feels.
  band: "물결 띠가 밝아지면 너무 가까운 거예요.", close: "너무 가까워서 불편해해요.",
  lost: "쉬고 있으면 배가 와요.", slide: "화면을 밀면 함께 갈 수 있어요.", restBoat: "손을 떼면 배가 데려다줘요.",
  morning: "다른 날 아침", kept: "본 것은 그대로 남아 있어요.",
  // The first meeting.
  first: {
    name: "고래상어와 처음 헤엄치기", kept: "본 것", start: "고래상어와 나란히 헤엄쳐 봐요.",
    seen: { eye: "고래상어가 이쪽을 봐요.", gill: "아가미구멍이 한쪽에 다섯 개예요.", spots: "하얀 점이 별자리 같아요.", remora: "빨판상어가 붙어 다녀요.", scar: "꼬리에 다 나은 흉터가 있어요.",
      fish: "노란 어린 물고기가 있어요.", other: "이쪽은 무늬가 달라요." },
    lookTail: "꼬리 쪽에는 뭐가 있을까요?", lookOther: "반대쪽도 볼까요?", lookHead: "머리 쪽에는 뭐가 있을까요?", onward: "고래상어가 먼저 앞으로 가요.",
    names: { eye: "눈", gill: "아가미구멍", spots: "점무늬", remora: "빨판상어", scar: "꼬리의 흉터", fish: "노란 어린 물고기", other: "반대쪽 점무늬" },
  },
  // The picture of its left side.
  left: {
    name: "왼쪽 옆구리 사진 찍기", start: "조이의 달력에 붙일 왼쪽 옆구리를 찍어요.", camera: "사진기 들기",
    how: "사진기를 꾹 눌러 들고, 떼면 찍혀요.",
    clue: "앞을 가로지르면 고래상어의 길을 막아요.", way: "꼬리 뒤로 크게 돌면 왼쪽이에요.", arrived: "이쪽이 왼쪽 옆구리예요.",
    right: "이쪽은 오른쪽 옆구리예요.",
    from: { side: "무늬가 또렷해요.", half: "무늬가 다 들어오지 않았어요.", head: "머리 쪽에서 비스듬히 봤어요.", tail: "꼬리 쪽에서 비스듬히 봤어요.", far: "멀어서 무늬가 작아요." },
    more: "더 찍어도 되고, 골라도 돼요.", choose: "사진 고르기", which: "조이에게 어느 사진을 줄까요?", give: "이 사진 주기", back: "더 찍기",
    wrongSide: "달력에는 왼쪽 옆구리가 붙어 있어요.", keptPhotos: "찍은 사진은 그대로 있어요.",
  },
  // The farewell.
  farewell: {
    name: "깊은 바다로 가는 고래상어와 헤엄치기", start: "깊은 바다로 가는 고래상어를 만났어요.", photo: "감태 박사님이 보낸 사진",
    whale: "멀리 혹등고래가 지나가요.", krill: "크릴을 만나 입을 벌렸어요.", near: "고래상어가 이쪽으로 다가와요.",
    clue: "받은 사진을 옆구리에 대 볼까요?", matched: "감태 박사님 사진 속 고래상어예요!", known: "받은 사진과 무늬도 흉터도 같아요!",
    bow: "고래상어가 깊은 바다로 가려고 해요.", hand: "보내 주고 싶을 때 손을 떼요.",
  },
  // The same way in the evening, with a band that cannot be seen.
  quiet: {
    name: "저녁 바다에서 물결 띠를 밝히지 않고 헤엄치기", start: "저녁이라 물결 띠가 보이지 않아요.", then: "띠를 밝히지 않고 함께 가 봐요.",
    bow: "고래상어가 깊은 바다로 가려고 해요.", hand: "보내 주고 싶을 때 손을 떼요.",
    dark: "물결 띠가 한 번도 밝아지지 않았어요.", lit: many => `물결 띠가 ${["", "한", "두", "세", "네", "다섯"][many] ?? many} 번 밝아졌어요.`,
  },
});

// ---- The season round the scenes: the talks, what to do now, the notebook. The lines the other scenes say themselves are in files of their own ----
// Jin and Joey speak as children do, and Joey's lines end in short questions, until the farewell. The ranger, the guide and the doctor are polite;
// the volunteer speaks softly. A line is [who, words, face]. What is known of the whale sharks and what nobody knows are kept apart in all of them.
export const names = Object.freeze({ kid: "진", joey: "조이", ranger: "레인저", volunteer: "거북 자원봉사자", morgan: "감태 박사님", pilot: "비행기 조종사" });

// `open`: before the scene, `done`: at its end. A talk that depends on what came of the scene is a function of the season as it is kept then.
export const talks = Object.freeze({
  tracks: {
    open: [
      ["joey", "네가 진이지? 나는 조이. 쉿, 저 소리 들려?"],
      ["kid", "모래 뿌리는 소리 같아. 누구야?"],
      ["volunteer", "알을 낳은 거북이 모래를 덮고 있단다. 불은 켜지 말고 들어 보렴."],
    ],
    done: [
      ["volunteer", "이 철에 가장 늦게 생긴 둥지구나. 두 달쯤 지나면 새끼들이 나올 거란다."],
      ["joey", "그럼 우리가 지켜볼까? 다음 달에도 올 거지?"],
      ["kid", "응! 어떻게 되는지 보고 싶어."],
    ],
  },
  loggerhead: {
    open: [
      ["joey", "진, 자국 하나가 다르게 생겼어. 누가 남겼을까?"],
      ["kid", "거북 자국이 아니야?"],
      ["volunteer", "이것도 거북이 지나간 자국이란다. 두 자국이 어떻게 다른지 볼래?"],
    ],
    done: [
      ["kid", "붉은바다거북은 앞발을 하나씩 미는구나!"],
      ["joey", "못 만났는데 어떤 거북인지 안 거야?"],
      ["volunteer", "그래서 아침마다 자국을 적는단다."],
    ],
  },
  slow: {
    open: [
      ["joey", "오늘은 물이 왜 이렇게 뿌예?"],
      ["kid", "산호가 알을 낳았구나! 야에야마에서 본 적 있어."],
      ["ranger", "맞아요. 이 무렵에는 물에 떠다니는 작은 생물이 늘어나요."],
      ["ranger", "물 아래에도 누가 있어요. 천천히 가 주세요."],
    ],
    done: [
      ["pilot", "큰 그림자 하나, 북쪽으로 천천히!"],
      ["joey", "들었어? 비행기에서도 보일 만큼 큰 게 누굴까?"],
      ["kid", "고래상어다!"],
    ],
  },
  first: {
    open: [
      ["ranger", "머리와 몸에서는 3m, 꼬리에서는 4m 떨어져 주세요. 앞길도 비워 주고요."],
      ["kid", "고래상어가 불편하면 어떻게 알아요?"],
      ["ranger", "눈을 굴리거나 몸을 기울여요. 그러면 먼저 보내 주세요."],
      ["joey", "진, 어디부터 볼 거야?"],
    ],
    done: [
      ["joey", "어땠어? 얼마나 컸어? 고래상어도 너를 봤어?"],
      ["kid", "엄청 컸어! 그리고 나를 보는 것 같았어."],
      ["joey", "그래서, 그 고래상어는 누구야?"],
      ["kid", "누구냐고? 한 마리씩 구별할 수 있어?"],
    ],
  },
  nestcheck: {
    open: [
      ["joey", "벌써 한 달이 지났네. 그동안 누가 다녀갔을까?"],
      ["kid", "멀리서 봐도 알 수 있어?"],
      ["joey", "모래에 다 남아 있잖아. 뭐부터 읽을래?"],
    ],
    done: [
      ["kid", "내 발자국이 없어졌어."],
      ["joey", "젖은 모래로 걸으면 파도가 지워 줘. 그러면 새끼거북이 발자국에 빠지지 않겠지?"],
    ],
  },
  left: {
    open: [
      ["joey", "내 달력에 붙일 사진이 필요해. 왼쪽 옆구리를 찍어 줄래?"],
      ["kid", "왜 왼쪽이야?"],
      ["joey", "다들 왼쪽을 찍어 두었거든. 같은 쪽이라야 견줄 수 있지 않아?"],
      ["joey", "가까이 말고, 똑바로 옆에서. 그리고 한 장만 골라. 할 수 있지?"],
    ],
    done: season => season.chosen?.straight < .8 ? [
      ["joey", "이것도 멋진데, 무늬는 반쯤만 보인다. 그래도 벽에 붙여도 돼?"],
      ["kid", "응. 이걸로도 누군지 알 수 있어?"],
      ["joey", "해 볼까? 내 방으로 가자."],
    ] : [
      ["joey", "우아, 무늬가 다 보여! 이거 내가 가져도 돼?"],
      ["kid", "응! 이제 누군지 알 수 있어?"],
      ["joey", "궁금하지? 내 방으로 가자."],
    ],
  },
  calendar: {
    open: [
      ["joey", "여기가 내 방이야. 벽이 좀 복잡하지?"],
      ["kid", "이게 다 고래상어야?"],
      ["joey", "응, 여러 해 모은 사진이야. 네가 만난 고래상어도 여기 있을까?"],
    ],
    done: [
      ["kid", "어? 두 해 전 사진이 없네. 그땐 안 왔나?"],
      ["joey", "왔는데 우리가 못 봤을 수도 있잖아."],
      ["kid", "그럼 올해는 올까?"],
      ["joey", "글쎄. 난 혹시나 해서 자꾸 바다를 보게 돼."],
    ],
  },
  bundle: {
    open: [
      ["joey", "이 뭉치는 나도 아직 못 풀었어. 같이 볼래?"],
      ["kid", "이번에도 옆구리 무늬를 비교해 볼까?"],
    ],
    done: [
      ["kid", "또 한 마리의 달력이 생겼다!"],
      ["joey", "번호를 적어 둘게. 내년에도 알아볼 수 있겠지?"],
    ],
  },
  hatch: {
    open: [
      ["volunteer", "오늘 밤인가 보구나. 떨어져서 조용히 보렴."],
      ["joey", "사진기 불빛도 안 되죠?"],
      ["volunteer", "그렇단다. 달빛이면 충분하지."],
    ],
    done: [
      ["kid", "다들 어디까지 갈까요?"],
      ["volunteer", "그건 우리도 모른단다."],
      ["joey", "쟤들도 나중에 여기로 돌아올까요?"],
      ["volunteer", "아주 오래 걸릴 거야. 그때 네가 확인해 주렴."],
    ],
  },
  farewell: {
    open: [
      ["ranger", "산호초 바깥, 바다가 깊어지는 곳이에요. 이맘때가 지나면 고래상어가 잘 보이지 않아요."],
      ["joey", "진, 저 아래 누가 있어. 누굴까?"],
      ["kid", "옆에 가서 보고 올게!"],
    ],
    // Joey has let the camera down and asks nothing.
    done: [
      ["kid", "사진은 찍었어?", "quiet"],
      ["joey", "아니. 그냥 봤어.", "quiet"],
      ["kid", "어디로 가는 걸까?", "quiet"],
      ["joey", "모르겠어.", "quiet"],
    ],
  },
  quiet: {
    open: [
      ["joey", "해마다 오던 고래상어도 이제 깊은 바다로 가나 봐. 배웅하러 갈래?"],
      ["kid", "응. 꼬리가 어느 쪽으로 움직이는지 보면서 천천히 갈래."],
    ],
    done: [
      ["kid", "잘 가!"],
      ["joey", "내년에도 올까?"],
    ],
  },
  sunset: {
    open: [
      ["joey", "진, 노트 한 쪽 바꿀래? 나는 아직 아무도 모르는 것 세 가지를 적었어."],
      ["kid", "아무도 몰라? 박사님도?"],
      ["joey", "응. 그러니까 더 궁금하지 않아?"],
    ],
    done: [
      ["morgan", "진, 여기 오는 고래상어는 대부분 어린 수컷이에요."],
      ["joey", "그럼 다 큰 암컷은 어디 있어요?"],
      ["morgan", "태평양 건너 갈라파고스에는 커다란 암컷이 지나가는 섬이 있어요. 왜 그곳을 지나는지는 아직 몰라요."],
    ],
  },
});
// Said in the middle of a scene, while it waits. By the scene and the moment it names.
export const moments = Object.freeze({
  tracks: {
    day: [
      ["volunteer", "거북은 바다로 돌아갔단다. 밤사이 누가 다녀갔는지는 모래에 남아 있지."],
      ["joey", "이 가운데 알을 낳고 간 자국은 어느 걸까?"],
      ["volunteer", "다 읽은 자국은 발로 그어 두렴. 내일 온 사람이 또 세지 않게 말이야."],
    ],
    nest: [
      ["joey", "찾았다! 이 아래에 알이 몇 개나 있을까?"],
      ["volunteer", "파 보지는 않는단다. 막대로 자리만 적어 두렴."],
    ],
  },
  nestcheck: {
    crab: [
      ["kid", "달랑게가 둥지를 파면 어떡해?"],
      ["joey", "쫓아내지는 않고 적어 둬. 게도 여기 살잖아, 그렇지?"],
    ],
  },
  calendar: {
    visitor: [
      ["kid", "흉터는 늘었는데 무늬는 그대로야!"],
      ["joey", "그래서 누군지 알 수 있는 거야. 하나 더 해 볼래?"],
    ],
    photo: [
      ["kid", "이건 감태 박사님이 보내 주신 사진이야."],
      ["joey", "어? 이 무늬, 내 벽에서 본 것 같지 않아?"],
    ],
  },
  hatch: {
    first: [
      ["kid", "바다로 안 가고 저쪽으로 가요!"],
      ["volunteer", "새끼거북은 밝은 쪽으로 간단다. 야영지에 등불이 남아 있구나."],
      ["kid", "들어서 바다에 놓아 주면 안 돼요?"],
      ["volunteer", "손대지 않아도 어두워지면 스스로 간단다."],
    ],
  },
  sunset: {
    given: [
      ["joey", "이건 만타네! 만타도 무늬로 알아봐?"],
      ["kid", "응, 배에 난 무늬로."],
      ["joey", "그럼 또 누구를 무늬로 알아볼 수 있어?"],
    ],
    pasted: [
      ["joey", "다음 해 칸에는 뭐가 들어갈까?"],
      ["kid", "모르니까 비워 둘래."],
    ],
  },
});
// Said while the scene goes on: one line in a corner, and nobody has to press it away.
export const asides = Object.freeze({
  slow: { dugong: trail => ["kid", trail ? "진짜 듀공이다! 팔라우에서는 지나간 길만 봤는데." : "듀공이다! 풀밭에 길이 생기고 있어!"] },
  hatch: { lampJoey: ["joey", "앗, 내 등불도 켜져 있었네!"] },
  farewell: { known: ["kid", "네가 그 고래상어구나. 올해는 왔네!"] },
});
// Before the first scene, off the coast: whom the picture shows. Whoever has been down in the trench gets one line more.
export const prologue = Object.freeze({
  open: [
    ["morgan", "진, 제가 보낸 사진은 잘 가지고 있지요?"],
    ["kid", "네! 이제 누구 옆구리인지 알려 주실 거예요?"],
    ["morgan", "고래상어예요. 세상에서 가장 큰 물고기랍니다."],
    ["morgan", "닝갈루에는 해마다 3월이면 고래상어가 와요. 하지만 이 사진 속 고래상어가 올해도 올지는 아무도 몰라요."],
  ],
  photo: "하얀 점무늬의 주인", land: "이듬해 3월, 배가 닝갈루의 붉은 땅 앞에 닿았어요.", trench: "진은 사진을 다시 꺼내요. 깊은 바다에서 올라온 밤에 하늘에 대어 보았던 그 사진이에요.", go: "닝갈루에 내리기",
});

// What to do now: [the line, why].
export const tasks = Object.freeze({
  tracks: ["밤사이 생긴 둥지를 찾아요", "둥지가 어디인지 알아야 두 달 동안 지켜볼 수 있어요."],
  loggerhead: ["다른 거북의 자국을 찾아요", "자국의 모양만 보고도 어떤 거북인지 알 수 있어요."],
  slow: ["배를 타고 산호초 끝까지 가요", "산호가 알을 낳은 뒤에는 물에 떠다니는 작은 생물이 늘어나요."],
  first: ["고래상어와 나란히 헤엄쳐요", "비행기에서 본 큰 그림자가 산호초 바깥에 있어요."],
  nestcheck: ["둥지에 누가 다녀갔는지 봐요", "3월에 찾은 둥지가 한 달이 지났어요."],
  left: ["조이에게 줄 사진을 찍어요", "왼쪽 옆구리의 무늬로 누구인지 알아봐요."],
  calendar: ["같은 고래상어의 사진을 찾아요", "언제 여기서 만났는지 알 수 있어요."],
  bundle: ["조이의 사진 뭉치를 풀어요", "아직 누구인지 모르는 고래상어예요."],
  hatch: ["새끼거북이 바다로 가게 도와요", "사람이 켠 불빛은 새끼거북이 방향을 잃게 해요."],
  farewell: ["깊은 바다로 가는 고래상어를 배웅해요", "어디로 가는지는 아직 아무도 몰라요."],
  quiet: ["물결 띠를 밝히지 않고 배웅해요", "띠가 보이지 않아도 거리를 지킬 수 있을까요?"],
  sunset: ["조이와 노트 한 쪽을 바꿔요", "닝갈루의 한 철이 끝나 가요."],
  done: ["다음 바다를 기다려요", "그림 속 자리를 누르면 그곳의 장면을 다시 할 수 있어요."],
});
// A challenge is offered once, and may be done later from the notebook.
export const offers = Object.freeze({ loggerhead: ["다른 거북의 자국을 찾아볼까요?", "찾아볼래요"], bundle: ["사진 뭉치를 풀어 볼까요?", "풀어 볼래요"], quiet: ["띠를 밝히지 않고 배웅해 볼까요?", "해 볼래요"] });
export const months = Object.freeze({ 3: "3월", 4: "4월", 5: "5월", 6: "6월", 7: "7월" });
export const times = Object.freeze({ predawn: "동트기 전", morning: "아침", later: "며칠 뒤 아침", noon: "한낮", afternoon: "오후", evening: "저녁", night: "밤", sunset: "해 질 녘" });
export const places = Object.freeze({ beach: "바닷가", lagoon: "안쪽 얕은 바다", reef: "산호초 바깥", room: "조이의 방", deep: "깊은 바다의 가장자리" });

// The leaves that change hands at the last sunset, and the calendar that goes into the notebook.
export const swap = Object.freeze({
  name: "노트 한 쪽 바꾸기", give: "내 만타 그림을 조이에게 건네요", got: "아직 아무도 모르는 것 세 가지", mine: "야에야마의 만타 · 진", belly: "배에 난 무늬",
  unknown: ["여기를 떠나면 어디로 가나", "어디에서 새끼를 낳나", "세상에 모두 몇 마리인가"], read: "조이가 준 쪽을 읽어 봐요", turn: "달력으로 넘기기",
  paste: "올해 칸에 내가 본 무늬를 붙여요", next: "다음 해", empty: "모름", tape: "달력을 노트에 꾹 눌러 붙여요", taped: "달력을 노트에 붙였어요", done: "다음 해 칸은 비워 두었어요", keep: "노트에 넣기", years: ["올해", "지난해", "두 해 전", "세 해 전", "네 해 전"],
});

// The cards. `text`: what is known of each. `before`: where the captain has met it earlier; its card goes on from there.
export const cards = Object.freeze({
  shark: { latin: "Rhincodon typus", text: "세상에서 가장 큰 물고기예요. 옆구리의 점무늬가 저마다 달라요. 여기를 떠난 뒤 어디로 가는지는 아직 몰라요." },
  remora: { latin: "Echeneis naucrates", text: "고래상어의 몸에 붙어 다녔어요. 내가 가까이 가자 자리를 옮겼어요." },
  goldfish: { latin: "Gnathanodon speciosus", text: "노란 몸에 검은 줄이 있는 어린 물고기예요. 고래상어의 머리 앞에서 만났어요." },
  turtle: { latin: "Chelonia mydas", text: "밤에 바닷가로 올라와 알을 낳아요. 두 달쯤 지나면 새끼가 나와요." },
  loggerhead: { latin: "Caretta caretta", text: "앞발을 번갈아 밀며 모래 위를 가요. 몸 대신 지나간 자국을 만났어요." },
  crab: { latin: "Ocypode", text: "모래에 굴을 파고 살아요. 거북의 둥지를 파헤치기도 해서, 굴이 보이면 적어 둬요." },
  eggs: { latin: "", text: "200종이 넘는 산호가 알을 낳아요. 그 무렵에는 물에 떠다니는 작은 생물이 늘어나요." },
  manta: { latin: "Mobula alfredi", text: "안쪽 얕은 바다를 천천히 지나갔어요. 배에 난 무늬가 저마다 달라요." },
  dugong: { latin: "Dugong dugon", text: "바다풀을 뜯고 있었어요. 몸을 직접 본 것은 처음이에요." },
  krill: { latin: "Pseudeuphausia latifrons", text: "작은 새우처럼 생겼어요. 고래상어가 입을 벌려 삼켰어요." },
  humpback: { latin: "Megaptera novaeangliae", text: "6월부터 이 앞바다를 지나 북쪽으로 가요. 먼바다에서 노랫소리를 들었어요." },
});
// The notebook of the older seas goes on here: what was known, and what came to it at Ningaloo.
export const chain = Object.freeze({
  title: "이어지는 칸",
  // Until May there is only the nest.
  turtle: season => [["제주와 야에야마", "헤엄치는 거북을 만났어요"], ["닝갈루", season?.hatch ? "둥지와 새끼거북을 지켜봤어요" : "알을 낳은 둥지를 찾았어요"]],
  eggs: [["야에야마", "산호가 알을 낳는 밤을 봤어요"], ["닝갈루", "알을 낳은 뒤의 뿌연 바다를 지났어요"]],
  manta: [["야에야마", "배 무늬로 누구인지 알아봤어요"], ["닝갈루", "얕은 바다에서 다시 만났어요"]],
  dugong: [["팔라우", "지나간 길만 만났어요"], ["닝갈루", "멀리서 몸을 처음 봤어요"]],
});

export const book = Object.freeze({
  place: "닝갈루", note: "노트", met: "만난 바다 생물", unmet: "아직 못 만남", unseen: "아직 못 봄", scenes: "장면 골라 다시 하기", close: "닫기", go: "가 볼래요", later: "다음에 하기", write: "노트에 적기",
  unmetAgain: "장면을 다시 하면 만날 수 있어요",
  map: "고래상어의 옆모습", mapEmpty: "고래상어 옆에서 헤엄치면 본 자리가 채워져요.", mapMore: "아직 못 본 자리는 고래상어와 다시 헤엄치면 볼 수 있어요.", mapNew: "고래상어의 옆모습에 본 자리를 적었어요",
  photo: "내가 찍은 왼쪽 옆구리", photoNote: "조이의 달력에 올해 사진으로 붙었어요.", years: "고래상어의 달력", visitor: "2번 고래상어", other: "사진 속 7번 고래상어", solved: n => n + "번 고래상어",
  visitorNote: "한 해도 빠지지 않고 왔어요.", otherNote: "두 해 전 사진은 없어요. 올해는 제가 직접 만났어요!", otherWait: "두 해 전 사진은 없어요. 올해는 만날 수 있을까요?",
  marksTitle: "도전 표시", marks: { loggerhead: "붉은바다거북의 자국을 찾았어요", bundle: "사진 뭉치를 풀어 달력을 만들었어요", quiet: "물결 띠를 밝히지 않고 배웅했어요" },
  leaf: "조이가 준 한 쪽", nest: "둥지 돌보기", nestLines: ["3월에 둥지 하나를 찾았어요.", "4월에 게 구멍과 발자국을 적었어요.", "5월에 불빛을 줄이고 새끼거북을 지켜봤어요."],
  // On the beach they are drawn far larger than they are, to be seen at all. The Queensland Government gives 5 cm on average.
  hatchling: "갓 나온 새끼거북의 등딱지는 5cm쯤이에요. 그림보다 훨씬 작아요.",
  metOne: "노트에 새로 적었어요", won: "노트에 표시가 생겼어요", shut: "이 도전은 노트에서 언제든 할 수 있어요.",
  bright: n => "물결 띠가 " + ["", "한", "두", "세", "네", "다섯"][n] + " 번 밝아졌어요. 다시 해 볼까요?", brightMany: "물결 띠가 여러 번 밝아졌어요. 다시 해 볼까요?", retry: "다시 해 볼래요",
  lost: "이 휴대폰에 기록을 남기지 못했어요. 놀이는 이어서 할 수 있어요.", stale: "다른 화면에서 기록이 바뀌었어요. 게임을 새로 열어 주세요.",
  over: "닝갈루의 한 철", next: "다음 바다는 준비하고 있어요", again: "그림 속 자리를 누르면 그곳의 장면을 다시 할 수 있어요.", around: "바닷가 둘러보기", home: "제주도로",
  againOver: "다시 해 봤어요", againNote: "먼저 적은 기록은 그대로 있어요.", filled: "노트의 빈칸을 채웠어요.", resume: "이어서 하기", start: "시작하기", here: "여기에서 이어져요", choose: at => places[at] + "에서 한 일",
  aquarium: "수족관에서 고래상어의 영상을 볼 수 있어요.",
});
// The digital tank in the aquarium. Nobody lives in it, and that is said first.
export const film = Object.freeze({
  door: "디지털 수조", place: "닝갈루", ask: "영상을 멈추고 무늬를 살펴볼까요?", goes: "옆으로 밀면 영상이 앞뒤로 가요.", wait: "영상을 준비하고 있어요.", net: "인터넷 연결을 기다리고 있어요",
  names: { 2: "2번 · 해마다 온 고래상어", 7: "7번 · 사진 속 고래상어" }, held: { 2: "2번 고래상어의 왼쪽 옆구리예요.", 7: "7번 고래상어의 왼쪽 옆구리예요." },
});
