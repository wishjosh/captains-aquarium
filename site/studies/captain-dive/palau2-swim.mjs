// Swimming over the outer reef: the thumb of Okinawa, the stroke and the glide of the jellyfish lake (palau-swim-rules.mjs), the rings a stroke
// sends out (palau-ripple-rules.mjs), and the view that goes along with him and does nothing else. The scenes of the reef by day and by night share it.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid71";
import { VIEW } from "./yaeyama-view.mjs?v=kid71";
import { KidCaptain } from "./kid-captain.mjs?v=kid71";
import { walkIntent } from "./harbor-rules.mjs?v=kid71";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid71";
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid71";
import { rings } from "./palau-lake-view.mjs?v=kid71";
import { newSwimmer, swimOn, swumTo, stirs, clipAt, OUT as STRETCHED } from "./palau-swim-rules.mjs?v=kid71";
import { newWater, strike, stepWater } from "./palau-ripple-rules.mjs?v=kid71";
import { lakeSound } from "./palau-sound.mjs?v=kid71";
import { createReef } from "./palau2-look.mjs?v=kid71";
import { bottom, ease, keepClear, placeOf } from "./palau2-land.mjs?v=kid71";
import { lantern } from "./yaeyama3-lantern.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

export { T };
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const MOVED = 9; // a finger that has gone less than this, in pixels, was a tap

// A style sheet of the reef, once.
function styled() {
  const href = new URL("palau2.css?v=kid71", import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === href)) return;
  return new Promise(done => { const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href }); link.onload = link.onerror = done; document.head.append(link); });
}

// The reef on a stage of its own. `name` is what the scene is called.
// `bare`: without the reef, for a scene that lays its own ground.
export async function reefStage(host, { name, reduced, audio, onLeave, pitch = VIEW.pitch, bare = false }) {
  await styled();
  const stage = await handStage(host, { name, reduced, audio, onLeave, flat: true, pitch });
  const box = stage.over.parentElement;
  box.classList.add("reef-play");
  const reef = bare ? null : createReef();
  if (reef) stage.scene.add(reef.root);
  stage.scene.background = new T.Color(paint.palauReef.abyss);
  const centre = { x: 0, z: 0, set: false };
  return Object.assign(stage, {
    reef, centre, box,
    // The view goes to a place on the water and shows as much of the sea as in every other stage.
    gaze(x, z, dt, snap = false) {
      const { width, height } = stage.size, room = stage.room, unit = height / clamp(VIEW.width * height / width, 9.9, 21.6);
      const k = snap || !centre.set ? 1 : 1 - Math.exp(-VIEW.ease * dt);
      centre.x += (x - centre.x) * k;
      centre.z += (z - centre.z) * k;
      centre.set = true;
      stage.look(centre.x, 0, centre.z, (room.right - room.left) / unit, (room.bottom - room.top) / unit, true);
    },
    // A picture of the scene through another lens, drawn into `canvas`. The screen keeps what it showed.
    still(canvas, lens) {
      const { renderer, scene, camera } = stage, wide = renderer.domElement.width, tall = renderer.domElement.height, k = Math.min(wide / canvas.width, tall / canvas.height, 2);
      const w = Math.floor(canvas.width * k), h = Math.floor(canvas.height * k), ratio = renderer.getPixelRatio();
      renderer.setViewport(0, 0, w / ratio, h / ratio);
      renderer.setScissor(0, 0, w / ratio, h / ratio);
      renderer.setScissorTest(true);
      renderer.render(scene, lens);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, wide / ratio, tall / ratio);
      canvas.getContext("2d").drawImage(renderer.domElement, 0, tall - h, w, h, 0, 0, canvas.width, canvas.height);
      renderer.render(scene, camera);
      return canvas;
    },
    // The thing under a finger: of `list` ({ x, y, z, heading, size }) the one whose back, from nose to tail, passes nearest to it.
    pick(x, y, list, reach) {
      let best = null, least = reach;
      for (const w of list) {
        const sin = Math.sin(w.heading) * w.size * .42, cos = Math.cos(w.heading) * w.size * .42, a = stage.project(w.x - sin, w.y, w.z - cos), b = stage.project(w.x + sin, w.y, w.z + cos);
        const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), far = Math.hypot(a.x + dx * t - x, a.y + dy * t - y) + (w.last ?? 0);
        if (far < least) { least = far; best = w; }
      }
      return best;
    },
    // A sheet over the sea. The touch that brought it up does not reach what lies on it.
    sheet(name, kind = "") {
      const veil = stage.el("div", "reef-sheet", box), page = stage.el("section", "reef-page " + kind, veil);
      page.setAttribute("role", "dialog");
      page.setAttribute("aria-label", name);
      page.inert = true;
      setTimeout(() => { page.inert = false; }, 320);
      return { page, remove() { veil.remove(); } };
    },
    // A ring where the finger came down.
    pulse(x, y, kind) {
      const ring = stage.el("i", "reef-ring " + kind);
      ring.style.left = x + "px";
      ring.style.top = y + "px";
      setTimeout(() => ring.remove(), 700);
    },
  });
}

