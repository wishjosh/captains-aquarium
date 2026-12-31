// The golden jellyfish: a clear round bell with a thick golden edge and pale dots, and under it eight short thick legs. No eyes: it has none.
// One shape, drawn for the whole flock in one call. Its beat, its turn and its place are worked out where it is drawn.
import { T } from "./yaeyama-view.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";

const tones = paint.goldenJelly;

// The trial A bell at half scale. Share the vertices between segments so its light
// rolls around it. Keep all 16 sides of the bell and spend fewer faces on the arms.
function jellyShape(deep = false) {
  const position = [], tint = [], part = [], index = [];
  function shell(x, z, sides, arm, rows) {
    let prev;
    for (const [radius, y, colour, edge] of rows) {
      const c = new T.Color(colour), base = position.length / 3, n = radius ? sides : 1;
      for (let i = 0; i < n; i++) {
        const angle = i * Math.PI * 2 / n;
        position.push(x + radius * Math.cos(angle), y, z + radius * Math.sin(angle));
        tint.push(c.r, c.g, c.b);
        part.push(arm, edge);
      }
      if (prev) for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides, a = prev.base + i % prev.n, b = prev.base + k % prev.n;
        const p = base + i % n, q = base + k % n;
        if (n > 1) index.push(a, q, p);
        if (prev.n > 1) index.push(a, b, q);
      }
      prev = { base, n };
    }
  }
  const { crown, bell, rim, dot, inside, arm, tip, lit } = tones;
  const rows = [[0, .46, crown, 0], [.19, .43, lit, .15], [.365, .34, bell, .4],
    [.465, .2, arm, .72], [.5, .05, rim, .95], [.495, .01, tip, 1], [.47, -.023, dot, 1], [0, .04, inside, .3]];
  shell(0, 0, deep ? 8 : 16, 0, deep ? [rows[0], rows[2], rows[3], rows[4], rows[6], rows[7]] : rows);
  const count = deep ? 4 : 8;
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, r = i % 2 ? .26 : .185, h = i % 2 ? -.35 : -.438;
    shell(r * Math.cos(a), r * Math.sin(a), deep ? 3 : 4, 1, [
      [.083, .08, inside, 0], [.128, h * .6, arm, .6], [.096, h + .042, tip, .93], [0, h, dot, 1],
    ]);
  }
  const g = new T.InstancedBufferGeometry();
  g.setIndex(index);
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 2));
  g.computeVertexNormals();
  return g;
}

// `at`: place and size. `turn`: heading, lean, how it stands about its own middle, beat. `mood`: how light its water is, how strongly a small ring rocks it, how warm its tint is.
const vertex = /* glsl */`
  attribute vec3 tint; attribute vec2 part;
  #ifdef DEEP
    attribute vec4 home; attribute vec2 way;
    uniform vec2 eye, end; uniform float flow, span, lean;
  #else
    attribute vec4 at, turn; attribute vec3 mood;
  #endif
  uniform vec3 sunWay, deepTone, shadeTone, litTone; uniform float gold, clock;
  varying vec3 tone, local; varying float clarity;
  vec3 aboutX(vec3 v, float a) { float s = sin(a), c = cos(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
  vec3 aboutY(vec3 v, float a) { float s = sin(a), c = cos(a); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
  float closing(float p) { p = fract(p); float t = p < .3 ? p / .3 : 1. - (p - .3) / .7; return t * t * (3. - 2. * t); }
  void main() {
    #ifdef DEEP
      float along = eye.y + (fract(home.z + flow * way.y / span - eye.y / span) - .5) * span;
      float x = 1.9 * sin(along * .085 + .7) + .7 * sin(along * .19 + 2.) + home.x * .8;
      vec4 at = vec4(x, home.y, along, home.w * step(end.x, along) * step(along, end.y));
      vec4 turn = vec4(lean < 0. ? 0. : 3.14159, -abs(lean), way.x * 6., way.x + clock * .5);
      vec3 mood = vec3(1., 0., way.x);
    #endif
    vec3 p = position, n = normal;
    local = vec3(p.x, p.y - part.x, p.z);
    float bell = 1. - part.x, shut = closing(turn.w), late = closing(turn.w - .13);
    // The bell closes from its edge and grows taller; the legs are drawn in after it and trail.
    p.xz *= 1. - bell * (.14 + .08 * part.y) * shut;
    p.y += bell * (.1 * shut * (1. - part.y) - .05 * shut * part.y);
    p.xz *= 1. - part.x * (.04 + .3 * late) * part.y;
    p.y -= part.x * part.y * .075 * late;
    p.x += part.x * part.y * (.05 * sin(clock * 1.3 + turn.w * 6.28 + position.z * 6.) + .22 * mood.y * sin(clock * 9. + position.z * 9.));
    // It leans the way it goes, top first.
    p = aboutY(p, turn.z); n = aboutY(n, turn.z);
    p = aboutX(p, turn.y); n = aboutX(n, turn.y);
    p = aboutY(p, -turn.x); n = aboutY(n, -turn.x);
    vec3 world = at.xyz + p * at.w;
    float day = max(0., dot(n, sunWay));
    float gloss = 1. - abs((viewMatrix * vec4(n, 0.)).z);
    tone = tint * (.8 + .24 * day) * mix(vec3(1.), vec3(1.03, .94, .83), mood.z);
    tone += litTone * (bell * (.065 + .025 * gold) * (1. - part.y) + .14 * gloss * gloss);
    tone = mix(tone, shadeTone, .42 * (1. - mood.x));
    // Thin water over the top layer, then a much fainter silhouette at depth.
    #ifdef DEEP
      float cover = .45;
      clarity = .32 - .12 * smoothstep(3.2, 5.8, -world.y);
    #else
      float cover = .025 + .83 * smoothstep(.5, 3.55, -world.y);
      clarity = mood.x * (1. - cover);
    #endif
    tone = mix(tone, deepTone, cover);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
  }`;
