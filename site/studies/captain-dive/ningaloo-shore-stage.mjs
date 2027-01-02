// The beach as a place to walk and work in: the picture over the whole of its host, the captain on his feet with the same pad under the thumb as in
// Okinawa's walks, one line of words, the finger that shows how, and everything given back when it is closed. A scene on it only says what a finger
// that comes down takes hold of; whatever it does not want walks the captain.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid78";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid78";
import { createShore, T, LOOK } from "./ningaloo-shore-view.mjs?v=kid78";
import { SHORE, height, shoreGround, wash } from "./ningaloo-shore.mjs?v=kid78";
import { shoreSound } from "./ningaloo-shore-sound.mjs?v=kid78";
import { KidCaptain } from "./kid-captain.mjs?v=kid78";
import { LandCaptain } from "./harbor-captain.mjs?v=kid78";
import { WALK, drawn, newWalker, walk, walkIntent } from "./harbor-rules.mjs?v=kid78";
import { landBody, newTurn, stepTurn, TURN } from "./land-body.mjs?v=kid78";
import { shallowSteps } from "./shallow-steps.mjs?v=kid78";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid78";
import { finger as drawnFinger } from "./gesture-finger.mjs?v=kid78";
import { pullVibration } from "./far-pull-rules.mjs?v=kid78";
import "./button.mjs?v=kid78";

export { T, LOOK };
const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const rigFile = new URL("../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid78", import.meta.url).href;
const words = { leave: "돌아가기" };

function sheet() {
  const href = "ningaloo-shore.css?v=kid78", address = new URL(href, import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === address)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = address;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}

