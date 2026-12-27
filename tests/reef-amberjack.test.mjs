
import test from "node:test";
import assert from "node:assert/strict";
import { reefSpecies, YELLOWTAIL_ID as winterFish, GREATER_AMBERJACK_ID as summerFish, LIONFISH_ID,
  storyIds, storyCollected, collectionProgress, contains, homeOf } from "../site/studies/captain-dive/reef-species.mjs";
import { initialRecord, registerReturn, duelEntries, fishPlace, fishBodyClear, LAP_SECONDS } from "../site/studies/captain-dive/reef-motion.mjs";
import { reefSizes } from "../site/studies/captain-dive/reef-size.mjs";
import { forestSpecies, seaOpen, tripSize } from "../site/studies/captain-dive/reef-story.mjs";
import { guideFor } from "../site/studies/captain-dive/reef-guide.mjs";
import { keys, readRecords, jejuProgress, journeyAddress } from "../site/studies/captain-dive/jeju-rules.mjs";
import { summary } from "../site/studies/captain-dive/reef-keep.mjs";
import { nextFamily } from "../site/studies/captain-dive/reef-chart.mjs";
import { todayOpen } from "../site/studies/captain-dive/reef-today.mjs";
import { seasonOf, seasonalVisit } from "../site/studies/captain-dive/reef-season.mjs";
import { stage } from "../site/studies/captain-dive/far-gate.mjs";
import { phase } from "../site/studies/captain-dive/reef-restore-state.mjs";
import { tankCollection, tankSummary, tanks } from "../site/studies/captain-dive/tank-rules.mjs";

const key = "captain-dive-jeju-journey-v1";
const counts = (ids, length = 13) => Array.from({ length }, (_, id) => ids.includes(id) ? 2 : 0);
const missing = storyIds.filter(id => id !== winterFish);
const finished = {
  [keys.notebook]: { asked: true, reported: true, ending: 4, seen: Object.fromEntries(
    ["white", "forest", "abalone", "young", "coral", "grouper"].map(id => [id, "data:image/jpeg;base64,AAAA"])) },
  [keys.chapter4]: { phase: phase.done, found: Array(5).fill(true), planted: Array(5).fill(true),
    grow: 36, photo: true, photoSite: 1, beforeSite: 0 },
  [keys.chapter5]: { stage: stage.done, ship: { knots: [1, 1, 1], anchor: 1,
    barnacles: Array.from({ length: 5 }, () => [1, 1, 1]) },
    turtle: [1, 1, 1], fins: [1, 1, 1, 0, 0, 0], found: true, leap: true },
};
const makeSave = (ids, extra = {}, options = {}) => {
  const { length, ...more } = options;
  return { ...extra, [key]: { counts: counts(ids, length), runs: ids.length,
    photos: [4, 0, 0], giftSeen: forestSpecies.every(id => ids.includes(id)), ...more } };
};
const readSave = save => readRecords(k => JSON.stringify(save[k]) ?? null);

test("the six saved journeys keep their chapters, counts, photos and IDs", () => {
  assert.equal(keys.journey, key);
  const cases = [
    ["new", {}, 0, "c1-shore"],
    ["missing the amberjack slot", makeSave(missing), 12, "c2-beyond"],
    ["old yellowtail mid-chapter", makeSave([...forestSpecies, winterFish]), 8, "c2-beyond"],
    ["thirteen and chapter five done", makeSave([...storyIds], finished), 13, null],
    ["lionfish already home", makeSave([...storyIds, LIONFISH_ID], finished, { length: 14 }), 14, null],
    ["short old array", makeSave([0, 1, 2], {}, { length: 3, target: 1 }), 3, "c1-shore"],
  ];
  for (const [label, saved, count, step] of cases) {
    const record = initialRecord(saved[key]);
    const records = readSave(saved), progress = jejuProgress(records);
    assert.equal(progress.now, step, label);
    assert.equal(progress.finished, step === null, label);
    assert.equal(storyCollected(record.counts), count >= 13, label);
    assert.equal(collectionProgress(record.counts).count, count, label);
    assert.equal(summary(Object.fromEntries(Object.entries(saved).map(([k,v]) => [k,JSON.stringify(v)]))).species, count, label);
    const original = saved[key]?.counts ?? [];
    assert.deepEqual(record.counts.slice(0, original.length), original, label);
    assert.deepEqual(record.photos?.slice(0, 3), saved[key]?.photos, label);
    assert.equal(record.counts[summerFish], 0, label);
    assert.deepEqual(initialRecord(JSON.parse(JSON.stringify(record))), record, label);
    if (step === null) {
      assert.equal(journeyAddress(records), "far.html?revisit=1");
      assert.equal(todayOpen({ record, note: records.note, restore: records.restore }), true);
    }
  }
});

