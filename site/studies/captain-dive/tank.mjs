import { readRestoreNote } from "./reef-restore.mjs?v=kid47";
import { connectFarTank, farNotePage } from "./far-notebook.mjs?v=kid47";
import { forestNotePage } from "./forest-note.mjs?v=kid47";
import { restoreKey, restoreMode, restoreStore } from "./reef-restore-state.mjs?v=kid47";
import { fieldMemos } from "./reef-field-memos.mjs?v=kid47";
import { chapterRecord, places, notebookDialog, storedProgress } from "./reef-compare.mjs?v=kid47";
import { initialRecord } from "./reef-motion.mjs?v=kid47";
import { tankCollection, openingTank, tanks, tankCount, tankSummary } from "./tank-rules.mjs?v=kid47";
import { countText, reefSpecies, speciesIdFrom, STINGRAY_ID } from "./reef-species.mjs?v=kid47";
import { berthFor, guideStore } from "./reef-guide.mjs?v=kid47";
import { BUOYS } from "./reef-buoys.mjs?v=kid47";
import { saveBerth } from "./reef-settings.mjs?v=kid47";
import { forestCount, forestSpecies, seaOpen, GOAL, story } from "./reef-story.mjs?v=kid47";

const $ = (id) => document.getElementById(id);
const key = "captain-dive-jeju-journey-v1";
const lifetime = new AbortController();
const query = new URLSearchParams(location.search);
const habitsTrial = query.get("habitsTrial") === "1";
const diveQuery = new URLSearchParams(query);
diveQuery.delete("new");
// Laid over a dive, the page shows the tanks and one card; the dive itself goes on underneath.
const embedded = query.get("embed") === "1" && window.parent !== window;
if (embedded) document.documentElement.classList.add("embedded");
diveQuery.delete("embed");
diveQuery.delete("card");
const restorePlan = restoreMode(diveQuery);
const restoreTrial = !!restorePlan?.trial;
const recordStorage = () => habitsTrial || restoreTrial ? sessionStorage : localStorage;
const recordKey = restoreTrial ? restoreKey + "-journey-" + (restorePlan.part || "start") : key;
function diveAddress(target) {
  if (restoreTrial) return "reef.html?" + diveQuery;
  const params = new URLSearchParams();
  if (habitsTrial) params.set("habitsTrial", "1");
  if (target != null) params.set("target", target);
  return params.size ? "reef.html?" + params : "reef.html";
}
if (habitsTrial || restoreTrial) document.querySelector(".dive").href = diveAddress();
function readRecord() {
  try {
    const raw = recordStorage().getItem(recordKey);
    return initialRecord(raw ? JSON.parse(raw) : restoreTrial ? chapterRecord(reefSpecies.length) : null);
  } catch {
    $("storage-status").hidden = false;
    return initialRecord(null);
  }
}
const book = readRecord();
const arrivals = new URLSearchParams(location.search).get("new");
const chapter = restoreTrial ? {
  asked: true, reported: true, ending: 4,
  seen: Object.fromEntries([...places, ...fieldMemos].map(({ id }) => [id, true])),
} : habitsTrial ? undefined : storedProgress(() => localStorage).read();
const cards = tankCollection(book, arrivals, chapter);
const locked = group => group.ids.some(id => !forestSpecies.includes(id)) && !seaOpen(book);
const arrival = openingTank(cards, arrivals);
let current = arrival && !locked(arrival) ? arrival : null;
const portraits = new Map(),
  badges = new Map(),
  buttons = [];
let tank,
  selected = null,
  graphicsFailed = false;
