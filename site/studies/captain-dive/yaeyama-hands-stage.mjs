// The small scene each piece of Yaeyama's handwork is played in: the picture over the whole of its host,
// the way out, the one line of words, the finger that shows how, the child's own finger, the sounds,
// and everything given back when it is closed.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid62";
import { finger as drawnFinger } from "./gesture-finger.mjs?v=kid62";
import { pullVibration } from "./far-pull-rules.mjs?v=kid62";
import { SOUNDS } from "./far-hull-work.mjs?v=kid62";
import { smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid62";
import "./button.mjs?v=kid62";

export { T };
// A finger's width on the screen: what one unit of the hand's movement is.
const WIDTH = 40, TAP = 8;
const words = { leave: "돌아가기" };

function sheet() {
  const href = "yaeyama-hands.css?v=kid62", address = new URL(href, import.meta.url).href;
  const here = [...document.styleSheets].some(css => css.href === address);
  if (here) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = address;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}
// Gives back what a drawn thing holds on the graphics card, also when a loader keeps the thing itself.
function free(root) {
  root.traverse(node => {
    node.geometry?.dispose();
    node.skeleton?.dispose?.();
    if (node.isInstancedMesh) node.dispose();
    for (const material of [node.material ?? []].flat()) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}

// `pitch`: how far the view looks down. `flat`: no perspective, for things that are laid side by side.
export async function handStage(host, { name, reduced = false, onLeave, audio: lent, pitch = 0, fov = 26, flat = false } = {}) {
  const el = (tag, name, parent = play) => {
    const node = document.createElement(tag);
    if (name) node.className = name;
    parent?.append(node);
    return node;
  };
  const play = el("section", "hands-play", null), canvas = el("canvas"), over = el("div", "hands-over"), top = el("header", "hands-top");
  const back = el("button", "key quiet-key compact", top), line = el("p", "hands-line", top), pointing = el("div", "hands-finger");
  play.setAttribute("aria-label", name);
  back.type = "button";
  back.textContent = words.leave;
  line.setAttribute("role", "status");
  line.hidden = true;
  pointing.innerHTML = drawnFinger;
  let closed = false, frameId = 0;
  back.addEventListener("click", () => { if (closed) return; close(); onLeave?.(); });
  await sheet();
  host.append(play);
  host.closeStage = close; // for whoever opened it, when the rest of the scene cannot be fetched

  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = flat ? new T.OrthographicCamera(-1, 1, 1, -1, -40, 60) : new T.PerspectiveCamera(fov, 1, .1, 200);
  const way = new T.Vector3(), rise = new T.Vector3();
  const audio = lent ?? new CaptureAudio();

  // ---- What the view shows: a box of the scene, kept inside the part of the screen that is free ----
  const view = { x: 0, y: 0, z: 0, w: 4, h: 4, pitch }, wish = { ...view };
  let width = 1, height = 1, unit = 100, head = 60, foot = 12, low = 0, placed = false;
  // The part of the screen under the words and above whatever a game keeps at the bottom.
  const room = () => ({ left: 8, right: width - 8, top: head, bottom: height - foot });
  function aim() {
    way.set(0, Math.sin(view.pitch), Math.cos(view.pitch));
    rise.set(0, Math.cos(view.pitch), -Math.sin(view.pitch));
    const r = room(), wide = r.right - r.left, tall = Math.max(80, r.bottom - r.top);
    // Pixels for one length of the scene at the place looked at.
    unit = Math.min(wide / view.w, tall / view.h);
    // Room left over goes above the box when a scene has something to show there (`low`, 0 to 1).
    const middle = (r.top + r.bottom) / 2 + low * Math.max(0, tall - view.h * unit) / 2;
    if (flat) {
      Object.assign(camera, { left: -width / 2 / unit, right: width / 2 / unit, top: middle / unit, bottom: (middle - height) / unit });
      camera.position.set(view.x, view.y, view.z).addScaledVector(way, 20);
    } else {
      camera.aspect = width / height;
      const far = height / unit / 2 / Math.tan(camera.fov * Math.PI / 360);
      camera.setViewOffset(width, height, 0, height / 2 - middle, width, height);
      camera.position.set(view.x, view.y, view.z).addScaledVector(way, far);
    }
    camera.rotation.set(-view.pitch, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function measure() {
    const box = play.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    // The room for the words is two lines deep from the start, so that the picture never moves with them.
    const key = back.getBoundingClientRect(), size = parseFloat(getComputedStyle(line).fontSize) || 17;
    head = width >= height ? Math.max(key.bottom - box.top, size * 2.6 + 22) + 6 : key.bottom - box.top + size * (width < 360 ? 2.6 : 1.3) + 32;
    onSize?.(width, height);
    aim();
  }
  let onSize = null;

  // ---- The finger ----
  const hand = { id: null, held: false, x: 0, y: 0, moved: 0, taps: 0, pressed: false, let: false, travel: 0, px: 0, py: 0, tapAt: null };
  let game = {}, last = -9, touched = false;
  const at = event => { const box = play.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  play.addEventListener("pointerdown", event => {
    if (event.target.closest?.(".key") || hand.id !== null || event.button || !event.isPrimary) return;
    event.preventDefault();
    audio.unlock();
    Object.assign(hand, at(event), { id: event.pointerId, held: true, pressed: true, travel: 0 });
    hand.px = hand.x;
    hand.py = hand.y;
    try { play.setPointerCapture(event.pointerId); } catch { /* The finger is already gone. */ }
    last = time;
    touched = true;
    game.take?.(hand);
  });
  play.addEventListener("pointermove", event => {
    if (event.pointerId !== hand.id) return;
    const p = at(event), dx = p.x - hand.x, dy = p.y - hand.y, far = Math.hypot(dx, dy);
    if (!far) return;
    hand.x = p.x;
    hand.y = p.y;
    hand.moved += far / WIDTH;
    hand.travel += far;
    last = time;
    game.move?.(hand, dx, dy);
  });
  const lift = event => {
    if (event.pointerId !== hand.id) return;
    hand.id = null;
    hand.held = false;
    hand.let = true;
    if (event.type === "pointerup" && hand.travel < TAP) { hand.taps++; hand.tapAt = { x: hand.x, y: hand.y }; }
    last = time;
    game.drop?.(hand);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) play.addEventListener(type, lift);
  play.addEventListener("contextmenu", event => event.preventDefault());
  // A page must not scroll under the hand.
  const still = event => { if (event.cancelable && !event.target.closest?.(".key")) event.preventDefault(); };
  play.addEventListener("touchmove", still, { passive: false });

  // ---- Places on the screen and in the scene ----
  const ray = new T.Raycaster(), plane = new T.Plane(), point = new T.Vector3(), ndc = new T.Vector2();
  // Where a place of the screen meets a flat of the scene: `axis` "y" is a floor at that height, "z" a wall at that depth.
  function onto(x, y, axis = "z", value = 0) {
    ray.setFromCamera(ndc.set(x / width * 2 - 1, 1 - y / height * 2), camera);
    plane.normal.set(0, 0, 0)[axis] = 1;
    plane.constant = -value;
    return ray.ray.intersectPlane(plane, point) ? { x: point.x, y: point.y, z: point.z } : null;
  }
  // The place that shows where `p` shows, but on another flat: for a thing that comes nearer as it is lifted.
  function along(p, axis, value) {
    const s = project(p.x, p.y, p.z);
    return onto(s.x, s.y, axis, value);
  }
  const project = (x, y, z) => { point.set(x, y, z).project(camera); return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height }; };

  // ---- The finger that shows how: twice, then again whenever the hand has been idle for a while ----
  const shows = { from: null, to: null, press: false, since: 0 };
  const HOW = { cycle: 1.9, times: 2, rest: 4.2 };
  function hint(from, to = from, press = false) { Object.assign(shows, { from, to, press, since: time + .35 }); touched = false; }
  function pointHow() {
    const { from, to, press } = shows, idle = Math.min(time - shows.since, touched ? time - last - 3.4 : Infinity);
    const burst = HOW.cycle * HOW.times + HOW.rest, t = idle % burst;
    if (!from || hand.held || idle < 0 || t > HOW.cycle * HOW.times) { pointing.style.opacity = 0; return; }
    const u = t % HOW.cycle / HOW.cycle, a = from(), b = to();
    if (!a || !b) { pointing.style.opacity = 0; return; }
    const go = reduced ? +(u > .5) : smooth((u - .2) / .5), down = press ? Math.max(0, Math.sin(u * Math.PI * (press === "taps" ? 4 : 2) - .6)) : 0;
    pointing.style.opacity = smooth(u / .12) * (1 - smooth((u - .84) / .14));
    pointing.style.transform = `translate(${a.x + (b.x - a.x) * go}px, ${a.y + (b.y - a.y) * go + (press && !reduced ? 10 - 10 * down : 0)}px) scale(${press ? 1.06 - .12 * down : 1})`;
  }

  // ---- One frame ----
  let time = 0, before = 0;
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(.05, before ? (now - before) / 1000 : 0);
    before = now;
    if (document.hidden) return;
    step(dt);
  }
  function step(dt) {
    time += dt;
    const k = placed && !reduced ? toward(4.2, dt) : 1;
    let moving = 0;
    for (const key of Object.keys(view)) { moving += Math.abs(wish[key] - view[key]); view[key] += (wish[key] - view[key]) * k; }
    if (moving > 1e-4 || !placed) aim();
    placed = true;
    game.frame?.(dt, time);
    if (closed) return;
    hand.moved = hand.taps = 0;
    hand.pressed = hand.let = false;
    hand.tapAt = null;
    pointHow();
    renderer.render(scene, camera);
  }

  // A scene that is got ready out of sight (`early` in sea-cover.mjs): its shaders are made in the background, what it draws goes to the
  // graphics card piece by piece, then its first picture is drawn. Nothing moves in it until it is shown.
  const breath = ms => new Promise(done => setTimeout(done, ms));
  async function warm() {
    await breath(0); // what the scene still says after `play` comes first, as it does before a first frame
    if (closed) return;
    measure();
    const made = [...renderer.compile(scene, camera)], all = [];
    while (!closed && !made.every(m => renderer.properties.get(m).currentProgram?.isReady() ?? true)) await breath(12);
    scene.traverse(o => { if (o.geometry) { all.push([o, o.layers.mask]); o.layers.mask = 0; } });
    for (const [o, mask] of all) {
      if (closed) return;
      const since = performance.now();
      o.layers.mask = mask;
      renderer.render(scene, camera);
      o.layers.mask = 0;
      if (performance.now() - since > 3) await breath(0);
    }
    for (const [o, mask] of all) o.layers.mask = mask;
    if (!closed) step(0);
  }

  const watch = new ResizeObserver(() => { if (!closed) measure(); });
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frameId);
    watch.disconnect();
    game.close?.();
    game = {};
    free(scene);
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
    if (!lent) { audio.stopLoops(); audio.ctx?.close().catch(() => {}); }
    play.remove();
  }

  const stage = {
    T, scene, camera, renderer, play, over, hand, audio, reduced, el: (tag, name, parent = over) => el(tag, name, parent),
    onto, along, project, hint, close,
    get closed() { return closed; },
    get unit() { return unit; },
    get size() { return { width, height }; },
    get room() { return room(); },
    get time() { return time; },
    // How long the hand has been away.
    get idle() { return hand.held ? 0 : time - last; },
    // `foot`: how much of the bottom a game keeps for itself.
    set foot(value) { foot = value; if (placed) aim(); },
    set low(value) { low = value; if (placed) aim(); },
    set onSize(call) { onSize = call; },
    // Looks at a box of the scene, `w` by `h` about a place. The view slides there; it turns only when a scene bows it by `down`.
    look(x, y, z, w, h, now = false, down = pitch) { Object.assign(wish, { x, y, z, w, h, pitch: down }); if (now || !placed) { Object.assign(view, wish); aim(); } },
    say(text, good = false) {
      line.hidden = !text;
      if (line.textContent !== text) line.textContent = text;
      line.classList.toggle("good", good);
    },
    // One of the game's small sounds, with a touch of the phone's own shake for a thing that gives.
    cue(name, shake = 0) {
      for (const [voice, ...values] of SOUNDS[name] ?? [["tone", ...name]]) audio[voice](...values);
      if (shake) pullVibration(audio.enabled && audio.ctx?.state === "running", shake);
    },
    play(next) {
      if (closed) { next.close?.(); return; } // it was left while the rest of it was still being fetched
      game = next;
      const begin = () => { if (closed) return; measure(); watch.observe(play); play.classList.add("ready"); frameId = requestAnimationFrame(frame); };
      if (host.early) host.early = warm().then(() => { canvas.style.transition = "none"; return begin; });
      else begin();
    },
    // Lights of this sea: warm from the upper left, pale jade from below.
    light(sky, bounce, sun, from = [-3, 6, 7]) {
      const direct = new T.DirectionalLight(sun, 1.9);
      direct.position.set(...from);
      scene.add(new T.HemisphereLight(sky, bounce, 2.2), direct);
    },
    rise, words,
  };
  return stage;
}
