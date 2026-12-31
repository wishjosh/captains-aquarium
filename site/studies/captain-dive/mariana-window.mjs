// The dark window of the aquarium: a screen that plays what the submersible filmed in the trench. Pressed, the lamp comes on in the film and the bodies
// are there; let go, their lights come back. It shows whom he has met, and writes nothing. The bag he brought up stands beside it.
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid71";
import { FILMS, windowView } from "./mariana-window-view.mjs?v=kid71";
import { finished, marianaStore } from "./mariana-record.mjs?v=kid71";
import { KINDS } from "./mariana-rules.mjs?v=kid71";
import { depthNames, film as words, sheets } from "./mariana-words.mjs?v=kid71";
import { finger as drawnHand } from "./gesture-finger.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

const $ = id => document.getElementById(id);
const canvas = $("film"), hand = $("film-hand"), says = $("window-say"), bar = $("film-bar"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const record = marianaStore().read(), LONG = 32; // seconds a film goes on before the next begins
if (!finished(record)) { location.replace("tank.html"); await new Promise(() => {}); }
const met = FILMS.map(film => ({ ...film, cast: film.cast.filter(one => record.cards[one.id]?.body) })).filter(film => film.cast.length);
// A record may say that he was down there and name nobody: then the water plays by itself.
const films = met.length ? met : [{ ...FILMS[0], cast: [] }], audio = new CaptureAudio();

// ---- The films, along the foot of the screen ----
let now = 0, at = 0, lamp = 0, held = false, taught = !met.length, change = 1;
const keys = films.map((film, i) => {
  const item = document.createElement("button"), run = document.createElement("i");
  item.type = "button";
  item.className = "key quiet-key compact film-key";
  item.append(run, depthNames[film.id]);
  item.onclick = () => { if (i !== now) turn(i); else at = 0; };
  bar.append(item);
  return { item, run };
});
function turn(i) {
  now = i;
  at = change = 0;
  keys.forEach(({ item, run }, k) => { if (k === i) item.setAttribute("aria-current", "true"); else { item.removeAttribute("aria-current"); run.style.transform = "scaleX(0)"; } });
  tell();
}
function tell() {
  const film = films[now], lit = lamp > .5;
  const text = !film.cast.length ? sheets.unmet : lit ? film.cast.map(one => KINDS[one.id].name).join(", ") : !taught ? words.ask : film.far ? words.dark : words.nobody;
  if (says.textContent !== text) says.textContent = text;
}

// ---- The hand ----
function press(on) {
  if (held === on) return;
  held = on;
  if (on) { audio.unlock(); audio.tone(330, 392, .5, .05); } else if (taught) audio.tone(392, 294, .7, .04);
}
let finger = null;
canvas.addEventListener("pointerdown", event => {
  if (event.button > 0 || finger !== null) return;
  finger = event.pointerId;
  try { canvas.setPointerCapture(finger); } catch { /* The finger is gone already. */ }
  press(true);
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, event => { if (event.pointerId === finger) { finger = null; press(false); } });
canvas.addEventListener("contextmenu", event => event.preventDefault());
canvas.addEventListener("keydown", event => { if ([" ", "Enter"].includes(event.key)) { event.preventDefault(); press(true); } });
canvas.addEventListener("keyup", () => press(false));
addEventListener("blur", () => press(false));

// ---- One frame ----
const view = await windowView(canvas, { reduced, onWaiting: waiting => { $("film-wait").textContent = waiting ? words.net : words.wait; } });
$("bag-glass").append(view.bag(paint.mariana.cardLit));
new ResizeObserver(() => view.resize()).observe(canvas);
let last = 0, clock = 7, frames = 0, opened = 0;
// Till it has been pressed once, a drawn hand comes down on the screen and rests there.
function teach(dt) {
  opened += dt;
  const show = !taught && opened > 1.4;
  if (hand.hidden === show) { hand.hidden = !show; if (show && !hand.firstChild) hand.innerHTML = drawnHand; }
  if (!show) return;
  const t = (opened - 1.4) % 3 / 3, down = reduced ? 1 : t < .2 ? t / .2 : t < .75 ? 1 : 1 - (t - .75) / .25;
  hand.style.transform = `translateY(${(1 - down) * -16}px) scale(${1.12 - .12 * down})`;
  hand.classList.toggle("down", down > .95);
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (ms - last) / 1000 : 0);
  last = ms;
  clock += dt * (reduced ? .5 : 1);
  frames++;
  lamp = Math.max(0, Math.min(1, lamp + (held ? dt / .7 : -dt / .9)));
  if (lamp > .9) taught = true;
  // The film runs on by itself, but never away from a finger.
  if (!held && lamp === 0 && taught) at += dt;
  if (at > LONG && films.length > 1) turn((now + 1) % films.length);
  keys[now].run.style.transform = `scaleX(${Math.min(1, at / LONG)})`;
  change = Math.min(1, change + dt / .8);
  canvas.style.opacity = .12 + .88 * change;
  view.draw(films[now], clock, dt, lamp);
  tell();
  teach(dt);
}
turn(0);
$("film-wait").hidden = true;
requestAnimationFrame(frame);
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });

// What the checks read.
window.__window = { view, films, turn, get now() { return films[now].id; }, get lamp() { return lamp; }, get frames() { return frames; }, get held() { return held; }, get info() { return view.renderer.info.render; } };
