import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid76";
import * as W from "../site/studies/captain-dive/yaeyama3-rules.mjs?v=kid76";
import * as S from "../site/studies/captain-dive/yaeyama4-rules.mjs?v=kid76";
import { cards3, seen3, talks3 } from "../site/studies/captain-dive/yaeyama3-words.mjs?v=kid76";
import { cards4, seen4, talks4 } from "../site/studies/captain-dive/yaeyama4-words.mjs?v=kid76";
import { laterNoteLines } from "../site/studies/captain-dive/yaeyama-note.mjs?v=kid76";
import { otherGround } from "../site/studies/captain-dive/yaeyama-ground.mjs?v=kid76";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid76";
import { clearJourney } from "../site/studies/captain-dive/reef-settings.mjs?v=kid76";
import { collect, pack, unpack, replace, snapshot, summary } from "../site/studies/captain-dive/reef-keep.mjs?v=kid76";

const { three, ...autumn } = R.againRecord("moor"), key = R.yaeyamaKey;
const winter = [
  ["moor", W.moored], ["manta", r => W.meet3(r, "manta")], ["spots", W.matched],
  ["lamp", r => W.meet3(W.meet3(r, "lionfish"), "parrot")],
  ["octopus", r => W.meet3(r, "octopus")], ["bloom", W.finish3],
];
const spring = [
  ["village", r => S.meet4(S.meet4(r, "boxfish"), "sergeant")],
  ["measure", r => S.drawSpring(S.measured(r, 2.5))], ["plates", S.placed], ["gather", S.gathered],
  ["moon", S.rose], ["drift", r => S.passed(S.passed(S.passed(r)))], ["summer", r => S.finish4(S.found(r))],
];
const whole = S.finish4(S.found(R.againRecord("summer")));
const round = record => R.normalize(JSON.parse(JSON.stringify(record)));
function shelf() {
  const data = new Map();
  return { get length() { return data.size; }, key: i => [...data.keys()][i],
    getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
}
test("the thirteen scenes start in order, with stable checkpoints, and only after the preceding chapter", () => {
  assert.equal(W.canStart3(R.againRecord("again")), false);
  assert.equal(S.canStart4(R.againRecord("bloom")), false);
  let record = autumn;
  for (const [name, start, way, intro, task] of [["three", W.start3, winter, W.introduced, W.taskOf3], ["four", S.start4, spring, S.introduced, S.taskOf4]]) {
    record = start(record);
    assert.equal(start(record), record);
    for (const [id, act] of way) {
      assert.equal(record[name].step, id);
      assert.equal(task(record[name]).id, task(R.againRecord(id)[name]).id);
      assert.deepEqual(round(record), record);
      if (id !== "measure" && id !== "drift") record = intro(record, id);
      assert.deepEqual(round(record), record);
      record = act(record);
      assert.deepEqual(round(record), record);
      assert.deepEqual(act(record), record);
    }
    assert.equal(record[name].step, "done");
  }
  assert.deepEqual(record.two, autumn.two);
  assert.deepEqual(record.carried, autumn.carried);
  assert.deepEqual(record.three, whole.three);
  assert.deepEqual(record.four, whole.four);
  assert.equal(record.four.cm, 2.5);
  assert.deepEqual(record.corals, whole.corals);
  assert.deepEqual([record.clams.placed, record.two.clams, record.three.clams, record.four.clams], [10, 7, 5, 4]);
  assert.equal(record.four.page, "coral");
  assert.equal(S.finish4(R.againRecord("summer")).four.page, undefined);
});
test("two windows, one fish in each, advance the encounter in either order", () => {
  for (const [chapter, step, meet, ids, expected] of [["three", "lamp", W.meet3, W.lampFish, "octopus"], ["four", "village", S.meet4, S.speciesIds4, "measure"]]) {
    for (const order of [ids, [...ids].reverse()]) {
      const disk = shelf(); disk.setItem(key, JSON.stringify(R.againRecord(step)));
      const a = R.yaeyamaStore(() => disk), b = R.yaeyamaStore(() => disk);
      const one = a.read(), two = b.read();
      assert.equal(a.write(meet(one, order[0]))[chapter].step, step);
      const combined = b.write(meet(two, order[1]));
      assert.deepEqual([combined[chapter].step, combined[chapter].part], [expected, 0]);
      assert.deepEqual(a.write(one), combined);
      assert.deepEqual(R.normalize({ ...one, [chapter]: { ...combined[chapter], step } }), combined);
    }
  }
});
test("leaving a challenge is permanent progress but a later find wins over a skip", () => {
  const octopus = R.againRecord("octopus"), skipped = W.skipOctopus(octopus), found = W.meet3(octopus, "octopus");
  assert.deepEqual([skipped.three.step, skipped.three.octopus, skipped.three.met.octopus], ["bloom", "skipped", undefined]);
  assert.equal(R.together(W.finish3(skipped), found).three.octopus, "found");
  const drift = R.againRecord("drift"), twice = S.passed(S.passed(drift)), later = S.skipDrift(twice);
  assert.deepEqual([twice.four.step, twice.four.part, later.four.step, later.four.drift], ["drift", 2, "summer", "skipped"]);
  assert.equal(R.together(S.passed(twice), later).four.drift, "found");
  assert.deepEqual(round(later), later);
});
test("missing and damaged stages are restored from what survives, and unknown fields pass through", () => {
  for (const value of [null, 42, {}, [], { three: false, four: [3] }, { three: { met: ["parrot"], part: -1, step: null, clams: 69 } },
    { four: { met: { boxfish: 1 }, step: "unknown", cm: NaN, plates: 1, polyps: 7, drift: "no", page: "bad" } }]) {
    const record = R.normalize(value);
    assert.deepEqual(round(record), record);
  }
  assert.deepEqual(W.readThree({ step: "unknown", met: ["manta"], future: 7, spots: 3 }), { step: "spots", part: 0, met: { manta: {} }, future: 7 });
  assert.deepEqual(S.readFour({ step: "drift", part: 90 }), { step: "drift", part: 2 });
  assert.equal(S.readFour({}, { 4: S.SPRING }).step, "plates");
  assert.equal(S.readFour({ polyps: 3 }).part, 2);
  assert.equal(S.readFour({ page: "coral" }).step, "done");
  const overview = S.readFour({ step: "summer", part: 2, polyps: -1 });
  assert.equal(overview.page, undefined);
  assert.equal(S.finish4({ four: overview }).four.step, "done");
  assert.equal(S.readFour({ step: "done" }).page, "coral");
  assert.deepEqual(S.readFour({ cm: 99.99 }), S.readFour({}));
  for (const record of [R.againRecord("measure"), whole]) assert.deepEqual(R.together(record, autumn), record);
});
test("a journey file includes the chapter, fourth drawing and exchanged page, a reset invalidates old tabs", () => {
  const disk = shelf(), storage = { localStorage: disk, sessionStorage: shelf() };
  const past = R.yaeyamaStore(() => disk);
  past.write(whole);
  const file = unpack(pack(collect(snapshot(disk))));
  assert.equal(file.ok, true);
  assert.deepEqual(JSON.parse(file.entries[key]), whole);
  assert.deepEqual(summary(file.entries).yaeyama, { chapter: 4, finished: true });
  assert.deepEqual(summary({ [key]: JSON.stringify(R.againRecord("lamp")) }).yaeyama, { chapter: 3, finished: false });
  disk.setItem("elsewhere", "unchanged");
  clearJourney(false, storage);
  past.write(whole);
  assert.equal(past.stale, true);
  assert.equal(disk.getItem(key), null);
  assert.equal(replace(disk, file.entries).ok, true);
  assert.deepEqual(R.yaeyamaStore(() => disk).read(), whole);
  assert.equal(disk.getItem("elsewhere"), "unchanged");
});
test("practice copies have exactly one scene apiece and no player keys", () => {
  for (const [id, seq, name, next] of [["yaeyama3", W.steps3, "three", W.nextOf3], ["yaeyama4", S.steps4, "four", S.nextOf4]]) {
    assert.equal(groups.filter(g => g.id === id).length, 1);
    const group = items.filter(it => !it.seed?.seaStep && it.group === id);
    assert.deepEqual(group.map(it => it.seed.yaeyama), seq.map(s => s.id));
    for (const item of group) {
      const copy = makeRecords(item);
      assert.deepEqual([...copy.localStorage.keys()], [key]);
      const record = JSON.parse(copy.localStorage.get(key));
      assert.deepEqual(record, R.againRecord(item.seed.yaeyama));
      assert.deepEqual(round(record), record);
      assert.equal(item.done(copy), false);
      record[name].step = next(record[name].step);
      copy.localStorage.set(key, JSON.stringify(record));
      assert.equal(item.done(copy), true);
    }
  }
});
test("each new creature has a card and a caption, each scene has words and a task", () => {
  for (const [ids, cards, seen, seq, talks, task] of [[W.speciesIds3, cards3, seen3, W.steps3, talks3, W.taskOf3], [S.speciesIds4, cards4, seen4, S.steps4, talks4, S.taskOf4]]) {
    for (const id of ids) assert.ok(cards[id]?.text && seen[id]);
    for (const { id, parts } of seq) {
      assert.ok(talks[id].length);
      for (let part = 0; part < parts; part++) {
        const { line, why } = task({ step: id, part });
        assert.ok(line.length <= 28 && why.length <= 28, [line, why].join(" "));
        assert.match(why, /요\.$/u);
      }
    }
    for (const [speaker, line] of Object.values(talks).flat()) {
      assert.ok(["kid", "grandpa", "nagi", "morgan"].includes(speaker));
      assert.doesNotMatch(line, /잡[아기은을]|친구|식구|가족|쉬움|어려움|\n/u);
    }
  }
});
test("the moving stone is named only after the first discovery", () => {
  const clues = part => W.taskOf3({ step: "octopus", part });
  assert.doesNotMatch(JSON.stringify([talks3.octopus, clues(0)]), /문어/);
  assert.match(clues(1).line, /문어/);
});
test("another seabed uses its own edges, height, depth and shadow floor at both frame rates", () => {
  for (const fps of [30, 60]) {
    const terrain = otherGround({ bottom: () => -4, keepClear(p) { if (p.z > -1) return false; p.z = -1; return true; } });
    const p = terrain.newFloater(0, 0, 0, 0, 0, 1);
    for (let i = 0; i < fps; i++) terrain.swim(p, { mode: "walk", speed: 1, x: 0, z: -1 }, 1 / fps, 1);
    assert.equal(p.z, -1); assert.equal(p.y, .5);
    assert.equal(terrain.depthAt(0, 0, 1), 5); assert.equal(terrain.groundUnder(0, 0), -4);
  }
});

test("the spring rock shows four uncovered clams before they are measured", () => {
  const spring = R.againRecord("measure");
  assert.equal(spring.four.clams, undefined);
  assert.equal(spring.three.clams, 5);
  assert.deepEqual(R.rockClams(spring), { count: 4, underNet: false });
  assert.deepEqual(R.rockClams(S.measured(spring)), { count: 4, underNet: false });
  const autumn = R.againRecord("bloom");
  assert.deepEqual(R.rockClams(W.finish3(autumn)), { count: 5, underNet: false });
});

test("the notebook uses existing checkpoints for the later activities", () => {
  const blooms = R.againRecord("bloom");
  assert.deepEqual(laterNoteLines(blooms), ["가을에 본 만타를 겨울에 다시 알아봤어요."]);
  const moon = R.againRecord("moon");
  const before = [
    "가을에 본 만타를 겨울에 다시 알아봤어요.",
    "산호가 찾아올 받침을 놓았어요.",
    "봄 아침, 비늘돔이 함께 솟아오르는 모습을 찍었어요.",
  ];
  assert.deepEqual(laterNoteLines(moon), before);
  const witnessed = S.rose(moon), text = "보름밤에 산호가 알을 낳는 모습을 봤어요.";
  assert.deepEqual(laterNoteLines(witnessed), [...before, text]);
  const summer = S.skipDrift(witnessed);
  assert.deepEqual(laterNoteLines(S.found(summer)), [...before, text, "받침에서 새 산호 셋을 찾았어요."]);
  assert.deepEqual(laterNoteLines(R.againRecord("manta")), []);
});
