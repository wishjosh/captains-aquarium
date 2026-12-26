// The Yaeyama trial page: one piece of the lagoon behind the weir at low tide, to look at and
// to go about in. The captain walks where the water is shallow and swims where it is deep.
// Nothing is collected, said or saved, and Jeju's records are not touched.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid49";
import { createView, T, LOOK } from "./yaeyama-view.mjs?v=kid49";
import { makeBreath } from "./reef-world.mjs?v=kid49";
import { KidCaptain, Carry } from "./kid-captain.mjs?v=kid49";
import { dropBrace } from "./kid-brace.mjs?v=kid49";
import { dropGuard } from "./kid-guard.mjs?v=kid49";
import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid49";
import { LandCaptain } from "./harbor-captain.mjs?v=kid49";
import { walk, drawn, newWalker, walkIntent, WALK } from "./harbor-rules.mjs?v=kid49";
import { STICK_RANGE, stickAxes } from "./reef-controls.mjs?v=kid49";
import { loadReefModels } from "./reef-fish.mjs?v=kid49";
import { reefSizes } from "./reef-size.mjs?v=kid49";
import { createCoastalSchool } from "../faceted-habitat/coastal-fish-school.mjs?v=kid49";
import { START, FISH, SWIM, bottom, depthAt, keepClear, afloat, newFloater, swim, swum, fishAt, blocked } from "./yaeyama-sea.mjs?v=kid49";

const $ = id => document.getElementById(id);
const canvas = $("water"), stick = $("stick");
const rigFile = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid49";
const query = new URLSearchParams(location.search);
const smooth = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

const view = createView(canvas);
const loader = new GLTFLoader();
const [asset, makeFish, snapper] = await Promise.all([
  loader.loadAsync(new URL(rigFile, import.meta.url).href),
  loadReefModels([1], { sea: true }),
  loader.loadAsync(new URL("../faceted-habitat/assets/RedSnapper-source.glb", import.meta.url).href),
]);
// One captain, drawn by the walker's clips on shallow ground and the swimmer's in deep water.
const rig = new KidCaptain(asset, view.scene), land = new LandCaptain(asset, view.scene, rig);
const before = view.scene.children.length, helmet = makeBreath(view.scene), helmetParts = view.scene.children.slice(before);
const blob = new T.Mesh(new T.CircleGeometry(.6, 20).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: .26, depthWrite: false }));
blob.renderOrder = 1;
view.scene.add(blob);
// The damselfish are one shoal: their swim is baked once and all of them are drawn together,
// with no skeleton each. The two porcupinefish are the game's own models.
const damsels = FISH.filter(f => f.id === 5), puffers = FISH.filter(f => f.id === 1).map(f => {
  const node = makeFish(1);
  view.scene.add(node);
  return { f, node };
});
const school = createCoastalSchool(snapper, { kind: "blue", count: damsels.length, time: view.tide });
view.scene.add(school.group);
const fishPose = new T.Object3D(), damselLength = .81 * reefSizes[5].scale;

