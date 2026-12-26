// A small Jeju harbour seen from one fixed side: the yard, the sea beyond the quay,
// basalt walls, and grandpa's boat standing on blocks.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1";
import { T, makeBreath } from "./reef-world.mjs?v=kid46";
import { makeLighthouse } from "./reef-boat.mjs?v=kid46";
import { surface } from "./far-sea.mjs?v=kid46";
import { createShip } from "./far-ship.mjs?v=kid46";
import { meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid46";
import { LandCaptain } from "./harbor-captain.mjs?v=kid46";
import { ladder, SHIP, YARD, things, footprint, spots, hullPoint, hullNormal } from "./harbor-rules.mjs?v=kid46";

const rig = "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid46";
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { clamp, lerp, smoothstep } = T.MathUtils;
// The same look down as in the near sea; the view never turns and never tilts.
export const VIEW = Object.freeze({ width: 10.6, pitch: Math.atan2(13.6, 13), back: 42, ahead: 2.5 });

// A fixed scatter, the same on every visit.
function scatter(seed) {
  let s = seed >>> 0;
  return (a = 0, b = 1) => { s = (s * 1664525 + 1013904223) >>> 0; return a + (b - a) * s / 4294967296; };
}
const up = vec(0, 1, 0);
function rod(builder, a, b, radius, color, sides = 6) {
  const start = vec(...a), delta = vec(...b).sub(start);
  const turn = new T.Quaternion().setFromUnitVectors(up, delta.clone().normalize());
  builder.part(new T.CylinderGeometry(radius, radius, delta.length(), sides).applyQuaternion(turn)
    .translate(...start.addScaledVector(delta, .5).toArray()), color);
}
const block = (builder, x, y, z, w, h, d, color, turn = 0) =>
  builder.part(new T.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), color);
function join(parts) {
  const out = new T.BufferGeometry();
  for (const name of ["position", "color", "normal"]) {
    const all = parts.map(part => part.getAttribute(name).array);
    const array = new Float32Array(all.reduce((n, a) => n + a.length, 0));
    let at = 0;
    for (const a of all) { array.set(a, at); at += a.length; }
    out.setAttribute(name, new T.BufferAttribute(array, 3));
  }
  out.computeBoundingSphere();
  return out;
}
// A point and the three directions of the planking there: along the boat, up the side, and out.
function onPlanks(along, height, side) {
  const p = hullPoint(along, height, side), n = hullNormal(along, height, side);
  const a = hullPoint(along - .05, height, side), b = hullPoint(along + .05, height, side);
  const out = vec(n.x, n.y, n.z), fore = vec(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
  const rise = out.clone().cross(fore).normalize();
  if (rise.y < 0) rise.negate();
  fore.copy(rise).cross(out).normalize();
  return { at: vec(p.x, p.y, p.z), out, fore, rise, turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(fore, rise, out)) };
}

