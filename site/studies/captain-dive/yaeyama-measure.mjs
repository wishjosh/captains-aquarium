// Measuring a fish and writing it down: the ruler is brought to it so that 0 lies at its nose, then the
// slide is drawn along to the end of its tail. The fish glides a little in its tub, and rests.
// A young giant clam (chapter four) is measured where it sits in its rock, along the longest way of its shell, by a ruler
// seen five times as large; a mark under the ruler keeps how long it was in early summer.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid70";
import { LOOK, colour, pieces, put, bits, rough, stone } from "./yaeyama-hands-shapes.mjs?v=kid70";
import { RULER, carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, seed, sizeOfDay, smooth, sway, toward } from "./yaeyama-hands-rules.mjs?v=kid70";
import { loadReefModels } from "./reef-fish.mjs?v=kid70";
import { loadLife } from "./yaeyama-life.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";

const names = { goatfish: "수염촉수", porcupine: "가시복", clam: "어린 대왕조개" };
const words = { nose: "자의 0을 코끝에 맞춰요.", tail: "표시를 꼬리 끝까지 밀어요.", done: (name, cm) => `${name}, ${cm}cm예요.` };
const clamWords = { nose: "자의 0을 껍데기 끝에 맞춰요.", tail: "가장 긴 쪽 끝까지 밀어요.", before: "초여름 1cm" };
// One length of the scene is ten centimetres.
const FISH = { cm: .1, length: RULER.length }, CLAM = { cm: .5, length: 6 }, LONG = RULER.length * FISH.cm, HIGH = .4;

