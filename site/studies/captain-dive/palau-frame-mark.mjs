// The mark on the floor where he is to go: a ring that breathes.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid67";

export function palauMark(scene) {
  const node = new T.Mesh(new T.RingGeometry(.62, .76, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.okinawa.mark, transparent: true, opacity: .8, depthWrite: false }));
  node.renderOrder = 2;
  node.visible = false;
  scene.add(node);
  return { node, at(p, y, clock) {
    node.visible = !!p;
    if (!p) return;
    node.position.set(p.x, y + .05, p.z);
    node.scale.setScalar((p.wide ?? 1) * (1 + .06 * Math.sin(clock * 3)));
  } };
}
