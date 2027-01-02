import { cameraModel } from "./reef-restore-work.mjs?v=kid79";

const cameras = new WeakMap(), arms = new WeakMap();
const smooth = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

// The palm, not the wrist, comes to `target`: the wrist stops short of it by the length of the hand.
export function palmReach(T, captain, side, target, pole, weight) {
  let kept = arms.get(captain);
  if (!kept) arms.set(captain, kept = { upper: new T.Quaternion(), lower: new T.Quaternion(), wrist: new T.Vector3(), palm: new T.Vector3() });
  const { body, bones, equipment } = captain, upper = bones["upperarm_" + side], lower = bones["lowerarm_" + side];
  if (weight < .01) return body.reach(side, target, pole, weight);
  kept.upper.copy(upper.quaternion);
  kept.lower.copy(lower.quaternion);
  // Reached for once to see how the hand lies there, then taken back and reached for as it should be.
  body.reach(side, target, pole, 1);
  bones["hand_" + side].getWorldPosition(kept.wrist);
  equipment.palms[side === "l" ? 0 : 1].getWorldPosition(kept.palm);
  body.count -= 2;
  upper.quaternion.copy(kept.upper);
  lower.quaternion.copy(kept.lower);
  body.reach(side, kept.wrist.sub(kept.palm).add(target), pole, weight);
}

// Where the camera is from the middle of the head, up and ahead: taken out at the belt, then before the
// face. The breath bubble has room for no camera, so with it on he holds the camera just outside, below his chin.
const BELT = [-.72, .35], FACE = [-.23, .4], BUBBLE = [-.355, .485];
// Of the whole movement the hands spend this much finding the camera, and the rest carrying it.
const FIND = .3, GRIP = .225;
// How far ahead of his shoulders his palms come, and how near the middle of the bubble the camera may.
const ARM = .53, CLEAR = .5;

// Both hands keep to the sides of the camera from the belt to the face and back again.
export function cameraGesture(T, captain, weight) {
  if (!captain.equipment?.palms || !captain.body?.reach) return;
  let rig = cameras.get(captain);
  if (!rig) {
    const camera = cameraModel(T);
    camera.rotation.y = Math.PI;
    camera.name = "hand-camera";
    captain.tilt.add(camera);
    rig = { camera, head: new T.Vector3(), target: new T.Vector3(), pole: new T.Vector3(), facing: new T.Quaternion() };
    cameras.set(captain, rig);
  }
  const { camera, head, target, pole, facing } = rig;
  const found = smooth(weight / FIND), up = smooth((weight - FIND) / (1 - FIND));
  camera.visible = found > .5;
  if (weight <= .001) return;
  // Only a swimmer wears the bubble.
  const swims = /^(Swim|Dive)/.test(captain.action?.getClip().name ?? ""), face = swims ? BUBBLE : FACE;
  captain.equipment.center.getWorldPosition(head);
  captain.tilt.worldToLocal(head);
  camera.position.copy(head);
  camera.position.y += BELT[0] + (face[0] - BELT[0]) * up;
  camera.position.z += BELT[1] + (face[1] - BELT[1]) * up;
  // Lying in the water his head is ahead of his shoulders, and the camera would be out of his reach:
  // it stays at arm's length, under the bubble.
  captain.bones.upperarm_l.getWorldPosition(target).add(captain.bones.upperarm_r.getWorldPosition(pole)).multiplyScalar(.5);
  captain.tilt.worldToLocal(target);
  const y = camera.position.y - target.y, z = camera.position.z - target.z;
  if (Math.hypot(y, z) > ARM) {
    let angle = Math.atan2(y, z);
    for (let i = 0; i < 20; i++, angle -= .05) {
      camera.position.y = target.y + ARM * Math.sin(angle);
      camera.position.z = target.z + ARM * Math.cos(angle);
      if (!swims || Math.hypot(camera.position.y - head.y, camera.position.z - head.z) >= CLEAR) break;
    }
  }
  camera.scale.setScalar(Math.max(.01, smooth(found * 2 - 1)));
  captain.tilt.getWorldQuaternion(facing);
  for (const [side, sign] of [["l", 1], ["r", -1]]) {
    target.set(camera.position.x + sign * GRIP, camera.position.y - .02, camera.position.z - .01);
    captain.tilt.localToWorld(target);
    pole.set(sign, -.82, .04).applyQuaternion(facing);
    palmReach(T, captain, side, target, pole, found);
  }
  // On his feet his clips write every bone anew, so nothing waits to be put back.
  if (!swims) captain.body.count = 0;
  captain.root.updateMatrixWorld(true);
}

export function hideHandCamera(captain) {
  const rig = cameras.get(captain);
  if (rig) rig.camera.visible = false;
}
