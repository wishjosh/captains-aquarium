// What to do now: the task strip, where it points, its card, the notebook and the aquarium.
import { yearOnDeck, seasonalGuide, seasonalAim } from "./reef-year-play.mjs?v=kid77";
import { yearPages, readYearRecords } from "./reef-year.mjs?v=kid77";
import { leadKey } from "./button.mjs?v=kid77";
import { farStore } from "./far-gate.mjs?v=kid77";
import { guideFor, pastTalks, words as guideWords, STUCK } from "./reef-guide.mjs?v=kid77";
import { guideLabel } from "./reef-guide-view.mjs?v=kid77";
import { pastEntry } from "./reef-past.mjs?v=kid77";
import { places as memoPlaces } from "./reef-compare.mjs?v=kid77";
import { crevices, meadow, coralSite, denSite, fieldHints } from "./reef-field-memos.mjs?v=kid77";
import { habitatOval } from "./reef-chart.mjs?v=kid77";
import { reefSpecies as species, notebookCollection, HORSE_MACKEREL_ID } from "./reef-species.mjs?v=kid77";
import { SEASON, seasonalVisit } from "./reef-season.mjs?v=kid77";
import { placeName, FOLLOW_TRACK } from "./reef-motion.mjs?v=kid77";
import { FOREST_EDGE } from "./reef-story.mjs?v=kid77";
import { sea, task, tips, chapters, hunt } from "./reef-state.mjs?v=kid77";
import { restorePlan, restoreTrial, recordStorage, habitsTrial, urlQuery, readRecord } from "./reef-record.mjs?v=kid77";
import {
  portraitCache, say, chart, guideMemo, strip, cover, $, guideBuoy, dist, tools, boatReturn, back,
  guideBox, noteBook, talk, over,
} from "./reef-page.mjs?v=kid77";
import { draw, holdGame, releaseGame, showIntro, pause, resume } from "./reef-screen.mjs?v=kid77";
import { runsFast } from "./reef-collect.mjs?v=kid77";
import { whereIs, chapterRadio, fishRadio } from "./reef-cues.mjs?v=kid77";
import { returnToBoat, beginGift, readyOnDeck, resultOnDeck, chooseSurface, wanted } from "./reef-trip.mjs?v=kid77";
import { readyRestoration, syncChapterButtons } from "./reef-chapters.mjs?v=kid77";

