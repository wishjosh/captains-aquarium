import test from "node:test";
import assert from "node:assert/strict";
import { careExhibit, normalizeYear, readYearRecords, seasonVisit, withYearCollection, yearKey, yearProgress, yearStore } from "../site/studies/captain-dive/reef-year.mjs?v=kid66";
import { careKey, careStore, finishCare, normalizeCare, meal, algae } from "../site/studies/captain-dive/care-rules.mjs?v=kid66";
import { chapter5Key, normalizeFar, stage } from "../site/studies/captain-dive/far-gate.mjs?v=kid66";
import { clearJourney, journeyKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid66";
import { collect, pack, replace, snapshot, unpack } from "../site/studies/captain-dive/reef-keep.mjs?v=kid66";
import { HORSE_MACKEREL_ID, YELLOWTAIL_ID, collectionProgress, notebookCollection, storyIds } from "../site/studies/captain-dive/reef-species.mjs?v=kid66";

function storage() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}
const finished = normalizeFar(null, stage.done);
const photo = "data:image/jpeg;base64,AA==";
const complete = { done: true, photo };
const allJobs = { bites: [meal, meal, meal], wiped: algae.map((_, i) => i), sheltered: true };

test("The existing fifth chapter completion opens only the first care visit", () => {
  const store = storage();
  store.setItem(chapter5Key, JSON.stringify(normalizeFar(null, stage.exhibit)));
  assert.equal(readYearRecords(store).farDone, false);
  assert.equal(yearProgress(false, null, null).next, null);
  store.setItem(chapter5Key, JSON.stringify(finished));
  const records = readYearRecords(store);
  assert.equal(records.farDone, true);
  assert.deepEqual(yearProgress(true, records.year, records.care).open, ["summer"]);
  assert.equal(yearProgress(true, records.year, records.care).next.href, "care.html?day=1");
  assert.equal(JSON.parse(store.getItem(chapter5Key)).stage, stage.done);
});

test("Each season opens the next only after both visits, whichever was first", () => {
  const ids = ["summer", "autumn", "winter", "spring", "homecoming"];
  const sea = {}, cared = [true, false, false, false];
  for (let day = 2; day <= 4; day++) {
    const id = ids[day - 1], upcoming = ids[day];
    assert.deepEqual(yearProgress(true, { sea }, { cared }).open, ids.slice(0, day));
    assert.equal(yearProgress(true, { sea }, { cared }).next.kind, "dive");
    const careFirst = { cared: cared.map((done, i) => done || i === day - 1) };
    assert.equal(yearProgress(true, { sea }, careFirst).next.kind, "dive");
    const seaFirst = { sea: { ...sea, [id]: complete } };
    assert.equal(yearProgress(true, seaFirst, { cared }).next.href, "care.html?day=" + day);
    sea[id] = complete;
    cared[day - 1] = true;
    assert.equal(yearProgress(true, { sea }, { cared }).frontier, upcoming);
  }
  assert.equal(yearProgress(true, { sea }, { cared }).next.href, "homecoming.html");
  assert.equal(yearProgress(true, { sea, selected: "autumn" }, { cared }).selected, "autumn");
});

test("Damaged records and locked addresses cannot skip a season; map visits remain trials", () => {
  assert.deepEqual(normalizeYear({
    sea: { autumn: { done: true, photo: "fake" }, winter: { done: 1, photo } },
    selected: "typo", heard: { summer: true, winter: 1 },
  }), { sea: { autumn: { done: true } }, selected: null, heard: { summer: true } });
  const records = { farDone: true, year: normalizeYear(null), care: normalizeCare({ cared: [true] }) };
  assert.equal(seasonVisit(new URLSearchParams("season=autumn"), records).trial, false);
  assert.equal(seasonVisit(new URLSearchParams("season=winter"), records).trial, true);
  assert.equal(seasonVisit(new URLSearchParams("season=autumn&seasonTrial=1"), records).trial, true);
  assert.equal(seasonVisit(new URLSearchParams("season=summer"), records).id, "summer");
});

