// The Mariana snailfish: pinkish white, with a skin so clear that what is inside shows through it. It makes no light.
// Its measures are from the paper that named it (mariana-attribution.md); only its eyes are larger than they are.
import { T, animal, along, clamp, eyeInk, facing, glslRaw, shape } from "./mariana-life2-skin.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";

const { PI, sin, cos, min, max } = Math, look = paint.mariana.snail, ink = Object.fromEntries(Object.entries(look).map(([k, v]) => [k, glslRaw(v)]));
export const LONG = 3.2;
// From the snout (0) to the end of the tail (1), in lengths of the fish: up, down and to the side from its middle line.
const body = [[0, .030, .028, .044], [.018, .070, .058, .086], [.05, .100, .084, .116], [.10, .121, .104, .134], [.16, .130, .122, .134], [.23, .126, .134, .120], [.30, .112, .128, .100],
  [.37, .094, .102, .077], [.44, .076, .072, .056], [.52, .061, .052, .041], [.61, .047, .039, .029], [.70, .035, .030, .021], [.79, .025, .021, .015], [.88, .016, .014, .009], [.97, .007, .007, .004]];
const rows = [0, .018, .05, .10, .16, .23, .30, .37, .44, .52, .61, .70, .79, .88, .97], sides = 14;
const up = [[0, 0], [.24, 0], [.32, .034], [.45, .058], [.62, .062], [.80, .060], [.94, .058], [1.08, .046], [1.24, .003]];
const low = [[0, 0], [.40, 0], [.48, .036], [.62, .054], [.80, .056], [.94, .055], [1.08, .044], [1.24, .003]];

function snailShape() {
  const g = shape();
  // part: 0 body [how far along, height, side], 1 fin along the back and belly [out, along], 2 breast fin [out, ray, side], 3 eye.
  const ring = s => Array.from({ length: sides }, (_, i) => {
    const a = (i + .5) / sides * 2 * PI, y = cos(a), z = sin(a);
    return g.put([.5 - s, y * along(body, s, y > 0 ? 1 : 2), z * along(body, s, 3)], [0, s, y, z]);
  });
  const rings = rows.map(ring);
  g.net(rings, { round: true });
  g.cap(rings[0], [.508, .001, 0], [0, 0, 0, 0]);
  g.cap(rings.at(-1), [-.49, 0, 0], [0, 1, 0, 0]);
  for (const side of [-1, 1]) g.eye([.5 - .114, .036, side * .110], .042, 3, [22, 16]);
  for (const [edge, way, k] of [[up, 1, 1], [low, -1, 2]]) {
    const start = edge[1][0], steps = 26, line = [];
    for (let i = 0; i <= steps; i++) {
      const s = start + (1.24 - start) * i / steps, base = s < .97 ? along(body, s, k) * .86 : 0, tall = along(edge, s, 1);
      line.push([0, .5, 1].map(out => g.put([.5 - s - .020 * out, way * (base + tall * out), 0], [1, out, s, way])));
    }
    g.net(line, { fine: true });
  }
  // The breast fin: a wide fan, and below a notch a small lobe of longer free rays.
  const rays = 15;
  for (const side of [-1, 1]) {
    const line = [];
    for (let i = 0; i < rays; i++) {
      const k = i / (rays - 1), turn = -.10 + 1.86 * k, notch = Math.exp(-(((k - .70) / .10) ** 2)), long = (.185 * (.80 + .34 * sin(PI * min(1, k * 1.45))) - .075 * notch) * (k > .74 ? .80 : 1);
      const base = [.5 - .235 + .012 * cos(turn) + .040 * k, -.030 - .070 * k, side * (.114 - .026 * k)];
      line.push([0, .34, .68, 1].map(out => g.put([base[0] - cos(turn) * long * out, base[1] - sin(turn) * long * out, base[2] + side * (.105 * out - .03 * out * out)], [2, out, k, side])));
    }
    g.net(line, { fine: true });
  }
  return g.done();
}

const glsl = `
  uniform float near, swim; uniform vec3 gaze;
  // A slow wave that runs from the breast to the tail, and grows on the way.
  vec3 sway(vec3 p) {
    float s = .5 - p.x, grow = smoothstep(.12, 1.1, s);
    p.z += (.004 + .150 * grow * grow) * sin(s * 6.0 - swim);
    p.y += .062 * grow * grow * sin(s * 5.0 - swim * .7 + .8);
    return p;
  }
  // How much of a round thing inside is seen through the skin at o, looking along d.
  float inside(vec3 o, vec3 d, vec3 c, vec3 r) {
    vec3 q = (o - c) / r, e = normalize(d / r);
    return 1. - smoothstep(.62, 1.08, length(q - dot(q, e) * e));
  }`;
const change = `
  if (part.x > .5 && part.x < 1.5) p.z += .020 * part.y * sin(part.z * 21. - swim * 1.9);
  else if (part.x > 1.5 && part.x < 2.5) {
    float out_ = part.y, wave = sin(clock * 1.25 - part.z * 2.4 - out_ * .9);
    p.z += part.w * out_ * (.030 * wave + .055 * near);
    p.y += out_ * (.020 * wave + .030 * near);
    p.x += out_ * .030 * near;
  }
  p = sway(p);`;
