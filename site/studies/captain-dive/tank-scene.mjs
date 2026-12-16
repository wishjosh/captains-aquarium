import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { loadReefModels } from "./reef-fish.mjs?v=kid15";
import { homePose } from "./tank-rules.mjs?v=kid15";
import { habitatFloor } from "./tank-habitat.mjs?v=kid15";

function light(scene) {
  scene.add(new T.HemisphereLight("#f1fff7", "#9eae91", 2.1));
  const sun = new T.DirectionalLight("#fff0cf", 2.1);
  sun.position.set(-3, 6, 5);
  scene.add(sun);
}

function tankFloor(scene) {
  // Prototype tank scenery: sand ledge, basalt and kelp made from primitives.
  function piece(geometry, color, x, y, z, sx, sy, sz) {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({
        color,
        flatShading: true,
        side: T.DoubleSide,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    scene.add(mesh);
    return mesh;
  }
  const sand = new T.PlaneGeometry(24, 36, 24, 32);
  sand.rotateX(-Math.PI / 2);
  const attr = sand.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i);
    attr.setY(i, 0.12 * Math.sin(x * 1.8 + z * 0.7) + 0.06 * Math.cos(z * 1.5));
  }
  sand.computeVertexNormals();
  piece(sand, "#d1c398", 0, -1.72, 10.5, 1, 1, 1);
  const basalt = new T.DodecahedronGeometry(1, 0);
  for (const [x, z, k] of [
    [-2.2, 0, 0.55],
    [-1.7, -0.2, 0.29],
    [1.95, -0.4, 0.48],
    [2.4, 0.3, 0.64],
    [0.65, -1.4, 0.23],
  ]) {
    const rock = piece(basalt, "#466b69", x, -1.64, z, k * 1.4, k, k);
    rock.rotation.y = x;
  }
  for (const [x, z, height] of [
    [-2, -0.7, 1.2],
    [-2.3, -0.6, 1.65],
    [2.1, -1, 0.97],
    [1.78, -1.1, 1.38],
    [-1.63, -1, 0.85],
  ]) {
    for (let j = 0; j < 3; j++) {
      const blade = new T.PlaneGeometry(1, 1, 1, 11),
        p = blade.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) + 0.5;
        p.setXYZ(
          i,
          p.getX(i) * (0.025 + 0.15 * Math.sin(Math.PI * u)) +
            0.18 * Math.sin(u * 5 + j) +
            (j - 1) * u * 0.18,
          u * height * (1 - j * 0.14),
          0.13 * Math.sin(u * 4 + j),
        );
      }
      blade.computeVertexNormals();
      piece(blade, j % 2 ? "#748c52" : "#548064", x, -1.7, z, 1, 1, 1);
    }
  }
}

// The box around what is drawn of a posed fish: only vertices used by a
// triangle count, so reshaped tails are included and hidden source fins are not.
function drawnBounds(node) {
  node.updateMatrixWorld(true);
  node.traverse((o) => o.skeleton?.update());
  const box = new T.Box3(),
    v = new T.Vector3();
  node.traverse((o) => {
    if (!o.isMesh) return;
    const index = o.geometry.index,
      count = index ? index.count : o.geometry.attributes.position.count;
    for (let i = 0; i < count; i++) {
      o.getVertexPosition(index ? index.getX(i) : i, v).applyMatrix4(o.matrixWorld);
      box.expandByPoint(v);
    }
  });
  return box;
}

