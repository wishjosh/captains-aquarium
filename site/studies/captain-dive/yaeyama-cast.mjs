// Who and what is about in the weir besides the captain: the animals drawn from the rules of yaeyama-habits.mjs,
// Nagi, and the few things a scene needs (the mark on the floor, the wrapping bubble, the sand a goatfish stirs up, the bowl).
import { T, LOOK } from "./yaeyama-view.mjs?v=kid72";
import { loadReefModels } from "./reef-fish.mjs?v=kid72";
import { reefSizes } from "./reef-size.mjs?v=kid72";
import { createCoastalSchool } from "../faceted-habitat/coastal-fish-school.mjs?v=kid72";
import { createTurtle } from "./far-turtle.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";
import { makeBreath } from "./reef-world.mjs?v=kid72";
import { headingTo, turnRound, TURN } from "./yaeyama-heed.mjs?v=kid72";
import { loadLife } from "./yaeyama-life.mjs?v=kid72";
import { bottom, depthAt, solids, FISH, NOOKS, PLACES, POOL, POSTS, TIDE, fishAt, seed } from "./yaeyama-sea.mjs?v=kid72";
import * as H from "./yaeyama-habits.mjs?v=kid72";

export const SHOAL_COUNT = 20;
const TURTLE = 1.55, SHADE = .2;
const face = heading => Math.PI - heading;
// Nagi in the water. As long as the soles are down and the head is out, Nagi stands. Deeper than `float` (up to the neck) the sea holds Nagi up:
// its face lies about the neck, `neck` above the soles, and the treading feet keep `kick` clear of the sand.
// Down where it is over the head Nagi hangs `over` the floor in a bubble like the captain's.
const NAGI = { float: 1.72, neck: 1.74, kick: .28, over: .25, near: 4.5 };

// The bowl of clear water he holds under the shoal.
function waterBowl() {
  const root = new T.Group(), glass = { color: paint.okinawaEvening.bowl, transparent: true, side: T.DoubleSide };
  const side = new T.Mesh(new T.CylinderGeometry(.78, .56, .28, 20, 1, true), new T.MeshLambertMaterial({ ...glass, opacity: .75 }));
  const foot = new T.Mesh(new T.CircleGeometry(.56, 20).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ ...glass, opacity: .8 }));
  const rim = new T.Mesh(new T.TorusGeometry(.78, .045, 6, 28).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: LOOK.bowlRim }));
  foot.position.y = -.12;
  rim.position.y = .13;
  root.add(side, foot, rim);
  return root;
}

