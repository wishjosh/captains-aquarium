import { farAddress, farStore } from "./far-gate.mjs?v=kid45";
import { urchinOpen, urchinStore } from "./urchin-rules.mjs?v=kid45";
import { kelpGarden } from "./urchin-view.mjs?v=kid45";
import { forestOpen, forestStore, grownCount } from "./forest-rules.mjs?v=kid45";
import { kelpForest } from "./forest-view.mjs?v=kid45";
import { forestNotePage } from "./forest-note.mjs?v=kid45";
import { guideFor, guideStore, pastTalks, words as guideWords, STUCK } from "./reef-guide.mjs?v=kid45";
import { guideView, guideCard, guideNote, guideLabel, pageOver, toolButton, boatButton, backCloses, dress } from "./reef-guide-view.mjs?v=kid45";
import { pastEntry } from "./reef-past.mjs?v=kid45";
import { farNotePage } from "./far-notebook.mjs?v=kid45";
import { createRestore } from "./reef-restore.mjs?v=kid45";
import { nearJobs } from "./reef-restore-jobs.mjs?v=kid45";
import { restoreKey, restoreMode, restoreStore } from "./reef-restore-state.mjs?v=kid45";
import { bareRocks, chapterKey, chapterRecord, collectedAll, comparisonMode, createCompare, memoTrial,
  places as memoPlaces } from "./reef-compare.mjs?v=kid45";
import { journeyKey as key, bindSettings, clearJourney, journeyGeneration, readBerth, saveBerth } from "./reef-settings.mjs?v=kid45";
import { opening, giftCall, portraits } from "./reef-lines.mjs?v=kid45";
import { talkBox, needsOpening, lessons, remember } from "./reef-talk.mjs?v=kid45";
import { trialStarts, crevices, meadow, coralSite, denSite, fieldHints } from "./reef-field-memos.mjs?v=kid45";
import { createChapterChase, refuges } from "./reef-chase.mjs?v=kid45";
import { entryPlan, entryLayout, bindIntroReview } from "./reef-entry.mjs?v=kid45";
import { edgeContact, edgeFrame } from "./reef-edge.mjs?v=kid45";
import { noticeSlots, dartObservation, trimDart } from "./reef-habit-cues.mjs?v=kid45";
import { holdBubbleScale, reefSizes } from "./reef-size.mjs?v=kid45";
import { newGurnard, stepGurnard, gurnardCanTrack } from "./reef-gurnard.mjs?v=kid45";
import { newStingray, stepStingray, stingrayCanTrack, stingrayDuelPose, stingrayStation, STINGRAY_NEAR, STINGRAY_SEEN } from "./reef-stingray.mjs?v=kid45";
import { newCatshark, stepCatshark } from "./reef-catshark.mjs?v=kid45";
import { LION, newLionfish, stepLionfish, lionfishDistance, lionfishLean, lionfishCalmStick, lionWords, newArrival, arrivalLine } from "./reef-lionfish.mjs?v=kid45";
import { GROUPER_ID, berthGrouper, denDoor, denLane, denPull, denView, minded, newGrouper, pullRoom, releaseGrouper, stepGrouper } from "./reef-grouper.mjs?v=kid45";
import { createGuard, laneAhead } from "./reef-guard.mjs?v=kid45";
import { BRACE, brace, createSplash, grip, layBlow, stepBrace } from "./kid-brace.mjs?v=kid45";
import { sameLayer, zAt } from "./reef-sea.mjs?v=kid45";
import { createChart, habitatOval } from "./reef-chart.mjs?v=kid45";
import { FULL, Outing, followGroup } from "./reef-companions.mjs?v=kid45";
import { BoatRoute, BUOYS } from "./reef-buoys.mjs?v=kid45";
import { AIM, stickMode, steerFine, swimGain, nudge } from "./reef-aim.mjs?v=kid45";
import { STICK_RANGE, ACTION_RANGE, stickAxes, stickCenter, nearWand } from "./reef-controls.mjs?v=kid45";
import { clamp } from "./rules.mjs?v=1";
import { storyCollected, reefSpecies as species, speciesIdFrom, tells, asSubject, caughtText, photoText, photoOnly } from "./reef-species.mjs?v=kid45";
import {
  HOME,
  BOAT,
  CAPTAIN,
  RETURN,
  boatPlace,
  fitIntro,
  smooth,
  newSwimmer,
  onDeck,
  jumpPlace,
  swimFromBoat,
  upRope, diveAgain, DIP_SECONDS,
  ropeAscent,
  boardPlace,

  underwater,
  returnDwell,
  riseSeconds,
  riseHeight,
  placeName,
  comparisonRocks,
  RANGE,
  rocks,
  reef,
  beach,
  blend,
  deltaAngle,
  beachStart,
  TRACK_RADIUS,
  TRACK_SECONDS, FOLLOW_TRACK, FOLLOW_SWIM, followTrackStep,
  DUEL,
  DUEL_PROFILES,
  DUEL_REACH,
  DUEL_HALF_ANGLES,
  DUEL_SEARCH_ANGLE,
  duelStation,
  rockBlocksTrack,
  newDuel,
  makeDuelPlan,
  duelSignal,
  advanceDuel,
  baitDuel,
  pufferPlace,
  duelRefuge, grouperRetreat,
  duelChase,
  chaseShare,
  steersAway,
  refugePull,
  clearingOffset,
  inTrackRange,
  isSector,
  newPatrol, LAP, lapAt,
  beginDart,
  advancePatrol,
  swim,
  fishPlace,
  shyFish,
  fishClear,
  clearResident,
  closestHit,
  initialRecord,
  registerReturn,
} from "./reef-motion.mjs?v=kid45";
import { createVoyage } from "./voyage.mjs?v=deck1";
import {
  FOREST_EDGE, story, GOAL, forestCount, forestSpecies, seaOpen, tripSize, needsGift, showMemo, showRadio,
  GIFT_HOLD, MEMO_SECONDS, EDGE_SECONDS, edgeWarning, LARGE, giftScale, forestSwim, tremble,
} from "./reef-story.mjs?v=kid45";
import { CaptureAudio } from "../faceted-habitat/audio.mjs";
import { PageLifecycle } from "../faceted-habitat/page-lifecycle.mjs";

const $ = (id) => document.getElementById(id),
  canvas = $("water"),
  audio = new CaptureAudio();
const urlQuery = new URLSearchParams(location.search);
const chaseTest = urlQuery.size === 1 && urlQuery.get("chase") === "1";
const restorePlan = restoreMode(urlQuery);
const restoreTrial = !!restorePlan?.trial;
const chapterMode = restoreTrial ? "fixture" : chaseTest ? null : comparisonMode(urlQuery);
const chapter = chapterMode === "trial";
const startMemo = memoTrial(urlQuery);
const query = chapter || restoreTrial ? new URLSearchParams() : urlQuery;
const shoal = query.get("study") === "shoal";
const duelStudy = !query.has("study") || query.get("study") === "duel";
const cliffTrial = duelStudy && ["down","up","left"].includes(query.get("cliff")) ? query.get("cliff") : null;
const edgeTrial = duelStudy && query.get("edgeStart") === "1";
const textTrial = duelStudy ? query.get("textTrial") : null;
const habitsTrial = duelStudy && query.get("habitsTrial") === "1";
const sessionOnly = chaseTest || chapter || restoreTrial || !!cliffTrial || edgeTrial || habitsTrial || textTrial === "start" || textTrial === "gift";
const recordStorage = () => sessionOnly ? sessionStorage : localStorage;
let loadedGeneration;
try { loadedGeneration = journeyGeneration(recordStorage()); } catch { /* The record can still run in memory. */ }
const recordKey = restoreTrial ? restoreKey + "-journey-" + (restorePlan.part || "start") : chapter ? chapterKey : key;
const firstRecord = () => chapter || restoreTrial ? chapterRecord(species.length) : undefined;
const resumeBerth = duelStudy && !sessionOnly && !urlQuery.has("study");
const savedBerth = record => BUOYS[readBerth(resumeBerth && seaOpen(record), BUOYS.length)];
let edgeHit = null;
// A blow between the grouper and the captain: the sea holds still for a moment.
let hitStop = 0, hitWait = 0, splash = null, guard = null;
const chart = duelStudy && !chaseTest ? createChart($("reef")) : null;
// One strip says what to do now, in every chapter. The older studies keep their own notices.
const guided = duelStudy && !chaseTest;
const cliffs = duelStudy ? rocks : comparisonRocks;
const terrain = duelStudy ? reef : beach;
const { bottom, waterPose, routeDepth } = terrain;
// The radar ring is the default catch; the bubble stays as a comparison study.
const catchStudy = query.get("study") === "catch";
const modes = shoal
  ? ["circle", "sector", "burst"]
  : catchStudy
    ? ["bubble", "follow"]
    : [duelStudy ? "duel" : "follow"];
const comparing = modes.length > 1;
const startLabel = comparing ? null : "잠수 시작";
const nextMode = () => modes[(modes.indexOf(mode) + 1) % modes.length];
let memory = initialRecord(chaseTest ? chapterRecord(species.length) : firstRecord()),
  storageOK = true;
// A tank without writable storage can still point this dive at its selected species.
const temporaryTarget = duelStudy ? speciesIdFrom(query.get("target")) : null;
memory.target = temporaryTarget;
function readRecord() {
  if (chaseTest || !storageOK) return memory;
  try {
    const raw = recordStorage().getItem(recordKey);
    memory = initialRecord(raw ? JSON.parse(raw) : firstRecord());
    if (temporaryTarget !== null) memory.target = temporaryTarget;
    return memory;
  } catch (error) {
    if (!(error instanceof SyntaxError)) storageOK = false;
    return memory;
  }
}
function saveRecord(next) {
  memory = record = next;
  if (chaseTest || !storageOK) return;
  try {
    const store = recordStorage();
    if (journeyGeneration(store) === loadedGeneration) store.setItem(recordKey, JSON.stringify(record));
  } catch {
    storageOK = false;
  }
}
let record = readRecord(),
  world,
  stage = "loading",
  player = duelStudy ? onDeck(savedBerth(record), 0) : beachStart(),
  shot = null,
  lastJoined = -Infinity;
let time = 0,
  last = 0,
  wentOut = false,
  breathTipUntil = 0,
  turnTipUntil = 0,
  routeShown = false,
  homeDwell = 0,
  landing = 0,
  riseFrom = null,
  dock = savedBerth(record),
  launchDock = dock,
  pushed = false,
  pausedStage = null,
  crossing = 0,
  mode = modes.includes(query.get("mode")) ? query.get("mode") : modes[0],
  tracked = null,
  trackingTime = 0,
  trackingOff = 0,
  lastTrackPlace = null;
let held = null,
  pointerX = 0,
  pointerZ = 0,
  lastTip = "",
  tipUntil = 0,
  noticeUntil = 0;
const keys = new Set();
let outing = new Outing(tripSize(record));
let duel = null, opponent = null, holdPointer = null, baitStock = 0;
// Bait waits for the stage where gear is earned; its rules stay in reef-motion.
const baitOn = false;
// Hold species open a press-and-release duel; the others are caught by following.
const isHoldDuel = (fish) => duelStudy && species[fish?.s]?.gesture === "hold";
// The lionfish the captain is beside, if any. There the sector stays away.
const lionBeside = () => (stage === "diving" && !opponent && world.animals.find(f => f.lionfish && !f.caught &&
  sameWater(f.node.position) && lionfishDistance(f.lionfish, player) < LION.seen)) || null;
