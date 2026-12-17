import test from "node:test";
import assert from "node:assert/strict";
import { fitIntro } from "../site/studies/captain-dive/reef-motion.mjs";
import { story } from "../site/studies/captain-dive/reef-story.mjs";

// Projected extents of a rocking boat, its passengers, bowl and buoy,
// measured on the unshifted home shot, in viewport heights from centre.
function checkDeck(w, h, area, model = "kid", box = [-.214, -.099, .217, .148]) {
  const { zoom, dx, dy } = fitIntro(w, h, area, model);
  assert(zoom > 0);
  const x = u => w / 2 + dx + h * zoom * u;
  const y = v => h / 2 + dy + h * zoom * v;
  const [left, top, right, bottom] = box;
  assert(x(left) > area.left && x(right) < area.right);
  assert(y(top) > area.top && y(bottom) < area.bottom);
  if (model === "kid") {
    const hullCentre = (y(-.0982) + y(.0944)) / 2;
    assert(Math.abs(hullCentre - (area.top + area.bottom) / 2) < 1);
  }
}

test("첫 화면에서 배의 가운데가 설명과 단추 사이에 오고 부표와 어항까지 들어간다", () => {
  for (const [w,h,top,bottom] of [
    [390,844,284,715], [412,915,284,786], [375,667,235,538], [360,640,235,511],
    [320,568,218,444], [390,844,163,715], [360,640,134,511],
  ]) checkDeck(w, h, { left: 0, right: w, top, bottom });
  for (let w = 320; w <= 768; w += 16) {
    for (let h = Math.max(w, 568); h <= 1366; h += 18) {
      checkDeck(w, h, { left: 0, right: w, top: .48 * h, bottom: h - 175 });
    }
  }
});

test("가로판은 상자 오른쪽을 쓰고 비교용 선장도 화면 안에 둔다", () => {
  const side = { left: 374, right: 828, top: 0, bottom: 390, side: true };
  const portrait = { left: 0, right: 360, top: 235, bottom: 511 };
  for (const [w,h,area] of [[844,390,side], [360,640,portrait]]) {
    checkDeck(w,h,area);
    checkDeck(w,h,area,"stick",[-.208,-.11,.399,.244]);
    checkDeck(w,h,area,"captain",[-.236,-.318,.780,.309]);
  }
});

test("첫 메모와 무전은 일곱 가지와 먼저 만날 다섯 가지를 구분하고 오렴 뒤에서 줄을 바꾼다", () => {
  assert.equal(story.forest, "앞바다에는 일곱 가지 물고기가 산다.");
  assert.equal(story.promise, "먼저 물고기 다섯 가지를 만나고 오렴.\n그러면 감태숲 너머에도 보내 주마.");
});
