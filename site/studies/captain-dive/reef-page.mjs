// What the page holds once: its elements, the chart, the boat route, the task strip and what opens over the sea,
// with the small helpers every file uses. These statements run once, in this order, before reef.mjs's own.
import { guideStore } from "./reef-guide.mjs?v=kid62";
import { guideView, guideCard, guideNote, pageOver, toolButton, boatButton, backCloses } from "./reef-guide-view.mjs?v=kid62";
import { talkBox } from "./reef-talk.mjs?v=kid62";
import { createCall } from "./reef-call.mjs?v=kid62";
import { visitedSeason } from "./reef-season.mjs?v=kid62";
import { entryPlan } from "./reef-entry.mjs?v=kid62";
import { createChart } from "./reef-chart.mjs?v=kid62";
import { Outing } from "./reef-companions.mjs?v=kid62";
import { BoatRoute } from "./reef-buoys.mjs?v=kid62";
import { speciesIdFrom } from "./reef-species.mjs?v=kid62";
import { HOME, boatPlace, onDeck, placeName, rocks, reef, DUEL_REACH, DUEL_SEARCH_ANGLE } from "./reef-motion.mjs?v=kid62";
import { story, seaOpen, tripSize } from "./reef-story.mjs?v=kid62";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid62";
import { sea, hunt, tips, task } from "./reef-state.mjs?v=kid62";
import { readRecord, savedBerth, startMemo, restoreTrial, chapter, recordStorage, temporaryTarget } from "./reef-record.mjs?v=kid62";
import { clearInput, releaseGame, failure } from "./reef-screen.mjs?v=kid62";
import { portraitOf, pressGuide, cancelGuide, tankClosed, setPick } from "./reef-task.mjs?v=kid62";

export const $ = (id) => document.getElementById(id),
  canvas = $("water"),
  audio = new CaptureAudio();
export const chart = createChart($("reef"));
export const cliffs = rocks;
export const terrain = reef;
export const { bottom, waterPose, routeDepth } = terrain;
sea.record = readRecord();
sea.player = onDeck(savedBerth(sea.record), 0);
sea.dock = savedBerth(sea.record);
sea.launchDock = sea.dock;
export const keys = new Set();
sea.outing = new Outing(tripSize(sea.record));
export const holdButton = $("duel-hold");
export const stick = $("stick");
hunt.shownReach = DUEL_REACH;
hunt.shownAngle = DUEL_SEARCH_ANGLE;
sea.locked = !seaOpen(sea.record);
export const hinted = new Set();
export const pendingHints = new Set();
export const boatRoute = new BoatRoute(boatPlace);
boatRoute.reset(sea.locked, sea.dock);
export const guideBuoy = () => boatRoute.target ?? HOME;
export const entryTip = "빈 곳을 누르고 위로 밀어 바다로 뛰어들어요.";
export const deckName = "할아버지의 작은 배";
export const berthName = home => home === HOME ? deckName : placeName(home.z, true, home.x);
export const steering = () => sea.stage === "diving" || sea.stage === "deck" || sea.stage === "jumping";
export const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
export const ui = (el, x, y) => {
  el.style.left = x.toFixed(1) + "px";
  el.style.top = y.toFixed(1) + "px";
};
export const say = (s, seconds = 3) => {
  tips.lastTip = s;
  tips.tipUntil = sea.time + seconds;
};
export function card(el, text, heading = true) {
  const title = document.createElement("b");
  title.textContent = story.memo;
  if (heading) el.replaceChildren(title, text);
  else el.replaceChildren(text);
}
// Chrome can omit the first click after steering. Activate a stationary tap once.
export function enableTap(el) {
  let start;
  el.addEventListener("touchstart", e => { start = e.changedTouches[0]; }, { passive: true });
  el.addEventListener("touchend", e => {
    const end = e.changedTouches[0];
    if (!e.cancelable || start?.identifier !== end.identifier ||
        Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10 ||
        !el.contains(document.elementFromPoint(end.clientX, end.clientY))) return;
    e.preventDefault();
    el.click();
  }, { passive: false });
}
export const entry = visitedSeason.progress.open.length && visitedSeason.ordinary ? { cover: false } : startMemo || restoreTrial ? { cover: false } : chapter ? { cover: true } : entryPlan(location.href, document.referrer);
export const talk = talkBox($("talk"));
// ---- What to do now: the strip, its card, the notebook and the aquarium over the sea ----
export const guideMemo = guideStore(recordStorage);
task.guideSaved = guideMemo.read() ?? { returns: 0, pick: null };
// A tank that could not save still names the fish in the address.
if (temporaryTarget !== null) task.guideSaved.pick = temporaryTarget;
// One photograph of each resident serves the strip, the card and the notebook.
export const portraitCache = new Map();
export const back = backCloses();
export const calls = createCall({ back, stop: clearInput });
const afterOverlay = run => {
  back.closed();
  if (run) run();
  else releaseGame();
};
export const strip = guideView({ host: $("heading").querySelector(".place"), enableTap, portrait: portraitOf,
  onPress: pressGuide, onCancel: cancelGuide });
export const guideBox = guideCard({ enableTap, portrait: portraitOf, onClose: afterOverlay });
export const noteBook = guideNote({ enableTap, portrait: portraitOf, onClose: afterOverlay });
export const over = pageOver({
  enableTap,
  onClose() {
    back.closed();
    if (task.seaLost) {
      // The sea lost its graphics to the second picture. With the frame gone they can come back.
      task.lostTimer = setTimeout(() => {
        if (!task.seaLost) return;
        task.seaLost = false;
        task.heldFrom = null;
        failure(lostMessage);
      }, 5000);
      return;
    }
    releaseGame();
    if (task.tankFailed) tankClosed();
  },
  onMessage(data, close) {
    if (data?.type === "captain-hunt") {
      const id = speciesIdFrom(String(data.id));
      if (id !== null) setPick(id);
      close();
    } else if (data?.type === "captain-tank-lost") {
      task.tankFailed = true;
      close();
    }
  },
});
export const lostMessage = "화면 연결이 끊겼어요. 다시 열면 노트 기록을 이어갈 수 있어요.";
export const boatReturn = boatButton();
export const tools = document.createElement("div");
export const tankTool = toolButton("guide-tank", "tank");
export const noteTool = toolButton("guide-note-open", "note");
export const cover = $("entrance");
