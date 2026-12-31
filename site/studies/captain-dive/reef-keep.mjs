// Carrying the captain's record to another phone: one file out, one file in.
// Only the journey's own keys travel, Jeju's and those of the seas after it, and every value passes the reader the game itself uses.
// Nothing here touches the page. A store is handed in; the file never leaves the phone by itself.
import { isRecordName, journeyResetKey } from "./reef-settings.mjs?v=kid73";
import { chapterOf, chapters, jejuProgress, keys, readRecords, steps } from "./jeju-rules.mjs?v=kid73";
import { initialRecord } from "./reef-motion.mjs?v=kid73";
import { normalizeGuide } from "./reef-guide.mjs?v=kid73";
import { storedProgress } from "./reef-compare.mjs?v=kid73";
import { normalizeRestore } from "./reef-restore-state.mjs?v=kid73";
import { normalizeFar, stage as farStage } from "./far-gate.mjs?v=kid73";
import { normalizeUrchin } from "./urchin-rules.mjs?v=kid73";
import { guests, normalizeForest, photoKey } from "./forest-rules.mjs?v=kid73";
import { collectionProgress } from "./reef-species.mjs?v=kid73";
import { todayKey, todayPhotoKey, subjects, normalizeToday } from "./reef-today.mjs?v=kid73";

import { yearKey, normalizeYear, isYearPhoto } from "./reef-year.mjs?v=kid73";
import { careKey, normalizeCare } from "./care-rules.mjs?v=kid73";
import { yaeyamaKey, normalize as normalizeYaeyama, finished as yaeyamaOver } from "./yaeyama-rules.mjs?v=kid73";
import { palauKey, normalize as normalizePalau, finished as palauOver, chapters as palauTimes, sceneOf as palauScene } from "./palau-rules.mjs?v=kid73";
import { ningalooKey, ningalooPhotoKey, normalize as normalizeNingaloo, finished as ningalooOver, sceneOf as ningalooScene } from "./ningaloo-rules.mjs?v=kid73";
import { marianaKey, normalize as normalizeMariana, finished as marianaOver, begun as marianaBegun } from "./mariana-record.mjs?v=kid73";

export const fileApp = "captain-aquarium-jeju-record";
export const fileVersion = 1;
// A whole journey with every picture is well under 1 MB. Anything far above that is not ours.
export const MAX_FILE = 6 * 1024 * 1024;

const isPhoto = value => typeof value === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(value);
const plain = value => !!value && typeof value === "object" && !Array.isArray(value);
function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const names = Object.keys(a);
  return names.length === Object.keys(b).length && names.every(name => Object.hasOwn(b, name) && same(a[name], b[name]));
}

// ---- What travels ----
// One line for each saved thing. To carry a new key, add its line to `carried` and nowhere else:
//   record(key, read)       a JSON record, kept as the game's own reader `read` returns it
//   flag(key)               a mark that is "1"
//   picture(key)            one picture; `shown` false for one the notebook and the map never show
//   pictures(start, ours)   pictures under names that begin alike; `ours(rest)` tells which endings are known
// A text the game wrote itself comes back letter for letter.
const record = (key, read) => ({
  has: name => name === key,
  clean(text) {
    try {
      const value = JSON.parse(text);
      if (!plain(value)) return null;
      const kept = read(value);
      return same(value, kept) && JSON.stringify(value) === text ? text : JSON.stringify(kept);
    } catch { return null; }
  },
});
const flag = key => ({ has: name => name === key, clean: text => text === "1" ? text : null });
const photo = text => isPhoto(text) ? text : null;
const picture = (key, shown = true) => ({ has: name => name === key, clean: photo, shown });
const pictures = (start, ours) => ({ has: name => name.startsWith(start) && ours(name.slice(start.length)), clean: photo, shown: true });

