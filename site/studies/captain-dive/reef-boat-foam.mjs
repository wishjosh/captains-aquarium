import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid51";
import { DINGHY, dinghyWaterline } from "./reef-dinghy.mjs?v=kid51";
import { reducedWaterMotion } from "./reef-boat-light.mjs?v=kid51";

const TRAIL_LIFE = 1.75, TRAIL_STEP = 0.12;
const mix = T.MathUtils.lerp;

function strips(scene, name, count) {
  const geometry = new T.BufferGeometry();
  const p = new T.Float32BufferAttribute(new Float32Array(12 * count), 3);
  const c = new T.Float32BufferAttribute(new Float32Array(16 * count), 4);
  const color = new T.Color(paint.dinghy.foam);
  const indices = [];
  for (let i = 0; i < count; i++) {
    const v = i * 4;
    indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  p.setUsage(T.DynamicDrawUsage);
  c.setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute("position", p);
  geometry.setAttribute("color", c);
  const material = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, fog: false,
    side: T.DoubleSide, forceSinglePass: true,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  return {
    mesh,
    ribbon(i, x0, z0, x1, z1, width, alpha) {
      const dx = x1 - x0, dz = z1 - z0;
      const w = width / Math.max(0.001, Math.hypot(dx, dz));
      const nx = -dz * w, nz = dx * w, v = i * 4;
      p.setXYZ(v, x0 - nx * 0.35, 0, z0 - nz * 0.35);
      p.setXYZ(v + 1, x0 + nx, 0, z0 + nz);
      p.setXYZ(v + 2, x1 + nx * 0.55, 0, z1 + nz * 0.55);
      p.setXYZ(v + 3, x1 - nx * 0.54, 0, z1 - nz * 0.54);
      for (let j = 0; j < 4; j++) c.setXYZW(v + j, color.r, color.g, color.b, alpha * (j === 0 || j === 3 ? 0.42 : 1));
    },
    finish(count) {
      geometry.setDrawRange(0, count * 6);
      mesh.visible = count > 0;
      p.needsUpdate = c.needsUpdate = true;
    },
  };
}

export function makeBoatFoam(scene, boat, shadow) {
  const rim = strips(scene, "Hull foam", dinghyWaterline(0, 0).length);
  const trail = strips(scene, "Foam trail", 2 * Math.ceil(TRAIL_LIFE / TRAIL_STEP + 1));
  const berthWake = [];
  const stern = new T.Vector3();
  let next = -Infinity, last = -Infinity;
  return (t, way, near) => {
    if (t < last || t - last > TRAIL_LIFE) { berthWake.length = 0; next = t; }
    last = t;
    const calm = reducedWaterMotion();
    const hullVisible = boat.visible && boat.material.opacity > 0.25;
    if (hullVisible) {
      const s = boat.scale.x;
      const edge = dinghyWaterline(-boat.position.y / s, boat.rotation.z);
      rim.mesh.position.set(boat.position.x, 0.052, boat.position.z);
      rim.mesh.rotation.y = boat.rotation.y;
      for (let i = 0; i < edge.length; i++) {
        const [x, z] = edge[i], [tx, tz] = edge[(i + 1) % edge.length];
        const bow = (x + tx) > 1.6;
        const ripple = calm ? 0.74 : 0.70 + 0.18 * Math.sin(2.1 * t + i * 1.67);
        rim.ribbon(i, mix(x, tx, 0.12) * s, mix(z, tz, 0.12) * s, mix(x, tx, ripple) * s, mix(z, tz, ripple) * s,
          0.031 + way * (bow ? 0.078 : 0.026), boat.material.opacity * (0.42 + way * 0.25));
      }
      rim.finish(edge.length);
    } else rim.finish(0);

    // Sample the actual stern, including through turns and stops. Do not extrapolate a route.
    if (way > 0.05 && t + 1e-6 >= next) {
      boat.localToWorld(stern.set(-DINGHY.length / 2 - 0.24, 0, DINGHY.motor[2] * 0.65));
      berthWake.push({ time: t, x: stern.x, z: stern.z, yaw: boat.rotation.y, way });
      next = t + TRAIL_STEP;
    }
    while (berthWake.length && t - berthWake[0].time >= TRAIL_LIFE) berthWake.shift();
    const under = shadow.visible;
    if ((!under && !hullVisible) || near <= 0) { trail.finish(0); return; }
    trail.mesh.position.y = under ? shadow.position.y + 0.039 : 0.066;
    let k = 0;
    for (const at of berthWake) {
      const age = (t - at.time) / TRAIL_LIFE;
      const dx = Math.cos(at.yaw), dz = -Math.sin(at.yaw);
      const reach = 0.23 + age * 0.53;
      for (const sign of [-1, 1]) {
        const offset = sign * (0.14 + age * 0.80);
        const x = at.x - dz * offset, z = at.z + dx * offset;
        trail.ribbon(k++, x + dx * reach, z + dz * reach, x - dx * reach, z - dz * reach,
          0.069 + age * 0.14, near * at.way * (1 - age) ** 2 * (under ? 0.33 : 0.52));
      }
    }
    trail.finish(k);
  };
}
