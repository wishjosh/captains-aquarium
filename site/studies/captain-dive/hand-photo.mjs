import { focusFrame, focusTime, photoInstructions, releasePhoto } from "./hand-photo-rules.mjs?v=kid70";

// Seconds to bring the camera up from the belt, and to put it away. The picture itself keeps its own time.
const RAISE = .42, LOWER = .4;

export function handPhoto(hud, button, { start = () => true, accepts = () => true, guide = () => true, over: always = false } = {}) {
  if (!document.getElementById("hand-photo-style")) {
    const css = document.createElement("link");
    css.id = "hand-photo-style";
    css.rel = "stylesheet";
    css.href = new URL("./hand-photo.css?v=kid70", import.meta.url);
    document.head.append(css);
  }
  const frame = document.createElement("div"), tip = document.createElement("span");
  frame.className = "hand-photo-frame";
  frame.setAttribute("aria-hidden", "true");
  frame.innerHTML = '<i></i><i></i><i></i><i></i><em>✦</em>';
  tip.className = "hand-photo-tip";
  tip.textContent = photoInstructions;
  frame.hidden = tip.hidden = true;
  hud.append(frame, tip);
  const life = new AbortController(), options = { signal: life.signal };
  let owner, age = 0, ready = false, released = false, misses = 0, pose = 0, point = null;
  let sample, group, missedWindows = 0;
  function show(active) { tip.hidden = !guide() || !active; }
  function begin(id) {
    if (owner != null || released || !accepts() || button.hidden || !start()) return false;
    owner = id;
    age = 0;
    ready = false;
    frame.dataset.ready = "false";
    tip.textContent = "반짝일 때까지 눌러요";
    if (sample) paint(0);
    return true;
  }
  function finish(inside, attempt) {
    if (owner == null) return;
    const id = owner;
    owner = null;
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    released = attempt && accepts() && releasePhoto(ready, inside);
    if (attempt && inside) misses = released ? 0 : misses + 1;
    if (released) missedWindows = 0;
    ready = false;
    point = null;
    frame.hidden = true;
    tip.textContent = photoInstructions;
  }
  function cancel() { finish(false, false); released = false; sample = null; show(false); }
  function clearSpace(x, width, height) {
    const view = hud.getBoundingClientRect(), left = view.left + x - width / 2, right = left + width;
    let top = 12, bottom = height - 12;
    const controls = hud.querySelectorAll(".guide, .bottom-ui > :not([hidden]), #far-line, #photo-subject, #forest-line, #forest-jobs, #open-map, #guide-note-open, #next-family");
    for (const node of [button, tip, ...controls]) {
      const box = node.getBoundingClientRect();
      if (!box.height || box.right <= left || box.left >= right) continue;
      const gap = node === button ? 3 : 12;
      if (box.top + box.height / 2 < view.top + height / 2) top = Math.max(top, box.bottom - view.top + gap);
      else bottom = Math.min(bottom, box.top - view.top - gap);
    }
    return { top, bottom };
  }
  function paint(dt) {
    const { target, valid, width, height, wide, subjectBottom, over } = sample;
    const hw = hud.clientWidth, hh = hud.clientHeight, need = focusTime(misses);
    age = Math.min(need, age + dt);
    const progress = need === 0 ? 1 : age / need;
    if (!point) point = { x: target.x, y: target.y };
    const mix = Math.min(1, dt * 25);
    point.x += (target.x - point.x) * mix;
    point.y += (target.y - point.y) * mix;
    const center = progress >= 1 ? target : point;
    const size = Math.min(width, wide ? hw - 24 : hw * .49);
    const extent = focusFrame(center, hw, hh, progress, size);
    const bounds = clearSpace(extent.x, extent.w, hh);
    const box = focusFrame(center, hw, hh, progress, size, { ...bounds, subjectHeight: height, over });
    const inFrame = box.fits && (subjectBottom == null || subjectBottom <= box.y + box.h / 2 - 5);
    if (ready && (!valid || !inFrame)) missedWindows++;
    ready = !!valid && inFrame && progress >= 1;
    frame.dataset.ready = String(ready);
    frame.style.width = box.w + "px";
    frame.style.height = box.h + "px";
    frame.style.transform = `translate(${box.x - box.w / 2}px, ${box.y - box.h / 2}px)`;
    tip.textContent = ready ? "지금 손을 떼요!" : "반짝일 때까지 눌러요";
    frame.hidden = false;
  }
  function inView(e) { return e.clientX >= 0 && e.clientY >= 0 && e.clientX < innerWidth && e.clientY < innerHeight; }
  button.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary || !begin(e.pointerId)) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
  }, options);
  button.addEventListener("pointermove", e => { if (e.pointerId === owner && !inView(e)) cancel(); }, options);
  button.addEventListener("pointerup", e => { if (e.pointerId === owner) finish(inView(e), true); }, options);
  for (const type of ["pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, e => { if (e.pointerId === owner) cancel(); }, options);
  }
  button.addEventListener("contextmenu", e => { if (accepts()) e.preventDefault(); }, options);
  button.addEventListener("keydown", e => {
    if (e.code === "Enter" && accepts()) { e.preventDefault(); if (!e.repeat) begin(-1); }
  }, options);
  document.addEventListener("keyup", e => {
    if ((e.code === "Space" || e.code === "Enter") && owner === -1) { e.preventDefault(); finish(true, true); }
  }, options);
  document.addEventListener("pointerdown", e => {
    // A second finger on the water cannot start steering while the first holds the camera.
    if (owner != null && e.pointerType === "touch" && !e.isPrimary) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.target.closest?.("#pause, dialog")) cancel();
  }, { ...options, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, options);
  window.addEventListener("blur", cancel, options);
  window.addEventListener("pagehide", cancel, options);
  window.addEventListener("resize", cancel, options);
  return {
    get held() { return owner != null; },
    get pose() { return pose; },
    get help() { return Math.max(misses, missedWindows); },
    press() { return owner === -1 || begin(-1); },
    step(dt, target, { enabled, valid = enabled, width = 120, height, wide = false, subject, subjectBottom, over = always } = {}) {
      if (subject !== group) {
        cancel();
        group = subject;
        misses = missedWindows = 0;
      }
      if (!enabled || !target) cancel();
      const held = owner != null;
      pose = held ? Math.min(1, pose + dt / RAISE) : Math.max(0, pose - dt / LOWER);
      show(enabled && target && !released);
      if (enabled && target) sample = { target, valid, width, height, wide, subjectBottom, over };
      if (held) paint(dt);
      // The last drawn frame is the cue the hand saw when it lifted. The next
      // animation frame can close the window before the scene consumes the shot.
      const taken = released;
      released = false;
      return taken;
    },
    cancel,
    dispose() { cancel(); life.abort(); frame.remove(); tip.remove(); },
  };
}
