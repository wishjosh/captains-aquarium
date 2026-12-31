// The places of the dive: the ship on the face of the sea, the slope of the trench with its ledge, the mud of the floor,
// and what the submersible works with there: an arm, a basket, and the cloud a sudden pull stirs up.
import { T, LOOK, shared, uniforms, head, raw, glslRaw } from "./mariana-look.mjs?v=kid72";
import { K, glowSprite, kit } from "./mariana-sub.mjs?v=kid72";
import { FLOOR, cloudOf } from "./mariana-rules-floor.mjs?v=kid72";
import { SLOPE } from "./mariana-rules-slope.mjs?v=kid72";
import { smooth } from "./mariana-rules-kit.mjs?v=kid72";
import { paint as P } from "./palette.mjs?v=kid72";

const { PI, sin, cos, min, max, hypot, atan2, acos } = Math;
const seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const colour = hex => raw(hex);

// ---- The ground: in the dark it is a shade lighter than the water, and in the lamp it has its colours. ----
// `wall`: the slope is made out beside a window too: a little lighter than the floor, and still darker than the submersible.
const groundMaterial = (wall = false) => new T.ShaderMaterial({
  uniforms: uniforms(), side: T.DoubleSide,
  vertexShader: `attribute vec3 tint; varying vec3 vTint, vView;
    void main() { vTint = tint; vec4 view = modelViewMatrix * vec4(position, 1.); vView = view.xyz; gl_Position = projectionMatrix * view; }`,
  fragmentShader: `${head}
    varying vec3 vTint, vView;
    void main() {
      vec2 at = here();
      vec3 N = normalize(cross(dFdx(vView), dFdy(vView)));
      if (N.z < 0.) N = -N;
      float light = lampAt(at);
      vec3 L = normalize(vec3((lamp.xy - at) * .7, 2.2));
      vec3 shown = vTint * (.58 + .44 * max(0., dot(N, L)) + .16 * N.y) * mix(vec3(.93, .95, 1.06), vec3(1.05, 1.01, .95), light);
      vec3 dark = waterAt(at) * ${wall ? "(1.12 + .28 * N.z * N.z + .58 * max(0., N.y) + .12 * N.x) + vec3(.024, .032, .054)" : "(1.06 + .20 * N.z * .5 + .55 * max(0., N.y)) + vec3(.012, .016, .034)"};
      gl_FragColor = vec4(mix(dark, shown, light), 1.);
    }`,
});
// Rows of points, joined to a skin of broad faces. A row: [[x, y, z, tint], …].
function skin(rows) {
  const place = [], tint = [], index = [], wide = rows[0].length;
  for (const row of rows) for (const [x, y, z, c] of row) { place.push(x, y, z); tint.push(c.x, c.y, c.z); }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < wide; i++) {
    const a = j * wide + i, b = a + 1, c = a + wide, d = c + 1;
    if ((i + j) % 2) index.push(a, b, c, b, d, c); else index.push(a, b, d, a, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(index);
  return g;
}
const mix = (a, b, k) => a.clone().lerp(b, k);

// The slope stands on the left and is turned over for the other side. Its zero is the ledge.
function slopeShape() {
  const c = LOOK.ground, rock = colour(c.rock), deep = colour(c.rockDeep), silt = colour(c.silt), rows = [];
  // [height, how far out it comes, how near to the eye, how much dust lies on it]
  const line = [];
  for (let y = 34; y > 1.2; y -= 1.45) line.push([y, -3.65 - .35 * sin(y * .83) - .3 * sin(y * 2.1 + 1), -2.6 - .5 * sin(y * 1.3), seed(y) * .35]);
  line.push([.95, -3.9, -3.4, .4], [.42, -3.2, -4.2, 1], [.22, .1, -3.6, 1], [.02, .62, -1.2, 1], [-.16, .86, .5, .95], [-.75, .92, .95, .25], [-1.7, .58, .8, .1]);
  for (let y = -3; y > -24; y -= 1.6) line.push([y, .2 + y * .11 - .3 * sin(y * 1.7), .4 + y * .05 + .3 * sin(y * 1.1), seed(y + 90) * .3]);
  for (const [j, [y, out, near, dust]] of line.entries()) {
    const row = [], ledge = y < .5 && y > -.3;
    for (let i = 0; i <= 17; i++) {
      const u = i / 17, n = seed(j * 17 + i * 5.3) - .5, x = out - (u ** 1.5) * 16 + (i ? n * .5 : 0);
      // Its edge turns away from the eye.
      const z = near + (ledge ? 0 : 1.5 * smooth(u * 8) - 1.5 + n * .75) + (ledge ? 0 : u * .6);
      row.push([x, y + (ledge ? n * .07 : n * .5), z, mix(mix(deep, rock, .35 + .65 * seed(i * 3.1 + j * 7.7)), silt, dust)]);
    }
    rows.push(row);
  }
  return skin(rows);
}
function floorShape() {
  const c = LOOK.ground, mud = colour(c.mud), deep = colour(c.mudDeep), top = colour(c.mudTop), rows = [];
  // From far behind to before the eye, then down.
  const line = [[-13, 1.35, .3], [-8.5, .86, .6], [-5.2, .50, .8], [-2.6, .20, .95], [-1, .06, 1], [.7, -.08, 1], [2, -.42, .7], [2.8, -1.1, .35], [3.2, -2.6, .1], [3.4, -14, 0]];
  for (const [j, [z, y, light]] of line.entries()) {
    const row = [];
    for (let i = 0; i <= 44; i++) {
      const x = -17 + i * 1.02, n = seed(i * 3.7 + j * 11.3) - .5, wave = .10 * sin(x * .7 + j) + .06 * sin(x * 1.9 + j * 2);
      row.push([x + n * .4, y + (Math.abs(z) < 1.2 ? .25 : 1) * (wave + n * .12), z + n * .4, mix(mix(deep, mud, .5 + .5 * light), top, max(0, light - .35) * (.35 + .65 * seed(i + j * 9)))]);
    }
    rows.push(row);
  }
  return skin(rows);
}
// What the small ones have come for: a pale heap of what has sunk from above.
function foodShape() {
  const c = LOOK.ground, pale = colour(c.food), low = colour(c.silt), rows = [];
  for (let j = 0; j <= 4; j++) rows.push(Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8, r = cos(j / 4 * PI / 2) * (.9 + .2 * seed(i + j * 4)); return [-cos(a) * .62 * r, sin(j / 4 * PI / 2) * .30 + .03 * seed(i * 2 + j), sin(a) * .5 * r, mix(low, pale, .5 + j / 8).multiplyScalar(1.18)]; }));
  return skin(rows);
}

