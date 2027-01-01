import assert from "node:assert/strict";
import test from "node:test";
import { readdir, readFile } from "node:fs/promises";
import * as M from "../site/studies/captain-dive/mariana-record.mjs?v=kid74";
import * as W from "../site/studies/captain-dive/mariana-words.mjs?v=kid74";
import { KINDS, ZONES, dropAt, ids, idsOf, keepDive, newDive } from "../site/studies/captain-dive/mariana-rules.mjs?v=kid74";
import { MOMENTS, lateAt } from "../site/studies/captain-dive/mariana-moments.mjs?v=kid74";
import { last as palauLast } from "../site/studies/captain-dive/palau-words.mjs?v=kid74";
import { collect, keepWords, pack, replace, snapshot, summary, unpack } from "../site/studies/captain-dive/reef-keep.mjs?v=kid74";
import { clearJourney, isRecordName } from "../site/studies/captain-dive/reef-settings.mjs?v=kid74";
import { palauKey } from "../site/studies/captain-dive/palau-rules.mjs?v=kid74";
import { groups, items, makeRecords } from "../site/studies/captain-dive/check-items.mjs?v=kid74";

const dir = new URL("../site/studies/captain-dive/", import.meta.url), text = name => readFile(new URL(name, dir), "utf8"), json = value => JSON.parse(JSON.stringify(value));
function store(entries = {}) {
  const map = new Map(Object.entries(entries));
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}
const both = { dark: true, body: true };
const keeps = (zone, about = {}) => ({ zone, seed: 3, moments: {}, feats: {}, cards: {}, ...about });

