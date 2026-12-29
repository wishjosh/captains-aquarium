// What the lagoon behind the weir looks like: the sand seen through clear water, the piled
// wall, the corals and the reef's far edge. Every kind of thing is one mesh drawn in one call.
// The height of the water and the light are two numbers of the view: everything here follows them.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { bottom, CORALS, STONES, THICKETS, WEIR, wallRuns, FIELD, PLACES, ROCK, BOULDERS, NOOKS, MEADOWS, seed, ease, weirAt } from "./yaeyama-sea.mjs?v=kid60";
import { paint as tones } from "./palette.mjs?v=kid60";
import { moonlight } from "./yaeyama3-night.mjs?v=kid60";

export { T };
// The colours of this sea. Jeju is soda blue over dark rock; this is pale jade over white sand,
// in warm morning light. Corals keep to the browns, greens, blues and purples of living coral.
export const LOOK = tones.okinawa;
const EVENING = tones.okinawaEvening;
// The light of a chapter: the roles it changes by day, how strong the sun and the sky are, how much of the sun's net lies on
// stones and corals, how far the water covers what stands in it, and whether corals show their pale tips. In chapter one they
// never have: stones and corals shared one compiled program, the stones' own (see `customProgramCacheKey`), and it is left as it looked.
const SEASONS = Object.freeze({
  first: { set: LOOK, sun: 1.95, sky: 1.7, net: 0, veil: .3, tips: 0 },
  summer: { set: { ...LOOK, ...tones.okinawaSummer }, sun: 2.3, sky: 1.7, net: .32, veil: .42, tips: .45 },
  storm: { set: { ...LOOK, ...tones.okinawaStorm }, sun: .9, sky: 1.75, net: 0, veil: .5, tips: .45 },
  autumn: { set: { ...LOOK, ...tones.okinawaAutumn }, sun: 2.0, sky: 1.65, net: .14, veil: .32, tips: .45 },
  late: { set: { ...LOOK, ...tones.okinawaLate }, sun: 2.1, sky: 1.75, net: .1, veil: .24, tips: .45 },
  spring: { set: { ...LOOK, ...tones.okinawaSpring }, sun: 2.05, sky: 1.75, net: .12, veil: .26, tips: .5 },
  morning: { set: { ...LOOK, ...tones.okinawaMorning }, sun: 1.95, sky: 1.7, net: .1, veil: .3, tips: .5 },
  rock: { set: { ...LOOK, ...tones.okinawaLate, ...tones.okinawaManta }, sun: 1.75, sky: 1.75, net: .1, veil: .24, tips: .45 },
  kume: { set: { ...LOOK, ...tones.okinawaLate, ...tones.okinawaKume }, sun: 1.7, sky: 1.8, net: .1, veil: .24, tips: .45 },
  night: { set: LOOK, sun: 1.95, sky: 1.7, net: .1, veil: .15, tips: .45 },
  moon: { set: LOOK, sun: 1.95, sky: 1.7, net: .22, veil: .18, tips: .64 },
});
// The look down of the Jeju chapters: the same slant, distance and width.
const SLANT = [13.6, 13];
export const VIEW = Object.freeze({ pitch: Math.atan2(...SLANT), back: Math.hypot(...SLANT), width: 9.65, ahead: 3, ease: 8 });
// Sunlight comes from the west and a little from the south; shadows fall this way on the floor.
const SUN = [-6, 13, 2.5], CAST = [.92, -.38];

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const colour = c => new T.Color(c);

// Lambert with the sea added: what lies under water takes the water's colour by its depth,
// and a coral's growing tips are pale. Each coral has a state of its own, `health`: how far it has whitened, and whether it was lost.
function seaMaterial(water, { tips = false } = {}) {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { seaColour: water.sea, level: water.level, tipColour: { value: colour(LOOK.tip) }, beat: water.beat, net: water.net, veil: water.veil, tips: water.tips,
      ...(tips ? Object.fromEntries(Object.entries(tones.okinawaCoral).map(([role, hex]) => [role + "Tone", { value: colour(hex) }])) : {}) });
    s.vertexShader = (tips ? "attribute float tip; attribute vec2 health; uniform vec3 whiteTone, whiteShadeTone, lostTone, lostShadeTone;\n" : "") + "uniform vec3 seaColour, tipColour; uniform float level, beat, net, veil, tips;\n" + s.vertexShader.replace("#include <project_vertex>", `${tips ? "transformed.y *= 1. - .45 * health.y; // a lost coral has crumbled lower\n      " : ""}#include <project_vertex>
      #ifdef USE_INSTANCING
        vec4 seaAt = modelMatrix * instanceMatrix * vec4(transformed, 1.);
      #else
        vec4 seaAt = modelMatrix * vec4(transformed, 1.);
      #endif
      float cover = clamp((level - seaAt.y) / 2.8, 0., 1.) * veil, under = step(seaAt.y, level);
      ${tips ? `vColor.rgb = mix(vColor.rgb, tipColour, tip * tips);
      float lit = smoothstep(.45, 1.05, color.r);
      // Paling, a coral keeps its own hue and only grows lighter; white, it has its own cool shade.
      float whitened = smoothstep(.6, 1., health.x), clear = step(.01, tips);
      vColor.rgb = mix(vColor.rgb * (1. + .16 * clear), vec3(1.), health.x * .95 * (1. - whitened));
      vColor.rgb = mix(vColor.rgb, mix(whiteShadeTone, whiteTone, lit * (.56 + .44 * tip)), whitened);
      vColor.rgb = mix(vColor.rgb, mix(lostShadeTone, lostTone, lit * .8 + .2 * tip), health.y);
      cover *= 1. - clear * (.5 + .3 * whitened);` : ""}
      vColor.rgb = mix(vColor.rgb * mix(1., .93, under), seaColour, cover);${tips ? `
      vColor.rgb *= 1. + .17 * whitened + .08 * (clear - whitened);` : ""}
      vColor.rgb *= 1. + net * under * smoothstep(.7, 1.9, sin(seaAt.x * 2.3 + sin(seaAt.z * 1.9 + beat * .5)) + sin(seaAt.z * 2.05 + sin(seaAt.x * 2.4 - beat * .33)));`);
  };
  // Two kinds from one function: without a name of its own the second would be drawn by the first one's program.
  material.customProgramCacheKey = () => "sea" + tips;
  return material;
}

