// What is about in chapter four, drawn from the rules of yaeyama4-habits.mjs: the six of the village and their things, the
// sergeant majors and the boxfish, the frame of plates that stays in the sea, the parrotfish and the circle that is theirs, and
// at night the band of eggs, the foam and the grass that show which way the water runs. Each is fetched when its day comes.
import { T, LOOK } from "./yaeyama-view.mjs?v=kid69";
import { bottom, depthAt, solids, seed } from "./yaeyama-sea.mjs?v=kid69";
import { FRAME, GROUNDS, HEAP, HEAP_STONES, SEAT, TUFTS, VILLAGE, WAITS } from "./yaeyama4-sea.mjs?v=kid69";
import { pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid69";
import { sceneLoadOnce, sceneModule } from "./yaeyama-load.mjs?v=kid69";
import { paint } from "./palette.mjs?v=kid69";
import * as H from "./yaeyama4-habits.mjs?v=kid69";

const face = heading => Math.PI - heading, TAU = Math.PI * 2;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const smooth = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const AWAY = Object.freeze({ x: 99, z: 99, speed: 0 });
const DASHES = 30, GRAINS = 900, PUFFS = 18, FLECKS = 76, BODY = .3, GRIP = .285;

// ---- Things that stand still ----
// The rocks the boxfish goes round, the stone the grandmother sits on with her box of rice cakes, and a shell on the sand.
function shoreThings(village) {
  const b = pieces(), tints = LOOK.stones;
  const rock = (x, z, wide, tall, n) => b.add(new T.DodecahedronGeometry(.5, 1), (p, c) => c.set(tints[n % tints.length]).multiplyScalar(.94 + .1 * seed(Math.round(p.x * 5) + Math.round(p.z * 7) + n)), put(x, bottom(x, z) + tall * .3, z, 0, seed(n * 3) * 6, 0, wide, tall, wide));
  if (!village) {
    rock(HEAP.x, HEAP.z, HEAP.r * 2, (HEAP.top - bottom(HEAP.x, HEAP.z)) * 1.35, 1);
    HEAP_STONES.forEach((s, i) => rock(s.x, s.z, s.s * 1.25, s.s * 1.1, i + 2));
    return b.mesh({ flatShading: true });
  }
  stone(b, SEAT.x - .02, bottom(SEAT.x, SEAT.z) + .15, SEAT.z - .02, .82, tints, 3, .76);
  const box = (x, y, z, w, h, d, tint, turn = 0) => b.add(new T.BoxGeometry(w, h, d), tint, put(x, y, z, 0, turn));
  // The box stands at her right hand, clear of her feet, its long side along the way she sits.
  const { heading } = VILLAGE[0], [ax, az] = [Math.sin(heading), -Math.cos(heading)], beside = (ahead, right) => [SEAT.x + ax * ahead - az * right, SEAT.z + az * ahead + ax * right];
  const [bx, bz] = beside(.24, .95), by = bottom(bx, bz), wood = paint.urchinWork.crate;
  box(bx, by + .1, bz, .62, .2, .46, wood, Math.atan2(-az, ax));
  for (let i = 0; i < 6; i++) { const [x, z] = beside(.06 + .18 * (i % 3), .85 + .19 * Math.floor(i / 3)); b.add(new T.IcosahedronGeometry(.085, 1), i % 2 ? paint.corals[1] : LOOK.grass[2], put(x, by + .22, z)); }
  const child = VILLAGE[3], sx = child.x + Math.sin(child.heading) * .55, sz = child.z - Math.cos(child.heading) * .55;
  b.add(new T.ConeGeometry(.12, .2, 7), paint.corals[1], put(sx, bottom(sx, sz) + .06, sz, 1.3, .4, 0));
  return b.mesh({ flatShading: true });
}
// A basket for the one who walks along the shore. Its origin is the top of the handle, where the hand holds it.
function basket() {
  const b = pieces(), straw = paint.buoy.line;
  b.add(new T.CylinderGeometry(.2, .14, .2, 9, 1, true), straw, put(0, -GRIP, 0));
  b.add(new T.CircleGeometry(.15, 9), straw, put(0, -.08 - GRIP, 0, -Math.PI / 2));
  b.add(new T.TorusGeometry(.19, .022, 4, 12, Math.PI), straw, put(0, .1 - GRIP, 0));
  return b.mesh({ side: T.DoubleSide, flatShading: true });
}
// The frame as it was let down (yaeyama4-plates.mjs): four posts on short legs and three columns of rests, each with its leg in
// the hole of the one under it. Seen from so far a rest is a plain round and the darker star of its grooves.
function plateFrame() {
  const b = pieces(), look = paint.okinawaHands4.plate, w = 1.78, h = 1.26, d = .72, foot = .24, t = .06;
  const bar = (bw, bh, bd, x, y, z, tint = look.frame) => b.add(new T.BoxGeometry(bw, bh, bd), tint, put(x, y, z));
  for (const z of [-d / 2, d / 2]) { bar(w, t, t, 0, foot, z); bar(w, t, t, 0, h, z, look.frameLight); for (const s of [-1, 1]) bar(t, h + .2, t, s * w / 2, h / 2 - .1, z, look.frameLight); }
  for (const s of [-1, 1]) for (const y of [foot, h]) bar(t, t, d, s * w / 2, y, 0);
  bar(w, t, t, 0, h, 0);
  for (const x of [-1, 0, 1]) for (let n = 0; n < 4; n++) {
    const y = foot + .05 + n * .235, turn = x + n * 1.7;
    b.add(new T.CylinderGeometry(.2, .22, .1, 8), look.groove, put(x * .57, y + .06, 0, 0, turn));
    b.add(new T.CylinderGeometry(.28, .28, .12, 11), (p, c) => c.set(p.y > y + .2 ? look.clay : look.side), put(x * .57, y + .165, 0, 0, turn));
  }
  return b.mesh({ flatShading: true });
}
// The circle not to be entered, of short strokes on the floor.
function strokes(x, z, r) {
  const position = [], index = [];
  for (let i = 0; i < DASHES; i++) {
    const n = position.length / 3, a = i / DASHES * TAU, wide = .6 * TAU / DASHES;
    for (const [turn, out] of [[a, r - .05], [a, r + .05], [a + wide, r - .05], [a + wide, r + .05]]) { const px = x + Math.cos(turn) * out, pz = z + Math.sin(turn) * out; position.push(px, bottom(px, pz) + .08, pz); }
    index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const mesh = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(position, 3)).setIndex(index), new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide }));
  mesh.renderOrder = 2;
  return mesh;
}
// One tuft of long ribbons, all laid over toward +z: from straight above it still shows which way.
function tuft() {
  const b = pieces(), green = LOOK.grass;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, x = Math.cos(a) * .11, z = Math.sin(a) * .08, tall = .62 + .3 * seed(i * 3.3), out = (seed(i * 7.1) - .5) * .5, w = .036, g = new T.BufferGeometry();
    const rows = [[0, 0, 1], [.42, .16, 1.1], [.66, .55, .95], [.68, 1.05, .6]].map(([y, far, wide]) => [[-w * wide + out * far, y * tall, far * tall], [w * wide + out * far, y * tall, far * tall]]), tip = [out * 1.4, .56 * tall, 1.5 * tall], at = [...rows.flat(), tip];
    g.setAttribute("position", new T.Float32BufferAttribute([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6, 6, 5, 7, 6, 7, 8].flatMap(k => [at[k][0] + x, at[k][1], at[k][2] + z]), 3));
    b.add(g, (p, c) => c.set(green[i % green.length]).multiplyScalar(.8 + .3 * Math.min(1, p.z)));
  }
  return b.geometry();
}
// A fleck of foam: a string of small round bubbles, larger at the head, that lies along the way it goes (+z).
function froth() {
  const b = pieces();
  for (const [x, z, r] of [[0, .3, .13], [.11, .12, .1], [-.09, .06, .11], [.03, -.1, .085], [-.05, -.27, .07], [.06, -.4, .05]]) b.add(new T.CircleGeometry(r, 9), LOOK.foam, put(x, 0, z, -Math.PI / 2));
  return b.geometry();
}

