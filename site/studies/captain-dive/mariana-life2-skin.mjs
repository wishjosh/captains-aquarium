// How the animals of the deeper water are made and painted: the same light as everything in the trench (mariana-look.mjs),
// but each carries its own `lit`, and where the lamp does not reach there is nothing at all, whatever stands behind it.
import { T, shared, uniforms, head, raw, glslRaw } from "./mariana-look.mjs?v=kid67";
export { T, raw, glslRaw };

export const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const seed = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// A value of a table [[s, a, b, …], …] at `s`, along a smooth line through its rows.
export function along(rows, s, k) {
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < s) i++;
  const [a, b] = [rows[i], rows[i + 1]], t = clamp((s - a[0]) / (b[0] - a[0])), w = b[0] - a[0];
  const slope = j => j <= 0 || j >= rows.length - 1 ? (b[k] - a[k]) / w : (rows[j + 1][k] - rows[j - 1][k]) / (rows[j + 1][0] - rows[j - 1][0]);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * w * slope(i) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * w * slope(i + 1);
}

/** A shape in two halves: the body, and thin things (fins, threads) painted over it. `part` tells the shader what a point belongs to. */
export function shape() {
  const position = [], part = [], body = [], thin = [];
  const own = {
    put(p, note) { position.push(...p); part.push(...note); return position.length / 3 - 1; },
    tri(a, b, c, fine) { (fine ? thin : body).push(a, b, c); },
    quad(a, b, c, d, fine) { own.tri(a, b, c, fine); own.tri(a, c, d, fine); },
    // Rows of points, each row as long as the next. `round`: the last point of a row joins its first.
    net(rows, { round = false, fine = false } = {}) {
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < rows[j].length - (round ? 0 : 1); i++) {
        const k = (i + 1) % rows[j].length;
        own.quad(rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i], fine);
      }
    },
    cap(row, p, note, fine) { const m = own.put(p, note); row.forEach((a, i) => own.tri(m, row[(i + 1) % row.length], a, fine)); },
    // A shape of three.js, moved by `at`; `note` is given the point before it is moved.
    add(geometry, at, note, fine) {
      const v = geometry.attributes.position, first = position.length / 3, m = new T.Vector3(), index = geometry.index;
      for (let i = 0; i < v.count; i++) { m.fromBufferAttribute(v, i); const n = typeof note === "function" ? note(m) : note; own.put(m.applyMatrix4(at).toArray(), n); }
      for (let i = 0, n = index ? index.count : v.count; i < n; i++) (fine ? thin : body).push(first + (index ? index.getX(i) : i));
    },
    // A round smooth eye. The shader knows which way each point of it looks.
    eye([x, y, z], r, kind, fine = [14, 10]) { own.add(new T.SphereGeometry(1, ...fine), move(x, y, z, r), v => { const d = v.clone().normalize(); return [kind, d.x, d.y, d.z]; }); },
    done() {
      const g = new T.BufferGeometry(), place = new T.Float32BufferAttribute(position, 3);
      g.setAttribute("position", place);
      g.setAttribute("part", new T.Float32BufferAttribute(part, 4));
      g.setIndex([...body, ...thin]);
      g.computeVertexNormals();
      return Object.assign(g, { solid: body.length });
    },
  };
  return own;
}
export const move = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));

const vary = "varying vec3 vView, vRest, vSoft, vRay; varying vec4 vPart, vSeed;";
const plain = "vec3 place(vec3 p) { return p; }";
// The eye of an animal: white, a large dark pupil that looks along `gaze`, and one point of light.
export const eyeInk = (white, dark, wide = ".52") => `
  { vec3 look = normalize(vPart.yzw), to = normalize(gaze); to.z *= sign(look.z);
    float w = fwidth(look.x) + fwidth(look.y) + .004, d = dot(look, normalize(to));
    ink = mix(${glslRaw(white)}, ${glslRaw(dark)}, smoothstep(${wide} - w * .6, ${wide} + w * .6, d));
    vec3 star = normalize(to + vec3(.10, .46, .0));
    // Seen small, the point of light would spread over the whole pupil and make it grey: it steps back.
    ink = mix(ink, vec3(1.), smoothstep(.962 - w * .5, .972 + w * .5, dot(look, star)) * (1. - .85 * smoothstep(.12, .40, w)));
    N = normalize(vSoft); if (N.z < 0.) N = -N; own = .62; solid = 1.; }`;

