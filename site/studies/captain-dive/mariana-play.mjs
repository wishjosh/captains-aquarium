// The page of the dive: it takes the fingers to the rules, and shows and sounds what the rules answer.
import { createHand } from "./mariana-hand.mjs?v=kid68";
import { KINDS, full, goUp, idsOf, keepDive, nearest, newDive, partsOf, stepDive, todo } from "./mariana-rules.mjs?v=kid68";
import { createView } from "./mariana-view.mjs?v=kid68";
import { createCards } from "./mariana-cards.mjs?v=kid68";
import { createSound } from "./mariana-sound.mjs?v=kid68";
import { frame, lateAt, onMoment } from "./mariana-moments.mjs?v=kid68";
import { words } from "./mariana-words.mjs?v=kid68";
import { afterKeyPress } from "./button.mjs?v=kid68";
import { enableTap } from "./sea-cover.mjs?v=kid68";

const $ = id => document.getElementById(id);
const page = $("mariana"), canvas = $("sea"), line = $("line"), stick = $("stick"), over = $("over"), pips = $("pips"), up = $("up");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search);
const hand = createHand(), cards = createCards($("cards"), { reduced }), sound = createSound();
const now = () => performance.now() / 1000;

const AGAIN = 6; // two taps within so many seconds: whoever taps is told how the lamp is lit
let tapped = -99, greet = null;
let view, s, before = 0, lineTimer, keysDown = new Set(), frames = 0, dives = +(asked.get("seed") ?? 0), wait = null, later = [];

function say(text, seconds = 5.5) {
  clearTimeout(lineTimer);
  line.textContent = text;
  line.hidden = !text;
  if (text) lineTimer = setTimeout(() => { line.hidden = true; }, seconds * 1000);
}
/** `from`: the name of a zone, or what mariana-rules' keepDive gave. */
function start(from = "top") {
  s = newDive(from, { seed: dives++ });
  wait = null;
  later = [];
  over.hidden = pips.hidden = true;
  page.classList.remove("ended", "hush");
  hand.clear();
  keysDown.clear();
  cards.reset(s.cards);
  sound.again();
  view.again(s);
  say("");
  arrive(s.zone);
  if (s.zone === "top") moment("start");
  // Whoever goes on from where he was is told what he came for, when nobody speaks any more.
  greet = typeof from === "object" && !lines[s.zone] && words.resume?.[s.zone];
}
// ---- What happens at each depth ----
const lines = { top: [words.top, 7], blue: [words.goal, 6.5], slope: [words.slope, 6.5] };
function arrive(zone) {
  cards.zone(zone);
  up.hidden = zone === "top";
  $("home").hidden = zone !== "top";
  if (zone !== "slope") pips.hidden = true;
  if (lines[zone]) say(...lines[zone]);
  if (zone === "blue") sound.tell("leave");
  if (zone === "below" && s.feats.two) { sound.tell("feat"); say(words.feat, 6.5); }
}
// Somebody may speak here. While they do, the submersible hovers and nothing is asked.
function moment(id) {
  const known = id !== "floor" && (s.moments.floor || frame.twice?.()); // on the floor it is told why the ship answers late
  const said = onMoment(id, { metres: s.metres, late: lateAt(s.metres, !!known) });
  if (!said?.then) return;
  const mine = wait = said;
  mine.then(() => {}, () => {}).then(() => { if (wait === mine) wait = null; });
}
function seen(event) {
  const it = s.animals.findLast(one => one.id === event.id && !one.gone) ?? s.animals.findLast(one => one.id === event.id), done = full(s.cards[event.id]);
  sound.face(done);
  // Its picture starts from where it is.
  const where = it ?? { amphipod: s.swarm, snailfish: s.fish }[event.id] ?? s.things?.filter(one => one.id === event.id).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
  cards.fill(event.id, event.face, where ? view.spot(where) : view.subAt(), done);
}
const told = {
  zone: event => arrive(event.id),
  moment: event => { moment(event.id); if (event.id === "bag") say(words.bag); if (event.id === "snailfish") sound.tell("snailfish"); },
  answer: event => sound.answer(event.share),
  help: event => { if (words[event.kind]) say(words[event.kind], 7); },
  face: event => { if (s.meet && s.meet.stage !== "gather" && s.meet.stage !== "after") later.push(event); else seen(event); },
  part: event => cards.part(event.id, event.share),
  hung: () => { sound.tell("hung"); say(""); },
  star: () => sound.tell("star"),
  rush: () => sound.tell("rush"),
  // The lamp has shown the way once: whoever likes may try to do with one look more.
  glance: event => { if (event.looks > 1 && !pips.hidden) { pips.lastElementChild.className = "used"; later.push({ type: "pips" }); } },
  looked: () => {
    if (s.zone !== "slope" || s.done || s.meet) return;
    if (later.some(event => event.type === "pips")) { later = later.filter(event => event.type !== "pips"); pips.hidden = true; }
    else if (frame.twice?.() && s.trail.looks === 1 && pips.hidden && !s.told.two) { s.told.two = true; pips.firstElementChild.className = "used"; pips.lastElementChild.className = ""; pips.hidden = false; say(words.two, 6.5); }
  },
  meet: event => {
    if (event.stage === "pink") { pips.hidden = true; say(""); }
    page.classList.toggle("hush", ["come", "face", "dark"].includes(event.stage));
    if (event.stage === "after") { later = later.filter(one => one.type === "face").map((one, i) => ({ ...one, at: s.time + 2 + .9 * i })); } // all of them before somebody speaks
  },
  tail: event => { view.tail(s, event.push); sound.tell("tail"); },
  clear: () => { sound.tell("clear"); say(words.clear, 7); },
  puff: () => { sound.tell("puff"); if (!s.told.puff) { s.told.puff = true; say(words.pull); } },
  packed: () => { sound.tell("packed"); say(words.packed, 4); },
  rise: () => { up.hidden = pips.hidden = true; page.classList.remove("hush"); cards.zone("rise"); if (!s.whole) say(""); },
  top: () => sound.tell("top"),
  over: () => {
    if (frame.over?.(s)) { page.classList.add("ended"); say(""); return; }
    const whole = s.whole, slope = whole || s.left === "slope";
    $("over-cards").replaceChildren(...cards.large(s.cards));
    $("over-line").textContent = whole ? words.over : words.left;
    $("over-feat").textContent = words.feat;
    $("over-feat").hidden = !s.feats.two;
    $("again-on").hidden = whole;
    $("again-slope").hidden = !whole;
    $("home").hidden = false;
    say("");
    over.hidden = false;
    page.classList.add("ended");
  },
};
const tell = event => { told[event.type]?.(event); frame.tell?.(event, s); };

