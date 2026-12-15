import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// Blender 11 collar.json, in the order of the bright band on the mesh.
// neck weight, spine_03 local xyz, neck_01 local xyz. No extra fetch at launch.
const band = [
  [0.600000024, -1e-8, 0.105336759, 0.051567316, -2e-9, 0.048395097, 0.036434229],
  [0.600000024, 0.011626087, 0.105386336, 0.050037519, 0.011626094, 0.048105979, 0.034931181],
  [0.579999983, 0.022459884, 0.10553169, 0.045552369, 0.022459891, 0.047258324, 0.030524459],
  [0.5, 0.031763077, 0.105762913, 0.038417529, 0.031763083, 0.045909902, 0.023514382],
  [0.319999993, 0.03890167, 0.108736652, 0.029205826, 0.038901675, 0.046778273, 0.013873606],
  [0.150000006, 0.043389179, 0.111759967, 0.018464321, 0.043389182, 0.047357525, 0.002729781],
  [0.119999997, 0.045989303, 0.113205469, 0.006878967, 0.045989305, 0.046211681, -0.008889038],
  [0.140000001, 0.045455334, 0.115737888, -0.005225077, 0.045455334, 0.046011554, -0.021253543],
  [0.200000003, 0.045385294, 0.120467996, -0.019102635, 0.045385292, 0.047563736, -0.035832682],
  [0.550000012, 0.040081995, 0.119848555, -0.033008777, 0.040081992, 0.043891853, -0.049259587],
  [1, 0.027807495, 0.116903442, -0.041190458, 0.027807491, 0.039214414, -0.056590011],
  [1, 0.014117411, 0.111170706, -0.045901502, 0.014117406, 0.032583649, -0.059920349],
  [1, 9e-9, 0.10962749, -0.047811085, 4e-9, 0.030657197, -0.061442451],
  [1, -0.014117393, 0.111170706, -0.045901508, -0.014117398, 0.032583649, -0.059920351],
  [1, -0.027807479, 0.116903442, -0.041190469, -0.027807483, 0.039214414, -0.056590015],
  [0.550000012, -0.040081983, 0.119848555, -0.033008793, -0.040081986, 0.043891853, -0.049259592],
  [0.200000003, -0.045385286, 0.120467996, -0.019102652, -0.045385288, 0.047563736, -0.035832688],
  [0.140000001, -0.045455332, 0.115737888, -0.005225094, -0.045455331, 0.046011554, -0.021253549],
  [0.119999997, -0.045989306, 0.113205469, 0.00687895, -0.045989304, 0.046211681, -0.008889044],
  [0.150000006, -0.043389186, 0.111759967, 0.018464305, -0.043389183, 0.047357525, 0.002729775],
  [0.319999993, -0.038901681, 0.108736652, 0.029205811, -0.038901676, 0.046778273, 0.013873601],
  [0.5, -0.031763092, 0.105762913, 0.038417517, -0.031763086, 0.045909902, 0.023514378],
  [0.579999983, -0.022459901, 0.10553169, 0.045552361, -0.022459895, 0.047258324, 0.030524456],
  [0.600000024, -0.011626106, 0.105386336, 0.050037515, -0.011626099, 0.048105979, 0.034931179],
];

const N = band.length * 2, H = 40, JOIN = 10;
const ray = i => (i * 2 * Math.PI) / N;
const cos = Array.from({ length: N }, (_, i) => Math.cos(ray(i)));
const sin = Array.from({ length: N }, (_, i) => Math.sin(ray(i)));
const vec = () => new T.Vector3();
const buffer = n => new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);

// A tube follows either the collar or the advancing edge of the film.
function makeLine(name, parent) {
  const geometry = new T.BufferGeometry();
  const pos = buffer(N * 6), faces = [];
  geometry.setAttribute("position", pos);
  for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) {
    const a = i * 6 + k, b = i * 6 + (k + 1) % 6;
    const c = (a + 6) % (N * 6), d = (b + 6) % (N * 6);
    faces.push(a,b,d, a,d,c);
  }
  geometry.setIndex(faces);
  const line = new T.Mesh(geometry, new T.MeshBasicMaterial({
    color: 0x96fff0, side: T.DoubleSide, transparent: true, depthWrite: false,
  }));
  line.material.forceSinglePass = true;
  line.name = name;
  line.frustumCulled = false;
  line.renderOrder = 3;
  parent.add(line);
  const q = vec();
  return {
    line,
    at(i, point, radial, up, thickness) {
      for (let k = 0; k < 6; k++) {
        q.copy(point).addScaledVector(radial, thickness * cos[k * N / 6])
          .addScaledVector(up, thickness * sin[k * N / 6]);
        pos.setXYZ(i * 6 + k, q.x, q.y, q.z);
      }
      if (i === N - 1) pos.needsUpdate = true;
    },
  };
}

