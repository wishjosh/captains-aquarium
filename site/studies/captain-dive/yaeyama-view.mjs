// What the lagoon behind the weir looks like: the sand seen through clear water, the piled
// wall, the corals and the reef's far edge. Every kind of thing is one mesh drawn in one call.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { bottom, CORALS, STONES, THICKETS, WEIR, WALLS, FIELD, seed, ease, weirAt } from "./yaeyama-sea.mjs?v=kid46";

export { T };
// The colours of this sea. Jeju is soda blue over dark rock; this is pale jade over white sand,
// in warm morning light. Corals keep to the browns, greens, blues and purples of living coral.
export const LOOK = Object.freeze({
  sand: "#fffaf0", wet: "#f7efdc",
  // The floor seen through the water, by depth: white sand, then clear jade blue, then blue.
  depths: [[0, "#f8f2e2"], [.2, "#e9f8f2"], [.55, "#bdf0ee"], [1.2, "#82e0ea"], [2.4, "#45c6e4"], [4.5, "#1f8ad2"], [8, "#12509e"]],
  reefRock: "#b9ab8b", crest: "#9a7a52", crestDark: "#7d6a4c",
  water: "#aeeef6", sea: "#58cde4", mist: "#d8f5f8", foam: "#ffffff",
  sky: "#fffaf0", bounce: "#c8ecea", sun: "#fff0d4",
  corals: ["#ad7a48", "#b0b54c", "#5b97d2", "#9c70c4"], tip: "#fbf1d8",
  stones: ["#e2dbc8", "#cdc5b0", "#f0ebdb", "#bcb4a1"],
  shade: "#0f5f7c",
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
// and a coral's growing tips are pale.
function seaMaterial({ tips = false } = {}) {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = s => {
    s.uniforms.seaColour = { value: colour(LOOK.sea) };
    s.uniforms.tipColour = { value: colour(LOOK.tip) };
    s.vertexShader = (tips ? "attribute float tip;\n" : "") + "uniform vec3 seaColour, tipColour;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      #ifdef USE_INSTANCING
        vec4 seaAt = modelMatrix * instanceMatrix * vec4(transformed, 1.);
      #else
        vec4 seaAt = modelMatrix * vec4(transformed, 1.);
      #endif
      ${tips ? "vColor.rgb = mix(vColor.rgb, tipColour, tip);" : ""}
      vColor.rgb = mix(vColor.rgb * mix(1., .93, step(seaAt.y, 0.)), seaColour, clamp(-seaAt.y / 2.8, 0., 1.) * .3);`);
  };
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
function seaFloor(scene, tide) {
  const line = (from, to, fineFrom, fineTo, fine, coarse) => {
    const list = [];
    for (let v = from; v < to - 1e-6; v += v >= fineFrom - 1e-6 && v < fineTo - 1e-6 ? fine : coarse) list.push(v);
    list.push(to);
    return list;
  };
  const xs = line(-36, 36, -16, 16, .5, 2.5), zs = line(-46, 28.5, -24, 18, .5, 2.75);
  const position = [], colours = [], index = [], c = new T.Color(), rock = new T.Color();
  const stops = LOOK.depths.map(([d, hex]) => [d, colour(hex)]);
  const sand = colour(LOOK.sand), wet = colour(LOOK.wet), reefRock = colour(LOOK.reefRock), crest = colour(LOOK.crest), crestDark = colour(LOOK.crestDark);
  const through = (base, depth) => {
    let i = 1;
    while (i < stops.length - 1 && stops[i][0] < depth) i++;
    return base.copy(stops[i - 1][1]).lerp(stops[i][1], clamp((depth - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]), 0, 1));
  };
  for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
    const y = bottom(x, z), n = i * 131 + j * 977, grain = seed(n);
    position.push(x, y, z);
    if (y > 0) c.copy(wet).lerp(sand, ease(.01, .24, y));
    else {
      through(c, -y);
      // Reef rock and rubble under a thicket: the dark ground that says "coral here".
      let stand = 0;
      for (const t of THICKETS) stand = Math.max(stand, ease(t.r * 1.12, t.r * .6, Math.hypot(x - t.x, z - t.z)));
      const { off } = weirAt(x, z);
      if (z < WEIR.z + 1) stand = Math.max(stand, .5 * ease(1.7, .5, Math.abs(off)) * (grain > .45 ? 1 : .35));
      rock.copy(reefRock).lerp(c, clamp(-y / 3.4, 0, .6));
      c.lerp(rock, stand * (.5 + .22 * grain));
    }
    // The reef's edge, bared by the low tide: brown coral rock in broad patches, darker where it is wet.
    const bare = ease(-14.8, -16.2, z) * ease(1.1, .25, Math.max(0, -y)) * ease(FIELD.surf - 1.6, FIELD.surf + .3, z);
    if (bare > 0) {
      const patch = .5 + .5 * Math.sin(x * .9 + 1.7 * Math.sin(z * 1.1)) * Math.sin(z * 1.3 + 1.2 * Math.sin(x * .7));
      rock.copy(crest).lerp(crestDark, patch).multiplyScalar(.9 + .2 * grain);
      c.lerp(rock, bare * (.82 + .18 * patch));
    }
    c.multiplyScalar(.955 + .06 * grain);
    colours.push(c.r, c.g, c.b);
    if (i && j) {
      const a = (j - 1) * xs.length + i - 1, b = a + 1, d = j * xs.length + i - 1, e = d + 1;
      index.push(a, d, b, b, d, e);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "varying vec3 bed;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nbed = position;");
    // Sunlight netted on the floor, brighter as the water deepens; fine ripples in the sand of the shallows.
    s.fragmentShader = "uniform float tide; varying vec3 bed;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float net = sin(bed.x * 2.3 + sin(bed.z * 1.9 + tide * .5)) + sin(bed.z * 2.05 + sin(bed.x * 2.4 - tide * .33));
      float wetness = smoothstep(.02, -.1, bed.y), deep = smoothstep(0., 1.5, -bed.y);
      float ripple = sin(bed.z * 9. + 1.2 * sin(bed.x * 1.6) + .5 * sin(bed.x * 4.));
      diffuseColor.rgb *= (1. + wetness * (.05 + .17 * deep) * (smoothstep(1.3, 1.86, net) - .18)) * (1. + .04 * ripple * (1. - deep));`);
  };
  const floor = new T.Mesh(g, material);
  floor.name = "floor";
  scene.add(floor);
  return floor;
}

// The water's own face: a thin pale film with glints, and white where it meets the beach.
function waterFace(scene, tide) {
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
  const water = new T.Mesh(new T.PlaneGeometry(74, 80), material);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0, -9);
  water.renderOrder = 2;
  water.name = "water";
  scene.add(water);
  // The wash on the beach, lapping in and out a hand's width.
  const strip = [], ids = [];
  for (let x = -36, n = 0; x <= 36; x += .75, n++) {
    let low = 11, high = 21;
    for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (bottom(x, mid) < 0) low = mid; else high = mid; }
    strip.push(x, .025, low - .16 - .07 * seed(n), x, .03, low + .05);
    if (n) ids.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(strip, 3));
  g.setIndex(ids);
  const foam = new T.MeshBasicMaterial({ color: LOOK.foam, transparent: true, opacity: .8, depthWrite: false });
  foam.onBeforeCompile = s => {
    s.uniforms.tide = tide;
    s.vertexShader = "uniform float tide;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += .1 * sin(tide * .9 + position.x * .5);");
  };
  const wash = new T.Mesh(g, foam);
  wash.renderOrder = 3;
  wash.name = "wash";
  scene.add(wash);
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