// ---- The fingers ----
/** A tap on the submersible: its lamp blinks once, softly. The rules hear nothing of it, so no look and no answer is counted. Twice, and he is told how it is lit. */
function tap(press) {
  if (!s || s.waiting || s.phase === "over" || s.bar) return;
  if (press === "tap") { view.wink(); sound.tap(); }
  const twice = now() - tapped < AGAIN;
  tapped = now();
  if (twice && s.zone !== "top" && !s.meet) { s.told.never = true; say(words.never, 7); }
}
/** The thing that can be drawn now, where it is on the screen. */
function thing() {
  if (s.phase !== "dive" || s.waiting) return null;
  if (s.zone === "top" && !s.hung) return view.toScreen(s.x + s.bead.x, -s.d + s.bead.y);
  if (s.zone === "floor" && s.bag.clear && s.bag.arm >= 1 && !s.bag.packed) return { ...view.toScreen(s.bag.gx, -s.bag.gd), r: 66 };
  return null;
}
function read(time) {
  const h = hand.read(time);
  // For its first pictures it is there and cannot be seen: painting it for the first time would hold up the first steering.
  stick.hidden = !h.stick && frames > 20;
  stick.style.opacity = h.stick ? "" : .01;
  if (h.stick) {
    stick.style.transform = `translate(${h.stick.x}px, ${h.stick.y}px)`;
    stick.firstElementChild.style.transform = `translate(${h.stick.dx * 46}px, ${h.stick.dy * 46}px)`;
  }
  if (h.knock && s.phase === "dive" && s.zone !== "top") { view.knock(); sound.knock(); }
  const key = name => +keysDown.has(name);
  return { x: h.x || key("ArrowRight") - key("ArrowLeft"), d: h.d || key("ArrowDown") - key("ArrowUp"), lamp: h.lamp || !!key(" "), grab: h.grab && { id: h.grab.id, ...view.toWorld(h.grab.x, h.grab.y) } };
}
function tick(ms) {
  requestAnimationFrame(tick);
  if (document.hidden) { before = 0; return; }
  const time = ms / 1000, dt = Math.min(.05, before ? time - before : .016);
  before = time;
  step(dt, read(now()));
}
const still = () => { const covered = !!frame.covered?.(); s.waiting = !!wait || covered; return covered; };
function step(dt, input) {
  if (still()) input = { x: 0, d: 0, lamp: false };
  for (const event of stepDive(s, input, dt)) tell(event);
  if (greet && !wait && !frame.covered?.()) { if (s.phase === "dive") say(greet, 6.5); greet = null; }
  // What was seen while everything was quiet goes to its card afterwards.
  if (later[0]?.at < s.time) seen(later.shift());
  // Until the lamp has been pressed once, its lens breathes when there is something to be lit.
  const wants = !s.looks && !s.held && s.phase === "dive" && (s.zone === "blue" ? s.step.asked !== undefined && !s.step.lit : s.animals.some(it => nearest(s, it) < 5) || ["slope", "floor"].includes(s.zone));
  view.draw(s, dt, { ask: wants ? .5 * (.5 - .5 * Math.cos(s.time * 1.9)) : 0 });
  sound.step(s, Math.min(1, s.metres / 9000));
  frames++;
}

