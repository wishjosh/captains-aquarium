// The crown jellyfish Atolla: scarlet in the lamp. Startled in the dark, blue light goes round its edge like a pinwheel.
import { T, animal, clamp, glslRaw, shape } from "./mariana-life2-skin.mjs?v=kid78";
import { paint } from "./palette.mjs?v=kid78";

const { PI, sin, cos, min } = Math, look = paint.mariana.atolla, ink = Object.fromEntries(Object.entries(look).map(([k, v]) => [k, glslRaw(v)]));
const WIDE = .84, LEAVES = 22; // the bell's half width; its edge has twenty-two leaves and as many threads
function atollaShape() {
  const g = shape(), turns = LEAVES * 2;
  // part: 0 bell [from the middle outward, turn, under], 1 leaf [out, which], 2 thread [out, which, long].
  const ring = (r, y, note, under = 0, wave = 0) => Array.from({ length: turns + 1 }, (_, i) => { const a = i / turns * 2 * PI, k = 1 + wave * (i % 2 ? -1 : 1); return g.put([r * cos(a), y * k, r * sin(a)], [0, note, i / turns, under]); });
  g.net([ring(.001, .400, 0), ring(.20, .385, .2), ring(.38, .325, .38), ring(.50, .225, .5), ring(.555, .105, .56), ring(.59, .060, .60), ring(.65, .085, .66, 0, .12), ring(.76, .095, .77, 0, .20), ring(.88, .030, .88, 0, .3)].reverse());
  g.net([ring(.88, .028, .88, 1), ring(.62, -.030, .62, 1), ring(.34, -.020, .34, 1), ring(.22, -.120, .22, 1), ring(.13, -.200, .13, 1), ring(.001, -.150, 0, 1)].reverse());
  for (let i = 0; i < LEAVES; i++) {
    const a = (i + .5) / LEAVES * 2 * PI, half = PI / LEAVES, at = (r, t, y) => [r * cos(a + t * half), y, r * sin(a + t * half)];
    const rows = [[.87, .92, .032], [.99, .80, -.012], [1.08, .46, -.060], [1.11, .06, -.085]].map(([r, w, y], j) => [-w, 0, w].map(t => g.put(at(r, t, y + (t ? 0 : .020)), [1, j / 3, (i + .5) / LEAVES, t])));
    g.net(rows);
    // Between the leaves a thread; one of them is far longer than the rest.
    const b = i / LEAVES * 2 * PI, long = i === 4 ? 2.9 : .78 + .22 * sin(i * 2.4), steps = i === 4 ? 22 : 8, wide = i === 4 ? .020 : .013;
    const line = Array.from({ length: steps + 1 }, (_, j) => { const k = j / steps, r = .90 + .10 * sin(min(1, k * 2) * PI / 2), y = .01 - long * k, w = wide * (1 - .55 * k); return [-1, 1].map(s => g.put([r * cos(b) - s * w * sin(b), y, r * sin(b) + s * w * cos(b)], [2, k, i / LEAVES, i === 4 ? 1 : 0])); });
    g.net(line, { fine: true });
  }
  return g.done();
}
const glsl = `
  uniform float startle, spin;
  // The bell draws itself together and opens again, its edge a little after its middle.
  vec3 pulse(vec3 p) {
    float r = length(p.xz), t = clock * 1.55 - min(r, 1.1) * .9, beat = pow(.5 + .5 * sin(t), 2.2);
    p.xz *= 1. - .17 * beat * smoothstep(.2, 1.05, r);
    p.y += -.13 * beat * smoothstep(.45, 1.1, r) + .045 * beat;
    return p;
  }`;
const change = `
  if (part.x > 1.5 && part.x < 2.5) {
    float k = part.y, w = clock * 1.05 + part.z * 25.;
    p.x += k * (.07 + .22 * part.w) * sin(w - k * 3.4) - .28 * k * k;
    p.z += k * (.07 + .16 * part.w) * cos(w * .8 - k * 3.);
  }
  p = pulse(p);`;
const skin = `
  if (vPart.x < .5) {
    float s = vPart.y, leaf = .5 + .5 * cos(vPart.z * ${(LEAVES * 2 * PI).toFixed(4)});
    if (vPart.w > .5) ink = mix(${ink.heart}, ${ink.groove}, s);
    else {
      ink = mix(${ink.crown}, ${ink.bell}, smoothstep(.10, .48, s));
      ink = mix(ink, ${ink.groove}, .85 * smoothstep(.50, .575, s) * (1. - smoothstep(.60, .67, s)));
      ink = mix(ink, ${ink.lappet}, .60 * leaf * smoothstep(.62, .74, s));
      // Clear flesh over the dome: a pale light where it turns away.
      ink = mix(ink, ${ink.thread}, .55 * smoothstep(.55, .95, edge) * (1. - smoothstep(.5, .6, s)));
    }
    own = .30;
  } else if (vPart.x < 1.5) { ink = mix(${ink.bell}, ${ink.lappet}, smoothstep(.1, .9, vPart.y)); solid = .94 - .16 * vPart.y; own = .36; }
  else { ink = mix(${ink.bell}, ${ink.thread}, smoothstep(0., .5, vPart.y)); solid = .95 - .45 * vPart.y; own = .5; }`;
const spots = [[1.04, -.05, LEAVES * 2, 1, .30], [.90, .02, LEAVES * 2, .9, .25], [.76, .08, LEAVES, .8, .22], [.62, .08, LEAVES, .6, .18]].flatMap(([r, y, n, strong, wide]) =>
  Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * PI; return [r * cos(a), y, r * sin(a), strong, wide, a]; }));
// Three arms of light, bent backward, go slowly round. Undisturbed, only a faint light wakes here and there on the edge.
const glow = `
  float arms = pow(.5 + .5 * cos(3. * (spot.z - spin) + length(position.xz) * 4.6), 3.2);
  float calm = .05 + .30 * pow(.5 + .5 * sin(clock * .8 + spot.z * 4.), 5.);
  shine *= mix(calm, .05 + 1.05 * arms, startle);`;

export const atolla = {
  shape: atollaShape,
  make(g, { scale = 1, round = true } = {}) {
    const values = { startle: { value: 0 }, spin: { value: 0 } }, node = new T.Group();
    const it = animal({ shape: g, glsl, move: change, skin, extra: values, soft: .30, round, lights: { spots, colour: look.glow, glow } });
    node.add(it.root);
    it.root.scale.setScalar(WIDE * scale);
    let t = 0, fright = 0;
    return Object.assign(node, { name: "atolla", userData: {
      length: 2 * WIDE * scale,
      /** `startle`: 0 at rest, 1 the pinwheel turns. */
      update(dt, { lit = 1, startle = 0 } = {}) {
        dt = min(dt, .1);
        t += dt;
        fright += (clamp(startle) - fright) * (1 - Math.exp(-dt * 3));
        values.startle.value = fright;
        values.spin.value += dt * 1.7 * fright;
        it.root.rotation.set(.74 + .07 * sin(t * .5), 0, -.24 + .06 * sin(t * .37), "ZXY");
        it.root.position.y = .07 * scale * sin(t * 1.55 - .9);
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "atolla", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
