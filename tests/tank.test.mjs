import test from "node:test";
import assert from "node:assert/strict";
import { seaOpen, forestSpecies } from "../site/studies/captain-dive/reef-story.mjs";
import { HABITATS, homeOf } from "../site/studies/captain-dive/reef-species.mjs";
import { tankCollection, tanks, openingTank, tankCount, tankSummary, homePose } from "../site/studies/captain-dive/tank-rules.mjs";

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
      [0, 0, false],
      [0, 0, false],
      [0, 0, false],
    ],
  );
  assert.deepEqual(raw, { counts: [6, 2, 1, 0, 5, 1, 7, 7, 7, 7], target: 2, runs: 4 });
});
test("a record saved with three species keeps its counts and gains empty slots", () => {
  const cards = tankCollection({ counts: [4, 2, 1], target: 1, runs: 3 });
  assert.deepEqual(
    cards.map((c) => c.count),
    [4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  );
  assert.deepEqual(
    cards.map((c) => c.name),
    ["자리돔", "가시복", "용치놀래기", "돌돔", "범돔", "파랑돔", "줄도화돔", "벵에돔", "자바리", "방어", "성대", "두툽상어", "노랑가오리"],
  );
  assert.deepEqual(
    cards.map((c) => c.method.split(" · ")[0]),
    ["따라붙기", "꾹 누르기", "따라붙기", "꾹 누르기", "따라붙기", "따라붙기", "따라붙기", "따라붙기", "꾹 누르기", "따라붙기", "따라붙기", "따라붙기", "꾹 누르기"],
  );
  // The four hold species each warn in their own way.
  assert.equal(new Set([1, 3, 8, 12].map((id) => cards[id].method)).size, 4);
});
test("empty or damaged records retain the search hints and never announce unseen fish", () => {
  const cards = tankCollection({ counts: [-1, NaN, null] }, "1,2");
  assert.deepEqual(
    cards.map((c) => c.habitat).slice(0, 3),
    ["바위턱 위", "큰 바위 틈과 입구", "모래 물길"],
  );
  assert.ok(cards.every((c) => c.habitat && c.livesIn && c.trait));
  assert.ok(cards.every((c) => !c.visible && !c.fresh));
  assert.ok(tankCollection(null).every((c) => !c.count));
});
test("new requires an exact, known species ID, including zero", () => {
  const cards = tankCollection({ counts: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }, "0,,01,-1,10,1x,5,9");
  assert.deepEqual(
    cards.map((c) => c.fresh),
    [true, false, false, false, false, true, false, false, false, true, false, false, false],
  );
});

test("the five tanks partition all thirteen species in habitat order", () => {
  const cards = tankCollection(null);
  assert.deepEqual(tanks.map(t => [t.sea, t.name, t.scene, t.ids]), [
    ["제주","바위 물살","surf",[7,0]],
    ["제주","바위 그늘","rock",[4,1,6]],
    ["제주","모래 물길","sand",[2,5]],
    ["제주","숲 너머","deep",[3,9,8]],
    ["제주","모래 바닥","seabed",[10,11,12]],
  ]);
  assert.deepEqual(tanks.flatMap(t => t.ids).sort((a,b) => a-b), cards.map(c => c.id));
  for (const t of tanks) {
    assert.deepEqual(t.ids, t.homes.flatMap(h => HABITATS.find(p => p.name === h.name).ids));
    for (const p of t.places) {
      assert.ok(t.homes.some(h => h.name === homeOf(p.id).name));
      assert.equal(cards[p.id].habitat,homeOf(p.id).name);
    }
  }
});

test("overview totals count species once, including repeat encounters", () => {
  const cards = tankCollection({ counts:[1,8,2,0,0,0,2,3,6,0] });
  assert.deepEqual(tanks.map(t => tankCount(t,cards)), [2,2,1,1,0]);
  assert.deepEqual(tanks.map(t => tankSummary(t,cards)), [
    {count:2,total:2,complete:true}, {count:2,total:3,complete:false},
    {count:1,total:2,complete:false}, {count:1,total:3,complete:false},
    {count:0,total:3,complete:false},
  ]);
});

test("only full tanks earn completion on the overview", () => {
  for (const t of tanks) {
    const total = t.ids.length;
    assert.deepEqual(tankSummary(t,tankCollection(null)), {count:0,total,complete:false});
    const full = tankCollection({ counts:Array(13).fill(7) });
    assert.deepEqual(tankSummary(t,full), {count:total,total,complete:true});
  }
});

test("the fourth tank shares the dive's gate including older records", () => {
  assert.deepEqual(new Set(tanks.slice(0,3).flatMap(t => t.ids)),new Set(forestSpecies));
  const counts = Array(10).fill(0);
  for (const id of forestSpecies.slice(0,6)) counts[id] = 1;
  assert.equal(seaOpen({counts}), false);
  assert.equal(seaOpen({counts, giftSeen:true}), true);
  counts[forestSpecies[6]] = 1;
  assert.equal(seaOpen({counts, awaitingBoard:true}), false);
  assert.equal(seaOpen({counts}), true);
  for (const id of tanks[3].ids) {
    counts.fill(0);
    counts[id] = 1;
    assert.equal(seaOpen({counts}), true);
  }
});

test("open the overview by default and the first saved arrival on return", () => {
  const cards = tankCollection({ counts:[1,1,1,0,1,1,1,1,1,1] });
  for (const [query,scene] of [[null,null],["",null],["4,1,2","rock"],["2,1","sand"],
    ["3,5","sand"],["8,2","deep"],["0,4","surf"],["3,03,,01,10",null],["6","rock"]]) {
    assert.equal(openingTank(cards,query)?.scene ?? null, scene);
  }
  assert.equal(openingTank(tankCollection(null),"4"),null);
});

test("all shoals stay near their spots and the yellowtail crosses the open water", () => {
  for (const place of tanks.flatMap(t => t.places).filter(p => p.id !== 10 && p.id !== 12)) {
    const wide = place.id === 9;
    let left = 1, right = 0;
    for (let n=1;n<=3;n++) for(let i=0;i<n;i++) for(let j=0;j<600;j++) {
      const pose=homePose(place,i,n,j/20);
      assert.ok(Math.abs(pose.x-place.x) <= (wide ? .271 : .18) && Math.abs(pose.y-place.y) < .08);
      assert.ok(pose.x>.10 && pose.x<.91 && pose.y>(wide ? .12 : .2) && pose.y<.82);
      assert.ok(Number.isFinite(pose.heading) && pose.size>0);
      if (n===1) {
        left = Math.min(left,pose.x);
        right = Math.max(right,pose.x);
      }
    }
    if (wide) assert.ok(right-left>.5);
  }
});
