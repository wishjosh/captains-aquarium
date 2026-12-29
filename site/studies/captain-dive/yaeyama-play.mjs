// Yaeyama as it is played. The first chapter, "the weir at low tide": the captain walks where the water is shallow and swims where it is
// deep, and does the nine steps of yaeyama-rules.mjs one after another. The record has a key of its own; Jeju's are not touched.
// Each later chapter supplies the same set of scene hooks to this page. See secondChapter.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid59";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid59";
import { createView, T, LOOK, VIEW } from "./yaeyama-view.mjs?v=kid59";
import { makeBreath } from "./reef-world.mjs?v=kid59";
import { KidCaptain, Carry } from "./kid-captain.mjs?v=kid59";
import { dropBrace } from "./kid-brace.mjs?v=kid59";
import { dropGuard } from "./kid-guard.mjs?v=kid59";
import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid59";
import { LandCaptain } from "./harbor-captain.mjs?v=kid59";
import { walk, drawn, newWalker, walkIntent, WALK } from "./harbor-rules.mjs?v=kid59";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid59";
import { loadReefModels } from "./reef-fish.mjs?v=kid59";
import { guideView, guideCard, toolButton, backCloses } from "./reef-guide-view.mjs?v=kid59";
import { retrySceneLoad, sceneModule } from "./yaeyama-load.mjs?v=kid59";
import { seaCamera } from "./yaeyama-photo.mjs?v=kid59";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid59";
import { photoView, sideOf } from "./far-turtle-swim.mjs?v=kid59";
import { STARTS, PLACES, TIDE, SWIM, FISH, bottom, depthAt, groundUnder, keepClear, afloat, newFloater, swim, swum, blocked, weirAt, WEIR, nextOnWay, wayLength } from "./yaeyama-sea.mjs?v=kid59";
import * as R from "./yaeyama-rules.mjs?v=kid59";
import * as H from "./yaeyama-habits.mjs?v=kid59";
import { talks, reasonTalk, calls, hints, seen, words } from "./yaeyama-words.mjs?v=kid59";
import { yaeyamaTalk } from "./yaeyama-talk.mjs?v=kid59";
import { yaeyamaNote, portraits, cardOf, key as makeKey } from "./yaeyama-note.mjs?v=kid59";
import { createCast } from "./yaeyama-cast.mjs?v=kid59";
import { otherGround } from "./yaeyama-ground.mjs?v=kid59";
import { canStart2, isStep2, start2 } from "./yaeyama2-rules.mjs?v=kid59";
import { canStart3, isStep3, start3 } from "./yaeyama3-rules.mjs?v=kid59";
import { canStart4, isStep4, start4 } from "./yaeyama4-rules.mjs?v=kid59";
import { canStart5, isStep5, start5 } from "./yaeyama5-rules.mjs?v=kid59";
import { seen3, words3 } from "./yaeyama3-words.mjs?v=kid59";
import { seen4, words4 } from "./yaeyama4-words.mjs?v=kid59";
import { thirdChapter } from "./yaeyama3-play.mjs?v=kid59";
import { fourthChapter } from "./yaeyama4-play.mjs?v=kid59";
import { bonusChapter } from "./yaeyama5-play.mjs?v=kid59";
import { seen5 } from "./yaeyama5-words.mjs?v=kid59";
import { secondChapter } from "./yaeyama2-play.mjs?v=kid59";
import { seen2, words2 } from "./yaeyama2-words.mjs?v=kid59";

