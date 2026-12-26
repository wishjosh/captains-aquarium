import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid48";

// Blender 14 band.json, in the order of the bright band on the mesh.
// neck weight, spine_03 local xyz, neck_01 local xyz. No extra fetch at launch.
const band = [
  [1.0, -1.0230371066166722e-08, 0.10218328230322082, 0.0538469414296352, -2.6225075001002906e-09, 0.045822195030292945, 0.0393533518596878],
  [1.0, 0.012692947271182562, 0.1023247290117224, 0.05218188192123774, 0.012692954673006886, 0.04559284359173088, 0.03769810757044173],
  [1.0, 0.024520900427144523, 0.10273948772314923, 0.047300173259253925, 0.024520907224893664, 0.04492047651670339, 0.032845165934033055],
  [1.0, 0.034677796005237634, 0.10339924413920476, 0.03953449364995958, 0.03467780184204138, 0.04385086606516142, 0.02512525563357268],
  [1.0, 0.04247145540968729, 0.10425905713823269, 0.029414062473662593, 0.04247145999416271, 0.04245692436554216, 0.015064472464880713],
  [1.0, 0.047370758283672196, 0.10526037644929165, 0.017628569827339853, 0.04737076140978105, 0.040833689583070654, 0.0033484317948068165],
  [1.0, 0.04904181788101968, 0.10633489161071097, 0.004981176649460479, 0.04904181944210783, 0.03909171185859206, -0.00922442252465007],
  [1.0, 0.04737076308942441, 0.10740940676458877, -0.007666216930678142, 0.047370763085491874, 0.037349734178093286, -0.02179727683818633],
  [1.0, 0.0424714646936877, 0.10841066650228459, -0.019451713369271907, 0.04247146323138748, 0.03572644086399279, -0.033513306902399204],
  [1.0, 0.03467780913479622, 0.10927053907467565, -0.029572145576363514, 0.0346778064201688, 0.03433255769600274, -0.04357410236867035],
  [1.0, 0.024520916507504126, 0.10993029549073119, -0.037337829045070804, 0.02452091283193131, 0.033262947244460994, -0.05129401402284209],
  [1.0, 0.012692965206493009, 0.11034505420215812, -0.042219542201435645, 0.01269296092684501, 0.032590580169433725, -0.05614695723568092],
  [1.0, 8.337629047437484e-09, 0.11048650091065981, -0.043884606532898385, 3.8519418078102675e-09, 0.03236122873087188, -0.057802203216644976],
  [1.0, -0.012692949163924586, 0.11034505420215812, -0.042219547024500925, -0.012692953443572585, 0.03259058016943395, -0.056146958927398904],
  [1.0, -0.024520902319886545, 0.10993029549073141, -0.037337838362517105, -0.02452090599545936, 0.03326294724446144, -0.05129401729099023],
  [1.0, -0.03467779789797966, 0.10927053907467588, -0.02957215875322277, -0.03467780061260708, 0.03433255769600341, -0.043574106990529854],
  [1.0, -0.04247145730242894, 0.10841066650228481, -0.01945172950756232, -0.04247145876472916, 0.03572644086399346, -0.033513312562997805],
  [1.0, -0.047370760176414214, 0.10740940676458899, -0.00766623493060304, -0.04737076018034675, 0.037349734178094174, -0.02179728315176399],
  [1.0, -0.04904181977376166, 0.10633489161071119, 0.004981158014567871, -0.04904181821267351, 0.03909171185859295, -0.009224429060946296],
  [1.0, -0.04737076498216643, 0.10526037644929187, 0.017628551827414955, -0.047370761856057576, 0.04083368958307154, 0.003348425481229156],
  [1.0, -0.04247146658642935, 0.10425905713823291, 0.02941404633537218, -0.04247146200195393, 0.042456924365542825, 0.015064466804282112],
  [1.0, -0.034677811027538245, 0.10339924413920498, 0.03953448047310033, -0.0346778051907345, 0.043850866065162086, 0.025125251011713173],
  [1.0, -0.024520918400246148, 0.10273948772314945, 0.04730016394180761, -0.024520911602497007, 0.04492047651670383, 0.032845162665884914],
  [1.0, -0.012692967099235033, 0.1023247290117224, 0.05218187709817246, -0.01269295969741071, 0.0455928435917311, 0.03769810587872374]
];

const N = band.length * 2, H = 40, JOIN = 10;
const ray = i => (i * 2 * Math.PI) / N;
const cos = Array.from({ length: N }, (_, i) => Math.cos(ray(i)));
const sin = Array.from({ length: N }, (_, i) => Math.sin(ray(i)));
const vec = () => new T.Vector3();
const buffer = n => new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage);

// The collar has its own highlight. Trace only the advancing edge of the film.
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
    color: paint.brace.seal, side: T.DoubleSide, transparent: true, depthWrite: false,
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
  const edge = makeLine("Film edge", mesh);
  const rim = band.map(vec), axis = vec(), forward = vec(), right = vec(), dir = vec();
  const p0 = vec(), p1 = vec(), p2 = vec(), p3 = vec(), p = vec(), normal = vec(), temp = vec();
  const lat = new Float64Array(H + 1), wide = new Float64Array(H + 1);

  // The head is the origin. All 24 neck weights are 1 for the rigid ring.
  const across = vec(), up = vec();
  function update(bones, center, radius, progress, squeeze = 0, camera) {
    if (squeeze) {
      across.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
    }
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
    for (let j = JOIN + 1; j <= end; j++) {
      const angle = arc * (H - Math.min(j, top)) / (H - JOIN);
      lat[j] = Math.cos(angle);
      wide[j] = Math.sin(angle);
    }
    for (let i = 0; i < N; i++) {
      const k = i >> 1;
      dir.copy(forward).multiplyScalar(cos[i]).addScaledVector(right, sin[i]);
      p0.copy(rim[k]).lerp(rim[(k + 1) % rim.length], (i % 2) / 2);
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
        if (squeeze && j > 0) {
          // Pin the neck seam. Compress the upper cap more than its sides,
          // widening the film as it yields. Inverse scale keeps the rim lit.
          const s = squeeze * Math.min(1, j / JOIN);
          const y = p.dot(up), height = Math.max(0, y / radius);
          const widthScale = 1 + .84 * s;
          const slope = 1 - s * (.15 + 1.7 * height);
          p.addScaledVector(across, (widthScale - 1) * p.dot(across))
            .addScaledVector(up, -s * y * (.15 + .85 * height));
          normal.addScaledVector(across, (1 / widthScale - 1) * normal.dot(across))
            .addScaledVector(up, (1 / slope - 1) * normal.dot(up)).normalize();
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