// ---- The ship that waits on the face of the sea ----
function createShip(scene) {
  const root = new T.Group(), k = kit(), s = P.ship, hull = new T.Shape([[-168, 30], [-160, -30], [128, -30], [188, 46], [112, 40], [104, 26], [-60, 26]].map(p => new T.Vector2(...p)));
  const box = (hex, x, y, w, h, d) => k.add(new T.BoxGeometry(w, h, d), hex, [x, y, 0]);
  k.add(new T.ExtrudeGeometry(hull, { depth: 56, bevelEnabled: false }), s.trim, [0, 0, -28]);
  box(s.orange, -30, 22, 262, 9, 58);
  box(s.cream, 44, 52, 96, 46, 44); box(s.cream, 56, 88, 60, 28, 38); box(s.orange, 56, 104, 68, 6, 44);
  k.line(s.cream, 2.6, [[58, 106, 0], [58, 140, 0]]).oval(P.buoy.ring, 58, 142, 0, 4.5).line(s.cream, 1.8, [[44, 126, 0], [72, 126, 0]]);
  // The frame that lets the submersible down.
  for (const z of [-22, 22]) k.line(s.orange, 5, [[-128, 26, z], [-150, 88, z], [-172, 100, z]]);
  k.line(s.orange, 5, [[-172, 100, -22], [-172, 100, 22]]);
  k.oval(P.buoy.band, -70, 34, 14, 14, 12, 12).oval(s.brass, -18, 32, 10, 8, 9, 9);
  const body = new T.Mesh(k.done(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const glass = new T.MeshBasicMaterial(), w = kit();
  for (let i = 0; i < 5; i++) w.add(new T.BoxGeometry(11, 12, 2), "#ffffff", [10 + i * 17, 56, 22.5]);
  for (let i = 0; i < 3; i++) w.add(new T.BoxGeometry(14, 13, 2), "#ffffff", [38 + i * 18, 90, 19.5]);
  root.add(body, new T.Mesh(w.done(), glass));
  const lamps = [glowSprite(root, P.lantern.glass, [58 * K, 142 * K, .2], 1.6), glowSprite(root, P.lantern.glass, [44 * K, 56 * K, .8], 4.2)];
  scene.add(root);
  const by = colour(s.lightGlass), on = colour(P.lantern.core), now = new T.Vector3();
  return {
    root,
    draw(face, eye, half, night, time) {
      const far = 11, wide = 26 / (26 + far), side = half.x > 6 ? 5.2 : -2.2;
      root.visible = face < eye.y + half.y + 1 && face > eye.y - half.y - 5;
      if (!root.visible) return;
      // It stands far behind, with its keel on the line of the waves.
      root.position.set(eye.x + (side - eye.x * .4) / wide, eye.y + (face + .06 + .05 * sin(time * .7) - eye.y) / wide, -far);
      root.rotation.z = .012 * sin(time * .6);
      // On a tall screen it lies on the left, its bow away from him: the hook stands against the clear sky.
      const large = half.x > 6 ? .80 : .62;
      root.scale.set(half.x > 6 ? large : -large, large, large);
      now.copy(by).lerp(on, night);
      glass.color.setRGB(now.x, now.y, now.z, T.SRGBColorSpace);
      for (const lamp of lamps) lamp.material.opacity = night * .8;
    },
  };
}

// ---- The arm and the basket under the submersible ----
const LONG = 1.95; // each of the arm's two bones
function createTools(scene, flat) {
  const root = new T.Group(), tone = P.robot, part = (length, wide, hex) => {
    const mesh = new T.Mesh(kit().add(new T.CylinderGeometry(wide * .8, wide, length / K, 8), hex, [length / K / 2, 0, 0], [0, 0, -PI / 2]).oval(tone.blue, 0, 0, 0, wide * 1.55).done(), flat);
    root.add(mesh);
    return mesh;
  };
  const upper = part(LONG, 4.6, P.buoy.band), lower = part(LONG, 3.7, P.buoy.band), claw = new T.Group(), fingers = [];
  claw.add(new T.Mesh(kit().oval(tone.blue, 0, 0, 0, 6.5).done(), flat));
  for (const side of [-1, 1]) {
    const finger = new T.Mesh(kit().line(P.buoy.float, 2.3, [[0, 0, 0], [6, side * 7, 0], [14, side * 6.5, 0], [19, side * 1.6, 0]], 4).done(), flat);
    fingers.push([finger, side]);
    claw.add(finger);
  }
  root.add(claw);
  // An open basket: two hoops and the ribs between them.
  const basket = new T.Group(), b = kit(), hoop = (r, y, w) => b.add(new T.TorusGeometry(r, w, 6, 22), y ? P.buoy.band : P.buoy.float, [0, y, 0], [PI / 2, 0, 0]);
  hoop(31, 0, 2.6); hoop(25, -14, 1.6); hoop(18, -26, 1.8);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; b.line(P.buoy.band, 1.2, [[31 * cos(a), 0, 31 * sin(a)], [25 * cos(a), -14, 25 * sin(a)], [18 * cos(a), -26, 18 * sin(a)], [4 * cos(a), -27, 4 * sin(a)]], 3); }
  for (const a of [.35, PI - .35]) b.line(P.ship.brass, 1.6, [[31 * cos(a), 0, -31 * sin(a)], [24 * cos(a), 26, -20 * sin(a)]], 2);
  basket.add(new T.Mesh(b.done(), flat));
  root.add(basket);
  scene.add(root);
  const hand = { x: 0, y: 0 };
  let out = 0;
  return {
    root, basket, hand,
    /** `open`: 0..1, how far the basket has come out, and the arm with it. `to`: where the claw goes, or null: the arm slides in again. `grip`: 0..1, how firmly it holds. */
    draw(x, y, side, open, to, grip, dt) {
      root.visible = open > .01;
      if (!root.visible) { out = 0; return; }
      const from = { x: x + side * .95, y: y - 1.34 }, rest = { x: from.x + side * .3, y: from.y - .3 }, k = smooth(open), near = 1 - Math.exp(-dt * 9);
      out = to ? k : max(0, out - dt / 1.3);
      for (const bone of [upper, lower, claw]) bone.visible = out > .02;
      const long = LONG * (.16 + .84 * out), thin = long / LONG;
      const want = to ?? rest, goal = to ? { x: rest.x + (want.x - rest.x) * k, y: rest.y + (want.y - rest.y) * k } : { x: from.x + side * .3, y: from.y - .3 };
      if (hand.x === 0 || dt > .2) Object.assign(hand, goal);
      hand.x += (goal.x - hand.x) * near;
      hand.y += (goal.y - hand.y) * near;
      const dx = hand.x - from.x, dy = hand.y - from.y, far = min(long * 2 - .01, max(.12, hypot(dx, dy))), a = atan2(dy, dx), bend = acos(far / (2 * long)) * side;
      upper.position.set(from.x, from.y, 1.05);
      upper.rotation.z = a + bend;
      lower.position.set(from.x + long * cos(a + bend), from.y + long * sin(a + bend), 1.05);
      lower.rotation.z = a - bend;
      upper.scale.x = lower.scale.x = thin;
      claw.position.set(from.x + dx / (hypot(dx, dy) || 1) * far, from.y + dy / (hypot(dx, dy) || 1) * far, 1.1);
      claw.rotation.z = a - bend * .6;
      for (const [finger, turn] of fingers) finger.rotation.z = turn * (.42 - .40 * grip);
      basket.position.set(x + side * FLOOR.basket[0], y - FLOOR.basket[1] + .55 * (1 - k), .15);
      basket.scale.set(k, .25 + .75 * k, k);
    },
  };
}

// The cloud over the mud after a sudden pull. It rolls up, stands and sinks.
function createCloud(scene) {
  const count = 54, kind = new Float32Array(count * 4).map((_, i) => seed(i + 3)), g = new T.BufferGeometry(), at = { value: new T.Vector3() }, thick = { value: 0 }, age = { value: 0 };
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("kind", new T.BufferAttribute(kind, 4));
  const cloud = new T.Points(g, new T.ShaderMaterial({
    uniforms: uniforms({ at, thick, age }), transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 kind; uniform vec3 at; uniform float thick, age, time; uniform vec2 half_, size; varying float vA;
      void main() {
        float out_ = 1. - exp(-age * (1.6 + 1.4 * kind.w)), up = out_ * (.25 + 1.25 * kind.y) * mix(.35, 1., thick);
        vec2 p = at.xy + vec2((kind.x - .5) * (1.0 + 3.4 * out_) + .12 * sin(time * .8 + kind.z * 30.), up);
        vA = thick * (.30 + .28 * kind.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, .6 + kind.z * .9, 1.);
        gl_PointSize = (.75 + 1.1 * kind.z) * (.55 + .45 * out_) * size.x / (2. * half_.x);
      }`,
    fragmentShader: `${head} varying float vA;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        if (r > 1.) discard;
        vec2 p = here();
        gl_FragColor = vec4(mix(waterAt(p) * 1.25 + .03, ${glslRaw(LOOK.ground.cloud)}, lampAt(p)), pow(1. - r, 1.3) * vA);
      }`,
  }));
  cloud.frustumCulled = false;
  cloud.renderOrder = 7;
  scene.add(cloud);
  return { cloud, draw(bag, mud, dt) { cloud.visible = !!bag && bag.cloud > .01; if (!cloud.visible) { age.value = 0; return; } age.value = bag.cloud > .985 ? 0 : age.value + dt; thick.value = cloudOf(bag); at.value.set(bag.x, -mud, 0); } };
}

// The soft shade on the mud where something thin lies: a clear film would be lost on the pale floor.
function createShade(scene) {
  const strong = { value: 0 }, shade = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: uniforms({ strong }), transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${head} uniform float strong; varying vec2 vP;
      void main() {
        float r = length(vP), a = 1. - smoothstep(.25, 1., r);
        gl_FragColor = vec4(${glslRaw(LOOK.ground.mudShade)}, strong * a * lampAt(here()));
      }`,
  }));
  shade.renderOrder = 1;
  shade.visible = false;
  scene.add(shade);
  return { shade, draw(bag, mud) { shade.visible = !!bag && bag.packed === false && bag.lift < 1; if (!shade.visible) return; const up = smooth(bag.lift); strong.value = .8 * (1 - .8 * up); shade.position.set(bag.x + (bag.gx - bag.x) * smooth(bag.lift * 2.5), -mud + .03, .16); shade.scale.set(1.15 - .5 * up, .30, 1); } };
}

