import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { clone } from './runtime/vendor/SkeletonUtils.js?v=kid49';
import { colourSnapper } from './snapper-appearance.mjs?v=kid49';

// Longtooth grouper (Epinephelus bruneus) on the Quaternius Coral Grouper (Poly Pizza, CC0).
// The source body, rig and swim are kept. The colours and the oblique bands are those of the grouper
// the game has now, and the eyes take the breams' eye material.
// Fish space: nose +Z, up +Y. Source rest space: X sideways, +Y toward the tail, +Z toward the back.
// Nose to tail in game units, as reef-size.mjs lists the grouper.
export const GROUPER_LENGTH = 1.791;
export const GROUPER_SOURCE = 'Quaternius Coral Grouper / Poly Pizza CC0';
// The same pace as the breams: the native swim at .72 of its speed.
const PACE = .72;

const mix = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;

// Back, side, belly and the ink of the bands, as on the grouper in coastal-fish-models.mjs.
export const GROUPER_PALETTE = Object.freeze({ back: '#574434', side: '#8c7558', belly: '#bba98e', ink: '#2c2119' });
const PALETTE = { grouperBack: GROUPER_PALETTE.back, grouperSide: GROUPER_PALETTE.side, grouperBelly: GROUPER_PALETTE.belly, grouperInk: GROUPER_PALETTE.ink };
const FIN = '#6e5943';
const EYE_SCALE = 1.2;
// Rest units each eye and the ring around it sink into the head, along the way the eye faces,
// and then the share of its stand above the head that is left: a tenth less than the source's.
const EYE_IN = .0004, EYE_BULGE = .9;
// The ring an eye sits in is a short pipe in the source. On its tail side the foot is drawn back along
// the head, by this much of its depth, so that from behind the eye sits on a slope and not on a post.
const RING_LEAN = 2;
// Where the nose sits ahead of the root and the lowest point under it, as shares of the length:
// the places the present grouper has, so the sizes in reef-size.mjs still hold.
const FRONT = .835 / 1.791;
const BELOW = .205;

// The source is short and round for this fish. Behind the head the body is made lower and narrower;
// the head and the mouth keep nearly their size.
const slim = y => smooth(y, -.012, -.002);
const narrow = y => mix(.93, .82, slim(y));
const lower = y => mix(.96, .87, slim(y));
const shape = (x, y, z) => [x * narrow(y), y, z * lower(y)];

// The tail: where it leaves the stalk, how long the source fin is above and below, and the rounded
// edge it is given. s runs from the middle of the fin (0) to its upper or lower corner (1).
const TAIL = { root: .0222, corner: .0099 };
const tailSource = (s, upper) => upper ? .0104 : mix(.0100, .0073, s);
const tailRound = s => .0108 * (1 - .34 * s ** 2.2);

// Dorsal fin: roots along the back from behind the head to the tail stalk. The front is a row of spine
// tips, the rear a rounded soft lobe. Height and how far each tip leans back, in rest units.
const DORSAL = {
  from: -.0072, to: .0152,
  heights: [0, .0022, .0015, .0027, .0018, .0029, .0019, .0029, .0020, .0028, .0036, .0044, .0046, .0040, .0025, 0],
  lean: [.15, .15, .15, .15, .15, .15, .15, .15, .15, .15, .25, .32, .40, .50, .60, .6],
};

// Fins the source lacks or has in another place, built as strips like the dorsal fin.
// Anal fin: one rounded lobe under the soft part of the dorsal fin.
const ANAL = {
  from: .0092, to: .0166, x: 0,
  heights: [0, .0026, .0038, .0040, .0031, .0017, 0],
  lean: [.30, .35, .45, .55, .70, .85, .9],
};
// Pelvic fins: a small pair on the chest under the pectoral fins, where a grouper carries them.
// The source has its pair far back, where the anal fin belongs. They lie back along the belly.
const PELVIC = {
  from: -.0034, to: .0022, x: .0036,
  heights: [0, .0030, .0044, .0034, 0],
  lean: [.5, .6, .7, .8, .8],
  out: .66, down: .36,
};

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
    if (!groups.has(k)) groups.set(k, { triangles: [], ids: new Set(), box: new T.Box3(), inner: Infinity });
    const group = groups.get(k);
    group.triangles.push(i / 3);
    for (let c = 0; c < 3; c++) {
      const v = new T.Vector3().fromBufferAttribute(p, index[i + c]);
      group.ids.add(index[i + c]);
      group.box.expandByPoint(v);
      group.inner = Math.min(group.inner, Math.abs(v.x));
    }
  }
  return [...groups.values()];
}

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

