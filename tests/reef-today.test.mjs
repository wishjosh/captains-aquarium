// Today's sea: the rules in reef-today.mjs, stepped as the dive steps them.
import test from "node:test";
import assert from "node:assert/strict";
import {
  todayKey, todayPhotoKey, subjects, MAX_PHOTOS, RIDDLES, ORDER, GROUPER, PUFFER, dayOf, dayWords, riddles, todayWords, todayTalk, riddleHint,
  captionOf, riddleOf, kindOf, fishOf, normalizeToday, todayStore, todayOpen, canAsk, nextSubject, offer, hear, putAway, missed, guessedWrong,
  finish, working, todayGuide, LION_SHOW, lionHold, lionGentle, lionPlaces, lionPlace, lionShade, newShow, stepShow, showShot, showDrawn,
  DEN_SHOT, denMouth, denWait, denPeek, denTeases, newDen, stepDen, denShot, denFace, riddleShot, faceSides, tagFor, doneLine,
} from "../site/studies/captain-dive/reef-today.mjs?v=kid68";
import { carries, collect, pack, unpack, snapshot, replace } from "../site/studies/captain-dive/reef-keep.mjs?v=kid68";
import { clearJourney, journeyKey as K, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid68";
import { reefSpecies as species, LIONFISH_ID } from "../site/studies/captain-dive/reef-species.mjs?v=kid68";
import { LION, lionfishClear, lionfishSpread, lionfishResidents } from "../site/studies/captain-dive/reef-lionfish.mjs?v=kid68";
import { initialRecord } from "../site/studies/captain-dive/reef-motion.mjs?v=kid68";
import { phase } from "../site/studies/captain-dive/reef-restore-state.mjs?v=kid68";
import { guideFor } from "../site/studies/captain-dive/reef-guide.mjs?v=kid68";

const jpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBw==";
function storage() {
  const data = new Map();
  return {
    data,
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: name => data.has(name) ? data.get(name) : null,
    setItem(name, text) { data.set(name, String(text)); },
    removeItem(name) { data.delete(name); },
  };
}
const counts = ids => species.map((_, id) => Number(ids.includes(id)));
const everyone = species.map((_, id) => id);
const record = (ids = everyone) => initialRecord({ counts: counts(ids), giftSeen: true });
const told = { record: record(), note: { ending: 4 }, restore: { phase: phase.done } };
const blank = () => normalizeToday(null);
const D1 = "2026-12-26", D2 = "2026-12-27";

test("the day is the phone's own date, and the notebook writes it as a month and a date", () => {
  assert.equal(dayOf(new Date(2026, 11, 26, 23, 59)), D1);
  assert.equal(dayOf(new Date(2027, 0, 3, 0, 0)), "2027-01-03");
  assert.equal(dayWords(D1), "12월 26일");
  assert.equal(dayWords("2027-01-03"), "1월 3일");
  assert.equal(dayWords("soon"), "");
});

test("requests are for a captain whose third and fourth chapters are done, and only about fish brought home", () => {
  assert.equal(todayOpen(told), true);
  assert.equal(todayOpen({ ...told, note: { ending: 3 } }), false);
  assert.equal(todayOpen({ ...told, restore: { phase: phase.done - 1 } }), false);
  assert.equal(todayOpen({ ...told, record: record(everyone.filter(id => id !== 4)) }), false);
  assert.equal(todayOpen({ ...told, record: record(everyone.filter(id => id !== LIONFISH_ID)) }), true, "the lionfish came after the story");
  assert.equal(todayOpen({}), false);
  // The lionfish and the grouper are asked for only once they have been collected.
  const noLion = record(everyone.filter(id => id !== LIONFISH_ID));
  assert.equal(canAsk(noLion, "lionfish"), false);
  assert.equal(nextSubject(0, noLion), "grouper");
  assert.equal(nextSubject(0, record(everyone.filter(id => id !== LIONFISH_ID && id !== GROUPER))), "riddle-0");
  assert.equal(nextSubject(2, record(everyone.filter(id => id !== PUFFER))), "lionfish", "a riddle about a fish not met is passed over");
  assert.equal(nextSubject(0, record([])), null);
  assert.equal(offer(blank(), D1, record([])), null);
});

test("the three kinds come in turn, each riddle once round, and the first riddle is the porcupinefish", () => {
  const got = Array.from({ length: 18 }, (_, n) => nextSubject(n, record()));
  assert.deepEqual(got.slice(0, 6), ["lionfish", "grouper", "riddle-0", "lionfish", "grouper", "riddle-1"]);
  assert.deepEqual(got.filter(s => kindOf(s) === "riddle"), ["riddle-0", "riddle-1", "riddle-2", "riddle-3", "riddle-4", "riddle-0"]);
  assert.deepEqual(ORDER, ["lionfish", "grouper", "riddle"]);
  assert.equal(riddles.length, RIDDLES);
  assert.equal(riddles[0].s, PUFFER);
  assert.equal(species[PUFFER].name, "가시복");
  assert.equal(fishOf("lionfish"), LIONFISH_ID);
  assert.equal(species[fishOf("grouper")].name, "자바리");
  assert.equal(riddleOf("riddle-3"), 3);
  assert.equal(riddleOf("grouper"), -1);
});

test("one request a day; one more after it is done; a request in hand outlasts midnight and a changed clock", () => {
  let state = blank();
  assert.deepEqual(offer(state, D1, told.record), { kind: "new", subject: "lionfish" });
  assert.equal(working(state), null);
  state = hear(state, D1, told.record);
  assert.deepEqual(state.open, { subject: "lionfish", heard: true, away: false, misses: 0, wrong: 0, turn: 0 });
  assert.equal(state.day, D1);
  // The next day, and a clock put back a year: the same request, still to be done.
  for (const day of [D2, "2025-12-26"]) {
    assert.deepEqual(offer(state, day, told.record), { kind: "resume", subject: "lionfish", heard: true });
    assert.equal(working(hear(state, day, told.record)).subject, "lionfish");
  }
  // Put aside with the strip's ×, and taken up again from the deck.
  const away = putAway(state);
  assert.equal(working(away), null);
  assert.equal(offer(away, D2, told.record).kind, "resume");
  assert.equal(working(hear(away, D2, told.record)).subject, "lionfish");
  assert.equal(hear(away, D2, told.record).day, D1, "it keeps the day it was given");
  // Done on the second day: that day's request is done, and one more may be asked for.
  state = finish(missed(missed(state)), D2);
  assert.equal(state.open, null);
  assert.equal(state.count, 1);
  assert.deepEqual(state.pages, [{ subject: "lionfish", day: D2, times: 1 }]);
  assert.deepEqual(offer(state, D2, told.record), { kind: "more", subject: "grouper" });
  assert.deepEqual(offer(state, "2026-12-28", told.record), { kind: "new", subject: "grouper" });
  assert.equal(hear(state, D2, told.record).open.turn, 1, "the next telling has another turn");
  // No streak and no penalty is kept: a week away changes nothing but the day.
  assert.deepEqual(Object.keys(state).sort(), ["count", "day", "doneDay", "open", "pages"]);
  assert.deepEqual(finish(blank(), D1), blank(), "nothing in hand, nothing done");
});

test("a second picture of a subject: the page stays one, with the new day or the kept one", () => {
  const first = finish(hear(blank(), D1, told.record), D1);
  let again = { ...first, count: 3 };
  again = hear(again, D2, told.record);
  assert.equal(again.open.subject, "lionfish");
  const swapped = finish(again, D2), kept = finish(again, D2, true);
  assert.deepEqual(swapped.pages, [{ subject: "lionfish", day: D2, times: 2 }]);
  assert.deepEqual(kept.pages, [{ subject: "lionfish", day: D1, times: 2 }]);
  assert.equal(kept.doneDay, D2);
  assert.equal(kept.count, 4);
  // Never more pages than subjects: that is the cap on the pictures.
  let state = blank();
  for (let n = 0; n < 40; n++) state = finish(hear(state, D1, told.record), D1);
  assert.equal(state.pages.length, MAX_PHOTOS);
  assert.equal(MAX_PHOTOS, 7);
  assert.equal(new Set(subjects.map(todayPhotoKey)).size, MAX_PHOTOS);
});

test("what is kept is read back whole, and anything else is read as nothing", () => {
  const state = missed(guessedWrong(hear({ ...blank(), count: 2 }, D1, told.record)));
  assert.deepEqual(normalizeToday(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(normalizeToday("x"), blank());
  assert.deepEqual(normalizeToday({ open: { subject: "whale", heard: true }, pages: [{ subject: "whale", day: D1 }], count: -4, day: "today" }), blank());
  const twice = normalizeToday({ pages: [{ subject: "grouper", day: D1 }, { subject: "grouper", day: D2 }, { subject: "lionfish", day: "x" }] });
  assert.deepEqual(twice.pages, [{ subject: "grouper", day: D1, times: 1 }]);
});

test("the record has one key and one picture key a subject; nothing is written before a request is heard", () => {
  const store = storage(), kept = todayStore(() => store);
  assert.equal(todayKey, K + "-today");
  assert.deepEqual(kept.read(), blank());
  assert.equal(store.data.size, 0, "reading writes nothing");
  assert.equal(kept.photo("lionfish"), null);
  const state = kept.save(hear(kept.read(), D1, told.record));
  assert.deepEqual([...store.data.keys()], [todayKey]);
  assert.deepEqual(kept.read(), state);
  assert.equal(kept.photo("lionfish", jpeg), true);
  assert.equal(kept.photo("whale", jpeg), null);
  assert.equal(store.getItem(todayPhotoKey("lionfish")), jpeg);
  assert.deepEqual([...store.data.keys()].sort(), [todayKey, todayKey + "-photo-lionfish"]);
  // After "처음부터 다시 하기" in another tab this page writes nothing over the new journey.
  store.setItem(journeyResetKey, "1");
  kept.save(finish(state, D1));
  assert.equal(JSON.parse(store.getItem(todayKey)).count, 0);
  assert.equal(kept.photo("grouper", jpeg), false);
  // A store that cannot be reached: the request lasts for this page.
  const broken = todayStore(() => { throw new Error("no store"); });
  assert.equal(broken.save(state).open.subject, "lionfish");
  assert.equal(broken.read().open.subject, "lionfish");
  assert.equal(broken.photo("lionfish", jpeg), false);
});

test("the record travels in the file, comes back, and goes with a fresh start; older files still open", () => {
  const store = storage(), kept = todayStore(() => store);
  store.setItem(K, JSON.stringify(record()));
  const before = { ...Object.fromEntries(store.data) };
  const old = pack(collect(snapshot(store)), new Date(2026, 11, 20));
  kept.save(finish(hear(kept.read(), D1, told.record), D1));
  kept.photo("lionfish", jpeg);
  for (const name of [todayKey, ...subjects.map(todayPhotoKey)]) assert.equal(carries(name), true, name);
  for (const name of [todayKey + "-photo-whale", todayKey + "-photo-", todayKey + "x"]) assert.equal(carries(name), false, name);
  const file = pack(collect(snapshot(store)), new Date(2026, 11, 26)), got = unpack(file);
  assert.equal(got.ok, true);
  assert.equal(got.left, 0);
  assert.equal(got.entries[todayKey], store.getItem(todayKey));
  assert.equal(got.entries[todayPhotoKey("lionfish")], jpeg);
  // A record someone else wrote into the file is read by the game's own reader.
  const odd = unpack(JSON.stringify({ ...JSON.parse(file), keys: { ...got.entries, [todayKey]: '{"count":"many","pages":7}' } }));
  assert.deepEqual(JSON.parse(odd.entries[todayKey]), blank());
  // Onto another phone, and back to a file made before today's sea: its pages go, the journey stays.
  const other = storage();
  assert.equal(replace(other, got.entries).ok, true);
  assert.deepEqual(todayStore(() => other).read().pages, [{ subject: "lionfish", day: D1, times: 1 }]);
  const older = unpack(old);
  assert.equal(older.ok, true);
  assert.equal(todayKey in older.entries, false);
  assert.equal(replace(other, older.entries).ok, true);
  assert.equal(other.getItem(todayKey), null);
  assert.equal(other.getItem(todayPhotoKey("lionfish")), null);
  assert.equal(other.getItem(K), before[K]);
  // 처음부터 다시 하기.
  clearJourney(false, { localStorage: store, sessionStorage: storage() });
  assert.equal([...store.data.keys()].some(name => name.startsWith(todayKey)), false);
});

test("every riddle is the notebook's own words, and names one fish only", () => {
  // The words each clue stands on, and where the notebook has them.
  const stems = [
    [["가시", "놀라면", "둥글게", "부풀"], ["큰 바위 틈"]],
    [["검은 세로 띠", "일곱 줄"], ["섬 바위턱"]],
    [["작고 파란데", "꼬리만"], ["자갈과 돌 가장자리"]],
    [["걷는 것처럼", "바닥을 짚고"], ["깊은 모래 바닥"]],
    [["작지만", "상어"], ["깊은 바위 둘레", "천천히"]],
  ];
  riddles.forEach((riddle, n) => {
    const fish = species[riddle.s], text = fish.memo + " " + fish.why, [clue, more] = stems[n];
    for (const word of clue) {
      assert.ok(riddle.clue.includes(word), `${fish.name}: ${word} in the clue`);
      assert.ok(text.includes(word), `${fish.name}: ${word} in the notebook`);
    }
    for (const word of more) {
      assert.ok(riddle.more.includes(word), `${fish.name}: ${word} in the hint`);
      assert.ok(fish.memo.includes(word), `${fish.name}: ${word} in the notebook`);
    }
    assert.equal(riddle.clue.includes(fish.name), false, "the name is not said");
    assert.equal(riddle.again.includes(fish.name), false);
    // Said again after a wrong picture, the short clue still fits this fish alone: a spine would fit the lionfish too.
    const short = [["둥글게", "부풀"], ["일곱 줄"], ["꼬리만"], ["바닥을 짚고"], ["상어"]][n], page = other => [other.memo, other.why, other.trait].join(" ");
    for (const word of short) assert.ok(riddle.again.includes(word) && page(fish).includes(word), `${fish.name}: ${word} said again`);
    assert.deepEqual(species.filter((other, id) => id !== riddle.s && short.every(word => page(other).includes(word))).map(other => other.name), [], fish.name + " again");
    // No other fish's page holds all the words of the clue.
    const others = species.filter((_, id) => id !== riddle.s && id < 14).filter(other => clue.every(word => (other.memo + " " + other.why).includes(word)));
    assert.deepEqual(others.map(other => other.name), [], fish.name);
    assert.equal(riddleShot("riddle-" + n, riddle.s), "hit");
    assert.equal(riddleShot("riddle-" + n, (riddle.s + 1) % 13), "other");
    assert.equal(captionOf("riddle-" + n), fish.name);
  });
  assert.equal(new Set(riddles.map(riddle => riddle.s)).size, RIDDLES);
  // A wrong fish costs nothing: grandpa repeats the clue, then gives a new hint after two.
  const state = hear({ ...blank(), count: 2 }, D1, told.record);
  assert.equal(state.open.subject, "riddle-0");
  assert.equal(riddleHint(riddles[0], 1), "몸을 둥글게 부풀리는 녀석을 찾아 다오.");
  assert.equal(riddleHint(riddles[0], 2), "큰 바위 틈에 산단다.");
  const twice = guessedWrong(guessedWrong(state));
  assert.equal(twice.open.wrong, 2);
  assert.equal(twice.count, state.count, "nothing is taken away");
  assert.equal(todayGuide(state, D1, told).memo, riddles[0].clue);
  assert.equal(todayGuide(twice, D1, told).memo, riddles[0].clue + " · " + riddles[0].more);
  // Until its picture is taken the answer wears no name in the sea.
  assert.equal(tagFor(state, PUFFER), "?");
  assert.equal(tagFor(state, 3), null);
  assert.equal(tagFor(putAway(state), PUFFER), null);
  assert.equal(tagFor(finish(state, D1), PUFFER), null);
  assert.equal(tagFor(hear(blank(), D1, told.record), PUFFER), null);
});

test("the strip is given a request to hear only on a day that has none, and the one in hand to do", () => {
  assert.equal(todayGuide(blank(), D1, { ...told, note: { ending: 3 } }), null);
  assert.deepEqual(todayGuide(blank(), D1, told), { hear: true, line: "오늘의 바다 듣기" });
  const state = hear(blank(), D1, told.record), given = todayGuide(state, D2, told);
  assert.equal(given.subject, "lionfish");
  assert.equal(given.line, todayWords.lines.lionfish);
  assert.equal(given.fish, LIONFISH_ID);
  assert.equal(todayGuide(putAway(state), D1, told), null, "put aside, the strip is the story's again");
  const done = finish(state, D1);
  assert.equal(todayGuide(done, D1, told), null, "one more is asked for from the deck, not by the strip");
  assert.equal(todayGuide(done, D2, told).hear, true);
  // In the strip: a request in hand comes before the story's free look round, with a × to put it aside;
  // a request not heard yet waits until the story asks for nothing.
  const base = { record: record(), chapters: true, note: null, crevices: 0, restore: null, farDone: false,
    carried: 0, full: false, has: [], nextId: null, pick: null, returns: 0, homing: false };
  const item = guideFor({ ...base, today: given });
  assert.equal(item.id, "today-lionfish");
  assert.equal(item.line, "쏠배감펭 지느러미 찍기");
  assert.equal(item.cancel, true);
  assert.deepEqual(item.target, { kind: "today" });
  const toHear = { hear: true, line: todayWords.hear }, plain = guideFor(base), asked = guideFor({ ...base, today: toHear });
  assert.equal(plain.talk, null);
  assert.equal(asked.id, "today-hear");
  assert.equal(asked.talk, "today");
  assert.equal(asked.cancel, false);
  // While the story still has a fish to find, the story's task stays where it was.
  const early = { ...base, record: record([0]) };
  assert.deepEqual(guideFor({ ...early, today: toHear }), guideFor(early));
  // Nor does it come before a fish that arrived after the story and is not collected yet.
  const thirteen = { ...base, record: record(everyone.filter(id => id !== LIONFISH_ID)) };
  assert.equal(guideFor(thirteen).id, "find-" + LIONFISH_ID);
  assert.deepEqual(guideFor({ ...thirteen, today: toHear }), guideFor(thirteen));
  // Without today's sea the strip is what it was.
  assert.deepEqual(guideFor({ ...base, today: null }), plain);
});

test("grandpa's words: one short line at a time, and collecting is never called catching", () => {
  const lines = [...todayTalk.lionfish, ...todayTalk.grouper, ...riddles.flatMap(riddle => todayTalk.riddle(riddle))].map(line => line[2]);
  const said = [...lines, ...riddles.flatMap(riddle => [riddleHint(riddle, 1), riddleHint(riddle, 2)]),
    ...Object.values(todayWords).flatMap(value => typeof value === "string" ? [value] : Object.values(value)), ...subjects.map(doneLine), ...subjects.map(captionOf)];
  for (const line of said) {
    assert.equal(typeof line, "string");
    assert.ok(line.length > 0 && line.length <= 62, line);
    assert.equal(/잡[아았기는을]|낚/u.test(line), false, line);
  }
  assert.equal(doneLine("lionfish"), "지느러미를 활짝 편 쏠배감펭을 사진에 담았어요!");
  assert.equal(doneLine("grouper"), "굴에서 내다보는 자바리를 사진에 담았어요!");
  assert.equal(doneLine("riddle-0"), "가시복을 사진에 담았어요!");
});

// ---- The lionfish ----
// A captain who swims straight at the fish from `from` metres at `speed` with the stick at `pace`,
// lets go at `stop` metres and stays. Returns the show at every step.
function approach({ from = 10, speed = 3.5, pace = 1, stop = 3.4, hz = 60, seconds = 12, turn = 0, misses = 0, show = newShow(turn) } = {}) {
  const dt = 1 / hz, place = show.place, steps = [];
  let away = from, state = show;
  for (let t = 0; t < seconds; t += dt) {
    const swimming = away > stop;
    if (swimming) away = Math.max(stop, away - speed * dt);
    state = stepShow(state, { x: place.x, z: place.z + away, pace: swimming ? pace : 0, settled: true }, dt, misses);
    steps.push({ t: t + dt, away, ...state });
  }
  return steps;
}
const openFor = steps => steps.filter(step => showShot(step.amount) === "hit").length;

test("the lionfish waits on bare ground, in a place that changes from one telling to the next", () => {
  assert.equal(lionPlaces.length, 4);
  for (const place of lionPlaces) {
    assert.equal(lionfishClear(place.x, place.z), true, JSON.stringify(place));
    const home = lionfishResidents[place.of];
    assert.ok(Math.hypot(place.x - home.x, place.z - home.z) <= LION.leash, "within the fish's own leash");
    const shade = lionShade(place);
    assert.equal(lionfishClear(shade.x, shade.z), true);
    assert.ok(Math.hypot(shade.x - place.x, shade.z - place.z) <= LION_SHOW.shade + 1e-9);
    assert.ok(Math.hypot(shade.x - place.x, shade.z - place.z) > .3, "it has shade to back into");
  }
  assert.notDeepEqual(lionPlace(0), lionPlace(3));
  // The turns of its first four requests (0, 3, 6, 9) are four different places.
  assert.equal(new Set([0, 3, 6, 9].map(turn => lionPlaces.indexOf(lionPlace(turn)))).size, 4);
});

test("a fast approach from far opens the fans wide; a slow one, or a short one, opens them part of the way", () => {
  const fast = approach(), wide = fast.find(step => step.away === 3.4);
  assert.ok(wide.amount >= LION_SHOW.wide, "wide open on arrival");
  assert.equal(showShot(wide.amount), "hit");
  const slow = approach({ speed: 1.5, pace: .5 });
  assert.equal(Math.max(...slow.map(step => step.amount)) < LION_SHOW.wide, true, "a slow approach never opens them wide");
  assert.equal(showShot(Math.max(...slow.map(step => step.amount))), "half");
  // A gentle hand that keeps missing is met part of the way: by the third miss the same approach opens them wide.
  assert.equal(lionGentle(0), LION_SHOW.part);
  assert.equal(lionGentle(40), LION_SHOW.kindest);
  const gentle = misses => showShot(Math.max(...approach({ speed: 1.5, pace: .5, stop: 3, misses }).map(step => step.amount)));
  assert.deepEqual([0, 1, 2, 3].map(gentle), ["half", "half", "hit", "hit"]);
  assert.equal(Math.max(...approach({ speed: 1.5, pace: .3, misses: 30 }).map(step => step.amount)), 0, "a drift is not an approach");
  // Let go early, the fans are less open the earlier it was.
  const at = stop => Math.max(...approach({ stop }).map(step => step.amount));
  assert.ok(at(6.3) < at(5.6) && at(5.6) < at(5.2), "further in, further open");
  assert.equal(showShot(at(6.3)), "folded");
  assert.equal(showShot(at(5.6)), "half");
  assert.equal(showShot(at(4.6)), "hit");
  // Not at all for a captain who does not come nearer, or is outside what it minds.
  assert.equal(Math.max(...approach({ from: 9, stop: 8 }).map(step => step.amount)), 0);
  assert.equal(showShot(0), "folded");
  // What the fish is drawn with: the fans between their resting width and full (reef-lionfish.mjs).
  const drawn = showDrawn(wide);
  assert.ok(lionfishSpread(drawn) > .9);
  assert.ok(lionfishSpread(showDrawn(newShow(0))) <= LION.rest + 1e-9);
  assert.equal(drawn.fill, 0, "its bubble never fills: it is not collected");
  assert.equal(drawn.caught, false);
});

test("the fans stay open for a while once he has stopped, longer after every miss, and a miss is a show he watched", () => {
  assert.equal(lionHold(0), LION_SHOW.hold);
  assert.equal(lionHold(2), LION_SHOW.hold + 2 * LION_SHOW.more);
  assert.equal(lionHold(50), LION_SHOW.most);
  const seconds = misses => openFor(approach({ misses })) / 60;
  const first = seconds(0), third = seconds(2), most = seconds(9);
  assert.ok(first >= LION_SHOW.hold && first < LION_SHOW.hold + 1.2, `open for ${first} s`);
  assert.ok(third > first + 1.4 && most > third, "longer after misses");
  assert.ok(most < LION_SHOW.most + 1.5);
  // Without the camera up, a full spread ends as before.
  const watched = approach();
  assert.equal(watched.at(-1).shows, 1);
  assert.equal(watched.at(-1).amount, 0);
  assert.equal(watched.at(-1).mode, "rest");
  // Swum past without stopping: the fans open and fold, and nothing is counted.
  let state = newShow(0);
  const place = state.place;
  for (let away = 10; away > -10; away -= 3.5 / 60) state = stepShow(state, { x: place.x + 3, z: place.z + away, pace: 1, settled: true }, 1 / 60, 0);
  assert.equal(state.shows, 0);
  // While the captain is being moved to where he takes the picture from, the time does not run.
  state = approach({ seconds: 1.9 }).at(-1);
  for (let t = 0; t < 6; t += 1 / 60) state = stepShow(state, { x: place.x, z: place.z + 3.4, pace: 0, settled: false }, 1 / 60, 0);
  assert.equal(showShot(state.amount), "hit");
});

test("the lionfish folds and reopens its fins while the camera stays up", () => {
  for (const hz of [30, 60]) {
    let show = approach({ seconds: 2 }).find(step => step.away === 3.4);
    const captain = { x: show.place.x, z: show.place.z + 3.4, pace: 0, settled: true, watching: true };
    let folded = false, second = 0;
    for (let t = 0; t < 7; t += 1 / hz) {
      const next = stepShow(show, captain, 1 / hz, show.shows);
      assert.ok(Math.abs(show.amount - next.amount) <= 1 / (hz * LION_SHOW.open) + 1e-9);
      show = next;
      folded ||= show.amount < .05;
      if (folded && showShot(show.amount) === "hit") second += 1 / hz;
    }
    assert.ok(folded && second > .6);
  }
});

test("too near, the lionfish backs into the shade of its rock and comes out again when he has drawn off", () => {
  const near = approach({ stop: 1.2, seconds: 8 });
  const hid = near.find(step => step.mode === "hide");
  assert.ok(hid, "it hides");
  assert.ok(hid.away < LION_SHOW.tight);
  const last = near.at(-1), place = last.place;
  assert.equal(last.mode, "hide", "and stays hidden while he stays");
  assert.equal(last.amount, 0);
  assert.ok(Math.hypot(last.x - last.shade.x, last.z - last.shade.z) < .05);
  assert.equal(last.shows, 0, "no miss is counted for it");
  // Drawn off, it is out again after a moment, at its place, fans at rest.
  let state = last, out = null;
  for (let t = 0; t < 8; t += 1 / 60) {
    state = stepShow(state, { x: place.x, z: place.z + 5, pace: 0, settled: true }, 1 / 60, 0);
    if (!out && state.mode === "rest") out = t;
  }
  assert.ok(out >= LION_SHOW.hide && out < LION_SHOW.hide + 2.5, `out again after ${out} s`);
  assert.ok(Math.hypot(state.x - place.x, state.z - place.z) < .06);
  // And the next fast approach opens the fans as before.
  const again = approach({ show: { ...state, last: Infinity } });
  assert.ok(openFor(again) > 60);
});

test("the lionfish's show is the same at thirty frames a second as at sixty", () => {
  for (const options of [{}, { speed: 1.5, pace: .5 }, { stop: 1.2 }, { stop: 5.4 }, { misses: 3 }]) {
    const a = approach({ ...options, hz: 60 }), b = approach({ ...options, hz: 30 });
    assert.ok(Math.abs(openFor(a) / 60 - openFor(b) / 30) <= .1, JSON.stringify(options));
    assert.equal(a.at(-1).mode, b.at(-1).mode);
    assert.equal(a.at(-1).shows, b.at(-1).shows);
    assert.ok(Math.abs(Math.max(...a.map(step => step.amount)) - Math.max(...b.map(step => step.amount))) < .05);
  }
});

// ---- The grouper ----
// A captain who waits `away` metres from the mouth, still. Returns what the den did, moment by moment.
function wait({ away = 5, still = true, hz = 60, seconds = 30, turn = 0, misses = 0, den = newDen() } = {}) {
  const dt = 1 / hz, steps = [];
  let state = den;
  for (let t = 0; t < seconds; t += dt) {
    state = stepDen(state, away, still, dt, turn, misses);
    steps.push({ t: t + dt, ...state });
  }
  return steps;
}
const firstFace = steps => steps.find(step => denShot(step) === "hit");
const window = steps => {
  const from = steps.findIndex(step => denShot(step) === "hit"), rest = steps.slice(from), to = rest.findIndex(step => denShot(step) !== "hit");
  return rest[to].t - rest[0].t;
};

test("the grouper's face comes out for a captain who waits, still, at a distance", () => {
  const face = firstFace(wait());
  assert.ok(face, "it comes out");
  assert.ok(face.t >= denWait(0) && face.t < denWait(0) + 1, `after ${face.t} s`);
  assert.equal(denShot(newDen()), "early");
  // Too near, too far, or swimming: it does not come out at all.
  for (const options of [{ away: DEN_SHOT.close - .2 }, { away: DEN_SHOT.far + .5 }, { still: false }, { away: Infinity }]) {
    assert.equal(firstFace(wait(options)), undefined, JSON.stringify(options));
  }
  for (const away of [DEN_SHOT.close, DEN_SHOT.far]) assert.ok(firstFace(wait({ away })), `at ${away} m`);
  // The mouth is the den's own, where the grouper hides and looks out.
  assert.deepEqual(denMouth, { x: 12, z: -102.25 });
  const inside = denFace(0, 0, 0), out = denFace(1, 0, 0);
  assert.ok(out.z > inside.z + .5 && out.y > inside.y, "the face comes forward and up");
});

test("the face stays out a short while, longer after every one lost, and startles back in", () => {
  assert.equal(denPeek(0), DEN_SHOT.peek);
  assert.equal(denPeek(3), DEN_SHOT.peek + 3 * DEN_SHOT.more);
  assert.equal(denPeek(40), DEN_SHOT.most);
  const first = window(wait()), third = window(wait({ misses: 2 })), most = window(wait({ misses: 20 }));
  assert.ok(first > DEN_SHOT.peek && first < DEN_SHOT.peek + .6, `out for ${first} s`);
  assert.ok(third > first + .9 && most > third && most < DEN_SHOT.most + .6);
  // Left alone it goes in and comes out again, and each face that went in is counted.
  const long = wait({ seconds: 40 }).at(-1);
  assert.ok(long.peeks >= 4);
  assert.equal(long.lost, long.peeks);
  // Swimming, or coming too near, while it is out: in at once, and that is not a face lost.
  const out = firstFace(wait());
  for (const [away, still] of [[5, false], [DEN_SHOT.close - .5, true]]) {
    const after = wait({ den: out, away, still, seconds: .6 }).at(-1);
    assert.equal(after.mode, "in");
    assert.equal(after.out, 0);
    assert.equal(after.lost, 0);
    assert.equal(after.peeks, 1);
  }
  const waiting = wait({ seconds: 3 }).at(-1);
  assert.equal(denShot(waiting), "early");
  assert.ok(firstFace(wait({ den: waiting, seconds: .8 })));
});

test("every other telling the grouper shows only its nose first, and the wait changes from one to the next", () => {
  assert.equal(denTeases(0), false);
  assert.equal(denTeases(1), true);
  const teased = wait({ turn: 1 }), nose = teased.find(step => step.mode === "nose");
  assert.ok(nose && nose.t >= denWait(1), "the nose comes after the wait");
  assert.equal(denShot(nose), "nose");
  assert.ok(Math.max(...teased.filter(step => step.mode === "nose").map(step => step.out)) < DEN_SHOT.shown, "a nose is not a face");
  const face = firstFace(teased);
  assert.ok(face.t > nose.t + DEN_SHOT.tease, "the face comes after the nose has gone in");
  assert.equal(teased.filter(step => step.mode === "nose" && step.age === 0).length, 1, "the nose is shown once");
  assert.equal(wait({ turn: 0 }).some(step => step.mode === "nose"), false);
  assert.ok(firstFace(wait({ den: nose, turn: 1 })));
  // Four tellings, four waits; and a side of the mouth of its own.
  assert.equal(new Set([0, 1, 2, 3].map(turn => denWait(turn))).size, 4);
  assert.equal(new Set([0, 1, 2].map(turn => denFace(1, 0, turn).x.toFixed(2))).size, 3);
  for (const turn of [0, 1, 2, 3]) assert.ok(denWait(turn) >= 2 && denWait(turn) <= 6);
});

test("the den keeps the same time at thirty frames a second as at sixty", () => {
  for (const options of [{}, { turn: 1 }, { misses: 3 }, { turn: 3, misses: 1 }]) {
    const a = wait({ ...options, hz: 60 }), b = wait({ ...options, hz: 30 });
    assert.ok(Math.abs(firstFace(a).t - firstFace(b).t) <= .15, JSON.stringify(options));
    assert.ok(Math.abs(window(a) - window(b)) <= .08, JSON.stringify(options));
    assert.equal(a.at(-1).peeks, b.at(-1).peeks);
  }
});

test("the grouper shows its face even to a hand that presses all the while", () => {
  for (let turn = 0; turn < 4; turn++) {
    let den = newDen(), hit = -1;
    for (let i = 0; i < 30 * 60 && hit < 0; i++) {
      den = stepDen(den, 5, true, 1 / 60, turn);
      if (i % 20) continue; // three presses a second
      if (denShot(den) === "hit") hit = i / 60;
    }
    assert.ok(hit > denWait(turn) && hit < 16, `telling ${turn}: ${hit}`);
  }
});

test("a riddle's picture is taken from before the fish, never from behind", () => {
  for (const heading of [0, 1, 2.5, -2]) for (const side of faceSides(heading)) {
    // The way to the lens against the way the model faces: -z, turned about y by its heading.
    assert.ok(-Math.sin(side) * Math.sin(heading) - Math.cos(side) * Math.cos(heading) > .2);
  }
});