function ground(scene, material) {
  const b = meshBuilder(T), flat = (x0, x1, z0, z1, y, color) =>
    b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color);
  const edge = 15.4;
  flat(-edge, edge, YARD.quay, YARD.wall, 0, "#d3ccb7");
  flat(-70, -edge, YARD.quay, YARD.wall + 2, -.01, "#b9b294");
  flat(edge, 70, YARD.quay, YARD.wall + 2, -.01, "#b9b294");
  flat(-70, 70, YARD.wall, 60, -.02, "#a9c074");
  // The seams of the paving tell the eye how fast the feet go.
  for (let x = -13.3; x < edge; x += 3.8) flat(x - .04, x + .04, YARD.quay + .6, YARD.wall - .5, .006, "#bfb7a0");
  for (let z = YARD.quay + 2.9; z < YARD.wall - 1; z += 3.8) flat(-edge, edge, z - .04, z + .04, .006, "#bfb7a0");
  const rnd = scatter(11);
  for (let i = 0; i < 46; i++) {
    const x = rnd(-edge, edge), z = rnd(YARD.quay + .8, YARD.wall - .8), r = rnd(.25, .7);
    flat(x - r, x + r, z - r * .6, z + r * .6, .004, ["#c8c0aa", "#dad4c1", "#c4bda8"][i % 3]);
  }
  // The edge of the quay: dressed basalt, and iron posts to tie a boat to.
  for (let x = -edge, i = 0; x < edge; x += 1.9, i++)
    block(b, x + .95, .03, YARD.quay + .32, 1.86, .3, .66, i % 2 ? "#4d525b" : "#5a606a");
  for (const x of [-10.4, -3.4, 3.6, 10.6]) {
    b.part(new T.CylinderGeometry(.2, .27, .62, 8).translate(x, .5, YARD.quay + .36), "#39434d");
    b.part(new T.CylinderGeometry(.31, .31, .12, 8).translate(x, .86, YARD.quay + .36), "#2b333b");
  }
  // The field behind the wall.
  for (let i = 0; i < 24; i++) {
    const x = rnd(-22, 22), z = rnd(YARD.wall + 2.2, YARD.wall + 12), r = rnd(.5, 1.1);
    b.part(new T.IcosahedronGeometry(r, 0).scale(1.2, .75, 1).rotateY(i).translate(x, r * .45, z), i % 3 ? "#5f9d4c" : "#79b356");
  }
  scene.add(new T.Mesh(b.finish(), material));
}

function stones(scene) {
  // Jeju's black walls: rough basalt laid dry, with gaps the wind goes through.
  const list = [], rnd = scatter(5);
  const wall = (x0, z0, x1, z1, rows) => {
    const length = Math.hypot(x1 - x0, z1 - z0), count = Math.round(length / .58);
    for (let i = 0; i <= count; i++) for (let row = 0; row < rows; row++) {
      if (row === rows - 1 && rnd() < .28) continue;
      const t = (i + (row % 2) * .5) / count, size = rnd(.27, .37);
      list.push([lerp(x0, x1, t) + rnd(-.07, .07), .24 + row * .43 + rnd(-.03, .03), lerp(z0, z1, t) + rnd(-.07, .07),
        size * rnd(1, 1.3), size * rnd(.78, 1), size * rnd(.95, 1.25), 0]);
    }
  };
  wall(-15.2, YARD.wall, 3.6, YARD.wall, 3);
  wall(6.6, YARD.wall, 15.2, YARD.wall, 3);
  wall(-15.2, YARD.quay + 1.6, -15.2, YARD.wall, 3);
  wall(15.2, YARD.quay + 1.6, 15.2, YARD.wall, 3);
  wall(-22, YARD.wall + 6.5, -4, YARD.wall + 7.4, 2);
  wall(2, YARD.wall + 5.2, 21, YARD.wall + 6, 2);
  // Rocks where the sea meets the quay, and the breakwater out in it.
  for (let x = -24; x < 24; x += rnd(.9, 1.7))
    list.push([x, rnd(-.5, -.15), YARD.quay - rnd(.5, 1.6), rnd(.7, 1.2), rnd(.5, .9), rnd(.6, 1.1), 1]);
  const water = (x0, z0, x1, z1) => {
    const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / .95);
    for (let i = 0; i <= count; i++) for (const off of [-1.15, 0, 1.15])
      list.push([lerp(x0, x1, i / count) + (x0 === x1 ? off : rnd(-.2, .2)), rnd(-.35, .15) + (off ? 0 : .35),
        lerp(z0, z1, i / count) + (x0 === x1 ? rnd(-.2, .2) : off), rnd(.9, 1.3), rnd(.75, 1.05), rnd(.9, 1.3), 1]);
  };
  water(17.4, YARD.quay, 17.4, -17.6);
  water(17.4, -17.6, -5.2, -18.6);
  const mesh = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ flatShading: true }), list.length);
  const pivot = new T.Object3D(), tones = ["#3c4048", "#4a4f58", "#33363d", "#565b63"], wet = ["#2f343b", "#3b4149", "#454b53"];
  list.forEach(([x, y, z, sx, sy, sz, kind], i) => {
    pivot.position.set(x, y, z);
    pivot.scale.set(sx, sy, sz);
    pivot.rotation.set(i * .37, i * 1.31, i * .73);
    pivot.updateMatrix();
    mesh.setMatrixAt(i, pivot.matrix);
    mesh.setColorAt(i, new T.Color((kind ? wet : tones)[i % (kind ? 3 : 4)]));
  });
  scene.add(mesh);
  // A walk along the top of the breakwater, and the light at its end.
  const b = meshBuilder(T);
  block(b, 17.4, .62, (YARD.quay - 17.6) / 2, 1.5, .3, 17.6 - YARD.quay - 1.5, "#c9c5b8");
  block(b, 6.1, .62, -18.1, 22.6, .3, 1.5, "#c9c5b8", -.044);
  scene.add(new T.Mesh(b.finish(), modelMaterial(T)));
  const light = new T.Group();
  makeLighthouse(light);
  const tower = light.children[0];
  tower.position.set(-4.6, .75, -18.6);
  tower.scale.setScalar(1.05);
  scene.add(light);
}

