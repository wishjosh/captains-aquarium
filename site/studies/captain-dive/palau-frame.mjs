// The day in Palau as it is played: the scenes of palau-rules.mjs one after another, on one page and one record. A curtain names the time and
// the place, he goes to whoever is there, they talk, the scene is played, they talk again, and what was met goes into the notebook.
//
// A scene (see palau-frame-chapters.mjs), all but `land` or `hand` optional:
//   land({ people, reduced, signal })  its ground, now or as a promise: { root, level, ground: { bottom(x, z), keepClear(p) and what else otherGround of
//                       yaeyama-ground.mjs takes }, start: { x, z, heading }, back, persons, draw(clock, dt, captain), over()?: the scene is done, dispose() }
//   who                 "sils" or "grandma": he goes to them before the first talk. Without it the talk begins by itself
//   hand                { file, input(day) }: a scene of hand work. open(host, { reduced, again, audio, onDone, onLeave, ...input }) -> { close(), state }
//   play()              the first talk is over, or the page was opened in the middle of the scene. A scene of hand work needs none
//   steps(dt)           while he may move. step(dt): always, before him. draw(clock, dt): always, after him. beforeMove(), leave()
//   target()            { x, z, y?, reach, wide }: where to go, for the mark and the arrow.
//   line()              another line than that of palau-words.mjs, or null. aside, below, quiet: as in the later chapters of Yaeyama
// It ends with page.done(result), once; palau-rules.mjs says what of `result` is kept. A challenge is left with page.skip().
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid62";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid62";
import { createPalauView } from "./palau-frame-view.mjs?v=kid62";
import { palauMark } from "./palau-frame-mark.mjs?v=kid62";
import { pageOf, palauShell } from "./palau-frame-shell.mjs?v=kid62";
import { palauScenes } from "./palau-frame-chapters.mjs?v=kid62";
import { makeGrandma, makeSils } from "./palau-people.mjs?v=kid62";
import { seaCaptain } from "./sea-captain.mjs?v=kid62";
import { seaStick } from "./sea-stick.mjs?v=kid62";
import { seaRing } from "./sea-ring.mjs?v=kid62";
import { enableTap, seaCut, seaHands } from "./sea-cover.mjs?v=kid62";
import { otherGround } from "./yaeyama-ground.mjs?v=kid62";
import { paint } from "./palette.mjs?v=kid62";
import { last, words } from "./palau-words.mjs?v=kid62";
import * as R from "./palau-rules.mjs?v=kid62";

