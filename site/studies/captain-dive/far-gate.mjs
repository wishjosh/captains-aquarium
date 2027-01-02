import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid79";

export const chapter4Key = journeyKey + "-chapter-4";
export const chapter5Key = journeyKey + "-chapter-5";
export const stage = Object.freeze({
  harbor: 0, ship: 1, repair: 2, departure: 3, turtleTalk: 4, turtle: 5, dolphinTalk: 6,
  dolphin: 7, buoy: 8, grandpa: 9, exhibit: 10, coverTalk: 11, cover: 12, map: 13, done: 14,
});
const chapter4Parts = ["find", "grow", "plant", "return", "end"];
const starts = { ship: stage.ship, turtle: stage.turtle, dolphin: stage.dolphin, end: stage.grandpa };
const clamp = (v, max = 1) => Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0;
const all = (list, length) => Array.isArray(list) && list.length === length && list.every(v => v === true);
export function farMode(query) {
  if (!query.size) return { trial: false, part: null };
  if (query.size === 1 && query.get("revisit") === "1") return { trial: false, revisit: true };
  const part = query.get("part");
  if (query.get("chapter") !== "5" || query.size !== (part === null ? 1 : 2)) return null;
  return part === null || Object.hasOwn(starts, part) ? { trial: true, part } : null;
}
function readJSON(storage, key) {
  try { return JSON.parse(storage().getItem(key)); } catch { return null; }
}
export function chapter4Finished(storage, trial) {
  const keys = trial ? [chapter4Key, ...chapter4Parts.map(part => chapter4Key + "-" + part)] : [chapter4Key];
  return keys.some(key => {
    const value = readJSON(storage, key);
    return value?.phase === 14 && all(value.found, 5) && all(value.planted, 5) &&
      value.grow >= 36 && value.photo === true;
  });
}
export function shipDone(ship) {
  return ship.knots.every(v => v === 1) && ship.barnacles.every(row => row.every(v => v === 1)) && ship.anchor === 1;
}
export const turtleDone = film => film.every(v => v === 1);
export const finCount = fins => fins.filter(v => v === 1).length;

export function normalizeFar(value, start = stage.harbor) {
  const record = value && typeof value === "object" && !Array.isArray(value);
  const progress = (data, n, complete) => Array.from({ length: n }, (_, i) => record ? clamp(data?.[i]) : Number(complete));
  const ship = {
    knots: progress(value?.ship?.knots, 3, start > stage.ship),
    barnacles: Array.from({length: 5}, (_, i) => progress(value?.ship?.barnacles?.[i], 3, start > stage.ship)),
    anchor: record ? clamp(value.ship?.anchor) : Number(start > stage.ship),
  };
  ship.knots = ship.knots.map((mark, i, list) => list.slice(i + 1).every(v => v === 1) ? mark : 0);
  const turtle = progress(value?.turtle, 3, start > stage.turtle);
  const fins = record ? progress(value.fins, 6, false) : [1, 1, 1, 0, 0, 0].map(v => start > stage.dolphin ? v : 0);
  const found = (record ? value.found === true : start > stage.dolphin) || finCount(fins) > 0;
  const leap = finCount(fins) >= 3 && (record ? value.leap === true : start > stage.dolphin);
  const last = Number.isInteger(value?.stage) ? clamp(value.stage, stage.done) : start;
  const limit = !shipDone(ship) ? stage.ship : !turtleDone(turtle) ? stage.turtle : !leap ? stage.dolphin : stage.done;
  return { stage: Math.min(last, limit), ship, turtle, fins, found, leap,
    finale: Math.floor(clamp(value?.finale, 1)), finRadio: value?.finRadio === true };
}
export function advanceFar(state, next) {
  if (next !== state.stage + 1 || next > stage.done) return false;
  if (next === stage.repair && !shipDone(state.ship)) return false;
  if (next === stage.dolphinTalk && !turtleDone(state.turtle)) return false;
  if (next === stage.buoy && !state.leap) return false;
  state.stage = next;
  return true;
}
// Where the deck sends the captain: first voyage, or a fresh visit after the ending.
export function farAddress(storage, trial = false) {
  if (!chapter4Finished(storage, trial)) return null;
  if (trial) return "far.html?chapter=5";
  return farStore(storage, {}).read().stage === stage.done ? "far.html?revisit=1" : "far.html";
}
// Return trips meet the turtle and the dolphins again without retelling the ending.
export function nextStage(current, revisit = false) {
  if (revisit && current === stage.turtle) return stage.dolphin;
  if (revisit && current === stage.buoy) return stage.done;
  return current + 1;
}
function mergeFar(previous, next) {
  const max = (a,b) => a.map((value,i) => Math.max(value,b[i]));
  return normalizeFar({
    stage: Math.max(previous.stage,next.stage),
    ship: {
      knots: max(previous.ship.knots,next.ship.knots),
      barnacles: previous.ship.barnacles.map((row,i) => max(row,next.ship.barnacles[i])),
      anchor: Math.max(previous.ship.anchor,next.ship.anchor),
    },
    turtle: max(previous.turtle,next.turtle), fins: max(previous.fins,next.fins),
    found: previous.found || next.found, leap: previous.leap || next.leap,
    finale: Math.max(previous.finale,next.finale), finRadio: previous.finRadio || next.finRadio,
  });
}

export function farStore(storage, mode) {
  const key = chapter5Key + (mode.revisit ? "-revisit" : mode.trial ? "-trial-" + (mode.part || "start") : "");
  const photos = new Map();
  const start = mode.revisit ? stage.turtle : starts[mode.part];
  let generation;
  function belongs(store) {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return live === generation;
  }
  function current(store) {
    return normalizeFar(readJSON(() => store,key),start);
  }
  function write(store,name,value) {
    if (!belongs(store)) return false;
    store.setItem(name,value);
    if (belongs(store)) return true;
    if (store.getItem(name) === value) store.removeItem(name);
    return false;
  }
  return {
    key,
    read() {
      try {
        const store=storage();
        if (belongs(store)) {
          const saved=current(store);
          if (!mode.revisit || saved.stage!==stage.done) return saved;
        }
      } catch { /* Open at the start if storage is unavailable. */ }
      return normalizeFar(null,start);
    },
    save(value) {
      try {
        const store=storage();
        if (!belongs(store)) return;
        const saved = write(store,key,JSON.stringify(mode.revisit ? value : mergeFar(current(store),value)));
        if (saved && !mode.trial && !mode.revisit) rememberGame(store);
      } catch { /* Keep the current record in memory. */ }
    },
    photo(slot,data) {
      const valid = data?.startsWith("data:image/jpeg;base64,");
      try {
        const store=storage();
        if (!belongs(store)) return null;
        const name=key+"-"+slot, saved=store.getItem(name);
        if (saved?.startsWith("data:image/jpeg;base64,") && (!mode.revisit || !valid)) return saved;
        if (valid && write(store,name,data)) return data;
        if (valid) return null;
      } catch {
        if (valid) photos.set(slot,data);
      }
      return photos.get(slot) ?? null;
    },
  };
}
