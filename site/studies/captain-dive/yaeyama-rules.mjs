import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid79";
import { reefSpecies } from "./reef-species.mjs?v=kid79";
import { restoreKey } from "./reef-restore-state.mjs?v=kid79";
import { own, plain, whole } from "./yaeyama-values.mjs?v=kid79";
import { againThree, isStep3, readThree, stepOver3, togetherThree } from "./yaeyama3-rules.mjs?v=kid79";
import { ALIVE as springClams, againFour, isStep4, readFour, stepOver4, togetherFour } from "./yaeyama4-rules.mjs?v=kid79";
import { againKume, isStep5, readKume, togetherKume } from "./yaeyama5-rules.mjs?v=kid79";
import { againTwo, isStep2, readTwo, stepOver2, togetherTwo } from "./yaeyama2-rules.mjs?v=kid79";

// Chapter one of Yaeyama, "the weir at low tide": its nine steps in order, what each one leaves in the
// record, and what to do now. No page and no drawing.
// The record has one key of its own. A conversation may recall Jeju without copying it into the record.
export const yaeyamaKey = "captain-yaeyama-v1";

export function remembersJeju(step, storage = () => localStorage) {
  try {
    if (step === "blue") {
      const counts = JSON.parse(storage().getItem(journeyKey))?.counts;
      const id = reefSpecies.findIndex(fish => fish.name === species.coelestis.name);
      return Array.isArray(counts) && Number.isInteger(counts[id]) && counts[id] > 0;
    }
    if (step === "plates") {
      const planted = JSON.parse(storage().getItem(restoreKey))?.planted;
      return Array.isArray(planted) && planted.includes(true);
    }
  } catch { /* No readable record: ask about what he can see here. */ }
  return false;
}

// The rock shows the season's surviving clams before they are measured.
export function rockClams(record) {
  const left = record.four ? springClams : record.three?.clams ?? record.two?.clams;
  return { count: left ?? CLAMS, underNet: left === undefined };
}

// `short`: the name in the list of scenes. `skip`: a challenge that may be left for later.
export const steps = Object.freeze([
  { id: "arrive", short: "돌담에 도착" },
  { id: "pool", short: "웅덩이의 손님" },
  { id: "coral", short: "산호 색 첫 그림" },
  { id: "getto", short: "월도 심기" },
  { id: "clam", short: "어린 대왕조개" },
  { id: "blue", short: "닮은 파란 물고기 둘", skip: true },
  { id: "turtle", short: "푸른바다거북" },
  { id: "tide", short: "물이 돌아오는 저녁" },
  { id: "end", short: "한여름" },
].map(Object.freeze));
const ids = steps.map(step => step.id);
export const orderOf = id => id === "done" ? ids.length : ids.indexOf(id);
export const nextOf = id => ids[orderOf(id) + 1] ?? "done";

// Every living thing of the chapter, in the order of the notebook. `carry`: the village lets it come along.
export const species = Object.freeze({
  goatfish: { name: "수염촉수", carry: true }, porcupine: { name: "가시복", carry: true }, linckia: { name: "푸른불가사리" },
  coelestis: { name: "파랑돔" }, cyanea: { name: "파랑점자돔" }, turtle: { name: "푸른바다거북" },
  rabbitfish: { name: "독가시치 어린 떼", carry: true }, clam: { name: "어린 대왕조개" },
});
export const speciesIds = Object.freeze(Object.keys(species));
export const poolGuests = Object.freeze(["goatfish", "porcupine", "linckia"]);
export const CLAMS = 10, GETTO = 3, BANDS = 6;