// Centimetres that each have a number are divided into tenths; the fish's ruler has a number at every fifth.
function rulerFace(length, fine) {
  const canvas = document.createElement("canvas"), look = LOOK.ruler, wide = 2048, tall = Math.round(wide * HIGH / (LONG + .16)), pen = canvas.getContext("2d");
  canvas.width = wide;
  canvas.height = tall;
  const cm = wide / (LONG + .16) * LONG / length, from = (wide - cm * length) / 2;
  pen.fillStyle = look.face;
  pen.fillRect(0, 0, wide, tall);
  pen.fillStyle = look.zero;
  pen.fillRect(0, 0, from + 5, tall);
  pen.fillStyle = look.ink;
  pen.textAlign = "center";
  pen.font = `800 ${tall * .4}px system-ui, sans-serif`;
  if (fine) for (let i = 0; i <= length * 10; i++) {
    const big = i % 10 === 0, half = i % 5 === 0;
    pen.fillRect(from + i * cm / 10 - (big ? 4 : 2), 0, big ? 8 : 4, tall * (big ? .44 : half ? .36 : .22));
    if (big) pen.fillText(i / 10, i ? from + i * cm / 10 : from + cm * .13, tall * .9);
  } else for (let i = 0; i <= length; i++) {
    const big = i % 5 === 0;
    pen.fillRect(from + i * cm - (big ? 4 : 2), 0, big ? 8 : 4, tall * (big ? .44 : .26));
    if (big) pen.fillText(i, i ? from + i * cm : from + cm * .55, tall * .9);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
async function fishFor(species) {
  if (species === "porcupine") return (await loadReefModels([1]))(1);
  if (species === "clam") return (await loadLife(["clam"]))("clam", { young: true, tint: 1 });
  return (await loadLife(["goatfish"]))("goatfish");
}
// The clam's place: a pool of clear water, a broad lumpy rock with a hollow in it, pink crusts and small stones about.
function hollow(scene, long) {
  const b = pieces(), sea = paint.okinawa, look = paint.okinawaHands4.lens, top = 1.42, clear = look.bowl, deep = look.bowlLow;
  const rise = (x, z) => { const far = Math.hypot(x / long, z * 1.2 / long); return .13 * smooth((far - .75) / .5) * (.4 + Math.sin(x * 2.3 + z) * .6 + Math.sin(x * 4.1 - z * 3.1) * .35); };
  // The far wall of the pool, clear above and deeper below.
  b.add(new T.PlaneGeometry(40, 5, 1, 8), (p, c) => c.set(clear).lerp(colour(deep), clamp(.5 - p.y / 5, 0, 1)), put(0, top - 2.5, -3));
  for (let i = 0; i < 26; i++) { const x = (i / 25 - .5) * 13; b.add(rough(new T.IcosahedronGeometry(.42 + .3 * seed(i * 3.1), 1), .16, i), colour(deep).lerp(colour(sea.stones[1]), .3 + .12 * seed(i)).getHex(), put(x, -.35 + .3 * seed(i * 1.7), -2.3 - .4 * seed(i * 5), i, i * 2)); }
  const rock = new T.BoxGeometry(14, 1.5, 2.6, 56, 6, 10), at = rock.attributes.position;
  for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i), n = Math.round(x * 8) * 7 + Math.round(y * 8) * 13 + Math.round(z * 8) * 29, low = .75 - y; at.setXYZ(i, x + (low ? .07 * (seed(n) - .5) : 0), y + rise(x, z) * (low ? .7 : 1), z - (z > 1.2 ? .14 * seed(n * 1.3) + .12 * smooth(1 - low / .3) : 0)); }
  b.add(rock, (p, c) => c.set(sea.stones[p.y > .55 ? 0 : 1]).lerp(colour(sea.sand), p.y > .55 ? .24 : .05).multiplyScalar(.95 + .08 * seed(Math.round(p.x * 6) + Math.round(p.y * 9) * 5)), put(0, -.75, 0));
  b.add(new T.CircleGeometry(1, 26).rotateX(-Math.PI / 2), sea.stones[1], put(0, .012, 0, 0, 0, 0, long * .56, 1, long * .42));
  b.add(new T.TorusGeometry(1, .2, 6, 26).rotateX(Math.PI / 2), (p, c) => c.set(sea.stones[0]).lerp(colour(sea.sand), .3 + .2 * seed(Math.round(p.x * 5))), put(0, -.005, 0, 0, 0, 0, long * .58, .34, long * .44));
  for (let i = 0; i < 22; i++) { const x = (seed(i * 3.7) - .5) * 9, z = 1 - 1.8 * seed(i * 5.3), size = .1 + .12 * seed(i); if (Math.hypot(x / long, z / long) > .95) b.add(new T.CylinderGeometry(size, size * 1.12, .03, 13), look.algae[i % 3], put(x, rise(x, z) + .012, z)); }
  for (let i = 0; i < 13; i++) { const x = (i / 12 - .5) * 9.4 + .2 * seed(i), z = -.5 - .5 * seed(i * 7); if (Math.abs(x) > long * .75) stone(b, x, rise(x, z) + .04, z, .12 + .14 * seed(i * 2.3), sea.stones, i, .7); }
  b.add(new T.PlaneGeometry(40, 8), sea.sand, put(0, -5.4, 1));
  for (let i = 0; i < 12; i++) stone(b, (i / 11 - .5) * 9 + .3 * seed(i * 3), -1.5 - .35 * seed(i * 2.2), 1.5, .3 + .3 * seed(i * 4.1), sea.stones, i);
  scene.add(b.mesh({ flatShading: true }));
  // The face of the water: a pale line, and a thin veil in front of all that lies under it.
  const water = new T.Mesh(new T.PlaneGeometry(40, 12).translate(0, -6, 0), new T.MeshBasicMaterial({ color: LOOK.tub.water, transparent: true, opacity: .1, depthWrite: false })), line = new T.Mesh(new T.PlaneGeometry(40, .035), new T.MeshBasicMaterial({ color: LOOK.tub.rim, transparent: true, opacity: .9 }));
  water.position.set(0, top, 1.9);
  line.position.set(0, top, 1.91);
  scene.add(water, line);
}

