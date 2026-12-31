// What the frame of a later sea does whatever the sea: the record and how a scene done again is kept, the curtain, the talks, the sheets, the notebook
// with its new pages, and the offer of a challenge. Palau and Ningaloo share it; each brings its rules, its words and how its own things are drawn.
import { enableTap, seaCurtain, seaSheet } from "./sea-cover.mjs?v=kid72";
import { guideView, guideCard, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid72";
import { key as makeKey } from "./sea-note.mjs?v=kid72";
import { seaPick } from "./sea-pick.mjs?v=kid72";
import { seaCall } from "./sea-call.mjs?v=kid72";
import { ownPresses } from "./sea-press.mjs?v=kid72";

const $ = id => document.getElementById(id);

// `rules`: store(), isStep(id), againRecord(id), normalize, sceneOf(id), finished(record), heard(record, id), finish(record, id, result) of the record,
// and state(record), the part of it with `step` and `part`. `talks`, `offers`, `words`: what is said. `taskOf(record)`: [line, why]. `talk`: its box.
// `book({ enableTap, onClose })`: the notebook. `news(before, now)`: what a scene has brought, as pages [title, nodes]. `here`: the sea's id. `home`: its page.
// `pageOf(id)`: the page a scene is played on. `line()`, `count()`: what the scene itself says of what is to be done. `waits()`: something of the page's own
// lies over the sea. `press()`: what the strip does before its card opens; true, and the card stays away.
export function seaShell({ rules: R, talks, offers, words, taskOf, talk, book, news, here, home, pageOf = () => home, audio, letGo, waits = () => false, line = () => null, count, press = () => false, skip }) {
  const hud = $("hud"), sheet = $("sheet"), query = new URLSearchParams(location.search);

  // `?again=<scene>` plays a scene on a record of its own. Only what is new in it is kept.
  const store = R.store(), again = R.isStep(query.get("again")) ? query.get("again") : null, start = again && R.againRecord(again);
  let record = start || store.read(), warned = false, filled = false;
  function save(next) {
    if (again) {
      record = R.normalize(next);
      if (store.writeReplaySightings(start, record)) filled = true;
    } else record = store.write(next);
    if (!store.kept && !warned) { warned = true; call.notice(store.stale ? words.stale : words.lost); }
  }

  const showSheet = seaSheet(sheet, { letGo, makeKey }), veil = seaCurtain({ get: $, letGo, place() {} }), back = backCloses();
  const strip = guideView({ host: $("sea-guide"), enableTap, onPress: openCard });
  for (const dialog of [$("talk"), sheet]) ownPresses(dialog);
  const closed = run => { back.closed(); run?.(); }, note = book({ enableTap, onClose: closed }), card = guideCard({ enableTap, onClose: closed });
  const noteKey = toolButton("guide-note-open", "note");
  $("sea-tools").append(noteKey);
  noteKey.onclick = () => openNote();
  enableTap(noteKey);
  enableTap($("later"));
  new ResizeObserver(([entry]) => { hud.style.setProperty("--guide-height", entry.contentRect.height + "px"); }).observe($("sea-guide"));
  const over = () => talk.open || note.open || card.open || sheet.open || veil.up || !!ways?.open, covered = () => over() || waits(), call = seaCall($("call"), over);
  const goTo = address => back.go(address), done = () => R.finished(record) && !again;
  const ways = again ? null : seaPick({ key: $("to-jeju"), here, letGo, go: goTo });

  const paragraph = text => { const p = document.createElement("p"); p.textContent = text; return p; };
  function task() {
    const { step, part } = R.state(record), [does, why] = taskOf(record);
    return { id: step + "-" + part, line: line() ?? does, why, count: count?.() };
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
    const now = task(), actions = [[words.go, null, true]], { step, part } = R.state(record);
    if (done()) actions.unshift([words.scenes, () => openNote("scenes")]);
    if (R.sceneOf(step)?.skip && part) actions.unshift([words.later, skip]);
    card.show({ line: now.line, count: now.count, why: now.why, icon: "spot" }, actions);
    back.opened(() => card.close());
  }

  // What a scene has brought is shown a page at a time.
  function newPages(pages, then) {
    const page = pages.shift();
    if (!page) return then();
    audio.cue("recovered");
    showSheet(...page, [[words.write, () => newPages(pages, then), ""]]);
  }
  function againOver() {
    showSheet(words.againOver, [paragraph(filled ? words.filled : words.againNote)], [
      [words.scenes, () => goTo(home + "?note=scenes")], [words.around, () => goTo(home)]]);
  }
  // A scene is over: `result` is kept at once. What comes back: the talk after it, and what is new, with its pictures being taken meanwhile.
  function settle(id, result) {
    const before = R.state(record);
    save(R.finish(record, id, result));
    const now = R.state(record), lines = talks[id].done, pages = result.skipped ? [] : news(before, now), aside = document.createElement("div");
    aside.hidden = true;
    for (const [, nodes] of pages) aside.append(...nodes);
    document.body.append(aside);
    return { lines: typeof lines === "function" ? lines(now) : lines, pages: pages.length ? pages : [] };
  }

  return {
    again, query, talk, strip, showSheet, paragraph, say: call.say, notice: call.notice, save, goTo, openNote, openCard, task, covered, settle, newPages, againOver, back,
    get record() { return record; }, get kept() { return store.kept; }, get curtainUp() { return veil.up; }, loadScene: veil.loadScene, showWait: veil.showWait, draw: veil.draw,
    // Whoever opens a page while the scene of now is on another is sent on, and does not come by here again with the back key.
    elsewhere(page) {
      const there = pageOf(R.state(record).step), off = there !== page;
      if (off) location.replace(there + location.search);
      return off;
    },
    // The first talk of a scene, heard once, and after it the offer if it is a challenge.
    meet({ id, skip: offered }, tell, begin) {
      const opening = talks[id].open;
      tell(typeof opening === "function" ? opening(R.state(record)) : opening, () => {
        save(R.heard(record, id));
        if (!offered) return begin();
        const [question, yes] = offers[id];
        showSheet(question, [], [[yes, begin, ""], [words.later, skip, "quiet-key"]]);
      });
    },
    // The whole end of a scene: the talk after it, then what is new in the notebook, then `next`. `after(run)`: when the talk may open.
    close(id, result, { tell, next, after = run => run() }) {
      const { lines, pages } = settle(id, result);
      if (result.skipped) return again ? goTo(home) : next();
      after(() => tell(lines, () => newPages(pages, again ? againOver : next)));
    },
    // The strip with what is to be done, `extra` in place of its line, and the arrow to `at` seen from `from`.
    guide(show, { extra, from, at, project, near = 3 } = {}) {
      hud.classList.toggle("talking", talk.open);
      strip.hidden = !show;
      $("later").hidden = !show || !R.sceneOf(R.state(record).step)?.skip || !R.state(record).part;
      if (!show) return;
      const now = task(), far = at ? Math.hypot(at.x - from.x, at.z - from.z) : 0;
      strip.render({ ...now, line: extra ?? now.line, icon: "spot" });
      if (far <= near) return strip.point(null);
      const a = project(from), b = project(at);
      strip.point(Math.atan2(b.x - a.x, a.y - b.y), far);
    },
    step: call.step,
  };
}
