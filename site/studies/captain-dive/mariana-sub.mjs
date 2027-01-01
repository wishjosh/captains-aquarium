// The submersible of the research station: a round clear ball in an orange boat, with Jin and the robot Buoy inside.
// It is built alike on both sides, so its nose can swing to the way it goes. The seat inside keeps its face to the eye.
import { mergeGeometries } from "../faceted-habitat/runtime/vendor/BufferGeometryUtils.js?v=kid75";
import { T, LOOK, glslRaw } from "./mariana-look.mjs?v=kid75";
import { makeRobot } from "./reef-robot.mjs?v=kid75";
import { paint as P } from "./palette.mjs?v=kid75";

const { PI, sin, cos, min, max, abs, exp } = Math;
const paint = LOOK.sub;
export const K = .0245; // the drawing below is in small steps; this is one of them in the units of the picture
export const BALL = 56 * K; // the clear ball
// The room it takes up in the picture, from its middle: nobody swims behind it.
export const BODY = Object.freeze({ x: 2.05, up: 1.45, down: 1.5 });
const NOSE = [66, -33, 0], HANG = [79, 47, 0], SWITCH = [[-46, -14, 40], [40, -34, 46]]; // the switch of the lamp, on the side of the nose: to the left, to the right

// Shapes with their colour on them, joined to one.
export function kit(facets = true) {
  const list = [], colour = new T.Color();
  const kit = {
    add(geometry, hex, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], scale = [1, 1, 1]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.deleteAttribute("uv");
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(...scale)));
      colour.set(hex);
      const data = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < data.length; i += 3) colour.toArray(data, i);
      g.setAttribute("color", new T.BufferAttribute(data, 3));
      list.push(g);
      return kit;
    },
    oval: (hex, x, y, z, w, h = w, d = w, roll = 0) => kit.add(new T.SphereGeometry(1, 16, 11), hex, [x, y, z], [0, 0, roll], [w, h, d]),
    line: (hex, width, points, steps = 5) => kit.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * steps, width, 6), hex),
    done() { const g = mergeGeometries(list); if (facets) g.computeVertexNormals(); g.scale(K, K, K); return g; },
  };
  return kit;
}

function hull() {
  const k = kit(), orange = P.buoy.float, cream = P.buoy.band, trim = P.ship.trim;
  // The tank behind the ball, its cream belt, and the round tail.
  k.oval(orange, -61, -12, 0, 29, 34, 27).oval(cream, -66, -12, 0, 14, 32.5, 27.5).oval(orange, -77, -12, 0, 14, 23, 21).oval(trim, -88, -12, 0, 12, 9, 9);
  k.add(new T.TorusGeometry(21, 4.2, 7, 24), cream, [-96, -12, 0], [0, PI / 2 - .28, 0]);
  // The boat under the ball: a dark keel, the orange body and the cream edge the ball sits in.
  k.oval(trim, -3, -42, 0, 51, 18, 44).oval(orange, -4, -34, 0, 61, 23, 58).oval(cream, -4, -23, 0, 60, 9, 59);
  for (const side of [-1, 1]) {
    k.line(trim, 3.4, [[-38, -51, side * 27], [-36, -62, side * 29], [27, -62, side * 29], [34, -52, side * 27]]);
    k.line(cream, 4, [[-47, -58, side * 30], [-38, -64, side * 30], [30, -64, side * 30], [42, -56, side * 30]]);
    for (let i = 0; i < 3; i++) k.oval(P.ship.brass, -23 + 10 * i, -37, side * 57.5, 2.8);
    // The small lamp behind.
    k.oval(P.beacon.iron, -45, -34, side * 40, 11, 10, 9);
  }
  // The big lamp on the nose.
  k.oval(trim, 53, -33, 0, 15, 15, 17).oval(P.lantern.brassLight, 58, -33, 0, 12, 13, 14);
  // The rod the drop hangs from.
  k.line(P.ship.brass, 2, [[54, -18, 0], [74, 6, 0], [84, 36, 0], [HANG[0], HANG[1] + 1, 0]], 6).oval(P.robot.blue, 55, -17, 0, 6.5).oval(cream, HANG[0], HANG[1] + 1, 0, 3.4);
  // A small mast on the tank.
  k.line(cream, 1.4, [[-58, 18, 0], [-59, 32, 0], [-66, 41, 0]]).oval(P.robot.blue, -58, 20, 0, 7, 5, 7).oval(P.lantern.brassLight, -66, 42, 0, 3.4);
  return k.done();
}
function cabin() {
  const k = kit();
  k.oval(P.ship.trim, -8, -20, -20, 31, 35, 12).oval(P.dinghy.motor, 4, -16, -33, 46, 36, 15);
  // A board before him, with its edge.
  k.oval(P.buoy.band, 34, -20, 14, 21, 7, 19).oval(P.dinghy.motorCap, 34, -17, 14, 18, 6, 16);
  return k.done();
}

