// The digital tank of the aquarium: the film of the whale sharks he met at Ningaloo. A finger on it holds the film, and its pattern shines; drawn
// sideways, the film runs back or on. It only reads the record.
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid67";
import { finger as drawnHand } from "./gesture-finger.mjs?v=kid67";
import { LONG, filmView } from "./ningaloo-film-view.mjs?v=kid67";
import { PHOTO, VISITOR } from "./ningaloo-cast.mjs?v=kid67";
import { finished, ningalooStore } from "./ningaloo-rules.mjs?v=kid67";
import { film as words } from "./ningaloo-words.mjs?v=kid67";

const $ = id => document.getElementById(id), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = $("film"), hand = $("film-hand"), hall = $("film-hall"), says = $("film-say"), run = $("film-run");
if (!finished(ningalooStore().read())) { location.replace("tank.html"); await new Promise(() => {}); }
const audio = new CaptureAudio(), films = [VISITOR, PHOTO];
let now = 0, at = .24, finger = null, moved = 0, shine = 0, taught = false, opened = 0, change = 1;

const keys = films.map((pattern, i) => {
  const key = document.createElement("button");
  key.type = "button";
  key.className = "key quiet-key film-key";
  key.textContent = words.names[pattern];
  key.onclick = () => turn(i, 0);
  $("film-bar").append(key);
  return key;
});
function turn(i, from = 0) {
  now = i;
  at = from;
  change = 0;
  keys.forEach((key, k) => k === i ? key.setAttribute("aria-current", "true") : key.removeAttribute("aria-current"));
  tell();
}
function tell() {
  const text = finger !== null ? words.held[films[now]] : taught ? words.goes : words.ask;
  if (says.textContent !== text) says.textContent = text;
}
function hold(id) {
  finger = id;
  hall.classList.toggle("held", id !== null);
  if (id !== null) { audio.unlock(); audio.tone(392, 440, .3, .04); moved = 0; } else taught = true;
  tell();
}
const run2 = by => { at = Math.max(0, Math.min(1, at + by)); };
let before = 0;
canvas.addEventListener("pointerdown", event => {
  if (event.button > 0 || finger !== null) return;
  before = event.clientX;
  try { canvas.setPointerCapture(event.pointerId); } catch { /* The finger is gone already. */ }
  hold(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (event.pointerId !== finger) return;
  const by = event.clientX - before;
  before = event.clientX;
  moved += Math.abs(by);
  // It goes to the left, and so does the film under the finger.
  run2(-by * view.perPixel);
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, event => { if (event.pointerId === finger) hold(null); });
canvas.addEventListener("contextmenu", event => event.preventDefault());
canvas.addEventListener("keydown", event => { const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (way) { event.preventDefault(); run2(way * .02); taught = true; tell(); } });
addEventListener("blur", () => { if (finger !== null) hold(null); });

const view = await filmView(canvas, films, { onWaiting: waiting => { $("film-wait").textContent = waiting ? words.net : words.wait; } });
new ResizeObserver(() => view.resize()).observe(canvas);
let last = 0, clock = 0, frames = 0;
// Till the film has been held once, a drawn hand comes down on it and goes sideways.
function teach(dt) {
  opened += dt;
  const show = !taught && finger === null && opened > 2;
  if (hand.hidden === show) { hand.hidden = !show; if (show && !hand.firstChild) hand.innerHTML = drawnHand; }
  if (!show) return;
  const t = (opened - 2) % 3.4 / 3.4, go = reduced ? 0 : Math.max(0, Math.min(1, (t - .25) / .5)), k = go * go * (3 - 2 * go);
  hand.style.opacity = Math.min(1, t * 8) * Math.min(1, (1 - t) * 6);
  hand.style.transform = `translateX(${70 * k}px)`;
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (ms - last) / 1000 : 0);
  last = ms;
  if (document.hidden) return;
  frames++;
  clock += dt;
  shine += ((finger !== null ? 1 : 0) - shine) * (1 - Math.exp(-6 * dt));
  if (finger === null) at += dt / LONG * (reduced ? .5 : 1);
  if (at >= 1 && finger === null) turn((now + 1) % films.length);
  change = Math.min(1, change + dt / .7);
  canvas.style.opacity = .15 + .85 * change;
  run.style.transform = `translateX(${Math.min(1, at) * 100}%)`;
  if (frames % 30 === 0) canvas.setAttribute("aria-valuenow", Math.round(at * 100));
  view.draw(films[now], Math.min(1, at), clock, shine, dt);
  teach(dt);
}
turn(0, .24);
$("film-wait").hidden = true;
requestAnimationFrame(frame);
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });

// What the checks read.
window.__film = { get at() { return at; }, set at(value) { at = value; }, get now() { return films[now]; }, get held() { return finger !== null; }, get frames() { return frames; }, get info() { return view.renderer.info.render; } };
