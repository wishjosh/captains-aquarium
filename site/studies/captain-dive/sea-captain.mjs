// The captain in a shallow sea: he wades where the water is low and swims where it is deep. One body, drawn by the walker's clips on
// shallow ground and the swimmer's in deep water. The page says what ground he is on and where the thumb is; this moves and draws him
// and takes the view along.
import { T, VIEW } from "./yaeyama-view.mjs?v=kid78";
import { makeBreath } from "./reef-world.mjs?v=kid78";
import { KidCaptain, Carry } from "./kid-captain.mjs?v=kid78";
import { dropBrace } from "./kid-brace.mjs?v=kid78";
import { dropGuard } from "./kid-guard.mjs?v=kid78";
import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid78";
import { LandCaptain } from "./harbor-captain.mjs?v=kid78";
import { walk, drawn, newWalker, walkIntent, WALK } from "./harbor-rules.mjs?v=kid78";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid78";
import { SWIM, swum, wadingOut } from "./yaeyama-sea.mjs?v=kid78";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// His shadow on the floor and, with `foam` given, the rings his legs leave on the water's face as he wades: one mesh, one draw.
// The material keeps the shadow's colour, by which the night knows it; the rings carry theirs in the corners, over it.
const RINGS = Object.freeze({ count: 3, sides: 26, life: 1.15, from: .3, grow: .62, alpha: .78, wide: .1 });
function footShade(shade, foam) {
  const count = foam ? RINGS.count : 0, sides = RINGS.sides, spots = 21 + count * (sides + 1) * 2;
  const at = new Float32Array(spots * 3), tint = new Float32Array(spots * 4).fill(1), index = [];
  const dark = new T.Color(shade), light = new T.Color(foam ?? shade), over = [light.r / dark.r, light.g / dark.g, light.b / dark.b, 0];
  for (let i = 0; i < 20; i++) index.push(0, 1 + (i + 1) % 20, 1 + i);
  for (let r = 0; r < count; r++) for (let i = 0; i <= sides; i++) {
    const n = 21 + (r * (sides + 1) + i) * 2;
    tint.set(over, n * 4); tint.set(over, n * 4 + 4);
    if (i < sides) index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  const geometry = new T.BufferGeometry().setIndex(index).setAttribute("position", new T.BufferAttribute(at, 3)).setAttribute("color", new T.BufferAttribute(tint, 4));
  const material = new T.MeshBasicMaterial({ color: shade, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true });
  // By a lamp the night takes its shadows away; the rings are none.
  material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace("#include <premultiplied_alpha_fragment>", "if (vColor.r > 1.01) gl_FragColor.a = vColor.a;\n#include <premultiplied_alpha_fragment>");
  };
  material.customProgramCacheKey = () => "foot-shade";
  const mesh = new T.Mesh(geometry, material), rings = Array.from({ length: count }, () => ({ x: 0, z: 0, age: 9, much: 0 }));
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  let step = 0, next = 0;
  return {
    mesh,
    // `alpha`: of the shadow. `wade`: { step, depth, x, z } while he walks in water, `level` its face; null when he does not.
    draw(x, y, z, alpha, dt, level, wade) {
      for (let i = 0; i < 21; i++) {
        const a = i / 20 * Math.PI * 2, r = i ? .6 : 0;
        at[i * 3] = x + r * Math.cos(a); at[i * 3 + 1] = y; at[i * 3 + 2] = z + r * Math.sin(a);
        tint[i * 4 + 3] = alpha;
      }
      if (wade && wade.step !== step && count) {
        Object.assign(rings[next], { x: wade.x, z: wade.z, age: 0, much: smooth((wade.depth - .05) / .12) });
        next = (next + 1) % count;
      }
      if (wade) step = wade.step;
      for (const [r, ring] of rings.entries()) {
        const was = ring.age < RINGS.life;
        ring.age += dt;
        if (!was) continue;
        const t = Math.min(1, ring.age / RINGS.life), out = RINGS.from + RINGS.grow * t, alpha = RINGS.alpha * ring.much * (1 - t);
        for (let i = 0; i <= sides; i++) for (const k of [0, 1]) {
          const n = 21 + (r * (sides + 1) + i) * 2 + k, a = i / sides * Math.PI * 2, wide = out * (k ? 1 : 1 - RINGS.wide);
          at[n * 3] = ring.x + wide * Math.cos(a); at[n * 3 + 1] = level + .03; at[n * 3 + 2] = ring.z + wide * Math.sin(a);
          tint[n * 4 + 3] = alpha;
        }
      }
      geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
    },
  };
}

// When the breath bubble goes on and off: the middle of his head this far above the water. `dry`: so long he has to be still up there.
const BREATH = Object.freeze({ on: .28, off: .36, dry: .5 });
// How far his soles keep off the floor when he stands up in the water: in the shallows he stands on it, in a deep place he hangs over it.
const SOLES = Object.freeze({ stands: .03, hangs: .16 });

