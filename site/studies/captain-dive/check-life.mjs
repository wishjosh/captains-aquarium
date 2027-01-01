// The animals of every sea, for the check room. A new sea is one entry in `seas` below, and nothing else.
//   cards   the notebook's own list, read from the game: what is added there is here by itself
//   more    those the game names in a scene but has no card for: { id, name, text }
//   looks   { id: [[look, label], …] }: those with more than one look, the first one shown first
//   meet    { id: the item of the check room where it is met }
//   body    (kit, id, look): what to show. Only the page of the animals asks for it, so the list costs no model.
// A body is { node, run, back, turn, high, wide }: its model, what moves it by dt seconds, the colour behind it and how it first stands to the eye;
// `widest(on)` puts it in the largest of its looks for a moment, where all of them are to be shown at one scale;
// or { print: node } or { draw(canvas) }, the picture of the notebook for what has no body; or { deep }, one of the dark water (check-life-deep.mjs).
import { reefSpecies } from "./reef-species.mjs?v=kid75";
import { filmed } from "./far-animals.mjs?v=kid75";
import { fieldMemos } from "./reef-field-memos.mjs?v=kid75";
import { restoreTalk } from "./reef-restore-lines.mjs?v=kid75";
import { lines as urchinLines } from "./urchin-rules.mjs?v=kid75";
import { melWords } from "./reef-meldrive.mjs?v=kid75";
import { yearSeasons } from "./reef-year.mjs?v=kid75";
import { JOBS } from "./far-hull-swim.mjs?v=kid75";
import { species } from "./yaeyama-rules.mjs?v=kid75";
import { DRAWINGS, species2 } from "./yaeyama2-rules.mjs?v=kid75";
import { species3 } from "./yaeyama3-rules.mjs?v=kid75";
import { species4, SPRING } from "./yaeyama4-rules.mjs?v=kid75";
import { species5 } from "./yaeyama5-rules.mjs?v=kid75";
import { cards, talks } from "./yaeyama-words.mjs?v=kid75";
import { cards2, talks2, words2 } from "./yaeyama2-words.mjs?v=kid75";
import { cards3 } from "./yaeyama3-words.mjs?v=kid75";
import { cards4, talks4, words4 } from "./yaeyama4-words.mjs?v=kid75";
import { cards5 } from "./yaeyama5-words.mjs?v=kid75";
import { species as palauSpecies } from "./palau-rules.mjs?v=kid75";
import { cards as palauCards } from "./palau-words.mjs?v=kid75";
import { reefWords } from "./palau2-words.mjs?v=kid75";
import { KINDS } from "./mariana-rules.mjs?v=kid75";
import { book as marianaBook, cards as marianaCards } from "./mariana-words.mjs?v=kid75";
import { species as ningalooSpecies } from "./ningaloo-rules.mjs?v=kid75";
import { book as ningalooBook, cards as ningalooCards, film as ningalooFilm } from "./ningaloo-words.mjs?v=kid75";

// The line of the game that holds these words, wherever it stands in one of its lists. `lost`: those the game no longer says (tests/check-life.test.mjs).
export const lost = [];
function said(list, words) {
  const all = value => typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(all) : [];
  const line = all(list).find(text => text.includes(words));
  if (!line) lost.push(words);
  return line ?? "";
}
// The notebook's cards in its own order: the names stand in the rules, the words in the words.
const fromCards = (names, texts) => Object.keys(names).map(id => ({ id, name: texts[id].name ?? names[id].name, latin: texts[id].latin, text: [texts[id].text].flat() }));
const rows = one => [["크기", one.size], ["사는 곳", one.livesIn], ["특징", one.trait], ["할아버지의 메모", one.memo], ["데려온 이유", one.why]].filter(([, text]) => text);

// ---- How a body is called for ----
const snapper = kit => kit.once("snapper", () => kit.glb("../faceted-habitat/assets/RedSnapper-source.glb?v=kid75"));
const still = () => {};
// One of the makers that load by a list of names: `make(id, options)` once its file is there.
const life = (kit, file, id, load) => kit.once(file + id, async () => (await kit.mod(file))[load]([id]));
const spin = Math.PI / 2;