// ---- Walking or swimming ----
let walker = newWalker(START.x, START.z, START.heading), floater = null;
// The swimmer's clip stopped: the rig then takes its next clip as a change and eases into it.
const stopped = { getClip: () => ({ name: "Stand" }), stop() {} };
const held = rig.pose.map(j => ({ bone: j.bone, position: new T.Vector3(), quaternion: new T.Quaternion() }));
const rootY = new Carry(SWIM.change);
let changeAge = 9, bubble = 0, switched = false;
function toSwim() {
  floater = Object.assign(newFloater(walker.x, walker.z, walker.heading, walker.vx * .6, walker.vz * .6),
    { carry: walker.carry, fromX: walker.fromX, fromZ: walker.fromZ, fromHeading: walker.fromHeading });
  for (const action of Object.values(land.actions)) action.setEffectiveWeight(0);
  rig.action = stopped;
  rig.lastName = undefined;
  changeAge = 0;
  switched = true;
}
function toWalk() {
  const speed = Math.hypot(floater.vx, floater.vz), k = speed > 2.2 ? 2.2 / speed : 1;
  walker = Object.assign(newWalker(floater.x, floater.z, floater.heading),
    { vx: floater.vx * k, vz: floater.vz * k, carry: floater.carry, fromX: floater.fromX, fromZ: floater.fromZ, fromHeading: floater.fromHeading });
  floater = null;
  // Take the swimmer's layers off and keep the pose he had, to ease out of it into the walk.
  dropGuard(rig);
  dropBrace(rig);
  rig.body.restore();
  rig.action?.stop();
  rig.action = stopped;
  for (const j of held) { j.position.copy(j.bone.position); j.quaternion.copy(j.bone.quaternion); }
  changeAge = 0;
  switched = true;
}
function place(x, z, heading = 0) {
  const p = { x, z };
  keepClear(p);
  walker = newWalker(p.x, p.z, heading);
  floater = null;
  if (afloat(false, depthAt(p.x, p.z))) toSwim();
  changeAge = 9;
  placed = false;
}

// ---- The stick: the same pad, travel and dead centre as in the Jeju sea ----
let stickTouch = null;
const keys = new Set();
function dropStick() {
  if (stickTouch && canvas.hasPointerCapture(stickTouch.id)) canvas.releasePointerCapture(stickTouch.id);
  stickTouch = null;
  stick.hidden = true;
  stick.firstElementChild.style.transform = "";
}
function moveStick(e) {
  if (stickTouch?.id !== e.pointerId) return;
  stickTouch.dx = e.clientX - stickTouch.x;
  stickTouch.dy = e.clientY - stickTouch.y;
  const { x, z } = stickAxes(stickTouch.dx, stickTouch.dy);
  stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
}
canvas.addEventListener("pointerdown", e => {
  if (stickTouch || e.button !== 0) return;
  e.preventDefault();
  stickTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  canvas.setPointerCapture(e.pointerId);
  const inset = 74;
  stick.style.left = Math.max(inset, Math.min(canvas.clientWidth - inset, e.clientX)) + "px";
  stick.style.top = Math.max(inset, Math.min(canvas.clientHeight - inset, e.clientY)) + "px";
  stick.hidden = false;
  moveStick(e);
});
canvas.addEventListener("pointermove", moveStick);
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(event, e => { if (stickTouch?.id === e.pointerId) dropStick(); });
canvas.addEventListener("contextmenu", e => e.preventDefault());
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
document.addEventListener("keydown", e => { if (arrows[e.code]) { e.preventDefault(); keys.add(e.code); } });
document.addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => { keys.clear(); if (stickTouch) dropStick(); });
function pad() {
  if (stickTouch) return [stickTouch.dx, stickTouch.dy];
  let x = 0, z = 0;
  for (const code of keys) { x += arrows[code][0]; z += arrows[code][1]; }
  const reach = Math.hypot(x, z) || 1;
  return [x / reach * STICK_RANGE, z / reach * STICK_RANGE];
}

