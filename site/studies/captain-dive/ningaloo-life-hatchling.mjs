// The young of the green turtle on the night beach: up to forty of them in one draw. Seen from above and small, front and back must be told
// apart at a glance: a broad head with two eyes, long front flippers that reach ahead, a dark shell that narrows to the tail, and a white border.
import { T, sculpt, skinMaterial, crowd, costOf, disposer, clamp } from "./ningaloo-life-shape.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";

const LOOK = paint.ningalooLife.hatchling;
// One long from beak to tail, nose +Z, its belly on the ground at y 0.
const LIFT = .062, SHELL = [[-.475, 0, .03, .03, .02], [-.40, 0, .115, .08, .04], [-.27, 0, .196, .13, .055], [-.10, 0, .232, .155, .06], [.04, 0, .216, .142, .058], [.135, 0, .15, .10, .05], [.175, 0, .085, .06, .04]];
const HEAD = [[.13, .02, .07, .055, .045], [.22, .022, .098, .085, .06], [.32, .026, .124, .104, .064], [.42, .02, .100, .078, .058], [.485, .006, .054, .038, .036], [.525, -.004, .022, .014, .016]];
const FRONT = [[.13, .0, .10], [.205, .008, .17], [.33, .012, .245], [.46, .010, .235], [.565, .002, .15], [.60, -.008, .055], [.555, -.008, .025], [.45, -.002, .075], [.31, 0, .075], [.20, 0, .02], [.135, 0, .02]];
const REAR = [[.09, -.005, -.27], [.165, -.004, -.262], [.25, -.010, -.31], [.285, -.014, -.385], [.255, -.016, -.445], [.185, -.014, -.45], [.12, -.01, -.385]];

let made;
function shape() {
  if (made) return made;
  const s = sculpt(), up = p => [p[0], p[1] + LIFT, p[2]], N = 10, still = [0, 0, 0, 0];
  // The shell: plates of two blues with a pale keel down the middle, white under it.
  s.body(SHELL.map(([z, y, w, h, l]) => [z, y + LIFT, w, h, l]), N, (i, j) => i > 4 ? LOOK.belly : i === 2 ? LOOK.keel : (i === 0 || i === 4) ? LOOK.shell : j % 2 ? LOOK.shell : LOOK.plate, still, { turn: 0 });
  // The white border all round it.
  const line = [...SHELL.map(([z, , w]) => [w, z]), ...SHELL.map(([z, , w]) => [-w, z]).reverse()], n = line.length;
  const wide = line.map(([x, z]) => { const cz = z + .12, l = Math.hypot(x, cz) || 1, out = .042; return up([x + x / l * out, -.004, z + cz / l * out]); });
  for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = up([line[i][0] * .97, .022, line[i][1]]), b = up([line[k][0] * .97, .022, line[k][1]]); s.face([a, wide[i], wide[k], b], LOOK.rim, still); s.face([up([line[i][0], -.02, line[i][1]]), wide[i], wide[k], up([line[k][0], -.02, line[k][1]])], LOOK.rim, still); }
  s.body(HEAD.map(([z, y, w, h, l]) => [z, y + LIFT + .012, w, h, l]), 8, (i, j) => i > 4 ? LOOK.belly : j > 3 ? LOOK.beak : (i === 0 || i === 4) ? LOOK.plate : LOOK.head, [3, 0, 0, 0], { turn: 0 });
  for (const side of [-1, 1]) {
    const lay = list => { const l = list.map(p => up([p[0] * side, p[1], p[2]])); return side < 0 ? l.reverse() : l; };
    s.limb(lay(FRONT), up([.36 * side, .014, .125]), { top: LOOK.limb, edge: LOOK.rim, inset: .77, thick: .016, skin: p => [1, clamp((Math.abs(p[0]) - .13) / .47, 0, 1), side, 0] });
    s.limb(lay(REAR), up([.185 * side, -.004, -.35]), { top: LOOK.limbLow, edge: LOOK.rim, inset: .74, thick: .012, skin: p => [2, clamp((-.26 - p[2]) / .2, 0, 1), side, 0] });
  }
  s.eyes([.100, LIFT + .076, .338], [.050, .062, .055], { segments: 14, rings: 4, skin: [6, 3, 0, 0], rim: LOOK.limb, rimSkin: [3, 0, 0, 0], out: [1, .6, .1] });
  return made = s.geometry();
}
// gait: how far through its stride, how much it walks, how much it swims, and how far its head is turned.
const MOVE = `
  float beat=gait.x,walk=gait.y,swim=gait.z,look=gait.w;
  if(abs(part-1.)<.4){vec3 at=vec3(side*.15,${LIFT},.09);vec3 q=p-at;
    float go=beat+(side>0.?0.:3.14159),row=sin(go)*walk,high=max(0.,cos(go))*walk;
    q.xz=spun(q.xz,-side*(.52*row-.06));q.y+=reach*.13*high+reach*(1.-walk)*(1.-swim)*-.02;
    q.xy=spun(q.xy,side*swim*(.62*sin(beat)+.10)*(.35+.65*reach));p=at+q;}
  if(abs(part-2.)<.4){vec3 at=vec3(side*.12,${LIFT},-.27);vec3 q=p-at;
    float go=beat+(side>0.?3.14159:0.);q.xz=spun(q.xz,side*(.46*sin(go)*walk+.10));q.y+=reach*.06*max(0.,cos(go))*walk+swim*reach*.05*sin(beat+1.);p=at+q;}
  if(abs(part-3.)<.4||abs(part-6.)<.4){vec3 at=vec3(0.,${LIFT},.15);vec3 q=p-at;q.xz=spun(q.xz,-look);way.xz=spun(way.xz,-look);q.y+=.03*abs(look)*q.z*3.;p=at+q;}
  // The whole body rocks from side to side over the flippers that carry it.
  float sway=sin(beat)*walk;p.xz=spun(p.xz,.085*sway);way.xz=spun(way.xz,.085*sway);p.y+=.018*abs(cos(beat))*walk+p.x*.10*cos(beat)*walk;`;

