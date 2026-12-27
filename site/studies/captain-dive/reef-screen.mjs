// The page around the sea: the cover, the deck's dressing, the picture, the stick's place,
// pausing, and the screen for a lost connection.
import { SEASON } from "./reef-season.mjs?v=kid52";
import { dress } from "./reef-guide-view.mjs?v=kid52";
import { bindSettings, clearJourney } from "./reef-settings.mjs?v=kid52";
import { lessons } from "./reef-talk.mjs?v=kid52";
import { entryLayout, bindIntroReview } from "./reef-entry.mjs?v=kid52";
import { edgeFrame } from "./reef-edge.mjs?v=kid52";
import { reefSizes } from "./reef-size.mjs?v=kid52";
import { GROUPER_ID } from "./reef-grouper.mjs?v=kid52";
import { stickCenter } from "./reef-controls.mjs?v=kid52";
import { BOAT, CAPTAIN, RETURN, fitIntro } from "./reef-motion.mjs?v=kid52";
import { story, LARGE, giftScale, tremble } from "./reef-story.mjs?v=kid52";
import { sea, hunt, tips, hand, chapters, gift, task } from "./reef-state.mjs?v=kid52";
import { chapter, sessionOnly, restoreTrial, urlQuery, habitsTrial } from "./reef-record.mjs?v=kid52";
import {
  $, cover, canvas, chart, enableTap, deckName, stick, card, tools, tankTool, noteTool, boatReturn, keys, holdButton, ui, boatRoute,
  steering, guideBox, noteBook, over, strip,
} from "./reef-page.mjs?v=kid52";
import { baitOn, releaseHold, endDuel } from "./reef-collect.mjs?v=kid52";
import { refreshGuide, openNote, openTank } from "./reef-task.mjs?v=kid52";
import { returnToBoat } from "./reef-trip.mjs?v=kid52";
import { loadChapter } from "./reef-chapters.mjs?v=kid52";

