// The room of light as it is seen: a dark round room with a day of the lake thrown on its wall by a lamp, a visitor or two who look up at it,
// and what Jin wrote down in Palau in small frames beneath. The look into the room never moves. Every kind of thing is one mesh drawn in one call.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid76";
import { ROOM } from "./palau-light-rules.mjs?v=kid76";

const LOOK = paint.palauLight, FAR = 15, WALL = 12, BACK = -2.2; // how far the eye is from the picture, how round the wall is, and how far it lies behind
const flat = (hex, more) => new T.MeshBasicMaterial({ color: hex, ...more });
const colours = list => list.map(hex => new T.Color(hex));
const wallZ = x => BACK + WALL - Math.sqrt(Math.max(0, WALL * WALL - x * x));

// The four colours of the day mixed by how much of each time is in the light.
function mixed(list, light, out) {
  out.setRGB(0, 0, 0);
  for (let i = 0; i < 4; i++) { out.r += list[i].r * light[i]; out.g += list[i].g * light[i]; out.b += list[i].b * light[i]; }
  return out;
}

// ---- The room ----
// Lit by what is on the wall: brightest beside it, and lying as a pool on the floor before it.
const roomVertex = /* glsl */`
  attribute vec3 tint; varying vec3 colour, at;
  void main() { colour = tint; vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const roomFragment = /* glsl */`
  varying vec3 colour, at; uniform vec3 air, glow; uniform vec2 sun; uniform float ground;
  void main() {
    float off = length(at.xy) - ${ROOM.r.toFixed(1)}, near = exp(-max(0., off) * .42) * smoothstep(4., -1., at.z);
    float side = .6 + .4 * dot(normalize(at.xy + 1e-4), sun);
    vec2 pool = vec2(at.x * .8, at.z - 2.5);
    float low = exp(-dot(pool, pool) * .035) * step(at.y, ground + .02);
    gl_FragColor = vec4(colour * (air * (.62 + .38 * smoothstep(ground - 1., ground + 7., at.y) * step(ground + .02, at.y)) + glow * (.8 * near * side + .62 * low)), 1.);
    #include <colorspace_fragment>
  }`;
function shell() {
  const position = [], tint = [], index = [], c = new T.Color();
  const quad = (points, hex) => {
    const base = position.length / 3;
    c.set(hex);
    for (const p of points) { position.push(...p); tint.push(c.r, c.g, c.b); }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const middle = BACK + WALL, sides = 40, at = (i, r) => { const a = i / sides * 2 * Math.PI; return [r * Math.sin(a), middle - r * Math.cos(a)]; };
  for (let i = 0; i < sides; i++) {
    const [x, z] = at(i - .5, WALL), [u, w] = at(i + .5, WALL), hex = LOOK.wall[i % 2 ? 0 : 1];
    // A panel, its skirting board, and the floor in rings before it.
    quad([[x, .5, z], [u, .5, w], [u, 120, w], [x, 120, z]], hex);
    const [bx, bz] = at(i - .5, WALL - .16), [bu, bw] = at(i + .5, WALL - .16);
    quad([[bx, 0, bz], [bu, 0, bw], [bu, .5, bw], [bx, .5, bz]], LOOK.foot);
    quad([[bx, .5, bz], [bu, .5, bw], [u, .5, w], [x, .5, z]], LOOK.wall[2]);
    for (let k = 0; k < 6; k++) {
      const a = at(i - .5, WALL - k * 2), b = at(i + .5, WALL - k * 2), d = at(i + .5, WALL - k * 2 - 2), e = at(i - .5, WALL - k * 2 - 2);
      quad([[a[0], 0, a[1]], [e[0], 0, e[1]], [d[0], 0, d[1]], [b[0], 0, b[1]]], LOOK.floor[k % 2 ? 1 : i % 2 ? 0 : 2]);
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  return g;
}

// ---- The picture on the wall: water, the shade on the side of the sun, rings, and the dotted way of the sun round it ----
const RINGS = 6;
const waterVertex = /* glsl */`varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const waterFragment = /* glsl */`
  varying vec2 p; uniform vec2 sun; uniform vec3 far, near, shade, net, way; uniform float edge, dark, clock, flow, night; uniform vec4 rings[${RINGS}];
  const float R = ${ROOM.r.toFixed(1)};
  void main() {
    float r = length(p), w = dot(p, sun), u = dot(p, vec2(-sun.y, sun.x));
    vec3 c = mix(far, near, smoothstep(-R, R * .95, w));
    // Light on the water, running the way the sun is.
    float a = sin(w * 1.25 - flow + 1.6 * sin(u * .62 + clock * .23)), b = sin(u * 1.1 + 1.4 * sin(w * .7 - flow * .6) + clock * .17);
    c += net * (.05 + .05 * (1. - night)) * pow(max(0., 1. - abs(a + b) * .9), 3.);
    float x = u + ${ROOM.lake.x.toFixed(1)}, line = edge - (.75 * abs(sin(x * .62 + 1.1)) + .5 * abs(sin(x * 1.37 + .4)) - .6);
    c = mix(c, shade, dark * smoothstep(-.1, .1, w - line));
    for (int i = 0; i < ${RINGS}; i++) {
      vec4 k = rings[i];
      float d = length(p - k.xy) - k.z;
      c += net * k.w * (exp(-d * d * 9.) + .35 * exp(-(d + .5) * (d + .5) * 14.));
    }
    float cover = 1. - smoothstep(R - .3, R, r);
    // The way of the sun: dots, as over the curtain of the day. What lies under the ground is fainter.
    float turn = atan(p.y, p.x), cell = 6.2831853 / 44., o = (fract(turn / cell) - .5) * cell * R, dot_ = 1. - smoothstep(.055, .1, length(vec2(o, r - R)));
    float seen = dot_ * mix(.3, .85, smoothstep(-.3, .1, p.y / R));
    gl_FragColor = vec4(mix(c, way, seen), max(cover, seen));
    #include <colorspace_fragment>
  }`;