test("A stale tab updates the live record and cannot restore records after reset or transfer", () => {
  const store = storage(), session = storage();
  const first = yearStore(() => store), second = yearStore(() => store);
  const care1 = careStore(() => store), care2 = careStore(() => store);
  care1.read();
  care2.read();
  first.update(year => ({ ...year, heard: { summer: true } }));
  second.update(year => ({ ...year, sea: { autumn: complete }, selected: "autumn" }));
  assert.equal(first.read().heard.summer, true);
  assert.deepEqual(first.read().sea.autumn, complete);
  care1.update(value => finishCare(value, allJobs, 1));
  care2.update(value => finishCare(value, allJobs, 2));
  assert.deepEqual(care1.read().cared, [true, true, false, false]);
  session.setItem(yearKey, "{}");
  session.setItem(careKey, "{}");
  store.setItem(journeyKey + "-another-mark", "kept by reset");
  store.setItem("other-app", "safe");
  clearJourney(false, { localStorage: store, sessionStorage: session });
  first.update(year => ({ ...year, selected: "winter" }));
  care1.update(value => finishCare(value, allJobs, 3));
  for (const key of [yearKey, careKey, journeyKey + "-another-mark"]) {
    assert.equal(store.getItem(key), null);
    assert.equal(session.getItem(key), null);
  }
  assert.equal(store.getItem("other-app"), "safe");
});

test("New keys go out and into another store together with a legacy five-chapter record", () => {
  const older = Array(14).fill(1);
  const entries = collect({
    [journeyKey]: JSON.stringify({ counts: older, runs: 20 }),
    [chapter5Key]: JSON.stringify(finished),
    [yearKey]: JSON.stringify(normalizeYear({ sea: { autumn: complete }, heard: { summer: true }, selected: "autumn" })),
    [careKey]: JSON.stringify(normalizeCare({ cared: [true, true] })),
  });
  const storage2 = storage();
  const parsed = unpack(pack(entries));
  assert.equal(parsed.left, 0);
  assert.equal(replace(storage2, parsed.entries).ok, true);
  assert.deepEqual(snapshot(storage2), entries);
  assert.deepEqual(JSON.parse(storage2.getItem(journeyKey)).counts.slice(0, older.length), older);
  assert.equal(readYearRecords(storage2).year.sea.autumn.photo, photo);
  assert.equal(readYearRecords(storage2).care.cared[1], true);
});

test("Horse mackerel is a new card and not a requirement for the thirteen story slots", () => {
  assert.equal(HORSE_MACKEREL_ID, 15);
  const counts = Array(16).fill(0);
  counts[YELLOWTAIL_ID] = 1;
  counts[HORSE_MACKEREL_ID] = 1;
  assert.deepEqual([collectionProgress(counts, { ids: storyIds }).count, storyIds.length], [1, 13]);
  assert.equal(notebookCollection(counts), "이야기 1/13종 · 그 밖의 생물 1종");
});

test("Already collected yellowtail is preserved, and a stale view cannot erase the new cards", () => {
  const record = { counts: Array(16).fill(0) };
  record.counts[YELLOWTAIL_ID] = 3;
  const same = withYearCollection(record, { sea: { winter: complete } });
  assert.equal(same, record);
  const next = withYearCollection(record, { sea: { winter: complete, autumn: complete } });
  assert.equal(next.counts[HORSE_MACKEREL_ID], 1);
  assert.equal(next.counts[YELLOWTAIL_ID], 3);
  assert.equal(record.counts[HORSE_MACKEREL_ID], 0);
});

test("The first deck after the ending is summer, then every selected sea is free to dive", () => {
  const value = { selected: "spring", heard: { summer: true }, reunionDived: true };
  const care = { released: true, cared: [true, true, true, true], homecoming: { finished: true } };
  assert.equal(yearProgress(true, value, care).selected, "summer");
  assert.equal(yearProgress(true, value, care).next.label, "잠수 시작");
  assert.equal(yearProgress(true, value, care, "winter").next.id, "winter");
  assert.equal(yearProgress(true, { ...value, heard: { reunion: true } }, care).selected, "spring");
  assert.equal(normalizeYear(value).reunionDived, true);
  assert.ok(!yearProgress(true, value, { ...care, homecoming: { finished: false } }).finished);
});

test("The aquarium's care card appears after the handoff and shows the actual growth and release", () => {
  const records = { farDone: true, year: normalizeYear(null), care: normalizeCare(null) };
  assert.equal(careExhibit(records), null);
  records.year.heard.summer = true;
  assert.equal(careExhibit(records).grown, 0);
  records.care.cared = [true, true, false, false];
  assert.deepEqual(careExhibit(records), {
    day: 2, grown: 2, released: false, season: "가을", title: "어린 자바리", status: "조금 자랐어요",
  });
  records.care.released = true;
  assert.equal(careExhibit(records).title, "바다로 간 자바리");
});