// The notebook's own reader, given a store that holds nothing but this one text.
const notebook = value => {
  const text = JSON.stringify(value);
  return storedProgress(() => ({ getItem: name => name === keys.notebook ? text : null }), keys.notebook).read();
};
// The return trip to the far sea keeps its place and its pictures under a name of its own.
const revisit = keys.chapter5 + "-revisit";
const slots = steps.filter(item => item.slot);
const carried = [
  record(keys.journey, initialRecord),
  record(keys.guide, normalizeGuide),
  flag(keys.turnTip),
  record(keys.notebook, notebook),
  record(keys.chapter4, value => normalizeRestore(value)),
  record(keys.chapter5, value => normalizeFar(value)),
  record(revisit, value => normalizeFar(value, farStage.turtle)),
  record(keys.urchin, normalizeUrchin),
  record(keys.forest, normalizeForest),
  // The pictures the map shows, under the names the map itself reads.
  ...slots.map(item => picture((item.id.startsWith("c5") ? keys.chapter5 : keys.chapter4) + "-" + item.slot)),
  ...slots.filter(item => item.id.startsWith("c5")).map(item => picture(revisit + "-" + item.slot, false)),
  pictures(photoKey(""), rest => guests.some(guest => String(guest.s) === rest)),
  // Today's sea: the requests done and the one picture of each.
  record(todayKey, normalizeToday),
  record(yearKey, normalizeYear),
  record(careKey, normalizeCare),
  record(yaeyamaKey, normalizeYaeyama),
  record(palauKey, normalizePalau),
  record(marianaKey, normalizeMariana),
  record(ningalooKey, normalizeNingaloo),
  picture(ningalooPhotoKey),
  pictures(todayPhotoKey(""), rest => subjects.includes(rest)),
];
// Left out on purpose: the count of fresh starts (each phone keeps its own), and what lives for one tab only
// (the buoy the boat waits at, a visit from the map and its trial records, the chase's last picture).
const kind = key => typeof key === "string" ? carried.find(item => item.has(key)) : undefined;
export const carries = key => !!kind(key);
// The text to keep under `key`, or null.
export const clean = (key, text) => typeof text === "string" ? kind(key)?.clean(text) ?? null : null;
// `saved`: names and texts as a store holds them. What comes back is what a file may carry.
export function collect(saved) {
  const entries = {};
  for (const [key, text] of Object.entries(saved)) {
    const kept = clean(key, text);
    if (kept !== null) entries[key] = kept;
  }
  return entries;
}
export const pack = (entries, now = new Date()) =>
  JSON.stringify({ app: fileApp, version: fileVersion, made: now.toISOString(), keys: entries });
const two = n => String(n).padStart(2, "0");
const day = date => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const fileName = (now = new Date()) => `캡틴아쿠아리움_기록_${day(now)}.json`;

// why: "big" too large, "cut" ours but not whole, "other" not ours, "newer" a file shape of a later game.
// `left`: how many of the file's entries this game does not know or cannot read. A later game may add keys
// without a new version: the ones known here are still carried.
export function unpack(text) {
  if (typeof text !== "string" || text.length > MAX_FILE) return { ok: false, why: "big" };
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  let file;
  try { file = JSON.parse(body); } catch {
    return { ok: false, why: body.startsWith(`{"app":"${fileApp}"`) ? "cut" : "other" };
  }
  if (!plain(file) || file.app !== fileApp || !Number.isInteger(file.version) || file.version < 1 || !plain(file.keys)) {
    return { ok: false, why: "other" };
  }
  if (file.version > fileVersion) return { ok: false, why: "newer" };
  const entries = collect(file.keys);
  const time = typeof file.made === "string" ? Date.parse(file.made) : NaN;
  return { ok: true, made: Number.isNaN(time) ? null : new Date(time), entries,
    left: Object.keys(file.keys).length - Object.keys(entries).length };
}