// Where a ray first meets the given triangles, in rest space, with the joints that hold the place.
function makeProbe(mesh, keep) {
  const g = mesh.geometry, p = g.attributes.position, index = g.index.array, triangles = [];
  for (let i = 0; i < index.length; i += 3) {
    const ids = [index[i], index[i + 1], index[i + 2]];
    if (keep(ids)) triangles.push({ ids, v: ids.map(id => new T.Vector3().fromBufferAttribute(p, id)) });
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
    const { ids, v } = best.tri;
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
    return { point: best.point, joints: top.map(a => a[0]), weights: top.map(a => a[1] / total) };
  };
}

// The brown body: a paler belly, a darker back and oblique dark bands behind the head.
// bodyPart 0 is the trunk, 1 the base of a pectoral fin, 2 the ring around an eye: a shade darker, no bands.
function bodyMaterial() {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: .68, metalness: 0 });
  m.name = 'Grouper body';
  m.customProgramCacheKey = () => 'grouper-body-1';
  m.onBeforeCompile = shader => {
    for (const [name, hex] of Object.entries(PALETTE)) shader.uniforms[name] = { value: new T.Color(hex) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float bodyPart;varying float bodyPartV;varying vec3 bodyRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nbodyRest=position;bodyPartV=bodyPart;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float bodyPartV;varying vec3 bodyRest;uniform vec3 grouperBack,grouperSide,grouperBelly,grouperInk;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 col=mix(grouperBelly,grouperSide,smoothstep(-.0092,-.0013,bodyRest.z));
        col=mix(col,grouperBack,smoothstep(.0022,.0110,bodyRest.z));
        float q=(bodyRest.y+bodyRest.z*.5+.0011*sin(bodyRest.z*490.0))/.0068;
        float aa=max(fwidth(q),.01);
        float band=1.0-smoothstep(.19-aa,.25+aa,abs(fract(q+.5)-.5));
        band*=smoothstep(-.0141,-.0089,bodyRest.y);
        if(bodyPartV<1.5)col=mix(col,grouperInk,band*.62);
        else col=mix(col,grouperBack,.35);
        diffuseColor.rgb=col;`);
  };
  return m;
}

// Fins as on the breams: darker at the root, faint rays, a darker rim.
// finCoord is how far a corner is from the root to the edge, and which ray it lies on.
function finMaterial() {
  const m = new T.MeshStandardMaterial({ color: FIN, flatShading: true, roughness: .76, metalness: 0, side: T.DoubleSide });
  m.name = 'Grouper fins';
  m.customProgramCacheKey = () => 'grouper-fin-1';
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 finCoord;varying vec2 finCoordV;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfinCoordV=finCoord;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 finCoordV;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float reach=finCoordV.x,ray=finCoordV.y;
        float aa=max(fwidth(ray),.012);float rib=smoothstep(.48-aa,.78+aa,cos(ray*6.2831853));
        diffuseColor.rgb*=mix(.62,1.12,reach)*(1.0+.16*rib*smoothstep(.1,.65,reach));
        diffuseColor.rgb*=1.0-.20*smoothstep(.88,1.0,reach);`);
  };
  return m;
}