export function makeKidHelmet(material) {
  const geo = new T.BufferGeometry(), pos = buffer(N * (H + 1)), normals = buffer(N * (H + 1));
  const faces = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) {
    const a = j * N + i, b = j * N + (i + 1) % N;
    faces.push(a,b,b+N, a,b+N,a+N);
  }
  geo.setIndex(faces);
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", normals);
  const mesh = new T.Mesh(geo, material);
  mesh.name = "Collar film";
  mesh.frustumCulled = false;
  const glow = makeLine("Collar light", mesh), edge = makeLine("Film edge", mesh);
  const rim = band.map(vec), axis = vec(), forward = vec(), right = vec(), dir = vec();
  const p0 = vec(), p1 = vec(), p2 = vec(), p3 = vec(), p = vec(), normal = vec(), temp = vec();
  const lat = new Float64Array(H + 1), wide = new Float64Array(H + 1);

  // The head is the origin. Skin each rim point with the same two bones as the GLB.
  function update(bones, center, radius, progress) {
    mesh.position.copy(center);
    mesh.visible = progress > 0;
    if (!mesh.visible) return;
    axis.set(0, 0, 0);
    for (let i = 0; i < band.length; i++) {
      const row = band[i];
      temp.fromArray(row, 4).applyMatrix4(bones.neck_01.matrixWorld);
      rim[i].fromArray(row, 1).applyMatrix4(bones.spine_03.matrixWorld)
        .lerp(temp, row[0]).sub(center);
      axis.sub(rim[i]);
    }
    axis.normalize();
    forward.copy(rim[0]).projectOnPlane(axis).normalize();
    right.crossVectors(axis, forward).normalize();
    // Normally join at -60% of the radius. Raise the seam if a tilted rim
    // would cross it with the larger bubble. Keep room for both tangents.
    let depth = 0.60;
    for (const point of rim) depth = Math.min(depth, (-point.dot(axis) - 0.04) / radius);
    const width = Math.sqrt(1 - depth * depth), arc = Math.acos(-depth);
    const top = H * progress, end = Math.ceil(top);
    edge.line.visible = progress < 1;
    edge.line.material.opacity = Math.min(0.95, (1 - progress) * 24);
    glow.line.material.opacity = 0.60 + 0.28 * Math.min(1, (1 - progress) * 10);
    for (let j = JOIN + 1; j <= end; j++) {
      const angle = arc * (H - Math.min(j, top)) / (H - JOIN);
      lat[j] = Math.cos(angle);
      wide[j] = Math.sin(angle);
    }
    for (let i = 0; i < N; i++) {
      const k = i >> 1;
      dir.copy(forward).multiplyScalar(cos[i]).addScaledVector(right, sin[i]);
      p0.copy(rim[k]).lerp(rim[(k + 1) % rim.length], (i % 2) / 2);
      glow.at(i, p0, dir, axis, 0.024);
      p3.copy(axis).multiplyScalar(-depth * radius).addScaledVector(dir, width * radius);
      const lift = Math.min(0.038, (p3.dot(axis) - p0.dot(axis)) * 0.6);
      p1.copy(p0).addScaledVector(dir, 0.080).addScaledVector(axis, 0.003);
      p2.copy(p3).addScaledVector(axis, -lift).addScaledVector(dir, -depth / width * lift);
      for (let j = 0; j <= end; j++) {
        if (j < JOIN || (j === JOIN && top < JOIN)) {
          const u = Math.min(j, top) / JOIN, v = 1 - u;
          p.copy(p0).multiplyScalar(v*v*v).addScaledVector(p1, 3*u*v*v)
            .addScaledVector(p2, 3*u*u*v).addScaledVector(p3, u*u*u);
          // Rotate the profile tangent into the outward normal.
          temp.copy(p0).multiplyScalar(-v*v).addScaledVector(p1,v*v - 2*u*v)
            .addScaledVector(p2,2*u*v - u*u).addScaledVector(p3,u*u);
          normal.copy(dir).multiplyScalar(temp.dot(axis)).addScaledVector(axis, -temp.dot(dir)).normalize();
        } else {
          normal.copy(axis).multiplyScalar(j === JOIN ? -depth : lat[j])
            .addScaledVector(dir, j === JOIN ? width : wide[j]);
          p.copy(normal).multiplyScalar(radius);
        }
        pos.setXYZ(j*N+i, p.x, p.y, p.z);
        normals.setXYZ(j*N+i, normal.x, normal.y, normal.z);
      }
      if (edge.line.visible) edge.at(i, p, dir, axis, 0.014);
    }
    geo.setDrawRange(0, end * N * 6);
    pos.needsUpdate = normals.needsUpdate = true;
  }
  return { mesh, update };
}
