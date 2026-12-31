// The night over the sea of Yaeyama, one rule for sand, stones, corals, fish and people. It is written into the end of every
// material of the scene, after its own colour is known and in linear RGB, and taken out again when the day comes back, so that by
// day each material is the very one it was. The moon: a deep teal sea with pale stones and corals, its broken picture on the
// water's face, and in May bands of light down into the water. A lamp: round it a thing has its own colours, warm, and is lighter on
// the side turned to the lamp; the piled wall keeps the light in, and who stands in it lays a soft shadow. Nothing is drawn twice.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { bottom, solids, CORALS, BOULDERS, ROCK, WEIR, WALL } from "./yaeyama-sea.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";
import { GRANDFATHER, shoreLamp } from "./yaeyama3-lantern.mjs?v=kid70";

const ink = paint.okinawaNight;
const f = v => v.toFixed(3);

const vary = "varying vec3 nightAt; varying vec2 fromMoon;\n";
const locate = `#include <project_vertex>
  vec4 here = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    here = instanceMatrix * here;
  #endif
  nightAt = (modelMatrix * here).xyz;
  fromMoon = mvPosition.xy - vec2(1.24, .71 / projectionMatrix[1][1]);`;

// Both lamps are in world metres: where they are, and one over how far they reach.
const light = `
uniform vec4 handLight, shoreLight;
uniform float nightOn, warmth, moonTime, highMoon;
#ifdef MOON_WALKER
uniform float dayShare;
#endif
uniform vec3 moonSand, moonDeep, moonBlue, moonSilver, moonBeam, lantern, lampEdge;
// How much of the light of the hand lamp gets past the piled wall to here: it goes over the stones and out through the gap.
float pastWall(vec3 from) {
  vec2 a = from.xz - vec2(${f(WEIR.x)}, ${f(WEIR.z)}), d = nightAt.xz - from.xz;
  float r = ${f(WEIR.r)} + (length(a) < ${f(WEIR.r)} ? .62 : -.62), A = dot(d, d), B = dot(a, d), D = B * B - A * (dot(a, a) - r * r);
  if (D <= 0. || A < .01) return 1.;
  vec2 at = vec2(-B - sqrt(D), -B + sqrt(D)) / A;
  float past = 1.;
  for (int i = 0; i < 2; i++) {
    float t = i == 0 ? at.x : at.y;
    vec2 p = a + d * t;
    if (t <= 0. || t >= 1. || p.y > .8) continue; // no wall on the side of the beach
    float gap = 1. - smoothstep(${f(WEIR.gap.half - .035)}, ${f(WEIR.gap.half + .03)}, abs(atan(p.x, -p.y) - ${f(WEIR.gap.at)}));
    float over = smoothstep(${f(WALL.top - .16)}, ${f(WALL.top + .3)}, mix(from.y, nightAt.y, t));
    past *= mix(1., max(gap, over), smoothstep(0., .1, 1. - t));
  }
  return past;
}
// What one lamp gives to a face that looks "way" (in the eye's space; none for flat paint), and what it leaves of the moon's picture.
vec3 oneLamp(vec4 source, float burns, bool walled, vec3 way, inout float left) {
  vec3 to = source.xyz - nightAt;
  float away = length(to * vec3(1., .7, 1.)), far = away * source.w;
  if (burns < .004 || far >= 1.) return vec3(0.);
  float pool = smoothstep(1., .2, far);
  if (walled) pool *= pastWall(source.xyz);
  float side = dot(way, way) > 0. ? .46 + .7 * max(0., dot(normalize(way), normalize((viewMatrix * vec4(to, 0.)).xyz))) : .95;
  left *= 1. - .95 * burns * pool;
  return mix(lampEdge, lantern, smoothstep(0., .55, pool)) * burns * pool * mix(1.08, side * 1.42, smoothstep(.3, 1.2, away));
}
vec3 lampLight(vec3 way, inout float left) {
  vec3 lit = oneLamp(handLight, warmth, true, way, left) + oneLamp(shoreLight, 1. - highMoon, false, way, left);
  // Where two lamps meet it is no brighter than under one.
  float much = max(lit.r, max(lit.g, lit.b));
  return much > 1.1 ? lit * (1.1 + .25 * (1. - exp(-(much - 1.1) * 2.))) / much : lit;
}
`;
const shade = `
  if (nightOn > .5) {
    vec3 day = outgoingLight;
    float value = dot(day, vec3(.24, .62, .14));
    float depth = smoothstep(.15, 3.3, -nightAt.y + highMoon * 1.2);
    vec3 tint = mix(moonSand, moonDeep, depth);
    vec3 cool = moonBlue * .45 + tint * mix(day, vec3(value), .35);
    #ifdef MOON_BED
      // Darker in the low places. The walls and the tips of the corals catch more light.
      cool *= .73 - .36 * depth;
      float glow = .5 + .5 * sin(nightAt.z * 1.3 + .75 * sin(nightAt.x * 1.4) + moonTime * .25);
      cool += moonBeam * .046 * glow * smoothstep(.16, .82, value);
    #else
      cool += day * (.13 + .17 * highMoon);
      cool += moonBeam * (.054 + .13 * highMoon) * smoothstep(.24, .76, value);
    #endif
    // Lifted as a whole, the dark most: it is seen on a phone in the sun.
    cool = cool * 1.22 + moonDeep * .05;
    #ifdef MOON_WALKER
      if (dayShare > 0.) cool = mix(cool, day, dayShare);
    #endif
    float left = 1.;
    #if defined(STANDARD) || defined(LAMBERT) || defined(PHONG)
      vec3 lit = lampLight(normal, left);
    #else
      vec3 lit = lampLight(vec3(0.), left);
    #endif
    outgoingLight = cool * left + diffuseColor.rgb * lit;
    #ifdef MOON_SHADE
      diffuseColor.a *= .15 + .85 * left; // a lamp takes the moon's shadows away
    #endif
  }
  #include <opaque_fragment>`;

