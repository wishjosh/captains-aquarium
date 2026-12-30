// What the game's own pages need for the Jeju map: the way in from the boat, the grown-up's door in
// the settings, and, when a step was opened from the map, the way back and the end of the visit.
// It reads the stores and the screen, and writes nothing but the tab's own note of the visit.
import { visitedSeason } from "./reef-season.mjs?v=kid64";
import { visitKey, visitNow, visitOver, visitWords as words, farEnds, plainJourney, readRecords,
  mapOnDeck, mapPage } from "./jeju-rules.mjs?v=kid64";

const page = location.pathname.slice(location.pathname.lastIndexOf("/") + 1) || "index.html";
const query = new URLSearchParams(location.search);
// The check room's own frame is a whole game; the tank laid over a dive is not.
const framed = window.parent !== window && window.captainPractice?.frame !== window;
export const visit = framed ? null : visitNow();
const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const mapIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" fill="var(--paper)" stroke="var(--text)" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20" stroke="var(--text)" stroke-width="1.4"/><path d="M5.5 12.5c1.2-1.6 2.6-1.4 3.6-.2s2.6 1 3.4-.4" fill="none" stroke="var(--coral-text)" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.5 2"/></svg>';
// The island as the chart draws it: a long oval with its mountain.
const islandIcon = '<svg viewBox="0 0 48 34" aria-hidden="true"><ellipse cx="24" cy="19" rx="21" ry="10.5" fill="var(--mint)" stroke="var(--text)" stroke-width="2"/><path d="M14 20l8-10 4 4 3-3 7 9z" fill="var(--mint-text)" fill-opacity=".45" stroke="var(--text)" stroke-width="1.6" stroke-linejoin="round"/><path d="M20 12.5l2-2.5 2.6 2.6" fill="none" stroke="var(--paper)" stroke-width="1.6" stroke-linecap="round"/><circle cx="33" cy="25" r="2.6" fill="var(--coral)" stroke="var(--text)" stroke-width="1.2"/></svg>';
function styles() {
  if (document.querySelector('link[href^="jeju-visit.css"]')) return;
  document.head.append(make("link", { rel: "stylesheet", href: "jeju-visit.css?v=kid64" }));
}
// Chrome can leave out the click after a drag elsewhere; a still tap counts once, as in the game.
function tap(el, run) {
  let start, at = 0;
  const once = event => {
    if (event.timeStamp - at < 400) return;
    at = event.timeStamp;
    run(event);
  };
  el.addEventListener("touchstart", e => { start = e.changedTouches[0]; }, { passive: true });
  el.addEventListener("touchend", e => {
    const end = e.changedTouches[0];
    if (!e.cancelable || start?.identifier !== end.identifier ||
        Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10) return;
    e.preventDefault();
    once(e);
  }, { passive: false });
  el.addEventListener("click", once);
}
const local = key => { try { return localStorage.getItem(key); } catch { return null; } };
const session = key => { try { return sessionStorage.getItem(key); } catch { return null; } };

// ---- On the boat of the captain's own game ----
function boatDoor() {
  const intro = $("intro"), settings = $("settings"), menu = $("settings-menu");
  if (!intro || !settings || !menu) return;
  styles();
  const open = make("button", { type: "button", id: "jeju-open", className: "key round compact", hidden: true, innerHTML: islandIcon + "<b>제주도</b>" });
  open.setAttribute("aria-label", "제주도 지도 펴기");
  tap(open, () => { location.href = mapPage; });
  intro.append(open);
  // Not before the first dive: until then there is nowhere to go back to.
  const sync = () => { open.hidden = !mapOnDeck(readRecords(local)); };
  sync();
  new MutationObserver(sync).observe(intro, { attributes: true, attributeFilter: ["hidden"] });
  addEventListener("pageshow", sync);
  // The tank of young kelp covers the boat, so the map hangs there too.
  document.addEventListener("nursery-open", event => {
    const out = make("button", { type: "button", id: "jeju-nursery", className: "key sky compact", innerHTML: islandIcon + "<b>제주도</b>" });
    out.setAttribute("aria-label", "제주도 지도 펴기");
    tap(out, () => { location.href = mapPage; });
    event.target.append(out);
  });

  // The grown-up's door: small, last in the settings, and it asks once more before it opens.
  const door = make("button", { type: "button", id: "jeju-check", className: "key sky compact", textContent: "점검실 열기" });
  const ask = make("div", { id: "jeju-check-ask", hidden: true },
    make("p", { textContent: "어른이 게임을 살펴볼 때 써요. 아이의 기록은 바뀌지 않아요." }),
    make("div", { className: "reset-actions" },
      make("button", { type: "button", id: "jeju-check-no", className: "key quiet-key compact", textContent: "그만두기" }),
      make("button", { type: "button", id: "jeju-check-yes", className: "key compact", textContent: "점검실 열기" })));
  if (!window.captainPractice) settings.append(door, ask);
  const show = asking => {
    ask.hidden = !asking;
    door.hidden = menu.hidden = asking;
  };
  door.onclick = () => show(true);
  ask.querySelector("#jeju-check-no").onclick = () => settings.close();
  ask.querySelector("#jeju-check-yes").onclick = () => { location.href = "check.html"; };
  settings.addEventListener("close", () => { ask.hidden = true; door.hidden = false; });
  // The reset asks in the same place: step aside while it does.
  new MutationObserver(() => { if (ask.hidden) door.hidden = menu.hidden; })
    .observe(menu, { attributes: true, attributeFilter: ["hidden"] });
}