const $ = id => document.getElementById(id);
const canvas = $("water"), hud = $("hud"), stick = $("stick"), meter = $("track-meter"), grip = $("grip"), later = $("later"), call = $("call"), sheet = $("sheet");
const rigFile = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid59";
const query = new URLSearchParams(location.search);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const gapTo = p => Math.hypot(captain.x - p.x, captain.z - p.z);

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
const weir = { bottom, groundUnder, newFloater, swim, keepClear, blocked, depthAt };
let terrain = weir, hiddenShore = [];
function setGround(value = null) {
  terrain = value ? otherGround(value) : weir;
  if (value && !hiddenShore.length) {
    hiddenShore = shore.filter(node => node.visible);
    for (const node of hiddenShore) node.visible = false;
  } else if (!value) {
    for (const node of hiddenShore) node.visible = true;
    hiddenShore = [];
    showRock();
  }
}
// One captain, drawn by the walker's clips on shallow ground and the swimmer's in deep water.
const rig = new KidCaptain(asset, view.scene), land = new LandCaptain(asset, view.scene, rig);
const before = view.scene.children.length, helmet = makeBreath(view.scene), helmetParts = view.scene.children.slice(before);
const blob = new T.Mesh(new T.CircleGeometry(.6, 20).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: .26, depthWrite: false }));
blob.renderOrder = 1;
view.scene.add(blob);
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

// ---- Walking or swimming ----
const captain = { x: 0, z: 0, speed: 0, heading: 0 }; // what the animals see of him
let walker = newWalker(0, 0, 0), floater = null;
// The swimmer's clip stopped: the rig then takes its next clip as a change and eases into it.
const stopped = { getClip: () => ({ name: "Stand" }), stop() {} };
const held = rig.pose.map(j => ({ bone: j.bone, position: new T.Vector3(), quaternion: new T.Quaternion() }));
const rootY = new Carry(SWIM.change);
let changeAge = 9, breath = 0, switched = false;
function toSwim() {
  floater = Object.assign(terrain.newFloater(walker.x, walker.z, walker.heading, walker.vx * .6, walker.vz * .6, view.level),
    { carry: walker.carry, fromX: walker.fromX, fromZ: walker.fromZ, fromHeading: walker.fromHeading });
  for (const action of Object.values(land.actions)) action.setEffectiveWeight(0);
  rig.action = stopped;
  rig.lastName = undefined;
  changeAge = 0;
  switched = true;
}
function toWalk() {
  const speed = Math.hypot(floater.vx, floater.vz), k = speed > 2.2 ? 2.2 / speed : 1;
  walker = Object.assign(newWalker(floater.x, floater.z, floater.heading),
    { vx: floater.vx * k, vz: floater.vz * k, carry: floater.carry, fromX: floater.fromX, fromZ: floater.fromZ, fromHeading: floater.fromHeading });
  floater = null;
  hideHandCamera(rig);
  // Take the swimmer's layers off and keep the pose he had, to ease out of it into the walk.
  dropGuard(rig);
  dropBrace(rig);
  rig.body.restore();
  rig.action?.stop();
  rig.action = stopped;
  for (const j of held) { j.position.copy(j.bone.position); j.quaternion.copy(j.bone.quaternion); }
  changeAge = 0;
  switched = true;
}
function place(x, z, heading = 0) {
  const p = { x, z };
  terrain.keepClear(p, view.level);
  if (floater) toWalk();
  walker = newWalker(p.x, p.z, heading);
  if (afloat(false, terrain.depthAt(p.x, p.z, view.level))) toSwim();
  Object.assign(captain, { x: p.x, z: p.z, speed: 0, heading });
  changeAge = 9;
  placed = false;
}

