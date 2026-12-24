// The harbour trial page: walk round grandpa's boat and mend it, in any order.
// Nothing is saved; a second visit starts from the beginning.
import { harborScene } from "./harbor-scene.mjs?v=kid43";
import * as R from "./harbor-rules.mjs?v=kid43";
import { STICK_RANGE, stickAxes, stickCenter, nearWand } from "./reef-controls.mjs?v=kid43";
import { TAG, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid43";
import { guideView, guideCard, backCloses } from "./reef-guide-view.mjs?v=kid43";
import { words as guideWords } from "./reef-guide.mjs?v=kid43";
import { CaptureAudio } from "../faceted-habitat/audio.mjs";

const $ = id => document.getElementById(id);
const { words, TIMING } = R;
const canvas = $("water"), hud = $("hud"), stick = $("stick"), line = $("harbor-line"), notes = $("heading");
const audio = new CaptureAudio();
const smooth = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const START = Object.freeze({ x: 1.6, z: 6.5, heading: 0 });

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

// ---- The screen: the strip, the name, the one button, the arrow at the edge ----
const glyphs = {
  pile: '<rect x="-21" y="3" width="42" height="11" rx="2.5" fill="#ffe49c"/><path d="M-13 8.5h5M-1 8.5h5M11 8.5h4" stroke="#b98a52" stroke-width="1.4" stroke-linecap="round"/><path d="M0-22 11-9H4.5v8h-9v-8H-11Z" fill="#fff1cf"/>',
  hole: '<g transform="rotate(38)"><rect x="-3.6" y="-7" width="7.2" height="29" rx="3.2" fill="#ffac72"/><rect x="-13.5" y="-19" width="27" height="13" rx="3" fill="#fff1cf"/></g><path d="M-21 15h11" stroke="#ffe49c" stroke-width="3.2" stroke-linecap="round"/>',
  barnacles: '<g transform="rotate(-38)"><rect x="-3.4" y="2" width="6.8" height="21" rx="3" fill="#ffac72"/><path d="M-11-17h22l-3 20h-16Z" fill="#fff1cf"/></g><path d="M9 6l6 3-1 7h-9l-1-7Z" fill="#ffe49c"/><path d="M-4 16l4 2-.6 5h-6.2l-.6-5Z" fill="#ffe49c"/>',
  net: '<path d="M-19-10 0-21 19-10V9L0 20-19 9Z" fill="#30a19e" fill-opacity=".5"/><path d="M-19-.5 0-11 19-.5M-19 9 0-1.5 19 9M-9.5-15.5v30M9.5-15.5v30M0-21v41" fill="none" stroke="#fff1cf" stroke-width="1.9" stroke-linecap="round"/>',
};
const make = (tag, id, name) => {
  const node = document.createElement(tag);
  node.id = id;
  if (name) node.className = name;
  node.hidden = true;
  return node;
};
const button = make("button", "photo-button");
button.type = "button";
const subject = make("div", "photo-subject", "tag");
const signal = make("div", "compare-signal");
signal.setAttribute("aria-hidden", "true");
hud.append(button, subject, signal);
let shownAct = "";
function dress(kind) {
  if (shownAct === kind) return;
  shownAct = kind;
  button.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="46" fill="#0b3a66" stroke="#fff5cf" stroke-width="4"/>
    <g transform="scale(1.25)" stroke="#092f40" stroke-width="1.6" stroke-linejoin="round">${glyphs[kind]}</g></svg><b>${words[kind].act}</b>`;
}
let asked = false;
button.addEventListener("pointerdown", e => {
  if (e.button) return;
  e.preventDefault();
  audio.unlock();
  asked = true;
});
button.addEventListener("click", () => { asked = true; });
button.addEventListener("contextmenu", e => e.preventDefault());

const back = backCloses();
const strip = guideView({ host: notes.querySelector(".place"), enableTap, onPress: openCard });
const card = guideCard({ enableTap, onClose: () => { back.closed(); previous = 0; audio.ctx?.resume().catch(() => {}); } });
function openCard() {
  if (state !== "walk" || card.open || !guide) return;
  dropStick();
  back.opened(() => card.close());
  card.show(guide, [[guideWords.go, null, true]]);
  audio.ctx?.suspend().catch(() => {});
}
let shownLine = null;
function say(text) {
  if (text === shownLine) return;
  shownLine = text;
  line.hidden = !text;
  if (text) line.textContent = text;
}

// ---- The yard's own state ----
let view, previous = 0, time = 0, state = "loading", stateAge = 0;
let player = R.newWalker(START.x, START.z, START.heading), work = R.newWork();
let guide = null, guideDue = 0, lastDone = "", announce = false;
let encounter = null, busy = null, hold = 0, haul = 0, walked = 0, steps = 0, began = null, took = null;
let spin = null, shedding = [], carried = -1, footAt = 0;
const fixed = [false, false];

function reset() {
  player = R.newWalker(START.x, START.z, START.heading);
  work = R.newWork();
  guide = encounter = busy = spin = began = took = null;
  shedding = [];
  hold = haul = walked = 0;
  carried = -1;
  fixed[0] = fixed[1] = false;
  lastDone = "";
  state = "walk";
  stateAge = 0;
  $("harbor-done").hidden = true;
  view.reset();
  view.follow(player, 0, true);
  say(words.start);
}

// ---- The stick: the same pad, the same travel and the same dead centre as in the sea ----
let stickTouch = null;
const keys = new Set();
const steering = () => state === "walk" && !card.open;
function dropStick() {
  if (stickTouch && canvas.hasPointerCapture(stickTouch.id)) canvas.releasePointerCapture(stickTouch.id);
  stickTouch = null;
  stick.hidden = true;
  stick.firstElementChild.style.transform = "";
  keys.clear();
}
function placeStick() {
  const center = stickCenter(stickTouch.x, stickTouch.y, canvas.clientWidth, canvas.clientHeight, {
    notes: notes.querySelector(".place").getBoundingClientRect(),
    wand: button.hidden ? null : button.getBoundingClientRect(),
  });
  stick.style.left = center.x + "px";
  stick.style.top = center.y + "px";
}
function moveStick(e) {
  if (stickTouch?.id !== e.pointerId) return;
  stickTouch.dx = e.clientX - stickTouch.x;
  stickTouch.dy = e.clientY - stickTouch.y;
  const { x, z } = stickAxes(stickTouch.dx, stickTouch.dy);
  stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
}
canvas.addEventListener("pointerdown", e => {
  if (state === "loading" || stickTouch || e.button !== 0) return;
  if (nearWand(e.clientX, e.clientY, button.hidden ? null : button.getBoundingClientRect())) return;
  e.preventDefault();
  audio.unlock();
  if (state !== "walk" && state !== "busy") return;
  stickTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  canvas.setPointerCapture(e.pointerId);
  placeStick();
  stick.hidden = false;
  moveStick(e);
});
canvas.addEventListener("pointermove", moveStick);
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(event, e => { if (stickTouch?.id === e.pointerId) dropStick(); });
canvas.addEventListener("contextmenu", e => e.preventDefault());
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
document.addEventListener("keydown", e => {
  if (card.open) return;
  if (arrows[e.code]) { e.preventDefault(); audio.unlock(); keys.add(e.code); }
  if ((e.code === "Space" || e.code === "Enter") && !button.hidden && !e.repeat && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); asked = true; }
});
document.addEventListener("keyup", e => keys.delete(e.code));
function intent() {
  if (!steering()) return R.walkIntent(0, 0);
  if (stickTouch) return R.walkIntent(stickTouch.dx, stickTouch.dy, player.walking);
  let x = 0, z = 0;
  for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
  const reach = Math.hypot(x, z) || 1;
  return R.walkIntent(x / reach * STICK_RANGE, z / reach * STICK_RANGE, player.walking);
}

// ---- Sounds, all made here ----
const sound = {
  step(jog) { audio.noise(.045, .035 + .05 * jog, 380 + 200 * jog); },
  lift() { audio.noise(.08, .1, 900); audio.tone(300, 430, .11, .07); },
  knock() { audio.noise(.05, .2, 700); audio.tone(190, 118, .08, .13); },
  tick() { audio.noise(.04, .1, 2300); audio.tone(880, 520, .05, .035); },
  haul() { audio.noise(.17, .07, 520); },
  whirr() { audio.tone(170, 430, TIMING.net.spin, .05); },
};
const cue = name => { if (audio.ctx?.state === "running") audio.cue(name); };

// ---- Doing one piece of work ----
function begin(spot) {
  busy = { spot, kind: spot.kind, stage: "reach", age: 0, done: false, knocks: 0, pulls: 0 };
  state = "busy";
  button.hidden = subject.hidden = true;
  view.light(null);
  if (began === null) began = time;
}
function stepUp(dt) {
  const { spot } = busy, to = spot.stand, dx = to.x - player.x, dz = to.z - player.z, d = Math.hypot(dx, dz);
  busy.age += dt;
  // The last few steps to the place are the captain's own, round a corner of the boat if need be.
  if (d < .2 || busy.age > TIMING.reach || (busy.age > .15 && player.speed < .3)) {
    busy.stage = "do";
    busy.age = 0;
    return R.walkIntent(0, 0);
  }
  const way = R.wayTo(player, to), wx = way.x - player.x, wz = way.z - player.z, w = Math.hypot(wx, wz) || 1;
  return { mode: "walk", x: wx / w, z: wz / w, speed: Math.min(.85, Math.max(.4, d / 1.4)) };
}
const ramp = (age, length, rise = .12, fall = .18) => smooth(age / rise) * smooth((length - age) / fall);
function carry(plank, weight) {
  // Across both hands, flat, a little ahead of the body.
  const hands = view.captain.hands, T = view.T;
  const at = new T.Vector3().addVectors(hands[0], hands[1]).multiplyScalar(.5).addScaledVector(view.captain.forward, .1);
  at.y += .03;
  const d = R.drawn(player);
  const turn = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, -d.heading, 0, "YXZ"));
  plank.mesh.position.lerpVectors(plank.from.at, at, weight);
  plank.mesh.quaternion.slerpQuaternions(plank.from.turn, turn, weight);
}
function doWork(dt) {
  const { spot, kind } = busy, timing = TIMING[kind];
  const from = busy.age;
  busy.age += dt;
  const age = busy.age, passed = at => from < at && age >= at;
  player.heading = faceSubject(player.heading, player, spot, 1 - Math.exp(-dt * 11));
  if (kind === "pile") {
    if (passed(timing.at)) {
      carried = fixed[0] ? 1 : 0;
      const plank = view.planks[carried];
      plank.from.at.copy(plank.mesh.position);
      plank.from.turn.copy(plank.mesh.quaternion);
      R.act(work, spot);
      busy.done = true;
      busy.lifted = age;
      sound.lift();
    }
  } else if (kind === "hole") {
    const plank = view.planks[carried];
    if (!busy.from) {
      busy.from = { at: plank.mesh.position.clone(), turn: plank.mesh.quaternion.clone() };
      // The plank in the arms goes to the hole in front of the captain, whichever hole it is.
      const target = view.planks[spot.index].fixed;
      busy.to = target;
    }
    const t = smooth(age / timing.at);
    plank.mesh.position.lerpVectors(busy.from.at, busy.to.at, t);
    plank.mesh.position.y += Math.sin(Math.PI * t) * .25;
    plank.mesh.quaternion.slerpQuaternions(busy.from.turn, busy.to.turn, t);
    if (passed(timing.at)) { R.act(work, spot); busy.done = true; fixed[carried] = true; view.holes[spot.index].hole.visible = false; }
    for (const at of timing.knocks) if (passed(at)) {
      sound.knock();
      view.puff({ x: busy.to.at.x, y: busy.to.at.y, z: busy.to.at.z + spot.side * .15 }, 3, .12);
      busy.knockAt = age;
    }
    const jolt = busy.knockAt == null ? 0 : Math.max(0, 1 - (age - busy.knockAt) / .12);
    plank.mesh.scale.setScalar(1 + .06 * jolt);
  } else if (kind === "barnacles") {
    const bed = view.beds[spot.index];
    if (passed(timing.at)) { R.act(work, spot); busy.done = true; shedding.push({ bed, age: 0 }); }
    // The scraper reaches from the hand to the shells and jabs at them.
    const on = age > .16 && age < timing.length - .2;
    view.tool.visible = on;
    if (on) {
      const hand = view.captain.hands[0], T = view.T;
      const to = new T.Vector3(spot.x, spot.y, spot.z).sub(hand), length = to.length();
      view.tool.position.copy(hand);
      view.tool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.normalize());
      view.tool.scale.set(1, length * (.86 + .07 * Math.sin(age * 30)) * smooth((age - .16) / .2), 1);
    }
  } else {
    const t = smooth(age / timing.at), T = view.T, net = view.ship.net;
    // Out from under the stern and down beside the captain.
    const rest = new T.Vector3(player.x + .1, .42 - R.SHIP.y, player.z + 1.75).divideScalar(R.SHIP.scale);
    net.position.lerpVectors(view.ship.netHome, rest, t);
    net.position.y += Math.sin(Math.PI * t) * .35;
    net.scale.set(1 - .25 * t, 1 - .72 * t, 1 - .2 * t);
    net.rotation.set(0, .5 * t, -.25 * t);
    if (Math.floor(age / .36) > busy.pulls && age < timing.at) { busy.pulls++; sound.haul(); }
    if (passed(timing.at)) {
      R.act(work, spot);
      busy.done = true;
      cue("dock");
      spin = { age: 0 };
      sound.whirr();
    }
  }
  if (age < timing.length) return;
  view.tool.visible = false;
  if (kind !== "pile") {
    lastDone = words[kind].done;
    announce = true;
    if (kind !== "net") cue("secured");
  }
  busy = null;
  state = "walk";
  guideDue = 0;
}

// ---- What the screen says about the place the captain is near ----
const sizes = { pile: 2.7, hole: 2.1, barnacles: 2.2, net: 2.8 };
// How far over its place a name floats; the pile's stays low, clear of the captain behind it.
const lifts = { pile: -.1, hole: .63, barnacles: .66, net: .84 };
function approach() {
  encounter = R.meet(encounter, work, player);
  const { spot, near, away } = encounter ?? {};
  const shown = !!spot && away < TAG;
  subject.hidden = !shown;
  if (!shown) { button.hidden = true; view.light(null); asked = false; return; }
  const offer = R.offer(work, spot);
  button.hidden = !(near && offer.ready);
  if (!button.hidden) dress(spot.kind);
  const text = near ? offer.tag : words[spot.kind].name;
  if (subject.textContent !== text) subject.textContent = text;
  subject.classList.toggle("near", near);
  const size = sizes[spot.kind], at = view.project({ x: spot.x, y: spot.y + lifts[spot.kind], z: spot.z });
  const clear = notes.querySelector(".place").getBoundingClientRect().bottom - hud.getBoundingClientRect().top;
  subject.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${Math.max(at.y - 26, clear + 34)}px)`;
  view.light(spot, size, Math.min(1, (TAG - away) / 3) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * (offer.ready ? 1 : .45));
  if (asked && near && offer.ready) begin(spot);
  asked = false;
}
function point() {
  // The strip's arrow follows the way round the boat; the mark at the edge shows where it leaves the screen.
  const now = performance.now();
  if (now >= guideDue || !guide) {
    guideDue = now + 120;
    guide = R.guideFor(work, player, guide);
    if (guide) {
      if (announce) guide.flash = lastDone;
      strip.render(guide, announce);
      announce = false;
    }
  }
  strip.hidden = !guide;
  signal.hidden = true;
  if (!guide) return;
  const here = view.project(player), way = view.project({ x: guide.way.x, y: 0, z: guide.way.z });
  const reached = Math.hypot(guide.spot.stand.x - player.x, guide.spot.stand.z - player.z) < 1.2;
  strip.point(reached ? null : Math.atan2(way.x - here.x, here.y - way.y), null);
  const { width, height } = view.size;
  const top = notes.querySelector(".place").getBoundingClientRect().bottom - hud.getBoundingClientRect().top + 22;
  const mark = edgeMark(way, width, height, top);
  if (!mark.away) return;
  signal.hidden = false;
  signal.classList.add("away");
  signal.style.left = mark.x + "px";
  signal.style.top = mark.y + "px";
  signal.style.setProperty("--turn", mark.turn + "rad");
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = previous ? (now - previous) / 1000 : 0;
  previous = now;
  if (document.hidden || card.open || state === "loading") return;
  const dt = Math.min(elapsed, .125);
  time += dt;
  stateAge += dt;
  const want = state === "busy" && busy.stage === "reach" ? stepUp(dt) : intent();
  const fromX = player.x, fromZ = player.z, fromPhase = player.phase;
  R.walk(player, want, dt);
  walked += Math.hypot(player.x - fromX, player.z - fromZ);
  if (began === null && walked > .2) began = time;
  if (state === "busy" && busy.stage === "do") doWork(dt);
  // Each foot is heard as it comes down.
  if (player.moving > .5 && Math.floor(player.phase * 2) !== Math.floor(fromPhase * 2)) { sound.step(player.jog); steps++; }

  hold += ((work.carrying ? 1 : 0) - hold) * (1 - Math.exp(-dt * 14));
  haul += ((state === "busy" && busy.kind === "net" && busy.stage === "do" && !busy.done ? 1 : 0) - haul) * (1 - Math.exp(-dt * 12));
  const d = R.drawn(player), acting = state === "busy" && busy.stage === "do" && busy.kind !== "net" ? busy : null;
  view.drawCaptain({
    ...d, phase: player.phase, moving: player.moving, jog: player.jog, hold, lean: .1 * haul,
    haul: { phase: (busy?.age ?? 0) * 2.3, weight: haul },
    act: acting && { clip: acting.kind === "pile" ? "pick" : "reach",
      time: acting.kind === "pile" ? acting.age : acting.age / TIMING[acting.kind].length * 2,
      weight: ramp(acting.age, TIMING[acting.kind].length) },
  }, time);
  if (work.carrying && carried >= 0 && !(busy?.kind === "hole" && busy.stage === "do")) {
    const plank = view.planks[carried];
    carry(plank, busy?.kind === "pile" ? smooth((busy.age - busy.lifted) / .3) : 1);
    if (busy?.kind !== "pile") { plank.from.at.copy(plank.mesh.position); plank.from.turn.copy(plank.mesh.quaternion); }
  }
  for (const item of shedding) {
    item.age += dt;
    for (let i = view.shed(item.bed, item.age, dt); i > 0; i--) { sound.tick(); view.puff(item.bed.pieces[0].mesh.position, 1, .08); }
  }
  shedding = shedding.filter(item => item.bed.pieces.some(piece => !piece.rest));
  if (spin) {
    spin.age += dt;
    view.ship.propeller.rotation.x = smooth(spin.age / TIMING.net.spin) * Math.PI * 2;
    if (spin.age >= TIMING.net.spin + .25) { spin = null; cue("secured"); }
  }

  if (state === "walk") {
    approach();
    if (state === "walk") point();
    if (R.finished(work) && !spin && !shedding.length) {
      state = "clean";
      stateAge = 0;
      took = time - began;
      dropStick();
      button.hidden = subject.hidden = signal.hidden = true;
      strip.hidden = true;
      view.light(null);
    } else say(walked < 2.5 && time < 30 && !lastDone && button.hidden ? words.start : "");
  } else if (state === "busy") signal.hidden = true;
  let out = 1;
  if (state === "clean" || state === "done") {
    // The work is over: draw back, slowly, and show the whole boat made new.
    const age = state === "done" ? 9 : stateAge;
    out = 1 + .92 * smooth((age - .2) / 1.5);
    if (state === "clean" && !busy && stateAge - dt < .55 && stateAge >= .55) { view.ship.renew(); cue("recovered"); }
    view.sparkle(state === "clean" ? stateAge - .55 : -1);
    say(state === "clean" && stateAge > .4 ? words.clean : "");
    if (state === "clean" && stateAge >= TIMING.clean) {
      state = "done";
      const done = $("harbor-done");
      done.hidden = false;
      done.querySelector("button").focus({ preventScroll: true });
    }
  }
  view.ship.thin(state === "clean" || state === "done" ? 0 : R.seeThrough(d, { net: work.net && !spin }));
  view.follow(d, dt, false, out, out > 1 ? { x: 0, y: 0, z: -.6 } : null);
  view.draw(time, dt);
}

async function open() {
  $("mode-caption").textContent = words.caption;
  const done = $("harbor-done");
  done.querySelector("h2").textContent = words.note;
  done.querySelector("ul").replaceChildren(...words.notes.map(text => Object.assign(document.createElement("li"), { textContent: text })));
  const again = done.querySelector("button");
  again.textContent = words.again;
  again.onclick = reset;
  enableTap(again);
  view = await harborScene(canvas);
  // The rig is in its standing pose before the first picture.
  view.drawCaptain({ ...START, phase: 0, moving: 0, jog: 0, snap: true }, 0);
  reset();
  hud.hidden = false;
  $("harbor-loading").hidden = true;
  document.addEventListener("visibilitychange", () => {
    dropStick();
    previous = 0;
    if (document.hidden) audio.ctx?.suspend().catch(() => {}); else audio.ctx?.resume().catch(() => {});
  });
  addEventListener("resize", dropStick);
  addEventListener("pagehide", () => { view.dispose(); audio.ctx?.close().catch(() => {}); }, { once: true });
  addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
  requestAnimationFrame(frame);
}
open().catch(error => {
  console.error(error);
  $("harbor-loading").textContent = "포구를 불러오지 못했어요. 다시 열어 주세요.";
});
