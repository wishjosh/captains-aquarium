// Which record this address plays with, and reading and writing it.
import { restoreKey, restoreMode } from "./reef-restore-state.mjs?v=kid77";
import { chapterKey, chapterRecord, comparisonMode, memoTrial } from "./reef-compare.mjs?v=kid77";
import { journeyKey as key, journeyGeneration, readBerth, rememberGame } from "./reef-settings.mjs?v=kid77";
import { BUOYS } from "./reef-buoys.mjs?v=kid77";
import { reefSpecies as species, speciesIdFrom } from "./reef-species.mjs?v=kid77";
import { initialRecord } from "./reef-motion.mjs?v=kid77";
import { seaOpen } from "./reef-story.mjs?v=kid77";
import { readYearRecords, withYearCollection } from "./reef-year.mjs?v=kid77";
import { visitedSeason } from "./reef-season.mjs?v=kid77";
import { sea } from "./reef-state.mjs?v=kid77";

export const urlQuery = new URLSearchParams(location.search);
const storyQuery = new URLSearchParams(urlQuery);
if (!visitedSeason.trial && visitedSeason.id === "summer") storyQuery.delete("season");
export const restorePlan = restoreMode(storyQuery);
export const restoreTrial = !!restorePlan?.trial;
export const chapterMode = restoreTrial ? "fixture" : comparisonMode(urlQuery);
export const chapter = chapterMode === "trial";
export const startMemo = memoTrial(urlQuery);
export const query = chapter || restoreTrial ? new URLSearchParams() : urlQuery;
export const habitsTrial = query.get("habitsTrial") === "1";
export const seasonTrial = visitedSeason.trial;
export const sessionOnly = chapter || restoreTrial || habitsTrial || seasonTrial;
export const recordStorage = () => sessionOnly ? sessionStorage : localStorage;
let loadedGeneration;
try { loadedGeneration = journeyGeneration(recordStorage()); } catch { /* The record can still run in memory. */ }
const recordKey = restoreTrial ? restoreKey + "-journey-" + (restorePlan.part || "start") : chapter ? chapterKey : seasonTrial ? key + "-season-trial-" + visitedSeason.id : key;
const firstRecord = () => {
  if (!(chapter || restoreTrial || seasonTrial)) return undefined;
  const record = chapterRecord(species.length);
  record.counts[species.length - 1] = 0;
  return record;
};
export const resumeBerth = !sessionOnly;
export const savedBerth = record => BUOYS[readBerth(resumeBerth && seaOpen(record), BUOYS.length)];
export let memory = initialRecord(firstRecord()),
  storageOK = true;
// A tank without writable storage can still point this dive at its selected species.
export const temporaryTarget = speciesIdFrom(query.get("target"));
memory.target = temporaryTarget;
export function readRecord() {
  if (!storageOK) return memory;
  try {
    const store = recordStorage(), raw = store.getItem(recordKey);
    memory = initialRecord(raw ? JSON.parse(raw) : firstRecord());
    if (!sessionOnly) memory = withYearCollection(memory, readYearRecords(store).year);
    if (temporaryTarget !== null) memory.target = temporaryTarget;
    return memory;
  } catch (error) {
    if (!(error instanceof SyntaxError)) storageOK = false;
    return memory;
  }
}
export function saveRecord(next) {
  memory = sea.record = next;
  if (!storageOK) return;
  try {
    const store = recordStorage();
    if (journeyGeneration(store) !== loadedGeneration) return;
    if (!sessionOnly) memory = sea.record = withYearCollection(next, readYearRecords(store).year);
    store.setItem(recordKey, JSON.stringify(sea.record));
    if (!sessionOnly) rememberGame(store);
  } catch {
    storageOK = false;
  }
}