function readMet(value) {
  const met = {};
  // An older or a mended record may hold a plain mark in place of what was measured.
  for (const id of speciesIds) {
    const seen = Array.isArray(value) ? value.includes(id) || undefined : own(value, id);
    if (!seen) continue;
    const cm = whole(own(seen, "cm"), 1, 99);
    met[id] = cm === null ? {} : { cm };
  }
  return met;
}
function readCorals(value) {
  const corals = {};
  if (!plain(value)) return corals;
  for (const [number, sheet] of Object.entries(value)) {
    if (!/^[1-9]$/u.test(number) || !plain(sheet)) continue;
    const bands = ["branch", "table", "mound"].map(part => whole(sheet[part], 0, BANDS - 1));
    if (bands.every(band => band === null)) continue;
    // A colour that was lost is taken from the ones beside it, so that the sheet can still be compared.
    const spare = bands.find(band => band !== null);
    const [branch, table, mound] = bands.map(band => band ?? spare);
    corals[number] = { branch, table, mound, temp: whole(sheet.temp, 0, 40) ?? 28 };
  }
  return corals;
}
// What the record itself shows to have been done, for a step that was lost.
function stepFrom(record) {
  if (record.met.rabbitfish) return "end";
  if (record.met.turtle) return "tide";
  if (record.blue) return "turtle";
  if (record.clams.placed >= CLAMS && record.clams.net) return "blue";
  if (record.getto >= GETTO) return "clam";
  if (record.corals["1"]) return "getto";
  if (poolGuests.every(id => record.met[id])) return "coral";
  return Object.keys(record.met).length ? "pool" : "arrive";
}
// Any value in, a whole record out. Names this chapter does not know are kept as they are: a later chapter's
// part of the record passes through an older page unharmed.
export function normalize(value) {
  const known = ["v", "chapter", "step", "met", "carried", "corals", "clams", "getto", "blue", "two", "three", "four", "kume"];
  const later = plain(value) ? Object.fromEntries(Object.entries(value).filter(([key]) => !known.includes(key))) : {};
  const chapter = whole(own(value, "chapter"), 1, 9) ?? 1;
  const met = readMet(own(value, "met")), carried = own(value, "carried");
  const record = {
    ...later, v: 1, chapter, step: "arrive", met,
    carried: speciesIds.filter(id => species[id].carry && met[id] && Array.isArray(carried) && carried.includes(id)),
    corals: readCorals(own(value, "corals")),
    clams: { placed: whole(own(own(value, "clams"), "placed"), 0, CLAMS) ?? 0, net: own(own(value, "clams"), "net") === true },
    getto: whole(own(value, "getto"), 0, GETTO) ?? 0,
    blue: ["found", "skipped"].includes(own(value, "blue")) ? value.blue : null,
  };
  // Chapter two keeps a part of its own (yaeyama2-rules.mjs); a record it was never begun in has none.
  const step = own(value, "step"), two = readTwo(own(value, "two"), record.corals);
  // A later checkpoint proves the earlier chapter was over even if its step was lost.
  const kume = readKume(own(value, "kume")), four4 = own(value, "four");
  const three = readThree(own(value, "three")), four = readFour(kume ? { ...four4, step: "done" } : four4, record.corals);
  if (kume) record.kume = kume;
  if (four) record.four = four;
  if (three || four) record.three = four ? { ...three, step: "done", part: 0 } : three;
  if (two || record.three) record.two = record.three ? { temp: null, ...two, step: "done", part: 0 } : two;
  record.step = chapter > 1 || record.three ? "done" : step === "done" || ids.includes(step) ? step : two ? "done" : stepFrom(record);
  // Two pages can each meet the last guest of the pool that the other was missing.
  if (record.step === "pool" && poolGuests.every(id => met[id])) record.step = "coral";
  return record;
}

// Two pages may be open on one record. Nothing in this chapter is ever undone, so of two records the one kept holds
// whatever either has: the further step, every creature met, the first drawing of the corals.
const widest = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(id => [id, a[id]?.cm ? a[id] : b[id] ?? a[id]]));
export function together(stored, next) {
  const further = stored.chapter !== next.chapter ? stored.chapter > next.chapter : orderOf(stored.step) > orderOf(next.step);
  return normalize({
    ...next, ...stored, two: togetherTwo(stored.two, next.two), chapter: Math.max(stored.chapter, next.chapter), step: (further ? stored : next).step,
    three: togetherThree(stored.three, next.three), four: togetherFour(stored.four, next.four), kume: togetherKume(stored.kume, next.kume),
    met: widest(stored.met, next.met), carried: [...stored.carried, ...next.carried], corals: { ...next.corals, ...stored.corals },
    clams: { placed: Math.max(stored.clams.placed, next.clams.placed), net: stored.clams.net || next.clams.net },
    getto: Math.max(stored.getto, next.getto), blue: [stored.blue, next.blue].includes("found") ? "found" : stored.blue ?? next.blue,
  });
}

const replayParts = [[null, null], ["two", stepOver2], ["three", stepOver3], ["four", stepOver4]];
// Compare with the replay's starting sightings: earlier scenes are populated for play.
function replaySightings(saved, before, after) {
  if (!plain(saved)) return saved;
  const known = normalize(saved);
  if (known.step !== "done") return saved;
  let result = saved;
  for (const [chapter, over] of replayParts) {
    const part = chapter ? own(saved, chapter) : saved;
    const earlier = chapter ? before[chapter] : before, played = chapter ? after[chapter] : after;
    if (!plain(part) || !earlier || (over && !over(known, earlier.step))) continue;
    const original = chapter ? known[chapter] : known;
    const added = Object.entries(played?.met ?? {}).filter(([id]) => !earlier?.met?.[id] && !original?.met?.[id]);
    if (!added.length) continue;
    const old = own(part, "met");
    const met = Array.isArray(old) ? [...old, ...added.map(([id]) => id)] : { ...(plain(old) ? old : {}), ...Object.fromEntries(added) };
    result = chapter ? { ...result, [chapter]: { ...part, met } } : { ...result, met };
  }
  return result;
}

