// The Jeju map: five chapters and their steps, and which of them the captain has done.
// Everything here only reads. Nothing in this file writes to a store.
import { journeyKey } from "./reef-settings.mjs?v=kid61";
import { reefSpecies, storyCollected } from "./reef-species.mjs?v=kid61";
import { seaOpen } from "./reef-story.mjs?v=kid61";
import { phase, normalizeRestore } from "./reef-restore-state.mjs?v=kid61";
import { stage as farStage, normalizeFar } from "./far-gate.mjs?v=kid61";

export const keys = Object.freeze({
  journey: journeyKey, guide: journeyKey + "-guide", turnTip: journeyKey + "-turn-tip",
  chapter3: journeyKey + "-chapter-3", notebook: journeyKey + "-chapter-3-notebook",
  chapter4: journeyKey + "-chapter-4", chapter5: journeyKey + "-chapter-5", urchin: journeyKey + "-urchin", forest: journeyKey + "-forest",
  chase: "captain-dive-grouper-chase-v1-photo",
});
// Where a visit from the map is remembered for the length of one tab. Not a journey key.
export const visitKey = "captain-dive-jeju-map-visit";
export const mapPage = "jeju.html";

const memoIds = ["abalone", "young", "coral", "grouper"];
// `page` and `query`: the trial address that opens the step from its beginning.
const step = (id, name, icon, page, query, more = {}) => Object.freeze({ id, name, icon, page, query, ...more });
export const chapters = Object.freeze([
  { n: 1, name: "할아버지의 바다", steps: [step("c1-shore", "앞바다", "fish", "reef.html", "habitsTrial=1")] },
  { n: 2, name: "감태숲 너머", steps: [step("c2-beyond", "감태숲 너머", "ray", "reef.html", "habitsTrial=1&deck=1")] },
  { n: 3, name: "달라진 바다", steps: [
    step("c3-kelp", "감태숲", "kelp", "reef.html", "chapter=3", { photo: ["forest", "white"] }),
    step("c3-holes", "바위틈", "hole", "reef.html", "chapter=3&memo=1", { photo: ["abalone"] }),
    step("c3-young", "어린 물고기", "school", "reef.html", "chapter=3&memo=2", { photo: ["young"] }),
    step("c3-coral", "산호", "coral", "reef.html", "chapter=3&memo=3", { photo: ["coral"], before: "새로운 것" }),
    step("c3-grouper", "자바리", "grouper", "reef.html", "chapter=3&memo=4", { photo: ["grouper"] }),
  ] },
  { n: 4, name: "되살리는 바다", steps: [
    step("c4-find", "자리 찾기", "flag", "reef.html", "chapter=4&part=find", { slot: "before" }),
    step("c4-grow", "기르기", "sprout", "reef.html", "chapter=4&part=grow"),
    step("c4-plant", "심기", "plant", "reef.html", "chapter=4&part=plant", { slot: "after" }),
    step("c4-return", "다시 가 보기", "camera", "reef.html", "chapter=4&part=return", { slot: "fish" }),
    // A game beside the story: it never holds the others back, and its own record grows as it always did.
    step("c4-urchin", "성게 거두기", "urchin", "urchin.html", "try=1", { bonus: true }),
    // Another beside the story: looking after the forest, open once the chapter is over.
    step("c4-forest", "감태숲 돌보기", "forest", "forest.html", "try=1", { bonus: true }),
  ] },
  { n: 5, name: "더 먼 바다", steps: [
    step("c5-ship", "큰 배 고치기", "ship", "far.html", "chapter=5&part=ship", { slot: "ship" }),
    step("c5-turtle", "바다거북", "turtle", "far.html", "chapter=5&part=turtle", { slot: "turtle" }),
    step("c5-dolphin", "돌고래", "dolphin", "far.html", "chapter=5&part=dolphin", { slot: "dolphin" }),
  ] },
].map(chapter => Object.freeze({ ...chapter, steps: Object.freeze(chapter.steps) })));
export const steps = Object.freeze(chapters.flatMap(chapter => chapter.steps));
export const stepOf = id => steps.find(item => item.id === id) ?? null;
export const chapterOf = id => chapters.find(chapter => chapter.steps.some(item => item.id === id)) ?? null;

