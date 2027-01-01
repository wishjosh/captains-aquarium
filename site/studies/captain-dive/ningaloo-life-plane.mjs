// The small plane that looks for the great shadows from the air: a wing above the cabin, so that those inside can look down, a strut on each side, three
// wheels, one propeller. No letters and no signs on it. One mesh, one draw.
import { T, sculpt, skinMaterial, costOf } from "./ningaloo-life-shape.mjs?v=kid76";
import { paint } from "./palette.mjs?v=kid76";

const LOOK = paint.ningalooLife.plane, { PI, sin } = Math;
// One long, nose +Z, its wings 1.25 across. [z, middle height, half width, up, down, squareness].
const BODY = [[-.50, .034, .009, .022, .014], [-.30, .014, .033, .044, .038, .85], [-.10, 0, .062, .070, .068, .7], [.08, 0, .068, .072, .076, .65], [.21, -.012, .065, .052, .064, .65], [.36, -.020, .054, .040, .050, .7], [.415, -.022, .034, .026, .032, .8]];
const CABIN = [[-.13, .052, .034, .016, .01, .7], [-.05, .060, .056, .058, .01, .6], [.11, .060, .058, .058, .01, .6], [.215, .038, .054, .006, .01, .6]];

let made;
function shape() {
  if (made) return made;
  const s = sculpt(), still = [0, 0, 0, 0];
  s.body(BODY, 10, i => i > 4 ? LOOK.low : LOOK.body, still, { turn: 0 });
  s.body(CABIN, 8, (i, j) => i > 3 ? LOOK.body : j === 0 ? LOOK.body : LOOK.window, still, { turn: 0 });
  // The wing in one piece over the cabin, its tips in the colour of the belly.
  const wing = [[.36, .168], [.60, .150], [.625, .118], [.615, .048], [.36, .022]], y = .122;
  for (const side of [-1, 1]) {
    const lay = list => { const l = list.map(([x, z, h = y]) => [x * side, h + x * .025, z]); return side < 0 ? l.reverse() : l; };
    s.limb(lay([[0, .168], [.53, .156], [.53, .032], [0, .022]]), [.26 * side, y + .006, .10], { top: LOOK.wing, edge: LOOK.wing, under: LOOK.wingLow, inset: .8, thick: .012 });
    s.limb(lay([[.53, .156], [.60, .150], [.625, .118], [.615, .048], [.53, .032]]), [.58 * side, y + .015, .098], { top: LOOK.tip, edge: LOOK.tip, under: LOOK.tip, inset: .7, thick: .010 });
    s.stick([.060 * side, -.050, .085], [.31 * side, y - .002, .092], .0075, .0065, LOOK.strut);
    // The small wings of the tail.
    s.limb(lay([[.006, -.385, .040], [.185, -.425, .040], [.205, -.470, .040], [.19, -.50, .040], [.006, -.497, .040]]), [.10 * side, .044, -.45], { top: LOOK.wing, edge: LOOK.tip, under: LOOK.wingLow, inset: .8, thick: .007 });
    s.stick([.045 * side, -.06, .06], [.115 * side, -.135, .045], .0085, .0075, LOOK.strut);
    s.part(new T.CylinderGeometry(.027, .027, .020, 9), LOOK.wheel, new T.Matrix4().makeRotationZ(PI / 2).premultiply(new T.Matrix4().makeTranslation(.122 * side, -.142, .045)), still);
    // The tail fin, a side at a time.
    const x = .008 * side, fin = [[x, .045, -.33], [x, .085, -.40], [x * .5, .215, -.485], [x * .5, .215, -.535], [x, .04, -.505]], on = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), tip = [on(fin[1], fin[2], .66), fin[2], fin[3], on(fin[4], fin[3], .78)];
    s.face(side < 0 ? fin.reverse() : fin, LOOK.wing, still);
    s.face((side < 0 ? tip.reverse() : tip).map(p => [p[0] * 1.35 + .001 * side, p[1], p[2]]), LOOK.tip, still);
  }
  s.stick([0, -.06, .34], [0, -.135, .355], .0085, .0075, LOOK.strut);
  s.part(new T.CylinderGeometry(.024, .024, .018, 9), LOOK.wheel, new T.Matrix4().makeRotationZ(PI / 2).premultiply(new T.Matrix4().makeTranslation(0, -.144, .356)), still);
  // The propeller turns about its own middle.
  s.part(new T.ConeGeometry(.030, .055, 8), LOOK.spinner, new T.Matrix4().makeRotationX(PI / 2).premultiply(new T.Matrix4().makeTranslation(0, -.022, .443)), [5, 0, 0, 0]);
  for (const side of [-1, 1]) s.limb([[.012, .008], [.010, .125], [-.004, .130], [-.014, .06], [-.010, .008]].map(([x, h]) => [x * side, -.022 + h * side, .436 + x * .3]), [0, -.022 + .07 * side, .436], { top: LOOK.blade, edge: LOOK.blade, inset: .6, thick: .003, skin: [5, 1, 0, 0] });
  return made = s.geometry();
}
// { span }: how wide its wings are. y 0 is the middle of its body; on the ground it stands userData.stand above it. update(dt, { spin, sway }): spin 0..1
// turns the propeller, sway 0..1 rocks it as the wind does. The caller flies it and leans it into its turns.
export function createPlane({ span = 9 } = {}) {
  const turn = { value: 0 }, node = new T.Group(), mesh = new T.Mesh(shape(), skinMaterial({ name: "plane", uniforms: { turn }, move: "if(abs(part-5.)<.4){vec3 q=p-vec3(0.,-.022,0.);q.xy=spun(q.xy,turn);p=q+vec3(0.,-.022,0.);}", roughness: .6 }));
  mesh.name = "plane";
  mesh.scale.setScalar(span / 1.25);
  node.name = "비행기";
  node.add(mesh);
  let time = 0;
  function update(dt, { spin = 1, sway = 1 } = {}) {
    const step = Math.min(dt, .1);
    time += step;
    turn.value = (turn.value + step * 23 * spin) % (2 * PI);
    mesh.rotation.set(sway * .012 * sin(time * .9), 0, sway * .03 * sin(time * .7));
    mesh.position.y = sway * span * .006 * sin(time * 1.1);
  }
  Object.assign(node.userData, { span, stand: .168 * span / 1.25, update, dispose: () => mesh.material.dispose(), inspect: () => costOf(node) });
  update(0);
  return node;
}
