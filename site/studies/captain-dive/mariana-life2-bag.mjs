// A thin plastic bag, with nothing written on it. It lies on the mud and stirs in the water; drawn up by its handles, it follows softly.
import { T, animal, clamp, glslRaw, shape } from "./mariana-life2-skin.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";

const { PI, sin, cos, min, max, abs } = Math, ink = Object.fromEntries(Object.entries(paint.mariana.bag).map(([k, v]) => [k, glslRaw(v)]));
const TALL = 1.75, TOP = 1.06; // its height in the sea, and where its handles meet, in heights of the bag
const width = h => .30 * (.72 + .36 * sin(PI * min(1, h * .95 + .12))) * (h > .62 ? 1 - .30 * (h - .62) / .2 : 1);
const thick = h => .20 * sin(PI * clamp(h * .92 + .10, 0, 1)) ** .8 + .012;
function bagShape() {
  const g = shape(), sides = 22, rows = [0, .05, .14, .26, .40, .54, .67, .78, .84];
  // part: 0 film [height, round it, fold], 1 the foot's seam, 2 handle [along, across].
  const point = (h, i) => {
    const a = i / sides * 2 * PI, fold = .055 * sin(a * 5 + h * 3.1) * (.3 + h) + .035 * sin(a * 9 - h * 6.7), w = width(h) * (1 + fold), t = thick(h) * (1 + fold * 2.2) * (h < .03 ? .25 : 1);
    return [t * sin(a), h + (h > .8 ? -.05 * abs(cos(a)) ** 3 + .035 * abs(sin(a)) : 0) + .012 * sin(a * 3), w * cos(a)];
  };
  // The broad side looks at the eye: its width lies along x, its thickness along z.
  const turned = ([t, y, w]) => [w, y, t];
  const net = rows.map(h => Array.from({ length: sides + 1 }, (_, i) => g.put(turned(point(h, i % sides)), [0, h, i / sides, 0])));
  g.net(net);
  // Two handles, one at each side of its mouth, each a loop of the front and the back.
  for (const side of [-1, 1]) {
    const line = Array.from({ length: 11 }, (_, j) => {
      const k = j / 10, up = sin(PI * k), x = side * (.215 - .09 * up), z = .075 * cos(PI * k), wide = .042 - .014 * up;
      return [-1, 0, 1].map(s => g.put([x + s * wide, .78 + .27 * up ** .75, z + .008 * s * s], [2, k, s, side]));
    });
    g.net(line);
  }
  return g.done();
}
const glsl = `
  uniform float lift, stir;
  // Lying: it leans over on its side, thin and low. Hanging: it stands under its handles and trails a little.
  vec3 place(vec3 p) {
    float h = p.y, down = 1. - lift, w = clock * .75;
    p.z *= mix(.62, 1.05, lift);
    p.x += h * (.030 + .045 * lift * (1. - h)) * sin(w * 1.3 - h * 4.) + .014 * sin(w * 1.9 + p.z * 14. + h * 9.);
    p.z += .018 * sin(w * 1.6 + p.x * 11. + h * 6.);
    // The free end lifts and sinks with the water.
    float lean = down * (1.50 - .05 * h - .07 * sin(w) * h), c = cos(lean), s = sin(lean);
    float low = p.x * mix(1., .50, down);
    vec3 q = vec3(low * c - h * s, h * c + low * s, p.z);
    q.x += .46 * down;
    q.y += .125 * down * (1. - .35 * h) + .02;
    // What touches the mud spreads on it.
    float under = max(0., .035 - q.y);
    q.y = max(q.y, .012 + .010 * sin(p.x * 17. + p.z * 23.)) ;
    q.x -= under * .5;
    return q;
  }`;
const skin = `
  float turn_ = smoothstep(.30, .92, edge);
  if (vPart.x < 1.) {
    float a = vPart.z * 6.2832, h = vPart.y;
    // Creases: thin pale lines that run down from its mouth and die away.
    float crease = pow(abs(sin(a * 3.5 + .55 * sin(h * 4.6 + a * 2.))), 30.) * smoothstep(.05, .75, h) + .7 * pow(abs(sin(a * 6. + 1.2 + .4 * sin(h * 6.))), 34.) * smoothstep(.35, .8, h);
    float hem = smoothstep(.815, .835, h) + 1. - smoothstep(.0, .035, h);
    ink = mix(${ink.film}, ${ink.fold}, clamp(crease + turn_, 0., 1.));
    ink = mix(ink, ${ink.edge}, .6 * hem + .55 * turn_ * (1. - min(1., crease)));
    solid = .40 + .36 * turn_ + .26 * min(1., crease) + .24 * hem;
  } else { float hem = smoothstep(.55, .95, abs(vPart.z)); ink = mix(${ink.film}, ${ink.fold}, hem); solid = .50 + .34 * hem + .2 * turn_; }
  // A soft shine where the film is turned to the lamp.
  float shine = smoothstep(.90, 1., dot(S, normalize(vec3(-.30, .42, .86))));
  ink = mix(ink, vec3(1.), shine); solid = min(1., solid + .22 * shine); own = .55;`;

export const bag = {
  shape: bagShape,
  make(g, { scale = 1, round = true } = {}) {
    const values = { lift: { value: 0 }, stir: { value: 0 } }, node = new T.Group(), grip = new T.Vector3(), size = TALL * scale;
    const it = animal({ shape: g, glsl, move: "p = place(p);", skin, extra: values, soft: .25, round, film: true });
    node.add(it.root);
    it.root.scale.setScalar(size);
    let lift = 0;
    return Object.assign(node, { name: "bag", userData: {
      length: size, grip,
      /** `lift`: 0 it lies on the mud (y = 0), 1 it hangs under its handles. `grip` is where its handles are, from its own middle: put that point into the claw. */
      update(dt, { lit = 1, lift: up = 0 } = {}) {
        dt = min(dt, .1);
        lift += (clamp(up) - lift) * (dt ? 1 - Math.exp(-dt * 6) : 1);
        values.lift.value = lift;
        it.draw(dt, lit);
        // The same leaning as in the shader.
        const h = TOP * .98, down = 1 - lift, w = it.clock.value * .75, lean = down * (1.5 - .05 * h - .07 * sin(w) * h);
        grip.set(-h * sin(lean) + .46 * down + h * .03 * sin(w * 1.3 - h * 4) * cos(lean), h * cos(lean) + .125 * down * (1 - .35 * h) + .02, 0).multiplyScalar(size);
      },
      inspect: () => ({ id: "bag", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
