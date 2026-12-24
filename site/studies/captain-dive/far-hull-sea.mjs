// The water under grandpa's big boat. The picture is what a diver sees looking up at the boat,
// held the other way up: the boat's bottom lies below like the sea floor of chapters one to four,
// the captain swims over it with his back to the view, and the view follows without ever turning.
import { T, makeBreath } from "./reef-world.mjs?v=kid43";
import { CAPTAIN, blend } from "./reef-motion.mjs?v=kid43";
import { SwimCamera } from "./kid-camera.mjs?v=kid43";
import { createShip } from "./far-ship.mjs?v=kid43";
import { softLight } from "./far-turtle-sea.mjs?v=kid43";
import { makeRobot } from "./reef-robot.mjs?v=kid43";
import { meshBuilder } from "./far-mesh.mjs?v=kid43";
import { flat, light, mesh, rocks, vec } from "./far-sea.mjs?v=kid43";
import { SEA, SHADE, SHIP, VIEW, followStep, levelImage, shadeFor, standFor, viewOf, viewTall } from "./far-hull-swim.mjs?v=kid43";

const noise = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = u => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const WATER = "#1f7db3", BANK = -8.2, UP = vec(0, 1, 0);

// The sea the boat lies in, far beyond it: deep blue with slow, faint bands and no white, and
// darker close round the boat, where the boat keeps the light off. `outline` gives how far
// outside the boat's waterline a place is.
function depths(scene, time, outline) {
  const plane = new T.PlaneGeometry(90, 132, 60, 88).rotateX(-Math.PI / 2), at = plane.attributes.position;
  const shade = new Float32Array(at.count);
  for (let i = 0; i < at.count; i++) shade[i] = 1 - smooth(outline(at.getX(i), at.getZ(i)) / 2.8);
  plane.setAttribute("shade", new T.BufferAttribute(shade, 1));
  const material = new T.ShaderMaterial({
    uniforms: { time, low: { value: new T.Color("#17689f") }, high: { value: new T.Color("#2283b8") }, dark: { value: new T.Color("#0c4a78") } },
    vertexShader: `
      attribute float shade;
      varying vec3 p;
      varying float near;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        p = world.xyz;
        near = shade;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 low, high, dark;
      varying vec3 p;
      varying float near;
      void main() {
        vec2 q = p.xz;
        float a = sin(q.x * .19 + q.y * .31 - time * .33);
        float b = sin(q.x * .43 - q.y * .17 + time * .26);
        vec3 color = mix(low, high, (a + b + 2.) / 4.);
        // A thin thread of light here and there, never a patch.
        float thread = sin(q.x * .8 + q.y * .55 + a * 1.4 + time * .45);
        color += vec3(.012, .030, .034) * smoothstep(.95, 1., thread);
        color = mix(color, dark, near * near * .62);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
  mesh(scene, plane, material, 0, SHIP.water, 0);
}

// The foot of the quay the boat is moored along: basalt heaped beside the bow.
function bank(scene, x) {
  const list = [];
  for (let i = 0; i < 46; i++) for (let j = 0; j < 3; j++) {
    const k = i * 3 + j, wide = 1.5 + .7 * noise(k + 5);
    list.push([x - .9 * noise(k) - .5 * j, SHIP.water + .6 + j * 1.15 - .3 * noise(k + 11), 34 - i * 1.5 + .7 * noise(k + 3),
      wide, 1 + .3 * noise(k + 7), wide * (.9 + .3 * noise(k + 9))]);
  }
  return rocks(scene, list);
}

// One barnacle: a cone with its broad foot on the planks and a dark mouth at the tip.
function barnacle(radius, tall, pale) {
  const shell = meshBuilder(T);
  shell.part(new T.CylinderGeometry(radius * .56, radius, tall, 6, 1, true).translate(0, tall / 2, 0), pale ? "#f1dfb8" : "#e0c79d");
  shell.part(new T.RingGeometry(radius * .26, radius * .56, 6).rotateX(-Math.PI / 2).translate(0, tall, 0), "#fff5d6");
  shell.part(new T.CircleGeometry(radius * .27, 6).rotateX(-Math.PI / 2).translate(0, tall * .93, 0), "#5f5347");
  return shell.finish();
}
const SHELLS = [[0, 0, .17], [-.36, .12, .14], [.34, .16, .13], [.16, -.2, .13], [-.2, -.19, .12], [-.62, -.07, .11],
  [.6, -.08, .11], [-.08, .3, .11], [.48, .37, .09], [-.5, .34, .09], [.82, .2, .08]];

// A bed of barnacles on the boat's bottom, to one side of the keel, with the green that grows round it.
function shellBed(scene, hull, material, x, z) {
  const ray = new T.Raycaster(), down = vec(0, -1, 0), s = SHIP.scale;
  const face = (du, dv) => {
    ray.set(vec(x + du * s, SEA.swim, z - dv * s), down);
    const hit = ray.intersectObject(hull, false)[0];
    if (!hit) return null;
    const out = hit.face.normal.clone().transformDirection(hull.matrixWorld);
    if (out.y < 0) out.negate();
    return { point: hit.point, out };
  };
  const shells = [];
  for (const [i, [du, dv, r]] of SHELLS.entries()) {
    const at = face(du, dv);
    if (!at) continue;
    const item = new T.Mesh(barnacle(r * s, r * s * 1.15, i % 3 === 0), material);
    item.quaternion.setFromUnitVectors(UP, at.out);
    item.position.copy(at.point).addScaledVector(at.out, -.03);
    scene.add(item);
    shells.push({ item, home: item.position.clone(), turn: item.quaternion.clone(), wide: r });
  }
  // The green grows round the foot of each shell, a finger off the planks.
  const moss = meshBuilder(T), turn = new T.Quaternion(), forward = vec(0, 0, 1);
  for (const [i, shell] of shells.entries()) {
    const out = vec(0, 1, 0).applyQuaternion(shell.turn), wide = shell.wide * s * (2.3 + .5 * noise(i * 7));
    moss.part(new T.CircleGeometry(wide, 7, noise(i) * 6).scale(1.25, 1, 1).applyQuaternion(turn.setFromUnitVectors(forward, out))
      .translate(...shell.home.clone().addScaledVector(out, .06 + .004 * i).toArray()), ["#6f9566", "#7fa46c", "#5f875f"][i % 3]);
  }
  const green = mesh(scene, moss.finish(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, transparent: true }));
  const centre = face(0, 0);
  return { shells, green, spot: centre.point.clone(), out: centre.out };
}

function shade(scene) {
  const disc = mesh(scene, new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    color: "#102a36", transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  disc.renderOrder = 1;
  return disc;
}

function rod(builder, a, b, r, color, sides = 6) {
  const from = vec(...a), to = vec(...b), delta = to.clone().sub(from);
  builder.part(new T.CylinderGeometry(r, r, delta.length() + r * .6, sides, 1, true)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, delta.clone().normalize()))
    .translate(...from.lerp(to, .5).toArray()), color);
}
// An anchor with its ring at the origin and its flukes below, facing the view.
function anchorShape() {
  const iron = meshBuilder(T), metal = "#3b4f63", dark = "#2c3d50", tip = "#e0843f";
  iron.part(new T.TorusGeometry(.2, .06, 6, 12).translate(0, -.16, 0), metal);
  rod(iron, [0, -.34, 0], [0, -2.1, 0], .1, metal, 7);
  rod(iron, [-.62, -.62, 0], [.62, -.62, 0], .085, tip, 6);
  for (const side of [-1, 1]) {
    rod(iron, [0, -2.1, 0], [side * .5, -2.0, 0], .1, metal);
    rod(iron, [side * .5, -2.0, 0], [side * .86, -1.6, 0], .09, metal);
    iron.triangle([side * .62, -1.74, .1], [side * 1.14, -1.62, 0], [side * .78, -1.2, 0], tip);
    iron.triangle([side * .62, -1.74, -.1], [side * .78, -1.2, 0], [side * 1.14, -1.62, 0], tip);
    iron.triangle([side * .62, -1.74, .1], [side * .78, -1.2, 0], [side * .62, -1.74, -.1], metal);
    iron.triangle([side * .62, -1.74, .1], [side * .62, -1.74, -.1], [side * 1.14, -1.62, 0], dark);
  }
  return iron.finish();
}

export function hullSea({ renderer, canvas, captain, keep }) {
  const scene = new T.Scene(), clock = { value: 0 }, view = viewOf(VIEW), s = SHIP.scale;
  scene.background = new T.Color(WATER);
  scene.fog = new T.Fog(WATER, 18.5, 46);
  light(scene);

  // Keel up: turned over about its length, not mirrored, with the bow to the north.
  const ship = keep(createShip(T, { repaired: false }));
  ship.root.rotation.y = Math.PI / 2;
  ship.root.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), Math.PI));
  ship.root.scale.setScalar(s);
  ship.root.position.set(SHIP.x, SHIP.water, 0);
  scene.add(ship.root);
  ship.root.updateMatrixWorld(true);
  // This sea has its own barnacles and anchor, where the view shows them.
  ship.barnacles.visible = ship.anchor.visible = false;
  const hull = ship.root.children[0], material = hull.material;
  // A little warmer and lighter than the shared boat, so that the planks stand clear of the water.
  const planks = material.clone();
  planks.color.setRGB(1.16, 1.07, .96);
  hull.material = planks;

  // The boat's outline where it meets the sea, for the dark water close round it.
  const probe = new T.Raycaster(), box = new T.Box3().setFromObject(hull), half = [], STATIONS = 30;
  for (let i = 0; i < STATIONS; i++) {
    const z = box.min.z + (box.max.z - box.min.z) * (i + .5) / STATIONS;
    probe.set(vec(SHIP.x + 30, SHIP.water + .2, z), vec(-1, 0, 0));
    const hit = probe.intersectObject(hull, false)[0];
    half.push(hit ? Math.abs(hit.point.x - SHIP.x) : 0);
  }
  const outline = (x, z) => {
    const u = (z - box.min.z) / (box.max.z - box.min.z) * STATIONS - .5, i = Math.max(0, Math.min(STATIONS - 2, Math.floor(u)));
    const wide = half[i] + (half[i + 1] - half[i]) * Math.max(0, Math.min(1, u - i));
    return Math.max(Math.abs(x - SHIP.x) - wide, box.min.z - z, z - box.max.z);
  };
  depths(scene, clock, outline);
  const wall = bank(scene, BANK);
  const dots = Array.from({ length: 150 }, (_, i) => [noise(i * 3) * 26 - 13, SHIP.water + .4 + noise(i * 3 + 1) * 8, 26 - noise(i * 3 + 2) * 52]).flat();
  scene.add(new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dots, 3)),
    new T.PointsMaterial({ color: "#d7ffff", size: .05, transparent: true, opacity: .5, depthWrite: false })));

  const beds = [shellBed(scene, hull, material, SHIP.x + 1.25 * s, 3.2 * s), shellBed(scene, hull, material, SHIP.x - 1.2 * s, -2.6 * s)];
  const propeller = ship.propeller.getWorldPosition(vec());

  // The anchor lies caught among the stones at the foot of the quay, off the bow; its line runs
  // to the bow, where it goes up the boat's side.
  probe.set(vec(SHIP.x - 30, SHIP.water + .3, -7.0 * s), vec(1, 0, 0));
  const fair = probe.intersectObject(hull, false)[0]?.point ?? vec(SHIP.x - .7 * s, SHIP.water + .3, -7.0 * s);
  const caught = vec(BANK + 2.5, SEA.bed - .15, -7.21 * s + .9), stowed = fair.clone().add(vec(-.28, .25, 0));
  const lie = vec(-.86, .05, -.5).normalize(), flatUp = UP.clone().addScaledVector(lie, -UP.dot(lie)).normalize();
  const lying = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(vec().crossVectors(lie.clone().negate(), flatUp), lie.clone().negate(), flatUp));
  const hanging = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(vec(1, 0, 0), vec(0, -1, 0), vec(0, 0, -1)));
  // The stone it lies on, and the one that holds a fluke.
  const stones = rocks(scene, [[caught.x - .5, caught.y - 1.25, caught.z - .4, 1.7, 1.1, 1.6], [caught.x - 2.15, caught.y + .1, caught.z - 1.75, .62, .5, .6]]);
  const anchor = mesh(scene, anchorShape(), material, caught.x, caught.y, caught.z);
  anchor.scale.setScalar(1.25);
  const line = mesh(scene, new T.CylinderGeometry(.075, .075, 1, 6, 1, true).translate(0, .5, 0), flat("#c9a878"));
  const robot = makeRobot(scene, T);
  const cargo = mesh(robot.body, new T.IcosahedronGeometry(.125, 1), flat("#8f9450"), 0, -.32, 0);
  cargo.scale.set(1.35, .63, 1.3);
  cargo.visible = false;
  const glow = softLight(scene);

  const crew = new T.Group();
  scene.add(crew);
  crew.add(captain.root);
  const breath = makeBreath(crew);
  const shades = [shade(scene), shade(scene)], solid = [hull, wall, stones];
  for (const item of solid) item.updateMatrixWorld(true);

  // Each job: where it is on the boat, where that shows on the swimming level, and where the
  // captain keeps to while it is done.
  const job = (spot, below, aside) => {
    const place = levelImage(spot);
    return { spot, place, stand: standFor(place, below, aside) };
  };
  const jobs = {
    net: job(propeller.clone().add(vec(-.3 * s, .3 * s, .35 * s)), 1.7, -1.35),
    shellsAft: job(beds[0].spot, 1.75, -1.55),
    shellsFore: job(beds[1].spot, 1.75, 1.55),
    anchor: job(caught.clone().addScaledVector(lie, 1.5), 1.1, 2.5),
  };

  const eye = new T.OrthographicCamera(-5, 5, 9, -9, -12, 85);
  // Turned once, here. From now on only its place changes.
  eye.position.set(0, 0, 0);
  eye.lookAt(...view.forward);
  eye.updateMatrixWorld();
  // Breath goes to the boat's bottom, which is the way up for the diver: into the picture, and a
  // little aside so that it shows past his shoulder.
  const sink = Object.assign(Object.create(eye), { up: vec(.42, -.85, -.3).normalize() });
  const centre = { x: 0, z: 0 }, goal = { x: 0, z: 0 }, projected = vec(), actor = {}, swimCamera = new SwimCamera();
  const from = vec(), to = vec(), axis = vec(), normal = vec();
  let placed = false, lean = 0;
  function fit(width, height) {
    const tall = viewTall(width, height), wide = tall * width / Math.max(height, 1);
    eye.left = -wide / 2;
    eye.right = wide / 2;
    eye.top = tall / 2;
    eye.bottom = -tall / 2;
    eye.updateProjectionMatrix();
  }
  fit(canvas.clientWidth || 1, canvas.clientHeight || 1);
  // Everything is made ready now, so that nothing stalls the picture when it first comes into sight.
  const hidden = [glow, cargo, ...shades].map(node => [node, node.visible]);
  for (const [node] of hidden) node.visible = true;
  try { renderer.compile(scene, eye); } catch { /* It is only a head start. */ }
  for (const [node, visible] of hidden) node.visible = visible;

  // The shadow of a swimmer on whatever lies under him: its place, its tilt and its darkness.
  function cast(disc, x, y, z, length, width, heading, dt) {
    probe.set(from.set(x, y, z), to.set(0, -1, 0));
    const hit = probe.intersectObjects(solid, false)[0], dark = shadeFor(hit ? hit.distance : null);
    const k = disc.userData.placed ? blend(16, dt) : 1;
    disc.material.opacity += (dark - disc.material.opacity) * (disc.userData.placed ? blend(9, dt) : 1);
    disc.visible = disc.material.opacity > .004;
    if (!hit) return;
    // It lies on the planks, but never stands up on the side of the keel.
    normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    if (normal.y < 0) normal.negate();
    normal.lerp(UP, normal.y < .5 ? 1 : .35).normalize();
    axis.copy(hit.point).addScaledVector(normal, .05);
    disc.position.lerp(axis, k);
    disc.position.x = axis.x;
    disc.position.z = axis.z;
    disc.userData.up = (disc.userData.up ?? normal.clone()).lerp(normal, k).normalize();
    disc.quaternion.setFromUnitVectors(UP, disc.userData.up);
    disc.rotateY(-heading);
    disc.scale.set(width, 1, length);
    disc.userData.placed = true;
  }

  function follow(p, time, dt, working = false) {
    // The same smoothing of the stroke, and the same place on the screen, as the look down.
    const aim = swimCamera.follow(p, dt, !placed);
    goal.x = aim.x;
    goal.z = aim.z;
    if (placed) followStep(centre, goal, dt);
    else Object.assign(centre, goal);
    placed = true;
    eye.position.set(centre.x - view.forward[0] * VIEW.back, SEA.swim - view.forward[1] * VIEW.back, centre.z - view.forward[2] * VIEW.back);
    eye.updateMatrixWorld();
    Object.assign(actor, p, { air: 1, pose: 1, deck: false, shining: working });
    captain.root.scale.setScalar(CAPTAIN.scale);
    captain.draw(actor, time, dt, 1, 0);
    // At work his hands go to the boat's bottom.
    lean += ((working ? 1 : 0) - lean) * blend(7, dt);
    captain.tilt.rotation.x += .62 * lean;
    captain.root.updateMatrixWorld(true);
    breath.update(captain, actor, sink, time, 1, 0, 1);
    cast(shades[0], p.x, p.y, p.z, SHADE.length * CAPTAIN.scale, SHADE.width * CAPTAIN.scale, p.heading, dt);
  }

  // What the record says, drawn. `doing` is the job in hand and how far along it is (0 to 1);
  // `since` is how long ago each job was finished in this visit, for what happens afterwards.
  function show(done, doing, since, time, dt) {
    ship.net.visible = !done.net || since.net < .5;
    if (ship.net.visible) {
      const pull = done.net ? smooth(since.net / .5) : 0, shake = doing?.id === "net" ? doing.u : 0;
      ship.net.scale.setScalar((1 - .8 * pull) * (1 + .035 * shake * Math.sin(time * 31)));
      ship.net.position.set(0, 0, 0);
      if (pull) ship.net.position.copy(ship.root.worldToLocal(hand.clone())).multiplyScalar(pull).add(vec(-6.9, -1.84, 0).multiplyScalar(pull * .8));
    }
    cargo.visible = done.net && since.net >= .5;
    // Freed, the propeller runs up and then keeps turning slowly.
    if (done.net) ship.propeller.rotation.x += dt * (1.3 + 9 * Math.exp(-Math.max(0, since.net - .4) / 1.3) * smooth(since.net / .6));
    for (const [i, bed] of beds.entries()) {
      const id = i ? "shellsFore" : "shellsAft", u = done[id] ? 1 : doing?.id === id ? doing.u : 0, age = done[id] ? since[id] : 0;
      bed.green.visible = u < 1;
      bed.green.material.opacity = 1 - smooth(u * 1.15);
      for (const [k, shell] of bed.shells.entries()) {
        // They come off one after another and go to the robot.
        const start = .12 + .7 * k / bed.shells.length, fly = Math.max(0, Math.min(1, (u - start) / .18 + age / .35));
        shell.item.visible = fly < 1;
        shell.item.position.copy(shell.home).lerp(hand, smooth(fly));
        shell.item.scale.setScalar(1 - .75 * smooth(fly));
        if (!fly && doing?.id === id) shell.item.position.addScaledVector(bed.out, .05 * Math.sin(time * 37 + k));
      }
    }
    // Worked loose, the anchor is hauled along its line and stands against the bow.
    const wiggle = doing?.id === "anchor" ? doing.u : 0, haul = done.anchor ? smooth((since.anchor - .15) / 2.3) : 0;
    anchor.position.copy(caught).lerp(stowed, haul);
    anchor.position.y += .3 * wiggle * wiggle * (1 - haul) + 1.1 * Math.sin(Math.PI * haul);
    anchor.quaternion.copy(lying).slerp(hanging, haul);
    anchor.rotateZ(.2 * wiggle * Math.sin(time * 19));
    from.copy(fair);
    to.copy(anchor.position);
    axis.subVectors(to, from);
    line.position.copy(from);
    line.scale.set(1, axis.length(), 1);
    line.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, axis.normalize());
  }
  // The robot keeps where it does in chapters one to four, at the captain's left and a little
  // behind, and goes to the work when there is some.
  const hand = vec(), berth = vec();
  let berthed = false;
  function helper(p, job, time, dt) {
    robot.pose(p, dt, time, { aim: job?.spot, lightOn: !!job, working: !!job, waiting: false });
    // At work it keeps to the other side of the work from the captain, so that the work shows between them.
    if (job) berth.set(job.place.x - (job.stand.x - job.place.x) * .95, SEA.swim - .5, job.place.z + (job.stand.z - job.place.z) * .3);
    else berth.set(p.x - 1.77, SEA.swim + .5, p.z + .82);
    hand.lerp(berth, berthed ? 1 - Math.exp(-dt * (job ? 7 : 3.6)) : 1);
    berthed = true;
    robot.body.position.copy(hand);
    robot.body.position.y += .06 * Math.sin(time * 3.3);
    cast(shades[1], hand.x, hand.y, hand.z, .46, .46, 0, dt);
  }
  function project(pos) {
    projected.set(pos.x, pos.y, pos.z).project(eye);
    return { x: (projected.x + 1) * canvas.clientWidth / 2, y: (1 - projected.y) * canvas.clientHeight / 2, depth: projected.z };
  }
  function lightOn(spot, size, opacity) {
    glow.visible = opacity > 0;
    if (!glow.visible) return;
    glow.position.set(spot.x, spot.y, spot.z);
    glow.scale.setScalar(size);
    glow.material.opacity = opacity;
  }
  return { kind: "ship", scene, clock, ship, breath, eye, fit, follow, show, helper, project, lightOn, jobs, wall, centre, shades };
}
