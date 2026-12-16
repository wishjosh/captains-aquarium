import test from "node:test";
import assert from "node:assert/strict";
import { HABITATS, homeOf } from "../site/studies/captain-dive/reef-species.mjs";
import { tankCollection, tanks, openingTank, tankCount, homePose } from "../site/studies/captain-dive/tank-rules.mjs";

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
    ["바위턱 위", "큰 바위 틈과 입구", "모래 홈"],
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

test("Jeju groups resolve the actual dive habitats and leave the whole sea available", () => {
  const cards = tankCollection(null);
  assert.deepEqual(tanks.map(t => [t.sea,t.name,t.scene,t.ids]), [
    ["제주","바위 그늘","rock",[4,1,6]],
    ["제주","모래 물길","sand",[2,5]],
    ["제주","앞바다 모두","all",cards.map(c => c.id)],
  ]);
  for (const t of tanks.filter(t => t.homes.length)) {
    assert.deepEqual(t.ids, t.homes.flatMap(h => HABITATS.find(p => p.name === h.name).ids));
    assert.equal(new Set(t.ids).size,t.ids.length);
    for (const p of t.places) {
      assert.ok(t.homes.some(h => h.name === homeOf(p.id).name));
      assert.equal(cards[p.id].habitat,homeOf(p.id).name);
    }
  }
});

test("tank totals count species, not encounters, and do not expose empty species", () => {
  const cards = tankCollection({ counts:[1,8,2,0,0,0,2,0,0,0] });
  assert.deepEqual(tanks.map(t => tankCount(t,cards)), [2,1,4]);
  assert.deepEqual(tanks.map(t => tankCount(t,tankCollection(null))), [0,0,0]);
  assert.deepEqual(tanks.map(t => tankCount(t,tankCollection({ counts:Array(10).fill(7) }))), [3,2,10]);
});

test("return order chooses the first saved arrival, including species outside a local tank", () => {
  const cards = tankCollection({ counts:[1,1,1,0,1,1,1,1,1,1] });
  for (const [query,scene] of [[null,"all"],["","all"],["4,1,2","rock"],["2,1","sand"],
    ["3,5","sand"],["8,2","all"],["0,4","all"],["3,03,,01,10","all"],["6","rock"]]) {
    assert.equal(openingTank(cards,query).scene, scene);
  }
  assert.equal(openingTank(tankCollection(null),"4").scene,"all");
});

test("all shoals stay at their spots at every sampled phase", () => {
  for (const place of tanks.flatMap(t => t.places)) {
    for (let n=1;n<=3;n++) for(let i=0;i<n;i++) for(let j=0;j<600;j++) {
      const pose=homePose(place,i,n,j/20);
      assert.ok(Math.abs(pose.x-place.x) <= .18 && Math.abs(pose.y-place.y) < .08);
      assert.ok(pose.x>.10 && pose.x<.91 && pose.y>.2 && pose.y<.82);
      assert.ok(Number.isFinite(pose.heading) && pose.size>0);
    }
  }
});