export async function open(host, { reduced = false, again = false, onDone, onLeave, species = "goatfish", cm: given, audio } = {}) {
  const stage = await handStage(host, { name: "재고 적기", reduced, onLeave, audio, pitch: .13, flat: true });
  const { scene } = stage, clam = species === "clam", { cm: CM, length } = clam ? CLAM : FISH, cm = given ?? (clam ? 2.5 : sizeOfDay(species)), long = cm * CM, name = names[species] ?? names.goatfish;
  scene.background = colour(paint.sky);
  stage.light(paint.okinawa.sky, paint.okinawa.bounce, paint.okinawa.sun);
  const node = await fishFor(species);
  if (stage.closed) return { close() {} };

  // ---- The place: a broad flat stone on the beach; the pale sea, the weir and the sky behind ----
  const far = pieces(), tub = LOOK.tub, sea = paint.okinawa;
  const band = (from, to, hex, z) => far.add(new T.PlaneGeometry(40, to - from), hex, put(0, (from + to) / 2, z));
  band(3.1, 12, paint.sky, -14);
  for (const [x, y, w] of [[-1.3, 4.1, 1.1], [-.8, 4.24, .8], [1.5, 4.6, 1.3], [2.1, 4.75, .8]]) far.add(new T.CircleGeometry(.5, 14), sea.foam, put(x, y, -13.9, 0, 0, 0, w, w * .34, 1));
  band(2.5, 3.1, sea.depths[4][1], -13.8);
  band(1.3, 2.51, sea.depths[3][1], -13.7);
  band(.5, 1.31, sea.depths[2][1], -13.6);
  band(-.1, .52, sea.depths[1][1], -13.5);
  band(-.12, -.06, sea.foam, -13.4);
  band(-9, -.1, sea.sand, -13.3);
  // The weir, a low dark line of piled stones across the shallows.
  for (let i = 0; i < 34; i++) stone(far, -3.3 + i * .2, 1.98 + .1 * Math.cos((i - 17) / 10) + .03 * seed(i), -13, .2 + .05 * seed(i * 3), sea.stones, i, .7);
  scene.add(far.mesh({ flatShading: true }));
  const rock = pieces(), behind = scene.children.length;
  rock.add(new T.BoxGeometry(5.4, 1.15, 2.5, 6, 2, 2), (p, c) => c.set(p.y > -.12 ? sea.stones[0] : sea.stones[1]).multiplyScalar(.97 + .05 * seed(Math.round(p.x * 3) + Math.round(p.y * 5))), put(0, -.6, 0));
  for (let i = 0; i < 9; i++) stone(rock, -3 + i * .74 + .3 * seed(i), -1.3 - .5 * seed(i * 2.2), 1.4, .34 + .3 * seed(i * 4.1), sea.stones, i);
  scene.add(rock.mesh());

  // ---- The tub ----
  const wide = 3.02, tall = 1.72, deep = 1.5, level = 1.5;
  const back = pieces();
  back.add(new T.PlaneGeometry(wide, level), (p, c) => c.set(tub.back).lerp(colour(tub.water), 1 - p.y / level), put(0, level / 2, -deep / 2));
  back.add(new T.PlaneGeometry(wide, deep), tub.floor, put(0, .03, 0, -Math.PI / 2));
  scene.add(back.mesh());
  const clear = (hex, opacity, geometry, matrix, order) => {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: hex, transparent: true, opacity, depthWrite: false }));
    mesh.applyMatrix4(matrix);
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  clear(tub.glass, .34, new T.PlaneGeometry(wide, deep), put(0, level, 0, -Math.PI / 2), 2);
  clear(tub.water, .12, new T.PlaneGeometry(wide, level), put(0, level / 2, deep / 2), 3);
  clear(tub.rim, .3, new T.PlaneGeometry(.13, 1.15), put(-1.22, .82, deep / 2 + .02, 0, 0, -.16), 4);
  clear(tub.rim, .22, new T.PlaneGeometry(.06, .8), put(-1.02, .82, deep / 2 + .02, 0, 0, -.16), 4);
  const rim = pieces(), bar = .05;
  for (const z of [-deep / 2, deep / 2]) for (const [x, y, w, h] of [[0, tall, wide + bar * 2, bar * 1.5], [0, .03, wide + bar * 2, bar], [-wide / 2, tall / 2, bar, tall], [wide / 2, tall / 2, bar, tall]]) rim.add(new T.BoxGeometry(w, h, bar), tub.rim, put(x, y, z));
  scene.add(rim.mesh({ transparent: true, opacity: .8 }));
  // Bubbles of air at the back of the tub.
  const air = bits(scene, tub.rim, 14, .03, new T.IcosahedronGeometry(1, 0));

  // The clam stays where it lives.
  if (clam) { scene.remove(...scene.children.slice(behind)); hollow(scene, long); }

  // ---- The fish: its side to us, its nose to the left ----
  const fish = new T.Group();
  let step = "nose", carry = null;
  // Each kind of model has its own way of being moved; none of them turns the fish here.
  const move = (dt, time) => {
    // It draws in a little while the ruler comes close, and opens again when all is still.
    if (clam) node.userData.update(dt, carry && step === "nose" && closeness(carry) > .2 || step === "slip" ? { open: mix(node.userData.open, .2, toward(6, dt)) } : "open");
    else if (species === "porcupine") { node.userData.update?.(dt, { phase: "peeking" }); node.rotation.set(0, 0, 0); }
    else node.userData.update?.(dt, "swim");
  };
  move(0, 0);
  node.updateMatrixWorld(true);
  // Its length as it swims: the nose and the end of the tail, taken over a few beats of the tail.
  const span = new T.Box3(), ends = { min: 0, max: 0, y: 0 }, beats = 8;
  for (let i = 0; i < beats; i++) {
    move(.16, i * .16);
    node.updateMatrixWorld(true);
    span.setFromObject(node, true);
    ends.min += span.min.z / beats;
    ends.max += span.max.z / beats;
    ends.y += (span.min.y + span.max.y) / 2 / beats;
  }
  const body = new T.Group(), k = long / (ends.max - ends.min);
  node.position.set(0, -ends.y, -(ends.min + ends.max) / 2);
  body.add(node);
  body.scale.setScalar(k);
  body.rotation.y = -Math.PI / 2;
  // Its longest way lies across already; the lower part of the shell is in the rock.
  if (clam) { node.userData.set(0); node.position.set(0, 0, 0); node.updateMatrixWorld(true); span.setFromObject(node, true); body.rotation.y = 0; body.scale.setScalar(long / (span.max.x - span.min.x)); node.position.x = -(span.min.x + span.max.x) / 2; }
  fish.add(body);
  scene.add(fish);
  const place = { x: 0, y: clam ? -.16 * long : .92 }, pose = { x: 0, y: 0, moving: 0 };
  const nose = () => fish.position.x - long / 2, belly = () => fish.position.y - Math.min(.5, long * (species === "porcupine" ? .34 : .2));

  // ---- The ruler and its slide ----
  const ruler = new T.Group(), look = LOOK.ruler;
  const face = new T.Mesh(new T.PlaneGeometry(LONG + .16, HIGH), new T.MeshBasicMaterial({ map: rulerFace(length, clam) }));
  face.position.set(LONG / 2, -HIGH / 2, .03);
  const board = pieces();
  board.add(new T.BoxGeometry(LONG + .16, HIGH + .05, .05), look.edge, put(LONG / 2, -HIGH / 2 - .025, 0));
  // The line that stands at 0, up to the nose.
  board.add(new T.BoxGeometry(.028, .78, .02), look.zero, put(0, .38, 0));
  board.add(new T.ConeGeometry(.055, .1, 4), look.zero, put(0, .8, 0));
  ruler.add(board.mesh(), face);
  // Its line goes up past the back of the fish, so that the number never lies on its face.
  const reach = species === "porcupine" ? 1.36 : clam ? 1.12 : 1.02;
  const slide = new T.Group(), clip = pieces();
  clip.add(new T.BoxGeometry(.3, HIGH + .16, .06), look.slideEdge, put(0, -HIGH / 2 - .06, .05));
  clip.add(new T.BoxGeometry(.24, HIGH + .1, .06), look.slide, put(0, -HIGH / 2 - .04, .07));
  clip.add(new T.BoxGeometry(.03, reach, .02), look.slideEdge, put(0, reach / 2 - .01, .04));
  for (const x of [-.05, 0, .05]) clip.add(new T.BoxGeometry(.018, .16, .02), look.slideEdge, put(x, -HIGH / 2 - .04, .11));
  slide.add(clip.mesh());
  ruler.add(slide);
  // How long it was in early summer: a bracket under the ruler from 0 to 1.
  const before = pieces(), label = clam ? stage.el("b", "") : null;
  if (clam) {
    for (const [x, y, w, h] of [[.5 * CM, -HIGH - .13, CM, .03], [0, -HIGH - .09, .03, .1], [CM, -HIGH - .09, .03, .1]]) before.add(new T.BoxGeometry(w, h, .02), look.zero, put(x, y, .06));
    ruler.add(before.mesh());
    label.textContent = clamWords.before;
    label.style.cssText = "position:absolute;left:0;top:0;white-space:nowrap;font-size:14px;font-weight:800;line-height:1.2;padding:1px 7px;border-radius:9px;background:var(--paper)";
  }
  ruler.position.z = 2.4;
  scene.add(ruler);

  // ---- The work ----
  const under = () => ({ x: nose(), y: clam ? .02 : Math.max(.32, belly() - .1) });
  const start = clam ? { x: -1.36, y: -.4 } : { x: -1.16, y: -.3 }; // high enough that a phone lying down shows its numbers
  carry = newCarry(start, under(), RULER.near * FISH.cm * 1.25);
  let mark = null, held = false, ended = 0, sent = false, sparkle = 0;
  const number = stage.el("output", "hands-number");
  number.hidden = true;
  const point = hand => stage.onto(hand.x, hand.y, "z", ruler.position.z);
  const least = () => Math.max(RULER.near * FISH.cm, 26 / stage.unit), steps = x => Math.round(x / CM * (clam ? 10 : 1));
  const slideAt = () => mark ? mark.x : .4;
  const screen = (x, y) => stage.project(x, y, ruler.position.z);
  const askNose = () => { stage.say((clam ? clamWords : words).nose); stage.hint(() => screen(ruler.position.x + .6, ruler.position.y - .2), () => screen(under().x + .6, under().y - .2)); };
  const askTail = () => { stage.say((clam ? clamWords : words).tail); stage.hint(() => screen(ruler.position.x + slideAt(), ruler.position.y - .2), () => screen(ruler.position.x + long, ruler.position.y - .2)); };
  function finish() {
    step = "done";
    held = false;
    ended = 0;
    number.textContent = cm + "cm";
    number.classList.add("good");
    stage.say(words.done(name, cm), true);
    stage.hint(null);
    stage.cue("free", .8);
  }
  const game = {
    take(hand) {
      const p = point(hand);
      if (step === "nose") {
        // Anywhere on the ruler, and a finger's width about it.
        const room = Math.max(.22, 30 / stage.unit), dx = p.x - ruler.position.x, dy = p.y - ruler.position.y;
        if (dx < -room || dx > LONG + room || dy > .3 + room || dy < -HIGH - room) return;
        held = true;
        carryTake(carry, p);
        stage.cue("grab");
      } else if (step === "tail") {
        // The slide goes along the ruler only: it is taken wherever it can be reached.
        if (Math.abs(p.x - ruler.position.x - mark.x) > Math.max(.4, 52 / stage.unit) || p.y < ruler.position.y - 1.1 || p.y > ruler.position.y + 1.4) return;
        held = true;
        carryTake(mark, { x: p.x - ruler.position.x });
        stage.cue("grab");
      }
    },
    move(hand) {
      if (!held) return;
      const p = point(hand);
      if (step === "nose") carryTo(carry, p);
      else if (step === "tail") carryTo(mark, { x: Math.max(0, Math.min(LONG, p.x - ruler.position.x + mark.off.x)) - mark.off.x });
    },
    frame(dt, time) {
      const s = sway(time, RULER.gentle * (reduced ? .35 : 1)), calm = toward(8, dt);
      pose.x = mix(pose.x, clam ? 0 : s.x * CM, calm);
      pose.y = mix(pose.y, clam ? 0 : s.y * CM, calm);
      pose.moving = mix(pose.moving, s.moving, calm);
      const joy = step === "done" && !clam ? Math.sin(Math.min(1, ended / .9) * Math.PI) : 0;
      fish.position.set(place.x + pose.x, place.y + pose.y + (reduced ? 0 : joy * .07), 0);
      fish.rotation.z = clam ? 0 : -.04 * pose.moving + (reduced ? 0 : .05 * Math.sin(ended * 16) * joy);
      move(dt * (.55 + .6 * pose.moving), time);
      const { hand } = stage, touch = { held, let: hand.let && letNow, moved: hand.moved, taps: hand.taps };
      letNow = false;
      if (step === "nose") {
        Object.assign(carry.goal, under());
        carry.near = Math.max(RULER.near * FISH.cm * 1.25, 34 / stage.unit);
        const was = closeness(carry);
        if (carryStep(carry, touch, dt)) {
          step = "slip";
          held = false;
          stage.cue("notch", .4);
          stage.say("");
        } else if (closeness(carry) > .25 && was <= .25) stage.cue("taut");
      } else {
        Object.assign(carry.goal, under());
        carryStep(carry, touch, dt);
        if (step === "slip" && Math.hypot(carry.x - carry.goal.x, carry.y - carry.goal.y) < .03) {
          step = "tail";
          mark = newCarry({ x: .4 }, { x: long }, least());
          number.hidden = false;
          askTail();
        }
      }
      ruler.position.x = carry.x;
      ruler.position.y = carry.y;
      if (step === "tail") {
        mark.near = least();
        const was = steps(mark.x);
        if (carryStep(mark, touch, dt)) finish();
        else if (steps(mark.x) !== was && held) stage.audio.tone(420 + 14 * steps(mark.x), 440 + 14 * steps(mark.x), .03, .035);
      } else if (step === "done") {
        carryStep(mark, touch, dt);
        ended += dt;
        if (!sent && ended > 1.6) { sent = true; onDone?.({ cm }); }
      }
      if (stage.closed) return;
      slide.position.x = slideAt();
      if (!number.hidden) {
        const p = screen(ruler.position.x + slideAt(), ruler.position.y + reach - .02);
        if (step !== "done") number.textContent = (clam ? (steps(mark.x) / 10).toFixed(1) : steps(mark.x)) + "cm";
        const half = number.offsetWidth / 2 + 6;
        number.style.left = Math.max(half, Math.min(stage.size.width - half, p.x)) - half + 6 + "px";
        number.style.top = p.y - number.offsetHeight + "px";
      }
      if (label) {
        const p = screen(ruler.position.x + CM / 2, ruler.position.y - HIGH - .2);
        const y = Math.min(p.y, stage.size.height - label.offsetHeight - 4);
        label.style.transform = `translate(${Math.max(8, p.x - label.offsetWidth / 2)}px, ${y}px)`;
      }
      sparkle -= dt;
      if (sparkle < 0 && !reduced) { sparkle = 1.1; air.throw({ x: (Math.random() - .5) * 2.4, y: .2, z: -.5 }, { n: 2, out: .03, up: .5, fall: -.2, life: 2.2, spread: .04 }); }
      air.step(dt);
    },
    drop() { if (held) { held = false; letNow = true; } },
  };
  let letNow = false;
  clam ? stage.look(0, .14, 0, 3.5, 3.1, true) : stage.look(0, .46, 0, 3.5, 3.1, true);
  stage.play(game);
  askNose();
  if (again) stage.hint(null);
  return { close: stage.close, stage, get state() { return { step, carry, mark, cm, held, at: step === "nose" ? screen(ruler.position.x + .8, ruler.position.y - .2) : screen(ruler.position.x + slideAt(), ruler.position.y - .2), to: step === "nose" ? screen(under().x + .8, under().y - .2) : screen(ruler.position.x + long, ruler.position.y - .2) }; } };
}