// Each species keeps its own height in the tank, as a share of the view, by species ID.
const lanes = [0.6, -0.04, -0.52, -0.2, 0.26, 0.43, -0.34, 0.1, -0.44, 0.8];
// Where a fish is on its loop: sideways x, rise `bob` around its lane, depth z.
function swimPose(id, slot, t) {
  const loop = (a, wide, deep) => ({
    x: wide * Math.sin(a),
    z: deep * Math.cos(a),
    heading: Math.atan2(wide * Math.cos(a), -deep * Math.sin(a)),
    size: 1,
  });
  if (id === 0) {
    // Chromis keep together in a loose row.
    const a = t * 0.46 - slot * 0.23;
    const pose = loop(a, 1.45, 0.45);
    pose.x += (slot - 1) * 0.46;
    pose.z -= slot * 0.14;
    pose.bob = 0.14 * Math.sin(a * 2) + slot * 0.17;
    return pose;
  }
  if (id === 1) {
    // Puffers drift slowly and puff up now and then.
    const a = t * 0.3 + slot * 2.2;
    const pose = loop(a, 1.25, 0.35);
    pose.bob = 0.03 + Math.sin(a * 2) * 0.17 + (slot - 1) * 0.16;
    pose.size = 1 + 0.48 * Math.max(0, Math.cos(a * 2 - 0.8)) ** 26;
    return pose;
  }
  if (id === 3) {
    // Rock bream patrol slowly on a short beat.
    const a = t * 0.36 + slot * 2.1;
    const pose = loop(a, 1.1, 0.3);
    pose.bob = 0.08 * Math.sin(a * 2) + (slot - 1) * 0.15;
    return pose;
  }
  if (id === 4) {
    // Stripeys glide one behind the other.
    const a = t * 0.52 - slot * 0.5;
    const pose = loop(a, 1.35, 0.4);
    pose.bob = 0.1 * Math.sin(a * 2) + (slot - 1) * 0.16;
    return pose;
  }
  if (id === 5) {
    // Neon damsels flit quickly in a tight group.
    const a = t * 0.95 - slot * 0.34 + 0.2 * Math.sin(t * 2.3 + slot);
    const pose = loop(a, 1.5, 0.4);
    pose.x += (slot - 1) * 0.3;
    pose.z -= slot * 0.12;
    pose.bob = 0.12 * Math.sin(a * 2.2) + (slot - 1) * 0.14;
    return pose;
  }
  if (id === 6) {
    // Cardinalfish hover together near the rocks on the left.
    const a = t * 0.31 + slot * 2.1;
    const pose = loop(a, 0.42, 0.22);
    pose.x += -1.25 + slot * 0.36;
    pose.z -= slot * 0.1;
    pose.bob = 0.05 * Math.sin(a * 2.4) + (slot - 1) * 0.12;
    return pose;
  }
  if (id === 7) {
    // Opaleyes sweep across in quick, uneven passes.
    const a = t * 0.78 + slot * 2.6 + 0.22 * Math.sin(t * 1.5 + slot);
    const pose = loop(a, 1.6, 0.42);
    pose.bob = 0.1 * Math.sin(a * 2) + slot * 0.2;
    return pose;
  }
  if (id === 8) {
    // The grouper keeps to a short, slow beat by the rocks on the right.
    const a = t * 0.2 + 1.2;
    const pose = loop(a, 0.75, 0.25);
    pose.x += 0.9;
    pose.bob = 0.04 * Math.sin(a * 2);
    return pose;
  }
  if (id === 9) {
    // The yellowtail circles the whole tank near the surface.
    const a = t * 0.7 + 0.5;
    const pose = loop(a, 2.0, 0.5);
    pose.bob = 0.06 * Math.sin(a * 2);
    return pose;
  }
  // Wrasse dart along the bottom and change pace.
  const a = t * 0.89 + slot * 1.9 + 0.14 * Math.sin(t * 1.8);
  const pose = loop(a, 1.5, 0.33);
  pose.bob = 0.12 * Math.sin(a * 2) + slot * 0.13;
  return pose;
}

