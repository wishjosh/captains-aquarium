import { initialRecord } from "./reef-motion.mjs?v=kid15";
import { tankCollection, openingTank, tanks, tankCount } from "./tank-rules.mjs?v=kid15";
import { forestCount, forestSpecies, seaOpen, story } from "./reef-story.mjs?v=kid15";

const $ = (id) => document.getElementById(id);
const key = "captain-dive-jeju-journey-v1";
const lifetime = new AbortController();
function readRecord() {
  try {
    return initialRecord(JSON.parse(localStorage.getItem(key)));
  } catch {
    $("storage-status").hidden = false;
    return initialRecord(null);
  }
}
const book = readRecord();
const arrivals = new URLSearchParams(location.search).get("new");
const cards = tankCollection(book, arrivals);
let current = openingTank(cards, arrivals);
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
function hunt(id) {
  const record = readRecord();
  record.target = id;
  try {
    localStorage.setItem(key, JSON.stringify(record));
    location.assign("reef.html");
  } catch {
    location.assign("reef.html?target=" + id);
  }
}
function select(id, slot = 0) {
  const card = cards[id];
  const locked = !forestSpecies.includes(id) && !seaOpen(book);
  if (!current.ids.includes(id)) {
    current = tanks.find(group => group.ids.includes(id));
    showTank();
  }
  selected = id;
  tank?.focus(card.count ? id : null, slot);
  $("places").hidden = true;
  $("habitat").hidden = !card.count;
  $("habitat").textContent = card.habitat;
  $("entries").hidden = true;
  $("detail").hidden = false;
  $("detail-name").textContent = card.count
    ? card.name + " · " + card.count + "회 만남"
    : "아직 만나지 못했어요";
  $("description").textContent = locked ? story.progress(forestCount(book)) : card.count
    ? card.description
    : card.habitat + "에서 찾아보세요.";
  $("method").hidden = !card.count;
  $("method").textContent = card.method;
  $("find").hidden = locked || !!card.count;
  $("view-tip").hidden = !card.count || !tank || graphicsFailed;
  $("close").focus({ preventScroll: true });
}
function closeCard(switching = false) {
  if (selected === null) return;
  const id = selected;
  selected = null;
  tank?.focus(null);
  $("habitat").hidden = true;
  updateGlass();
  $("view-tip").hidden = $("detail").hidden = true;
  $("entries").hidden = false;
  if (!switching) buttons[id].focus({ preventScroll: true });
}
onActivate($("close"), closeCard);
onActivate($("find"), () => hunt(selected));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCard();
});
const found = cards.filter((c) => c.count > 0).length;
$("total").textContent = found + "/" + cards.length + "종";
for (const card of cards) {
  const slot = element("div", "slot");
  const button = element("button");
  button.type = "button";
  onActivate(button, () => select(card.id));
  buttons.push(button);
  const portrait = element("span", "portrait");
  button.append(portrait);
  if (card.count) {
    portraits.set(card.id, portrait);
    button.append(
      element("b", "", card.name),
      element("span", "count", card.count + "회"),
    );
    if (card.fresh) {
      button.classList.add("fresh");
      button.setAttribute("aria-label", card.name + ", " + card.count + "회 만남, 새로 왔어요");
      const badge = element("span", "arrival", "새로 왔어요");
      badge.hidden = true;
      $("arrivals").append(badge);
      badges.set(card.id, badge);
    }
  } else {
    portrait.append(element("span", "silhouette", "?"));
    button.append(element("b", "", "미발견"));
    button.setAttribute("aria-label", "아직 못 만났어요. " + card.habitat);
  }
  // Ten slots share the space, so the hint and "찾으러 가기" live on the card a slot opens.
  slot.append(button);
  $("entries").append(slot);
}
const choices = tanks.map((group) => {
  const button = element("button");
  button.type = "button";
  button.dataset.scene = group.scene;
  button.append(element("b", "", group.name),
    element("span", "", tankCount(group, cards) + "/" + group.ids.length));
  onActivate(button, () => {
    current = group;
    closeCard(true);
    showTank();
  });
  $("choices").append(button);
  return button;
});
function updateGlass() {
  $("places").hidden = !tank || graphicsFailed || selected !== null;
  if (tank && !graphicsFailed) $("tank-status").hidden = current.scene !== "all" || !!found;
}
function showTank() {
  $("glass").dataset.scene = current.scene;
  $("glass").setAttribute("aria-label", current.name + " 수조");
  choices.forEach((button, i) => button.setAttribute("aria-pressed", String(tanks[i] === current)));
  // A floating banner can cover a neighbouring name, even with just one new fish.
  const compact = current.places.length > 0 && tankCount(current, cards) > 1;
  const markers = current.places.map(({ id, x, y }) => {
    const card = cards[id];
    const mark = element("button", card.count ? "fish-name" : "vacancy", card.count ? card.name : "?");
    mark.type = "button";
    if (compact && card.fresh) mark.classList.add("fresh");
    mark.setAttribute("aria-label", (card.count ? card.name : "미발견") + " · " + card.habitat +
      (card.fresh ? " · 새로 왔어요" : ""));
    mark.style.left = x * 100 + "%";
    mark.style.top = y * 100 + "%";
    onActivate(mark, () => select(id));
    return mark;
  });
  $("places").replaceChildren(...markers);
  tank?.choose(current, compact);
  updateGlass();
}
showTank();
function unavailable() {
  $("places").hidden = $("habitat").hidden = true;
  graphicsFailed = true;
  $("tank-status").hidden = false;
  $("tank-status").textContent =
    "3D 수조를 열 수 없어요. 아래 도감에서 기록을 볼 수 있어요.";
  $("view-tip").hidden = true;
  for (const b of badges.values()) b.hidden = true;
}
async function openTank() {
  try {
    const { createTank } = await import("./tank-scene.mjs?v=kid15");
    if (lifetime.signal.aborted) return;
    tank = await createTank($("tank"), cards, badges, {
      signal: lifetime.signal,
      onSelect: select,
      onLoss: unavailable,
      onPortrait(id, src) {
        const img = new Image();
        img.alt = "";
        img.src = src;
        portraits.get(id).append(img);
      },
    });
    if (!tank || graphicsFailed) return;
    showTank();
    $("tank-status").textContent = "아직 수조가 비어 있어요.";
    tank.focus(selected !== null && cards[selected].count ? selected : null);
    $("view-tip").hidden = selected === null || !cards[selected].count;
  } catch {
    if (!lifetime.signal.aborted) unavailable();
  }
}
window.addEventListener("pagehide", () => lifetime.abort(), { once: true });
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) location.reload();
});
openTank();