// Collects flat-faced pieces into one geometry. `paint` gives each corner its shade and how
// far it is a pale tip.
function builder() {
  const position = [], shade = [], tip = [], v = new T.Vector3();
  return {
    add(geometry, matrix, paint) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (matrix) g.applyMatrix4(matrix);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const [s, t] = paint(v);
        position.push(v.x, v.y, v.z);
        shade.push(s, s, s);
        tip.push(t);
      }
    },
    finish(across = 1) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
      g.setAttribute("tip", new T.Float32BufferAttribute(tip, 1));
      // Every kind is one unit across, so a coral's size is its width on the floor.
      g.computeBoundingBox();
      const box = g.boundingBox, k = across / Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
      g.translate(-(box.max.x + box.min.x) / 2, 0, -(box.max.z + box.min.z) / 2);
      g.scale(k, k, k);
      g.computeVertexNormals();
      return g;
    },
  };
}
const UP = new T.Vector3(0, 1, 0);

// A bush of branching coral: stems that lean out and fork twice like antlers, blunt and pale
// at the tips. Bushes stand into each other, so a thicket of them is one bramble.
function branchingCoral() {
  const b = builder(), m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  const paint = v => [mix(.58, 1, clamp(v.y / .5, 0, 1)), .95 * ease(.4, .66, v.y)];
  const limb = (from, dir, length, low, high, closed) => {
    m.compose(from, q.setFromUnitVectors(UP, dir), one);
    b.add(new T.CylinderGeometry(high, low, length, 4, 1, !closed).translate(0, length / 2, 0), m, paint);
    return from.clone().addScaledVector(dir, length);
  };
  const lean = (dir, turn, up) => dir.clone().applyAxisAngle(UP, turn).lerp(UP, up).normalize();
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + .3, out = i ? .42 + .4 * seed(i * 3.3) : .1, far = i ? .16 : 0;
    const dir = new T.Vector3(Math.sin(out) * Math.cos(a), Math.cos(out), Math.sin(out) * Math.sin(a));
    const fork = limb(new T.Vector3(Math.cos(a) * far, -.05, Math.sin(a) * far), dir, .24 + .1 * seed(i * 5.1), .085, .07);
    for (const side of [-1, 1]) {
      const way = lean(dir, side * (.6 + .3 * seed(i * 7 + side)), .3 + .2 * seed(i * 8.3 + side));
      const end = limb(fork, way, .19 + .09 * seed(i * 9.7 + side), .066, .054);
      for (const twig of [-1, 1]) limb(end, lean(way, twig * (.55 + .25 * seed(i * 11 + side + twig)), .4), .13 + .07 * seed(i * 12.7 + side * 3 + twig), .05, .036, true);
    }
  }
  return b.finish();
}
// A table coral: wide uneven plates in tiers on a short stalk. Each plate is its colour in the
// middle and pale round the rim, where it grows.
function tableCoral() {
  const b = builder(), m = new T.Matrix4();
  const uneven = (g, n) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const far = Math.hypot(p.getX(i), p.getZ(i)), a = Math.atan2(p.getZ(i), p.getX(i));
      if (far > .1) { const k = .82 + .3 * seed(Math.round(a * 11 / 6.2832) + n * 31); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    }
    return g;
  };
  const plate = (x, z, height, radius, n, tilt, shade) => {
    m.makeRotationZ(tilt).scale(new T.Vector3(radius, 1, radius)).setPosition(x, height, z);
    b.add(uneven(new T.CylinderGeometry(1, .84, .08, 11, 1), n), m, v => v.y > height ? [1, .88] : [.42, 0]);
    m.makeRotationZ(tilt).scale(new T.Vector3(radius, 1, radius)).setPosition(x, height + .05, z);
    b.add(uneven(new T.CylinderGeometry(.7, .74, .05, 11, 1), n), m, v => [v.y > height + .05 ? shade : shade * .8, 0]);
    m.makeTranslation(x, height / 2 - .06, z);
    b.add(new T.CylinderGeometry(radius * .16, radius * .28, height, 5, 1, true), m, () => [.45, 0]);
  };
  plate(0, 0, .26, .5, 1, .05, .9);
  plate(.17, -.13, .4, .34, 2, -.06, 1);
  plate(-.06, .02, .52, .19, 5, .04, 1.08);
  plate(-.37, .27, .15, .3, 3, -.08, .8);
  plate(.35, .31, .12, .22, 4, .1, .78);
  return b.finish();
}
// A mound of massive coral: a low rounded lump in broad facets, a little paler on top.
function moundCoral() {
  const b = builder(), g = new T.IcosahedronGeometry(.5, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = .9 + .2 * seed(Math.round(x * 40) * 3.1 + Math.round(y * 40) * 7.7 + Math.round(z * 40) * 13.3);
    p.setXYZ(i, x * k, y * k * .74 + .24, z * k);
  }
  b.add(g, null, v => [mix(.66, 1, clamp(v.y / .5, 0, 1)), .3 * ease(.36, .6, v.y)]);
  return b.finish();
}
function wallStone() {
  const d = new T.DodecahedronGeometry(.5, 0), g = d.index ? d.toNonIndexed() : d, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = .86 + .28 * seed(Math.round(x * 30) * 2.3 + Math.round(y * 30) * 5.9 + Math.round(z * 30) * 11.1);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  const shade = [];
  for (let i = 0; i < p.count; i++) { const s = mix(.8, 1, clamp(p.getY(i) + .5, 0, 1)); shade.push(s, s, s); }
  g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}