// ---- The dots of light ----
// `at`: place and size. `go`: how it moves across the picture, how bright it is, how warm. Drawn out along their way, they flow like water.
const HALO = 2.6;
const dotVertex = /* glsl */`
  attribute vec4 at, go; varying vec2 local; varying float len, lit, warm, soft;
  void main() {
    float s = length(go.xy);
    vec2 d = s > .02 ? go.xy / s : vec2(1., 0.);
    len = 1. + min(4.6, s * .5);
    local = position.xy * vec2(len + ${(HALO - 1).toFixed(1)}, ${HALO.toFixed(1)});
    lit = go.z; warm = go.w; soft = smoothstep(2., 9., at.z);
    vec2 q = local * at.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(at.xy + d * q.x + vec2(-d.y, d.x) * q.y, at.z, 1.);
  }`;
const dotFragment = /* glsl */`
  varying vec2 local; varying float len, lit, warm, soft; uniform vec3 core, rim, halo;
  void main() {
    // A drop with a tail: thinner and fainter the farther behind.
    float back = clamp((len - 1. - local.x) / max(.01, 2. * (len - 1.)), 0., 1.) * smoothstep(1., 1.5, len), d = length(vec2(max(0., abs(local.x) - (len - 1.)), local.y / (1. - .62 * back))), tail = 1. - .85 * back;
    float body = (1. - smoothstep(mix(.8, .25, soft), 1., d)) * mix(1., .55, soft) * tail, glow = max(0., 1. - d / ${HALO.toFixed(1)});
    vec3 c = mix(core, rim, smoothstep(.1, .95, d + warm * .35 - lit * .3));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    // A glow covers a little of what is under it, so that many of them together stay gold and never turn white.
    float shine = glow * glow * .42 * lit * tail * (1. - body);
    gl_FragColor = vec4(gl_FragColor.rgb * body * min(1.1, .74 + .5 * lit) + halo * shine, body * .95 + shine * .62);
  }`;

