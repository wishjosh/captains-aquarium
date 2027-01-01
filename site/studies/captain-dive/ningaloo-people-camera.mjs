// Joey's camera on its strap. It hangs before the chest and rises to the eye, and the strap follows it: one small mesh whose corners are set again each time.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid74";

const LOOK = paint.ningalooPeople.camera, mix = (a, b, t) => a + (b - a) * t;
const BODY = [.128, .078, .040], STEPS = 7, WIDE = .0085;
// In the measure of the wearer, 1 tall: where it hangs, and where it is held to the eye.
const LOW = [0, .528, .128], HIGH = [0, .780, .200], TILT = [.16, 0], LEAN = .035;

export function hungCamera(unit, skeleton) {
  const solid = [], colours = [], c = new T.Color();
  function add(shape, tint) {
    const g = shape.index ? shape.toNonIndexed() : shape, p = g.attributes.position;
    c.set(tint);
    for (let i = 0; i < p.count; i++) { solid.push(p.getX(i), p.getY(i), p.getZ(i)); colours.push(c.r, c.g, c.b); }
    g.dispose();
  }
  const [w, h, d] = BODY;
  add(new T.BoxGeometry(w, h * .62, d).translate(0, -h * .12, 0), LOOK.body);
  add(new T.BoxGeometry(w * 1.02, h * .24, d * 1.04).translate(0, h * .31, 0), LOOK.top);
  add(new T.BoxGeometry(w * .34, h * .20, d * .8).translate(0, h * .52, 0), LOOK.top);
  add(new T.CylinderGeometry(.009, .010, .012, 8).translate(-w * .34, h * .49, 0), LOOK.button);
  add(new T.CylinderGeometry(.031, .033, .016, 10).rotateX(Math.PI / 2).translate(0, -h * .06, d * .5 + .007), LOOK.ring);
  add(new T.CylinderGeometry(.026, .028, .016, 10).rotateX(Math.PI / 2).translate(0, -h * .06, d * .5 + .020), LOOK.lens);
  add(new T.CircleGeometry(.019, 10).translate(0, -h * .06, d * .5 + .0285), LOOK.glass);
  add(new T.CircleGeometry(.0055, 6).translate(-.007, -h * .06 + .008, d * .5 + .0290), LOOK.top);
  const body = solid.length / 3, ribbon = STEPS * 2 * 6 * 2;
  c.set(LOOK.strap);
  for (let i = 0; i < ribbon; i++) colours.push(c.r, c.g, c.b);
  const at = new Float32Array((body + ribbon) * 3), g = new T.BufferGeometry(), place = new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position", place);
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .6, side: T.DoubleSide }));
  mesh.name = "camera";
  mesh.frustumCulled = false;
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), chest = new T.Vector3(), neck = new T.Matrix4(), inverse = new T.Matrix4(), one = new T.Vector3(1, 1, 1), middle = new T.Vector3();
  const line = [], hold = { l: new T.Vector3(), r: new T.Vector3() };
  // The chest and the head as the model has them, leaning on by as much as LEAN: from there the places above are reckoned, however the wearer stands.
  const bind = name => skeleton.boneInverses[skeleton.bones.findIndex(b => b.name === name)], lean = new T.Matrix4().copy(bind("spine_01")).invert().multiply(m.makeRotationX(LEAN)).multiply(bind("spine_01"));
  const restOf = name => new T.Matrix4().makeScale(unit, unit, unit).multiply(lean).multiply(new T.Matrix4().copy(bind(name)).invert()).invert();
  const rest = { spine: restOf("spine_03"), head: restOf("Head") };
  return {
    mesh, triangles: (body + ribbon) / 3,
    // `up`: 0 on the strap, 1 at the eye. It rides on the chest, and at the eye on the head.
    pose(root, bones, up, time) {
      inverse.copy(root.matrixWorld).invert();
      const spine = bones.spine_03, head = bones.Head;
      neck.copy(inverse).multiply(spine.matrixWorld).multiply(rest.spine);
      chest.fromArray(LOW).multiplyScalar(unit).applyMatrix4(neck);
      const nod = m.copy(inverse).multiply(head.matrixWorld).multiply(rest.head);
      v.fromArray(HIGH).multiplyScalar(unit).applyMatrix4(nod);
      q.setFromRotationMatrix(nod);
      const turned = q.clone().multiply(new T.Quaternion().setFromEuler(e.set(TILT[1], 0, 0))), hung = new T.Quaternion().setFromRotationMatrix(neck).multiply(new T.Quaternion().setFromEuler(e.set(TILT[0], 0, .02 * Math.sin(time * 1.3))));
      middle.lerpVectors(chest, v, up);
      // It swings out a little on its way, clear of the chin.
      middle.z += unit * .05 * Math.sin(Math.PI * up);
      m.compose(middle, hung.slerp(turned, up), one.setScalar(unit));
      for (let i = 0; i < body; i++) v.fromArray(solid, i * 3).applyMatrix4(m).toArray(at, i * 3);
      for (const s of ["l", "r"]) hold[s].set((s === "l" ? 1 : -1) * w * mix(.56, .60, up), -h * mix(.42, .62, up), -d * .25).applyMatrix4(m);
      // The strap: from both sides of the neck to the two ends of the camera, slack when it is raised.
      let k = body * 3;
      for (const s of [-1, 1]) {
        line.length = 0;
        for (let i = 0; i <= STEPS; i++) {
          const t = i / STEPS, a = new T.Vector3(s * .040, .668, -.022).multiplyScalar(unit).applyMatrix4(neck), b = new T.Vector3(s * w * .52, h * .30, 0).applyMatrix4(m);
          a.lerp(b, t);
          // Over the collar bone and along the chest, or hanging in a loop.
          a.z += unit * (Math.sin(Math.PI * Math.min(1, t * 1.15)) * mix(.030, .058, up));
          a.y -= unit * Math.sin(Math.PI * t) * mix(-.006, .085, up);
          // Raised, the loop hangs between the two arms.
          a.x += s * unit * Math.sin(Math.PI * t) * mix(.010, -.050, up);
          line.push(a);
        }
        for (let i = 0; i < STEPS; i++) for (const turn of [[1, 0], [0, 1]]) {
          const [a, b] = [line[i], line[i + 1]], x = turn[0] * WIDE * unit, z = turn[1] * WIDE * .5 * unit;
          for (const [p, u] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) { at[k++] = p.x + u * x; at[k++] = p.y; at[k++] = p.z + u * z; }
        }
      }
      place.needsUpdate = true;
    },
    grip: (s, root) => root.localToWorld(v.copy(hold[s]).clone()),
    dispose() { g.dispose(); mesh.material.dispose(); },
  };
}