// The skin of the ball: clear in the middle, bright where it turns away. It is there however dark it is.
const glass = shine => new T.ShaderMaterial({
  uniforms: { shine }, transparent: true, depthWrite: false,
  vertexShader: `varying vec3 vN;
    void main() { vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float shine; varying vec3 vN;
    void main() {
      vec3 n = normalize(vN);
      float rim = pow(1. - n.z, 2.);
      // Two soft windows of light on the upper left, and a thin one across from them.
      float gleam = smoothstep(.965, .985, dot(n, normalize(vec3(-.62, .56, .55)))) + .8 * smoothstep(.990, .995, dot(n, normalize(vec3(-.26, .78, .57))))
        + .6 * smoothstep(.984, .992, dot(n, normalize(vec3(.86, .18, .48))));
      gl_FragColor = vec4(mix(${glslRaw(P.wake)}, vec3(1.), gleam * .8), .035 + rim * mix(.80, .95, shine) + gleam * mix(.42, .7, shine));
    }`,
});
let mist;
/** One soft round glow, for lamps. */
export function glowSprite(parent, colour, [x, y, z], size) {
  if (!mist) {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 128;
    const g = sheet.getContext("2d"), stops = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, a] of [[0, 1], [.08, .9], [.21, .52], [.48, .2], [1, 0]]) stops.addColorStop(t, `rgba(255,255,255,${a})`);
    g.fillStyle = stops;
    g.fillRect(0, 0, 128, 128);
    mist = new T.CanvasTexture(sheet);
  }
  const m = new T.Sprite(new T.SpriteMaterial({ color: colour, map: mist, depthWrite: false, blending: T.AdditiveBlending }));
  m.scale.set(size, size, 1);
  m.position.set(x, y, z);
  m.renderOrder = 6;
  parent.add(m);
  return m;
}

