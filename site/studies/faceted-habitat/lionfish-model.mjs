import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { clone } from './runtime/vendor/SkeletonUtils.js?v=kid56';
import { colourSnapper } from './snapper-appearance.mjs?v=kid56';

// Luna lionfish (Pterois lunulata) on the Quaternius Lionfish (Poly Pizza, CC0).
// The source body, rig and swim are kept. The eyes take the breams' eye material, and the
// pectoral fans and dorsal spines are ours. Fish space: nose +Z, up +Y, one unit of length.
// Source rest space: X sideways, +Y toward the tail, +Z toward the back.
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const CYCLE = 3.2;
// The real fish has thirteen; eleven keep a gap between the blades at the size the game shows.
const SPINES = 11;
const RAYS = 7;
// 65 cm at 48.4 cm per unit.
export const LIONFISH_LENGTH = 65 / 48.4;
export const LIONFISH_SOURCE = 'Quaternius Lionfish / Poly Pizza CC0';

const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
const tones = colors => colors.map(color => new T.Color(color));

// Round one's red-brown and cream, one step closer together so the fish sits beside the breams.
const [DARK, DARK_LOW, LIGHT, LIGHT_LOW, RIM] = tones(['#a44a37', '#c0725a', '#efdfc6', '#f3e6d2', '#d8bea0']);
const FIN_TONES = { finInner: '#e2906f', finOuter: '#fbe6cb', finRay: '#bb634b' };
const [FAN_DARK, FAN_LIGHT, FAN_TIP, FAN_RAY] = tones(['#b05a44', '#f0dcc0', '#e6c4a2', '#8e3b2b']);
const [LIP] = tones(['#b98a72']);
const [SPINE_DARK, SPINE_HI, SPINE_WEB, SPINE_ROOT] = tones(['#a44a37', '#b85f48', '#efd2b2', '#dc9a7c']);

const EYE_SCALE = 1.15;
// Rest units the ball moves out of the head, and how much higher than the breams' gaze it faces.
const EYE_OUT = .0004;
// Lifted a little, so the pupil still shows from the game's look-down view.
const EYE_LIFT = .28;
// The cream rim around each eye is drawn in toward the ball and centred on it: a thin, even ring
// like the breams', where the source left a wide collar that sat to one side.
const EYE_RIM = .9;
const FAN_Q = [0, .30, .56, .80, 1];
// Between two rays the rim dips only this far: a scalloped edge, not saw teeth.
const FAN_NOTCH = .965;
const SPINE_LEVELS = [0, .55, .84, 1];
// How far the web trails behind the blade at each level: up to the second level it reaches the next
// spine, so the row reads as one fin with free tips.
const SPINE_FLAG = [.027, .034, .020, 0];
// Wide enough that the row of blades reads from above, where the game looks from.
const SPINE_THICK = [.030, .026, .018, 0];
const SPINE_FACES = [];
for (let level = 0; level < 3; level++) {
  for (let e = 0; e < 4; e++) {
    const a = level * 4 + e, b = level * 4 + (e + 1) % 4, c = (level + 1) * 4 + (e + 1) % 4, d = (level + 1) * 4 + e;
    SPINE_FACES.push(a, b, c);
    if (level < 2) SPINE_FACES.push(a, c, d);
  }
}
const spineStation = i => mix(.310, .045, i / (SPINES - 1));
function spineLength(i) {
  const v = i / (SPINES - 1);
  return v < .35 ? mix(.13, .26, Math.sin(Math.PI / 2 * v / .35)) : mix(.26, .12, ((v - .35) / .65) ** 1.4);
}
const rayLength = k => {
  const u = k / (RAYS - 1);
  return u < .3 ? mix(.36, .42, smooth(u, 0, .3)) : mix(.42, .24, ((u - .3) / .7) ** 1.3);
};
// Each ray is a narrow strip with a left and a right edge; the membrane runs between neighbouring strips.
// The bands sit a little further out on every other ray, so they zigzag instead of making rings.
const FAN_STAGGER = .05;
const FAN_RAY_HALF = [.0035, .0062, .0078, .0080, .0042];
const FAN_LEVELS = FAN_Q.length;
const FAN_POINTS = RAYS * FAN_LEVELS * 2 + RAYS - 1;
const FAN_FACES = [];
const FAN_COLORS = [];
{
  const left = (k, q) => (k * FAN_LEVELS + q) * 2, right = (k, q) => left(k, q) + 1;
  for (let k = 0; k < RAYS; k++) {
    for (let q = 0; q < FAN_LEVELS - 1; q++) {
      FAN_FACES.push(left(k, q), right(k, q), right(k, q + 1), left(k, q), right(k, q + 1), left(k, q + 1));
      FAN_COLORS.push(FAN_RAY, FAN_RAY);
    }
  }
  for (let k = 0; k < RAYS - 1; k++) {
    const tint = k % 2 ? 1 : .94;
    for (let r = 0; r < 3; r++) {
      FAN_FACES.push(right(k, r), left(k + 1, r), left(k + 1, r + 1), right(k, r), left(k + 1, r + 1), right(k, r + 1));
      const color = (r === 1 ? FAN_LIGHT : FAN_DARK).clone().multiplyScalar(tint);
      FAN_COLORS.push(color, color);
    }
    const notch = RAYS * FAN_LEVELS * 2 + k;
    FAN_FACES.push(right(k, 3), left(k + 1, 3), notch, right(k, 3), notch, right(k, 4), notch, left(k + 1, 3), left(k + 1, 4));
    const rim = FAN_TIP.clone().multiplyScalar(tint);
    FAN_COLORS.push(rim, rim, rim);
  }
}

