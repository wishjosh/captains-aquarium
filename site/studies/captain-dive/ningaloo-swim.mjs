// The stage of every scene beside the whale shark of Ningaloo: the picture over the whole of its host, the stick, the swimmer, the shark and those with it,
// the band of free water, the boat, the one line of words, the sound of the water, the way out, and everything given back when it is closed.
// What happens there is the scene's own affair: `play({ steer, step, draw, after })` is asked once a frame. The rules draw nothing (ningaloo-shark.mjs, ningaloo-meeting.mjs).
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid68";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid68";
import { createSea, T } from "./ningaloo-view.mjs?v=kid68";
import { createShark } from "./ningaloo-shark-view.mjs?v=kid68";
import { createRemoras, createFry } from "./ningaloo-company.mjs?v=kid68";
import { SHARK, keepOff } from "./ningaloo-shark.mjs?v=kid68";
import { putAhead, along, tellsBoat, letDown } from "./ningaloo-meeting.mjs?v=kid68";
import { waterSound } from "./ningaloo-sound.mjs?v=kid68";
import { words } from "./ningaloo-words.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";
import { makeBreath } from "./reef-world.mjs?v=kid68";
import { KidCaptain } from "./kid-captain.mjs?v=kid68";
import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid68";
import { walkIntent } from "./harbor-rules.mjs?v=kid68";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid68";
import { swum } from "./yaeyama-sea.mjs?v=kid68";
import { otherGround } from "./yaeyama-ground.mjs?v=kid68";
import { sceneModule } from "./yaeyama-load.mjs?v=kid68";
import "./button.mjs?v=kid68";

export { T };
export const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t, toward = (rate, dt) => 1 - Math.exp(-rate * dt);
// A metre down is as far as this many metres to the south on the screen.
const DROP = .956, LEVEL = 0;

function sheet() {
  const href = "ningaloo.css?v=kid68", address = new URL(href, import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === address)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = address;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}

