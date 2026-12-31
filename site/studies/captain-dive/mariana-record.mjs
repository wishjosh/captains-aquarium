// What is kept of the dive into the Mariana Trench: how deep he has been, the two faces of every card, the one challenge, the bag, the line he drew
// where no fish is seen any more, and the place of a dive he is in the middle of. One key of its own; no page and no drawing.
// How the dive itself goes is in mariana-rules.mjs, which knows nothing of this.
import { own, plain, whole } from "./yaeyama-values.mjs?v=kid71";
import { recordStore } from "./yaeyama-rules.mjs?v=kid71";
import { KINDS, ZONES, ids, zoneOf } from "./mariana-rules.mjs?v=kid71";

export const marianaKey = "captain-mariana-v1";
export const FLOOR = ZONES.at(-1).from;
const order = id => ZONES.findIndex(zone => zone.id === id);
// Where a dive can be taken up again: every depth but the face of the sea, where it simply begins.
export const depths = Object.freeze(ZONES.slice(1).map(zone => zone.id));
const zoneAt = metres => ZONES.findLast(zone => zone.from <= metres && zone.id !== "top")?.id ?? "blue";
const faces = ["dark", "body"], MOMENTS = 40, BENDS = 40;

const yes = value => value === true || value === 1;
function readCards(value) {
  const cards = {};
  for (const id of ids) {
    const card = own(value, id), seen = Object.fromEntries(faces.filter(face => yes(own(card, face))).map(face => [face, true]));
    if (!Object.keys(seen).length) continue;
    const at = whole(own(card, "at"), 1, FLOOR);
    cards[id] = at === null ? seen : { ...seen, at };
  }
  return cards;
}
/** The line across the tall picture, as he drew it: points from 0 to 1000 each way. */
export function readLine(value) {
  const points = (Array.isArray(value) ? value : []).map(point => Array.isArray(point) ? [whole(point[0], 0, 1000), whole(point[1], 0, 1000)] : [null]).filter(point => !point.includes(null)).slice(0, BENDS);
  return points.length > 1 ? points : null;
}
function readDive(value, record) {
  if (!plain(value)) return null;
  const moments = {}, heard = own(value, "moments");
  if (plain(heard)) for (const id of Object.keys(heard).slice(0, MOMENTS)) if (yes(heard[id])) moments[id] = true;
  // A place that cannot be read is found again from how deep he has been.
  const zone = depths.includes(own(value, "zone")) ? value.zone : zoneAt(record.deepest);
  return { zone, seed: whole(own(value, "seed"), 0, 9999) ?? 0, moments };
}
/** Any value in, a whole record out. Names this edition does not know are kept as they are. */
export function normalize(value) {
  const from = plain(value) ? value : {}, record = { ...from, v: 1, cards: readCards(own(from, "cards")) };
  for (const name of ["two", "bag", "told"]) if (yes(own(from, name))) record[name] = true; else delete record[name];
  record.dives = whole(own(from, "dives"), 0, 999) ?? (record.told ? 1 : 0);
  // What he brought or saw shows how deep he has been, should the number be lost.
  const met = Object.keys(record.cards).map(id => zoneOf(KINDS[id].zone).from);
  record.deepest = Math.max(whole(own(from, "deepest"), 0, FLOOR) ?? 0, record.bag || record.dives ? FLOOR : 0, ...met);
  const line = readLine(own(from, "line")), dive = readDive(own(from, "dive"), record) ?? (own(from, "dive") ? { zone: zoneAt(record.deepest), seed: 0, moments: {} } : null);
  if (line) record.line = line; else delete record.line;
  if (dive) record.dive = dive; else delete record.dive;
  // How often he has gone back to the face of the sea to begin this dive anew.
  const starts = whole(own(from, "starts"), 0, 999);
  if (starts) record.starts = starts; else delete record.starts;
  return record;
}
export const finished = record => record.dives > 0;
/** The ending was not heard: he left, or the page was closed, on the way up from the floor. */
export const pending = record => record.dives > 0 && !record.told;
export const fullCard = card => !!card?.dark && !!card.body;
export const begun = record => !!record.dive || record.deepest > 0;