// ---- The stick: the same pad, travel and dead centre as in the Jeju sea ----
let stickTouch = null;
const keys = new Set();
function dropStick() {
  if (stickTouch && canvas.hasPointerCapture(stickTouch.id)) canvas.releasePointerCapture(stickTouch.id);
  stickTouch = null;
  stick.hidden = true;
  stick.firstElementChild.style.transform = "";
}
function moveStick(e) {
  if (stickTouch?.id !== e.pointerId) return;
  stickTouch.dx = e.clientX - stickTouch.x;
  stickTouch.dy = e.clientY - stickTouch.y;
  const { x, z } = stickAxes(stickTouch.dx, stickTouch.dy);
  stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
}
canvas.addEventListener("pointerdown", e => {
  if (stickTouch || e.button !== 0 || !playable()) return;
  e.preventDefault();
  stickTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  canvas.setPointerCapture(e.pointerId);
  const inset = 74;
  stick.style.left = clamp(e.clientX, inset, canvas.clientWidth - inset) + "px";
  stick.style.top = clamp(e.clientY, inset, canvas.clientHeight - inset) + "px";
  stick.hidden = false;
  moveStick(e);
});
canvas.addEventListener("pointermove", moveStick);
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(event, e => { if (stickTouch?.id === e.pointerId) dropStick(); });
canvas.addEventListener("contextmenu", e => e.preventDefault());
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
document.addEventListener("keydown", e => { if (arrows[e.code] && playable()) { e.preventDefault(); keys.add(e.code); } });
document.addEventListener("keyup", e => keys.delete(e.code));
function letGo() { keys.clear(); if (stickTouch) dropStick(); }
addEventListener("blur", letGo);
function pad() {
  if (!playable() || photo.held) return [0, 0];
  if (stickTouch) return [stickTouch.dx, stickTouch.dy];
  let x = 0, z = 0;
  for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
  const reach = Math.hypot(x, z) || 1;
  return [x / reach * STICK_RANGE, z / reach * STICK_RANGE];
}
// A touch that ends on a button is a press even while another finger rests on the sea.
function enableTap(el) {
  let start;
  el.addEventListener("touchstart", e => { start = e.changedTouches[0]; }, { passive: true });
  el.addEventListener("touchend", e => {
    const end = e.changedTouches[0];
    if (!e.cancelable || start?.identifier !== end.identifier || Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10 ||
      !el.contains(document.elementFromPoint(end.clientX, end.clientY))) return;
    e.preventDefault();
    el.click();
  }, { passive: false });
}

// ---- What lies over the sea: talk, notebook, sheets, the hand scenes. One at a time; the sea waits. ----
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
let hand = null, cutting = false, curtain = false, busy = false;
// `busy`: a small thing plays out by itself (an animal being wrapped) before the next begins.
const covered = () => talk.open || note.open || card.open || sheet.open || !!hand || cutting || curtain;
const playable = () => started && !covered() && !busy;
let started = false;

