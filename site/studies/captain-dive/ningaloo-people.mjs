// The people of Ningaloo: Joey with the camera, the ranger, and the volunteer who walks the beach at dawn. They are used the way Nagi is (yaeyama-nagi.mjs):
// facing +Z, soles at y 0, node.userData.update(dt, state). Import this with sceneModule when a scene needs people; the makers themselves do not wait.
//   state: "stand" (default), "walk", "wave", "point", "low" (points down, at the sand), "look" (bends to see), "crouch", "sit", or { pose, look, nod, camera }.
//   look: the head's turn to its left, nod: down, in radians. camera (Joey only): 0 it hangs on its strap, 1 it is held to the eye.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid66";
import { createVillager } from "./yaeyama4-villager.mjs?v=kid66";
import { T } from "./yaeyama-view.mjs?v=kid66";
import { CAPTAIN } from "./reef-motion.mjs?v=kid66";
import { dressed, PEOPLE } from "./ningaloo-people-clothes.mjs?v=kid66";
import { hungCamera } from "./ningaloo-people-camera.mjs?v=kid66";

const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/nagi-rigged.glb?v=kid66", import.meta.url).href);
const shapes = new Map();
function shapeOf(who) {
  if (!shapes.has(who)) { let source; asset.scene.traverse(o => { if (o.isSkinnedMesh) source = o; }); shapes.set(who, dressed(source, who)); }
  return shapes.get(who);
}
const { clamp } = T.MathUtils, { sin, max, min, exp, abs, sqrt } = Math, ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Where the upper arm, the forearm and the hand of the right arm point: [away from the body to its right, up, ahead].
const SIGNS = {
  wave: [[.72, .52, .30], [.12, .97, .16], [.02, .98, .10]],
  point: [[.40, -.10, .91], [.12, .03, 1], [.08, .02, 1]],
  low: [[.45, -.62, .64], [.26, -.62, .74], [.2, -.72, .66]],
};
const LEGS = { walk: "walk", sit: "sit", look: "look", crouch: "wash" };

export const makeJoey = () => person("joey", "조이");
export const makeRanger = () => person("ranger", "레인저");
export const makeVolunteer = () => person("volunteer", "거북 자원봉사자");

