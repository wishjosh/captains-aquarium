// A humpback passing at the edge of the deep: long pale flippers, a third of its body, with bumps along the front edge; knobs on its head; furrows from the
// chin to the belly; a low fin far back (sources in ningaloo-attribution.md). The body is the whale of Quaternius (CC0) with its flippers and tail drawn out.
// One mesh, one draw.
import { T, sculpt, skinMaterial, costOf, clamp, mix, ease } from "./ningaloo-life-shape.mjs?v=kid71";
import { points, back, jaw } from "./ningaloo-life-whale-shape.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

const LOOK = paint.ningalooLife.humpback, { PI, sin, cos, abs, sign, hypot } = Math;
const ROOT = [.070, -.070, .205], WAY = [[0, 0], [-.10, 0], [-.20, .030], [-.30, .055], [-.37, .075], [-.45, .100], [-.50, .110]];
const raise = z => { for (let i = 1; i < WAY.length; i++) if (z > WAY[i][0]) return mix(WAY[i][1], WAY[i - 1][1], clamp((z - WAY[i][0]) / (WAY[i - 1][0] - WAY[i][0]), 0, 1)); return WAY.at(-1)[1]; };

let made;
function shape() {
  if (made) return made;
  const s = sculpt(), limb = [], all = [];
  for (let i = 0; i < points.length; i += 3) {
    let [x, y, z] = [points[i] / 1e4, points[i + 1] / 1e4, points[i + 2] / 1e4];
    const side = sign(x), wing = abs(x) > .1 && y < -.09 && z > .07;
    if (wing) {
      // The flippers: longer, narrower, and held out from the side.
      const d = [abs(x) - ROOT[0], y - ROOT[1], z - ROOT[2]], far = hypot(...d), k = 1 + .62 * clamp(far / .22, 0, 1), a = .52;
      x = side * (ROOT[0] + k * (d[0] * cos(a) - d[1] * sin(a))); y = ROOT[1] + k * (d[1] * cos(a) + d[0] * sin(a)); z = ROOT[2] + k * d[2] * .92;
      limb.push(clamp(far * k / .34, .12, 1));
    } else limb.push(0);
    // The tail is straight behind the body, and its flukes are broad.
    all.push([x * (1 + .55 * ease(-.385, -.43, z)), y + raise(z), z]);
  }
  // How high (or low) its body is at a place, seen straight from above or from below.
  const level = (x, z, pick, from) => { let best = from; for (const list of [back, jaw]) for (let i = 0; i < list.length; i += 3) { const [a, b, c] = [all[list[i]], all[list[i + 1]], all[list[i + 2]]], area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (abs(area) < 1e-9) continue; const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area; if (u >= 0 && v >= 0 && u + v <= 1) best = pick(best, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); } return best; };
  const top = (x, z) => level(x, z, Math.max, -1);
  // The way round the belly from its middle line, which the furrows are drawn by: they run along the body at even steps.
  const round = all.map(([x, y, z]) => abs(x) + Math.max(0, y - level(.0005, clamp(z, -.2, .47), Math.min, 1)));
  const lay = (list, low) => {
    for (let i = 0; i < list.length; i += 3) {
      const ids = [list[i], list[i + 1], list[i + 2]], face = ids.map(j => all[j]), wing = ids.some(j => limb[j] > 0), [a, b, c] = face.map(p => new T.Vector3(...p)), n = b.sub(a).cross(c.sub(a)).normalize(), z = (face[0][2] + face[1][2] + face[2][2]) / 3, x = face[0][0] + face[1][0] + face[2][0];
      const under = n.y < -.3, pale = low || !wing && under && z > -.16 && z < .4, tail = z < -.385;
      const colour = wing ? n.y > .4 ? LOOK.limb : LOOK.limbLow : pale ? LOOK.belly : tail ? under ? LOOK.edge : LOOK.limb : n.y > .55 ? LOOK.back : n.y > -.05 ? LOOK.side : LOOK.light;
      const lined = pale && !wing;
      let k = 0;
      s.face(face, colour, () => { const j = ids[k++]; return [wing ? 1 : 0, lined ? round[j] : limb[j], sign(x), lined ? 1 : 0]; });
    }
  };
  lay(back, false); lay(jaw, true);
  const knob = (at, r, colour, skin = [0, 0, 0, 0]) => s.part(new T.IcosahedronGeometry(r, 0), colour, new T.Matrix4().makeTranslation(...at), skin);
  for (const z of [.455, .415, .375]) knob([0, top(.0005, z), z], .0072, LOOK.knob);
  for (const side of [-1, 1]) {
    for (const [x, z] of [[.030, .445], [.036, .405], [.040, .365], [.044, .325]]) knob([x * side, top(x * side, z), z], .0068, LOOK.knob);
    // Along the front edge of the flipper: the corners that lie furthest ahead, from the shoulder to the tip.
    const lead = all.map((p, i) => [p, limb[i]]).filter(([p, r]) => r > .2 && p[0] * side > 0), rows = [.28, .40, .52, .64, .76, .88];
    for (const at of rows) { const near = lead.map(([p, r]) => [p, abs(r - at) * .9 - p[2] * 2.6]).sort((a, b) => a[1] - b[1])[0][0], r = lead.find(([p]) => p === near)[1]; knob(near, .0088 - .004 * at, LOOK.limbLow, [1, r, side, 0]); }
  }
  s.eyes([.0785, -.016, .302], [.0135, .0205, .0195], { segments: 18, skin: [6, 0, 0, 0], rim: LOOK.back });
  return made = s.geometry();
}
const MOVE = `
  float beat=go.x,work=go.y,open=go.z;
  if(abs(part-1.)<.4){vec3 at=vec3(side*${ROOT[0]},${ROOT[1]},${ROOT[2].toFixed(3)});vec3 q=p-at;float free=smoothstep(0.,.3,reach);
    q.xy=spun(q.xy,side*free*(.12*sin(beat*.5)+.55*open));q.xz=spun(q.xz,side*free*(.10*sin(beat*.5+1.)-.30*open));q.y+=reach*reach*.03*sin(beat*.5-.9);p=at+q;}
  // From the middle back it swings up and down; the flukes come last.
  {float far=clamp((.10-p.z)/.6,0.,1.),swing=far*far*.15*work*sin(beat),turn=far*.42*work*cos(beat-.5);
    if(p.z<-.36){vec3 q=p-vec3(0.,${raise(-.4).toFixed(3)}-.09,-.37);q.yz=spun(q.yz,.55*work*cos(beat-1.4));p=q+vec3(0.,${raise(-.4).toFixed(3)}-.09,-.37);}
    p.y+=swing+.004*turn;p.y+=.10*bend*(p.z*p.z*4.-.35);}`;
