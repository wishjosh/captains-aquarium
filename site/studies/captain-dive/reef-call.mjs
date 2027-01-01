const QUIET = .45;
const GUARD_MS = 400;

const faces = {
  "할아버지": "talk-grandpa.webp",
  "감태 박사님": "talk-morgan.webp",
  "해녀 삼촌": "talk-haenyeo.webp",
  "포구 삼촌": "talk-harbor.webp",
};

// Advance on the scene clock. No elapsed time carries through a task or a dialog.
export function callQueue() {
  const heard = new Set();
  let waiting = [], quiet = 0;
  return {
    add(call) {
      if (!heard.has(call.id) && !waiting.some(item => item.id === call.id)) waiting.push(call);
    },
    next(dt, safe) {
      waiting = waiting.filter(call => !call.valid || call.valid());
      quiet = waiting.length && safe() ? quiet + dt : 0;
      if (quiet < QUIET) return null;
      quiet = 0;
      const call = waiting.shift();
      heard.add(call.id);
      return call;
    },
    reset() {
      waiting = [];
      heard.clear();
      quiet = 0;
    },
  };
}

export function callPressAllowed(openedAt, pressedAt, now) {
  return pressedAt >= openedAt + GUARD_MS && now >= pressedAt;
}

export function createCall({ back, stop, onClose }) {
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("./reef-call.css?v=kid74", import.meta.url);
  document.head.append(css);

  const dialog = document.createElement("dialog");
  dialog.id = "reef-call";
  dialog.setAttribute("aria-labelledby", "reef-call-speaker");
  dialog.setAttribute("aria-describedby", "reef-call-line");
  dialog.innerHTML = `
    <div class="call-panel">
      <img alt="" width="64" height="64">
      <h2 id="reef-call-speaker"></h2>
      <p id="reef-call-line"></p>
      <button type="button" class="key" autofocus>알겠어요</button>
    </div>`;
  document.body.append(dialog);
  const face = dialog.querySelector("img"), name = dialog.querySelector("h2");
  const line = dialog.querySelector("p"), button = dialog.querySelector("button");
  const queue = callQueue();
  let openedAt = 0, showing = false;
  let press = null;

  const finish = () => {
    if (!showing) return;
    showing = false;
    press = null;
    back.closed();
    onClose?.();
  };
  const close = () => {
    dialog.close();
    finish();
  };
  dialog.addEventListener("close", () => { if (!dialog.open) finish(); });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("keydown", event => event.stopPropagation());
  const forgetPress = () => { press = null; };
  dialog.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return forgetPress();
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), lifted: false };
  });
  dialog.addEventListener("pointerup", event => {
    if (press?.id !== event.pointerId || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12) return forgetPress();
    press.lifted = true;
  });
  dialog.addEventListener("pointercancel", forgetPress);
  window.addEventListener("blur", forgetPress);
  document.addEventListener("visibilitychange", forgetPress);
  dialog.addEventListener("click", event => {
    const now = performance.now();
    const keyboard = event.detail === 0 && event.target === button;
    const tapped = press?.lifted && (event.pointerId === undefined || event.pointerId === press.id);
    if (callPressAllowed(openedAt, keyboard ? now : tapped ? press.at : undefined, now)) close();
    forgetPress();
  });

  return {
    add(text, { speaker = "할아버지", id = text, valid, shown } = {}) {
      if (text) queue.add({ text, speaker, id, valid, shown });
    },
    reset: queue.reset,
    advance(dt, safe) {
      if (dialog.open) return true;
      const call = queue.next(dt, safe);
      if (!call) return false;
      stop?.();
      face.src = faces[call.speaker] + "?v=kid74";
      name.textContent = call.speaker;
      line.textContent = call.text;
      forgetPress();
      dialog.showModal();
      openedAt = performance.now();
      showing = true;
      back.opened(close);
      call.shown?.();
      return true;
    },
    get open() { return dialog.open; },
  };
}