// ---- In a step opened from the map ----
let ended = false, card;
function leave() {
  location.replace(visit.map);
}
// The step is over: one card, one way on. The game underneath is left as it stands.
function finish() {
  if (ended) return true;
  ended = true;
  card = make("dialog", { id: "jeju-done" },
    make("i", { innerHTML: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="var(--mint)" stroke="var(--text)" stroke-width="4"/><path d="M19 33l9 9 17-19" fill="none" stroke="var(--text)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
    make("h2", { id: "jeju-done-title", textContent: words.done }),
    make("p", { textContent: visit.name }),
    make("button", { type: "button", id: "jeju-done-map", className: "key quiet-key", innerHTML: mapIcon + "<b>" + words.toMap + "</b>" }));
  card.setAttribute("aria-labelledby", "jeju-done-title");
  card.addEventListener("cancel", event => event.preventDefault());
  tap(card.lastChild, leave);
  document.body.append(card);
  card.showModal();
  card.lastChild.focus({ preventScroll: true });
  return true;
}
// Chapter 5 asks before it moves on, so the next step never begins.
export const visitEnds = current => !!visit && farEnds(visit.id, current) && finish();

function relabel() {
  for (const link of document.querySelectorAll("[data-boat], #far-return, #far-paused a")) {
    if (link.textContent !== words.toMap) link.textContent = words.toMap;
  }
}
function inVisit() {
  styles();
  const root = document.documentElement;
  root.classList.add("jeju-visit");
  root.dataset.jejuPage = page.replace(".html", "");
  const back = make("button", { type: "button", id: "jeju-back", className: "key quiet-key compact", innerHTML: mapIcon + "<b>" + words.map + "</b>" });
  back.setAttribute("aria-label", words.toMap);
  tap(back, leave);
  const chip = make("div", { id: "jeju-visit", className: visit.check ? "check" : "again" }, back,
    make("span", { textContent: visit.check ? words.check : words.again }));
  document.body.append(chip);
  relabel();
  // A page's own dialog lets nothing outside it be pressed: the way back moves into whichever is on top.
  const reachable = () => {
    const box = back.getBoundingClientRect();
    // Where the page has its own way back the button is put away, and there is nothing to reach.
    // Inside a dialog that has since closed it only looks put away.
    if (!box.width) return chip.parentElement === document.body;
    return back.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  };
  setInterval(() => {
    relabel();
    if (ended || reachable()) return;
    for (const host of [document.body, ...document.querySelectorAll("dialog[open]")]) {
      if (host === card) continue;
      host.append(chip);
      if (reachable()) return;
    }
  }, 200);
  // The pause sheet of the near sea gets the same way out as the other pages have.
  const rest = $("rest");
  if (rest) {
    const out = make("button", { type: "button", id: "jeju-rest-map", className: "key quiet-key compact", textContent: words.toMap });
    tap(out, leave);
    ($("choose-mode") ?? rest.lastElementChild).before(out);
  }
  if (page !== "reef.html" || visit.real) return;
  // Nothing of a visit is kept, so the buoy does not say that the notebook was written.
  const transfer = $("transfer-text"), kept = " 노트에 적었어요.";
  if (transfer) new MutationObserver(() => {
    if (transfer.textContent.endsWith(kept)) transfer.textContent = transfer.textContent.slice(0, -kept.length);
  }).observe(transfer, { childList: true, characterData: true, subtree: true });
  // The near sea is watched from outside: the step is over once its own record says so and the
  // talk or the notebook that closes it has been put away.
  const shown = id => !!$(id) && !$(id).hidden;
  const calm = () => !$("talk")?.open && !$("compare-dialog")?.open &&
    (visit.id !== "c2-beyond" || shown("result") || shown("intro"));
  const watch = setInterval(() => {
    if (ended) return clearInterval(watch);
    if (visitOver(visit, session) && calm()) finish();
  }, 200);
}

if (visit) inVisit();
else if (!framed) {
  // A visit that was left by another road is over.
  if (page !== "tank.html" && session(visitKey) !== null) try { sessionStorage.removeItem(visitKey); } catch { /* It only names a step. */ }
  if (page === "reef.html" && plainJourney(query) && !visitedSeason.trial) boatDoor();
}
