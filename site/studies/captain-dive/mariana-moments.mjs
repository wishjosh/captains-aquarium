// The places in the dive where somebody may speak. The rules only tell which moment has come; what is said is set from outside:
//   import { listen } from "./mariana-moments.mjs?v=kid72";
//   listen((id, { metres, late }) => { … });
// If the listener returns a promise, the submersible hovers and asks for nothing until it is settled.
// `late`: the seconds an answer from the ship takes to come down to this depth (shortened for the game).
export const MOMENTS = Object.freeze({
  start: "물 위. 창밖에 매달 물방울이 떠 있다",
  hung: "물방울을 창밖에 매달았다",
  leave: "가라앉기 시작한다",
  grey: "잠수정의 주황색이 잿빛이 되었다",
  colour: "등불을 처음 켜서 제 색이 돌아왔다",
  dusk: "200m, 어스름에 들어섰다",
  light: "멀리 첫 빛 무늬가 보인다",
  body: "빛의 주인을 처음 만났다",
  night: "1,000m, 한밤에 들어섰다",
  lure: "흔들리는 작은 빛 하나가 보인다",
  angler: "심해아귀의 몸이 다 보였다",
  quiet: "4,000m, 눈 같은 가루가 내린다",
  sunset: "물 위는 해가 졌다. 실스의 말이 늦게 내려온다",
  slope: "6,000m, 해구의 비탈이 보인다",
  amphipods: "옆새우가 한쪽으로 몰려간다",
  pink: "불빛의 가장자리에 옅은 분홍빛이 비친다",
  snailfish: "꼼치가 창 앞에 왔다",
  there: "등불이 꺼졌다. 물방울이 흔들린다. 아무도 말하지 않는다",
  afterMeet: "꼼치가 떠났다. 어둠 속에서 느낀 것을 말한다",
  fishend: "8,200m, 물고기가 보이지 않게 된 자리",
  floor: "1만 900m가 넘는 바닥",
  bag: "진흙 위에 비닐봉지가 있다",
  clear: "봉지에 붙어 사는 것이 없다",
  packed: "봉지를 바구니에 담았다",
  rise: "떠오르기 시작한다",
  stars: "물 위. 진짜 별이 떠 있다",
  back: "해가 있을 때 도중에 물 위로 돌아왔다",
});
// Once somebody has said why it takes so long (`known`), the wait is short: it has been understood.
export const lateAt = (metres, known = false) => Math.min(known ? 2 : 3.6, 3.6 * Math.min(1, metres / 10900));

let tell = null;
export const listen = listener => { tell = listener; };
export const onMoment = (id, about) => tell?.(id, about);

// What lies round the dive: the record, the talks, the notebook. mariana-frame.mjs fills it before mariana-play.mjs is loaded; empty, the dive goes by itself.
//   from()          where the dive begins: what keepDive gave, or a zone's name
//   tell(event, s)  every event of the rules, after the page has shown it
//   over(s)         he is on the face of the sea again. True: the frame shows its own leaf, and the panel of the page stays away
//   covered()       something lies over the sea (notebook, sheet): the submersible hovers, and no finger is taken
//   twice()         he has been down before: only then he is dared to do with one look more, and knows why the ship answers late
export const frame = {};