export function createPlace(scene, { flat }) {
  const ground = groundMaterial(), rock = groundMaterial(true), ship = createShip(scene), tools = createTools(scene, flat), cloud = createCloud(scene), shade = createShade(scene);
  const mesh = (shape, skin = ground) => { const m = new T.Mesh(shape, skin); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const wall = mesh(slopeShape(), rock), mud = mesh(floorShape()), food = mesh(foodShape());
  let floorAt = null, slopeAt = null;
  return {
    ship, tools, wall, mud, food, cloud: cloud.cloud,
    draw(s, { eye, half, face, night, x, y, side, dt, time }) {
      ship.draw(face, eye, half, night, time);
      if (s.zone === "slope") slopeAt = { d: s.ledge, side: s.seaside };
      const inside = (top, low) => top > eye.y - half.y - 1 && low < eye.y + half.y + 1;
      wall.visible = !!slopeAt && s.ledge !== undefined && inside(-slopeAt.d + 34, -slopeAt.d - 24) && s.zone !== "quiet";
      food.visible = wall.visible;
      if (wall.visible) {
        wall.position.set(0, -slopeAt.d, 0);
        wall.scale.x = slopeAt.side;
        food.position.set(-slopeAt.side * SLOPE.food, -slopeAt.d + .10, .15);
      }
      // The floor comes up while he is still on his way to it.
      const at = s.mud ?? (s.zone === "below" ? s.deepest + FLOOR.over : null);
      mud.visible = at !== null && inside(-at + 2, -at - 14);
      if (!mud.visible) floorAt = null;
      else { floorAt ??= x; mud.position.set(floorAt, -at, 0); mud.scale.x = s.seaside ?? 1; }
      const bag = s.bag;
      shade.draw(mud.visible ? bag : null, at ?? 0);
      cloud.draw(bag && mud.visible ? bag : null, at ?? 0, dt);
      tools.draw(x, y, side, bag?.clear ? smooth(bag.arm) : 0, bag && !bag.packed ? { x: bag.gx, y: -bag.gd } : null, bag && (bag.pull || bag.lift > .02) && !bag.packed ? 1 : 0, dt);
    },
  };
}