// ---- Keeping it ----
// `storage` is asked for each time: in some browsers even naming it fails. A record that cannot be written
// stays in the page, and the game goes on. A page left open while the whole game was begun afresh or replaced from a
// file elsewhere holds an older record: from then on it writes no more.
// `replay(saved, before, after)`: what a scene done again adds to the saved record.
export const yaeyamaStore = storage => recordStore({ key: yaeyamaKey, normalize, together, replay: replaySightings }, storage);
export function recordStore({ key, normalize, together, replay }, storage = () => localStorage) {
  let record = null, kept = true, stale = false, began;
  const generation = () => { try { return journeyGeneration(storage()); } catch { return null; } };
  function put(value, progress = false) {
    const text = JSON.stringify(value);
    try {
      const store = storage();
      store.setItem(key, text);
      kept = store.getItem(key) === text;
      if (progress && kept) rememberGame(store, key);
    } catch { kept = false; }
  }
  return {
    read() {
      if (record) return record;
      let value = null;
      began = generation();
      try { value = JSON.parse(storage().getItem(key)); } catch { /* A broken record starts from what can be read. */ }
      return record = normalize(value);
    },
    write(next) {
      if (!record) this.read();
      record = normalize(next);
      if (generation() !== began) { kept = false; stale = true; return record; }
      try {
        const there = JSON.parse(storage().getItem(key));
        if (there) record = together(normalize(there), record);
      } catch { /* Nothing there that can be read: this page's own record is written. */ }
      put(record, true);
      return record;
    },
    writeReplaySightings(before, after) {
      if (!record) this.read();
      if (generation() !== began) { kept = false; stale = true; return false; }
      try {
        const saved = JSON.parse(storage().getItem(key));
        const next = replay(saved, before, after);
        if (next === saved) return false;
        put(next);
        return kept;
      } catch { kept = false; return false; }
    },
    get kept() { return kept; },
    get stale() { return stale; },
  };
}
// Doing a scene again: its starting record is made for play. It opens at the scene and holds what was
// true before it, so that the scene plays as it did the first time.
export function againRecord(step) {
  // The dive off Kume comes after everything else.
  if (isStep5(step)) {
    const last = againRecord("summer");
    return normalize({ ...last, four: { ...last.four, step: "done" }, kume: againKume(step) });
  }
  if (isStep3(step) || isStep4(step)) {
    const first = againRecord("done"), second = againTwo("done"), fourth = isStep4(step) ? againFour(step) : null;
    return normalize({ ...first, two: second.two, three: againThree(fourth ? "done" : step), four: fourth?.four,
      corals: { ...first.corals, ...second.corals, ...fourth?.corals } });
  }
  // A scene of chapter two begins where all of chapter one is done.
  if (isStep2(step)) { const first = againRecord("done"), { two, corals } = againTwo(step); return normalize({ ...first, two, corals: { ...first.corals, ...corals } }); }
  const at = orderOf(step), before = id => orderOf(id) < at, met = {};
  if (before("pool")) for (const id of poolGuests) met[id] = {};
  if (before("clam")) met.clam = {};
  if (before("blue")) met.cyanea = met.coelestis = {};
  if (before("turtle")) met.turtle = {};
  if (before("tide")) met.rabbitfish = {};
  return normalize({
    step, met, carried: Object.keys(met), blue: before("blue") ? "found" : null, getto: before("getto") ? GETTO : 0,
    corals: before("coral") ? { 1: { branch: 1, table: 0, mound: 1, temp: 28 } } : {},
    clams: before("clam") ? { placed: CLAMS, net: true } : {},
  });
}

// ---- What a step leaves behind ----
// Each returns a new record. What is done twice, or out of turn, changes nothing that was already kept.
const past = (record, step) => orderOf(record.step) > orderOf(step);
const onTo = (record, step) => past(record, step) ? record.step : nextOf(step);
export const arrived = record => ({ ...record, step: onTo(record, "arrive") });
export function meet(record, id, cm = null) {
  if (!species[id]) return record;
  const old = record.met[id], size = whole(cm, 1, 99);
  const met = { ...record.met, [id]: old?.cm || size === null ? old ?? {} : { cm: size } };
  const next = { ...record, met };
  if (record.step === "pool" && poolGuests.every(guest => met[guest])) next.step = "coral";
  return next;
}
export const carry = (record, id) => !species[id]?.carry || !record.met[id] || record.carried.includes(id) ? record
  : { ...record, carried: speciesIds.filter(other => other === id || record.carried.includes(other)) };
