// What the two pages of Palau share, its own and that of the lake: the record and how a scene done again is kept, the curtain with the sun's way
// over it, the talks, the sheets, the notebook with its new pages, and the offer of a challenge. Each page brings its sea and says what waits.
import { palauTalk } from "./palau-frame-talk.mjs?v=kid63";
import { enableTap, seaCurtain, seaSheet } from "./sea-cover.mjs?v=kid63";
import { guideView, guideCard, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid63";
import { palauNote, palauPortraits, cardOf, key as makeKey } from "./palau-note.mjs?v=kid63";
import { lakeCell, markPicture } from "./palau-frame-lake.mjs?v=kid63";
import { offers, places, talks, tasks, times, words } from "./palau-words.mjs?v=kid63";
import * as R from "./palau-rules.mjs?v=kid63";
import { seaPick } from "./sea-pick.mjs?v=kid63";

const $ = id => document.getElementById(id);
export const pageOf = id => R.sceneOf(id)?.page ? "palau-lake.html" : "palau.html";
const arc = { dawn: .03, sunrise: .1, morning: .27, noon: .5, afternoon: .8, night: 1 }; // how far the sun has come over the curtain
const drawings = { morning: "morning", count: "noon", afternoon: "afternoon" }; // the drawing of the lake that comes after a scene

// `pictures`: warm() and still() of the page's renderer. `waits()`: something of the page's own lies over the sea. `line()`, `count()`: what the scene
// itself says of what is to be done. `press()`: what the strip does before its card opens; true, and the card stays away.
export function palauShell({ pictures, audio, letGo, waits = () => false, line = () => null, count, press = () => false, skip }) {
  const hud = $("hud"), sheet = $("sheet"), call = $("call"), curtain = $("season"), query = new URLSearchParams(location.search);

  // `?again=<scene>` plays a scene on a record of its own. Only what is new in it is kept.
  const store = R.palauStore(), again = R.isPalauStep(query.get("again")) ? query.get("again") : null, start = again && R.againRecord(again);
  let record = start || store.read(), warned = false, filled = false, callLeft = 0;
  function save(next) {
    if (again) {
      record = R.normalize(next);
      if (store.writeReplaySightings(start, record)) filled = true;
    } else record = store.write(next);
    if (!store.kept && !warned) { warned = true; say("", store.stale ? words.stale : words.lost); }
  }

  const showSheet = seaSheet(sheet, { letGo, makeKey }), veil = seaCurtain({ get: $, letGo, place() {} }), talk = palauTalk($("talk")), back = backCloses();
  const strip = guideView({ host: $("sea-guide"), enableTap, onPress: openCard }), portrait = palauPortraits(pictures);
  const closed = run => { back.closed(); run?.(); }, note = palauNote({ enableTap, portrait, onClose: closed }), card = guideCard({ enableTap, onClose: closed });
  const noteKey = toolButton("guide-note-open", "note");
  $("sea-tools").append(noteKey);
  noteKey.onclick = () => openNote();
  enableTap(noteKey);
  enableTap($("later"));
  new ResizeObserver(([entry]) => { hud.style.setProperty("--guide-height", entry.contentRect.height + "px"); }).observe($("sea-guide"));
  const covered = () => talk.open || note.open || card.open || sheet.open || veil.up || waits() || !!ways?.open;
  const goTo = address => back.go(address), done = () => R.finished(record) && !again;
  const ways = again ? null : seaPick({ key: $("to-jeju"), here: "palau", letGo, go: goTo });

  function say(who, text, seconds = 6) {
    call.replaceChildren();
    if (who) { const name = document.createElement("b"); name.textContent = who; call.append(name); }
    call.append(text);
    call.hidden = false;
    callLeft = seconds;
  }
  const paragraph = text => { const p = document.createElement("p"); p.textContent = text; return p; };
  function task() {
    const { step, part } = record.day, [go, act, why] = tasks[step];
    return { id: step + "-" + part, line: line() ?? (part ? act : go), why, count: count?.() };
  }
  function openNote(at) {
    if (covered()) return;
    letGo();
    note.show({ record, task: task(), at, onScene: done() ? id => goTo(pageOf(id) + "?again=" + id) : null });
    back.opened(() => note.close());
  }
  function openCard() {
    if (covered() || press()) return;
    letGo();
    const now = task(), actions = [[words.go, null, true]];
    if (done()) actions.unshift([words.scenes, () => openNote("scenes")]);
    if (R.sceneOf(record.day.step)?.skip && record.day.part) actions.unshift([words.later, skip]);
    card.show({ line: now.line, count: now.count, why: now.why, icon: "spot" }, actions);
    back.opened(() => card.close());
  }

  // What a scene has brought is shown a page at a time: the lake as it is now, a challenge managed, then who was met.
  function newPages({ cells, won, met }, then) {
    const pages = [];
    if (cells.length || won.length) pages.push([cells.length ? words.drawn[cells[0]] : words.won, [
      ...cells.map(cell => Object.assign(lakeCell(cell), { className: "new-cell" })),
      ...won.flatMap(id => { const line = paragraph(words.marks[id]); line.className = "new-mark"; line.prepend(markPicture(id, true)); return [line]; })]]);
    // One at a time, so that each is looked at and all that is written of it can be read.
    for (const card of met) pages.push([words.metOne, [card]]);
    const turn = () => {
      const page = pages.shift();
      if (!page) return then();
      audio.cue("recovered");
      showSheet(...page, [[words.write, turn, ""]]);
    };
    turn();
  }
  function againOver() {
    showSheet(words.againOver, [paragraph(filled ? words.filled : words.againNote)], [
      [words.scenes, () => goTo("palau.html?note=scenes")], [words.around, () => goTo("palau.html")]]);
  }

  return {
    again, query, talk, strip, showSheet, paragraph, say, save, goTo, openNote, task, covered,
    get record() { return record; }, get curtainUp() { return veil.up; }, loadScene: veil.loadScene, showWait: veil.showWait,
    // Whoever opens a page while the scene of now is on the other is sent on, and does not come by here again with the back key.
    elsewhere(page) {
      const there = pageOf(record.day.step), off = there !== page;
      if (off) location.replace(there + location.search);
      return off;
    },
    // The time and the place of a scene over the whole picture. `ready` makes its land meanwhile.
    async curtain({ time, when = time, place }, at, ready) {
      const a = Math.PI * (1 - arc[time]);
      curtain.dataset.time = time;
      $("day-arc").lastElementChild.setAttribute("transform", `translate(${120 + 100 * Math.cos(a)} ${100 - 88 * Math.sin(a)})`);
      await veil.draw(times[when], places[place], at, ready);
    },
    // The first talk of a scene, heard once, and after it the offer if it is a challenge.
    meet({ id, skip: offered }, tell, begin) {
      tell(talks[id].open, () => {
        save(R.heard(record, id));
        if (!offered) return begin();
        const [question, yes] = offers[id];
        showSheet(question, [], [[yes, begin, ""], [words.later, skip, "quiet-key"]]);
      });
    },
    // A scene is over. `result` is kept at once; the talk after it follows, then what is new in the notebook, then `next`.
    // `after(run)`: when the talk may open.
    close(id, result, { tell, next, after = run => run() }) {
      const { day } = record;
      save(R.finish(record, id, result));
      if (result.skipped) return again ? goTo("palau.html") : next();
      const now = record.day, lines = talks[id].done, brought = {
        cells: [drawings[id]].filter(cell => cell && !day.cells?.[cell]), won: R.challenges.filter(who => now[who] === "found" && day[who] !== "found"),
        met: Object.keys(now.met ?? {}).filter(who => !day.met?.[who]).map(who => cardOf(portrait, who)) };
      // The pictures of the new cards are taken while they talk.
      const aside = document.createElement("div");
      aside.hidden = true;
      aside.append(...brought.met);
      document.body.append(aside);
      after(() => tell(typeof lines === "function" ? lines(now) : lines, () => newPages(brought, again ? againOver : next)));
    },
    // The strip with what is to be done, `extra` in place of its line, and the arrow to `at` seen from `from`.
    guide(show, { extra, from, at, project, near = 3 } = {}) {
      hud.classList.toggle("talking", talk.open);
      strip.hidden = !show;
      $("later").hidden = !show || !R.sceneOf(record.day.step)?.skip || !record.day.part;
      if (!show) return;
      const now = task(), far = at ? Math.hypot(at.x - from.x, at.z - from.z) : 0;
      strip.render({ ...now, line: extra ?? now.line, icon: "spot" });
      if (far <= near) return strip.point(null);
      const a = project(from), b = project(at);
      strip.point(Math.atan2(b.x - a.x, a.y - b.y), far);
    },
    step(dt) { if (callLeft > 0 && (callLeft -= dt) <= 0) call.hidden = true; },
  };
}
