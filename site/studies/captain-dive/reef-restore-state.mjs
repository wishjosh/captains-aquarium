import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid78";
import { bottom, brightRock, zAt, HALF_WIDTH, LIMIT_Z, rocks } from "./reef-sea.mjs?v=kid78";
import { BOAT, CAPTAIN, slideRocks } from "./reef-motion.mjs?v=kid78";

export const restoreKey = journeyKey + "-chapter-4";
export const phase = Object.freeze({
  morgan: 0, haenyeo: 1, find: 2, found: 3, work: 4, grandpa: 5, grow: 6,
  plant: 7, interlude: 8, revisit: 9, report: 10, promise: 11, news: 12, harbor: 13, done: 14,
});
const starts = { find: phase.find, grow: phase.grow, plant: phase.plant, return: phase.revisit, end: phase.report };
export function restoreMode(query) {
  if (!query.has("chapter")) {
    return [...query.keys()].every(key => key === "target" || key === "deck") ? { trial: false } : null;
  }
  const part = query.get("part");
  const valid = query.get("chapter") === "4" &&
    (part === null ? query.size === 1 : query.size === 2 && Object.hasOwn(starts, part));
  return valid ? { trial: true, part } : null;
}

// What a planted bed holds in `work`. Beds were planted over this many seconds once; the record keeps its shape.
export const PLANT_SECONDS = 3.5;
export const GROW_SECONDS = 36;
const between = (value, low, high) => Math.max(low, Math.min(high, value));
const number = (value, max) => Number.isFinite(value) ? between(value, 0, max) : 0;
export const restoreSites = [[-3.5, 19], [3.1, 21.5], [-1.5, 25], [-6.12, 30.79], [5.84, 33.10]]
  .map(([x, meters]) => ({ x, z: zAt(meters), y: bottom(x, zAt(meters)) + .21 }));
// The two shaded beds are outside the outcrops, on their seaward side.
export const outcrops = [[-5.25, zAt(27.9), 1.32, .91, 1.62], [4.65, zAt(30.05), 1.62, 1.02, 1.72]];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const restoreBerthPhase = step => [phase.find, phase.plant, phase.revisit].includes(step);
export const restoreApproach = { x: 0, z: zAt(25) };
export const farFromRestoration = ({ x, z }) =>
  Math.hypot(Math.max(0, Math.abs(x) - 8), Math.max(0, z - zAt(16), zAt(35) - z)) > 6;
const complete = values => values.every(Boolean);

export function normalizeRestore(value, start = phase.morgan) {
  const list = input => restoreSites.map((_, i) => input?.[i] === true);
  const last = Number.isInteger(value?.phase) ? between(value.phase, 0, phase.done) : start;
  const found = value ? list(value.found) : restoreSites.map(() => start >= phase.grow);
  const planted = value ? list(value.planted) : restoreSites.map(() => start >= phase.revisit);
  const grow = value ? number(value.grow, GROW_SECONDS) : start >= phase.plant ? GROW_SECONDS : 0;
  const photo = value ? value.photo === true : start >= phase.report;
  const allowed = !complete(found) ? phase.find : grow < GROW_SECONDS ? phase.grow
    : !complete(planted) ? phase.plant : !photo ? phase.revisit : phase.done;
  return {
    phase: Math.min(last, allowed), found, planted: planted.map(mark => grow === GROW_SECONDS && complete(found) && mark),
    work: restoreSites.map((_, i) => number(value?.work?.[i], PLANT_SECONDS)),
    grow, photo: complete(planted) && grow === GROW_SECONDS && complete(found) && photo,
    photoSite: Math.floor(number(value?.photoSite, restoreSites.length - 1)),
    beforeSite: Math.floor(number(value?.beforeSite, restoreSites.length - 1)),
    visits: Math.floor(number(value?.visits, 5)),
    departure: restoreBerthPhase(value?.departure) ? Math.min(value.departure, last) : 0,
  };
}
export function advanceRestore(state, to) {
  if (to !== state.phase + 1 || to > phase.done) return false;
  if (to === phase.found && !complete(state.found)) return false;
  if (to === phase.plant && state.grow < GROW_SECONDS) return false;
  if (to === phase.interlude && !complete(state.planted)) return false;
  if (to === phase.report && !(complete(state.planted) && state.photo)) return false;
  state.phase = to;
  return true;
}
function mergeRestore(previous, next) {
  return normalizeRestore({
    phase: Math.max(previous.phase, next.phase),
    found: next.found.map((mark, i) => mark || previous.found[i]),
    planted: next.planted.map((mark, i) => mark || previous.planted[i]),
    work: next.work.map((work, i) => Math.max(work, previous.work[i])),
    grow: Math.max(previous.grow, next.grow),
    visits: Math.max(previous.visits, next.visits),
    departure: Math.max(previous.departure, next.departure),
    photo: previous.photo || next.photo,
    photoSite: complete(previous.planted) ? previous.photoSite : next.photoSite,
    beforeSite: previous.found.some(Boolean) ? previous.beforeSite : next.beforeSite,
  });
}
export function restoreStore(storage, mode = { trial: false }) {
  const key = restoreKey + (mode.part ? "-" + mode.part : "");
  let generation;
  const defaults = () => normalizeRestore(null, starts[mode.part]);
  function current(store) {
    try {
      const value = JSON.parse(store.getItem(key));
      if (value && typeof value === "object") return normalizeRestore(value, starts[mode.part]);
    } catch { /* Use the stage entry defaults. */ }
    return defaults();
  }
  function belongs(store) {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  }
  function write(store, name, value) {
    if (!belongs(store)) return false;
    store.setItem(name, value);
    if (belongs(store)) return true;
    // A reset in another tab can land during the storage call.
    if (store.getItem(name) === value) store.removeItem(name);
    return false;
  }
  return {
    read() {
      try {
        const store = storage();
        if (belongs(store)) return current(store);
      } catch { /* Use the stage entry defaults. */ }
      return defaults();
    },
    save(state) {
      try {
        const store = storage();
        if (belongs(store) && write(store, key, JSON.stringify(mergeRestore(current(store), state))) && !mode.trial) rememberGame(store);
      } catch { /* Progress remains playable in memory. */ }
    },
    photo(slot, value, state) {
      try {
        const store = storage();
        if (!belongs(store)) return null;
        const photoKey = key + "-" + slot, saved = store.getItem(photoKey);
        if (saved?.startsWith("data:image/jpeg;base64,")) return saved;
        if (!value?.startsWith("data:image/jpeg;base64,")) return null;
        if (state) {
          const prior = current(store);
          if (slot === "fish" && complete(prior.planted) && prior.photoSite !== state.photoSite) return null;
          if (slot !== "fish" && prior.found.some(Boolean) && prior.beforeSite !== state.beforeSite) return null;
        }
        return write(store, photoKey, value) ? value : null;
      } catch { return null; }
    },
  };
}

const collisionRocks = [...outcrops, ...rocks];
export function safeRestoreMove(player, dx, dz, checkSea = true) {
  player.x = between(player.x + dx, -HALF_WIDTH, HALF_WIDTH);
  player.z = between(player.z + dz, LIMIT_Z, BOAT.southLimit);
  // Resolve even a swimmer that just descended into the rock footprint.
  slideRocks(player, CAPTAIN.padding, checkSea ? collisionRocks : outcrops);
  player.x = between(player.x, -HALF_WIDTH, HALF_WIDTH);
  player.z = between(player.z, LIMIT_Z, BOAT.southLimit);
}
export const clearedUrchin = (x, z) => brightRock(x, z) || restoreSites.some(site => distance({ x, z }, site) < 3.3);
