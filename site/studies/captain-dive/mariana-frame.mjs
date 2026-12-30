// What lies round the dive into the Mariana Trench: its record, the talks with the ship, the notebook, the way in and out. The dive itself is
// mariana-play.mjs and its rules; this file fills the places that mariana-moments.mjs leaves open, and only then lets the dive begin.
//   ?again=<depth>  a depth done again from the notebook, on a record of its own; only what is new in it is kept
//   ?from=<place>   a place opened by itself, for the check room
import { frame, lateAt, listen } from "./mariana-moments.mjs?v=kid63";
import { marianaTalk } from "./mariana-talk.mjs?v=kid63";
import { marianaNote } from "./mariana-note.mjs?v=kid63";
import { alone, book, last, laterTalks, names, sheets, talks, words } from "./mariana-words.mjs?v=kid63";
import { key as makeKey, make } from "./sea-note.mjs?v=kid63";
import { enableTap, seaSheet } from "./sea-cover.mjs?v=kid63";
import { backCloses, toolButton } from "./reef-guide-view.mjs?v=kid63";
import { seaPick } from "./sea-pick.mjs?v=kid63";
import { spotsPhoto } from "./palau-photo.mjs?v=kid63";
import { seaOf } from "./seas.mjs?v=kid63";
import { ids, keepDive, rise } from "./mariana-rules.mjs?v=kid63";
import * as R from "./mariana-record.mjs?v=kid63";

const $ = id => document.getElementById(id), asked = new URLSearchParams(location.search);
const store = R.marianaStore(), again = R.depths.includes(asked.get("again")) ? asked.get("again") : null, start = again && R.againRecord(again);
let record = start || store.read(), warned = false, filled = false, dive = null, portraits = null;
function save(next) {
  if (again) {
    record = R.normalize(next);
    if (store.writeReplaySightings(start, record)) filled = true;
  } else record = store.write(next);
  if (!store.kept && !warned) { warned = true; notice = store.stale ? sheets.stale : sheets.lost; }
}

// ---- What lies over the sea ----
const letGo = () => dispatchEvent(new Event("blur")); // the dive lets go of every finger, as when the page is left
const talk = marianaTalk($("talk")), sheet = $("sheet"), showSheet = seaSheet(sheet, { letGo, makeKey }), back = backCloses();
const goTo = address => back.go(address);
const ways = again ? null : seaPick({ key: $("home"), here: "mariana", letGo, go: goTo });
let afterNote = null, noteShut = null;
// Whoever comes from another page to read the book reads it first; then the ship speaks.
const noteFirst = asked.has("note") ? new Promise(done => { noteShut = done; }) : null;
const note = marianaNote({
  enableTap, portraits: () => portraits ??= dive.view.portraits(), onLine: line => save(R.drawn(record, line)),
  onClose(run) { back.closed(); const next = run ?? afterNote; afterNote = null; noteShut?.(); next?.(); },
});
const noteKey = toolButton("guide-note-open", "note");
$("hud").append(noteKey);
noteKey.onclick = () => openNote();
enableTap(noteKey);
frame.covered = () => talk.open || sheet.open || note.open || !!ways?.open;
frame.twice = () => !first;
/** Does it when nothing lies over the sea and nobody speaks any more. */
function whenClear(then) { if (frame.covered() || telling) setTimeout(whenClear, 80, then); else then(); }
/** `then`: what follows when the book is closed again. */
function openNote({ at, then = null } = {}) {
  if (!dive) return;
  // What is to follow is never dropped: it waits till whatever lies there now is closed.
  if (frame.covered()) { if (then) whenClear(() => openNote({ at, then })); return; }
  letGo();
  afterNote = then;
  note.show({ record, at, onDepth: again ? null : id => goTo("mariana.html?again=" + id) });
  back.opened(() => note.close());
}

// ---- Who speaks ----
// One line over the sea: the submersible goes on.
const line = $("call");
// It stands clear of what the dive itself says there, however many rows that takes.
new ResizeObserver(() => line.style.setProperty("--clear", $("line").offsetHeight + 8 + "px")).observe($("line"));
let callTimer = 0;
function call(who, text, seconds = 5) {
  clearTimeout(callTimer);
  line.replaceChildren(...(who ? [make("b", "", names[who])] : []), text);
  line.hidden = false;
  callTimer = setTimeout(() => { line.hidden = true; }, seconds * 1000);
}
// What could not be kept is said when nobody speaks, nothing lies over it and the dive itself has nothing to say; and again until it has been there to be read.
let notice = null, read = 0;
setInterval(() => {
  if (!notice) return;
  if (document.hidden || telling || frame.covered()) read = 0;
  else if (line.hidden) { read = 0; if ($("line").hidden) call(null, notice); }
  else if (line.textContent === notice && (read += .15) > 4.5) notice = null;
}, 150);
let telling = null, soon = null; // the moment whose talk is open; one that waits till the lamp is out
function tell(lines, late = 0) {
  letGo();
  line.hidden = true;
  return new Promise(done => talk.show(lines, late, done));
}
// What is said at a moment: the first time all of it, on a later dive a word or two.
let first = !again && !record.told;
const about = () => ({ whole: !!dive?.s.whole, met: record.cards });
function linesAt(id) {
  if (again && !["stars", "back"].includes(id)) return null;
  const said = first ? talks[id] : laterTalks[id];
  return typeof said === "function" ? said(about()) : said;
}
// What the lamp shows is looked at first. The talk comes when the lamp has been let go.
const looks = new Set(["body", "angler"]), aims = { start: [words.top, 7], slope: [words.slope, 6.5], bag: [words.bag, 5.5] };
listen((id, { late }) => {
  if (alone[id] && first) call("kid", alone[id]);
  const lines = linesAt(id);
  if (!lines) return;
  if (looks.has(id)) { soon = { id, late, zone: dive?.s.zone, lit: dive?.s.time ?? 0 }; return; }
  return speak(id, lines, late);
});
async function speak(id, lines, late) {
  telling = id;
  await noteFirst;
  await tell(lines, late);
  telling = null;
  if (dive) keep(dive.s);
  // What is to be done is said once more, now that it can be read.
  if (aims[id] && !(id === "start" && dive?.s.hung)) dive?.say(...aims[id]);
}
setInterval(() => {
  if (!soon || !dive || document.hidden || frame.covered()) return;
  const { s } = dive;
  if (s.phase !== "dive" || s.zone !== soon.zone) { soon = null; return; }
  if (s.held || s.lamp > .15) soon.lit = s.time;
  else if (s.time - soon.lit > 1.2) { const { id, late } = soon; soon = null; speak(id, linesAt(id), late); }
}, 150);

