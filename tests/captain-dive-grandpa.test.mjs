import test from "node:test";
import assert from "node:assert/strict";
import { habitats } from "../site/studies/captain-dive/journey-dive.mjs";
import { species } from "../site/studies/captain-dive/rules.mjs?v=1";
import {
  TRIAL_KEY,
  emptyTrialRecord,
  loadTrialRecord,
  registerHaul,
  saveTrialRecord,
  resetTrialRecord,
  speciesAt,
} from "../site/studies/captain-dive/grandpa-rules.mjs";

const LEGACY_KEY = "captain-dive-jeju-journey-v1";
const legacyData = '{"counts":[4,1,0],"target":1,"runs":2}';

function storageWithJourney() {
  const entries = new Map([[LEGACY_KEY, legacyData]]);
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
}

test("each destination has a catch and puffer appears only at the basalt ledge", () => {
  const catches = Object.fromEntries(habitats.map((name, place) => [
    name, speciesAt(place).map((index) => species[index].id),
  ]));
  assert.deepEqual(catches, {
    "감태 사이의 모래 공터": ["chromis"],
    "현무암 바위턱의 깊은 물": ["puffer"],
    "감태숲 안쪽 물길": ["wrasse"],
  });
});

test("the radio triggers on the first puffer registration only", () => {
  let result = registerHaul(emptyTrialRecord(), [0, 0, 0]);
  assert.equal(result.showRadio, false);
  result = registerHaul(result.record, [2, 0, 1]);
  assert.equal(result.showRadio, false);
  result = registerHaul(result.record, [0, 2, 0]);
  assert.equal(result.showRadio, true);
  assert.deepEqual(result.record.counts, [2, 2, 1]);
  result = registerHaul(result.record, [0, 1, 0]);
  assert.equal(result.showRadio, false);
});

test("trial registration persists under the trial key and leaves the journey record intact", () => {
  const storage = storageWithJourney();
  assert.equal(TRIAL_KEY, "captain-dive-grandpa-trial-v1");
  assert.deepEqual(loadTrialRecord(storage), emptyTrialRecord());
  const { record } = registerHaul(loadTrialRecord(storage), [0, 1, 0]);
  saveTrialRecord(storage, record);
  assert.deepEqual(loadTrialRecord(storage), { counts: [0, 1, 0] });
  assert.equal(registerHaul(loadTrialRecord(storage), [0, 1, 0]).showRadio, false);
  assert.equal(storage.getItem(LEGACY_KEY), legacyData);
});

test("restart clears the trial, permits its radio again and leaves the journey record intact", () => {
  const storage = storageWithJourney();
  saveTrialRecord(storage, { counts: [1, 1, 1] });
  assert.deepEqual(resetTrialRecord(storage), emptyTrialRecord());
  assert.equal(storage.getItem(TRIAL_KEY), null);
  assert.deepEqual(loadTrialRecord(storage), emptyTrialRecord());
  assert.equal(registerHaul(loadTrialRecord(storage), [0, 1, 0]).showRadio, true);
  assert.equal(storage.getItem(LEGACY_KEY), legacyData);
});