export async function createTank(
  canvas,
  collection,
  badges,
  { onSelect, onPortrait, onLoss, signal },
) {
  const makeFish = await loadReefModels(
    collection.filter((s) => s.visible).map((s) => s.id),
  );
  if (signal.aborted) return;
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!context) {
    onLoss();
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    photoScene = new T.Scene(),
    scenery = new T.Group();
  light(scene);
  light(photoScene);
  const floors = new Map(), panorama = new T.Group();
  scene.add(scenery);
  scenery.add(panorama);
  tankFloor(panorama);
  floors.set("all", panorama);
  let current = null, floor = panorama, compactArrivals = false;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 50);
  const photoCamera = new T.OrthographicCamera(
    -0.76,
    0.76,
    0.46,
    -0.46,
    0.05,
    10,
  );
  photoCamera.position.set(0, 0.08, 2.6);
  photoCamera.lookAt(0, 0, 0);
  renderer.setSize(180, 108, false);
  const point = new T.Vector3(),
    upward = new T.Vector3(0, 1, 0);
  const residents = [];
  for (const card of collection) {
    for (let slot = 0; slot < card.visible; slot++) {
      const node = makeFish(card.id);
      // Long fish widen the portrait and the close view so the tail stays in frame.
      const box = drawnBounds(node),
        size = box.getSize(point),
        span = Math.max(size.x, size.z),
        // Where the body's middle sits once the fish is turned for the close view.
        shift = box.getCenter(new T.Vector3()).applyAxisAngle(upward, -1.18);
      if (slot === 0) {
        const half = Math.max(0.76, span * 0.56);
        photoCamera.left = -half;
        photoCamera.right = half;
        photoCamera.top = (half * 0.46) / 0.76;
        photoCamera.bottom = -photoCamera.top;
        photoCamera.updateProjectionMatrix();
        node.rotation.y = -1.18;
        node.position.copy(shift).negate();
        photoScene.add(node);
        renderer.render(photoScene, photoCamera);
        onPortrait(card.id, canvas.toDataURL("image/png"));
      }
      scene.add(node);
      residents.push({
        id: card.id,
        slot,
        node,
        span,
        place: null,
        center: box.getCenter(new T.Vector3()),
        swimCenter: new T.Vector3(),
        shift,
        baseScale: node.scale.clone(),
      });
    }
  }

  let focused = null,
    focusedSlot = 0,
    yaw = 0,
    pitch = 0.13,
    aspect = 1,
    t = 0,
    frame = 0,
    last = 0,
    gesture = null,
    closeSpan = 0,
    disposed = false;
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    aspect = width / height;
    renderer.setSize(width, height, false);
    draw(0);
  }
  function draw(dt) {
    t += dt;
    // Keep the floor in the lower section on both tall and compact phones.
    const halfW =
      focused === null
        ? Math.max(2.65, aspect * 1.95)
        : Math.max(0.87, aspect * 0.62, closeSpan * 0.56);
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfW / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    const local = focused === null && floor !== panorama;
    if (local) floor.scale.set(halfW*2, camera.top*2, 1);
    const cy = focused === null && !local ? camera.top * 0.44 - 0.8 : 0;
    const distance = focused === null ? 24 : 6;
    camera.position.set(
      distance * Math.sin(yaw) * Math.cos(pitch),
      cy + distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(0, cy, 0);
    camera.updateMatrixWorld();
    for (const r of residents) {
      const show = focused === null ? (!local || !!r.place)
        : r.id === focused && r.slot === focusedSlot;
      r.node.visible = show;
      if (!show) continue;
      const members = collection[r.id].visible;
      const pose = local ? homePose(r.place, r.slot, members, t) : swimPose(r.id, r.slot, t);
      if (local) {
        r.node.position.set((pose.x - .5)*halfW*2, (.5 - pose.y)*camera.top*2, pose.z);
        r.node.rotation.y = pose.heading;
        // Reserve space for the name, and keep fish clear of the roof on small screens.
        const width = r.id === 2 ? .306 : r.id === 6 || r.id === 5 ? .197 : .226;
        pose.size *= Math.min(width * 2 * halfW, camera.top * .416) / r.span;
      } else if (focused === null) {
        const x =
          r.id === 1 && members > 1
            ? (r.slot - (members - 1) / 2) * (3.35 / members) + pose.x * 0.38
            : pose.x;
        r.node.position.set(x, cy + lanes[r.id] * camera.top + pose.bob, pose.z);
        r.node.rotation.y = pose.heading;
      } else {
        r.node.position.set(0, 0.035 * Math.sin(t), 0).sub(r.shift);
        r.node.rotation.y = -1.18;
      }
      r.node.scale.copy(r.baseScale).multiplyScalar(pose.size);
      r.swimCenter.copy(r.node.position);
      if (local) {
        point.copy(r.center).multiplyScalar(pose.size).applyAxisAngle(upward, pose.heading);
        r.node.position.sub(point);
      }
      r.node.userData.update?.(dt);
      const badge = badges.get(r.id);
      if (r.slot === (focused === null ? 0 : focusedSlot) && badge && !badge.hidden) {
        point.copy(r.swimCenter);
        point.project(camera);
        const width = canvas.clientWidth,
          height = canvas.clientHeight;
        badge.style.left =
          Math.max(42, Math.min(width - 42, ((1 + point.x) * width) / 2)) +
          "px";
        const clearance = local ? Math.min(width*.14, height*.133) :
          focused === null
            ? (0.38 * pose.size * height) / camera.top / 2 + 7
            : height * 0.24;
        badge.style.top =
          Math.max(23, ((1 - point.y) * height) / 2 - clearance) + "px";
      }
    }
    renderer.render(scene, camera);
  }
  function animate(now) {
    if (disposed || document.hidden) return;
    if (!last || now - last >= 1000 / 30 - 1) {
      draw(last ? Math.min(0.08, (now - last) / 1000) : 0);
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && !document.hidden && residents.length)
      frame = requestAnimationFrame(animate);
  }
  function focus(id, slot = 0) {
    if (disposed) return;
    focused = id;
    focusedSlot = slot;
    closeSpan = residents.find((r) => r.id === id)?.span ?? 0;
    yaw = 0;
    pitch = id === null && floor !== panorama ? 0 : 0.13;
    scenery.visible = id === null;
    for (const [s, b] of badges)
      b.hidden = id !== null ? id !== s : compactArrivals || !current.ids.includes(s);
    draw(0);
  }
  function choose(group, compact) {
    if (disposed) return;
    current = group;
    compactArrivals = compact;
    floor.visible = false;
    if (!floors.has(group.scene)) {
      const background = habitatFloor(group.scene);
      floors.set(group.scene, background);
      scenery.add(background);
    }
    floor = floors.get(group.scene);
    floor.visible = true;
    for (const r of residents) r.place = group.places.find(p => p.id === r.id);
    focus(null);
  }
  const ray = new T.Raycaster();
  function pick(x, y) {
    const box = canvas.getBoundingClientRect(),
      px = x - box.left,
      py = y - box.top;
    ray.setFromCamera(
      new T.Vector2((px / box.width) * 2 - 1, 1 - (py / box.height) * 2),
      camera,
    );
    const hit = ray.intersectObjects(
      residents.filter((r) => r.node.visible).map((r) => r.node),
      true,
    )[0];
    if (hit) {
      let n = hit.object;
      while (n) {
        const r = residents.find((r) => r.node === n);
        if (r) return r;
        n = n.parent;
      }
    }
    let nearest = null,
      radius = Math.max(29, box.width * 0.09);
    for (const r of residents) {
      if (!r.node.visible) continue;
      point.copy(r.swimCenter).project(camera);
      const d = Math.hypot(
        px - ((1 + point.x) * box.width) / 2,
        py - ((1 - point.y) * box.height) / 2,
      );
      if (d < radius) {
        nearest = r;
        radius = d;
      }
    }
    return nearest;
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (gesture || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      gesture = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw,
        pitch,
        moved: false,
      };
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (gesture?.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x,
        dy = e.clientY - gesture.y;
      if (Math.hypot(dx, dy) > 6) gesture.moved = true;
      if (gesture.moved && focused !== null) {
        yaw = gesture.yaw - dx * 0.016;
        pitch = T.MathUtils.clamp(gesture.pitch + dy * 0.009, -0.65, 0.68);
      }
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (gesture?.id !== e.pointerId) return;
      const tapped =
        !gesture.moved &&
        Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) <= 6;
      gesture = null;
      if (tapped && focused === null) {
        const fish = pick(e.clientX, e.clientY);
        if (fish) onSelect(fish.id, fish.slot);
      }
    },
    { signal },
  );
  for (const type of ["pointercancel", "lostpointercapture"])
    canvas.addEventListener(
      type,
      (e) => {
        if (gesture?.id === e.pointerId) gesture = null;
      },
      { signal },
    );
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    for (const { node } of residents) node.userData.dispose?.();
    const resources = new Set();
    scene.traverse((o) => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [].concat(
        o.material || [],
        o.customDepthMaterial || [],
      )) {
        resources.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
      }
    });
    for (const item of resources) item.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  draw(0);
  visibility();
  document.addEventListener("visibilitychange", visibility, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      dispose();
      onLoss();
    },
    { signal },
  );
  signal.addEventListener("abort", dispose, { once: true });
  return { focus, choose };
}
