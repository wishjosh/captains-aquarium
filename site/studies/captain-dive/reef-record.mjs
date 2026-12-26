// Which record this address plays with, and reading and writing it.
import { restoreKey, restoreMode } from "./reef-restore-state.mjs?v=kid49";
import { chapterKey, chapterRecord, comparisonMode, memoTrial } from "./reef-compare.mjs?v=kid49";
import { journeyKey as key, journeyGeneration, readBerth } from "./reef-settings.mjs?v=kid49";
import { BUOYS } from "./reef-buoys.mjs?v=kid49";
import { reefSpecies as species, speciesIdFrom } from "./reef-species.mjs?v=kid49";
import { initialRecord } from "./reef-motion.mjs?v=kid49";
import { seaOpen } from "./reef-story.mjs?v=kid49";
import { sea } from "./reef-state.mjs?v=kid49";

export const urlQuery = new URLSearchParams(location.search);
export const restorePlan = restoreMode(urlQuery);
export const restoreTrial = !!restorePlan?.trial;
export const chapterMode = restoreTrial ? "fixture" : comparisonMode(urlQuery);
export const chapter = chapterMode === "trial";
export const startMemo = memoTrial(urlQuery);
export const query = chapter || restoreTrial ? new URLSearchParams() : urlQuery;
export const habitsTrial = query.get("habitsTrial") === "1";
export const sessionOnly = chapter || restoreTrial || habitsTrial;
export const recordStorage = () => sessionOnly ? sessionStorage : localStorage;
let loadedGeneration;
try { loadedGeneration = journeyGeneration(recordStorage()); } catch { /* The record can still run in memory. */ }
const recordKey = restoreTrial ? restoreKey + "-journey-" + (restorePlan.part || "start") : chapter ? chapterKey : key;
const firstRecord = () => chapter || restoreTrial ? chapterRecord(species.length) : undefined;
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
    const raw = recordStorage().getItem(recordKey);
    memory = initialRecord(raw ? JSON.parse(raw) : firstRecord());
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
    if (journeyGeneration(store) === loadedGeneration) store.setItem(recordKey, JSON.stringify(sea.record));
  } catch {
    storageOK = false;
  }
}