test("bringing either amberjack home advances chapter two once and keeps both individual cards", () => {
  const old = initialRecord(makeSave(missing)[key]);
  const summer = registerReturn(old, [summerFish]);
  const winter = registerReturn(old, [winterFish]);
  for (const record of [summer, winter, registerReturn(summer, [winterFish])]) {
    assert.equal(storyCollected(record.counts), true);
    assert.deepEqual(collectionProgress(record.counts, { ids: storyIds }).count, 13);
    assert.equal(tripSize(record), 7);
    assert.equal(seaOpen(record), true);
    const read = readSave({ [key]: record });
    assert.equal(jejuProgress(read).now, "c3-kelp");
    assert.equal(todayOpen({ record, note: { ending: 4 }, restore: { phase: phase.done } }), true);
  }
  assert.equal(summer.counts[winterFish], 0);
  assert.equal(winter.counts[summerFish], 0);
  const both = registerReturn(summer, [winterFish, LIONFISH_ID]);
  const cards = tankCollection(both);
  assert.equal(cards[summerFish].name, "잿방어");
  assert.equal(cards[winterFish].name, "방어");
  assert.equal(cards[summerFish].count, 1);
  assert.equal(cards[winterFish].count, 1);
  assert.equal(tankSummary(tanks[3], cards).total, 5);
  assert.equal(tankSummary(tanks[3], cards).count, 4);
  assert.equal(collectionProgress(both.counts).total, 14);
  assert.equal(collectionProgress(both.counts).count, 14);
});

test("the chart and guide offer the right fish for each season and count a carried fish", () => {
  const record = initialRecord(makeSave(missing)[key]);
  const seen = new Set(missing);
  const at = { x: 9, z: -42 };
  const cases = [
    ["summer", summerFish, "겨울에 만나요"],
    ["autumn", undefined, "겨울에 만나요"],
    // Winter's yellowtail comes in its own play: no patrol for the chart to point at.
    ["winter", undefined, ""],
    ["spring", undefined, "겨울에 만나요"],
  ];
  for (const [id, fish, visit] of cases) {
    const season = seasonOf(id), away = season.fish.away;
    const guide = guideFor({ record, nextId: fish, pick: id === "summer" ? winterFish : null, away });
    assert.equal(guide.fish, fish, id);
    assert.deepEqual(guide.count, [12, 13], id);
    assert.equal(nextFamily(at, seen, false, null, false, away), fish ?? LIONFISH_ID, id);
    assert.equal(seasonalVisit(winterFish, season), visit);
    if (fish !== undefined) {
      const after = guideFor({ record, away, has: [fish], carried: 1 });
      assert.equal(after.id, "all-13");
      assert.deepEqual(after.count, [13, 13]);
    }
  }
});

test("the summer fish uses the existing lap through clear water at the kelp edge", () => {
  assert.equal(reefSpecies.length, 16);
  const summer = duelEntries.find(f => f.s === summerFish);
  const winter = duelEntries.find(f => f.s === winterFish);
  for (const key of ["lap", "radiusX", "radiusZ", "offset", "phase"]) assert.equal(summer[key], winter[key]);
  const home = homeOf(summerFish), body = reefSizes[summerFish];
  assert.equal(home.name, "감태숲 가장자리");
  const residents = duelEntries.filter(f => f.s !== summerFish && f.s !== winterFish);
  for (let t = 0; t < LAP_SECONDS; t += .025) {
    const p = fishPlace(summer, t), q = fishPlace(summer, t + .025);
    const angle = Math.atan2(q.x - p.x, q.z - p.z);
    assert.ok(contains(home, p.x, p.z));
    assert.ok(fishBodyClear(p, angle, body), JSON.stringify({t,p}));
    for (const fish of residents) {
      const gap = Math.hypot(Math.max(0, Math.abs(p.x - fish.x) - (fish.radiusX ?? fish.radius ?? 0)),
        Math.max(0, Math.abs(p.z - fish.z) - (fish.radiusZ ?? fish.radius ?? 0)));
      assert.ok(gap > body.radius + reefSizes[fish.s].radius, `near species ${fish.s}`);
    }
  }
});
