import { homeRecord } from "./homecoming-rules.mjs?v=kid52";
import { journeyGeneration, journeyKey } from "./reef-settings.mjs?v=kid52";

export const careKey = journeyKey + "-care";
export const meal = 5;
export const totalDays = 4;
export const cleanGoal = .85;
export const rockScale = grown => 1.12 + .09 * grown;
export const floorLine = .91;
export const topWater = .26;
export const rocks = Object.freeze([
  { x: .60, w: .177, h: .123, turn: -.13 },
  { x: .76, w: .151, h: .105, turn: .19 },
  { x: .895, w: .118, h: .082, turn: -.30 },
]);

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const integer = (n, hi) => Number.isInteger(n) ? clamp(n, 0, hi) : 0;
const xLimit = (id, aspect) => rocks[id].w * .50 * aspect + .015;
export const rockX = (id, x, aspect) => clamp(x, xLimit(id, aspect), 1 - xLimit(id, aspect));

export const algaePatches = [[.28, .37, .14, .105], [.73, .45, .17, .115], [.36, .64, .17, .109], [.76, .70, .108, .093]];
const fract = n => n - Math.floor(n);
export const algae = algaePatches.flatMap(([x, y, rx, ry], patch) =>
  Array.from({ length: 125 }, (_, i) => {
    const a = i * 2.39996, r = Math.sqrt((i + .5) / 125) * (1 + .14 * Math.sin(a * 3 + patch));
    return { x: x + rx * r * Math.cos(a), y: y + ry * r * Math.sin(a),
      size: .01 + .035 * fract(Math.sin(i * 15.7 + patch * 4.3) * 6584), patch };
  }));
const validMarks = list => Array.isArray(list) ? [...new Set(list.filter(n => Number.isInteger(n) && n >= 0 && n < algae.length))] : [];
export const clearGlass = wiped => wiped.length >= Math.ceil(cleanGoal * algae.length);

function segmentGap(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
}

export function wipeMarks(wiped, from, to, w, h) {
  const picked = new Set(wiped), base = Math.min(w, h), radius = Math.max(22, base * .095);
  const a = { x: from.x * w, y: from.y * h }, b = { x: to.x * w, y: to.y * h };
  for (const [i, mark] of algae.entries()) {
    if (segmentGap(mark.x * w, mark.y * h, a, b) <= radius + mark.size * base * .44) picked.add(i);
  }
  return [...picked];
}

export function surfaceAt(layout, id, x, aspect) {
  // A boulder can come to rest on a neighbour when their tops overlap.
  const radius = rocks[id].w * aspect * .5;
  return Math.max(0, ...layout.map((other, j) => {
    const reach = radius + rocks[j].w * aspect * .5;
    if (id === j || Math.abs(x - other.x) >= reach * .77) return 0;
    return other.bottom + rocks[j].h * .88;
  }));
}

export function arrangeRocks(layout, id, x, aspect) {
  const next = layout.map(p => ({ ...p }));
  // Rebuild from bottom to top so moving a supporting rock also frees the ones above it.
  const order = next.map((_, i) => i).filter(i => i !== id).sort((a, b) => next[a].bottom - next[b].bottom);
  order.push(id);
  const settled = next.map(p => ({ ...p, bottom: -2 }));
  next[id].x = rockX(id, x, aspect);
  for (const i of order) {
    const at = rockX(i, next[i].x, aspect);
    settled[i] = { x: at, bottom: surfaceAt(settled, i, at, aspect) };
  }
  return settled;
}

export function shelterFor(layout, id, aspect) {
  const p = layout[id];
  const reach = rocks[id].w * aspect;
  // A low gap between neighbours, or the sheltered shoulder of a single rock.
  const neighbour = layout.map((q, j) => ({ q, j, d: Math.abs(q.x - p.x) }))
    .filter(({ q, j, d }) => j !== id && Math.abs(q.bottom - p.bottom) < .065 &&
      d > .50 * reach && d < reach + rocks[j].w * aspect * .60)
    .sort((a, b) => a.d - b.d)[0];
  const side = neighbour ? Math.sign(neighbour.q.x - p.x) : p.x > .52 ? -1 : 1;
  return { x: clamp(p.x, .06, .94), faceX: clamp(p.x + side * reach * .24, .09, .91), side,
    bottom: p.bottom, height: rocks[id].h, rock: id };
}

export function modeAt(point, { rocks: hitRocks, moss, fish, active }) {
  if (active && moss) return "wipe";
  if (hitRocks !== -1) return "rock";
  if (fish !== -1) return "fish";
  if (active && point.y <= topWater) return "feed";
  return "look";
}

// Food falls only near the surface, so a finger that has gone below it over the green is there to clean.
export function sweepFrom(mode, from, to, onMoss) {
  if (!["look", "fish", "feed"].includes(mode)) return false;
  for (let i = 1; i <= 8; i++) {
    const p = { x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 };
    if ((mode !== "feed" || p.y > topWater + .02) && onMoss(p)) return true;
  }
  return false;
}

export const freshJobs = () => ({ bites: [0, 0, 0], wiped: [], sheltered: false });
export const jobsDone = jobs => [jobs.bites.every(n => n >= meal), clearGlass(jobs.wiped), jobs.sheltered];

export function normalizeCare(value) {
  return {
    cared: Array.from({ length: totalDays }, (_, i) => value?.cared?.[i] === true),
    rocks: rocks.map((rock, i) => {
      const saved = value?.rocks?.[i];
      return { x: Number.isFinite(saved?.x) ? clamp(saved.x, .035, .965) : rock.x,
        bottom: Number.isFinite(saved?.bottom) ? clamp(saved.bottom, 0, .25) : 0 };
    }),
    // Reserved for the return to the sea. Care never changes this flag.
    ...(value?.released === true ? { released: true } : {}),
    ...(value?.homecoming && typeof value.homecoming === "object" ? { homecoming: homeRecord(value.homecoming) } : {}),
  };
}

export const seasonDay = (opened = 1) => integer(opened, totalDays) || 1;
export const sizeStage = (record, opened) => record.cared.slice(0, seasonDay(opened)).filter(Boolean).length;
export const firstCare = (record, opened) => !record.released && !record.cared[seasonDay(opened) - 1];

export function finishCare(record, jobs, opened = 1) {
  if (!jobsDone(jobs).every(Boolean) || !firstCare(record, opened)) return record;
  return { ...record, cared: record.cared.map((done, i) => done || i === seasonDay(opened) - 1) };
}

export function trialDay(record, opened) {
  return normalizeCare({ ...record, cared: record.cared.map((done, i) => done || i < seasonDay(opened) - 1) });
}

export function careStore(storage) {
  let generation, memory = normalizeCare(null), fault = false;
  const belongs = store => {
    const live = journeyGeneration(store);
    if (generation === undefined) generation = live;
    return generation === live;
  };
  const read = () => {
    try {
      const store = storage();
      if (!fault && belongs(store)) memory = normalizeCare(JSON.parse(store.getItem(careKey)));
    } catch { /* This visit can still be played. */ }
    return normalizeCare(memory);
  };
  return {
    read,
    update(apply) {
      const record = normalizeCare(apply(read()));
      memory = record;
      try {
        const store = storage();
        if (belongs(store)) store.setItem(careKey, JSON.stringify(record));
      } catch { fault = true; }
      return record;
    },
  };
}
