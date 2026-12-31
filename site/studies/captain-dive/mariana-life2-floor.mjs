// Two that live on the mud of the deepest floor. Neither makes a light. Both stand on y = 0.
import { T, animal, along, clamp, glslRaw, move, shape } from "./mariana-life2-skin.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";

const { PI, sin, cos, min, max, abs } = Math;
const inks = look => Object.fromEntries(Object.entries(look).map(([k, v]) => [k, glslRaw(v)]));

// ---- The sea cucumber of the deep: a clear plump body on a few large legs, with soft feelers on its back. It has no eyes. ----
const CUCUMBER = 1.55, HIGH = .275;
const plump = [[0, .030, .040, .050], [.03, .070, .085, .095], [.10, .115, .125, .138], [.22, .150, .145, .165], [.40, .172, .150, .175], [.60, .172, .148, .172], [.77, .148, .138, .152], [.90, .102, .110, .110], [.97, .058, .070, .064], [1, .020, .026, .026]];
const LEGS = [.24, .43, .62, .81];
// Its head bends down to the mud.
const mid = s => HIGH - .125 * max(0, 1 - s / .24) ** 1.6;
function cucumberShape() {
  const g = shape(), sides = 14;
  // part: 0 body [along, height, side], 1 leg [out, which, side], 2 feeler on its back, 3 feeler round its mouth.
  const rings = plump.map(([s]) => Array.from({ length: sides }, (_, i) => { const a = (i + .5) / sides * 2 * PI, y = cos(a), z = sin(a); return g.put([.5 - s, mid(s) + y * along(plump, s, y > 0 ? 1 : 2), z * along(plump, s, 3)], [0, s, y, z]); }));
  g.net(rings, { round: true });
  g.cap(rings[0], [.51, mid(0), 0], [0, 0, 0, 0]);
  g.cap(rings.at(-1), [-.51, HIGH, 0], [0, 1, 0, 0]);
  const tube = (points, thick, note, around = 6) => {
    const rows = points.map(([x, y, z], j) => { const k = j / (points.length - 1), r = thick(k); return Array.from({ length: around }, (_, i) => { const a = i / around * 2 * PI; return g.put([x + r * cos(a), y, z + r * sin(a)], note(k)); }); });
    g.net(rows, { round: true });
    const [x, y, z] = points.at(-1);
    g.cap(rows.at(-1), [x, y + (y > .3 ? .02 : -.004), z], note(1));
  };
  for (const side of [-1, 1]) {
    LEGS.forEach((s, i) => { const x = .5 - s, w = along(plump, s, 3), out = side * (w * .62 + .03); tube([[x - .01, HIGH - .04, side * w * .50], [x + .004, HIGH - .13, out + side * .020], [x + .018, .10, out + side * .050], [x + .026, .035, out + side * .060], [x + .028, .004, out + side * .060]], k => [.066, .060, .046, .038, .044][Math.round(k * 4)], k => [1, k, i, side]); });
    [[.20, .17], [.36, .21], [.55, .12]].forEach(([s, long], i) => { const x = .5 - s, y = mid(s) + along(plump, s, 1) * .86, z = side * along(plump, s, 3) * .42; tube([0, .35, .7, 1].map(k => [x - .11 * k * k + .03 * k, y + long * k, z + side * .05 * k]), k => .026 - .015 * k, k => [2, k, i, side], 5); });
  }
  // Round its mouth a bunch of small fingers that pick up the mud.
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + .2, x = .475 + .028 * cos(a), z = .050 * sin(a); tube([[x - .02, .125, z * .5], [x + .012, .085, z], [x + .024 + .020 * cos(a), .040, z * 1.5], [x + .026 + .030 * cos(a), .012, z * 1.9]], k => [.018, .019, .017, .021][Math.round(k * 3)], () => [3, i / 8, 0, 0], 5); }
  return g.done();
}
const c = inks(paint.mariana.holothurian);
const cucumberGlsl = `
  uniform float step_, walk;
`;
const cucumberMove = `
  float s = .5 - p.x, wave = sin(step_ * .5 - s * 5.);
  if (part.x < .5 || part.x > 2.5) { p.y += .010 * wave; p.yz = (p.yz - vec2(${HIGH}, 0.)) * (1. + .030 * wave) + vec2(${HIGH}, 0.); }
  else if (part.x < 1.5) {
    // Each leg lifts, reaches forward, and is set down; the pairs follow one another from the hind end.
    float turn = step_ + part.z * 1.25 + (part.w > 0. ? 0. : 3.1416), up = max(0., sin(turn));
    p.x += part.y * walk * .060 * cos(turn);
    p.y += part.y * walk * .055 * up + (1. - part.y) * .010 * wave;
  } else {
    p.x += part.y * part.y * (.040 * sin(clock * .8 - part.z * 1.1) - .02 * walk);
    p.z += part.w * part.y * part.y * .025 * sin(clock * .63 + part.z);
    p.y += .010 * wave;
  }`;