// `terrain()`: the ground he is on now, as otherGround of yaeyama-ground.mjs gives it. `shade`: the colour of his shadow.
// `foam`: the colour of the rings about his legs when he wades; without it there are none.
export function seaCaptain(asset, view, { terrain, shade, foam }) {
  // One captain, drawn by the walker's clips on shallow ground and the swimmer's in deep water.
  const rig = new KidCaptain(asset, view.scene), land = new LandCaptain(asset, view.scene, rig);
  const before = view.scene.children.length, helmet = makeBreath(view.scene), helmetParts = view.scene.children.slice(before);
  const blob = footShade(shade, foam);
  view.scene.add(blob.mesh);

  const captain = { x: 0, z: 0, speed: 0, heading: 0 }; // what the animals see of him
  let walker = newWalker(0, 0, 0), floater = null;
  // The swimmer's clip stopped: the rig then takes its next clip as a change and eases into it.
  const stopped = { getClip: () => ({ name: "Stand" }), stop() {} };
  const held = rig.pose.map(j => ({ bone: j.bone, position: new T.Vector3(), quaternion: new T.Quaternion() }));
  const rootY = new Carry(SWIM.change);
  let changeAge = 9, breath = 0, wears = false, dry = 0, switched = false, placed = false, holding = 0, hand = "r", reached = false;
  const point = new T.Vector3(), shoulder = new T.Vector3(), pole = new T.Vector3();
  // The lowest point of his shoes, in the world.
  function soles() {
    const m = rig.mesh.matrixWorld.elements;
    let low = Infinity;
    for (const i of rig.soles) { const p = rig.mesh.getVertexPosition(i, point); low = Math.min(low, m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13]); }
    return low;
  }
  // The bubble is for a face under water. He has it on as he swims off, and takes it off once he has been still with his head out for a
  // moment, or at once when he talks. Where the sea stands far over him he keeps it on.
  function breathes(dt, talking) {
    if (!floater) return dry = 0, false;
    if (terrain().deep) return true;
    const out = rig.equipment.center.getWorldPosition(point).y - view.level > (wears ? BREATH.off : BREATH.on);
    if (floater.stroke && !floater.stroke.released && !floater.held || !out) return dry = 0, true;
    dry += dt;
    return wears && !talking && dry <= BREATH.dry;
  }
  // One hand goes out to the bubble he carries, `at` { x, y, z, size, much }.
  function reachOut(at, dt) {
    holding += ((at?.much ?? 0) - holding) * (1 - Math.exp(-8 * dt));
    if (!at || holding < .02) return;
    const { x, z } = rig.root.position, h = captain.heading, side = (at.x - x) * Math.cos(h) + (at.z - z) * Math.sin(h);
    if (holding < .1) hand = side > 0 ? "r" : "l";
    rig.bones["upperarm_" + hand].getWorldPosition(shoulder);
    // The palm lies on the bubble's skin, on the side toward him.
    point.set(at.x, at.y, at.z).sub(shoulder);
    const far = point.length();
    point.multiplyScalar(Math.max(.05, far - at.size) / far).add(shoulder);
    pole.set(Math.cos(h) * (hand === "r" ? .6 : -.6) - Math.sin(h) * .5, -.9, Math.sin(h) * (hand === "r" ? .6 : -.6) + Math.cos(h) * .5);
    rig.body.reach(hand, point, pole, holding);
    rig.root.updateMatrixWorld(true);
    reached = true;
  }
  function toSwim() {
    floater = Object.assign(terrain().newFloater(walker.x, walker.z, walker.heading, walker.vx * .6, walker.vz * .6, view.level),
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
    hideHandCamera(rig);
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
    terrain().keepClear(p, view.level);
    if (floater) toWalk();
    walker = newWalker(p.x, p.z, heading);
    if (terrain().afloat(false, terrain().depthAt(p.x, p.z, view.level), view.level)) toSwim();
    Object.assign(captain, { x: p.x, z: p.z, speed: 0, heading });
    changeAge = 9;
    placed = false;
  }

  let ahead = VIEW.ahead, aside = 0;
  const pose = { x: 0, z: 0, heading: 0, phase: 0, moving: 0, jog: 0 }, actor = {}, lead = { x: 0, z: 0 }, eyeOn = { x: 0, z: 0 };
  const clear = p => terrain().keepClear(p, view.level);
  function move(dt, [dx, dy]) {
    const ground = terrain();
    if (floater) {
      ground.swim(floater, walkIntent(dx, dy, floater.cruise > .05), dt, view.level);
      // Coming out over a steep edge he is on his feet by the time he is there, and does not slide up on his belly.
      if (!ground.afloat(true, wadingOut(ground, floater, view.level), view.level)) toWalk();
    } else {
      // Wading slows the legs: ankle deep hardly at all, waist deep to a push.
      const wade = Math.min(1, ground.depthAt(walker.x, walker.z, view.level) / .9);
      walk(walker, walkIntent(dx, dy, walker.walking), dt, { clear, run: WALK.run * (1 - .45 * wade) });
      if (ground.afloat(false, wadingOut(ground, walker, view.level), view.level)) toSwim();
    }
    const p = floater ?? walker;
    Object.assign(captain, { x: p.x, z: p.z, heading: p.heading, speed: floater ? Math.hypot(floater.driveX, floater.driveZ) : Math.hypot(walker.vx, walker.vz) });
  }
  // `gesture`: how far he has the camera up. `onLand`: he may take it out standing too. `below`: what he waits for lies this far below
  // him, or null. `sideways`: how far the view stands beside him. `carries`: the bubble with an animal in it, for one hand to go to.
  function draw(time, dt, { gesture, onLand = false, talking = false, below: under = null, sideways = 0, carries = null }) {
    changeAge += dt;
    const at = floater ? swum(floater) : drawn(walker), ground = floater ? terrain().groundUnder(at.x, at.z, view.level) : (terrain().footing ?? terrain().bottom)(at.x, at.z);
    let y;
    lead.x = lead.z = 0;
    if (floater) {
      Object.assign(actor, floater, at, { air: 1, pose: 1, deck: false });
      // Held up by someone or something, he lets his arms rest.
      if (floater.held) Object.assign(actor, { stroke: null, vx: 0, vz: 0 });
      rig.draw(actor, time, dt, 1, 0);
      if (changeAge < SWIM.change) rig.duration = Math.max(rig.duration, SWIM.change);
      y = floater.y;
      // The view goes at his even pace, not at each stroke's surge.
      const s = floater.stroke;
      if (s?.gain > 0) {
        const glide = 1 - smooth(Math.min(1, s.glide / GLIDE)), far = strokeLead(s) * glide;
        lead.x = floater.vx / s.gain * glide * far;
        lead.z = floater.vz / s.gain * glide * far;
      }
    } else {
      Object.assign(pose, at, { phase: walker.phase, moving: walker.moving, jog: walker.jog, snap: !placed });
      if (reached) rig.body.restore();
      land.draw(pose, time);
      if (changeAge < SWIM.change) {
        const keep = 1 - smooth(changeAge / SWIM.change);
        for (const j of held) { j.bone.position.lerp(j.position, keep); j.bone.quaternion.slerp(j.quaternion, keep); }
      }
      y = ground + rig.root.position.y;
    }
    // His height changes over a moment when he starts or stops swimming; the view does not rise or sink with it.
    rig.root.position.y = rootY.step(y, dt, switched && placed);
    switched = reached = false;
    rig.root.updateMatrixWorld(true);
    const lift = Math.max(0, rig.root.position.y - ground);
    // Lying in the water he is clear of the floor. As he stands up in it his legs may be longer than it is deep: he rises as far as his
    // shoes need. Only the picture of him: where he swims stays as it is.
    if (floater || changeAge < SWIM.change) {
      const short = ground + (floater ? terrain().deep ? SOLES.hangs : SOLES.stands : 0) - soles();
      if (short > 0) { rig.root.position.y += short; rig.root.updateMatrixWorld(true); }
    }
    if (floater || onLand) cameraGesture(T, rig, gesture);
    reachOut(carries, dt);
    const depth = floater ? 0 : view.level - ground;
    blob.draw(at.x + .2 + .3 * lift, ground + .03, at.z - .08 - .12 * lift, .26 * (1 - .35 * Math.min(1, lift / 2)), dt, view.level,
      depth > .06 && walker.moving > .3 ? { step: Math.floor(walker.phase * 2), depth, x: at.x, z: at.z } : null);
    aside += (sideways - aside) * (1 - Math.exp(-2 * dt));
    eyeOn.x = at.x - lead.x + aside;
    eyeOn.z = at.z - lead.z;
    // While someone talks the captain stands higher in the picture, clear of the words; and so when what he waits for is below him.
    const below = talking ? null : under;
    ahead += ((below !== null ? .4 - below : talking ? .4 : VIEW.ahead) - ahead) * (1 - Math.exp(-(talking ? 4 : 2) * dt));
    view.follow(eyeOn, dt, !placed, ahead);
    wears = breathes(dt, talking);
    breath += (+wears - breath) * (placed ? 1 - Math.exp(-(floater && wears ? 9 : 14) * dt) : 1);
    if (breath > .03) {
      for (const part of helmetParts) part.visible = true;
      helmet.update(rig, { y: -1, air: 1 }, view.camera, time, breath, 0, 1);
    } else for (const part of helmetParts) part.visible = false;
    placed = true;
  }
  return {
    captain, rig, helmetParts, place, move, draw,
    get swims() { return !!floater; },
    // The one he is now, walker or swimmer.
    get now() { return floater ?? walker; },
    // Turns him toward a place while he holds the camera up.
    face(at, dt) {
      const who = floater ?? walker, to = Math.atan2(at.x - who.x, -(at.z - who.z)), turn = Math.atan2(Math.sin(to - who.heading), Math.cos(to - who.heading));
      who.heading += turn * (1 - Math.exp(-11 * dt));
      if (floater) floater.aim = null;
    },
  };
}
