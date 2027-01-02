// The golden ghost crab of this coast (Ocypode convexa) at the mouth of its burrow: a golden shell, eyes on tall stalks, one claw larger than the
// other, eight legs that carry it sideways. One mesh, one draw, with the burrow and the heap of sand it has thrown out.
import { T, sculpt, skinMaterial, costOf, clamp, ease } from "./ningaloo-life-shape.mjs?v=kid78";
import { paint } from "./palette.mjs?v=kid78";

const LOOK = paint.ningalooLife.crab, { PI, sin, cos, abs, max } = Math;
// Its shell is one wide; it faces +Z and stands on y 0.
const SHELL = [[-.30, .36, .30, .07, .10, .62], [-.20, .37, .42, .15, .15, .62], [.02, .38, .50, .19, .17, .62], [.20, .38, .48, .16, .16, .62], [.30, .37, .42, .08, .11, .62]];
const LEGS = [[.17, .74, .60, 1.02, .52], [.05, .84, .64, 1.20, .16], [-.08, .84, .62, 1.18, -.26], [-.19, .70, .56, .98, -.62]];

let made = {};
function shape(hole) {
  if (made[hole]) return made[hole];
  const s = sculpt(), still = [0, 0, 0, 0];
  s.body(SHELL, 10, (i, j, m) => i > 4 ? LOOK.belly : j === 1 && (i === 1 || i === 3) ? LOOK.mark : i === 0 || i === 4 ? LOOK.shell : LOOK.shellTop, still, { turn: 0 });
  for (const side of [-1, 1]) {
    LEGS.forEach(([z, kx, ky, fx, fz], i) => {
      const beat = (i % 2 ? .5 : 0) + (side > 0 ? .25 : 0) + i * .06, at = reach => [1, reach, side, beat], knee = [kx * side, ky, z + (fz - z) * .45], shin = [(kx + (fx - kx) * .62) * side, ky * .34, z + (fz - z) * .82];
      s.stick([.40 * side, .35, z], knee, .055, .066, LOOK.leg, at(0), at(.45));
      s.stick(knee, shin, .062, .040, LOOK.shell, at(.45), at(.8));
      s.stick(shin, [fx * side, 0, fz], .038, .008, LOOK.legLow, at(.8), at(1));
    });
    // The claws: the one on its right is the larger.
    const big = side < 0 ? 1.28 : .86, claw = [2, 0, side, 0], hand = [.40 * side, .30, .60], w = .17 * big;
    s.stick([.42 * side, .34, .22], [.66 * side, .30, .40], .06, .072, LOOK.leg, claw);
    s.stick([.66 * side, .30, .40], [.50 * side, .30, .56], .07, .08 * big, LOOK.shell, claw);
    s.part(new T.IcosahedronGeometry(1, 1), LOOK.claw, new T.Matrix4().makeRotationY(-side * .75).premultiply(new T.Matrix4().makeTranslation(...hand)).multiply(new T.Matrix4().makeScale(w * .62, w * .80, w)), claw);
    const tip = (x, y, z) => [hand[0] - side * x * w, hand[1] + y * w, hand[2] + z * w];
    s.stick(tip(.45, .28, .50), tip(1.55, .30, 1.35), .052 * big, .010, LOOK.clawTip, claw);
    s.stick(tip(.55, -.30, .45), tip(1.60, -.02, 1.22), .056 * big, .010, LOOK.clawTip, claw);
    s.stick([.17 * side, .44, .27], [.20 * side, .74, .33], .038, .046, LOOK.stalk, [3, 0, side, 0], [3, 1, side, 0], 6);
  }
  s.eyes([.205, .82, .335], [.098, .138, .098], { across: 14, down: 10, skin: [6, 1, 0, 0] });
  if (hole) {
    // The burrow: a dark mouth, a lip, and a low heap at one side.
    const N = 14, at = (i, r, y) => { const a = i / N * 2 * PI, k = 1 + .06 * sin(i * 4.1); return [r * k * cos(a), y, r * k * sin(a)]; }, ground = [8, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      s.face([[0, .008, 0], at(i + 1, .40, .008), at(i, .40, .008)], LOOK.holeDeep, ground);
      s.face([at(i, .40, .008), at(i + 1, .40, .008), at(i + 1, .54, .03), at(i, .54, .03)], LOOK.hole, ground);
      s.face([at(i, .54, .03), at(i + 1, .54, .03), at(i + 1, .66, .07), at(i, .66, .07)], LOOK.heap, ground);
      s.face([at(i, .66, .07), at(i + 1, .66, .07), at(i + 1, .92, .0), at(i, .92, .0)], LOOK.heap, ground);
    }
  }
  return made[hole] = s.geometry();
}
// go: its step, how fast it walks, how deep it is in the burrow, how far it stands beside it. bold: its claws and eyes up.
const MOVE = `
  float hide=go.z,sink=smoothstep(.42,1.,hide);
  if(part<7.){
    if(abs(part-1.)<.4){float t=6.28318*(go.x+skin.w);p.y+=reach*.16*max(0.,sin(t))*go.y;p.x+=reach*.17*cos(t)*go.y;p.x*=1.-.42*sink;p.y+=reach*.5*sink;}
    if(abs(part-2.)<.4){vec3 at=vec3(side*.42,.33,.24);vec3 q=p-at;q.yz=spun(q.yz,.55*bold.x+.06*sin(bold.y+side));p=at+q;}
    if(abs(part-3.)<.4||abs(part-6.)<.4){vec3 at=vec3(0.,.44,.27);vec3 q=p-at;float lean=-.05*sin(bold.y*.7)-1.0*smoothstep(.80,1.,hide);q.yz=spun(q.yz,lean);way.yz=spun(way.yz,lean);p=at+q;}
    p.y+=.02*sin(12.56*go.x)*go.y;p.xz*=1.-.22*sink;p.x+=go.w;p.y-=1.06*sink;
  }`;