const sunFragment = /* glsl */`
  varying vec2 p; uniform vec3 core, rim, ember, coal; uniform float low, held;
  void main() {
    float d = length(p), body = 1. - smoothstep(.70, .74, d), ring = 1. - smoothstep(.92, .97, d), halo = max(0., 1. - d / 2.6);
    vec3 warm = mix(rim, ember, low), c = mix(warm, mix(core, coal, low), body);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    float g = halo * halo * mix(.75, .5, low) + held * .35 * halo;
    gl_FragColor = vec4(gl_FragColor.rgb * (ring + g * (1. - ring)), ring);
  }`;
// ---- The lamp on the floor that throws the picture, and its light on the way there ----
function projector() {
  const parts = [[new T.CylinderGeometry(.62, .7, .34, 12).translate(0, .17, 0), LOOK.body[0]], [new T.CylinderGeometry(.5, .56, .3, 12).translate(0, .49, 0), LOOK.body[1]],
    [new T.CylinderGeometry(.3, .36, .5, 10).rotateX(-.62).translate(0, .8, -.12), LOOK.body[0]], [new T.CylinderGeometry(.25, .25, .06, 10).rotateX(-.62).translate(0, 1.02, -.28), LOOK.lamp]];
  const position = [], tint = [], index = [], c = new T.Color();
  for (const [g, hex] of parts) {
    const flatShape = g.toNonIndexed(), p = flatShape.attributes.position, base = position.length / 3;
    flatShape.computeVertexNormals();
    for (let i = 0; i < p.count; i++) {
      const up = .72 + .28 * flatShape.attributes.normal.getY(i);
      c.set(hex);
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      tint.push(c.r * up, c.g * up, c.b * up);
      index.push(base + i);
    }
    flatShape.dispose(); g.dispose();
  }
  const g = new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  return g;
}
const LENS = [1.08, -.32]; // how high the lens is, and how far before the middle of the lamp
const beamVertex = /* glsl */`varying float far; varying vec3 at, turn; uniform float foot;
  void main() { far = position.y - foot; vec4 w = modelViewMatrix * vec4(position, 1.); at = w.xyz; turn = normalMatrix * normal; gl_Position = projectionMatrix * w; }`;
const beamFragment = /* glsl */`varying float far; varying vec3 at, turn; uniform vec3 tone; uniform float strong;
  void main() {
    float face = abs(dot(normalize(turn), normalize(at)));
    gl_FragColor = vec4(tone, 1.);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * strong * (.018 + .2 * exp(-far * .85)) * smoothstep(0., .5, face), 0.);
  }`;
const light = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

