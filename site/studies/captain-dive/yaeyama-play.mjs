// Yaeyama as it is played. The first chapter, "the weir at low tide": the captain walks where the water is shallow and swims where it is
// deep, and does the nine steps of yaeyama-rules.mjs one after another. Only the Yaeyama record is written.
// Each later chapter supplies the same set of scene hooks to this page. See secondChapter.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid74";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid74";
import { createView, LOOK } from "./yaeyama-view.mjs?v=kid74";
import { seaCaptain } from "./sea-captain.mjs?v=kid74";
import { seaStick } from "./sea-stick.mjs?v=kid74";
import { seaRing } from "./sea-ring.mjs?v=kid74";
import { enableTap, seaCurtain, seaCut, seaHands, seaSheet } from "./sea-cover.mjs?v=kid74";
import { loadReefModels } from "./reef-fish.mjs?v=kid74";
import { guideView, guideCard, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid74";
import { seaCamera } from "./yaeyama-photo.mjs?v=kid74";
import { photoView, sideOf } from "./far-turtle-swim.mjs?v=kid74";
import { STARTS, PLACES, TIDE, FISH, bottom, depthAt, groundUnder, keepClear, newFloater, swim, blocked, weirAt, WEIR, nextOnWay, wayLength, afloat, footing, wallShut, people, gently } from "./yaeyama-sea.mjs?v=kid74";
import * as R from "./yaeyama-rules.mjs?v=kid74";
import * as H from "./yaeyama-habits.mjs?v=kid74";
import { talks, blueTalk, reasonTalk, calls, hints, seen, words } from "./yaeyama-words.mjs?v=kid74";
import { yaeyamaTalk } from "./yaeyama-talk.mjs?v=kid74";
import { yaeyamaNote, portraits, cardOf, key as makeKey } from "./yaeyama-note.mjs?v=kid74";
import { createCast } from "./yaeyama-cast.mjs?v=kid74";
import { otherGround } from "./yaeyama-ground.mjs?v=kid74";
import { canStart2, isStep2, start2 } from "./yaeyama2-rules.mjs?v=kid74";
import { canStart3, isStep3, start3 } from "./yaeyama3-rules.mjs?v=kid74";
import { canStart4, isStep4, start4 } from "./yaeyama4-rules.mjs?v=kid74";
import { canStart5, isStep5, start5 } from "./yaeyama5-rules.mjs?v=kid74";
import { seen3, words3 } from "./yaeyama3-words.mjs?v=kid74";
import { seen4, words4 } from "./yaeyama4-words.mjs?v=kid74";
import { thirdChapter } from "./yaeyama3-play.mjs?v=kid74";
import { fourthChapter } from "./yaeyama4-play.mjs?v=kid74";
import { bonusChapter } from "./yaeyama5-play.mjs?v=kid74";
import { seen5 } from "./yaeyama5-words.mjs?v=kid74";
import { secondChapter } from "./yaeyama2-play.mjs?v=kid74";
import { seen2, words2 } from "./yaeyama2-words.mjs?v=kid74";
import { seaPick } from "./sea-pick.mjs?v=kid74";
import { heeded, headingTo, turnRound, TURN } from "./yaeyama-heed.mjs?v=kid74";
import { bowlHands, holdFrom, stepUp, BOWL } from "./yaeyama-bowl.mjs?v=kid74";
import { GRANDFATHER } from "./yaeyama3-lantern.mjs?v=kid74";

const $ = id => document.getElementById(id);
const canvas = $("water"), hud = $("hud"), stick = $("stick"), meter = $("track-meter"), grip = $("grip"), later = $("later"), call = $("call"), sheet = $("sheet");
const rigFile = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid74";
const query = new URLSearchParams(location.search);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const gapTo = p => Math.hypot(captain.x - p.x, captain.z - p.z), turnFrom = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

const view = createView(canvas), nightLighting = "lamp" in view;
const loader = new GLTFLoader();
const [asset, snapper, reefFish] = await Promise.all([
  loader.loadAsync(new URL(rigFile, import.meta.url).href),
  loader.loadAsync(new URL("../faceted-habitat/assets/RedSnapper-source.glb", import.meta.url).href),
  loadReefModels([1], { sea: true }),
]);
const cast = await createCast(view, snapper);
// The shore, its animals and Nagi predate the rig. A different seabed can hide them as a set.
const shore = view.scene.children.filter(node => !node.isLight);
const weir = { bottom, groundUnder, newFloater, swim, keepClear, blocked, depthAt, afloat, footing, shelves: wallShut };
// Nagi in the water, wherever the page has put her: a swimmer goes round her.
people.push(cast.nagi.body);
let terrain = weir, hiddenShore = [];
function setGround(value = null) {
  terrain = value ? otherGround({ ...value, people, turns: gently }) : weir;
  if (value && !hiddenShore.length) {
    hiddenShore = shore.filter(node => node.visible);
    for (const node of hiddenShore) node.visible = false;
  } else if (!value) {
    for (const node of hiddenShore) node.visible = true;
    hiddenShore = [];
    showRock();
  }
}
const body = seaCaptain(asset, view, { terrain: () => terrain, shade: LOOK.shade, foam: LOOK.foam }), { captain, rig, helmetParts, place } = body;
const audio = new CaptureAudio();
addEventListener("pointerdown", () => audio.unlock(), { capture: true });

// ---- The record ----
// `?again=<step>` plays a scene on its own record. Only newly met creatures can be kept.
const store = R.yaeyamaStore(), again = R.steps.some(step => step.id === query.get("again")) || [isStep2, isStep3, isStep4, isStep5].some(isStep => isStep(query.get("again"))) ? query.get("again") : null;
const original = store.read(), replayStart = again ? R.againRecord(again) : null;
const stepNow = () => chapter ? record[chapter.key].step : record.step;
let record = replayStart ?? original, warned = false, filledNote = false;
function save(next) {
  const step = stepNow(), previous = chapter;
  if (again) {
    record = R.normalize(next);
    if (store.writeReplaySightings(replayStart, record)) filledNote = true;
  } else record = store.write(next);
  if (!store.kept && !warned) { warned = true; say("", store.stale ? words.stale : words.lost); }
  chapter = currentChapter();
  if (previous !== chapter) {
    previous?.leave?.();
    if (terrain !== weir) setGround();
    handsAhead();
  }
  showRock();
  if (chapter !== previous || stepNow() !== step) entered();
}
// The young clams on the flat rock, under their net until it is taken up in chapter two.
function showRock() {
  const { net } = record.clams, { count, underNet } = R.rockClams(record);
  view.rock.show(net && terrain === weir ? count : 0, net && underNet);
}

// ---- The stick ----
const thumb = seaStick({ canvas, stick, playable: () => playable() }), { letGo } = thumb;

// ---- What lies over the sea: talk, notebook, sheets, the hand scenes. One at a time; the sea waits. ----
const showSheet = seaSheet(sheet, { letGo, makeKey });
const scissors = seaCut($("cut"), { letGo, reduced }), cut = scissors.run;
const veil = seaCurtain({ get: $, letGo, place }), { draw: drawCurtain, hide: hideCurtain, showWait: showInternetWait, loadScene } = veil;
const talk = yaeyamaTalk($("talk")), back = backCloses(), strip = guideView({ host: $("sea-guide"), enableTap, onPress: openCard });
// The just-taken photo has a pattern before its card is written to the book.
const portrait = portraits(view, cast, snapper, reefFish, () =>
  record.three?.step === "manta" ? chapter.rock?.mine : record.three?.pattern);
const guideArea = $("sea-guide");
new ResizeObserver(([entry]) => {
  hud.style.setProperty("--guide-height", entry.contentRect.height + "px");
}).observe(guideArea);
const note = yaeyamaNote({ enableTap, portrait, onClose(run) { back.closed(); run?.(); } });
const card = guideCard({ enableTap, onClose(run) { back.closed(); run?.(); } });
const noteKey = toolButton("guide-note-open", "note");
$("sea-tools").append(noteKey);
noteKey.onclick = () => openNote();
enableTap(noteKey);
const skip = () => chapter ? chapter.skip() : save(R.skipBlue(record));
later.onclick = () => { if (playable() && taskNow().skip) skip(); };
enableTap(later);
let busy = false;
// `busy`: a small thing plays out by itself (an animal being wrapped) before the next begins.
let ways = null; // the way to the other seas
const covered = () => talk.open || note.open || card.open || sheet.open || !!hands.now || scissors.on || veil.up || !!ways?.open;
const playable = () => started && !covered() && !busy;
let started = false;

let speaker = null; // the one he looks at while they talk
function tell(lines, then) {
  letGo();
  talk.show(lines, () => { view.speaks = null; then?.(); }, (who, index) => {
    view.speaks = who;
    if (who === "kid" && record.three) $("talk-speaker").textContent = record.four ? words4.captain : words3.captain;
    // Nagi waves with the first word, and shows him the red soil with the hand down to it. After that the two look at each other.
    const { nagi } = cast, first = who === "nagi" && !index, shows = first && lines === talks.getto;
    nagi.pose = first && record.step === "arrive" ? "wave" : shows ? "down" : who === "nagi" && record.step === "blue" ? "point" : "stand";
    nagi.gaze = shows ? PLACES.soil : null;
    // Only who stands in the scene can be looked at. Grandfather is there on the winter night; elsewhere he and the doctor speak by radio.
    speaker = heeded(lines, index, { nagi: nagi.node.visible && nagi, grandpa: view.season === "night" && terrain === weir && GRANDFATHER });
  });
}
// While they talk he turns to who speaks, on his feet with small steps, afloat more slowly.
function heed(dt) {
  const who = body.now, { nagi } = cast;
  nagi.heeds = talk.open;
  if (!talk.open) { speaker = null; nagi.gaze = null; }
  if (speaker && (!holds || borne > .5)) face(who, headingTo(captain, speaker), dt);
  else if (!holds && !waits) who.turning = 0;
}
function face(who, to, dt) {
  turnRound(who, to, dt, body.swims ? TURN.water : TURN.land);
  captain.heading = who.heading;
  if (body.swims) return;
  const pace = Math.min(1, Math.abs(who.turning) / 1.6);
  who.phase = (who.phase + pace * 1.35 * dt) % 1;
  who.moving = Math.max(who.moving, .5 * pace);
}
let callLeft = 0;
function say(who, text, seconds = 6) {
  call.replaceChildren();
  if (who) { const name = document.createElement("b"); name.textContent = who; call.append(name); }
  call.append(text);
  call.hidden = false;
  callLeft = seconds;
}
function nextChapter() {
  if (again) return null;
  const next = chapters.find(ch => ch !== chapter && starts[ch.key].can(record));
  if (!next) return null;
  const { label, start } = starts[next.key];
  return { key: next.key, label: next.label ?? label, begin: next.begin ?? (() => save(start(record))) };
}
const canVisit = () => !again && record.four?.step === "done" && !!chapter.visit;
// A prototype can leave coordinates on a view without a lamp renderer.
// Restore the view's capability check before selecting another season.
function resetLamp() {
  if (!nightLighting) delete view.lamp;
}
function openSeasons() {
  if (!canVisit() || covered()) return;
  const seasons = [["first", "초여름 낮"], ["summer", "한여름"], ["autumn", "가을"], ["night", "겨울밤"], ["moon", "보름밤"]];
  showSheet(words4.seasons, [], [
    ...seasons.map(([season, name]) => [name, () => { resetLamp(); chapter.visit(season); }]),
    ["돌아가기", null, "quiet-key"],
  ]);
}
function openNote(at) {
  if (covered() || busy) return;
  letGo();
  note.show({ record, task: taskNow(), at, onScene: record.step === "done" && !again ? playAgain : null, next: nextChapter(), onSeasons: canVisit() ? openSeasons : null });
  back.opened(() => note.close());
}
function openCard() {
  if (covered() || busy) return;
  if (waiting()) { left = false; return; } // the scene he left opens again where he stands
  letGo();
  const task = taskNow(), fresh = nextChapter(), actions = [[words.go, null, !fresh]];
  if (fresh) actions.push([fresh.label, fresh.begin, true]);
  if (canVisit()) actions.unshift([words4.seasons, openSeasons, true]);
  if (record.step === "done" && !again) actions.unshift([words.scenes, () => openNote("scenes")]);
  if (task.skip) actions.unshift([task.skip, skip]);
  card.show({ line: task.line, count: task.count, why: task.why, icon: "spot" }, actions);
  back.opened(() => card.close());
}
const seenSheet = (id, then) => {
  audio.cue("recovered");
  showSheet(seen[id] ?? seen2[id] ?? seen3[id] ?? seen4[id] ?? seen5[id], [cardOf(portrait, id, record.met[id] ?? record[chapter?.key]?.met?.[id])], [[words.write, then, ""]]);
};
const seenPhoto = (id, then) => { busy = false; seenSheet(id, then); };
const paragraph = text => { const p = document.createElement("p"); p.textContent = text; return p; };
const playAgain = step => back.go("yaeyama.html?again=" + step);

// ---- The hand scenes: another screen each, opened over this one ----
const handFiles = { measure: "./yaeyama-measure.mjs?v=kid74", coral: "./yaeyama-coral.mjs?v=kid74", getto: "./yaeyama-getto.mjs?v=kid74", clam: "./yaeyama-clam.mjs?v=kid74" };
const handsOf = () => Object.keys(chapter?.hands ?? handFiles);
const hands = seaHands({ host: $("hands"), letGo, file: kind => chapter?.hands[kind] ?? handFiles[kind], options: { reduced, again: !!again, audio },
  leaving: () => movePost(), gone: () => { last = 0; }, left: () => { left = true; } }), openHand = hands.open;
// Those of the chapter that is being played by then.
const handsAhead = () => hands.ahead(handsOf);
let left = false; // a scene was left unfinished: its place waits until he has stepped away or presses the line
const waiting = () => left && (chapter ? chapter.waits : ["coral", "getto", "clam"].includes(record.step));

// ---- The steps ----
const ring = seaRing(meter, view, (x, z) => terrain.bottom(x, z)), fillRing = ring.fill;
let called = false, stepAge = 0, introDue = false, intro = null, shoalFrom = { x: 4.4, z: 3.7 }, haul = H.newHaul(), missed = 0, wrapped = 0, printLeft = 0;
function movePost() { if (chapter) chapter.post(); else cast.post(record.step === "done" ? "end" : record.step); }
// A step has begun, by play or by opening the page at it.
function entered(fresh = false) {
  // In landscape the grid column already fits its label. Keep the margin on the viewport.
  strip.root.style.maxWidth = ["three", "four", "kume"].includes(chapter?.key) ? "min(100%, 100vw - 24px)" : "";
  stepAge = 0;
  left = false;
  ways?.refresh(); // the end of a chapter may have opened another sea
  if (veil.up) hideCurtain();
  if (chapter) {
    introDue = false;
    cast.nagi.pose = "stand";
    resetLamp();
    chapter.enter(fresh);
    if (again && chapter.stepOver(record, again)) intro = againOver;
    return;
  }
  introDue = ["blue", "turtle", "tide", "end"].includes(record.step);
  ring.clear();
  cast.nagi.pose = record.step === "arrive" ? "wave" : "stand";
  if (fresh || hands.now || !cast.onScreen(cast.nagi)) movePost();
  else if (!["done", "end", "turtle"].includes(record.step)) cut(movePost);
  if (record.step === "tide") { cast.shoal = null; haul = H.newHaul(); }
  if (again && R.stepOver(record, again)) intro = againOver;
}
function againOver() {
  showSheet(words.againOver, [paragraph(filledNote ? "노트의 빈칸을 채웠어요." : words.againNote)], [
    [words.scenes, () => { back.go("yaeyama.html?note=scenes"); }], [words.around, () => { back.go("yaeyama.html"); }]]);
}
const PALED = .28; // about one step of the colour card, the least that is seen from the sea
function openSeason() {
  view.dusk = 0;
  view.level = TIDE.low;
  view.pale = PALED;
  cast.shoal = null;
  cast.bowl.visible = false;
  cast.post("end");
  drawCurtain(words.season, words.heat, STARTS.end);
}
const beginTwo = () => save(start2(record));
function theEnd() {
  audio.cue("recovered");
  showSheet(words.over, [paragraph(words.next)], [
    [words2.start, beginTwo, ""], [words.around, null], [words.scenes, () => openNote("scenes")], [words.home, () => { back.go("jeju.html"); }, "quiet-key"]]);
}
const near = {}; // what the task line knows of the moment
const taskNow = () => chapter ? chapter.task() : R.taskOf(record, near);
// Shared page services. Factories only bind callbacks. ready() may load assets, enter(fresh) sets
// the light, water, ground and opening lines, post() moves Nagi. step() also runs during talk,
// steps(there, dt) only during play. Return false there to allow encounters from chapter one.
// draw(time, dt) follows the captain and cast. leave() hides the chapter's own scenery.
const page = { view, rig, nextChapter, openSeasons, setGround, place, reduced, enableTap, cast, captain, audio, words, again, near, save, say, tell, showSheet, paragraph, openNote, openHand, cut, wrapUp, goTo: address => back.go(address), seenSheet, seenPhoto, letBe, fillRing, loadScene, curtain: drawCurtain,
  get record() { return record; }, get left() { return left; }, get playable() { return playable(); }, get swims() { return body.swims; }, get busy() { return busy; }, get aiming() { return photo.held; }, get covered() { return covered(); }, rest() { busy = false; }, afterHand(run) { hands.after(run); } };
const starts = {
  two: { can: canStart2, start: start2, label: words2.start },
  three: { can: canStart3, start: start3, label: words3.start },
  four: { can: canStart4, start: start4, label: words4.start },
  kume: { can: canStart5, start: start5 },
};
const chapters = [secondChapter(page), thirdChapter(page), fourthChapter(page), bonusChapter(page)];
// The last one begun, but for the bonus: that one only while he is there.
const currentChapter = () => chapters.findLast(ch => record[ch.key] && ch.here !== false);
let chapter = currentChapter();

// Takes the animal in and, once it hangs in the bubble, goes on.
function wrapUp(id, at, extra, then) {
  busy = true;
  letGo();
  cast.wrap(id, at, extra);
  audio.cue("secured");
  wrapped = 0;
  wrapThen = then;
}
let wrapThen = null, release = null;
const besides = { x: 0, y: 0, z: 0, size: 1, much: 0, side: 1 };
function bubbleSpot(size) {
  // Beside him, on the side away from the edge of the picture and otherwise where the water is deeper: under its face, or as low as the
  // floor lets it be. It stays on that side.
  const off = captain.x - view.centre.x, far = size + .42, floor = side => terrain.bottom(captain.x + side * far, captain.z + .1);
  if (!cast.held.t) besides.side = Math.abs(off) > 1 ? -Math.sign(off) : floor(-1) < floor(1) - .1 ? -1 : 1;
  const x = captain.x + besides.side * far;
  Object.assign(besides, { x, y: Math.max(floor(besides.side) + size * .84, view.level - size * 1.06), z: captain.z + .1 });
  return besides;
}
// What his hand goes to: the bubble itself, where it is now.
const inHand = { x: 0, y: 0, z: 0, size: 1, much: 0 };
function carried() {
  const { held, bubble } = cast;
  if (!held.id) return null;
  return Object.assign(inHand, { x: bubble.position.x, y: bubble.position.y, z: bubble.position.z, size: bubble.scale.x, much: held.away ? 0 : Math.min(1, held.t * 2) });
}
function measured(id) {
  openHand("measure", { species: id }, ({ cm }) => {
    const first = !record.carried.length;
    hands.after(() => {
      cast.drop();
      if (id === "goatfish") H.letGoat(cast.goat, captain); else if (id === "porcupine") H.letPuffer(cast.puffer, captain, depthAt);
      tell(reasonTalk(id, first));
    });
    save(R.carry(R.meet(record, id, cm), id));
  });
}
const onBowl = { goatfish: goat => H.goatNear(goat, captain), porcupine: puffer => H.pufferNear(puffer, captain) };
function meeting(dt) {
  // Who is within reach now, and what the hand should know of it.
  let who = null, at = null, extra = {}, hint = null, seconds;
  const open = id => !record.met[id];
  if (record.step === "pool") {
    if (open("goatfish") && gapTo(cast.goat) < 4.6) {
      near.who = "goatfish";
      hint = cast.goat.mode === "look" ? hints.goatLook : onBowl.goatfish(cast.goat) ? hints.goatBeside : hints.goatDig;
      if (!called && gapTo(cast.goat) < 4.4) { called = true; say("나기", calls.goatfish); }
      if (onBowl.goatfish(cast.goat)) { who = "goatfish"; at = cast.goat; }
    }
    if (open("porcupine") && gapTo(cast.puffer) < 4) {
      near.who = "porcupine";
      hint = cast.puffer.puffed ? hints.puffed : onBowl.porcupine(cast.puffer) ? hints.puffBeside : hints.puffCalm;
      if (onBowl.porcupine(cast.puffer)) { who = "porcupine"; at = cast.puffer; }
    }
    if (open("linckia") && gapTo(PLACES.star) < 2.2) {
      near.who = "linckia";
      hint = hints.star;
      if (H.starNear(PLACES.star, captain)) { who = "linckia"; at = PLACES.star; seconds = H.STAR.seconds; }
    }
  } else if (R.orderOf(record.step) >= R.orderOf("blue") && ["blue", "done"].includes(record.step)) {
    if (open("cyanea")) {
      const n = cast.nooks.reduce((a, b) => gapTo(b.rule.home) < gapTo(a.rule.home) ? b : a);
      if (gapTo(n.rule.home) < 2.6) {
        hint = n.rule.hidden ? hints.nookHidden : hints.nookOut;
        if (H.nookNear(n.rule, captain)) { who = "cyanea"; at = n.rule; extra = { index: n.index }; }
      }
    }
    if (!who && !hint && open("coelestis")) {
      const i = H.nearestIn(cast.damselAt, captain);
      if (i >= 0) { who = "coelestis"; at = cast.damselAt[i]; extra = { index: i }; hint = hints.damsel; }
    }
  }
  near.hint = hint;
  fillRing(who, at, dt, seconds, (id, from) => {
    // The star stays where it is: it is only looked at.
    if (id === "linckia") return seenSheet(id, () => save(R.meet(record, id)));
    wrapUp(id, from, extra, () => {
      if (record.step === "pool") return measured(id);
      seenSheet(id, () => letBe(id, () => save(id !== "cyanea" ? R.meet(record, id) : R.findBlue(record, id))));
    });
  });
}
// After a close look the bubble is drawn open by hand and the fish goes its way.
function letBe(id, keep) {
  haul = H.newHaul();
  release = () => {
    release = null;
    cast.held.away = 1;
    audio.cue("impact");
    setTimeout(() => {
      cast.drop();
      busy = false;
      keep();
    }, 650);
  };
}
// Where the next thing is, for the mark on the floor and the arrow of the strip.
const spot = { x: 0, z: 0 };
function target() {
  if (chapter) return chapter.target();
  const step = record.step;
  if (step === "arrive" || step === "end") return Object.assign(spot, { x: cast.nagi.x, z: cast.nagi.z, y: undefined, wide: 1, tall: 2.1, reach: 2.3 });
  if (step === "pool") {
    const id = taskNow().who, at = { goatfish: cast.goat, porcupine: cast.puffer, linckia: PLACES.star }[id];
    return at && Object.assign(spot, { x: at.x, z: at.z, y: undefined, wide: 1.35, tall: id === "linckia" ? .8 : 1.3, reach: 0 });
  }
  const at = PLACES[taskNow().place];
  if (!at || step === "tide" && near.there) return null;
  return Object.assign(spot, { x: at.x, z: at.z, y: undefined, wide: 1, tall: 1.2, reach: at.reach });
}
function steps(dt) {
  stepAge += dt;
  if (intro && playable()) { const run = intro; intro = null; return run(); }
  if (introDue && playable() && stepAge > .7) {
    introDue = false;
    if (record.step === "end") { openSeason(); return; }
    const lines = record.step === "blue" ? blueTalk(R.remembersJeju("blue")) : talks[record.step];
    return tell(lines, () => { cast.nagi.pose = "stand"; });
  }
  const at = target(), step = record.step;
  if (left && !chapter?.holdLeft && at && gapTo(at) > at.reach + .7) left = false;
  if (!playable() || introDue) return;
  const there = at && !left && gapTo(at) < at.reach;
  if (chapter) {
    // Once the chapter is over the fish that were left for later can still be met.
    if (!chapter.steps(there, dt)) meeting(dt);
    return;
  }
  if (step === "arrive" && there) return tell(talks.arrive, () => save(R.arrived(record)));
  if (step === "end" && there) return tell(talks.end, () => { save(R.finish(record)); if (!again) theEnd(); });
  if (step === "coral" && there) return tell(talks.coral, () => openHand("coral",
    { drawing: 1, truth: { branch: 1, table: 0, mound: 1 }, temp: 28, compare: { place: "제주", month: 6, temp: 21 } }, sheet => save(R.drawCorals(record, sheet))));
  if (step === "getto" && there) return tell(talks.getto, () => openHand("getto", {}, ({ planted }) => { hands.after(() => tell(talks.gettoDone)); save(R.plantGetto(record, planted)); }));
  if (step === "clam" && there) return tell(talks.clam, () => openHand("clam", {}, result => save(R.placeClams(record, result))));
  if (["pool", "blue", "done"].includes(step)) meeting(dt);
}

// ---- The turtle, and what else is photographed ----
const water = view.scene.getObjectByName("water"), photo = seaCamera({ hud, view, audio, start: letGo, hidden: () => [rig.root, ...helmetParts, cast.ring, water] });
const turtleShot = { name: words.print, at: cast.turtleNode.position, over: true,
  shot() {
    // `photoView` counts its heading from +x, as the turtle's own chapter does.
    const t = cast.turtle, at = { x: t.x, y: cast.turtleNode.position.y, z: t.z, heading: t.heading - Math.PI / 2 };
    return photoView(1, at, sideOf(at, captain), cast.turtleNode.scale.x);
  },
  taken() { seenPhoto("turtle", () => save(R.photographTurtle(record))); },
};
function turtleSubject() {
  if (record.step !== "turtle") return null;
  const t = cast.turtle, on = playable() && body.swims && !introDue, ready = on && H.turtleNear(t, captain);
  if (on) near.hint = t.shy > 0 ? hints.turtleShy : gapTo(t) < 9 && !ready ? hints.turtleWait : null;
  return Object.assign(turtleShot, { on, ready });
}
function shooting(dt) {
  const subject = chapter ? chapter.subject() : turtleSubject();
  if (photo.held && subject) body.face(subject.at, dt);
  if (photo.step(dt, subject)) busy = true;
}

// ---- The evening: the water comes back, the shoal comes in, the bowl is lifted ----
function evening(dt) {
  near.there = near.over = false;
  if (record.step !== "tide") return;
  const inside = weirAt(captain.x, captain.z).off < 0 && captain.z > WEIR.z - WEIR.r;
  if (!introDue && !veil.up) {
    view.dusk = Math.min(1, view.dusk + dt / 18);
    if (inside || view.level > 0) view.level = Math.min(TIDE.evening, view.level + dt * .02);
  }
  const spot = PLACES.tide, there = gapTo(spot) < (cast.shoal ? 2.2 : spot.reach) && !introDue;
  if (!there) { if (cast.shoal && !busy) { cast.shoal = null; cast.bowl.visible = false; } return; }
  near.there = true;
  if (!cast.shoal) { cast.shoal = H.newShoal(shoalFrom); haul = H.newHaul(); }
  if (!busy && !cast.shoal.lifted) H.stepShoal(cast.shoal, captain, bowlAt, view.dusk > .35, dt);
  near.over = H.shoalOver(cast.shoal);
  if (missed > 0) { missed -= dt; near.hint = hints.missed; }
}
const bowlAt = { x: PLACES.tide.x + 1.05, z: PLACES.tide.z - .2 }, grasp = bowlHands(rig);
let holds = false, waits = false, risen = 0, borne = 0, looksUp = 0;
// He takes the bowl in both hands once the shoal is over it, or as soon as the child draws at it, and lets go of it when he walks on. While he waits
// for the shoal he does not stand in the bowl: he steps back from it as far as he will hold it from.
function takeBowl(dt) {
  const shoal = record.step === "tide" ? cast.shoal : null, who = body.now, stands = !!shoal && !body.swims && captain.speed <= .3;
  if (!stands) holds = false;
  else if (haul.held || haul.pulled > .02 || near.over || shoal.lifted) holds = true;
  waits = stands && !holds && !talk.open && Math.hypot(who.x - bowlAt.x, who.z - bowlAt.z) < BOWL.far + .01;
  if (!holds && !waits || borne > .5) return;
  if (stepUp(who, holdFrom(who, bowlAt), dt) > .004) weir.keepClear(who, view.level);
  captain.x = who.x;
  captain.z = who.z;
  face(who, headingTo(who, bowlAt), dt);
}
function drawBowl(dt) {
  const shoal = record.step === "tide" ? cast.shoal : null, { bowl } = cast, at = rig.root.position, ease = rate => 1 - Math.exp(-rate * dt);
  bowl.visible = !!shoal;
  if (shoal) {
    // It comes up with his hands: a quick pull does not leave them behind.
    const low = terrain.bottom(bowlAt.x, bowlAt.z) + .16;
    risen += Math.max(-3 * dt, Math.min((.35 + 2.5 * grasp.share) * dt, haul.pulled - risen));
    // Lifted, it is in his hands and turns about with him.
    borne += ((shoal.lifted && grasp.share === 1 ? 1 : 0) - borne) * ease(9);
    const turned = body.now.heading, x = at.x + Math.sin(turned) * BOWL.far, z = at.z - Math.cos(turned) * BOWL.far;
    bowl.position.set(bowlAt.x + (x - bowlAt.x) * borne, low + risen * .75, bowlAt.z + (z - bowlAt.z) * borne);
  } else risen = borne = 0;
  bowl.userData.risen = risen;
  looksUp += ((talk.open ? 1 : 0) - looksUp) * ease(5);
  // The hands close on it once he stands before it.
  const there = shoal && Math.hypot(at.x - bowl.position.x, at.z - bowl.position.z) < BOWL.far + .25;
  grasp.draw(dt, holds && !!there, bowl.position, risen, looksUp);
}
function lifted() {
  if (!H.liftBowl(cast.shoal)) {
    haul = H.newHaul();
    missed = 2.4;
    audio.cue("miss");
    return;
  }
  // The shoal is in it: it stays up until the words are over.
  cast.shoal.lifted = haul.held = true;
  haul.pulled = 1;
  busy = true;
  audio.cue("recovered");
  setTimeout(() => {
    busy = false;
    tell(reasonTalk("rabbitfish", !record.carried.length), () => save(R.liftShoal(record)));
  }, 700);
}

// ---- Something in the sea to take hold of: drag it, or tap it three times ----
let gripTouch = null;
const pulls = () => release ? "bubble" : record.step === "tide" && cast.shoal && cast.shoal.mode !== "out" && playable() ? "bowl" : null;
function pulled(done) {
  if (!done) return;
  gripTouch = null;
  haul.held = false;
  if (release) release();
  else if (pulls() === "bowl") lifted();
}
grip.addEventListener("pointerdown", e => {
  if (e.button !== 0 || gripTouch) return;
  e.preventDefault();
  gripTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), base: haul.pulled, moved: 0 };
  haul.held = true;
  grip.setPointerCapture(e.pointerId);
});
grip.addEventListener("pointermove", e => {
  if (gripTouch?.id !== e.pointerId) return;
  // The bowl goes up; the bubble may be drawn any way.
  const far = release ? Math.hypot(e.clientX - gripTouch.x, e.clientY - gripTouch.y) : gripTouch.y - e.clientY;
  gripTouch.moved = Math.max(gripTouch.moved, Math.abs(far));
  pulled(H.drag(haul, far + gripTouch.base * H.HAUL.reach));
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) grip.addEventListener(type, e => {
  if (gripTouch?.id !== e.pointerId) return;
  const tap = type === "pointerup" && gripTouch.moved < H.HAUL.tapSlop;
  gripTouch = null;
  haul.held = false;
  if (tap) pulled(H.tapHaul(haul));
});
grip.addEventListener("keydown", e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); if (!e.repeat) pulled(H.tapHaul(haul)); } });
grip.addEventListener("contextmenu", e => e.preventDefault());
function drawGrip(dt) {
  const what = pulls();
  H.restHaul(haul, dt);
  if (grip.hidden !== !what) grip.hidden = !what;
  if (!what) return;
  const at = view.project(what === "bubble" ? cast.bubble.position : cast.bowl.position);
  grip.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
  grip.setAttribute("aria-label", what === "bubble" ? hints.release : hints.bowl);
  grip.classList.toggle("now", what === "bubble" || !!near.over);
  grip.classList.toggle("quiet", what === "bowl" && !near.over);
}

