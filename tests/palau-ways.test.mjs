import assert from "node:assert/strict";
import test from "node:test";
import { readdir, readFile } from "node:fs/promises";
import * as R from "../site/studies/captain-dive/palau-rules.mjs?v=kid77";
import { cards, last, offers, places, talks, tasks, times, words } from "../site/studies/captain-dive/palau-words.mjs?v=kid77";
import { collect, keepWords, pack, replace, snapshot, summary, unpack } from "../site/studies/captain-dive/reef-keep.mjs?v=kid77";
import { clearJourney, isRecordName } from "../site/studies/captain-dive/reef-settings.mjs?v=kid77";
import { againRecord as okinawa, okinawaOver, yaeyamaKey } from "../site/studies/captain-dive/yaeyama-rules.mjs?v=kid77";
import { finish4, found } from "../site/studies/captain-dive/yaeyama4-rules.mjs?v=kid77";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid77";

const dir = new URL("../site/studies/captain-dive/", import.meta.url), text = name => readFile(new URL(name, dir), "utf8");
function store(entries = {}) {
  const map = new Map(Object.entries(entries));
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}
const whole = () => R.scenes.reduce((record, { id }) => R.finish(record, id, { lines: [[[1, 2], [3, 4]]], spots: [{ x: 1, z: 2 }], counted: 7, scattered: 0, pushed: 0, seen: 0, dots: [[5, 6]] }), R.normalize(null));