// ---- The record ----
test("a record that is broken in any way is read as a whole one, and reading it twice changes nothing", () => {
  const broken = [null, 3, "x", [], {}, { dive: 7 }, { dive: { zone: "moon" } }, { dive: { zone: "night", seed: "a", moments: [1, 2] } }, { deepest: -4 }, { deepest: 1e9 }, { deepest: "deep" }, { dives: -1 }, { dives: 1.4 },
    { cards: { comb: 1, angler: { dark: "yes", body: 1 }, whale: both } }, { cards: { comb: { ...both, at: -3 }, chain: { ...both, at: "x" } } }, { line: [[1]] }, { line: [[1, 2], ["a", 3], [2000, -5]] }, { told: true }, { bag: 1 }, { two: "true" }];
  for (const value of broken) {
    const record = M.normalize(value), name = JSON.stringify(value);
    assert.equal(record.v, 1, name);
    assert.ok(record.deepest >= 0 && record.deepest <= M.FLOOR, name);
    assert.ok(!record.dive || M.depths.includes(record.dive.zone), name);
    assert.ok(Object.keys(record.cards).every(id => ids.includes(id)), name);
    assert.deepEqual(M.normalize(json(record)), json(record), name);
    // Whatever comes out, a dive can begin from it.
    const s = newDive(M.startOf(record));
    assert.ok(ZONES.some(zone => zone.id === s.zone), name);
  }
  // A place that cannot be read is found again from how deep he has been, and the bag shows that he was on the floor.
  assert.equal(M.normalize({ deepest: 4100, dive: { zone: "moon" } }).dive.zone, "quiet");
  assert.equal(M.normalize({ deepest: 1500, dive: 5 }).dive.zone, "night");
  assert.equal(M.normalize({ bag: true }).deepest, M.FLOOR);
  assert.equal(M.normalize({ cards: { angler: both } }).deepest, 1000);
  assert.deepEqual(M.normalize({ line: [[1, 2], ["a", 3], [2000, -5]] }).line, [[1, 2], [1000, 0]]);
  assert.equal(M.normalize({ line: Array.from({ length: 200 }, (_, i) => [i, 5]) }).line.length, 40);
});
test("he leaves in the middle and goes on at that depth, with all he has seen", () => {
  let record = M.normalize(null);
  assert.deepEqual([M.begun(record), M.finished(record), M.startOf(record).zone], [false, false, "top"]);
  const s = newDive("night", { seed: 3 });
  s.metres = 1622.4;
  s.moments.night = s.moments.lure = true;
  s.cards.angler.dark = 1;
  record = M.dived(record, keepDive(s), s.metres, "angler");
  assert.deepEqual(record.cards.angler, { dark: true, at: 1622 });
  assert.equal(record.deepest, 1622);
  const again = newDive(M.startOf(M.normalize(json(record))));
  assert.deepEqual([again.zone, again.seed, again.cards.angler, again.moments.lure], ["night", 3, { dark: 1, body: 0 }, true]);
  // Met deeper on another dive, the card stays where it was.
  assert.equal(M.dived(record, keeps("quiet", { cards: { angler: { dark: 1, body: 1 } } }), 2600, "angler").cards.angler.at, 1622);
  assert.equal(M.dived(record, keeps("top"), 0).dive, undefined);
});
test("the ending that was not heard waits, and the next dive begins on the ship", () => {
  const up = M.rising(M.packed(M.dived(M.normalize(null), keeps("floor", { feats: { two: true } }), M.FLOOR)));
  assert.deepEqual([up.dives, up.bag, up.two, up.dive, M.pending(up), M.finished(up)], [1, true, true, undefined, true, true]);
  const over = M.told(up);
  assert.equal(M.pending(over), false);
  assert.equal(M.startOf(over).zone, "top");
  assert.equal(M.pending(M.rising(over)), false, "a second time the ending is known");
  assert.deepEqual(M.drawn(over, [[0, 500], [990, 480]]).line, [[0, 500], [990, 480]]);
});
test("two windows on one record keep what either has seen", () => {
  const shared = store(), a = M.marianaStore(() => shared), b = M.marianaStore(() => shared);
  a.read(); b.read();
  a.write(M.dived(M.normalize(null), keeps("night", { cards: { comb: { dark: 1, body: 1 } } }), 1500, "comb"));
  b.write(M.dived(M.normalize(null), keeps("dusk", { cards: { hatchet: { dark: 1, body: 0 } } }), 700, "hatchet"));
  const now = M.marianaStore(() => shared).read();
  assert.deepEqual(Object.keys(now.cards).sort(), ["comb", "hatchet"]);
  assert.deepEqual([now.deepest, now.dive.zone], [1500, "night"]);
  // One of them has come up again: the older dive of the other does not come back.
  a.write(M.told(M.rising(M.packed(now))));
  b.write(M.dived(now, keeps("quiet"), 4200));
  const after = M.marianaStore(() => shared).read();
  assert.deepEqual([after.dives, after.told, after.bag, after.dive], [1, true, true, undefined]);
});
test("whoever begins anew from the face of the sea does so on this page, after a reload and beside a second window, and loses nobody he has met", () => {
  for (const zone of M.depths) {
    // A record from before this was counted has no such number, and gets none by being read.
    const old = { v: 1, cards: { comb: { ...both, at: 300 } }, deepest: 7000, dives: 0, dive: { zone, seed: 3, moments: { light: true } }, line: [[0, 500], [990, 480]], bag: true }, shared = store({ [M.marianaKey]: JSON.stringify(old) });
    const a = M.marianaStore(() => shared), b = M.marianaStore(() => shared), saved = () => M.marianaStore(() => shared).read(), first = a.read();
    assert.ok(!("starts" in first), zone);
    assert.equal(b.read().dive.zone, zone);
    const now = a.write(M.anew(first));
    assert.deepEqual([M.startOf(now).zone, M.startOf(saved()).zone, saved().starts, saved().dive], ["top", "top", 1, undefined], zone);
    assert.deepEqual([saved().cards.comb, saved().line, saved().bag, saved().deepest], [{ ...both, at: 300 }, old.line, true, M.FLOOR], zone);
    // The other window still stands at the old place: what it has seen is kept, and it does not bring the place back.
    b.write(M.dived(b.read(), keeps(zone, { cards: { chain: { dark: 1, body: 1 } } }), 640, "chain"));
    assert.deepEqual([Object.keys(saved().cards), saved().dive, saved().starts], [["comb", "chain"], undefined, 1], zone);
    // He goes on in the first: his new place counts, though he has been deeper.
    a.write(M.dived(now, keeps("blue"), 210));
    assert.deepEqual([saved().dive.zone, Object.keys(saved().cards)], ["blue", ["comb", "chain"]], zone);
    assert.equal(a.write(M.anew(a.read())).starts, 2);
  }
  // Once he has been to the floor and come up, there is nothing left to be counted; and what cannot be read counts as nothing.
  const up = M.rising(M.packed(M.anew(M.normalize({ dive: { zone: "floor" } }))));
  assert.deepEqual(["starts" in up, up.dives], [false, 1]);
  for (const starts of [0, -1, "2", null, {}]) assert.ok(!("starts" in M.normalize({ starts })), String(starts));
});
test("a dive that is over stays over, however often the other window began anew", () => {
  const shared = store({ [M.marianaKey]: JSON.stringify(M.normalize({ dive: { zone: "floor", seed: 0, moments: {} } })) }), a = M.marianaStore(() => shared), b = M.marianaStore(() => shared);
  const mine = a.read(), other = b.read();
  a.write(M.told(M.rising(M.packed(mine))));
  b.write(M.anew(M.anew(other)));
  const now = M.marianaStore(() => shared).read();
  assert.deepEqual([now.dives, now.told, now.bag, now.dive, now.starts], [1, true, true, undefined, undefined]);
});
test("a depth done again adds what is new and touches nothing else", () => {
  const known = M.told(M.rising(M.packed(M.normalize({ cards: { comb: { ...both, at: 300 } } })))), kept = store({ [M.marianaKey]: JSON.stringify(known) }), page = M.marianaStore(() => kept);
  page.read();
  const start = M.againRecord("dusk");
  assert.deepEqual([start.dive.zone, start.dives, Object.keys(start.cards)], ["dusk", 0, []]);
  assert.equal(page.writeReplaySightings(start, start), false);
  assert.equal(page.writeReplaySightings(start, M.dived(start, keeps("dusk", { cards: { comb: { dark: 1, body: 1 } } }), 640, "comb")), false, "met again somewhere else is not new");
  assert.equal(kept.getItem(M.marianaKey), JSON.stringify(known), "nothing new, not a letter is changed");
  assert.ok(page.writeReplaySightings(start, M.dived(start, keeps("night", { feats: { two: true }, cards: { chain: { dark: 1, body: 1 }, comb: { dark: 1, body: 1 } } }), 1100, "chain")));
  const now = M.normalize(JSON.parse(kept.getItem(M.marianaKey)));
  assert.deepEqual([now.cards.chain, now.cards.comb, now.two, now.dive, now.dives, now.told], [{ ...both, at: 1100 }, { ...both, at: 300 }, true, undefined, 1, true]);
});
test("a depth done again never fills the card of one who was not met", () => {
  // The least anybody has met who has been to the floor.
  const four = Object.fromEntries(["comb", "angler", "amphipod", "snailfish"].map(id => [id, { ...both, at: 700 }])), known = JSON.stringify(M.told(M.rising(M.packed(M.normalize({ cards: four })))));
  for (const zone of M.depths) {
    const kept = store({ [M.marianaKey]: known }), page = M.marianaStore(() => kept), start = M.againRecord(zone);
    page.read();
    // Up again after a moment, as the page keeps it.
    const s = newDive(M.startOf(start), {});
    assert.equal(page.writeReplaySightings(start, M.dived(start, keepDive(s), s.metres)), false, zone);
    assert.equal(kept.getItem(M.marianaKey), known, zone);
    // With one new face at this depth, that face alone is added.
    const met = ids.find(id => KINDS[id].zone === zone && !four[id]);
    if (!met) continue;
    s.cards[met].dark = 1;
    assert.equal(page.writeReplaySightings(start, M.dived(start, keepDive(s), s.metres, met)), true, zone);
    const now = M.normalize(JSON.parse(kept.getItem(M.marianaKey))).cards;
    assert.deepEqual([Object.keys(now).sort(), now[met].dark, now[met].body], [[...Object.keys(four), met].sort(), true, undefined], zone);
  }
  assert.ok(["night", "slope"].every(zone => Object.keys(M.againRecord(zone).cards).some(id => !four[id])), "these two take some for known whom he has not met");
});
test("the record goes along to another phone, and a fresh start clears it", () => {
  const record = JSON.stringify(M.wholeRecord()), out = unpack(pack(collect({ [M.marianaKey]: record })));
  assert.equal(out.entries[M.marianaKey], record);
  const there = store({ [M.marianaKey]: "{}" });
  assert.equal(replace(there, out.entries).ok, true);
  assert.deepEqual(snapshot(there), { [M.marianaKey]: record });
  assert.deepEqual(collect({ [M.marianaKey]: "[3]" }), {});
  assert.deepEqual(JSON.parse(unpack(pack({ [M.marianaKey]: '{"dive":{"zone":"moon"},"deepest":4100}' })).entries[M.marianaKey]), json(M.normalize({ dive: { zone: "moon" }, deepest: 4100 })));
  assert.ok(isRecordName(M.marianaKey));
  const localStorage = store({ [M.marianaKey]: record, other: "1" });
  clearJourney(false, { localStorage, sessionStorage: store() });
  assert.deepEqual([localStorage.getItem(M.marianaKey), localStorage.getItem("other")], [null, "1"]);
});
test("the comparison of two records says how deep he has been", () => {
  const story = record => keepWords.marianaStory(summary(record ? { [M.marianaKey]: JSON.stringify(record) } : {}).mariana);
  assert.deepEqual([story(null), story({}), story(M.againRecord("blue")), story(M.dived(M.normalize(null), keeps("quiet"), 4180)), story(M.wholeRecord())], ["없음", "없음", "내려가는 중", "4,100m까지 내려감", "바닥까지 다녀옴"]);
});
test("one file alone knows the key of the dive, beside those that carry and clear it and the tank that opens the window", async () => {
  const named = [];
  for (const name of (await readdir(dir)).filter(name => /\.(mjs|html|css)$/u.test(name))) if ((await text(name)).includes("captain-mariana-v1")) named.push(name);
  assert.deepEqual(named.sort(), ["mariana-record.mjs", "reef-settings.mjs", "tank.mjs"]);
});