const skin = `
  vec3 r = vRest, d = normalize(vRay);
  if (vPart.x < .5) {
    float s = vPart.y, high = vPart.z, rim = smoothstep(.62, .98, turn) * smoothstep(.06, .22, s);
    ink = mix(${ink.body}, ${ink.pink}, .55 * smoothstep(.15, .9, high) * smoothstep(.10, .30, s) + .35 * smoothstep(.55, .95, s));
    // Bands of muscle along the back and the tail.
    float band = .5 + .5 * sin(s * 118. - abs(high + .12) * 7.);
    ink = mix(ink, ${ink.muscle}, .75 * smoothstep(.45, .9, band) * smoothstep(.30, .42, s) * (1. - rim));
    // What is inside: the gills, the liver, the stomach and the orange ends of the gut.
    float side = sign(-d.z);
    // The gills: three fine red bows under the clear skin.
    float bow = r.x - .316 - 3.2 * (r.y + .022) * (r.y + .022), gill = pow(.5 + .5 * cos(bow * 420.), 2.) * smoothstep(-.044, -.036, bow) * (1. - smoothstep(-.004, .003, bow)) * (1. - smoothstep(.030, .052, abs(r.y + .026)));
    float liver = inside(r, d, vec3(.208, -.030, 0.), vec3(.066, .050, .05));
    float stomach = inside(r, d, vec3(.118, -.022, 0.), vec3(.062, .040, .04));
    float at_ = r.x + d.x / max(.3, abs(d.z)) * .08; vec2 bunch = vec2(at_, r.y + d.y / max(.3, abs(d.z)) * .08);
    float caeca = 0.;
    for (int i = 0; i < 5; i++) { float k = float(i); caeca = max(caeca, 1. - smoothstep(.62, 1.05, length((bunch - vec2(.168 - .021 * k, -.074 + .010 * mod(k, 2.))) / vec2(.0125, .024)))); }
    ink = mix(ink, ${ink.stomach}, .42 * stomach);
    ink = mix(ink, ${ink.liver}, .52 * liver);
    ink = mix(ink, ${ink.caeca}, .72 * caeca);
    ink = mix(ink, ${ink.gill}, .55 * gill);
    ink = mix(ink, ${ink.rim}, rim * .8);
    // Where it is in shade it grows rosier, not greyer; and a soft rosy ring goes round each eye.
    ink = mix(ink, ${ink.pink}, .55 * smoothstep(.15, -.85, N.y) * smoothstep(1., .5, s) + .75 * (1. - smoothstep(.040, .058, length(r.xy - vec2(.386, .036)))));
    solid = 1. - .40 * rim - .30 * smoothstep(.5, 1., s);
    own = .52;
    // A wide quiet mouth, turned up at its ends, and a warm cheek.
    float m = r.y - (-.034 + 3.6 * s * s), w = fwidth(m) * .8;
    float lip = (1. - smoothstep(.0030, .0030 + w, abs(m))) * (1. - smoothstep(.070, .084, s));
    ink = mix(ink, ${ink.gill}, .34 * (1. - smoothstep(.004, .034, length(vec2(s - .108, (r.y + .030) * 1.3)))));
    ink = mix(ink, ${ink.mouth}, lip * .92);
  } else if (vPart.x < 1.5) {
    float ray = smoothstep(.55, .9, .5 + .5 * sin(vPart.z * 235. + vPart.y * 5.));
    ink = mix(${ink.fin}, ${ink.ray}, ray * .75);
    solid = mix(.80, .34, vPart.y) + .22 * ray; own = .5;
  } else if (vPart.x < 2.5) {
    float ray = smoothstep(.5, .85, .5 + .5 * cos(vPart.z * 88.));
    ink = mix(${ink.fin}, ${ink.ray}, ray * .8);
    solid = mix(.86, .42, vPart.y) + .26 * ray; own = .5;
  } else ${eyeInk(look.eye, look.ink, ".64")}`;

export const snailfish = {
  shape: snailShape,
  make(g, { scale = 1, face = 1, round = true } = {}) {
    const values = { near: { value: 0 }, swim: { value: 0 }, gaze: { value: new T.Vector3(.75, .02, 1) } };
    const it = animal({ shape: g, glsl, move: change, skin, extra: values, soft: .40, round }), node = new T.Group();
    node.add(it.root);
    it.root.scale.setScalar(LONG * scale);
    let t = 0, near = 0, way = face;
    return Object.assign(node, { name: "snailfish", userData: {
      length: LONG * scale,
      /** `near`: 0 swims by, 1 rests before the window and looks. `face`: 1 to the right, -1 to the left. */
      update(dt, { lit = 1, near: close = 0, face: to = way } = {}) {
        dt = min(dt, .1);
        t += dt;
        near += (clamp(close) - near) * (1 - Math.exp(-dt * 2.2));
        way = to;
        values.near.value = near;
        values.swim.value += dt * (2.0 - .85 * near);
        values.gaze.value.set(.75 - .35 * near, .02 + .05 * sin(t * .4), 1);
        it.root.rotation.set(0, facing(way, .50 + .30 * near + .05 * sin(t * .5)), 0);
        it.root.position.y = .05 * scale * sin(t * .9);
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "snailfish", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
