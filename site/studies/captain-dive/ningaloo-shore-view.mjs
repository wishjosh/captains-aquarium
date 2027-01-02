// The beach of Ningaloo as it is seen: the captain's own fixed look down, with the red earth at the foot of the picture, the white sand, the pale
// shallows, the deep and a little sky at its head. One land, five lights: a light is a set of colours and a place for the sun, and one may pass
// slowly into another. The marks in the sand come from ningaloo-shore-sand.mjs as slopes and are lit from low down, so they are read by day and by
// night alike. The sea and its sky are one flat sheet, the land another; nothing is drawn twice.
import { T, VIEW } from "./yaeyama-view.mjs?v=kid79";
import { pieces, put, rough } from "./yaeyama-hands-shapes.mjs?v=kid79";
import { paint } from "./palette.mjs?v=kid79";
import { SHORE, height, redEdge, ease, seed, wash } from "./ningaloo-shore.mjs?v=kid79";
import { newSand } from "./ningaloo-shore-sand.mjs?v=kid79";

export { T, VIEW };
export const LOOK = paint.ningalooShore;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v)), mix = (a, b, t) => a + (b - a) * t;
const tone = hex => ({ value: new T.Color(hex) });
// Where the light comes from over the ground (east, up, south), how strongly it models the sand, and the strength of the sky's and the sun's light on what stands there.
// Behind the beach is the land, where the sun comes up; it goes down over the sea.
export const LIGHTS = Object.freeze({
  predawn: { from: [-.55, .62, .5], relief: .95, sky: 1.55, sun: .85, stars: .55, net: 0, dim: .5, glint: .35 },
  morning: { from: [-.62, .62, .62], relief: 1, sky: 1.55, sun: 1.75, stars: 0, net: 1, dim: 0, glint: 1 },
  evening: { from: [-.62, .55, -.5], relief: 1, sky: 1.4, sun: 1.75, stars: 0, net: .5, dim: 0, glint: .9 },
  night: { from: [-.5, .62, -.62], relief: 1.05, sky: 1.6, sun: 1, stars: 1, net: 0, dim: .34, glint: .5 },
  sunset: { from: [.12, .42, -.9], relief: 1.05, sky: 1.35, sun: 1.8, stars: .06, net: 0, dim: 0, glint: 1.25 },
});
const ROLES = ["sand", "lit", "dark", "damp", "wet", "foam", "shoal", "lagoon", "reef", "deep", "red", "redLit", "redDark", "low", "mid", "high", "sky", "bounce", "sun", "star", "veil"];
const LAMPS = 5;

const common = `
uniform float time, stars, dim, gloom, reach;
uniform vec3 eye;
uniform vec4 lamps[${LAMPS}];
uniform float narrow[${LAMPS}];
uniform vec3 lampTone, lampEdge, lampRed, veil;
float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// What the lamps lay on the ground here: each a round pool with a clear edge. A lamp that is covered lights only its own foot.
vec2 pools(vec2 at) {
  float lit = 0., rim = 0.;
  for (int i = 0; i < ${LAMPS}; i++) {
    if (lamps[i].w < .004) continue;
    float r = lamps[i].z * narrow[i], d = distance(at, lamps[i].xy) / max(r, .01);
    float pool = smoothstep(1., .82, d) * (.62 + .38 * smoothstep(1., 0., d)) * lamps[i].w;
    lit = 1. - (1. - lit) * (1. - pool);
    rim = max(rim, smoothstep(.72, .95, d) * smoothstep(1., .95, d) * lamps[i].w);
  }
  return vec2(lit, rim);
}
// Out of sight: before dawn and by night the beach goes dark a way off from him.
vec3 far(vec3 c, vec2 at) { return mix(c, veil, gloom * smoothstep(reach * .45, reach, distance(at, eye.xy))); }
`;

