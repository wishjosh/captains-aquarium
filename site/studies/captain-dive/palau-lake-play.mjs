// The jellyfish lake in the day of Palau: in the morning across it to the other pier, among a few jellyfish; late in the afternoon back again with
// all of them, and once more, for whoever likes, without turning one over. Nothing is counted against anyone, and nobody says how it is done.
// The record, the talks, the curtain and the notebook are those of palau-frame-shell.mjs, as on Palau's other page.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid77";
import { createView } from "./palau-lake-view.mjs?v=kid77";
import { KidCaptain } from "./kid-captain.mjs?v=kid77";
import { walkIntent } from "./harbor-rules.mjs?v=kid77";
import { seaStick } from "./sea-stick.mjs?v=kid77";
import { seaPictures } from "./sea-eye.mjs?v=kid77";
import { palauShell } from "./palau-frame-shell.mjs?v=kid77";
import { sceneOf } from "./palau-rules.mjs?v=kid77";
import { TIMES, middle, keepAfloat, beforeShade } from "./palau-lake.mjs?v=kid77";
import { newSwimmer, swimOn, swumTo, stirs, clipAt, OUT } from "./palau-swim-rules.mjs?v=kid77";
import { newWater, strike, stepWater } from "./palau-ripple-rules.mjs?v=kid77";
import { newFlock, stepFlock, carried, paceAt, phaseOf } from "./palau-flock-rules.mjs?v=kid77";
import { DAY, QUIET, HINT } from "./palau-values.mjs?v=kid77";
import { lakeLife } from "./palau-lake-life.mjs?v=kid77";
import { lakeSound } from "./palau-sound.mjs?v=kid77";
import { words } from "./palau-words.mjs?v=kid77";