export async function swimStage(host, { name, reduced = false, audio: lent, pattern = 1, onLeave } = {}) {
  const life = new AbortController(), { signal } = life;
  const el = (tag, name, parent = hud) => { const node = document.createElement(tag); if (name) node.className = name; parent?.append(node); return node; };
  const root = el("section", "shark-swim", null), canvas = el("canvas", "", root), hud = el("div", "shark-hud", root);
  const back = el("button", "key quiet-key compact shark-back"), call = el("p", "shark-call"), stick = el("div", "shark-stick"), veil = el("div", "shark-cut", root), morning = el("div", "shark-morning", root);
  root.setAttribute("aria-label", name);
  canvas.setAttribute("aria-label", words.sea);
  back.type = "button";
  back.textContent = words.leave;
  call.setAttribute("role", "status");
  stick.setAttribute("aria-hidden", "true");
  stick.append(document.createElement("i"));
  call.hidden = stick.hidden = morning.hidden = true;
  let closed = false, frameId = 0;
  const wait = ms => new Promise(done => setTimeout(done, ms));
  await sheet();
  host.append(root);

  const loader = new GLTFLoader(), file = path => loader.loadAsync(new URL(path, import.meta.url).href);
  const [asset, snapper] = await Promise.all([file("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid68"), file("../faceted-habitat/assets/RedSnapper-source.glb")]);
  const sea = createSea(canvas), whale = createShark({ pattern }), remoras = createRemoras(2), fry = createFry(snapper, 6);
  sea.scene.add(whale, remoras, fry);
  // Those that ride along are lost in the blue before the shark is.
  const thin = (node, much) => node.traverse(o => { if (o.material) o.material.opacity = much; });
  for (const node of [remoras, fry]) node.traverse(o => { if (o.material) o.material.transparent = true; });
  const others = new Set(sea.scene.children), rig = new KidCaptain(asset, sea.scene), helmet = makeBreath(sea.scene), swimmer = sea.scene.children.filter(node => !others.has(node)), audio = lent ?? new CaptureAudio(), sound = waterSound(audio);
  root.addEventListener("pointerdown", () => audio.unlock(), { capture: true, signal });
  back.addEventListener("click", () => { if (closed) return; close(); onLeave?.(); }, { signal });

  // ---- The swimmer ----
  const him = { x: 0, z: 0, idle: 0, dive: 0 };
  let shark = null, meeting = null, covered = true, fresh = true;
  const ground = otherGround({ bottom: () => -40, keepClear: p => shark ? keepOff(shark, p) : false });
  let floater = ground.newFloater(0, 0, 0, 0, 0, LEVEL);
  function placeAt(x, z, heading = 0) {
    floater = ground.newFloater(x, z, heading, 0, 0, LEVEL);
    Object.assign(him, { x, z, idle: 0 });
    fresh = true;
  }

  // ---- The stick: the same pad, travel and dead centre as in the other seas ----
  let touch = null, lets = 0, touched = false, hurry = false;
  const keys = new Set();
  function dropStick() {
    if (touch && canvas.hasPointerCapture(touch.id)) canvas.releasePointerCapture(touch.id);
    touch = null;
    stick.hidden = true;
    stick.firstElementChild.style.transform = "";
  }
  function moveStick(e) {
    if (touch?.id !== e.pointerId) return;
    const box = root.getBoundingClientRect();
    touch.dx = e.clientX - box.left - touch.x;
    touch.dy = e.clientY - box.top - touch.y;
    const { x, z } = stickAxes(touch.dx, touch.dy);
    stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
  }
  canvas.addEventListener("pointerdown", e => {
    if (touch || e.button !== 0 || covered) return;
    e.preventDefault();
    const box = root.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    touch = { id: e.pointerId, x, y, dx: 0, dy: 0 };
    touched = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
    stick.style.left = clamp(x, 74, box.width - 74) + "px";
    stick.style.top = clamp(y, 74, box.height - 74) + "px";
    stick.hidden = false;
  }, { signal });
  canvas.addEventListener("pointermove", moveStick, { signal });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(event, e => { if (touch?.id === e.pointerId) { if (event === "pointerup") lets++; dropStick(); } }, { signal });
  root.addEventListener("contextmenu", e => e.preventDefault(), { signal });
  root.addEventListener("touchmove", e => { if (e.cancelable && !e.target.closest?.(".key, .may-scroll")) e.preventDefault(); }, { passive: false, signal });
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  for (const type of ["keydown", "keyup"]) document.addEventListener(type, e => { hurry = e.shiftKey; }, { signal });
  document.addEventListener("keydown", e => { if (arrows[e.code] && !covered) { e.preventDefault(); keys.add(e.code); touched = true; } }, { signal });
  document.addEventListener("keyup", e => keys.delete(e.code), { signal });
  function release() { keys.clear(); if (touch) dropStick(); }
  // Called away in the middle of it: that is not letting go. A shark that is waiting for his hand waits anew.
  function away() {
    release();
    if (shark?.mode === "bow") { shark.joined = false; shark.age = Math.min(shark.age, 1); him.idle = .2; }
  }
  addEventListener("blur", away, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { away(); sound.set(0, 0, false); } }, { signal });
  function pad() {
    if (covered) return [0, 0];
    if (touch) return [touch.dx, touch.dy];
    let x = 0, z = 0;
    for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
    // On a keyboard a held key is a middling push beside the shark, and a full one with Shift.
    const reach = Math.hypot(x, z) || 1, far = STICK_RANGE * (shark?.mode === "cruise" && !hurry ? .55 : 1);
    return [x / reach * far, z / reach * far];
  }

  // ---- What is said ----
  let callLeft = 0, next = null;
  const told = new Set();
  // `after`: it waits until the line that stands there now has had its time.
  function say(text, seconds = 3.6, after = false) {
    if (after && callLeft > 0) { next = [text, seconds]; return; }
    next = null;
    call.hidden = true;
    if (!text) return;
    call.textContent = text;
    void call.offsetWidth; // the line comes in anew
    call.hidden = false;
    callLeft = seconds;
  }
  const once = (key, text, seconds, after) => { if (told.has(key)) return false; told.add(key); say(text, seconds, after); return true; };

  // ---- Between two stretches of swimming ----
  let boatWay = 0;
  // He falls behind.
  const behind = () => { if (tellsBoat(meeting)) say(words.lost, 6); };
  async function cut(change) {
    veil.classList.add("on");
    await wait(reduced ? 0 : 300);
    if (closed) return;
    change();
    await wait(90);
    veil.classList.remove("on");
  }
  // He is left behind: the boat comes alongside, and puts him in again before the shark, on `side` of it.
  async function byBoat(side) {
    covered = true;
    release();
    boatWay = .001;
    await wait(1500);
    if (closed) return;
    await cut(() => { const at = putAhead(meeting, shark, side); placeAt(at.x, at.z); boatWay = 0; });
    if (closed) return;
    sound.splash();
    covered = false;
    if (letDown(meeting)) say(words.slide, 6);
  }
  // It went away from him. On another morning he goes in again, and what he has seen stays. `begin` puts the shark in its place.
  async function nextMorning(begin, kept = "") {
    covered = true;
    release();
    morning.replaceChildren();
    el("p", "", morning).textContent = words.morning;
    if (kept) el("b", "", morning).textContent = kept;
    morning.hidden = false;
    begin();
    fry.jump();
    covered = true;
    await wait(2300);
    if (closed) return;
    morning.hidden = true;
    sound.splash();
    told.delete("blocked"); told.delete("close"); told.delete("leaves");
    covered = false;
  }

  // ---- One frame ----
  let game = {}, time = 0, last = 0, breath = 0, well = 0, beat = 0, peek = 0, peekIn = 14, camera = null;
  // What the scene wants to be seen of the shark: `glow` [left, right] of its figures, how much each thing shows itself, `dark` 0 to 1, `stars`: how its dots shine.
  const look = { glow: [0, 0], gill: 0, scar: 0, eye: .4, side: 1, flank: 0, him: { x: 0, y: 0, z: 0 }, net: .8, stars: 0, fade: 0, figure: [0, 0], fish: 0, dark: 0, light: 1, band: 1, peeks: true, flat: false };
  const actor = {}, spot = { x: 0, z: 0 }, tones = { deep: new T.Color(paint.ningaloo.shade), night: new T.Color(paint.ningaloo.night) };
  function swim(dt) {
    const [dx, dy] = pad(), raw = walkIntent(dx, dy, floater.cruise > .05);
    him.idle = Math.hypot(dx, dy) > 6 ? 0 : him.idle + dt;
    ground.swim(floater, game.steer?.(raw, dt) ?? raw, dt, LEVEL);
    floater.x += shark.push * dt;
    floater.fromX += shark.push * dt;
    Object.assign(him, { x: floater.x, z: floater.z });
    game.step?.(dt, covered);
    if (shark.mode === "leave" && !told.has("leaves")) { told.add("leaves"); sound.away(); }
  }
  function drawCaptain(dt) {
    const at = swum(floater);
    Object.assign(actor, floater, at, { air: 1, pose: 1, deck: false });
    rig.draw(actor, time, dt, 1, 0);
    // The view goes at his even pace, not at each stroke's surge.
    const s = floater.stroke;
    spot.x = at.x; spot.z = at.z;
    if (s?.gain > 0) {
      const glide = 1 - smooth(Math.min(1, s.glide / GLIDE)), far = strokeLead(s) * glide;
      spot.x -= floater.vx / s.gain * glide * far;
      spot.z -= floater.vz / s.gain * glide * far;
    }
    rig.root.position.y = floater.y - him.dive;
    game.pose?.(rig, dt);
    rig.root.updateMatrixWorld(true);
    breath += (1 - breath) * toward(9, dt);
    helmet.update(rig, { y: -1, air: 1 }, sea.camera, time, breath, 0, 1);
    spot.z += him.dive * DROP;
  }
  function drawShark(dt) {
    const at = meeting?.at;
    look.side += ((at?.side ?? 1) - look.side) * toward(3, dt);
    Object.assign(look.him, { x: him.x, y: floater.y - him.dive, z: him.z });
    sea.dark = look.dark;
    sea.light = look.light;
    whale.visible = shark.mode !== "gone" || look.stars > .003;
    whale.userData.uniforms.deepTone.value.copy(tones.deep).lerp(tones.night, look.dark);
    whale.userData.draw(shark, look, time, dt);
    remoras.draw(whale, shark, meeting.remoras, time, dt);
    remoras.visible &&= whale.visible && shark.sunk < .5;
    thin(remoras, 1 - smooth((shark.sunk - .2) / .3));
    // Now and then one of the yellow ones falls back along the head and looks at him, until they have been seen.
    const known = meeting.seen.includes("fish");
    if (shark.mode === "cruise" && (peekIn -= dt) < 0) peekIn = known ? 34 : 19;
    peek += ((look.peeks && shark.mode === "cruise" && peekIn > (known ? 30 : 13.5) && at?.u < .55 ? 1 : 0) - peek) * toward(1.4, dt);
    fry.draw(shark, look.him, look.fish, peek, time, dt);
    fry.visible &&= whale.visible && shark.sunk < .55;
    thin(fry, 1 - smooth((shark.sunk - .2) / .35));
  }
  function drawBand(dt) {
    const { mesh, uniforms } = sea.band, at = meeting?.at, show = look.band * (["cruise", "come"].includes(shark.mode) ? smooth((shark.y - SHARK.deep + 2.2) / 2) : 0);
    uniforms.show.value += (show - uniforms.show.value) * toward(2.5, dt);
    mesh.visible = uniforms.show.value > .01;
    mesh.position.set(shark.x, -.8, shark.z - SHARK.long / 2);
    uniforms.him.value.set(him.x - shark.x, him.z - shark.z + SHARK.long / 2);
    const close = at && shark.mode === "cruise" ? smooth(at.close * 1.7 + shark.trouble * .5) : 0;
    uniforms.close.value += (close - uniforms.close.value) * toward(7, dt);
    const beside = at && shark.mode === "cruise" && at.gap < at.need + 3.6 && at.u > -.3 && at.u < 1.25 ? 1 : 0;
    well += (beside - well) * toward(1.6, dt);
    beat += dt * 1.42;
    sound.set(well, uniforms.close.value, !document.hidden && !game.silent, beat);
  }
  // The ranger sits beside the motor of the boat, facing its bow, and looks at him; to the right, so that he has room and Joey is seen (ningaloo4-farewell.mjs).
  let ranger = null;
  sceneModule(new URL("./ningaloo-people.mjs?v=kid68", import.meta.url)).then(({ makeRanger }) => {
    if (closed) return;
    ranger = makeRanger();
    ranger.scale.multiplyScalar(1 / sea.boat.scale.x);
    ranger.position.set(-1.38, .3, .4);
    ranger.rotation.y = Math.PI / 2;
    sea.boat.add(ranger);
    sea.renderer.compile(sea.scene, sea.camera);
  }).catch(() => { /* Without the ranger the boat comes all the same. */ });
  function drawBoat(dt) {
    const { boat } = sea, { position } = boat;
    boat.visible = boatWay > 0;
    if (boatWay) {
      boatWay = Math.min(1, boatWay + dt / 1.5);
      const t = 1 - (1 - boatWay) ** 2;
      position.set(him.x + 2.1, .12, him.z + 9 - 9 * t);
    } else game.boat?.(boat, dt);
    if (ranger && boat.visible) ranger.userData.update(dt, { pose: "sit", look: clamp(Math.atan2(position.x - him.x, position.z + 1.7 - him.z), -1.1, 1.1), nod: .16 });
  }
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
    last = now;
    if (document.hidden) return;
    time += dt;
    swim(dt);
    if (closed) return;
    drawCaptain(dt);
    // The picture goes over to the shark as it draws level with him, and back to him when it is gone.
    const u = meeting?.at?.u ?? 2, m = shark.mode;
    const beside = m === "cruise" || m === "bow" ? 1 : m === "come" ? smooth((u + .75) / .7) : m === "away" ? .75 : m === "leave" ? .6 : 0;
    game.draw?.(dt);
    camera = game.view?.(spot, dt) ?? null;
    sea.follow(spot, shark, beside, dt, fresh, camera);
    // The pad turns pale while the captain swims beneath it.
    if (!stick.hidden) { const c = sea.project(spot); stick.classList.toggle("over", Math.hypot(c.x - parseFloat(stick.style.left), c.y - parseFloat(stick.style.top)) < 104); }
    fresh = false;
    drawShark(dt);
    drawBand(dt);
    drawBoat(dt);
    if (callLeft > 0 && (callLeft -= dt) <= 0) { call.hidden = true; if (next) say(...next); }
    sea.draw(reduced ? time * .25 : time);
    game.after?.(dt);
  }
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frameId);
    life.abort();
    game.close?.();
    game = {};
    sound.close();
    sea.dispose();
    if (!lent) { audio.stopLoops(); audio.ctx?.close().catch(() => {}); }
    root.remove();
  }

  return {
    T, root, hud, canvas, stick, sea, audio, sound, whale, remoras, fry, rig, him, look, pattern, reduced, el, say, once, told, cut, behind, byBoat, nextMorning, placeAt, release, along: much => along(shark, much), wait, close,
    // What there is of him in the scene: his body and his glass bowl.
    swimmer,
    get closed() { return closed; }, get boating() { return boatWay > 0; },
    get shark() { return shark; }, set shark(value) { shark = value; },
    get meeting() { return meeting; }, set meeting(value) { meeting = value; },
    get covered() { return covered; }, set covered(value) { covered = value; if (value) release(); },
    get floater() { return floater; }, get time() { return time; }, get lets() { return lets; }, get touched() { return touched; }, get held() { return !!touch || keys.size > 0; },
    get info() { return sea.renderer.info.render; },
    hush(on = true) { hud.classList.toggle("hush", on); },
    play(next) { game = next; root.classList.add("ready"); frameId = requestAnimationFrame(frame); },
  };
}