const fragment = /* glsl */`
  varying vec3 tone, local; varying float clarity;
  uniform vec3 dotTone;
  void main() {
    vec3 c = tone;
    #ifdef DEEP
      gl_FragColor = vec4(c, clarity);
    #else
      // Stagger pale spots around the lip. They stay on the skin as it pulses.
      if (local.y > .055 && local.y < .345) {
        float row = local.y * 7.6;
        vec2 uv = vec2(atan(local.z, local.x) * 1.91 + .43 * floor(row), row);
        float d = length(fract(uv) - .5);
        c = mix(c, dotTone, clarity * (1. - smoothstep(.095, .18, d)));
      }
      gl_FragColor = vec4(c, 1.);
    #endif
    #include <colorspace_fragment>
  }`;

// Far down there are more of them, small and pale in the green: one look at them shows how deep the lake is. They only drift; their
// places are worked out from the clock alone.
export function jellyDeep(scene, light, count = 170) {
  const shape = jellyShape(true), home = new Float32Array(count * 4), way = new Float32Array(count * 2);
  let s = 7;
  const dice = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    home.set([(dice() * 2 - 1) * 7.6, -3.2 - 2.6 * dice(), dice(), .5 + .5 * dice()], i * 4);
    way.set([dice(), .8 + .4 * dice()], i * 2);
  }
  shape.setAttribute("home", new T.InstancedBufferAttribute(home, 4));
  shape.setAttribute("way", new T.InstancedBufferAttribute(way, 2));
  shape.instanceCount = count;
  const extra = { clock: { value: 0 }, flow: { value: 0 }, eye: { value: new T.Vector2() }, span: { value: 36 }, lean: { value: 1 }, end: { value: new T.Vector2(-9, 9) } };
  const mesh = new T.Mesh(shape, new T.ShaderMaterial({
    defines: { DEEP: 1 }, vertexShader: vertex, fragmentShader: fragment,
    transparent: true, depthWrite: false, uniforms: { ...light, ...extra },
  }));
  mesh.renderOrder = 1;
  mesh.name = "jellyfish-deep";
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, ...extra };
}

export function jellyFlock(scene, light, most) {
  const shape = jellyShape();
  const list = n => new T.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(T.DynamicDrawUsage);
  const at = list(4), turn = list(4), mood = list(3), clock = { value: 0 };
  shape.setAttribute("at", at);
  shape.setAttribute("turn", turn);
  shape.setAttribute("mood", mood);
  shape.instanceCount = 0;
  const material = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide, uniforms: { ...light, clock } });
  const mesh = new T.Mesh(shape, material);
  mesh.name = "jellyfish";
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, at, turn, mood, clock,
    show(count) { shape.instanceCount = count; at.needsUpdate = turn.needsUpdate = mood.needsUpdate = true; } };
}