export function portraitOf(id, target) {
  if (!sea.world) return;
  let photo = portraitCache.get(id);
  if (!photo) {
    photo = document.createElement("canvas");
    photo.width = 96;
    photo.height = 60;
    sea.world.portrait(id, photo);
    portraitCache.set(id, photo);
    task.photoTaken = true;
  }
  target.getContext("2d").drawImage(photo, 0, 0, target.width, target.height);
}
// A photograph borrows a corner of the sea's own picture. Paint the sea again where no frame follows.
function redrawAfterPhoto() {
  if (task.photoTaken && sea.world && sea.stage === "rest") draw(0);
  task.photoTaken = false;
}
export function tankClosed() {
  task.tankFailed = false;
  say("수조를 열 수 없어요.", 3);
  tips.noticeUntil = tips.tipUntil;
}
// The same scene with a greeting that fits a captain still in the water.
export const greeted = (scene, first) => ({ ...scene, lines: [[scene.lines[0][0], scene.lines[0][1], first], ...scene.lines.slice(1)] });
function guideState() {
  return {
    record: sea.record, chapters: !!chapters.compare, note: chapters.compare?.progress, crevices: chapters.compare?.crevices, restore: chapters.restore?.progress,
    farDone: task.farDone, carried: sea.outing.count, full: sea.outing.full, has: sea.outing.fish.map(f => f.s), nextId: chart.next,
    holds: sea.outing.holds(wanted(), sea.world.animals), pick: task.guideSaved.pick, returns: task.guideSaved.returns, homing: task.homing, today: chapters.today?.guide ?? null,
    away: [...SEASON.fish.away, HORSE_MACKEREL_ID],
  };
}
const afloatStages = ["diving", "surfacing", "transfer", "choice", "redive", "ferrying"];
const boatStages = ["ready", "deck", "jumping", "boarding", "result"];
export function refreshGuide(now = false) {
  if (!sea.world || sea.stage === "lost") return;
  const stamp = performance.now();
  if (!now && stamp < task.guideDue) return;
  task.guideDue = stamp + 200;
  if (task.guideSaved.pick != null && sea.outing.has(task.guideSaved.pick)) task.guideSaved = guideMemo.save({ ...task.guideSaved, pick: null });
  // Held under a card or the notebook, the captain is still where the dive stopped.
  const afloat = afloatStages.includes(sea.stage === "rest" ? sea.pausedStage : sea.stage);
  task.guide = seasonalGuide(afloat) ?? guideFor(guideState());
  strip.hidden = (!afloat && yearOnDeck() && sea.stage === "ready" && task.guide.id !== "year-deck") || !cover.hidden || sea.stage === "rest" || !(afloat || boatStages.includes(sea.stage)) || !!hunt.duel || !!chapters.chapterChase?.active ||
    !!chapters.restore?.active || !!chapters.compare?.active || (sea.stage === "ready" && !$("intro-info").hidden);
  strip.render(task.guide, sea.stage === "diving");
  const caption = afloat
    ? "제주 · " + placeName(sea.locked ? Math.max(FOREST_EDGE + .001, sea.player.z) : sea.player.z, !sea.locked, sea.player.x)
    : "";
  // On the boat the strip stands alone: the deck never named its place.
  const place = yearOnDeck() ? SEASON.name + (caption ? " · " + caption : " · 제주") : caption;
  if ($("mode-caption").textContent !== place) $("mode-caption").textContent = place;
  chart.goal(guideLabel(task.guide));
  leadKey($("again-dive"), task.guide.boat !== "now");
  leadKey($("board-boat"), task.guide.boat === "now");
  const voyage = $("far-voyage");
  if (voyage && !yearOnDeck()) {
    const main = task.guide.id === "far" && !voyage.hidden;
    leadKey(voyage, main);
    leadKey($("start"), !main);
  }
  redrawAfterPhoto();
}
export function setPick(id) {
  task.guideSaved = guideMemo.save({ ...task.guideSaved, pick: id });
  task.homing = false;
  refreshGuide(true);
}
export function cancelGuide() {
  if (task.homing) task.homing = false;
  else if (task.guide?.today) chapters.today?.putAway();
  else task.guideSaved = guideMemo.save({ ...task.guideSaved, pick: null });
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
  const t = task.guide?.target;
  if (!t) return null;
  if (t.kind === "season") return seasonalAim();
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
    for (const p of placeAims) if (t.left.includes(p.id) && (!aim || dist(sea.player, p) < dist(sea.player, aim))) aim = p;
  } else if (t.kind === "memo") {
    const hole = t.index === 0 && chapters.compare?.crevice(sea.player);
    aim = hole ? { kind: "point", x: hole.x, z: hole.z } : fieldAims[t.index];
  }
  else if (t.kind === "sites") aim = chapters.restore?.target(sea.player);
  else if (t.kind === "today") aim = chapters.today?.aim();
  return aim ? { ...aim, chart: aim } : null;
}
// After a minute without progress the arrow and the chart mark grow; after two, grandpa's own hint.
function tellTask() {
  const t = task.guide?.target;
  if (t?.id != null && (t.kind === "fish" || t.kind === "area") && typeof t.id === "number") {
    fishRadio(t.id, () => task.guide?.target?.id === t.id);
  } else if (t?.kind === "memo" && t.index !== 2) {
    // The unrecorded coral has two hints of its own in reef-compare.
    chapterRadio(fieldHints[t.index], { valid: () => chapters.compare?.memo === t.index });
  }
  else if (t?.kind === "sites") task.tellUntil = sea.time + 8;
}
export function guideCues(diving) {
  if (!task.guide) return undefined;
  tips.routeShown = task.guide.target?.kind === "buoy" && (diving || sea.stage === "surfacing");
  const key = task.guide.id + "|" + (task.guide.count?.[0] ?? "") + "|" + sea.outing.count;
  if (key !== task.stuckKey || !diving || sea.time < task.stuckSince) {
    task.stuckKey = key;
    task.pointing = true;
    task.stuckSince = sea.time;
    task.told = false;
  }
  const waited = sea.time - task.stuckSince, aim = diving && !hunt.duel ? taskAim() : null;
  const urge = !!aim && waited >= STUCK.point;
  if (!task.told && waited >= STUCK.tell && !hunt.duel) {
    task.told = true;
    tellTask();
  }
  const show = !hunt.duel && !chapters.chapterChase?.active && (sea.stage === "deck" || diving);
  if (tools.hidden === show) tools.hidden = !show;
  const boatNow = show && diving && task.guide.boat === "now";
  if (boatReturn.hidden === boatNow) boatReturn.hidden = !boatNow;
  if (task.guide.id === "year-seen") {
    boatReturn.classList.remove("quiet-key");
    leadKey(boatReturn, boatNow);
  }
  if (!aim) {
    strip.point(null);
    return null;
  }
  // Gone within 4, back beyond 6, and quiet while a fish is being followed.
  const inside = aim.rx ? ((sea.player.x - aim.x) / aim.rx) ** 2 + ((sea.player.z - aim.z) / aim.rz) ** 2 < 1
    : dist(sea.player, aim) < (aim.reach ?? (task.pointing ? 4 : 6));
  task.pointing = !inside;
  if (inside || (hunt.trackingTime > 0 && runsFast(hunt.tracked) && dist(sea.player, hunt.tracked.node.position) < FOLLOW_TRACK.lost)) strip.point(null);
  else {
    const from = sea.world.project(sea.player), to = sea.world.project({ x: aim.x, y: sea.player.y, z: aim.z });
    strip.point(Math.atan2(to.x - from.x, from.y - to.y), aim.rx ? null : dist(sea.player, aim), urge);
  }
  return urge && aim.chart ? { ...aim.chart, urge } : aim.chart;
}
export function pressGuide() {
  if (!task.guide || !sea.world) return;
  if (task.guide.talk) hearGuide();
  else openCard();
}
function openCard() {
  const from = holdGame();
  if (!from) return;
  refreshGuide(true);
  const water = from === "diving", actions = [];
  if (water && task.guide.boat === "panel") actions.push([guideWords.boat, () => { releaseGame(); returnToBoat(); }, false, "boat"]);
  if (water && sea.wentOut && !["buoy", "boat"].includes(task.guide.target?.kind)) {
    actions.push([guideWords.buoy, () => { task.homing = true; releaseGame(); refreshGuide(true); }, false, "buoy"]);
  }
  if (water || from === "deck") actions.push([guideWords.chart, () => { task.heldFrom = null; chart.open(); }]);
  const voyage = $("far-voyage"), leaving = !water && !!voyage && !voyage.hidden && (["far", "free"].includes(task.guide.id) || !!task.guide.later);
  if (leaving) actions.push([voyage.textContent, () => { location.href = voyage.href; }, task.guide.id === "far"]);
  actions.push([guideWords.go, releaseGame, !leaving || task.guide.id !== "far"]);
  back.opened(() => guideBox.close());
  guideBox.show(task.guide, actions);
  redrawAfterPhoto();
}
function pastList() {
  const far = restorePlan && !restoreTrial && chapters.compare?.ended ? farStore(recordStorage, {}).read() : null;
  const note = chapters.compare?.progress;
  return pastTalks({ record: sea.record, note, restore: chapters.restore?.progress, far }).map(name => pastEntry(name, note));
}
export function openNote() {
  const from = holdGame();
  if (!from) return;
  refreshGuide(true);
  back.opened(() => noteBook.close());
  const years = yearOnDeck() ? readYearRecords({ getItem: key => localStorage.getItem(key) }) : null;
  noteBook.show({
    guide: task.guide, pages: [...(chapters.today?.pages() ?? []), ...(chapters.compare?.pages() ?? [])], talks: pastList(),
    cards: species.map((s, id) => ({
      id, name: s.name, got: sea.record.counts[id] > 0, visit: seasonalVisit(id),
      photo: id === HORSE_MACKEREL_ID ? years?.year.sea.autumn?.photo : null,
    }))
      .filter(card => card.id !== HORSE_MACKEREL_ID || yearOnDeck() || card.got),
    total: notebookCollection(sea.record.counts),
    seasons: years ? yearPages(years) : [],
    onCard: id => openTank(id),
    // Seeing a talk again changes no record: it only plays and returns to the notebook.
    onTalk({ scene }) {
      const deck = task.heldFrom === "ready";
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
  if (urlQuery.has("season") || yearOnDeck()) params.set("season", SEASON.id);
  if (urlQuery.has("seasonTrial")) params.set("seasonTrial", "1");
  if (embed) params.set("embed", "1");
  if (id != null) params.set("card", id);
  return params.size ? "tank.html?" + params : "tank.html";
}
export function openTank(id) {
  const from = holdGame();
  if (!from) return;
  if (from === "ready" || from === "result") {
    task.heldFrom = null;
    back.go(tankAddress(id, false));
    return;
  }
  back.opened(() => over.close());
  over.show(tankAddress(id, true), guideWords.tank);
}
export function hearGuide() {
  if (!sea.world || $("talk").open || hunt.duel || chapters.restore?.active || chapters.compare?.active) return;
  // Another tab may already have heard it.
  if (sea.stage !== "rest") sea.record = readRecord();
  chapters.compare?.sync();
  refreshGuide(true);
  const kind = task.guide?.talk;
  if (!kind) return;
  if (kind === "today") return void chapters.today?.listen(afterTalk);
  const chapterFour = !["gift", "request", "debrief"].includes(kind);
  if (sea.stage === "ready" || sea.stage === "result") {
    if (kind === "gift") beginGift(sea.stage);
    else if (chapterFour) readyRestoration();
    else if (sea.stage === "ready") readyOnDeck();
    else resultOnDeck();
    return;
  }
  if (!["deck", "diving", "choice"].includes(sea.stage)) return;
  if (kind === "gift") {
    beginGift(sea.stage, sea.stage !== "deck");
    return;
  }
  if (chapterFour && !["found", "report", "promise"].includes(kind)) {
    chapters.restore?.board();
    return;
  }
  pause();
  if (sea.stage !== "rest") return;
  $("rest").hidden = true;
  const done = () => {
    syncChapterButtons();
    afterTalk();
  };
  if (kind === "request") chapters.compare.ask(done);
  else if (kind === "debrief") chapters.compare.back(syncChapterButtons, { first: guideWords.afloat.debrief, afterNote: afterTalk });
  else if (!chapters.restore.hear(done)) done();
}
function afterTalk() {
  const from = sea.pausedStage;
  resume();
  refreshGuide(true);
  if (from === "choice" && sea.stage === "choice") chooseSurface(false);
}
