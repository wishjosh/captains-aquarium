const captain = { name: "선장", radio: "talk-smile.webp", curious: "talk-curious.webp", smile: "talk-smile.webp" };
const grandpa = { name: "할아버지", radio: "talk-grandpa.webp" };
const harbor = { name: "포구 삼촌", radio: "talk-harbor.webp" };
const morgan = { name: "감태 박사님", radio: "talk-morgan.webp" };
const scene = (right, ...lines) => ({
  left: captain, right,
  lines: lines.map(line => Array.isArray(line) ? ["left", line[1], line[0]] : ["right", "radio", line]),
});
export const dialogue = {
  harborGrandpa: scene(grandpa,
    "포구에 묶어 둔 큰 배가 하나 있단다. 먼 바다까지 가던 배인데, 낡아서 오래 쉬고 있지.",
    ["그 배를 고치면 먼 바다에 갈 수 있어요?", "curious"],
    "그럼. 사람들이 함께 고쳐 주겠다고 모였단다."),
  harborCrew: scene(harbor,
    "갑판이랑 엔진은 우리가 맡으마. 그런데 물에 잠긴 배 밑은 볼 수가 없구나.",
    ["제가 부이랑 보고 올게요!", "smile"],
    "추진기가 잘 안 돌고 닻줄도 팽팽하더구나. 잘 부탁한다, 꼬마 선장."),
  repair: scene(harbor,
    "이야, 추진기가 시원하게 도는구나! 우리도 다 고쳤다.",
    ["추진기에 그물이 칭칭 감겨 있었어요!", "curious"],
    "버려진 그물은 바다거북도 다치게 한단다. 잘 걷어 왔다."),
  turtle: scene(morgan,
    "큰 바다 생물은 바다에 두고 사진이나 영상으로 남겨요. 문섬 바깥에서 바다거북을 먼저 만나 봐요.",
    ["헤엄칠 때 앞발을 어떻게 쓰는지 찍어 보고 싶어요.", "curious"],
    "머리, 앞발, 등딱지를 한 장씩 찍으면 돼요. 만지지 말고, 조금 떨어져서 나란히 헤엄쳐요."),
  dolphinGrandpa: scene(grandpa,
    "이 바다에 남방큰돌고래가 산단다. 나는 평생 멀리서만 보았지.",
    ["제가 영상에 담아서 보여 드릴게요!", "smile"]),
  dolphinMorgan: scene(morgan,
    "돌고래에게 너무 가까이 가면 안 돼요. 배를 멈추고 떨어져서 기다려요.",
    ["조용히 기다릴게요!", "smile"]),
  finRadio: scene(grandpa,
    "등지느러미에 난 자국을 사진으로 비교하면, 전에 본 돌고래인지 알아볼 수 있단다."),
  grandpa: scene(grandpa,
    ["할아버지, 보셨어요? 돌고래가 이렇게 높이 뛰었어요!", "smile"],
    "그래, 보았다. 이렇게 가까이 보는 건 처음이구나. 고맙다, 꼬마 선장."),
  cover: scene(grandpa, "이 노트, 이제 우리 둘의 노트구나."),
};
