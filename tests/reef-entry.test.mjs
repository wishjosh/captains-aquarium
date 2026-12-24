import test from "node:test";
import assert from "node:assert/strict";
import { entryLayout, entryPlan, bindIntroReview } from "../site/studies/captain-dive/reef-entry.mjs";
const reef = "https://game.invalid/dive/reef.html";

test("첫 방문과 재방문 모두 갑판의 안내는 접힌 채로 시작한다", () => {
  assert.deepEqual(entryPlan(reef, "", [0,0]), {cover:true,info:false});
  assert.deepEqual(entryPlan(reef, "", [0,1]), {cover:true,info:false});
  assert.equal(entryPlan(reef, "https://else.invalid/dive/tank.html", [1]).cover, true);
});

test("수조에서 갑판으로 돌아올 때와 비교판은 입구를 건너뛴다", () => {
  assert.deepEqual(entryPlan(reef, new URL("tank.html?id=1", reef), [1]), {cover:false,info:false});
  assert.deepEqual(entryPlan(reef, new URL("jeju.html?at=c3-young", reef), [1]), {cover:false,info:false});
  for (const q of ["?who=captain","?study=duel","?study=shoal","?target=2"])
    assert.equal(entryPlan(reef+q, "", [0]).cover, false);
});

test("합본의 자르기와 제목 자리를 맞추고 반원과 모자 위를 비워 둔다", () => {
  for (const [w,h,x,y,cw,mark,top] of [[390,844,43,104,764,338,47],[320,568,41,208,770,272,21]]) {
    const layout = entryLayout(w,h);
    for (const [key,expected] of Object.entries({x:-x*w/cw,y:-y*w/cw,width:854*w/cw,mark,top}))
      assert(Math.abs(layout[key]-expected)<.01);
  }
  for (const ratio of [1,1.4,1.775,2,2.16,2.24,2.4,2.6]) {
    const {width,x,top,mark,hat} = entryLayout(360,360*ratio);
    assert(x+width*75/854>0 && x+width*758/854<360);
    assert(top+mark*345/1053<hat-10);
  }
});

function reviewDeck(counts, query = "", tankHidden = false) {
  const plan = entryPlan(reef + query, "", counts);
  const button = { hidden: true, setAttribute(name, value) { this[name] = value; } };
  const info = { hidden: !plan.info, classList: new Set() };
  const title = { hidden: !counts.some(Boolean) };
  const changes = [];
  bindIntroReview({ button, info, title, counts, tank: { hidden: tankHidden },
    onChange() { changes.push([info.hidden, button["aria-expanded"]]); } });
  return { button, info, title, changes };
}

test("수조 링크가 없는 비교판에는 설명 단추가 없다", () => {
  for (const page of [reviewDeck([1], "?study=ring", true)]) {
    assert.equal(page.button.hidden, true);
    assert.equal(page.button.onclick, undefined);
    assert.equal(page.info.hidden, false);
  }
});

test("첫 대화가 끝난 빈 도감에서도 설명 세 줄을 다시 볼 수 있다", () => {
  const { button, info, title } = reviewDeck([0,0]);
  assert.ok(!button.hidden && info.hidden);
  button.onclick();
  assert.ok(!info.hidden && title.hidden);
});

test("수집 기록이 있으면 제목 없이 설명을 다시 열고 닫을 때마다 갑판을 맞춘다", () => {
  const counts = [0,1];
  const { button, info, title, changes } = reviewDeck(counts);
  assert(!button.hidden && info.hidden);
  assert.equal(button.textContent, "설명 다시 보기");
  button.onclick();
  assert(!info.hidden && title.hidden && info.classList.has("review"));
  assert.equal(button.textContent, "설명 닫기");
  button.onclick();
  assert.equal(button.textContent, "설명 다시 보기");
  assert.deepEqual(changes, [[false,"true"],[true,"false"]]);
  button.onclick();
  assert.deepEqual(counts, [0,1]);
  assert(reviewDeck(counts).info.hidden);
});

test("수조 링크가 있는 비교판의 기존 설명은 열린 채로 시작한다", () => {
  const {button, info, title} = reviewDeck([1], "?who=stick");
  assert(!button.hidden && !info.hidden && !title.hidden);
  assert.equal(button.textContent, "설명 닫기");
  button.onclick();
  assert(info.hidden);
  button.onclick();
  assert(!info.hidden && title.hidden);
});
