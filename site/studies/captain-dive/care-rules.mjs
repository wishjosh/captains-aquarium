import { homeRecord } from "./homecoming-rules.mjs?v=kid76";
import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid76";

export const careKey = journeyKey + "-care";
export const meal = 5;
export const totalDays = 4;
export const cleanGoal = .85;
export const rockScale = grown => 1.12 + .09 * grown;
export const floorLine = .91;
export const rocks = Object.freeze([
  // Each of the first two is longer than a fish that has just come: it can hide one.
  { x: .72, w: .27, h: .20, turn: -.13 },
  { x: .16, w: .25, h: .185, turn: .19 },
  { x: .93, w: .17, h: .12, turn: -.30 },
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

// The den of each season. One rock lies alone; brought beside the big one it makes a place to
// hide. The sides change from season to season. `side`: where the den opens, away from the big rock.
export const denSnap = .12;
export function denPlan(day, aspect) {
  const odd = seasonDay(day) % 2 === 1, turn = x => odd ? x : 1 - x;
  // The rocks grow with the fish: the big one stands nearer the glass, so that the way stays as long.
  const layout = [.72 + .03 * (seasonDay(day) - 1), .15, .95].map((x, id) => ({ x: rockX(id, turn(x), aspect), bottom: 0 }));
  const reach = (rocks[0].w + rocks[1].w) / 2 * aspect * .86;
  return { layout, mover: 1, side: odd ? -1 : 1, target: rockX(1, layout[0].x + (odd ? -reach : reach), aspect) };
}
// Dropped near the marked place a rock settles into it. After two drops elsewhere any drop does it.
export const denTaken = (x, target, tries) => Math.abs(x - target) <= denSnap || tries >= 2;

// The shy fish stays back until the other two have begun to eat, then it eats like them.
export const shyComesOut = bites => bites.reduce((sum, n, i) => i === 1 ? sum : sum + n, 0) >= 4;

// What to do now, one thing at a time: the first job not yet done, or null. `why` and then what.
export function careStep(jobs, day = 1) {
  const at = jobsDone(jobs).indexOf(false);
  if (at < 0) return null;
  return [
    { id: "feed", why: "세 마리가 배고파요.", words: "수조를 톡톡 눌러 먹이를 줘요." },
    { id: "wipe", why: "유리에 이끼가 끼었어요.", words: "초록 이끼를 문질러 닦아요." },
    { id: "rock", why: day > 1 ? "몸이 자라서 숨을 곳이 더 커야 해요." : "한 마리가 숨을 곳을 찾고 있어요.",
      words: "바위를 점선 자리로 끌어다 줘요." },
  ][at];
}
export const praise = Object.freeze({ feed: "배부르게 먹었어요!", wipe: "유리가 맑아졌어요!", rock: "바위 뒤에 쏙! 이제 안심이에요." });
// How far each job has come, 0 to 1.
export const jobParts = jobs => [jobs.bites.reduce((sum, n) => sum + n, 0) / (meal * jobs.bites.length),
  clamp(jobs.wiped.length / Math.ceil(cleanGoal * algae.length), 0, 1), +jobs.sheltered];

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
        if (belongs(store)) {
          store.setItem(careKey, JSON.stringify(record));
          rememberGame(store);
        }
      } catch { fault = true; }
      return record;
    },
  };
}