const scrape = JOBS.find(({ kind }) => kind === "barnacles");
const jeju = {
  stage: "jeju",
  cards: [
    ...reefSpecies.map((fish, id) => ({ id: "fish" + id, name: fish.name, text: rows(fish) })),
    ...Object.values(filmed).map(one => ({ id: one.slot, name: one.name, text: rows(one) })),
  ],
  more: [
    { id: "urchin", name: "성게", text: [said(restoreTalk, "성게가 많으면"), urchinLines.small] },
    { id: "abalone", name: "전복", text: [fieldMemos[0].line, urchinLines.abalone] },
    { id: "young", name: "어린 물고기", text: [fieldMemos[1].line] },
    { id: "coral", name: "거품돌산호", text: [fieldMemos[2].line] },
    { id: "kelp", name: "감태", text: [said(restoreTalk, "단단한 바위에 붙어")] },
    { id: "mel", name: "멜", text: [yearSeasons.find(({ id }) => id === "spring").line, melWords.slowTip] },
    { id: "barnacle", name: scrape.name, text: [scrape.how] },
  ],
  looks: {
    fish1: [["calm", "평소"], ["puffed", "부풀었을 때"]],
    fish8: [["grown", "다 자란 때"], ["young", "돌볼 때"]],
    fish10: [["wide", "지느러미를 폈을 때"], ["shut", "접었을 때"]],
    fish11: [["sea", "바다에서"], ["tank", "수조에서"]],
    fish12: [["rest", "바닥에서 쉴 때"], ["lift", "떠오를 때"]],
    fish13: [["wide", "지느러미를 폈을 때"], ["shut", "접었을 때"]],
    dolphin: Array.from({ length: 6 }, (_, i) => [String(i), "등지느러미 " + (i + 1)]),
    urchin: [["big", "큰 성게"], ["small", "작은 성게"]],
  },
  meet: {
    ...Object.fromEntries(reefSpecies.map((fish, id) => ["fish" + id, fish.name])),
    turtle: "바다거북 사진 찍기", dolphin: "돌고래 사진 찍기", urchin: "성게 거두기", abalone: "바위틈 사진 찍기", young: "어린 물고기 사진 찍기",
    coral: "산호 사진 찍기", kelp: "감태숲 돌보기", mel: "봄 · 멜 몰기", barnacle: "큰 배 고치기",
  },
  async body(kit, id, look) {
    const { T, paint } = kit;
    if (id.startsWith("fish")) {
      const n = Number(id.slice(4)), sea = n === 11 && look === "sea";
      const make = await kit.once("reef" + id + sea, async () => (await kit.mod("./reef-fish.mjs?v=kid75")).loadReefModels([n], { sea })), node = make(n), own = node.userData;
      let time = 0;
      if (n === 8 && look === "young") (await kit.mod("./care-view.mjs?v=kid75")).brightenEyesAndHead(node);
      const wide = look === "wide" || look === "lift" ? 1 : 0;
      const run = n === 10 ? dt => own.setTime(time += dt, wide) : n === 12 ? dt => own.setPose(time += dt, wide, 0, 1) : n === 13 ? dt => own.setPose(time += dt, wide, 0, .2) : dt => own.update(dt);
      if (n === 1) {
        // Blown up as the game does it. Both looks stand at one scale, so that it is seen to grow.
        const puffed = look === "puffed" ? 1 : 0;
        own.setSwell(puffed);
        return { node, run, widest(on) { own.setSwell(on ? 1 : puffed); } };
      }
      return { node, run, ...(n === 12 && { turn: .7, high: .85 }), ...(n === 10 && { high: .5 }) };
    }
    if (id === "turtle" || id === "dolphin") {
      const node = new T.Group(), fin = Number(look) || 0;
      const animal = id === "turtle" ? (await kit.mod("./far-turtle.mjs?v=kid75")).createTurtle(T)
        : (await kit.mod("./far-dolphin.mjs?v=kid75")).createDolphin(T, { fin, tone: .24 + fin * .085, scale: fin === 4 ? .83 : .94 + fin * .023 });
      let time = 0;
      animal.root.rotation.y = -spin;
      node.add(animal.root);
      return { node, run(dt) { animal.update(time += dt, dt, { speed: 1, turn: 0 }); }, ...(id === "turtle" ? { turn: .7, high: .85 } : {}) };
    }
    const node = new T.Group();
    if (id === "urchin" || (id === "abalone" && look)) {
      const field = (await kit.mod("./urchin-view.mjs?v=kid75")).urchinField({ scene: node, T });
      let time = 0;
      const run = dt => field.draw({ things: [{ kind: look, x: 0, y: 0, z: 0, size: 1, turn: .3 }] }, dt, time += dt);
      run(.1);
      return { node, run, high: .6 };
    }
    if (["abalone", "young", "coral"].includes(id)) {
      const memos = await kit.mod("./reef-field-memos.mjs?v=kid75"), all = memos.fieldScenery({ scene: node, T }), show = ["abalone", "young", "coral"].indexOf(id);
      all.show(show);
      if (id === "coral") return { node, run: still, high: .5 };
      if (id === "abalone") {
        all.abalone(memos.crevices[0]);
        // Its own crevice only, from the side it opens to.
        node.children[0].children.forEach((other, i) => { other.visible = !i; });
        return { node, run: still, turn: -memos.crevices[0].opening, high: .12, wide: .9 };
      }
      const state = memos.newFieldState(), far = { x: 99, z: 99 };
      let before = null;
      return { node, turn: .5, high: .3, run(dt) {
        // They wander in the sea: here the picture stays on them.
        const { members } = memos.stepSchool(state, far, dt);
        all.school(members, state.school, before);
        before = { ...state.school };
        node.position.set(-state.school.x, -state.school.y, -state.school.z);
      } };
    }
    if (id === "kelp") {
      const kelp = (await kit.mod("./reef-robot.mjs?v=kid75")).restorationKelp(T), clock = kelp.clock;
      kelp.shrub(node, 1);
      return { node, run(dt) { clock.value += dt; }, high: .35 };
    }
    if (id === "mel") {
      const [asset, { createSeasonalSchool }] = await Promise.all([snapper(kit), kit.mod("../faceted-habitat/seasonal-fish-models.mjs?v=kid75")]);
      const time = { value: 0 }, count = 9, school = createSeasonalSchool(asset, { kind: "anchovy", count, time, length: 1, light: true }), at = new T.Object3D();
      node.add(school.group);
      return { node, turn: 1.2, high: .3, dispose: () => school.dispose(), run(dt) {
        time.value += dt;
        for (let i = 0; i < count; i++) {
          const a = i * 2.4, r = Math.sqrt((i + .5) / count);
          at.position.set(Math.cos(a) * r * .9, .42 * Math.sin(i * 3.9) + .05 * Math.sin(time.value * 1.3 + i), Math.sin(a) * r * 1.7 + .1 * Math.sin(time.value * .8 + i));
          at.rotation.set(0, .12 * Math.sin(time.value * .9 + i), 0);
          at.updateMatrix();
          school.setMatrixAt(i, at.matrix);
        }
        school.commit();
      } };
    }
    // The barnacles as they sit on the boat's bottom, turned up to the eye.
    const [{ barnacle, SHELLS }, { modelMaterial }] = await Promise.all([kit.mod("./far-hull-sea.mjs?v=kid75"), kit.mod("./far-mesh.mjs?v=kid75")]), skin = modelMaterial(T);
    SHELLS.slice(0, 9).forEach(([x, z, r], i) => {
      const one = new T.Mesh(barnacle(r, r * 1.15, i % 3 === 0), skin);
      one.position.set(x, 0, z);
      node.add(one);
    });
    return { node, run: still, turn: .3, high: .9 };
  },
};