export async function swimmer(stage, { start, onStroke, onTap, lit = false }) {
  const { reef, scene, audio, box } = stage;
  const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid71", import.meta.url).href);
  const rig = new KidCaptain(asset, scene), sound = lakeSound(audio);
  reef.wet(rig.root, { keep: .6 });
  const him = newSwimmer(start.x, start.z, start.heading), water = newWater(), layRings = rings(scene, reef.shared);
  const shade = new T.Mesh(new T.CircleGeometry(.62, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.palauReef.cast, transparent: true, opacity: .4, depthWrite: false }));
  shade.renderOrder = 2;
  scene.add(shade);

  const lamp = lit ? carry(rig, stage) : null;

  // ---- The thumb ----
  const pad = stage.el("div", "reef-stick");
  pad.append(document.createElement("i"));
  pad.hidden = true;
  let pull = null, still = false;
  const others = new Map();
  function show() {
    const { width, height } = stage.size;
    pad.style.left = clamp(pull.x, 74, width - 74) + "px";
    pad.style.top = clamp(pull.y, 74, height - 74) + "px";
    const { x, z } = stickAxes(pull.dx, pull.dy);
    pad.firstElementChild.style.transform = `translate(${x * STICK_RANGE}px,${z * STICK_RANGE}px)`;
    pad.hidden = false;
  }
  function letGo() { pull = null; pad.hidden = true; }
  const touch = {
    take(h) { if (!still) pull = { x: h.x, y: h.y, dx: 0, dy: 0 }; },
    move(h) {
      if (!pull) return;
      pull.dx = h.x - pull.x;
      pull.dy = h.y - pull.y;
      if (!pad.hidden || h.travel > MOVED) show();
    },
    drop(h) { const tap = h.travel < MOVED && !still; letGo(); if (tap) onTap?.(h.x, h.y); },
  };
  // A second finger can touch a fish while the first one swims.
  const life = new AbortController(), place = e => { const b = box.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  box.addEventListener("pointerdown", e => { if (!e.isPrimary && !e.target.closest?.(".key")) others.set(e.pointerId, place(e)); }, { signal: life.signal });
  box.addEventListener("pointerup", e => {
    const from = others.get(e.pointerId), to = place(e);
    if (others.delete(e.pointerId) && !still && Math.hypot(to.x - from.x, to.y - from.y) < MOVED) onTap?.(to.x, to.y);
  }, { signal: life.signal });
  box.addEventListener("pointercancel", e => others.delete(e.pointerId), { signal: life.signal });
  const keys = new Set(), arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  document.addEventListener("keydown", e => { if (arrows[e.code] && !still) { e.preventDefault(); keys.add(e.code); } }, { signal: life.signal });
  document.addEventListener("keyup", e => keys.delete(e.code), { signal: life.signal });
  for (const type of ["blur", "pagehide"]) addEventListener(type, () => { keys.clear(); letGo(); }, { signal: life.signal });
  function wish() {
    if (still) return [0, 0];
    if (pull) return pad.hidden ? [0, 0] : [pull.dx, pull.dy];
    let x = 0, z = 0;
    for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
    const reach = Math.hypot(x, z) || 1;
    return [x / reach * STICK_RANGE, z / reach * STICK_RANGE];
  }

  // ---- One frame ----
  const pose = { period: 40 / 30, time: STRETCHED, glide: 0 }, actor = {}, at = { x: him.x, z: him.z, heading: him.heading, out: 0 };
  let murmur = 0;
  return {
    him, water, rig, at, touch, sound, shade,
    get held() { return !!pull && !pad.hidden; },
    // While someone else has the word he lies still.
    set still(value) { still = value; if (value) { keys.clear(); letGo(); } },
    get still() { return still; },
    step(dt) {
      const strokes = swimOn(him, walkIntent(...wish(), !!him.stroke), dt, water.level, keepClear);
      for (let i = 0; i < strokes; i++) { const ring = strike(water, him.x, him.z, him.push); sound.stroke(ring.power); onStroke?.(ring); }
      stepWater(water, dt, stirs(him));
    },
    // `warm`: how brightly his lamp burns.
    draw(dt, time, warm = 0) {
      Object.assign(at, swumTo(him));
      lamp?.release();
      const s = him.stroke, { out } = placeOf(at.x, at.z);
      at.out = out;
      pose.time = s ? clipAt(s.time) : STRETCHED + .035 * (1 - Math.cos(time * 1.3));
      Object.assign(actor, him, at, { y: -.02 + .02 * Math.sin(time * 1.7) + .035 * water.level * Math.sin(time * 6.3), air: 1, pose: 1, deck: false, stroke: pose });
      rig.draw(actor, time, dt, 1, 0);
      rig.root.updateMatrixWorld(true);
      lamp?.draw(time, dt, warm, at);
      // His shade lies on the flat far below him, and is lost where the flat ends.
      shade.position.set(at.x + .15, bottom(at.x, at.z) + .1, at.z - .05);
      shade.material.opacity = .4 * ease(.2, -.9, out) * (1 - reef.shared.dark.value);
      shade.visible = shade.material.opacity > .01;
      layRings(water);
      reef.draw(time, at, water.level);
      murmur += dt;
      sound.step(water.level, murmur * .5, 0, dt, false);
    },
    close() { life.abort(); sound.stop(); },
  };
}

