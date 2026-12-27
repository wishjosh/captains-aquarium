import test from "node:test";
import assert from "node:assert/strict";
import {
  algae, arrangeRocks, careKey, careStore, clearGlass, finishCare, firstCare, freshJobs,
  jobsDone, meal, modeAt, normalizeCare, rocks, seasonDay, shelterFor, sizeStage, sweepFrom, trialDay, wipeMarks,
} from "../site/studies/captain-dive/care-rules.mjs?v=kid52";
import { journeyKey, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid52";

const marks = algae.map((_, i) => i);
const finished = { bites: [meal, meal, meal], wiped: marks, sheltered: true };
const blank = () => normalizeCare(null);

test("only the first completed care of each open season grows the fish", () => {
  let record = blank();
  for (let day = 1; day <= 4; day++) {
    assert.equal(sizeStage(record, day), day - 1);
    assert.equal(firstCare(record, day), true);
    assert.equal(finishCare(record, freshJobs(), day), record);
    record = finishCare(record, finished, day);
    assert.equal(sizeStage(record, day), day);
    assert.equal(firstCare(record, day), false);
    assert.equal(finishCare(record, finished, day), record);
  }
  assert.deepEqual(record.cared, [true, true, true, true]);
  assert.equal(sizeStage(record, 2), 2);
});

test("a closed or missing season is never completed on a player's behalf", () => {
  const record = finishCare(blank(), finished, 3);
  assert.deepEqual(record.cared, [false, false, true, false]);
  assert.equal(sizeStage(record, 3), 1);
  assert.equal(seasonDay(), 1);
  assert.equal(seasonDay("4"), 1);
  assert.equal(seasonDay(8), 4);
  assert.deepEqual(trialDay(blank(), 4).cared, [true, true, true, false]);
  const released = normalizeCare({ ...record, released: true });
  assert.equal(finishCare(released, finished, 4), released);
});

test("wiping follows the whole stroke and needs about 85 percent of the moss", () => {
  const a = { x: .15, y: .37 }, b = { x: .43, y: .37 };
  const wiped = wipeMarks([], a, b, 390, 500);
  assert.ok(wiped.length > 60);
  assert.ok(wiped.every(i => algae[i].patch === 0));
  assert.deepEqual(wipeMarks(wiped, b, a, 390, 500), wiped);
  assert.equal(clearGlass(marks.slice(0, 424)), false);
  assert.equal(clearGlass(marks.slice(0, 425)), true);
  assert.deepEqual(jobsDone({ ...finished, wiped }), [true, false, true]);
});

test("gesture begins on the frontmost actionable surface", () => {
  const top = { x: .55, y: .2 };
  const action = { rocks: 1, moss: true, fish: 0, active: true };
  assert.equal(modeAt(top, action), "wipe");
  assert.equal(modeAt(top, { ...action, moss: false }), "rock");
  assert.equal(modeAt(top, { ...action, rocks: -1 }), "wipe");
  assert.equal(modeAt(top, { ...action, rocks: -1, moss: false }), "fish");
  assert.equal(modeAt(top, { ...action, rocks: -1, moss: false, fish: -1 }), "feed");
  assert.equal(modeAt(top, { ...action, rocks: -1, fish: -1, active: false }), "look");
});

test("piling, moving a support and corner drops retain every rock", () => {
  const start = blank().rocks;
  const dropped = arrangeRocks(start, 0, start[1].x, 1);
  assert.ok(dropped[0].bottom > 0);
  const freed = arrangeRocks(dropped, 1, -2, 1);
  assert.equal(freed[0].bottom, 0);
  assert.equal(freed[1].bottom, 0);
  assert.ok(freed[1].x > 0);
  const side = shelterFor(freed, 1, 1);
  assert.ok(side.faceX > freed[1].x && side.faceX < .94);
  const corner = arrangeRocks(freed, 2, 0, 1);
  assert.equal(corner.length, rocks.length);
  assert.ok(corner[2].x > 0 && corner.every(p => p.bottom >= 0));
});

test("the care store writes a single new key and respects journey resets", () => {
  const data = new Map([[journeyKey, '{"runs":8,"counts":[]}']]);
  const storage = () => ({
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  });
  const a = careStore(storage), b = careStore(storage);
  a.read();
  b.update(current => finishCare(current, finished, 1));
  a.update(current => ({ ...current, rocks: arrangeRocks(current.rocks, 0, .3, 1) }));
  const saved = JSON.parse(data.get(careKey));
  assert.deepEqual(Object.keys(saved), ["cared", "rocks"]);
  assert.equal(saved.cared[0], true);
  assert.equal(saved.rocks[0].x, .3);
  assert.equal(data.get(journeyKey), '{"runs":8,"counts":[]}');
  assert.equal(data.size, 2);
  data.delete(careKey);
  data.set(journeyResetKey, "1");
  a.update(current => finishCare(current, finished, 2));
  assert.equal(data.has(careKey), false);
});

test("a rub that starts on clear glass cleans once it runs over the green, and food still falls at the top", () => {
  const green = p => Math.hypot(p.x - .5, p.y - .5) < .1;
  assert.equal(sweepFrom("look", { x: .2, y: .5 }, { x: .8, y: .5 }, green), true);
  assert.equal(sweepFrom("fish", { x: .3, y: .5 }, { x: .45, y: .5 }, green), true);
  assert.equal(sweepFrom("look", { x: .1, y: .8 }, { x: .9, y: .8 }, green), false);
  assert.equal(sweepFrom("rock", { x: .2, y: .5 }, { x: .8, y: .5 }, green), false);
  assert.equal(sweepFrom("feed", { x: .5, y: .1 }, { x: .5, y: .2 }, () => true), false);
  assert.equal(sweepFrom("feed", { x: .5, y: .2 }, { x: .5, y: .5 }, green), true);
});
