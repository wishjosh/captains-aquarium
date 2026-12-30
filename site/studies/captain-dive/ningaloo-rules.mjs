// The season at Ningaloo: its twelve scenes in order, what each leaves in the record, and the calendar of the years. No page and no drawing.
// The record has one key of its own, and the photo he took another. Those of the other seas are only read, and not here.
import { own, plain, whole } from "./yaeyama-values.mjs?v=kid64";
import { recordStore } from "./yaeyama-rules.mjs?v=kid64";
import { sequence } from "./yaeyama-later.mjs?v=kid64";
import { LEFT, PHOTO, RIGHT, VISITOR } from "./ningaloo-cast.mjs?v=kid64";

export const ningalooKey = "captain-ningaloo-v1";
export const ningalooPhotoKey = ningalooKey + "-photo";

// `short`: the name in the list of scenes. `skip`: a challenge that may be left for later. `at`: where on the coast it is.
// `month` and `time` stand on the curtain before it. Every scene has two parts: before its opening talk, and after it.
export const scenes = Object.freeze([
  { id: "tracks", chapter: 1, short: "거북 자국 읽기", month: 3, time: "predawn", at: "beach" },
  { id: "loggerhead", chapter: 1, short: "붉은바다거북 자국 찾기", month: 3, time: "morning", at: "beach", skip: true },
  { id: "slow", chapter: 1, short: "안쪽 바다를 천천히", month: 3, time: "later", at: "lagoon" },
  { id: "first", chapter: 2, short: "고래상어와 처음 헤엄치기", month: 4, time: "noon", at: "reef" },
  { id: "nestcheck", chapter: 2, short: "둥지 살피기", month: 4, time: "evening", at: "beach" },
  { id: "left", chapter: 3, short: "왼쪽 옆구리 사진 찍기", month: 5, time: "noon", at: "reef" },
  { id: "calendar", chapter: 3, short: "조이의 벽 달력", month: 5, time: "afternoon", at: "room" },
  { id: "bundle", chapter: 3, short: "풀지 못한 사진 뭉치", month: 5, time: "afternoon", at: "room", skip: true },
  { id: "hatch", chapter: 3, short: "새끼거북이 가는 길", month: 5, time: "night", at: "beach" },
  { id: "farewell", chapter: 4, short: "깊은 바다로 배웅하기", month: 7, time: "noon", at: "deep" },
  { id: "quiet", chapter: 4, short: "물결 띠를 밝히지 않고 배웅하기", month: 7, time: "evening", at: "deep", skip: true },
  { id: "sunset", chapter: 5, short: "해 질 녘 바닷가", month: 7, time: "sunset", at: "beach" },
].map(scene => Object.freeze({ parts: 2, ...scene })));
export const challenges = Object.freeze(scenes.filter(scene => scene.skip).map(scene => scene.id));
export const sceneOf = id => scenes.find(scene => scene.id === id);
export const chapters = Object.freeze([
  { chapter: 1, name: "온다는 소식" }, { chapter: 2, name: "첫 만남" }, { chapter: 3, name: "너는 누구니" }, { chapter: 4, name: "배웅" }, { chapter: 5, name: "해 지는 바닷가" },
].map(Object.freeze));

// The cards, in the order of the notebook. `how`: what the captain has of each. Nothing here comes along with him.
export const species = Object.freeze({
  shark: { name: "고래상어", how: "사진" }, remora: { name: "빨판상어", how: "사진" }, goldfish: { name: "노란 어린 전갱이류", how: "사진" },
  turtle: { name: "푸른바다거북", how: "돌봄" }, loggerhead: { name: "붉은바다거북", how: "흔적" }, crab: { name: "달랑게", how: "흔적" },
  eggs: { name: "산호의 알", how: "지켜봄" }, manta: { name: "만타", how: "지켜봄" }, dugong: { name: "듀공", how: "지켜봄" },
  krill: { name: "작은 크릴", how: "지켜봄" }, humpback: { name: "혹등고래", how: "멀리서" },
});
export const speciesIds = Object.freeze(Object.keys(species));
// What can be seen on the whale shark, and which of it is an animal of its own.
export const SIGHTS = Object.freeze(["eye", "gill", "spots", "remora", "scar", "fish", "other"]);
const riders = { remora: "remora", fish: "goldfish" };
/** Who comes into the notebook when a scene is over, by what the scene itself tells. */
export function foundIn(id, result = {}) {
  const list = value => Array.isArray(value) ? value : [];
  return ({
    tracks: ["turtle"], loggerhead: ["loggerhead"], nestcheck: ["crab"], hatch: ["turtle"], farewell: ["shark", "krill", "humpback"], left: ["shark"],
    slow: ["eggs", ...list(result.seen).filter(who => ["turtle", "manta", "dugong"].includes(who))],
    first: ["shark", ...list(result.seen).map(who => riders[who]).filter(Boolean)],
  })[id] ?? [];
}

