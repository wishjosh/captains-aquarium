// The slow boat over the lagoon, by hand: the thumb steers it, and how hard it pushes is how fast it goes. Quick, the water breaks and hides what is
// under it; slow, it settles and shows who is there. The rules are in ningaloo1-slow-rules.mjs, the water in ningaloo1-slow-view.mjs.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid73";
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid73";
import { VIEW } from "./yaeyama-view.mjs?v=kid73";
import { sceneModule } from "./yaeyama-load.mjs?v=kid73";
import { loadNingalooLife } from "./ningaloo-life.mjs?v=kid73";
import { loadLife } from "./yaeyama-life.mjs?v=kid73";
import { KidCaptain } from "./kid-captain.mjs?v=kid73";
import { CAPTAIN } from "./reef-motion.mjs?v=kid73";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid73";
import { createLagoon, DECK, HULL } from "./ningaloo1-slow-view.mjs?v=kid73";
import { BOAT, clamp, gapTo, HEADS, helpAt, KEEP, KINDS, mix, newSlow, overGrass, seenZ, SLANT, smooth, stepSlow, WAY } from "./ningaloo1-slow-rules.mjs?v=kid73";
import { boatSound } from "./ningaloo1-slow-sound.mjs?v=kid73";
import { words } from "./ningaloo1-slow-words.mjs?v=kid73";