function corals(scene) {
  const material = seaMaterial({ tips: true });
  const shapes = [branchingCoral(), tableCoral(), moundCoral()], names = ["coral-branching", "coral-table", "coral-mound"];
  const rise = [.66, .6, .62]; // how tall a kind stands for its width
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
}

function weir(scene) {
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
  instances(scene, "weir-stones", wallStone(), seaMaterial(), [...STONES, ...loose], (s, o, i) => {
    o.position.set(s.x, s.y, s.z);
    o.rotation.set(s.tip, s.turn, s.tip * .7);
    o.scale.set(s.s * s.wide, s.s * s.flat, s.s);
    return [LOOK.stones[s.shade], .95 + .1 * seed(i * 5.3)];
  });
  // The wall's shadow: a band along its sunless side.
  const position = [], index = [];
  let n = 0;
  for (const [from, to] of WALLS) {
    const start = n;
    for (let a = from; a <= to + 1e-6; a += .05, n++) {
      for (const r of [WEIR.r - .78, WEIR.r + .78]) {
        const x = WEIR.x + Math.sin(a) * r + CAST[0] * .34, z = WEIR.z - Math.cos(a) * r + CAST[1] * .34;
        position.push(x, Math.max(bottom(x, z), -.4) + .03, z);
      }
      if (n > start) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  const band = new T.Mesh(g, new T.MeshBasicMaterial({ color: LOOK.shade, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }));
  band.renderOrder = 1;
  band.name = "weir-shadow";
  scene.add(band);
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
}

export function createView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = colour(LOOK.depths.at(-1)[1]);
  scene.fog = new T.Fog(LOOK.mist, 30, 120);
  scene.add(new T.HemisphereLight(LOOK.sky, LOOK.bounce, 1.7));
  const sun = new T.DirectionalLight(LOOK.sun, 1.95);
  sun.position.set(...SUN);
  scene.add(sun);
  const tide = { value: 0 };
  seaFloor(scene, tide);
  waterFace(scene, tide);
  weir(scene);
  corals(scene);
  surf(scene, tide);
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
    T, scene, camera, renderer, tide,
    get size() { return { width, height }; },
    // The view goes along with the captain over the ground and does nothing else: it does not
    // turn, tilt, rise or sink, whether he walks or swims.
    follow(p, dt, snap = false) {
      aim.set(p.x, 0, p.z - VIEW.ahead);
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
    draw(time) {
      tide.value = time;
      renderer.render(scene, camera);
    },
  };
}