// The moon's broken reflection rides on the water's own ripples. In May, bands of light
// fan down from the same place, fading with distance. This is still the one water face.
const reflection = `
  vec2 m = fromMoon;
  float wave = sin(nightAt.z * 18. + 1.6 * sin(nightAt.x * 2.3 + moonTime * .58) - moonTime * 1.5);
  float chop = sin(nightAt.z * 5.5 + nightAt.x * .72 + moonTime * .7);
  float flow = .09 * wave + .12 * chop;
  float below = max(0., -m.y);
  float trail = exp(-abs(m.x + flow * 3.) * (1.28 + .14 * below) - below * .46 - max(0., m.y) * 1.65);
  float disc = 1. - smoothstep(.48, .58, length(m * vec2(1., 1.06) + vec2(flow * .49, wave * .043)));
  float sparkle = wave + .45 * chop + .47 * sin(nightAt.x * 6.3 + nightAt.z * 3. + moonTime * .38);
  float silver = .42 * exp(-length(m) * 1.03) + disc * (.75 + .13 * wave)
               + trail * (.22 + 1.73 * smoothstep(.81, 1.58, sparkle));
  float ray = (m.x + .32 * below) / (1. + .16 * below);
  float lace = sin(ray * 4. + .61 * sin(ray * 7. + moonTime * .24) + .29 * sin(moonTime * .35));
  float shafts = (.52 + .34 * lace + .14 * sin(17. * ray + moonTime * .3)) * highMoon
    * exp(-abs(ray) * .72 - below * .085) * smoothstep(0., 1., below);
  float glimmer = .044 + .46 * glint;
  float lightOnWater = min(.97, glimmer + silver + .61 * shafts);
  // By a lamp the ripples take its light, and the moon's go out.
  float left = 1.;
  vec3 warm = lampLight(vec3(0.), left);
  glimmer *= 1. + .6 * (1. - left);
  outgoingLight = (outgoingLight * mix(warm, vec3(1.), left) * glimmer + moonSilver * silver + moonBeam * .61 * shafts) / lightOnWater;
  diffuseColor.a = lightOnWater;
  #include <opaque_fragment>`;

