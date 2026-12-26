import test from "node:test";
import assert from "node:assert/strict";
import { MAX_FILE, carries, clean, collect, fileApp, fileName, fileVersion, keepWords, pack, replace, snapshot, summary, unpack,
} from "../site/studies/captain-dive/reef-keep.mjs?v=kid48";
import { clearJourney, journeyKey as K, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid48";
import { keys } from "../site/studies/captain-dive/jeju-rules.mjs?v=kid48";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs?v=kid48";
import { guideStore } from "../site/studies/captain-dive/reef-guide.mjs?v=kid48";
import { storedProgress } from "../site/studies/captain-dive/reef-compare.mjs?v=kid48";
import { normalizeRestore, phase, restoreStore } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid48";
import { farStore, normalizeFar, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid48";
import { urchinStore } from "../site/studies/captain-dive/urchin-rules.mjs?v=kid48";
import { forestAfter, forestStore, guests, photoKey } from "../site/studies/captain-dive/forest-rules.mjs?v=kid48";

const jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBw==";
// A store like the browser's, with room for `limit` letters when one is given.
function storage(limit = Infinity) {
  const data = new Map();
  const size = () => [...data].reduce((sum, [name, text]) => sum + name.length + text.length, 0);
  return {
    data,
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: name => data.has(name) ? data.get(name) : null,
    setItem(name, text) {
      const before = data.get(name);
      data.set(name, String(text));
      if (size() > limit) {
        before === undefined ? data.delete(name) : data.set(name, before);
        throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
      }
    },
    removeItem: name => void data.delete(name),
  };
}
// A whole journey, written by the game's own stores.
function finished(store = storage()) {
  const get = () => store;
  store.setItem(K, JSON.stringify(initialRecord({ counts: Array(14).fill(1), runs: 31, giftSeen: true, rockMemoSeen: true,
    kelpRadioSeen: true, tutorial: { opening: true, near: true, joined: true, bowl: true }, photos: [0, 0, 2] })));
  store.setItem(keys.turnTip, "1");
  guideStore(get).save({ returns: 2, pick: 5 });
  storedProgress(get, keys.notebook).save({ asked: true, reported: true, ending: 4,
    seen: { white: jpeg, forest: jpeg, abalone: jpeg, young: true, coral: jpeg, grouper: jpeg } });
  const four = restoreStore(get);
  four.save(normalizeRestore({ phase: phase.done, found: Array(5).fill(true), planted: Array(5).fill(true),
    work: Array(5).fill(3.5), grow: 36, photo: true, photoSite: 1, beforeSite: 2, visits: 3 }));
  for (const slot of ["before", "after", "fish"]) assert.equal(four.photo(slot, jpeg), jpeg);
  const five = farStore(get, {});
  five.save(normalizeFar({ stage: stage.done, ship: { knots: [1, 1, 1], barnacles: Array(5).fill([1, 1, 1]), anchor: 1 },
    turtle: [1, 1, 1], fins: [1, 1, 1, 1, 0, 0], found: true, leap: true, finale: 1, finRadio: true }));
  for (const slot of ["ship", "turtle", "dolphin"]) assert.equal(five.photo(slot, jpeg), jpeg);
  const again = farStore(get, { revisit: true });
  again.save(normalizeFar({ stage: stage.dolphin, ship: five.read().ship, turtle: [1, 1, 1] }, stage.turtle));
  again.photo("turtle", jpeg);
  urchinStore(get).add(17);
  const forest = forestStore(get);
  forest.put(forestAfter(40));
  for (const guest of forest.read().guests) forest.photo(guest.s, jpeg);
  return store;
}
const texts = store => Object.fromEntries(store.data);

test("the keys that travel are the journey's own, and nothing of one tab or of a trial", () => {
  const store = finished();
  for (const name of store.data.keys()) assert.equal(carries(name), true, name);
  assert.equal(store.data.size, 20, "every key of a whole journey is counted here");
  for (const name of [journeyResetKey, K + "-berth", "captain-dive-jeju-map-visit", keys.chase, keys.chapter3,
    keys.notebook + "-memo-2", keys.chapter4 + "-find", keys.chapter4 + "-journey-find", keys.chapter5 + "-trial-ship",
    photoKey(1), photoKey("0x"), K + "-tomorrow", K + "-today-photo-x", "old-game", "__proto__", "constructor"]) assert.equal(carries(name), false, name);
  for (const guest of guests) assert.equal(carries(photoKey(guest.s)), true);
});

test("a record the game wrote comes out of the file letter for letter", () => {
  const store = finished(), before = texts(store);
  const file = pack(collect(snapshot(store)), new Date(2026, 11, 26, 9, 30));
  const got = unpack(file);
  assert.equal(got.ok, true);
  assert.equal(got.left, 0);
  assert.deepEqual(got.entries, before);
  assert.equal(got.made.getTime(), new Date(2026, 11, 26, 9, 30).getTime());
  assert.equal(fileName(new Date(2026, 11, 26, 23, 59)), "캡틴아쿠아리움_기록_2026-12-26.json");
  assert.equal(fileName(new Date(2027, 0, 5)), "캡틴아쿠아리움_기록_2027-01-05.json");
  assert.doesNotMatch(file, new RegExp(journeyResetKey));
});

test("only what the game's own readers accept is kept", () => {
  assert.equal(clean(K, "{"), null);
  assert.equal(clean(K, "[1]"), null);
  assert.equal(clean(K, 7), null);
  assert.deepEqual(JSON.parse(clean(K, JSON.stringify({ counts: [1, "x", -4], runs: 2.9, extra: "<script>", giftSeen: "yes" }))),
    initialRecord({ counts: [1, 0, 0], runs: 2 }));
  assert.equal(clean(keys.turnTip, "true"), null);
  assert.equal(clean(keys.chapter4 + "-fish", "data:text/html;base64,PHNjcmlwdD4="), null);
  assert.equal(clean(keys.chapter4 + "-fish", jpeg + '" onerror="x'), null);
  assert.equal(clean(keys.chapter4 + "-fish", "https://example.com/a.jpg"), null);
  assert.equal(clean(keys.chapter4 + "-fish", jpeg), jpeg);
  // A picture that is not one stays a plain mark in the notebook, as the notebook itself reads it.
  const note = JSON.parse(clean(keys.notebook, JSON.stringify({ asked: true, seen: { white: "javascript:alert(1)", forest: jpeg } })));
  assert.deepEqual(note, { asked: true, seen: { white: true, forest: jpeg }, reported: false });
  // Chapter 4 cannot claim more than its beds show.
  assert.equal(JSON.parse(clean(keys.chapter4, JSON.stringify({ phase: 14 }))).phase, phase.find);
  assert.equal(JSON.parse(clean(keys.chapter5, JSON.stringify({ stage: 14 }))).stage, stage.ship);
});

test("a file that is not ours, cut short, too large or of a later shape is refused", () => {
  const file = pack(collect(snapshot(finished())));
  assert.deepEqual(unpack(file.slice(0, file.length / 2)), { ok: false, why: "cut" });
  assert.deepEqual(unpack(file.slice(0, -1)), { ok: false, why: "cut" });
  assert.deepEqual(unpack(""), { ok: false, why: "other" });
  assert.deepEqual(unpack("not json"), { ok: false, why: "other" });
  assert.deepEqual(unpack('{"name":"something else","version":1}'), { ok: false, why: "other" });
  assert.deepEqual(unpack("[]"), { ok: false, why: "other" });
  assert.deepEqual(unpack(JSON.stringify({ app: fileApp, version: 1, keys: [] })), { ok: false, why: "other" });
  assert.deepEqual(unpack(JSON.stringify({ app: fileApp, version: "1", keys: {} })), { ok: false, why: "other" });
  assert.deepEqual(unpack(JSON.stringify({ app: fileApp, version: fileVersion + 1, keys: {} })), { ok: false, why: "newer" });
  assert.deepEqual(unpack("x".repeat(MAX_FILE + 1)), { ok: false, why: "big" });
  assert.deepEqual(unpack(undefined), { ok: false, why: "big" });
  assert.equal(unpack("\ufeff" + file).ok, true);
  for (const why of ["big", "cut", "other", "newer", "full", "store"]) assert.equal(typeof keepWords[why], "string", why);
});

test("a later game's file with keys unknown here: the known ones are carried and the rest are counted", () => {
  const entries = { ...collect(snapshot(finished())), [K + "-tomorrow"]: '{"day":3}', [K + "-tomorrow-photo-a"]: jpeg,
    [journeyResetKey]: "9", [keys.chapter4 + "-after"]: "broken" };
  const got = unpack(JSON.stringify({ app: fileApp, version: fileVersion, made: "nonsense", keys: entries }));
  assert.equal(got.ok, true);
  assert.equal(got.left, 4);
  assert.equal(got.made, null);
  assert.equal(Object.keys(got.entries).length, 19);
  assert.equal(journeyResetKey in got.entries, false);
  assert.match(keepWords.left(got.left), /4개/u);
});

test("the summary tells species, chapter and pictures as the map counts them", () => {
  assert.deepEqual(summary({}), { species: 0, total: 14, started: false, finished: false, chapter: 1, photos: 0 });
  const whole = summary(snapshot(finished()));
  assert.deepEqual(whole, { species: 14, total: 14, started: true, finished: true, chapter: 5, photos: 15 });
  assert.equal(keepWords.story(whole), "5장까지 마침");
  const part = storage();
  part.setItem(K, JSON.stringify(initialRecord({ counts: Array(13).fill(1), runs: 9, giftSeen: true })));
  storedProgress(() => part, keys.notebook).save({ asked: true, reported: true, ending: 4,
    seen: { white: jpeg, forest: jpeg, abalone: jpeg, young: jpeg, coral: jpeg, grouper: jpeg } });
  restoreStore(() => part).save(normalizeRestore({ phase: phase.grow, found: Array(5).fill(true), grow: 12 }));
  const four = summary(snapshot(part));
  assert.deepEqual([four.species, four.chapter, four.finished, four.photos], [13, 4, false, 6]);
  assert.equal(keepWords.story(four), "4장 하는 중");
  assert.equal(keepWords.story(summary({})), "시작 전");
});

test("a record is replaced whole, and pages that were open before no longer write over it", () => {
  const store = storage();
  store.setItem("old-game", "untouched");
  store.setItem(K, JSON.stringify(initialRecord({ counts: [1, 1, 1], runs: 3 })));
  store.setItem(keys.guide, '{"returns":1,"pick":null}');
  store.setItem(K + "-left-by-an-older-game", "1");
  // A page of the game that was open before the change.
  const open = restoreStore(() => store), tab = urchinStore(() => store);
  open.read();
  tab.read();
  const mine = texts(store), file = collect(snapshot(finished()));
  const done = replace(store, file);
  assert.equal(done.ok, true);
  assert.deepEqual(done.before, Object.fromEntries(Object.entries(mine).filter(([name]) => name !== "old-game")));
  assert.deepEqual(snapshot(store), file);
  assert.equal(store.getItem("old-game"), "untouched");
  assert.equal(store.getItem(journeyResetKey), "1");
  open.save(normalizeRestore({ phase: phase.find }));
  tab.add(99);
  assert.deepEqual(snapshot(store), file, "the older page's writes are dropped");
  // One way back: letter for letter what stood there.
  const back = replace(store, done.before);
  assert.equal(back.ok, true);
  assert.deepEqual(back.before, file);
  assert.deepEqual(texts(store), { ...mine, [journeyResetKey]: "2" });
});

test("a fresh start elsewhere and a record brought back do not undo each other", () => {
  const store = finished(), file = collect(snapshot(store));
  clearJourney(false, { localStorage: store, sessionStorage: storage() });
  assert.equal(store.getItem(journeyResetKey), "1");
  assert.deepEqual(snapshot(store), {});
  assert.equal(replace(store, file).ok, true);
  assert.equal(store.getItem(journeyResetKey), "2", "the count goes on from this phone's own");
  assert.deepEqual(snapshot(store), file);
  // A page opened after the record came back writes as always.
  urchinStore(() => store).add(5);
  assert.equal(JSON.parse(store.getItem(keys.urchin)).rounds, 2);
});

test("when the store has no room, everything is as it was", () => {
  const file = collect(snapshot(finished())), room = Object.entries(file).reduce((sum, [name, text]) => sum + name.length + text.length, 0);
  for (const limit of [200, 900, room - 40, room + 20]) {
    const store = storage(limit + 500);
    store.setItem("filler", "x".repeat(480));
    store.setItem(K, JSON.stringify(initialRecord({ counts: [1], runs: 1 })));
    store.setItem(keys.turnTip, "1");
    store.setItem(journeyResetKey, "3");
    const mine = texts(store), result = replace(store, file);
    assert.deepEqual([result.ok, result.why, result.broken], [false, "full", undefined], String(limit));
    assert.deepEqual(texts(store), mine, "nothing moved, the count of fresh starts neither: " + limit);
  }
  // With room to spare the same file goes in.
  const wide = storage(room + 600);
  wide.setItem(K, "{}");
  assert.equal(replace(wide, file).ok, true);
});

test("a store that refuses is reported, and the last copy is handed back when it cannot be restored", () => {
  const dead = { get length() { throw new Error("denied"); } };
  assert.deepEqual(replace(dead, {}), { ok: false, why: "store" });
  // The store fails on the third write and from then on: neither the new nor the old record can be written.
  const store = storage(), mine = { [K]: JSON.stringify(initialRecord({ counts: [1], runs: 1 })), [keys.turnTip]: "1" };
  for (const [name, text] of Object.entries(mine)) store.setItem(name, text);
  let writes = 0;
  const set = store.setItem;
  store.setItem = (name, text) => { if (++writes > 2) throw new Error("gone"); set(name, text); };
  const result = replace(store, collect(snapshot(finished())));
  assert.deepEqual([result.ok, result.why, result.broken], [false, "store", true]);
  assert.deepEqual(result.before, mine);
});
