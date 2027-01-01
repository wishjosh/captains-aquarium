// The skeleton panda sea squirt (Clavelina ossipandae): a plump clear body, and inside it pale vessels like ribs, a white mark with two
// dark bars and a dot like a panda's face, and a short dark line. One to four stand on one foot, each by itself.
//   pandaColony(count, { seed }) -> Group. One body is about 1 tall; the foot is the origin, +Y up, +Z the side of the faces.
//   `small`: made of fewer facets, for where it stands no larger than a thumb's nail; its twin is as fine as ever. `dress(material)` may add to how it is painted.
//   userData.update(dt, { open }): 0 drawn in, 1 open. userData.dispose(). userData.twin(dress): the same colony, drawn once more.
// The marks are worked out where they are painted, not laid on as a picture, so that they are as clean twenty times larger.
// Clear layers never turn over: each body is the far side of its coat, its far skin, its near skin, then the near side of its coat, and the bodies go from far to near.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid77";
import { clamp, mix, seed as noise, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid77";

// Height along the body and half width there: the clear coat, and the body inside it.
export const COAT = [[0, .29], [.05, .27], [.16, .28], [.3, .315], [.46, .35], [.62, .372], [.75, .372], [.85, .335], [.925, .255], [.975, .14], [1, .001]];
const BODY = [[.03, .05], [.08, .1], [.14, .16], [.22, .205], [.34, .232], [.48, .248], [.6, .262], [.72, .27], [.8, .254], [.868, .2], [.915, .124], [.94, .001]];
// It nods toward the eye: the way its middle line bows, from the foot up.
const BOW = .52;
// Rings and sides for one seen close, and for one no larger than a thumb's nail on the screen.
const FINE = { sides: 22, coat: 19, body: 22 }, FAR = { sides: 13, coat: 10, body: 12 };
export const LAY = Object.freeze({
  1: [{ x: 0, z: 0, tall: 1, turn: .06, lean: .05, nod: 0 }],
  2: [{ x: -.32, z: -.06, tall: 1.04, turn: -.16, lean: -.09, nod: 0 }, { x: .36, z: .1, tall: .86, turn: .22, lean: .15, nod: .06 }],
  3: [{ x: .02, z: -.24, tall: 1.06, turn: 0, lean: .02, nod: 0 }, { x: -.58, z: .06, tall: .9, turn: -.24, lean: -.14, nod: .05 }, { x: .56, z: .16, tall: .82, turn: .26, lean: .16, nod: .08 }],
  4: [{ x: .15, z: -.36, tall: 1.14, turn: .05, lean: .02, nod: 0 }, { x: -.62, z: -.12, tall: .98, turn: -.2, lean: -.12, nod: 0 }, { x: .84, z: .04, tall: .95, turn: .2, lean: .13, nod: .04 }, { x: -.2, z: .46, tall: .74, turn: -.1, lean: -.05, nod: .3 }],
});

// Half the width of what `count` of them take up.
export const halfWide = count => Math.max(...(LAY[count] ?? LAY[1]).map(p => Math.abs(p.x) + .38 * p.tall + Math.abs(p.lean) * .6));

// The middle line: how far up and forward it has come at a height, and how far it is bowed there.
const LINE = (() => { const list = [[0, 0, 0]]; for (let i = 1; i <= 60; i++) { const [y, z] = list[i - 1], bow = BOW * smooth((i / 60 - .18) / .82); list.push([y + Math.cos(bow) / 60, z + Math.sin(bow) / 60, bow]); } return list; })();
const lineAt = h => { const u = clamp(h, 0, 1) * 60, i = Math.min(59, Math.floor(u)), t = u - i; return [0, 1, 2].map(k => mix(LINE[i][k], LINE[i + 1][k], t)); };
const bodies = {};
// One skin as rings round the middle line. `out`: false turns it inside out, for the far side seen through the near one.
function skin(profile, rise, SIDES, out = true) {
  const curve = new T.SplineCurve(profile.map(([h, r]) => new T.Vector2(r, h))), at = [], raw = [], index = [];
  for (const { x: r, y: h } of curve.getPoints(rise)) for (let i = 0; i < SIDES; i++) {
    const a = i / SIDES * Math.PI * 2, [y, z, bow] = lineAt(h), x = Math.max(0, r) * Math.sin(a), n = Math.max(0, r) * Math.cos(a);
    at.push(x, y - Math.sin(bow) * n, z + Math.cos(bow) * n);
    raw.push(x, h, n);
  }
  for (let j = 0; j < rise; j++) for (let i = 0; i < SIDES; i++) {
    const a = j * SIDES + i, b = j * SIDES + (i + 1) % SIDES, c = a + SIDES, d = b + SIDES;
    if (out) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return { at, raw, index, normal: [...g.attributes.normal.array] };
}
// The common foot: a low clear cushion, wider where more stand on it.
function foot(places, turn) {
  const at = [], raw = [], normal = [], index = [], n = 26, far = a => Math.max(...places.map(p => p.x * Math.sin(a) + p.z * Math.cos(a))) + .3 + .05 * noise(Math.round(a * 9) + turn);
  const rows = [[1, 0], [.94, .05], [.78, .095], [.5, .12], [.001, .13]];
  rows.forEach(([k, y], j) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = far(a) * k; at.push(r * Math.sin(a), y, r * Math.cos(a)); raw.push(k, 0, 0); const up = j / (rows.length - 1); normal.push(Math.sin(a) * (1 - up), .25 + up, Math.cos(a) * (1 - up)); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; index.push(a, b, a + n, b, b + n, a + n); }
  return { at, raw, normal, index };
}

const VERTEX = count => `
  uniform mat4 place[${count + 1}]; uniform float opens[${count + 1}]; uniform vec3 sways[${count + 1}];
  attribute vec3 raw; attribute float kind, who;
  varying vec3 lies, faces, seen; varying float skin, wide, one;
  void main() {
    int i = int(who + .5);
    float open = opens[i];
    vec3 p = position;
    skin = kind; one = who; lies = raw;
    // Drawn in, the body inside goes down and closes; the clear coat only sinks and grows rounder.
    bool inner = kind > .5 && kind < 2.5;
    if (kind < 2.5 || kind > 3.5) {
      p.y *= inner ? mix(.44, 1., open) : mix(.58, 1., open);
      wide = inner ? mix(.66, 1., open) : mix(1.06, 1., open);
      wide *= 1. + sways[i].z * smoothstep(.3, .8, raw.y);
      p.xz *= wide;
      p.xz += sways[i].xy * raw.y * raw.y;
    }
    vec4 at = place[i] * vec4(p, 1.);
    faces = normalize(normalMatrix * mat3(place[i]) * normal);
    vec4 mv = modelViewMatrix * at;
    seen = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const FRAGMENT = `
  uniform vec3 shade, veil, rim, rimLow, sheath, bone, face, faceLow, ink, footTone;
  uniform float soft;
  varying vec3 lies, faces, seen; varying float skin, wide, one;
  // Laid over what is there already, both by their share.
  void over(inout vec4 c, vec3 tone, float a) { a = clamp(a, 0., 1.); float all = a + c.a * (1. - a); c.rgb = (tone * a + c.rgb * c.a * (1. - a)) / max(all, 1e-4); c.a = all; }
  float oval(vec2 p, vec2 r) { float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), 1e-4); }
  float bar(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - mix(ra, rb, t); }
  float join(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
  void main() {
    #include <clipping_planes_fragment>
    vec3 N = normalize(faces), V = isOrthographic ? vec3(0., 0., 1.) : normalize(-seen), L = normalize(vec3(-.45, .72, .55));
    // The broad facets of this game, only a breath of them.
    vec3 flat_ = normalize(cross(dFdx(seen), dFdy(seen)));
    N = normalize(mix(N, flat_, skin < .5 ? .35 : .12));
    float turn = 1. - abs(dot(N, V)), light = clamp(.5 + .5 * dot(N, L), 0., 1.), facet = clamp(.5 + .5 * dot(flat_, L), 0., 1.);
    vec4 c = vec4(shade, 0.);
    if (skin > 3.5) {
      // The far side of the coat, laid down before the body itself: what stands behind this one is dimmed, so that each is one by itself.
      c.a = .42 * (1. - smoothstep(mix(.8, .3, soft), 1., turn));
    } else if (skin < .5) {
      // The clear coat: a pale wall toward the edge and a bright line at the very edge.
      float wall = smoothstep(.3, .78, turn), line = smoothstep(.7, .93, turn);
      over(c, veil, .03 + .1 * smoothstep(.4, .95, facet));
      over(c, mix(rimLow, rim, light), .34 * wall);
      over(c, rim, .62 * line * (1. - .6 * soft));
      // Its two mouths: a round one at the very top, a small one in front of the face. They close as it draws in.
      float edge = .004 + fwidth(lies.x) + .05 * soft, top = abs(length(lies.xz * vec2(.85, 1.)) - .058) + step(lies.y, .9), front = abs(length((vec2(lies.x, lies.y - .7) + vec2(0., .0)) * vec2(1., 1.5)) - .042) + step(lies.z, 0.);
      over(c, rim, .6 * (1. - smoothstep(.006 - edge, .006 + edge, top)) * (1. - .5 * soft));
      over(c, rim, .6 * (1. - smoothstep(.004 - edge, .004 + edge, front)) * (1. - .7 * soft));
      // Its light: a long window on the shoulder with a drop under it, and a short one on the other side.
      vec2 g = vec2(atan(lies.x, lies.z) * .37, lies.y);
      float blur = .008 + fwidth(g.y) + .08 * soft, window = min(bar(g, vec2(-.41, .66), vec2(-.38, .83), .017, .026), min(length(g - vec2(-.415, .575)) - .017, bar(g, vec2(.43, .7), vec2(.42, .79), .01, .015)));
      over(c, rim, .9 * (1. - smoothstep(-blur, blur, window)) * (1. - .55 * soft));
      c.a *= 1. - soft * smoothstep(mix(.9, .42, soft), 1., turn);
    } else if (skin < 2.5) {
      float far_ = step(1.5, skin), w = .0022 + .5 * fwidth(lies.y) + .05 * soft;
      // The skin of the body inside: hardly there, a pale line where it turns away.
      // Inside it is dim, whatever stands behind, so that the white stands out.
      over(c, shade, .3 * far_);
      over(c, sheath, (.1 + .07 * light) * (1. - far_));
      over(c, mix(rimLow, rim, light), .55 * smoothstep(.62, .97, turn) * (1. - far_) * (1. - .7 * soft) * smoothstep(.06, .2, lies.y));
      // The ribs: nine white lines round it, bowed like ribs, each with a small notch in the middle.
      float a = atan(lies.x, lies.z), gap = .058, h = lies.y + .021 * exp(-a * a / .03) - .026 * cos(a * 2.) + .004 * sin(a * 5. + one * 7.), n = (h - .19) / gap;
      float rib = abs(fract(n) - .5) * gap, there = step(0., n) * step(n, 9.);
      float thick = .0108 + .0016 * sin(floor(n) * 2.3 + one * 3.);
      over(c, bone, there * (1. - smoothstep(thick - w, thick + w, rib)) * mix(1., .16, far_) * (1. - .35 * soft));
      if (far_ < .5) {
        // The short dark line down the middle of the back, thick above and thin below.
        vec2 d = vec2(lies.x - .012 * sin(one * 5.), lies.y);
        over(c, ink, (1. - smoothstep(-w, w, lies.z < 0. ? 1. : bar(d, vec2(0., .5), vec2(.014, .345), .032, .007))) * (1. - .3 * soft));
        // The face, laid over the crown and down its front: u across, v up along the skin.
        vec2 q = vec2(lies.x * 1.13, (.72 - atan(lies.z, lies.y - .7)) * .27);
        float rough = .0035 * sin(q.x * 95. + one * 4.) * sin(q.y * 80. + 1.3), side = abs(q.x);
        float white = join(oval(q - vec2(0., .016), vec2(.232, .13)), oval(q - vec2(0., -.076), vec2(.135, .08)), .05);
        white = join(white, bar(vec2(side, q.y), vec2(.12, -.01), vec2(.225, -.02), .07, .058), .03) + rough;
        float on = lies.y > .5 ? 1. : 0.;
        over(c, mix(faceLow, face, smoothstep(.2, .55, light)), on * (1. - smoothstep(-w, w, white)));
        // Two bars at the lower rim of the white, their inner ends a little lower, and the dot between and above them.
        float eye = bar(vec2(side, q.y), vec2(.236, -.034), vec2(.134, -.058), .028, .041);
        eye = min(eye, oval(q - vec2(.004, .012), vec2(.036, .026)));
        over(c, ink, on * (1. - smoothstep(-w, w, eye)) * (1. - .2 * soft));
      }
    } else {
      over(c, footTone, .15 + .16 * smoothstep(.3, .9, turn) + .12 * facet);
      c.a *= (1. - smoothstep(mix(.9, .25, soft), 1., lies.x)) * (1. - .35 * soft);
    }
    gl_FragColor = c;
    #include <colorspace_fragment>
  }`;

export function pandaColony(count = 1, { seed = 1, small = false, dress } = {}) {
  const many = clamp(Math.round(count) || 1, 1, 4), flip = seed % 2 ? 1 : -1;
  const places = LAY[many].map((p, i) => ({ ...p, x: p.x * flip, turn: p.turn * flip, lean: p.lean * flip, tall: p.tall * (.97 + .06 * noise(seed * 7 + i * 3)) }));
  // The mesh in one fineness: { g, runs, ground }, and the order its bodies were last laid down in.
  const build = level => {
    const parts = bodies[level.sides] ??= { back: skin(COAT, level.coat, level.sides, false), far: skin(BODY, level.body, level.sides, false), near: skin(BODY, level.body, level.sides), coat: skin(COAT, level.coat, level.sides) };
    const at = [], raw = [], normal = [], kind = [], who = [];
    const add = (part, k, i) => { const from = at.length / 3, list = part.index.map(n => n + from); at.push(...part.at); raw.push(...part.raw); normal.push(...part.normal); for (let n = 0; n < part.at.length / 3; n++) { kind.push(k); who.push(i); } return list; };
    const ground = add(foot(places, seed), 3, many), runs = places.map((p, i) => [...add(parts.back, 4, i), ...add(parts.far, 2, i), ...add(parts.near, 1, i), ...add(parts.coat, 0, i)]), g = new T.BufferGeometry();
    for (const [name, list, size] of [["position", at, 3], ["normal", normal, 3], ["raw", raw, 3], ["kind", kind, 1], ["who", who, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size));
    g.setIndex(new T.BufferAttribute(new Uint16Array(ground.length + runs.reduce((n, r) => n + r.length, 0)), 1));
    return { g, runs, ground, order: "" };
  };
  const matrices = places.map(p => new T.Matrix4().compose(new T.Vector3(p.x, .05, p.z), new T.Quaternion().setFromEuler(new T.Euler(p.nod, p.turn, -p.lean, "YXZ")), new T.Vector3(p.tall, p.tall, p.tall)));
  // From far to near along the way the eye looks.
  const sort = (made, x, z) => {
    const list = places.map((p, i) => [i, p.x * x + p.z * z]).sort((a, b) => a[1] - b[1]).map(e => e[0]), name = list.join(), { g: { index }, runs, ground } = made;
    if (name === made.order) return;
    made.order = name;
    let to = ground.length;
    index.array.set(ground, 0);
    for (const i of list) { index.array.set(runs[i], to); to += runs[i].length; }
    index.needsUpdate = true;
  };
  const shapes = {}, shapeOf = far => { const name = far ? "far" : "fine"; if (!shapes[name]) { shapes[name] = build(far ? FAR : FINE); sort(shapes[name], 0, 1); } return shapes[name]; };
  const look = paint.okinawaKume.panda, tone = hex => ({ value: new T.Color(hex) });
  const shared = { place: { value: [...matrices, new T.Matrix4()] }, opens: { value: Array(many + 1).fill(1) }, sways: { value: Array.from({ length: many + 1 }, () => new T.Vector3()) },
    shade: tone(look.shade), veil: tone(look.veil), rim: tone(look.rim), rimLow: tone(look.rimLow), sheath: tone(look.sheath), bone: tone(look.bone), face: tone(look.face), faceLow: tone(look.faceLow), ink: tone(look.ink), footTone: tone(look.foot) };
  const group = new T.Group(), way = new T.Vector3(), made = [], own = places.map((p, i) => ({ open: 1, v: 0, phase: noise(seed * 3 + i * 5) * 6.28, late: .06 * i + .08 * noise(seed + i * 9), nudge: 0 }));
  // `dress`: may add to the material. `soft`: 0 sharp, 1 out of focus; each drawing of the colony has its own.
  const draw = (dress = m => m, far = false) => {
    const shape = shapeOf(far);
    const material = dress(new T.ShaderMaterial({ uniforms: { ...shared, soft: { value: 0 } }, vertexShader: VERTEX(many), fragmentShader: FRAGMENT, transparent: true, depthWrite: false })), mesh = new T.Mesh(shape.g, material);
    mesh.frustumCulled = false;
    mesh.onBeforeRender = (renderer, scene, camera) => { camera.getWorldDirection(way).negate().transformDirection(mesh.matrixWorld.clone().invert()); if (Math.hypot(way.x, way.z) > .2) sort(shape, way.x, way.z); };
    made.push(material);
    return mesh;
  };
  const mesh = draw(dress, small);
  group.add(mesh);
  let clock = 0, target = 1, still = 0;
  group.userData = {
    count: many, uniforms: shared, mesh,
    get open() { return own.reduce((n, o) => n + o.open, 0) / many; },
    update(dt, { open = 1, calm = 1 } = {}) {
      clock += dt;
      if (Math.abs(open - target) > .05) { target = open; still = 0; } else { target = open; still += dt; }
      own.forEach((o, i) => {
        // It starts back at once and comes out again slowly, one a little after the other.
        const want = o.nudge > 0 ? Math.min(target, .3) : target, closing = want < o.open;
        o.nudge -= dt;
        if (closing || still > o.late * 4) o.open += (want - o.open) * toward(closing ? 11 : 2.1 + .7 * Math.sin(o.phase), dt);
        const breath = .5 + .5 * Math.sin(clock * 1.15 + o.phase);
        shared.opens.value[i] = clamp(o.open - .035 * breath * calm * o.open, 0, 1);
        shared.sways.value[i].set(calm * (.026 * Math.sin(clock * .8 + o.phase * .4) + .01 * Math.sin(clock * 1.7 + o.phase)), calm * .016 * Math.sin(clock * .63 + o.phase), .018 * breath * calm);
      });
    },
    // One of them, touched by a drift of the water, draws in and comes out again.
    nudge(i = 0) { own[i % many].nudge = .4; },
    twin(dress) { const more = new T.Group(); more.add(draw(dress)); return more; },
    dispose() { for (const { g } of Object.values(shapes)) g.dispose(); for (const m of made) m.dispose(); },
  };
  return group;
}