// The depth where one was met first stays.
const bothCards = (a = {}, b = {}) => Object.fromEntries(ids.filter(id => a[id] || b[id]).map(id => [id, { ...b[id], ...a[id] }]));
// Two pages may be open on one record. What was seen in either is seen; of two dives the later one goes on, and of one dive the deeper place.
// A dive begun anew from the face of the sea is the later one, though he is not as deep in it.
export function together(stored, next) {
  const [a, b] = [stored, next], ahead = b.dives - a.dives || (b.starts ?? 0) - (a.starts ?? 0) || (b.dive ? order(b.dive.zone) : -1) - (a.dive ? order(a.dive.zone) : -1), on = ahead >= 0 ? b : a;
  const merged = { ...a, ...b, cards: bothCards(a.cards, b.cards), deepest: Math.max(a.deepest, b.deepest), dives: Math.max(a.dives, b.dives), dive: on.dive, starts: on.starts, line: b.line ?? a.line };
  for (const name of ["two", "bag", "told"]) merged[name] = a[name] || b[name];
  return normalize(merged);
}
// A depth gone to again adds only what is new, and only whom he met there: those above it were taken for known when it began (`before`).
function replay(saved, before, after) {
  if (!plain(saved)) return saved;
  const fresh = Object.fromEntries(Object.entries(after.cards).filter(([id, card]) => faces.some(face => card[face] && !before.cards[id]?.[face])));
  const known = normalize(saved), cards = bothCards(known.cards, fresh), two = known.two || after.two && !before.two, bag = known.bag || after.bag && !before.bag;
  if (!ids.some(id => faces.some(face => cards[id]?.[face] && !known.cards[id]?.[face])) && !!two === !!known.two && !!bag === !!known.bag) return saved;
  return { ...saved, v: 1, cards, deepest: known.deepest, ...(two && { two: true }), ...(bag && { bag: true }) };
}
export const marianaStore = storage => recordStore({ key: marianaKey, normalize, together, replay }, storage);

// ---- What the dive leaves ----
/** `kept`: what keepDive of mariana-rules.mjs gave. `metres`: how deep he is. `met`: who was met just now, if anybody. */
export function dived(record, kept, metres, met) {
  const { zone, seed, moments, feats, cards } = kept, dive = depths.includes(zone) ? { zone, seed, moments } : undefined, known = bothCards(record.cards, readCards(cards)), deep = Math.round(metres);
  if (known[met] && !known[met].at) known[met] = { ...known[met], at: deep };
  return normalize({ ...record, cards: known, deepest: Math.max(record.deepest, deep), dive, two: record.two || !!feats?.two });
}
export const packed = record => normalize({ ...record, bag: true, deepest: FLOOR });
/** He has left the floor and goes up: this dive is over, whatever happens to the page now. */
export const rising = record => normalize({ ...record, dives: record.dives + 1, dive: undefined, starts: undefined, told: record.told && record.dives > 0 });
export const told = record => normalize({ ...record, told: true });
/** He goes down from the face of the sea again. What he has seen stays; the place he had come to is given up. */
export const anew = record => normalize({ ...record, dive: undefined, starts: (record.starts ?? 0) + 1 });
export const drawn = (record, line) => normalize({ ...record, line });
/** Where the dive begins, in the form newDive of mariana-rules.mjs takes. A dive from the top is new, but what he has seen before is known. */
export function startOf(record) {
  const cards = Object.fromEntries(Object.entries(record.cards).map(([id, card]) => [id, { dark: +!!card.dark, body: +!!card.body }]));
  return record.dive ? { zone: record.dive.zone, seed: record.dive.seed, moments: record.dive.moments, cards } : { zone: "top", seed: record.dives, cards };
}

/** Whether he has been past this depth, for the check room. */
export const depthOver = (record, zone) => finished(record) || !!record.dive && order(record.dive.zone) > order(zone);
/** The record of one who has been everywhere: on his way up, and with the ending heard. */
export const upRecord = () => rising(packed(normalize({ cards: Object.fromEntries(ids.map(id => [id, { dark: true, body: true }])) })));
export const wholeRecord = () => told(upRecord());

/** A depth done again opens as it did the first time: those above it are known, and nothing of it or below. */
export function againRecord(zone) {
  const at = order(zone), cards = Object.fromEntries(ids.filter(id => order(KINDS[id].zone) < at).map(id => [id, { dark: true, body: true }]));
  return normalize({ cards, deepest: ZONES[at]?.from ?? 0, ...(at > 0 && { dive: { zone, seed: 0, moments: {} } }) });
}