/**
 * One animal, or many of one kind in one call.
 * `make`: gives the shape. `glsl`: functions for both shaders. `move`: changes `p` (and `n`), a point of the shape. `skin`: sets `ink`, and may set
 * `solid` (clear flesh), `own` (light kept in the shade). `soft`: 0 broad faces … 1 smooth. `many`: { count, seeds }.
 * `lights`: { spots: [[x, y, z, strength, width, a]], colour, glow } the light it makes itself. `glow` sets `float shine` from `spot`.
 */
export function animal({ shape: g, attributes = "", glsl = plain, move: change = "", skin, extra = {}, soft = 0, side = T.DoubleSide, many, lights, round = true, order = 2, film = false }) {
  const root = new T.Group(), lit = { value: 0 }, clock = { value: 0 }, wide = { value: new T.Vector3(0, 0, 1e5) };
  const values = uniforms({ ...extra, lit, clock, lamp: round ? shared.lamp : wide });
  const seeds = many ? "attribute vec4 seed;" : "const vec4 seed = vec4(0.);";
  const vertexShader = `
      attribute vec4 part; ${seeds} ${attributes}
      uniform float clock; ${vary}
      ${glsl}
      invariant gl_Position;
      void main() {
        vec3 p = position, n = normal;
        vPart = part; vRest = position; vSeed = seed;
        ${change}
        vec4 view = modelViewMatrix * vec4(p, 1.);
        vView = view.xyz;
        vSoft = normalMatrix * n;
        vRay = normalize(vec3(0., 0., -1.) * mat3(modelViewMatrix));
        gl_Position = projectionMatrix * view;
      }`;
  const fragmentShader = `
      ${head} ${vary}
      uniform float clock;
      ${glsl}
      void main() {
        vec2 at = here();
        float light = lampAt(at);
        if (light < .003) discard;
        vec3 N = normalize(cross(dFdx(vView), dFdy(vView))), S = normalize(vSoft);
        if (!gl_FrontFacing) S = -S;
        // turn: how far the round body has turned away here, without its faces: 0 toward the eye, 1 at its edge.
        float turn = 1. - clamp(S.z, 0., 1.);
        if (N.z < 0.) N = -N;
        if (S.z < 0.) S = -S;
        N = normalize(mix(N, S, ${soft.toFixed(2)}));
        float edge = 1. - clamp(N.z, 0., 1.), solid = 1., own = 0.;
        vec3 ink = vec3(1.);
        ${skin}
        vec3 L = normalize(vec3((lamp.xy - at) * .8, 2.));
        float day = .66 + .38 * max(0., dot(N, L)) + .10 * N.y;
        vec3 shown = ink * mix(vec3(day), vec3(1.), own) * mix(vec3(.93, .95, 1.06), vec3(1.05, 1.01, .95), light);
        gl_FragColor = vec4(shown, light * solid);
      }`;
  const materials = [], meshes = [];
  const add = (geometry, options, at) => {
    const material = new T.ShaderMaterial({ uniforms: values, vertexShader, fragmentShader, side, transparent: true, ...options });
    const mesh = new T.Mesh(geometry, material);
    mesh.renderOrder = at;
    mesh.frustumCulled = false;
    materials.push(material);
    meshes.push(mesh);
    root.add(mesh);
    return mesh;
  };
  // First only how near the body is, then its colours: so a half-lit body never shows its own far side.
  let veil;
  if (!film) {
    veil = many ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
    for (const key of Object.keys(g.attributes)) veil.setAttribute(key, g.attributes[key]);
    veil.setIndex(g.index);
    veil.setDrawRange(0, g.solid);
    if (many) veil.instanceCount = many.count;
    add(veil, { colorWrite: false }, order);
  }
  add(g, { depthWrite: false }, order + .1);
  let cloud;
  if (lights) {
    const copies = many ? many.count : 1, place = [], kind = [], who = [];
    for (let c = 0; c < copies; c++) for (const [x, y, z, ...rest] of lights.spots) { place.push(x, y, z); kind.push(...rest); if (many) who.push(...many.seeds.slice(c * 4, c * 4 + 4)); }
    const points = new T.BufferGeometry();
    points.setAttribute("position", new T.Float32BufferAttribute(place, 3));
    points.setAttribute("spot", new T.Float32BufferAttribute(kind, 3));
    if (many) points.setAttribute("seed", new T.Float32BufferAttribute(who, 4));
    const material = new T.ShaderMaterial({
      uniforms: values, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `
        attribute vec3 spot; ${seeds}
        uniform float clock, lit; uniform vec2 half_, size;
        varying float vShine;
        ${glsl}
        void main() {
          vec3 p = position, n = vec3(0., 0., 1.); vec4 part = vec4(9., 0., 0., 0.);
          ${change}
          float shine = spot.x;
          ${lights.glow ?? ""}
          vShine = shine * clamp(1. - lit * 1.25, 0., 1.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          gl_PointSize = vShine < .004 ? 0. : spot.y * length(modelViewMatrix[0].xyz) * size.x / (2. * half_.x);
        }`,
      fragmentShader: `
        varying float vShine;
        void main() {
          float r = length(gl_PointCoord - .5) * 2.;
          if (r > 1.) discard;
          float core = 1. - smoothstep(.16, .30, r), halo = pow(1. - r, 2.4);
          gl_FragColor = vec4(mix(${glslRaw(lights.colour)}, vec3(1.), core * .78), min(1., halo * .62 + core) * vShine);
        }`,
    });
    cloud = new T.Points(points, material);
    cloud.renderOrder = 8;
    cloud.frustumCulled = false;
    materials.push(material);
    root.add(cloud);
  }
  return {
    root, clock, lit, meshes, cloud,
    draw(dt, light) {
      clock.value += Math.min(dt, .1);
      lit.value = clamp(light);
      for (const mesh of meshes) mesh.visible = lit.value > .003;
      if (cloud) cloud.visible = lit.value < .79;
    },
    count() { return { draws: meshes.length + (cloud ? 1 : 0), triangles: (g.index.count + (film ? 0 : g.solid)) / 3 * (many?.count ?? 1), points: cloud?.geometry.attributes.position.count ?? 0 }; },
    dispose() { root.removeFromParent(); g.dispose(); veil?.dispose(); cloud?.geometry.dispose(); for (const m of materials) m.dispose(); },
  };
}
// Many of one shape: the same points, and four numbers of its own for each one.
export function flock(g, count) {
  const many = new T.InstancedBufferGeometry(), seeds = new Float32Array(count * 4);
  for (const key of ["position", "normal", "part"]) many.setAttribute(key, g.attributes[key]);
  many.setIndex(g.index);
  for (let i = 0; i < seeds.length; i++) seeds[i] = seed(i * 1.37 + 5);
  many.setAttribute("seed", new T.InstancedBufferAttribute(seeds, 4));
  many.instanceCount = count;
  return { shape: Object.assign(many, { solid: g.solid }), many: { count, seeds } };
}
/** How an animal that swims to the left or right stands: 1 looks right, -1 left, and it turns past the eye between them. `toward`: how far its face comes round to the eye. */
export const facing = (face, toward) => -(Math.PI / 2 - face * (Math.PI / 2 - toward));