const corals = { branch: "가지 산호", table: "탁자 산호", mound: "둥근 산호" }; // as yaeyama-coral.mjs writes them
const times = [["1", words2.times[1]], ["2", words2.times[2]], ["3", words2.times[3]], ["4", words4.spring]];
const okinawa = {
  stage: "okinawa",
  cards: [...fromCards(species, cards), ...fromCards(species2, cards2), ...fromCards(species3, cards3), ...fromCards(species4, cards4), ...fromCards(species5, cards5)],
  more: [
    ...Object.entries(corals).map(([id, name]) => ({ id, name, text: [said(talks2, "산호의 색은 그 바닷말의 색")] })),
    { id: "anemones", name: "말미잘", text: [said(talks2, "저마다 사는 말미잘이 따로 있어")] },
    { id: "getto", name: "월도", text: [said(talks, "밭 둘레에 월도를 심어")] },
    { id: "eggs", name: "산호의 알", text: [said(talks4, "산호의 알이 보여"), said(talks4, "산호가 알을 낳는 밤은")] },
  ],
  looks: {
    porcupine: [["calm", "평소"], ["puffed", "부풀었을 때"]],
    cyanea: [["male", "수컷"], ["female", "암컷"]],
    clam: [["open", "벌렸을 때"], ["shut", "다물었을 때"]],
    parrot: [["sleep", "잘 때"], ["swim", "헤엄칠 때"]],
    lionfish: [["wide", "지느러미를 폈을 때"], ["shut", "접었을 때"]],
    octopus: [["awake", "몸빛이 짙을 때"], ["stone", "돌처럼 있을 때"]],
    manta: [0, 1, 2, 3].map(i => [String(i), "배 무늬 " + (i + 1)]),
    ...Object.fromEntries(Object.keys(corals).map(id => [id, times])),
    anemones: [["anemoneLong", "흰동가리의 말미잘"], ["anemoneCarpet", "주황 흰동가리의 말미잘"]],
    getto: [["grown", "다 자란 때"], ["young", "심을 때"]],
  },
  meet: {
    goatfish: "웅덩이의 손님", porcupine: "웅덩이의 손님", linckia: "웅덩이의 손님", coelestis: "닮은 파란 물고기 둘", cyanea: "닮은 파란 물고기 둘", turtle: "푸른바다거북 사진 찍기",
    rabbitfish: "물이 돌아오는 저녁", clam: "어린 대왕조개", butterfly: "산호 덤불의 물고기", idol: "산호 덤불의 물고기", cleaner: "산호 덤불의 물고기",
    clarkii: "말미잘 속 흰동가리", ocellaris: "말미잘 속 흰동가리", manta: "만타 기다리기", parrot: "등불을 들고 돌담 걷기", lionfish: "등불을 들고 돌담 걷기", octopus: "돌 사이의 작은 문어",
    sergeant: "마을이 바다로 내려오는 날", boxfish: "마을이 바다로 내려오는 날", panda: "해골 판다 멍게 찾기",
    branch: "산호 색 첫 그림", table: "산호 색 첫 그림", mound: "산호 색 첫 그림", anemones: "말미잘 속 흰동가리", getto: "월도 심기", eggs: "산호가 알을 낳는 밤",
  },
  async body(kit, id, look) {
    const { T, paint } = kit, first = (name, options) => life(kit, "./yaeyama-life.mjs?v=kid75", name, "loadLife").then(make => make(name, options));
    const second = (name, options) => life(kit, "./yaeyama2-life.mjs?v=kid75", name, "loadLife2").then(make => make(name, options));
    const third = (name, options) => life(kit, "./yaeyama3-life.mjs?v=kid75", name, "loadLife3").then(make => make(name, options));
    const fourth = (name, options) => life(kit, "./yaeyama4-life.mjs?v=kid75", name, "loadLife4").then(make => make(name, options));
    const by = (node, state, more) => ({ node, run: dt => node.userData.update(dt, state), ...more });
    if (id === "porcupine") return jeju.body(kit, "fish1", look);
    if (id === "turtle") return jeju.body(kit, "turtle");
    if (id === "coelestis") return by((await kit.mod("../faceted-habitat/coastal-fish-models.mjs?v=kid75")).createCoastalFish(await snapper(kit), { kind: "blue" }), undefined, { turn: 1.5 });
    if (id === "cyanea") return by(await first("cyanea", { female: look === "female" }));
    if (id === "linckia") return by(await first("linckia"), undefined, { turn: .7, high: .85 });
    if (id === "clam") return by(await first("clam", { young: true }), { open: look === "open" ? 1 : 0 }, { turn: 0, high: 2.6, ready: 40 });
    if (id === "getto") return by(await first("getto", { young: look === "young" }), undefined, { high: .2 });
    if (id === "rabbitfish") return by(await first("rabbitfishShoal", { count: 9, spread: [.7, .34, .55] }));
    if (id === "goatfish") return by(await first(id));
    if (id === "anemones") return by(await second(look), undefined, { high: .5 });
    if (Object.hasOwn(species2, id)) return by(await second(id));
    if (id === "parrot") { const node = await third(id); node.userData.setPose(look, 0); return by(node, look); }
    if (id === "lionfish") { const node = await third("lionfish2"), spread = look === "wide" ? 1 : 0; node.userData.setPose({ spread }, 0); return by(node, { spread }); }
    if (id === "octopus") { const node = await third(id), stone = look === "stone"; node.userData.setPose(stone ? "stone" : "awake", 2); return by(node, stone ? "stone" : "awake", { high: .45 }); }
    if (id === "manta") return ((node) => { node.rotation.x = Math.PI; const own = new T.Group(); own.add(node); return { node: own, run: dt => node.userData.update(dt), turn: 0, high: 4.8, dispose: () => node.userData.dispose() }; })(
      (await kit.once("manta", async () => (await kit.mod("./yaeyama3-manta.mjs?v=kid75")).loadManta()))("manta", { pattern: Number(look) || 0 }));
    if (id === "eggs") return by(await fourth("eggs"), { rise: .55 }, { high: .2 });
    if (Object.hasOwn(species4, id)) return by(await fourth(id));
    if (id === "panda") {
      const node = (await kit.once("panda", async () => (await kit.mod("./yaeyama5-card.mjs?v=kid75")).pandaPrint()))(), { back, middle, eye } = node.userData.studio;
      return { node, back, run: dt => node.children[1].userData.update?.(dt, { open: 1 }), view: { middle, eye }, swing: .7 };
    }
    // A coral in the colour it had each time it was drawn.
    const { closeCoral, LOOK } = await kit.mod("./yaeyama-hands-shapes.mjs?v=kid75"), steps = look === "4" ? SPRING : look === "1" ? { branch: 1, table: 0, mound: 1 } : DRAWINGS[look];
    return { node: closeCoral(id, LOOK.ramps[id][steps[id]]), run: still, turn: 0, high: .5 };
  },
};

