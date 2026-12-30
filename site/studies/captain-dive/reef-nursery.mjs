import { GROW_SECONDS } from "./reef-restore-state.mjs?v=kid63";
import { GROWTH_PER_STAGE, nurseryStage, stirGrowth } from "./reef-nursery-rules.mjs?v=kid63";
import { nurseryView } from "./reef-nursery-view.mjs?v=kid63";
import { kelpFeedback } from "./reef-restore-feedback.mjs?v=kid63";

const actions = ["수조의 물을 살살 저어요.", "물을 좌우로 넓게 저어요.", "물결이 이어지게 저어요."];
const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const marker = `<svg viewBox="0 0 36 38" aria-hidden="true">
  <path d="M18 34C18 23 28 18 26 7 20 8 13 14 14 21 11 16 7 14 4 14 4 24 11 28 18 28M12 34h12" />
</svg>`;
const hand = `<svg viewBox="0 0 48 60" aria-hidden="true">
  <path d="M15 58V29l-6 5c-3 2-6-1-4-4l9-13V7c0-7 10-7 10 0v15l11 3c4 1 6 4 5 8l-3 17c-1 4-3 8-8 8z" />
</svg>`;

export function showNursery(dialog, state, save, finish, enableTap, audio) {
  dialog.className = "restore-scene restore-nursery";
  dialog.innerHTML = `<div class="nursery-heading"><h2 id="nursery-title">감태 키우기</h2>
    <div class="nursery-steps" role="progressbar" aria-label="감태 성장" aria-valuemin="0" aria-valuemax="${GROW_SECONDS}">${marker.repeat(3)}</div>
    </div><div class="restore-aquarium" role="group" aria-label="감태 수조" aria-describedby="restore-instruction" tabindex="0">
      <canvas width="620" height="740" aria-hidden="true"></canvas>
      <span class="nursery-guide" aria-hidden="true">${hand}</span>
    </div>
    <div class="nursery-prompt"><p id="restore-instruction" role="status"></p>
      <button class="key primary" type="button" hidden>바다에 심으러 가요</button></div>`;
  dialog.setAttribute("aria-labelledby", "nursery-title");
  dialog.removeAttribute("aria-label");
  dialog.setAttribute("closedby", "none");

  const tank = dialog.querySelector(".restore-aquarium"), view = nurseryView(tank.querySelector("canvas"));
  const guide = dialog.querySelector(".nursery-guide"), line = dialog.querySelector("p");
  const steps = dialog.querySelector(".nursery-steps"), button = dialog.querySelector("button");
  const lifetime = new AbortController();
  const listen = (target, event, handler) => target.addEventListener(event, handler, { signal: lifetime.signal });
  let handOn, lastTap = -Infinity, lastKey = -Infinity, readyAt = Infinity, closing = false;
  let written = state.grow, stage = nurseryStage(state.grow), shown = "", shownGrowth = -1;
  let time = 0, last = performance.now(), lastStir = -Infinity, bloom = -Infinity, flow = "still";

  function checkpoint() {
    if (state.grow === written) return;
    written = state.grow;
    save();
  }
  function release() {
    const id = handOn?.id;
    handOn = undefined;
    if (id !== undefined && tank.hasPointerCapture(id)) tank.releasePointerCapture(id);
    checkpoint();
  }
  function done() {
    if (closing || performance.now() < readyAt) return;
    closing = true;
    finish();
  }
  function display() {
    const text = stage === 3 ? "여러 달 뒤, 감태가 다 자랐어요." : flow === "strong" ? "조금 더 살살 저어요." : actions[stage];
    if (text !== shown) line.textContent = shown = text;
    const n = Math.floor(state.grow);
    if (n !== shownGrowth) {
      shownGrowth = n;
      steps.setAttribute("aria-valuenow", n);
      steps.setAttribute("aria-valuetext", stage === 3 ? "다 자랐어요" : `세 마디 중 ${stage}마디가 자랐어요`);
    }
  }
  function showStage() {
    steps.dataset.stage = stage;
    guide.dataset.stage = stage;
    if (stage !== 3) return;
    readyAt = performance.now() + 250;
    button.hidden = false;
    tank.tabIndex = -1;
    release();
    button.focus({ preventScroll: true });
  }
  function stir(sample, x, y) {
    const next = stirGrowth(state.grow, sample);
    if (next.flow === "still") return;
    lastStir = time;
    flow = next.flow;
    state.grow = next.grow;
    view.stir(x, y, sample.dx, sample.dy, time, flow);
    const nextStage = nurseryStage(state.grow);
    if (stage !== nextStage) {
      stage = nextStage;
      bloom = time;
      kelpFeedback(audio, "grow", stage);
      checkpoint();
      showStage();
    } else if (state.grow >= written + .5) checkpoint();
  }
  function point(event, box) {
    return [clamp((event.clientX - box.left) / box.width, 0, 1), clamp((event.clientY - box.top) / box.height, 0, 1)];
  }
  listen(tank, "pointerdown", event => {
    if (handOn || stage === 3 || event.button !== 0 || event.isPrimary === false) return;
    const box = tank.getBoundingClientRect();
    const [x, y] = point(event, box);
    const at = event.timeStamp;
    handOn = { id: event.pointerId, x, y, at, start: at, distance: 0, reach: 0, sign: 0, rhythm: 0, box };
    tank.setPointerCapture(event.pointerId);
    tank.focus({ preventScroll: true });
    audio?.unlock();
    guide.hidden = true;
    view.stir(x, y, 0, 0, time, "still");
  });
  listen(tank, "pointermove", event => {
    const stroke = handOn;
    if (event.pointerId !== stroke?.id) return;
    const { box } = stroke, unit = Math.min(box.width, box.height);
    const [x, y] = point(event, box);
    const dx = (x - stroke.x) * box.width / unit, dy = (y - stroke.y) * box.height / unit;
    const distance = Math.hypot(dx, dy), seconds = (event.timeStamp - stroke.at) / 1000;
    if (seconds <= 0 || distance * unit < .5) return;
    const sign = Math.sign(dx);
    if (sign !== stroke.sign) stroke.reach *= .45;
    stroke.sign = sign;
    stroke.reach += Math.abs(dx);
    stroke.rhythm = seconds > .23 ? 0 : stroke.rhythm + seconds;
    stroke.distance += distance * unit;
    Object.assign(stroke, { x, y, at: event.timeStamp });
    stir({ dx, dy, seconds, rhythm: stroke.rhythm, reach: stroke.reach }, x, y);
  });
  listen(tank, "pointerup", event => {
    const stroke = handOn;
    if (event.pointerId !== stroke?.id) return;
    if (stroke.distance < 6 && event.timeStamp - stroke.start <= 280) {
      const [x, y] = point(event, stroke.box);
      stir({ tap: true, seconds: (event.timeStamp - lastTap) / 1000, dx: 0, dy: 0 }, x, y);
      lastTap = event.timeStamp;
    }
    release();
  });
  for (const event of ["pointercancel", "lostpointercapture"]) {
    listen(tank, event, e => { if (e.pointerId === handOn?.id) release(); });
  }
  listen(tank, "contextmenu", event => event.preventDefault());
  listen(tank, "keydown", event => {
    const arrow = directions[event.key], tap = event.key === " " || event.key === "Enter";
    if (stage === 3 || !(arrow || tap)) return;
    event.preventDefault();
    if (event.repeat || handOn) return;
    audio?.unlock();
    const [x, y] = arrow ?? [0, 0];
    stir({ tap: true, seconds: (event.timeStamp - lastKey) / 1000, dx: x / 10, dy: y / 10 }, .5 + x / 5, .55 + y / 5);
    lastKey = event.timeStamp;
    guide.hidden = true;
  });
  listen(window, "blur", release);
  listen(window, "pagehide", release);
  listen(window, "resize", release);
  listen(document, "visibilitychange", () => { if (document.hidden) release(); });

  dialog.onkeydown = event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    release();
    if (!event.repeat) done();
  };
  dialog.oncancel = event => { event.preventDefault(); release(); };
  button.onkeydown = event => { if (event.repeat) event.preventDefault(); };
  button.onclick = done;
  enableTap(button);

  function frame(now) {
    if (!dialog.open || !tank.isConnected) {
      release();
      lifetime.abort();
      return;
    }
    const dt = Math.min(.08, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      time += dt;
      if (time - lastStir > .22) flow = "still";
      const size = stage + (stage === 3 ? 0 : (state.grow / GROWTH_PER_STAGE - stage) * .21);
      view.draw({ time, dt, flow, size, stage, bloom });
      display();
    }
    requestAnimationFrame(frame);
  }
  dialog.showModal();
  tank.focus({ preventScroll: true });
  showStage();
  display();
  // The map hangs its own way out here, including on the full journey.
  dialog.dispatchEvent(new Event("nursery-open", { bubbles: true }));
  requestAnimationFrame(frame);
}