// ---- One frame ----
let time = 0, last = 0, placed = false;
const pose = { x: 0, z: 0, heading: 0, phase: 0, moving: 0, jog: 0 }, actor = {}, lead = { x: 0, z: 0 }, eyeOn = { x: 0, z: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
  last = now;
  time += dt;
  const [dx, dy] = pad();
  if (floater) {
    swim(floater, walkIntent(dx, dy, floater.cruise > .05), dt);
    if (!afloat(true, depthAt(floater.x, floater.z))) toWalk();
  } else {
    // Wading slows the legs: ankle deep hardly at all, waist deep to a push.
    const wade = Math.min(1, depthAt(walker.x, walker.z) / .9);
    walk(walker, walkIntent(dx, dy, walker.walking), dt, { clear: keepClear, run: WALK.run * (1 - .45 * wade) });
    if (afloat(false, depthAt(walker.x, walker.z))) toSwim();
  }
  changeAge += dt;
  const at = floater ? swum(floater) : drawn(walker), ground = bottom(at.x, at.z);
  let y;
  lead.x = lead.z = 0;
  if (floater) {
    Object.assign(actor, floater, at, { air: 1, pose: 1, deck: false });
    rig.draw(actor, time, dt, 1, 0);
    if (changeAge < SWIM.change) rig.duration = Math.max(rig.duration, SWIM.change);
    y = floater.y;
    // The view goes at his even pace, not at each stroke's surge.
    const s = floater.stroke;
    if (s?.gain > 0) {
      const glide = 1 - smooth(Math.min(1, s.glide / GLIDE)), ahead = strokeLead(s) * glide;
      lead.x = floater.vx / s.gain * glide * ahead;
      lead.z = floater.vz / s.gain * glide * ahead;
    }
  } else {
    Object.assign(pose, at, { phase: walker.phase, moving: walker.moving, jog: walker.jog, snap: !placed });
    land.draw(pose, time);
    if (changeAge < SWIM.change) {
      const keep = 1 - smooth(changeAge / SWIM.change);
      for (const j of held) { j.bone.position.lerp(j.position, keep); j.bone.quaternion.slerp(j.quaternion, keep); }
    }
    y = ground + rig.root.position.y;
  }
  // His height changes over a moment when he starts or stops swimming; the view does not rise or sink with it.
  rig.root.position.y = rootY.step(y, dt, switched && placed);
  switched = false;
  rig.root.updateMatrixWorld(true);
  const lift = Math.max(0, rig.root.position.y - ground);
  blob.position.set(at.x + .2 + .3 * lift, ground + .03, at.z - .08 - .12 * lift);
  blob.material.opacity = .26 * (1 - .35 * Math.min(1, lift / 2));
  eyeOn.x = at.x - lead.x;
  eyeOn.z = at.z - lead.z;
  view.follow(eyeOn, dt, !placed);
  // The breath bubble is for swimming: with his head in the air there is none.
  bubble += ((floater ? 1 : 0) - bubble) * (1 - Math.exp(-(floater ? 9 : 14) * dt));
  const shown = bubble > .03;
  if (shown) {
    for (const part of helmetParts) part.visible = true;
    helmet.update(rig, { y: -1, air: 1 }, view.camera, time, bubble, 0, 1);
  } else for (const part of helmetParts) part.visible = false;
  stick.classList.toggle("swimming", !!floater);
  damsels.forEach((f, i) => {
    const p = fishAt(f, time);
    fishPose.position.set(p.x, p.y, p.z);
    fishPose.rotation.set(0, Math.PI - p.heading, .04 * Math.sin(time * .5 + f.phase));
    fishPose.scale.setScalar(damselLength * f.size);
    fishPose.updateMatrix();
    school.setMatrixAt(i, fishPose.matrix);
  });
  school.commit();
  for (const { f, node } of puffers) {
    const p = fishAt(f, time);
    // Out of the picture a fish neither moves its bones nor is drawn.
    node.visible = Math.abs(p.x - view.centre.x) < 8 && Math.abs(p.z - view.centre.z) < 17;
    if (!node.visible) continue;
    node.position.set(p.x, p.y, p.z);
    node.rotation.y = Math.PI - p.heading;
    node.userData.update?.(dt);
  }
  placed = true;
  view.draw(time);
}
// `?at=x,z[,heading]` puts the captain somewhere else, for pictures.
if (query.get("at")) place(...query.get("at").split(",").map(Number));
$("loading").hidden = true;
requestAnimationFrame(frame);

// What the checks read.
window.__y = {
  view, rig, place, blocked,
  get player() { return floater ?? walker; },
  get mode() { return floater ? "swim" : "walk"; },
  get time() { return time; },
  get info() { return view.renderer.info.render; },
  get eye() { const q = view.camera.quaternion, c = view.centre; return { x: c.x, y: c.y, z: c.z, q: [q.x, q.y, q.z, q.w], top: view.camera.top, zoom: view.camera.zoom }; },
  get body() { return { y: rig.root.position.y, heading: (floater ?? walker).heading }; },
};
