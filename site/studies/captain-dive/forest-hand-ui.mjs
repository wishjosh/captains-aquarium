import { measureLine, readLeaf } from "./forest-hand-rules.mjs?v=kid79";

import { forestPullStep, helpPull, newForestPull, newPullHelp, pullBeatAt, pullVibration, releaseTime } from "./far-pull-rules.mjs?v=kid79";

const svgNS = "http://www.w3.org/2000/svg";
const empty = () => ({ x: 0, y: 0, amount: 0 });
// `ready`: whether the captain has the net in his hands. What the finger does before that counts, and shows once he has it.
export function forestHands(hud, canvas, start, finish, audio, ready = () => true) {
  const work = document.createElement("button"), guide = document.createElementNS(svgNS, "svg"), tip = document.createElement("span");
  const hand = document.createElementNS(svgNS, "path"), road = document.createElementNS(svgNS, "path"), read = document.createElementNS(svgNS, "path");
  const ticks = document.createElementNS(svgNS, "path"), length = document.createElement("output");
  work.className = "forest-grasp";
  work.type = "button";
  work.innerHTML = '<span aria-hidden="true"></span>';
  guide.classList.add("forest-hand-guide");
  guide.setAttribute("aria-hidden", "true");
  road.classList.add("forest-hand-road");
  read.classList.add("forest-hand-read");
  ticks.classList.add("forest-hand-ticks");
  hand.classList.add("forest-hand-icon");
  hand.setAttribute("d", "M-7 17V1l-3 2c-2 1-4-1-2-3l5-6v-9c0-4 6-4 6 0v8l7 2c3 1 4 4 3 7l-3 15z");
  const rope = document.createElementNS(svgNS, "path"), spray = document.createElementNS(svgNS, "path");
  const grit = document.createElementNS(svgNS, "path");
  rope.classList.add("forest-net-rope");
  spray.classList.add("forest-net-spray");
  grit.classList.add("forest-net-grit");
  guide.append(road, read, ticks, rope, spray, grit, hand);
  tip.className = "hand-photo-tip forest-hand-tip";
  length.className = "forest-hand-length";
  length.hidden = true;
  hud.append(guide, work, tip, length);
  let job = null, pointer, last, geometry, state = empty(), tried = false, helped = false;
  let help = newPullHelp(), beat = null, travel = 0, taps = 0, effort = 0, active = false;
  const pulling = () => job?.kind === "c";
  const bound = (n, low, high) => Math.max(low, Math.min(high, n));
  function end() {
    if (pointer == null) return;
    if (pulling()) forestPullStep(state, 0, 0, true);
    const id = pointer;
    pointer = null;
    if (work.hasPointerCapture(id)) work.releasePointerCapture(id);
  }
  function move(e) {
    if (e.pointerId !== pointer || !geometry) return;
    const rect = hud.getBoundingClientRect(), next = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (next.x < 0 || next.y < 0 || next.x >= rect.width || next.y >= rect.height) { end(); return; }
    if (pulling()) {
      const dx = next.x - last.x, dy = next.y - last.y, moved = Math.hypot(dx, dy);
      travel += moved;
      effort += moved / 34;
      if (forestPullStep(state, dx, dy, false)) releaseNet();
    } else {
      state.amount = readLeaf(state.amount, geometry.from, geometry.to, next, helped ? 58 : 32);
      if (state.amount >= 1) { end(); finish(job); }
    }
    last = next;
  }
  function releaseNet() {
    beat = { age: 0, power: state.notches === 2 ? 1 : .58, x: state.x, y: state.y, from: geometry.from, played: false };
  }
  function take(e) {
    if (!job || e.button || !e.isPrimary || pointer != null || !start(job)) return;
    e.preventDefault();
    tried = active = true;
    pointer = e.pointerId;
    travel = 0;
    const rect = hud.getBoundingClientRect();
    last = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    work.setPointerCapture(e.pointerId);
  }
  work.addEventListener("pointerdown", take);
  canvas.addEventListener("pointerdown", e => {
    // Once the net is in hand, subsequent touches can land where the first one did
    // even if the swimmer or the releasing net has shifted the ring on the screen.
    if (active && pulling()) take(e);
  });
  work.addEventListener("pointermove", move);
  work.addEventListener("pointerup", e => {
    if (e.pointerId !== pointer) return;
    move(e);
    if (pulling() && travel < 7) taps++;
    helped ||= state.amount < .25;
    end();
  });
  for (const type of ["pointercancel", "lostpointercapture"]) work.addEventListener(type, e => { if (e.pointerId === pointer) end(); });
  work.addEventListener("contextmenu", e => e.preventDefault());
  window.addEventListener("blur", end);
  function updateNet(dt) {
    if (beat && ready()) {
      beat.age += dt;
      if (!beat.played && beat.age >= releaseTime) {
        beat.played = true;
        audio.noise(.10 + .1 * beat.power, .07 + .08 * beat.power, 1600);
        audio.tone(330 + 180 * beat.power, 550 + 210 * beat.power, .16, .12);
        pullVibration(audio.enabled && audio.ctx?.state === "running", beat.power);
      }
      if (beat.age >= .56) {
        beat = null;
        if (state.amount >= 1) { end(); audio.update(0, false); finish(job); return true; }
      }
    }
    if (helpPull(help, dt, effort, taps, state.armed) && forestPullStep(state, 0, 0, false, true)) {
      releaseNet();
      if (pointer == null) forestPullStep(state, 0, 0, true);
    }
    effort = taps = 0;
    audio.update(state.amount < 1 && ready() ? state.tension * .68 : 0, false);
    return false;
  }
  function drawNet(from, x, y) {
    const bend = (1 - state.tension) * 6;
    const taut = Math.max(state.tension, beat?.age < releaseTime ? 1 : 0);
    rope.setAttribute("d", active ? `M${from.x} ${from.y + 13} Q${(x + from.x) / 2 + bend} ${(y + from.y) / 2 + bend} ${x} ${y}` : "");
    guide.style.setProperty("--net-tension", taut);
    work.style.setProperty("--net-count", state.notches);
    if (!beat?.played) {
      spray.setAttribute("d", "");
      grit.setAttribute("d", "");
      return;
    }
    const u = (beat.age - releaseTime) / .43, spread = (20 + 27 * beat.power) * Math.sqrt(u);
    const bubbles = [], sand = [];
    for (let i = 0; i < 6 + 7 * beat.power; i++) {
      const angle = i * 2.39996, r = (i % 3 + 2) / 4 * spread;
      const dusty = i % 3 === 0;
      const x = beat.from.x + beat.x * .56 + Math.cos(angle) * r;
      const y = beat.from.y + beat.y * .56 + Math.sin(angle) * r + (dusty ? 10 : -8) * u;
      const size = (1 - u) * (dusty ? 1.8 : 2 + i % 3);
      (dusty ? sand : bubbles).push(`M${x} ${y - size}l${size} ${size}l${-size} ${size}l${-size} ${-size}z`);
    }
    spray.style.opacity = grit.style.opacity = 1 - u;
    spray.setAttribute("d", bubbles.join(""));
    grit.setAttribute("d", sand.join(""));
  }
  function ruler(from, to, amount) {
    road.setAttribute("d", `M${from.x} ${from.y}L${to.x} ${to.y}`);
    read.setAttribute("d", amount > 0 ? `M${from.x} ${from.y}V${from.y + (to.y - from.y) * amount}` : "");
    const marks = [];
    for (let i = 1; i <= 11 * amount; i++) {
      const y = from.y + (to.y - from.y) * i / 11;
      marks.push(`M${from.x - 9} ${y}h${i % 5 ? 7 : 15}`);
    }
    ticks.setAttribute("d", marks.join(""));
  }
  length.addEventListener("animationend", () => {
    length.hidden = true;
    if (!job) guide.style.display = "none";
  });
  function draw(next, from, to, top, dt = 0) {
    if (next !== job) {
      end();
      if (pulling()) audio.update(0, false);
      job = next;
      state = pulling() ? newForestPull() : empty();
      help = newPullHelp();
      beat = null;
      tried = helped = active = false;
      effort = taps = 0;
      rope.setAttribute("d", "");
      spray.setAttribute("d", "");
      grit.setAttribute("d", "");
    }
    work.hidden = !job;
    guide.style.display = job || !length.hidden ? "" : "none";
    tip.hidden = !job;
    if (!job || pulling() && updateNet(dt)) return;
    const w = hud.clientWidth, h = hud.clientHeight;
    const inBox = (p, minY) => ({ x: bound(p.x, 28, w - 28), y: bound(p.y, minY, h - 40) });
    if (job.kind === "m") ({ from, to } = pointer != null && geometry ? geometry : measureLine(from, w, h, top));
    else from = inBox(from, Math.min(h * .66, top + 84));
    const x = job.kind === "c" ? from.x + state.x : from.x + (to.x - from.x) * state.amount;
    const y = job.kind === "c" ? from.y + state.y : from.y + (to.y - from.y) * state.amount;
    const at = inBox({ x, y }, Math.min(h * .4, top + 26));
    let label = "감태 밑동에서 끝까지 올려요";
    if (pulling()) {
      if (state.amount >= 1 && ready()) label = "그물이 풀렸어요!";
      else if (state.amount < 1 && !state.armed) label = "놓고 다시 당겨요.";
      else if (help.age >= 5 && pointer == null && state.tension === 0) label = "톡톡 눌러도 돼요.";
      else label = "그물을 잡아당겨요.";
    }
    tip.textContent = label;
    work.setAttribute("aria-label", label);
    work.dataset.kind = job.kind;
    work.style.left = at.x + "px";
    work.style.top = at.y + "px";
    work.style.setProperty("--done", state.amount);
    if (job.kind === "m") ruler(from, to, state.amount);
    else {
      for (const path of [road, read, ticks]) path.setAttribute("d", "");
      drawNet(from, at.x, at.y);
    }
    hand.style.display = tried ? "none" : "";
    hand.style.setProperty("--motion-x", `${job.kind === "c" ? (at.x > w / 2 ? -36 : 36) : to.x - from.x}px`);
    hand.style.setProperty("--motion-y", `${job.kind === "c" ? -28 : to.y - from.y}px`);
    hand.setAttribute("transform", `translate(${bound(at.x + 14, 23, w - 23)} ${bound(at.y + 17, 23, h - 23)})`);
    geometry = { from, to };
  }
  draw(null);
  return {
    draw, end,
    measured(value, label) {
      if (!geometry) return;
      ruler(geometry.from, geometry.to, 1);
      length.value = value + "cm";
      length.setAttribute("aria-label", label);
      length.style.left = geometry.to.x + "px";
      length.style.top = (geometry.to.y - 8) + "px";
      length.hidden = true;
      void length.offsetWidth;
      length.hidden = false;
    },
    get state() {
      if (!beat) return state;
      const { held, recoil } = pullBeatAt(beat.age, beat.power);
      return { ...state, tension: held ? 1 : state.tension,
        x: held ? beat.x : state.x - beat.x * recoil * .8,
        y: held ? beat.y : state.y - beat.y * recoil * .8, recoil };
    },
  };
}
