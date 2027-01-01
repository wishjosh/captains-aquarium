// Chapters 3 and 4 on this sea: their helpers, loaded when needed, and their buttons on the deck.
import { SEASON } from "./reef-season.mjs?v=kid77";
import { farAddress } from "./far-gate.mjs?v=kid77";
import { urchinOpen, urchinStore } from "./urchin-rules.mjs?v=kid77";
import { kelpGarden } from "./urchin-view.mjs?v=kid77";
import { forestOpen, forestStore, grownCount } from "./forest-rules.mjs?v=kid77";
import { kelpForest } from "./forest-view.mjs?v=kid77";
import { forestNotePage } from "./forest-note.mjs?v=kid77";
import { farNotePage } from "./far-notebook.mjs?v=kid77";
import { createRestore } from "./reef-restore.mjs?v=kid77";
import { nearJobs } from "./reef-restore-jobs.mjs?v=kid77";
import { restoreStore } from "./reef-restore-state.mjs?v=kid77";
import { collectedAll, createCompare } from "./reef-compare.mjs?v=kid77";
import { createToday } from "./reef-today-view.mjs?v=kid77";
import { sea, chapters, hand, task } from "./reef-state.mjs?v=kid77";
import { restorePlan, recordStorage, sessionOnly, chapterMode, chapter, startMemo, restoreTrial } from "./reef-record.mjs?v=kid77";
import { talk, enableTap, $, audio, stick } from "./reef-page.mjs?v=kid77";
import { clearInput, placeStick } from "./reef-screen.mjs?v=kid77";
import { flashPhoto } from "./reef-collect.mjs?v=kid77";
import { hearGuide, refreshGuide } from "./reef-task.mjs?v=kid77";
import { resultActions } from "./reef-trip.mjs?v=kid77";

export function readyRestoration() {
  if (!sea.world || !restorePlan || !chapters.compare?.ended) return;
  chapters.restore ??= createRestore({ mode: restorePlan, storage: recordStorage, talk, enableTap, hud: $("hud"),
    audio, world: sea.world, showNote: chapters.compare.showNote, flash: flashPhoto, camera: chapters.compare, stop: clearInput, jobs: nearJobs() });
  showGarden();
  if (sea.stage === "result") resultActions();
  if (chapters.restore.waitsOnDeck) {
    clearInput();
    chapters.restore.board();
  }
}
// Kelp stands where the captain gathered urchins with the haenyeo.
function showGarden() {
  const { total } = urchinStore(recordStorage).read();
  if (total) {
    chapters.garden ??= kelpGarden(sea.world);
    chapters.garden.set(total);
  }
  // The forest he looks after stands in his own sea only, never in a chapter done again.
  if (sessionOnly) return;
  const kept = forestStore(recordStorage).read();
  if (!chapters.forest && !grownCount(kept)) return;
  chapters.forest ??= kelpForest(sea.world);
  chapters.forest.set(kept);
}
export function loadChapter() {
  if (SEASON.id !== "summer" || !chapterMode || chapters.compare || (!chapter && !collectedAll(sea.record))) return;
  chapters.compare = createCompare($("hud"), talk, enableTap, chapter, startMemo, {
    rockMemoSeen: () => sea.record.rockMemoSeen === true,
    fixture: restoreTrial, onKelpReady: hearGuide, restoreNote: () => {
      const page = chapters.restore?.note();
      return page && { ...page, far: farNotePage(recordStorage, restoreTrial), forest: sessionOnly ? null : forestNotePage(recordStorage) };
    },
  });
  // The button can come up under a finger that is steering. Only the stick's drawing moves aside,
  // and once more when the button has grown to its full size.
  const aside = () => { if (hand.stickTouch && !stick.hidden) placeStick(); };
  new ResizeObserver(aside).observe($("photo-button"));
  $("photo-button").addEventListener("animationend", aside);
  const addButton = (id, anchor) => {
    const button = document.createElement("button");
    button.id = id;
    button.className = "key sky compact chapter-note-button";
    button.type = "button";
    button.textContent = chapter ? "노트" : "달라진 바다";
    button.hidden = true;
    button.onclick = chapters.compare.showNote;
    enableTap(button);
    $(anchor).after(button);
  };
  addButton("open-chapter-note", "open-book");
  const voyage = document.createElement("a");
  voyage.id = "far-voyage";
  voyage.className = "key sky compact chapter-note-button";
  voyage.textContent = "더 먼 바다로 가기";
  voyage.hidden = true;
  enableTap(voyage);
  ($("intro-actions").querySelector(".guide-deck") ?? $("tank-link")).before(voyage);
  const after = voyage.cloneNode(true);
  after.id = "result-voyage";
  enableTap(after);
  $("open-book").before(after);
  // The haenyeo's call: a short game beside the story, open from the planting onward.
  const gather = document.createElement("a");
  gather.id = "urchin-call";
  gather.className = "key sky compact chapter-note-button";
  gather.href = restoreTrial ? "urchin.html?try=1" : "urchin.html";
  gather.hidden = true;
  gather.append("성게 거두기", document.createElement("i"));
  gather.lastChild.textContent = "새로";
  enableTap(gather);
  // The two calls share one row of the deck.
  const calls = document.createElement("div");
  calls.className = "deck-calls";
  voyage.before(calls);
  calls.append(gather);
  // The forest of the white rock, to look after for as long as he likes once chapter four is over.
  const tend = document.createElement("a");
  tend.id = "forest-call";
  tend.className = "key sky compact chapter-note-button";
  tend.href = "forest.html";
  tend.hidden = true;
  tend.append("감태숲", document.createElement("i"));
  tend.lastChild.textContent = "새로";
  enableTap(tend);
  calls.append(tend);
  for (const call of [gather, tend, voyage]) call.classList.add("deck-call");
  // Today's sea: grandpa's small requests once the story's work is done. Never in a chapter done again.
  if (!sessionOnly) chapters.today = createToday();
  syncChapterButtons();
}
export function syncChapterButtons() {
  if (!chapters.compare) return;
  $("open-chapter-note").hidden = !chapters.compare.reported;
  const voyage = restorePlan && farAddress(recordStorage, restoreTrial);
  for (const link of [$("far-voyage"), $("result-voyage")]) {
    link.hidden = !voyage;
    if (voyage) link.href = voyage;
  }
  task.farDone = !!voyage && voyage.includes("revisit");
  const gather = $("urchin-call");
  gather.hidden = !restorePlan || !chapters.compare.ended || !urchinOpen(chapters.restore?.progress ?? restoreStore(recordStorage, restorePlan).read());
  gather.lastChild.hidden = urchinStore(recordStorage).read().rounds > 0;
  const tend = $("forest-call");
  tend.hidden = sessionOnly || !restorePlan || !chapters.compare.ended || !forestOpen(chapters.restore?.progress ?? restoreStore(recordStorage, restorePlan).read());
  if (!tend.hidden) tend.lastChild.hidden = forestStore(recordStorage).read().visits > 0;
  chapters.today?.sync();
  refreshGuide(true);
  if (sea.stage === "result") resultActions();
}