// The floor: fine where the captain goes, coarse out to where the screen ends.
function seaFloor(scene, tide, water) {
  const line = (from, to, fineFrom, fineTo, fine, coarse) => {
    const list = [];
    for (let v = from; v < to - 1e-6; v += v >= fineFrom - 1e-6 && v < fineTo - 1e-6 ? fine : coarse) list.push(v);
    list.push(to);
    return list;
  };
  const xs = line(-36, 36, -16, 16, .5, 2.5), zs = [...line(-46, 28.5, -24, 18, .5, 2.75), 34]; // the last row is seen only from the shore at high water
  // What does not change with the water is kept at each corner: its grain, how much coral ground or bared reef it is, and the red earth.
  const position = [], mark = [], soil = [], index = [];
  for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
    const grain = seed(i * 131 + j * 977);
    position.push(x, bottom(x, z), z);
    // Reef rock and rubble under a thicket: the dark ground that says "coral here".
    let stand = 0;
    for (const t of THICKETS) stand = Math.max(stand, ease(t.r * 1.12, t.r * .6, Math.hypot(x - t.x, z - t.z)));
    if (z < WEIR.z + 1) stand = Math.max(stand, .5 * ease(1.7, .5, Math.abs(weirAt(x, z).off)) * (grain > .45 ? 1 : .35));
    // The reef's edge, bared by the low tide: brown coral rock in broad patches, darker where it is wet.
    const bare = ease(-14.8, -16.2, z) * ease(FIELD.surf - 1.6, FIELD.surf + .3, z);
    const patch = .5 + .5 * Math.sin(x * .9 + 1.7 * Math.sin(z * 1.1)) * Math.sin(z * 1.3 + 1.2 * Math.sin(x * .7));
    mark.push(grain, stand * (.5 + .22 * grain), bare * (.82 + .18 * patch), patch);
    // Earth washed down from the fields has settled in the corner of the wall, thickest by the beach.
    const far = Math.hypot((x - PLACES.soil.x) * .8, z - PLACES.soil.z - .2 * Math.sin(x * 2.3));
    soil.push(ease(1.9, .5, far) * (.6 + .25 * grain));
    if (i && j) {
      const a = (j - 1) * xs.length + i - 1, b = a + 1, d = j * xs.length + i - 1, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("mark", new T.Float32BufferAttribute(mark, 4));
  g.setAttribute("soil", new T.Float32BufferAttribute(soil, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  const material = new T.MeshLambertMaterial(), fixed = Object.fromEntries(["reefRock", "crest", "crestDark", "soil"].map(role => [role + "Tone", { value: colour(LOOK[role]) }]));
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, fixed, { tide, level: water.level, net: water.net, stops: water.stops, sandTone: water.sand, wetTone: water.wet });
    s.vertexShader = `attribute vec4 mark; attribute float soil; uniform float level; uniform vec4 stops[7];
      uniform vec3 sandTone, wetTone, reefRockTone, crestTone, crestDarkTone, soilTone; varying vec3 bed, ground;
` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float over = position.y - level, depth = max(0., -over);
      vec3 through = stops[0].rgb;
      for (int i = 1; i < 7; i++) through = mix(through, stops[i].rgb, clamp((depth - stops[i - 1].a) / (stops[i].a - stops[i - 1].a), 0., 1.));
      ground = over > 0. ? mix(wetTone, sandTone, smoothstep(.01, .24, over)) : mix(through, mix(reefRockTone, through, min(depth / 3.4, .6)), mark.y);
      ground = mix(ground, mix(crestTone, crestDarkTone, mark.w) * (.9 + .2 * mark.x), mark.z * (1. - smoothstep(.25, 1.1, depth)));
      ground = mix(ground, mix(soilTone, through, min(depth / 1.6, .5)), soil) * (.955 + .06 * mark.x);
      bed = vec3(position.x, over, position.z);`);
    // Sunlight netted on the floor, brighter as the water deepens; fine ripples in the sand of the shallows.
    s.fragmentShader = "uniform float tide, net; varying vec3 bed, ground;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      float lines = sin(bed.x * 2.3 + sin(bed.z * 1.9 + tide * .5)) + sin(bed.z * 2.05 + sin(bed.x * 2.4 - tide * .33));
      float wetness = smoothstep(.02, -.1, bed.y), deep = smoothstep(0., 1.5, -bed.y);
      float ripple = sin(bed.z * 9. + 1.2 * sin(bed.x * 1.6) + .5 * sin(bed.x * 4.));
      diffuseColor.rgb = ground * (1. + wetness * (.05 + .17 * deep + .3 * net) * (smoothstep(1.3, 1.86, lines) - .18)) * (1. + .04 * ripple * (1. - deep));`);
  };
  const floor = new T.Mesh(g, material);
  floor.name = "floor";
  scene.add(floor);
  return floor;
}

