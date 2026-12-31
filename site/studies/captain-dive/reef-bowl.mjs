import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { BOWL_SWELL, bowlPlace, bowlRadius, bowlSlot } from "./reef-delivery.mjs?v=kid68";

import { bubbleFishScale } from "./reef-size.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";
import { DINGHY_LAYOUT } from "./reef-dinghy-layout.mjs?v=kid68";

// One floating tank. Use the actual fish on the surface and one instanced
// silhouette per arrival in the submerged view.
export function makeBowl(scene, glass, film, capacity, section = new T.Vector3()) {
  const boat = scene.getObjectByName("Dinghy");
  const shade = scene.getObjectByName("Passing shadow");
  const basic = (color, opacity) => new T.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide,
  });
  const bowl = new T.Mesh(glass, film);
  bowl.name = "Floating bowl";
  bowl.renderOrder = 3;
  bowl.scale.setScalar(bowlRadius(0));
  const waterline = new T.Mesh(new T.TorusGeometry(1, 0.013, 5, 48), basic(paint.bowl.waterline, 0.8));
  waterline.rotation.x = Math.PI / 2;
  waterline.renderOrder = 4;
  const twine = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1, 7),
    new T.MeshLambertMaterial({ color: paint.bowl.line, transparent: true, flatShading: true }));
  twine.name = "Bowl line";
  const knot = new T.Mesh(new T.IcosahedronGeometry(0.072, 1), twine.material);
  const disk = new T.Mesh(new T.CircleGeometry(1, 40), basic(paint.bowl.water, 0.36));
  disk.rotation.x = -Math.PI / 2;
  disk.name = "Bowl shadow";
  const outline = new T.Mesh(new T.RingGeometry(.955, 1, 40), basic(paint.bowl.rim, 0.64));
  disk.add(outline);
  const shape = new T.Shape();
  shape.moveTo(-0.24, 0);
  shape.quadraticCurveTo(-0.08, 0.24, 0.23, 0);
  shape.quadraticCurveTo(-0.08, -0.24, -0.24, 0);
  shape.lineTo(-0.36, -0.105);
  shape.lineTo(-0.36, 0.105);
  shape.closePath();
  const fish = new T.InstancedMesh(new T.ShapeGeometry(shape, 6), basic(paint.bowl.fish, 0.92), capacity);
  fish.name = "Bowl fish shadows";
  fish.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fish.frustumCulled = false;
  fish.renderOrder = 1;
  disk.add(fish);
  scene.add(bowl, waterline, twine, knot, disk);

  const link = new T.Vector3(), delta = new T.Vector3(), icon = new T.Object3D();
  const up = T.Object3D.DEFAULT_UP;
  function place(route, t, radius) {
    bowl.position.copy(bowlPlace(route, t, radius));
    bowl.scale.setScalar(radius);
    disk.scale.setScalar(radius);
    bowl.visible = waterline.visible = twine.visible = knot.visible = boat.visible;
    section.z = 0;
    if (boat.visible) {
      const y = 0.012;
      waterline.position.copy(bowl.position);
      waterline.position.y = y;
      waterline.scale.setScalar(Math.sqrt(radius ** 2 - (y - bowl.position.y) ** 2));
      section.set(bowl.position.x, bowl.position.z, waterline.scale.x);
      waterline.material.opacity = 0.80 * boat.material.opacity;
      twine.material.opacity = boat.material.opacity;
      twine.material.depthWrite = boat.material.depthWrite;
      // From the aft corner opposite the buoy line to a knot at the equator.
      boat.localToWorld(link.fromArray(DINGHY_LAYOUT.tow));
      delta.subVectors(link, bowl.position).setY(0).setLength(radius);
      knot.position.copy(bowl.position).add(delta);
      twine.position.lerpVectors(link, knot.position, 0.5);
      delta.subVectors(link, knot.position);
      twine.scale.y = delta.length();
      twine.quaternion.setFromUnitVectors(up, delta.normalize());
    }
    disk.visible = shade.visible;
    if (disk.visible) {
      disk.position.copy(bowl.position);
      // The cast falls obliquely beside the stern, on the open seabed
      // in front of the beach at home and beyond the basalt at depth.
      const way = route.moving ? route.drive ?? 1 : 0, docked = 1 - way;
      disk.position.x += (route.z > 0 ? 1.92 : 1.37) * docked;
      disk.position.z -= (route.z > 0 ? 1.23 : 3.3) * docked;
      disk.position.y = shade.position.y + 0.02;
      const fade = shade.material.opacity / (0.24 + 0.32 * way);
      disk.material.opacity = (0.34 + 0.11 * way) * fade;
      outline.material.opacity = 0.68 * fade;
      fish.material.opacity = 0.94 * fade;
    }
  }
  return (animals, route, t, dt) => {
    let count = 0, latest = -Infinity;
    for (const f of animals) if (f.bowlSlot != null) {
      count++;
      latest = Math.max(latest, f.bowlAt ?? -Infinity);
    }
    const radius = bowlRadius(count, t - latest);
    const progress = T.MathUtils.smoothstep(t - latest, 0, BOWL_SWELL);
    place(route, t, radius);
    fish.count = 0;
    if (!bowl.visible && !disk.visible) return;
    for (const f of animals) {
      if (f.bowlSlot == null) continue;
      const { node } = f;
      const slot = bowlSlot(f.bowlSlot, count, t);
      if (progress < 1) {
        const previous = f.bowlSlot < count - 1 ? bowlSlot(f.bowlSlot, count - 1, t)
          : { x: 0, y: 0, z: 0, scale: .26 / radius };
        for (const k of ["x", "y", "z", "scale"]) slot[k] = T.MathUtils.lerp(previous[k], slot[k], progress);
      }
      if (disk.visible) {
        icon.position.set(slot.x, slot.y, 0.01);
        icon.rotation.z = (f.bowlSlot % 2 ? Math.PI : 0) + 0.19 * Math.sin(1.12 * t + f.bowlSlot);
        icon.scale.setScalar(slot.scale * 1.42);
        icon.updateMatrix();
        fish.setMatrixAt(fish.count++, icon.matrix);
      } else if (!f.again) {
        node.position.set(slot.x, slot.y, slot.z).applyAxisAngle(up, -0.56).multiplyScalar(radius).add(bowl.position);
        const scale = bubbleFishScale(f.s, slot.scale * radius, radius,
          node.position.distanceTo(bowl.position));
        node.scale.copy(f.baseScale).multiplyScalar(scale);
        if (f.gurnard) node.userData.setSpread(1);
        if (f.catshark) node.userData.setTurn(0);
        node.rotation.set(0, slot.heading, 0);
        node.visible = true;
        if (f.stingray) node.userData.setPose(t, .53, 0, 1);
        else node.userData.update?.(dt);
      }
    }
    if (fish.count) fish.instanceMatrix.needsUpdate = true;
  };
}