const parse = text => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch { return null; }
};
const isPhoto = value => typeof value === "string" && value.startsWith("data:image/jpeg;base64,");
// `get(key)` returns the saved text or null. A missing, old or damaged record reads as an empty one.
export function readRecords(get) {
  const read = key => { try { return parse(get(key)); } catch { return null; } };
  const text = key => { try { return get(key); } catch { return null; } };
  const journey = read(keys.journey), counts = Array.isArray(journey?.counts) ? journey.counts : [];
  const note = read(keys.notebook), seen = note?.seen && typeof note.seen === "object" ? note.seen : {};
  const restore = read(keys.chapter4), far = read(keys.chapter5), urchin = read(keys.urchin);
  const whole = value => Number.isInteger(value) && value > 0 ? value : 0;
  return {
    record: {
      counts: reefSpecies.map((_, id) => counts[id] > 0 ? 1 : 0), runs: whole(journey?.runs),
      giftSeen: journey?.giftSeen === true, awaitingBoard: journey?.awaitingBoard === true && journey?.giftSeen !== true,
    },
    note: { asked: note?.asked === true, reported: note?.asked === true && note?.reported === true, ending: whole(note?.ending), seen },
    restore: restore ? normalizeRestore(restore) : null,
    far: far ? normalizeFar(far) : null,
    urchin: { best: whole(urchin?.best), rounds: whole(urchin?.rounds) },
    photo(item) {
      for (const id of item.photo ?? []) if (isPhoto(seen[id])) return seen[id];
      if (!item.slot) return null;
      const saved = text((item.id.startsWith("c5") ? keys.chapter5 : keys.chapter4) + "-" + item.slot);
      return isPhoto(saved) ? saved : null;
    },
  };
}

// One rule for "has this step been done", for the captain's own record and for a visit's record alike.
const done = {
  "c1-shore": r => seaOpen(r.record) && r.record.giftSeen,
  "c2-beyond": r => storyCollected(r.record.counts),
  "c3-kelp": r => r.note.reported,
  ...Object.fromEntries(memoIds.map((id, i) => [steps[3 + i].id, r => r.note.reported && !!r.note.seen[id]])),
  "c4-find": r => r.restore?.phase >= phase.grow,
  "c4-grow": r => r.restore?.phase >= phase.plant,
  "c4-plant": r => r.restore?.phase >= phase.revisit,
  "c4-return": r => r.restore?.phase >= phase.promise,
  "c5-ship": r => r.far?.stage > farStage.repair,
  "c5-turtle": r => r.far?.stage > farStage.turtle,
  "c5-dolphin": r => r.far?.stage > farStage.dolphin,
};
export const stepDone = (id, records) => !!done[id]?.(records);
const chapter3Over = r => r.note.ending === 4;
export const chapter4Over = r => r.restore?.phase === phase.done;
export const urchinReady = r => chapter3Over(r) && r.restore?.phase >= phase.plant;
export const forestReady = r => chapter3Over(r) && chapter4Over(r);
// Each game beside the story: when it is open, and the step that must be done before it.
const bonus = { "c4-urchin": [urchinReady, "c4-grow"], "c4-forest": [forestReady, "c4-return"] };

// "done": can be done again. "now": the next one. "locked": not reached. The bonus game is "open" or "locked".
// A later step counts only when all before it do, the way the game itself opens them.
export function jejuProgress(records) {
  const states = {};
  let now = null, open = true;
  for (const item of steps) {
    if (item.bonus) {
      const [ready, after] = bonus[item.id];
      states[item.id] = ready(records) && states[after] === "done" ? "open" : "locked";
      continue;
    }
    // The stories between chapters must be over too before the next chapter's steps count.
    const reached = item.id.startsWith("c4") ? chapter3Over(records) : item.id.startsWith("c5") ? chapter4Over(records) : true;
    if (open && reached && stepDone(item.id, records)) states[item.id] = "done";
    else if (open) { states[item.id] = "now"; now = item.id; open = false; }
    else states[item.id] = "locked";
  }
  const finished = records.far?.stage === farStage.done && !now;
  return { states, now, finished, started: records.record.runs > 0 || records.record.counts.some(Boolean) };
}
// Where the ordinary game goes on from.
export const journeyAddress = records =>
  chapter4Over(records) ? (records.far?.stage === farStage.done ? "far.html?revisit=1" : "far.html") : "reef.html";
// The button on the boat waits for the first dive.
export const mapOnDeck = records => records.record.runs > 0 || records.record.counts.some(Boolean);

const lastSound = word => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
};
// One line for a locked step: what to do first. The locked step itself stays unnamed.
export const lockLine = name => name ? `‘${name}’${lastSound(name) ? "을" : "를"} 먼저 해요.` : "조금 더 가면 열려요.";
export const hidden = "?";