const $ = id => document.getElementById(id);
const canvas = $("water"), later = $("later"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const view = createPalauView(canvas), audio = new CaptureAudio();
addEventListener("pointerdown", () => audio.unlock(), { capture: true });

// ---- What lies over the sea: talk, notebook, sheets, the hand scenes. One at a time; the sea waits. ----
const thumb = seaStick({ canvas, stick: $("stick"), playable: () => playable() }), { letGo } = thumb, scissors = seaCut($("cut"), { letGo, reduced });
const shell = palauShell({ pictures: view, audio, letGo, waits: () => !!hands.now || scissors.on, line: () => scene?.line?.(), count: () => scene?.count?.(),
  press() { const was = waiting(); if (was) left = false; return was; }, skip: () => page.skip() });
const { again, save, say, showSheet, paragraph, openNote, goTo, covered } = shell;
// The lake has a page of its own. Whoever comes here in the middle of it is sent on, before anything is fetched.
if (shell.elsewhere("palau.html")) await new Promise(() => {});

// ---- The captain on the land of now ----
const nowhere = otherGround({ bottom: () => 0, keepClear: () => false });
let ground = nowhere, land = null;
const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid62", import.meta.url).href);
const body = seaCaptain(asset, view, { terrain: () => ground, shade: paint.okinawa.shade }), { captain, rig, place } = body;
const people = { sils: makeSils(), grandma: makeGrandma() }, mark = palauMark(view.scene);
const gapTo = p => Math.hypot(captain.x - p.x, captain.z - p.z);

// ---- The hand scenes and the wheel of time ----
later.onclick = () => { if (playable()) page.skip(); };
const hands = seaHands({ host: $("hands"), letGo, file: kind => kind, options: { reduced, again: !!again, audio },
  leaving() {}, gone() { lastFrame = 0; }, left() { left = true; } });
const ring = seaRing($("track-meter"), view, (x, z) => ground.bottom(x, z));
const playable = () => started && !covered();
let started = false, left = false;

let speaker = null;
function tell(lines, then) {
  letGo();
  shell.talk.show(lines, () => { speaker = null; for (const who of land?.persons ?? []) who.pose = "stand"; then?.(); }, (id, i) => {
    speaker = land?.who?.(id === "kid" ? lines[i - 1]?.[0] ?? lines[i + 1]?.[0] : id) ?? null;
    for (const who of land?.persons ?? []) who.pose = who.id === id ? lines[i][3] ?? "stand" : "stand";
  });
}

// ---- The scene of now ----
const near = {}; // what the task line knows of the moment
const page = {
  view, rig, captain, audio, words, reduced, again, near, enableTap, place, people, save, say, tell, showSheet, paragraph, openNote, goTo,
  cut: scissors.run, fillRing: ring.fill, loadScene: shell.loadScene,
  openHand: hands.open, afterHand: hands.after,
  get record() { return shell.record; }, get day() { return shell.record.day; }, get land() { return land; },
  get playable() { return playable(); }, get covered() { return covered(); }, get swims() { return body.swims; }, get left() { return left; },
  setGround(value) { ground = value ? otherGround(value) : nowhere; },
  // The scene is over. `result` is kept at once; the talk after it and the new cards follow, then the next scene.
  done(result = {}) {
    if (over) return;
    over = true;
    land?.over?.();
    shell.close(mine.id, result, { tell, next, after: run => hands.now ? hands.after(run) : run() });
  },
  skip() { if (!mine.skip) return; if (!again) say("", words.shut); page.done({ skipped: true }); },
};
const scenes = palauScenes(page);
let mine = {}, scene = null, over = false, age = 0, met = false;
const waiting = () => left && !!scene?.hand;
const goal = { x: 0, z: 0, y: 0, reach: 1.75, wide: 1 };
function target() {
  if (scene?.target && page.day.part) return scene.target();
  const who = land?.who?.(scene?.who);
  return who && !over ? Object.assign(goal, { x: who.x, z: who.z, y: undefined }) : null;
}
// The land of a scene is built behind the curtain, and the one before it is given back.
let building = null;
async function build(id) {
  building?.abort();
  const { signal } = building = new AbortController();
  const made = await shell.loadScene(() => scenes[id].land({ people, reduced, signal }), signal);
  if (!made || signal.aborted) return;
  scene?.leave?.();
  land?.dispose();
  land = made;
  view.scene.add(land.root);
  view.level = land.level;
  if (land.back) view.back = land.back;
  ground = otherGround(land.ground);
  scene = scenes[id];
  place(land.start.x, land.start.z, land.start.heading ?? 0);
  body.draw(clock, 0, { gesture: 0, onLand: true });
  land.draw(clock, 0, captain);
  await scene.ready?.(signal);
  await view.ready();
}
async function next(fresh = false) {
  const id = page.day.step;
  if (id === "done") return ending();
  if (pageOf(id) !== "palau.html") return goTo(pageOf(id));
  ring.clear();
  over = left = met = false;
  age = 0;
  mine = R.sceneOf(id);
  if (fresh && page.day.part) await build(id);
  else await shell.curtain(mine, land?.start ?? { x: 0, z: 0 }, () => build(id));
  hands.ahead(() => scenes[id].hand ? [scenes[id].hand.file] : [], () => scenes[id].hand?.input?.(page.day) ?? {});
}
function begin() {
  if (scene.hand) return hands.open(scene.hand.file, scene.hand.input?.(page.day), result => page.done(result));
  scene.play?.();
}
function steps(dt) {
  if (!playable() || over || !scene) return;
  // Another window is ahead with the same record, and the two have been put together: this one goes on from there.
  if (page.day.step !== mine.id) return void next();
  age += dt;
  const at = target();
  if (left && at && gapTo(at) > at.reach + .7) left = false;
  if (!page.day.part) { if (!met && age > .7 && (!at || gapTo(at) < at.reach)) { met = true; shell.meet(mine, tell, begin); } return; }
  // Opened in the middle of a scene of hand work, or come back to one that was left.
  if (scene.hand) { if (!left && age > .7 && (!at || gapTo(at) < at.reach)) { age = 0; begin(); } return; }
  if (!met) { met = true; scene.play?.(); }
  scene.steps?.(dt);
}
// After the last scene: the picture from Dr Morgan, and what comes next.
function ending() {
  mine = { id: "done" };
  over = true;
  tell(last.open, () => showSheet(last.photo, [spots()], [["다음", () => tell(last.done, theEnd), ""]]));
}
function spots() {
  const picture = document.createElement("canvas"), pen = picture.getContext("2d"), look = paint.palauPhoto;
  picture.className = "far-photo";
  picture.width = 600;
  picture.height = 380;
  const sky = pen.createLinearGradient(0, 0, 600, 380);
  sky.addColorStop(0, look.high);
  sky.addColorStop(1, look.low);
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 600, 380);
  pen.fillStyle = look.dot;
  for (let row = 0; row < 7; row++) for (let i = 0; i < 11; i++) {
    const wave = Math.sin(row * 2.1 + i * 1.7), size = 5.5 + 3.5 * Math.abs(Math.sin(i * 3.3 + row * 1.9));
    pen.beginPath();
    pen.ellipse(28 + i * 56 + (row % 2) * 26 + 6 * wave, 34 + row * 53 + 7 * Math.cos(i * 1.3 + row), size * 1.15, size, .3 * wave, 0, 7);
    pen.fill();
  }
  return picture;
}
function theEnd() {
  audio.cue("recovered");
  showSheet(words.over, [paragraph(words.next)], [[words.scenes, () => openNote("scenes")], [words.around, null], [words.home, () => goTo("jeju.html"), "quiet-key"]]);
}