// ---- One frame ----
let time = 0, last = 0;
function drawCaptain(dt) {
  body.draw(time, dt, { gesture: photo.pose, onLand: !!chapter, talking: talk.open, below: chapter?.below ?? null, sideways: chapter?.aside ?? 0, carries: carried() });
  stick.classList.toggle("swimming", body.swims);
}
const turn = { x: 0, z: 0, wide: 1, tall: 1.2, reach: 0 }; // the next open place on the way
function route(goal) {
  return chapter?.way?.(goal) ?? (terrain === weir
    ? { at: nextOnWay(captain, goal, view.level), far: wayLength(captain, goal, view.level) }
    : { at: goal, far: gapTo(goal) });
}
function drawGuide() {
  const task = taskNow(), show = started && !veil.up && !talk.open, held = release ? hints.release : near.hint, goal = target();
  // With the weir in between, the mark and the arrow lead by way of the gap.
  const way = goal && route(goal), next = way?.at, at = next && next !== goal ? Object.assign(turn, { x: next.x, z: next.z }) : goal;
  hud.classList.toggle("talking", talk.open);
  strip.hidden = !show || busy && !release || !!chapter?.quiet;
  later.hidden = !show || busy || !task.skip || photo.shown;
  // While Nagi speaks of one coral, the mark is on that one.
  const spoken = started && !veil.up && talk.open && chapter ? chapter.spoken : null;
  cast.mark(spoken ? spoken : show && !busy && at && !(photo.shown && chapter) && !(near.who === "goatfish" && gapTo(at) < 2) ? at : null, time);
  if (terrain !== weir && cast.ring.visible) {
    const p = spoken ?? at;
    cast.ring.position.y = (p.y ?? terrain.bottom(p.x, p.z)) + .05;
  }
  if (strip.hidden) return;
  strip.root.classList.toggle("now", !!near.over);
  strip.render({ id: task.id, line: waiting() ? hints.resume : held && !near.over ? held : task.line, count: task.count, why: task.why, icon: "spot" });
  const far = way?.far;
  if ((far > 3 || at === turn) && !busy) {
    const from = view.project({ x: captain.x, z: captain.z }), to = view.project(at);
    strip.point(Math.atan2(to.x - from.x, from.y - to.y), far);
  } else strip.point(null);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (hands.now) return; // the hand scene draws its own screen over this one
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
  last = now;
  time += dt;
  near.hint = near.who = null;
  chapter?.beforeMove?.();
  grasp.release();
  body.move(dt, photo.held ? [0, 0] : thumb.pad());
  takeBowl(dt);
  heed(dt);
  if (terrain === weir) cast.step(captain, dt);
  if (chapter) chapter.step(dt);
  evening(dt);
  steps(dt);
  shooting(dt);
  if (hands.now) return;
  if (cast.held.id) {
    const size = cast.held.id === "goatfish" ? .98 : .86, spot = bubbleSpot(size);
    // It is not behind his back.
    if (Math.abs(turnFrom(captain.heading, Math.atan2(spot.x - captain.x, captain.z - spot.z))) > 1.35) body.face(spot, dt);
    cast.carryTo(spot, time, dt, size);
    if (wrapThen && (wrapped += dt) > .95) {
      const run = wrapThen;
      wrapThen = null;
      busy = !["goatfish", "porcupine"].includes(cast.held.id);
      run();
    }
  }
  drawCaptain(dt);
  if (terrain === weir) cast.draw(captain, time, dt);
  chapter?.draw?.(time, dt);
  drawBowl(dt);
  drawGuide();
  ring.draw(playable());
  drawGrip(dt);
  if (callLeft > 0 && (callLeft -= dt) <= 0) call.hidden = true;
  view.draw(time);
}

