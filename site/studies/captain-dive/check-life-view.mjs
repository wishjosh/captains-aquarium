// The page of the check room that shows one animal, and draws the small pictures of the list. One renderer does both, and goes when the page is closed.
// It keeps nothing and reads no record. The check room holds it in a frame and is handed { show, picture, rest } once it is ready.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid72";
import { animalsOf, bodyOf } from "./check-life.mjs?v=kid72";
import { sceneModule } from "./yaeyama-load.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const $ = id => document.getElementById(id);
const FOV = 24, HIGH = .25, TURN = 1.12, NOTE = 1.6; // the lens of the notebook's pictures, how they stand to it, and how wide they are
const { max, min, tan, atan, PI } = Math, clamp = (v, low, high) => max(low, min(high, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---- What a body is called for with ----
function giveBack(root) {
  root.userData.dispose?.();
  root.traverse(node => {
    if (node !== root) node.userData.dispose?.();
    node.geometry?.dispose();
    for (const material of [node.material ?? []].flat()) { for (const value of Object.values(material)) if (value?.isTexture) value.dispose(); material.dispose(); }
    node.skeleton?.dispose();
    if (node.isInstancedMesh) node.dispose();
  });
}
const kept = new Map();
const kit = {
  T, paint, giveBack,
  mod: file => sceneModule(new URL(file, import.meta.url)),
  glb: file => new GLTFLoader().loadAsync(new URL(file, import.meta.url).href),
  // What is read from a file is read once. A failed call can be made again.
  once(key, load) {
    if (!kept.has(key)) kept.set(key, Promise.resolve().then(load).catch(error => { kept.delete(key); throw error; }));
    return kept.get(key);
  },
};

$("tank").style.background = paint.card.back;
let renderer = null;
function lit() {
  if (renderer) return renderer;
  renderer = new T.WebGLRenderer({ canvas: $("model"), antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  return renderer;
}
function sized(wide, tall, dense) {
  const made = lit(), now = made.getSize(new T.Vector2());
  if (made.getPixelRatio() !== dense) made.setPixelRatio(dense);
  if (now.x !== wide || now.y !== tall) made.setSize(wide, tall, false);
  return made;
}

// ---- The studio: the light of the notebook's pictures ----
function studio(back) {
  const scene = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1), rig = new T.Group();
  sun.position.set(3, 6, 5);
  rig.add(sun, sun.target);
  scene.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), rig);
  scene.background = new T.Color(back ?? paint.card.back);
  return { scene, rig };
}
// How far a body reaches, measured on what is really drawn: some of them are bent in their shaders, where no box of three.js follows.
const GRID = 144;
function reachOf(scene, box, turn, pitch) {
  const made = lit(), gl = made.getContext(), back = scene.background, eye = new T.OrthographicCamera(-1, 1, 1, -1, .01, 100), seen = new Uint8Array(GRID * GRID * 4);
  const middle = box.isEmpty() ? new T.Vector3() : box.getCenter(new T.Vector3()), most = box.isEmpty() ? 1 : max(.05, box.getSize(new T.Vector3()).length() / 2);
  function look(yaw, half, up = 0) {
    eye.left = eye.bottom = -half; eye.right = eye.top = half; eye.near = .01; eye.far = half * 12;
    eye.position.copy(middle).add(new T.Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)).multiplyScalar(half * 6));
    eye.lookAt(middle);
    eye.updateProjectionMatrix();
    made.setViewport(0, 0, GRID, GRID);
    made.render(scene, eye);
    gl.readPixels(0, 0, GRID, GRID, gl.RGBA, gl.UNSIGNED_BYTE, seen);
    let left = GRID, right = -1, low = GRID, high = -1;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (seen[(y * GRID + x) * 4 + 3] > 12) { left = min(left, x); right = max(right, x); low = min(low, y); high = max(high, y); }
    const at = n => (n / GRID * 2 - 1) * half;
    return right < 0 ? null : { left: at(left), right: at(right + 1), low: at(low), high: at(high + 1), cut: left < 1 || low < 1 || right > GRID - 2 || high > GRID - 2 };
  }
  scene.background = null;
  sized(GRID, GRID, 1);
  made.setClearColor(0, 0);
  let half = most * 1.15, wide = most, tall = most;
  // First all of it is found, then its middle, then how far it goes from there on every side.
  for (let i = 0; i < 6; i++) { const all = [look(0, half), look(PI / 2, half)]; if (all.some(one => one?.cut)) half *= 1.7; else break; }
  for (let i = 0; i < 2; i++) {
    const front = look(0, half), side = look(PI / 2, half);
    if (!front || !side) break;
    middle.x += (front.left + front.right) / 2;
    middle.z -= (side.left + side.right) / 2;
    middle.y += (min(front.low, side.low) + max(front.high, side.high)) / 2;
    half = max(front.right - front.left, side.right - side.left, front.high - front.low, side.high - side.low) / 2 * 1.25;
  }
  const round = Array.from({ length: 6 }, (_, i) => look(i * PI / 6, half)).filter(Boolean);
  if (round.length) { wide = max(...round.map(one => max(-one.left, one.right))); tall = max(...round.map(one => max(-one.low, one.high))); }
  const first = look(-turn, half, pitch);
  scene.background = back;
  return { middle, wide, tall, first: first && { wide: max(-first.left, first.right), tall: max(-first.low, first.high) } };
}

