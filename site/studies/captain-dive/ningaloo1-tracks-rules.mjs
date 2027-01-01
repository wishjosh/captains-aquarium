// The night a turtle came: what is heard in the dark, where the tracks lie at daybreak, and how plain the help becomes. Only numbers and words.
import { crawl } from "./ningaloo-shore-tracks.mjs?v=kid76";
import { seed } from "./ningaloo-shore.mjs?v=kid76";

// ---- In the dark ----
// She throws sand while it is still. She stops when someone walks, and goes on when he stands again. Day breaks once she has been heard `enough` times,
// or after `latest` seconds: whoever cannot stand still sees the morning too.
export const DARK = Object.freeze({ every: 1.75, enough: 6, latest: 24, hush: .9, first: 1.6 });
export const newDark = () => ({ time: 0, next: DARK.first, heard: 0, quiet: 0, over: false });
/** One step. `walking`: he is on the move. Returns "fling" when sand is thrown, "day" when the light begins to come. */
export function listen(d, dt, walking) {
  if (d.over) return null;
  d.time += dt;
  d.quiet = walking ? 0 : d.quiet + dt;
  if (walking) d.next = Math.max(d.next, DARK.hush);
  else d.next -= dt;
  if (d.heard >= DARK.enough && d.next < DARK.every * .4 || d.time >= DARK.latest) { d.over = true; return "day"; }
  if (d.next > 0) return null;
  d.heard++;
  d.next = DARK.every * (.86 + .28 * seed(d.heard * 3.3));
  return "fling";
}

// ---- What lies on the sand in the morning ----
// Four came ashore. One laid eggs, on the side the sound came from; one dug and left it; two only looked round.
export function morningTracks(salt = 0) {
  const side = seed(salt * 7.7 + 2) < .5 ? -1 : 1, lie = i => seed(salt * 3.1 + i * 9.7) < .5 ? -1 : 1;
  const at = [["wander", -11.9], ["turn", -4.9], ["dig", 4.7], ["nest", 12]];
  return { side, crawls: at.map(([shape, x], i) => crawl({ id: shape, shape, x: x * side, side: lie(i), salt: salt * 13 + i * 31, age: shape === "nest" ? 0 : .25 })) };
}
// What was done here, once the sand has been read and a line drawn over it. Nothing is said about a place before that.
// It stands for `READ_FOR` seconds at the least before anything else is said: time to read it and to look at the track again.
export const READ_FOR = 3.8;
export const READ = Object.freeze({
  turn: "올라왔다가 그대로 돌아간 자국이에요.", wander: "여기저기 둘러보고 돌아간 자국이에요.", dig: "파다가 그만두고 돌아간 자국이에요.", nest: "올라온 자국 끝에 모래가 크게 뒤집혔어요.",
});
export const WRONG = Object.freeze({
  pit: "파다 만 구덩이예요. 덮은 모래가 없어요.", track: "여기는 모래가 뒤집히지 않았어요.", sand: "여기엔 거북이 지나간 자국이 없어요.",
});
export const SAY = Object.freeze({
  dark: "모래 뿌리는 소리가 나요. 가만히 들어 봐요.", stir: "발소리가 나면 소리가 멎어요.", day: "날이 밝아요.",
  read: "자국을 손가락으로 따라가 봐요.", seek: "밤사이 생긴 둥지를 찾아 막대로 표시해요.", line: "다 읽은 자국은 발로 그어 둬요.",
  clue: "알을 덮은 자리는 모래가 크게 뒤집혀 있어요.", where: ["소리가 나던 왼쪽으로 가 봐요.", "소리가 나던 오른쪽으로 가 봐요."], there: "뒤집힌 모래에 막대를 끌어다 꽂아요.",
  found: "둥지를 찾았어요!", more: "남은 자국도 읽어 볼 수 있어요.", all: "오늘 아침 자국을 모두 읽었어요.", done: "마치기", tray: "표시 막대",
});
// How long nothing new has been found out before a clue is given, and before the place itself is told.
export const HELP = Object.freeze({ clue: 26, place: 52 });
export const helpAt = seconds => seconds >= HELP.place ? 2 : seconds >= HELP.clue ? 1 : 0;