// ---- A visit: one step opened from the map, done from its beginning in the tab's own store ----
// Seven near-shore fish are home, the larger bubble is on, and the sea beyond the kelp is open.
export const beyondRecord = () => ({
  counts: reefSpecies.map((_, id) => Number([0, 1, 2, 4, 5, 6, 7].includes(id))), runs: 7,
  tutorial: { opening: true, near: true, joined: true, bowl: true }, giftSeen: true, rockMemoSeen: true,
});
// `check`: the grown-up's map. It opens every step as a visit and never the captain's own game.
export function visitPlan(id, check = false) {
  const item = stepOf(id);
  if (!item) return null;
  // The bonus game is the one step that is always the real thing for the captain.
  const real = item.bonus && !check;
  const query = real ? "" : item.query, params = new URLSearchParams(query);
  const prefix = id.startsWith("c4") ? keys.chapter4 + "-" + params.get("part")
    : id.startsWith("c5") ? keys.chapter5 + "-trial-" + params.get("part") : null;
  const exact = real ? [] : id === "c4-urchin" ? [keys.urchin] : id === "c4-forest" ? [keys.forest]
    : id.startsWith("c4") ? [keys.chapter4 + "-journey-" + params.get("part"), keys.guide]
    : id.startsWith("c5") ? []
    : id.startsWith("c3") ? [keys.chapter3, keys.guide, keys.turnTip, keys.chase,
        keys.notebook + (params.has("memo") ? "-memo-" + params.get("memo") : "")]
    : [keys.journey, keys.guide, keys.turnTip];
  return {
    id, check, real, page: item.page, query,
    address: item.page + (query ? "?" + query : ""),
    // The first chapter begins at the cover, as a first visit does.
    cover: id === "c1-shore",
    // Which of the tab's own keys an earlier, unfinished visit may have left behind.
    // The forest keeps its pictures under its own name; they go with it.
    stale: key => exact.includes(key) || (!!prefix && !item.bonus && (key === prefix || key.startsWith(prefix + "-"))) ||
      (exact[0] === keys.forest && key.startsWith(keys.forest + "-")),
    seed: id === "c2-beyond" ? { [keys.journey]: JSON.stringify(beyondRecord()) } : {},
  };
}
export const mapAddress = (check, at) => {
  const params = new URLSearchParams();
  if (check) params.set("check", "1");
  if (at) params.set("at", at);
  return params.size ? mapPage + "?" + params : mapPage;
};
// The saved note of a visit, checked again every time it is read.
export function readVisit(text) {
  const value = parse(text), item = stepOf(value?.id);
  if (!item) return null;
  const plan = visitPlan(item.id, value.check === true);
  return { ...plan, name: item.name, map: mapAddress(plan.check, item.id) };
}
export const visitNote = plan => JSON.stringify({ id: plan.id, check: plan.check });
// The aquarium of a visit is part of it. Extra words in the address (a chosen fish, new arrivals) are fine.
export function visitHere(visit, page, query) {
  if (!visit) return false;
  if (page !== visit.page && !(page === "tank.html" && visit.page === "reef.html")) return false;
  const wanted = new URLSearchParams(visit.query);
  if (visit.real) return !query.has("try");
  // The cover's shortcut belongs to the address, not to the visit.
  wanted.delete("deck");
  return [...wanted].every(([name, value]) => query.get(name) === value);
}
// The captain's own game, on the boat: only there the map and the grown-up's door are offered.
export const plainJourney = query => [...query.keys()].every(key => key === "target" || key === "deck" || key === "season");

// A visit is over when its step is done in the visit's own record.
export function visitRecords(visit, get) {
  const params = new URLSearchParams(visit.query), part = params.get("part"), memo = params.get("memo");
  const from = visit.id.startsWith("c3") ? { [keys.notebook]: keys.notebook + (memo ? "-memo-" + memo : "") }
    : visit.id.startsWith("c4") ? { [keys.chapter4]: keys.chapter4 + "-" + part }
    : visit.id.startsWith("c5") ? { [keys.chapter5]: keys.chapter5 + "-trial-" + part } : {};
  return readRecords(key => get(from[key] ?? key));
}
export const visitOver = (visit, get) => !visit.real && !stepOf(visit.id).bonus && stepDone(visit.id, visitRecords(visit, get));
// Chapter 5 is asked as it is about to move on: the step ends before the next one begins.
const farLast = { "c5-ship": farStage.repair, "c5-turtle": farStage.turtle, "c5-dolphin": farStage.dolphin };
export const farEnds = (id, current) => farLast[id] !== undefined && current >= farLast[id];

export const visitWords = {
  again: "다시 하기", check: "점검용", map: "지도", toMap: "지도로 돌아가기", done: "다 했어요!",
  photo: "사진을 다시 찍었어요.", seen: "다시 봤어요.",
};
// Said in a visit instead of the line that tells of the notebook: nothing of a visit is kept.
export function visitNow(host = globalThis) {
  try {
    const visit = readVisit(host.sessionStorage.getItem(visitKey)), { pathname, search } = host.location;
    return visitHere(visit, pathname.slice(pathname.lastIndexOf("/") + 1), new URLSearchParams(search)) ? visit : null;
  } catch { return null; }
}