// A view: draw(wide, tall, yaw, pitch, dt) on the renderer, and how it first stands. `swing`: how far it may be turned, where only one side is made.
function modelView({ node, run, back, turn = TURN, high = HIGH, ready = 14, view, swing, widest, dispose }) {
  const { scene, rig } = studio(back), lens = new T.PerspectiveCamera(FOV, 1, .05, 100), from = new T.Vector3();
  scene.add(node);
  node.traverse(one => { one.frustumCulled = false; });
  for (let i = 0; i < ready; i++) run(.08);
  scene.updateMatrixWorld(true);
  node.traverse(one => one.skeleton?.update());
  let own, shared, away = 0, yaw = -turn, pitch = atan(high);
  if (view) {
    own = shared = { middle: new T.Vector3(...view.middle) };
    from.set(...view.eye).sub(own.middle);
    away = from.length();
    yaw = -Math.atan2(from.x, from.z);
    pitch = Math.asin(from.y / away);
  } else {
    const reach = () => reachOf(scene, new T.Box3().setFromObject(node), turn, pitch);
    own = shared = reach();
    // The large picture gives all its looks the room of the largest. The small one of the list is filled by its own.
    if (widest) { widest(true); shared = reach(); widest(false); }
  }
  return {
    yaw: view ? yaw : turn, pitch, swing, scene, lens,
    // `close`: only as it first stands, so it may fill the picture.
    draw(w, h, yaw, pitch, dt, close = false) {
      const aspect = w / h, up = tan(FOV / 2 * PI / 180), { middle, wide, tall, first } = close ? own : shared;
      if (dt) run(dt);
      // Leaning over it, its length is seen as its height.
      const rise = tall * Math.cos(pitch) + wide * Math.abs(Math.sin(pitch));
      const far = view ? away * max(1, NOTE / aspect) : close && first ? max(first.wide / (up * aspect), first.tall / up) * 1.12 + wide * .3 : max(wide / (up * aspect), rise / up) * 1.1 + wide * .3;
      rig.rotation.y = -yaw;
      lens.aspect = aspect;
      lens.near = far / 60;
      lens.far = far * 8;
      lens.updateProjectionMatrix();
      lens.position.copy(middle).add(from.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far));
      lens.lookAt(middle);
      lit().render(scene, lens);
    },
    dispose() { dispose?.(); giveBack(node); },
  };
}
// The picture of the notebook for what has no body, taken as sea-studio.mjs takes it, only larger.
function printed(node, wide) {
  const { scene } = studio(node.userData.studio.back), own = node.userData.studio, lens = new T.PerspectiveCamera(FOV, NOTE, .05, 90), canvas = document.createElement("canvas");
  scene.add(node);
  node.rotation.y = own.turn;
  node.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
  lens.position.copy(middle).add(new T.Vector3(0, own.high ?? .28, 1).normalize().multiplyScalar(max(size.x / NOTE, size.y, size.z * .5) * (own.margin ?? 2.75)));
  lens.lookAt(middle);
  canvas.width = wide;
  canvas.height = Math.round(wide / NOTE);
  const made = sized(canvas.width, canvas.height, 1);
  made.render(scene, lens);
  canvas.getContext("2d").drawImage(made.domElement, 0, 0);
  giveBack(node);
  return canvas;
}
/** What to show of an animal: { view }, or { canvas } where the notebook has a picture and no body. */
async function made(stage, id, look, wide) {
  const body = await bodyOf(kit, stage, id, look);
  if (body.print) return { canvas: printed(body.print, wide) };
  if (body.draw) {
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = Math.round(wide / body.ratio);
    body.draw(canvas);
    return { canvas };
  }
  const view = body.deep ? await (await kit.mod("./check-life-deep.mjs?v=kid72")).deepView(kit, lit(), body) : modelView(body);
  await lit().compileAsync?.(view.scene, view.lens).catch(() => {});
  return { view };
}