const PAINT = `if(vSkin.w>.5){float along=reach*58.+.5,g=abs(fract(along)-.5),w=max(fwidth(along),.02);
  col=mix(col,furrow,.8*(1.-smoothstep(.10,.10+w,g))*smoothstep(-.10,-.02,r.z)*(1.-smoothstep(.44,.47,r.z))*(1.-smoothstep(-.045,-.020,r.y)));}
  // Its white stays white where only the light from the sea reaches it.
  if(part<4.)col*=1.+.26*smoothstep(.72,.90,vTint.r);`;

// { long }: 24 beside the whale shark's 18. The node's place is the middle of its body. update(dt, { pace, breach }): breach 0..1 is the way through one
// leap: it rises from the deep nose first, turns in the air and falls on its back; at 0 and at 1 it swims. The sea's surface has to lie userData.surface
// above the node for that. userData.out says how far it is out of the water now, 0..1, and userData.fell is true while it falls back in, for the spray.
export function createHumpback({ long = 24 } = {}) {
  const uniforms = { go: { value: new T.Vector3() }, bend: { value: 0 }, furrow: { value: new T.Color(LOOK.groove) } }, node = new T.Group(), body = new T.Group();
  const mesh = new T.Mesh(shape(), skinMaterial({ name: "humpback", uniforms, move: MOVE, paint: PAINT, aim: [1.2, .12, .70], roughness: .72 }));
  mesh.name = "humpback";
  mesh.scale.setScalar(long);
  mesh.frustumCulled = false;
  node.name = "혹등고래";
  body.rotation.order = "YXZ";
  body.add(mesh);
  node.add(body);
  let beat = 0;
  function update(dt, { pace = 1, breach = 0 } = {}) {
    const step = Math.min(dt, .1), b = clamp(breach, 0, 1), up = ease(.02, .30, b), over = ease(.46, .80, b), air = sin(PI * clamp((b - .10) / .72, 0, 1));
    beat += step * (1.25 * pace + 3.2 * up * (1 - ease(.2, .4, b)));
    uniforms.go.value.set(beat, .42 + .4 * clamp(pace, 0, 1.4) + .5 * up * (1 - over), air);
    uniforms.bend.value = -.5 * up * (1 - over) * ease(.2, .45, b);
    body.position.y = long * (.31 * air - .10 * sin(PI * ease(.80, 1, b)));
    body.rotation.x = -1.12 * up * (1 - over) - .10 * sin(PI * ease(.78, 1, b)) + .015 * sin(beat);
    // It turns on its long side as it falls, and rights itself under the water.
    body.rotation.z = 2.3 * ease(.30, .78, b) * (1 - ease(.84, 1, b));
    node.userData.out = clamp((air - .28) / .72, 0, 1);
    node.userData.fell = b > .60 && b < .86;
  }
  Object.assign(node.userData, { long, surface: .13 * long, out: 0, fell: false, update, dispose: () => mesh.material.dispose(), inspect: () => costOf(node) });
  update(0);
  return node;
}