function person(who, name) {
  const spec = PEOPLE[who];
  const root = new T.Group(), base = createVillager(asset, { who: 4 }), rig = base.userData, { bones } = rig, unit = CAPTAIN.height * spec.tall;
  root.name = name;
  root.add(base);
  base.scale.setScalar(unit / rig.height);
  let skin;
  base.traverse(o => { if (o.isSkinnedMesh) skin = o; });
  skin.geometry.dispose();
  skin.geometry = shapeOf(who).clone();
  skin.name = name;
  const camera = who === "joey" ? hungCamera(unit) : null;
  if (camera) root.add(camera.mesh);

  const from = new T.Vector3(), to = new T.Vector3(), aim3 = new T.Vector3(), mid = new T.Vector3(), line = new T.Vector3(), side3 = new T.Vector3(), delta = new T.Quaternion(), parent = new T.Quaternion(), own = new T.Quaternion(), facing = new T.Quaternion();
  // Turns a joint so that the next one lies in the world direction `way`.
  function swing(bone, next, way, weight) {
    bone.getWorldPosition(from);
    next.getWorldPosition(to);
    delta.setFromUnitVectors(to.sub(from).normalize(), way);
    bone.getWorldQuaternion(own);
    delta.multiply(own);
    bone.parent.getWorldQuaternion(parent).invert();
    bone.quaternion.slerp(delta.premultiply(parent), weight);
    bone.updateWorldMatrix(false, true);
  }
  const chain = s => [bones["upperarm_" + s], bones["lowerarm_" + s], bones["hand_" + s], bones["middle_01_" + s]];
  // The wrist goes to `target` (world), the elbow hangs down and out; then the hand turns along `palm`.
  function reach(s, target, palm, weight) {
    const [upper, lower, hand, finger] = chain(s), out = s === "l" ? 1 : -1, shoulder = upper.getWorldPosition(new T.Vector3());
    const a = lower.getWorldPosition(mid).distanceTo(shoulder), b = hand.getWorldPosition(line).distanceTo(mid);
    line.copy(target).sub(shoulder);
    const d = clamp(line.length(), abs(a - b) + 1e-3, a + b - 1e-3), along = (a * a - b * b + d * d) / (2 * d), high = sqrt(max(0, a * a - along * along));
    line.normalize();
    side3.set(out * (.62 + .5 * now.lift), -1, -.15).applyQuaternion(facing);
    side3.addScaledVector(line, -side3.dot(line)).normalize();
    const elbow = shoulder.clone().addScaledVector(line, along).addScaledVector(side3, high), wrist = shoulder.clone().addScaledVector(line, d);
    swing(upper, lower, elbow.clone().sub(shoulder).normalize(), weight);
    lower.getWorldPosition(mid);
    swing(lower, hand, wrist.sub(mid).normalize(), weight);
    swing(hand, finger, aim3.set(palm[0] * out, palm[1], palm[2]).normalize().applyQuaternion(facing), weight);
  }
  const sign = SIGNS.point.map(d => d.slice()), now = { sign: 0, finger: 0, wave: 0, lift: 0, nod: 0, look: 0, lean: 0, knees: 0 };
  let time = 0;
  function update(dt, state = "stand") {
    const s = typeof state === "string" ? { pose: state } : state ?? {}, pose = s.pose ?? "stand", step = min(.1, dt), k = rate => 1 - exp(-rate * step), next = SIGNS[pose];
    time += step;
    now.sign += ((next ? 1 : 0) - now.sign) * k(8);
    now.finger += ((pose === "point" || pose === "low" ? 1 : 0) - now.finger) * k(8);
    now.wave += ((pose === "wave" ? 1 : 0) - now.wave) * k(8);
    now.knees += ((pose === "crouch" ? 1 : 0) - now.knees) * k(6);
    now.look += (clamp(s.look ?? 0, -1.1, 1.1) - now.look) * k(5);
    now.nod += (clamp(s.nod ?? (pose === "low" ? .3 : 0), -.5, .55) - now.nod) * k(5);
    // The camera takes a little under a second from the chest to the eye.
    const want = camera ? clamp(s.camera ?? 0, 0, 1) : 0;
    now.lift += clamp(want - now.lift, -step * 1.5, step * 1.5);
    if (next) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) sign[i][j] += (next[i][j] - sign[i][j]) * (now.sign < .1 ? 1 : k(9));
    rig.update(dt, { pose: LEGS[pose] ?? "stand", look: now.look });
    const grab = ease(0, .3, now.lift), up = ease(.22, 1, now.lift);
    bones.Head.rotateX(now.nod + .05 * up);
    if (camera) { bones.Head.rotateZ(.045 * sin(time * .9) * (1 - up) - .10 * now.wave); bones.spine_01.rotateX(.035 * (1 - up)); }
    else bones.Head.rotateZ(-.08 * now.wave);
    root.updateWorldMatrix(true, true);
    root.getWorldQuaternion(facing);
    bones.index_01_r.scale.setScalar(max(.01, now.finger));
    if (now.sign > .001) {
      const [upper, lower, hand, finger] = chain("r"), way = i => aim3.set(-sign[i][0] - (i ? now.wave * .42 * sin(time * 7.4) : 0), sign[i][1], sign[i][2]).normalize().applyQuaternion(facing);
      swing(upper, lower, way(0), now.sign);
      swing(lower, hand, way(1), now.sign);
      swing(hand, finger, way(2), now.sign);
    }
    // Squatting, both hands rest on the knees.
    if (now.knees > .001) for (const t of ["l", "r"]) { bones["calf_" + t].getWorldPosition(line); line.add(aim3.set(0, .02 * unit, .03 * unit).applyQuaternion(facing)); reach(t, line.clone(), [-.3, -.5, .8], now.knees); }
    if (camera) {
      camera.pose(root, bones, up, time);
      if (grab > .001) for (const t of ["l", "r"]) reach(t, camera.grip(t, root), [-.30, mixed(.55, .80, up), mixed(.75, .55, up)], grab);
    }
  }
  const triangles = skin.geometry.index.count / 3 + (camera?.triangles ?? 0);
  Object.assign(root.userData, { who, bones, height: unit * .93, update, inspect: () => ({ draws: camera ? 2 : 1, triangles }),
    dispose() { rig.dispose(); camera?.dispose(); } });
  // How far the camera is on its way to the eye now.
  Object.defineProperty(root.userData, "camera", { get: () => now.lift });
  update(0);
  return root;
}
const mixed = (a, b, t) => a + (b - a) * t;