// ---- The big picture ----
let shown = null, asked = 0, loop = 0, before = 0;
const angle = { yaw: 0, pitch: 0 };
function drop() {
  cancelAnimationFrame(loop);
  shown?.view?.dispose();
  shown = null;
}
function frame(now) {
  loop = requestAnimationFrame(frame);
  // Thirty pictures a second are enough for a body that swims in place.
  if (now - before < 30 || !shown?.view) return;
  const dt = min(.1, (now - before) / 1000), { clientWidth: w, clientHeight: h } = $("tank");
  before = now;
  if (!w || !h) return;
  sized(w, h, min(2, devicePixelRatio || 1));
  shown.view.draw(w, h, angle.yaw, angle.pitch, calm.matches ? 0 : dt);
}
function fitPrint() {
  const paper = $("print"), { clientWidth: w, clientHeight: h } = $("tank");
  if (paper.hidden || !w || !h) return;
  const ratio = paper.width / paper.height, wide = min(w, h * ratio);
  paper.style.width = wide + "px";
  paper.style.height = wide / ratio + "px";
}
addEventListener("resize", fitPrint);

async function open(stage, animal, look) {
  const mine = ++asked, wait = setTimeout(() => { if (mine === asked) $("told").textContent = "모형을 여는 중이에요."; }, 250);
  drop();
  $("told").textContent = "";
  $("model").style.visibility = "hidden";
  $("print").hidden = $("turn-hint").hidden = true;
  $("tank").classList.remove("flat");
  for (const key of $("looks").children) key.setAttribute("aria-pressed", String(key.dataset.look === look));
  try {
    const next = await made(stage, animal.id, look, 1280);
    if (mine !== asked) { next.view?.dispose(); return; }
    shown = next;
    $("told").textContent = "";
    if (next.canvas) {
      const paper = $("print");
      paper.width = next.canvas.width;
      paper.height = next.canvas.height;
      paper.getContext("2d").drawImage(next.canvas, 0, 0);
      paper.hidden = false;
      $("tank").classList.add("flat");
      fitPrint();
    } else {
      Object.assign(angle, { yaw: next.view.yaw, pitch: next.view.pitch });
      before = 0;
      frame(performance.now());
      $("model").style.visibility = "";
      $("turn-hint").hidden = turnedOnce;
      clearTimeout(hintGoes);
      hintGoes = setTimeout(() => { $("turn-hint").hidden = true; }, 4000);
    }
    document.body.dataset.shown = stage + "/" + animal.id + "/" + (look ?? "");
  } catch (error) {
    console.error(error);
    if (mine === asked) $("told").textContent = "모형을 열지 못했어요. ‘처음부터’를 눌러 다시 열어 주세요.";
  } finally { clearTimeout(wait); }
}