// ---- What is kept ----
// The page was closed on the way up from the floor: he is on that way again, and the dive is counted already.
let pending = !again && !asked.has("from") && R.pending(record);
// A talk that was not heard to its end is told again.
function keep(s, met) {
  if (s.phase !== "dive" || s.zone === "top") return;
  const kept = keepDive(s);
  for (const id of [telling, soon?.id]) delete kept.moments[id];
  save(R.dived(record, kept, s.metres, met));
}
frame.from = () => {
  const from = R.startOf(record);
  return pending ? { ...from, zone: "floor" } : from;
};
frame.tell = (event, s) => {
  if (event.type === "packed") save(R.packed(record));
  else if (event.type === "rise") {
    soon = null;
    noteKey.hidden = true; // whatever is told at the top must not come over an open book
    if (!s.whole) save(R.dived(record, keepDive(s), s.start.metres));
    else if (!pending) save(R.rising(record));
  }
  else if (event.type === "face") keep(s, event.id);
  else if (["zone", "moment", "feat"].includes(event.type)) keep(s);
};
addEventListener("pagehide", () => { if (dive) keep(dive.s); });

// ---- Up again ----
let landed = false;
frame.over = s => {
  // The talk under the stars may still be going on, or a book be open that was opened on the way.
  landed = true;
  whenClear(() => s.whole ? home() : left());
  return true;
};
const begin = from => { landed = noteKey.hidden = false; soon = null; first = !record.told; dive.start(from); };
function left() {
  if (again) return againOver();
  showSheet(sheets.left, [], [
    [sheets.on, () => begin(R.startOf(record)), ""], [sheets.note, () => openNote({ then: left })], ...others(left),
    [sheets.from, () => { save(R.anew(record)); begin(R.startOf(record)); }, "quiet-key"]]);
}
// The other seas, over the sheet: whoever changes his mind is back at it.
const others = then => ways?.list.length ? [[ways.list.length > 1 ? sheets.other : ways.list[0].to, () => { $("home").click(); const wait = setInterval(() => { if (!ways.open) { clearInterval(wait); then(); } }, 200); }]] : [];
async function home() {
  if (again) return againOver();
  if (record.told) return theEnd();
  await new Promise(done => showSheet(last.photo, [spotsPhoto()], [[last.next, done, ""]]));
  // Whoever has been to the sea of March knows whose dots they are.
  const march = seaOf("ningaloo"), known = !march.coming && march.stand(key => { try { return localStorage.getItem(key); } catch { return null; } }) === "done";
  await tell(known ? last.known : last.done);
  save(R.told(record));
  openNote({ at: "line", then: theEnd });
}
function theEnd() {
  // The window is news once; the way found with two looks each time. Otherwise whoever still has an empty card hears how its owner is met:
  // all three together would not fit a small screen with large letters.
  const all = ids.every(id => record.cards[id]?.body), news = [...(record.dives > 1 ? [] : [sheets.window]), ...(dive.s.feats.two ? [words.feat] : all ? [] : [sheets.unmet])];
  showSheet(sheets.over, news.map(text => make("p", "", text)), [[sheets.tank, () => goTo("tank.html"), ""], [sheets.note, () => openNote({ then: theEnd })], ...others(theEnd), [sheets.down, () => begin(R.startOf(record)), "quiet-key"]]);
}
function againOver() {
  showSheet(sheets.again, [make("p", "", filled ? sheets.filled : sheets.kept)], [[book.scenes, () => goTo("mariana.html?note=scenes")], [sheets.around, () => goTo("mariana.html")]]);
}

// ---- The start ----
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
if (again) { $("home").textContent = sheets.around; $("home").href = "mariana.html"; }
({ dive } = await import("./mariana-play.mjs?v=kid63"));
if (pending) {
  // Near the face of the sea already: what is left of the way is short.
  const { s } = dive, events = [];
  s.bag.packed = true;
  rise(s, events, true);
  s.d = s.sea + 11;
  for (const event of events) dive.tell(event);
  pending = false;
}
if (noteFirst) openNote({ at: asked.get("note") });

// What the checks read.
window.__frame = { talk, note, sheet, ways, again, openNote, get record() { return record; }, get covered() { return frame.covered(); }, get telling() { return telling; }, get landed() { return landed; }, get soon() { return soon?.id; } };