function yardThings(scene, material) {
  const b = meshBuilder(T), { pile, crates, floats, drum, toolbox } = things;
  // The stack of planks on two sleepers.
  for (const dx of [-.85, .85]) block(b, pile.x + dx, .1, pile.z, .22, .2, pile.d, "#7a5a3c");
  const wood = ["#d9b06f", "#cfa462", "#e2bd80", "#c99c5c"];
  for (let layer = 0; layer < 3; layer++) for (let k = 0; k < 2; k++)
    block(b, pile.x + (layer % 2 ? .08 : -.06), .25 + layer * .095, pile.z - .29 + k * .58 + (layer % 2 ? .03 : 0), pile.w - .1, .085, .52, wood[(layer * 2 + k) % 4], (k - .5) * .02);
  // Fish boxes.
  [[-.45, .28, -.35, "#3f86c4"], [.5, .28, -.3, "#3f86c4"], [-.4, .28, .42, "#ffd23f"], [.45, .28, .45, "#3f86c4"], [.05, .84, -.28, "#ffd23f"], [.1, .84, .38, "#3f86c4"]]
    .forEach(([dx, y, dz, color], i) => {
      block(b, crates.x + dx, y, crates.z + dz, .9, .5, .7, color, (i % 3 - 1) * .06);
      block(b, crates.x + dx, y + .26, crates.z + dz, .96, .06, .76, color === "#ffd23f" ? "#f0bd22" : "#2f6ea6", (i % 3 - 1) * .06);
    });
  // Net floats in a heap.
  [[0, 0, .46, "#f5822e"], [.62, .3, .4, "#fff3d6"], [-.55, .38, .42, "#f5822e"], [.2, -.6, .4, "#f5822e"], [-.42, -.42, .36, "#fff3d6"], [.1, .05, .38, "#fff3d6", .68]]
    .forEach(([dx, dz, r, color, y = 0]) => b.part(new T.IcosahedronGeometry(r, 1).translate(floats.x + dx, r * .92 + y, floats.z + dz), color));
  b.part(new T.CylinderGeometry(.6, .6, 1.25, 10).translate(drum.x, .625, drum.z), "#2c6fa3");
  for (const y of [.3, .95, 1.24]) b.part(new T.CylinderGeometry(.63, .63, .07, 10).translate(drum.x, y, drum.z), "#3f86c4");
  block(b, toolbox.x, .2, toolbox.z, .78, .4, .42, "#c8452f", .3);
  block(b, toolbox.x, .44, toolbox.z, .5, .08, .1, "#3b4650", .3);
  // A coil of rope by the first post.
  for (let i = 0; i < 3; i++) b.part(new T.TorusGeometry(.42 - i * .05, .075, 5, 12).rotateX(Math.PI / 2).translate(-9.1, .08 + i * .13, YARD.quay + 1.3), i % 2 ? "#b88f61" : "#c4a372");
  // The ladder up to the deck.
  const top = hullPoint(ladder.along, .86, 1), foot = top.z + ladder.out;
  for (const dx of [-.29, .29]) rod(b, [ladder.x + dx, 0, foot], [ladder.x + dx, top.y + .5, top.z + .12], .05, "#b98a52");
  for (let i = 1; i < 9; i++) {
    const t = i / 9.4, y = (top.y + .5) * t, z = lerp(foot, top.z + .12, t);
    rod(b, [ladder.x - .29, y, z], [ladder.x + .29, y, z], .04, "#d2a366", 5);
  }
  scene.add(new T.Mesh(b.finish(), material));
}

