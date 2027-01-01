// A dugong grazing in the shallow lagoon: a round body with no back fin, two paddles, a tail like a whale's with a notch in it, and a broad snout bent
// down to the sea grass (Australian Museum; see ningaloo-attribution.md). One mesh, one draw. Its eyes are drawn larger than they are, as all eyes here.
import { T, sculpt, skinMaterial, costOf, clamp, between } from "./ningaloo-life-shape.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

const LOOK = paint.ningalooLife.dugong, { PI, sin, cos, max } = Math;
// One long from snout to tail, nose +Z. [z, middle height, half width, up, down, squareness].
const BODY = [[-.425, .002, .016, .020, .020], [-.36, .002, .030, .036, .034], [-.27, 0, .058, .062, .056], [-.15, 0, .097, .096, .086], [-.01, 0, .126, .122, .110], [.12, 0, .131, .126, .116], [.225, .001, .112, .110, .104], [.29, .004, .094, .096, .090]];
const HEAD = [[.285, .004, .094, .096, .090], [.35, .004, .088, .090, .088], [.405, -.006, .080, .076, .086, .9], [.45, -.026, .074, .058, .080, .8], [.480, -.046, .072, .044, .068, .72], [.497, -.060, .064, .034, .048, .7]];
const FLUKE = [[.0, .004, -.355], [.030, .004, -.372], [.085, .004, -.405], [.150, .002, -.455], [.176, 0, -.492], [.150, 0, -.495], [.080, 0, -.478], [.026, 0, -.468], [0, 0, -.452]];
const PADDLE = [[.098, -.052, .235], [.140, -.066, .222], [.190, -.086, .172], [.218, -.100, .112], [.214, -.104, .078], [.186, -.096, .070], [.148, -.080, .098], [.112, -.066, .150], [.096, -.056, .185]];

let made;
function shape() {
  if (made) return made;
  const s = sculpt(), N = 12, still = [0, 0, 0, 0], face = [3, 0, 0, 0];
  // Side 0 is at the right, 2 and 3 are the back, from 6 on it is below.
  s.body(BODY, N, i => i > 7 && i < 10 ? LOOK.belly : i > 5 ? LOOK.low : i === 0 || i === 5 ? LOOK.side : LOOK.back, still, { ends: [true, false] });
  s.body(HEAD, N, (i, j) => j > 3 ? LOOK.lip : j > 2 ? LOOK.snout : i > 5 ? LOOK.low : i === 0 || i === 5 ? LOOK.side : LOOK.head, face, { ends: [false, true] });
  for (const side of [-1, 1]) {
    const lay = list => { const l = list.map(p => [p[0] * side, p[1], p[2]]); return side < 0 ? l.reverse() : l; };
    s.limb(lay(FLUKE), [.062 * side, .004, -.435], { top: LOOK.limb, edge: LOOK.back, under: LOOK.limbLow, inset: .7, thick: .012, skin: p => [2, clamp((-.355 - p[2]) / .14, 0, 1), side, 0] });
    s.limb(lay(PADDLE), [.155 * side, -.076, .150], { top: LOOK.limb, edge: LOOK.side, under: LOOK.limbLow, inset: .74, thick: .013, skin: p => [1, clamp((Math.abs(p[0]) - .096) / .12, 0, 1), side, 0] });
    // The nostrils lie on top of the snout; the mouth is a short line low on its flat end.
    s.part(new T.CircleGeometry(1, 7), LOOK.nose, new T.Matrix4().makeRotationX(-.98).premultiply(new T.Matrix4().makeTranslation(.022 * side, .0195, .4685)).multiply(new T.Matrix4().makeScale(.0115, .0085, 1)), face);
    const line = [[.0, -.0875, .4995], [.020, -.0860, .4995], [.038, -.0800, .4995]];
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]].map(p => [p[0] * side, p[1], p[2]]), w = i === 2 ? .0032 : .0040; s.face([[a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]]], LOOK.mouth, face); }
  }
  s.eyes([.079, .036, .372], [.018, .027, .025], { segments: 18, skin: [6, 3, 0, 0], rim: between(LOOK.back, LOOK.nose, .3), rimSkin: face, out: [1, .45, .3] });
  return made = s.geometry();
}
// go: the beat, how hard the tail works, how much it grazes, and where its snout has wandered to.
const MOVE = `
  float beat=go.x,work=go.y,graze=go.z,tilt=go.w;
  if(abs(part-1.)<.4){vec3 at=vec3(side*.096,-.054,.21);vec3 q=p-at;float step=sin(beat*.5+(side>0.?0.:3.14159));
    q.xy=spun(q.xy,side*(.10*sin(beat*.5+.8)*work-.34*graze));q.xz=spun(q.xz,side*(.16-.30*step*graze));p=at+q;}
  if(abs(part-2.)<.4){float bend=.42*work*cos(beat-1.5);vec3 q=p-vec3(0.,.003,-.36);q.yz=spun(q.yz,bend);p=q+vec3(0.,.003,-.36);}
  // The neck bends as a whole, from the shoulders to behind the eyes.
  if(part<.5||part>2.5){vec3 at=vec3(0.,-.02,.21);vec3 q=p-at;float bent=smoothstep(.10,.34,rest.z),down=(.52*graze+.05*sin(beat*.5))*bent;
    q.yz=spun(q.yz,down);way.yz=spun(way.yz,down);q.xz=spun(q.xz,-tilt*bent);way.xz=spun(way.xz,-tilt*bent);p=at+q;}
  // The hind half swings up and down, more toward the tail.
  {float far=clamp((.12-p.z)/.6,0.,1.);p.y+=far*far*(.115*work*sin(beat)+.07*graze);p.y+=.006*work*sin(beat+2.6);}`;

// { long }: 5.2 is a grown one, about three metres beside the captain. y 0 is the middle of its body; its belly is `userData.low` under that.
// update(dt, { graze, pace }): 0 swims, 1 has its snout in the sea grass and walks on its paddles; the caller moves and tilts it.
export function createDugong({ long = 5.2 } = {}) {
  const go = { value: new T.Vector4() }, node = new T.Group(), mesh = new T.Mesh(shape(), skinMaterial({ name: "dugong", uniforms: { go }, move: MOVE, aim: [1.7, .16, .95], roughness: .78 }));
  mesh.name = "dugong";
  mesh.scale.setScalar(long);
  node.name = "듀공";
  node.add(mesh);
  let time = 0, beat = 0, now = 0;
  function update(dt, { graze = 0, pace = 1 } = {}) {
    const step = Math.min(dt, .1);
    time += step;
    now += (clamp(graze, 0, 1) - now) * (1 - Math.exp(-2.2 * step));
    beat += step * (2.1 * pace * (1 - now) + 1.3 * now);
    go.value.set(beat, (1 - now * .84) * clamp(.35 + .65 * pace, 0, 1.2), now, now * .16 * sin(time * .7) + (1 - now) * .05 * sin(time * .4));
    // Head down to the grass.
    mesh.rotation.x = .20 * now + .02 * sin(beat);
  }
  Object.assign(node.userData, { long, low: .118 * long, update, dispose: () => mesh.material.dispose(), inspect: () => costOf(node) });
  update(0);
  return node;
}
