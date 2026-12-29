import test from "node:test";
import assert from "node:assert/strict";
import {
  algae, arrangeRocks, careKey, careStep, careStore, jobParts, shyComesOut, clearGlass, finishCare, firstCare, freshJobs, denPlan, denTaken, denSnap,
  jobsDone, meal, normalizeCare, rocks, seasonDay, sizeStage, trialDay, wipeMarks,
} from "../site/studies/captain-dive/care-rules.mjs?v=kid61";
import { SIDE, stroll, strolled, SWIM, swimTo } from "../site/studies/captain-dive/care-fish.mjs?v=kid61";
import { journeyKey, journeyResetKey } from "../site/studies/captain-dive/reef-settings.mjs?v=kid61";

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

test("piling, moving a support and corner drops retain every rock", () => {
  const start = blank().rocks;
  const dropped = arrangeRocks(start, 0, start[1].x, 1);
  assert.ok(dropped[0].bottom > 0);
  const freed = arrangeRocks(dropped, 1, .6, 1);
  assert.equal(freed[0].bottom, 0);
  assert.equal(freed[1].bottom, 0);
  assert.ok(freed[1].x > 0);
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

test("the shy fish joins in once the others have begun, wherever the food falls", () => {
  assert.equal(shyComesOut([2, 0, 1]), false);
  assert.equal(shyComesOut([2, 0, 2]), true);
  assert.equal(shyComesOut([meal, 0, meal]), true);
});

test("the screen always names the one job to do next and why, until all three are done", () => {
  const jobs = freshJobs(), named = () => careStep(jobs, 1);
  assert.equal(named().id, "feed");
  jobs.bites = [meal, 2, meal];
  assert.equal(named().id, "feed");
  jobs.bites = [meal, meal, meal];
  assert.equal(named().id, "wipe");
  assert.deepEqual(jobParts(jobs), [1, 0, 0]);
  jobs.wiped = marks;
  assert.equal(named().id, "rock");
  assert.notEqual(careStep(jobs, 1).why, careStep(jobs, 2).why);
  assert.ok(named().why && named().words);
  jobs.sheltered = true;
  assert.equal(named(), null);
});

test("each season has a den to make: a rock to bring, in the tank and not there already", () => {
  for (const shape of [1, .62, .5]) for (let day = 1; day <= 4; day++) {
    const aspect = shape * (1.12 + .09 * (day - 1)), { layout, mover, target, side } = denPlan(day, aspect);
    assert.equal(layout.length, rocks.length);
    assert.ok(target > .1 && target < .9);
    assert.ok(Math.abs(layout[mover].x - target) > denSnap * (shape === 1 ? 2 : 1.5), `day ${day} ${shape}: ${layout[mover].x} ${target}`);
    // The den opens away from the big rock.
    assert.equal(Math.sign(target - layout[0].x), side);
  }
  assert.equal(denTaken(.5, .45, 0), true);
  assert.equal(denTaken(.8, .45, 1), false);
  assert.equal(denTaken(.8, .45, 2), true);
});

test("a fish swims nose first, turns through the front and stays in the tank", () => {
  for (const step of [1 / 60, 1 / 30]) for (const box of [{ w: 380, h: 590 }, { w: 560, h: 340 }]) for (let i = 0; i < 3; i++) {
    const fish = { x: .5, y: .5, z: 25, vx: 0, vy: 0, turn: SIDE, face: 1, pitch: 0, swim: 0 };
    let turns = 0, moved = 0;
    for (let t = 0; t < 60; t += step) {
      const before = { x: fish.x, turn: fish.turn, face: fish.face };
      strolled(fish, swimTo(fish, stroll(fish, i, t, .13), step, box), i, t);
      assert.ok(Math.abs(fish.turn - before.turn) <= SWIM.turn * step + 1e-9);
      if (Math.abs(fish.vx) > .06) assert.ok(fish.vx * fish.turn > 0, "backward");
      assert.ok(fish.x > .1 && fish.x < .9 && fish.y > .2 && fish.y < .7);
      turns += fish.face !== before.face;
      moved += Math.abs(fish.x - before.x);
    }
    assert.ok(turns > 3 && turns < 30, String(turns));
    assert.ok(moved > 1.5, String(moved));
  }
});
