import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { loadReefModels } from "./reef-fish.mjs?v=kid74";
import { homePose, shoalScale, tankLengths } from "./tank-rules.mjs?v=kid74";
import { reefSizes } from "./reef-size.mjs?v=kid74";
import { GURNARD_ID, CATSHARK_ID, STINGRAY_ID, LIONFISH_ID, GREATER_AMBERJACK_ID } from "./reef-species.mjs?v=kid74";
import { habitatFloor } from "./tank-habitat.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

function light(scene) {
  scene.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1));
  const sun = new T.DirectionalLight(paint.card.sun, 2.1);
  sun.position.set(-3, 6, 5);
  scene.add(sun);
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

export async function createTank(
  canvas,
  collection,
  badges,
  { onSelect, onPortrait, onLoss, signal, previews },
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
  // One renderer for stills, guide portraits and the single active tank.
  const floors = new Map();
  scene.add(scenery);
  const overviewCamera = new T.OrthographicCamera(-.5, .5, .5, -.5, .05, 10);
  overviewCamera.position.z = 2;
  renderer.setSize(320, 216, false);
  for (const [kind, image] of previews) {
    const landscape = habitatFloor(kind);
    floors.set(kind, landscape);
    scenery.add(landscape);
    renderer.render(scene, overviewCamera);
    image.src = canvas.toDataURL("image/png");
    landscape.visible = false;
  }
  let current = null, floor = null, compactArrivals = false;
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
      const ray = card.id === STINGRAY_ID;
      if (ray) node.userData.setPose(.35, .52, 0, 1);
      const lion = card.id === LIONFISH_ID;
      // Measured and photographed with the fans open: they are what this fish came to show.
      if (lion) node.userData.setPose(.4, 1, 0, 0);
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
        node.rotation.set(0, -1.18, card.id === GURNARD_ID ? -.26 : card.id === CATSHARK_ID ? -.14 : 0);
        node.position.copy(shift).negate();
        if (ray || lion) {
          if (ray) node.rotation.set(.63, -.57, .27);
          else node.rotation.set(.2, -.74, 0);
          node.position.set(0, 0, 0);
          node.position.sub(drawnBounds(node).getCenter(point));
        }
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
  }
  function walkOnSand(r, halfW, size) {
    const model = r.node.userData;
    const width = r.place.range * halfW;
    const speed = model.strideLength * size / model.strideDuration;
    const radius = Math.min(.38, width * .53);
    const angle = .5 + t * speed / radius;
    const spread = T.MathUtils.smoothstep(Math.cos(t * .68 + 2.6), .6, 1);
    r.node.position.set((r.place.x - .5) * halfW * 2 + radius * Math.sin(angle),
      (.5 - r.place.y) * camera.top * 2 - model.footY * size + .12 * size * spread,
      .21 + radius * Math.cos(angle));
    r.node.rotation.y = Math.PI / 2 + angle;
    r.node.rotation.z = 0;
    model.setTime(t, spread);
    r.swimCenter.copy(r.node.position);
  }
  function draw(dt) {
    if (!current) return;
    t += dt;
    const halfW =
      focused === null
        ? Math.max(2.65, aspect * 1.95)
        : focused === STINGRAY_ID ? Math.max(1.15, aspect * .88)
          : Math.max(0.87, aspect * 0.62, closeSpan * 0.56);
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfW / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    const local = focused === null;
    if (local) floor.scale.set(halfW*2, camera.top*2, 1);
    const distance = focused === null ? 24 : 6;
    camera.position.set(
      distance * Math.sin(yaw) * Math.cos(pitch),
      distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    // The ray is the same size in the dive; its length here is with the tail curled as it is drawn.
    const lengths = local && tankLengths(residents.filter(r => r.place && r.slot === 0).map(r => ({
      id: r.id, sea: r.id === STINGRAY_ID ? r.span : reefSizes[r.id].length, members: collection[r.id].visible,
    })), reefSizes[GREATER_AMBERJACK_ID].length);
    // The longest fish of all, the amberjack: room for the names, and clear of the roof on small screens.
    const longest = Math.min(.7 * halfW, camera.top * .76);
    for (const r of residents) {
      const show = focused === null ? !!r.place
        : r.id === focused && r.slot === focusedSlot;
      r.node.visible = show;
      if (!show) continue;
      const members = collection[r.id].visible;
      const pose = local ? homePose(r.place, r.slot, members, t) : { size: 1 };
      if (local) {
        r.node.position.set((pose.x - .5)*halfW*2, (.5 - pose.y)*camera.top*2, pose.z);
        r.node.rotation.y = pose.heading;
        pose.size *= lengths[r.id] / shoalScale(members) * longest / r.span;
      } else {
        r.node.position.set(0, 0.035 * Math.sin(t), 0).sub(r.shift);
        r.node.rotation.set(0, -1.18, r.id === GURNARD_ID ? -.34 : r.id === CATSHARK_ID ? -.12 : 0);
      }
      r.node.scale.copy(r.baseScale).multiplyScalar(pose.size);
      r.swimCenter.copy(r.node.position);
      if (r.id === STINGRAY_ID) {
        const raised = local ? T.MathUtils.smoothstep(Math.cos(t * .55 + 2.5), .30, .92) : .52;
        if (local) {
          r.node.position.set((r.place.x - .5) * halfW * 2 + .45 * raised * Math.sin(t * .8),
            (.5 - r.place.y) * camera.top * 2 + .47 * raised, .46);
          r.node.rotation.set(.24, -.64 + .30 * raised * Math.cos(t), 0);
        } else {
          r.node.position.set(-.10, .04, .08);
          r.node.rotation.set(.53, -.57, .24);
        }
        r.node.userData.setPose(t, raised, 0, 1);
        r.swimCenter.copy(r.node.position);
      } else if (local && r.id === GURNARD_ID) {
        walkOnSand(r, halfW, pose.size);
      } else if (local) {
        point.copy(r.center).multiplyScalar(pose.size).applyAxisAngle(upward, pose.heading);
        r.node.position.sub(point);
      }
      if (!local && r.id === GURNARD_ID) r.node.userData.setTime(t, 1);
      else if (r.id === CATSHARK_ID) {
        r.node.userData.update?.(dt, local ? .22 * Math.sin(.34 * t) : 0);
      } else if (r.id === LIONFISH_ID) {
        // Alone in the tank it opens and folds its fans slowly, and stays open in the close view.
        r.node.userData.setPose(t, local ? .5 + .5 * T.MathUtils.smoothstep(Math.sin(t * .42), -.5, .6) : .95, 0, .2);
      } else if (r.id !== GURNARD_ID && r.id !== STINGRAY_ID) r.node.userData.update?.(dt);
      const badge = badges.get(r.id);
      if (r.slot === (focused === null ? 0 : focusedSlot) && badge && !badge.hidden) {
        point.copy(r.swimCenter);
        point.project(camera);
        const width = canvas.clientWidth,
          height = canvas.clientHeight;
        badge.style.left =
          Math.max(42, Math.min(width - 42, ((1 + point.x) * width) / 2)) +
          "px";
        const clearance = local ? Math.min(width * .14, height * .133) : height * .24;
        badge.style.top =
          Math.max(23, ((1 - point.y) * height) / 2 - clearance) + "px";
      }
    }
    renderer.render(scene, camera);
  }
  function animate(now) {
    if (disposed || !current || document.hidden) return;
    if (!last || now - last >= 1000 / 30 - 1) {
      draw(last ? Math.min(0.08, (now - last) / 1000) : 0);
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && !document.hidden && current && residents.some(r => r.place))
      frame = requestAnimationFrame(animate);
  }
  function focus(id, slot = 0) {
    if (disposed || !current) return;
    focused = id;
    focusedSlot = slot;
    closeSpan = residents.find((r) => r.id === id)?.span ?? 0;
    yaw = 0;
    pitch = id === null ? 0 : 0.13;
    scenery.visible = id === null;
    for (const [s, b] of badges)
      b.hidden = id !== null ? id !== s : compactArrivals || !current.ids.includes(s);
    draw(0);
  }
  function choose(group, compact) {
    if (disposed) return;
    current = group;
    compactArrivals = compact;
    if (floor) floor.visible = false;
    if (!group) {
      gesture = null;
      visibility();
      return;
    }
    floor = floors.get(group.scene);
    floor.visible = true;
    for (const r of residents) r.place = group.places.find(p => p.id === r.id);
    resize();
    focus(null);
    visibility();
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
  const observer = new ResizeObserver(() => {
    resize();
    draw(0);
  });
  observer.observe(canvas);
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