export const SEAL_SECONDS = 0.8, GIFT_SEAL_SECONDS = 1.4;
export function showIntro(visible) {
  $("intro").hidden = !visible;
  $("heading").querySelector(".place").hidden = false;
}
export function layoutCover() {
  const { width, x, y, top, mark, hat } = entryLayout(cover.clientWidth, cover.clientHeight);
  const style = cover.style;
  style.setProperty("--art-width", width + "px");
  style.setProperty("--art-x", x + "px");
  style.setProperty("--art-y", y + "px");
  style.setProperty("--mark-top", top + "px");
  style.setProperty("--mark-width", mark + "px");
  // Keep the title above the hat even with a tall safe inset.
  const room = hat - $("entry-title").offsetTop - 10;
  style.setProperty("--mark-width", Math.min(mark, room * 1053 / 345) + "px");
}
export function closeCover() {
  cover.hidden = true;
  $("reef").inert = false;
}
export function measureIntro() {
  if ($("intro").hidden) return;
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const info = $("intro-info").getBoundingClientRect();
  const actions = $("intro-actions").getBoundingClientRect();
  const side = matchMedia("(orientation: landscape) and (max-height: 480px)").matches;
  const area = side
    ? {left: Math.max(info.right, actions.right), right: $("intro").getBoundingClientRect().right,
        top: 0, bottom: height, side}
    : {left: 0, right: width, top: $("intro-info").hidden ? $("intro").getBoundingClientRect().top : info.bottom, bottom: actions.top};
  sea.introFrame = {width, height, weight: 1, ...fitIntro(width, height, area)};
  if (sea.world && sea.stage === "ready") sea.world.follow(sea.player, 0, true, sea.introFrame);
}
// The page as this game dresses it: names, the deck's rows, the buttons over the sea.
export function dressPage() {
  $("reef").classList.add("duel-study");
  showIntro(true);
  const observer = new ResizeObserver(measureIntro);
  for (const id of ["intro", "intro-info", "intro-actions"]) observer.observe($(id));
  $("home-text").onclick = () => {
    if (sea.stage === "diving" && !hunt.duel) tips.routeShown = !tips.routeShown;
  };
  const map = $("big-map");
  $("open-map").onclick = () => {
    if (hunt.duel || (sea.stage !== "deck" && sea.stage !== "diving")) return;
    pause();
    $("rest").hidden = true;
    chart.open();
  };
  $("close-map").onclick = $("large-map").onclick = () => map.close();
  map.onclose = resume;
  for (const id of ["open-map","close-map","large-map"]) enableTap($(id));
  $("place").textContent = deckName;
  $("home-marker").textContent = "부표 줄";
  canvas.setAttribute("aria-label", "빈 곳을 누르면 조이스틱이 떠요. 위로 밀어 배에서 뛰어들고 섬 쪽으로 헤엄쳐요.");
  stick.setAttribute("role", "group");
  stick.setAttribute("aria-label", "헤엄치는 방향 조이스틱");
  document.title = "캡틴 아쿠아리움";
  $("title").textContent = "보목에서 문섬까지";
  $("intro-place").textContent = "캡틴 다이브 · 제주 앞바다";
  $("instructions").textContent = Object.values(lessons).join("\n");
  $("load-status").textContent = "바다를 불러오는 중…";
  $("load-status").hidden = false;
  $("intro-info").hidden = true;
  $("intro").setAttribute("aria-labelledby", "start");
  card($("white-memo"), story.white);
  $("white-memo").after($("white-radio"));
  card($("white-radio"), story.question);
  for (const id of ["start", "pause", "resume", "home-text", "again", "open-book", "tank-link"])
    enableTap($(id));
  $("bait-stock").hidden = !baitOn;
  $("tank-link").hidden = chapter;
  bindSettings($("open-settings"), $("settings"), () => {
    clearJourney(sessionOnly);
    // Drop deck and target shortcuts. Keep trial saves isolated through the tank.
    location.replace(restoreTrial ? "reef.html?" + urlQuery : sessionOnly ? "reef.html?habitsTrial=1" : "reef.html");
  });
  const review = $("review-intro");
  bindIntroReview({
    button: review, info: $("intro-info"), title: $("title"), tank: $("tank-link"),
    onChange() {
      $("intro").setAttribute("aria-labelledby", $("intro-info").hidden ? "start" : "intro-place");
      refreshGuide(true);
      measureIntro();
      if (sea.world && sea.stage === "ready") draw(0);
    },
  });
  const toggle = review.onclick;
  if (toggle) review.onclick = () => {
    $("settings").close();
    toggle();
  };
  if (!review.hidden) {
    enableTap(review);
    // Restoring this document from the tank can bypass entryPlan entirely.
    window.addEventListener("pageshow", e => {
      if (e.persisted && !$("intro-info").hidden) review.click();
    });
  }
  $("open-book").textContent = "수조와 노트 보기";
  $("open-book").hidden = chapter;
  $("reef").classList.add("guided");
  $("mode-caption").textContent = deckName;
  const row = document.createElement("div"), deckNote = dress(document.createElement("button"), "note");
  row.className = "guide-deck";
  deckNote.type = "button";
  deckNote.id = "deck-note";
  deckNote.onclick = openNote;
  enableTap(deckNote);
  deckNote.classList.add("key", "sky", "compact");
  $("tank-link").classList.remove("quiet");
  row.append(dress($("tank-link"), "tank"), deckNote);
  $("intro-actions").querySelector(".mode-actions").after(row);
  tools.className = "guide-tools";
  tools.hidden = true;
  tankTool.hidden = chapter;
  tankTool.onclick = () => openTank();
  noteTool.onclick = openNote;
  tools.append(tankTool, noteTool);
  $("hud").append(tools);
  boatReturn.hidden = true;
  boatReturn.onclick = returnToBoat;
  $("hud").querySelector(".bottom-ui").append(boatReturn);
  for (const item of [tankTool, noteTool, boatReturn]) enableTap(item);
  new ResizeObserver(([box]) => $("hud").style.setProperty("--map-height", Math.round(box.contentRect.height) + "px"))
    .observe($("open-map"));
  loadChapter();
  if (restoreTrial) $("tank-link").href = "tank.html?" + urlQuery;
  if (habitsTrial) $("tank-link").href = "tank.html?habitsTrial=1";
  if (urlQuery.has("season") || SEASON.id !== "summer") {
    const tankLink = new URL($("tank-link").href);
    tankLink.searchParams.set("season", SEASON.id);
    $("tank-link").href = tankLink.href;
  }
}
export function clearInput() {
  releaseHold();
  if (hand.stickTouch && canvas.hasPointerCapture(hand.stickTouch.id)) canvas.releasePointerCapture(hand.stickTouch.id);
  hand.stickTouch = null;
  hand.pointerX = hand.pointerZ = 0;
  keys.clear();
  stick.hidden = true;
  $("duel-controls").hidden = sea.stage !== "diving";
  stick.firstElementChild.style.transform = "";
}
export function placeStick() {
  const wand = !$("duel-controls").hidden && getComputedStyle(holdButton).pointerEvents !== "none";
  const center = stickCenter(hand.stickTouch.x, hand.stickTouch.y, canvas.clientWidth, canvas.clientHeight, {
    map: !$("open-map").hidden && $("open-map").getBoundingClientRect(),
    notes: $("hud").querySelector(".bottom-ui").getBoundingClientRect(),
    wand: chapters.compare?.shutter?.getBoundingClientRect() ?? (wand && holdButton.getBoundingClientRect()),
    bait: wand && !$("duel-bait").hidden && $("duel-bait").getBoundingClientRect(),
  });
  ui(stick, center.x, center.y);
}
export function draw(dt) {
  const size = gift.giftNext ? giftScale(gift.growth ?? 0) : !sea.locked && sea.record.giftSeen ? LARGE : 1;
  // Keep the input gate, the jump and the cut to the seat on their original clocks.
  if (CAPTAIN.model === "kid") {
    if (sea.stage === "gift" && gift.giftAfloat) gift.seal = 1;
    else if (sea.stage === "gift") {
      // A fifth species can trigger the radio while the old film is still receding.
      const delay = gift.giftNext === "result" ? SEAL_SECONDS - RETURN.seated : 0;
      gift.seal = gift.giftTime < delay ? (delay - gift.giftTime) / SEAL_SECONDS
        : Math.min(1, (gift.giftTime - delay) / GIFT_SEAL_SECONDS);
    } else if (sea.stage === "deck" || sea.stage === "jumping") {
      gift.seal = Math.min(1, gift.seal + dt / SEAL_SECONDS);
    } else if (sea.stage === "boarding" && sea.player.returnStage === "seated") {
      gift.seal = 1 - (sea.landing - BOAT.board + RETURN.seated) / SEAL_SECONDS;
    } else if (sea.stage === "ready") {
      gift.seal = Math.max(0, gift.seal - dt / SEAL_SECONDS);
    } else if (sea.stage !== "result" && sea.stage !== "rest") gift.seal = 1;
  }
  const pressure = sea.stage === "diving" && !hunt.duel ? edgeFrame(sea.edgeHit, sea.time) : null;
  const pose = chapters.restore?.reach(sea.player) ?? (chapters.compare?.shining || chapters.today?.aiming ? { ...sea.player, shining: true } : sea.player);
  sea.player.lean = sea.world.captain.body?.offset; // kept up to date by the draw below
  sea.world.draw(sea.yellowtail?.pose(pose) ?? pose, sea.time, dt, sea.locked, size, tremble(sea.player.turnLeft), boatRoute, gift.seal, pressure, chapters.restore?.revealBed);
  if (sea.splash) {
    const dizzy = sea.world.animals.find(f => f.grouper && !f.caught && f.grouper.daze > .05);
    const g = dizzy?.grouper, reach = reefSizes[GROUPER_ID].front * .7;
    sea.splash.draw(dt, g && { x: g.x + Math.sin(g.heading) * reach, y: g.y, z: g.z + Math.cos(g.heading) * reach, amount: g.daze }, sea.time);
  }
}
export function pause() {
  if (chapters.restore?.active || chapters.compare?.active) return;
  if (!steering() && !["surfacing","transfer","choice","redive","boarding"].includes(sea.stage)) return;
  sea.pausedStage = sea.stage;
  sea.crossing = 0;
  $("crossing").hidden = true;
  endDuel("left");
  sea.stage = "rest";
  clearInput();
  $("rest").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
}
export function resume() {
  if (sea.stage !== "rest") return;
  sea.stage = sea.pausedStage;
  clearInput();
  sea.last = performance.now();
  $("rest").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = false;
  canvas.focus({ preventScroll: true });
}
// Overlays stop the dive where it is. On the boat nothing needs stopping.
export function holdGame() {
  if (hunt.duel || $("talk").open || !sea.world) return null;
  if (sea.stage === "rest" && task.heldFrom) return task.heldFrom;
  if (sea.stage === "ready" || sea.stage === "result") return task.heldFrom = sea.stage;
  const from = sea.stage;
  pause();
  if (sea.stage !== "rest") return null;
  $("rest").hidden = true;
  return task.heldFrom = from;
}
export function releaseGame() {
  const from = task.heldFrom;
  task.heldFrom = null;
  if (from && from !== "ready" && from !== "result" && sea.stage === "rest") resume();
}
export function failure(message) {
  closeCover();
  sea.stage = "lost";
  if ($("big-map").open) $("big-map").close();
  if ($("talk").open) $("talk").close();
  chapters.restore?.close();
  chapters.compare?.close();
  if ($("settings").open) $("settings").close();
  task.heldFrom = null;
  guideBox?.close();
  noteBook?.close();
  over?.close();
  if (strip) strip.hidden = true;
  $("open-settings").hidden = true;
  sea.crossing = 0;
  $("crossing").hidden = true;
  clearInput();
  $("hud").hidden =
    $("pause").hidden =
    $("rest").hidden =
    $("result").hidden =
      true;
  showIntro(true);
  const status = $("load-status");
  status.hidden = false;
  status.textContent = message;
  $("start").textContent = "다시 열기";
  $("start").disabled = false;
  $("start").onclick = () => location.reload();
}