// ---- One frame ----
let clock = 0, lastFrame = 0;
function drawGuide() {
  const show = started && !!scene && !shell.curtainUp && !shell.talk.open && !scene.quiet, at = show && playable() ? target() : null;
  mark.at(at, at && (at.y ?? ground.bottom(at.x, at.z)), clock);
  shell.guide(show, { extra: waiting() ? words.resume : near.hint, from: { x: captain.x, z: captain.z }, at, project: view.project });
}
function frame(now) {
  requestAnimationFrame(frame);
  if (hands.now) return; // the hand scene draws its own screen over this one
  const dt = Math.min(.05, lastFrame ? (now - lastFrame) / 1000 : 0);
  lastFrame = now;
  clock += dt;
  near.hint = null;
  scene?.beforeMove?.();
  body.move(dt, thumb.pad());
  if (shell.talk.open && speaker) body.face(speaker, dt);
  scene?.step?.(dt);
  steps(dt);
  if (hands.now) return;
  body.draw(clock, dt, { gesture: 0, onLand: true, talking: shell.talk.open, below: scene?.below ?? null, sideways: scene?.aside ?? 0 });
  $("stick").classList.toggle("swimming", body.swims);
  land?.draw?.(clock, dt, captain);
  scene?.draw?.(clock, dt);
  drawGuide();
  ring.draw(playable());
  shell.step(dt);
  view.draw(clock);
}

// ---- The start ----
if (again) $("to-jeju").textContent = "바다로", $("to-jeju").href = "palau.html";
// Come back to by the back key, the page would go on with the record it had when it was left.
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
const begun = R.finished(shell.record) ? rest() : next(true);
requestAnimationFrame(frame);
await begun;
$("loading").hidden = true;
shell.showWait();
started = true;
// The day is over: he stands on the sand beside the boat, and the notebook has every scene.
async function rest() {
  mine = { id: "done" };
  over = true;
  scenes.done = { land: scenes.cucumber.land };
  await build("done");
  if (shell.query.get("note") === "scenes") setTimeout(() => openNote("scenes"), 60);
}

// What the checks read.
window.__pal = {
  view, rig, captain, people, place, page, scenes, hands, get land() { return land; }, get scene() { return mine.id; }, get record() { return shell.record; }, get time() { return clock; },
  get playable() { return playable(); }, get covered() { return covered(); }, get target() { return target(); }, get task() { return shell.task(); }, get left() { return left; },
  get hand() { return !!hands.now; }, get work() { return hands.now?.state; }, get curtain() { return shell.curtainUp; }, get info() { return view.renderer.info.render; },
};
