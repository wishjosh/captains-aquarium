import { blade, bounded, loft, marker, meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid38";

const assets = new WeakMap();
const SHELL = [
  [-.659,.073,.022],[-.592,.202,.105],[-.447,.324,.198],[-.239,.387,.258],
  [.004,.397,.266],[.213,.366,.226],[.384,.273,.152],[.471,.141,.074],[.497,.038,.032],
];

function shellPoint(x, u, lift = 0) {
  const i = Math.min(SHELL.length - 2, SHELL.findIndex(row => row[0] >= x) - 1);
  const [from, to] = [SHELL[Math.max(i, 0)], SHELL[Math.max(i, 0) + 1]];
  const fraction = (x - from[0]) / (to[0] - from[0]);
  const width = from[1] + fraction * (to[1] - from[1]);
  const height = from[2] + fraction * (to[2] - from[2]);
  return [x, .018 + height * Math.sqrt(1 - u * u) + lift, u * width];
}

function shellGeometry(T) {
  const shell = meshBuilder(T);
  loft(shell, SHELL.map(([x,w,h]) => [x,.018,h,w]), 16,
    side => side >= 5 && side <= 10 ? "#cfb277" : "#655336");
  for (let i = 1; i < SHELL.length; i++) {
    const a = SHELL[i-1][0], b = SHELL[i][0];
    for (const side of [-1,1]) {
      shell.quad(shellPoint(a,.86*side,.006),shellPoint(b,.86*side,.006),
        shellPoint(b,side,.012),shellPoint(a,side,.012),i%2 ? "#97754b" : "#815d3c");
    }
  }

  function scute(corners, base, light) {
    const x = corners.reduce((sum, p) => sum + p[0], 0) / corners.length;
    const u = corners.reduce((sum, p) => sum + p[1], 0) / corners.length;
    const center = shellPoint(x, u, .014);
    const rim = corners.map(([a,b]) => shellPoint(x + .965 * (a-x), u + .96 * (b-u), .004));
    const middle = rim.map(p => p.map((n, i) => .58 * n + .42 * center[i]));
    for (let i = 0; i < rim.length; i++) {
      const k = (i + 1) % rim.length;
      shell.quad(rim[i], rim[k], middle[k], middle[i], base);
      shell.triangle(middle[i], middle[k], center, light);
    }
  }

  const joints = [-.647,-.459,-.244,-.012,.219,.469];
  const centerColors = ["#7d5b32","#826039","#88663a","#967244","#9b7949"];
  for (let i = 0; i < 5; i++) {
    const a = joints[i], b = joints[i + 1], m = (a + b) / 2;
    scute([[a,-.36],[m,-.50],[b,-.36],[b,.36],[m,.50],[a,.36]],
      centerColors[i], ["#a0814d","#9a7745","#ab8a53","#ad8b52","#b6965b"][i]);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = joints[i], b = joints[i + 1], c = joints[i + 2];
      const start = i === 0 ? a : (a+b)/2, end = i === 3 ? c : (b+c)/2;
      scute([[start,.98],[(a+b)/2,.50],[b,.36],[(b+c)/2,.50],[end,.98],[b,.98]]
        .map(([x,u]) => [x, u*side]),
      ["#635034","#715735","#7e613a","#8d6d40"][i],
      ["#8e7145","#947547","#a18351","#a98a51"][i]);
    }
  }
  // Pale plastron with alternating plates and a central seam.
  for (let i = 1; i < SHELL.length; i++) {
    const underside = ([x,w,h], u) => [x, .004 - h * Math.sqrt(1-u*u), w*u];
    for (const side of [-1, 1]) {
      shell.quad(underside(SHELL[i-1], .025*side), underside(SHELL[i-1], .78*side),
        underside(SHELL[i], .78*side), underside(SHELL[i], .025*side),
        i % 2 ? "#e3ca92" : "#cba870");
    }
  }
  const tail = [[-.735,-.039,0],[-.594,-.044,.057],[-.544,-.055,0],[-.594,-.044,-.057]];
  blade(shell, tail, [-.624,-.013,0], [-.626,-.065,0], "#72744c", "#a29b70");
  return shell.finish();
}

