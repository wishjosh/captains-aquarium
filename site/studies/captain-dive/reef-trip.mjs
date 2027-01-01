// One outing: leaving the boat, coming back to it, grandpa's gift and the result.
import { hearSeason, seasonReturned, seasonalBerth, seasonalWater, syncYearDeck, yearOnDeck } from "./reef-year-play.mjs?v=kid76";
import { SEASON } from "./reef-season.mjs?v=kid76";
import { words as guideWords } from "./reef-guide.mjs?v=kid76";
import { saveBerth } from "./reef-settings.mjs?v=kid76";
import { giftCall } from "./reef-lines.mjs?v=kid76";
import { lessons, remember } from "./reef-talk.mjs?v=kid76";
import { places as comparisonPlaces } from "./reef-compare.mjs?v=kid76";
import { WHITE_Z, RADIO_Z } from "./reef-sea.mjs?v=kid76";
import { crevices, trialStarts } from "./reef-field-memos.mjs?v=kid76";
import { newGurnard } from "./reef-gurnard.mjs?v=kid76";
import { newStingray } from "./reef-stingray.mjs?v=kid76";
import { newCatshark } from "./reef-catshark.mjs?v=kid76";
import { newLionfish } from "./reef-lionfish.mjs?v=kid76";
import { GROUPER_ID, denView, newGrouper } from "./reef-grouper.mjs?v=kid76";
import { Outing } from "./reef-companions.mjs?v=kid76";
import { BUOYS } from "./reef-buoys.mjs?v=kid76";
import { storyCollected, reefSpecies as species, notebookCollection } from "./reef-species.mjs?v=kid76";
import {
  HOME, BOAT, RETURN, newSwimmer, onDeck, boardPlace, placeName, DUEL, DUEL_REACH, DUEL_SEARCH_ANGLE, newPatrol, fishPlace,
} from "./reef-motion.mjs?v=kid76";
import { story, GOAL, forestCount, seaOpen, tripSize, needsGift, GIFT_HOLD } from "./reef-story.mjs?v=kid76";
import { sea, hunt, task, tips, chapters, gift } from "./reef-state.mjs?v=kid76";
import {
  saveRecord, readRecord, resumeBerth, savedBerth, startMemo, storageOK, habitsTrial, restoreTrial, urlQuery, chapter,
} from "./reef-record.mjs?v=kid76";
import {
  boatRoute, chart, $, guideBuoy, audio, talk, canvas, guideMemo, berthName, hinted, pendingHints, routeDepth, terrain, say,
  entryTip,
} from "./reef-page.mjs?v=kid76";
import { clearInput, showIntro, measureIntro, GIFT_SEAL_SECONDS, SEAL_SECONDS, draw } from "./reef-screen.mjs?v=kid76";
import { updateCount, isHoldDuel } from "./reef-collect.mjs?v=kid76";
import { cues } from "./reef-cues.mjs?v=kid76";
import { leadKey } from "./button.mjs?v=kid76";
import { greeted, refreshGuide } from "./reef-task.mjs?v=kid76";
import { loadChapter, syncChapterButtons, readyRestoration } from "./reef-chapters.mjs?v=kid76";

