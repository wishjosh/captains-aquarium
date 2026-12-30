// A cloud of krill near the surface, what the whale sharks come for. Each is a small bent body with feelers, legs and a fan at its tail, much larger than it
// is so that a child can see what the cloud is made of. All of them are one draw; they drift and dart in the vertex shader.
import { T, sculpt, skinMaterial, costOf, clamp } from "./ningaloo-life-shape.mjs?v=kid64";
import { paint } from "./palette.mjs?v=kid64";

const LOOK = paint.ningalooLife.krill, { PI, sin, cos, sqrt } = Math;
// One long, nose +Z, bent down toward the tail.
const BODY = [[-.36, -.105, .026, .030, .026], [-.20, -.025, .062, .070, .060], [.02, .024, .090, .098, .088], [.22, .014, .082, .080, .078], [.34, -.004, .030, .032, .030]];
let made;
function shape() {
  if (made) return made;
  const s = sculpt(), still = [0, 0, 0, 0];
  s.body(BODY, 6, (i, j) => i === 1 ? LOOK.back : i < 3 ? j % 2 ? LOOK.body : LOOK.back : LOOK.light, still, { ends: [false, true] });
  for (const side of [-1, 1]) {
    s.face([[0, -.105, -.34], [.120 * side, -.150, -.48], [.020 * side, -.165, -.53]], LOOK.tail, [2, 1, side, 0]);
    s.face([[.018 * side, .0, .32], [.10 * side, .05, .56], [.026 * side, .012, .34]], LOOK.leg, [1, .3, side, 0]);
  }
  for (const [z, d] of [[.17, 0], [.06, .33], [-.05, .66]]) s.face([[0, -.045, z + .045], [0, -.045, z - .045], [0, -.200, z - .035]], LOOK.leg, p => [1, p[1] < -.1 ? 1 : 0, 0, d]);
  s.eyes([.066, .042, .285], [.048, .056, .054], { across: 9, down: 5, skin: [6, 0, 0, 0] });
  return made = s.geometry();
}
// home: where each belongs in the cloud, within one; mood: its own time, size, turn and quickness.
const MOVE = `
  if(abs(part-1.)<.4)p.z+=reach*.06*sin(time*13.+skin.w*6.283+mood.x*9.);
  if(abs(part-2.)<.4)p.y+=.03*sin(time*9.+mood.x*9.);
  p.y+=.03*sin(time*9.+mood.x*9.+p.z*5.);
  float t=time*(.35+.3*mood.w)+mood.x*6.283,dart=pow(max(0.,sin(t*1.7+mood.z)),12.);
  vec3 at=home+vec3(sin(t)*.10,sin(t*1.3+mood.z)*.12,cos(t*.9)*.10)+vec3(sin(mood.z),.3,cos(mood.z))*.12*dart;
  // The cloud turns slowly about its middle, and what is swallowed goes to the mouth and is gone.
  at.xz=spun(at.xz,time*.12);at*=cloud*(1.-.45*tight);
  float late=clamp(pull*1.8-mood.x*.8,0.,1.);at=mix(at,mouth,late*late);
  float size=each*(.72+.56*mood.y)*(1.-smoothstep(.72,1.,late)),face=mood.z+.5*sin(t*.8)+time*-.12,lean=.35*sin(t*1.1+mood.y*6.)-.9*dart*.4;
  p.yz=spun(p.yz,lean);way.yz=spun(way.yz,lean);p.xz=spun(p.xz,-face);way.xz=spun(way.xz,-face);
  p=p*size+at;`;

// { count, wide, high, each }: how many, how large the cloud is across and up, and how long one is. The node's place is the middle of the cloud.
// update(dt, { tight, pull, mouth }): tight 0..1 draws the cloud together; pull 0..1 draws them into `mouth` ([x, y, z] from the node), the last at 1.
export function createKrill({ count = 80, wide = 5, high = 1.8, each = .44 } = {}) {
  if (!Number.isInteger(count) || count < 1 || count > 240) throw RangeError("krill count: 1..240");
  const uniforms = { time: { value: 0 }, each: { value: each }, tight: { value: 0 }, pull: { value: 0 }, cloud: { value: new T.Vector3(wide / 2, high / 2, wide / 2) }, mouth: { value: new T.Vector3() } }, g = new T.InstancedBufferGeometry(), from = shape(), home = [], mood = [];
  for (const key in from.attributes) g.setAttribute(key, from.attributes[key]);
  g.setIndex(from.index);
  g.instanceCount = count;
  const wild = n => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < count; i++) {
    // Even through the cloud, a little thicker in the middle.
    const up = 1 - 2 * (i + .5) / count, a = i * 2.39996, r = Math.pow(wild(i), .42), flat = sqrt(1 - up * up);
    home.push(r * flat * cos(a), r * up, r * flat * sin(a));
    mood.push(wild(i + .3), wild(i + .6), wild(i + .9) * 2 * PI, wild(i + 1.2));
  }
  g.setAttribute("home", new T.InstancedBufferAttribute(new Float32Array(home), 3));
  g.setAttribute("mood", new T.InstancedBufferAttribute(new Float32Array(mood), 4));
  g.boundingSphere = new T.Sphere(new T.Vector3(), wide);
  g.boundingBox = new T.Box3(new T.Vector3(-wide / 2, -high / 2, -wide / 2), new T.Vector3(wide / 2, high / 2, wide / 2));
  const node = new T.Group(), mesh = new T.Mesh(g, skinMaterial({ name: "krill", uniforms, attributes: "attribute vec3 home;attribute vec4 mood;", move: MOVE, aim: [1.5, .2, 1.15], roughness: .6 }));
  mesh.name = "krill";
  mesh.frustumCulled = false;
  node.name = "크릴 떼";
  node.add(mesh);
  function update(dt, { tight = 0, pull = 0, mouth } = {}) {
    const step = Math.min(dt, .1);
    uniforms.time.value += step;
    uniforms.tight.value += (clamp(tight, 0, 1) - uniforms.tight.value) * (1 - Math.exp(-3 * step));
    uniforms.pull.value = clamp(pull, 0, 1);
    if (mouth) uniforms.mouth.value.fromArray(mouth);
  }
  // `from` belongs to every cloud: only what is this one's own is given back.
  Object.assign(node.userData, { count, wide, high, update, dispose: () => { mesh.material.dispose(); for (const key of ["home", "mood"]) g.deleteAttribute(key); }, inspect: () => ({ draws: 1, triangles: g.index.count / 3 * count }) });
  update(0);
  return node;
}