function makeAssets(T) {
  const head = meshBuilder(T);
  loft(head, [[-.125,-.027,.072,.075],[.025,-.012,.081,.088],[.15,.012,.115,.131],
    [.252,.013,.106,.109],[.310,.001,.081,.086],[.343,-.009,.047,.055]], 12,
  (band, ring) => band >= 3 && band <= 8 ? "#c1b384" :
    ["#7c8052","#8c8758","#686e49","#86865b"][(band + ring) % 4]);
  for (const side of [-1, 1]) {
    head.part(new T.IcosahedronGeometry(1, 1).scale(.033,.027,.013)
      .translate(.221,.053,.101*side), "#b4a771");
    head.part(new T.IcosahedronGeometry(1, 1).scale(.021,.018,.01)
      .translate(.227,.055,.112*side), "#171d1a");
    head.part(new T.IcosahedronGeometry(1, 0).scale(.006,.006,.004)
      .translate(.232,.063,.119*side), "#e8dfb5");
    head.quad([.245,-.031,.109*side],[.325,-.034,.057*side],[.324,-.042,.054*side],
      [.247,-.038,.106*side], "#4c5034");
  }

  const front = meshBuilder(T), rear = meshBuilder(T);
  blade(front, [[.116,0,.013],[.139,-.024,.158],[.040,-.054,.338],[-.103,-.081,.509],
    [-.209,-.096,.581],[-.240,-.105,.551],[-.221,-.085,.413],[-.152,-.059,.215],[-.108,0,.013]],
    [-.025,.024,.219], [-.038,-.067,.241], "#777e51", "#bcb184");
  blade(rear, [[.078,0,.019],[.04,-.014,.149],[-.071,-.038,.241],[-.14,-.049,.235],
    [-.159,-.05,.166],[-.126,-.03,.092],[-.066,0,.012]],
    [-.042,.022,.109], [-.066,-.045,.107], "#828053", "#b4a77c");

  return { material: modelMaterial(T), shell: shellGeometry(T), head: head.finish(),
    front: front.finish(), rear: rear.finish() };
}

// Local axes are +X forward, +Y up. Points ride the animated parts.
export function createTurtle(T) {
  if (!assets.has(T)) assets.set(T, makeAssets(T));
  const a = assets.get(T);
  const root = new T.Group();
  root.name = "푸른바다거북";
  function bodyPart(geometry, x, y, z) {
    const mesh = new T.Mesh(geometry, a.material);
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  bodyPart(a.shell, 0,0,0);
  const head = bodyPart(a.head, .52,-.017,0);
  const front = [-1,1].map(side => bodyPart(a.front,.236,-.04,side*.239));
  const rear = [-1,1].map(side => bodyPart(a.rear,-.448,-.061,side*.202));
  for (const mesh of [front[0], rear[0]]) mesh.scale.z = -1;
  const points = {
    head: marker(T, head, "head", .235,.056,0),
    flipper: marker(T, front[1], "flipper", -.085,-.039,.372),
    shell: marker(T, root, "shell", 0,.282,0),
  };

  function update(time, dt, { speed = 1, turn = 0, pitch = 0 } = {}) {
    const phase = ((bounded(time, 0, -1e6, 1e6) % 2.8) + 2.8) % 2.8;
    const effort = .64 + .36 * bounded(speed, 1, 0, 1);
    const beat = phase < 1.65 ? Math.sin(2*Math.PI*phase/1.65) * Math.sin(Math.PI*phase/1.65) ** .6 : 0;
    const bank = bounded(turn, 0, -1, 1);
    root.rotation.x = bank * -.21;
    root.rotation.z = bounded(pitch, 0, -.75, .75) + .04 * Math.sin(2*Math.PI*phase/2.8);
    head.rotation.z = .05 + .06 * beat;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      front[i].rotation.x = side * (.12 + effort * 1.04 * beat) - bank*.18;
      front[i].rotation.y = side * (-.14 + .16*beat);
      rear[i].rotation.x = side * (.14 + .13*beat);
      rear[i].rotation.y = side * (.04 - .10*beat);
    }
  }
  update(0,0);
  return { root, update, points };
}