// ---- The start ----
const start = chapter ? chapter.start() : STARTS[record.step] ?? STARTS.end;
if (record.step === "tide") view.dusk = .3;
if (!chapter && ["end", "done"].includes(record.step)) view.pale = PALED;
showRock();
if (chapter) await chapter.ready();
entered(true);
// `?at=x,z[,heading]` puts the captain somewhere else, for pictures.
place(...(query.get("at") ? query.get("at").split(",").map(Number) : [start.x, start.z, start.heading]));
// Replaying the morning shoal has a new set of materials too. Draw them while loading still covers the sea.
if (view.dark || again === "gather") await view.ready();
$("loading").hidden = true;
showInternetWait();
if (again) $("to-jeju").textContent = "바다로", $("to-jeju").href = "yaeyama.html";
else ways = seaPick({ key: $("to-jeju"), here: "yaeyama", letGo, go: back.go });
started = !(record.step === "arrive");
// Come back to by the back key, the page would go on with the record it had when it was left.
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
requestAnimationFrame(frame);
if (!started) setTimeout(() => { started = true; tell(talks.radio, () => {}); }, 900);
else if (query.get("note") === "scenes" && record.step === "done") openNote("scenes");
handsAhead();

// What the checks read.
window.__y = {
  view, rig, place, get blocked() { return terrain.blocked; }, cast, captain, near, FISH, second: chapters[0], get chapter() { return chapter; },
  get record() { return record; }, get playable() { return playable(); }, get covered() { return covered(); }, get busy() { return busy; },
  get hand() { return !!hands.now; }, get work() { return hands.now?.state; }, get ring() { return ring.value; }, get target() { return target(); }, get way() { const goal = target(); return goal && route(goal).at; }, get task() { return taskNow(); },
  get player() { return body.now; },
  get mode() { return body.swims ? "swim" : "walk"; },
  get time() { return time; },
  get info() { return view.renderer.info.render; },
  get eye() { const q = view.camera.quaternion, c = view.centre; return { x: c.x, y: c.y, z: c.z, q: [q.x, q.y, q.z, q.w], top: view.camera.top, zoom: view.camera.zoom }; },
  get body() { return { y: rig.root.position.y, heading: body.now.heading }; },
};