// The long soft shadows that corals, rocks and people lay away from the hand lamp, all in one draw. Each is a round foot
// drawn out to where the light over its top meets the floor.
const WALKERS = 2; // the captain and Nagi, who go about
function lampShadows(scene, uniforms) {
  const list = [...Array.from({ length: WALKERS }, () => ({ x: 0, z: 99, r: 0, h: 0 })), { ...GRANDFATHER, r: .5, h: 2.2 },
    ...CORALS.map(c => ({ x: c.x, z: c.z, r: c.size * [.4, .46, .47][c.kind], h: c.size * c.tall * [.6, .55, .6][c.kind], y: c.y })),
    ...BOULDERS.map(b => ({ x: b.x, z: b.z, r: b.r * .95, h: b.top - bottom(b.x, b.z) })), { x: ROCK.x, z: ROCK.z, r: ROCK.r * .95, h: ROCK.top - bottom(ROCK.x, ROCK.z) }];
  const g = new T.InstancedBufferGeometry(), disc = new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  g.setIndex(disc.index);
  g.setAttribute("position", disc.attributes.position);
  const stand = new T.InstancedBufferAttribute(new Float32Array(list.length * 4), 4), foot = new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
  const set = (i, { x, z, r, h, y = bottom(x, z) }) => {
    stand.setXYZW(i, x, z, r, h);
    foot.setXYZ(i, y, bottom(x + .5, z) - bottom(x - .5, z), bottom(x, z + .5) - bottom(x, z - .5));
  };
  list.forEach((c, i) => set(i, c));
  g.setAttribute("stand", stand);
  g.setAttribute("foot", foot);
  g.instanceCount = list.length;
  const material = new T.ShaderMaterial({
    // Laid on the floor right after the floor itself and before anything that stands on it, so the ripples of the sand never cut it.
    transparent: false, blending: T.CustomBlending, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthTest: false, depthWrite: false,
    uniforms: { handLight: uniforms.handLight, warmth: uniforms.warmth, tone: { value: new T.Color(ink.shade) } },
    vertexShader: `attribute vec4 stand; attribute vec3 foot; uniform vec4 handLight; uniform float warmth; varying vec2 lie; varying float deep;
      void main() {
        vec2 way = stand.xy - handLight.xz;
        float away = max(length(way), .001), low = foot.x, tall = min(stand.w / max(handLight.y - low, .05), .72);
        way /= away;
        float out1 = min((away + stand.z) * tall / (1. - tall), 2.6) * step(.01, stand.w);
        float along = dot(position.xz, way);
        vec2 at = position.xz * stand.z * (1. + .25 * max(along, 0.) * tall) + way * out1 * smoothstep(-.1, .5, along);
        deep = smoothstep(1.02, .35, away * handLight.w) * smoothstep(stand.z * .5, stand.z + .35, away) * warmth;
        lie = vec2(length(position.xz), smoothstep(0., 1., along));
        gl_Position = projectionMatrix * viewMatrix * vec4(stand.x + at.x, low + dot(foot.yz, at) + .045, stand.y + at.y, 1.);
      }`,
    fragmentShader: `uniform vec3 tone; varying vec2 lie; varying float deep;
      void main() {
        gl_FragColor = vec4(tone, .62 * deep * smoothstep(1., .55, lie.x) * (1. - .55 * lie.y));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(g, material);
  mesh.name = "lamp-shadows";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  scene.add(mesh);
  return { mesh, stands(i, at) { set(i, at); stand.needsUpdate = foot.needsUpdate = true; } };
}

const colour = hex => ({ value: new T.Color(hex) });
export function moonlight(scene, tide) {
  const uniforms = {
    nightOn: { value: 1 }, moonTime: tide, highMoon: { value: 0 }, warmth: { value: 0 }, handLight: { value: new T.Vector4() }, shoreLight: { value: new T.Vector4() },
    moonSand: colour(ink.sand), moonDeep: colour(ink.deep), moonSilver: colour(ink.silver), moonBeam: colour(ink.beam), moonBlue: colour(ink.blue),
    lantern: colour(ink.lamp), lampEdge: colour(ink.lampEdge),
  };
  const originals = new Map(), walkers = new WeakSet(), sunShade = new T.Color(paint.okinawa.shade);
  const walkerUniforms = { ...uniforms, dayShare: { value: 0 } };
  let active = false, lamp = 0, shore, shadows, floor, gl, elder = null, speaks = null, captain = null, drawn = 0;
  // While Grandfather stands at the water's edge he is gone round like Nagi: he himself, and the lamp he holds out.
  const his = [];
  function inTheWay(there) {
    for (const o of his.splice(0)) solids.splice(solids.indexOf(o), 1);
    if (!there) return;
    const { x, z } = uniforms.shoreLight.value;
    his.push({ x: GRANDFATHER.x, z: GRANDFATHER.z, r: .72 }, { x, z, r: .3 });
    solids.push(...his);
  }
  // What shines by itself (`userData.shines`) is left as it is.
  function wrap(material, kind) {
    if (originals.has(material) || material.isShaderMaterial || material.userData.shines) return;
    const { onBeforeCompile, customProgramCacheKey } = material, key = material.customProgramCacheKey();
    if (kind === "object" && material.isMeshBasicMaterial && material.transparent && material.color.equals(sunShade)) kind = "shade";
    if (walkers.has(material)) kind = "walker";
    const values = kind === "walker" ? walkerUniforms : uniforms;
    originals.set(material, { onBeforeCompile, customProgramCacheKey });
    material.customProgramCacheKey = () => key + "-moon-" + kind;
    material.onBeforeCompile = function (s, renderer) {
      gl = renderer;
      onBeforeCompile.call(this, s, renderer);
      Object.assign(s.uniforms, values);
      s.vertexShader = vary + s.vertexShader.replace("#include <project_vertex>", locate);
      s.fragmentShader = ({ floor: "#define MOON_BED\n", shade: "#define MOON_SHADE\n", walker: "#define MOON_WALKER\n" }[kind] ?? "") + vary + light
        + s.fragmentShader.replace("#include <opaque_fragment>", kind === "water" ? reflection : shade);
    };
    // On a page opened by night a material has its values from the day that followed. Back in its night program, which is not made again, it needs these too.
    Object.assign(gl?.properties.get(material).uniforms ?? {}, values);
    material.needsUpdate = true;
  }
  function visit(o) {
    if (!o.material) return;
    const kind = o.name === "floor" || o.name === "water" ? o.name : "object";
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) wrap(m, kind);
  }
  return {
    get active() { return active; },
    get lamp() { return lamp; },
    set lamp(value) { lamp = value; },
    // Only these two bodies regain a little colour once their eyes adjust. Keep the water, lamp and helmet as they are.
    walkers(...roots) {
      for (const root of roots) root.traverse(o => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.isMeshStandardMaterial) walkers.add(m);
      });
    },
    set dayShare(value) { walkerUniforms.dayShare.value = uniforms.highMoon.value ? value : 0; },
    // Who stands or walks in the light of the hand lamp: 0 the captain, 1 Nagi, each { x, z, r, h }.
    stands(i, at) {
      if (i === 0) captain = at;
      if (active) shadows.stands(i, at);
    },
    // Who holds the lamp at the shore (a maker, called on the first winter night), and who is speaking.
    set elder(make) { elder = make; },
    set speaks(who) { speaks = who; },
    season(name) {
      walkerUniforms.dayShare.value = 0;
      active = name === "night" || name === "moon";
      if (active && !shadows) {
        shadows = lampShadows(scene, uniforms);
        floor = scene.getObjectByName("floor");
      }
      if (name === "night" && !shore) {
        shore = shoreLamp(uniforms.shoreLight.value, elder?.());
        scene.add(shore);
      }
      if (shore) { shore.visible = name === "night"; inTheWay(shore.visible); }
      if (shadows) shadows.mesh.visible = active;
      if (floor) floor.renderOrder = active ? -2 : 0;
      uniforms.highMoon.value = +(name === "moon");
      if (active) uniforms.lantern.value.set(name === "moon" ? ink.lampInWater : ink.lamp);
      if (active || !originals.size) return;
      for (const [m, original] of originals) Object.assign(m, original, { needsUpdate: true });
      originals.clear();
    },
    // Before each picture: what has come into the scene since the last one belongs to the night too, seen or not.
    prepare() {
      if (shore?.visible) shore.userData.update(T.MathUtils.clamp(tide.value - drawn, 0, .1), captain, speaks === "grandpa");
      drawn = tide.value;
      scene.traverse(visit);
      uniforms.warmth.value = lamp && lamp.reach > 0 ? T.MathUtils.clamp(lamp.warm ?? 1, 0, 1) : 0;
      if (uniforms.warmth.value) uniforms.handLight.value.set(lamp.x, lamp.y, lamp.z, 1 / lamp.reach);
      shadows.mesh.visible = uniforms.warmth.value > 0;
    },
    // A picture of another scene, for a card, is seen by day, though some of its materials may be this sea's.
    byDay(draw) {
      uniforms.nightOn.value = 0;
      try { draw(); } finally { uniforms.nightOn.value = 1; }
    },
  };
}