// The lamp of the Okinawan nights, held out before him over the water from the first, unlit while it is day. The pool of light goes along with him
// more softly than his hand does.
const LAMP = { reach: 5.6, high: 1.25, ahead: .7 }, LIT = new T.Color(1, 1, 1), UNLIT = new T.Color(.5, .56, .6);
function carry(rig, { scene, reef }) {
  const lamp = lantern(), glass = lamp.getObjectByName("lantern-glass").material, air = lamp.getObjectByName("lantern-air"), target = new T.Vector3(), bend = new T.Vector3(), shoulder = new T.Vector3(), arm = [rig.bones.upperarm_r, rig.bones.lowerarm_r], rest = arm.map(b => b.quaternion.clone()), pool = { x: 0, z: 0, set: false };
  let posed = false;
  scene.add(lamp);
  return {
    release() { if (posed) arm.forEach((b, i) => b.quaternion.copy(rest[i])); posed = false; },
    draw(time, dt, warm, at) {
      const q = rig.root.quaternion, roll = Math.sin(time * 1.9);
      arm[0].getWorldPosition(shoulder);
      target.set(-.42, .42 + .03 * roll, .5).applyQuaternion(q).add(shoulder);
      bend.set(-.7, .5, -.3).applyQuaternion(q);
      arm.forEach((b, i) => rest[i].copy(b.quaternion));
      const count = rig.body.count;
      rig.body.reach("r", target, bend, 1);
      rig.body.count = count;
      posed = true;
      rig.equipment.palms[1].getWorldPosition(lamp.position);
      lamp.position.y += .62;
      lamp.rotation.set(.05 * roll, .25, .05 * roll, "YXZ");
      // The cap stays folded up: only the glass begins to shine.
      lamp.userData.update(dt, 1);
      glass.color.copy(UNLIT).lerp(LIT, warm);
      air.material.uniforms.strength.value = warm;
      air.visible = warm > .01;
      const x = at.x + Math.sin(at.heading) * LAMP.ahead, z = at.z - Math.cos(at.heading) * LAMP.ahead, k = pool.set ? 1 - Math.exp(-5 * dt) : 1;
      pool.x += (x - pool.x) * k;
      pool.z += (z - pool.z) * k;
      pool.set = true;
      reef.lamp(pool.x, LAMP.high, pool.z, LAMP.reach, warm);
    },
  };
}