/** `x`: the middle of the stretch; `things`: what he goes round; `field`: how far he may go; `ahead`: how far above him the picture's middle lies. */
export async function shoreStage(host, { name, reduced = false, audio: lent, onLeave, onMoment, light = "morning", x = 0, things = [], field = {}, start = { x, z: 5.4, heading: 0 }, ahead = 2.6, prints = true } = {}) {
  const el = (tag, name, parent = over) => { const node = document.createElement(tag); if (name) node.className = name; parent?.append(node); return node; };
  const play = el("section", "shore-play", null), canvas = el("canvas", "", play), over = el("div", "shore-over", play), top = el("header", "shore-top", play);
  const back = el("button", "key quiet-key compact", top), line = el("p", "shore-line", top), stick = el("div", "shore-stick", play), pointing = el("div", "shore-finger", play);
  play.setAttribute("aria-label", name);
  back.type = "button";
  back.textContent = words.leave;
  line.setAttribute("role", "status");
  line.hidden = true;
  stick.hidden = true;
  stick.append(document.createElement("i"));
  pointing.innerHTML = drawnFinger;
  let closed = false, frameId = 0;
  back.addEventListener("click", () => { if (closed) return; close(); onLeave?.(); });
  host.append(play);
  const [asset] = await Promise.all([new GLTFLoader().loadAsync(rigFile), sheet()]);

  const shore = createShore(canvas, { x, light }), { scene, sand } = shore, audio = lent ?? new CaptureAudio(), sound = shoreSound(audio);
  const ground = shoreGround({ west: x - 16.5, east: x + 16.5, ...field, things });
  const rig = new KidCaptain(asset, scene), land = new LandCaptain(asset, scene, rig), limbs = landBody(rig), waters = shallowSteps(scene, { foam: shore.uniforms.foam, water: shore.uniforms.lagoon });
  const blob = new T.Mesh(new T.CircleGeometry(.52, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: LOOK[light].dark, transparent: true, opacity: .42, depthWrite: false }));
  blob.renderOrder = 2;
  scene.add(blob);

  // ---- The captain ----
  const walker = newWalker(start.x, start.z, start.heading ?? 0), captain = { x: start.x, z: start.z, heading: walker.heading, speed: 0, idle: 0, y: 0 };
  // Someone may lead him: { x, z, fast, near, brake, face }. The pad has the first word.
  let lead = null;
  const clear = p => ground.keepClear(p);
  // What he turns to where he stands: whoever speaks to him; the way his leader wants; a heading a scene asks for, till he goes on. `hands`: where his palms are at work.
  const turn = newTurn();
  let speaker = null, toward = null, hands = null, led = false;
  function hear(who) { speaker = who ? stage.person?.(who) ?? null : null; }
  host.hears = hear;
  function faces() {
    if (captain.speed > .3) return null;
    if (speaker) return Math.atan2(speaker.x - walker.x, walker.z - speaker.z);
    return led && lead?.face !== undefined ? lead.face : toward;
  }

  // ---- Fingers: one on the pad, one at work ----
  let game = {}, last = -9, touched = false, time = 0;
  const pad = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, hand = { id: null, take: null, x: 0, y: 0, moved: 0 }, keys = new Set();
  const at = event => { const box = play.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  // While somebody speaks over the scene no hand is at work in it, and nobody is hurried.
  let talks = 0;
  const free = () => !closed && !talks && !game.held;
  async function moment(id, result) {
    const said = onMoment?.(id, result);
    if (typeof said?.then !== "function") return;
    talks++;
    letGo();
    try { await said; } catch (error) { console.error(error); } finally { talks--; last = time; }
  }
  function dropPad() { pad.id = null; pad.dx = pad.dy = 0; stick.hidden = true; stick.firstElementChild.style.transform = ""; }
  function dropHand(put = false) { const { take } = hand; hand.id = hand.take = null; if (take) take.drop?.(put ? { x: hand.x, y: hand.y } : null); }
  play.addEventListener("pointerdown", event => {
    if (event.target.closest?.(".key") || event.button) return;
    event.preventDefault();
    audio.unlock();
    const p = at(event);
    last = time;
    if (!free()) { game.poke?.(p); return; }
    // A finger shown by what this touch brings about is a new one: it is not put off by the touch itself.
    const was = touched;
    touched = true;
    const take = hand.id === null ? game.take?.(p, event.target) : null;
    if (take) Object.assign(hand, { id: event.pointerId, take, x: p.x, y: p.y, moved: 0 });
    else {
      touched &&= was;
      if (pad.id !== null) return;
      Object.assign(pad, { id: event.pointerId, x: p.x, y: p.y, dx: 0, dy: 0 });
      const { width, height: tall } = shore.size;
      stick.style.left = clamp(p.x, 74, width - 74) + "px";
      stick.style.top = clamp(p.y, 74, tall - 74) + "px";
      stick.hidden = false;
      game.walks?.();
    }
    try { play.setPointerCapture(event.pointerId); } catch { /* The finger is already gone. */ }
  });
  play.addEventListener("pointermove", event => {
    const p = at(event);
    if (event.pointerId === hand.id) {
      const dx = p.x - hand.x, dy = p.y - hand.y;
      if (!dx && !dy) return;
      Object.assign(hand, { x: p.x, y: p.y, moved: hand.moved + Math.hypot(dx, dy) });
      last = time;
      hand.take.move?.(p, dx, dy);
    } else if (event.pointerId === pad.id) {
      pad.dx = p.x - pad.x;
      pad.dy = p.y - pad.y;
      last = time;
      const { x: ax, z: az } = stickAxes(pad.dx, pad.dy);
      stick.firstElementChild.style.transform = `translate(${ax * STICK_RANGE}px, ${az * STICK_RANGE}px)`;
    }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) play.addEventListener(type, event => {
    if (event.pointerId === hand.id) { last = time; dropHand(type === "pointerup"); }
    if (event.pointerId === pad.id) dropPad();
  });
  play.addEventListener("contextmenu", event => event.preventDefault());
  play.addEventListener("touchmove", event => { if (event.cancelable && !event.target.closest?.(".key")) event.preventDefault(); }, { passive: false });
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  const down = event => { if (arrows[event.code] && free()) { event.preventDefault(); keys.add(event.code); last = time; } }, up = event => keys.delete(event.code);
  const letGo = () => { keys.clear(); if (hand.id !== null) dropHand(); if (pad.id !== null) dropPad(); };
  const hides = () => { if (document.hidden) { letGo(); before = 0; sound.hush(true); } else sound.hush(false); };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", letGo); document.addEventListener("visibilitychange", hides);

  function intent() {
    let dx = pad.dx, dy = pad.dy;
    if (pad.id === null) {
      let kx = 0, kz = 0;
      for (const code of keys) { kx += arrows[code][0]; kz += arrows[code][1]; }
      const k = Math.hypot(kx, kz) || 1;
      dx = kx / k * STICK_RANGE;
      dy = kz / k * STICK_RANGE;
    }
    if (!free()) dx = dy = 0;
    led = false;
    if (Math.hypot(dx, dy) > 5) { toward = null; return walkIntent(dx, dy, walker.walking); }
    if (!lead) return { mode: "idle", x: 0, z: 0, speed: 0 };
    const gx = lead.x - walker.x, gz = lead.z - walker.z, far = Math.hypot(gx, gz);
    if (led = far < (lead.near ?? .16)) return { mode: "idle", x: 0, z: 0, speed: 0 };
    return { mode: "walk", x: gx / far, z: gz / far, speed: clamp(far / (lead.brake ?? 1.5), .24, lead.fast ?? 1) };
  }

  // ---- What he leaves behind him on the sand ----
  let foot = 1, stepped = 0;
  function steps() {
    const phase = Math.floor(walker.phase * 2);
    if (phase === stepped) return;
    stepped = phase;
    if (walker.moving < .5) return;
    foot = -foot;
    const o = [Math.cos(walker.heading), Math.sin(walker.heading)], px = walker.x + o[0] * .15 * foot, pz = walker.z + o[1] * .15 * foot;
    if (pz < 10.4) {
      if (prints && pz > .35) sand.print(px, pz, walker.heading, foot, game.dent ?? .06);
      const wet = pz < wash(px, tide());
      sound.step(wet ? "water" : pz < SHORE.wet ? "wet" : "sand", walker.jog);
      if (wet) waters.step(px, height(px, pz) + SOLE, pz, walker.jog);
    } else sound.step("earth", walker.jog);
    game.stepped?.(px, pz, foot);
  }

  // The waves are a thin sheet over flat sand: it closes round his shoes this high over the ground.
  const SOLE = .1, shoes = ["l", "r"].map(side => ({ heel: rig.bones["foot_" + side], ball: rig.bones["ball_" + side], x: 0, z: 0, r: .25 })), spot = new T.Vector3();
  function inWater(dt, p, y) {
    const into = smooth((wash(p.x, tide()) - p.z) / .3);
    for (const shoe of shoes) { shoe.heel.getWorldPosition(spot); const { x, z } = spot; shoe.ball.getWorldPosition(spot); shoe.x = (x + spot.x) / 2; shoe.z = (z + spot.z) / 2; shoe.down = 1 - smooth((spot.y - y - .12) / .14); }
    waters.frame(dt, { x: p.x, z: p.z, y: y + SOLE, into, stands: captain.speed < .25, legs: into || waters.count ? shoes : [], film: .5 });
  }

  // ---- The words and the finger that shows how: twice, then again whenever the hand has been idle for a while ----
  let sayLeft = Infinity;
  const shows = { from: null, to: null, press: false, since: 0 }, HOW = { cycle: 1.9, times: 2, rest: 4.4 };
  function say(text, seconds = Infinity) {
    sayLeft = seconds;
    if (!text) { line.hidden = true; return; }
    if (line.textContent !== text || line.hidden) { line.hidden = true; line.textContent = text; void line.offsetWidth; line.hidden = false; }
  }
  function hint(from, to = from, press = false) {
    if (!from) { shows.from = null; return; }
    Object.assign(shows, { from, to, press, since: time + .3 });
    touched = false;
  }
  function pointHow() {
    const { from, to, press } = shows, idle = Math.min(time - shows.since, touched ? time - last - 3.6 : Infinity), burst = HOW.cycle * HOW.times + HOW.rest, t = idle % burst;
    const a = from && hand.id === null && idle > 0 && t < HOW.cycle * HOW.times ? from() : null, b = a && to();
    if (!a || !b) { pointing.style.opacity = 0; return; }
    const u = t % HOW.cycle / HOW.cycle, go = reduced ? +(u > .5) : smooth((u - .2) / .55), low = press ? Math.max(0, Math.sin(u * Math.PI * 2 - .6)) : 0;
    pointing.style.opacity = smooth(u / .12) * (1 - smooth((u - .84) / .14));
    pointing.style.transform = `translate(${a.x + (b.x - a.x) * go}px, ${a.y + (b.y - a.y) * go + (press && !reduced ? 10 - 10 * low : 0)}px) scale(${press ? 1.06 - .12 * low : 1})`;
  }

  // ---- The picture goes along with him over the ground: it never turns, tilts or shakes ----
  const eye = { x: start.x, z: 0 }, focus = { x: 0, z: 0, k: 0, free: 0 }, seen = { gloom: 0, reach: 9 };
  let placed = false, still = false;
  function follow(dt, now) {
    const { halfZ, halfX } = shore.size, aim = { x: now.x, z: now.z - ahead };
    // On a low wide screen the whole height of the beach stays in the picture.
    const north = -halfZ * .42, south = Math.max(north, SHORE.red + 2.6 - halfZ);
    if (halfZ >= 9) aim.z = clamp(aim.z, north, south);
    aim.x += (focus.x - aim.x) * focus.k;
    aim.z += (focus.z - aim.z) * focus.k;
    if (halfZ < 9) aim.z += (clamp(aim.z, 4.7, 5.6) - aim.z) * (1 - focus.free);
    // The middle never goes so far to one side that he leaves the picture, unless a scene has something else to show.
    aim.x += (clamp(aim.x, now.x - halfX + 1.4, now.x + halfX - 1.4) - aim.x) * (1 - focus.free);
    if (!placed) Object.assign(eye, aim);
    else if (!still) { const k = 1 - Math.exp(-(game.ease ?? 4.2) * dt); eye.x += (aim.x - eye.x) * k; eye.z += (aim.z - eye.z) * k; }
    shore.look(eye.x, eye.z);
  }

  // ---- One frame ----
  // The sea has its own clock: with less motion it goes slowly, and what it takes away goes with it.
  const tide = () => reduced ? time * .4 : time;
  let before = 0, wave = -1;
  const pose = {};
  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const dt = Math.min(.05, before ? (now - before) / 1000 : 0);
    before = now;
    if (document.hidden) return;
    time += dt;
    const want = intent();
    walk(walker, want, dt, { clear, run: WALK.run * (game.run ?? .92) });
    stepTurn(turn, walker, faces(), dt, speaker ? { most: TURN.talk, keep: TURN.keep } : { most: led ? TURN.work : TURN.talk });
    const p = drawn(walker);
    Object.assign(captain, { x: walker.x, z: walker.z, heading: walker.heading, speed: Math.hypot(walker.vx, walker.vz) });
    captain.idle = captain.speed > .25 ? 0 : captain.idle + dt;
    steps();
    // A wave takes away what lies below its edge.
    const beat = Math.floor(time * 5);
    if (beat !== wave && !game.keepsWet) { wave = beat; const wide = shore.size.halfX + 2; sand.smooth(px => wash(px, tide()) - .04, shore.centre.x - wide, shore.centre.x + wide); }
    game.frame?.(dt, tide());
    if (closed) return;
    Object.assign(pose, p, { phase: walker.phase + turn.phase, moving: Math.max(walker.moving, .5 * turn.steps), jog: walker.jog, snap: !placed });
    limbs.clear();
    land.draw(pose, time);
    const y = height(p.x, p.z);
    rig.root.position.y += y;
    captain.y = y;
    rig.root.updateMatrixWorld(true);
    limbs.draw(dt, p.heading, { gaze: turn.gaze, goals: hands?.() });
    inWater(dt, p, y);
    blob.position.set(p.x + .1, y + .035, p.z + .02);
    follow(dt, p);
    Object.assign(shore.uniforms.eye.value, { x: p.x, y: p.z });
    shore.uniforms.gloom.value = seen.gloom;
    shore.uniforms.reach.value = seen.reach;
    placed = true;
    if (!stick.hidden) { const c = shore.project({ x: p.x, y: y + .8, z: p.z }); stick.classList.toggle("over", Math.hypot(c.x - parseFloat(stick.style.left), c.y - parseFloat(stick.style.top)) < 100); }
    if (sayLeft < Infinity && (sayLeft -= dt) <= 0) say("");
    pointHow();
    sound.frame(dt, tide());
    shore.draw(tide());
  }

  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frameId);
    removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", letGo); document.removeEventListener("visibilitychange", hides);
    if (host.hears === hear) host.hears = null;
    game.close?.();
    game = {};
    sound.close();
    shore.close();
    if (!lent) { audio.stopLoops(); audio.ctx?.close().catch(() => {}); }
    play.remove();
  }
  const wait = seconds => new Promise(done => { const at = time + seconds, look = () => closed ? 0 : time >= at ? done() : setTimeout(look, 40); look(); });
  const stage = {
    T, shore, scene, sand, ground, captain, walker, rig, land, audio, sound, root: play, over, el, say, hint, close, wait, moment, reduced, hand, focus, seen, blob,
    get closed() { return closed; }, get talking() { return talks > 0; }, get time() { return time; }, get tide() { return tide(); }, get idle() { return hand.id !== null || pad.id !== null || keys.size ? 0 : time - last; }, get walking() { return pad.id !== null || keys.size > 0; },
    get line() { return line.hidden ? "" : line.textContent; },
    set lead(value) { lead = value; }, get lead() { return lead; },
    // Turns him where he stands, unhurried, till he goes on.
    set toward(value) { toward = value; },
    // `hands`: every frame { l, r }, where his palms are at work, or null. He bends for it by himself. `holds`: the hand is there.
    set hands(value) { hands = value; }, get hands() { return hands; }, holds: limbs.holds,
    // While somebody speaks: the one he looks at. `person(id)`: who stands on this beach (ningaloo-shore-company.mjs).
    get speaker() { return speaker; }, person: null,
    // While a finger is at work on the sand the picture stands still under it.
    set still(value) { still = value; }, get still() { return still; },
    letGo,
    place(px, pz, heading = 0) { Object.assign(walker, newWalker(px, pz, heading)); Object.assign(captain, { x: px, z: pz, heading }); placed = false; },
    shake(ms) { pullVibration(audio.enabled && audio.ctx?.state === "running", ms); },
    // A curtain of paper, and what changes behind it.
    async cut(change) { const veil = el("div", "shore-cut", play); void veil.offsetWidth; veil.classList.add("on"); await wait(reduced ? 0 : .32); await change(); await wait(.1); veil.classList.remove("on"); await wait(.32); veil.remove(); },
    play(next) { game = next; play.classList.add("ready"); frameId = requestAnimationFrame(frame); },
  };
  return stage;
}