// The water's own face: a thin pale film with glints, and white where it meets the beach.
function waterFace(scene, tide, water) {
  const material = new T.MeshBasicMaterial({ color: LOOK.water, transparent: true, opacity: .15, depthWrite: false });
  material.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "varying vec2 face;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nface = position.xy;");
    s.fragmentShader = "uniform float tide; varying vec2 face;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float crest = sin(face.y * 5.2 + sin(face.x * 1.1 + tide * .5) + tide * 1.1);
      float calm = sin(face.x * 2.1 + face.y * .7) + sin(face.y * 1.3 - tide * .4);
      float glint = smoothstep(.94, .995, crest) * smoothstep(.55, 1.5, calm);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), glint);
      diffuseColor.a = mix(diffuseColor.a, .8, glint);`);
  };
  const face = new T.Mesh(new T.PlaneGeometry(74, 80), material);
  face.rotation.x = -Math.PI / 2;
  face.position.set(0, 0, -9);
  face.renderOrder = 2;
  face.name = "water";
  scene.add(face);
  // The wash on the beach, lapping in and out a hand's width.
  const ids = [], strip = new T.Float32BufferAttribute(new Float32Array(97 * 6), 3);
  const lay = level => {
    for (let n = 0; n < 97; n++) {
      const x = -36 + n * .75;
      let low = 11, high = 27;
      for (let i = 0; i < 16; i++) { const mid = (low + high) / 2; if (bottom(x, mid) < level) low = mid; else high = mid; }
      strip.setXYZ(n * 2, x, level + .025, low - .16 - .07 * seed(n));
      strip.setXYZ(n * 2 + 1, x, level + .03, low + .05);
    }
    strip.needsUpdate = true;
  };
  lay(0);
  for (let n = 1; n < 97; n++) {
    ids.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", strip);
  g.setIndex(ids);
  const foam = new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .8, depthWrite: false });
  foam.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "uniform float tide;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += .1 * sin(tide * .9 + position.x * .5);");
  };
  const wash = new T.Mesh(g, foam);
  wash.renderOrder = 3;
  wash.name = "wash";
  wash.frustumCulled = false;
  scene.add(wash);
  return { face, material, foam, lay };
}

function instances(scene, name, geometry, material, list, place) {
  const mesh = new T.InstancedMesh(geometry, material, list.length), o = new T.Object3D(), c = new T.Color();
  list.forEach((item, i) => {
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    const tint = place(item, o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (tint) mesh.setColorAt(i, c.set(tint[0]).multiplyScalar(tint[1] ?? 1));
  });
  mesh.name = name;
  // One box for the whole kind: it is on the screen or it is not.
  mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}

function corals(scene, water) {
  const material = seaMaterial(water, { tips: true });
  const shapes = [branchingCoral(), tableCoral(), moundCoral()], names = ["coral-branching", "coral-table", "coral-mound"];
  const rise = [.66, .6, .62]; // how tall a kind stands for its width
  const health = shapes.map((shape, kind) => {
    const list = new T.InstancedBufferAttribute(new Float32Array(2 * CORALS.filter(c => c.kind === kind).length), 2);
    shape.setAttribute("health", list);
    return list;
  });
  shapes.forEach((shape, kind) => instances(scene, names[kind], shape, material, CORALS.filter(c => c.kind === kind), (c, o, i) => {
    o.position.set(c.x, c.y - .04, c.z);
    o.rotation.set(kind === 1 ? .1 * Math.sin(c.turn * 3) : 0, c.turn, kind === 1 ? .1 * Math.cos(c.turn * 5) : 0);
    o.scale.set(c.size, c.size * c.tall, c.size);
    return [LOOK.corals[c.colour], .93 + .13 * seed(i * 3.7 + kind)];
  }));
  // The shadow each one lays on the floor beside it. It is what shows the water's depth.
  const shade = new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: .25, depthWrite: false });
  const shadows = instances(scene, "coral-shadows", new T.CircleGeometry(.5, 10).rotateX(-Math.PI / 2), shade, CORALS, (c, o) => {
    const height = c.size * c.tall * rise[c.kind], reach = height * (c.kind === 1 ? .62 : .42);
    const x = c.x + CAST[0] * reach, z = c.z + CAST[1] * reach;
    o.position.set(x, Math.max(bottom(x, z), c.y) + .035, z);
    o.rotation.y = Math.atan2(-CAST[1], CAST[0]);
    o.scale.set(c.size * (c.kind === 1 ? 1.12 : 1.05) + reach * .5, 1, c.size * (c.kind === 0 ? .86 : .96));
  });
  shadows.renderOrder = 1;
  // `states`: one of STATE for each of CORALS, in their order; without it all are as they were in chapter one, or have paled by `pale`.
  return (states, pale = 0) => {
    const next = [0, 0, 0];
    CORALS.forEach((c, i) => {
      const state = states?.[i] ?? 0;
      health[c.kind].setXY(next[c.kind]++, state === 1 ? .2 + .2 * seed(i * 5.9) : state === 2 ? 1 : states ? 0 : pale * (.8 + .4 * seed(i * 5.9)), +(state === 3));
    });
    for (const list of health) list.needsUpdate = true;
  };
}

function weir(scene, water) {
  const loose = [];
  // Rubble that fell from the wall and coral gravel thrown up on the beach.
  for (let i = 0; i < 150; i++) {
    const a = (seed(i * 2.9) - .5) * 2 * WEIR.reach, off = (seed(i * 4.3) - .5) * 4.4, onBeach = i % 5 === 0;
    const x = onBeach ? (seed(i * 6.1) - .5) * 26 : WEIR.x + Math.sin(a) * (WEIR.r + off);
    const z = onBeach ? 12.2 + seed(i * 8.7) * 3.4 : WEIR.z - Math.cos(a) * (WEIR.r + off);
    if (!onBeach && Math.abs(off) < .8) continue;
    const s = .1 + .17 * seed(i * 10.9);
    loose.push({ x, z, y: bottom(x, z) + s * .2, s, wide: 1 + .6 * seed(i * 12.7), flat: .5 + .2 * seed(i * 14.3), turn: seed(i * 16.1) * 6.28, tip: 0, shade: i % 4 });
  }
  // Rubble of dead coral where the all-blue damselfish live.
  for (const [k, home] of NOOKS.entries()) for (let i = 0; i < 9; i++) {
    const n = k * 23 + i, a = i * 2.4 + k, far = .12 + .5 * seed(n * 3.1), s = .1 + .12 * seed(n * 4.7), x = home.x + Math.cos(a) * far, z = home.z + Math.sin(a) * far;
    loose.push({ x, z, y: bottom(x, z) + s * .25, s, wide: 1.2 + .8 * seed(n * 6.3), flat: .55, turn: seed(n * 8.9) * 6.28, tip: .2, shade: i % 3 });
  }
  // The rounded rocks out on the sand.
  for (const [k, b] of BOULDERS.entries()) {
    const y = bottom(b.x, b.z), tall = b.top - y;
    loose.push({ x: b.x, z: b.z, y: y + tall * .32, s: b.r * 1.9, wide: 1, flat: tall * 1.35 / (b.r * 1.9), turn: k * 1.9, tip: .06, shade: 1 });
    loose.push({ x: b.x + b.r * .8, z: b.z + b.r * .45, y: y + .12, s: b.r * .8, wide: 1.1, flat: .8, turn: k + 2.3, tip: .1, shade: 3 });
  }
  const lay = (s, o) => {
    o.position.set(s.x, s.y, s.z);
    o.rotation.set(s.tip, s.turn, s.tip * .7);
    o.scale.set(s.s * s.wide, s.s * s.flat, s.s);
  };
  const stones = instances(scene, "weir-stones", wallStone(), seaMaterial(water), [...STONES, ...loose], (s, o, i) => {
    lay(s, o);
    return [LOOK.stones[s.shade], .95 + .1 * seed(i * 5.3)];
  });
  // The wall's shadow: a band along its sunless side.
  const shadow = () => {
    const position = [], index = [], g = new T.BufferGeometry();
    let n = 0;
    for (const [from, to] of wallRuns()) {
      const start = n;
      for (let a = from; a <= to + 1e-6; a += .05, n++) {
        for (const r of [WEIR.r - .78, WEIR.r + .78]) {
          const x = WEIR.x + Math.sin(a) * r + CAST[0] * .34, z = WEIR.z - Math.cos(a) * r + CAST[1] * .34;
          position.push(x, Math.max(bottom(x, z), -.4) + .03, z);
        }
        if (n > start) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
      }
    }
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g.setIndex(index);
    return g;
  };
  const band = new T.Mesh(shadow(), new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }));
  band.renderOrder = 1;
  band.name = "weir-shadow";
  scene.add(band);
  // Lays some of the stones elsewhere: { i, … } by their number in STONES. The shadow follows the runs of the wall as they are now.
  const o = new T.Object3D();
  return list => {
    for (const s of list) { lay(s, o); o.updateMatrix(); stones.setMatrixAt(s.i, o.matrix); }
    stones.instanceMatrix.needsUpdate = true;
    stones.computeBoundingSphere();
    band.geometry.dispose();
    band.geometry = shadow();
  };
}

// Far out, the swell breaks white on the reef's edge: one thin line, with pieces of foam about it.
function surf(scene, tide) {
  const position = [], index = [];
  for (let x = -37, n = 0; x <= 37; x += .6, n++) {
    const z = FIELD.surf - .25 + .22 * Math.sin(x * .8) + .12 * Math.sin(x * 2.3 + 1);
    const wide = Math.max(0, .02 + .16 * (.5 + .5 * Math.sin(x * 1.7 + 2) * Math.sin(x * .43)) + .07 * seed(n * 3.9));
    position.push(x, .07, z - wide, x, .07, z + wide);
    if (n) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  const white = new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .92, depthWrite: false, fog: false });
  white.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "uniform float tide;\n" + s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.z += .16 * sin(tide * 1.1 + position.x * .6);");
  };
  const line = new T.Mesh(g, white);
  line.renderOrder = 3;
  line.name = "surf-line";
  scene.add(line);
  const list = [];
  for (let row = 0; row < 3; row++) for (let x = -36; x <= 36; x += .9) {
    const n = list.length;
    if (seed(n * 2.7) < .25 + .2 * row) continue;
    list.push({ x: x + seed(n * 3.3) * .8, z: FIELD.surf + .95 - row * .95 + (seed(n * 5.1) - .5) * .6, wide: (.5 + .9 * seed(n * 7.7)) * (1 - .2 * row), deep: .1 + .09 * seed(n * 9.3) });
  }
  const material = new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .8, depthWrite: false, fog: false });
  material.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "uniform float tide;\n" + s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed *= .75 + .4 * sin(tide * 1.25 + instanceMatrix[3].x * .8 + instanceMatrix[3].z * 2.3);");
  };
  const mesh = instances(scene, "surf", new T.CircleGeometry(.5, 8).rotateX(-Math.PI / 2), material, list, (f, o) => {
    o.position.set(f.x, .075, f.z);
    o.scale.set(f.wide, 1, f.deep);
  });
  mesh.renderOrder = 3;
  return [line, mesh];
}

// Seagrass: narrow blades in tufts, bent over by the water.
function seagrass(scene, water, tide) {
  const position = [], shade = [], blade = new T.Color();
  const tufts = MEADOWS.flatMap((m, patch) => {
    const many = Math.round(m.rx * m.rz * 68);
    return Array.from({ length: many }, (_, i) => ({ x: m.x + Math.cos(i * 2.4 + patch) * Math.sqrt((i + .5) / many) * m.rx, z: m.z + Math.sin(i * 2.4 + patch) * Math.sqrt((i + .5) / many) * m.rz }));
  });
  for (const [i, { x: cx, z: cz }] of tufts.entries()) {
    const y = bottom(cx, cz) - .01;
    for (let k = 0; k < 4; k++) {
      const n = i * 4 + k, turn = seed(n * 2.3) * 6.28, long = .2 + .16 * seed(n * 3.7), wide = .02, sx = Math.cos(turn) * wide, sz = Math.sin(turn) * wide;
      const lean = -.5 + seed(n * 5.1) * 1.4, tx = cx + Math.cos(turn + 1.6) * long * .5 * lean + .1, tz = cz + Math.sin(turn + 1.6) * long * .5 * lean;
      position.push(cx - sx, y, cz - sz, cx + sx, y, cz + sz, tx, y + long, tz);
      blade.set(LOOK.grass[n % 3]);
      for (const dark of [.72, .72, 1.06]) shade.push(blade.r * dark, blade.g * dark, blade.b * dark);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const material = seaMaterial(water);
  material.side = T.DoubleSide;
  material.customProgramCacheKey = () => "seagrass";
  const sway = material.onBeforeCompile;
  material.onBeforeCompile = s => {
    sway(s);
    s.uniforms.tide = tide;
    s.vertexShader = "uniform float tide;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      transformed.x += float(gl_VertexID % 3 == 2) * .05 * sin(tide * 1.4 + position.x * 3. + position.z * 2.);`);
  };
  const grass = new T.Mesh(g, material);
  grass.name = "seagrass";
  scene.add(grass);
}