export const giftDue = () => !!sea.record.awaitingBoard || needsGift(sea.record);
// The sea beyond the kelp opens where the captain is, with whatever the bubble holds.
function openSea() {
  sea.locked = !seaOpen(sea.record);
  sea.outing.capacity = tripSize(sea.record);
  boatRoute.locked = sea.locked;
  chart.start(sea.record, sea.player, sea.locked, sea.world.portrait);
  for (const f of sea.outing.fish) chart.joined(f.s, sea.player, sea.world.portrait, sea.outing.full);
  updateCount();
}
// A short cut home. The bubble's fish reach the bowl at once, so a reload on the way loses none of them.
export function returnToBoat() {
  if (sea.stage !== "diving" || hunt.duel || sea.crossing) return;
  if (sea.outing.count) {
    sea.outing.unload(sea.time);
    for (let next; (next = sea.outing.arrive(sea.record, Infinity));) saveRecord(next);
    updateCount();
    loadChapter();
  }
  task.homing = false;
  sea.stage = "ferrying";
  sea.crossing = BOAT.crossing;
  clearInput();
  $("pause").hidden = true;
}
export function boardFromSea() {
  sea.dock = guideBuoy();
  boatRoute.reset(sea.locked, sea.dock);
  tips.routeShown = false;
  sea.homeDwell = 0;
  hunt.tracked = null;
  hunt.trackingTime = 0;
  sea.world.bubble.visible = sea.world.radar.visible = false;
  sea.landing = sea.world.captain.kid ? RETURN.breath : 0;
  sea.player = waitingPlace();
  sea.stage = "boarding";
  sea.world.follow(sea.player, 0, true);
  audio.cue("dock");
}
export function readyOnDeck() {
  // Another tab may have heard a talk since this page read its records.
  if (sea.stage === "ready") {
    sea.record = readRecord();
    chapters.compare?.sync();
  }
  if (yearOnDeck()) {
    showIntro(true);
    syncYearDeck();
    readyRestoration();
    measureIntro();
    hearSeason();
    return;
  }
  // A talk that was missed on the water is heard here, whatever page load brought the captain back.
  if (giftDue()) {
    beginGift("ready");
    return;
  }
  if (chapters.compare?.needsRequest) {
    showIntro(false);
    chapters.compare.ask(readyOnDeck);
    return;
  }
  if (chapters.compare?.needsDebrief) {
    showIntro(false);
    chapters.compare.back(syncChapterButtons, { afterNote: readyOnDeck });
    return;
  }
  showIntro(true);
  measureIntro();
  $("start").focus({ preventScroll: true, focusVisible: false });
  if (chapters.compare?.needsEnding) chapters.compare.end(() => { syncChapterButtons(); readyRestoration(); });
  else readyRestoration();
}
export function resultOnDeck() {
  showResult();
  if (chapters.compare?.needsRequest) chapters.compare.ask(() => resultActions().focus({ preventScroll: true }));
  else if (chapters.compare?.needsDebrief) chapters.compare.back(syncChapterButtons);
  else if (chapters.compare?.needsEnding) chapters.compare.end(() => { syncChapterButtons(); readyRestoration(); });
  else readyRestoration();
}
// `afloat`: heard beside the buoy or in mid-water, the captain stays where they are.
export function beginGift(next, afloat = false) {
  gift.giftNext = next;
  gift.giftAfloat = afloat;
  gift.giftTime = 0;
  sea.stage = "gift";
  clearInput();
  showIntro(false);
  $("hud").hidden = true;
  $("pause").hidden = true;
  gift.growth = null;
  talk(afloat ? greeted(giftCall, guideWords.afloat.gift) : giftCall, endGift, index => {
    $("talk").classList.toggle("reveal", index === 5);
    if (index === 5) {
      // Even rapid taps should reveal a complete small bubble before it grows.
      gift.giftTime = Math.max(gift.giftTime, GIFT_SEAL_SECONDS + SEAL_SECONDS);
      gift.growth = GIFT_HOLD;
    }
  });
}
function endGift() {
  if (sea.stage !== "gift") return;
  const heard = { ...readRecord(), giftSeen: true };
  delete heard.awaitingBoard;
  saveRecord(heard);
  const afloat = gift.giftAfloat;
  sea.stage = gift.giftNext;
  gift.giftNext = null;
  gift.giftAfloat = false;
  if (afloat) {
    openSea();
    $("hud").hidden = $("pause").hidden = false;
    sea.last = performance.now();
    clearInput();
    refreshGuide(true);
    if (sea.stage === "choice") chooseSurface(false);
    else canvas.focus({ preventScroll: true });
    return;
  }
  sea.locked = !seaOpen(sea.record);
  sea.player = onDeck(sea.dock, sea.time, BOAT.inflate);
  // The chart names the next fish beyond the kelp at once, on the deck as in the water.
  openSea();
  sea.world.follow(sea.player, 0, true);
  draw(0);
  $("pause").hidden = true;
  if (sea.stage === "result") resultOnDeck();
  else if (sea.stage === "deck") {
    $("hud").hidden = $("pause").hidden = false;
    clearInput();
    canvas.focus({ preventScroll: true });
  } else {
    gift.giftWorn = BOAT.inflate;
    readyOnDeck();
  }
}
// At home, as a dive finds it.
function settle(f) {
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
// What the scene of this dive cannot do without: the grouper of chapter three's last picture, the fish of today's request.
export const wanted = () => chapters.chapterChase && chapters.compare?.memo === 3 ? GROUPER_ID : chapters.today?.fish ?? null;
// A fish already brought along is there for its scene all the same (reef-companions.mjs).
export function meetAgain() {
  if (sea.stage !== "diving") {
    if (sea.stage !== "ferrying") sea.outing.gather();
    return;
  }
  const f = sea.outing.stored && sea.outing.comesHome(wanted(), sea.world.animals);
  if (!f) return;
  settle(f);
  sea.outing.meet(f);
}
// Use the fish's real starting position, with room to approach before aiming.
function practiceEntry(dive) {
  if (dive.returning !== undefined) return [HOME.x + 6, HOME.z - 7];
  if (dive.rock) return [5, WHITE_Z + 2];
  if (dive.kelp) return [0, RADIO_Z + 5];
  const fish = sea.world.animals.find(f => f.s === dive.fish);
  if (!fish) return;
  settle(fish);
  const { x, z } = fish.node.position;
  return [x, Math.min(17, z + (dive.approach ? 9 : 6))];
}
export function start(fromHome = false) {
  if (!sea.world || chapters.restore?.active) return;
  // A fish chosen from its card already has the boat waiting at its own buoy.
  fromHome = (task.guideSaved.pick == null && chapters.restore?.departFromHome()) || fromHome;
  hunt.shownReach = DUEL_REACH;
  hunt.shownAngle = DUEL_SEARCH_ANGLE;
  sea.world.setRangeMode("duel", DUEL_REACH, hunt.shownAngle);
  hunt.lastTrackPlace = null;
  hunt.tracked = null;
  hunt.trackingTime = 0;
  sea.world.radar.visible = false;
  hunt.duel = hunt.opponent = null;
  hunt.baitStock = DUEL.baitPerDive;
  $("bait-count").textContent = hunt.baitStock + "개";
  $("duel-controls").hidden = true;
  $("duel-meter").hidden = true;
  $("track-meter").hidden = true;
  $("home-text").hidden = true;
  chapters.chapterChase?.reset();
  sea.stage = "deck";
  tips.followTipUntil = 0;
  tips.cutTold = false;
  tips.chaseUntil = 0;
  const practiceFrame = window.captainPractice?.frame.frameElement;
  const practice = window.captainPractice?.records;
  const photoCheck = practice?.photoCheck ?? (practice?.forestCheck && { id: "forest", mode: practice.forestCheck });
  sea.pushed = practiceFrame?.dataset.dive === "1";
  if (sea.pushed) delete practiceFrame.dataset.dive;
  // Continue the wave and idle clocks across the tap. Count the original
  // inflation interval from the tap itself, however long the menu was open.
  sea.deckStart = !$("intro").hidden ? sea.time : 0;
  sea.time = sea.deckStart;
  tips.noticeUntil = 0;
  sea.wentOut = false;
  tips.breathTipUntil = tips.turnTipUntil = 0;
  $("breath-tip").hidden = true;
  sea.homeDwell = sea.landing = 0;
  tips.routeShown = task.homing = false;
  task.heldFrom = null;
  task.stuckKey = "";
  sea.record = readRecord();
  task.guideSaved = guideMemo.read();
  sea.locked = !seaOpen(sea.record);
  if (resumeBerth && (fromHome || sea.locked)) saveBerth(0);
  sea.launchDock = sea.dock = seasonalBerth ?? (fromHome ? HOME : savedBerth(sea.record));
  $("place").textContent = berthName(sea.dock);
  boatRoute.reset(sea.locked, sea.dock);
  hinted.clear();
  pendingHints.clear();
  tips.memoUntil = tips.edgeUntil = 0;
  sea.edgeHit = null;
  sea.hitStop = sea.hitWait = 0;
  clearInput();
  sea.outing = new Outing(tripSize(sea.record));
  $("surface-choice").hidden = true;
  sea.lastJoined = -Infinity;
  tips.lesson = null;
  sea.player = onDeck(sea.dock, sea.time);
  const comparison = photoCheck && comparisonPlaces.find(place => place.id === photoCheck.id);
  const hole = startMemo === 1 && (practice?.lastCrevice ? crevices.at(-1) : practice?.secondCrevice && crevices[1]);
  const dive = practice?.diveAt;
  if (dive) delete practice.diveAt;
  const entry = dive ? practiceEntry(dive) : comparison ? [comparison.x, comparison.z + 2] : hole ? [hole.x, hole.z + 3.2] : trialStarts[startMemo - 1];
  if (entry) {
    const [x, z] = entry;
    sea.player = { ...newSwimmer(), x, z, y: -routeDepth(z, x), air: 1 };
    sea.stage = "diving";
    sea.wentOut = true;
    sea.introFrame = null;
    $("duel-controls").hidden = false;
    boatRoute.follow(sea.player, 20);
  }
  sea.world.bubble.visible = false;
  for (const f of sea.world.animals) {
    settle(f);
    f.caught = f.again = false;
    f.orb = f.bowlSlot = null;
  }
  if (dive?.returning !== undefined) {
    const fish = sea.world.animals.find(f => f.s === dive.returning);
    task.homing = true;
    sea.outing.join(fish, sea.time);
    fish.node.rotation.order = "YXZ";
    sea.lastJoined = sea.time;
  }
  showIntro(false);
  $("rest").hidden = $("result").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  updateCount();
  sea.last = performance.now();
  sea.world.follow(sea.player, 0, true, sea.introFrame);
  chart.start(sea.record,sea.player,sea.locked,sea.world.portrait);
  if (dive?.returning !== undefined) chart.joined(dive.returning, sea.player, sea.world.portrait, sea.outing.full);
  draw(0);
  if (entry) tips.tipUntil = 0;
  else say(entryTip, 2);
  refreshGuide(true);
  cues();
  audio.unlock();
  canvas.focus({ preventScroll: true });
  if (photoCheck) chapters.compare?.openPhotoCheck(photoCheck, sea.world, clearInput, () => audio.cue("secured"));
  if (needsGift(sea.record) || giftDue()) beginGift("deck");
}
export function finish() {
  if (sea.stage !== "boarding") return;
  chapters.chapterChase?.reset();
  sea.stage = "result";
  const previous = readRecord(),
    haul = sea.outing.fish.map((f) => f.s),
    ids = [...new Set(haul)];
  const next = sea.outing.end(previous);
  saveRecord(next);
  if (yearOnDeck() || seasonalWater) {
    location.href = seasonReturned();
    return;
  }
  loadChapter();
  $("result-title").textContent = ids.length
    ? "함께 돌아온 " + ids.map((i) => species[i].name).join(" · ")
    : "배로 돌아왔어요";
  const total = "바다 생물 노트 " + notebookCollection(sea.record.counts);
  const storageNote = storageOK ? "" : "이 화면을 닫으면 기록이 사라져요.";
  sea.locked = !seaOpen(sea.record);
  if (resumeBerth) saveBerth(sea.locked ? 0 : BUOYS.indexOf(sea.dock));
  const params = new URLSearchParams();
  if (ids.length) params.set("new", ids.join(","));
  if (habitsTrial) params.set("habitsTrial", "1");
  if (urlQuery.has("season")) params.set("season", SEASON.id);
  if (restoreTrial) for (const [name, value] of urlQuery) params.set(name, value);
  $("open-book").href = params.size ? "tank.html?" + params : "tank.html";
  const progress = $("forest-progress");
  progress.hidden = !sea.locked;
  if (sea.locked) {
    const count = forestCount(sea.record);
    progress.replaceChildren(story.progress(count));
    for (let i = 0; i < GOAL; i++) {
      const dot = document.createElement("i");
      dot.classList.toggle("filled", i < count);
      progress.append(dot);
    }
  }
  $("result-note").textContent = [sea.locked ? "" : total, storageNote].filter(Boolean).join(" · ");
  $("result-mode").textContent = placeName(sea.dock.z,true,sea.dock.x) + "에서 올라왔어요";
  $("place").textContent = berthName(sea.dock);
  $("again-home").hidden = !resumeBerth || sea.locked || sea.dock === HOME;
  audio.cue("recovered");
  if (needsGift(sea.record)) beginGift("result");
  else resultOnDeck();
}
export function resultActions() {
  refreshGuide(true);
  const again = $("again"), book = $("open-book"), voyage = $("result-voyage");
  // The bright button is the one the task strip speaks of.
  const leaving = !!voyage && !voyage.hidden && task.guide?.id === "far";
  const continuing = !leaving && (!!chapters.restore?.inProgress || (!!chapters.compare && !task.guide?.talk &&
    storyCollected(sea.record.counts) && !["free", "far"].includes(task.guide?.id)));
  leadKey(again, continuing);
  leadKey(book, !continuing && !leaving);
  if (voyage) leadKey(voyage, leaving);
  if (continuing) book.before(again);
  else $("again-home").before(again);
  return leaving ? voyage : chapter || continuing ? again : book;
}
function showResult() {
  $("result").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
  resultActions().focus({ preventScroll: true });
}
export function waitingPlace() {
  // Hold the breath before the turn, keeping the parrot on the float.
  const p = boardPlace(sea.dock,0,sea.time);
  if (!sea.world.captain.kid) return {...newSwimmer(), x:sea.dock.x+1.6, z:sea.dock.z+.38, y:-.14,
    surface:0, air:1, pose:1, heading:-Math.PI/2 };
  p.breathLeft = RETURN.breath - sea.landing;
  return p;
}
export function showSurfaceChoice() {
  sea.stage = "choice";
  $("transfer-text").textContent = sea.outing.batch
    ? "큰 어항으로 옮겼어요. " + (storageOK ? "노트에 적었어요." : "이 화면을 닫으면 기록이 사라져요.")
    : "부표에 도착했어요.";
  if (sea.firstTransfer) {
    $("transfer-text").textContent = lessons.bowl + (storageOK ? "" : " 이 화면을 닫으면 기록이 사라져요.");
    saveRecord(remember(sea.record, "bowl"));
    sea.firstTransfer = false;
  }
  $("surface-choice").hidden = false;
}
export function chooseSurface(board) {
  if (sea.stage !== "choice") return;
  $("surface-choice").hidden = true;
  sea.stage = board ? "boarding" : "redive";
  sea.landing = board && sea.world.captain.kid ? RETURN.breath : 0;
  clearInput();
  canvas.focus({preventScroll:true});
}