// ---- Turning it by hand ----
let turnedOnce = false, hintGoes = 0, hold = null;
function turn(dx, dy) {
  if (!shown?.view) return;
  const { yaw, swing } = shown.view;
  angle.yaw += dx;
  if (swing) angle.yaw = clamp(angle.yaw, yaw - swing, yaw + swing);
  angle.pitch = clamp(angle.pitch + dy, swing ? -.1 : -1.45, swing ? 1 : 1.45);
  turnedOnce = true;
  $("turn-hint").hidden = true;
}
$("tank").addEventListener("pointerdown", event => {
  if (hold || event.button) return;
  hold = { id: event.pointerId, x: event.clientX, y: event.clientY };
  $("tank").setPointerCapture(event.pointerId);
});
$("tank").addEventListener("pointermove", event => {
  if (event.pointerId !== hold?.id) return;
  turn((event.clientX - hold.x) * .011, (event.clientY - hold.y) * .009);
  hold.x = event.clientX;
  hold.y = event.clientY;
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) $("tank").addEventListener(name, event => { if (event.pointerId === hold?.id) hold = null; });
$("tank").addEventListener("keydown", event => {
  const step = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[event.key];
  if (!step) return;
  event.preventDefault();
  turn(...step);
});

// ---- What the check room asks for ----
const find = (stage, id) => animalsOf(stage).find(one => one.id === id);
const room = {
  /** `onMeet` opens the scene where it is met; without it there is no button. */
  show(stage, id, onMeet) {
    const animal = find(stage, id), first = animal.looks[0]?.[0];
    $("life").hidden = false;
    $("name").textContent = animal.name;
    $("latin").textContent = animal.latin ?? "";
    $("unlisted").hidden = animal.noted;
    $("words").replaceChildren(...animal.text.map(line => {
      const row = document.createElement("p"), [label, words] = Array.isArray(line) ? line : ["", line];
      if (label) row.append(Object.assign(document.createElement("b"), { textContent: label }));
      row.append(words);
      return row;
    }));
    $("looks").replaceChildren(...animal.looks.map(([look, label]) => {
      const key = Object.assign(document.createElement("button"), { type: "button", className: "key compact sky", textContent: label });
      key.dataset.look = look;
      key.onclick = () => open(stage, animal, look);
      return key;
    }));
    $("meet").hidden = !onMeet;
    $("meet").onclick = onMeet;
    $("card").scrollTop = 0;
    $("tank").setAttribute("aria-label", animal.name + " 모형. 방향키로 돌려 볼 수 있어요.");
    return open(stage, animal, first);
  },
  /** The small picture of the list: a canvas of its own, wide 320 and tall 200. */
  async picture(stage, id) {
    const canvas = document.createElement("canvas"), animal = find(stage, id);
    canvas.width = 320;
    canvas.height = 200;
    const { view, canvas: sheet } = await made(stage, id, animal.looks[0]?.[0], 320), c = canvas.getContext("2d");
    if (sheet) { const tall = sheet.height * 320 / sheet.width; c.drawImage(sheet, 0, (200 - tall) / 2, 320, tall); }
    else {
      sized(320, 200, 1);
      view.draw(320, 200, view.yaw, view.pitch, .001, true);
      c.drawImage(lit().domElement, 0, 0, 320, 200);
      view.dispose();
    }
    return canvas;
  },
  /** Back to the list: the body goes, the page stays for the small pictures. */
  rest() { asked++; drop(); $("life").hidden = true; },
  /** The page is about to go. */
  close() { room.rest(); renderer?.dispose(); renderer?.forceContextLoss(); renderer = null; },
  get memory() { return renderer ? { ...renderer.info.memory, programs: renderer.info.programs.length } : null; },
};
// Opened by itself, or without the practice stores, it only leads to the check room.
if (!window.captainPractice || !window.frameElement) location.replace("check.html");
else parent.captainCheckLife?.(frameElement, room);