export function createSub(scene, asset) {
  const root = new T.Group(), body = new T.Group(), boat = new T.Group(), inside = new T.Group(), shine = { value: 0 };
  scene.add(root);
  root.add(body);
  body.add(boat, inside);
  // Deep down the red and yellow go first: its paint fades to a grey blue, never to brown, and comes back in the lamp.
  const faded = { value: 0 }, lift = { value: 0 }, edge = new T.Color(paint.edge);
  const fade = (own, keep) => shader => {
    Object.assign(shader.uniforms, { faded, lift });
    shader.fragmentShader = "uniform float faded, lift;\n" + shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .88, 1.10) * (.05 + .82 * dot(diffuseColor.rgb, vec3(.34, .56, .10))), faded * ${keep});`).replace("#include <opaque_fragment>", `
      // Its edge is always there, however dark it is.
      outgoingLight += vec3(${edge.r}, ${edge.g}, ${edge.b}) * pow(1. - abs(normal.z), 2.2) * .5 * faded + diffuseColor.rgb * ${own} * lift;
      #include <opaque_fragment>`);
  };
  const painted = (own, keep) => {
    const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    material.onBeforeCompile = fade(own, keep);
    material.customProgramCacheKey = () => "mariana-sub" + own + keep;
    return material;
  };
  const flat = painted(".10", ".93"), room = painted(".22", ".75");
  boat.add(new T.Mesh(hull(), flat));
  inside.add(new T.Mesh(cabin(), room));
  const ball = new T.Mesh(new T.SphereGeometry(BALL, 40, 26), glass(shine));
  ball.position.x = K;
  ball.renderOrder = 5;
  body.add(ball);
  const own = hex => new T.MeshBasicMaterial({ color: hex }), point = (x, y, z) => [x * K, y * K, z * K];

  // The propeller, the lens on the nose and the small lamps have a light or a turn of their own.
  const screw = new T.Group(), blades = kit();
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; blades.add(new T.SphereGeometry(1, 8, 6), P.lamp, [0, 9 * cos(a), 9 * sin(a)], [a, 0, 0], [4, 10, 3.4]); }
  screw.add(new T.Mesh(blades.done(), flat));
  screw.position.set(...point(-96, -12, 0));
  boat.add(screw);
  const lensAt = own(paint.lensOff), lens = new T.Mesh(kit(false).oval(P.lantern.core, 65, -33, 0, 8.5, 11, 12).oval(P.lantern.core, -47, -35, 47, 7.5, 7, 5).oval(P.lantern.core, -47, -35, -47, 7.5, 7, 5).done(), lensAt);
  boat.add(lens);
  const beam = glowSprite(boat, P.lantern.glass, point(...NOSE), 92 * K), port = glowSprite(boat, P.lantern.glass, point(-46, -36, 0), 52 * K);
  const cabinLight = new T.PointLight(paint.cabin, 1, 4, 1);
  cabinLight.position.set(...point(14, 16, 62));
  inside.add(cabinLight);

  // Jin as he is in the rest of the game, in a chair. His head follows what he looks at.
  const jin = asset.scene, bones = {}, skin = [];
  jin.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; skin.push(o.material); } });
  for (const material of skin) {
    // He has a little light of his own, so that his face can be read in the dark and out in the sun.
    material.onBeforeCompile = fade(".34", ".34");
    material.customProgramCacheKey = () => "mariana-jin";
  }
  const legs = [bones.thigh_l, bones.thigh_r];
  const box = new T.Box3().setFromObject(jin, true), tall = 3.15;
  jin.scale.multiplyScalar(tall / (box.max.y - box.min.y));
  const mixer = new T.AnimationMixer(jin), sit = mixer.clipAction(asset.animations.find(a => a.name === "Sitting_Idle_Loop"));
  sit.play();
  mixer.update(0);
  const headAt = bones.Head.quaternion.clone(), place = new T.Group();
  // The arm on the side of the lamp: shoulder, elbow, hand. It is stretched toward the switch, from wherever the clip has it.
  const arms = Object.fromEntries([[1, "l"], [-1, "r"]].map(([side, k]) => [side, ["upperarm_", "lowerarm_", "hand_"].map(name => bones[name + k])]));
  const rest = Object.values(arms).flatMap(list => list.slice(0, 2)).map(bone => ({ bone, at: bone.quaternion.clone() }));
  const from = new T.Vector3(), to_ = new T.Vector3(), way = new T.Vector3(), by = new T.Quaternion(), was = new T.Quaternion();
  function stretch(side, k) {
    const [upper, lower, hand] = arms[side];
    way.set(...SWITCH[side > 0 ? 1 : 0]).multiplyScalar(K);
    inside.updateWorldMatrix(true, true);
    inside.localToWorld(way);
    for (const [bone, next, share] of [[upper, lower, .8 * k], [lower, hand, k]]) {
      bone.getWorldPosition(from);
      next.getWorldPosition(to_).sub(from).normalize();
      by.setFromUnitVectors(to_, from.negate().add(way).normalize());
      by.slerp(was.identity(), 1 - share);
      bone.getWorldQuaternion(was).premultiply(by);
      bone.quaternion.copy(bone.parent.getWorldQuaternion(by).invert().multiply(was));
      bone.updateWorldMatrix(false, true);
    }
  }
  place.add(jin);
  inside.add(place);
  // The middle of his face sits a little above the middle of the ball.
  place.updateMatrixWorld(true);
  const head = bones.Head.getWorldPosition(new T.Vector3());
  place.position.set(-7 * K, 7 * K - head.y, 9 * K);

  const holder = new T.Group(), buoy = makeRobot(holder, T);
  buoy.ripple.visible = false;
  buoy.body.scale.setScalar(23.5 * K);
  holder.position.set(...point(35, -2, 26));
  inside.add(holder);
  const beacon = glowSprite(holder, P.robot.lamp, point(0, 9, 8), 50 * K);

  // The drop hung outside: a string from the rod, and the clear drop at its end. It swings when the water moves.
  const string = new T.Group(), thread = new T.Mesh(new T.CylinderGeometry(.013, .013, 1, 4).translate(0, -.5, 0), own(paint.line));
  string.position.set(...point(...HANG));
  boat.add(string);
  string.add(thread);
  const drop = new T.Mesh(new T.SphereGeometry(1, 22, 16), new T.ShaderMaterial({
    transparent: true, uniforms: { faded },
    vertexShader: "varying vec3 vN; void main() { vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vN; uniform float faded;
      void main() {
        vec3 n = normalize(vN);
        float rim = smoothstep(.40, .95, 1. - n.z), gleam = smoothstep(.90, .95, dot(n, normalize(vec3(-.5, .6, .62)))) + .8 * smoothstep(.975, .985, dot(n, normalize(vec3(.42, -.52, .74))));
        // By day its edge is blue, so that it is seen before the bright sky.
        gl_FragColor = vec4(mix(mix(${glslRaw(paint.dropDay)}, ${glslRaw(paint.drop)}, max(faded, .0)), vec3(1.), gleam), .26 + .66 * rim + gleam * .6);
      }`,
  }));
  drop.renderOrder = 5;
  string.add(drop);

  const off = new T.Color(paint.lensOff), out = new T.Color(paint.lensDark), on = new T.Color(paint.lens);
  const turn = { to: 1, now: 1, lean: 0, look: 0, nod: 0, seat: .25 }, spare = new T.Euler(), quaternion = new T.Quaternion(), swing = { a: 0, v: 0 }, where = new T.Vector3();
  let shown = 0, lastX = null;
  return {
    root, body, boat, jin, bones, buoy, turn, swing, drop, flat,
    /** Which way its nose is: 1 to the right, -1 to the left. */
    get side() { return turn.to; },
    face(side) { turn.to = side; },
    dropAt: () => drop.getWorldPosition(where),
    /** A push on the hung drop, for the tail of somebody that is not seen. */
    push(v) { swing.v += v; },
    /**
     * `lamp`: 0..1. `deep`: 0..1, how much of the sun's colours is gone; `dim`: 0..1, how much the light in the ball is on.
     * `x`, `y`: its place. `share`: 0..1, how large the drop still is. `look`: what he looks at, from here ({ x, y }) or null.
     * `arm`: 0..1, his hand goes to the switch of the lamp.
     * `ask`: 0..1, the lens asks to be pressed. `hung`: whether the drop is there. `hush`: 0..1, everything inside grows quiet.
     */
    draw({ x, y, share, vx, deep, dim, lamp, look, ask = 0, arm = 0, hung = true, hush = 0, time, dt, reduced = false }) {
      const near = rate => 1 - exp(-rate * dt), t = reduced ? 0 : time;
      root.position.set(x, y + .03 * sin(t * 1.1), 0);
      if (abs(vx) > .55) turn.to = Math.sign(vx);
      // The nose comes round by the side of the eye.
      turn.now += max(-dt * 2.6, min(dt * 2.6, turn.to - turn.now));
      const round = turn.now * (1.5 - .5 * turn.now * turn.now), side = max(-1, min(1, vx / 2.1));
      turn.lean += (-side * .09 - turn.lean) * near(3);
      boat.rotation.y = -(1 - round) / 2 * PI - .16 * round;
      body.rotation.z = turn.lean;
      turn.seat += ((turn.to > 0 ? .25 : -.38) - turn.seat) * near(2.6);
      place.rotation.y = turn.seat;
      const to = look ? max(-1, min(1, look.x / 3)) * .8 : side * .3, nod = look ? max(-1, min(1, -look.y / 4)) * .36 : .04;
      turn.look += (to - turn.seat * .7 - turn.look) * near(2.6);
      turn.nod += (nod - turn.nod) * near(2.6);
      sit.time = t % sit.getClip().duration;
      // The clip writes his head only when it has changed: what was added last time is taken off first.
      bones.Head.quaternion.copy(headAt);
      for (const { bone, at } of rest) bone.quaternion.copy(at);
      mixer.update(0);
      headAt.copy(bones.Head.quaternion);
      for (const one of rest) one.at.copy(one.bone.quaternion);
      // His legs are down in the boat, out of sight.
      for (const leg of legs) leg.scale.setScalar(.001);
      bones.Head.quaternion.multiply(quaternion.setFromEuler(spare.set(turn.nod, turn.look, 0)));
      if (arm > .01) stretch(turn.to, arm);
      screw.rotation.x += dt * (reduced ? 0 : 1.6 + 9 * abs(side));
      shown = max(lamp, ask);
      lensAt.color.copy(off).lerp(out, deep).lerp(on, min(1, shown * 1.2));
      beam.material.opacity = .04 + .96 * shown;
      port.material.opacity = .02 + .7 * shown;
      port.position.z = 50 * K * (round > 0 ? 1 : -1);
      shine.value = lamp;
      faded.value = deep * (1 - lamp);
      lift.value = dim * (1 - .75 * lamp);
      cabinLight.intensity = (.35 + 2.4 * dim) * (1 - .55 * lamp) * (1 - .45 * hush);
      // Buoy's lamp is never out.
      const breath = sin(t * 1.7);
      buoy.lamp.material.emissiveIntensity = 1.4 + .25 * breath;
      buoy.halo.material.opacity = .42 + .08 * breath;
      beacon.material.opacity = (.62 + .12 * breath) * (1 - .3 * hush);
      buoy.body.position.y = .03 * sin(t * 1.5 + 1);
      buoy.body.rotation.set(.05, -.3 + turn.look * .6, .06 * sin(t * 1.2));
      for (const hub of buoy.hubs) hub.rotation.x += dt * 4;
      // The drop: a pendulum. It lags behind when the boat moves off, and answers a push.
      if (lastX !== null && dt > 0) swing.v += max(-.5, min(.5, (lastX - x) * .22));
      lastX = x;
      swing.v += (-9 * swing.a - .55 * swing.v) * dt;
      swing.a = max(-.95, min(.95, swing.a + swing.v * dt));
      const r = 19 * K * share, long = (10 + 20 * (1 - share)) * K;
      string.visible = hung;
      string.rotation.set(0, -boat.rotation.y, 0);
      string.rotation.z = (reduced ? 0 : .03 * sin(t * .9)) + swing.a;
      thread.scale.y = long;
      drop.scale.setScalar(r);
      drop.position.y = -long - r * .92;
    },
  };
}