function tell(lines, then) {
  letGo();
  talk.show(lines, then, who => {
    if (who === "kid" && record.three) $("talk-speaker").textContent = record.four ? words4.captain : words3.captain;
    cast.nagi.pose = who === "nagi" && record.step === "arrive" ? "wave" : who === "nagi" && ["getto", "blue"].includes(record.step) ? "point" : "stand";
  });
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
// A sheet: a title, some content, and keys. Every key closes it.
function showSheet(title, content, actions) {
  letGo();
  const head = document.createElement("h2"), row = document.createElement("div");
  head.id = "sheet-title";
  head.textContent = title;
  row.className = "sheet-keys";
  let done = false;
  const finish = run => { if (done) return; done = true; if (sheet.open) sheet.close(); run?.(); };
  for (const [label, run, name = "sky"] of actions) {
    const item = makeKey(name, label);
    item.onclick = () => finish(run);
    enableTap(item);
    row.append(item);
  }
  // A dismissal uses the same action whether the back key or the browser closed the sheet.
  const dismiss = (actions.find(([, run]) => !run) ?? actions[0])[1];
  sheet.oncancel = event => { event.preventDefault(); finish(dismiss); };
  sheet.onclose = () => { if (!sheet.open) finish(dismiss); };
  sheet.setAttribute("aria-labelledby", head.id);
  sheet.replaceChildren(head, ...content, row);
  sheet.showModal();
  row.firstElementChild.focus({ preventScroll: true });
}
const seenSheet = (id, then) => {
  audio.cue("recovered");
  showSheet(seen[id] ?? seen2[id] ?? seen3[id] ?? seen4[id] ?? seen5[id], [cardOf(portrait, id, record.met[id] ?? record[chapter?.key]?.met?.[id])], [[words.write, then, ""]]);
};
const seenPhoto = (id, then) => { busy = false; seenSheet(id, then); };
const paragraph = text => { const p = document.createElement("p"); p.textContent = text; return p; };
const playAgain = step => back.go("yaeyama.html?again=" + step);
const wait = ms => new Promise(done => setTimeout(done, ms));
// The picture goes to paper for a moment, and what must not be seen to jump is moved behind it. It comes back when `change` is done.
async function cut(change) {
  cutting = true;
  letGo();
  $("cut").classList.add("on");
  await wait(reduced ? 0 : 300);
  await change();
  await wait(80);
  $("cut").classList.remove("on");
  cutting = false;
}

// ---- The hand scenes: another screen each, opened over this one ----
const handFiles = { measure: "./yaeyama-measure.mjs?v=kid59", coral: "./yaeyama-coral.mjs?v=kid59", getto: "./yaeyama-getto.mjs?v=kid59", clam: "./yaeyama-clam.mjs?v=kid59" };
const handsOf = () => Object.keys(chapter?.hands ?? handFiles);
const handReady = {};
function loadHand(kind) {
  const file = chapter?.hands[kind] ?? handFiles[kind];
  return handReady[file] ??= sceneModule(new URL(file, import.meta.url)).catch(error => { handReady[file] = null; throw error; });
}
// Those of the chapter that is being played by then.
function handsAhead() { setTimeout(() => { for (const kind of handsOf()) loadHand(kind).catch(() => {}); }, 2500); }
// `onDone` may give a promise: the scene stays on the screen until it is kept.
async function openHand(kind, input, onDone) {
  letGo();
  const host = $("hands");
  hand = {}; // the sea waits from now on, also while the scene is being fetched
  host.hidden = false;
  let over = false;
  const close = result => {
    if (over) return;
    over = true;
    const wait = result && onDone(result); // written before the screen changes, so nothing is lost if the page goes away here
    if (wait?.then) wait.then(() => leave(result)); else leave(result);
  };
  const leave = result => {
    movePost();
    hand.close?.();
    hand = null;
    host.hidden = true;
    host.replaceChildren();
    last = 0;
    if (result) after?.();
    after = null;
  };
  try {
    const { open } = await loadHand(kind);
    const scene = await open(host, { reduced, again: !!again, audio, ...input, onDone: result => close(result ?? {}), onLeave: () => { left = true; close(null); } });
    if (over) scene.close();
    else hand = scene;
    return !over;
  } catch (error) {
    // The connection failed: back to the sea, and the scene can be tried again from its place.
    console.error(error);
    left = true;
    close(null);
  }
}
let after = null; // what follows a hand scene once its screen is gone
let left = false; // a scene was left unfinished: its place waits until he has stepped away or presses the line
const waiting = () => left && (chapter ? chapter.waits : ["coral", "getto", "clam"].includes(record.step));

// ---- The steps ----
const rings = { fill: H.newRing(), who: null };
let called = false, stepAge = 0, introDue = false, intro = null, shoalFrom = { x: 4.4, z: 3.7 }, haul = H.newHaul(), missed = 0, wrapped = 0, printLeft = 0;
function movePost() { if (chapter) chapter.post(); else cast.post(record.step === "done" ? "end" : record.step); }
// A step has begun, by play or by opening the page at it.
function entered(fresh = false) {
  // In landscape the grid column already fits its label. Keep the margin on the viewport.
  strip.root.style.maxWidth = ["three", "four", "kume"].includes(chapter?.key) ? "min(100%, 100vw - 24px)" : "";
  stepAge = 0;
  left = false;
  if (curtain) hideCurtain();
  if (chapter) {
    introDue = false;
    cast.nagi.pose = "stand";
    resetLamp();
    chapter.enter(fresh);
    if (again && chapter.stepOver(record, again)) intro = againOver;
    return;
  }
  introDue = ["blue", "turtle", "tide", "end"].includes(record.step);
  Object.assign(rings, { fill: H.newRing(), who: null });
  cast.nagi.pose = record.step === "arrive" ? "wave" : "stand";
  if (fresh || hand || !cast.onScreen(cast.nagi)) movePost();
  else if (!["done", "end", "turtle"].includes(record.step)) cut(movePost);
  if (record.step === "tide") { cast.shoal = null; haul = H.newHaul(); }
  if (again && R.stepOver(record, again)) intro = againOver;
}
function againOver() {
  showSheet(words.againOver, [paragraph(filledNote ? "노트의 빈칸을 채웠어요." : words.againNote)], [
    [words.scenes, () => { back.go("yaeyama.html?note=scenes"); }], [words.around, () => { back.go("yaeyama.html"); }]]);
}
// A time has passed: its name over the whole picture, and behind it the captain is put where he begins. `ready`: what is still to be
// done there, once the curtain is seen; the key waits for it.
const internetLine = "인터넷 연결을 기다리고 있어요", loadLine = $("loading").textContent;
const waitingForNet = new Set();
function showInternetWait() {
  const waiting = waitingForNet.size > 0, loading = !$("loading").hidden;
  $("loading").textContent = waiting ? internetLine : loadLine;
  $("season-network").hidden = !waiting || loading || !curtain;
  $("sea-network").hidden = !waiting || loading || curtain;
}
function loadScene(load, signal) {
  const pending = {};
  return retrySceneLoad(load, { signal, onWaiting(waiting) {
    if (waiting) waitingForNet.add(pending);
    else waitingForNet.delete(pending);
    showInternetWait();
  } });
}

let curtainId = 0;
async function drawCurtain(name, heat, at, ready) {
  const id = ++curtainId;
  curtain = true;
  letGo();
  $("season-name").textContent = name;
  $("season-heat").textContent = heat;
  $("season").hidden = false;
  showInternetWait();
  place(at.x, at.z, at.heading);
  const next = $("season-next");
  next.disabled = !!ready;
  if (ready) {
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 30)));
    if (id !== curtainId) return;
    await ready();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (id !== curtainId) return;
    next.disabled = false;
  }
  next.focus({ preventScroll: true });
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
function hideCurtain() {
  curtainId++;
  $("season").hidden = true;
  curtain = false;
  showInternetWait();
}
$("season-next").onclick = hideCurtain;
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
const page = { view, rig, nextChapter, openSeasons, setGround, place, reduced, enableTap, cast, captain, audio, words, again, near, save, say, tell, showSheet, paragraph, openNote, openHand, cut, wrapUp, seenSheet, seenPhoto, letBe, fillRing, loadScene, curtain: drawCurtain,
  get record() { return record; }, get left() { return left; }, get playable() { return playable(); }, get swims() { return !!floater; }, get busy() { return busy; }, get aiming() { return photo.held; }, get covered() { return covered(); }, rest() { busy = false; }, afterHand(run) { after = run; } };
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
const besides = { x: 0, y: 0, z: 0 };
function bubbleSpot() {
  // Beside him on the side away from the edge of the picture, at the height of his chest.
  const side = captain.x > view.centre.x + 1 ? -1 : 1;
  Object.assign(besides, { x: captain.x + side * 1.15, y: (floater ? floater.y : terrain.bottom(captain.x, captain.z)) + 1.05, z: captain.z + .1 });
  return besides;
}
function measured(id) {
  openHand("measure", { species: id }, ({ cm }) => {
    const first = !record.carried.length;
    after = () => { cast.drop(); tell(reasonTalk(id, first)); };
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
// The ring that fills beside `who`; when it is full, `then` is told who it was and where.
function fillRing(who, at, dt, seconds, then) {
  if (rings.who !== who && who) { rings.who = who; rings.fill = H.newRing(); }
  const full = H.stepRing(rings.fill, !!who, dt, seconds);
  rings.seconds = seconds ?? H.RING.seconds;
  if (at) rings.at = { x: at.x, z: at.z, heading: at.heading ?? 0, y: at.y };
  if (!full) return;
  const id = rings.who, from = { ...rings.at };
  rings.fill = H.newRing();
  rings.who = null;
  from.y = from.y ?? terrain.bottom(from.x, from.z) + .4;
  then(id, from);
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
    return tell(talks[record.step], () => { cast.nagi.pose = "stand"; });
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
  if (step === "getto" && there) return tell(talks.getto, () => openHand("getto", {}, ({ planted }) => { after = () => tell(talks.gettoDone); save(R.plantGetto(record, planted)); }));
  if (step === "clam" && there) return tell(talks.clam, () => openHand("clam", {}, result => save(R.placeClams(record, result))));
  if (["pool", "blue", "done"].includes(step)) meeting(dt);
}

// ---- The turtle, and what else is photographed ----
const water = view.scene.getObjectByName("water"), photo = seaCamera({ hud, view, audio, start: letGo, hidden: () => [rig.root, ...helmetParts, cast.ring, water] });
const turtleShot = { name: words.print, at: cast.turtleNode.position,
  shot() {
    // `photoView` counts its heading from +x, as the turtle's own chapter does.
    const t = cast.turtle, at = { x: t.x, y: cast.turtleNode.position.y, z: t.z, heading: t.heading - Math.PI / 2 };
    return photoView(1, at, sideOf(at, captain), cast.turtleNode.scale.x);
  },
  taken() { seenPhoto("turtle", () => save(R.photographTurtle(record))); },
};
function turtleSubject() {
  if (record.step !== "turtle") return null;
  const t = cast.turtle, on = playable() && !!floater && !introDue, ready = on && H.turtleNear(t, captain);
  if (on) near.hint = t.shy > 0 ? hints.turtleShy : gapTo(t) < 9 && !ready ? hints.turtleWait : null;
  return Object.assign(turtleShot, { on, ready });
}
function shooting(dt) {
  const subject = chapter ? chapter.subject() : turtleSubject();
  if (photo.held && subject) {
    const who = floater ?? walker, to = Math.atan2(subject.at.x - who.x, -(subject.at.z - who.z)), turn = Math.atan2(Math.sin(to - who.heading), Math.cos(to - who.heading));
    who.heading += turn * (1 - Math.exp(-11 * dt));
  }
  if (photo.step(dt, subject)) busy = true;
}

// ---- The evening: the water comes back, the shoal comes in, the bowl is lifted ----
function evening(dt) {
  near.there = near.over = false;
  if (record.step !== "tide") return;
  const inside = weirAt(captain.x, captain.z).off < 0 && captain.z > WEIR.z - WEIR.r;
  if (!introDue && !curtain) {
    view.dusk = Math.min(1, view.dusk + dt / 18);
    if (inside || view.level > 0) view.level = Math.min(TIDE.evening, view.level + dt * .02);
  }
  const spot = PLACES.tide, there = gapTo(spot) < (cast.shoal ? 2.2 : spot.reach) && !introDue;
  if (!there) { if (cast.shoal && !busy) { cast.shoal = null; cast.bowl.visible = false; } return; }
  near.there = true;
  if (!cast.shoal) { cast.shoal = H.newShoal(shoalFrom); haul = H.newHaul(); }
  if (!busy) H.stepShoal(cast.shoal, captain, bowlAt, view.dusk > .35, dt);
  near.over = H.shoalOver(cast.shoal);
  if (missed > 0) { missed -= dt; near.hint = hints.missed; }
}
const bowlAt = { x: PLACES.tide.x + 1.05, z: PLACES.tide.z - .2 };
function drawBowl() {
  const show = record.step === "tide" && !!cast.shoal;
  cast.bowl.visible = show;
  if (!show) return;
  const ground = terrain.bottom(bowlAt.x, bowlAt.z);
  cast.bowl.position.set(bowlAt.x, ground + .16 + haul.pulled * .75, bowlAt.z);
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
let time = 0, last = 0, placed = false, ahead = VIEW.ahead, aside = 0;
const pose = { x: 0, z: 0, heading: 0, phase: 0, moving: 0, jog: 0 }, actor = {}, lead = { x: 0, z: 0 }, eyeOn = { x: 0, z: 0 };
const clear = p => terrain.keepClear(p, view.level);
function move(dt) {
  const [dx, dy] = pad();
  if (floater) {
    terrain.swim(floater, walkIntent(dx, dy, floater.cruise > .05), dt, view.level);
    if (!afloat(true, terrain.depthAt(floater.x, floater.z, view.level))) toWalk();
  } else {
    // Wading slows the legs: ankle deep hardly at all, waist deep to a push.
    const wade = Math.min(1, terrain.depthAt(walker.x, walker.z, view.level) / .9);
    walk(walker, walkIntent(dx, dy, walker.walking), dt, { clear, run: WALK.run * (1 - .45 * wade) });
    if (afloat(false, terrain.depthAt(walker.x, walker.z, view.level))) toSwim();
  }
  const p = floater ?? walker;
  Object.assign(captain, { x: p.x, z: p.z, heading: p.heading, speed: floater ? Math.hypot(floater.driveX, floater.driveZ) : Math.hypot(walker.vx, walker.vz) });
}
function drawCaptain(dt) {
  changeAge += dt;
  const at = floater ? swum(floater) : drawn(walker), ground = floater ? terrain.groundUnder(at.x, at.z, view.level) : terrain.bottom(at.x, at.z);
  let y;
  lead.x = lead.z = 0;
  if (floater) {
    Object.assign(actor, floater, at, { air: 1, pose: 1, deck: false });
    rig.draw(actor, time, dt, 1, 0);
    if (changeAge < SWIM.change) rig.duration = Math.max(rig.duration, SWIM.change);
    y = floater.y;
    // The view goes at his even pace, not at each stroke's surge.
    const s = floater.stroke;
    if (s?.gain > 0) {
      const glide = 1 - smooth(Math.min(1, s.glide / GLIDE)), far = strokeLead(s) * glide;
      lead.x = floater.vx / s.gain * glide * far;
      lead.z = floater.vz / s.gain * glide * far;
    }
  } else {
    Object.assign(pose, at, { phase: walker.phase, moving: walker.moving, jog: walker.jog, snap: !placed });
    land.draw(pose, time);
    if (changeAge < SWIM.change) {
      const keep = 1 - smooth(changeAge / SWIM.change);
      for (const j of held) { j.bone.position.lerp(j.position, keep); j.bone.quaternion.slerp(j.quaternion, keep); }
    }
    y = ground + rig.root.position.y;
  }
  // His height changes over a moment when he starts or stops swimming; the view does not rise or sink with it.
  rig.root.position.y = rootY.step(y, dt, switched && placed);
  switched = false;
  rig.root.updateMatrixWorld(true);
  if (floater || chapter) cameraGesture(T, rig, photo.pose);
  const lift = Math.max(0, rig.root.position.y - ground);
  blob.position.set(at.x + .2 + .3 * lift, ground + .03, at.z - .08 - .12 * lift);
  blob.material.opacity = .26 * (1 - .35 * Math.min(1, lift / 2));
  aside += ((chapter?.aside ?? 0) - aside) * (1 - Math.exp(-2 * dt));
  eyeOn.x = at.x - lead.x + aside;
  eyeOn.z = at.z - lead.z;
  // While someone talks the captain stands higher in the picture, clear of the words; and so when what he waits for is below him.
  const below = chapter && !talk.open ? chapter.below ?? null : null;
  ahead += ((below !== null ? .4 - below : talk.open ? .4 : VIEW.ahead) - ahead) * (1 - Math.exp(-(talk.open ? 4 : 2) * dt));
  view.follow(eyeOn, dt, !placed, ahead);
  // The breath bubble is for swimming: with his head in the air there is none.
  breath += ((floater ? 1 : 0) - breath) * (1 - Math.exp(-(floater ? 9 : 14) * dt));
  if (breath > .03) {
    for (const part of helmetParts) part.visible = true;
    helmet.update(rig, { y: -1, air: 1 }, view.camera, time, breath, 0, 1);
  } else for (const part of helmetParts) part.visible = false;
  stick.classList.toggle("swimming", !!floater);
}
const turn = { x: 0, z: 0, wide: 1, tall: 1.2, reach: 0 }; // the next open place on the way
function route(goal) {
  return chapter?.way?.(goal) ?? (terrain === weir
    ? { at: nextOnWay(captain, goal, view.level), far: wayLength(captain, goal, view.level) }
    : { at: goal, far: gapTo(goal) });
}
function drawGuide() {
  const task = taskNow(), show = started && !curtain && !talk.open, held = release ? hints.release : near.hint, goal = target();
  // With the weir in between, the mark and the arrow lead by way of the gap.
  const way = goal && route(goal), next = way?.at, at = next && next !== goal ? Object.assign(turn, { x: next.x, z: next.z }) : goal;
  hud.classList.toggle("talking", talk.open);
  strip.hidden = !show || busy && !release || !!chapter?.quiet;
  later.hidden = !show || busy || !task.skip || photo.shown;
  // While Nagi speaks of one coral, the mark is on that one.
  const spoken = started && !curtain && talk.open && chapter ? chapter.spoken : null;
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
function drawMeter() {
  const share = rings.fill.fill / (rings.seconds ?? H.RING.seconds), show = share > .03 && !!rings.at && playable();
  meter.hidden = !show;
  if (!show) return;
  const at = view.project({ x: rings.at.x, y: (rings.at.y ?? terrain.bottom(rings.at.x, rings.at.z)) + .9, z: rings.at.z });
  meter.style.transform = `translate(${at.x - 27}px,${at.y - 27}px)`;
  meter.style.setProperty("--filled", 100 * Math.min(1, share) + "%");
}
function frame(now) {
  requestAnimationFrame(frame);
  if (hand) return; // the hand scene draws its own screen over this one
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
  last = now;
  time += dt;
  near.hint = near.who = null;
  chapter?.beforeMove?.();
  move(dt);
  if (terrain === weir) cast.step(captain, dt);
  if (chapter) chapter.step(dt);
  evening(dt);
  steps(dt);
  shooting(dt);
  if (hand) return;
  if (cast.held.id) {
    cast.carryTo(bubbleSpot(), time, dt, cast.held.id === "goatfish" ? .98 : .86);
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
  drawBowl();
  drawGuide();
  drawMeter();
  drawGrip(dt);
  if (callLeft > 0 && (callLeft -= dt) <= 0) call.hidden = true;
  placed = true;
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
  get hand() { return !!hand; }, get work() { return hand?.state; }, get ring() { return rings.fill.fill; }, get target() { return target(); }, get way() { const goal = target(); return goal && route(goal).at; }, get task() { return taskNow(); },
  get player() { return floater ?? walker; },
  get mode() { return floater ? "swim" : "walk"; },
  get time() { return time; },
  get info() { return view.renderer.info.render; },
  get eye() { const q = view.camera.quaternion, c = view.centre; return { x: c.x, y: c.y, z: c.z, q: [q.x, q.y, q.z, q.w], top: view.camera.top, zoom: view.camera.zoom }; },
  get body() { return { y: rig.root.position.y, heading: (floater ?? walker).heading }; },
};