const { sin, cos, abs, max, min, hypot, PI, atan2 } = Math, toward = (rate, dt) => 1 - Math.exp(-rate * dt);
const MANTA = 6.4, KID = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid73";
let ready = null;
function sheet() {
  const address = new URL("ningaloo1-slow.css?v=kid73", import.meta.url).href;
  if ([...document.styleSheets].some(css => css.href === address)) return Promise.resolve();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = address;
  document.head.append(link);
  return new Promise(done => { link.onload = link.onerror = done; });
}
const face = heading => PI - heading; // the rules' 0 is north; a model's nose is +z

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave, onMoment } = {}) {
  const [stage, make, reefFish, people, kid] = await Promise.all([
    handStage(host, { name: words.name, flat: true, pitch: VIEW.pitch, reduced, onLeave, audio }),
    loadNingalooLife(["turtle", "manta", "dugong", "plane"]), loadLife(["cyanea"]), sceneModule(new URL("./ningaloo-people.mjs?v=kid73", import.meta.url)),
    new GLTFLoader().loadAsync(new URL(KID, import.meta.url).href), sheet(),
  ]);
  if (stage.closed) return { close() {}, get state() { return { mode: "closed" }; } };
  const { scene } = stage, root = stage.over.parentElement, sea = createLagoon(scene), s = newSlow(), sound = boatSound(stage.audio);
  root.classList.add("nin-slow");

  // ---- Who lives there ----
  const node = { turtle: () => make("turtle", { size: 1.75 }), manta: a => make("manta", { span: MANTA, pattern: a.id === "manta1" ? 0 : 2, start: a.clock }), dugong: () => make("dugong", { long: 6 }) };
  const models = new Map(s.life.map(a => [a, node[a.kind](a)]));
  scene.add(...models.values());
  const schools = [HEADS[1], HEADS[4], HEADS[7]].map(h => { const n = reefFish("cyanea", { count: 9, length: .62 }); n.position.set(h.x - Math.sign(h.x) * .4, -.55, h.z + h.r * .35); scene.add(n); return n; });
  const plane = make("plane", { span: 3.6 });
  plane.visible = false;
  scene.add(plane);
  // The captain at the motor, Joey before him with the camera.
  const joey = people.makeJoey(), rig = new KidCaptain(kid, scene), actor = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, roll: 0, deck: true, air: 1, pose: 1, cruise: 0 };
  scene.add(joey);

  // ---- Who has been met, at the edge ----
  const list = stage.el("ul", "nin-met"), tokens = {};
  list.setAttribute("aria-label", words.list);
  for (const kind of KINDS) {
    const li = document.createElement("li"), img = document.createElement("img"), pips = document.createElement("p"), many = s.life.filter(a => a.kind === kind).length;
    img.alt = words.names[kind];
    img.src = portrait(stage.renderer, make, kind);
    if (many > 1) pips.append(...Array.from({ length: many }, () => document.createElement("i"))); else pips.hidden = true;
    li.append(img, pips);
    list.append(li);
    tokens[kind] = { li, pips: [...pips.children], many: 0 };
  }

  // ---- The thumb ----
  const pad = stage.el("div", "nin-pad"), knob = document.createElement("i"), push = { x: 0, z: 0 }, keys = new Set();
  pad.append(knob);
  pad.hidden = true;
  let touch = null;
  const drop = () => { touch = null; pad.hidden = true; knob.style.transform = ""; };
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  let hurry = false;
  const down = e => { hurry = e.shiftKey; if (arrows[e.code]) { e.preventDefault(); keys.add(e.code); } }, up = e => { hurry = e.shiftKey; keys.delete(e.code); }, away = () => { keys.clear(); drop(); }, hide = () => { if (document.hidden) { away(); sound.set({ on: false }); } };
  addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", away); document.addEventListener("visibilitychange", hide);
  function readPush() {
    push.x = push.z = 0;
    if (touch) Object.assign(push, stickAxes(touch.x - touch.fromX, touch.y - touch.fromY));
    else if (keys.size) { for (const code of keys) { push.x += arrows[code][0]; push.z += arrows[code][1]; } const l = hypot(push.x, push.z) || 1, k = hurry ? 1 : .5; push.x *= k / l; push.z *= k / l; }
  }

  // ---- Words ----
  let sayLeft = 0, asked = 0, grass = false, waited = 0, ended = false, started = false;
  const say = (text, seconds = 3.6, good = false) => { stage.say(text, good); sayLeft = seconds; }, moment = (id, result) => Promise.resolve(onMoment?.(id, result)).catch(() => {});

  // ---- What happens ----
  let planeAt = -1;
  const on = {
    breath({ x, z, id }) {
      // Its breath is seen and heard also over broken water: someone is there.
      const a = s.life.find(a => a.id === id), far = hypot(x - s.x, z - s.z);
      sea.ring(a.x + sin(a.heading) * 1.1, seenZ(a) - cos(a.heading) * 1.1);
      if (far < 22) sound.breath(1 - far / 26);
    },
    seen({ kind, id, first }) {
      const t = tokens[kind], a = s.life.find(a => a.id === id);
      t.li.classList.add("met");
      t.li.classList.remove("new"); void t.li.offsetWidth; t.li.classList.add("new");
      t.pips[t.many++]?.classList.add("on");
      sound.chime(s.life.filter(a => a.seen).length - 1);
      if (first || kind === "turtle") say(kind === "turtle" && a.mode === "rest" ? words.turtleRests : words.seen[kind], 3.6);
      asked = 0;
      moment(first ? kind : "again:" + kind);
    },
    wait({ kind }) { sound.still(); say(words.wait[kind], 3.4); },
    async end() { say(words.end, 2.6, true); drop(); },
    plane() { planeAt = 0; sound.plane(); say(words.plane, 3.6); },
    async radio() {
      sound.radio();
      say("", 0);
      // Whoever tells the story may say it; else the scene says it itself.
      const result = { seen: [...s.seen], met: s.life.filter(a => a.seen).map(a => a.id), waits: s.waits, seconds: Math.round(s.time) };
      if (await moment("radio", result) !== true) { say("“" + words.radio + "”", Infinity); await new Promise(done => setTimeout(done, 2600)); }
      if (ended || stage.closed) return;
      ended = true;
      onDone?.(result);
    },
  };

  // ---- One frame ----
  const eye = { x: s.x, z: s.z - 4, set: false }, view = { x: 6, z: 14, ahead: 4, share: .55 }, hold = { reach: 2, strength: 0 };
  let lean = 0, look = 0, camera = 0, quick = 0, before = 0, helm = 0, was = s.heading;
  function frame(dt, now) {
    readPush();
    if (ended) push.x = push.z = 0;
    // Until the story has spoken the boat lies still; those who live there go their ways.
    if (!started) { push.x = push.z = 0; Object.assign(s, { idle: 0, quiet: 0, time: 0 }); }
    // What the way is for is read first.
    if (s.time < 2.6) for (const a of s.life) a.eyed = 0;
    for (const e of stepSlow(s, push, dt, view)) if (started || e.name === "breath") on[e.name]?.(e);
    if (sayLeft > 0 && (sayLeft -= dt) <= 0) stage.say("");
    // Someone who keeps pushing on toward them hears once that there is a way round.
    if (s.waiting && touch) { waited += dt; if (waited > 2.2 && waited - dt <= 2.2) say(words.round, 3.2); }
    // Quick over the sea grass where the dugong eats: what slowing down is good for is asked there, once.
    if (!grass && sayLeft <= 0 && overGrass(s)) { grass = true; s.quiet = 0; say(words.grass, 4.6); }
    // First what it is about, then how: only for someone who has seen nobody for a while.
    const help = helpAt(s);
    if (help > asked && sayLeft <= 0 && !s.waiting) { asked = help; if (help === 1 || s.stir > .3) say(help === 1 ? words.ask : words.how, 4.4); }
    // ---- The picture: it goes along with the boat and never turns ----
    const { width, height } = stage.size, tall = height > width, wide = tall ? 12.6 : 25;
    stage.unit && (view.x = width / stage.unit / 2, view.z = height / stage.unit / 2 / sin(VIEW.pitch));
    view.ahead = view.z * (tall ? .15 : .1) + (s.mode === "end" ? 1.6 * smooth(s.t / 3) : 0);
    const k = eye.set ? toward(2.6, dt) : 1;
    eye.x += (s.x * view.share - eye.x) * k;
    eye.z += (s.z - view.ahead - eye.z) * (eye.set ? toward(4.5, dt) : 1);
    eye.set = true;
    stage.look(eye.x, 0, eye.z, wide, tall ? 9 : 10.6, true);
    const speed = clamp((s.speed - BOAT.slow) / (BOAT.fast - BOAT.slow), 0, 1), near = s.hold;
    quick += (smooth((s.speed - .7) / 2.6) - quick) * toward(3, dt);
    const strong = near && s.mode === "sail" ? smooth((2.4 - near.gap) / 1.8) * (1 - s.stir * .6) * (KEEP[near.a.kind] > 0 ? 1 : 0) : 0;
    hold.strength += (strong - hold.strength) * toward(3.5, dt);
    if (near) hold.reach = KEEP[near.a.kind] + (near.a.kind === "manta" ? .3 : 0);
    sea.draw(s, eye, now, dt, { quick, hold, size: 4.6 * stage.renderer.getPixelRatio(), still: reduced });
    drawLife(dt, now);
    drawCrew(dt, now, near);
    drawPlane(dt);
    if (touch) { const c = stage.project(s.x, 0, s.z); pad.classList.toggle("over", hypot(c.x - parseFloat(pad.style.left), c.y - parseFloat(pad.style.top)) < 112); }
    sound.set({ on: !document.hidden, speed, stir: s.stir, wait: !!s.waiting, end: s.mode === "end" });
    before = s.speed;
  }
  function drawLife(dt, now) {
    for (const [a, m] of models) {
      const shown = abs(a.z - eye.z) < view.z + 5;
      m.visible = shown;
      if (!shown) continue;
      m.position.set(a.x, a.y, a.z);
      m.rotation.set(0, face(a.heading), 0);
      if (a.kind === "turtle") { m.rotation.x = a.mode === "up" ? -.3 * sin(PI * a.up) : a.mode === "down" ? .3 * sin(PI * a.up) : 0; m.userData.update(dt, { swim: a.swim, look: clamp(.4 * sin(now * .7), -.5, .5) }); }
      else if (a.kind === "manta") { m.rotation.z = -.12; m.userData.update(dt, "glide"); }
      else { m.userData.update(dt, { graze: a.graze, pace: a.leave > 0 ? 1 : .3 }); if (a.graze) sea.eat(a.x + sin(a.heading) * 2.7, a.z - cos(a.heading) * 2.7); }
    }
    for (const n of schools) { n.visible = abs(n.position.z - eye.z) < view.z + 4; if (n.visible) n.userData.update(dt); }
  }
  // Where a place of the boat is: `along` from its middle to the bow, `across` to its right.
  const aboard = (along, across) => ({ x: s.x + sin(s.heading) * along + cos(s.heading) * across, z: s.z - cos(s.heading) * along + sin(s.heading) * across });
  // His right hand is on the bar of the motor. It goes to the left when the boat turns to the right, a little and not at once.
  const HELM = { per: .2, most: .2 }; // how far the bar goes for a turn of the boat, and at most, in radians
  const grip = new T.Vector3(), slip = new T.Vector3(), elbow = new T.Vector3(), motor = sea.boat.userData.helm, hand = rig.bones.hand_r, palm = rig.equipment.palms[1];
  function steers(dt) {
    helm += (clamp(turn(was, s.heading) / max(dt, .004) * HELM.per, -HELM.most, HELM.most) - helm) * toward(5, dt);
    was = s.heading;
    motor.rotation.y = helm;
    sea.boat.updateWorldMatrix(false, true);
    rig.root.updateMatrixWorld(true);
    if (!slip.lengthSq()) hand.getWorldPosition(slip).sub(palm.getWorldPosition(grip));
    motor.localToWorld(grip.copy(motor.userData.grip)).add(slip);
    elbow.set(cos(s.heading) * .8 - sin(s.heading) * .5, -.6, sin(s.heading) * .8 + cos(s.heading) * .5);
    rig.body.reach("r", grip, elbow, 1);
    rig.root.updateMatrixWorld(true);
    hand.getWorldPosition(slip).sub(palm.getWorldPosition(grip));
  }
  function drawCrew(dt, now, near) {
    const bob = sea.boat.position.y, seat = aboard(-1.32, -.04), bow = aboard(.36, -.44);
    Object.assign(actor, { x: seat.x, y: DECK + bob + CAPTAIN.feet, z: seat.z, heading: s.heading });
    rig.draw(actor, now, dt, 0, 0);
    steers(dt);
    // Joey stands on the free floor beside the bench, looks at whoever is near, and takes a picture while the boat lies still.
    const who = near && s.stir < .5 ? near.a : null, want = who ? clamp(turn(s.heading, atan2(who.x - bow.x, -(who.z - bow.z))), -1.9, 1.9) : 0;
    lean += (want - lean) * toward(2.6, dt);
    camera += ((who && s.speed < 1 ? 1 : 0) - camera) * toward(2, dt);
    joey.position.set(bow.x, DECK + bob, bow.z);
    joey.rotation.y = face(s.heading + lean * .8);
    joey.userData.update(dt, { pose: s.mode === "end" && s.t > 2.6 && s.t < 6 ? "point" : "stand", look: -lean * .3, nod: who ? .32 : 0, camera: camera > .5 ? 1 : 0, deck: sea.boat });
  }
  const turn = (a, b) => atan2(sin(b - a), cos(b - a));
  function drawPlane(dt) {
    if (planeAt < 0 || planeAt > 9) { plane.visible = false; return; }
    planeAt += dt;
    // Small and high over the deep water, from the west to the east and on to the north.
    const t = planeAt / 7.5, high = 5, z = eye.z - view.z * (.4 + .16 * t) + high * SLANT;
    plane.visible = true;
    plane.position.set(eye.x + mix(-view.x - 4, view.x + 5, t), high, z);
    plane.rotation.set(0, PI / 2 + .22, 0);
    plane.userData.update(reduced ? 0 : dt, {});
  }

  // Everything is made ready for the graphics card before it is first seen, so that nobody's coming holds the picture up.
  plane.visible = true;
  stage.renderer.compile(scene, stage.camera);
  plane.visible = false;

  // ---- It begins ----
  stage.play({
    take(hand) {
      if (!started || ended || s.mode !== "sail") return;
      touch = { fromX: hand.x, fromY: hand.y, x: hand.x, y: hand.y };
      pad.style.left = clamp(hand.x, 74, stage.size.width - 74) + "px";
      pad.style.top = clamp(hand.y, 74, stage.size.height - 74) + "px";
      pad.hidden = false;
      stage.hint(null);
    },
    move(hand) {
      if (!touch) return;
      touch.x = hand.x; touch.y = hand.y;
      const { x, z } = stickAxes(touch.x - touch.fromX, touch.y - touch.fromY);
      knob.style.transform = `translate(${x * STICK_RANGE}px, ${z * STICK_RANGE}px)`;
    },
    drop,
    frame,
    close() {
      removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", away); document.removeEventListener("visibilitychange", hide);
      sound.stop();
      for (const m of models.values()) m.userData.dispose?.();
      plane.userData.dispose?.();
      joey.userData.dispose?.();
    },
  });
  moment("start").then(() => { if (stage.closed) return; started = true; say(words.start, 4.6); });
  return { close: stage.close, stage, rules: s, models, rig, joey, sea, get state() {
    const at = stage.project(s.x, 0, s.z);
    return { mode: s.mode, started, t: s.t, x: s.x, z: s.z, heading: s.heading, speed: s.speed, stir: s.stir, waiting: s.waiting, waits: s.waits, seen: [...s.seen], met: s.life.filter(a => a.seen).map(a => a.id), ended, seconds: s.time, boat: at,
      gap: min(...s.life.map(a => gapTo(s, a).gap)), heads: min(...HEADS.map(h => gapTo(s, h, h.r).gap)), life: s.life.map(a => ({ id: a.id, kind: a.kind, x: a.x, z: a.z, mode: a.mode })) };
  } };
}