// { count, length }: how many, and how long one is (the captain's shoe is about .5). place(i, { x, y, z, turn, size, walk, swim, look, pace }) sets one of
// them: `turn` 0 looks to +Z and pi / 2 to +X; walk and swim are 0..1; look turns its head to its left; pace is how fast it goes, in units a second.
// The caller decides where they go: update(dt) only moves their limbs, as fast as they were said to go.
export function createHatchlings({ count = 1, length = .5 } = {}) {
  if (!Number.isInteger(count) || count < 1 || count > 60) throw RangeError("hatchling count: 1..60");
  const node = new T.Group(), g = shape().clone(), { mesh, own, put } = crowd(g, skinMaterial({ name: "hatchling", attributes: "attribute vec4 gait;", move: MOVE, aim: [1.05, 1.0, .86], roughness: .62 }), count, { names: { gait: 4 }, name: "hatchlings" });
  const list = Array.from({ length: count }, (_, i) => ({ x: 0, y: 0, z: 0, turn: 0, size: 1, walk: 1, swim: 0, look: 0, pace: .3, beat: i * 2.4 }));
  node.name = "새끼거북";
  node.add(mesh);
  function place(i, to) { const one = Object.assign(list[i], to); put(i, { ...one, size: one.size * length }); }
  // Until the caller says otherwise they stand in a loose bunch.
  const across = Math.ceil(Math.sqrt(count));
  for (let i = 0; i < count; i++) place(i, count === 1 ? {} : { x: ((i % across) - (across - 1) / 2) * length * 1.5 + length * .3 * Math.sin(i * 5.1), z: (Math.floor(i / across) - (across - 1) / 2) * length * 1.45 + length * .3 * Math.sin(i * 3.7), turn: .35 * Math.sin(i * 2.3) });
  function update(dt) {
    const step = Math.min(dt, .1);
    list.forEach((one, i) => {
      // One stride carries it about three quarters of its length.
      one.beat = (one.beat + step * (one.pace / (length * one.size) * 8.4 * one.walk + (3.4 + one.pace * 2) * one.swim)) % (Math.PI * 2);
      own.gait.setXYZW(i, one.beat, one.walk, one.swim, one.look);
    });
    own.gait.needsUpdate = true;
  }
  Object.assign(node.userData, { length, list, place, update, dispose: disposer(node), inspect: () => costOf(node) });
  // How many of them are drawn: those that have reached the sea can be left out.
  Object.defineProperty(node.userData, "count", { get: () => mesh.count, set: n => { mesh.count = clamp(n | 0, 0, count); } });
  update(0);
  return node;
}
