// The captain in a shallow sea: he wades where the water is low and swims where it is deep. One body, drawn by the walker's clips on
// shallow ground and the swimmer's in deep water. The page says what ground he is on and where the thumb is; this moves and draws him
// and takes the view along.
import { T, VIEW } from "./yaeyama-view.mjs?v=kid62";
import { makeBreath } from "./reef-world.mjs?v=kid62";
import { KidCaptain, Carry } from "./kid-captain.mjs?v=kid62";
import { dropBrace } from "./kid-brace.mjs?v=kid62";
import { dropGuard } from "./kid-guard.mjs?v=kid62";
import { GLIDE, strokeLead } from "./kid-stroke.mjs?v=kid62";
import { LandCaptain } from "./harbor-captain.mjs?v=kid62";
import { walk, drawn, newWalker, walkIntent, WALK } from "./harbor-rules.mjs?v=kid62";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid62";
import { SWIM, afloat, swum } from "./yaeyama-sea.mjs?v=kid62";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// `terrain()`: the ground he is on now, as otherGround of yaeyama-ground.mjs gives it. `shade`: the colour of his shadow.
export function seaCaptain(asset, view, { terrain, shade }) {
  // One captain, drawn by the walker's clips on shallow ground and the swimmer's in deep water.
  const rig = new KidCaptain(asset, view.scene), land = new LandCaptain(asset, view.scene, rig);
  const before = view.scene.children.length, helmet = makeBreath(view.scene), helmetParts = view.scene.children.slice(before);
  const blob = new T.Mesh(new T.CircleGeometry(.6, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: shade, transparent: true, opacity: .26, depthWrite: false }));
  blob.renderOrder = 1;
  view.scene.add(blob);

  const captain = { x: 0, z: 0, speed: 0, heading: 0 }; // what the animals see of him
  let walker = newWalker(0, 0, 0), floater = null;
  // The swimmer's clip stopped: the rig then takes its next clip as a change and eases into it.
  const stopped = { getClip: () => ({ name: "Stand" }), stop() {} };
  const held = rig.pose.map(j => ({ bone: j.bone, position: new T.Vector3(), quaternion: new T.Quaternion() }));
  const rootY = new Carry(SWIM.change);
  let changeAge = 9, breath = 0, switched = false, placed = false;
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
    if (afloat(false, terrain().depthAt(p.x, p.z, view.level))) toSwim();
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
      if (!afloat(true, ground.depthAt(floater.x, floater.z, view.level))) toWalk();
    } else {
      // Wading slows the legs: ankle deep hardly at all, waist deep to a push.
      const wade = Math.min(1, ground.depthAt(walker.x, walker.z, view.level) / .9);
      walk(walker, walkIntent(dx, dy, walker.walking), dt, { clear, run: WALK.run * (1 - .45 * wade) });
      if (afloat(false, ground.depthAt(walker.x, walker.z, view.level))) toSwim();
    }
    const p = floater ?? walker;
    Object.assign(captain, { x: p.x, z: p.z, heading: p.heading, speed: floater ? Math.hypot(floater.driveX, floater.driveZ) : Math.hypot(walker.vx, walker.vz) });
  }
  // `gesture`: how far he has the camera up. `onLand`: he may take it out standing too. `below`: what he waits for lies this far below
  // him, or null. `sideways`: how far the view stands beside him.
  function draw(time, dt, { gesture, onLand = false, talking = false, below: under = null, sideways = 0 }) {
    changeAge += dt;
    const at = floater ? swum(floater) : drawn(walker), ground = floater ? terrain().groundUnder(at.x, at.z, view.level) : terrain().bottom(at.x, at.z);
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
        const glide = 1 - smooth(Math.min(1, s.glide / GLIDE)), far = strokeLead(s) * glide;
        lead.x = floater.vx / s.gain * glide * far;
        lead.z = floater.vz / s.gain * glide * far;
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
    if (floater || onLand) cameraGesture(T, rig, gesture);
    const lift = Math.max(0, rig.root.position.y - ground);
    blob.position.set(at.x + .2 + .3 * lift, ground + .03, at.z - .08 - .12 * lift);
    blob.material.opacity = .26 * (1 - .35 * Math.min(1, lift / 2));
    aside += (sideways - aside) * (1 - Math.exp(-2 * dt));
    eyeOn.x = at.x - lead.x + aside;
    eyeOn.z = at.z - lead.z;
    // While someone talks the captain stands higher in the picture, clear of the words; and so when what he waits for is below him.
    const below = talking ? null : under;
    ahead += ((below !== null ? .4 - below : talking ? .4 : VIEW.ahead) - ahead) * (1 - Math.exp(-(talking ? 4 : 2) * dt));
    view.follow(eyeOn, dt, !placed, ahead);
    // The breath bubble is for swimming: with his head in the air there is none.
    breath += ((floater ? 1 : 0) - breath) * (1 - Math.exp(-(floater ? 9 : 14) * dt));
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
    },
  };
}