// A small picture of one of them from above, for the edge of the screen: drawn once from the very model that swims in the water.
function portrait(renderer, make, kind) {
  const wide = 112, m = make(kind, kind === "manta" ? { span: 2, pattern: 0, start: 1 } : kind === "turtle" ? { size: 1.35 } : { long: 1.9 }), scene = new T.Scene(), camera = new T.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, -5, 5);
  m.userData.update(.3, kind === "turtle" ? { swim: 1 } : kind === "manta" ? "glide" : { graze: 0 });
  m.rotation.y = 2.5;
  camera.position.set(0, 2, 1.2);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight("#fff", "#cfeaea", 2.2), new T.DirectionalLight("#fff", 1.6), m);
  const target = new T.WebGLRenderTarget(wide, wide, { samples: 4 }), data = new Uint8Array(wide * wide * 4), canvas = document.createElement("canvas"), c = canvas.getContext("2d"), was = new T.Color(), clear = renderer.getClearAlpha();
  renderer.getClearColor(was);
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, wide, wide, data);
  renderer.setRenderTarget(null);
  renderer.setClearColor(was, clear);
  target.dispose();
  m.userData.dispose?.();
  canvas.width = canvas.height = wide;
  const picture = c.createImageData(wide, wide), show = v => { v /= 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); };
  for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) {
    const from = ((wide - 1 - y) * wide + x) * 4, to = (y * wide + x) * 4, a = data[from + 3];
    for (let i = 0; i < 3; i++) picture.data[to + i] = show(a ? min(255, data[from + i] * 255 / a) : 0);
    picture.data[to + 3] = a;
  }
  c.putImageData(picture, 0, 0);
  return canvas.toDataURL();
}
