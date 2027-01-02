// The water under grandpa's big boat. The picture is what a diver sees looking up at the boat,
// held the other way up: the boat's bottom lies below like the sea floor of chapters one to four,
// the captain swims over it with his back to the view, and the view follows without ever turning.
import { T, makeBreath } from "./reef-world.mjs?v=kid78";
import { CAPTAIN, blend } from "./reef-motion.mjs?v=kid78";
import { SwimCamera } from "./kid-camera.mjs?v=kid78";
import { createShip } from "./far-ship.mjs?v=kid78";
import { softLight } from "./far-turtle-sea.mjs?v=kid78";
import { makeRobot } from "./reef-robot.mjs?v=kid78";
import { meshBuilder } from "./far-mesh.mjs?v=kid78";
import { flat, light, mesh, rocks, vec } from "./far-sea.mjs?v=kid78";
import { SEA, SHADE, SHIP, VIEW, followStep, levelImage, shadeFor, standFor, viewOf, viewTall } from "./far-hull-swim.mjs?v=kid78";
import { HAUL, lifting, swell } from "./far-hull-work.mjs?v=kid78";
import { bracePullFeet } from "./far-pull-pose.mjs?v=kid78";
import { palmReach } from "./hand-gestures.mjs?v=kid78";
import { paint } from "./palette.mjs?v=kid78";

const noise = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = u => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const WATER = paint.beds[2][1], BANK = -8.2, UP = vec(0, 1, 0);

