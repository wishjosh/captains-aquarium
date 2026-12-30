// The page of the room of light. A finger takes the sun round the room, another stirs the lights, and left alone they come to rest.
// It opens from the aquarium for a captain who has seen the whole day in Palau. It only reads the record and writes nothing.
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid66";
import { lightView } from "./palau-light-view.mjs?v=kid66";
import { lightPictures } from "./palau-light-pictures.mjs?v=kid66";
import { lightVisitors } from "./palau-light-visitors.mjs?v=kid66";
import { ROOM, TIMES, gathered, hold, letGo, newRoom, stepRoom, timeAt, touch } from "./palau-light-rules.mjs?v=kid66";
import { roomPlaces } from "./palau-light-places.mjs?v=kid66";
import { lakeSound } from "./palau-sound.mjs?v=kid66";
import { finished, palauStore } from "./palau-rules.mjs?v=kid66";
import { finger as drawnHand } from "./gesture-finger.mjs?v=kid66";

const $ = id => document.getElementById(id);
const canvas = $("light"), hand = $("light-hand"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const record = palauStore().read();
if (!finished(record)) { location.replace("tank.html"); await new Promise(() => {}); }

const many = Number(new URLSearchParams(location.search).get("count")) || 0; // for the measurements only
const view = lightView(canvas, { most: many || ROOM.count }), room = newRoom({ count: many || ROOM.count, reduced }), audio = new CaptureAudio(), sound = lakeSound(audio);
const pictures = lightPictures(record.day);
view.hang(pictures.map(({ canvas }) => canvas));

// ---- Where everything stands ----
let places = null, box = { width: 0, height: 0, x: 0, y: 0 };
function fit() {
  box = canvas.getBoundingClientRect();
  const head = $("light-head").getBoundingClientRect();
  places = roomPlaces(box.width, box.height, { head: head.bottom - box.y, side: head.right - box.x, frames: pictures.length });
  view.fit(places, box.width, box.height);
}
new ResizeObserver(fit).observe(canvas);
new ResizeObserver(fit).observe($("light-head"));
fit();

// ---- The hand ----
let sunFinger = null, taught = false, sayLeft = 0;
const stirring = new Map();
const there = e => ({ x: (e.clientX - box.x - places.round.x) / view.unit, y: (places.round.y - (e.clientY - box.y)) / view.unit });
const onSun = p => Math.hypot(p.x - ROOM.r * Math.cos(room.sun.at), p.y - ROOM.r * Math.sin(room.sun.at)) * view.unit < 46 || Math.abs(Math.hypot(p.x, p.y) - ROOM.r) * view.unit < 24;
canvas.addEventListener("pointerdown", e => {
  if (e.button > 0) return;
  audio.unlock();
  const p = there(e);
  if (sunFinger === null && onSun(p)) {
    sunFinger = e.pointerId;
    taught = true;
    hold(room, Math.atan2(p.y, p.x));
  } else if (Math.hypot(p.x, p.y) < ROOM.r) {
    stirring.set(e.pointerId, { ...p, since: 0 });
    sound.stroke(touch(room, p.x, p.y).power * .7);
  } else {
    const x = e.clientX - box.x, y = e.clientY - box.y, i = places.frames.findIndex(f => x > f.x - 6 && x < f.x + f.w + 6 && y > f.y - 6 && y < f.y + f.h + 6);
    if (i >= 0) say(pictures[i].says);
    return;
  }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener("pointermove", e => {
  const p = there(e);
  if (e.pointerId === sunFinger) {
    if (Math.hypot(p.x, p.y) > ROOM.r * .16) hold(room, Math.atan2(p.y, p.x)); // in the very middle a finger points nowhere
    return;
  }
  const last = stirring.get(e.pointerId);
  if (!last || Math.hypot(p.x, p.y) > ROOM.r) return;
  const far = Math.hypot(p.x - last.x, p.y - last.y);
  if (far > 1.5 && last.since > .16) { stirring.set(e.pointerId, { ...p, since: 0 }); sound.stroke(touch(room, p.x, p.y, .55).power * .5); } else { last.nowX = p.x; last.nowY = p.y; }
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, e => {
  if (e.pointerId === sunFinger) { sunFinger = null; letGo(room); }
  stirring.delete(e.pointerId);
});
function drop() { if (sunFinger !== null) letGo(room); sunFinger = null; stirring.clear(); }
addEventListener("blur", drop);
document.addEventListener("visibilitychange", () => { last = 0; if (document.hidden) drop(); });
canvas.addEventListener("contextmenu", e => e.preventDefault());
canvas.addEventListener("keydown", e => {
  const by = { ArrowRight: .26, ArrowUp: .26, ArrowLeft: -.26, ArrowDown: -.26 }[e.key];
  if (!by) return;
  e.preventDefault();
  taught = true;
  hold(room, room.sun.goal + by);
  clearTimeout(keyed);
  keyed = setTimeout(() => letGo(room), 260);
});
let keyed;
function say(text) { $("light-say").textContent = text; $("light-say").hidden = false; sayLeft = 5.5; }

// ---- One frame ----
let last = 0, shown = "", held = 0, lag = 1 / 60, frames = 0, open = false, opened = 0;
function words(dt) {
  const now = timeAt(room.sun.at);
  if (now !== shown) {
    for (const li of $("light-times").children) if (li.dataset.time === now) li.setAttribute("aria-current", "time"); else li.removeAttribute("aria-current");
    canvas.setAttribute("aria-valuetext", $("light-times").querySelector("[aria-current]").textContent);
    if (shown && room.whirl < .1) { const f = [523.25, 659.25, 493.88, 392][TIMES.indexOf(now)]; audio.tone(f, f, 1.6, .07); audio.tone(f * 1.5, f * 1.5, 1.8, .035, .09); }
    shown = now;
  }
  const hour = Math.round(((room.sun.at / (2 * Math.PI) % 1 + 1) % 1 * 24 + 6) % 24);
  if (+canvas.getAttribute("aria-valuenow") !== hour) canvas.setAttribute("aria-valuenow", hour);
  if (sayLeft > 0 && (sayLeft -= dt) <= 0) $("light-say").hidden = true;
}
// Till the sun has been taken once, a drawn hand shows where to take it and which way.
function teach() {
  const show = open && !taught && opened > 1.2;
  if (hand.hidden === show) { hand.hidden = !show; if (show && !hand.firstChild) hand.innerHTML = drawnHand; }
  if (!show) return;
  const t = (opened - 1.2) % 2.8 / 2.8, k = reduced ? 0 : t < .75 ? .5 - .5 * Math.cos(Math.PI * t / .75) : 1, a = room.sun.at + .75 * k, r = places.round.r;
  hand.style.opacity = reduced ? 1 : Math.min(1, t * 8, (1 - t) * 6);
  hand.style.transform = `translate(${places.round.x + r * Math.cos(a) - 18}px,${places.round.y - r * Math.sin(a) - 2}px)`;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
  last = now;
  frames++;
  lag += (dt - lag) * .03;
  if (open) opened += dt;
  // It opens with the sun coming up by itself.
  if (open && !taught && !reduced && opened < 3.4 && sunFinger === null) room.sun.spin = .26 * Math.min(1, (3.4 - opened) * 1.4);
  for (const s of stirring.values()) s.since += dt;
  const [first] = stirring.values();
  stepRoom(room, dt, { finger: first && { x: first.nowX ?? first.x, y: first.nowY ?? first.y } });
  held += ((sunFinger === null ? 0 : 1) - held) * (1 - Math.exp(-10 * dt));
  visitors?.step(dt, room);
  words(dt);
  teach();
  sound.step(Math.max(room.water.level * .8, room.whirl * .5), room.calm.beat * 2, room.rest, dt, false);
  view.lay(room, { held });
  view.draw();
}
let visitors = null;
requestAnimationFrame(frame);
await Promise.race([lightVisitors().then(made => { visitors = made; view.invite(made.list); }).catch(() => {}), new Promise(done => setTimeout(done, 4000))]);
open = true;
$("light-wait").classList.add("gone");
addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

// What the checks read.
window.__light = { room, view, sound, audio, get places() { return places; }, get lag() { return lag; }, get frames() { return frames; }, get open() { return open; }, get held() { return sunFinger !== null; }, get stirring() { return stirring.size; },
  get time() { return shown; }, get gathered() { return gathered(room); }, get info() { return view.info; }, sunSpot: () => ({ x: box.x + places.round.x + places.round.r * Math.cos(room.sun.at), y: box.y + places.round.y - places.round.r * Math.sin(room.sun.at) }) };