// ---- What is kept ----
const PHOTOS = 24, AGO = 4;
const part = (value, digits = 2) => Number.isFinite(value) && value >= 0 && value <= 1 ? Math.round(value * 10 ** digits) / 10 ** digits : null;
const spot = value => plain(value) && Number.isFinite(value.x) && Number.isFinite(value.z) && Math.abs(value.x) < 99 && Math.abs(value.z) < 99
  ? { x: Math.round(value.x * 100) / 100, z: Math.round(value.z * 100) / 100 } : null;
/** A photo as numbers: whose, from which side, and how straight. */
export function photoOf(value) {
  const side = own(value, "side"), straight = part(own(value, "straight")), pattern = whole(own(value, "pattern"), 1, 999);
  return pattern === null || ![LEFT, RIGHT].includes(side) ? null : { pattern, side, straight: straight ?? 1 };
}
const names = (value, known) => known.filter(id => Array.isArray(value) && value.includes(id));
const ids = value => (Array.isArray(value) ? value : []).filter(id => typeof id === "string" && id.length < 24).slice(0, 12);
/** The years of a calendar, the oldest first: how many years ago each photo was taken, and in which nobody has one. */
export function yearsOf(value) {
  const list = name => (Array.isArray(own(value, name)) ? value[name] : []).map(ago => whole(ago, 0, AGO)).filter((ago, i, all) => ago !== null && all.indexOf(ago) === i).sort((a, b) => b - a);
  const years = list("years"), empty = list("empty").filter(ago => !years.includes(ago));
  return years.length ? { years, empty } : null;
}
// What the wall says of the two whale sharks: one came every year; of the other one year is empty and this year not known.
export const CALENDAR = Object.freeze({ visitor: Object.freeze([4, 3, 2, 1, 0]), photo: Object.freeze({ years: Object.freeze([4, 3, 1]), empty: Object.freeze([2]) }) });

// What the record itself shows to have been done, for a step that was lost. A creature in the book proves nothing: a scene done again fills it too.
function repair(season) {
  const done = { tracks: !!season.nest, loggerhead: !!season.loggerhead, slow: season.slow === true, first: !!season.sights, nestcheck: season.nestcheck === true, left: !!season.chosen, calendar: !!season.photo,
    bundle: !!season.bundle, hatch: season.hatch === true, farewell: !!season.known, quiet: !!season.quiet, sunset: season.sunset === true };
  const last = scenes.findLastIndex(scene => done[scene.id]);
  return last < 0 ? null : { step: scenes[last + 1]?.id ?? "done", part: 0 };
}
const book = sequence("season", scenes, species, challenges, repair);
export const { order: orderOf, next: nextOf, isStep: isNingalooStep } = book;
export const stepOver = (record, id) => book.over(record, id);

function readSeason(value) {
  const from = plain(value) ? value : {}, known = { ...from };
  const keep = (name, read) => { if (read === null || read === undefined) delete known[name]; else known[name] = read; };
  keep("nest", spot(own(from, "nest")));
  const tracks = ids(own(from, "tracks")), photos = (Array.isArray(own(from, "photos")) ? from.photos : []).map(photoOf).filter(Boolean).slice(-PHOTOS);
  keep("tracks", tracks.length ? tracks : null);
  keep("photos", photos.length ? photos : null);
  keep("chosen", photoOf(own(from, "chosen")));
  // None seen is something too: he has swum beside it all the same.
  keep("sights", own(from, "sights") ? names(from.sights, SIGHTS) : null);
  const visitor = yearsOf({ years: own(from, "visitor") })?.years;
  keep("visitor", visitor);
  keep("photo", yearsOf(own(from, "photo")));
  const bundle = own(from, "solved"), solved = yearsOf(bundle), pattern = whole(own(bundle, "pattern"), 1, 999);
  keep("solved", solved && pattern !== null ? { pattern, ...solved } : null);
  keep("known", ["hand", "eye"].includes(own(from, "known")) ? from.known : null);
  return book.read(known, { slow: true, nestcheck: true, hatch: true, sunset: true, leaf: true, told: true });
}
// Any value in, a whole record out. Names this edition does not know are kept as they are.
export const normalize = value => ({ ...(plain(value) ? value : {}), v: 1, season: readSeason(own(value, "season")) });