const palau = {
  stage: "palau",
  cards: fromCards(palauSpecies, palauCards),
  // Those whose places had changed by night: the scene names them, the notebook does not.
  more: Object.entries(reefWords.night.went).filter(([, name]) => !Object.values(palauSpecies).some(one => one.name === name)).map(([id, name]) => ({ id, name, text: cards2[id] ? [cards2[id].text] : [] })),
  looks: { cucumber: [["crawl", "기어갈 때"], ["bury", "모래에 숨을 때"]] },
  meet: {
    cucumber: "어린 해삼 놓기", dugong: "듀공이 지나간 길", golden: "아침의 해파리 호수", moonjelly: "아침의 해파리 호수", anemone: "떼와 함께 돌아오기", snapper: "흩뜨리지 않고 세기", wrasse: "큰 놀래기 세기",
    soldier: "밤에 바뀐 자리", mandarin: "만다린피시 찾기", bumphead: "다시 새벽", butterfly: "밤에 바뀐 자리", idol: "밤에 바뀐 자리",
  },
  async body(kit, id, look) {
    if (id === "dugong" || id === "golden") {
      const node = (await kit.mod("./palau-frame-cards.mjs?v=kid75")).makeCard(id)();
      if (id === "dugong") return { print: node };
      const { clock } = node.getObjectByName("jellyfish").material.uniforms;
      return { node, run(dt) { clock.value += dt; }, back: node.userData.studio.back, turn: 0, high: .5 };
    }
    if (Object.hasOwn(species2, id)) return okinawa.body(kit, id);
    const make = await life(kit, "./palau-life.mjs?v=kid75", id, "loadPalauLife"), node = make(id, { snapper: { count: 7 }, bumphead: { count: 3 } }[id]);
    return { node, run: dt => node.userData.update(dt, id === "cucumber" ? { [look]: look === "bury" ? .55 : 1 } : {}), ...({ snapper: { turn: 1.2 }, bumphead: { turn: 1.2 }, cucumber: { high: .5, ready: 30 } })[id] };
  },
};