// Connected parts of a geometry, by shared corner positions: lists of triangle numbers.
function parts(g) {
  const p = g.attributes.position, index = g.index.array, parent = new Map();
  const key = i => p.getX(i).toFixed(6) + ',' + p.getY(i).toFixed(6) + ',' + p.getZ(i).toFixed(6);
  const find = k => {
    while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); }
    return k;
  };
  const keys = Array.from({ length: p.count }, (_, i) => key(i));
  for (const k of keys) parent.set(k, k);
  for (let i = 0; i < index.length; i += 3) {
    const a = find(keys[index[i]]);
    parent.set(find(keys[index[i + 1]]), a);
    parent.set(find(keys[index[i + 2]]), a);
  }
  const groups = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const k = find(keys[index[i]]);
    if (!groups.has(k)) groups.set(k, { triangles: [], box: new T.Box3(), inner: Infinity });
    const group = groups.get(k);
    group.triangles.push(i / 3);
    for (let c = 0; c < 3; c++) {
      const v = new T.Vector3().fromBufferAttribute(p, index[i + c]);
      group.box.expandByPoint(v);
      group.inner = Math.min(group.inner, Math.abs(v.x));
    }
  }
  return [...groups.values()];
}

// Which source triangles go: the stick spines and their tips, the rods over the eyes, the small pectoral
// fins and the stumps they stood on. Closes the brow where the rods stood.
function trimSource(name, g) {
  const p = g.attributes.position, index = g.index.array, gone = new Set();
  for (const part of parts(g)) {
    const { box, inner } = part;
    const stick = inner > .0004 && box.max.z > .017 && Math.max(box.max.x, -box.min.x) < .0045;
    const rodTip = box.max.y < -.022;
    const smallFan = name === 'Lionfish_Fins' && inner > .010;
    // The square red stump each small fin stood on.
    const stump = name === 'Lionfish_Main' && inner > .006 && box.min.y > -.0075;
    if (stick || rodTip || smallFan || stump) part.triangles.forEach(t => gone.add(t));
  }
  if (name === 'Lionfish_Main') {
    // Each rod over an eye is drawn out of the brow in three pieces. The two outer pieces go; the ring
    // they leave is closed to a point, half way down, so a low bump stays where the rod stood.
    const v = new T.Vector3(), at = i => p.getX(i).toFixed(6) + ',' + p.getY(i).toFixed(6) + ',' + p.getZ(i).toFixed(6);
    for (const side of [-1, 1]) {
      const outer = new Set();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        if (v.x * side > .0045 && v.z > .0080 && v.y < -.0150) outer.add(at(i));
      }
      if (!outer.size) throw new Error('Lionfish brow rod not found');
      const ring = new Set();
      for (let t = 0; t < index.length / 3; t++) {
        const corners = [0, 1, 2].map(c => at(index[3 * t + c]));
        if (!corners.some(corner => outer.has(corner))) continue;
        gone.add(t);
        corners.forEach(corner => { if (!outer.has(corner)) ring.add(corner); });
      }
      const top = new T.Vector3(), foot = new T.Vector3(), seen = new Set(), below = new Set();
      for (let t = 0; t < index.length / 3; t++) {
        if (gone.has(t)) continue;
        const ids = [0, 1, 2].map(c => index[3 * t + c]);
        if (!ids.some(i => ring.has(at(i)))) continue;
        for (const i of ids) {
          const key = at(i);
          if (seen.has(key)) continue;
          seen.add(key);
          v.fromBufferAttribute(p, i);
          if (ring.has(key)) top.addScaledVector(v, 1 / ring.size); else { below.add(key); foot.add(v); }
        }
      }
      top.lerp(foot.divideScalar(below.size), .5);
      for (let i = 0; i < p.count; i++) if (ring.has(at(i))) p.setXYZ(i, top.x, top.y, top.z);
    }
  }
  return gone;
}

function eyeRimParts(g) {
  return parts(g).filter(({ box, inner }) => inner > .003 && box.max.y < -.006 && box.min.y > -.016
    && box.max.z < .009 && part_size(box) > .007);
}
const part_size = box => box.max.y - box.min.y;
// Mouth line in fish space: sideways stations, height, how much the corners rise, half thickness.
const MOUTH = { across: [-.08, -.053, -.027, 0, .027, .053, .08], height: -.075, lift: .016, half: .0065 };

// Middle of the ball a half ball belongs to, and the way the half faces.
function fitBall(points) {
  const m = new Array(16).fill(0), b = [0, 0, 0, 0], mean = new T.Vector3();
  for (const point of points) {
    const row = [2 * point.x, 2 * point.y, 2 * point.z, 1], d = point.lengthSq();
    for (let i = 0; i < 4; i++) {
      b[i] += row[i] * d;
      for (let k = 0; k < 4; k++) m[i + 4 * k] += row[i] * row[k];
    }
    mean.addScaledVector(point, 1 / points.length);
  }
  const solved = new T.Vector4(...b).applyMatrix4(new T.Matrix4().fromArray(m).invert());
  const centre = new T.Vector3(solved.x, solved.y, solved.z);
  return { centre, axis: mean.sub(centre).normalize() };
}
// The underside rises by up to nine percent of the body height between the head and the tail stalk.
const bellyAt = (y, z) => z < 0 ? z * (1 - .19 * smooth(y, -.0185, -.0100) * (1 - smooth(y, .0060, .0190))) : z;