export function createGrouper(asset, { length = GROUPER_LENGTH } = {}) {
  if (!asset?.scene) throw new TypeError('createGrouper needs the loaded CoralGrouper-source.glb');
  if (!Number.isFinite(length) || length <= 0) throw new RangeError('length must be positive and finite');
  const source = clone(asset.scene);
  const geometries = new Set(), materials = new Set();
  const found = {};
  source.traverse(o => { if (o.isSkinnedMesh) found[o.material.name] = o; });
  for (const name of ['CoralGrouper_Fins', 'CoralGrouper_Main', 'Eyes']) {
    if (!found[name]) throw new Error('Grouper source part missing: ' + name);
  }
  const { CoralGrouper_Main: bodyMesh, CoralGrouper_Fins: finMesh, Eyes: eyeMesh } = found;
  const meshes = [bodyMesh, finMesh, eyeMesh];
  for (const mesh of meshes) {
    mesh.userData.sourceMaterial = mesh.material.name;
    mesh.geometry = mesh.geometry.clone();
    geometries.add(mesh.geometry);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
  }
  const v = new T.Vector3();
  const bodyG = bodyMesh.geometry, finG = finMesh.geometry, eyeG = eyeMesh.geometry;
  const bodyP = bodyG.attributes.position, finP = finG.attributes.position, eyeP = eyeG.attributes.position;

  // Body: which part each corner belongs to.
  const bodyPart = new Float32Array(bodyP.count), sockets = [], stubs = [];
  for (const piece of parts(bodyG)) {
    if (piece.inner < .001) continue;
    const socket = piece.box.min.z > 0;
    (socket ? sockets : stubs).push(piece);
    for (const i of piece.ids) bodyPart[i] = socket ? 2 : 1;
  }
  if (sockets.length !== 2 || stubs.length !== 2) throw new Error('Grouper eye rings or pectoral bases not found');
  bodyG.setAttribute('bodyPart', new T.Float32BufferAttribute(bodyPart, 1));
  const trunk = makeProbe(bodyMesh, ids => bodyPart[ids[0]] === 0);

  // Fins: the tail, the source dorsal fin, the two pelvic fins and the two pectoral blades.
  const finPieces = parts(finG).map(piece => ({
    ...piece, kind: piece.box.max.y > .030 ? 'tail' : piece.box.min.z > 0 ? 'dorsal' : piece.inner > .010 ? 'pectoral' : 'pelvic',
  }));
  const blades = finPieces.filter(piece => piece.kind === 'pectoral');
  if (blades.length !== 2 || !finPieces.some(piece => piece.kind === 'tail')) throw new Error('Grouper fins not found');

  // The base of each pectoral fin stands out of the source body as a square block. It is pressed
  // against the side, and the blade moves in with it.
  for (const side of [-1, 1]) {
    const stub = stubs.find(piece => piece.box.getCenter(v).x * side > 0);
    const blade = blades.find(piece => piece.box.getCenter(v).x * side > 0);
    const mid = stub.box.getCenter(new T.Vector3());
    const wall = trunk(new T.Vector3(side * .05, mid.y, mid.z), new T.Vector3(-side, 0, 0));
    if (!wall) throw new Error('Grouper pectoral base misses the side');
    const surface = Math.abs(wall.point.x), out = Math.max(stub.box.max.x, -stub.box.min.x);
    const press = x => Math.abs(x) > surface ? side * (surface + (Math.abs(x) - surface) * .3) : x;
    for (const i of stub.ids) bodyP.setX(i, press(bodyP.getX(i)));
    const moved = (out - surface) * .7;
    for (const i of blade.ids) finP.setX(i, finP.getX(i) - side * moved);
  }

  // The tail: the source fin ends in two points. Each ray is brought to a rounded edge.
  const finCoord = new Float32Array(finP.count * 2);
  for (const piece of finPieces) {
    if (piece.kind !== 'tail') continue;
    for (const i of piece.ids) {
      const y = finP.getY(i), z = finP.getZ(i);
      if (y <= TAIL.root) continue;
      const s = Math.min(1, Math.abs(z) / TAIL.corner), along = Math.min(1.04, (y - TAIL.root) / tailSource(s, z > 0));
      finP.setY(i, TAIL.root + along * tailRound(s));
      finP.setZ(i, z * (1 - .10 * along * s * s));
    }
  }
  // The source dorsal fin is a short sail, and its pelvic fins hang where the anal fin belongs; ours
  // replace them. The lowest point of the source is kept as the measure for how high the root stands.
  let sourceLow = Infinity;
  for (const p of [bodyP, finP]) for (let i = 0; i < p.count; i++) sourceLow = Math.min(sourceLow, shape(p.getX(i), p.getY(i), p.getZ(i))[2]);
  {
    const gone = new Set();
    for (const piece of finPieces) if (piece.kind === 'dorsal' || piece.kind === 'pelvic') piece.triangles.forEach(t => gone.add(t));
    const index = finG.index.array, kept = [];
    for (let t = 0; t < index.length / 3; t++) if (!gone.has(t)) kept.push(index[3 * t], index[3 * t + 1], index[3 * t + 2]);
    finG.setIndex(kept);
  }

  // Slim the body with everything on it. An eye and its ring move as one piece.
  for (const p of [bodyP, finP]) {
    for (let i = 0; i < p.count; i++) {
      if (p === bodyP && bodyPart[i] === 2) continue;
      p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i)));
    }
  }

  const eyeStand = [];
  // Eyes: the source half balls, larger, with the breams' white, pupil and glint. The breams' shader
  // aims the pupil a little ahead of straight out; each half ball is turned to face that way together
  // with the low ring of body it sits in, so the ring still closes the back of the ball.
  {
    const turnEye = new T.Quaternion();
    // The slimmed head, without the eye rings and the pectoral bases.
    const skin = makeProbe(bodyMesh, ids => bodyPart[ids[0]] === 0);
    for (const side of [-1, 1]) {
      const ids = [];
      for (let i = 0; i < eyeP.count; i++) if (eyeP.getX(i) * side > 0) ids.push(i);
      const { centre, axis } = fitBall(ids.map(i => new T.Vector3().fromBufferAttribute(eyeP, i)));
      const gaze = new T.Vector3(side * 1.4, -1, .10).normalize();
      turnEye.setFromUnitVectors(axis, gaze);
      const seat = new T.Vector3(...shape(centre.x, centre.y, centre.z)).addScaledVector(gaze, -EYE_IN);
      // How far the tip of the ball stands out of the head; a tenth of it is taken back.
      let radius = 0;
      for (const i of ids) radius = Math.max(radius, v.fromBufferAttribute(eyeP, i).distanceTo(centre) * EYE_SCALE);
      const tip = seat.clone().addScaledVector(gaze, radius);
      const head = skin(tip.clone().addScaledVector(gaze, .02), gaze.clone().negate());
      if (!head) throw new Error('Grouper eye misses the head');
      const stand = tip.clone().sub(head.point).dot(gaze);
      seat.addScaledVector(gaze, -(1 - EYE_BULGE) * stand);
      eyeStand.push(stand * EYE_BULGE);
      const place = (p, i) => {
        v.fromBufferAttribute(p, i).sub(centre).multiplyScalar(EYE_SCALE).applyQuaternion(turnEye).add(seat);
        p.setXYZ(i, v.x, v.y, v.z);
      };
      for (const i of ids) place(eyeP, i);
      const socket = sockets.find(piece => piece.box.getCenter(v).x * side > 0);
      for (const i of socket.ids) place(bodyP, i);
      // Draw the tail side of the ring's foot back: the further behind the lip, the further.
      for (const i of socket.ids) {
        const along = v.fromBufferAttribute(bodyP, i).sub(seat).dot(gaze);
        if (along >= 0) continue;
        const across = v.clone().addScaledVector(gaze, -along);
        // Not the top of the ring: it would rise over the head as a brow.
        const size = across.length(), share = Math.min(1, 2 * Math.max(0, across.y) / size) * (1 - Math.max(0, across.z) / size);
        bodyP.setY(i, bodyP.getY(i) + RING_LEAN * -along * share);
      }
    }
    eyeG.computeVertexNormals();
    // colourSnapper knows the eye by the snapper's mesh name; lend it for the call.
    const name = eyeMesh.name;
    eyeMesh.name = 'RedSnapper_2';
    colourSnapper({ traverse: fn => fn(eyeMesh) }).forEach(m => materials.add(m));
    eyeMesh.name = name;
  }
  bodyMesh.material = bodyMaterial();
  materials.add(bodyMesh.material);

  // Rays of the source fins, from where each corner stands at rest.
  const flutter = [];
  for (const piece of finPieces) {
    const { kind } = piece;
    if (kind === 'dorsal' || kind === 'pelvic') continue;
    const box = new T.Box3();
    for (const i of piece.ids) box.expandByPoint(v.fromBufferAttribute(finP, i));
    for (const i of piece.ids) {
      v.fromBufferAttribute(finP, i);
      let reach, ray;
      if (kind === 'tail') {
        const dy = Math.max(v.y - TAIL.root, .0001);
        reach = Math.hypot(dy, v.z) / .0125;
        ray = Math.atan2(v.z, dy) * 3.3;
      } else {
        reach = (v.y - box.min.y) / (box.max.y - box.min.y);
        ray = v.z / .0013;
      }
      finCoord[2 * i] = T.MathUtils.clamp(reach, 0, 1);
      finCoord[2 * i + 1] = ray;
    }
    if (kind === 'pectoral') {
      // The blade swings about the corner nearest the body, as the breams' pectoral fins do.
      const ids = [...piece.ids], side = box.max.x > 0 ? 1 : -1;
      const root = ids.reduce((a, i) => Math.abs(finP.getX(i)) < Math.abs(finP.getX(a)) ? i : a, ids[0]);
      flutter.push({ ids, side, anchor: new T.Vector3().fromBufferAttribute(finP, root), rest: ids.map(i => [finP.getX(i), finP.getY(i), finP.getZ(i)]) });
    }
  }
  finG.setAttribute('finCoord', new T.Float32BufferAttribute(finCoord, 2));
  finMesh.material = finMaterial();
  materials.add(finMesh.material);

  // Added fins: strips whose roots stand on the slimmed body with the joints of the body under them.
  // `up` is 1 on the back and -1 under the belly; `x` and `out` set a fin off the middle and splay it.
  const back = makeProbe(bodyMesh, ids => bodyPart[ids[0]] === 0);
  function stripGeometry(fins) {
    const position = [], coord = [], joints = [], weights = [], index = [];
    for (const { from, to, heights, lean, up, x = 0, out = 0, down = 1 } of fins) {
      const n = heights.length, first = position.length / 3;
      for (let k = 0; k < n; k++) {
        const y = mix(from, to, k / (n - 1));
        const hit = back(new T.Vector3(x || .00005, y, up * .05), new T.Vector3(0, 0, -up));
        if (!hit) throw new Error('Grouper fin misses the body at ' + y);
        const z = hit.point.z - up * .0004, h = heights[k];
        position.push(x, y, z, x + h * out, y + h * lean[k], z + up * (.0004 + h * down));
        for (let outer = 0; outer < 2; outer++) {
          coord.push(outer, k);
          joints.push(...hit.joints);
          weights.push(...hit.weights);
        }
      }
      for (let k = 0; k < n - 1; k++) {
        const a = first + 2 * k, b = a + 2;
        if (k) index.push(a, a + 1, b);
        if (k < n - 2) index.push(a + 1, b + 1, b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('finCoord', new T.Float32BufferAttribute(coord, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    g.setIndex(index);
    g.computeVertexNormals();
    geometries.add(g);
    const mesh = new T.SkinnedMesh(g, finMesh.material);
    mesh.position.copy(finMesh.position);
    mesh.quaternion.copy(finMesh.quaternion);
    mesh.scale.copy(finMesh.scale);
    finMesh.parent.add(mesh);
    mesh.bind(finMesh.skeleton, finMesh.bindMatrix.clone());
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    return mesh;
  }
  const dorsal = stripGeometry([{ ...DORSAL, up: 1 }]);
  // The anal fin and the two pelvic fins share one mesh.
  const lower = stripGeometry([
    { ...ANAL, up: -1 },
    { ...PELVIC, up: -1 },
    { ...PELVIC, up: -1, x: -PELVIC.x, out: -PELVIC.out },
  ]);
  meshes.push(lower);
  meshes.push(dorsal);
  for (const { geometry: g } of meshes) {
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }

  // Measure the fish in rest space.
  const rest = new T.Box3();
  for (const mesh of meshes) {
    const p = mesh.geometry.attributes.position, index = mesh.geometry.index.array;
    for (const i of index) rest.expandByPoint(v.fromBufferAttribute(p, i));
  }
  const S = rest.max.y - rest.min.y, HIGH = sourceLow + BELOW * S;

  // The native slow swim, read straight from its tracks so a pose depends on the time alone.
  const clip = asset.animations.find(a => a.name.endsWith('Swimming_Normal'));
  if (!clip) throw new Error('Grouper native swim missing');
  const bones = new Map();
  source.traverse(o => { if (o.isBone) bones.set(o.name, o); });
  const channels = [];
  for (const track of clip.tracks) {
    const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
    const bone = bones.get(nodeName);
    if (!bone || !['quaternion', 'position'].includes(propertyName)) continue;
    channels.push({ target: bone[propertyName], sample: track.createInterpolant() });
  }
  const spine = ['Main1', 'Main2', 'Main3', 'Main4', 'Main5', 'Main6'].map(name => bones.get(name));
  if (spine.some(bone => !bone)) throw new Error('Grouper spine bones missing');

  const root = new T.Group();
  root.name = 'Grouper';
  const model = new T.Group();
  model.scale.setScalar(length);
  const fit = new T.Group();
  // The source hangs under nodes scaled by 100; bring one fish length to one unit, nose toward +Z.
  // The root is as far behind the nose and above the lowest point as on the present grouper.
  fit.scale.setScalar(1 / (100 * S));
  fit.position.set(0, -HIGH / S, FRONT + rest.min.y / S);
  fit.add(source);
  model.add(fit);
  root.add(model);
  bodyMesh.name = 'body';
  finMesh.name = 'fins';
  eyeMesh.name = 'eyes';
  dorsal.name = 'dorsal-fin';
  lower.name = 'lower-fins';
  const triangles = meshes.reduce((n, { geometry: g }) => n + g.index.count / 3, 0);

  let time = 0, disposed = false;
  function applyPose() {
    const at = ((time * PACE) % clip.duration + clip.duration) % clip.duration;
    for (const channel of channels) channel.target.fromArray(channel.sample.evaluate(at));
    for (const f of flutter) {
      const angle = f.side * Math.sin(time * 3.6) * .16, c = Math.cos(angle), s = Math.sin(angle);
      f.ids.forEach((i, n) => {
        const x = f.rest[n][0] - f.anchor.x, y = f.rest[n][1] - f.anchor.y;
        finP.setXYZ(i, f.anchor.x + x * c - y * s, f.anchor.y + x * s + y * c, f.rest[n][2]);
      });
    }
    finP.needsUpdate = true;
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
      const index = mesh.geometry.index.array;
      for (let i = 0; i < index.length; i++) {
        mesh.getVertexPosition(index[i], point).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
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

  root.userData = {
    cycleDuration: clip.duration / PACE,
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
    inspect: () => ({
      source: GROUPER_SOURCE, length, time, disposed, clip: clip.name,
      triangles: disposed ? 0 : triangles,
      calls: disposed ? 0 : meshes.length,
      rigChanged: false,
      eyeStyle: 'bream white, pupil and glint (snapper-appearance)',
      fins: disposed ? null : { dorsalRoots: DORSAL.heights.length, pectoralCount: 2, pelvicCount: 2, analCount: 1, caudalCount: 1 },
      // How far each eye's tip stands out of the head, as a share of the length.
      eyeStand: eyeStand.map(n => n / S),
      extent: disposed ? null : extent(),
    }),
    validation: { model: source, clip, spine },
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
