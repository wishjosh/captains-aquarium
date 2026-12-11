import test from "node:test";
import assert from "node:assert/strict";
import { tankCollection } from "../site/studies/captain-dive/tank-rules.mjs";

test("tank caps each shoal at three while the guide keeps the full count", () => {
  const raw = { counts: [6, 2, 1], target: 2, runs: 4 };
  const cards = tankCollection(raw, "1,2,1");
  assert.deepEqual(
    cards.map((c) => [c.count, c.visible, c.fresh]),
    [
      [6, 3, false],
      [2, 2, true],
      [1, 1, true],
    ],
  );
  assert.deepEqual(raw, { counts: [6, 2, 1], target: 2, runs: 4 });
});
test("empty or damaged records retain the three search hints and never announce unseen fish", () => {
  const cards = tankCollection({ counts: [-1, NaN, null] }, "1,2");
  assert.deepEqual(
    cards.map((c) => c.habitat),
    ["모래 물길", "현무암 바위턱", "감태숲 안쪽"],
  );
  assert.ok(cards.every((c) => !c.visible && !c.fresh));
  assert.ok(tankCollection(null).every((c) => !c.count));
});
test("new requires an exact, known species ID, including zero", () => {
  const cards = tankCollection({ counts: [1, 1, 1] }, "0,,01,-1,3,1x");
  assert.deepEqual(
    cards.map((c) => c.fresh),
    [true, false, false],
  );
});