// ---- The words ----
const about = [{ whole: true, met: { snailfish: both } }, { whole: false, met: {} }];
const spoken = [["", W.talks], ["later ", W.laterTalks]].flatMap(([when, all]) => Object.entries(all).flatMap(([id, said]) => typeof said === "function" ? about.map(it => [when + id, said(it)]) : [[when + id, said]]))
  .concat([["last", W.last.done], ["known", W.last.known]]);
const all = JSON.stringify([spoken, W.alone, W.last, W.cards, W.book, W.sheets, W.film, W.words, W.names, W.depthNames, W.windowWord, palauLast, Object.values(KINDS).map(kind => [kind.name, kind.short])]);
test("every talk belongs to a moment of the dive, is five lines at the most, and fits its window", () => {
  for (const id of [...Object.keys(W.talks), ...Object.keys(W.laterTalks), ...Object.keys(W.alone)]) assert.ok(MOMENTS[id], id);
  for (const [name, lines] of spoken) {
    assert.ok(lines.length >= 1 && lines.length <= 5, name + ": " + lines.length);
    for (const [who, line] of lines) {
      assert.ok(W.names[who], name + ": " + who);
      assert.ok(line.length <= 62, name + ": " + line);
      if (who === "sils") assert.ok(line.split(" ").length <= 4 && !/요[.!?]?$/u.test(line), "Sils says little, and plainly: " + line);
      if (["morgan", "crew"].includes(who)) assert.ok(line.split(/(?<=[.!?])\s+/u).every(part => /(요|니다)[.!?]$/u.test(part)), who + ": " + line);
    }
  }
});
test("nobody speaks from the pink light to the moment in the dark, and that is when the fish is there", () => {
  for (const id of ["pink", "snailfish", "there"]) assert.ok(!W.talks[id] && !W.laterTalks[id] && !W.alone[id], id);
});
test("what the dark was for is said when the fish has gone, and at the end of the fish only the doctor speaks", () => {
  assert.deepEqual(W.talks.afterMeet.map(([who]) => who), ["kid", "sils", "kid"]);
  assert.match(W.talks.afterMeet[0][1], /앞에 있다는 걸 알았어/u);
  assert.deepEqual(W.talks.fishend.map(([who]) => who), ["morgan"]);
  assert.ok(!W.laterTalks.afterMeet && !W.laterTalks.fishend);
});
test("whoever looks large in the lamp is told in its true size, and as it was measured", () => {
  const encounter = W.talks.angler.map(([, line]) => line).join(" ");
  assert.match(encounter, /빛으로 먹이를 꾀나 봐요/u);
  assert.doesNotMatch(encounter, /44cm/u);
  assert.match(W.talks.fishend[0][1], /안 보이네요.*노트/u);
  assert.match(W.talks.bag[0][1], /붙어 있나 봐도 돼요/u);
  for (const [id, size] of [["angler", "가장 큰 암컷이 44cm쯤"], ["amphipod", "잰 것은 2~5cm"], ["snailfish", "잰 것은 9~24cm"]]) assert.ok(W.cards[id].text.includes(size), id);
});
test("the end says how the others are met only to whoever has an empty card", async () => {
  const source = await text("mariana-frame.mjs"), [, says] = source.match(/const (all = ids\.every\(.+?\), news = .+?);\n/u), news = (record, two = false) => new Function("ids", "record", "dive", "sheets", "words", "const " + says + "; return news")(ids, { dives: 2, ...record }, { s: { feats: { two } } }, W.sheets, W.words);
  const cards = M.wholeRecord().cards, { atolla, ...others } = cards, { unmet, window } = W.sheets;
  assert.deepEqual([news({ cards }), news({ cards: others }), news({ cards: { ...others, atolla: { dark: true } } })], [[], [unmet], [unmet]]);
  // Two lines at the most: three do not fit the smallest screen with large letters.
  assert.deepEqual([news({ cards: others, dives: 1 }), news({ cards: others, dives: 1 }, true), news({ cards: others }, true)], [[window, unmet], [window, W.words.feat], [W.words.feat]]);
  assert.equal(W.sheets.unmet, "아직 못 만난 생물은 등불을 끄고 기다리면 만날 수 있어요.");
});
test("the ship answers later the deeper he is, and he himself never waits", async () => {
  const waitOf = (await text("mariana-talk.mjs")).match(/export const waitOf = (.+);\n/u)[1], wait = new Function("LEAST", "return " + waitOf)(.3);
  const lines = W.talks.floor, at = [200, 1000, 4000, 6000, 8200, 10900].map(metres => wait(lines, 1, lateAt(metres)));
  assert.ok(at.every((one, i) => !i || one > at[i - 1] || one === 0), at.join(" "));
  assert.ok(at[0] === 0 && at.at(-1) >= 3 && at.at(-1) <= 4.5, at.join(" "));
  lines.forEach(([who], i) => { if (who === "kid") assert.equal(wait(lines, i, 3.6), 0); });
  assert.equal(wait(W.talks.sunset, 0, 1.5), 0, "whoever speaks first is not waited for");
});
test("whoever goes on in the middle is told what he came for, wherever nothing is said at that depth anyway", () => {
  assert.deepEqual(Object.keys(W.words.resume), M.depths.filter(zone => !["blue", "slope"].includes(zone)));
  for (const [zone, line] of Object.entries(W.words.resume)) assert.ok(line.length <= 36 && line.split(/(?<=[.!?])\s+/u).every(part => /요\.$/u.test(part)), zone + ": " + line);
});
test("nothing that is not certain, and no word the game does not use", () => {
  for (const never of [/1만 994|10,?994|10994/u, /[0-9한두세네]+ ?(명|사람)이? ?내려/u, /보호구역/u, /광물|채굴/u, /이 해구에 (사는|산다|살아)/u, /가장 깊은 물고기|가장 깊이 사는/u, /대학원생|카누/u, /mattingan|metaw|마팅안|메타우|차모로|레팔루와시|캐롤리니언/iu,
    /친구|식구|가족/u, /쉬움|어려움|쉬워|어려워/u, /잡아요|잡기|잡았/u, /정답|실패|틀렸/u, /깨끗해졌|깨끗해져/u, /빛나지 않|빛을 내지 않/u, /무서|죽/u, /검정|괴물/u, /[가-힣]넬|클릭/u]) assert.ok(!never.test(all), String(never));
  assert.match(all, /1만 900m가 넘는/u);
  // The two names that only explain are nowhere called names, and the notebook says so.
  assert.ok(!/(심해아귀|마리아나 꼼치)(라는|라고|의 이름|가 이름)/u.test(all));
  assert.match(W.book.names, /풀어 쓴/u);
});
test("the cards say nothing of what only the game has made", () => {
  for (const id of ids) {
    const { latin, text: line } = W.cards[id];
    assert.ok(latin && line, id);
    for (const never of [/물러나|돌아와|돌아온다/u, /대답/u, /멀리서/u, /빛나지|빛이 없/u, /따라가/u, /눈이 /u, /피해/u]) assert.ok(!never.test(line), id + ": " + line);
  }
  assert.ok(!/해구/u.test(W.cards.angler.text), "no anglerfish is known from the trench");
});
test("after Palau Dr Morgan offers the sea without a star, and nobody has to go", async () => {
  assert.deepEqual(palauLast.done.map(([, line]) => line), ["어젯밤 하늘이랑 똑같네요!", "하늘이 아니에요. 누군가의 옆구리랍니다. 만나러 가려면 3월까지 기다려야 해요.", "그동안 별이 하나도 없는 바다에 가 볼래요?", "별이 없으면 깜깜하잖아요.", "거기서는 생물이 빛나요."]);
  assert.deepEqual([palauLast.go, palauLast.march, palauLast.later], ["가 볼래요", "3월로 가요", "나중에 갈래요"]);
  assert.match(await text("palau-frame.mjs"), /last\.go, \(\) => goTo\("mariana\.html"\)/u);
});