// Two pages may be open on one record. Nothing of this season is ever undone: the one kept holds whatever either has.
export function together(stored, next) {
  const a = stored.season, b = next.season, season = book.together(a, b);
  if (a.sights || b.sights) season.sights = names([...a.sights ?? [], ...b.sights ?? []], SIGHTS);
  if (a.tracks || b.tracks) season.tracks = [...new Set([...a.tracks ?? [], ...b.tracks ?? []])];
  return normalize({ ...next, ...stored, season });
}
// A scene done again adds only what is new: a creature met, a place of the whale shark seen, a challenge managed.
function replay(saved, before, after) {
  if (!plain(saved)) return saved;
  const known = normalize(saved).season, a = before.season, b = after.season, met = Object.keys(b.met ?? {}).filter(id => !a.met?.[id] && !known.met?.[id]);
  const won = challenges.filter(id => b[id] === "found" && a[id] !== "found" && known[id] !== "found"), sights = (b.sights ?? []).filter(id => !a.sights?.includes(id) && !known.sights?.includes(id));
  const leaf = !!b.leaf && !!known.sunset && !known.leaf;
  if (!met.length && !won.length && !sights.length && !leaf) return saved;
  return { ...saved, v: 1, season: { ...known, ...Object.fromEntries(won.map(id => [id, "found"])), ...(won.includes("bundle") && b.solved && { solved: b.solved }), ...(leaf && { leaf }),
    ...(sights.length && { sights: names([...known.sights ?? [], ...sights], SIGHTS) }),
    ...((met.length || known.met) && { met: { ...known.met, ...Object.fromEntries(met.map(id => [id, {}])) } }) } };
}
export const ningalooStore = storage => recordStore({ key: ningalooKey, normalize, together, replay }, storage);

// ---- What a scene leaves behind ----
// `result`: what the scene itself tells when it is over. A challenge ends "found" or "skipped"; with `own: false` others did all of it for him,
// so it leaves no mark and can still be done.
const NEST = Object.freeze({ x: 12, z: 8 });
const leaves = {
  tracks: result => ({ nest: spot(result.nest) ?? NEST, ...(ids(result.read).length && { tracks: ids(result.read) }) }),
  slow: () => ({ slow: true }),
  first: result => ({ sights: names(result.seen, SIGHTS) }),
  nestcheck: () => ({ nestcheck: true }),
  left: result => ({ photos: (Array.isArray(result.photos) ? result.photos : []).map(photoOf).filter(Boolean).slice(-PHOTOS), chosen: photoOf(result.chosen) ?? { pattern: VISITOR, side: LEFT, straight: 1 } }),
  calendar: result => ({ visitor: yearsOf({ years: result.visitor })?.years ?? CALENDAR.visitor, photo: yearsOf(result.photo) ?? CALENDAR.photo }),
  bundle: result => { const years = yearsOf(result), pattern = whole(result.pattern, 1, 999); return years && pattern !== null ? { solved: { pattern, ...years } } : {}; },
  hatch: () => ({ hatch: true }),
  farewell: result => ({ known: result.known === "hand" ? "hand" : "eye" }),
  sunset: result => ({ sunset: true, ...(result.leaf === true && { leaf: true }) }),
};
export function finish(record, id, result = {}) {
  const { season } = record, skipped = result.skipped === true;
  if (season.step !== id) return record;
  const fields = { ...(!skipped && leaves[id]?.(result, season)), ...(sceneOf(id).skip && { [id]: (skipped || result.own === false) && season[id] !== "found" ? "skipped" : "found" }) };
  let next = book.advance(record, id, fields);
  if (!skipped) for (const who of foundIn(id, result)) next = book.meet(next, who);
  return normalize(next);
}
export const heard = (record, id) => book.advance(record, id, {}, 1);
export const finished = record => record.season.step === "done";
/** The last sheet has been read. */
export const told = record => finished(record) ? normalize({ ...record, season: { ...record.season, told: true } }) : record;
/** What a scene is given when it opens: what the ones before it have left. */
export function inputOf(id, { season }) {
  if (id === "nestcheck" || id === "hatch") return { nest: season.nest ?? NEST };
  if (id === "first" || id === "left") return { pattern: VISITOR };
  if (id === "calendar") return { mine: season.chosen ?? { pattern: VISITOR, side: LEFT, straight: 1 } };
  // The one of the picture goes at noon; in the evening the one that comes every year is seen off.
  if (id === "farewell") return { pattern: PHOTO };
  if (id === "quiet") return { pattern: VISITOR };
  return {};
}

// A scene done again opens as it did the first time, on a record made for it: all before it is done.
export function againRecord(id) {
  let record = normalize(null);
  for (const scene of scenes) {
    if (scene.id === id) break;
    record = finish(record, scene.id, scene.skip ? { skipped: true } : AGAIN[scene.id]);
  }
  return record;
}
const AGAIN = { slow: { seen: ["turtle", "manta", "dugong"] }, first: { seen: ["eye", "gill", "spots"] }, left: { photos: [{ pattern: VISITOR, side: LEFT, straight: 1 }] }, farewell: { known: "hand" }, sunset: { leaf: true } };