const holdButton = $("duel-hold");
const stick = $("stick");
let shownReach = DUEL_REACH;
let stickTouch = null, shownAngle = DUEL_SEARCH_ANGLE;
let station = null, chase = null;
let growth = null, lesson = null, lessonUntil = 0;
let locked = duelStudy && !seaOpen(record), giftNext = null, giftTime = 0, giftAfloat = false;
// One tip per missed species per outing. Don't overwrite the first crossing's radio.
let arrivalTold = false, lionHelmet = null;
const hinted = new Set();
const pendingHints = new Set();
// A protected species already in the aquarium can still be met for a photo,
// even when the bubble is full.
const canMeet = id => photoOnly(record, id) || outing.canJoin(id);
function takePhoto(f) {
  const next = readRecord();
  next.photos = next.photos ?? Array(species.length).fill(0);
  next.photos[f.s] = Math.min(999999, next.photos[f.s] + 1);
  saveRecord(next);
  f.fleeLeft = DUEL.fleeSeconds;
  if (guided && guideSaved.pick === f.s) setPick(null);
  say(photoText(species[f.s]), 3.5);
  noticeUntil = tipUntil;
  flashPhoto();
  audio.cue("shot");
}
function flashPhoto() {
  const flash = $("photo-flash");
  flash.classList.remove("on");
  void flash.offsetWidth;
  flash.classList.add("on");
}
function missed(f) {
  if (species[f.s].hint && !hinted.has(f.s)) pendingHints.add(f.s);
}
// The grouper has run into the captain, at its den or in the chase: the
// captain is thrown back, and the sea answers with sound, sand and bubbles.
function bump(hit, heading, depth) {
  brace(player, hit, heading);
  const full = hit.kind === "front", force = .6 + .4 * hit.power;
  // Brushed past, with nobody braced: the water only stirs.
  if (hit.kind === "brush") return void splash?.burst({ x: hit.x, y: depth, z: hit.z }, bottom(hit.x, hit.z), hit.nx, hit.nz, .4, false);
  audio.cue("impact");
  try { navigator.vibrate?.(full ? [26, 38, 16] : 14); } catch { /* optional haptics */ }
  // The helmet's own bubbles slosh, as they do at the edge of the sea, without the warning light.
  edgeHit = { start: time, alert: false, dent: (full ? .3 : .15) * force, count: full ? 6 : 3, light: 0 };
  // Braced with the feet on the sand, the captain is pushed back through it.
  const ground = bottom(player.x, player.z), feet = player.guard?.on && player.y - ground < 1.7 ? { x: player.x, z: player.z, floor: ground } : null;
  splash?.burst({ x: hit.x, y: depth, z: hit.z }, bottom(hit.x, hit.z), hit.nx, hit.nz, hit.power, full, feet);
  if (full) {
    hitStop = BRACE.stop;
    hitWait = BRACE.wait;
  }
}
// The grouper in front of its den: the rules are in reef-grouper.mjs.
function stepDen(f, dt) {
  const g = f.grouper;
  if (f.chased) {
    // Back from the chase: home from wherever that left it.
    f.chased = false;
    releaseGrouper(g, f.node.position, f.heading, null, true);
  }
  const chaseStart = refuges[0];
  f.fleeLeft = Math.max(0, f.fleeLeft - dt);
  const here = stage === "diving" && !locked && !opponent && sameWater(g) ? player : null;
  // The chase of the third chapter begins at the den: until then it waits there.
  const berth = chapterChase && compare?.memo === 3 ? chaseStart : null;
  if (berth) berthGrouper(g, berth, dt, dist(player, berth) < 19);
  const event = berth ? null : stepGrouper(g, f.e, here, dt, !!here && canMeet(f.s));
  f.den = denView(g);
  // About to run or running: the button to stand in its way, and the way itself as light in the water.
  if (here && !berth && canMeet(f.s) && minded(g)) {
    const way = denLane(g, f.e, player);
    guard?.watch(g, laneAhead(way, g), denDoor, g.laneRun, !!way);
  }
  f.heading = g.heading;
  // The tail beats with what it is doing.
  f.patrol.kick = (g.beat - 1) / 1.5;
  layBlow(f.node, f.baseScale, g, g.heading, g, reefSizes[GROUPER_ID]);
  if (event === "missed") missed(f);
  else if (event?.hit) bump(event.hit, g.heading, g.y);
}
let radioUntil = 0, memoUntil = 0, edgeUntil = 0, giftWorn = 0;
const SEAL_SECONDS = 0.8, GIFT_SEAL_SECONDS = 1.4;
let seal = 0;
const boatRoute = duelStudy ? new BoatRoute(boatPlace) : null;
boatRoute?.reset(locked, dock);
let followTipUntil = 0, cutTold = false, chaseUntil = 0, pointing = true;
const guideBuoy = () => boatRoute?.target ?? HOME;
const entryTip = duelStudy ? "빈 곳을 누르고 위로 밀어 바다로 뛰어들어요." : "바다 쪽으로 끌어 물에 들어가요.";
const deckName = "할아버지의 작은 배";
const berthName = home => home === HOME ? deckName : placeName(home.z, true, home.x);
const steering = () => stage === "diving" || stage === "deck" || stage === "jumping";
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const ui = (el, x, y) => {
  el.style.left = x.toFixed(1) + "px";
  el.style.top = y.toFixed(1) + "px";
};
const say = (s, seconds = 3) => {
  lastTip = s;
  tipUntil = time + seconds;
};
const modeNames = {
  bubble: "물방울 쏘기",
  follow: "원 안에서 따라가기",
  circle: "기존 원형",
  sector: "전방 부채꼴",
  burst: "부채꼴 · 가속과 선회",
};
function showIntro(visible) {
  $("intro").hidden = !visible;
  if (duelStudy) $("heading").querySelector(".place").hidden = guided ? false : visible;
}
let loadingWorld;
function openModes() {
  clearInput();
  if (stage !== "lost") stage = world ? "ready" : "loading";
  $("rest").hidden = $("result").hidden = $("hud").hidden = $("pause").hidden = true;
  showIntro(true);
  if (!world && !loadingWorld && stage !== "lost") {
    $("load-status").hidden = false;
    $("load-status").textContent = "바다를 불러오는 중…";
    loadingWorld = prepareWorld();
  }
  if (world) $("start").focus({preventScroll:true});
}
const port = shoal ? createVoyage({
  readRecord,
  openModes,
  onResult: () => $("arrival-card").focus({preventScroll:true}),
}) : null;
if (shoal) {
  $("modes-deck").hidden = false;
  $("modes-deck").onclick = () => port.showDeck();
  $("arrival-actions").hidden = false;
  $("arrival-deck").onclick = () => port.showDeck();
  $("arrival-card").onclick = () => port.showCard(true);
  $("choose-mode").onclick = (event) => {
    event.preventDefault();
    openModes();
  };
  $("intro").classList.add("shoal");
  $("shoal-link").hidden = $("catch-link").hidden = true;
  $("follow-start").hidden = false;
  $("choose-mode").hidden = false;
  $("swap").classList.add("primary");
  $("open-book").classList.remove("primary");
  $("result-note").after($("swap"));
  $("title").textContent = "자리돔 한 마리 따라가기";
  $("instructions").textContent =
    "화면을 끌어 잠영하세요. 자리돔을 범위 안에 1.2초 두면 함께 가요. 주황 부표로 돌아오면 다음 방식도 해볼 수 있어요.";
  $("burst-start").hidden = false;
  $("start").textContent = modeNames.circle;
  $("follow-start").textContent = modeNames.sector;
}
if (catchStudy) {
  $("instructions").textContent =
    "바다 쪽으로 끌어 입수하세요. 물고기 앞을 톡 누르거나, 한 마리를 원 안에 두면 함께 가요.";
  $("follow-start").hidden = false;
  $("catch-link").hidden = true;
}
$("home-text").disabled = !duelStudy;
function card(el, text, heading = true) {
  const title = document.createElement("b");
  title.textContent = el.classList.contains("memo") ? story.memo : story.radio;
  if (heading) el.replaceChildren(title, text);
  else el.replaceChildren(text);
}
// Chrome can omit the first click after steering. Activate a stationary tap once.
function enableTap(el) {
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
const entry = chaseTest || startMemo || restoreTrial ? { cover: false, info: false } : chapter ? { cover: true, info: false } : entryPlan(location.href, document.referrer);
const talk = talkBox($("talk"));
let compare, chaseTrial, chapterChase, restore, garden, forest;
// ---- What to do now: the strip, its card, the notebook and the aquarium over the sea ----
const guideMemo = guided ? guideStore(recordStorage) : null;
let guideSaved = guideMemo?.read() ?? { returns: 0, pick: null };
// A tank that could not save still names the fish in the address.
if (temporaryTarget !== null) guideSaved.pick = temporaryTarget;
let guide = null, guideDue = 0, homing = false, heldFrom = null;
let stuckKey = "", stuckSince = 0, told = false, tellUntil = 0;
let farDone = false, seaLost = false, tankFailed = false, lostTimer = 0, photoTaken = false;
// One photograph of each resident serves the strip, the card and the notebook.
const portraitCache = new Map();
function portraitOf(id, target) {
  if (!world) return;
  let photo = portraitCache.get(id);
  if (!photo) {
    photo = document.createElement("canvas");
    photo.width = 96;
    photo.height = 60;
    world.portrait(id, photo);
    portraitCache.set(id, photo);
    photoTaken = true;
  }
  target.getContext("2d").drawImage(photo, 0, 0, target.width, target.height);
}
// A photograph borrows a corner of the sea's own picture. Paint the sea again where no frame follows.
function redrawAfterPhoto() {
  if (photoTaken && world && stage === "rest") draw(0);
  photoTaken = false;
}
const back = guided ? backCloses() : null;
const afterOverlay = run => {
  back.closed();
  if (run) run();
  else releaseGame();
};
const strip = guided ? guideView({ host: $("heading").querySelector(".place"), enableTap, portrait: portraitOf,
  onPress: pressGuide, onCancel: cancelGuide }) : null;
const guideBox = guided ? guideCard({ enableTap, portrait: portraitOf, onClose: afterOverlay }) : null;
const noteBook = guided ? guideNote({ enableTap, portrait: portraitOf, onClose: afterOverlay }) : null;
const over = guided ? pageOver({
  enableTap,
  onClose() {
    back.closed();
    if (seaLost) {
      // The sea lost its graphics to the second picture. With the frame gone they can come back.
      lostTimer = setTimeout(() => {
        if (!seaLost) return;
        seaLost = false;
        heldFrom = null;
        failure(lostMessage);
      }, 5000);
      return;
    }
    releaseGame();
    if (tankFailed) tankClosed();
  },
  onMessage(data, close) {
    if (data?.type === "captain-hunt") {
      const id = speciesIdFrom(String(data.id));
      if (id !== null) setPick(id);
      close();
    } else if (data?.type === "captain-tank-lost") {
      tankFailed = true;
      close();
    }
  },
}) : null;
const lostMessage = "화면 연결이 끊겼어요. 다시 열면 노트 기록을 이어갈 수 있어요.";
function tankClosed() {
  tankFailed = false;
  say("수조를 열 수 없어요.", 3);
  noticeUntil = tipUntil;
}
const boatReturn = guided ? boatButton() : null;
const tools = guided ? document.createElement("div") : null;
const tankTool = guided ? toolButton("guide-tank", "tank") : null;
const noteTool = guided ? toolButton("guide-note-open", "note") : null;
const giftDue = () => guided && (!!record.awaitingBoard || needsGift(record));
// The same scene with a greeting that fits a captain still in the water.
const greeted = (scene, first) => ({ ...scene, lines: [[scene.lines[0][0], scene.lines[0][1], first], ...scene.lines.slice(1)] });
function guideState() {
  return {
    record, chapters: !!compare, note: compare?.progress, crevices: compare?.crevices, restore: restore?.progress,
    farDone, carried: outing.count, full: outing.full, has: outing.fish.map(f => f.s), nextId: chart.next,
    pick: guideSaved.pick, returns: guideSaved.returns, homing,
  };
}
const afloatStages = ["diving", "surfacing", "transfer", "choice", "redive", "ferrying"];
const boatStages = ["ready", "deck", "jumping", "boarding", "result"];
function refreshGuide(now = false) {
  if (!guided || !world || stage === "lost") return;
  const stamp = performance.now();
  if (!now && stamp < guideDue) return;
  guideDue = stamp + 200;
  if (guideSaved.pick != null && outing.has(guideSaved.pick)) guideSaved = guideMemo.save({ ...guideSaved, pick: null });
  guide = guideFor(guideState());
  // Held under a card or the notebook, the captain is still where the dive stopped.
  const afloat = afloatStages.includes(stage === "rest" ? pausedStage : stage);
  strip.hidden = !cover.hidden || stage === "rest" || !(afloat || boatStages.includes(stage)) || !!duel || !!chapterChase?.active ||
    !!restore?.active || !!compare?.active || (stage === "ready" && !$("intro-info").hidden);
  strip.render(guide, stage === "diving");
  const caption = afloat
    ? "제주 · " + placeName(locked ? Math.max(FOREST_EDGE + .001, player.z) : player.z, !locked, player.x)
    : "";
  // On the boat the strip stands alone: the deck never named its place.
  if ($("mode-caption").textContent !== caption) $("mode-caption").textContent = caption;
  chart.goal(guideLabel(guide));
  $("surface-choice").classList.toggle("stay", guide.boat !== "now");
  const voyage = $("far-voyage");
  if (voyage) {
    const main = guide.id === "far" && !voyage.hidden;
    voyage.classList.toggle("primary", main);
    voyage.classList.toggle("quiet", !main);
    $("start").classList.toggle("primary", !main);
  }
  redrawAfterPhoto();
}
function setPick(id) {
  guideSaved = guideMemo.save({ ...guideSaved, pick: id });
  homing = false;
  refreshGuide(true);
}
function cancelGuide() {
  if (homing) homing = false;
  else guideSaved = guideMemo.save({ ...guideSaved, pick: null });
  refreshGuide(true);
}
// Where the task points: the chart draws `chart`, the strip's arrow turns to x and z.
const fieldAims = [
  { kind: "point", ...crevices[0] },
  { kind: "point", x: meadow.x, z: meadow.z },
  { kind: "area", x: coralSite.x - 3, z: coralSite.z + 1.5, rx: 10, rz: 7 },
  { kind: "point", x: denSite.x - 2, z: denSite.z + 2, rx: 9, rz: 7 },
];
const placeAims = memoPlaces.map(p => ({ kind: "point", id: p.id, x: p.x, z: p.z }));
const buoyAim = { kind: "buoy" }, boatAim = { kind: "boat" };
function taskAim() {
  const t = guide?.target;
  if (!t) return null;
  if (t.kind === "buoy" || t.kind === "boat") {
    const b = guideBuoy();
    return { x: b.x, z: b.z, chart: t.kind === "buoy" ? buoyAim : boatAim };
  }
  if (t.kind === "fish") {
    const p = whereIs(t.id) ?? habitatOval(t.id);
    return { x: p.x, z: p.z, chart: t };
  }
  if (t.kind === "area") {
    const oval = habitatOval(t.id);
    return { ...oval, chart: null };
  }
  let aim = null;
  if (t.kind === "places") {
    for (const p of placeAims) if (t.left.includes(p.id) && (!aim || dist(player, p) < dist(player, aim))) aim = p;
  } else if (t.kind === "memo") {
    const hole = t.index === 0 && compare?.crevice(player);
    aim = hole ? { kind: "point", x: hole.x, z: hole.z } : fieldAims[t.index];
  }
  else if (t.kind === "sites") aim = restore?.target(player);
  return aim ? { ...aim, chart: aim } : null;
}
// After a minute without progress the arrow and the chart mark grow; after two, grandpa's own hint.
function tellTask() {
  const t = guide?.target;
  if (t?.id != null && (t.kind === "fish" || t.kind === "area") && typeof t.id === "number") {
    const hint = species[t.id]?.hint;
    if (!hint || hinted.has(t.id) || !outing.canJoin(t.id)) return;
    hinted.add(t.id);
    pendingHints.delete(t.id);
    card($("white-radio"), hint);
    radioUntil = time + MEMO_SECONDS;
  } else if (t?.kind === "memo") chapterRadio(fieldHints[t.index]);
  else if (t?.kind === "sites") tellUntil = time + 8;
}
function guideCues(diving) {
  if (!guide) return undefined;
  routeShown = guide.target?.kind === "buoy" && (diving || stage === "surfacing");
  const key = guide.id + "|" + (guide.count?.[0] ?? "") + "|" + outing.count;
  if (key !== stuckKey || !diving || time < stuckSince) {
    stuckKey = key;
    pointing = true;
    stuckSince = time;
    told = false;
  }
  const waited = time - stuckSince, aim = diving && !duel ? taskAim() : null;
  const urge = !!aim && waited >= STUCK.point;
  if (!told && waited >= STUCK.tell && !duel && time >= radioUntil) {
    told = true;
    tellTask();
  }
  const show = !duel && !chapterChase?.active && (stage === "deck" || diving);
  if (tools.hidden === show) tools.hidden = !show;
  const boatNow = show && diving && guide.boat === "now";
  if (boatReturn.hidden === boatNow) boatReturn.hidden = !boatNow;
  if (!aim) {
    strip.point(null);
    return null;
  }
  // Gone within 4, back beyond 6, and quiet while a fish is being followed.
  const inside = aim.rx ? ((player.x - aim.x) / aim.rx) ** 2 + ((player.z - aim.z) / aim.rz) ** 2 < 1
    : dist(player, aim) < (aim.reach ?? (pointing ? 4 : 6));
  pointing = !inside;
  if (inside || (trackingTime > 0 && runsFast(tracked) && dist(player, tracked.node.position) < FOLLOW_TRACK.lost)) strip.point(null);
  else {
    const from = world.project(player), to = world.project({ x: aim.x, y: player.y, z: aim.z });
    strip.point(Math.atan2(to.x - from.x, from.y - to.y), aim.rx ? null : dist(player, aim), urge);
  }
  return urge && aim.chart ? { ...aim.chart, urge } : aim.chart;
}
// Overlays stop the dive where it is. On the boat nothing needs stopping.
function holdGame() {
  if (duel || $("talk").open || !world) return null;
  if (stage === "rest" && heldFrom) return heldFrom;
  if (stage === "ready" || stage === "result") return heldFrom = stage;
  const from = stage;
  pause();
  if (stage !== "rest") return null;
  $("rest").hidden = true;
  return heldFrom = from;
}
function releaseGame() {
  const from = heldFrom;
  heldFrom = null;
  if (from && from !== "ready" && from !== "result" && stage === "rest") resume();
}
function pressGuide() {
  if (!guide || !world) return;
  if (guide.talk) hearGuide();
  else openCard();
}
function openCard() {
  const from = holdGame();
  if (!from) return;
  refreshGuide(true);
  const water = from === "diving", actions = [];
  if (water && guide.boat === "panel") actions.push([guideWords.boat, () => { releaseGame(); returnToBoat(); }, false, "boat"]);
  if (water && wentOut && !["buoy", "boat"].includes(guide.target?.kind)) {
    actions.push([guideWords.buoy, () => { homing = true; releaseGame(); refreshGuide(true); }, false, "buoy"]);
  }
  if (water || from === "deck") actions.push([guideWords.chart, () => { heldFrom = null; chart.open(); }]);
  const voyage = $("far-voyage"), leaving = !water && !!voyage && !voyage.hidden && (["far", "free"].includes(guide.id) || !!guide.later);
  if (leaving) actions.push([voyage.textContent, () => { location.href = voyage.href; }, guide.id === "far"]);
  actions.push([guideWords.go, releaseGame, !leaving || guide.id !== "far"]);
  back.opened(() => guideBox.close());
  guideBox.show(guide, actions);
  redrawAfterPhoto();
}
function pastList() {
  const far = restorePlan && !restoreTrial && compare?.ended ? farStore(recordStorage, {}).read() : null;
  return pastTalks({ record, note: compare?.progress, restore: restore?.progress, far }).map(pastEntry);
}
function openNote() {
  const from = holdGame();
  if (!from) return;
  refreshGuide(true);
  back.opened(() => noteBook.close());
  noteBook.show({
    guide, pages: compare?.pages() ?? [], talks: pastList(),
    cards: species.map((s, id) => ({ id, name: s.name, got: record.counts[id] > 0 })),
    total: record.counts.filter(Boolean).length + "/" + species.length,
    onCard: id => openTank(id),
    // Seeing a talk again changes no record: it only plays and returns to the notebook.
    onTalk({ scene }) {
      const deck = heldFrom === "ready";
      if (deck) showIntro(false);
      talk(scene, () => {
        if (deck) showIntro(true);
        openNote();
      });
    },
  });
  redrawAfterPhoto();
}
function tankAddress(id, embed) {
  const params = new URLSearchParams();
  if (habitsTrial) params.set("habitsTrial", "1");
  if (restoreTrial) for (const [name, value] of urlQuery) params.set(name, value);
  if (embed) params.set("embed", "1");
  if (id != null) params.set("card", id);
  return params.size ? "tank.html?" + params : "tank.html";
}
function openTank(id) {
  const from = holdGame();
  if (!from) return;
  if (from === "ready" || from === "result") {
    heldFrom = null;
    location.href = tankAddress(id, false);
    return;
  }
  back.opened(() => over.close());
  over.show(tankAddress(id, true), guideWords.tank);
}
function hearGuide() {
  if (!guided || !world || $("talk").open || duel || restore?.active || compare?.active) return;
  // Another tab may already have heard it.
  if (stage !== "rest") record = readRecord();
  compare?.sync();
  refreshGuide(true);
  const kind = guide?.talk;
  if (!kind) return;
  const chapterFour = !["gift", "request", "debrief"].includes(kind);
  if (stage === "ready" || stage === "result") {
    if (kind === "gift") beginGift(stage);
    else if (chapterFour) readyRestoration();
    else if (stage === "ready") readyOnDeck();
    else resultOnDeck([]);
    return;
  }
  if (!["deck", "diving", "choice"].includes(stage)) return;
  if (kind === "gift") {
    beginGift(stage, stage !== "deck");
    return;
  }
  if (chapterFour && !["found", "report", "promise"].includes(kind)) {
    restore?.board();
    return;
  }
  pause();
  if (stage !== "rest") return;
  $("rest").hidden = true;
  const done = () => {
    syncChapterButtons();
    afterTalk();
  };
  if (kind === "request") compare.ask(done);
  else if (kind === "debrief") compare.back(syncChapterButtons, { first: guideWords.afloat.debrief, afterNote: afterTalk });
  else if (!restore.hear(done)) done();
}
function afterTalk() {
  const from = pausedStage;
  resume();
  refreshGuide(true);
  if (from === "choice" && stage === "choice") chooseSurface(false);
}
// The sea beyond the kelp opens where the captain is, with whatever the bubble holds.
function openSea() {
  locked = duelStudy && !seaOpen(record);
  outing.capacity = tripSize(record);
  if (boatRoute) boatRoute.locked = locked;
  chart.start(record, player, locked, world.portrait);
  for (const f of outing.fish) chart.joined(f.s, player, world.portrait, outing.full);
  updateCount();
}
// A short cut home. The bubble's fish reach the bowl at once, so a reload on the way loses none of them.
function returnToBoat() {
  if (stage !== "diving" || duel || crossing) return;
  if (outing.count) {
    outing.unload(time);
    for (let next; (next = outing.arrive(record, Infinity));) saveRecord(next);
    updateCount();
    loadChapter();
  }
  homing = false;
  stage = "ferrying";
  crossing = BOAT.crossing;
  clearInput();
  $("pause").hidden = true;
}
function boardFromSea() {
  dock = guideBuoy();
  boatRoute.reset(locked, dock);
  routeShown = false;
  homeDwell = 0;
  shot = tracked = null;
  trackingTime = 0;
  world.bubble.visible = world.radar.visible = false;
  landing = world.captain.kid ? RETURN.breath : 0;
  player = waitingPlace();
  stage = "boarding";
  world.follow(player, 0, true);
  audio.cue("dock");
}
function readyRestoration() {
  if (!world || !restorePlan || !compare?.ended) return;
  restore ??= createRestore({ mode: restorePlan, storage: recordStorage, talk, enableTap, hud: $("hud"),
    audio, world, showNote: compare.showNote, flash: flashPhoto, camera: compare, stop: clearInput, jobs: nearJobs() });
  showGarden();
  if (stage === "result") resultActions();
  if (restore.waitsOnDeck) {
    clearInput();
    restore.board();
  }
}
// Kelp stands where the captain gathered urchins with the haenyeo.
function showGarden() {
  const { total } = urchinStore(recordStorage).read();
  if (total) {
    garden ??= kelpGarden(world);
    garden.set(total);
  }
  // The forest he looks after stands in his own sea only, never in a chapter done again.
  if (sessionOnly) return;
  const kept = forestStore(recordStorage).read();
  if (!forest && !grownCount(kept)) return;
  forest ??= kelpForest(world);
  forest.set(kept);
}
function loadChapter() {
  if (!chapterMode || compare || (!chapter && !collectedAll(record))) return;
  compare = createCompare($("hud"), talk, enableTap, chapter, startMemo, {
    fixture: restoreTrial, restoreNote: () => {
      const page = restore?.note();
      return page && { ...page, far: farNotePage(recordStorage, restoreTrial), forest: sessionOnly ? null : forestNotePage(recordStorage) };
    },
  });
  // The button can come up under a finger that is steering. Only the stick's drawing moves aside,
  // and once more when the button has grown to its full size.
  const aside = () => { if (stickTouch && !stick.hidden) placeStick(); };
  new ResizeObserver(aside).observe($("photo-button"));
  $("photo-button").addEventListener("animationend", aside);
  const addButton = (id, anchor) => {
    const button = document.createElement("button");
    button.id = id;
    button.className = "quiet chapter-note-button";
    button.type = "button";
    button.textContent = chapter ? "노트" : "달라진 바다";
    button.hidden = true;
    button.onclick = compare.showNote;
    enableTap(button);
    $(anchor).after(button);
  };
  addButton("open-chapter-note", "open-book");
  const voyage = document.createElement("a");
  voyage.id = "far-voyage";
  voyage.className = "quiet chapter-note-button";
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
  gather.className = "quiet chapter-note-button";
  gather.href = restoreTrial ? "urchin.html?try=1" : "urchin.html";
  gather.hidden = true;
  gather.append("성게 거두기", document.createElement("i"));
  gather.lastChild.textContent = "새로";
  enableTap(gather);
  voyage.before(gather);
  // The forest of the white rock, to look after for as long as he likes once chapter four is over.
  const tend = document.createElement("a");
  tend.id = "forest-call";
  tend.className = "quiet chapter-note-button";
  tend.href = "forest.html";
  tend.hidden = true;
  tend.append("감태숲", document.createElement("i"));
  tend.lastChild.textContent = "새로";
  enableTap(tend);
  voyage.before(tend);
  syncChapterButtons();
}
function syncChapterButtons() {
  if (!compare) return;
  $("open-chapter-note").hidden = !compare.reported;
  const voyage = restorePlan && farAddress(recordStorage, restoreTrial);
  for (const link of [$("far-voyage"), $("result-voyage")]) {
    link.hidden = !voyage;
    if (voyage) link.href = voyage;
  }
  farDone = !!voyage && voyage.includes("revisit");
  const gather = $("urchin-call");
  gather.hidden = !restorePlan || !compare.ended || !urchinOpen(restore?.progress ?? restoreStore(recordStorage, restorePlan).read());
  gather.lastChild.hidden = urchinStore(recordStorage).read().rounds > 0;
  const tend = $("forest-call");
  tend.hidden = sessionOnly || !restorePlan || !compare.ended || !forestOpen(restore?.progress ?? restoreStore(recordStorage, restorePlan).read());
  if (!tend.hidden) tend.lastChild.hidden = forestStore(recordStorage).read().visits > 0;
  refreshGuide(true);
  if (stage === "result") resultActions();
}
function readyOnDeck() {
  // Another tab may have heard a talk since this page read its records.
  if (guided && stage === "ready") {
    record = readRecord();
    compare?.sync();
  }
  // A talk that was missed on the water is heard here, whatever page load brought the captain back.
  if (giftDue()) {
    beginGift("ready");
    return;
  }
  if (compare?.needsRequest) {
    showIntro(false);
    compare.ask(readyOnDeck);
    return;
  }
  if (guided && compare?.needsDebrief) {
    showIntro(false);
    compare.back(syncChapterButtons, { afterNote: readyOnDeck });
    return;
  }
  showIntro(true);
  measureIntro();
  $("start").focus({ preventScroll: true, focusVisible: false });
  if (compare?.needsEnding) compare.end(() => { syncChapterButtons(); readyRestoration(); });
  else readyRestoration();
}
function resultOnDeck(newSpecies) {
  showResult(newSpecies);
  if (compare?.needsRequest) compare.ask(() => resultActions().focus({ preventScroll: true }));
  else if (compare?.needsDebrief) compare.back(syncChapterButtons);
  else if (compare?.needsEnding) compare.end(() => { syncChapterButtons(); readyRestoration(); });
  else readyRestoration();
}
// Fetch and decode during world loading, before the first line can be opened.
const artReady = duelStudy && !chaseTest ? Promise.all(Object.values(portraits).flatMap(({ name, ...poses }) =>
  Object.values(poses).map(src => {
    const image = new Image();
    image.src = src + "?v=kid45";
    return image.decode().catch(() => {}); // Text and both buttons still work offline.
  }))) : null;
const giftTrial = textTrial === "gift" && record.awaitingBoard;
const cover = $("entrance");
function layoutCover() {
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
function closeCover() {
  cover.hidden = true;
  $("reef").inert = false;
}
if (entry.cover && !giftTrial && !(habitsTrial && query.has("deck"))) {
  cover.hidden = false;
  $("reef").inert = true;
  $("entry-sea").src = "entry-sea.webp?v=kid45";
  $("entry-title").src = "entry-title.webp?v=kid45";
  layoutCover();
  const observer = new ResizeObserver(layoutCover);
  observer.observe(cover);
  $("embark").onclick = async () => {
    $("embark").classList.add("leaving");
    $("embark").disabled = true;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const fade = cover.animate([{opacity: 1}, {opacity: 0}], { duration: 500, easing: "ease-in-out" });
      await fade.finished;
    }
    observer.disconnect();
    closeCover();
    if (stage !== "ready") return;
    if (guided) record = readRecord();
    if (giftDue() || needsGift(record)) beginGift("ready");
    else if (duelStudy && needsOpening(record)) {
      showIntro(false);
      talk(opening, () => {
        saveRecord(remember(readRecord(), "opening"));
        readyOnDeck();
      });
    } else readyOnDeck();
  };
}
document.documentElement.classList.remove("entry-loading");
let introFrame = null, deckStart = 0;
function measureIntro() {
  if (!duelStudy || $("intro").hidden) return;
  const {width, height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const info = $("intro-info").getBoundingClientRect();
  const actions = $("intro-actions").getBoundingClientRect();
  const side = matchMedia("(orientation: landscape) and (max-height: 480px)").matches;
  const area = side
    ? {left: Math.max(info.right, actions.right), right: $("intro").getBoundingClientRect().right,
        top: 0, bottom: height, side}
    : {left: 0, right: width, top: $("intro-info").hidden ? $("intro").getBoundingClientRect().top : info.bottom, bottom: actions.top};
  introFrame = {width, height, weight: 1, ...fitIntro(width, height, area)};
  if (world && stage === "ready") world.follow(player, 0, true, introFrame);
}
if (duelStudy) {
  $("reef").classList.add("duel-study");
  showIntro(true);
  const observer = new ResizeObserver(measureIntro);
  for (const id of ["intro", "intro-info", "intro-actions"]) observer.observe($(id));
  $("home-text").onclick = () => {
    if (stage === "diving" && !duel) routeShown = !routeShown;
  };
  const map = $("big-map");
  $("open-map").onclick = () => {
    if (duel || (stage !== "deck" && stage !== "diving")) return;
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
  $("intro-info").hidden = !entry.info;
  if (!entry.info) $("intro").setAttribute("aria-labelledby", "start");
  card($("white-memo"), story.white);
  $("white-memo").after($("white-radio"));
  card($("white-radio"), story.question);
  for (const id of ["start", "pause", "resume", "home-text", "again", "open-book", "tank-link"])
    enableTap($(id));
  $("bait-stock").hidden = !baitOn;
  $("tank-link").hidden = chapter || chaseTest;
  if (!chaseTest) bindSettings($("open-settings"), $("settings"), () => {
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
      if (world && stage === "ready") draw(0);
    },
  });
  if (guided) {
    const toggle = review.onclick;
    if (toggle) review.onclick = () => {
      $("settings").close();
      toggle();
    };
  }
  if (!review.hidden) {
    enableTap(review);
    // Restoring this document from the tank can bypass entryPlan entirely.
    window.addEventListener("pageshow", e => {
      if (e.persisted && !entry.info && !$("intro-info").hidden) review.click();
    });
  }
  $("shoal-link").hidden = $("catch-link").hidden = true;
  $("open-book").textContent = "수조와 노트 보기";
  $("open-book").hidden = chapter;
  if (guided) {
    $("reef").classList.add("guided");
    $("mode-caption").textContent = deckName;
    const row = document.createElement("div"), deckNote = dress(document.createElement("button"), "note");
    row.className = "guide-deck";
    deckNote.type = "button";
    deckNote.id = "deck-note";
    deckNote.onclick = openNote;
    enableTap(deckNote);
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
  } else $("with").hidden = false;
  loadChapter();
  if (restoreTrial) $("tank-link").href = "tank.html?" + urlQuery;
  if (habitsTrial) $("tank-link").href = "tank.html?habitsTrial=1";
  $("open-tank").hidden = true;
}
if (comparing) $("start").parentElement.classList.remove("single");
else $("again").textContent = "다시 잠수하기";
const idleTip = () =>
  duelStudy ? "물고기가 부채꼴 안에 들도록 몸을 돌려요." : mode === "bubble"
    ? "물고기가 갈 곳을 톡 눌러요."
    : isSector(mode)
      ? "자리돔이 갈 쪽으로 몸을 돌려 부채꼴 안에 두세요."
      : "한 마리를 원 안에 두고 따라가요.";
// Use a separate flag so a lesson never changes the journey or its save schema.
let explainedTurn = false;
function firstTurnTip() {
  if (explainedTurn || record.runs || record.counts.some(Boolean)) return false;
  explainedTurn = true;
  const flag = key + "-turn-tip";
  try {
    if (recordStorage().getItem(flag)) return false;
    recordStorage().setItem(flag, "1");
  } catch { /* Keep the once-per-page fallback when storage is unavailable. */ }
  return true;
}
function clearInput() {
  releaseHold();
  if (stickTouch && canvas.hasPointerCapture(stickTouch.id)) canvas.releasePointerCapture(stickTouch.id);
  stickTouch = null;
  held = null;
  pointerX = pointerZ = 0;
  keys.clear();
  stick.hidden = true;
  $("duel-controls").hidden = !duelStudy || stage !== "diving";
  if (duelStudy) stick.firstElementChild.style.transform = "";
  $("reticle").hidden = true;
}
function draw(dt) {
  const size = giftNext ? giftScale(growth ?? 0) : !locked && record.giftSeen ? LARGE : 1;
  // Keep the input gate, the jump and the cut to the seat on their original clocks.
  if (CAPTAIN.model === "kid") {
    if (stage === "gift" && giftAfloat) seal = 1;
    else if (stage === "gift") {
      // A fifth species can trigger the radio while the old film is still receding.
      const delay = giftNext === "result" ? SEAL_SECONDS - RETURN.seated : 0;
      seal = giftTime < delay ? (delay - giftTime) / SEAL_SECONDS
        : Math.min(1, (giftTime - delay) / GIFT_SEAL_SECONDS);
    } else if (stage === "deck" || stage === "jumping") {
      seal = Math.min(1, seal + dt / SEAL_SECONDS);
    } else if (stage === "boarding" && player.returnStage === "seated") {
      seal = 1 - (landing - BOAT.board + RETURN.seated) / SEAL_SECONDS;
    } else if (stage === "ready") {
      seal = Math.max(0, seal - dt / SEAL_SECONDS);
    } else if (stage !== "result" && stage !== "rest") seal = 1;
  }
  const pressure = stage === "diving" && !duel && !chaseTest ? edgeFrame(edgeHit, time) : null;
  const pose = restore?.reach(player) ?? (compare?.shining ? { ...player, shining: true } : player);
  player.lean = world.captain.body?.offset; // kept up to date by the draw below
  world.draw(pose, time, dt, locked, size, tremble(player.turnLeft), boatRoute, seal, pressure, restore?.revealBed);
  if (splash) {
    const dizzy = world.animals.find(f => f.grouper && !f.caught && f.grouper.daze > .05);
    const g = dizzy?.grouper, reach = reefSizes[GROUPER_ID].front * .7;
    splash.draw(dt, g && { x: g.x + Math.sin(g.heading) * reach, y: g.y, z: g.z + Math.cos(g.heading) * reach, amount: g.daze }, time);
  }
}
// `afloat`: heard beside the buoy or in mid-water, the captain stays where they are.
function beginGift(next, afloat = false) {
  giftNext = next;
  giftAfloat = afloat;
  giftTime = 0;
  stage = "gift";
  clearInput();
  showIntro(false);
  $("hud").hidden = true;
  $("pause").hidden = true;
  growth = null;
  talk(afloat ? greeted(giftCall, guideWords.afloat.gift) : giftCall, endGift, index => {
    $("talk").classList.toggle("reveal", index === 5);
    if (index === 5) {
      // Even rapid taps should reveal a complete small bubble before it grows.
      giftTime = Math.max(giftTime, GIFT_SEAL_SECONDS + SEAL_SECONDS);
      growth = GIFT_HOLD;
    }
  });
}
function endGift() {
  if (stage !== "gift") return;
  const heard = { ...readRecord(), giftSeen: true };
  delete heard.awaitingBoard;
  saveRecord(heard);
  const afloat = giftAfloat;
  stage = giftNext;
  giftNext = null;
  giftAfloat = false;
  if (afloat) {
    openSea();
    $("hud").hidden = $("pause").hidden = false;
    last = performance.now();
    clearInput();
    refreshGuide(true);
    if (stage === "choice") chooseSurface(false);
    else canvas.focus({ preventScroll: true });
    return;
  }
  locked = duelStudy && !seaOpen(record);
  player = onDeck(dock, time, BOAT.inflate);
  // The chart names the next fish beyond the kelp at once, on the deck as in the water.
  if (guided) openSea();
  world.follow(player, 0, true);
  draw(0);
  $("pause").hidden = true;
  if (stage === "result") resultOnDeck();
  else if (stage === "deck") {
    $("hud").hidden = $("pause").hidden = false;
    clearInput();
    canvas.focus({ preventScroll: true });
  } else {
    giftWorn = BOAT.inflate;
    readyOnDeck();
  }
}
function start(choice, fromHome = false) {
  if (!world || restore?.active) return;
  // A fish chosen from its card already has the boat waiting at its own buoy.
  fromHome = (guideSaved.pick == null && restore?.departFromHome()) || fromHome;
  port?.hide();
  mode = choice;
  shownReach = DUEL_REACH;
  shownAngle = DUEL_SEARCH_ANGLE;
  if (duelStudy) world.setRangeMode(mode, DUEL_REACH, shownAngle);
  else world.setRangeMode(mode);
  if (!guided) $("mode-caption").textContent =
    "캡틴 다이브 · " + (comparing ? modeNames[mode] : "제주");
  lastTrackPlace = null;
  tracked = null;
  trackingTime = 0;
  world.radar.visible = false;
  if (duelStudy) {
    duel = opponent = null;
    baitStock = DUEL.baitPerDive;
    $("bait-count").textContent = baitStock + "개";
    $("duel-controls").hidden = true;
    $("duel-meter").hidden = true;
  }
  $("track-meter").hidden = true;
  $("home-text").hidden = true;
  chapterChase?.reset();
  stage = duelStudy ? "deck" : "diving";
  followTipUntil = 0;
  cutTold = false;
  chaseUntil = 0;
  pushed = false;
  // Continue the wave and idle clocks across the tap. Count the original
  // inflation interval from the tap itself, however long the menu was open.
  deckStart = duelStudy && !$("intro").hidden ? time : 0;
  time = deckStart;
  noticeUntil = 0;
  wentOut = false;
  breathTipUntil = turnTipUntil = 0;
  $("breath-tip").hidden = true;
  homeDwell = landing = 0;
  routeShown = homing = false;
  heldFrom = null;
  stuckKey = "";
  shot = null;
  record = readRecord();
  if (guided) guideSaved = guideMemo.read();
  locked = duelStudy && !seaOpen(record);
  if (resumeBerth && (fromHome || locked)) saveBerth(0);
  launchDock = dock = fromHome ? HOME : savedBerth(record);
  $("place").textContent = duelStudy ? berthName(dock) : "감태 해안";
  boatRoute?.reset(locked, dock);
  hinted.clear();
  pendingHints.clear();
  radioUntil = memoUntil = edgeUntil = 0;
  edgeHit = null;
  hitStop = hitWait = 0;
  clearInput();
  outing = new Outing(tripSize(record));
  $("surface-choice").hidden = true;
  lastJoined = -Infinity;
  lesson = null;
  player = duelStudy ? onDeck(dock, time) : beachStart();
  const quick = cliffTrial && !locked;
  if ((edgeTrial && locked) || quick) {
    const up = quick && cliffTrial === "up";
    const z = quick ? zAt(up ? 105 : 92) : FOREST_EDGE + 2.4;
    const x = quick && cliffTrial === "left" ? -22 : 0;
    player = { ...newSwimmer(), x, y: -routeDepth(z,x), z, heading: up ? Math.PI : 0, air: 1 };
    // A cliff trial starts after the offshore crossing, with the boat already there.
    if (quick) boatRoute.follow(player, 20);
    introFrame = null;
    stage = "diving";
    $("duel-controls").hidden = false;
  }
  if (startMemo) {
    const [x, z] = trialStarts[startMemo - 1];
    player = { ...newSwimmer(), x, z, y: -routeDepth(z, x), air: 1 };
    stage = "diving";
    wentOut = true;
    introFrame = null;
    $("duel-controls").hidden = false;
    boatRoute?.follow(player, 20);
  }
  world.bubble.visible = false;
  for (const f of world.animals) {
    if (f.gurnard) f.gurnard = newGurnard(f.e, f.node.userData.footY);
    if (f.catshark) f.catshark = newCatshark(f.e, f.node.userData.bellyY);
    if (f.stingray) f.stingray = newStingray(f.e, f.node.userData.bellyY);
    if (f.lionfish) f.lionfish = newLionfish(f.e);
    const p = f.gurnard?.position ?? f.catshark?.position ?? f.stingray?.position ?? f.lionfish?.position ?? fishPlace(f.e, 0, terrain);
    f.node.position.set(p.x, p.y, p.z);
    f.patrol = newPatrol();
    f.grouper = f.s === GROUPER_ID && isHoldDuel(f) ? newGrouper(f.e) : null;
    f.den = f.grouper ? denView(f.grouper) : null;
    f.chased = false;
    f.retreatY = 0;
    f.fleeLeft = 0;
    f.dodge = { x: 0, z: 0 };
    f.node.scale.copy(f.baseScale);
    f.caught = false;
    f.orb = f.bowlSlot = null;
    f.heading = Math.atan2(
      Math.cos(f.e.phase) * f.e.radiusX,
      -Math.sin(f.e.phase) * f.e.radiusZ,
    );
    if (f.gurnard || f.lionfish) f.heading = p.heading;
    if (f.grouper) {
      f.heading = f.grouper.heading;
      f.node.position.copy(f.grouper);
    }
    if (f.catshark) {
      f.heading = p.heading;
      f.node.userData.setTurn(f.catshark.turn);
    }
    f.node.rotation.set(0, f.heading, 0, "XYZ");
  }
  showIntro(false);
  $("rest").hidden = $("result").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  updateCount();
  last = performance.now();
  world.follow(player, 0, true, introFrame);
  chart?.start(record,player,locked,world.portrait);
  draw(0);
  if ((edgeTrial && locked) || quick || startMemo) tipUntil = 0;
  else say(entryTip, 2);
  refreshGuide(true);
  if (duelStudy) cues();
  audio.unlock();
  canvas.focus({ preventScroll: true });
  if (duelStudy && (needsGift(record) || giftDue())) beginGift("deck");
}
function nearestFish(distance, measure, canTrack = () => true) {
  let best = null;
  for (const fish of world.animals) {
    if (fish.caught || fish.fleeLeft > 0 || fish.den?.elapsed || (duelStudy && !canMeet(fish.s))) continue;
    if (!canTrack(fish)) continue;
    const d = measure(fish.node.position, fish);
    if (d < distance) {
      best = fish;
      distance = d;
    }
  }
  return best;
}
function launch(x, y) {
  if (stage !== "diving" || shot || time - lastJoined < 0.12) return;
  if (waterPose(player.x, player.z) < 0.97) return;
  // Depth assistance leaves the horizontal aim in the player's hands.
  const layer = nearestFish(Math.min(90, canvas.clientWidth * 0.22), (p) => {
    const screen = world.project(p);
    return Math.hypot(screen.x - x, screen.y - y);
  });
  const target = world.aimAt(x, y, layer?.node.position.y ?? player.y);
  if (!target) return;
  const origin = { x: player.x, y: player.y + 0.05, z: player.z };
  const dx = target.x - origin.x,
    dz = target.z - origin.z,
    length = Math.hypot(dx, dz);
  if (length < 0.16) {
    say("물고기가 헤엄쳐 갈 곳을 겨냥해요.", 2);
    return;
  }
  const limit = Math.min(length, RANGE);
  shot = {
    origin,
    dx: dx / length,
    dz: dz / length,
    dy: (target.y - origin.y) / length,
    limit,
    progress: 0,
    x: origin.x,
    y: origin.y,
    z: origin.z,
  };
  const orb = world.bubble;
  orb.visible = true;
  orb.scale.setScalar(0.19);
  orb.position.set(origin.x, origin.y, origin.z);
  audio.cue("shot");
  if (length > RANGE + 0.3) say("물방울의 사거리까지 조금 더 다가가요.", 2.5);
}
function miss(message) {
  shot = null;
  world.bubble.visible = false;
  say(message || "빗나갔어요. 물고기가 갈 곳을 조금 앞서 겨냥해요.", 2.3);
  audio.cue("miss");
}
function updateCount() {
  // The strip counts the task; this only says how many swim alongside right now.
  $("count").textContent = guided ? outing.count + "마리"
    : duelStudy ? outing.count + "/" + outing.capacity + "마리" : new Set(outing.fish.map(f=>f.s)).size + "종";
  if (guided) $("with").hidden = !outing.count;
}
function capture(f) {
  if (!outing.join(f,time,duelStudy)) return;
  if (duelStudy) f.node.rotation.order = "YXZ";
  lastJoined = time;
  chart?.joined(f.s,player,world.portrait,outing.full);
  refreshGuide(true);
  if (!duelStudy && outing.count === 1) {
    routeShown = true;
    $("home-text").hidden = false;
  }
  updateCount();
  say(caughtText(species[f.s]), outing.full ? 1.25 : 3.5);
  noticeUntil = tipUntil;
  world.bubble.visible = false;
  shot = null;
  audio.cue("impact");
}
function moveShot(dt) {
  const orb = world.bubble;
  if (!shot) return;
  const a = { x: shot.x, y: shot.y, z: shot.z };
  shot.progress = Math.min(shot.limit, shot.progress + dt * 8.0);
  shot.y = shot.origin.y + shot.dy * shot.progress;
  shot.x = shot.origin.x + shot.dx * shot.progress;
  shot.z = shot.origin.z + shot.dz * shot.progress;
  const blocked = cliffs.some(
    ([x, z, rx, rz, h]) =>
      ((shot.x - x) / rx) ** 2 + ((shot.z - z) / rz) ** 2 < 0.9 &&
      shot.y < bottom(x, z) + h,
  );
  if (blocked) {
    miss("물방울이 바위에 닿았어요. 옆으로 돌아가 봐요.");
    return;
  }
  orb.position.set(shot.x, shot.y, shot.z);
  const f = closestHit(a, shot, world.animals);
  if (f) {
    capture(f);
    return;
  }
  if (shot.progress >= shot.limit) {
    miss();
  }
}
function releaseHold() {
  const id = holdPointer;
  holdPointer = null;
  if (id !== null && holdButton.hasPointerCapture(id)) holdButton.releasePointerCapture(id);
  keys.delete("Space");
  holdButton.classList.remove("pressed");
}
function showBait() {
  $("bait-count").textContent = baitStock + "개";
  $("duel-bait").disabled = duel.baited || !baitStock;
  $("duel-bait").textContent = duel.baited ? "진정했어요" : baitStock ? "미끼 주기" : "미끼 없음";
}
function offerBait() {
  if (!baitOn || !duel || duel.baited || !baitStock) return;
  duel = baitDuel(duel, baitStock, makeDuelPlan(Math.random, duel));
  baitStock--;
  showBait();
}
function showFill(fill) {
  $("duel-fill").value = fill;
  $("duel-percent").textContent = Math.floor(fill * 100) + "%";
  $("wand-ring").setAttribute("stroke-dashoffset", 1 - fill);
  $("wand-tip").setAttribute("transform", "rotate(" + 360 * fill + ")");
}
// Before pressing, the button shows whether a win brings the fish or takes a photo.
function wandFace(camera) {
  $("wand-icon").setAttribute("href", camera ? "#icon-cam" : "#icon-a");
  holdButton.setAttribute("aria-label", camera ? "사진기 꾹 누르기" : "물방울 장치 꾹 누르기");
}
function beginDuel(fish) {
  if (stickTouch) {
    stickTouch.waitForLift = true;
    stick.hidden = true;
  }
  pointerX = pointerZ = 0;
  keys.clear();
  opponent = fish;
  fish.duelX = fish.node.position.x;
  fish.duelY = fish.node.position.y;
  fish.duelZ = fish.node.position.z;
  const burrow = species[fish.s].tell === "burrow";
  fish.refuge = burrow ? denPull(fish.grouper) : duelRefuge(fish.node.position);
  fish.shownSignal = 0;
  station = (fish.stingray && stingrayStation(fish.node.position, player)) || duelStation(fish.node.position, player);
  chase = species[fish.s].tell === "burrow"
    ? duelChase(station, fish.node.position, fish.refuge) : { x: 0, z: 0 };
  duel = newDuel(makeDuelPlan(Math.random, null, DUEL_PROFILES[species[fish.s].tell]));
  wandFace(duelStudy && photoOnly(record, fish.s));
  holdButton.disabled = false;
  $("duel-bait").hidden = !baitOn;
  $("duel-meter").hidden = false;
  showFill(0);
  showBait();
}
function endDuel(outcome) {
  if (!duel) return;
  const fish = opponent;
  duel = opponent = null;
  releaseHold();
  holdButton.disabled = true;
  wandFace(false);
  $("duel-bait").hidden = true;
  $("duel-meter").hidden = true;
  showFill(outcome === "caught" ? 1 : 0);
  world.bubble.visible = false;
  world.bubble.rotation.y = 0;
  world.stirSand(null, 0);
  fish.node.scale.copy(fish.baseScale);
  const retreatY = fish.node.position.y - fish.duelY;
  if (species[fish.s].tell !== "burrow") fish.node.rotation.y = fish.heading;
  fish.node.rotation.z = 0;
  fish.struggling = false;
  if (fish.grouper) {
    // It shakes free where the bubble left it, and makes for its den again.
    fish.heading = fish.node.rotation.y;
    releaseGrouper(fish.grouper, fish.node.position, fish.heading, player, outcome === "caught");
  } else fish.node.position.x = fish.duelX;
  if (fish.stingray) {
    fish.stingray.releaseLift = Math.max(0, retreatY / .92);
    fish.stingray.settle = .82;
    fish.stingray.tuck = 1;
  }
  if (outcome === "caught" && photoOnly(record, fish.s)) takePhoto(fish);
  else if (outcome === "caught") {
    capture(fish);
    lastTrackPlace = { x: player.x, z: player.z };
  } else {
    missed(fish);
    fish.fleeLeft = DUEL.fleeSeconds;
    if (outcome === "burst") audio.cue("miss");
    const subject = asSubject(species[fish.s].name);
    say(outcome === "burst" ? "물방울이 터졌어요! " + tells[species[fish.s].tell].lost :
      outcome === "timeout" ? "시간이 다 되어 " + subject + " 헤엄쳐 갔어요." :
        "너무 멀어져서 " + subject + " 헤엄쳐 갔어요.", 3.5);
    noticeUntil = tipUntil;
  }
}
function updateDuel(dt) {
  const pressing = holdPointer !== null || keys.has("Space");
  duel = advanceDuel(duel, pressing, dt);
  if (duel.outcome) {
    endDuel(duel.outcome);
    return;
  }
  // The same warning shows as inflation on the puffer, as thrashing on the
  // rock bream and as a dash for the nearest rock on the grouper.
  const signal = duelSignal(duel);
  const tell = species[opponent.s].tell;
  const size = tell === "puff" ? 1 + (DUEL.puffScale - 1) * signal : 1;
  if (tell === "shake") {
    // First cock to one side, then shake. Keep the cue distinct from the fast motion.
    const twist = duel.phase === "warning" ? Math.sin(Math.PI * signal) : 0;
    const thrash = duel.phase === "puffed" ? Math.sin(duel.elapsed * 36) : 0;
    opponent.node.rotation.y = opponent.heading + .85 * twist + .55 * thrash;
    opponent.node.rotation.z = .56 * twist + (duel.phase === "puffed" ? .3 * Math.sin(duel.elapsed * 29) : 0);
    opponent.node.position.x = opponent.duelX + 0.13 * thrash;
  }
  world.bubble.visible = true;
  world.bubble.position.copy(opponent.node.position);
  // The bubble swells with the puffer, trembles with the rock bream and is stretched by the grouper.
  world.bubble.scale.setScalar(
    (tell === "puff" ? 0.64 * size : tell === "shake" ? 0.86 + 0.07 * signal : 1.04) +
      0.12 * duel.fill,
  );
  if (tell === "burrow") {
    opponent.shownSignal += (signal - opponent.shownSignal) * blend(9, dt);
    const { refuge, duelX, duelY, duelZ } = opponent;
    // Never out of the bubble's reach, even with the captain held up by a rock.
    const room = pullRoom({ x: duelX, y: duelY, z: duelZ }, refuge, player);
    const pose = grouperRetreat({x:duelX,y:duelY,z:duelZ}, opponent.heading, room < refuge.travel ? { ...refuge, travel: room } : refuge,
      opponent.shownSignal, duel.elapsed, duel.fill);
    opponent.node.position.copy(pose);
    opponent.node.rotation.y = pose.heading;
    opponent.struggling = opponent.shownSignal > .1;
    world.bubble.position.copy(pose);
    world.bubble.rotation.y = pose.heading;
    world.bubble.scale.set(pose.radius, pose.radius, pose.length);
    world.stirSand({x:pose.x + refuge.x*.5,y:pose.y,z:pose.z + refuge.z*.5}, pose.travel*.5);
    opponent.node.scale.copy(opponent.baseScale).multiplyScalar(pose.scale);
  } else if (opponent.stingray) {
    const ray = opponent.stingray;
    opponent.shownSignal += (signal - opponent.shownSignal) * blend(11, dt);
    const { lift, height, sand } = stingrayDuelPose(opponent.shownSignal);
    ray.clock += dt;
    ray.lift = lift;
    ray.tuck = 1;
    opponent.node.position.y = opponent.duelY + height;
    world.bubble.position.copy(opponent.node.position);
    world.stirSand({ x: opponent.duelX, y: opponent.duelY + .16, z: opponent.duelZ }, sand, 1.55);
    opponent.node.scale.copy(opponent.baseScale).multiplyScalar(holdBubbleScale(opponent.s, 1, world.bubble.scale));
  } else {
    opponent.node.scale.copy(opponent.baseScale).multiplyScalar(holdBubbleScale(opponent.s, size, world.bubble.scale));
  }
  showFill(duel.fill);
  holdButton.classList.toggle("pressed", pressing);
}
// During the dive the two layers can overlap on screen, never in reach.
const sameWater = p => !duelStudy || sameLayer(player,p);
// Fish that outpace the captain for a while: held longer in the fan, and forgiven more.
const runsFast = f => !!f && (!!FOLLOW_SWIM[f.s] || !!f.e.lap);
// The yellowtail comes round again: what was held on one pass still counts on the next.
const lostRange = f => f.e.lap ? 2 * f.e.radiusX : FOLLOW_TRACK.lost;
const trackThreshold = f => isHoldDuel(f) ? DUEL.hookSeconds
  : f.e.lap ? LAP.seconds : duelStudy && runsFast(f) ? FOLLOW_TRACK.seconds : TRACK_SECONDS;
function updateTracking(dt) {
  const active =
    mode !== "bubble" &&
    waterPose(player.x, player.z) > 0.97 &&
    stage === "diving";
  // Nothing can be collected on the way down or up the cliff.
  world.radar.visible = active && sameWater(player) && !guard?.busy && !(restore?.byButton && !tracked) &&
    !(!tracked && lionBeside());
  if (!active || chapterChase?.active || compare?.busy || restore?.busy || (duelStudy && outing.full)) {
    if (tracked?.e.lap) tracked.patrol.attempt = false;
    tracked = null;
    trackingTime = trackingOff = 0;
    return;
  }
  // A new encounter starts after the swimmer moves away from the last capture.
  const captureLocked = lastTrackPlace && dist(player, lastTrackPlace) < TRACK_RADIUS * 0.72;
  if (captureLocked && !duelStudy) return;
  if (!captureLocked) lastTrackPlace = null;
  function range(p, halfAngle, fish) {
    if ((locked && p.z <= FOREST_EDGE) || !sameWater(p)) return Infinity;
    const ray = world.animals.some(f => f.stingray && !f.caught && f.node.position === p);
    if (ray && dist(player, p) > STINGRAY_SEEN) return Infinity;
    const position = world.onRadarPlane(p, player.y);
    const d = dist(player, position);
    // The captain covers a flat ray when right on top of it, so any facing counts there.
    const over = ray && dist(player, p) < STINGRAY_NEAR;
    if (
      !over && !inTrackRange(
        mode,
        position.x - player.x,
        position.z - player.z,
        player.heading,
        duelStudy ? (runsFast(fish) ? FOLLOW_TRACK.reach : DUEL_REACH) : undefined,
        halfAngle,
      )
    )
      return Infinity;
    return rockBlocksTrack(player, p, 0, 0.9, cliffs) ? Infinity : d;
  }
  if (duelStudy) {
    // The lionfish is never tracked: no sector, no gauge of pursuit, no button.
    const canTrack = f => gurnardCanTrack(f.gurnard) && stingrayCanTrack(f.stingray) && !f.lionfish;
    if (player.aimBase != null && !player.fastTurn && !captureLocked && !player.stroke && !player.reverse) {
      // Respect the same depth, rock, distance and species filters as tracking.
      let best = Infinity, candidate;
      for (const f of world.animals) {
        if (f.caught || f.fleeLeft > 0 || f.den?.elapsed || !canMeet(f.s) || !canTrack(f)) continue;
        const half = DUEL_HALF_ANGLES[f.s];
        const d = range(f.node.position, half + AIM.assistDegrees * Math.PI / 180, f);
        if (!Number.isFinite(d)) continue;
        if (Number.isFinite(range(f.node.position, half, f))) {
          candidate = null;
          break;
        }
        if (d < best && !runsFast(f) && !f.patrol.fleeing && !f.patrol.darting && (!tracked || tracked === f)) {
          candidate = f;
          best = d;
        }
      }
      if (candidate) {
        const q = world.onRadarPlane(candidate.node.position, player.y);
        nudge(player, Math.atan2(q.x-player.x, player.z-q.z), DUEL_HALF_ANGLES[candidate.s], dt);
      }
    }
    const search = (p,f) => range(p, DUEL_SEARCH_ANGLE, f);
    const following = runsFast(tracked);
    const lost = tracked && (following
      ? !sameWater(tracked.node.position) || dist(player, tracked.node.position) > lostRange(tracked)
      : !Number.isFinite(search(tracked.node.position)));
    const switchTo = following && (!trackingTime || trackingOff > FOLLOW_TRACK.swap) &&
      !Number.isFinite(range(tracked.node.position, DUEL_HALF_ANGLES[tracked.s], tracked))
      && nearestFish(Infinity,
        (p, f) => f === tracked ? Infinity : range(p, DUEL_HALF_ANGLES[f.s], f), canTrack);
    if (!tracked || lost || switchTo || tracked.den?.elapsed || !canTrack(tracked)) {
      if (tracked?.patrol.attempt) {
        missed(tracked);
        tracked.patrol.attempt = false;
      }
      if ((tracked?.gurnard || tracked?.catshark) && trackingTime > 0) missed(tracked);
      tracked = switchTo || nearestFish(Infinity, search, canTrack);
      trackingTime = trackingOff = 0;
      if (tracked && !isHoldDuel(tracked) && time >= noticeUntil)
        say(species[tracked.s].name + " · 앞쪽 부채꼴 안에 두고 따라가요.", trackThreshold(tracked));
    }
  } else if (!tracked) {
    tracked = nearestFish(Infinity, range);
  }
  if (!tracked || captureLocked) return;
  const inside = Number.isFinite(range(tracked.node.position, duelStudy ? DUEL_HALF_ANGLES[tracked.s] : undefined, tracked));
  if (isHoldDuel(tracked) && (!inside || (tracked.den && !tracked.den.ready))) {
    trackingTime = 0;
    return;
  }
  if (inside && mode === "burst" && beginDart(tracked.patrol))
    say("자리돔이 방향을 틀어요. 머리가 향하는 쪽을 따라가요.", 1.4);
  const threshold = trackThreshold(tracked);
  if (duelStudy && runsFast(tracked)) {
    // Waiting on its way counts for the yellowtail, which comes by itself.
    const swimming = tracked.e.lap || (player.driving ?? Math.hypot(player.vx,player.vz) > .12);
    ({ fill: trackingTime, off: trackingOff } = followTrackStep(trackingTime, trackingOff, inside, dt, swimming, threshold));
    // Once a dive, after the first sprint got away, say what the lean is for.
    if (!cutTold && tracked.patrol.dashes && tracked.patrol.beat === "tell" && swimming && time >= noticeUntil) {
      cutTold = true;
      say("물고기가 몸을 기울이는 쪽으로 질러가요!", 3);
    }
  } else {
    trackingTime = clamp(trackingTime + (inside ? dt : -dt * 1.8), 0, threshold);
  }
  if (tracked.e.lap) {
    if (trackingTime >= LAP.lostAfter) tracked.patrol.attempt = true;
    if (!trackingTime && tracked.patrol.attempt) {
      missed(tracked);
      tracked.patrol.attempt = false;
    }
  }
  if (trackingTime >= threshold) {
    if (isHoldDuel(tracked)) beginDuel(tracked);
    else {
      capture(tracked);
      lastTrackPlace = { x: player.x, z: player.z };
    }
    tracked = null;
    trackingTime = 0;
  } else if (!trackingTime && (!duelStudy ||
      (runsFast(tracked) && trackingOff > FOLLOW_TRACK.grace))) tracked = null;
}
function moveAside(f, place, dt) {
  // Judge the clearing as it looks on screen, where deeper fish appear lower.
  let x = 0, z = 0;
  if (opponent) {
    const center = { x: opponent.duelX + opponent.refuge.x * 0.5, z: opponent.duelZ + opponent.refuge.z * 0.5 };
    const seen = world.onRadarPlane(place, opponent.duelY);
    const home = world.onRadarPlane({ x: f.e.x, y: place.y, z: f.e.z }, opponent.duelY);
    ({ x, z } = clearingOffset(seen, home, center));
  }
  f.dodge.x += (x - f.dodge.x) * blend(4, dt);
  f.dodge.z += (z - f.dodge.z) * blend(4, dt);
  if (duelStudy && !isHoldDuel(f) && Math.hypot(f.dodge.x, f.dodge.z) > 0.001) {
    // A duel can displace an already startled fish. Shorten the offset at basalt.
    while (Math.hypot(f.dodge.x, f.dodge.z) > 0.001 &&
        !fishClear(place, { x: place.x + f.dodge.x, y: place.y, z: place.z + f.dodge.z }, f.s)) {
      f.dodge.x *= 0.5;
      f.dodge.z *= 0.5;
    }
  }
  place.x += f.dodge.x;
  place.z += f.dodge.z;
  return place;
}
function updateAnimals(dt) {
  if (stage === "diving" || stage === "surfacing" || stage === "transfer")
    followGroup(outing,player,time,dt,terrain,cliffs,opponent || tracked,boatRoute);
  for (const f of world.animals) {
    if (f.caught) continue;
    if (chapterChase?.controls(f)) {
      f.chased = true;
      continue;
    }
    if (f.stingray) {
      if (f === opponent) continue;
      f.fleeLeft = Math.max(0, f.fleeLeft - dt);
      const active = stage === "diving" && !locked && !opponent && sameWater(f.node.position);
      const ray = f.stingray;
      stepStingray(ray, active ? player : null, dt);
      if (!ray.settle) {
        // Wind in the tail during the hook, before the film is drawn around it.
        ray.tuck = !ray.trip && tracked === f && trackingTime > 0
          ? smooth(clamp(trackingTime / (DUEL.hookSeconds * .86), 0, 1))
          : Math.max(0, ray.tuck - dt * 3.4);
      }
      f.node.position.copy(ray.position);
      f.node.rotation.y = f.heading = f.stingray.position.heading;
      continue;
    }
    if (f.lionfish) {
      const lion = f.lionfish;
      const here = stage === "diving" && !locked && !opponent && sameWater(f.node.position) &&
        waterPose(player.x, player.z) > .97;
      // While another job holds the dive (a chase, a photo, chapter four's work) it cannot be collected:
      // the name alone is shown and grandpa keeps the news for a later dive.
      f.lionBusy = !!(chapterChase?.active || compare?.busy || restore?.byButton);
      const open = here && !f.lionBusy && canMeet(f.s) && homeDwell <= 0;
      // The middle of the helmet: the fish keeps clear of it on the screen.
      const helm = here && world.captain.equipment?.center;
      const helmet = helm ? helm.getWorldPosition(lionHelmet ??= helm.position.clone()) : undefined;
      stepLionfish(lion, here ? { x: player.x, z: player.z, pace: player.pace ?? 0, helmet } : null, dt, open);
      f.node.position.copy(lion.position);
      f.node.rotation.y = f.heading = lion.position.heading;
      f.node.rotation.x = lionfishLean(lion);
      if (lion.caught) {
        lion.caught = false;
        lion.fill = 0;
        f.node.rotation.x = 0;
        capture(f);
      }
      continue;
    }
    if (f.gurnard) {
      const active = stage === "diving" && !locked && !opponent && sameWater(f.node.position) &&
        !rockBlocksTrack(player, f.node.position);
      stepGurnard(f.gurnard, f.e, f.node.userData, active ? player : null, dt);
      f.node.position.copy(f.gurnard.position);
      f.node.rotation.y = f.heading = f.gurnard.position.heading;
      continue;
    }
    if (f.catshark) {
      const active = stage === "diving" && !locked && !opponent && sameWater(f.node.position) &&
        !rockBlocksTrack(player, f.node.position);
      stepCatshark(f.catshark, f.e, f.node.userData, active ? player : null, dt);
      f.node.position.copy(f.catshark.position);
      f.node.rotation.y = f.heading = f.catshark.position.heading;
      continue;
    }
    if (f.grouper) {
      if (f !== opponent) stepDen(f, dt);
      continue;
    }
    let next;
    if (isHoldDuel(f)) {
      if (f === opponent) continue;
      f.fleeLeft = Math.max(0, f.fleeLeft - dt);
      f.patrol.time += dt;
      next = moveAside(f, pufferPlace(f.e, f.patrol.time, f.fleeLeft), dt);
    } else if (duelStudy && f.e.lap) {
      f.patrol.time += dt;
      const patrol = f.patrol;
      Object.assign(patrol, lapAt(patrol.time, f.e.phase));
      const target = moveAside(f, fishPlace(f.e, patrol.time), dt);
      const active = stage === "diving" && !locked && !opponent;
      const inFrame = position => {
        const { x, y, depth } = world.project(position);
        return depth > -1 && depth < 1 && x >= 42 && x <= canvas.clientWidth - 42 &&
          y >= 42 && y <= canvas.clientHeight - 42;
      };
      const from = f.node.position;
      const decay = patrol.darting && active ? 1 : Math.exp(-dt * 3);
      const offset = patrol.trim;
      next = offset
        ? { x: target.x + offset.x * decay, y: target.y + offset.y * decay, z: target.z + offset.z * decay }
        : target;
      if (active && patrol.darting) next = trimDart(from, next, inFrame);
      const trim = { x: next.x - target.x, y: next.y - target.y, z: next.z - target.z };
      patrol.trim = Math.hypot(trim.x, trim.y, trim.z) > .001 ? trim : null;
      const previous = patrol.observation;
      if (patrol.darting || previous?.active) {
        const seen = active && inFrame(next) && !rockBlocksTrack(player, next, 0, .9, cliffs);
        patrol.observation = dartObservation(previous, patrol.darting, seen);
        if (previous?.count === 1 && patrol.observation.count === 2 &&
            !record.counts[f.s] && !outing.has(f.s)) missed(f);
      }
    } else if (duelStudy) {
      const nearby = stage === "diving" && !opponent && sameWater(f.node.position);
      f.patrol = shyFish(f.e, f.patrol, nearby ? player : null, dt, f.heading);
      next = moveAside(f, { ...f.patrol.position }, dt);
    } else {
      next = moveAside(f, fishPlace(
        f.e,
        mode === "burst" ? advancePatrol(f.patrol, dt) : time, terrain,
      ), dt);
    }
    const p = f.node.position, previousHeading = f.heading,
      dx = next.x - p.x,
      dz = next.z - p.z;
    if (f.patrol?.turnInPlace != null) f.heading = f.patrol.turnInPlace;
    else if (Math.hypot(dx, dz) > 0.0003)
      f.heading += deltaAngle(f.heading, Math.atan2(dx, dz)) * blend(f.patrol?.darting ? 17 : 8, dt);
    const displaced = f.s !== 8 && Math.abs(f.dodge.x) + Math.abs(f.dodge.z) > .001;
    if (!displaced || clearResident(next, f.heading, f.s, terrain)) p.copy(next);
    else f.heading = previousHeading;
    f.node.rotation.y = f.heading;
  }
}
function finish() {
  if (stage !== (duelStudy ? "boarding" : "surfacing")) return;
  chapterChase?.reset();
  stage = "result";
  const previous = readRecord(),
    haul = outing.fish.map((f) => f.s),
    ids = [...new Set(haul)];
  const next = duelStudy ? outing.end(previous) : registerReturn(previous, haul);
  saveRecord(next);
  loadChapter();
  $("result-title").textContent = ids.length
    ? "함께 돌아온 " + ids.map((i) => species[i].name).join(" · ")
    : duelStudy ? "배로 돌아왔어요" : "부표로 돌아왔어요";
  const newSpecies = ids.filter((i) => !previous.counts[i]);
  const total = "바다 생물 노트 " + record.counts.filter(Boolean).length + "/" + species.length + "종";
  const storageNote = storageOK ? "" : "이 화면을 닫으면 기록이 사라져요.";
  if (duelStudy) {
    locked = !seaOpen(record);
    if (resumeBerth) saveBerth(locked ? 0 : BUOYS.indexOf(dock));
    const params = new URLSearchParams();
    if (ids.length) params.set("new", ids.join(","));
    if (habitsTrial) params.set("habitsTrial", "1");
    if (restoreTrial) for (const [name, value] of urlQuery) params.set(name, value);
    $("open-book").href = params.size ? "tank.html?" + params : "tank.html";
    const progress = $("forest-progress");
    progress.hidden = !locked;
    if (locked) {
      const count = forestCount(record);
      progress.replaceChildren(story.progress(count));
      for (let i = 0; i < GOAL; i++) {
        const dot = document.createElement("i");
        dot.classList.toggle("filled", i < count);
        progress.append(dot);
      }
    }
    $("result-note").textContent = [locked ? "" : total, storageNote].filter(Boolean).join(" · ");
  } else $("result-note").textContent =
    (newSpecies.length
      ? "노트에 새로 적은 물고기 · " +
        newSpecies.map((i) => species[i].name).join(", ") +
        ". "
      : ids.length
        ? "작은 수조에서 함께한 물고기를 만나요. "
        : "다시 잠수해 새로운 생물을 찾아봐요. ") +
    total + (storageNote ? " · " + storageNote : "");
  $("result-mode").textContent =
    (comparing ? modeNames[mode] : duelStudy ? placeName(dock.z,true,dock.x) : "제주 감태숲") + "에서 올라왔어요";
  if (duelStudy) $("place").textContent = berthName(dock);
  $("again-home").hidden = !resumeBerth || locked || dock === HOME;
  $("swap").hidden = !comparing;
  $("swap").textContent = modeNames[nextMode()] + " 해보기";
  audio.cue("recovered");
  if (duelStudy && needsGift(record)) beginGift("result");
  else resultOnDeck(newSpecies);
}
function resultActions() {
  if (guided) refreshGuide(true);
  const again = $("again"), book = $("open-book"), voyage = $("result-voyage");
  // The bright button is the one the task strip speaks of.
  const leaving = guided && !!voyage && !voyage.hidden && guide?.id === "far";
  const continuing = !leaving && (!!restore?.inProgress || (guided && !!compare && !guide?.talk &&
    storyCollected(record.counts) && !["free", "far"].includes(guide?.id)));
  again.classList.toggle("primary", continuing);
  again.classList.toggle("quiet", !continuing);
  book.classList.toggle("primary", !continuing && !leaving);
  book.classList.toggle("quiet", leaving);
  if (voyage) {
    voyage.classList.toggle("primary", leaving);
    voyage.classList.toggle("quiet", !leaving);
  }
  if (continuing) book.before(again);
  else $("again-home").before(again);
  return leaving ? voyage : chapter || continuing ? again : book;
}
function showResult(newSpecies) {
  $("result").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
  resultActions().focus({ preventScroll: true });
  if (port) {
    $("arrival-card").hidden = !record.counts[0];
    if (newSpecies.includes(0)) port.showCard(true, true);
  }
}
// Use the regular notice slot. A radio, a duel and the capture confirmation
// take precedence. Record a lesson only when it actually reaches the HUD.
function divingLesson() {
  if (stage !== "diving" || duel || time < Math.max(edgeUntil, noticeUntil, radioUntil, memoUntil, turnTipUntil)
      || record.counts.some(Boolean) || homeDwell > .05) return null;
  if (lesson && time < lessonUntil) return lesson;
  if (outing.count) return record.tutorial?.joined ? null : "joined";
  if (!record.tutorial?.near && nearestFish(RANGE + .5, p => dist(player,p))) return "near";
  return null;
}
function guidance(homeDistance) {
  if (stage === "transfer" || stage === "choice" || stage === "redive") return "";
  if (stage === "deck") return entryTip;
  if (stage === "jumping") return "";
  if (stage === "boarding") {
    if (player.surface != null) return player.returnStage === "rail" ? "배에 올라 물방울을 벗어요." : "";
    return landing < 1 ? "배에 올라 물방울을 벗어요." : "";
  }
  if (duel) {
    if (duel.phase === "calm") return "꾹 눌러 물방울을 채워요.";
    const signal = tells[species[opponent.s].tell];
    return duel.phase === "warning" && duel.plan[duel.index].speed !== "sudden"
      ? signal.warning : signal.peak;
  }
  if (stage === "surfacing")
    return duelStudy ? "부표 옆으로 올라가요." : "부표 밧줄을 따라 올라가요.";
  if (homeDwell > 0.05)
    return duelStudy ? "고리 안에서 잠시 기다려요." : "부표에 도착했어요 · 올라가는 중";
  if (!duelStudy && player.z > 7 && !outing.count) return entryTip;
  if (time < edgeUntil) {
    const edge = story.edge(chart.count, chart.nextName, outing.full);
    // The strip already says where to go next; here only why the captain cannot pass.
    return guided && (outing.full || chart.count >= GOAL) ? edge.split("\n").slice(0, 2).join("\n") : edge;
  }
  if (time - lastJoined < 3.5 && time < tipUntil) return lastTip;
  if (duelStudy && !guided && outing.full) return FULL;
  if (boatRoute?.moving && time < followTipUntil) return "배가 가까운 부표로 와요.";
  if (time < turnTipUntil) return "살짝 밀면 돌고, 더 밀면 헤엄쳐요.";
  if (time < tipUntil) return lastTip;
  if (duelStudy && !routeShown && cliffGuidance()) return "↑ 섬 바위턱　·　↓ 감태숲";
  if (routeShown)
    return duelStudy ? "화살표를 따라가 부표 고리 안에서 잠시 기다려요." : "나침반을 따라 주황 부표로 돌아가요.";
  if (outing.count && (!duelStudy || homeDistance < 8))
    return duelStudy ? "부표 고리 안에 머물면 큰 어항으로 옮겨요." : "주황 부표로 돌아가면 함께한 물고기가 노트에 남아요.";
  if (!sameWater(player)) return "";
  // The steering tip is for the very first fish.
  if (guided && (record.counts.some(Boolean) || outing.fish.length)) return "";
  return idleTip();
}
// The chart's radar looks for the nearest one still at large.
const whereIs = id => world.animals.filter(f => f.s === id && !f.caught)
  .reduce((a,f) => !a || dist(player,f.node.position) < dist(player,a) ? f.node.position : a, null);
const cliffGuidance = () => player.z < FOREST_EDGE && player.z > -58;
// The arrow still turns a captain back from just beyond the kelp.
const pastKelp = () => player.z < -46;
function chapterRadio(text) {
  card($("white-radio"), text);
  radioUntil = time + 6;
}
function chapterPriority() {
  return !!duel || trackingTime > 0 || homeDwell > 0 || routeShown || outing.full ||
    (compare?.observing ? pastKelp() : cliffGuidance()) ||
    time < Math.max(edgeUntil, noticeUntil, breathTipUntil, radioUntil);
}
function cues() {
  const diving = stage === "diving";
  chart?.update(player,boatRoute,!duel && (stage === "deck" || stage === "diving"),time,whereIs,
    guided ? guideCues(diving) : undefined);
  if (pendingHints.size && time >= radioUntil && !duel && diving) {
    for (const id of pendingHints) {
      if (outing.has(id)) {
        pendingHints.delete(id);
        continue;
      }
      if (!outing.canJoin(id)) break;
      pendingHints.delete(id);
      hinted.add(id);
      card($("white-radio"), species[id].hint);
      radioUntil = time + MEMO_SECONDS;
      break;
    }
  }
  const home = guideBuoy(),
    homeDistance = dist(player, home),
    step = duelStudy && divingLesson(),
    note = step ? lessons[step] : guidance(homeDistance);
  const chapterField = compare?.memo >= 0;
  const chapterMemo = (compare?.observing || chapterField || compare?.awaitingBoat) && diving && !chapterPriority();
  const chapterStatus = chapterChase?.status || (chapterMemo ? compare.status(guided) : "");
  const chapterNotice = chapterMemo && !!chapterStatus && !step && (!outing.count || homeDistance >= 8);
  // Meeting a fish must not shuffle the panel: keep the memo, leave out the full count.
  const chapterSea = (chapterField || !!compare?.observing && !pastKelp()) && diving && !duel && !routeShown && !outing.full;
  const fieldLine = compare?.display(chapterSea && chapterField, diving);
  const memo = fieldLine || story.white;
  if (compare && $("white-memo").lastChild?.textContent !== memo) card($("white-memo"), memo, compare.memo !== 2);
  $("hud").classList.toggle("chapter-observing", chapterSea);
  if (duelStudy) {
    const slots = noticeSlots({
      chart: !guided && !$("next-family").hidden,
      radio: diving && time < radioUntil,
      urgent: !!note && (!!duel || time < edgeUntil || time < noticeUntil),
      memo: diving && !duel && time < memoUntil,
      timed: !!step || (!!note && time < Math.max(tipUntil, turnTipUntil)),
      breath: diving && !duel && time >= turnTipUntil && time < breathTipUntil && underwater(player),
      buoy: !guided && diving && wentOut && !duel,
      note: !!note,
    });
    for (const id of ["white-radio", "white-memo", "breath-tip", "home-text", "note"]) {
      $(id).hidden = !slots.includes(id);
    }
    if (chapterSea) $("white-memo").hidden = false;
    if (chapterNotice) $("note").hidden = false;
    if (step && slots.includes("note") && !record.tutorial?.[step]) {
      lesson = step;
      lessonUntil = time + 3.5;
      saveRecord(remember(record, step));
    }
    $("home-text").setAttribute("aria-pressed", String(routeShown));
  }
  const visibleNote = chapterNotice ? chapterStatus : note;
  if ($("note").textContent !== visibleNote) {
    const label = $("note");
    label.textContent = visibleNote;
    if (visibleNote.startsWith(edgeWarning)) {
      // Keep the second sentence together on a narrow phone.
      const part = document.createElement("span");
      const at = edgeWarning.indexOf(". ") + 2;
      part.className = "edge-reason";
      part.textContent = edgeWarning.slice(at);
      label.replaceChildren(edgeWarning.slice(0, at), part, note.slice(edgeWarning.length));
    }
  }
  $("hud").classList.toggle("on-deck", duelStudy && stage !== "diving");
  if (!guided) $("place").textContent = duelStudy && (stage === "deck" || stage === "boarding") ? berthName(dock)
    : placeName(locked ? Math.max(FOREST_EDGE + .001,player.z) : player.z, duelStudy && !locked, duelStudy ? player.x : undefined);
  $("home-text").textContent = routeShown
    ? "부표 " + homeDistance.toFixed(0) + " m" + (duelStudy ? " · 안내 끄기" : "")
    : duelStudy ? "가까운 부표 찾기" : "부표 찾기";
  const m = $("home-marker"),
    hp = world.project({ ...home, y: duelStudy ? player.y : -0.48 });
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const runner = duelStudy && stage === "diving" && !opponent && (tracked || player.runner);
  const focus = runsFast(runner) && world.project(runner.node.position);
  $("hud").classList.toggle("following-up", !!focus && focus.y < height / 2 && !!player.driving);
  // Sample the two occupied corners with the canvas layout, before positioning
  // any moving labels. The radio, capture text and return control can coexist.
  const chartBox = chart && !$("open-map").hidden && $("open-map").getBoundingClientRect();
  const notices = chartBox && $("hud").querySelector(".bottom-ui").getBoundingClientRect();
  const clearBelow = (x, radius) => chartBox ? Math.max(
    x + radius >= chartBox.left ? chartBox.bottom + 4 : 0,
    x - radius <= notices.right ? notices.bottom + 4 : 0
  ) : 0;
  // The arrow points through the world in screen coordinates, just like the swim gesture.
  // A book request chooses a habitat on the chart. Only a return trip
  // or a legacy comparison study needs a direction marker.
  const goal = routeShown ? home : duelStudy ? restore?.goal(player) :
    (world.animals.find(f => !f.caught && f.s === record.target) ||
      nearestFish(Infinity,p => dist(player,p)))?.node.position;
  const mark = $("waymark");
  mark.hidden =
    !!duel ||
    stage !== "diving" ||
    !goal ||
    (routeShown ? homeDistance < 1.6 : !duelStudy && dist(player, goal) < 3.65);
  if (!mark.hidden) {
    const from = world.project(player),
      to = world.project({ x: goal.x, y: player.y, z: goal.z });
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = Math.max(1, Math.hypot(dx, dy));
    ui(mark, from.x + (dx / length) * 58, from.y + (dy / length) * 58);
    mark.style.transform =
      "translate(-50%,-50%) rotate(" + Math.atan2(dx, -dy) + "rad)";
    mark.classList.toggle("returning", routeShown);
  }
  m.hidden =
    !!duel ||
    stage !== "diving" ||
    homeDistance > 8 ||
    hp.x < 32 ||
    hp.x > width - 32 ||
    hp.y < 95 ||
    hp.y > height - 85;
  let boatTag;
  const sailing = boatRoute?.moving && !duel && stage === "diving";
  if (sailing) {
    // The new float is typically outside the camera. Project its bearing
    // onto a safe inner rectangle, clear of the top text and the wand.
    const dx = hp.x - width / 2, dy = hp.y - height / 2;
    const angle = Math.round(Math.atan2(dy, dx) * 4 / Math.PI);
    const arrow = "→↘↓↙←↖↑↗"[(angle + 8) % 8];
    // During the new offshore radio message the guide button sits lower.
    const top = Math.max(286, clearBelow(width / 2, width / 2) + 33);
    const scale = Math.min(1, (width / 2 - 78) / Math.max(1, Math.abs(dx)),
      Math.max(42, height / 2 - (dy < 0 ? top : 170)) / Math.max(1, Math.abs(dy)));
    m.hidden = routeShown || (dy < 0 && height / 2 < top + 42);
    m.classList.add("sailing");
    m.textContent = arrow + " 배가 갈 부표 · " + homeDistance.toFixed(0) + " m";
    boatTag = { x: width / 2 + dx * scale, y: height / 2 + dy * scale };
    ui(m, boatTag.x, boatTag.y);
  } else if (m.classList.contains("sailing")) {
    m.classList.remove("sailing");
    m.textContent = "부표 줄";
  }
  if (!sailing && !m.hidden) {
    // Keep the hands and the rope visible as the captain comes upright.
    const shift = duelStudy && (world.captain.stick || world.captain.kid) ? 94 * (1 - clamp((homeDistance - 2) / 1.5, 0, 1)) : 0;
    const x = Math.min(width - 44, hp.x + shift);
    const low = clearBelow(x,44) + 21;
    m.hidden = hp.y + 33 < low;
    ui(m, x, hp.y - 12 < low ? hp.y + 33 : hp.y - 12);
  }
  // With many residents nearby, each species shows one name: the engaged
  // fish, or else the nearest of its kind.
  const named = new Map();
  for (const f of world.animals) {
    if (f.caught) continue;
    const best = named.get(f.s);
    if (f === tracked || f === opponent || !best ||
      (best !== tracked && best !== opponent && dist(player, f.node.position) < dist(player, best.node.position)))
      named.set(f.s, f);
  }
  for (const f of world.animals) {
    const p = f.node.position,
      q = world.project(p),
      label = f.label;
    const labelReach = f === tracked && runsFast(f) ? FOLLOW_TRACK.lost :
      FOLLOW_SWIM[f.s] && f.patrol?.rest ? FOLLOW_TRACK.wait + .5 :
      // A swimmer on guard at the den has to read what the grouper is about to do.
      f.grouper && f.den?.elapsed ? 8 : f.lionfish ? LION.seen : 5;
    const visible =
      (!duelStudy || stage === "diving") && !f.caught && !f.den?.hidden && !f.den?.waiting &&
      !chapterChase?.controls(f) && (!locked || p.z > FOREST_EDGE) && sameWater(p) &&
      (!opponent || f === opponent) &&
      (!duelStudy || named.get(f.s) === f) &&
      dist(player, p) < (duelStudy ? labelReach : 6.2) &&
      q.x > 23 &&
      q.x < width - 23 &&
      q.y > 105 &&
      q.y < height - 90;
    label.hidden = !visible;
    if (!visible) continue;
    if (duelStudy) {
      const action = outing.has(f.s) ? "이미 함께 있어요" : outing.full ? "물방울 가득" : isHoldDuel(f) ? "꾹 누르기"
        : f.lionfish ? (f.lionfish.fill > 0 ? lionWords.calm : lionWords.label) : "따라붙기";
      const cue = f.patrol.winding ? "곧 빨라져요" : f.patrol.darting ? "쏜살같이!" :
        f.den?.turning ? "굴로 숨어요" : f.den?.blocked ? "막았어요!" : f.den?.emerging ? "다시 나와요" :
        f.den?.elapsed ? "굴로 숨는 중" :
        f.lionfish?.startled && !outing.has(f.s) && !outing.full ? lionWords.fast :
        f === opponent && species[f.s].tell === "shake" && duel.phase !== "calm"
          ? (duel.phase === "warning" ? "곧 흔들어요" : "흔드는 중") : "";
      label.classList.toggle("warning", !!cue && !f.lionBusy);
      const title = species[f.s].name + (gurnardCanTrack(f.gurnard) && !f.lionBusy ? " · " + (cue || action) : "");
      if (label.textContent !== title) {
        label.textContent = title;
        f.labelInset = null;
      }
      label.classList.toggle("engaged", f === tracked || f === opponent);
      f.labelInset ??= label.offsetWidth / 2;
    }
    label.classList.toggle("target", !duelStudy && record.target === f.s);
    const labelX = duelStudy ? clamp(q.x, f.labelInset, width - f.labelInset) : q.x;
    // The lionfish is the show: its name floats clear above the raised fans.
    let labelY = q.y - (f === opponent ? 42 : f.lionfish ? 62 : f.e.lap || f.den ? 36 : focus && f === runner ? 29 : 18);
    // Leave both the den mouth and the moving boat's marker legible.
    if ((f.e.lap || f.den) && boatTag && !m.hidden &&
        Math.abs(labelX - boatTag.x) < f.labelInset + 80 && Math.abs(labelY - boatTag.y) < 36)
      labelY = boatTag.y - 36;
    // With the captain between the grouper and its den the name goes under the fish.
    if (f.grouper && f !== opponent && player.z < p.z && dist(player, p) < 3.6) labelY = q.y + 39;
    if (chartBox) {
      const low = clearBelow(labelX, f.labelInset) + 21;
      if (labelY < low) labelY = q.y + 39;
      if (labelY < low) {
        label.hidden = true;
        continue;
      }
    }
    // A different school can swim across the pursued fish. Keep its tag clear.
    if (focus && f !== runner && Math.abs(focus.x-labelX) < f.labelInset+(runner.labelInset ?? 16) &&
        focus.y > labelY-40 && focus.y < labelY+50) {
      label.hidden = true;
      continue;
    }
    ui(label, labelX, labelY);
    if (f === opponent) ui($("duel-meter"), clamp(q.x, 62, width - 62), labelY - 21);
  }
}
function waitingPlace() {
  // Hold the breath before the turn, keeping the parrot on the float.
  const p = boardPlace(dock,0,time);
  if (!world.captain.kid) return {...newSwimmer(), x:dock.x+1.6, z:dock.z+.38, y:-.14,
    surface:0, air:1, pose:1, heading:-Math.PI/2 };
  p.breathLeft = RETURN.breath - landing;
  return p;
}
let firstTransfer = false;
function showSurfaceChoice() {
  stage = "choice";
  $("transfer-text").textContent = outing.batch
    ? "큰 어항으로 옮겼어요. " + (storageOK ? "노트에 적었어요." : "이 화면을 닫으면 기록이 사라져요.")
    : "부표에 도착했어요.";
  if (firstTransfer) {
    $("transfer-text").textContent = lessons.bowl + (storageOK ? "" : " 이 화면을 닫으면 기록이 사라져요.");
    saveRecord(remember(record, "bowl"));
    firstTransfer = false;
  }
  $("surface-choice").hidden = false;
}
function chooseSurface(board) {
  if (stage !== "choice") return;
  $("surface-choice").hidden = true;
  stage = board ? "boarding" : "redive";
  landing = board && world.captain.kid ? RETURN.breath : 0;
  clearInput();
  canvas.focus({preventScroll:true});
}
$("again-dive").onclick = () => chooseSurface(false);
$("board-boat").onclick = () => chooseSurface(true);
for (const id of ["again-dive","board-boat"]) enableTap($(id));
function update(dt) {
  if (stage !== "diving" && player.brace) player.brace = null;
  if (stage === "chase-deck") {
    player = onDeck(HOME, time);
    return;
  }
  if (stage === "deck") {
    const elapsed = time - deckStart;
    player = onDeck(dock, time, elapsed);
    if (introFrame) {
      introFrame.weight = 1 - smooth(elapsed / BOAT.inflate);
      if (elapsed >= BOAT.inflate) introFrame = null;
    }
    if (pushed && elapsed >= BOAT.inflate) {
      stage = "jumping";
      landing = 0;
    }
  } else if (stage === "jumping") {
    const previous = landing;
    landing += dt;
    player = jumpPlace(landing, time, dock);
    if (previous < BOAT.prepare + BOAT.splash && player.jump >= BOAT.splash) audio.cue("shot");
    if (landing >= BOAT.prepare + BOAT.launch) {
      const { x, y, z } = player;
      player = { ...newSwimmer(), x, y, z, air: 1 };
      stage = "diving";
      restore?.dive();
      $("duel-controls").hidden = false;
      // Show the steering line first, then the existing breathing tip in full.
      turnTipUntil = firstTurnTip() ? time + 3.5 : time;
      breathTipUntil = turnTipUntil + (chapter ? 0 : 3);
      tipUntil = 0;
      if (!arrivalTold && guided && !sessionOnly && !restore?.byButton && newArrival(record) != null) {
        arrivalTold = true;
        card($("white-radio"), arrivalLine);
        radioUntil = time + MEMO_SECONDS;
      }
    }
  } else if (stage === "diving") {
    let ax =
      pointerX +
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    let az =
      pointerZ +
      Number(keys.has("ArrowDown") || keys.has("KeyS")) -
      Number(keys.has("ArrowUp") || keys.has("KeyW"));
    if (duelStudy && !opponent && world.captain.kid) {
      // Keep the same swim through a brief miss, even before a new gauge appears.
      const candidate = tracked || player.runner || (player.driving && nearestFish(FOLLOW_TRACK.near,
        p => sameWater(p) && inTrackRange("duel",p.x-player.x,p.z-player.z,player.heading,FOLLOW_TRACK.near,1.05)
          && !rockBlocksTrack(player,p,0,.9,cliffs) ? dist(player,p) : Infinity));
      const runner = !outing.full && !chaseTrial && !chapterChase?.active && runsFast(candidate) &&
        !candidate.caught && dist(player,candidate.node.position) <= FOLLOW_TRACK.lost && candidate;
      player.runner = runner || null;
      const pursuing = runner && runner.node.position;
      if (steerFine(player,ax,az,dt,pursuing)) ax = az = 0;
      else if (player.driving && Math.hypot(ax, az) < 1) {
        const gain = swimGain(Math.hypot(ax, az));
        ax *= gain;
        az *= gain;
      }
    }
    if (stickTouch && !opponent) stick.classList.toggle("swimming", !!player.driving);
    // Beside a lionfish the stick shows how far a slow push goes: a pale disc at its middle.
    const sneak = stickTouch && !opponent && !tracked ? lionBeside() : null;
    stick.classList.toggle("sneak", !!sneak);
    if (sneak) stick.style.setProperty("--calm", lionfishCalmStick(sneak.lionfish.patience).toFixed(1) + "px");
    // Share of full thrust the stick asks for; the lionfish reads it (reef-lionfish.mjs).
    player.pace = world.captain.kid && !player.driving ? 0 : Math.min(1, Math.hypot(ax, az));
    // Thrown back by the grouper, the stick has its say again within a third of a second.
    const hold = grip(player);
    ax *= hold;
    az *= hold;
    // On guard the captain stands and faces the fish until the stick is pushed.
    const stance = guard?.step(player, ax, az, dt);
    if (stance !== undefined) ax = az = 0;
    if (chaseTrial) {
      if (chaseTrial.swimming) swimFromBoat(player, ax, az, dt, stance);
      stepBrace(player, dt);
      chaseTrial.step(player, dt);
      return;
    }
    const nearest = opponent || (chapterChase?.active ? null : tracked ||
      nearestFish(RANGE + 0.5, p => sameWater(p) ? dist(player, p) : Infinity));
    const autoOffset = nearest
      ? -routeDepth(player.z,player.x) - (opponent?.stingray ? opponent.duelY + .6 : nearest.node.position.y)
      : 0;
    // On guard at the den the feet go down on to the sand.
    const planted = stance !== undefined && !chapterChase?.active;
    const targetOffset = chapterChase?.active ? -1.68 : planted ? 2 : autoOffset;
    player.offset += (targetOffset - player.offset) * blend(planted ? 10 : 4, dt);
    const restoreBefore = restore?.started ? { x: player.x, z: player.z } : null;
    if (opponent) {
      player.aimBase = undefined;
      // Keep facing the centre of the duel.
      const { x, y, z } = opponent.node.position;
      const still = species[opponent.s].tell === "shake";
      const p = world.onRadarPlane(still ? { x: opponent.duelX, y, z: opponent.duelZ } : { x, y, z }, player.y);
      const facing = Math.atan2(p.x - player.x, player.z - p.z);
      // Follow the dash, briskly enough that the fish never leaves the sector.
      const dash = chaseShare(refugePull(opponent.shownSignal).travel);
      const urge = chase.x || chase.z ? 2 : 1;
      const xStep = urge * (station.x + chase.x * dash - player.x);
      const zStep = urge * (station.z + chase.z * dash - player.z);
      if (locked) player = forestSwim(player, xStep, zStep, dt, facing);
      else swimFromBoat(player, xStep, zStep, dt, facing);
    } else if (locked) {
      const before = player.turnLeft;
      player = forestSwim(player, ax, az, dt);
      if (player.turnLeft > (before || 0)) {
        edgeUntil = time + EDGE_SECONDS;
        edgeHit = edgeContact(time, edgeHit, query.get("edge"), audio, navigator);
      }
    } else if (duelStudy) {
      swimFromBoat(player, ax, az, dt, stance);
      stepBrace(player, dt);
    } else swim(player, ax, az, dt, undefined, cliffs);
    if (restoreBefore) restore.aroundRocks(player, restoreBefore);
    if (duelStudy && !duel && showMemo(record, player.z, player.x)) {
      saveRecord({ ...readRecord(), rockMemoSeen: true });
      memoUntil = time + MEMO_SECONDS;
    }
    if (duelStudy && !locked && !duel && showRadio(record,player.z)) {
      saveRecord({ ...readRecord(), kelpRadioSeen: true });
      card($("white-radio"), story.question);
      radioUntil = time + MEMO_SECONDS + 2;
    }
    if (launchDock === HOME
      ? player.z < HOME.z - 2.8 || (duelStudy && Math.abs(player.x - HOME.x) > 2.8)
      : dist(player, launchDock) > 2.8) wentOut = true;
    if (boatRoute) {
      boatRoute.follow(player, dt);
      if (boatRoute.moving && !duel && !followTipUntil) followTipUntil = time + 4.2;
    }
    // With closely spaced future buoys, wait for the berth before gripping.
    // Nor does the line catch a swimmer who is after a fish, unless the buoy is where they are bound.
    if (tracked && trackingTime > 0 && !trackingOff) chaseUntil = time + 4;
    const ready = !boatRoute?.moving && (time >= chaseUntil || routeShown);
    homeDwell = ready && !duel ? returnDwell(player, guideBuoy(), wentOut, homeDwell, dt) : 0;
    // The swimmer glides in with arms forward once it heads for the buoy.
    player.buoy = ready && wentOut && !duel ? [guideBuoy().x, guideBuoy().z] : null;
    // Hold the contact height during the return dwell, even if the terrain
    // still changes the swimmer's depth. Do not change the free-swim physics.
    if (duelStudy && world.captain.kid) {
      player.gripY = homeDwell > 0 ? player.gripY ?? player.y : undefined;
    }
    if (homeDwell > 0.46) {
      stage = "surfacing";
      player.reverse = false;
      player.rearTime = 0;
      player.buoy = [guideBuoy().x, guideBuoy().z];
      $("pause").hidden = !duelStudy;
      landing = 0;
      riseFrom = { ...player };
      if (duelStudy && world.captain.kid) {
        riseFrom.y = player.gripY;
        riseFrom.ascent = ropeAscent(riseFrom.y);
      }
      dock = guideBuoy();
      if (duelStudy && (world.captain.stick || world.captain.kid)) Object.assign(player, upRope(riseFrom, dock, 0));
      clearInput();
      shot = null;
      world.bubble.visible = false;
      audio.cue("dock");
    }
  } else if (stage === "surfacing") {
    landing += dt;
    const duration = riseFrom.ascent?.duration ?? riseSeconds(-riseFrom.y);
    if (duelStudy) {
      Object.assign(player, upRope(riseFrom, dock, landing));
      if (landing >= duration) {
        stage = "transfer";
        landing = 0;
        if (guided && outing.count) guideSaved = guideMemo.save({ ...guideSaved, returns: guideSaved.returns + 1 });
        outing.unload(time);
        routeShown = homing = false;
        homeDwell = 0;
        player = waitingPlace();
      }
    } else {
      player.y = riseHeight(riseFrom.y, landing, terrain);
      player.vy = 0.5;
      player.cruise *= Math.exp(-dt * 5);
      player.vx = player.vz = 0;
      if (landing > duration) {
        finish();
        return;
      }
    }
  } else if (stage === "transfer" || stage === "choice") {
    landing += dt;
    player = waitingPlace();
    if (stage === "transfer") {
      const next = outing.arrive(record,time);
      if (next) {
        if (!record.counts.some(Boolean) && !record.tutorial?.bowl) firstTransfer = true;
        saveRecord(next);
        updateCount();
        // The thirteenth arrival opens grandpa's request beside the buoy.
        if (guided) loadChapter();
      }
      if (!outing.count && landing >= RETURN.breath) {
        showSurfaceChoice();
      }
    }
  } else if (stage === "redive") {
    landing += dt;
    player = diveAgain(dock,landing);
    if (landing >= DIP_SECONDS) {
      delete player.dip;
      stage = "diving";
      restore?.dive();
      wentOut = true;
      lastTrackPlace = tracked = null;
      tipUntil = edgeUntil = noticeUntil = 0;
      outing.trail.length = 0;
      chart.resume(world.portrait);
      clearInput();
    }
  } else if (stage === "boarding") {
    landing = Math.min(BOAT.board, landing + dt);
    player = boardPlace(dock, landing, time);
  }
  chapterChase?.step(player, dt, stage === "diving" && compare?.memo === 3 && !duel,
    routeShown || homeDwell > 0 || time < Math.max(edgeUntil, noticeUntil, radioUntil));
  if (chapterChase?.active) shot = null;
  updateAnimals(dt);
  if (duel) updateDuel(dt);
  else {
    updateTracking(dt);
    moveShot(dt);
  }
}
function frame(stamp) {
  requestAnimationFrame(frame);
  if (!world || document.hidden || port?.visible) return;
  const dt = Math.min(0.1, Math.max(0.001, (stamp - last) / 1000));
  last = stamp;
  refreshGuide();
  if (stage === "rest" || stage === "lost" || restore?.active || compare?.active || chaseTrial?.noting) return;
  if (crossing > 0) {
    const half = BOAT.crossing / 2;
    crossing = Math.max(0, crossing - dt);
    if (stage === "result" && crossing <= half) {
      crossing = half;
      start(mode, true);
    }
    if (stage === "ferrying" && crossing <= half) {
      crossing = half;
      boardFromSea();
    }
    $("crossing").style.opacity = 1 - Math.abs(crossing / half - 1);
    $("crossing").hidden = !crossing;
  }
  if (stage === "result") {
    // If the radio was dismissed early, finish opening the awarded helmet.
    const seated = player.returnStage === "seated";
    if (CAPTAIN.model === "kid") {
      seal = seated ? Math.max(0, seal - dt / SEAL_SECONDS)
        : Math.min(1, seal + dt / GIFT_SEAL_SECONDS);
      world.drawResult(player, time, record.giftSeen ? LARGE : 1, seal, dt, boatRoute);
    }
    return;
  }
  if (stage === "gift") {
    time += dt;
    giftTime += dt;
    if (growth != null) growth += dt;
    if (!giftAfloat) player = onDeck(dock, time, giftTime);
    updateAnimals(dt);
    world.follow(player, dt);
    draw(dt);
    return;
  }
  if (stage !== "ready") {
    // On a blow the sea all but stops for a few hundredths of a second.
    // The blow lands first, so that what holds is the squashed fish and the thrown captain.
    const slow = hitWait <= 0 && hitStop > 0 ? .1 : 1;
    if (hitWait > 0) hitWait -= dt;
    else hitStop = Math.max(0, hitStop - dt);
    // Small steps keep a fast bubble and the rock outlines consistent on slower displays.
    const steps = Math.ceil(dt * slow / 0.025);
    for (let i = 0; i < steps && stage !== "result"; i++) {
      time += dt * slow / steps;
      update(dt * slow / steps);
    }
    if (stage === "result") return;
    // Hold the view still through a duel: if it moved along with the captain,
    // the dash would hardly show on screen.
    world.follow(opponent
      ? { x: station.x + chase.x, y: player.y, z: station.z + chase.z, vx: 0, vz: 0 }
      : player, dt, false, introFrame);
    if (!chaseTrial) cues();
  } else {
    time += dt;
    updateAnimals(dt);
    // The bubble is worn only for a dive: after the gift it shrinks away on the deck.
    giftWorn = Math.max(0, giftWorn - dt);
    if (duelStudy) player = onDeck(dock, time, giftWorn);
  }
  guard?.frame(player, dt, time, stage === "diving" && !duel);
  if (chaseTrial) {
    draw(dt);
    chaseTrial.frame();
    return;
  }
  const meter = $("track-meter");
  if (duelStudy) {
    const target = opponent || tracked;
    const desired = target ? DUEL_HALF_ANGLES[target.s] : DUEL_SEARCH_ANGLE;
    shownAngle += (desired - shownAngle) * blend(9, dt);
    if (Math.abs(desired - shownAngle) < 0.0005) shownAngle = desired;
    const runner = target || player.runner;
    const reach = runsFast(runner) ? FOLLOW_TRACK.reach : DUEL_REACH;
    shownReach += (reach - shownReach) * blend(9, dt);
    if (Math.abs(reach-shownReach)<.001) shownReach = reach;
    world.setRangeMode(mode, shownReach, shownAngle, compare?.shining);
  }
  const lion = !tracked && lionBeside();
  const filling = lion && lion.lionfish.fill > 0 ? lion : null;
  meter.hidden = !(tracked || filling) || stage !== "diving";
  if (!meter.hidden) {
    const point = world.project((tracked || filling).node.position);
    ui(meter, point.x, point.y);
    meter.style.opacity = tracked && trackingOff > FOLLOW_TRACK.grace ? ".68" : "";
    meter.style.setProperty(
      "--filled",
      (tracked ? (100 * trackingTime) / trackThreshold(tracked) : 100 * filling.lionfish.fill) + "%",
    );
  }
  restore?.frame(player, dt, {
    diving: stage === "diving" && underwater(player), away: !!duel || !!chapterChase?.active,
    interrupted: routeShown || homeDwell > 0 || time < Math.max(edgeUntil, noticeUntil, radioUntil),
    occupied: !!duel || routeShown || homeDwell > 0, companions: outing.fish, guided, tell: time < tellUntil,
  });
  chapterChase?.frame(player, stage === "diving" && !chapterPriority());
  garden?.sway(time);
  forest?.sway(time);
  compare?.frame({
    world, player, dt,
    diving: stage === "diving" && sameWater(player),
    interrupted: chapterPriority(),
    occupied: !!duel || homeDwell > 0,
    flash: () => { audio.cue("secured"); flashPhoto(); },
    stop: clearInput,
    sound: () => audio.cue("secured"),
    chase: chapterChase,
    radio: chapterRadio,
  });
  draw(dt);
  if (stage === "boarding" && landing >= BOAT.board) finish();
}
function pause() {
  if (restore?.active || compare?.active || chaseTrial?.noting) return;
  if (!steering() && !(duelStudy && ["surfacing","transfer","choice","redive","boarding"].includes(stage))) return;
  pausedStage = stage;
  crossing = 0;
  $("crossing").hidden = true;
  endDuel("left");
  stage = "rest";
  clearInput();
  $("rest").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
}
function resume() {
  if (stage !== "rest") return;
  if (chaseTrial) audio.unlock();
  stage = pausedStage;
  clearInput();
  last = performance.now();
  $("rest").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = false;
  canvas.focus({ preventScroll: true });
}
canvas.addEventListener("pointerdown", (e) => {
  if (duelStudy || stage !== "diving" || held || e.button > 0) return;
  held = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    mode: "pending",
  };
  canvas.setPointerCapture(e.pointerId);
  ui($("reticle"), e.clientX, e.clientY);
  $("reticle").hidden = mode !== "bubble" || player.z > 6.65;
});
canvas.addEventListener("pointermove", (e) => {
  if (!held || held.id !== e.pointerId) return;
  const dx = e.clientX - held.x,
    dy = e.clientY - held.y,
    length = Math.hypot(dx, dy);
  if (held.mode === "pending" && length >= 8) held.mode = "swim";
  if (held.mode === "swim") {
    const radius = 33,
      divisor = Math.max(radius, length);
    pointerX = dx / divisor;
    pointerZ = dy / divisor;
    const pad = $("stick");
    ui(pad, held.x, held.y);
    pad.hidden = false;
    $("reticle").hidden = true;
    pad.firstElementChild.style.transform =
      "translate(" + pointerX * 26 + "px," + pointerZ * 26 + "px)";
  } else ui($("reticle"), e.clientX, e.clientY);
});
canvas.addEventListener("pointerup", (e) => {
  if (!held || held.id !== e.pointerId) return;
  const tap = held.mode === "pending";
  held = null;
  pointerX = pointerZ = 0;
  $("stick").hidden = $("reticle").hidden = true;
  if (tap && mode === "bubble" && stage === "diving")
    launch(e.clientX, e.clientY);
});
for (const ev of ["pointercancel", "lostpointercapture"])
  canvas.addEventListener(ev, (e) => {
    if (held?.id === e.pointerId) {
      held = null;
      pointerX = pointerZ = 0;
      $("stick").hidden = $("reticle").hidden = true;
    }
  });
const movement = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
]);
function leavesDuel(x, z) {
  const p = world.onRadarPlane(opponent.node.position, player.y);
  return steersAway(x, z, p.x - player.x, p.z - player.z);
}
function placeStick() {
  const wand = !$("duel-controls").hidden && getComputedStyle(holdButton).pointerEvents !== "none";
  const center = stickCenter(stickTouch.x, stickTouch.y, canvas.clientWidth, canvas.clientHeight, {
    map: !$("open-map").hidden && $("open-map").getBoundingClientRect(),
    notes: $("hud").querySelector(".bottom-ui").getBoundingClientRect(),
    wand: compare?.shutter?.getBoundingClientRect() ?? (wand && holdButton.getBoundingClientRect()),
    bait: wand && !$("duel-bait").hidden && $("duel-bait").getBoundingClientRect(),
  });
  ui(stick, center.x, center.y);
}
function moveStick(e) {
  if (stickTouch?.id !== e.pointerId) return;
  const { length, x, z } = stickAxes(e.clientX - stickTouch.x, e.clientY - stickTouch.y);
  stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
  stick.classList.toggle("swimming", stickMode(length, player.driving, player.pursuing) === "swim");
  if (stickTouch.waitForLift) return;
  if (duel) {
    if (length < 8 || !leavesDuel(x * STICK_RANGE / ACTION_RANGE, z * STICK_RANGE / ACTION_RANGE)) return;
    endDuel("left");
  }
  if (stage === "deck" && length > ACTION_RANGE * BOAT.push) pushed = true;
  pointerX = length < AIM.deadPixels ? 0 : x;
  pointerZ = length < AIM.deadPixels ? 0 : z;
}
if (duelStudy) {
  // A notice can grow while the finger stays down. Only the drawing moves.
  const layout = new ResizeObserver(() => {
    if (stickTouch && !stick.hidden) placeStick();
  });
  layout.observe($("open-map"));
  layout.observe($("hud").querySelector(".bottom-ui"));
  canvas.addEventListener("pointerdown", e => {
    if (!steering() || stickTouch || e.button !== 0) return;
    const wand = compare?.shutter?.getBoundingClientRect() ??
      (!holdButton.disabled && !$("duel-controls").hidden && holdButton.getBoundingClientRect());
    if (nearWand(e.clientX, e.clientY, wand)) return;
    e.preventDefault();
    stickTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, waitForLift: false };
    canvas.setPointerCapture(e.pointerId);
    placeStick();
    stick.hidden = false;
    moveStick(e);
  });
  canvas.addEventListener("pointermove", moveStick);
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, e => {
      if (stickTouch?.id !== e.pointerId) return;
      stickTouch = null;
      stick.hidden = true;
      player.rearTime = 0;
      player.driving = false;
      pointerX = pointerZ = 0;
      stick.firstElementChild.style.transform = "";
    });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
}
holdButton.addEventListener("pointerdown", (e) => {
  if (!duel || holdPointer !== null || e.button !== 0) return;
  e.preventDefault();
  holdPointer = e.pointerId;
  holdButton.setPointerCapture(e.pointerId);
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  holdButton.addEventListener(event, (e) => {
    if (holdPointer === e.pointerId) holdPointer = null;
  });
$("duel-controls").addEventListener("contextmenu", (e) => e.preventDefault());
const baitButton = $("duel-bait");
baitButton.onclick = offerBait;
// A touch release can arrive without a compatibility click after steering.
// Keep releases outside the button cancellable and charge the encounter once.
baitButton.addEventListener("pointerup", e => {
  if (e.pointerType === "touch" && document.elementFromPoint(e.clientX, e.clientY) === baitButton)
    offerBait();
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape") pause();
  if (!steering()) return;
  if (e.code === "Space" && !duel && !e.repeat && (compare?.press() || guard?.press())) e.preventDefault();
  if (duel && (e.code === "Space" || e.code === "KeyB")) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === "Space") keys.add("Space");
    else offerBait();
  }
  if (movement.has(e.code)) {
    e.preventDefault();
    if (duel) {
      const right = Number(e.code === "ArrowRight" || e.code === "KeyD") -
        Number(e.code === "ArrowLeft" || e.code === "KeyA");
      const down = Number(e.code === "ArrowDown" || e.code === "KeyS") -
        Number(e.code === "ArrowUp" || e.code === "KeyW");
      if (e.repeat || !leavesDuel(right, down)) return;
      endDuel("left");
    }
    if (stage === "deck") pushed = true;
    keys.add(e.code);
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
$("start").onclick = () => start(modes[0]);
$("follow-start").onclick = () => start(modes[1]);
$("burst-start").onclick = () => start("burst");
$("again").onclick = () => {
  if (crossing) return;
  if (!resumeBerth && duelStudy && dock !== HOME) crossing = BOAT.crossing;
  else start(mode);
};
$("again-home").onclick = () => {
  if (!$("again-home").hidden && stage === "result") crossing = BOAT.crossing;
};
enableTap($("again-home"));
$("swap").onclick = () => start(nextMode());
$("pause").onclick = pause;
$("resume").onclick = resume;
new PageLifecycle({
  page: document,
  host: window,
  onPause: pause,
  onBlur: () => keys.clear(),
});
document.addEventListener("visibilitychange", () => {
  last = performance.now();
});
window.addEventListener("resize", () => {
  if (world && stage !== "lost") {
    world.resize();
    if (restore?.active || compare?.active) return;
    if (stickTouch) placeStick();
    if (port?.visible) return;
    if (duelStudy && stage === "ready") measureIntro();
    else world.follow(player, 0, !duelStudy, stage === "deck" ? introFrame : null);
    draw(0);
    chaseTrial?.frame();
  }
});
function failure(message) {
  closeCover();
  stage = "lost";
  if ($("big-map").open) $("big-map").close();
  if ($("talk").open) $("talk").close();
  restore?.close();
  compare?.close();
  if ($("settings").open) $("settings").close();
  heldFrom = null;
  guideBox?.close();
  noteBook?.close();
  over?.close();
  if (strip) strip.hidden = true;
  $("open-settings").hidden = true;
  crossing = 0;
  $("crossing").hidden = true;
  clearInput();
  $("hud").hidden =
    $("pause").hidden =
    $("rest").hidden =
    $("result").hidden =
      true;
  showIntro(true);
  $("follow-start").disabled = $("burst-start").disabled = true;
  const status = $("load-status");
  status.hidden = false;
  status.textContent = message;
  $("start").textContent = "다시 열기";
  $("start").disabled = false;
  $("start").onclick = () => location.reload();
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  if (seaLost) return;
  if (over?.open && world && stage === "rest") {
    // Two pictures were one too many for this device. Close the aquarium and wait for the sea.
    seaLost = tankFailed = true;
    over.close();
    return;
  }
  failure(lostMessage);
});
canvas.addEventListener("webglcontextrestored", () => {
  if (!seaLost) return;
  seaLost = false;
  clearTimeout(lostTimer);
  world.resize();
  draw(0);
  releaseGame();
  tankClosed();
});
async function prepareWorld() {
  try {
    const { createWorld } = await import("./reef-world.mjs?v=kid45");
    [world] = await Promise.all([createWorld(canvas, shoal, duelStudy, bareRocks), artReady, compare?.art]);
    if (stage === "lost") return;
    splash = createSplash(world);
    guard = createGuard({ hud: $("hud"), world });
    if (chapterMode && !restoreTrial) chapterChase = createChapterChase({ element: $, world, audio, bump, guard,
      radio: chapterRadio, capture: photo => compare.captureGrouper(photo, clearInput, () => audio.cue("secured")) });
    if (chaseTest) {
      const { createChaseTrial } = await import("./reef-chase.mjs?v=kid45");
      chaseTrial = createChaseTrial({ element: $, world, audio, enableTap, clearInput, draw, bump, guard,
        switchStage(next, pose) {
          stage = next;
          player = pose;
          time = 0;
          last = performance.now();
          showIntro(false);
          $("hud").hidden = $("pause").hidden = next !== "diving";
          $("rest").hidden = true;
          $("open-settings").hidden = true;
          world.radar.visible = world.bubble.visible = false;
          clearInput();
        },
      });
      chaseTrial.start();
      requestAnimationFrame(frame);
      return;
    }
    for (const f of world.animals) {
      f.patrol = newPatrol();
      f.fleeLeft = 0;
      f.dodge = { x: 0, z: 0 };
      f.label = document.createElement("span");
      f.label.className = "tag";
      f.label.textContent = species[f.s].name + (duelStudy ? (isHoldDuel(f) ? " · 꾹 누르기" : " · 따라붙기") : "");
      f.label.hidden = true;
      $("name-tags").append(f.label);
    }
    world.follow(player, 0, true);
    stage = "ready";
    if (guided) {
      // The deck names the same fish the dive will start with.
      chart.start(record, player, locked, world.portrait);
      syncChapterButtons();
      refreshGuide(true);
    }
    $("open-settings").hidden = !duelStudy || chapter;
    $("start").textContent = startLabel ?? modeNames[modes[0]];
    $("burst-start").disabled = !shoal;
    $("burst-start").classList.toggle("primary", mode === "burst");
    $("follow-start").disabled = false;
    $("start").classList.toggle("primary", mode === modes[0]);
    $("follow-start").classList.toggle("primary", mode === modes[1]);
    $("start").disabled = false;
    $("load-status").hidden = true;
    if (giftTrial) {
      // The trial save starts with these fish already registered in the bowl.
      for (const id of forestSpecies.filter(id => record.counts[id])) {
        const fish = world.animals.find(f => f.s === id);
        fish.caught = true;
        fish.bowlSlot = outing.stored++;
        outing.fish.push(fish);
      }
      outing.batch = outing.stored;
      landing = RETURN.breath;
      player = waitingPlace();
      world.follow(player, 0, true);
      chart.start(record,player,locked,world.portrait);
      showIntro(false);
      $("hud").hidden = $("pause").hidden = false;
      showSurfaceChoice();
    } else if (startMemo) start(mode);
    else if (!cover.hidden) {
      measureIntro();
      $("entry-status").hidden = true;
      $("embark").disabled = false;
    } else if (duelStudy && needsGift(record)) beginGift("ready");
    else if (giftDue() || compare?.needsRequest || (guided && compare?.needsDebrief) || compare?.needsEnding ||
      (restorePlan && compare?.ended)) readyOnDeck();
    else measureIntro();
    if (port && !port.visible) $("start").focus({preventScroll:true});
    last = performance.now();
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    failure(
      "바다를 불러오지 못했어요. 연결과 브라우저의 3D 그래픽 지원을 확인해 주세요.",
    );
  }
}
if (!shoal) loadingWorld = prepareWorld();
