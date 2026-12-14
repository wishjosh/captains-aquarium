import test from "node:test";
import assert from "node:assert/strict";
import { tankCollection } from "../site/studies/captain-dive/tank-rules.mjs";

test("tank caps each shoal at its species' size while the guide keeps the full count", () => {
  const raw = { counts: [6, 2, 1, 0, 5, 1, 7, 7, 7, 7], target: 2, runs: 4 };
  const cards = tankCollection(raw, "1,2,1,3,5");
  assert.deepEqual(
    cards.map((c) => [c.count, c.visible, c.fresh]),
    [
      [6, 3, false],
      [2, 2, true],
      [1, 1, true],
      [0, 0, false],
      [5, 3, false],
      [1, 1, true],
      [7, 3, false],
      [7, 2, false],
      [7, 1, false],
      [7, 1, false],
    ],
  );
  assert.deepEqual(raw, { counts: [6, 2, 1, 0, 5, 1, 7, 7, 7, 7], target: 2, runs: 4 });
});
test("a record saved with three species keeps its counts and gains empty slots", () => {
  const cards = tankCollection({ counts: [4, 2, 1], target: 1, runs: 3 });
  assert.deepEqual(
    cards.map((c) => c.count),
    [4, 2, 1, 0, 0, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(
    cards.map((c) => c.name),
    ["자리돔", "가시복", "용치놀래기", "돌돔", "범돔", "파랑돔", "줄도화돔", "벵에돔", "자바리", "방어"],
  );
  assert.deepEqual(
    cards.map((c) => c.method.split(" · ")[0]),
    ["따라붙기", "꾹 누르기", "따라붙기", "꾹 누르기", "따라붙기", "따라붙기", "따라붙기", "따라붙기", "꾹 누르기", "따라붙기"],
  );
  // The three hold species each warn in their own way.
  assert.equal(new Set([1, 3, 8].map((id) => cards[id].method)).size, 3);
});
test("empty or damaged records retain the search hints and never announce unseen fish", () => {
  const cards = tankCollection({ counts: [-1, NaN, null] }, "1,2");
  assert.deepEqual(
    cards.map((c) => c.habitat).slice(0, 3),
    ["바위턱 위 물 가운데", "굴이 있는 큰 바위", "모래 물길과 자갈밭"],
  );
  assert.ok(cards.every((c) => c.habitat && c.description));
  assert.ok(cards.every((c) => !c.visible && !c.fresh));
  assert.ok(tankCollection(null).every((c) => !c.count));
});
test("new requires an exact, known species ID, including zero", () => {
  const cards = tankCollection({ counts: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }, "0,,01,-1,10,1x,5,9");
  assert.deepEqual(
    cards.map((c) => c.fresh),
    [true, false, false, false, false, true, false, false, false, true],
  );
});