export async function createCast(view, snapper) {
  const { scene } = view;
  const [makeReef, makeLife] = await Promise.all([loadReefModels([1], { sea: true }), loadLife(["goatfish", "cyanea", "nagi", "grandpa", "linckia", "rabbitfishShoal", "clam"])]);
  const add = node => { scene.add(node); return node; };

  // ---- Shadows: one draw for all of them ----
  const shades = new T.InstancedMesh(new T.CircleGeometry(.5, 14).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: SHADE, depthWrite: false }), 40);
  shades.renderOrder = 1;
  shades.frustumCulled = false;
  add(shades);
  const pose = new T.Object3D();
  let shaded = 0;
  function shade(x, z, y, wide, long, heading = 0) {
    if (shaded >= shades.instanceMatrix.count) return;
    const ground = bottom(x, z), up = Math.max(0, y - ground);
    pose.position.set(x + .1 + .25 * up, ground + .035, z - .1 * up);
    pose.rotation.set(0, face(heading), 0);
    pose.scale.set(wide, 1, long);
    pose.updateMatrix();
    shades.setMatrixAt(shaded++, pose.matrix);
  }

  // ---- The animals ----
  const goatNode = add(makeLife("goatfish")), pufferNode = add(makeReef(1)), starNode = add(makeLife("linckia", { size: .95 })), swimmer = createTurtle(T), turtleNode = add(swimmer.root);
  turtleNode.scale.setScalar(TURTLE);
  const goat = H.newGoat(POOL), puffer = H.newPuffer(PLACES.puffer), turtle = H.newTurtleLane(-8.5);
  // The blue devils are drawn together; the first of them is the male.
  const nooks = NOOKS.map((home, index) => ({ rule: H.newNook(home), index })), devils = add(makeLife("cyanea", { count: NOOKS.length }));
  devils.userData.update(0, "hold");
  starNode.position.set(PLACES.star.x, bottom(PLACES.star.x, PLACES.star.z) + .02, PLACES.star.z);
  starNode.rotation.y = .6;
  const damsels = createCoastalSchool(snapper, { kind: "blue", count: FISH.length, time: view.tide }), damselLength = .73 * reefSizes[5].scale;
  add(damsels.group);
  // Seen from above a tail is a thin line. Here it is a little larger about its root, and a clear yellow, so that
  // it can be made out on a phone.
  const tailMesh = damsels.meshes.find(mesh => mesh.name.endsWith(" tail")), tailPart = damsels.validation.definitions.find(part => part.key === "tail");
  let root = -9;
  for (let i = 0; i < tailPart.width; i++) root = Math.max(root, tailPart.data[i * 4 + 2]);
  const tailShape = new T.Matrix4().makeTranslation(0, 0, root).multiply(new T.Matrix4().makeScale(1, 1.6, 1.45)).multiply(new T.Matrix4().makeTranslation(0, 0, -root)), tailAt = new T.Matrix4();
  tailMesh.material.color.set(paint.okinawaLife.coelestisTail);
  let shoal = null;
  const young = add(makeLife("rabbitfishShoal", { count: SHOAL_COUNT, length: .7 }));
  young.userData.update(0, "hold");
  young.visible = false;

  // ---- Nagi ----
  // `gaze`: a place Nagi shows, looked at instead of the captain. `heeds`: in a talk the captain is looked at from further off too.
  const nagi = { node: add(makeLife("nagi")), x: 0, z: 0, heading: 0, home: 0, turning: 0, pose: "stand", gaze: null, heeds: false, body: { x: 0, z: 0, r: .4 } };
  const under = { value: 0 }, breath = makeBubble();
  solids.push(nagi.body);
  view.elder = () => makeLife("grandpa"); // he comes with the first winter night
  nagi.node.traverse(o => { if (o.isMesh) view.wade(o.material, under); });
  // The captain's own bubble once more, about Nagi's head: Nagi is on his skeleton, so its marks lie where his do.
  function makeBubble() {
    const from = scene.children.length, { update } = makeBreath(scene), parts = scene.children.slice(from), { bones } = nagi.node.userData;
    const spot = (bone, ...at) => { const o = new T.Object3D(); nagi.node.updateMatrixWorld(true); o.position.copy(bone.worldToLocal(nagi.node.localToWorld(new T.Vector3(...at).multiplyScalar(nagi.node.userData.height)))); bone.add(o); return o; };
    const one = { bones, equipment: { center: spot(bones.Head, 0, .871, .01), hands: [spot(bones.hand_l, .181, .382, -.014), spot(bones.hand_r, -.181, .382, -.014)] } };
    for (const part of parts) part.visible = false;
    return { parts, show(time) { nagi.node.updateMatrixWorld(true); for (const part of parts) part.visible = true; update(one, { y: -1, air: 1 }, view.camera, time + .9, 1.05, 0, 1); }, hide() { for (const part of parts) part.visible = false; } };
  }
  // `step`: a step of chapter one, or a place of its own.
  function post(step) {
    const at = step.heading === undefined ? POSTS[step] ?? POSTS.pool : step;
    Object.assign(nagi, { x: at.x, z: at.z, heading: at.heading, home: at.heading, turning: 0, gaze: null });
    nagi.body.x = at.x;
    nagi.body.z = at.z;
  }

  // ---- Things ----
  // Where Nagi stands in high water, the water's face closes round in a ring.
  const lap = add(new T.Mesh(new T.RingGeometry(.9, 1, 30).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .6, depthWrite: false })));
  lap.renderOrder = 3;
  lap.visible = false;
  const ring = add(new T.Mesh(new T.RingGeometry(.62, .78, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: LOOK.mark, transparent: true, opacity: .9, depthTest: false, depthWrite: false })));
  ring.renderOrder = 4;
  // The small arrow over it always faces the view.
  const arrow = add(new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0, -.26, 0, .3, .2, 0, -.3, .2, 0], 3)),
    new T.MeshBasicMaterial({ color: LOOK.mark, depthTest: false, depthWrite: false })));
  arrow.renderOrder = 4;
  ring.material.userData.shines = arrow.material.userData.shines = true; // the mark keeps its own light at night
  const film = new T.MeshPhongMaterial({ color: LOOK.bubble, emissive: LOOK.water, emissiveIntensity: .25, shininess: 90, transparent: true, opacity: .32, depthWrite: false });
  const bubble = add(new T.Mesh(new T.SphereGeometry(1, 20, 14), film));
  const rim = new T.Mesh(new T.TorusGeometry(.96, .035, 5, 36), new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .9 }));
  bubble.add(rim);
  bubble.renderOrder = rim.renderOrder = 5;
  bubble.visible = false;
  const cloud = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: LOOK.sand, transparent: true, opacity: .5, depthWrite: false }), 9);
  cloud.renderOrder = 2;
  cloud.frustumCulled = false;
  add(cloud);
  const bowl = add(waterBowl());
  bowl.visible = false;

  const held = { id: null, node: null, t: 0, scale: 0 }; // what is in the bubble
  const nodes = { goatfish: goatNode, porcupine: pufferNode, linckia: starNode, turtle: turtleNode };
  const onScreen = p => Math.abs(p.x - view.centre.x) < 7.5 + (view.size.width > view.size.height ? 6 : 0) && Math.abs(p.z - view.centre.z) < 15;
  const damselAt = FISH.map(() => ({ x: 0, y: 0, z: 0, heading: 0, away: 0 }));

  function drawRules(time, dt, record) {
    // The goatfish: nose down in the sand, or up and still.
    if (held.id !== "goatfish") {
      goatNode.visible = onScreen(goat);
      if (goatNode.visible) {
        const floor = bottom(goat.x, goat.z);
        goatNode.position.set(goat.x, floor + .3 - .06 * goat.down, goat.z);
        goatNode.rotation.set(0, face(goat.heading), 0);
        goatNode.userData.update(dt, goat.mode === "dig" ? "dig" : goat.mode === "look" ? "look" : "swim");
        shade(goat.x, goat.z, floor + .25, .4, 1.35, goat.heading);
      }
    }
    pufferNode.userData.setSwell(puffer.swell);
    if (held.id !== "porcupine") {
      pufferNode.visible = onScreen(puffer);
      if (pufferNode.visible) {
        // Blown up it is a ball, as in Jeju (garden-resident.mjs), and lifts its belly off the sand.
        const k = puffer.swell, y = Math.max(bottom(puffer.x, puffer.z) + .42 + .14 * k, view.level - .42);
        pufferNode.position.set(puffer.x, y + .03 * Math.sin(time * 1.6), puffer.z);
        pufferNode.rotation.set(0, face(puffer.heading), 0);
        pufferNode.userData.update(dt);
        shade(puffer.x, puffer.z, y - .2, .6 + .38 * k, .9 + .15 * k, puffer.heading);
      }
    }
    devils.visible = nooks.some(n => onScreen(n.rule)) || held.id === "cyanea";
    if (devils.visible) {
      devils.userData.update(dt, "hold");
      for (const { rule, index } of nooks) {
        const kept = held.id === "cyanea" && held.index === index, y = bottom(rule.x, rule.z) + .3 + .12 * rule.out;
        if (kept) pose.position.copy(held.at); else pose.position.set(rule.x, y, rule.z);
        pose.rotation.set(0, face(kept ? held.heading + .4 * Math.sin(time * .9) : rule.heading), 0);
        pose.scale.setScalar(kept ? .9 : 1);
        pose.updateMatrix();
        devils.userData.setMatrixAt(index, pose.matrix);
        if (!kept && onScreen(rule)) shade(rule.x, rule.z, y, .3, .8, rule.heading);
      }
      devils.userData.commit();
    }
    FISH.forEach((f, i) => {
      const at = damselAt[i], p = held.id === "coelestis" && held.index === i ? { ...held.at, heading: held.heading } : fishAt(f, time);
      Object.assign(at, p);
      pose.position.set(p.x, p.y + (held.index === i && held.id === "coelestis" ? 0 : view.level * .4), p.z);
      // They lean a little so that the side with the yellow tail shows from above; that tells them from the all-blue ones.
      pose.rotation.set(0, face(p.heading), -.95 * Math.sin(p.heading) + .04 * Math.sin(time * .5 + f.phase));
      pose.scale.setScalar(damselLength * f.size);
      pose.updateMatrix();
      damsels.setMatrixAt(i, pose.matrix);
      tailMesh.setMatrixAt(i, tailAt.multiplyMatrices(pose.matrix, tailShape));
    });
    damsels.commit();
    starNode.visible = onScreen(PLACES.star);
    if (starNode.visible) starNode.userData.update(dt);
    turtleNode.visible = onScreen(turtle);
    if (turtleNode.visible) {
      turtleNode.position.set(turtle.x, view.level + H.TURTLE.y + .05 * Math.sin(time * .8), turtle.z);
      // This model looks along +x.
      turtleNode.rotation.set(0, Math.PI / 2 - turtle.heading, 0);
      swimmer.update(time, dt, { speed: .42 + Math.abs(turtle.pace) / 4, turn: turtle.turn * .5 });
      shade(turtle.x, turtle.z, view.level + H.TURTLE.y, 1.1, 1.5, turtle.heading);
    }
    // The sand it stirs hangs about its head and settles.
    const dust = goatNode.visible && held.id !== "goatfish" ? goat.down : 0;
    cloud.visible = dust > .02;
    if (cloud.visible) {
      const fx = goat.x + Math.sin(goat.heading) * .62, fz = goat.z - Math.cos(goat.heading) * .62, floor = bottom(fx, fz);
      for (let i = 0; i < 9; i++) {
        const t = (time * .55 + i / 9) % 1, a = i * 2.4 + Math.floor(time * .55 + i / 9);
        pose.position.set(fx + Math.cos(a) * (.1 + .42 * t), floor + .06 + .3 * t, fz + Math.sin(a) * (.1 + .36 * t));
        pose.rotation.set(0, a, 0);
        pose.scale.setScalar(dust * (.07 + .17 * t) * Math.min(1, (1 - t) * 3));
        pose.updateMatrix();
        cloud.setMatrixAt(i, pose.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
    }
  }
  // Nagi turns to the captain who comes near or is spoken with, or to what is shown to him, in small steps.
  function drawNagi(captain, time, dt) {
    nagi.node.visible = onScreen(nagi);
    under.value = 0;
    breath.hide();
    if (!nagi.node.visible) return;
    const deep = depthAt(nagi.x, nagi.z, view.level), afloat = deep > NAGI.float, floor = bottom(nagi.x, nagi.z);
    const to = nagi.gaze ? headingTo(nagi, nagi.gaze) : nagi.heeds || Math.hypot(captain.x - nagi.x, captain.z - nagi.z) < NAGI.near ? headingTo(nagi, captain) : nagi.home;
    const gap = turnRound(nagi, to, dt, afloat ? TURN.water : TURN.land);
    nagi.node.position.set(nagi.x, afloat ? Math.max(view.level - NAGI.neck, floor + NAGI.kick) : floor, nagi.z);
    nagi.node.rotation.y = face(nagi.heading);
    nagi.node.userData.update(dt, { pose: nagi.pose, look: -gap * .6, nod: nagi.gaze ? .38 : .12, afloat, steps: !afloat, ground: bottom });
    shade(nagi.x, nagi.z, floor, .7, .7);
    view.stands(1, { x: nagi.x, z: nagi.z, r: .42, h: 1.8 });
  }
  // Over the bowl the shoal comes up with it, and once that is lifted it rides in it.
  let inBowl = 0;
  function drawShoal(time, dt, captain) {
    young.visible = !!shoal && shoal.mode !== "out";
    if (!young.visible) { inBowl = 0; return; }
    young.userData.update(dt, "hold");
    const over = shoal.mode === "over", wide = (over ? .62 : 1.05) * (1 + 1.5 * shoal.split);
    inBowl += ((shoal.lifted ? 1 : over && bowl.visible ? Math.min(1, (bowl.userData.risen ?? 0) * 4) : 0) - inBowl) * (1 - Math.exp(-9 * dt));
    for (let i = 0; i < SHOAL_COUNT; i++) {
      const way = i % 5 === 4 ? -1 : 1, a = i * 2.399 + time * way * (over ? 1.9 : 1.25) * (.8 + .4 * seed(i * 3.1)), r = wide * (.35 + .75 * seed(i * 5.7));
      let x = shoal.x + Math.cos(a) * r, z = shoal.z + Math.sin(a) * r * .8;
      // Round his legs, never through them.
      const d = Math.hypot(x - captain.x, z - captain.z);
      if (d < .42) { x = captain.x + (x - captain.x) / (d || 1) * .42; z = captain.z + (z - captain.z) / (d || 1) * .42; }
      x += (bowl.position.x + (x - shoal.x) * .72 - x) * inBowl;
      z += (bowl.position.z + (z - shoal.z) * .72 - z) * inBowl;
      const deep = depthAt(x, z, view.level), heading = shoal.mode === "in" ? shoal.heading + .3 * Math.sin(a) : Math.atan2(-Math.sin(a) * way, -Math.cos(a) * way);
      const swims = view.level - Math.min(.16 + .1 * seed(i * 7.3), deep * .6);
      pose.position.set(x, swims + Math.max(0, bowl.position.y + .06 - swims) * inBowl, z);
      pose.rotation.set(0, face(heading), 0);
      pose.scale.setScalar((.85 + .3 * seed(i * 9.1)));
      pose.updateMatrix();
      young.userData.setMatrixAt(i, pose.matrix);
    }
    young.userData.commit();
  }

  return {
    goat, puffer, turtle, nooks, nagi, post, damselAt, nodes, turtleNode, ring, bowl, bubble, held, makeLife,
    get shoal() { return shoal; }, set shoal(value) { shoal = value; },
    onScreen,
    // What chapter two adds is drawn along with the rest: `more(shade, time, dt)`.
    more: null,
    // The mark on the floor where the next thing is, with a small arrow over it. `null` puts it away.
    mark(at, time) {
      ring.visible = arrow.visible = !!at;
      if (!at) return;
      const y = Math.max(bottom(at.x, at.z), at.y ?? -9), beat = .5 + .5 * Math.sin(time * 3.2);
      ring.position.set(at.x, y + .05, at.z);
      ring.scale.setScalar((at.wide ?? 1) * (1 + .1 * beat));
      ring.material.opacity = .55 + .35 * beat;
      arrow.position.set(at.x, Math.max(y, view.level) + (at.tall ?? 1.1) + .12 * beat, at.z);
      arrow.quaternion.copy(view.camera.quaternion);
    },
    // Takes an animal into the bubble. Where it hangs is said each frame by `carry`.
    wrap(id, at, extra = {}) {
      Object.assign(held, { id, node: nodes[id] ?? null, index: extra.index ?? -1, heading: at.heading ?? 0, t: 0, scale: 0, at: { x: at.x, y: at.y, z: at.z }, away: 0 });
    },
    carryTo(at, time, dt, size = .82) {
      if (!held.id) return;
      held.t += dt;
      held.scale += ((held.away ? 0 : 1) - held.scale) * (1 - Math.exp(-(held.away ? 6 : 7) * dt));
      const k = 1 - Math.exp(-5 * dt);
      for (const axis of ["x", "y", "z"]) held.at[axis] += (at[axis] - held.at[axis]) * k;
      bubble.visible = held.scale > .03;
      bubble.position.set(held.at.x, held.at.y + .03 * Math.sin(time * 2), held.at.z);
      bubble.scale.setScalar(size * held.scale * (1 + .02 * Math.sin(time * 3)));
      rim.quaternion.copy(view.camera.quaternion);
      if (held.node) {
        held.node.visible = true;
        held.node.position.copy(bubble.position);
        held.node.rotation.set(0, face(held.heading) + .4 * Math.sin(time * .9), 0);
        held.node.userData.update?.(dt);
      }
    },
    drop() {
      bubble.visible = false;
      Object.assign(held, { id: null, node: null, index: -1, scale: 0 });
    },
    // Nagi down in deep water, where the page has hidden the weir and all that lives there: afloat a little over that `floor`, in the bubble,
    // the eyes on `watch`.
    dive(watch, floor, time, dt, nod = 0) {
      const gap = turnRound(nagi, headingTo(nagi, watch), dt, TURN.water);
      nagi.node.visible = true;
      under.value = 1;
      nagi.node.position.set(nagi.x, floor + NAGI.over + .05 * Math.sin(time * .8), nagi.z);
      nagi.node.rotation.set(0, face(nagi.heading), 0);
      nagi.node.userData.update(dt, { pose: nagi.pose, look: -.55 * gap, nod, afloat: true });
      breath.show(time);
    },
    // One step of the animals' rules, then the picture of them.
    step(captain, dt) {
      if (held.id !== "goatfish") H.stepGoat(goat, captain, dt);
      if (held.id !== "porcupine") H.stepPuffer(puffer, captain, dt);
      else puffer.swell *= Math.exp(-3.2 * dt); // in the bubble the last of the water runs out
      for (const n of nooks) if (held.id !== "cyanea" || held.index !== n.index) H.stepNook(n.rule, captain, dt);
      H.stepTurtleLane(turtle, captain, dt);
    },
    draw(captain, time, dt) {
      shaded = 0;
      drawRules(time, dt);
      drawShoal(time, dt, captain);
      drawNagi(captain, time, dt);
      lap.visible = nagi.node.visible && view.level > TIDE.evening && depthAt(nagi.x, nagi.z, view.level) > .3;
      if (lap.visible) {
        const t = time * .45 % 1;
        lap.position.set(nagi.x, view.level + .03, nagi.z);
        lap.scale.setScalar(.45 + .5 * t);
        lap.material.opacity = .75 * (1 - t);
      }
      this.more?.(shade, time, dt);
      shades.count = shaded;
      shades.instanceMatrix.needsUpdate = true;
    },
  };
}