export function lightView(canvas, { most = ROOM.count } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, .5, 60), four = {};
  for (const name of ["far", "near", "shade", "glow", "air"]) four[name] = colours(LOOK[name]);
  const value = v => ({ value: v }), sunWay = value(new T.Vector2(1, 0)), air = value(new T.Color()), glow = value(new T.Color()), ground = value(-10);

  const room = new T.Mesh(shell(), new T.ShaderMaterial({ vertexShader: roomVertex, fragmentShader: roomFragment, uniforms: { air, glow, sun: sunWay, ground } }));
  room.name = "room";
  scene.add(room);

  const lamp = new T.Mesh(projector(), room.material);
  lamp.name = "lamp";
  scene.add(lamp);
  // A cone from the lens to the rim of the picture; laid anew when the places change.
  const beam = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ vertexShader: beamVertex, fragmentShader: beamFragment, ...light, side: T.DoubleSide, uniforms: { tone: value(new T.Color(LOOK.beam)), strong: value(1), foot: value(0) } }));
  beam.name = "beam";
  beam.renderOrder = .5; // the pictures on the wall stay clear of it
  scene.add(beam);
  function shine() {
    const { x, y, z } = lamp.position, k = lamp.scale.x, from = [x, y + LENS[0] * k, z + LENS[1] * k], position = [], normal = [], index = [], n = 48, a = new T.Vector3(), b = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n * 2 * Math.PI, cos = Math.cos(t), sin = Math.sin(t), rim = [ROOM.r * cos, ROOM.r * sin, 0];
      b.set(-sin, cos, 0).cross(a.set(rim[0] - from[0], rim[1] - from[1], rim[2] - from[2])).normalize();
      for (let j = 0; j <= 6; j++) {
        const f = (j / 6) ** 1.6;
        position.push(...rim.map((v, q) => from[q] + (v - from[q]) * f));
        normal.push(b.x, b.y, b.z);
        if (i < n && j < 6) { const o = i * 7 + j; index.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); }
      }
    }
    beam.material.uniforms.foot.value = from[1];
    beam.geometry.dispose();
    beam.geometry = new T.BufferGeometry();
    beam.geometry.setIndex(index);
    beam.geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    beam.geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  }

  const rings = Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 0, 0));
  const water = { sun: sunWay, far: value(new T.Color()), near: value(new T.Color()), shade: value(new T.Color()), net: value(new T.Color(LOOK.net)), way: value(new T.Color(LOOK.way)),
    edge: value(4), dark: value(1), clock: value(0), flow: value(0), night: value(0), rings: value(rings) };
  const picture = new T.Mesh(new T.CircleGeometry(ROOM.r + .2, 72), new T.ShaderMaterial({ vertexShader: waterVertex, fragmentShader: waterFragment, uniforms: water, transparent: true, depthWrite: false }));
  picture.name = "picture";
  picture.renderOrder = 1;
  scene.add(picture);

  const square = new T.InstancedBufferGeometry();
  square.setIndex([0, 1, 2, 0, 2, 3]);
  square.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const at = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage), go = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage);
  square.setAttribute("at", at);
  square.setAttribute("go", go);
  const dots = new T.Mesh(square, new T.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, ...light, uniforms: { core: value(new T.Color(LOOK.dot)), rim: value(new T.Color(LOOK.dotRim)), halo: value(new T.Color(LOOK.halo).convertLinearToSRGB()) } }));
  dots.name = "dots";
  dots.frustumCulled = false;
  dots.renderOrder = 3;
  scene.add(dots);

  const sunMesh = new T.Mesh(new T.PlaneGeometry(5.2, 5.2), new T.ShaderMaterial({ vertexShader: waterVertex, fragmentShader: sunFragment, ...light,
    uniforms: { core: value(new T.Color(LOOK.sun)), rim: value(new T.Color(LOOK.sunRim)), ember: value(new T.Color(LOOK.ember[1])), coal: value(new T.Color(LOOK.ember[0])), low: value(0), held: value(0) } }));
  sunMesh.name = "sun";
  sunMesh.renderOrder = 4;
  scene.add(sunMesh);

  const sky = new T.HemisphereLight(0xffffff, 0xffffff, 1), key = new T.DirectionalLight(0xffffff, 1);
  scene.add(sky, key, key.target);

  // ---- Where everything stands, from the places on the screen ----
  let place = null, unit = 1, wide = 1, tall = 1;
  // The point of the room at a place on the screen, `z` before the picture.
  function spot(x, y, z, out = new T.Vector3()) {
    const k = (FAR - z) / FAR / unit;
    return out.set(camera.position.x + (x - wide / 2) * k, camera.position.y + (place.horizon - y) * k, z);
  }
  // What floats a little before the picture still stands where it belongs on it.
  const lean = (v, z, eye) => eye + (v - eye) * (FAR - z) / FAR;
  const lie = x => -Math.max(-.36, Math.min(.36, Math.asin(Math.max(-1, Math.min(1, x / WALL))))); // turned with the wall, but never so far that it cannot be read
  const frames = [];
  function fit(next, width, height) {
    place = next; wide = width; tall = height;
    renderer.setSize(width, height, false);
    unit = place.round.r / ROOM.r;
    camera.position.set((width / 2 - place.round.x) / unit, (place.round.y - place.horizon) / unit, FAR);
    const k = camera.near / FAR / unit;
    camera.projectionMatrix.makePerspective(-width / 2 * k, width / 2 * k, place.horizon * k, (place.horizon - height) * k, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    ground.value = (place.round.y - place.floor) / unit;
    room.position.y = ground.value;
    frames.forEach(hangAt);
    for (const guest of guests) stand(guest);
    const foot = place.lamp, z = depthAt(foot.feet);
    spot(foot.x, foot.feet, z, lamp.position);
    lamp.position.y = ground.value;
    lamp.scale.setScalar(foot.tall * (FAR - z) / FAR / unit / 1.1);
    shine();
  }
  // A frame hangs flat before a round wall, as far before it as its sides need. It is turned with the wall, so its near side is seen larger:
  // it is made smaller and moved until the whole of it stands in its own place on the screen.
  function hangAt(frame, i) {
    const box = place.frames[i];
    let x = box.x + box.w / 2, y = box.y + box.h / 2, high = box.h / unit;
    for (let n = 0; n < 6; n++) {
      const half = high * box.w / box.h / 2;
      let back = BACK, z = FAR - 1;
      for (let m = 0; m < 20; m++) {
        const mid = (back + z) / 2, at = spot(x, y, mid, frame.position).x, turned = lie(at), outer = Math.abs(at) + half * Math.cos(turned);
        if (Math.max(wallZ(at), wallZ(outer) - half * Math.abs(Math.sin(turned))) + .16 > mid) back = mid; else z = mid;
      }
      const { x: px, y: py } = spot(x, y, z, frame.position), turned = frame.rotation.y = lie(px);
      frame.scale.set(half * 2, high, 1);
      let left = 1e9, right = -1e9, top = 1e9, low = -1e9;
      for (const side of [-half, half]) {
        const k = unit * FAR / (FAR - z + side * Math.sin(turned)), sx = wide / 2 + (px + side * Math.cos(turned) - camera.position.x) * k;
        left = Math.min(left, sx); right = Math.max(right, sx);
        top = Math.min(top, place.horizon - (py + high / 2 - camera.position.y) * k); low = Math.max(low, place.horizon - (py - high / 2 - camera.position.y) * k);
      }
      high *= Math.min(box.w / (right - left), box.h / (low - top));
      x += box.x + box.w / 2 - (left + right) / 2;
      y += box.y + box.h / 2 - (top + low) / 2;
    }
  }
  // How far before the picture the floor is at this height of the screen.
  const depthAt = y => FAR * (1 - (place.floor - place.horizon) / (y - place.horizon));
  // ---- Visitors ----
  const guests = [];
  function stand(guest) {
    const { x, feet, tall: height } = place.guests[guest.i];
    const z = depthAt(feet);
    spot(x, feet, z, guest.node.position);
    guest.node.position.y = ground.value;
    guest.node.scale.setScalar(height * (FAR - z) / FAR / unit / guest.height);
    guest.node.rotation.y = guest.facing;
  }
  return {
    T, scene, camera, renderer, get info() { return renderer.info.render; }, fit,
    get unit() { return unit; }, get place() { return place; },
    // `canvases`: the pictures in their frames, from the left.
    hang(canvases) {
      for (const from of canvases) {
        const map = new T.CanvasTexture(from);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
        const frame = new T.Mesh(new T.PlaneGeometry(1, 1), flat(0xffffff, { map, transparent: true }));
        frame.name = "frame";
        frame.renderOrder = 1;
        frames.push(frame);
        scene.add(frame);
      }
      if (place) fit(place, wide, tall);
    },
    invite(list) {
      list.forEach(({ node, height, facing }, i) => { const guest = { node, height, facing, i }; guests.push(guest); scene.add(node); if (place) stand(guest); });
    },
    // `held`: the hand has the sun.
    lay(state, { held = 0 } = {}) {
      const { flock, sun, light: day } = state, a = sun.at, up = Math.sin(a);
      sunWay.value.set(Math.cos(a), up);
      for (const name of ["far", "near", "shade"]) mixed(four[name], day, water[name].value);
      mixed(four.glow, day, glow.value);
      mixed(four.air, day, air.value);
      water.edge.value = state.edge;
      water.dark.value = Math.max(0, 1 - day[1] - state.whirl) * (.86 - .5 * day[3]);
      water.clock.value = state.clock;
      water.flow.value = state.clock * .9;
      water.night.value = day[3];
      const c = Math.cos(a), s = up, waves = state.water.waves, from = Math.max(0, waves.length - RINGS);
      for (let i = 0; i < RINGS; i++) {
        const w = waves[from + i];
        if (!w || w.age > w.life) { rings[i].w = 0; continue; }
        const z = w.z - ROOM.lake.z, x = w.x - ROOM.lake.x;
        rings[i].set(z * c - x * s, z * s + x * c, w.front, .5 * w.power * (1 - w.age / w.life));
      }
      const p = at.array, q = go.array, half = wide / 2, eye = camera.position;
      for (let i = 0, k = 0; i < flock.count; i++, k += 4) {
        const out = state.out[i], deep = -flock.y[i], size = .1 + .1 * flock.size[i] + .05 * Math.max(0, 1.6 - deep);
        let z = .1 + .05 * (2.6 - deep), x = lean(state.x[i], z, eye.x), y = lean(state.y[i], z, eye.y);
        if (out > 0) {
          // Out in the room: from the floor to over the heads, from the wall to close before the eye.
          const hx = state.home[i * 3], hy = state.home[i * 3 + 1], hz = .4 + 9.4 * state.home[i * 3 + 2] ** 1.5, near = (FAR - hz) / FAR / unit, t = state.reduced ? 0 : state.clock;
          const wx = camera.position.x + (hx * half * .98) * near + .3 * Math.sin(t * .31 + i), top = camera.position.y + place.horizon * near, low = Math.max(ground.value + .2, camera.position.y + (place.horizon - tall) * near);
          const wy = low + (top - low) * (.5 + .5 * hy) + .28 * Math.sin(t * .43 + i * 1.7);
          x += (wx - x) * out; y += (wy - y) * out; z += (hz - z) * out;
        }
        p[k] = x; p[k + 1] = y; p[k + 2] = z; p[k + 3] = size;
        const still = state.reduced ? 0 : 1 - out;
        q[k] = state.vx[i] * still; q[k + 1] = state.vy[i] * still; q[k + 2] = state.glow[i]; q[k + 3] = (i * .618) % 1;
      }
      square.instanceCount = flock.count;
      at.needsUpdate = go.needsUpdate = true;
      sunMesh.position.set(lean(Math.cos(a) * ROOM.r, .7, eye.x), lean(up * ROOM.r, .7, eye.y), .7);
      sunMesh.material.uniforms.low.value = day[3];
      sunMesh.material.uniforms.held.value = held;
      sky.color.copy(air.value);
      sky.groundColor.copy(air.value).multiplyScalar(.7);
      sky.intensity = 3.6 + 1.2 * day[3];
      key.color.copy(glow.value);
      key.intensity = 2.6;
      key.position.set(Math.cos(a) * 3, 3 + up * 3, -7);
      key.target.position.set(0, ground.value + 1, 6);
    },
    draw() { renderer.render(scene, camera); },
  };
}