function boat(scene, material) {
  const worn = createShip(T, { repaired: false }), fresh = createShip(T, { repaired: true });
  const root = new T.Group();
  root.position.y = SHIP.y;
  root.scale.setScalar(SHIP.scale);
  scene.add(root);
  const own = p => [p.x / SHIP.scale, (p.y - SHIP.y) / SHIP.scale, p.z / SHIP.scale];
  // The line the sea left on the planks.
  const mark = meshBuilder(T);
  for (const side of [-1, 1]) for (let along = 0; along < 8.99; along += .25) {
    const at = (a, y) => { const p = hullPoint(a, y, side), n = hullNormal(a, y, side); return own({ x: p.x + n.x * .016, y: p.y + n.y * .016, z: p.z + n.z * .016 }); };
    mark.quad(at(along, -.1), at(along + .25, -.1), at(along + .25, -.035), at(along, -.035), "#f6ecd2");
    mark.quad(at(along, -.19), at(along + .25, -.19), at(along + .25, -.1), at(along, -.1), "#6f7a55");
  }
  const line = mark.finish(), hull = name => join([name.root.children[0].geometry, line]);
  const shapes = { worn: hull(worn), fresh: hull(fresh) };
  // Solid as a rule. Drawn thin, the nearest planks alone are laid over what stands behind.
  const solid = new T.Mesh(shapes.worn, material);
  const depth = new T.Mesh(shapes.worn, new T.MeshBasicMaterial({ colorWrite: false, transparent: true, side: T.DoubleSide }));
  const film = modelMaterial(T);
  Object.assign(film, { transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth });
  const veil = new T.Mesh(shapes.worn, film);
  depth.renderOrder = 10;
  veil.renderOrder = 11;
  depth.visible = veil.visible = false;
  root.add(solid, depth, veil, worn.propeller);
  // The net keeps its place round the propeller and is drawn out from its middle.
  const netHome = vec(-7.6, -2, .3), net = new T.Group();
  net.position.copy(netHome);
  worn.net.position.copy(netHome).negate();
  net.add(worn.net);
  root.add(net);

  // What holds the boat up: blocks under the keel, and two frames against the bilge.
  const b = meshBuilder(T);
  for (const along of [1.9, 3.1, 4.3, 5.4, 6.3]) {
    const keel = hullPoint(along, -9, 1), top = keel.y - .32 * SHIP.scale;
    block(b, keel.x, top * .3, 0, .95, top * .6, 1.15, "#8b6a45");
    block(b, keel.x, top * .8, 0, .7, top * .4, .8, "#a17c52");
  }
  for (const along of [2.2, 6.02]) {
    const x = hullPoint(along, -1, 1).x;
    block(b, x, .16, 0, .34, .32, 4.3, "#6f5236");
    for (const side of [-1, 1]) {
      const pad = hullPoint(along, -1.02, side);
      rod(b, [x, .3, side * 2.02], [pad.x, pad.y - .1, pad.z + side * .06], .11, "#8b6a45");
      rod(b, [x, .3, side * .9], [pad.x, pad.y - .14, pad.z + side * .02], .09, "#7a5a3c");
      b.part(new T.BoxGeometry(.5, .12, .46).rotateX(-side * .82).translate(pad.x, pad.y - .06, pad.z + side * .03), "#c99c5c");
    }
  }
  scene.add(new T.Mesh(b.finish(), material));
  const shade = new T.Shape(footprint.map(([x, z]) => new T.Vector2(x * .95, -z * .9)));
  const shadow = new T.Mesh(new T.ShapeGeometry(shade), new T.MeshBasicMaterial({ color: "#1b2a33", transparent: true, opacity: .26, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .012;
  shadow.renderOrder = -1;
  scene.add(shadow);

  return {
    root, propeller: worn.propeller, net, netHome,
    thin(amount) {
      const on = amount > .004;
      solid.visible = !on;
      depth.visible = veil.visible = on;
      film.opacity = 1 - .72 * amount;
    },
    renew() { solid.geometry = depth.geometry = veil.geometry = shapes.fresh; },
    wear() { solid.geometry = depth.geometry = veil.geometry = shapes.worn; },
  };
}

// The two holes with their planks, and the three beds of barnacles.
function work(scene, material) {
  const holes = [], beds = [], planks = [];
  const pile = things.pile;
  for (const spot of spots) {
    if (spot.kind === "hole") {
      const frame = onPlanks(spot.along, spot.height, spot.side), b = meshBuilder(T);
      const outline = [[-.44, .03], [-.27, .21], [-.06, .13], [.13, .24], [.4, .1], [.47, -.06], [.21, -.2], [.02, -.11], [-.2, -.22], [-.41, -.1]];
      const fan = (scale, lift, color) => outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length];
        b.triangle([0, 0, lift], [p[0] * scale, p[1] * scale, lift], [q[0] * scale, q[1] * scale, lift], color);
      });
      fan(1.5, .012, "#7a4d35");
      fan(1.24, .02, "#1c1410");
      const hole = new T.Mesh(b.finish(), material);
      hole.position.copy(frame.at);
      hole.quaternion.copy(frame.turn);
      scene.add(hole);
      // The plank lies on the stack until it is carried here.
      const p = meshBuilder(T);
      p.part(new T.BoxGeometry(1.5, .5, .075), "#f2cf90");
      for (const [x, y] of [[-.62, .15], [-.62, -.15], [.62, .15], [.62, -.15]])
        p.part(new T.BoxGeometry(.07, .07, .03).translate(x, y, .045), "#5b4c40");
      const plank = new T.Mesh(p.finish(), material);
      const rest = { at: vec(pile.x + (spot.index ? .5 : -.45), .59 + spot.index * .085, pile.z + (spot.index ? .12 : -.1)),
        turn: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, spot.index ? .09 : -.05, "YXZ")) };
      const fixed = { at: frame.at.clone().addScaledVector(frame.out, .06), turn: frame.turn.clone() };
      plank.position.copy(rest.at);
      plank.quaternion.copy(rest.turn);
      scene.add(plank);
      holes.push({ hole, frame });
      planks.push({ mesh: plank, rest, fixed, from: { at: vec(), turn: new T.Quaternion() } });
    } else if (spot.kind === "barnacles") {
      const pieces = [];
      [[0, 0, .25], [-.09, .08, .2], [.085, .11, .18], [.14, -.03, .21], [-.04, -.11, .16], [-.13, -.05, .15], [.12, .19, .14], [0, .2, .16], [-.18, .13, .13]]
        .forEach(([da, dy, r], i) => {
          const frame = onPlanks(spot.along + da, spot.height + dy * .9, spot.side), b = meshBuilder(T), h = r * 1.15;
          b.part(new T.CylinderGeometry(r * .6, r, h, 6, 1, true), "#e1c7a0");
          b.part(new T.RingGeometry(r * .26, r * .6, 6).rotateX(-Math.PI / 2).translate(0, h / 2, 0), "#fff2cc");
          b.part(new T.CircleGeometry(r * .28, 6).rotateX(-Math.PI / 2).translate(0, h * .42, 0), "#746454");
          const piece = new T.Mesh(b.finish(), material);
          const home = { at: frame.at.clone().addScaledVector(frame.out, h * .45), turn: new T.Quaternion().setFromUnitVectors(up, frame.out) };
          piece.position.copy(home.at);
          piece.quaternion.copy(home.turn);
          scene.add(piece);
          pieces.push({ mesh: piece, home, out: frame.out, wait: .1 + i * .07, speed: vec(), spin: vec(), fallen: false, rest: false });
        });
      beds.push({ pieces, spot });
    }
  }
  return { holes, beds, planks };
}