const mariana = {
  stage: "mariana",
  cards: fromCards(KINDS, marianaCards),
  more: [],
  // The two halves of its card: what it is in the lamp, and what is seen of it in the dark.
  looks: Object.fromEntries(Object.keys(KINDS).map(id => [id, [["lit", "등불을 " + marianaBook.lit], ["dark", "등불을 " + marianaBook.dark]]])),
  meet: Object.fromEntries(Object.entries(KINDS).map(([id, { zone }]) => [id, "마리아나 해구 · " + (id === "snailfish" ? "꼼치를 만나는 곳" : ({ dusk: "어스름의 빛 무늬", night: "한밤의 작은 빛", slope: "해구의 비탈", floor: "가장 깊은 바닥" })[zone])])),
  async body(kit, id, look) {
    // Those with no light of their own are a sign on the dark half of the card, and no body.
    if (look === "dark" && ["amphipod", "snailfish", "holothurian", "xeno"].includes(id)) {
      const { drawHalf } = await kit.mod("./mariana-cards.mjs?v=kid75");
      return { draw: canvas => drawHalf(canvas, id, null, "dark", true), ratio: 96 / 62 };
    }
    return { deep: id, lit: look !== "dark" };
  },
};

const ningaloo = {
  stage: "ningaloo",
  cards: fromCards(ningalooSpecies, ningalooCards),
  more: [{ id: "hatchling", name: "새끼거북", text: [ningalooBook.hatchling] }],
  looks: {
    shark: Object.entries(ningalooFilm.names).filter(([, name]) => name.includes(" · ")).map(([pattern, name]) => [pattern, name]),
    turtle: [["crawl", "모래 위에서"], ["swim", "헤엄칠 때"]],
  },
  meet: {
    shark: "고래상어와 처음 헤엄치기", remora: "고래상어와 처음 헤엄치기", goldfish: "고래상어와 처음 헤엄치기", turtle: "거북 자국 읽기", loggerhead: "붉은바다거북 자국 찾기", crab: "둥지 살피기",
    eggs: "안쪽 바다를 천천히", manta: "안쪽 바다를 천천히", dugong: "안쪽 바다를 천천히", krill: "깊은 바다로 배웅하기", humpback: "깊은 바다로 배웅하기", hatchling: "새끼거북이 가는 길",
  },
  async body(kit, id, look) {
    const { T, paint } = kit;
    if (id === "loggerhead" || id === "eggs") return { print: (await (await kit.mod("./ningaloo-frame-studio.mjs?v=kid75")).makeCard(id)())() };
    if (id === "shark") {
      const shark = (await kit.mod("./ningaloo-shark-view.mjs?v=kid75")).createShark({ pattern: Number(look) }), node = new T.Group();
      let time = 1.8;
      node.add(shark);
      return { node, turn: 1.25, high: .3, back: paint.ningaloo.far, dispose: () => shark.userData.dispose(), run(dt) {
        time += dt;
        shark.userData.draw({ x: 0, y: 0, z: 0, phase: .6 + time * .9, bank: 0, pitch: 0, small: 1, sunk: 0, roll: 0 }, { glow: [0, 0], gill: 0, scar: 0, eye: 0, side: 1, net: .2 }, time, dt);
      } };
    }
    if (id === "remora" || id === "goldfish") {
      const node = (await (await kit.mod("./ningaloo-frame-studio.mjs?v=kid75")).makeCard(id)())(), body = node.children[0];
      if (id === "goldfish") return { node, back: node.userData.studio.back, turn: 1.2, high: .15, run: dt => body.userData.update(dt, "hold") };
      // Its beat is a number of its own shader.
      const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
      body.children[0].material.onBeforeCompile(shader);
      return { node, turn: 1.1, high: .5, run(dt) { shader.uniforms.beat.value.x += dt * 4; } };
    }
    const make = await life(kit, "./ningaloo-life.mjs?v=kid75", id, "loadNingalooLife"), node = make(id, id === "hatchling" ? { count: 1, length: 1 } : {});
    const state = { turtle: { [look]: 1 }, crab: { hide: 0 } }[id] ?? (id === "manta" ? undefined : {}), way = { turtle: { turn: .8 }, crab: { turn: -.5 }, dugong: { turn: 1.1 }, humpback: { turn: 1.25 }, manta: { turn: .5 }, hatchling: { turn: .7, high: .7 } }[id];
    return { node, run: dt => node.userData.update(dt, state), ...way };
  },
};

export const seas = Object.freeze([jeju, okinawa, palau, mariana, ningaloo]);
const plain = name => name.replaceAll("\u200b", ""); // a place where the notebook may break a name
/** Every animal of a sea, in the order it is listed: { id, name, latin, text, noted, looks, meet }. A line of `text` may be [label, words]. */
export const animalsOf = stage => {
  const sea = seas.find(one => one.stage === stage), of = noted => one => Object.freeze({ ...one, name: plain(one.name), text: one.text.filter(Boolean), noted, looks: sea.looks[one.id] ?? [], meet: sea.meet[one.id] });
  return sea ? [...sea.cards.map(of(true)), ...sea.more.map(of(false))] : [];
};
export const bodyOf = (kit, stage, id, look) => seas.find(one => one.stage === stage).body(kit, id, look);