function landMesh(scene, uniforms, x0, wide) {
  const xs = [], zs = [], position = [], index = [];
  for (let x = x0 - wide / 2; x <= x0 + wide / 2 + .01; x += .8) xs.push(x);
  for (let z = -4.2; z <= 8.8; z += 1.3) zs.push(z);
  for (let z = 9.1; z <= SHORE.south; z += z < 14 ? .5 : 1.1) zs.push(z);
  zs.forEach((z, j) => xs.forEach((x, i) => {
    // The corners of the red earth stand a little out of line, so that its facets are broad and uneven.
    const loose = ease(SHORE.dune - .4, SHORE.dune + .8, z), px = x + (seed(i * 7.1 + j * 131) - .5) * .5 * loose, pz = z + (seed(i * 3.7 + j * 77) - .5) * .34 * loose;
    position.push(px, height(px, pz) + (seed(i * 11.3 + j * 19) - .5) * .2 * ease(SHORE.dune + .6, SHORE.dune + 2.4, z), pz);
    if (i && j) { const a = (j - 1) * xs.length + i - 1, b = a + 1, d = j * xs.length + i - 1, e = d + 1; if ((i + j) % 2) index.push(a, d, b, b, d, e); else index.push(a, d, e, a, e, b); }
  }));
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  const m = new T.ShaderMaterial({ uniforms,
    vertexShader: "varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `${common}
      uniform sampler2D marks; uniform vec4 plate; uniform vec3 from; uniform float relief, shadow, glowing, net;
      uniform vec3 sand, lit, dark, damp, wet, red, redLit, redDark, glow, foam;
      varying vec3 at;
      float edgeOf(float x) { return ${SHORE.dune.toFixed(2)} + .62 * sin(x * .43 + .7) + .34 * sin(x * 1.13 + 2.1) + .16 * sin(x * 2.7); }
      void main() {
        vec2 p = at.xz, uv = (p - plate.xy) / plate.zw;
        vec4 mark = texture2D(marks, uv);
        float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        vec2 slope = (mark.rg * 255. - 128.) / 127. * 1.6 * inside;
        float ragged = edgeOf(p.x) + .16 * sin(p.x * 6.1 + 1.3 * sin(p.y * 4.)) + .09 * sin(p.x * 13.7 - p.y * 3.);
        float land = smoothstep(-.10, .10, p.y - ragged - .35);
        // Wind has drawn faint lines on the dry sand, a hand apart; they fade where feet and flippers have been.
        float dry = smoothstep(2.2, 3.4, p.y), calm = 1. - smoothstep(.05, .3, length(slope));
        float line = p.y * 5.6 + .9 * sin(p.x * .7 + p.y * .3) + .35 * sin(p.x * 2.1);
        slope += vec2(.05 * cos(p.x * 1.3), .13) * cos(line * 2.) * dry * calm * (1. - land) * (.55 + .45 * sin(p.x * .5 + p.y * .8));
        vec3 l = normalize(from), n = normalize(vec3(-slope.x, 1., -slope.y));
        float turned = (dot(n, l) - l.y) * relief;
        // In the shade of the dune, early, marks are faint until he is near them.
        float far1 = distance(p, eye.xy), near = smoothstep(6.4, 3.4, far1), inShade = shadow > 0. ? smoothstep(-.35, .35, p.y - (${SHORE.dune.toFixed(2)} - shadow) - .25 * sin(p.x * .8) - .12 * sin(p.x * 2.3)) * (1. - land) : 0.;
        float clear = mix(1., mix(.2, 1.1, near), inShade);
        float up = smoothstep(.02, .46, turned) * clear, down = smoothstep(.02, .46, -turned) * clear;
        vec3 c = sand * (1. + .018 * sin(p.x * .9 + 2. * sin(p.y * .5)));
        float tone1 = (mark.a * 255. - 128.) / 127. * inside;
        c = mix(c, damp, clamp(tone1, 0., 1.) * .62 * clear);
        c = mix(c, dark, clamp(-tone1, 0., 1.) * .8 * clear);
        c = mix(mix(c, dark, .82 * down), lit, .9 * up);
        c = mix(c, mix(dark, sand, .52), inShade * mix(.62, .12, near));
        // A mark that has been followed keeps a warm light in it.
        float held = mark.b * inside;
        c = mix(c, glow, held * glowing * (.3 + .5 * down + .25 * (1. - calm)));
        // Where waves have been the sand is dark and shines a little.
        float soaked = smoothstep(${SHORE.wet.toFixed(2)}, ${(SHORE.wet - .5).toFixed(2)}, p.y + .16 * sin(p.x * .8) + .07 * sin(p.x * 2.9));
        c = mix(c, wet, soaked * .8 * (1. - .35 * up));
        // The red earth: broad facets, a paler top and a darker foot.
        vec3 facet = normalize(cross(dFdx(at), dFdy(at)));
        if (facet.y < 0.) facet = -facet;
        float face = dot(facet, l) - l.y;
        vec3 r = mix(mix(red, redDark, smoothstep(.01, .3, -face)), redLit, smoothstep(.0, .26, face));
        r = mix(r, redLit, .16 * smoothstep(.4, 1.3, at.y));
        r = mix(r, redDark, .28 * smoothstep(.5, .0, p.y - ragged - .35));
        r *= 1. + .03 * sin(p.x * 3.1 + 2. * sin(p.y * 2.3));
        // Pale sand has blown up between the tufts.
        c = mix(c, r, land);
        vec2 pool = pools(p);
        vec3 warm = mix(lampEdge, lampTone, smoothstep(.1, .75, pool.x));
        float body = land > .5 ? .62 + .5 * smoothstep(-.2, .3, face) : 1. + .10 * up - .36 * down - .20 * soaked - .16 * clamp(-tone1, 0., 1.);
        c = mix(c, mix(warm, lampRed, land * .9) * body, smoothstep(0., .5, pool.x) * (.55 + .42 * pool.x));
        c += lampEdge * pool.y * .05;
        gl_FragColor = vec4(far(c, p), 1.);
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(g, m);
  mesh.name = "land";
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

function seaMesh(scene, uniforms, x0, wide) {
  const rows = [[4.2, 4.2 * .045 + .02], [.6, .06], [0, .03], [-8, .03], [-60, .03]], position = [], index = [];
  rows.forEach(([z, y], j) => { position.push(x0 - wide / 2, y, z, x0 + wide / 2, y, z); if (j) index.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2, j * 2 - 1, j * 2 + 1); });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  const m = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `${common}
      uniform vec3 shoal, lagoon, reef, deep, low, mid, high, foam, sun, star, wet, lit;
      uniform vec4 disc; // where the sun stands on the sky's edge, how high, how strong
      uniform float net, glint; uniform vec4 waveNow;
      varying vec2 at;
      float runs(float x) {
        float beat = time / 6.4 + .11 * sin(x * .21) + .05 * sin(x * .57 + 1.), n = floor(beat), u = beat - n;
        float big = .62 + .38 * fract(sin(n * 3.7 * 78.233 + 19.31) * 43758.5453);
        float up = u < .34 ? smoothstep(0., .34, u) : 1. - smoothstep(.34, 1., u);
        return -.1 + (${SHORE.wash.toFixed(2)} * big + .12 * sin(x * .9 + n)) * up;
      }
      vec3 above(vec2 p) {
        // The sky: from the light at the horizon up, with long thin clouds, and stars by night.
        float h = ${SHORE.horizon.toFixed(2)} - p.y;
        vec3 c = mix(low, mid, smoothstep(0., 3.6, h));
        c = mix(c, high, smoothstep(2.6, 11., h));
        float cloud = smoothstep(.35, 1.3, sin(p.x * .19 + 1.3 * sin(h * .9) + time * .008) + sin(h * 2.1 + .6 * sin(p.x * .33)) * .8) * smoothstep(.3, 1.4, h) * smoothstep(9., 4., h);
        c = mix(c, mix(low, foam, .45), cloud * .34 * (1. - .75 * stars));
        if (disc.w > 0.) {
          vec2 d = vec2(p.x - disc.x, (h - disc.y) * 1.0); float r = length(d);
          c = mix(c, sun, .75 * disc.w * exp(-r * r / 9.)); c = mix(c, foam, disc.w * (1. - smoothstep(disc.z - .04, disc.z + .04, r)));
        }
        if (stars > .001) {
          float band = exp(-pow((p.x - eye.x - 1.5 + (h - 5.) * .55) / 2.6, 2.));
          c = mix(c, mix(mid, star, .34), band * .55 * stars * smoothstep(.6, 3., h) * (.75 + .25 * sin(p.x * 1.9 + h * 2.7)));
          for (int k = 0; k < 2; k++) {
            float size = k == 0 ? .92 : .46; vec2 q = vec2(p.x, h) / size, cell = floor(q), f = fract(q) - .5; float n = dice(cell + float(k) * 17.);
            vec2 off = (vec2(dice(cell + 3.1), dice(cell + 7.7)) - .5) * .7; float d = length(f - off) * size;
            float on = step(k == 0 ? .52 : .60 - .3 * band, n), r = (k == 0 ? .062 : .032) * (.7 + .6 * n);
            float tw = .72 + .28 * sin(time * (1.1 + 2. * n) + n * 40.);
            c = mix(c, star, on * stars * tw * smoothstep(.2, 1.2, h) * (smoothstep(r, r * .35, d) + .20 * smoothstep(r * 3.4, 0., d)));
          }
        }
        return c;
      }
      void main() {
        vec2 p = at;
        if (p.y < ${SHORE.horizon.toFixed(2)}) { gl_FragColor = vec4(above(p), 1.);
          #include <colorspace_fragment>
          return; }
        float line = runs(p.x), over = line + .05 * sin(p.x * 3.1 + time * .7) + .03 * sin(p.x * 7.3) - p.y; // how far under water
        // Out from the sand: clear, then pale green, the reef's line, the deep, and a paler rim before the sky.
        float bend = .35 * sin(p.x * .27 + .6) + .16 * sin(p.x * .71);
        float out1 = -p.y + bend;
        vec3 c = mix(shoal, lagoon, smoothstep(.3, 3.6, out1));
        float ground = sin(p.x * .8 + 1.3 * sin(p.y * .9)) + sin(p.y * 1.1 + 1.6 * sin(p.x * .5 + 1.));
        c = mix(c, reef, .34 * smoothstep(.7, 1.6, ground) * smoothstep(1.6, 3.4, out1));
        c = mix(c, reef, smoothstep(${(-SHORE.reef - 1.1).toFixed(2)}, ${(-SHORE.reef + .1).toFixed(2)}, out1));
        c = mix(c, deep, smoothstep(${(-SHORE.reef + .15).toFixed(2)}, ${(-SHORE.reef + 1.5).toFixed(2)}, out1));
        c = mix(c, mix(deep, low, .42), smoothstep(-10.6, ${SHORE.horizon.toFixed(2)}, p.y) * .75);
        // Sunlight netted on the pale floor.
        float web = abs(sin(p.x * 1.5 + 1.1 * sin(p.y * 1.3 + time * .35)) + sin(p.y * 1.9 + 1.2 * sin(p.x * 1.1 - time * .27)));
        c = mix(c, foam, net * .30 * smoothstep(.16, .02, web) * smoothstep(6., 2.4, out1) * smoothstep(.5, 1.6, out1));
        // Swell in long lines, closer together far out.
        float swell = sin(p.y * mix(2.2, 5.2, smoothstep(-5., -13., p.y)) + .5 * sin(p.x * .6 + time * .2) + time * .7);
        c = mix(c, mix(c, foam, .4), .20 * smoothstep(.45, 1., swell) * smoothstep(1., 5., out1) * smoothstep(-.5, 1.2, sin(p.x * .37 + p.y * .9 + time * .05) + .6 * sin(p.x * .83 - p.y * .4)));
        // Single glints on the crests, and by night the stars lie broken on the water.
        float crest = sin(p.y * 6.2 + 1.2 * sin(p.x * .9 + time * .4) + time * 1.1), quiet = sin(p.x * 1.7 + p.y * .8) + sin(p.y * 1.3 - time * .35 + p.x * .3);
        c = mix(c, foam, glint * .7 * smoothstep(.94, .995, crest) * smoothstep(.7, 1.6, quiet));
        if (stars > .001) {
          vec2 q = vec2(p.x * 1.5, p.y * 3.4), cell = floor(q), f = fract(q) - .5; float n = dice(cell), tw = max(0., sin(time * (.8 + 1.6 * n) + n * 50.));
          c = mix(c, star, stars * step(.72, n) * tw * .75 * smoothstep(.42, .1, abs(f.x)) * smoothstep(.17, .04, abs(f.y + .2 * sin(n * 30.))) * smoothstep(.6, 2., out1));
        }
        if (disc.w > 0.) {
          // With no sun over it (a clear night) the light lies wide and faint.
          float open = disc.z > .01 ? 0. : 1., away = abs(p.x - disc.x), wide = .55 + 1.5 * open + .13 * (p.y - ${SHORE.horizon.toFixed(2)});
          c = mix(c, sun, disc.w * mix(.5, .3, open) * exp(-away * away / (wide * wide * 3.2)));
          // Short flakes of light on every little wave: thin and close near the horizon, broad and apart at the sand.
          float down = p.y - ${SHORE.horizon.toFixed(2)}, bend = .07 * sin(p.x * .9 + time * .5) + .025 * sin(p.x * 2.3 - time * .4), lit = 0.;
          for (int k = 0; k < 2; k++) {
            float rows = (k == 0 ? 2.7 : 4.3) - .11 * down, at = p.y * rows + bend * rows + float(k) * .5, row = floor(at), v = fract(at), own = fract(sin(row * 12.99 + float(k) * 4.1) * 43758.5);
            float cell = (p.x - disc.x) * (.55 + .5 * own) + own * 7. + .5 * sin(time * (.4 + .5 * own) + row), one = floor(cell), u = abs(fract(cell) - .5) * 2., pick = fract(sin(one * 7.13 + row * 3.7) * 9631.7);
            float keep = step(.25 + .28 * open + .75 * clamp(away / (wide * 1.9), 0., 1.), pick), long1 = .35 + .6 * pick;
            // Each flake is a sliver: widest in its middle, pointed at both ends.
            lit = max(lit, keep * smoothstep(.0, .12, (1. - u * u / (long1 * long1)) * .26 - abs(v - .5)));
          }
          c = mix(c, foam, disc.w * .92 * lit);
        }
        // The swell breaks white on the reef.
        float surf = out1 + ${SHORE.reef.toFixed(2)} + .12 * sin(p.x * 1.9 + time * .5), broken = .55 + .45 * sin(p.x * 1.3 + 1.7 * sin(p.x * .41) + time * .35);
        c = mix(c, foam, .9 * smoothstep(.17 * broken + .05, .02, abs(surf)) * smoothstep(.12, .4, broken));
        c = mix(c, foam, .5 * smoothstep(.10, .0, abs(surf + .42)) * smoothstep(.62, .9, broken));
        // The edge on the sand: a thin sheet, and a white lip that comes and goes.
        float alpha = smoothstep(.0, .05, over) * mix(.42, 1., smoothstep(.05, 2.4, over));
        float lip = smoothstep(.0, .03, over) * smoothstep(.17, .06, over + .035 * sin(p.x * 5.3 + time)), lace = smoothstep(.10, .0, abs(over - .42 - .09 * sin(p.x * 2.2 + time * .6))) * (.5 + .5 * sin(p.x * 4.1 + 1.3 * sin(p.x * 1.7)));
        c = mix(c, foam, max(lip, .5 * lace)); alpha = max(alpha, .95 * lip + .4 * lace * step(0., over));
        vec2 pool = pools(p);
        c = mix(c, lampTone, pool.x * .4);
        gl_FragColor = vec4(far(c, p), alpha);
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(g, m);
  mesh.name = "sea";
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  return mesh;
}

// A thing drawn many times over, in one call.
export function many(scene, name, geometry, material, list, place) {
  const mesh = new T.InstancedMesh(geometry, material, Math.max(1, list.length)), o = new T.Object3D(), c = new T.Color();
  list.forEach((item, i) => {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    const tint = place(item, o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (tint) mesh.setColorAt(i, c.set(tint));
  });
  mesh.count = list.length;
  mesh.name = name;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
const flat = (more = {}) => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...more });

// What grows and lies about: round tufts of prickly grass and low bushes on the red earth, stones, and along the high tide's line weed, shells and sticks.
function growth(scene, x0, wide) {
  const west = x0 - wide / 2, tufts = [], stones = [], litter = [];
  for (let i = 0; i < wide * 2.6; i++) {
    const x = west + seed(i * 3.1) * wide, back = seed(i * 5.7), z = redEdge(x) + .35 + back * back * 13, s = .42 + .5 * seed(i * 7.9);
    if (tufts.some(t => Math.hypot(t.x - x, t.z - z) < (t.s + s) * .72)) continue;
    tufts.push({ x, z, s, turn: seed(i * 9.1) * 6.28, bush: seed(i * 11.7) > .8 && z > redEdge(x) + 1.4 });
  }
  for (let i = 0; i < wide * .9; i++) { const x = west + seed(i * 4.3 + 2) * wide, z = redEdge(x) + .7 + seed(i * 6.1) * 12; stones.push({ x, z, s: .12 + .3 * seed(i * 8.3) ** 2, turn: seed(i * 2.9) * 6.28 }); }
  for (let i = 0; i < wide * 3.4; i++) { const x = west + seed(i * 2.3 + 5) * wide; litter.push({ x, z: SHORE.tide + .22 * Math.sin(x * .7) + .1 * Math.sin(x * 2.1) + (seed(i * 6.7) - .5) * .3, s: .05 + .07 * seed(i * 3.3), turn: seed(i * 7.1) * 6.28, kind: seed(i * 5.3) }); }
  const grass = pieces(), foot = new T.Color(LOOK.grassFoot), top = new T.Color(paint.foam);
  // A tuft: a low dome of blades that all lean out.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, out = Math.sqrt(i / 26), lean = out * 1.15, long = .85 - .2 * out + .2 * seed(i * 1.7);
    const blade = new T.ConeGeometry(.085, long, 3, 1).translate(0, long / 2, 0);
    grass.add(blade, (p, c) => c.copy(foot).lerp(top, clamp(p.y / .5, 0, 1)), put(Math.cos(a) * out * .34, 0, Math.sin(a) * out * .34, Math.sin(a) * lean, 0, -Math.cos(a) * lean));
  }
  const bush = pieces();
  for (const [x, y, z, r] of [[0, .3, 0, .46], [.36, .22, .12, .32], [-.32, .22, -.1, .34], [.05, .2, .36, .3]]) bush.add(rough(new T.IcosahedronGeometry(r, 1), .09, x * 9), (p, c) => c.copy(foot).lerp(top, clamp(.35 + p.y / .8, 0, 1)), put(x, y, z, 0, 0, 0, 1, .82, 1));
  const stand = (t, o) => { o.position.set(t.x, height(t.x, t.z) - .04, t.z); o.rotation.y = t.turn; o.scale.setScalar(t.s); };
  const material = flat();
  scene.userData.lying = material;
  many(scene, "tufts", grass.geometry(), material, tufts.filter(t => !t.bush), (t, o, i) => { stand(t, o); return LOOK.grass[i % 3]; });
  many(scene, "bushes", bush.geometry(), material, tufts.filter(t => t.bush), (t, o, i) => { stand(t, o); o.scale.setScalar(t.s * 1.15); return LOOK.bush[i % 2]; });
  const stone = pieces().add(rough(new T.DodecahedronGeometry(1, 0), .16, 4), paint.foam).geometry();
  many(scene, "stones", stone, material, stones, (t, o, i) => { o.position.set(t.x, height(t.x, t.z) + t.s * .2, t.z); o.rotation.y = t.turn; o.scale.set(t.s * 1.2, t.s * .75, t.s); return LOOK.stone[i % 3]; });
  many(scene, "tide-line", stone, material, litter, (t, o, i) => {
    const shell = t.kind > .8, stick = t.kind > .74 && !shell;
    o.position.set(t.x, height(t.x, t.z) + .02, t.z); o.rotation.y = t.turn; o.scale.set(t.s * (stick ? 3.4 : shell ? 1 : 1.9), t.s * (shell ? .7 : .42), t.s * (stick ? .4 : 1));
    return shell ? LOOK.shell[i % 3] : stick ? LOOK.drift : LOOK.weed[i % 3];
  });
  return { tufts };
}

/** `x`: the middle of this stretch. `light`: a name of LIGHTS. */
export function createShore(canvas, { x = 0, light = "morning", wide = 62, plate = 38.4 } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 9, -9, -30, 110);
  const daylight = new T.HemisphereLight(paint.foam, paint.foam, 1.6), sun = new T.DirectionalLight(paint.foam, 1.6);
  scene.add(daylight, sun);
  const sand = newSand({ x, wide: plate });
  const marks = new T.DataTexture(sand.bytes, sand.W, sand.H, T.RGBAFormat, T.UnsignedByteType);
  marks.minFilter = marks.magFilter = T.LinearFilter;
  marks.generateMipmaps = false;
  marks.needsUpdate = true;
  const uniforms = {
    time: { value: 0 }, eye: { value: new T.Vector3() }, marks: { value: marks }, plate: { value: new T.Vector4(sand.west, sand.north, sand.wide, sand.tall) }, from: { value: new T.Vector3() },
    lamps: { value: Array.from({ length: LAMPS }, () => new T.Vector4()) }, narrow: { value: new Array(LAMPS).fill(1) }, lampTone: tone(LOOK.lamp), lampEdge: tone(LOOK.lampEdge), lampRed: tone(LOOK.lampRed), glow: tone(LOOK.glow), glowing: { value: 1 },
    relief: { value: 1 }, stars: { value: 0 }, net: { value: 1 }, dim: { value: 0 }, glint: { value: 1 }, shadow: { value: 0 }, gloom: { value: 0 }, reach: { value: 9 }, disc: { value: new T.Vector4(x, 0, .9, 0) }, waveNow: { value: new T.Vector4() },
    ...Object.fromEntries(ROLES.map(role => [role, tone(paint.foam)])),
  };
  const land = landMesh(scene, uniforms, x, wide), sea = seaMesh(scene, uniforms, x, wide), green = growth(scene, x, wide);
  const lightA = Object.fromEntries(ROLES.map(role => [role, new T.Color()])), lightB = Object.fromEntries(ROLES.map(role => [role, new T.Color()]));
  const now = { from: light, to: light, t: 0 };
  function relight() {
    const a = LIGHTS[now.from], b = LIGHTS[now.to], t = now.t;
    for (const role of ROLES) uniforms[role].value.copy(lightA[role].set(LOOK[now.from][role])).lerp(lightB[role].set(LOOK[now.to][role]), t);
    uniforms.from.value.set(...a.from.map((v, i) => mix(v, b.from[i], t)));
    for (const key of ["relief", "stars", "net", "dim", "glint"]) uniforms[key].value = mix(a[key], b[key], t);
    daylight.color.copy(uniforms.sky.value);
    daylight.groundColor.copy(uniforms.bounce.value);
    daylight.intensity = mix(a.sky, b.sky, t);
    sun.color.copy(uniforms.sun.value);
    sun.intensity = mix(a.sun, b.sun, t);
    sun.position.copy(uniforms.from.value).multiplyScalar(12);
    uniforms.glow.value.set(LOOK.glow).lerp(lightA.sand.set(LOOK.glowNight), uniforms.stars.value);
  }
  relight();
  const centre = new T.Vector3(), point = new T.Vector3(), offset = new T.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  let width = 1, height1 = 1, halfX = 5, halfZ = 12;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height1 = Math.max(1, box.height);
    renderer.setSize(width, height1, false);
    const aspect = width / height1, tall = clamp(VIEW.width / aspect, 9.9, 21.6);
    halfX = tall * aspect / 2;
    halfZ = tall / 2 / Math.sin(VIEW.pitch);
    Object.assign(camera, { left: -halfX, right: halfX, top: tall / 2, bottom: -tall / 2 });
    camera.updateProjectionMatrix();
  }
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  resize();
  const ray = new T.Raycaster(), ndc = new T.Vector2(), sheet = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function upload() {
    const boxes = sand.settle();
    if (!boxes) return;
    const kept = renderer.properties.get(marks).__webglTexture;
    if (!kept || boxes.reduce((sum, box) => sum + box.w * box.h, 0) > sand.W * sand.H * .5) { marks.needsUpdate = true; return; }
    // Only the part that changed goes to the graphics card.
    const gl = renderer.getContext();
    renderer.state.activeTexture(gl.TEXTURE0);
    renderer.state.bindTexture(gl.TEXTURE_2D, kept);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, sand.W);
    for (const box of boxes) {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, box.x);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, box.z);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, box.x, box.z, box.w, box.h, gl.RGBA, gl.UNSIGNED_BYTE, sand.bytes);
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    renderer.state.unbindTexture();
  }
  return {
    T, scene, camera, renderer, sand, uniforms, land, sea, green, centre, wash,
    get size() { return { width, height: height1, halfX, halfZ }; },
    // The light passes from one time to another: `t` 0 to 1.
    light(from, to = from, t = 0) { if (from === now.from && to === now.to && t === now.t) return; Object.assign(now, { from, to, t }); relight(); },
    get lightNow() { return { ...now }; },
    // A lamp: where it stands, how far it reaches, how brightly it burns, and how far it is covered.
    lamp(i, at) { uniforms.lamps.value[i].set(at.x, at.z, at.reach, at.burns); uniforms.narrow.value[i] = at.narrow ?? 1; },
    look(cx, cz) {
      centre.set(cx, 0, cz);
      camera.position.copy(centre).add(offset);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
    },
    project(p) { point.set(p.x, p.y ?? 0, p.z).project(camera); return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height1 }; },
    // The place of the ground under a place of the screen, `up` over the flat.
    ground(sx, sy, up = .2) {
      ray.setFromCamera(ndc.set(sx / width * 2 - 1, 1 - sy / height1 * 2), camera);
      sheet.constant = -up;
      return ray.ray.intersectPlane(sheet, point) ? { x: point.x, z: point.z } : null;
    },
    draw(now1) {
      uniforms.time.value = now1;
      // What stands in the dark is dark.
      scene.userData.lying.color.setScalar(1).lerp(lightA.veil.set(LOOK[now.from].veil), .93 * uniforms.gloom.value);
      upload(); renderer.info.reset(); renderer.render(scene, camera); },
    close() {
      watch.disconnect();
      scene.traverse(node => { node.geometry?.dispose(); node.skeleton?.dispose?.(); if (node.isInstancedMesh) node.dispose(); for (const m of [node.material ?? []].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
      marks.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
