import { species } from "./rules.mjs?v=1";

export const TRIAL_KEY = "captain-dive-grandpa-trial-v1";
export const PUFFER = species.findIndex(({ id }) => id === "puffer");

// Indexed in the same order as the three places in journey-dive.mjs.
const speciesByPlace = [[0], [PUFFER], [2]];

export function speciesAt(place) {
  return speciesByPlace[place] ?? [];
}

export function emptyTrialRecord() {
  return { counts: species.map(() => 0) };
}

export function loadTrialRecord(storage) {
  const raw = storage.getItem(TRIAL_KEY);
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return emptyTrialRecord();
  }
  return {
    counts: species.map((_, index) => {
      const count = saved?.counts?.[index];
      return Number.isSafeInteger(count) && count > 0 ? count : 0;
    }),
  };
}

export function registerHaul(record, haul) {
  return {
    record: {
      counts: record.counts.map((count, index) =>
        Math.min(Number.MAX_SAFE_INTEGER, count + haul[index]),
      ),
    },
    showRadio: record.counts[PUFFER] === 0 && haul[PUFFER] > 0,
  };
}

export function saveTrialRecord(storage, record) {
  storage.setItem(TRIAL_KEY, JSON.stringify(record));
}

export function resetTrialRecord(storage) {
  storage.removeItem(TRIAL_KEY);
  return emptyTrialRecord();
}