// What a record holds, in the words of the map: how many species, how far, how many pictures.
export function summary(saved) {
  const records = readRecords(key => saved[key] ?? null), progress = jejuProgress(records);
  let year;
  try { year = normalizeYear(JSON.parse(saved[yearKey])); } catch { year = normalizeYear(null); }
  const yearPhotos = Object.values(year.sea).filter(entry => isYearPhoto(entry.photo)).length;
  const inNote = Object.values(records.note.seen).filter(isPhoto).length;
  const { total } = collectionProgress(records.record.counts);
  let yaeyama = null;
  try {
    if (saved[yaeyamaKey]) {
      const sea = normalizeYaeyama(JSON.parse(saved[yaeyamaKey]));
      const current = sea.four ?? sea.three ?? sea.two;
      yaeyama = current ? { chapter: sea.four ? 4 : sea.three ? 3 : 2, finished: current.step === "done" }
        : { chapter: sea.chapter, finished: yaeyamaOver(sea) };
    }
  } catch { /* Nothing that can be read. */ }
  let palau = null;
  try {
    if (saved[palauKey]) {
      const day = normalizePalau(JSON.parse(saved[palauKey]));
      palau = palauOver(day) ? { finished: true } : { finished: false, time: palauTimes[palauScene(day.day.step).chapter - 1].name };
    }
  } catch { /* Nothing that can be read. */ }
  let mariana = null;
  try {
    if (saved[marianaKey]) {
      const dive = normalizeMariana(JSON.parse(saved[marianaKey]));
      if (marianaBegun(dive)) mariana = { finished: marianaOver(dive), deepest: dive.deepest };
    }
  } catch { /* Nothing that can be read. */ }
  let ningaloo = null;
  try {
    if (saved[ningalooKey]) {
      const season = normalizeNingaloo(JSON.parse(saved[ningalooKey]));
      ningaloo = ningalooOver(season) ? { finished: true } : { finished: false, chapter: ningalooScene(season.season.step).chapter };
    }
  } catch { /* Nothing that can be read. */ }
  return {
    ...(yaeyama ? { yaeyama } : {}), ...(palau ? { palau } : {}), ...(mariana ? { mariana } : {}), ...(ningaloo ? { ningaloo } : {}),
    species: records.record.counts.filter(Boolean).length, total,
    started: progress.started, finished: progress.finished,
    chapter: progress.now ? chapterOf(progress.now).n : chapters.length,
    photos: inNote + yearPhotos + Object.keys(saved).filter(key => kind(key)?.shown && isPhoto(saved[key])).length,
  };
}

// ---- Putting a record in the place of another ----
// Everything the journey keeps in this store, as it stands. The same names a fresh start clears.
export function snapshot(store) {
  const names = Array.from({ length: store.length }, (_, i) => store.key(i));
  const kept = {};
  for (const name of names) if (isRecordName(name)) kept[name] = store.getItem(name);
  return kept;
}
const full = error => error?.name === "QuotaExceededError" || error?.code === 22 || error?.name === "NS_ERROR_DOM_QUOTA_REACHED";
function put(store, entries, generation) {
  // Pages opened before now hold the older record in memory. From this mark on they no longer write.
  try { store.setItem(journeyResetKey, generation); } catch { /* Free the room below first. */ }
  for (const name of Object.keys(snapshot(store))) store.removeItem(name);
  if (store.getItem(journeyResetKey) !== generation) store.setItem(journeyResetKey, generation);
  for (const [name, text] of Object.entries(entries)) store.setItem(name, text);
  if (store.getItem(journeyResetKey) !== generation || !same(snapshot(store), entries)) throw new Error("not kept");
}
// All of `entries` or nothing. On success `before` is what stood there, for one way back.
// why: "full" no room, "store" the store refused. With `broken` the old record could not be put back either:
// `before` is then the only copy left.
export function replace(store, entries) {
  let before, mark;
  try {
    before = snapshot(store);
    mark = store.getItem(journeyResetKey);
  } catch { return { ok: false, why: "store" }; }
  try {
    put(store, entries, String((Number(mark) || 0) + 1));
    return { ok: true, before };
  } catch (error) {
    const why = full(error) ? "full" : "store";
    try {
      // Nothing was changed for good: the other pages may write again, as if this never began.
      for (const name of Object.keys(snapshot(store))) store.removeItem(name);
      for (const [name, text] of Object.entries(before)) store.setItem(name, text);
      if (mark === null) store.removeItem(journeyResetKey);
      else store.setItem(journeyResetKey, mark);
      if (!same(snapshot(store), before)) throw new Error("not kept");
      return { ok: false, why, before };
    } catch { return { ok: false, why, before, broken: true }; }
  }
}

