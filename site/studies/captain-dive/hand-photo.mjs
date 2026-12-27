import { focusFrame, focusTime, releasePhoto } from "./hand-photo-rules.mjs?v=kid52";

export function handPhoto(hud, button, { start = () => true, accepts = () => true, guide = () => true } = {}) {
  if (!document.getElementById("hand-photo-style")) {
    const css = document.createElement("link");
    css.id = "hand-photo-style";
    css.rel = "stylesheet";
    css.href = new URL("./hand-photo.css?v=kid52", import.meta.url);
    document.head.append(css);
  }
  const frame = document.createElement("div"), tip = document.createElement("span");
  frame.className = "hand-photo-frame";
  frame.setAttribute("aria-hidden", "true");
  frame.innerHTML = '<i></i><i></i><i></i><i></i><em>✦</em>';
  tip.className = "hand-photo-tip";
  tip.textContent = "누르고 있다가 반짝이면 떼요";
  frame.hidden = tip.hidden = true;
  hud.append(frame, tip);
  const life = new AbortController(), options = { signal: life.signal };
  let owner, age = 0, ready = false, released = false, misses = 0, pose = 0, point = null, engaged = false;
  function show(active) { tip.hidden = !guide() || (!active && !engaged); }
  function begin(id) {
    if (owner != null || released || !accepts() || button.hidden || !start()) return false;
    owner = id;
    age = 0;
    ready = false;
    engaged = true;
    frame.dataset.ready = "false";
    tip.textContent = "반짝일 때까지 눌러요";
    return true;
  }
  function finish(inside, attempt) {
    if (owner == null) return;
    const id = owner;
    owner = null;
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    released = attempt && releasePhoto(ready, inside);
    if (attempt && inside) misses = released ? 0 : misses + 1;
    ready = false;
    point = null;
    frame.hidden = true;
    engaged = false;
    tip.textContent = "누르고 있다가 반짝이면 떼요";
  }
  function cancel() { finish(false, false); released = false; show(false); }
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
  document.addEventListener("pointerdown", e => { if (e.target.closest?.("#pause, dialog")) cancel(); }, { ...options, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, options);
  window.addEventListener("blur", cancel, options);
  window.addEventListener("pagehide", cancel, options);
  window.addEventListener("resize", cancel, options);
  return {
    get held() { return owner != null; },
    get pose() { return pose; },
    press() { return owner === -1 || begin(-1); },
    step(dt, target, { enabled, valid = enabled, width = 120 } = {}) {
      if (!enabled || !target) cancel();
      const held = owner != null;
      pose = held ? Math.min(1, pose + dt * 6) : Math.max(0, pose - dt * 7);
      show(enabled && !released);
      if (held) {
        const hw = hud.clientWidth, hh = hud.clientHeight;
        age = Math.min(focusTime(misses), age + dt);
        const progress = age / focusTime(misses);
        if (!point) point = { x: target.x, y: target.y };
        const mix = Math.min(1, dt * 25);
        point.x += (target.x - point.x) * mix;
        point.y += (target.y - point.y) * mix;
        const box = focusFrame(progress >= 1 ? target : point, hw, hh, progress, Math.min(width, hw * .49));
        ready = !!valid && box.fits && progress >= 1 && Math.abs(target.x - box.x) < box.w * .44 && Math.abs(target.y - box.y) < box.h * .42;
        frame.dataset.ready = String(ready);
        frame.style.width = box.w + "px";
        frame.style.height = box.h + "px";
        frame.style.transform = `translate(${box.x - box.w / 2}px, ${box.y - box.h / 2}px)`;
        tip.textContent = ready ? "지금 손을 떼요!" : "반짝일 때까지 눌러요";
        frame.hidden = false;
      }
      const taken = released && valid;
      released = false;
      return taken;
    },
    cancel,
    dispose() { cancel(); life.abort(); frame.remove(); tip.remove(); },
  };
}