const $ = id => document.getElementById(id);
const canvas = $("water"), hud = $("hud"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;

const many = Number(new URLSearchParams(location.search).get("count")) || 0; // for the measurements only
const view = createView(canvas, { most: many || DAY.afternoon.count }), audio = new CaptureAudio(), sound = lakeSound(audio);
addEventListener("pointerdown", () => audio.unlock(), { capture: true });
const thumb = seaStick({ canvas, stick: $("stick"), playable: () => playable() }), { letGo } = thumb;
const pictures = seaPictures({ renderer: view.renderer, scene: view.scene, eye: view, tide: { value: 0 }, night: { active: false } });
const shell = palauShell({ pictures, audio, letGo, skip });
if (shell.elsewhere("palau-lake.html")) await new Promise(() => {});
$("later").onclick = () => { if (playable()) skip(); };
const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid77", import.meta.url).href);
const rig = new KidCaptain(asset, view.scene), life = lakeLife(view.scene, asset.animations);

// ---- The two times of the day ----
const crossing = { morning: "morning", afternoon: "afternoon", still: "afternoon" }; // the time of each scene of the lake
let scene = {}, time = TIMES.morning, him, water, flock, ride = 0, hush = 0, slow = 0, stillFor = 0, quietFor = 0, landed = 0, started = false, met = false, ended = true, hidden = false;
let drift = 0, churned = 0, hinted = 0, age = 0, clock = 0, last = 0, lag = 1 / 60, ahead = 3;
const tally = {}, playable = () => started && met && !ended && !shell.covered();
document.addEventListener("visibilitychange", () => { last = 0; if (document.hidden) letGo(); });
// `z`: begin somewhere along the way, for pictures.
function begin(id, z) {
  time = TIMES[id];
  view.time = id;
  him = newSwimmer(middle(time.start.z), time.start.z, time.start.heading);
  water = newWater();
  if (z !== undefined) { him.z = z; him.x = middle(z); }
  flock = newFlock(time, many || DAY[id].count, z);
  ride = hush = stillFor = quietFor = landed = churned = hinted = 0;
  ahead = time.sun < 0 ? 3 : -2.6;
  view.follow(him, 0, true, ahead); // the flock is laid about the picture, so the picture goes there first
  life.step(0, clock, { him, sun: time.sun, about: view.centre.z, reach: view.reach, snap: true });
  hud.classList.remove("hushed");
  Object.assign(tally, { id, seconds: 0, held: 0, rings: [], who: new Set() });
}
// The scene of now behind its curtain, or at once where the page is opened again in the middle of it.
async function next(fresh = false) {
  const { step, part } = shell.record.day;
  if (!crossing[step]) return shell.goTo("palau.html");
  scene = sceneOf(step);
  ended = true;
  const lay = () => begin(crossing[step]);
  if (fresh && part) lay();
  else await shell.curtain(scene, { x: 0, z: 0 }, async () => { lay(); await pictures.ready(); });
  met = part > 0;
  ended = false;
  age = 0;
}
function tell(lines, then) { letGo(); shell.talk.show(lines, then); }
function finish() {
  ended = true;
  letGo();
  const pushed = tally.who.size;
  // The challenge is managed when nobody was turned over; else it can be tried again, or left.
  if (scene.id === "still" && pushed) return shell.showSheet(words.crossed, [shell.paragraph(words.pushed)], [[words.retry, () => next(), ""], [words.later, skip, "quiet-key"]]);
  shell.close(scene.id, { pushed }, { tell, next });
}
function skip() {
  ended = true;
  if (!shell.again) shell.say("", words.shut);
  shell.close(scene.id, { skipped: true }, { tell, next });
}

// ---- One frame ----
const actor = {}, eyeOn = { x: 0, z: 0 };
function play(dt) {
  const [dx, dy] = thumb.pad(), sun = time.sun, left = beforeShade(time, him.x, him.z);
  // The flock takes him along as long as it is quiet about him.
  ride += (carried(flock, him) - ride) * (1 - Math.exp(-1.6 * dt));
  him.rideZ = playable() ? sun * ride * DAY[time.id].ride * paceAt(time, him.x, him.z, slow) : 0;
  const intent = walkIntent(dx, dy, !!him.stroke), strokes = swimOn(him, intent, dt, water.level, keepAfloat);
  for (let i = 0; i < strokes; i++) {
    const ring = strike(water, him.x, him.z, him.push);
    sound.stroke(ring.power);
    tally.rings.push(+ring.power.toFixed(2));
  }
  stepWater(water, dt, stirs(him));
  // In the afternoon the flock is only just setting out while he is still at the pier, so that it does not leave without him.
  slow = Math.max(hush, time.id === "afternoon" ? .9 * clamp(1 - ((him.z - time.start.z) * sun - 1) / 6, 0, 1) : 0);
  if (stepFlock(flock, dt, { water, him, about: view.centre.z, reach: view.reach, hush: slow })) sound.topple(flock.toppled, clock);
  for (let i = 0; i < flock.count; i++) if (flock.age[i] >= 0 && flock.age[i] < .1) tally.who.add(i);
  if (!playable()) return;
  tally.seconds += dt;
  if (intent.mode === "walk") tally.held += dt;
  if (time.id === "morning") {
    if (Math.hypot(him.x - time.goal.x, him.z - time.goal.z) < time.goal.reach) finish();
  } else if (left < 5.5) {
    // The last shade: the flock comes to rest all together, and there is nothing left to do.
    hud.classList.add("hushed");
    hush = Math.min(1, hush + dt / 3);
    quietFor += dt;
    stillFor = water.level < .05 && intent.mode === "idle" ? stillFor + dt : 0;
    if (Math.hypot(him.x - time.goal.x, him.z - time.goal.z) < time.goal.reach) landed += dt;
    if (stillFor > QUIET.still || quietFor > QUIET.longest || landed > QUIET.landed) finish();
  }
  // What his waves do comes first, and only to whoever goes on stirring how the water is stilled.
  churned = water.level > HINT.rough ? churned + dt : Math.max(0, churned - dt * HINT.fade);
  if (hinted < 2 && churned > HINT.churned && flock.topples >= HINT.toppled && !hush) { churned = 0; shell.say("", hinted++ ? words.calm : words.stirred, 5); }
}
function drawCaptain(dt) {
  const at = swumTo(him), s = him.stroke;
  // Between strokes he lies stretched out, and his arms open and close a little.
  pose.time = s ? clipAt(s.time) : OUT + .035 * (1 - Math.cos(clock * 1.3));
  // He lies on the water: his back is out of it. He rocks a little with what he has stirred.
  Object.assign(actor, him, at, { y: FLOAT + .02 * Math.sin(clock * 1.7) + .035 * water.level * Math.sin(clock * 6.3), air: 1, pose: 1, deck: false, stroke: pose });
  rig.draw(actor, clock, dt, 1, 0);
  rig.root.updateMatrixWorld(true);
  eyeOn.x = at.x;
  eyeOn.z = at.z;
  view.rest = hush;
  view.follow(eyeOn, dt, false, shell.talk.open && ahead > 0 ? .4 : ahead, shell.talk.open); // a talk covers the foot of the picture
  return at;
}
const FLOAT = -.02, pose = { period: 40 / 30, time: OUT, glide: 0 };
function drawGuide() {
  shell.guide(started && !ended && !shell.curtainUp && !shell.talk.open, { from: him, at: playable() ? time.goal : null, project: view.project, near: 0 });
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
  last = now;
  lag += (dt - lag) * .02; // about how long a frame takes on this phone
  clock += dt;
  // A phone that could not keep up with the whole flock behind the curtain gets a smaller one before it opens.
  if (hidden && !shell.curtainUp && lag > .024 && DAY[time.id].fewer && !many) flock = newFlock(time, DAY[time.id].fewer);
  hidden = shell.curtainUp;
  play(dt);
  if (started && !met && !ended && !shell.covered() && (age += dt) > .7) { met = true; shell.meet(scene, tell, () => {}); }
  if (time.id === "afternoon") view.gold = clamp(.35 + .65 * (him.z - time.start.z - 10) / 70, .35, 1);
  const at = drawCaptain(dt);
  drift += time.sun * DAY[time.id].speed * .8 * (1 - .94 * slow) * dt;
  view.drift = drift;
  view.layFlock(flock, at);
  life.step(dt, clock, { him, sun: time.sun, about: view.centre.z, reach: view.reach, reduced, talking: shell.talk.open });
  view.layWater(water, at, life.friend);
  sound.step(ended ? 0 : water.level, phaseOf(flock, 0) , ride, dt, time.id === "morning");
  drawGuide();
  shell.step(dt);
  view.draw(clock);
}

if (shell.again) $("to-jeju").textContent = "바다로", $("to-jeju").href = "palau.html";
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
begin(crossing[shell.record.day.step]);
const begun = next(true);
requestAnimationFrame(frame);
await begun;
$("loading").hidden = true;
shell.showWait();
started = true;

// What the checks read.
window.__pal = { view, rig, tally, sound, audio, begin, finish, get him() { return him; }, get captain() { return him; }, get water() { return water; }, get flock() { return flock; }, get at() { return time.id; }, get goal() { return time.goal; },
  get ride() { return ride; }, get hush() { return hush; }, get time() { return clock; }, get playable() { return playable(); }, get ended() { return ended; }, get info() { return view.renderer.info.render; }, get hinted() { return hinted; }, left: () => beforeShade(time, him.x, him.z),
  get scene() { return scene.id; }, get record() { return shell.record; }, get curtain() { return shell.curtainUp; }, get task() { return shell.task(); }, get lag() { return lag; }, life, hand: false, target: null };