// { size }: how wide its shell is; at .4 it can still be seen on a phone (a real one would be a tenth of the captain's height). { hole: false } leaves the
// burrow out. The middle of the burrow is the node's place. update(dt, { hide, walk, bold }): with hide 0 it stands beside its burrow, by .4 it is over it,
// and at 1 it is gone; walk 0..1 moves its legs; bold 0..1 lifts its claws.
export function createCrab({ size = .4, hole = true, beside = 1.12 } = {}) {
  const uniforms = { go: { value: new T.Vector4() }, bold: { value: new T.Vector2() } }, node = new T.Group();
  // What is under the sand is not drawn, whatever lies there.
  const mesh = new T.Mesh(shape(!!hole), skinMaterial({ name: "crab", uniforms, move: MOVE + "vUp=p.y;", varying: "varying float vUp;", paint: "if(vUp<-.001)discard;", aim: [.75, .30, .92], roughness: .66 }));
  mesh.name = "crab";
  mesh.scale.setScalar(size);
  node.name = "황금유령게";
  node.add(mesh);
  let time = 0, step = 0, was = 0, up = 0;
  function update(dt, { hide = 0, walk = 0, bold = 0 } = {}) {
    const t = Math.min(dt, .1), h = clamp(hide, 0, 1), x = hole ? beside * (1 - ease(0, .42, h)) : 0, last = hole ? beside * (1 - ease(0, .42, was)) : 0, gone = t ? abs(x - last) / t : 0;
    time += t;
    was = h;
    const legs = clamp(walk + gone * .5, 0, 1);
    step = (step + t * 2.6 * legs) % 1;
    up += (clamp(bold, 0, 1) - up) * (1 - Math.exp(-8 * t));
    uniforms.go.value.set(step, legs, h, x);
    uniforms.bold.value.set(up, time * 1.7);
    // Where the crab itself is now beside the burrow, for his meeting it.
    node.userData.at = x * size;
  }
  Object.assign(node.userData, { size, at: 0, update, dispose: () => mesh.material.dispose(), inspect: () => costOf(node) });
  update(0);
  return node;
}