// ---- The notebook, the window and the check room ----
test("every one has a place at its depth in the tall picture, the first met above, and no two cards lie on each other", async () => {
  const source = (await text("mariana-note.mjs"));
  const [, marks] = source.match(/const marks = (\[\[.+?\]\]), END/u), [, usual] = source.match(/const usual = (\{.+?\});/u), [, places] = source.match(/const places = (\{[\s\S]+?\n\});/u);
  const read = body => new Function("FISH_END", "FLOOR", "return " + body)(8200, M.FLOOR), slots = read(places), at = read(usual), height = read(marks);
  assert.deepEqual(Object.keys(at).sort(), [...ids].sort());
  for (const [zone, list] of Object.entries(slots)) {
    assert.equal(list.length, idsOf(zone).length, zone);
    const from = height.find(([m]) => m === ZONES.find(it => it.id === zone).from)[1];
    for (const [, top] of list) assert.ok(zone === "floor" ? top < from : top >= from, zone);
  }
  for (const side of ["left", "right"]) {
    const tops = Object.values(slots).flat().filter(([where]) => where === side).map(([, top]) => top).sort((a, b) => a - b);
    assert.ok(tops.every((top, i) => !i || top - tops[i - 1] >= 168), side + ": " + tops);
  }
  assert.ok(dropAt(200) > dropAt(1000) && dropAt(1000) > dropAt(M.FLOOR));
});
test("the window in the aquarium shows only films, and only to whoever has been to the floor", async () => {
  const door = await text("mariana-window-door.mjs"), page = await text("mariana-window.mjs"), html = await text("mariana-window.html");
  assert.match(door, /!record \|\| !finished\(record\)/u);
  assert.match(page, /if \(!finished\(record\)\) \{ location\.replace\("tank\.html"\)/u);
  assert.match(html, /생물은 깊은 바다에 있어요/u);
  assert.match(html, /영상/u);
  assert.ok(!/\.write\(|setItem/u.test(page), "it writes nothing");
  assert.match(page, /const films = met\.length \? met : \[\{ \.\.\.FILMS\[0\], cast: \[\] \}\]/u, "a record that names nobody has a film too");
});
test("the check room opens every depth in a record that stands there", () => {
  const mine = items.filter(item => item.group === "trench");
  assert.equal(groups.find(group => group.id === "trench").stage, "mariana");
  for (const zone of ["top", ...M.depths]) assert.ok(mine.some(item => item.seed.mariana === zone), zone);
  for (const item of mine) {
    const { localStorage } = makeRecords(item), saved = JSON.parse(localStorage.get(M.marianaKey) ?? "null");
    assert.ok(localStorage.has(palauKey), item.name);
    if (item.done) assert.equal(!!item.done({ localStorage }), false, item.name + " is not over when it is opened");
    if (M.depths.includes(item.seed.mariana)) assert.equal(saved.dive.zone, item.seed.mariana);
  }
  assert.equal(M.depthOver(M.againRecord("night"), "dusk"), true);
  assert.equal(M.depthOver(M.wholeRecord(), "floor"), true);
});
