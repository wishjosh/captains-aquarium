// The Ningaloo part of the sea-life notebook: the same book, buttons and folding pages as in the other seas. It draws what the record holds and decides nothing.
import { heading, make, seaBook, seaCard } from "./sea-note.mjs?v=kid73";
import { markPicture, sideMap, yearCell } from "./ningaloo-frame-pictures.mjs?v=kid73";
import { iconOf } from "./ningaloo-icons.mjs?v=kid73";
import { PHOTO, VISITOR } from "./ningaloo-cast.mjs?v=kid73";
import { SIGHTS, challenges, chapters, ningalooPhotoKey, scenes, species, stepOver } from "./ningaloo-rules.mjs?v=kid73";
import { palauKey, normalize as normalizePalau } from "./palau-rules.mjs?v=kid73";
import { book as words, cards, chain, swap, words as sea } from "./ningaloo-words.mjs?v=kid73";

const YEARS = [4, 3, 2, 1, 0], section = (...nodes) => { const part = make("section", "guide-animals"); part.append(...nodes); return part; };
export const readPhoto = () => { try { const text = localStorage.getItem(ningalooPhotoKey); return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(text ?? "") ? text : null; } catch { return null; } };

// Palau's trail is optional. Only a completed trail earns the memory, including on the species card.
export function sawTrail(storage = () => localStorage) {
  try { return normalizePalau(JSON.parse(storage().getItem(palauKey))).day.trail === "found"; }
  catch { return false; }
}

// What was known of the animal in the older seas, and what came to it here.
function chainOf(id, season) {
  const list = make("ol", "card-chain");
  list.setAttribute("aria-label", chain.title);
  for (const [where, what] of typeof chain[id] === "function" ? chain[id](season) : chain[id]) { const item = make("li"); item.append(make("b", "", where), make("span", "", what)); list.append(item); }
  return list;
}
export const cardOf = (portrait, id, season) => seaCard({ portrait, species, cards }, id, ...(chain[id] && (id !== "dugong" || sawTrail()) ? [chainOf(id, season)] : []));

// The whale shark from its side: every place he has looked at is there, the others are still a shadow with a question.
export function mapPage(season, { fresh = [] } = {}) {
  const seen = season.sights ?? [], list = make("ul", "side-list");
  for (const id of SIGHTS) {
    const got = seen.includes(id), item = make("li", got ? fresh.includes(id) ? "fresh" : "" : "unknown"), icon = make("i");
    icon.setAttribute("aria-hidden", "true");
    if (got) icon.innerHTML = iconOf(id, VISITOR); else icon.textContent = "?";
    item.append(icon, make("span", "", got ? sea.first.names[id] : words.unseen));
    list.append(item);
  }
  return [sideMap(seen), list];
}
// A calendar: a row of the five years, and the year to come once he has pasted it.
export function calendar({ number, years, empty = [], next = false }) {
  const row = make("ol", "year-row");
  for (const ago of next ? [...YEARS, -1] : YEARS) {
    const item = make("li"), has = years.includes(ago);
    item.append(yearCell({ number: has ? number : 0, ago, empty: empty.includes(ago) }), make("span", "", ago < 0 ? swap.next : swap.years[ago]));
    row.append(item);
  }
  return row;
}
export function calendars(season) {
  if (!season.visitor) return null;
  const { visitor, photo, solved, known, leaf } = season, came = known ? [...photo.years, 0] : photo.years;
  return section(heading(words.years), make("h4", "", words.visitor), calendar({ number: VISITOR, years: visitor }), make("p", "note-line", words.visitorNote),
    make("h4", "", words.other), calendar({ number: PHOTO, years: came, empty: photo.empty, next: leaf }), make("p", "note-line", known ? words.otherNote : words.otherWait),
    ...(solved ? [make("h4", "", words.solved(solved.pattern)), calendar({ number: solved.pattern, years: solved.years, empty: solved.empty })] : []));
}
export function marksOf(season) {
  const row = make("div", "lake-marks"), won = challenges.filter(id => season[id] === "found");
  row.append(...challenges.map(id => markPicture(id, won.includes(id))));
  return [row, ...won.map(id => make("p", "note-line", words.marks[id]))];
}
function before(season) {
  const map = section(heading(words.map, season.sights ? SIGHTS.filter(id => season.sights.includes(id)).length + "/" + SIGHTS.length : ""), ...mapPage(season));
  map.classList.add("side-page");
  if (!season.sights) map.append(make("p", "note-empty", words.mapEmpty)); else if (season.sights.length < SIGHTS.length) map.append(make("p", "note-empty", words.mapMore));
  return [map];
}
function after(season) {
  const pages = [], photo = season.chosen && readPhoto(), years = calendars(season);
  if (photo) {
    const picture = new Image(), frame = make("figure", "own-photo");
    picture.src = photo;
    picture.alt = "";
    frame.append(picture, make("figcaption", "", season.visitor ? words.photoNote : ""));
    pages.push(section(heading(words.photo), frame));
  }
  if (years) pages.push(years);
  const nest = [season.nest, season.nestcheck, season.hatch].map((done, i) => done && words.nestLines[i]).concat(season.hatch && words.hatchling).filter(Boolean);
  if (nest.length) pages.push(section(heading(words.nest), ...nest.map(text => make("p", "note-line", text))));
  if (season.leaf) { const list = make("ol", "joey-leaf"); list.append(...swap.unknown.map(text => make("li", "", text))); pages.push(section(heading(words.leaf), make("h4", "", swap.got), list)); }
  pages.push(section(heading(words.marksTitle), ...marksOf(season)));
  return pages;
}
export const ningalooNote = ({ portrait, ...page }) => seaBook({ ...page, name: "ningaloo-note", words, species, chapters, scenes, over: stepOver, state: record => record.season, portrait, cardOf: (id, season) => cardOf(portrait, id, season), before, after });
