// How the living things of Ningaloo are cut: faces laid one by one, each in a colour of its own, and round smooth eyes, all in one mesh.
// The mesh, its eyes and its light are those of yaeyama3-skin.mjs; here every corner also carries its colour, and a few plain tools make
// a body out of rings, a flipper out of an outline.
import { T, PART, corners, livingMaterial } from "../faceted-habitat/yaeyama3-skin.mjs?v=kid77";
export { T, PART };

const { PI, sin, cos, sign, abs, pow } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tones = new Map();
const tone = hex => { if (!tones.has(hex)) tones.set(hex, new T.Color(hex).toArray()); return tones.get(hex); };
// A colour between two, as a hex string.
export const between = (a, b, t) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString();

// `skin` of a corner is [part, reach, side, more]: a list for the whole face, or a rule from the corner's place.
export function sculpt() {
  const c = corners(), tint = [];
  const it = {
    face(points, colour, skin = [0, 0, 0, 0]) {
      const middle = [0, 1, 2].map(k => points.reduce((sum, p) => sum + p[k], 0) / points.length), rgb = tone(typeof colour === "function" ? colour(middle) : colour);
      const ids = points.map(p => { tint.push(...rgb); return c.put(p, p, typeof skin === "function" ? skin(p) : skin); });
      for (let i = 2; i < ids.length; i++) c.tri(ids[0], ids[i - 1], ids[i]);
      return it;
    },
    // A ready shape of three.js, placed by a matrix.
    part(geometry, colour, matrix, skin) {
      if (matrix) geometry.applyMatrix4(matrix);
      const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, at = i => [p.getX(i), p.getY(i), p.getZ(i)];
      for (let i = 0; i < p.count; i += 3) it.face([at(i), at(i + 1), at(i + 2)], colour, skin);
      g.dispose();
      return it;
    },
    // A body out of rings along z: [z, middle height, half width, up, down, squareness (1 round, less is squarer)]. Side 0 starts at the right (+X)
    // and runs over the back. `colour(side, ring, middle of the face)`.
    body(rings, sides, colour, skin, { ends = [true, true], turn = .5 } = {}) {
      const list = rings.map(([z, y, w, up, low, round = 1]) => Array.from({ length: sides }, (_, i) => {
        const a = (i + turn) / sides * 2 * PI, ca = cos(a), sa = sin(a), bow = v => sign(v) * pow(abs(v), round);
        return [w * bow(ca), y + (sa > 0 ? up : low) * bow(sa), z];
      }));
      for (let j = 1; j < list.length; j++) for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        it.face([list[j - 1][i], list[j - 1][k], list[j][k], list[j][i]], m => colour(i, j - 1, m), skin);
      }
      for (const [on, ring, j] of [[ends[0], list[0], 0], [ends[1], list.at(-1), list.length - 2]]) if (on) for (let i = 1; i < sides - 1; i++) it.face([ring[0], ring[i], ring[i + 1]], m => colour(sides / 4 | 0, j, m), skin);
      return it;
    },
    // A flat limb: an outline, the same outline drawn in toward `heart`, a low ridge at the heart. `edge` is the colour of its border.
    limb(outline, heart, { top, edge, under = edge, inset = .8, thick = .02, skin }) {
      const n = outline.length, inner = outline.map(p => p.map((v, k) => mix(heart[k], v, inset))), up = [heart[0], heart[1] + thick, heart[2]], low = [heart[0], heart[1] - thick, heart[2]];
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n, a = inner[i], b = inner[k], lift = p => [p[0], p[1] + thick * .8, p[2]];
        it.face([up, lift(a), lift(b)], top, skin);
        it.face([lift(a), outline[i], outline[k], lift(b)], edge, skin);
        it.face([low, outline[k], outline[i]], under, skin);
      }
      return it;
    },
    // A straight stick from a to b, `ra` and `rb` thick at its ends; its two ends may follow the body differently.
    stick(a, b, ra, rb, colour, skinA = [0, 0, 0, 0], skinB = skinA, sides = 4) {
      const from = new T.Vector3(...a), to = new T.Vector3(...b), way = to.clone().sub(from).normalize(), out = new T.Vector3(0, 0, 1).cross(way);
      if (out.lengthSq() < 1e-4) out.set(1, 0, 0);
      out.normalize();
      const over = way.clone().cross(out), ring = (c, r) => Array.from({ length: sides }, (_, i) => { const t = (i + .5) / sides * 2 * PI; return c.clone().addScaledVector(out, r * cos(t)).addScaledVector(over, r * 1.25 * sin(t)).toArray(); }), A = ring(from, ra), B = ring(to, rb);
      for (let i = 0; i < sides; i++) { const k = (i + 1) % sides; it.face([A[i], A[k], B[k], B[i]], colour, p => A.includes(p) ? skinA : skinB); }
      return it.face(B, colour, skinB);
    },
    // Smooth round balls at both sides of a head; `radii` [across, up, along]. With `rim`, a colour, each stands in the low rim all eyes have,
    // on the head as it is by now: `out` is the way the right one bulges, `rimSkin` the skin of the rim.
    eyes([x, y, z], radii, { rim, rimSkin = [0, 0, 0, 0], out = [1, .1, .1], ...options }) {
      for (const s of [-1, 1]) {
        const from = c.count, at = [s * x, y, z], edge = rim ? c.eyeWithRim(at, radii, { ...options, out: [s * out[0], out[1], out[2]], rim: rimSkin }) : (c.eye(at, radii, options), Infinity);
        for (let i = from; i < c.count; i++) tint.push(...i < edge ? [1, 1, 1] : tone(rim));
      }
      return it;
    },
    geometry() {
      const g = c.geometry();
      g.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
      return g;
    },
  };
  return it;
}

// The material of such a mesh. `move`: GLSL that moves `p` by part, reach and skin.z (its side); `paint`: more GLSL on top of the face's colour `col`.
export function skinMaterial({ name, uniforms = {}, attributes = "", varying = "", move = "", paint = "", ...more }) {
  return livingMaterial({ name: "ningaloo-" + name, uniforms, thin: "false",
    head: `attribute vec3 tint;varying vec3 vTint;${varying}${attributes}
      vec2 spun(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}`,
    shape: `vTint=tint;float side=skin.z;${move}`, common: "varying vec3 vTint;" + varying, paint: "col=vTint;" + paint, ...more });
}

// Many of one kind in one draw. put(i, { x, y, z, turn, pitch, roll, size }) places one; turn 0 looks to +Z and grows to the left, toward +X.
export function crowd(geometry, material, count, { names = {}, name }) {
  const mesh = new T.InstancedMesh(geometry, material, count), o = new T.Object3D();
  o.rotation.order = "YXZ";
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const own = Object.fromEntries(Object.entries(names).map(([key, size]) => { const a = new T.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage); geometry.setAttribute(key, a); return [key, a]; }));
  return {
    mesh, own,
    put(i, { x = 0, y = 0, z = 0, turn = 0, pitch = 0, roll = 0, size = 1 }) {
      o.position.set(x, y, z);
      o.rotation.set(pitch, turn, roll);
      o.scale.setScalar(size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
// What one thing costs, for the tests and the report.
export function costOf(node) {
  let draws = 0, triangles = 0;
  node.traverse(o => { if (!o.isMesh) return; const g = o.geometry; draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
  return { draws, triangles };
}
export const disposer = node => () => node.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); });