// The flat rock outside the gap, with the ten holes the grown-ups cut for the young clams, and the net over it.
function clamRock(scene, water) {
  const top = new T.CylinderGeometry(ROCK.r * .86, ROCK.r, .62, 10, 1).toNonIndexed(), p = top.attributes.position, shade = [];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), far = Math.hypot(p.getX(i), p.getZ(i)), k = far > .1 ? .9 + .2 * seed(Math.round((a + 9) * 10 / 6.2832) * 3.7) : 1;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
    const s = p.getY(i) > 0 ? 1 : .74;
    shade.push(s, s, s);
  }
  top.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  top.computeVertexNormals();
  const material = seaMaterial(water);
  material.color.set(LOOK.stones[0]);
  const rock = new T.Mesh(top, material);
  rock.position.set(ROCK.x, ROCK.top - .31, ROCK.z);
  rock.name = "clam-rock";
  scene.add(rock);
  const spots = Array.from({ length: 10 }, (_, i) => {
    const inner = i > 6, a = inner ? (i - 7) * 2.094 + .5 : i * .8976;
    return { x: ROCK.x + Math.cos(a) * ROCK.r * (inner ? .24 : .58), z: ROCK.z + Math.sin(a) * ROCK.r * (inner ? .24 : .58) };
  });
  const holes = instances(scene, "clam-holes", new T.CircleGeometry(.075, 9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial(), spots, (h, o) => { o.position.set(h.x, ROCK.top + .012, h.z); return [LOOK.hole]; });
  const lines = [], half = ROCK.r * .74;
  for (let i = -4; i <= 4; i++) {
    const at = i / 4 * half, reach = Math.sqrt(Math.max(0, (half * 1.12) ** 2 - at * at));
    lines.push(-reach, 0, at, reach, 0, at, at, 0, -reach, at, 0, reach);
  }
  const net = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(lines, 3)),
    new T.LineBasicMaterial({ color: LOOK.net, transparent: true, opacity: .85 }));
  net.position.set(ROCK.x, ROCK.top + .1, ROCK.z);
  net.visible = false;
  net.name = "clam-net";
  scene.add(net);
  // With the clams in, each hole shows the bright lips of a small shell under the net.
  const lips = tones.okinawaLife.clam.lips.map(lip => lip.main), tint = new T.Color();
  // Which holes are empty first: those that lie where EMPTY of yaeyama2-net.mjs lies on the rock as it is seen close.
  const EMPTIED = [8, 0, 5, 3, 6, 1, 9, 2, 4, 7];
  return {
    set planted(value) { this.show(value ? 10 : 0, value); },
    // `alive`: how many of the holes hold a clam.
    show(alive, covered) {
      net.visible = covered;
      spots.forEach((_, i) => holes.setColorAt(i, EMPTIED.indexOf(i) >= spots.length - alive ? tint.set(lips[i % lips.length]) : tint.set(LOOK.hole)));
      holes.instanceColor.needsUpdate = true;
    },
  };
}