const place = event => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
canvas.addEventListener("pointerdown", event => {
  if ((event.pointerType === "mouse" && event.button) || frame.covered?.()) return;
  event.preventDefault();
  canvas.setPointerCapture?.(event.pointerId);
  sound.unlock();
  if (view) hand.down(event.pointerId, ...place(event), view.subAt(), now(), thing());
});
canvas.addEventListener("pointermove", event => hand.move(event.pointerId, ...place(event), now()));
canvas.addEventListener("pointerup", event => { const press = hand.up(event.pointerId, now()); if (press) tap(press); });
for (const name of ["pointercancel", "lostpointercapture"]) canvas.addEventListener(name, event => hand.up(event.pointerId, now()));
canvas.addEventListener("contextmenu", event => event.preventDefault());
const release = () => { hand.clear(); keysDown.clear(); if (sound.audio.ctx && s) sound.step(s, 0, true); };
addEventListener("blur", release);
addEventListener("pagehide", release);
document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
const steering = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "]);
addEventListener("keydown", event => {
  if (!steering.has(event.key) || event.target.closest?.(".key")) return;
  event.preventDefault();
  sound.unlock();
  keysDown.add(event.key);
});
addEventListener("keyup", event => keysDown.delete(event.key));

// From the trench again: what was met above it is kept, and the slope is new.
const fromSlope = () => ({ zone: "slope", cards: Object.fromEntries([...idsOf("dusk"), ...idsOf("night")].map(id => [id, s.cards[id]])) });
for (const [id, from] of [["again-all", () => "top"], ["again-slope", fromSlope], ["again-on", () => keepDive(s)]])
  $(id).addEventListener("click", event => afterKeyPress(event.currentTarget, () => { sound.unlock(); start(from()); canvas.focus(); }));
enableTap(up); // it answers a second finger too, while the first holds the lamp
up.addEventListener("click", event => afterKeyPress(event.currentTarget, () => { for (const one of goUp(s)) tell(one); canvas.focus(); }));

view = await createView(canvas, { reduced, onWaiting: waiting => { $("loading").textContent = waiting ? words.wait : $("loading").dataset.text; } });
cards.portraits = view.portraits();
view.warm();
addEventListener("resize", () => view.resize());
start(asked.get("from") ?? frame.from?.() ?? "top");
$("loading").hidden = true;
requestAnimationFrame(tick);
// For the frame round the dive.
export const dive = { start, say, tell, sound, view, get s() { return s; } };
// For the check scripts: what is on the screen now.
window.__mariana = {
  view, sound, KINDS, partsOf, start, todo, thing,
  get s() { return s; }, get frames() { return frames; },
  /** Goes on for so many seconds without a picture. */
  skip(seconds, input = { x: 0, d: 0, lamp: false }) { for (let t = 0; t < seconds; t += 1 / 30) { still(); for (const event of stepDive(s, input, 1 / 30)) tell(event); } },
};