// Where a ray first meets the kept body, in rest space. axis 0 comes from the side, 2 from above.
function makeProbe(bodies) {
  const triangles = [];
  for (const mesh of bodies) {
    const p = mesh.geometry.attributes.position, index = mesh.geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      triangles.push({ mesh, ids: [index[i], index[i + 1], index[i + 2]],
        v: [0, 1, 2].map(c => new T.Vector3().fromBufferAttribute(p, index[i + c])) });
    }
  }
  const ray = new T.Ray(), hit = new T.Vector3();
  return (origin, direction) => {
    ray.origin.copy(origin);
    ray.direction.copy(direction).normalize();
    let best = null;
    for (const tri of triangles) {
      if (!ray.intersectTriangle(tri.v[0], tri.v[1], tri.v[2], false, hit)) continue;
      const d = hit.distanceTo(origin);
      if (!best || d < best.d) best = { d, point: hit.clone(), tri };
    }
    if (!best) return null;
    // The four strongest joints at the hit, blended from the three corners.
    const { mesh, ids, v } = best.tri, g = mesh.geometry;
    const bary = T.Triangle.getBarycoord(best.point, v[0], v[1], v[2], new T.Vector3()).toArray();
    const sum = new Map();
    ids.forEach((id, n) => {
      for (let j = 0; j < 4; j++) {
        const joint = g.attributes.skinIndex.getComponent(id, j);
        sum.set(joint, (sum.get(joint) || 0) + g.attributes.skinWeight.getComponent(id, j) * bary[n]);
      }
    });
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((n, a) => n + a[1], 0);
    while (top.length < 4) top.push([0, 0]);
    return { point: best.point, mesh, joints: top.map(a => a[0]), weights: top.map(a => a[1] / total) };
  };
}

// A thin fin seen from its unlit side takes the grey-green of the light from below. Part of its own
// colour is shown unlit, so it stays clear in shade.
const CLEAR_IN_SHADE = '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.42;diffuseColor.rgb*=.62;';

