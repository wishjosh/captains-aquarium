import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

// Blender 13 band.json, in the order of the bright band on the mesh.
// neck weight, spine_03 local xyz, neck_01 local xyz. No extra fetch at launch.
const band = [
  [0.44999998807907104, -1.0281659968551728e-08, 0.10542403587512339, 0.05411689747627335, -2.5924124221004595e-09, 0.04904266271734381, 0.038901745469601234],
  [0.46000000834465027, 0.012217704526798354, 0.10508224497800922, 0.05223677332371496, 0.012217711976021419, 0.04829453523400451, 0.037143337324967995],
  [0.4300000071525574, 0.023436062375850684, 0.10543939258947965, 0.04724105958217287, 0.023436069205901983, 0.04754082679760452, 0.03219190831637547],
  [0.38999998569488525, 0.03304460634790345, 0.10695725336774409, 0.03973843419378165, 0.03304461226250376, 0.04736621059960566, 0.024539273515846616],
  [0.23999999463558197, 0.039968548266855655, 0.10837439176494545, 0.029810369148357274, 0.039968552961364937, 0.046558300283387366, 0.014543171238626446],
  [0.17000000178813934, 0.044815335576060905, 0.11034892610048119, 0.01880092980472753, 0.04481533892351078, 0.046055502418622773, 0.0033693735191646923],
  [0.11999999731779099, 0.047137110117362206, 0.11338502328079814, 0.006884786516459077, 0.04713711202002828, 0.04638809578003256, -0.008922971840082422],
  [0.14000000059604645, 0.048625526232419086, 0.11718074604524098, -0.006028212367318781, 0.04862552657687, 0.04724169398057032, -0.02235518822763302],
  [0.20000000298023224, 0.04734609287882613, 0.12062214339511501, -0.020230302293512033, 0.047346091498727615, 0.047465321809325056, -0.036966573277007864],
  [0.6502254009246826, 0.04094116287548357, 0.12083968522125221, -0.033836275482814204, 0.04094115979795194, 0.04467602001374582, -0.0502853425895671],
  [0.9800000190734863, 0.02789947804066152, 0.11619950110202815, -0.04137267425629585, 0.027899473952929698, 0.038487617364960536, -0.056612448240560775],
  [1.0, 0.014030033998612053, 0.11130663448151279, -0.04557083260458629, 0.01403002931421716, 0.03278917479862353, -0.05962781143897872],
  [1.0, 8.962766181873734e-09, 0.10987314963862083, -0.047174978110166244, 4.056793616443922e-09, 0.03103713017498988, -0.06087620851876352],
  [1.0, -0.014030016682621353, 0.11130663448151279, -0.04557083793571025, -0.014030021367016246, 0.032789174798623755, -0.05962781330890127],
  [0.9800000190734863, -0.02789946231988459, 0.11619950110202837, -0.04137268485752645, -0.027899466407616414, 0.03848761736496098, -0.05661245195900366],
  [0.6502254009246826, -0.04094115001838392, 0.12083968522125244, -0.03383629103962005, -0.040941153095915554, 0.04467602001374649, -0.05028534804620663],
  [0.20000000298023224, -0.04734608519171907, 0.12062214339511523, -0.020230320284061847, -0.04734608657181758, 0.047465321809325944, -0.036966579587297155],
  [0.14000000059604645, -0.04862552394181721, 0.1171807460452412, -0.006028230844028242, -0.0486255235973663, 0.04724169398057121, -0.02235519470844563],
  [0.11999999731779099, -0.047137112733437354, 0.11338502328079836, 0.006884768605316501, -0.04713711083077128, 0.046388095780033445, -0.00892297812251916],
  [0.17000000178813934, -0.04481534272002827, 0.11034892610048141, 0.01880091277581114, -0.044815339372578394, 0.04605550241862366, 0.003369367546173868],
  [0.23999999463558197, -0.03996855959418637, 0.10837439176494568, 0.029810353961120584, -0.039968554899677086, 0.04655830028338803, 0.014543165911615447],
  [0.38999998569488525, -0.03304462144769744, 0.10695725336774431, 0.03973842163750119, -0.03304461553309713, 0.04736621059960633, 0.024539269111658712],
  [0.4300000071525574, -0.023436080326490395, 0.10543939258947987, 0.047241050676942925, -0.023436073496439096, 0.04754082679760496, 0.03219190519281462],
  [0.46000000834465027, -0.012217724375708474, 0.10508224497800922, 0.052236768681232226, -0.01221771692648541, 0.04829453523400473, 0.03714333569659034]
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
  const edge = makeLine("Film edge", mesh);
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