export const drawCorals = (record, sheet) => ({ ...record, corals: { ...record.corals, ...readCorals({ 1: sheet }) }, step: onTo(record, "coral") });
export const plantGetto = (record, planted = GETTO) => ({ ...record, getto: Math.max(record.getto, whole(planted, 0, GETTO) ?? 0), step: onTo(record, "getto") });
export const placeClams = (record, { placed = CLAMS, net = true } = {}) => ({
  ...meet(record, "clam"), clams: { placed: whole(placed, 0, CLAMS) ?? CLAMS, net: net === true }, step: onTo(record, "clam"),
});
// The colours of a coral are kept as steps down from the deepest: 0 is number 6 on the card, the deepest, and 5 is number 1, white.
// Only the fish that was asked for ends the challenge; the other fills its own card.
export const findBlue = (record, id) => {
  const next = meet(record, id);
  return id === "cyanea" ? { ...next, blue: "found", step: onTo(record, "blue") } : next;
};
export const skipBlue = record => ({ ...record, blue: record.blue ?? "skipped", step: onTo(record, "blue") });
export const photographTurtle = record => ({ ...meet(record, "turtle"), step: onTo(record, "turtle") });
export const liftShoal = record => ({ ...carry(meet(record, "rabbitfish"), "rabbitfish"), step: onTo(record, "tide") });
export const finish = record => ({ ...record, step: "done" });
export const finished = record => record.step === "done";
// Whether this saved text is of one who has seen the fourth chapter to its end: from there the way goes on to Palau.
export const okinawaOver = text => { try { return normalize(JSON.parse(text)).four?.step === "done"; } catch { return false; } };
// A step that is over in this record: how a scene done again knows that it has ended.
export const stepOver = (record, step) => past(record, step);

// ---- What to do now ----
// One thing and one line of why. `place` names a spot of yaeyama-sea.mjs, `who` a creature to be found where it is.
// `near` is what the page knows of the moment: what lies within reach and what it is doing.
const tasks = {
  arrive: { line: "나기에게 가 봐요", why: "돌담 안에서 손을 흔들고 있어요.", place: "nagi" },
  coral: { line: "산호 색을 적으러 가요", why: "지금 색을 적어 두면 다음에 견줄 수 있어요.", place: "coral" },
  getto: { line: "돌담 구석을 살펴봐요", why: "나기가 붉은 바닥을 보여 준대요.", place: "soil" },
  clam: { line: "납작한 바위로 가요", why: "어린 대왕조개를 넣어 줄 거예요.", place: "clam" },
  blue: { line: "산호 틈의 파란 물고기를 찾아요", why: "파란 물고기 둘은 꼬리 색이 달라요.", place: "blue", skip: "다음에 하기" },
  turtle: { line: "거북 사진 찍기", why: "떨어져서 멈추면 거북이 앞을 지나가요.", place: "turtle" },
  tide: { line: "돌담 안으로 돌아가요", why: "물이 돌아오면 작은 물고기 떼가 들어와요.", place: "tide" },
  end: { line: "나기에게 가 봐요", why: "한 달이 지나 물이 뜨거워졌어요.", place: "nagi" },
  done: { line: "2장을 시작해요", why: "유난히 뜨거운 한여름이 왔어요.", place: null },
};
export const poolLines = Object.freeze({ goatfish: "수염촉수에게 다가가요", porcupine: "가시복에게 다가가요", linckia: "푸른불가사리를 살펴봐요" });
export function taskOf(record, near = {}) {
  if (record.step !== "pool") {
    const task = tasks[record.step];
    if (record.step === "tide" && near.there) return { id: "tide-wait", ...task, line: near.over ? "지금 그릇을 들어 올려요!" : "움직이지 말고 가만히 서요",
      why: near.over ? "떼가 그릇 위에 모였어요." : "멈춰 있으면 떼가 발 옆으로 와요.", place: null };
    return { id: record.step, ...task };
  }
  const left = poolGuests.filter(id => !record.met[id]), who = left.includes(near.who) ? near.who : left[0];
  return { id: "pool", line: poolLines[who], who, count: [poolGuests.length - left.length, poolGuests.length],
    why: "물이 빠진 동안 돌담 안에 남은 손님이에요." };
}