// Tail, soft dorsal and anal fin: two tones from root to edge with faint ray lines, as on the breams.
function softFinMaterial() {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: .76, metalness: 0, side: T.DoubleSide });
  m.name = 'Lionfish tail and soft fins';
  m.customProgramCacheKey = () => 'lionfish-soft-fin-1';
  m.onBeforeCompile = shader => {
    for (const [name, hex] of Object.entries(FIN_TONES)) shader.uniforms[name] = { value: new T.Color(hex) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float finPart;varying float finPartV;varying vec3 finRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfinRest=position;finPartV=finPart;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float finPartV;varying vec3 finRest;uniform vec3 finInner,finOuter,finRay;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float reach,ray;
        if(finPartV<.5){vec2 d=vec2(max(finRest.y-.0200,.0001),finRest.z);reach=clamp((length(d)-.003)/.0140,0.0,1.0);ray=atan(d.y,d.x)*3.3;}
        else if(finPartV<1.5){reach=clamp((finRest.z-.0050)/.0095,0.0,1.0);ray=(finRest.y-.30*(finRest.z-.0050))/.0021;}
        else{reach=clamp((-.0030-finRest.z)/.0080,0.0,1.0);ray=(finRest.y+.30*(finRest.z+.0030))/.0021;}
        float aa=max(fwidth(ray),.012);float rib=smoothstep(.55-aa,.80+aa,cos(ray*6.2831853));
        float edge=max(fwidth(reach),.004);
        vec3 col=mix(finInner,finOuter,smoothstep(.46-edge,.46+edge,reach));
        col=mix(col,finRay,.34*rib*smoothstep(.06,.30,reach));
        diffuseColor.rgb=col;`)
      .replace('#include <emissivemap_fragment>', CLEAR_IN_SHADE);
  };
  return m;
}

function bodyMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .68, metalness: 0 });
  m.name = 'Lionfish body';
  return m;
}

export function createLionfish(asset, { length = LIONFISH_LENGTH } = {}) {
  if (!asset?.scene) throw new TypeError('createLionfish needs the loaded Lionfish-source.glb');
  if (!Number.isFinite(length) || length <= 0) throw new RangeError('length must be positive and finite');
  const source = clone(asset.scene);
  const geometries = new Set(), materials = new Set();
  const found = {};
  source.traverse(o => { if (o.isSkinnedMesh) found[o.material.name] = o; });
  for (const name of ['Lionfish_Fins', 'Lionfish_Main', 'Lionfish_Light', 'Eyes']) {
    if (!found[name]) throw new Error('Lionfish source part missing: ' + name);
  }
  const body = bodyMaterial();
  const finMaterial = softFinMaterial();
  materials.add(body).add(finMaterial);

  let removed = 0;
  const eyeMesh = found.Eyes;
  for (const [name, mesh] of Object.entries(found)) {
    const g = mesh.geometry = mesh.geometry.clone();
    geometries.add(g);
    mesh.userData.sourceMaterial = name;
    mesh.frustumCulled = false;
    {
      // Take a little off the belly, so the side view is not a ball; fins and eyes move with the body.
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, bellyAt(p.getY(i), p.getZ(i)));
    }
    if (name === 'Eyes') continue;
    const gone = trimSource(name, g), index = g.index.array, kept = [];
    for (let t = 0; t < index.length / 3; t++) if (!gone.has(t)) kept.push(index[3 * t], index[3 * t + 1], index[3 * t + 2]);
    removed += gone.size;
    g.setIndex(kept);
    const p = g.attributes.position, color = new Float32Array(p.count * 3), c = new T.Color();
    if (name === 'Lionfish_Fins') {
      // 0 tail, 1 soft dorsal, 2 anal: the shader draws each fin's rays its own way.
      const finPart = new Float32Array(p.count);
      for (const part of parts(g)) {
        const kind = part.box.max.y > .030 ? 0 : part.box.min.z > 0 ? 1 : 2;
        for (const t of part.triangles) for (let k = 0; k < 3; k++) finPart[g.index.array[3 * t + k]] = kind;
      }
      g.setAttribute('finPart', new T.Float32BufferAttribute(finPart, 1));
      mesh.material = finMaterial;
      continue;
    }
    // Bands keep the source geometry; colour runs from the back to a paler belly.
    const dark = name === 'Lionfish_Main';
    for (let i = 0; i < p.count; i++) {
      const belly = 1 - smooth(p.getZ(i), -.011, -.003);
      c.copy(dark ? DARK : LIGHT).lerp(dark ? DARK_LOW : LIGHT_LOW, belly);
      color.set([c.r, c.g, c.b], i * 3);
    }
    if (dark) {
      for (const part of eyeRimParts(g)) {
        for (const t of part.triangles) {
          for (let k = 0; k < 3; k++) color.set([RIM.r, RIM.g, RIM.b], g.index.array[3 * t + k] * 3);
        }
      }
    }
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    mesh.material = body;
  }

  // Eyes: the source half balls, a little larger, with the breams' white, pupil and glint.
  // The breams' shader aims the pupil a little ahead of straight out. Each half ball and the low rim
  // around it are turned about the ball's middle until they face that way, so the pupil sits mid-white.
  {
    const p = eyeMesh.geometry.attributes.position, v = new T.Vector3(), turnEye = new T.Quaternion();
    const main = found.Lionfish_Main.geometry, rims = eyeRimParts(main);
    for (const side of [-1, 1]) {
      const ids = [];
      for (let i = 0; i < p.count; i++) if (p.getX(i) * side > 0) ids.push(i);
      const { centre, axis } = fitBall(ids.map(i => new T.Vector3().fromBufferAttribute(p, i)));
      turnEye.setFromUnitVectors(axis, new T.Vector3(side * 1.4, -1, .10 + EYE_LIFT).normalize());
      for (const i of ids) {
        v.fromBufferAttribute(p, i).sub(centre).multiplyScalar(EYE_SCALE).applyQuaternion(turnEye).add(centre);
        p.setXYZ(i, v.x + side * EYE_OUT, v.y, v.z);
      }
      const rim = rims.find(part => part.box.min.x * side > 0 || part.box.max.x * side < 0 ? part.box.max.x * side > 0 : false);
      if (!rim) throw new Error('Lionfish eye rim missing');
      const q = main.attributes.position, done = new Set();
      for (const t of rim.triangles) for (let k = 0; k < 3; k++) done.add(main.index.array[3 * t + k]);
      // Turn the rim with the ball, then pull it in around the ball's new axis.
      const facing = new T.Vector3(side * 1.4, -1, .10 + EYE_LIFT).normalize(), off = new T.Vector3(), radial = new T.Vector3();
      for (const i of done) {
        v.fromBufferAttribute(q, i).sub(centre).applyQuaternion(turnEye);
        off.add(radial.copy(v).addScaledVector(facing, -v.dot(facing)));
      }
      off.multiplyScalar(1 / done.size);
      for (const i of done) {
        v.fromBufferAttribute(q, i).sub(centre).applyQuaternion(turnEye);
        const along = v.dot(facing);
        radial.copy(v).addScaledVector(facing, -along).sub(off).multiplyScalar(EYE_RIM);
        v.copy(radial).addScaledVector(facing, along).add(centre);
        q.setXYZ(i, v.x, v.y, v.z);
      }
    }
    eyeMesh.geometry.computeVertexNormals();
    // colourSnapper knows the eye by the snapper's mesh name; lend it for the call.
    const name = eyeMesh.name;
    eyeMesh.name = 'RedSnapper_2';
    colourSnapper({ traverse: fn => fn(eyeMesh) }).forEach(m => materials.add(m));
    eyeMesh.name = name;
  }

  // Measure the kept fish in rest space.
  const rest = new T.Box3(), v = new T.Vector3();
  for (const mesh of Object.values(found)) {
    const p = mesh.geometry.attributes.position, index = mesh.geometry.index.array;
    for (const i of index) rest.expandByPoint(v.fromBufferAttribute(p, i));
  }
  const S = rest.max.y - rest.min.y, MID = (rest.max.y + rest.min.y) / 2;
  // Fish space to rest space and back.
  const toRest = (X, Y, Z, out, at) => { out[at] = X * S; out[at + 1] = MID - Z * S; out[at + 2] = Y * S; };
  const probe = makeProbe([found.Lionfish_Main, found.Lionfish_Light]);
  const down = new T.Vector3(0, 0, -1);
  const topAt = Z => {
    const hit = probe(new T.Vector3(.0002, MID - Z * S, .08), down);
    if (!hit) throw new Error('Lionfish spine root misses the back at ' + Z);
    return hit;
  };
  const sideAt = (Y, Z, side) => {
    const hit = probe(new T.Vector3(side * .08, MID - Z * S, Y * S), new T.Vector3(-side, 0, 0));
    if (!hit) throw new Error('Lionfish fan root misses the side');
    return hit;
  };

  const partMaterial = new T.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: .78, metalness: 0, side: T.DoubleSide,
  });
  partMaterial.name = 'Lionfish fans and spines';
  partMaterial.customProgramCacheKey = () => 'lionfish-fans-1';
  partMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', CLEAR_IN_SHADE);
  };
  materials.add(partMaterial);
  function skinned(name, count, colors, joints, weights) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    geometries.add(g);
    const template = found.Lionfish_Main;
    const mesh = new T.SkinnedMesh(g, partMaterial);
    mesh.name = name;
    mesh.position.copy(template.position);
    mesh.quaternion.copy(template.quaternion);
    mesh.scale.copy(template.scale);
    template.parent.add(mesh);
    mesh.bind(template.skeleton, template.bindMatrix.clone());
    mesh.frustumCulled = false;
    return mesh;
  }

  // Dorsal spines: flat blades, each with a web trailing from its root. The mouth line rides in the same mesh.
  const spineRoots = Array.from({ length: SPINES }, (_, i) => topAt(spineStation(i)));
  const spineBase = spineRoots.map(hit => hit.point.z / S - .010);
  const spineCorners = SPINES * SPINE_FACES.length;
  const spines = (() => {
    const perSpine = SPINE_FACES.length, colors = [], joints = [], weights = [];
    for (let i = 0; i < SPINES; i++) {
      for (let f = 0; f < perSpine / 3; f++) {
        const edge = f < 16 ? (f >> 1) % 4 : f - 16;
        const shaft = edge === 0 || edge === 3;
        const color = (shaft ? SPINE_DARK : SPINE_WEB).clone();
        if (shaft && edge === 3) color.lerp(SPINE_HI, .6);
        if (!shaft && edge === 2) color.multiplyScalar(.93);
        if (!shaft && f < 8) color.lerp(SPINE_ROOT, .55);
        for (let k = 0; k < 3; k++) {
          colors.push(color.r, color.g, color.b);
          joints.push(...spineRoots[i].joints);
          weights.push(...spineRoots[i].weights);
        }
      }
    }
    // One faint mouth line across the snout, its corners a little higher, as on the rock bream.
    const lip = [], ahead = new T.Vector3(0, 1, 0);
    for (const x of MOUTH.across) {
      const z = (MOUTH.height + MOUTH.lift * (x / MOUTH.across.at(-1)) ** 2) * S;
      const hit = probe(new T.Vector3(x * S, rest.min.y - .02, z), ahead);
      if (!hit) throw new Error('Lionfish mouth misses the snout');
      lip.push(hit);
    }
    const mouth = [];
    for (let i = 1; i < lip.length; i++) {
      const [a, b] = [lip[i - 1], lip[i]];
      const corner = (hit, up) => ({ hit, at: [hit.point.x, hit.point.y - .00012, hit.point.z + up * MOUTH.half * S] });
      for (const c of [corner(a, -1), corner(b, -1), corner(b, 1), corner(a, -1), corner(b, 1), corner(a, 1)]) {
        mouth.push(...c.at);
        colors.push(LIP.r, LIP.g, LIP.b);
        joints.push(...c.hit.joints);
        weights.push(...c.hit.weights);
      }
    }
    const mesh = skinned('dorsal-spines-and-mouth', spineCorners + mouth.length / 3, colors, joints, weights);
    mesh.geometry.attributes.position.array.set(mouth, spineCorners * 3);
    return mesh;
  })();

  // Pectoral fans: seven rays a side, their roots sunk into the side of the body.
  const FAN_ROOT = { Z: .200, top: -.012, bottom: -.118, inset: .014 };
  const fanRoots = [-1, 1].map(side => sideAt((FAN_ROOT.top + FAN_ROOT.bottom) / 2, FAN_ROOT.Z, side));
  const fanX = Array.from({ length: RAYS }, (_, k) => {
    const hit = sideAt(mix(FAN_ROOT.top, FAN_ROOT.bottom, k / (RAYS - 1)), FAN_ROOT.Z, 1);
    return hit.point.x / S - FAN_ROOT.inset;
  });
  const fans = (() => {
    const colors = [], joints = [], weights = [];
    for (let s = 0; s < 2; s++) {
      for (const color of FAN_COLORS) {
        for (let k = 0; k < 3; k++) {
          colors.push(color.r, color.g, color.b);
          joints.push(...fanRoots[s].joints);
          weights.push(...fanRoots[s].weights);
        }
      }
    }
    return skinned('pectoral-fans', 2 * FAN_FACES.length, colors, joints, weights);
  })();

  // The native slow swim, read straight from its tracks so a pose depends on the time alone.
  const clip = asset.animations.find(a => a.name.endsWith('Swimming_Normal'));
  if (!clip) throw new Error('Lionfish native swim missing');
  const bones = new Map();
  source.traverse(o => { if (o.isBone) bones.set(o.name, o); });
  const channels = [];
  for (const track of clip.tracks) {
    const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
    const bone = bones.get(nodeName);
    if (!bone || !['quaternion', 'position'].includes(propertyName)) continue;
    const sample = track.createInterpolant(), quaternion = propertyName === 'quaternion';
    // The still pose is the middle of the swim: the source file rests on one frame of it, bent to a side.
    const home = bone[propertyName].clone().set(0, 0, 0, 0), first = [...sample.evaluate(0)];
    for (let n = 0; n < 32; n++) {
      const value = sample.evaluate(clip.duration * n / 32);
      const sign = quaternion && value[0] * first[0] + value[1] * first[1] + value[2] * first[2] + value[3] * first[3] < 0 ? -1 : 1;
      home.x += sign * value[0] / 32; home.y += sign * value[1] / 32; home.z += sign * value[2] / 32;
      if (quaternion) home.w += sign * value[3] / 32;
    }
    if (quaternion) home.normalize();
    channels.push({ target: bone[propertyName], home, sample, quaternion });
  }
  const spine = ['Main1', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6'].map(name => bones.get(name));
  if (spine.some(bone => !bone)) throw new Error('Lionfish spine bones missing');
  // A turn bends each bone about the fish's own up, whatever roll the source gave the bone.
  for (const channel of channels) channel.target.copy(channel.home);
  source.updateMatrixWorld(true);
  const yawAxes = spine.map(bone => new T.Vector3(0, 1, 0).applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()).invert()).normalize());
  const yaw = new T.Quaternion(), moved = new T.Quaternion();

  const root = new T.Group();
  root.name = 'Lionfish';
  const model = new T.Group();
  model.scale.setScalar(length);
  const fit = new T.Group();
  // The source hangs under nodes scaled by 100; bring one fish length to one unit, nose at +Z.
  fit.scale.setScalar(1 / (100 * S));
  fit.position.z = MID / S;
  fit.add(source);
  model.add(fit);
  root.add(model);
  const meshes = [found.Lionfish_Main, found.Lionfish_Light, found.Lionfish_Fins, eyeMesh, spines, fans];
  found.Lionfish_Main.name = 'body-dark-bands';
  found.Lionfish_Light.name = 'body-light-bands';
  found.Lionfish_Fins.name = 'tail-and-soft-fins';
  eyeMesh.name = 'eyes';
  const triangles = meshes.reduce((n, { geometry: g }) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

  let time = 0, spread = .6, dorsal = .6, turn = 0, swim = 0, disposed = false, wave = 0;
  // Share of a bend each bone takes, head to tail. TRIM straightens the small lean the source swim has.
  const bend = [0, .06, .10, .12, .12, .10], TRIM = .09, HEAD_TURN = .10;
  const spinePoints = new Float32Array(16 * 3);
  const fanPoints = new Float32Array(FAN_POINTS * 3);
  const fanMid = new Float32Array(9);
  const out = [0, 0, 0];

  function poseSpines() {
    const p = spines.geometry.attributes.position, open = dorsal;
    for (let i = 0; i < SPINES; i++) {
      const u = i / (SPINES - 1);
      // Folded, the blades lie back and draw in a little, so they stop short of the soft dorsal fin.
      const z0 = spineStation(i), y0 = spineBase[i], len = spineLength(i) * mix(.82, mix(1.18, 1, u), open);
      const lean = (mix(mix(60, 40, u), mix(-6, 30, u), open) + mix(.4, 2.6, open) * Math.sin(wave - .42 * i)) * DEG;
      // Raised, they lean out to alternate sides: a crest that also shows from above.
      const splay = (i % 2 ? 1 : -1) * mix(2, 12, open) * DEG;
      const dx = Math.sin(splay), dy = Math.cos(splay) * Math.cos(lean), dz = -Math.cos(splay) * Math.sin(lean);
      const fold = mix(.3, 1, open);
      for (let level = 0; level < 4; level++) {
        const f = SPINE_LEVELS[level];
        const cx = dx * len * f, cy = y0 + dy * len * f, cz = z0 + dz * len * f;
        // The web trails square to the blade; at the root it lies along the back.
        const by = level ? -Math.sin(lean) : 0, bz = level ? -Math.cos(lean) : -1;
        const w = SPINE_FLAG[level] * (level ? fold : 1), thick = SPINE_THICK[level], at = level * 12;
        // Front edge, one side, the web's trailing edge, the other side.
        for (let e = 0; e < 4; e++) {
          const back = e === 2 ? 1 : e ? .3 : 0, sideways = e === 1 ? thick : e === 3 ? -thick : 0;
          spinePoints[at + 3 * e] = cx + sideways;
          spinePoints[at + 3 * e + 1] = cy + by * w * back;
          spinePoints[at + 3 * e + 2] = cz + bz * w * back + (e || level ? 0 : .004);
        }
      }
      const offset = i * SPINE_FACES.length;
      for (let k = 0; k < SPINE_FACES.length; k++) {
        const from = SPINE_FACES[k] * 3;
        toRest(spinePoints[from], spinePoints[from + 1], spinePoints[from + 2], out, 0);
        p.setXYZ(offset + k, out[0], out[1], out[2]);
      }
    }
    p.needsUpdate = true;
  }

  // Middle of ray k at fraction r of its length, for one side and how far it is open.
  function rayPoint(side, open, k, r, target, at) {
    const u = k / (RAYS - 1);
    const lift = mix(2, 7, open) * mix(1, .6, swim) * DEG, sweep = mix(1, 4, open) * DEG;
    // Folded, the rays lie back along the body. Open, they grow by half, sweep from behind the
    // shoulder to ahead of it and rise: a fan about twice as wide as the folded fish.
    const phi = mix(mix(9, 24, u), mix(30, 136, u), open) * DEG;
    const theta = mix(mix(14, -24, u), mix(36, -4, u), open) * DEG;
    const phase = wave - 2.4 * u + (side > 0 ? 0 : .5), len = rayLength(k) * mix(.84, 1.5, open);
    const a = phi + sweep * Math.cos(phase) * r, e = theta + lift * Math.sin(phase) * r;
    target[at] = side * (fanX[k] + len * r * Math.cos(e) * Math.sin(a));
    target[at + 1] = mix(FAN_ROOT.top, FAN_ROOT.bottom, u) + len * r * Math.sin(e);
    target[at + 2] = FAN_ROOT.Z + .012 * u - len * r * Math.cos(e) * Math.cos(a);
  }

  function poseFans() {
    const p = fans.geometry.attributes.position, perSide = FAN_FACES.length;
    for (let s = 0; s < 2; s++) {
      const side = s ? 1 : -1;
      // The fin on the inside of a turn folds a little.
      const open = spread * (1 - .35 * Math.max(0, side * turn));
      for (let k = 0; k < RAYS; k++) {
        const before = Math.max(0, k - 1), after = Math.min(RAYS - 1, k + 1);
        for (let q = 0; q < FAN_LEVELS; q++) {
          const inner = q > 0 && q < FAN_LEVELS - 1;
          const r = FAN_Q[q] + (inner ? (k % 2 ? FAN_STAGGER : -FAN_STAGGER) : 0);
          rayPoint(side, open, k, r, fanMid, 0);
          rayPoint(side, open, before, r, fanMid, 3);
          rayPoint(side, open, after, r, fanMid, 6);
          // Across the ray: from the ray before to the ray after at the same fraction.
          let tx = fanMid[6] - fanMid[3], ty = fanMid[7] - fanMid[4], tz = fanMid[8] - fanMid[5];
          const half = FAN_RAY_HALF[q] / (Math.hypot(tx, ty, tz) || 1), at = (k * FAN_LEVELS + q) * 6;
          tx *= half; ty *= half; tz *= half;
          fanPoints[at] = fanMid[0] - tx; fanPoints[at + 1] = fanMid[1] - ty; fanPoints[at + 2] = fanMid[2] - tz;
          fanPoints[at + 3] = fanMid[0] + tx; fanPoints[at + 4] = fanMid[1] + ty; fanPoints[at + 5] = fanMid[2] + tz;
        }
      }
      const blend = (FAN_NOTCH - FAN_Q[3]) / (1 - FAN_Q[3]);
      for (let k = 0; k < RAYS - 1; k++) {
        // The rim between two rays: from the band edge toward the line between the ray ends.
        const a = (k * FAN_LEVELS + 3) * 6 + 3, b = ((k + 1) * FAN_LEVELS + 3) * 6, at = (RAYS * FAN_LEVELS * 2 + k) * 3;
        for (let c = 0; c < 3; c++) {
          fanPoints[at + c] = mix((fanPoints[a + c] + fanPoints[b + c]) / 2, (fanPoints[a + 6 + c] + fanPoints[b + 6 + c]) / 2, blend);
        }
      }
      for (let k = 0; k < perSide; k++) {
        const from = FAN_FACES[k] * 3;
        toRest(fanPoints[from], fanPoints[from + 1], fanPoints[from + 2], out, 0);
        p.setXYZ(s * perSide + k, out[0], out[1], out[2]);
      }
    }
    p.needsUpdate = true;
  }

  function poseBody() {
    const at = (time % CYCLE + CYCLE) % CYCLE / CYCLE * clip.duration;
    // Hovering keeps a little of the swim, so the tail never stops dead.
    const amount = mix(.22, 1, swim);
    for (const channel of channels) {
      const value = channel.sample.evaluate(at);
      if (channel.quaternion) channel.target.copy(channel.home).slerp(moved.fromArray(value), amount);
      else channel.target.copy(channel.home).lerp(v.fromArray(value), amount);
    }
    // A turn points the head that way and curls the tail toward the same side.
    spine.forEach((bone, i) => bone.quaternion.multiply(yaw.setFromAxisAngle(yawAxes[i], (TRIM - .96 * turn) * bend[i])));
    fit.rotation.y = turn * HEAD_TURN;
  }

  function applyPose() {
    const phase = TAU * (time % CYCLE) / CYCLE;
    wave = phase;
    model.position.y = length * .014 * Math.sin(phase + .6) * (1 - .5 * swim);
    model.rotation.x = (.05 + .018 * Math.sin(phase)) * (1 - swim);
    poseBody();
    poseSpines();
    poseFans();
    root.updateMatrixWorld(true);
  }

  const finite = (value, name) => {
    if (!Number.isFinite(value)) throw new RangeError(name + ' must be finite');
    return value;
  };

  // Every corner of every part where the bones put it, in the root's own space.
  function eachPoint(run, list = meshes) {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert(), point = new T.Vector3();
    for (const mesh of list) {
      mesh.skeleton.update();
      const p = mesh.geometry.attributes.position, index = mesh.geometry.index?.array;
      const count = index ? index.length : p.count;
      for (let i = 0; i < count; i++) {
        mesh.getVertexPosition(index ? index[i] : i, point).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
        run(point, mesh, i);
      }
    }
  }
  function extent() {
    const box = new T.Box3();
    let radius = 0;
    eachPoint(point => { box.expandByPoint(point); radius = Math.max(radius, point.length()); });
    return {
      front: box.max.z, tail: -box.min.z, halfWidth: Math.max(box.max.x, -box.min.x),
      top: box.max.y, below: -box.min.y, radius,
    };
  }
  // The bands as the flank shows them: walk from snout to tail stalk just under the eyes and note
  // which source part the side is made of. Lengths are in fish lengths.
  let bands;
  function flankBands() {
    if (bands) return bands;
    const runs = [], step = .002;
    for (let Z = .49; Z > -.30; Z -= step) {
      const hit = probe(new T.Vector3(.08, MID - Z * S, -.0040), new T.Vector3(-1, 0, 0));
      if (!hit) continue;
      const dark = hit.mesh === found.Lionfish_Main;
      if (runs.length && runs.at(-1).dark === dark) runs.at(-1).length += step; else runs.push({ dark, length: step });
    }
    // The first and last runs end where the walk does, so only the runs between them have a width.
    const widths = runs.slice(1, -1).map(run => run.length);
    return bands = { dark: runs.filter(run => run.dark).length, narrowest: Math.min(...widths), runs };
  }
  const eyeHeight = (() => {
    const p = eyeMesh.geometry.attributes.position;
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getZ(i)); high = Math.max(high, p.getZ(i)); }
    return (high - low) / S;
  })();

  root.userData = {
    cycleDuration: CYCLE,
    update(dt) {
      if (disposed) return;
      time += finite(dt, 'dt');
      applyPose();
    },
    setTime(value) {
      if (disposed) return;
      time = finite(value, 'time');
      applyPose();
    },
    setTurn(value) {
      if (disposed) return;
      turn = clamp(finite(value, 'turn'), -1, 1);
      applyPose();
    },
    // 0 folds the fins along the body, 1 opens the fans and raises the spines.
    setSpread(value) {
      if (disposed) return;
      dorsal = spread = clamp(finite(value, 'spread'), 0, 1);
      applyPose();
    },
    // 0 hovers in place, 1 is the slow cruise.
    setSwim(value) {
      if (disposed) return;
      swim = clamp(finite(value, 'swim'), 0, 1);
      applyPose();
    },
    setPose(seconds, opened = spread, steering = turn, cruising = swim, crest = opened) {
      if (disposed) return;
      time = finite(seconds, 'time');
      spread = clamp(finite(opened, 'spread'), 0, 1);
      dorsal = clamp(finite(crest, 'dorsal'), 0, 1);
      turn = clamp(finite(steering, 'turn'), -1, 1);
      swim = clamp(finite(cruising, 'swim'), 0, 1);
      applyPose();
    },
    inspect: () => ({
      source: LIONFISH_SOURCE, length, time, spread, turn, swim, disposed, cycleDuration: CYCLE, clip: clip.name,
      triangles: disposed ? 0 : triangles,
      sourceTrianglesRemoved: removed,
      calls: disposed ? 0 : meshes.length,
      eyes: disposed ? 0 : 2,
      eyeStyle: 'bream white, pupil and glint (snapper-appearance)',
      // The source has no pelvic fins and none were added.
      fins: disposed ? null : { dorsalSpines: SPINES, softDorsalCount: 1, analCount: 1, pectoralCount: 2, pectoralRays: RAYS, pelvicCount: 0, caudalCount: 1 },
      darkBands: disposed ? 0 : flankBands().dark,
      narrowestBand: disposed ? 0 : flankBands().narrowest,
      bandWidths: disposed ? [] : flankBands().runs.map(run => (run.dark ? 1 : -1) * run.length),
      eyeWhiteHeight: eyeHeight,
      extent: disposed ? null : extent(),
    }),
    // For tests: how the corners of the fans and spines are laid out. A fan corner's point number is
    // (ray * levels + level) * 2 + edge, or past those the dip between two rays; one side after the other.
    validation: {
      spineFaces: SPINE_FACES, spineCorners, fanPoints: FAN_FACES, fanLevels: FAN_LEVELS, rays: RAYS,
    },
    // For tests and pictures: the posed corners of the named parts.
    eachPoint: (run, names) => { if (!disposed) eachPoint(run, names ? meshes.filter(mesh => names.includes(mesh.name)) : meshes); },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      const skeletons = new Set();
      for (const mesh of meshes) skeletons.add(mesh.skeleton);
      skeletons.forEach(skeleton => skeleton.dispose());
      meshes.length = 0;
      root.clear();
    },
  };
  applyPose();
  return root;
}