export function createView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = colour(LOOK.depths.at(-1)[1]);
  scene.fog = new T.Fog(LOOK.mist, 30, 120);
  const daylight = new T.HemisphereLight(LOOK.sky, LOOK.bounce, 1.7);
  scene.add(daylight);
  const sun = new T.DirectionalLight(LOOK.sun, 1.95);
  sun.position.set(...SUN);
  scene.add(sun);
  // Every colour the light changes, by day and in the evening.
  const change = role => ({ now: colour(LOOK[role]), day: colour(LOOK[role]), evening: colour(EVENING[role]) });
  const roles = ["sand", "wet", "sea", "water", "foam", "mist", "sky", "bounce", "sun"], light = Object.fromEntries(roles.map(role => [role, change(role)]));
  const depths = LOOK.depths.map(([depth, hex], i) => ({ depth, day: colour(hex), evening: colour(EVENING.depths[i][1]) }));
  const tide = { value: 0 }, mixed = new T.Color(), first = SEASONS.first;
  const water = { level: { value: 0 }, beat: tide, net: { value: first.net }, veil: { value: first.veil }, tips: { value: first.tips }, sea: { value: light.sea.now }, sand: { value: light.sand.now }, wet: { value: light.wet.now },
    stops: { value: depths.map(d => new T.Vector4(d.day.r, d.day.g, d.day.b, d.depth)) } };
  seaFloor(scene, tide, water);
  const face = waterFace(scene, tide, water);
  const layStones = weir(scene, water), setCorals = corals(scene, water);
  seagrass(scene, water, tide);
  const breakers = surf(scene, tide), rock = clamRock(scene, water);
  const night = moonlight(scene, tide);
  let dusk = 0, laid = 0, season = "first", pale = 0, making = 0;
  function setDusk(value) {
    if (value === dusk) return;
    dusk = value;
    relight();
  }
  function setSeason(name) {
    if (name === season) return;
    season = name;
    night.season(name);
    const now = SEASONS[name];
    for (const role of roles) light[role].day.set(now.set[role]);
    depths.forEach((d, i) => d.day.set(now.set.depths[i][1]));
    water.net.value = now.net;
    water.veil.value = now.veil;
    water.tips.value = now.tips;
    daylight.intensity = now.sky;
    sun.intensity = now.sun;
    relight();
  }
  function relight() {
    for (const c of Object.values(light)) c.now.copy(c.day).lerp(c.evening, dusk);
    depths.forEach((d, i) => { mixed.copy(d.day).lerp(d.evening, dusk); water.stops.value[i].set(mixed.r, mixed.g, mixed.b, d.depth); });
    scene.background.copy(mixed);
    scene.fog.color.copy(light.mist.now);
    daylight.color.copy(light.sky.now);
    daylight.groundColor.copy(light.bounce.now);
    sun.color.copy(light.sun.now);
    face.material.color.copy(light.water.now);
    for (const m of [face.foam, ...breakers.map(b => b.material)]) m.color.copy(light.foam.now);
  }
  function setLevel(value) {
    if (value === water.level.value) return;
    water.level.value = value;
    for (const o of [face.face, ...breakers]) { o.position.y = value; o.updateMatrix(); }
    if (Math.abs(value - laid) > .004) face.lay(laid = value);
  }
  // Nothing in the sea moves by itself: its matrices are set once.
  scene.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  scene.matrixAutoUpdate = true;

  const camera = new T.OrthographicCamera(-5, 5, 9, -9, -14, 90);
  const centre = new T.Vector3(), aim = new T.Vector3(), point = new T.Vector3();
  const offset = new T.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  let width = 1, height = 1;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    const aspect = width / height, tall = clamp(VIEW.width / aspect, 9.9, 21.6);
    camera.left = -tall * aspect / 2;
    camera.right = -camera.left;
    camera.top = tall / 2;
    camera.bottom = -tall / 2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    T, scene, camera, renderer, tide, rock,
    // Someone who stands in the high water of a later chapter: what is under it takes some of its colour. At low water nothing is changed.
    wade(material) {
      material.onBeforeCompile = s => {
        Object.assign(s.uniforms, { level: water.level, net: water.net, seaColour: water.sea });
        s.vertexShader = "uniform float level; varying float sunk;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nsunk = level - (modelMatrix * vec4(transformed, 1.)).y;");
        s.fragmentShader = "uniform float net; uniform vec3 seaColour; varying float sunk;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, seaColour, step(.01, net) * step(0., sunk) * (.3 + .16 * clamp(sunk, 0., 1.6)));");
      };
    },
    // The height of the water in metres over the low tide, the light from day (0) to evening (1), and how far the corals have paled.
    get level() { return water.level.value; }, set level(value) { setLevel(value); },
    // At night: the lamp in the captain's hand, { x, z, y, reach, warm } (0 is out), and who stands in its light: 0 the captain, 1 Nagi, { x, z, r, h }.
    get lamp() { return night.lamp; }, set lamp(value) { night.lamp = value; }, stands(i, at) { night.stands(i, at); },
    moonWalkers: night.walkers, set dayShare(value) { night.dayShare = value; },
    get dusk() { return dusk; }, set dusk(value) { setDusk(value); },
    // The light of the time (a name of SEASONS), and how each coral does (see STATE in yaeyama2-sea.mjs). `stones`: stones of the wall that lie elsewhere now.
    get season() { return season; }, set season(name) { setSeason(name); }, set corals(states) { setCorals(states); }, set stones(list) { layStones(list); },
    get pale() { return pale; }, set pale(value) { if (value === pale) return; pale = value; setCorals(null, value); },
    get size() { return { width, height }; },
    // The view goes along with the captain over the ground and does nothing else: it does not
    // turn, tilt, rise or sink, whether he walks or swims.
    // `ahead`: a little less while a talk covers the lower part of the picture.
    follow(p, dt, snap = false, ahead = VIEW.ahead) {
      aim.set(p.x, 0, p.z - ahead);
      if (snap) centre.copy(aim); else centre.lerp(aim, 1 - Math.exp(-VIEW.ease * dt));
      camera.position.copy(centre).add(offset);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
    },
    get centre() { return centre; },
    project(p) {
      point.set(p.x, p.y ?? 0, p.z).project(camera);
      return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height };
    },
    // Whether the light of now is a night's.
    get dark() { return night.active; },
    // A night makes every material anew, and so does the first day after a page was opened by night. That is done here, behind a curtain:
    // the programs beside the page, then one picture with all that will come into it later, and the page waits till that is done.
    async ready() {
      const wait = ms => new Promise(done => setTimeout(done, ms)), gl = renderer.getContext(), late = performance.now() + 9000, hidden = [], culled = [];
      const until = async done => { while (!done() && performance.now() < late) await wait(8); };
      making++;
      try {
        if (night.active) night.prepare();
        renderer.compile(scene, camera);
        await until(() => renderer.info.programs.every(program => program.isReady()));
        scene.traverse(o => {
          if (!o.visible) { o.visible = true; hidden.push(o); }
          if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); }
        });
        renderer.render(scene, camera);
        for (const o of hidden) o.visible = false;
        for (const o of culled) o.frustumCulled = true;
        const drawn = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        await until(() => gl.clientWaitSync(drawn, 0, 0) !== gl.TIMEOUT_EXPIRED);
        gl.deleteSync(drawn);
      } finally { making--; }
    },
    draw(time) {
      if (making) return; // the last picture stands behind the curtain
      tide.value = time;
      if (night.active) night.prepare();
      renderer.render(scene, camera);
    },
    // The programs a scene of its own needs, made beside the page, so that its picture does not hold the page up.
    async warm(from, eye) {
      if (!renderer.compileAsync) return;
      await Promise.race([renderer.compileAsync(from, eye).catch(() => {}), new Promise(done => setTimeout(done, 4000))]);
    },
    // One still picture in the shape of `canvas`, drawn by `eye`, of this sea or of a scene of its own. The page's own picture
    // is drawn again at once, so nobody sees it change.
    still(canvas, eye, from = scene) {
      const wide = renderer.domElement.width, tall = renderer.domElement.height, k = Math.min(wide / canvas.width, tall / canvas.height, 2);
      const w = Math.floor(canvas.width * k), h = Math.floor(canvas.height * k), ratio = renderer.getPixelRatio();
      renderer.setViewport(0, 0, w / ratio, h / ratio);
      renderer.setScissor(0, 0, w / ratio, h / ratio);
      renderer.setScissorTest(true);
      if (from === scene || !night.active) renderer.render(from, eye); else night.byDay(() => renderer.render(from, eye));
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      canvas.getContext("2d").drawImage(renderer.domElement, 0, tall - h, w, h, 0, 0, canvas.width, canvas.height);
      renderer.render(scene, camera);
    },
  };
}