export async function harborScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const asset = await new GLTFLoader().loadAsync(rig);
  const scene = new T.Scene();
  scene.background = new T.Color("#2b9fc9");
  scene.add(new T.HemisphereLight(0xe9f8ff, 0xc2b79d, 1.75));
  const sun = new T.DirectionalLight(0xffeed6, 2.05);
  sun.position.set(-7, 15, 9);
  scene.add(sun);
  const material = modelMaterial(T);
  const sea = surface(scene, false, true);
  ground(scene, material);
  stones(scene);
  yardThings(scene, material);
  const ship = boat(scene, material), made = work(scene, material);
  const captain = new LandCaptain(asset, scene), helmet = makeBreath(scene);
  const blob = new T.Mesh(new T.CircleGeometry(.66, 20), new T.MeshBasicMaterial({ color: "#14222c", transparent: true, opacity: .3, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = .02;
  blob.renderOrder = -1;
  scene.add(blob);
  // The long scraper shows only while it is used.
  const tool = new T.Group(), toolParts = meshBuilder(T);
  toolParts.part(new T.CylinderGeometry(.035, .035, 1, 6).translate(0, .5, 0), "#b98a52");
  toolParts.part(new T.BoxGeometry(.3, .16, .04).translate(0, 1.04, 0), "#7d8b93");
  tool.add(new T.Mesh(toolParts.finish(), material));
  tool.visible = false;
  scene.add(tool);

  // The soft light on the thing to be done, drawn over everything as in chapter three.
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const ink = dot.getContext("2d"), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, "#ffe9a8");
  fade.addColorStop(.45, "#ffd97a88");
  fade.addColorStop(1, "#ffd97a00");
  ink.fillStyle = fade;
  ink.fillRect(0, 0, 64, 64);
  const shine = new T.CanvasTexture(dot);
  const sprite = (order = 20) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: shine, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 }));
    s.visible = false;
    s.renderOrder = order;
    scene.add(s);
    return s;
  };
  const glow = sprite(), sparks = Array.from({ length: 16 }, () => sprite(21));
  const puffs = Array.from({ length: 14 }, () => {
    const m = new T.Mesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: "#f3ead4", transparent: true, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    return { mesh: m, age: 9, life: 1, speed: vec(), size: .1 };
  });

  const camera = new T.OrthographicCamera(-5, 5, 9, -9, .5, 140);
  const center = vec(), aim = vec(), offset = vec(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  const point = vec();
  let width = 1, height = 1, wide = 1;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    const aspect = width / height, tall = clamp(VIEW.width / aspect, 10.4, 24);
    camera.left = -tall * aspect / 2;
    camera.right = -camera.left;
    camera.top = tall / 2;
    camera.bottom = -tall / 2;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let puffAt = 0;
  return {
    T, scene, captain, ship, ...made, glow, tool,
    get size() { return { width, height }; },
    // The view moves with the captain and nothing else: no turn, no tilt.
    // `out` > 1 draws back to take in the whole boat once the work is done.
    follow(p, dt, snap = false, out = 1, toward = null) {
      aim.set(p.x, 0, p.z - VIEW.ahead);
      if (toward) aim.lerp(toward, smoothstep(out, 1, 1.5));
      if (snap) center.copy(aim); else center.lerp(aim, 1 - Math.exp(-8 * dt));
      if (wide !== out) { camera.zoom = 1 / out; camera.updateProjectionMatrix(); wide = out; }
      camera.position.copy(center).add(offset);
      camera.lookAt(center);
      camera.updateMatrixWorld();
    },
    // Where a place of the yard falls on the screen, in pixels.
    project(p) {
      point.set(p.x, p.y ?? 0, p.z).project(camera);
      return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height, depth: point.z };
    },
    drawCaptain(pose, time) {
      captain.draw(pose, time);
      blob.position.x = pose.x;
      blob.position.z = pose.z;
      helmet.update(captain.rig, { y: 1, air: 1 }, camera, time, 1, 0, 1);
    },
    light(spot, size, opacity) {
      glow.visible = !!spot && opacity > .003;
      if (!glow.visible) return;
      glow.position.set(spot.x, spot.y, spot.z);
      glow.scale.setScalar(size);
      glow.material.opacity = opacity;
    },
    puff(at, count = 3, size = .16) {
      for (let i = 0; i < count; i++) {
        const p = puffs[puffAt++ % puffs.length];
        p.mesh.position.set(at.x + (i - count / 2) * .08, at.y, at.z);
        p.speed.set(Math.cos(puffAt * 2.4) * .8, .7 + (i % 2) * .4, Math.sin(puffAt * 2.4) * .5);
        p.age = 0;
        p.life = .55;
        p.size = size;
      }
    },
    // Barnacles let go one after another and rattle down. Returns how many struck the ground just now.
    shed(bed, age, dt) {
      let struck = 0;
      for (const piece of bed.pieces) {
        if (piece.rest || age < piece.wait) continue;
        if (!piece.fallen) {
          piece.fallen = true;
          piece.speed.copy(piece.out).multiplyScalar(1.5);
          piece.speed.y = 1.1;
          piece.spin.set(piece.wait * 31 % 5 - 2.5, piece.wait * 17 % 4 - 2, piece.wait * 23 % 6 - 3);
        }
        piece.speed.y -= 16 * dt;
        piece.mesh.position.addScaledVector(piece.speed, dt);
        piece.mesh.rotation.x += piece.spin.x * dt * 3;
        piece.mesh.rotation.z += piece.spin.z * dt * 3;
        if (piece.mesh.position.y > .07) continue;
        piece.mesh.position.y = .07;
        if (piece.speed.y < -3.2 && !piece.bounced) {
          piece.bounced = true;
          piece.speed.y *= -.28;
          piece.speed.x *= .5;
          piece.speed.z *= .5;
          struck++;
        } else {
          piece.rest = true;
          piece.mesh.rotation.set(-Math.PI / 2 + piece.spin.x * .1, piece.spin.y, 0);
        }
      }
      return struck;
    },
    // Puts everything back as it was found.
    reset() {
      ship.wear();
      ship.thin(0);
      ship.net.position.copy(ship.netHome);
      ship.net.scale.setScalar(1);
      ship.net.rotation.set(0, 0, 0);
      ship.propeller.rotation.x = 0;
      for (const plank of made.planks) { plank.mesh.position.copy(plank.rest.at); plank.mesh.quaternion.copy(plank.rest.turn); plank.mesh.scale.setScalar(1); }
      for (const { hole } of made.holes) hole.visible = true;
      for (const bed of made.beds) for (const piece of bed.pieces) {
        piece.fallen = piece.rest = piece.bounced = false;
        piece.mesh.position.copy(piece.home.at);
        piece.mesh.quaternion.copy(piece.home.turn);
      }
      for (const s of sparks) s.visible = false;
      tool.visible = false;
    },
    // Glints along the clean planks.
    sparkle(age) {
      sparks.forEach((s, i) => {
        const t = age * 1.6 - i * .17, on = age > 0 && t > 0 && t < 1.6;
        s.visible = on;
        if (!on) return;
        const p = hullPoint(.9 + (i * 3.37) % 7.4, .2 + (i % 4) * .16 - .5 * (i % 3), i % 5 ? 1 : -1);
        s.position.set(p.x, p.y + .2 * t, p.z + .15);
        s.scale.setScalar(.9 + .5 * Math.sin(i));
        s.material.opacity = Math.sin(Math.PI * Math.min(1, t / 1.6)) * .95;
      });
    },
    draw(time, dt) {
      sea.value = time;
      for (const p of puffs) {
        p.age += dt;
        p.mesh.visible = p.age < p.life;
        if (!p.mesh.visible) continue;
        const t = p.age / p.life;
        p.mesh.position.addScaledVector(p.speed, dt);
        p.mesh.scale.setScalar(p.size * (.6 + t));
        p.mesh.material.opacity = .85 * (1 - t);
      }
      renderer.render(scene, camera);
    },
    resize,
    dispose() { observer.disconnect(); renderer.dispose(); },
  };
}