test("the record of Palau goes along to another phone as it stands, with a night of none kept", () => {
  const record = JSON.stringify(whole()), out = unpack(pack(collect({ [R.palauKey]: record })));
  assert.equal(out.ok, true);
  assert.equal(out.entries[R.palauKey], record);
  assert.equal(JSON.parse(out.entries[R.palauKey]).day.seen, 0);
  const there = store({ [R.palauKey]: "{}" });
  assert.equal(replace(there, out.entries).ok, true);
  assert.deepEqual(snapshot(there), { [R.palauKey]: record });
});
test("a file with a broken day is mended by the game's own reader, and one that is no record is left out", () => {
  const { entries } = unpack(pack({ [R.palauKey]: '{"day":{"step":"moon","placed":99,"seen":0}}' }));
  assert.deepEqual(JSON.parse(entries[R.palauKey]), R.normalize({ day: { step: "moon", placed: 99, seen: 0 } }));
  assert.deepEqual(collect({ [R.palauKey]: "[3]" }), {});
});
test("the comparison names the time of the day the record stands at", () => {
  assert.equal(summary({}).palau, undefined);
  assert.equal(keepWords.palauStory(summary({ [R.palauKey]: JSON.stringify(R.againRecord("count")) }).palau), "한낮 하는 중");
  assert.equal(keepWords.palauStory(summary({ [R.palauKey]: JSON.stringify(whole()) }).palau), "하루를 다 보냄");
  assert.equal(keepWords.palauStory(undefined), "없음");
});
test("a fresh start clears Palau with the seas before it", () => {
  assert.ok(isRecordName(R.palauKey));
  const localStorage = store({ [R.palauKey]: "{}", [yaeyamaKey]: "{}", other: "1" });
  clearJourney(false, { localStorage, sessionStorage: store() });
  assert.equal(localStorage.getItem(R.palauKey), null);
  assert.equal(localStorage.getItem("other"), "1");
});
test("the way to Palau opens when the fourth chapter of Yaeyama is over, and with nothing less", async () => {
  for (const broken of [null, "", "{", "3", "{}", JSON.stringify(okinawa("gather"))]) assert.equal(okinawaOver(broken), false);
  assert.equal(okinawaOver(JSON.stringify(finish4(found(okinawa("summer"))))), true);
  assert.match(await text("yaeyama4-play.mjs"), /words4\.palau, \(\) => page\.goTo\("palau\.html"\)/u);
});
test("one file alone writes the day, and it names no record of the seas before", async () => {
  for (const name of (await readdir(dir)).filter(name => /^palau.*\.(mjs|html|css)$/u.test(name))) {
    const source = await text(name);
    assert.ok(!source.includes("\r"), name + " has plain line ends");
    // What goes along in the tab on a full phone is no record: it only asks which journey this is.
    if (name === "palau-along.mjs") assert.ok(!/localStorage[.[]|storage\(\)\.|indexedDB|captain-yaeyama|jeju-journey/u.test(source), name);
    else assert.ok(!/localStorage|sessionStorage|indexedDB|captain-yaeyama|jeju-journey/u.test(source), name + " keeps no record of its own");
  }
});
test("the check room opens every scene of the day at its own step, in a record that holds nothing else", () => {
  const all = items.filter(item => !item.seed?.seaStep && item.kind !== "life" && groups.find(group => group.id === item.group).stage === "palau");
  // The room of light in the aquarium comes last: it opens with the whole day done, and is no scene of the day.
  const mine = all.filter(item => item.seed.palau !== "done"), rooms = all.filter(item => item.seed.palau === "done");
  assert.deepEqual(rooms.map(item => item.address), ["palau-light.html"]);
  assert.equal(all.at(-1), rooms[0]);
  assert.deepEqual(mine.map(item => item.seed.palau), R.scenes.map(scene => scene.id));
  assert.deepEqual(groups.filter(group => group.stage === "palau").map(group => group.label), ["1장", "2장", "3장", "4장", "5장", "생물"]);
  for (const item of mine) {
    const { localStorage } = makeRecords(item), id = item.seed.palau;
    assert.deepEqual([...localStorage.keys()], [R.palauKey]);
    assert.equal(JSON.parse(localStorage.get(R.palauKey)).day.step, id);
    assert.equal(R.stepOver(JSON.parse(localStorage.get(R.palauKey)), id), false);
  }
});

// ---- The words ----
const said = Object.entries(talks).flatMap(([id, talk]) => ["open", "done"].flatMap(part => {
  const name = id + " " + part, lines = talk[part];
  return typeof lines === "function" ? [0, 1, 5, 8].map(n => [name + " " + n, lines({ seen: n, counted: n, scattered: n })]) : [[name, lines]];
})).concat([["last open", last.open], ["last done", last.done]]);
test("Jin mentions scattering the school only if it happened during the count", () => {
  const counted = (counted, scattered) => R.finish(R.againRecord("count"), "count", { counted, scattered }).day;
  const few = counted(3, 0), apart = counted(7, 1);
  assert.equal(few.step, "whole");
  assert.equal(apart.step, "whole");
  assert.match(talks.whole.open(few)[0][1], /아직 못 센/u);
  assert.match(talks.whole.open(apart)[0][1], /떼가 흩어졌어/u);
  assert.doesNotMatch(talks.whole.open({})[0][1], /흩어/u);
  assert.match(talks.count.done(few)[1][1], /진이 본 수/u);
});
test("every scene has its talks, its task, its time and place, and a challenge has its offer", () => {
  for (const { id, time, when = time, place, skip } of R.scenes) {
    assert.ok(talks[id]?.open.length && talks[id].done, id);
    assert.equal(tasks[id].length, 3, id);
    assert.ok(times[time] && times[when] && places[place], id);
    assert.equal(!!offers[id], !!skip, id);
  }
  for (const id of R.speciesIds) assert.ok(cards[id].text, id);
});
test("a talk is five lines at the most, and every line fits its window", () => {
  for (const [name, lines] of said) {
    assert.ok(lines.length <= 5, name + ": " + lines.length);
    for (const [who, line] of lines) {
      assert.ok(line.length <= 62, name + ": " + line);
      if (who === "sils") assert.ok(line.split(" ").length <= 4, "Sils says little: " + line);
    }
  }
});
test("who has no picture says who that is, and a count short of the fisherman's is not called all of them", async () => {
  const { COUNT } = await import("../site/studies/captain-dive/palau2-rules.mjs?v=kid77"), first = who => said.flatMap(([, lines]) => lines).find(([one]) => one === who)[1];
  assert.match(first("fisher"), /어부예요/u);
  assert.match(first("ranger"), /레인저예요/u);
  assert.match(first("researcher"), /연구자예요/u);
  assert.equal(R.COUNTED, COUNT.fisher);
  for (let n = 1; n <= COUNT.fisher; n++) assert.equal(talks.count.done({ counted: n })[0][1].startsWith("모두"), n === COUNT.fisher, String(n));
});
test("nothing that is not certain, and no word the game does not use", () => {
  const all = JSON.stringify([said, last, tasks, offers, cards, words, R.species, Object.values(words).filter(w => typeof w === "function").map(w => w(3))]);
  for (const never of ["독이 없", "500만", "80%", "의식", "친구", "식구", "가족", "쉬움", "어려움", "쉬워", "어려워", "잡아요", "잡기를", "정답", "실패"]) assert.ok(!all.includes(never), never);
  assert.ok(!/[가-힣]넬|피싱|클릭/u.test(all));
});
