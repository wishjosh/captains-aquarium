// The thumb on the sea: the same pad, travel and dead centre as in Jeju. One finger holds it, and the arrow keys do the same.
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid77";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

export function seaStick({ canvas, stick, playable }) {
  let touch = null;
  const keys = new Set();
  function drop() {
    if (touch && canvas.hasPointerCapture(touch.id)) canvas.releasePointerCapture(touch.id);
    touch = null;
    stick.hidden = true;
    stick.firstElementChild.style.transform = "";
  }
  function move(e) {
    if (touch?.id !== e.pointerId) return;
    touch.dx = e.clientX - touch.x;
    touch.dy = e.clientY - touch.y;
    const { x, z } = stickAxes(touch.dx, touch.dy);
    stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
  }
  canvas.addEventListener("pointerdown", e => {
    if (touch || e.button !== 0 || !playable()) return;
    e.preventDefault();
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    canvas.setPointerCapture(e.pointerId);
    const inset = 74;
    stick.style.left = clamp(e.clientX, inset, canvas.clientWidth - inset) + "px";
    stick.style.top = clamp(e.clientY, inset, canvas.clientHeight - inset) + "px";
    stick.hidden = false;
    move(e);
  });
  canvas.addEventListener("pointermove", move);
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, e => { if (touch?.id === e.pointerId) drop(); });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("keydown", e => { if (arrows[e.code] && playable()) { e.preventDefault(); keys.add(e.code); } });
  document.addEventListener("keyup", e => keys.delete(e.code));
  function letGo() { keys.clear(); if (touch) drop(); }
  addEventListener("blur", letGo);
  return {
    letGo,
    // How far the thumb is drawn, in pixels across and down the screen.
    pad() {
      if (!playable()) return [0, 0];
      if (touch) return [touch.dx, touch.dy];
      let x = 0, z = 0;
      for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
      const reach = Math.hypot(x, z) || 1;
      return [x / reach * STICK_RANGE, z / reach * STICK_RANGE];
    },
  };
}
