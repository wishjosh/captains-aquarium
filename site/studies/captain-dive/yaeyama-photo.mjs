// The camera of the sea of Yaeyama: the button and the gesture of the other chapters, the picture taken, and its print.
// What is photographed is said each frame by a subject:
//   { name, on, ready, at: { x, y, z }, over, shot() -> { eye, look, fov }, hide: [nodes], taken() }
//   `on`: a picture could be taken here at all. `ready`: now is the time. `taken` follows once the print has been seen.
//   `over`: it may lie under a note or a button, and the frame goes over that (see focusFrame in hand-photo-rules.mjs).
import { T } from "./yaeyama-view.mjs?v=kid77";
import { handPhoto } from "./hand-photo.mjs?v=kid77";
import { camera as cameraFace } from "./far-turtle-view.mjs?v=kid77";
import { words } from "./yaeyama-words.mjs?v=kid77";

export function seaCamera({ hud, view, audio, start, hidden }) {
  const key = document.createElement("button"), print = document.createElement("figure"), flash = document.createElement("div");
  key.id = "photo-button";
  key.type = "button";
  key.className = "key art-key hand";
  key.innerHTML = cameraFace;
  key.setAttribute("aria-label", words.shoot);
  key.hidden = print.hidden = true;
  print.id = "photo-print";
  print.setAttribute("role", "status");
  flash.id = "photo-flash";
  flash.setAttribute("aria-hidden", "true");
  hud.append(key, print, flash);
  const photo = handPhoto(hud, key, { start() { start(); return true; } }), lens = new T.PerspectiveCamera(32, 5 / 3, .1, 90), aim = new T.Vector3();
  let left = 0, then = null;
  function take({ name, shot, hide = [], taken }) {
    const picture = document.createElement("canvas"), says = document.createElement("figcaption"), { eye, look, fov } = shot();
    picture.width = 480;
    picture.height = 288;
    lens.fov = fov;
    lens.position.set(...eye);
    lens.lookAt(...look);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    const away = [...hidden(), ...hide].filter(o => o.visible);
    for (const o of away) o.visible = false;
    view.still(picture, lens);
    for (const o of away) o.visible = true;
    picture.style.cssText = "display:block;width:100%;height:auto;border-radius:3px";
    says.textContent = name;
    print.replaceChildren(picture, says);
    print.hidden = false;
    left = 2.2;
    then = taken;
    flash.classList.remove("on");
    void flash.offsetWidth;
    flash.classList.add("on");
    audio.cue("secured");
  }
  return {
    get held() { return photo.held; },
    get shown() { return !key.hidden; },
    get pose() { return photo.pose; },
    // One frame. True when a picture was taken just now: until its `taken` the page waits.
    step(dt, subject) {
      if (left > 0 && (left -= dt) <= 0) { print.hidden = true; const run = then; then = null; run(); }
      const on = !!subject?.on, ready = on && subject.ready;
      key.hidden = !(ready || photo.held && on);
      if (subject) aim.set(subject.at.x, subject.at.y, subject.at.z);
      if (!photo.step(dt, subject && view.project(aim), { enabled: ready || photo.held && on, valid: !!ready, width: 132, height: 78, over: !!subject?.over })) return false;
      take(subject);
      return true;
    },
    // For a scene that is over while the page goes on.
    dispose() { photo.dispose(); key.remove(); print.remove(); flash.remove(); },
  };
}
