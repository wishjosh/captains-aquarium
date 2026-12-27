const MIN_PRESS_MS = 90;
const TAP_SLOP = 10;
const presses = new WeakMap();
let pointer;

function keyAt(target) {
  return target instanceof Element ? target.closest(".key, .place") : null;
}

function enabled(key) {
  return key && !key.matches(":disabled, [aria-disabled=true]");
}

function begin(key) {
  clearTimeout(presses.get(key)?.timer);
  const press = { until: performance.now() + MIN_PRESS_MS, timer: undefined };
  presses.set(key, press);
  key.classList.add("key-pressed");
  return press;
}

function release(key, keepMinimum = true) {
  const press = presses.get(key);
  if (!press) return;
  const delay = keepMinimum ? press.until - performance.now() : 0;
  const clear = () => {
    key.classList.remove("key-pressed");
    presses.delete(key);
  };
  if (delay > 0) press.timer = setTimeout(clear, delay);
  else clear();
}

// Butter for the one thing to do next, sky for the rest: the bright key moves as the task does.
export function leadKey(key, leads) {
  key.classList.toggle("primary", leads);
  key.classList.toggle("sky", !leads);
}

// A disappearing face gets the remainder of its first 90 ms.
export function afterKeyPress(key, action) {
  const wait = (presses.get(key)?.until ?? 0) - performance.now();
  if (wait > 0) setTimeout(action, wait);
  else action();
}

if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    const key = keyAt(event.target);
    if (!enabled(key)) return;
    pointer = { key, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    begin(key);
  }, true);

  document.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer?.id || pointer.moved) return;
    if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= TAP_SLOP) return;
    pointer.moved = true;
    if (!pointer.key.matches(".hand")) release(pointer.key, false);
  }, true);

  function endPointer(event) {
    if (event.pointerId !== pointer?.id) return;
    const { key, moved } = pointer;
    pointer = undefined;
    const released = event.type === "pointerup";
    release(key, released && !moved);
    if (!released || moved || event.pointerType !== "touch" || !enabled(key)) return;
    const end = document.elementFromPoint(event.clientX, event.clientY);
    if (key.contains(end) && /Android/i.test(navigator.userAgent)) navigator.vibrate?.(10);
  }

  document.addEventListener("pointerup", endPointer, true);
  document.addEventListener("pointercancel", endPointer, true);
  document.addEventListener("lostpointercapture", endPointer, true);
  window.addEventListener("blur", () => {
    if (pointer) release(pointer.key, false);
    pointer = undefined;
  });

  document.addEventListener("keydown", event => {
    if (event.repeat || !["Enter", " "].includes(event.key)) return;
    const key = keyAt(event.target);
    if (enabled(key) && key !== pointer?.key) begin(key);
  }, true);
  document.addEventListener("keyup", event => {
    if (!["Enter", " "].includes(event.key)) return;
    const key = keyAt(event.target);
    if (key) release(key);
  }, true);
  document.addEventListener("focusout", event => {
    const key = keyAt(event.target);
    if (key && key !== pointer?.key && !presses.get(key)?.timer) release(key);
  }, true);
}
