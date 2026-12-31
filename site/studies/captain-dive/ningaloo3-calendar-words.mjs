// What is said at the wall calendar of Joey's room. What it is for comes first; how it is done only when someone has searched for a while.
export const YEAR = Object.freeze(["올해", "지난해", "두 해 전", "세 해 전", "네 해 전"]);
export const words = Object.freeze({
  wall: "조이의 벽 달력", bundle: "조이가 풀지 못한 사진 뭉치",
  mine: "내 사진을 올해 칸에 붙여요.", thisYear: "내 사진은 올해 찍었어요.",
  askVisitor: "이 고래상어는 해마다 왔을까요?", askPhoto: "감태 박사님 사진 속 고래상어는 언제 왔을까요?", askBundle: "이 고래상어는 언제 왔을까요?",
  find: "같은 고래상어를 그해 칸에 붙여요.",
  spots: "점을 이은 모양이 달라요.", more: "이 사진에는 흉터가 더 많아요.", fewer: "이 사진에는 흉터가 더 적어요.", stamp: "그해 도장이 아니에요.", other: "그해 사진은 따로 있어요.", full: "그 칸에는 벌써 붙어 있어요.",
  look: "두 사진을 견주어 봐요.", lookOne: "점을 이은 모양을 봐요.",
  hintSpots: "큰 점을 이은 모양을 견주어 봐요.", hintMarks: "예전 사진에는 이 흉터가 없을지도요.", hintMarks2: "이 고래상어는 흉터가 하나씩 늘었어요.", hintStamp: "같은 해에 찍은 사진은 도장이 같아요.",
  hintNote: "사진이 없는 해에는 물음표를 붙여요.",
  joey: "조이가 한 장 붙여 줬어요.",
  visitor: "한 해도 빠지지 않고 왔어요!",
  empty: ago => YEAR[ago] + " 칸이 비었어요. 그해 사진이 있을까요?", notYet: "올해는 아직 몰라요.", hasPhoto: "그해 사진이 줄에 남아 있어요.",
  unknown: ago => YEAR[ago] + "에는 어디에 있었을까요?", later: "아직",
  bundleDone: "달력이 하나 더 생겼어요!",
});