function element(tag, style, text) {
  const el = document.createElement(tag);
  if (style) el.className = style;
  if (text) el.textContent = text;
  return el;
}
// After a canvas drag a phone may deliver the next tap without a click.
// Recognize an in-place touch release and keep native keyboard activation.
// The action may swap what lies under the finger, and the click that follows
// the same touch would then land on the newly shown control.
function swallowClick() {
  const stop = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, true), 450);
}
function onActivate(el, action) {
  let start = null,
    usedTouch = false;
  el.addEventListener("pointerdown", (e) => {
    usedTouch = false;
    start =
      e.pointerType === "touch"
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : null;
  });
  el.addEventListener("pointercancel", () => {
    start = null;
  });
  el.addEventListener("pointerup", (e) => {
    if (start?.id !== e.pointerId) return;
    const tapped =
      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10 &&
      el.contains(document.elementFromPoint(e.clientX, e.clientY));
    start = null;
    if (tapped) {
      usedTouch = true;
      swallowClick();
      action();
    }
  });
  el.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!usedTouch || e.detail === 0) action();
    usedTouch = false;
  });
}
// The pressed look starts with the touch. The action still waits for release.
let pressed = null;
function release() {
  pressed?.el.classList.remove("pressed");
  pressed = null;
}
window.addEventListener("pointerdown", (e) => {
  release();
  const el = e.target.closest?.("button:not(:disabled), a");
  if (!el || e.button) return;
  el.classList.add("pressed");
  pressed = { el, x: e.clientX, y: e.clientY };
}, true);
window.addEventListener("pointermove", (e) => {
  if (pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) >= 10) release();
}, true);
for (const type of ["pointerup", "pointercancel", "blur", "pagehide"]) window.addEventListener(type, release, true);
// A card grows out of the thing that was touched and shrinks back into it.
// The page changes at once underneath, so nothing has to wait for the motion.
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Without animation support the card simply appears, as before.
const animated = "animate" in $("detail");
const OPEN = { duration: 220, easing: "cubic-bezier(.2,.9,.3,1)" };
const CLOSE = { duration: 180, easing: "cubic-bezier(.4,0,.7,.4)", fill: "forwards" };
let origin = null, leaving = null;
const marks = new Map();
function box(el) {
  const r = el?.isConnected && el.getBoundingClientRect();
  return r && r.width ? r : null;
}
function towards(spot, card) {
  if (calm() || !spot) return { opacity: 0 };
  const x = spot.x + spot.width / 2 - card.x - card.width / 2;
  const y = spot.y + spot.height / 2 - card.y - card.height / 2;
  return { opacity: 0, transform: `translate(${x}px,${y}px) scale(${Math.min(1, spot.width / card.width)})` };
}
function openFrom(spot) {
  if (!animated) return;
  const detail = $("detail");
  detail.animate([towards(spot, detail.getBoundingClientRect()), { opacity: 1, offset: .45 }, { opacity: 1, transform: "none" }], OPEN);
}
function settle() {
  if (!animated) return;
  leaving?.remove();
  leaving = null;
  for (const motion of $("detail").getAnimations()) motion.cancel();
}
// A still copy leaves while the real list is already back and can be touched.
function ghostOf(detail) {
  if (!animated) return settle;
  const { opacity, transform, fontSize, lineHeight, padding } = getComputedStyle(detail);
  const scrolled = detail.scrollTop;
  settle();
  const card = detail.getBoundingClientRect();
  const ghost = detail.cloneNode(true);
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "leaving";
  ghost.style.cssText = `left:${card.x}px;top:${card.y}px;width:${card.width}px;height:${card.height}px;` +
    `font-size:${fontSize};line-height:${lineHeight};padding:${padding}`;
  return (spot) => {
    document.body.append(ghost);
    ghost.scrollTop = scrolled;
    leaving = ghost;
    ghost.animate([{ opacity, transform }, { opacity, offset: .6 }, towards(spot, card)], CLOSE).onfinish = () => {
      ghost.remove();
      if (leaving === ghost) leaving = null;
    };
  };
}
function hunt(id) {
  if (embedded) {
    parent.postMessage({ type: "captain-hunt", id }, location.origin);
    return;
  }
  const record = readRecord();
  record.target = id;
  try {
    recordStorage().setItem(key, JSON.stringify(record));
    const task = guideStore(recordStorage);
    task.save({ ...task.read(), pick: id });
    // The boat waits at the buoy nearest to where this one lives.
    if (!habitsTrial && !restoreTrial && seaOpen(record)) saveBerth(berthFor(id, BUOYS));
    location.assign(diveAddress());
  } catch {
    location.assign(diveAddress(id));
  }
}
// The card keeps the real animal and the game's own rules on separate sides.
function showSide(side, moving = false) {
  if (moving && animated && $("facts").dataset.side !== side) {
    const shift = calm() ? "none" : `translateX(${side === "game" ? 14 : -14}px)`;
    $("facts").querySelector("." + side).animate([{ opacity: 0, transform: shift }, { opacity: 1, transform: "none" }],
      { duration: 160, easing: "ease-out" });
  }
  $("facts").dataset.side = side;
  $("side-real").setAttribute("aria-pressed", String(side === "real"));
  $("side-game").setAttribute("aria-pressed", String(side === "game"));
}
onActivate($("side-real"), () => showSide("real", true));
onActivate($("side-game"), () => showSide("game", true));
function select(id, slot = 0, from = null) {
  const opening = $("detail").hidden;
  const spot = box(from ?? marks.get(id));
  settle();
  const card = cards[id];
  const group = tanks.find(t => t.ids.includes(id));
  const closed = locked(group);
  if (group !== current) {
    current = closed ? null : group;
    showTank();
  }
  selected = id;
  origin = from;
  $("detail").dataset.stingray = String(id === STINGRAY_ID && !!card.count);
  if (current) tank?.focus(card.count ? id : null, slot);
  $("places").hidden = true;
  $("entries").hidden = true;
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  $("detail-name").textContent = card.count ? card.name : "그림이 비어 있어요";
  // Grandpa's words stay in an empty slot until the captain brings the picture.
  $("memo-by").hidden = $("description").hidden = !!card.count;
  $("description").textContent = card.count ? "" : card.memo;
  $("method").hidden = !!card.count || !closed;
  $("method").textContent = story.progress(forestCount(book)) + " · 모두 만나면 갈 수 있어요.";
  $("facts").hidden = !card.count;
  showSide("real");
  if (card.count) {
    $("fish-size").textContent = card.size;
    $("lives-in").textContent = card.livesIn;
    $("trait").textContent = card.trait;
    $("why-text").textContent = card.why;
    $("record").textContent = countText(card);
    $("habitat").textContent = card.habitat;
    $("how").textContent = card.method + (card.tip ? "\n" + card.tip : "");
  }
  // A collected animal can be met again, so its card leads back to the sea as well.
  $("find").hidden = closed;
  $("view-tip").hidden = !card.count || !tank || graphicsFailed;
  $("close").focus({ preventScroll: true });
  if (opening) openFrom(spot);
}
function closeCard(switching = false) {
  if (selected === null) return;
  const id = selected;
  selected = null;
  const leave = switching ? settle : ghostOf($("detail"));
  if (current && !switching) tank?.focus(null);
  updateGlass();
  // Small screens hide the tank bar while the facts are open.
  $("view-tip").hidden = $("detail").hidden = $("facts").hidden = true;
  $("entries").hidden = false;
  leave(box(origin) ?? box(marks.get(id)) ?? box(buttons[id]));
  if (!switching) buttons[id].focus({ preventScroll: true });
}
onActivate($("close"), () => closeCard());
onActivate($("find"), () => hunt(selected));
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (selected !== null) closeCard();
  else if (current) overview();
});
const found = cards.filter((c) => c.count > 0).length;
$("total").textContent = found + "/" + cards.length + "종";
for (const card of cards) {
  const slot = element("div", "slot");
  const button = element("button");
  button.type = "button";
  onActivate(button, () => select(card.id, 0, button));
  buttons.push(button);
  const portrait = element("span", "portrait");
  button.append(portrait);
  if (card.count) {
    portraits.set(card.id, portrait);
    button.append(
      element("b", "", card.name),
      element("span", "count", countText(card)),
    );
    if (card.fresh) {
      button.classList.add("fresh");
      button.setAttribute("aria-label", card.name + ", " + countText(card) + ", 새로 왔어요");
      const badge = element("span", "arrival", "새로 왔어요");
      badge.hidden = true;
      $("arrivals").append(badge);
      badges.set(card.id, badge);
    }
  } else {
    portrait.append(element("span", "silhouette", "?"));
    button.append(element("b", "", "수집 전"));
    button.setAttribute("aria-label", "아직 수집하지 못했어요. " +
      (forestSpecies.includes(card.id) || seaOpen(book) ? card.habitat : "숲 너머"));
  }
  // The hint and "찾으러 가기" live on the card a slot opens.
  slot.append(button);
  $("entries").append(slot);
}
const entries = $("entries");
if (typeof ResizeObserver === "function") {
  const showScrollDirection = () => {
    const { scrollTop, clientHeight, scrollHeight } = entries;
    entries.dataset.more = scrollTop + clientHeight + 2 < scrollHeight
      ? "down" : scrollTop > 2 ? "up" : "";
  };
  entries.addEventListener("scroll", showScrollDirection, { passive: true });
  const scrollSize = new ResizeObserver(showScrollDirection);
  scrollSize.observe(entries);
  lifetime.signal.addEventListener("abort", () => scrollSize.disconnect());
}
const previews = new Map(), miniatures = new Map();
const choices = tanks.map(group => {
  const { count, total, complete } = tankSummary(group, cards);
  const button = element("button", complete ? "complete" : "");
  button.type = "button";
  button.dataset.scene = group.scene;
  const view = element("span", "preview");
  view.setAttribute("aria-hidden", "true");
  const title = element("span", "caption");
  title.append(element("b", "", group.name), element("span", "tally", count + "/" + total + "종"));
  button.append(view, title);
  let label = group.name + ", " + total + "종 중 " + count + "종 수집";
  const image = element("img", "land");
  image.alt = "";
  previews.set(group.scene, image);
  view.append(image, element("span", "light"));
  for (const { id, x, y } of group.places) {
    const card = cards[id];
    const dot = card.count ? element("span", "mini-fish") : element("span", "missing", "?");
    if (card.count) {
      if (x < .5) dot.className += " facing-right";
      miniatures.set(id, dot);
      label += ", " + card.name;
    }
    dot.setAttribute("style", `left:${x * 100}%;top:${y * 100}%`);
    view.append(dot);
  }
  if (locked(group)) {
    button.disabled = true;
    const left = GOAL - forestCount(book);
    const hint = left > 0 ? "앞바다 " + left + "종 더 수집" : "배에 오르면 열려요";
    const message = element("span", "condition", hint);
    view.append(element("span", "lock"), message);
    label += ", 잠김. " + hint;
  } else {
    if (complete) label += ", 모두 수집";
    onActivate(button, () => {
      closeCard(true);
      current = group;
      showTank();
      $("overview").focus({ preventScroll: true });
    });
  }
  button.setAttribute("aria-label", label);
  $("choices").append(button);
  return button;
});
function overview() {
  const last = current;
  closeCard(true);
  current = null;
  showTank();
  choices[tanks.indexOf(last)]?.focus({ preventScroll: true });
}
onActivate($("overview"), overview);
function updateGlass() {
  $("places").hidden = !current || !tank || graphicsFailed || selected !== null;
  if (tank && !graphicsFailed) $("tank-status").hidden = true;
}
function showTank() {
  $("choices").hidden = !!current;
  $("tank-bar").hidden = $("glass").hidden = !current;
  if (!current) {
    tank?.choose(null);
    return;
  }
  $("tank-name").textContent = current.name;
  const count = tankCount(current, cards);
  $("collected").textContent = count + "/" + current.ids.length + "종";
  $("glass").dataset.scene = current.scene;
  $("glass").setAttribute("aria-label", current.name + " 수조");
  const compact = count > 1;
  marks.clear();
  const markers = current.places.map(({ id, x, y }) => {
    const card = cards[id];
    const mark = element("button", card.count ? "fish-name" : "vacancy", card.count ? card.name : "?");
    mark.type = "button";
    if (compact && card.fresh) mark.classList.add("fresh");
    mark.setAttribute("aria-label", (card.count ? card.name : "아직 수집 전") + " · " + card.habitat +
      (card.fresh ? " · 새로 왔어요" : ""));
    mark.setAttribute("style", `left:${x * 100}%;top:${y * 100}%`);
    onActivate(mark, () => select(id));
    marks.set(id, mark);
    return mark;
  });
  $("places").replaceChildren(...markers);
  tank?.choose(current, compact);
  updateGlass();
}
showTank();
function unavailable() {
  $("places").hidden = true;
  graphicsFailed = true;
  $("tank-status").hidden = false;
  $("tank-status").textContent =
    "3D 수조를 열 수 없어요. 아래 노트에서 기록을 볼 수 있어요.";
  $("view-tip").hidden = true;
  for (const b of badges.values()) b.hidden = true;
  for (const [id, spot] of miniatures) {
    spot.className = "fish-label";
    spot.textContent = cards[id].name;
  }
  // Over a dive there is nothing to fall back to: the sea takes its graphics back.
  if (embedded) parent.postMessage({ type: "captain-tank-lost" }, location.origin);
}
async function openTank() {
  try {
    const { createTank } = await import("./tank-scene.mjs?v=kid47");
    if (lifetime.signal.aborted) return;
    tank = await createTank($("tank"), cards, badges, {
      signal: lifetime.signal,
      onSelect: select,
      onLoss: unavailable,
      previews,
      onPortrait(id, src) {
        const img = new Image();
        img.alt = "";
        img.src = src;
        portraits.get(id).append(img);
        miniatures.get(id).append(img.cloneNode());
      },
    });
    if (!tank || graphicsFailed) return;
    showTank();
    if (current && selected !== null) tank.focus(cards[selected].count ? selected : null);
    $("view-tip").hidden = selected === null || !cards[selected].count;
  } catch {
    if (!lifetime.signal.aborted) unavailable();
  }
}
window.addEventListener("pagehide", () => lifetime.abort(), { once: true });
if (chapter) {
  if (chapter.ending === 4) {
    const button = element("button", "dive", "달라진 바다");
    button.id = "tank-chapter-note";
    button.type = "button";
    const store = restorePlan && restoreStore(recordStorage, restorePlan);
    const note = notebookDialog(chapter, button => onActivate(button, () => note.close()),
      () => {
        const page = store && readRestoreNote(store);
        return page && { ...page, far: farNotePage(recordStorage, restoreTrial),
          forest: habitsTrial || restoreTrial ? null : forestNotePage(recordStorage) };
      });
    onActivate(button, note.showNote);
    document.querySelector("header").after(button);
  }
}
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) location.reload();
});
openTank();
connectFarTank();
// The notebook and the dive open the card of the animal that was touched there.
const asked = speciesIdFrom(query.get("card"));
if (asked !== null) select(asked);