export function createCast4(view, cast, signal) {
  const { scene } = view, nodes = [], pose = new T.Object3D(), held = new T.Vector3(), knuckle = new T.Vector3();
  const add = (node, order) => { node.visible = false; if (order) node.renderOrder = order; scene.add(node); nodes.push(node); return node; };
  const wade = mesh => { view.wade(mesh.material); return mesh; };
  // Whether something as wide as `r` about `p` is in the picture. What is not is not drawn at all.
  const inView = (p, r = .9) => Math.abs(p.x - view.centre.x) < (view.camera.right - view.camera.left) / 2 / view.camera.zoom + r && p.z - view.centre.z < 13 + r && view.centre.z - p.z < 16 + r;
  const heap = add(wade(shoreThings(false))), things = add(wade(shoreThings(true))), carried = add(basket()), frame = add(wade(plateFrame())), circle = add(strokes(GROUNDS.x, GROUNDS.z, GROUNDS.r + .1), 2);
  frame.position.set(FRAME.x, bottom(FRAME.x, FRAME.z), FRAME.z);
  frame.rotation.y = FRAME.turn;
  // What stands in the way while it is there.
  const heapBody = { x: HEAP.x, z: HEAP.z, r: HEAP.r - .1 };
  const folk = VILLAGE.map(v => ({ ...v, k: 0, way: 1, wait: 0, node: null, body: { x: v.x, z: v.z, r: BODY } }));
  const seat = { x: SEAT.x - .02, z: SEAT.z - .02, r: .3 };
  const stand = (body, there) => { const i = solids.indexOf(body); if (there && i < 0) solids.push(body); else if (!there && i >= 0) solids.splice(i, 1); };

  const sergeants = H.newSergeants(), box = H.newBoxfish(), parrots = H.newParrots();
  let many = null, one = null, boxNode = null, flock = null, eggs = null;
  const need = {
    village: sceneLoadOnce(async () => {
      const { loadLife4 } = await sceneModule(new URL("./yaeyama4-life.mjs?v=kid69", import.meta.url));
      const make = await loadLife4(["sergeant", "boxfish", "villager"]);
      signal?.throwIfAborted();
      many = add(make("sergeant", { count: H.SERGEANTS.count, length: .47 }));
      one = add(make("sergeant", { length: .95 }));
      boxNode = add(make("boxfish"));
      Object.assign(cast.nodes, { sergeant: one, boxfish: boxNode });
      for (const f of folk) {
        f.node = add(make("villager", { who: f.who }));
        f.node.traverse(o => { if (o.isMesh) view.wade(o.material); });
        stand(f.body, shown.village);
      }
    }),
    parrots: sceneLoadOnce(async () => {
      const { loadLife3 } = await sceneModule(new URL("./yaeyama3-life.mjs?v=kid69", import.meta.url));
      const make3 = await loadLife3(["parrot"]);
      signal?.throwIfAborted();
      flock = add(make3("parrot", { count: H.PARROTS.count, length: 1.05 }));
    }),
    eggs: sceneLoadOnce(async () => {
      const { loadLife4 } = await sceneModule(new URL("./yaeyama4-life.mjs?v=kid69", import.meta.url));
      const make = await loadLife4(["eggs"]);
      signal?.throwIfAborted();
      eggs = add(make("eggs", { branches: scene.getObjectByName("coral-branching"), centre: { x: -3.2, z: -2.4 }, thickets: [0, 2, 4, 6], level: view.level }), 3);
    }),
  };

  // ---- The night's water ----
  // Beads turned to the one who looks, pearly in the middle, in the same three colours as the eggs that rise from the branches.
  const bead = new T.CircleGeometry(1, 8), blush = bead.attributes.position, rose = new T.Color(paint.corals[1]), pearl = new T.Color(paint.paper);
  bead.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: blush.count }, (_, i) => rose.clone().lerp(i ? new T.Color(paint.chalk[1]) : pearl, i ? blush.getY(i) > .3 ? .5 : .06 : .72).toArray()).flat(), 3));
  const band = add(new T.InstancedMesh(bead, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .96, depthWrite: false }), GRAINS), 4);
  // Neither moon nor lamp changes them: they are as bright as the eggs on the branches.
  band.material.userData.shines = true;
  const foam = add(new T.InstancedMesh(froth(), new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .8, depthWrite: false }), FLECKS), 3);
  const grass = add(new T.InstancedMesh(tuft(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }), TUFTS.length));
  band.frustumCulled = foam.frustumCulled = grass.frustumCulled = false;
  const flecks = Array.from({ length: FLECKS }, (_, i) => ({ x: 0, z: 0, s: 0, off: 0, on: i % 3 !== 0, age: 9, life: 0, size: .5 + .8 * seed(i * 3.7), turn: 0 }));
  const leans = TUFTS.map(() => null);
  let drift = null;

  const byDay = ["blue native-style school", "cyanea-group"].map(name => scene.getObjectByName(name)).concat(cast.nodes.goatfish);
  const shown = { village: false, heap: false, frame: false, circle: false, parrots: false, eggs: false, drift: false, rise: 0, eggDrift: 0, seen: 0, night: false, adjusted: 0 };

  function villagers(shade, time, dt, captain) {
    for (const f of folk) {
      if (!f.node) continue;
      f.node.visible = shown.village && inView(f);
      let { pose: does } = f;
      if (f.to) {
        // Along the dry sand and back again. She waits while someone stands before her, or so near her way that the arms would touch.
        const long = Math.hypot(f.to.x - VILLAGE[f.who].x, f.to.z - VILLAGE[f.who].z), dx = (f.to.x - VILLAGE[f.who].x) / long * f.way, dz = (f.to.z - VILLAGE[f.who].z) / long * f.way;
        const ahead = (captain.x - f.x) * dx + (captain.z - f.z) * dz, beside = Math.abs((captain.x - f.x) * dz - (captain.z - f.z) * dx), stop = ahead > -.2 && ahead < 1.5 && beside < WAITS;
        if (f.wait > 0) f.wait -= dt; else if (!stop) f.k += f.way * .62 * dt / long;
        if (f.wait <= 0 && (f.k <= 0 && f.way < 0 || f.k >= 1 && f.way > 0)) { f.way = -f.way; f.wait = 2.6; }
        f.k = clamp(f.k, 0, 1);
        f.x = VILLAGE[f.who].x + (f.to.x - VILLAGE[f.who].x) * f.k;
        f.z = VILLAGE[f.who].z + (f.to.z - VILLAGE[f.who].z) * f.k;
        const to = Math.atan2(dx, -dz), turn = Math.atan2(Math.sin(to - f.heading), Math.cos(to - f.heading));
        // Turning about, she goes round in small steps.
        f.heading += clamp(turn * (1 - Math.exp(-4 * dt)), -2.3 * dt, 2.3 * dt);
        does = f.wait > 0 || stop ? "stand" : "walk";
        Object.assign(f.body, { x: f.x, z: f.z });
        carried.visible = f.node.visible;
      }
      if (!f.node.visible) continue;
      const near = Math.hypot(captain.x - f.x, captain.z - f.z), to = Math.atan2(captain.x - f.x, -(captain.z - f.z)) - f.heading, look = near < 2.4 && does !== "wash" ? clamp(-Math.atan2(Math.sin(to), Math.cos(to)) * .7, -.9, .9) : undefined;
      f.node.position.set(f.x, bottom(f.x, f.z), f.z);
      f.node.rotation.y = face(f.heading);
      f.node.userData.update(dt, { pose: does, look, carry: f.to ? 1 : 0 });
      if (f.to) {
        // It hangs from her right hand.
        const { hand_r, middle_01_r } = f.node.userData.bones;
        f.node.updateWorldMatrix(true, true);
        carried.position.lerpVectors(hand_r.getWorldPosition(held), middle_01_r.getWorldPosition(knuckle), .75);
        carried.rotation.set(0, face(f.heading) + Math.PI / 2, .05 * Math.sin(time * 1.9));
      }
      shade(f.x, f.z, bottom(f.x, f.z), .62, .62);
    }
    if (!shown.village) carried.visible = false;
  }
  function school(shade, time, dt) {
    many.visible = shown.village && inView(sergeants, 1.6);
    if (cast.held.id !== "sergeant") one.visible = false;
    if (!many.visible) return;
    many.userData.update(dt, "hold");
    for (let i = 0; i < H.SERGEANTS.count; i++) {
      const at = H.sergeantAt(sergeants, i), deep = depthAt(at.x, at.z, view.level), y = Math.max(bottom(at.x, at.z) + .12, view.level - Math.min(.2 + .16 * seed(i * 7.3), deep * .5)), heading = at.heading + .1 * Math.sin(time * 1.4 + i * 2.1);
      pose.position.set(at.x + .04 * Math.sin(time * .9 + i), y, at.z + .04 * Math.cos(time * .8 + i * 1.7));
      // They lean a little, so that the yellow back and the dark bands are both seen from above.
      pose.rotation.set(0, face(heading), -.6 * Math.sin(heading));
      pose.scale.setScalar(.85 + .3 * seed(i * 9.1));
      pose.updateMatrix();
      many.userData.setMatrixAt(i, pose.matrix);
      if (i % 2) shade(at.x, at.z, y, .16, .42, heading);
    }
    many.userData.commit();
  }
  function boxfish(shade, time, dt) {
    if (cast.held.id === "boxfish") return;
    boxNode.visible = shown.village && inView(box);
    if (!boxNode.visible) return;
    const y = Math.max(bottom(box.x, box.z) + .3, view.level - .34) + .025 * Math.sin(time * 1.7);
    boxNode.position.set(box.x, y, box.z);
    boxNode.rotation.set(0, face(box.heading), -.22 * Math.sin(box.heading));
    boxNode.userData.update(dt, "swim");
    shade(box.x, box.z, y - .1, .42, .6, box.heading);
  }
  // Round and round over the sand in their circle, more and more of them; then some go up together and come down again.
  function parrotfish(shade, time, dt) {
    flock.visible = shown.parrots && inView(GROUNDS, 3);
    if (!flock.visible) return;
    flock.userData.update(dt, "hold");
    const { count, group } = H.PARROTS, here = parrots.gathered * count, up = parrots.up;
    const floor = bottom(GROUNDS.x, GROUNDS.z), top = view.level - .35;
    for (let i = 0; i < count; i++) {
      const k = smooth(here - i), first = i < group, a = i * 2.399 + time * (.42 + .1 * seed(i * 2.3)), r = GROUNDS.r * (.36 + .5 * seed(i * 4.9));
      let x = GROUNDS.x + Math.cos(a) * r, z = GROUNDS.z + Math.sin(a) * r, y = floor + .5 + .75 * seed(i * 6.1), pitch = 0, heading = Math.atan2(-Math.sin(a), -Math.cos(a));
      if (k < 1) { const far = 1 - k; x += (GROUNDS.from.x + 1.5 * (seed(i) - .5) - x) * far; z += (GROUNDS.from.z - 2 * seed(i * 2) - z) * far; if (far > .02 && far < .98) heading = parrots.blocked ? Math.atan2(GROUNDS.from.x - x, z - GROUNDS.from.z) : Math.atan2(x - GROUNDS.from.x, GROUNDS.from.z - z); }
      if (first && up >= 0) {
        // Together: in to the middle, straight up, a turn at the top, and down in a wide bow.
        const own = clamp(up * 1.06 - .012 * i, 0, 1), close = smooth(own / .2) * (1 - smooth((own - .62) / .3)), high = smooth((own - .14) / .34) * (1 - smooth((own - .64) / .34)), out = i / group * TAU, w = .34 + .8 * smooth((own - .46) / .2);
        x += (GROUNDS.x + Math.cos(out) * w - x) * close;
        z += (GROUNDS.z + Math.sin(out) * w - z) * close;
        y += (top - y) * high;
        const climb = clamp((own - .14) / .08, 0, 1) * (1 - clamp((own - .46) / .1, 0, 1)), dive = clamp((own - .58) / .1, 0, 1) * (1 - clamp((own - .88) / .1, 0, 1));
        pitch = -1.15 * climb + .8 * dive;
        if (climb > .3 || dive > .3) heading = Math.atan2(Math.cos(out), -Math.sin(out));
      }
      pose.position.set(x, y, z);
      pose.rotation.set(pitch, face(heading), 0, "YXZ");
      pose.scale.setScalar(k < .02 ? .001 : .8 + .35 * seed(i * 8.7) + (i < 2 ? .2 : 0));
      pose.updateMatrix();
      flock.userData.setMatrixAt(i, pose.matrix);
      if (k > .5 && i % 2) shade(x, z, y, .3, .8, heading);
    }
    pose.rotation.order = "XYZ";
    flock.userData.commit();
  }

  // What they leave where they turned: a pale cloud that spreads, goes with the water and thins away.
  const puff = new T.CircleGeometry(1, 16);
  puff.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: puff.attributes.position.count }, (_, i) => [1, 1, 1, i ? 0 : 1]).flat(), 4));
  const cloud = add(new T.InstancedMesh(puff, new T.MeshBasicMaterial({ color: paint.chalk[0], vertexColors: true, transparent: true, opacity: 0, depthWrite: false }), PUFFS), 4);
  cloud.frustumCulled = false;
  let left = 99;
  function clouded(dt) {
    left += dt;
    if (parrots.up > .5 && left > 9) left = 0;
    cloud.visible = left < 8.5;
    if (!cloud.visible) return;
    const u = left / 8.5, wide = 1 - Math.exp(-left * .7);
    cloud.material.opacity = .5 * smooth(left / .7) * (1 - smooth((u - .35) / .65));
    for (let i = 0; i < PUFFS; i++) {
      const a = i * 2.399, r = (.16 + .95 * wide) * Math.sqrt((i + .5) / PUFFS);
      pose.position.set(GROUNDS.x + Math.cos(a) * r + .16 * left, view.level - .5 - .5 * seed(i * 3.9) * wide, GROUNDS.z + Math.sin(a) * r * .8 - .05 * left);
      pose.quaternion.copy(view.camera.quaternion);
      pose.scale.setScalar((.34 + .36 * seed(i * 2.1)) * (.5 + .8 * wide));
      pose.updateMatrix();
      cloud.setMatrixAt(i, pose.matrix);
    }
    cloud.instanceMatrix.needsUpdate = true;
  }

  // Thin the band where it would cover a swimmer. Measure in the camera plane, in metres, so that
  // a grain on the surface also yields to someone below it. Nagi's origin is at her feet.
  const eye = new T.Vector3(), swimmers = new T.Vector4();
  function locate(mid) {
    eye.copy(mid).applyMatrix4(view.camera.matrixWorldInverse);
    swimmers.set(eye.x, eye.y, 0, 0);
    eye.copy(cast.nagi.node.position);
    eye.y += 1.4;
    eye.applyMatrix4(view.camera.matrixWorldInverse);
    swimmers.z = eye.x;
    swimmers.w = eye.y;
  }
  const distance2 = (x, y) => (eye.x - x) ** 2 + (.68 * (eye.y - y)) ** 2;
  function room(p, adjusted) {
    eye.copy(p).applyMatrix4(view.camera.matrixWorldInverse);
    const d = Math.sqrt(Math.min(distance2(swimmers.x, swimmers.y), distance2(swimmers.z, swimmers.w)));
    return 1 - adjusted * (1 - smooth((d - .5) / .76));
  }

  // The band lies along the stream behind its head; before it goes it draws together where the last one ended.
  function flowing(time, dt) {
    const adjusted = smooth(shown.adjusted);
    const y = view.level + .035, { line, s: head, mode } = drift, together = mode === "gather" ? 1 - smooth(drift.t / H.DRIFT.gather) : 0;
    for (let i = 0; i < GRAINS; i++) {
      // It thins out to a few loose grains before and behind.
      const u = Math.pow(seed(i * 1.7), .8), back = H.DRIFT.long * u + .7 * (seed(i * 9.7) - .5) * (seed(i * 4.1) + .4), at = H.along(line, head - back), wide = H.DRIFT.wide * (i % 6 ? .3 + .55 * Math.sqrt(Math.sin(Math.PI * Math.min(1, .06 + .94 * u))) : 1.25) * (seed(i * 5.3) + seed(i * 7.9) - 1) * (1 + 1.8 * together) + .16 * Math.sin((head - back) * 1.7), sway = .06 * Math.sin(time * 1.3 + i);
      pose.position.set(at.x - at.dz * (wide + sway), y + .012 * Math.sin(time * 1.7 + i * 2), at.z + at.dx * (wide + sway));
      pose.quaternion.copy(view.camera.quaternion);
      pose.scale.setScalar((.045 + .035 * seed(i * 3.3)) * (1 - .3 * together) * room(pose.position, adjusted));
      pose.updateMatrix();
      band.setMatrixAt(i, pose.matrix);
    }
    band.instanceMatrix.needsUpdate = true;
    // Foam: two of three run along the stream itself, so that its way shows as a pale line; the others go the same way about it.
    const c = view.centre, wide = view.size.width > view.size.height ? 12 : 5.4, tall = 11;
    flecks.forEach((f, i) => {
      f.age += dt;
      if (f.age > f.life || Math.abs(f.x - c.x) > wide + 2 || Math.abs(f.z - c.z) > tall + 3) {
        f.age = 0;
        f.life = 3.2 + 3 * Math.random();
        f.on = i % 3 !== 0;
        f.off = (Math.random() + Math.random() - 1) * .95;
        for (let k = 0; k < 6; k++) {
          if (f.on) { f.s = Math.random() * drift.long; const p = H.along(line, f.s); f.x = p.x - p.dz * f.off; f.z = p.z + p.dx * f.off; }
          else { f.x = c.x + (Math.random() * 2 - 1) * wide; f.z = c.z + (Math.random() * 2 - 1) * tall; }
          if (Math.abs(f.x - c.x) < wide && Math.abs(f.z - c.z) < tall && depthAt(f.x, f.z, view.level) > .3) break;
        }
        f.turn = null;
      }
      const way = f.on ? H.along(line, f.s) : H.flowAt(drift, f.x, f.z), pace = f.on ? 1.05 : .7;
      if (f.on) { f.s += pace * dt; f.x = way.x - way.dz * f.off; f.z = way.z + way.dx * f.off; } else { f.x += way.dx * pace * dt; f.z += way.dz * pace * dt; }
      const to = Math.atan2(way.dx, way.dz);
      f.turn = f.turn === null ? to : f.turn + Math.atan2(Math.sin(to - f.turn), Math.cos(to - f.turn)) * (1 - Math.exp(-4 * dt));
      const k = Math.sin(Math.PI * Math.min(1, f.age / f.life)) * (f.on ? 1 : .62) * (f.on && f.s > drift.long ? .2 : 1);
      pose.position.set(f.x, y + .02, f.z);
      const size = f.size * k * room(pose.position, adjusted);
      pose.rotation.set(0, f.turn, 0);
      pose.scale.set(.62 * size + .0001, 1, .85 * size + .0001);
      pose.updateMatrix();
      foam.setMatrixAt(i, pose.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
  }
  function leaning(time, dt) {
    TUFTS.forEach((t, i) => {
      let to = -.4 + 5 * seed(i);
      if (drift) { const way = H.flowAt(drift, t.x, t.z); to = Math.atan2(way.dx, way.dz); }
      leans[i] = leans[i] === null ? to : leans[i] + Math.atan2(Math.sin(to - leans[i]), Math.cos(to - leans[i])) * (1 - Math.exp(-1.4 * dt));
      pose.position.set(t.x, t.y - .03, t.z);
      pose.rotation.set(.05 * Math.sin(time * 1.5 + i * 1.3), leans[i] + .07 * Math.sin(time * 1.1 + i), 0, "YXZ");
      pose.scale.setScalar(.95 + .4 * seed(i * 2.9));
      pose.updateMatrix();
      grass.setMatrixAt(i, pose.matrix);
    });
    pose.rotation.order = "XYZ";
    grass.instanceMatrix.needsUpdate = true;
  }

  return {
    sergeants, box, parrots, shown, frame, need, nodes, folk,
    get ready() { return { village: !!boxNode, parrots: !!flock, eggs: !!eggs }; },
    get eggs() { return eggs; },
    get drift() { return drift; }, set drift(value) { drift = value; for (const f of flecks) f.age = 99; },
    // Puts what stands in the way there or takes it away again.
    settle() {
      // Clear the two positions even when the eggs are put away and won't be drawn again until next May.
      if (!shown.adjusted) eggs?.userData.update(0);
      // Nobody stands in his way who is not to be seen, as on the days when the village is not down at the water.
      for (const f of folk) stand(f.body, shown.village && !!f.node);
      stand(seat, shown.village);
      stand(heapBody, shown.heap);
    },
    leave() {
      for (const key of Object.keys(shown)) shown[key] = typeof shown[key] === "number" ? 0 : false;
      this.settle();
      drift = null;
      for (const node of nodes) node.visible = false;
      byDay[0].visible = true;
    },
    step(captain, dt) {
      if (shown.village) {
        // While one is shown to the children the others swim on.
        if (cast.held.id === "sergeant") sergeants.shy = .4;
        H.stepSergeants(sergeants, cast.held.id === "sergeant" ? AWAY : captain, dt);
        H.stepBoxfish(box, captain, dt);
      }
      if (shown.parrots) H.stepParrots(parrots, captain, dt);
    },
    draw(shade, time, dt, captain, mid) {
      heap.visible = shown.heap && inView(HEAP, 1.4);
      things.visible = shown.village;
      frame.visible = shown.frame && inView(FRAME, 1.2);
      circle.visible = shown.circle;
      if (circle.visible) circle.material.opacity = parrots.blocked ? .95 : .55;
      villagers(shade, time, dt, captain);
      if (boxNode) { school(shade, time, dt); boxfish(shade, time, dt); }
      if (flock) parrotfish(shade, time, dt);
      if (shown.parrots) clouded(dt); else { cloud.visible = false; left = 99; }
      // The turtle's lane leads over their circle and over the corals of the night: it is elsewhere then.
      if (shown.parrots || shown.eggs || shown.drift) cast.turtleNode.visible = false;
      // The fish of the day sleep among the branches at night.
      byDay[0].visible = true;
      if (shown.night) for (const node of byDay) node.visible = false;
      if (shown.adjusted) locate(mid);
      if (eggs) {
        eggs.visible = shown.eggs && shown.seen > 0;
        if (eggs.visible) eggs.userData.update(dt, { rise: shown.rise, level: view.level, drift: shown.eggDrift, seen: shown.seen, swimmers: shown.adjusted ? swimmers : null });
      }
      band.visible = foam.visible = shown.drift && !!drift;
      if (band.visible) flowing(time, dt);
      grass.visible = shown.drift || shown.eggs;
      if (grass.visible) leaning(time, dt);
    },
  };
}