const cucumberSkin = `
  vec3 r = vRest, d = normalize(vRay);
  float rim = smoothstep(.55, .98, turn);
  if (vPart.x < .5) {
    ink = mix(${c.body}, ${c.back}, .55 * smoothstep(.1, .9, vPart.z));
    // The mud it has eaten is seen through its side.
    float path = .055 * sin(r.x * 13. + .4), thick = .030 * smoothstep(.40, .24, r.x) * smoothstep(-.46, -.30, r.x);
    float past = r.y + d.y / max(.3, abs(d.z)) * .08 - ${(HIGH + .012).toFixed(3)} - path;
    float gut = 1. - smoothstep(thick * .55, thick * 1.5 + .004, abs(past));
    gut *= step(.004, thick) * (.86 + .14 * sin(r.x * 60.));
    ink = mix(ink, ${c.gut}, .55 * gut);
    ink = mix(ink, ${c.rim}, .8 * rim);
    solid = 1. - .24 * rim; own = .36;
  } else if (vPart.x < 1.5) { N = S; ink = mix(${c.leg}, ${c.tip}, smoothstep(.55, 1., vPart.y)); ink = mix(ink, ${c.rim}, .5 * rim); own = .36; solid = 1. - .10 * rim; }
  else if (vPart.x < 2.5) { ink = mix(${c.back}, ${c.tip}, vPart.y); own = .42; }
  else { ink = ${c.mouth}; own = .34; }`;

export const holothurian = {
  shape: cucumberShape,
  make(g, { scale = 1, face = 1, round = true } = {}) {
    const values = { step_: { value: 0 }, walk: { value: 0 } }, node = new T.Group();
    const it = animal({ shape: g, glsl: cucumberGlsl, move: cucumberMove, skin: cucumberSkin, extra: values, soft: .55, round });
    node.add(it.root);
    it.root.scale.setScalar(CUCUMBER * scale);
    let walk = 0;
    return Object.assign(node, { name: "holothurian", userData: {
      length: CUCUMBER * scale,
      /** `walk`: 0 it stands and feeds, 1 it walks. Move it `pace` a second (in units, at walk 1) and its feet keep their place. */
      pace: .060 * CUCUMBER * scale,
      update(dt, { lit = 1, walk: go = .6, face: to = face } = {}) {
        dt = min(dt, .1);
        face = to;
        walk += (clamp(go) - walk) * (1 - Math.exp(-dt * 2));
        values.walk.value = walk;
        values.step_.value += dt * (.35 + 1.05 * walk);
        it.root.rotation.y = -.42 * face;
        it.root.scale.x = (face < 0 ? -1 : 1) * CUCUMBER * scale;
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "holothurian", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};

// ---- The large single cell: it builds a house of folded plates out of the mud. It does not move. ----
const XENO = 1.55;
function xenoShape() {
  const g = shape(), plates = 10, across = 13, up = 5;
  // part: 0 plate [height, across, which, inside or outside], 1 the mud at its foot.
  for (let n = 0; n < plates; n++) {
    const inner = n % 3 === 0, a = n * 2.399 + .3, reach = inner ? .10 : .27 + .06 * sin(n * 5.1), tall = inner ? .50 : .34 + .08 * sin(n * 3.7), wide = inner ? .19 : .27;
    const grid = back => Array.from({ length: up }, (_, j) => Array.from({ length: across }, (_, i) => {
      const v = j / (up - 1), u = i / (across - 1) * 2 - 1, spread = wide * (.42 + .68 * v), fold = (.020 + .060 * v) * sin(u * 5.4 + n * 1.9), lean = .06 + reach * (.35 + .65 * v * v) - .16 * v * u * u - back * .034 * (1 - v * .45);
      const x = lean + fold, z = u * spread, y = tall * v * (1 - .34 * u ** 4) * (1 + .05 * sin(u * 4.2 + n)) + .01;
      return g.put([x * cos(a) - z * sin(a), y, x * sin(a) + z * cos(a)], [0, v, u, n / plates]);
    }));
    const [front, behind] = [grid(0), grid(1)];
    g.net(front);
    g.net(behind.map(row => [...row].reverse()));
    g.net([front.at(-1), behind.at(-1)]);
    for (const i of [0, across - 1]) g.net([front.map(row => row[i]), behind.map(row => row[i])]);
  }
  const foot = [[.10, .085], [.34, .060], [.50, .022], [.62, -.004]].map(([r, y], j) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI, k = 1 + .10 * sin(a * 3 + 1) + .06 * sin(a * 5); return g.put([r * k * cos(a), y, r * k * .82 * sin(a)], [1, j / 3, 0, 0]); }));
  g.net(foot, { round: true, fine: true });
  g.cap(foot[0], [0, .09, 0], [1, 0, 0, 0], true);
  return g.done();
}
const x = inks(paint.mariana.xeno);
const xenoSkin = `
  if (vPart.x < .5) {
    float v = vPart.y;
    // Grains and small pits, larger toward the foot; its rims are pale.
    vec2 q = vec2(vPart.z * 5.5 + vPart.w * 40., v * 6.5), cell = floor(q), f = fract(q) - .5;
    float pick = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.55), pit = 1. - smoothstep(.16, .30, length(f + .22 * (vec2(pick, fract(pick * 7.3)) - .5)));
    ink = mix(${x.deep}, ${x.fold}, smoothstep(-.05, .55, v));
    ink = mix(ink, ${x.deep}, .42 * pit * step(.35, pick) * (1. - smoothstep(.72, .85, v)));
    ink = mix(ink, ${x.ridge}, smoothstep(.70, .95, v));
    own = .22;
  } else { ink = ${x.mud}; solid = 1. - smoothstep(.55, 1., vPart.y); own = .25; }`;

export const xeno = {
  shape: xenoShape,
  make(g, { scale = 1, turn = 0, round = true } = {}) {
    const it = animal({ shape: g, skin: xenoSkin, soft: .45, round }), node = new T.Group();
    node.add(it.root);
    it.root.scale.setScalar(XENO * scale);
    it.root.rotation.set(.16, turn, 0);
    return Object.assign(node, { name: "xeno", userData: {
      length: XENO * scale,
      update(dt, { lit = 1 } = {}) { it.draw(dt, lit); },
      inspect: () => ({ id: "xeno", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
