// Check-room copies only. The game itself reopens these checkpoints through its usual save reader.
import * as Y from "./yaeyama-rules.mjs?v=kid78";
import * as Two from "./yaeyama2-rules.mjs?v=kid78";
import * as Three from "./yaeyama3-rules.mjs?v=kid78";
import * as Four from "./yaeyama4-rules.mjs?v=kid78";
import * as Kume from "./yaeyama5-rules.mjs?v=kid78";
import * as P from "./palau-rules.mjs?v=kid78";
import * as N from "./ningaloo-rules.mjs?v=kid78";

const keyOf = options => options.palau ? P.palauKey : options.ningaloo ? N.ningalooKey : Y.yaeyamaKey;
export function seedSeaStep(options, localStorage) {
  if (!options.seaStep) return;
  const key = keyOf(options);
  localStorage.set(key, JSON.stringify(options.seaStep(JSON.parse(localStorage.get(key)))));
}

export function addSeaSteps({ defs, over }) {
  // Keep the original hash and note key, even when the visible title is more specific.
  function split(area, id, section, first, steps, firstKind = "play") {
    const index = defs.findIndex(row => row.seed?.[area] === id && !row.seed.yaeyamaAfter);
    const base = defs[index], finish = base.done;
    const until = test => {
      if (!test) return finish;
      const reached = over(keyOf(base.seed), record => {
        const state = section ? record?.[section] : record;
        return state?.step === id && test(state);
      });
      return records => finish(records) || reached(records);
    };
    const part = number => state => state.part >= number;
    base.title = first;
    base.kind = firstKind;
    base.done = until(steps[0]?.start ?? part(1));
    const rows = steps.map(({ title, apply, kind = "play", end }, i) => ({
      ...base, name: base.name + " · " + title, title, kind, seed: { ...base.seed, seaStep: apply },
      done: until(end ?? steps[i + 1]?.start),
    }));
    defs.splice(index + 1, 0, ...rows);
  }
  const step = (title, apply, number = 1, kind) => ({ title, apply, start: state => state.part >= number, kind });
  const island = (id, section, first, steps, kind) => split("yaeyama", id, section, first, steps, kind);
  // Encounters are unordered. Each standalone check leaves only the named animal to find.
  function encounters(id, section, first, ids, species, meet, begin) {
    const steps = ids.map(target => ({
      title: species[target].name + " 만나기",
      apply: record => ids.filter(other => other !== target).reduce((r, other) => meet(r, other), begin ? begin(record, id) : record),
      start: state => begin ? state.part >= 1 : ids.some(other => !!state.met?.[other]),
      end: state => !!state.met?.[target],
    }));
    island(id, section, first, steps);
  }
  encounters("pool", null, "웅덩이에서 첫 손님 찾기", Y.poolGuests, Y.species, Y.meet);
  island("blue", null, "닮은 파란 물고기 둘 살펴보기", [{
    title: "파랑돔을 본 뒤 파랑점자돔 찾기", apply: record => Y.meet(record, "coelestis"), start: state => !!state.met?.coelestis,
  }]);
  island("over", "two", "물에 잠긴 돌담으로 가기", [
    step("수온 재기", Two.heard),
    { ...step("잠긴 돌담 건너기", record => Two.dipped(record, 31), Two.OVER.cross), end: state => state.part >= Two.OVER.corals },
  ]);
  encounters("thicket", "two", "산호 덤불로 가기", Two.thicketFish, Two.species2, Two.meet2, Two.introduced);
  encounters("anemone", "two", "두 흰동가리 이야기", Two.anemoneFish, Two.species2, Two.meet2, Two.introduced);
  island("white", "two", "하얀 산호 그리기", [step("박사님의 무전 듣기", Two.drawWhite, 1, "scene")]);
  island("wall", "two", "무너진 돌담 쌓기", [step("돌담으로 돌아온 물고기 보기", Two.built, 1, "scene")]);
  island("again", "two", "태풍 뒤 산호 살피기", []);
  for (const [id, first, title] of [
    ["moor", "배를 묶는 까닭 듣기", "부표에 배 묶기"],
    ["manta", "만타를 만나는 법 듣기", "만타를 기다려 사진 찍기"],
    ["spots", "만타의 배 무늬 이야기", "사진 속 만타 무늬 맞추기"],
    ["octopus", "돌 사이의 작은 문어 찾기", "다시 숨은 문어 찾기"],
    ["bloom", "밤의 산호와 조개 이야기", "밤에 핀 산호와 조개 살피기"],
  ]) island(id, "three", first, [step(title, record => Three.introduced(record, id))], id === "octopus" ? "play" : "scene");
  encounters("lamp", "three", "등불을 들고 밤바다로", Three.lampFish, Three.species3, Three.meet3, Three.introduced);
  encounters("village", "four", "마을 사람들과 손발 씻기", Four.speciesIds4, Four.species4, Four.meet4, Four.introduced);
  island("measure", "four", "대왕조개 크기 재기", [step("봄 산호 그리기", Four.measured)]);
  island("gather", "four", "비늘돔이 모이는 까닭 듣기", [step("비늘돔 떼 기다리기", record => Four.introduced(record, "gather"))], "scene");
  island("moon", "four", "보름밤 산호에게 가기", [step("불을 낮추고 산란 기다리기", record => Four.introduced(record, "moon"))]);
  island("drift", "four", "산호 알 띠 처음 기다리기", [
    step("두 번째 길에서 알 띠 기다리기", Four.passed),
    step("세 번째 길에서 알 띠 기다리기", record => Four.passed(Four.passed(record)), 2),
  ]);
  island("summer", "four", "작은 산호 찾기", [step("산호 그림 네 장 비교하기", Four.found, 2)]);
  island("panda", "kume", "구메섬의 멍게 이야기", [step("해골 판다 멍게 찾기", Kume.introduced)], "scene");

  // These two seas save the conversation separately from the action that follows.
  function afterTalk(area, section, rules, titles) {
    for (const { id, short } of rules.scenes) {
      const [first, action = short] = titles[id];
      split(area, id, section, first, [step(action, record => rules.heard(record, id))], "scene");
    }
  }
  afterTalk("palau", "day", P, {
    promise: ["도착의 약속 듣기", "약속에 이름 적기"], cucumber: ["물가에서 두 사람 만나기"],
    trail: ["실스가 가리킨 곳으로 가기", "듀공이 지나간 길 따라가기"], morning: ["아침 해파리 호수로 가기", "건너편 나루까지 가기"],
    count: ["실스와 큰 놀래기 이야기"], whole: ["놀래기 떼를 지키는 약속 듣기"],
    afternoon: ["오후 해파리 호수로 가기", "해파리 떼와 나루로 돌아가기"], still: ["해파리를 피하는 법 듣기"],
    night: ["실스와 밤바다로 가기", "밤의 산호초 둘러보기"], mandarin: ["실스의 만다린피시 이야기"],
    again: ["새벽에 할머니 찾아가기"], swap: ["실스와 노트 펼치기"], dawn: ["배 앞쪽으로 가기", "쉬는 바다 바라보기"],
  });
  afterTalk("ningaloo", "season", N, {
    tracks: ["거북 자국 이야기 듣기", "자국을 따라 둥지 찾기"], loggerhead: ["다른 거북의 자국 이야기"],
    slow: ["산호초로 떠날 준비", "산호초 끝까지 배 타기"], first: ["큰 그림자 이야기 듣기"],
    nestcheck: ["한 달 뒤 둥지 이야기"], left: ["고래상어 무늬 이야기"], calendar: ["조이의 벽 달력 보기", "같은 고래상어 사진 찾기"],
    bundle: ["남은 사진 뭉치 이야기", "사진 뭉치에서 짝 찾기"], hatch: ["새끼거북과 불빛 이야기", "새끼거북의 바닷길 열어 주기"],
    farewell: ["떠나는 고래상어 이야기"], quiet: ["물결 띠 없이 거리 지키는 법 듣기"], sunset: ["해 질 녘 조이 만나기", "조이와 노트 한 쪽 바꾸기"],
  });
}