// The sea the boat lies in, far beyond it: deep blue with slow, faint bands and no white, and
// darker close round the boat, where the boat keeps the light off. `outline` gives how far
// outside the boat's waterline a place is.
function depths(scene, time, outline) {
  const plane = new T.PlaneGeometry(90, 132, 60, 88).rotateX(-Math.PI / 2), at = plane.attributes.position;
  const shade = new Float32Array(at.count);
  for (let i = 0; i < at.count; i++) shade[i] = 1 - smooth(outline(at.getX(i), at.getZ(i)) / 2.8);
  plane.setAttribute("shade", new T.BufferAttribute(shade, 1));
  const material = new T.ShaderMaterial({
    uniforms: { time, low: { value: new T.Color(paint.beds[3][1]) }, high: { value: new T.Color(paint.beds[1][1]) }, dark: { value: new T.Color(paint.abyss) } },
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
export function barnacle(radius, tall, pale) {
  const shell = meshBuilder(T);
  shell.part(new T.CylinderGeometry(radius * .56, radius, tall, 6, 1, true).translate(0, tall / 2, 0), pale ? paint.hullWork.shellPale : paint.hullWork.shell);
  shell.part(new T.RingGeometry(radius * .26, radius * .56, 6).rotateX(-Math.PI / 2).translate(0, tall, 0), paint.hullWork.shellRim);
  shell.part(new T.CircleGeometry(radius * .27, 6).rotateX(-Math.PI / 2).translate(0, tall * .93, 0), paint.hullWork.shellMouth);
  return shell.finish();
}
export const SHELLS = [[0, 0, .17], [-.36, .12, .14], [.34, .16, .13], [.16, -.2, .13], [-.2, -.19, .12], [-.62, -.07, .11],
  [.6, -.08, .11], [-.08, .3, .11], [.48, .37, .11], [-.5, .34, .11], [.82, .2, .11]];
const GREENS = paint.kelp.slice(0, 3);

// A bed of barnacles on the boat's bottom, to one side of the keel: one shell for each box of
// the record's rows, each with the green that grows round its foot. `pick` chooses the shells.
function shellBed(parent, hull, material, greens, x, z, pick, size) {
  const ray = new T.Raycaster(), down = vec(0, -1, 0), s = SHIP.scale, forward = vec(0, 0, 1);
  const face = (du, dv) => {
    ray.set(vec(x + du * s, SEA.swim, z - dv * s), down);
    const hit = ray.intersectObject(hull, false)[0];
    if (!hit) return null;
    const out = hit.face.normal.clone().transformDirection(hull.matrixWorld);
    if (out.y < 0) out.negate();
    return { point: hit.point, out };
  };
  const centre = face(0, 0), shells = [];
  for (const [i, k] of pick.entries()) {
    const [du, dv, r0] = SHELLS[k], r = r0 * size, at = face(du * size, dv * size) ?? face(du * .4, dv * .4) ?? centre;
    const item = new T.Mesh(barnacle(r * s, r * s * 1.15, i % 3 === 0), material);
    item.quaternion.setFromUnitVectors(UP, at.out);
    item.position.copy(at.point).addScaledVector(at.out, -.03);
    parent.add(item);
    // The green grows round the foot of each shell, a finger off the planks, and goes with it.
    const moss = mesh(parent, new T.CircleGeometry(r * s * (2.3 + .5 * noise(i * 7)), 7, noise(i) * 6).scale(1.25, 1, 1), greens[i % 3]);
    moss.quaternion.setFromUnitVectors(forward, at.out);
    moss.position.copy(at.point).addScaledVector(at.out, .06 + .004 * i);
    shells.push({ item, moss, home: item.position.clone(), turn: item.quaternion.clone(), out: at.out, gone: null, at: { x: 0, y: 0 } });
  }
  return { shells, spot: centre.point.clone(), out: centre.out, side: Math.sign(x - SHIP.x) || 1 };
}

function shade(scene) {
  const disc = mesh(scene, new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    color: paint.cast, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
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
  const iron = meshBuilder(T), metal = paint.beacon.iron, dark = paint.far.ironDark, tip = paint.hullWork.anchorTip;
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

// A rope drawn as a row of short lengths between points that move.
function strands(parent, count, radius, color) {
  const rope = flat(color), bars = new T.InstancedMesh(new T.CylinderGeometry(radius, radius, 1, 5, 1, true).translate(0, .5, 0), rope, count);
  const pose = new T.Object3D(), along = vec();
  bars.frustumCulled = false;
  parent.add(bars);
  let n = 0;
  return {
    bars, rope,
    begin() { n = 0; },
    bar(from, to, thick = 1) {
      const length = along.subVectors(to, from).length();
      pose.position.copy(from);
      pose.quaternion.setFromUnitVectors(UP, along.divideScalar(length || 1));
      pose.scale.set(thick, length, thick);
      pose.updateMatrix();
      bars.setMatrixAt(n++, pose.matrix);
    },
    end() { bars.instanceMatrix.needsUpdate = true; },
  };
}

// The old net caught round the propeller: a patch of rope held to the boat by three knots along
// its upper edge. It gives to the hand that pulls its lower edge, and hangs looser as each knot goes.
// `knotAt` is the column of the upper edge that each knot of the record ties.
// `bearing` is the way the captain faces as he pulls at each.
const LOOSE = Object.freeze({ x: 0, y: 0 });
const NET = Object.freeze({ rows: 5, cols: 5, knotAt: [2, 4, 0], bearing: [.75, .9, -.9], rope: paint.ship.net, taut: paint.hullWork.netTaut });
function fouledNet(parent, at, R, D, N) {
  const { rows, cols } = NET, lines = strands(parent, rows * (cols - 1) + cols * (rows - 1), .055, NET.rope);
  const knots = NET.knotAt.map(() => mesh(parent, new T.IcosahedronGeometry(.23, 0), flat(paint.hullWork.knot)));
  const nodes = Array.from({ length: rows * cols }, () => vec()), slack = [0, 0, 0], half = [0, 0, 0];
  const calm = new T.Color(NET.rope), hot = new T.Color(NET.taut), drag = vec();
  let fresh = true;
  // How loose the upper edge is at a column: between two knots, as loose as they are together.
  const looseAt = j => [slack[2], (slack[2] + slack[0]) / 2, slack[0], (slack[0] + slack[1]) / 2, slack[1]][j];
  // `record` is the three knots of the record, `tug` the pull in hand if there is one and `pulled`
  // how far that has the lower edge from its place, `gather` how far the freed net has been bundled
  // up toward `toward`. `raise` brings what is in the captain's hands up to them.
  function place(record, tug, pulled, gather, toward, time, dt, beat, raise) {
    for (let k = 0; k < 3; k++) {
      slack[k] += (Number(record[k] === 1) - slack[k]) * (fresh ? 1 : blend(9, dt));
      half[k] += (Number(record[k] > 0 && record[k] < 1) - half[k]) * (fresh ? 1 : blend(12, dt));
    }
    fresh = false;
    const pull = beat?.held ? 1 : tug?.pull ?? 0, g = smooth(gather);
    drag.copy(R).multiplyScalar(pulled.x).addScaledVector(D, pulled.y);
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const u = (j - 2) / 2, v = i / (rows - 1), loose = looseAt(j), hang = Math.pow(v, 1.2);
      const node = nodes[i * cols + j].copy(at)
        .addScaledVector(R, u * (1.9 - .9 * v))
        .addScaledVector(D, (v - .42) * 3.4 + .35 * u * u * (1 - v) + 1.2 * loose * (1 - v))
        .addScaledVector(N, (.25 + (1 - u * u) * Math.sin(Math.PI * (.15 + .7 * v))) * (1 - .5 * loose) * (1 - .6 * pull)
          + .03 * Math.sin(time * 1.7 + i * 1.3 + j * 2.1) * (1 - pull))
        .addScaledVector(drag, hang + loose * (1 - hang) * .75);
      // When a knot gives, the net between the knots and the hands swings; the edge in the hands stays there.
      if (beat?.recoil) node.addScaledVector(R, -beat.way[0] * beat.recoil * 2.4 * hang * (1 - hang)).addScaledVector(D, -beat.way[1] * beat.recoil * 2.4 * hang * (1 - hang));
      raise(node, hang);
      node.addScaledVector(R, .10 * hang * pull ** 2 * Math.sin(time * 34 + i + j));
      if (g) node.lerp(toward, g);
    }
    lines.begin();
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      if (j + 1 < cols) lines.bar(nodes[i * cols + j], nodes[i * cols + j + 1], 1 - .55 * pull - .35 * g);
      if (i + 1 < rows) lines.bar(nodes[i * cols + j], nodes[(i + 1) * cols + j], 1 - .55 * pull - .35 * g);
    }
    lines.end();
    lines.rope.color.copy(calm).lerp(hot, pull * pull);
    for (const [k, knot] of knots.entries()) {
      // The knot in hand shows: it swells as the net is pulled, and stays bigger once it is half loose.
      const inHand = tug && !tug.done && tug.knot === k;
      const size = (1 - slack[k]) * (1 + .4 * half[k] + (inHand ? .12 * Math.sin(time * 6) + .3 * pull : 0)) * (1 - g);
      knot.visible = size > .02;
      knot.position.copy(nodes[NET.knotAt[k]]).addScaledVector(N, .1);
      knot.scale.setScalar(Math.max(size, .001));
    }
  }
  const edge = (rows - 1) * cols;
  return { place, grip: nodes[edge + 1], left: nodes[edge], right: nodes[edge + 2],
    show(on) { lines.bars.visible = on; if (!on) for (const knot of knots) knot.visible = false; } };
}

// The water the turning propeller throws astern.
function wash(scene, count = 72) {
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(.15, 0),
    new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .82, depthWrite: false }), count);
  const streaks = strands(scene, 10, .041, paint.foam);
  streaks.rope.transparent = true;
  streaks.rope.depthWrite = false;
  const start = vec(), end = vec();
  const list = Array.from({ length: count }, () => ({ at: vec(), go: vec(), age: 9, life: 1 })), pose = new T.Object3D();
  drops.frustumCulled = false;
  scene.add(drops);
  let owed = 0, next = 0, seed = 1, flow = 0;
  return function step(from, rate, dt) {
    const current = Math.min(1, rate / 75);
    flow += current * dt;
    streaks.bars.visible = current > .17;
    if (streaks.bars.visible) {
      streaks.rope.opacity = .52 * current;
      streaks.begin();
      for (let i = 0; i < 10; i++) {
        const stride = (flow * 1.35 + i / 10) % 1;
        const at = .62 + stride * 5, angle = 2 * Math.PI * noise(i + 39);
        start.set(from.x + Math.cos(angle) * (1 + .09 * at), from.y + Math.sin(angle) * (1 + .11 * at), from.z + at);
        end.copy(start);
        end.z += (.25 + .9 * current) * (1 - .68 * stride);
        streaks.bar(start, end);
      }
      streaks.end();
    }
    owed = Math.min(8, owed + rate * dt);
    while (owed >= 1) {
      owed--;
      const drop = list[next++ % count], a = noise(seed++) * 6.283, r = .4 + 1.2 * noise(seed++);
      drop.at.set(from.x + Math.cos(a) * r, from.y + Math.sin(a) * r * .8, from.z + .2);
      drop.go.set(Math.cos(a) * .7, Math.sin(a) * .5 - .2, 2.6 + 2.4 * noise(seed++));
      drop.age = 0;
      drop.life = .8 + .8 * noise(seed++);
    }
    for (const [i, drop] of list.entries()) {
      drop.age += dt;
      const u = drop.age / drop.life, size = u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.15 + .12)) : 0;
      if (u < 1) drop.at.addScaledVector(drop.go, dt);
      pose.position.copy(drop.at);
      pose.scale.setScalar(Math.max(size, .0001) * (.6 + .8 * noise(i)));
      pose.updateMatrix();
      drops.setMatrixAt(i, pose.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

// A fixed batch of faceted bubbles and sand, reused at each release.
function pullSpray(scene, right, down) {
  const count = 32, pose = new T.Object3D(), origin = vec();
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), flat(paint.foam), count);
  const foam = new T.Color(paint.foam), dust = new T.Color(paint.dust);
  for (let i = 0; i < count; i++) drops.setColorAt(i, i % 3 ? foam : dust);
  drops.frustumCulled = false;
  drops.visible = false;
  scene.add(drops);
  let age = 2, power = 0;
  return {
    emit(at, strength) { origin.copy(at); age = 0; power = strength; },
    show(dt) {
      age += dt;
      drops.visible = age < .68;
      if (!drops.visible) return;
      drops.count = Math.min(count, Math.round(6 + 23 * power));
      for (let i = 0; i < drops.count; i++) {
        const direction = noise(i + 10) * 2 * Math.PI, spread = (.45 + noise(i + 20) * 2) * (.52 + power) * (1 - Math.exp(-age * 6));
        pose.position.copy(origin).addScaledVector(right, Math.cos(direction) * spread)
          .addScaledVector(down, Math.sin(direction) * spread + age * (i % 3 ? -.85 : .45));
        pose.scale.setScalar(.12 * (1 - age / .68) * (.52 + power) * (.5 + noise(i + 30)));
        pose.updateMatrix();
        drops.setMatrixAt(i, pose.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}

export function hullSea({ renderer, canvas, captain, keep }) {
  const scene = new T.Scene(), clock = { value: 0 }, view = viewOf(VIEW), s = SHIP.scale;
  scene.background = new T.Color(WATER);
  scene.fog = new T.Fog(WATER, 18.5, 46);
  light(scene);
  // Across the screen, down it and out of it, as directions of the sea.
  const R = vec(...view.right), D = vec(...view.up).negate(), F = vec(...view.forward), N = F.clone().negate();

  // Keel up: turned over about its length, not mirrored, with the bow to the north. The boat and
  // what grows on it are one raft, which the swell lifts and lowers together.
  const raft = new T.Group();
  scene.add(raft);
  const ship = keep(createShip(T, { repaired: false }));
  ship.root.rotation.y = Math.PI / 2;
  ship.root.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), Math.PI));
  ship.root.scale.setScalar(s);
  ship.root.position.set(SHIP.x, SHIP.water, 0);
  raft.add(ship.root);
  ship.root.updateMatrixWorld(true);
  // This sea has its own barnacles, anchor and net, where the view shows them and the hand can work them.
  ship.barnacles.visible = ship.anchor.visible = ship.net.visible = false;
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
    new T.PointsMaterial({ color: paint.dust, size: .05, transparent: true, opacity: .5, depthWrite: false })));

  // Nine shells aft and six forward: the boxes of the record's three rows and two.
  const greens = GREENS.map(color => new T.MeshLambertMaterial({ color, flatShading: true, side: T.DoubleSide }));
  const beds = [shellBed(raft, hull, material, greens, SHIP.x + 1.25 * s, 3.2 * s, [0, 1, 2, 3, 4, 5, 6, 7, 8], 1),
    shellBed(raft, hull, material, greens, SHIP.x - 1.2 * s, -2.6 * s, [0, 1, 2, 3, 4, 7], 1.2)];
  const ROWS = [[0, 1, 2], [3, 4]];
  // The scraper in the captain's hand, and a light on each of the last few shells.
  const blade = meshBuilder(T);
  blade.part(new T.BoxGeometry(.5, .09, .2).translate(0, .06, 0), paint.ship.cream);
  blade.part(new T.BoxGeometry(.56, .05, .1).translate(0, .03, .14), paint.ship.orange);
  const tool = mesh(scene, blade.finish(), material), marks = [softLight(scene), softLight(scene), softLight(scene)];
  tool.visible = false;
  const propeller = ship.propeller.getWorldPosition(vec());
  const net = fouledNet(raft, propeller.clone().addScaledVector(N, .1), R, D, N), bubbles = wash(scene), spray = pullSpray(scene, R, D);
  const netHome = propeller.clone().addScaledVector(R, -.71).addScaledVector(D, 2.05), ropeHome = vec();
  // Turning fast, the blades show as one bright round.
  const whirl = mesh(scene, new T.CircleGeometry(1.62, 22), new T.MeshBasicMaterial({ color: paint.hullWork.whirl, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }),
    propeller.x, propeller.y, propeller.z);

  // The anchor lies caught among the stones at the foot of the quay, off the bow; its line runs
  // to the bow, where it goes up the boat's side.
  probe.set(vec(SHIP.x - 30, SHIP.water + .3, -7.0 * s), vec(1, 0, 0));
  const fair = probe.intersectObject(hull, false)[0]?.point ?? vec(SHIP.x - .7 * s, SHIP.water + .3, -7.0 * s);
  const caught = vec(BANK + 2.5, SEA.bed - .15, -7.21 * s + .9), stowed = fair.clone().add(vec(-.28, .25, 0));
  const lie = vec(-.86, .05, -.5).normalize(), flatUp = UP.clone().addScaledVector(lie, -UP.dot(lie)).normalize();
  const lying = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(vec().crossVectors(lie.clone().negate(), flatUp), lie.clone().negate(), flatUp));
  const hanging = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(vec(1, 0, 0), vec(0, -1, 0), vec(0, 0, -1)));
  // The stone it lies on, and the one that holds a fluke until the anchor is worked out from under it.
  const stones = rocks(scene, [[caught.x - .5, caught.y - 1.25, caught.z - .4, 1.7, 1.1, 1.6]]);
  const pin = rocks(scene, [[0, 0, 0, .62, .5, .6]]), pinHome = vec(caught.x - 2.15, caught.y + .1, caught.z - 1.75);
  const anchor = mesh(scene, anchorShape(), material, caught.x, caught.y, caught.z);
  anchor.scale.setScalar(1.25);
  // The points of the line from the anchor to the bow: his hands are at .3 of it. RAISED is how far each
  // comes up with his hands: past them it runs by his hip, and only then goes down to the bow.
  const LINE = [0, .1, .2, .3, .44, .58, .72, .86, 1], RAISED = [0, .4, .8, 1, 1.1, 1.06, .7, .25, 0];
  const line = strands(scene, LINE.length - 1, .075, paint.buoy.line), lineCalm = new T.Color(paint.buoy.line), lineReady = new T.Color(paint.hullWork.lineReady);
  const robot = makeRobot(scene, T);
  const cargo = mesh(robot.body, new T.IcosahedronGeometry(.125, 1), flat(paint.hullWork.cargo), 0, -.32, 0);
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
  // captain keeps to while it is done. `away` is how far to the other side of `side` the robot waits.
  const job = (spot, below, aside, away = .95, side = [below, aside]) => {
    const place = levelImage(spot);
    return { spot, place, stand: standFor(place, below, aside), side: standFor(place, ...side), away };
  };
  const jobs = {
    net: job(propeller.clone(), 2.13, -.18, 2.1, [2.75, -1.25]),
    shellsAft: job(beds[0].spot, 1.75, -1.55),
    shellsFore: job(beds[1].spot, 1.75, 1.55),
    anchor: job(caught.clone().addScaledVector(lie, 1.5), 1.35, 2.95, .95, [1.1, 2.5]),
    spin: job(propeller.clone(), 2.0, -2.35),
  };

  const eye = new T.OrthographicCamera(-5, 5, 9, -9, -12, 85);
  // Turned once, here. From now on only its place changes.
  eye.position.set(0, 0, 0);
  eye.lookAt(...view.forward);
  eye.updateMatrixWorld();
  // Breath goes to the boat's bottom, which is the way up for the diver: into the picture, and a
  // little aside so that it shows past his shoulder.
  const sink = Object.assign(Object.create(eye), { up: vec(.42, -.85, -.3).normalize() });
  const centre = { x: 0, z: 0 }, filmFrom = { x: 0, z: 0 }, goal = { x: 0, z: 0 }, projected = vec(), actor = {}, swimCamera = new SwimCamera();
  const from = vec(), to = vec(), axis = vec(), normal = vec();
  let placed = false, filming = false, lean = 0;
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
  const hidden = [glow, cargo, tool, ...marks, ...shades].map(node => [node, node.visible]);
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

  // What the hands are on, as `show` leaves it for `follow`: how far the work carries the
  // captain from where he stands, across the screen and down it, and the place of each hand.
  const hold = { across: 0, down: 0, strain: 0, recoil: 0, hands: [vec(), vec()], on: false, tow: false, bearing: 0, aside: 0 }, grasp = [vec(), vec()], poles = [vec(), vec()];
  const sine = Math.abs(Math.sin(VIEW.pitch));
  let reach = 0;
  // Pulling at the net or the line. `held` is how far he has taken hold (0 to 1), `bearing` the way he
  // faces, `braced` how hard he leans back, `handY` the height of his hands, and `pulled` how far
  // across and down the screen the thing in his hands is drawn from its place.
  const pulled = { x: 0, y: 0 }, chest = vec(), ahead = vec(), halfway = vec();
  let tow = 0, held = 0, bearing = 0, braced = 0, handY = SEA.swim + .36;
  // It goes out with the finger, and comes back no faster than he can swim with it.
  function pullTo(x, y, dt) {
    const dx = x - pulled.x, dy = y - pulled.y, out = Math.hypot(x, y) > Math.hypot(pulled.x, pulled.y);
    const step = Math.min(1, (out ? 26 : 6.5) * dt / (Math.hypot(dx, dy) || 1));
    pulled.x += dx * step;
    pulled.y += dy * step;
  }
  // Brings a place of the rope or the net up to the height of his hands along the line of sight: the
  // picture of it stays where it was, but it now lies before him and not far below him.
  const raise = (point, share) => { if (held > 0) point.addScaledVector(F, (handY - point.y) * held * share / F.y); };
  const turnBy = (from, to) => { const a = (to - from) % (2 * Math.PI); return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  // The place at the captain's own depth that shows on the same spot of the screen.
  const level = (point, out) => out.copy(point).addScaledVector(F, (SEA.swim - .3 - point.y) / F.y);
  const pxUnit = () => (canvas.clientHeight || 1) / viewTall(canvas.clientWidth || 1, canvas.clientHeight || 1);

  function follow(p, time, dt, working = false, motor = null) {
    if (motor) {
      // Track the swim to the stern without lagging behind the ready signal. The lens and view
      // axes are fixed, just as when the captain swims there using the stick.
      if (!filming) Object.assign(filmFrom, placed ? centre : p);
      const stand = motor.travel === 1 ? p : jobs.spin.stand;
      centre.x = filmFrom.x + (stand.x - filmFrom.x) * motor.travel;
      centre.z = filmFrom.z + (stand.z - filmFrom.z) * motor.travel;
      filming = true;
    } else {
      const aim = swimCamera.follow(p, dt, !placed);
      goal.x = aim.x;
      goal.z = aim.z;
      if (placed) followStep(centre, goal, dt);
      else Object.assign(centre, goal);
    }
    placed = true;
    eye.position.set(centre.x - view.forward[0] * VIEW.back, SEA.swim - view.forward[1] * VIEW.back, centre.z - view.forward[2] * VIEW.back);
    eye.updateMatrixWorld();
    const towing = hold.on && hold.tow;
    if (tow < .01) bearing = hold.bearing;
    if (towing) bearing += turnBy(bearing, hold.bearing) * blend(6.5, dt);
    tow += ((towing ? 1 : 0) - tow) * blend(towing ? 9 : 6, dt);
    if (tow < .003) tow = 0;
    held = smooth(tow);
    braced += (hold.strain - braced) * blend(14, dt);
    Object.assign(actor, p, { air: 1, pose: 1, deck: false, shining: working, treads: tow > 0 });
    actor.x += hold.across;
    actor.z += hold.down / sine;
    actor.heading = p.heading + turnBy(p.heading, bearing) * held;
    captain.root.scale.setScalar(CAPTAIN.scale);
    captain.draw(actor, time, dt, 1, 0);
    // Over the shells his hands go to the boat's bottom. Pulling, he leans back against the pull.
    lean += ((working && !hold.tow ? 1 : 0) - lean) * blend(7, dt);
    captain.tilt.rotation.x += .62 * lean - (.08 + .42 * braced + .29 * hold.recoil) * held;
    bracePullFeet(captain, poles[0], actor.heading, braced * held);
    captain.root.updateMatrixWorld(true);
    captain.bones.upperarm_l.getWorldPosition(chest).add(captain.bones.upperarm_r.getWorldPosition(ahead)).multiplyScalar(.5);
    if (!tow && lean < .02) handY = chest.y - .3;
    if (held > 0) {
      // What he holds stays where the finger has it: he keeps an arm's length behind it, whichever way he leans.
      const arm = .42 + .12 * braced + .1 * hold.recoil;
      for (const i of [0, 1]) {
        grasp[i].copy(hold.hands[i]).addScaledVector(F, (handY - hold.hands[i].y) * (1 - held) / F.y);
        poles[i].set(Math.cos(actor.heading), 0, Math.sin(actor.heading)).multiplyScalar(i ? .7 : -.7).addScaledVector(UP, -.8);
      }
      ahead.set(Math.sin(actor.heading), 0, -Math.cos(actor.heading));
      halfway.addVectors(grasp[0], grasp[1]).multiplyScalar(.5).addScaledVector(ahead, -arm).sub(chest);
      halfway.x += Math.cos(actor.heading) * hold.aside;
      halfway.z += Math.sin(actor.heading) * hold.aside;
      halfway.multiplyScalar(held);
      captain.root.position.x += halfway.x;
      captain.root.position.z += halfway.z;
      actor.x += halfway.x;
      actor.z += halfway.z;
      captain.root.updateMatrixWorld(true);
      for (const [i, side] of ["l", "r"].entries()) palmReach(T, captain, side, grasp[i], poles[i], held);
    }
    const rubbing = hold.on && !hold.tow;
    reach += ((rubbing ? 1 : 0) - reach) * blend(rubbing ? 12 : 8, dt);
    if (reach > .01 && !tow) for (const [i, side] of ["l", "r"].entries()) {
      level(hold.hands[i], grasp[i]);
      poles[i].copy(R).multiplyScalar(i ? .8 : -.8).addScaledVector(D, .6);
      captain.body.reach(side, grasp[i], poles[i], reach);
    }
    captain.root.updateMatrixWorld(true);
    breath.update(captain, actor, sink, time, 1, 0, 1);
    cast(shades[0], actor.x, actor.y, actor.z, SHADE.length * CAPTAIN.scale, SHADE.width * CAPTAIN.scale, actor.heading, dt);
  }

  // Where a finger on the screen (in page lengths) touches a bed of barnacles.
  const touched = vec(), bedAt = vec();
  function onBed(bed, x, y) {
    const at = project(bed.spot), unit = pxUnit();
    touched.copy(bed.spot).addScaledVector(R, (x - at.x) / unit).addScaledVector(D, (y - at.y) / unit);
    touched.addScaledVector(F, bedAt.copy(bed.spot).sub(touched).dot(bed.out) / F.dot(bed.out));
    return touched;
  }

  // What the record says, drawn. `work` is the job in hand: its id, its kind, the state of its
  // rule, and for the barnacles where the hand is on the page. `since` is how long ago each job
  // was finished in this visit, for what happens afterwards.
  const bot = vec(), berth = vec(), botStart = vec(), ring = vec(), bow = vec(), fall = vec(), ropeAt = vec(), before = vec(), grip = vec();
  const scrubAt = { x: 0, y: 0 };
  let begun = false, slid = 0, swellClock = 0, rocking = 0, ready = 0, scrubOn = -1, lastSpray = null;
  function show(record, done, work, since, time, dt, beat, motor) {
    const kind = work?.kind, state = work?.state ?? null;
    hold.across = hold.down = hold.strain = hold.recoil = 0;
    hold.on = hold.tow = false;
    hold.aside = 0;

    // The net: pulled by the hand, looser with each knot, and bundled off to the robot at the end.
    const tug = kind === "tug" ? state : null, netOn = !done.net || since.net < .6;
    net.show(netOn);
    const netBeat = beat?.kind === "tug" ? beat : null;
    if (tug) pullTo(netBeat?.held ? netBeat.x : tug.o.x, netBeat?.held ? netBeat.y : tug.o.y, dt);
    else if (kind !== "haul") pullTo(0, 0, dt);
    if (netOn) net.place(record.knots, tug, kind === "haul" ? LOOSE : pulled, done.net ? since.net / .6 : 0, bot, time, dt, netBeat, raise);
    cargo.visible = done.net && since.net >= .6;
    if (tug) {
      hold.on = !done.net || !!netBeat?.held;
      hold.tow = true;
      hold.strain = netBeat?.held ? 1 : tug.pull;
      hold.recoil = netBeat?.recoil ?? 0;
      // He keeps to the side he pulls toward and faces the net aslant, so that his hands show beside him.
      if (tug.knot >= 0) hold.bearing = NET.bearing[tug.knot];
      hold.hands[0].copy(net.grip).lerp(net.left, .3).add(raft.position);
      hold.hands[1].copy(net.grip).lerp(net.right, .3).add(raft.position);
    }

    // Buoy signals and spins the freed propeller. The wake grows without moving the camera.
    const speed = motor?.speed ?? 0;
    ship.propeller.rotation.x = (done.net ? .5 * Math.PI * smooth((since.net - .3) / 1.4) : 0) + (motor?.angle ?? 0);
    whirl.material.opacity = .32 * smooth((speed - 6) / 14);
    whirl.visible = whirl.material.opacity > .01;
    bubbles(propeller, speed * 3, dt);

    // Barnacles: rubbed loose they hop off the planks, tumble down the boat's side and are gone
    // in the deep, and the green round the foot goes with them.
    let lit = 0;
    tool.visible = false;
    if (kind !== "scrub") scrubOn = -1;
    for (const [i, bed] of beds.entries()) {
      const mine = kind === "scrub" && work.id === (i ? "shellsFore" : "shellsAft") ? state : null;
      if (mine && scrubOn !== i) { scrubOn = i; scrubAt.x = scrubAt.y = 0; }
      for (const [k, shell] of bed.shells.entries()) {
        const grip = mine ? mine.grip[k] : 1 - record.barnacles[ROWS[i][Math.floor(k / 3)]][k % 3];
        if (grip <= 0 && shell.gone === null) shell.gone = begun ? 0 : Infinity;
        if (shell.gone !== null) {
          shell.gone += dt;
          const u = shell.gone / .95;
          shell.item.visible = u < 1;
          shell.moss.visible = shell.gone < .3;
          if (shell.moss.visible) shell.moss.scale.setScalar(1 - smooth(shell.gone / .3));
          if (u < 1) {
            shell.item.position.copy(shell.home).addScaledVector(shell.out, .55 * Math.sin(Math.PI * Math.min(1, u * 1.5)));
            shell.item.position.x += bed.side * 2.1 * u * u;
            shell.item.position.y -= 1.7 * u * u;
            shell.item.position.z += .5 * u;
            shell.item.quaternion.copy(shell.turn);
            shell.item.rotateX(7 * u);
            shell.item.rotateZ(4 * u);
            shell.item.scale.setScalar(1 - .45 * u);
          }
          continue;
        }
        // Half rubbed off, it stands loose and trembles under the hand.
        const loose = 1 - grip, last = mine && mine.left <= 3;
        shell.item.position.copy(shell.home).addScaledVector(shell.out, .06 * loose * (1 + Math.sin(time * 43 + k)));
        shell.item.quaternion.copy(shell.turn);
        if (loose) shell.item.rotateZ(.3 * loose * Math.sin(time * 37 + k * 2));
        shell.item.scale.setScalar(last ? 1.12 + .1 * Math.sin(time * 7 + k) : 1);
        if (last && lit < marks.length) {
          const mark = marks[lit++];
          mark.visible = true;
          mark.position.copy(shell.home).addScaledVector(shell.out, .2).add(raft.position);
          mark.scale.setScalar(1.9);
          mark.material.opacity = .34 + .14 * Math.sin(time * 7 + k);
        }
      }
      if (mine && work.hand && !mine.done) {
        const at = onBed(bed, work.hand.x, work.hand.y), middle = project(bed.spot), unit = pxUnit(), k = blend(9, dt);
        hold.on = true;
        // He goes along with his hand and keeps below it and to his own side, so that his
        // helmet is never over the shells the hand is on.
        const side = -bed.side;
        scrubAt.x += ((work.hand.x - middle.x) / unit - side * .5 - scrubAt.x) * k;
        scrubAt.y += ((work.hand.y - middle.y) / unit - .2 - scrubAt.y) * k;
        hold.across = scrubAt.x;
        hold.down = scrubAt.y;
        hold.hands[side < 0 ? 1 : 0].copy(at);
        hold.hands[side < 0 ? 0 : 1].copy(at).addScaledVector(R, side * .7).addScaledVector(D, .8);
        tool.visible = true;
        tool.position.copy(at).addScaledVector(bed.out, .1);
        tool.quaternion.setFromUnitVectors(UP, bed.out);
      }
    }
    for (let i = lit; i < marks.length; i++) marks[i].visible = false;

    // The anchor: the swell lifts and lowers the boat, and the line tightens as it lifts. Each
    // pull at the right time works it a little further out from under the stone; then it is
    // hauled along its line and stands against the bow.
    const haul = kind === "haul" ? state : null, pulls = haul ? haul.hits : record.anchor === 1 ? HAUL.pulls : Math.floor(record.anchor * HAUL.pulls + 1e-6);
    const anchorBeat = beat?.kind === "haul" ? beat : null;
    const load = anchorBeat?.held ? pulls - 1 : pulls;
    slid += (load - slid) * (begun ? blend(13, dt) : 1);
    swellClock = haul ? haul.clock : swellClock + dt;
    rocking += ((haul && !haul.done ? 1 : 0) - rocking) * blend(2.2, dt);
    raft.position.y = -.3 * swell(swellClock) * rocking + (anchorBeat?.finalAnchor ? .44 * anchorBeat.thump : 0);
    raft.updateMatrixWorld(true);
    const stow = done.anchor ? smooth((since.anchor - .15) / 2.3) : 0, strain = anchorBeat?.held ? 1 : haul?.pull ?? 0;
    anchor.position.copy(caught).addScaledVector(lie, -.5 * slid - .1 * strain).lerp(stowed, stow);
    anchor.position.y += 1.1 * Math.sin(Math.PI * stow);
    if (haul && haul.clock - haul.hit < .32) anchor.position.y += .28 * Math.sin(Math.PI * (haul.clock - haul.hit) / .32);
    anchor.quaternion.copy(lying).slerp(hanging, stow);
    // Pulled at the wrong time it only shivers where it lies.
    const shiver = haul ? Math.max(0, 1 - (haul.clock - haul.missed) / .5) : 0;
    anchor.rotateZ(.07 * shiver * Math.sin(time * 46) + .03 * strain * Math.sin(time * 31));
    pin.position.copy(pinHome).addScaledVector(lie, .16 * slid);
    pin.position.y -= .12 * slid * slid + (anchorBeat?.thump ?? 0) * .22;
    pin.rotation.set(0, 0, .2 * slid + .05 * shiver * Math.sin(time * 46));
    ring.copy(anchor.position);
    bow.copy(fair).add(raft.position);
    // It hangs slack while the boat is low and draws straight as the boat rises or the hand pulls.
    const tight = done.anchor ? 1 : haul ? Math.max(strain, .5 + .5 * swell(haul.clock)) : .45;
    ready += ((haul && !haul.done && lifting(haul) ? 1 : 0) - ready) * blend(14, dt);
    fall.copy(D).multiplyScalar(1.3 * (1 - tight));
    ropeHome.lerpVectors(ring, bow, .3).addScaledVector(fall, 4 * .3 * .7);
    if (haul) pullTo(anchorBeat?.held ? anchorBeat.x : haul.o.x, anchorBeat?.held ? anchorBeat.y : haul.o.y, dt);
    const slack = haul || !kind ? pulled : LOOSE;
    grip.copy(ropeHome).addScaledVector(R, slack.x).addScaledVector(D, slack.y);
    raise(grip, 1);
    line.begin();
    before.copy(ring);
    for (let i = 1; i < LINE.length; i++) {
      const u = LINE[i], draw = u < .3 ? u / .3 : (1 - u) / .7;
      ropeAt.lerpVectors(ring, bow, u).addScaledVector(fall, 4 * u * (1 - u))
        .addScaledVector(R, slack.x * draw + (shiver * .16 + strain * .06) * draw * Math.sin(time * 37 + i));
      // As the anchor gives, the line swings to either side of the hands, which keep hold of it.
      ropeAt.addScaledVector(D, slack.y * draw - (anchorBeat?.recoil ?? 0) * 1.3 * draw * (1 - draw));
      raise(ropeAt, RAISED[i]);
      line.bar(before, ropeAt, (1 + .24 * ready) * (1 - .55 * strain));
      if (haul && u === .3) {
        hold.hands[1].copy(ropeAt).addScaledVector(from.subVectors(before, ropeAt).normalize(), .13);
        hold.hands[0].copy(ropeAt);
      } else if (haul && LINE[i - 1] === .3) hold.hands[0].addScaledVector(from.subVectors(ropeAt, before).normalize(), .13);
      before.copy(ropeAt);
    }
    line.end();
    line.rope.color.copy(lineCalm).lerp(lineReady, Math.max(.6 * ready, strain));
    if (haul) {
      hold.on = !haul.done || !!anchorBeat?.held;
      hold.tow = true;
      hold.strain = strain;
      hold.recoil = anchorBeat?.recoil ?? 0;
      // Side on, with the line past his near hip to the bow behind him.
      hold.bearing = -Math.PI / 2;
      hold.aside = .09;
    }
    if (beat?.played && beat.event !== lastSpray && !beat.held) {
      spray.emit(beat.kind === "haul" ? grip : net.grip, beat.power);
      // The view passes a fresh pose of this same release on each frame.
      lastSpray = beat.event;
    }
    if (!beat) lastSpray = null;
    spray.show(dt);
    begun = true;
  }
  // The robot keeps where it does in chapters one to four, at the captain's left and a little
  // behind, and goes to the work when there is some.
  let berthed = false, atPropeller = false;
  function helper(p, job, time, dt, motor) {
    if (motor) {
      if (!atPropeller) botStart.copy(berthed ? bot : berth.set(p.x - 1.77, SEA.swim + .5, p.z + .82));
      atPropeller = true;
      berth.copy(propeller).addScaledVector(R, 1.6).addScaledVector(N, .9).addScaledVector(D, .28);
      bot.lerpVectors(botStart, berth, motor.travel);
      bot.y += .48 * Math.sin(Math.PI * motor.travel);
      robot.pose({ ...p, x: bot.x, y: bot.y, z: bot.z }, dt, time, {
        aim: propeller, working: true, lightOn: true, sailSignal: Math.max(motor.flash, motor.speed / 31),
      });
    } else {
      robot.pose(p, dt, time, { aim: job?.spot, lightOn: !!job, working: !!job, waiting: false });
      if (job) berth.set(job.place.x - (job.side.x - job.place.x) * job.away, SEA.swim - .5, job.place.z + (job.side.z - job.place.z) * .3);
      else berth.set(p.x - 1.77, SEA.swim + .5, p.z + .82);
      bot.lerp(berth, berthed ? blend(job ? 7 : 3.6, dt) : 1);
    }
    berthed = true;
    robot.body.position.copy(bot);
    robot.body.position.y += .06 * Math.sin(time * 3.3);
    cast(shades[1], bot.x, bot.y, bot.z, .46, .46, 0, dt);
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
  // For the page: lengths of the screen, and where on it the hand finds each kind of work.
  const way = { x: 1, y: 0 };
  const works = {
    unit: pxUnit,
    // Where the finger's work begins on the page.
    grip(id) {
      if (id === "net") return project(net.grip);
      if (id === "anchor") return project(grip);
      return project(beds[id === "shellsFore" ? 1 : 0].spot);
    },
    guide(id) { return project(id === "net" ? netHome : ropeHome); },
    // Where each shell of a bed shows on the page.
    shells(id) {
      return beds[id === "shellsFore" ? 1 : 0].shells.map(shell => {
        const at = project(shell.home);
        shell.at.x = at.x;
        shell.at.y = at.y;
        return shell.at;
      });
    },
    // The way the anchor's line runs to the bow, on the page.
    lineWay() {
      const a = project(caught), b = project(fair), far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      way.x = (b.x - a.x) / far;
      way.y = (b.y - a.y) / far;
      return way;
    },
  };
  return { kind: "ship", scene, clock, ship, breath, eye, fit, follow, show, helper, project, lightOn, jobs, wall, centre, shades, works, raft };
}
