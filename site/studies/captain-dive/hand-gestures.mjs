import { cameraModel } from "./reef-restore-work.mjs?v=kid56";

const cameras = new WeakMap();

// Fit the existing rig's arms to the grips, keeping the camera in front of the visor.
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
  camera.visible = weight > .06;
  if (!camera.visible) return;
  captain.equipment.center.getWorldPosition(head);
  captain.tilt.worldToLocal(head);
  camera.position.copy(head);
  camera.position.y -= .54 - .43 * weight;
  camera.position.z += .72;
  captain.tilt.getWorldQuaternion(facing);
  for (const [side, sign] of [["l", 1], ["r", -1]]) {
    target.set(camera.position.x + sign * .23, camera.position.y - .07, camera.position.z - .03);
    captain.tilt.localToWorld(target);
    pole.set(sign, -.82, .04).applyQuaternion(facing);
    captain.body.reach(side, target, pole, weight);
  }
  captain.root.updateMatrixWorld(true);
}

export function hideHandCamera(captain) {
  const rig = cameras.get(captain);
  if (rig) rig.camera.visible = false;
}