// ---- Words ----
const date = made => made ? `${made.getFullYear()}년 ${made.getMonth() + 1}월 ${made.getDate()}일에 만든 파일이에요.` : "만든 날을 알 수 없는 파일이에요.";
export const keepWords = {
  door: "기록 옮기기",
  about: "기록을 파일로 내보내 두면 다른 휴대폰에서 되살릴 수 있어요.",
  out: "기록 내보내기", in: "기록 되살리기", back: "돌아가기",
  shared: "기록 파일을 내보냈어요.",
  saved: name => `내려받기 폴더에 저장했어요: ${name}`,
  noFile: "기록 파일을 만들지 못했어요. 브라우저 저장 설정을 확인해 주세요.",
  big: "파일이 너무 커요. 이 게임에서 내보낸 기록 파일을 골라 주세요.",
  cut: "파일이 끝까지 저장되지 않았어요. 기록을 다시 내보내 주세요.",
  other: "이 게임의 기록 파일이 아니에요. ‘캡틴아쿠아리움_기록’ 파일을 골라 주세요.",
  newer: "새 판에서 만든 파일이에요. 게임을 새로 연 뒤 다시 골라 주세요.",
  unread: "파일을 읽지 못했어요. 다시 골라 주세요.",
  made: date,
  now: "지금 기록", file: "파일 기록",
  rows: ["수집한 생물", "이야기", "사진"],
  species: n => `${n}종`,
  story: ({ started, finished, chapter }) => finished ? `${chapter}장까지 마침` : started ? `${chapter}장 하는 중` : "시작 전",
  photos: n => `${n}장`,
  yaeyama: "야에야마",
  yaeyamaStory: sea => sea ? sea.finished ? `${sea.chapter}장까지 마침` : `${sea.chapter}장 하는 중` : "없음",
  palau: "팔라우",
  palauStory: sea => sea ? sea.finished ? "하루를 다 보냄" : `${sea.time} 하는 중` : "없음",
  mariana: "마리아나 해구",
  marianaStory: sea => sea ? sea.finished ? "바닥까지 다녀옴" : sea.deepest < 100 ? "내려가는 중" : `${(Math.floor(sea.deepest / 100) * 100).toLocaleString("ko-KR")}m까지 내려감` : "없음",
  ningaloo: "닝갈루",
  ningalooStory: sea => sea ? sea.finished ? "한 철을 다 보냄" : `${sea.chapter}장 하는 중` : "없음",
  left: n => `이 판이 읽지 못하는 기록 ${n}개는 빼고 되살려요.`,
  ask: "지금 기록을 파일 기록으로 바꿀까요?",
  no: "그만두기", yes: "바꾸기",
  done: "기록을 되살렸어요.",
  undo: "되돌리기", go: "갑판으로 돌아가기",
  undone: "되살리기 전 기록으로 되돌렸어요.",
  full: "저장 공간이 모자라 바꾸지 못했어요. 지금 기록은 그대로예요.",
  store: "기록을 바꾸지 못했어요. 지금 기록은 그대로예요. 브라우저 저장 설정을 확인해 주세요.",
  undoFull: "되돌리지 못했어요. 되살린 기록은 그대로예요.",
  broken: "기록을 바꾸다 멈췄어요. 이 창을 닫기 전에 아래 단추로 원래 기록을 받아 두세요.",
  rescue: "원래 기록 내려받기",
};
