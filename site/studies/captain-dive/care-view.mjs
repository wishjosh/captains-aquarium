import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid67";
import { GROUPER_LENGTH } from "../faceted-habitat/grouper-model.mjs?v=kid67";
import { loadReefModels } from "./reef-fish.mjs?v=kid67";
import { habitatFloor } from "./tank-habitat.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";
import { algae, clamp, floorLine, rocks, rockScale } from "./care-rules.mjs?v=kid67";

const scales = [.232, .264, .304, .348, .398];
const low = (p, h, unit) => h * floorLine - p.bottom * unit;
const artPath = [
  "../../assets/nature/rock_largeA.glb",
  "../../assets/nature/rock_largeC.glb",
];

export function fishWidth(grown, w, h) {
  return scales[grown] * Math.min(w, h * 1.08);
}

export function rockBox(id, p, w, h, grown = 0) {
  const unit = Math.min(w, h), scale = rockScale(grown);
  return { x: p.x * w, y: p.dragY ?? low(p, h, unit) - rocks[id].h * unit * scale / 2,
    w: rocks[id].w * unit * scale, h: rocks[id].h * unit * scale };
}

export function brightenEyesAndHead(model) {
  const body = model.getObjectByName("body").geometry;
  const eye = model.getObjectByName("eyes").geometry;
  for (const [geometry, isEye] of [[body, false], [eye, true]]) {
    const position = geometry.attributes.position;
    const centres = [-1, 1].map(side => {
      const bounds = new T.Box3();
      for (let i = 0; i < position.count; i++) {
        if (Math.sign(position.getX(i)) === side) bounds.expandByPoint(new T.Vector3().fromBufferAttribute(position, i));
      }
      return bounds.getCenter(new T.Vector3());
    });
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      const centre = centres[+(x > 0)];
      const head = 1 - T.MathUtils.smoothstep(y, -.012, -.002);
      position.setXYZ(i, x * (1 + head * .055) + (isEye ? (x - centre.x) * .14 : 0),
        y + (isEye ? (y - centre.y) * .14 : 0), z + (isEye ? (z - centre.z) * .14 : z * head * .065));
    }
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
    geometry.computeVertexNormals();
  }
}

// Care-only mouth and lower lip. The existing model supplies the body, pattern, rig and eyes.
function openMouth(model) {
  const mouth = new T.Group(), shape = new T.SphereGeometry(1, 12, 8);
  const inside = new T.Mesh(shape, new T.MeshBasicMaterial({ color: paint.text }));
  const lip = new T.Mesh(shape, new T.MeshLambertMaterial({ color: paint.tank.sandShade }));
  inside.scale.set(.200, .085, .092);
  inside.position.z = .008;
  lip.scale.set(.183, .041, .113);
  lip.position.y = -.082;
  mouth.position.set(0, -.137, .756);
  mouth.add(inside, lip);
  mouth.visible = false;
  model.add(mouth);
  return mouth;
}

export function boulder(asset, tone, i) {
  const pivot = new T.Group();
  const source = asset.scene.clone();
  source.rotation.y = .5 + i * .84;
  const bounds = new T.Box3().setFromObject(source);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  source.position.sub(center);
  const normalized = new T.Group();
  normalized.scale.set(1 / size.x, 1 / size.y, 1 / size.z);
  normalized.add(source);
  source.traverse(node => {
    if (node.isMesh) node.material = new T.MeshLambertMaterial({ color: tone, flatShading: true });
  });
  pivot.rotation.z = rocks[i].turn;
  pivot.add(normalized);
  return pivot;
}

function canvasSize(canvas, ctx, w, h, dpr) {
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export async function makeCareView(water, glass, effects) {
  const loader = new GLTFLoader();
  const [makeFish, ...stone] = await Promise.all([
    loadReefModels([8]),
    ...artPath.map(p => loader.loadAsync(new URL(p, import.meta.url).href)),
  ]);
  const renderer = new T.WebGLRenderer({ canvas: water, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(paint.foam, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1000);
  camera.position.z = 550;
  const sun = new T.DirectionalLight(paint.card.sun, 2.06);
  sun.position.set(-3, 5, 6);
  scene.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.18), sun);

  const bed = habitatFloor("seabed");
  const colors = bed.geometry.attributes.color, shade = new T.Color(paint.shallows);
  const assigned = new T.Color();
  for (let i = 0; i < colors.count; i++) {
    assigned.fromBufferAttribute(colors, i).lerp(shade, .29);
    colors.setXYZ(i, assigned.r, assigned.g, assigned.b);
  }
  bed.position.z = -130;
  scene.add(bed);

  const backdrop = habitatFloor("surf");
  backdrop.position.z = -165;
  backdrop.material.transparent = true;
  backdrop.material.opacity = .32;
  backdrop.material.depthWrite = false;
  backdrop.renderOrder = -2;
  scene.add(backdrop);

  const stones = rocks.map((_, i) => boulder(stone[i % stone.length], paint.tank.rock[i + 1], i));
  scene.add(...stones);
  const fishes = Array.from({ length: 3 }, () => makeFish(8));
  fishes.forEach(brightenEyesAndHead);
  scene.add(...fishes);
  const mouths = fishes.map(openMouth);
  let ghosts;
  function makeGhosts() {
    const material = new T.MeshBasicMaterial({ color: paint.cloud, transparent: true, opacity: .54, depthWrite: true });
    return fishes.map(() => {
      const fish = makeFish(8);
      fish.traverse(node => { if (node.isMesh) node.material = material; });
      scene.add(fish);
      return fish;
    });
  }

  const moss = glass.getContext("2d"), fx = effects.getContext("2d");
  let w = 1, h = 1, unit = 1;
  function resize() {
    w = Math.max(1, water.clientWidth);
    h = Math.max(1, water.clientHeight);
    unit = Math.min(w, h);
    renderer.setSize(w, h, false);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvasSize(glass, moss, w, h, dpr);
    canvasSize(effects, fx, w, h, dpr);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    bed.scale.set(w, h * .59, 1);
    bed.position.y = -h * .225;
    backdrop.scale.set(w, h * .75, 1);
    backdrop.position.y = -h * .117;
  }

  function ell(ctx, x, y, a, b, color, tilt = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, tilt, 0, Math.PI * 2);
    ctx.fill();
  }

  function algaeAt(wiped, visible) {
    moss.clearRect(0, 0, w, h);
    if (!visible) return;
    const cleared = new Set(wiped);
    for (const [i, p] of algae.entries()) {
      if (cleared.has(i)) continue;
      const r = p.size * unit;
      moss.globalAlpha = .15 + .095 * (i % 5) / 4;
      ell(moss, p.x * w, p.y * h, r, r * .60, paint.weed[i % 3], i);
      if (i % 3 === 0) {
        moss.globalAlpha = .27;
        ell(moss, p.x * w - r * .35, p.y * h, r * .14, r * .10, paint.kelp[p.patch % 4], i);
      }
    }
    moss.globalAlpha = 1;
  }

  function placeFish(node, fish, length) {
    node.position.set(fish.x * w - w / 2, h / 2 - fish.y * h, fish.z);
    node.rotation.set(fish.pitch ?? 0, fish.turn, fish.tilt ?? 0, "YXZ");
    node.scale.setScalar(length / GROUPER_LENGTH);
    node.userData.setTime(fish.swim);
  }

  function draw({ residents, layout, pellets, particles, ripples, trail, grown, result, clock, plates, den }) {
    if (result?.grew && !ghosts) ghosts = makeGhosts();
    for (const [i, rock] of stones.entries()) {
      const box = rockBox(i, layout[i], w, h, grown);
      rock.position.set(box.x - w / 2, h / 2 - box.y, layout[i].dragY !== undefined ? 80 : 55 + i);
      rock.scale.set(box.w, box.h, box.w * .45);
    }
    for (const [i, node] of fishes.entries()) node.visible = i < residents.length;
    for (const [i, fish] of residents.entries()) {
      placeFish(fishes[i], fish, fishWidth(grown, w, h) * (fish.size ?? 1));
      mouths[i].visible = fish.mouth > .06;
      mouths[i].scale.y = Math.max(.07, fish.mouth);
      if (ghosts) {
        ghosts[i].visible = !!result?.grew;
        if (result?.grew) placeFish(ghosts[i], { ...fish, y: fish.y + .11, z: fish.z - 1, swim: result.age > 0 ? .14 : 0 },
          fishWidth(0, w, h));
      }
    }
    renderer.render(scene, camera);

    fx.clearRect(0, 0, w, h);
    const air = clock * .08;
    for (let i = 0; i < 7; i++) {
      const age = (air + i * .167) % 1;
      const x = (i < 4 ? .105 : .89) * w + Math.sin(i * 4.4 + age * 3.1) * 11;
      fx.globalAlpha = .13 + .21 * age;
      ring(x, h * (.86 - age * .73), 1.4 + i % 3, 1.4 + i % 3, paint.foam);
    }
    fx.globalAlpha = 1;
    for (const p of pellets) {
      const r = p.r;
      ell(fx, p.x * w, p.y * h, r + 1, r * .77 + 1, paint.paper, p.age);
      ell(fx, p.x * w, p.y * h, r, r * .77, paint.text, p.age);
      ell(fx, p.x * w - .7, p.y * h - .6, r * .46, r * .29, paint.butter, p.age);
    }
    if (den) drawDen(den, layout, grown, clock);
    // Over each fish, how much of its meal it has had. A full one shows it for a moment.
    for (const { x, y, full, eaten, of } of plates ?? []) {
      const step = 11, wide = step * of + 9, left = clamp(x * w - wide / 2, 3, w - wide - 3);
      const top = clamp(y * h - fishWidth(grown, w, h) * .33 - 17, 3, h - 20);
      fx.globalAlpha = .93;
      fx.fillStyle = full ? paint.mint : paint.paper;
      fx.beginPath();
      fx.roundRect(left, top, wide, 17, 8.5);
      fx.fill();
      fx.globalAlpha = 1;
      for (let i = 0; i < of; i++) {
        const cx = left + 10 + step * i;
        ell(fx, cx, top + 8.5, 4, 4, paint.text);
        ell(fx, cx, top + 8.5, 2.9, 2.9, i < eaten ? paint.butter : paint.paper);
      }
    }
    for (const p of ripples) {
      fx.globalAlpha = Math.max(0, .66 * (1 - p.age / .62));
      ring(p.x * w, p.y * h, 3 + 32 * p.age, 2 + 10 * p.age, paint.foam);
    }
    for (const p of trail) {
      fx.globalAlpha = Math.max(0, .28 * (1 - p.age / .34));
      ring(p.x * w, p.y * h, 9 + 17 * p.age, 9 + 17 * p.age, paint.foam);
    }
    for (const p of particles) {
      fx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
      const x = p.x * w, y = p.y * h;
      if (p.kind === "spark") {
        fx.strokeStyle = paint.foam;
        fx.lineWidth = 2.1;
        fx.beginPath();
        fx.moveTo(x - p.r, y); fx.lineTo(x + p.r, y);
        fx.moveTo(x, y - p.r); fx.lineTo(x, y + p.r);
        fx.stroke();
      } else if (p.kind === "air") {
        ring(x, y, p.r, p.r, paint.foam);
      } else ell(fx, x, y, p.r, p.r * .70, paint.tank.pebble[1]);
    }
    fx.globalAlpha = 1;
  }

  const shape = [[-.48, .5], [-.5, .1], [-.3, -.38], [.02, -.5], [.34, -.36], [.5, .12], [.46, .5]];
  function outline(x, y, wide, tall) {
    fx.beginPath();
    for (const [a, b] of shape) fx.lineTo(x + a * wide, y + b * tall);
    fx.closePath();
  }
  // Where the rock is to go, the rock that goes there, and what the shy fish is thinking of.
  function drawDen({ target, mover, held, fish }, layout, grown, clock) {
    const place = rockBox(mover, { x: target, bottom: 0 }, w, h, grown), rock = rockBox(mover, layout[mover], w, h, grown);
    const beat = .5 + .5 * Math.sin(clock * 3.6);
    fx.save();
    fx.lineJoin = fx.lineCap = "round";
    outline(place.x, place.y, place.w, place.h);
    fx.globalAlpha = .28 + .16 * beat;
    fx.fillStyle = paint.butter;
    fx.fill();
    fx.globalAlpha = 1;
    for (const [color, width] of [[paint.text, 5], [paint.butter, 2.6]]) {
      fx.setLineDash([9, 8]);
      fx.strokeStyle = color;
      fx.lineWidth = width;
      fx.stroke();
    }
    fx.setLineDash([]);
    if (!held) {
      outline(rock.x, rock.y, rock.w * 1.1, rock.h * 1.12);
      fx.globalAlpha = .55 + .45 * beat;
      fx.strokeStyle = paint.butter;
      fx.lineWidth = 4;
      fx.stroke();
      // The way from one to the other.
      const way = Math.sign(place.x - rock.x), from = rock.x + way * rock.w * .3, to = place.x - way * place.w * .12;
      const y = Math.min(rock.y, place.y) - rock.h * .72, top = y - 20;
      for (const [color, width] of [[paint.text, 7], [paint.paper, 4]]) {
        fx.globalAlpha = 1;
        fx.strokeStyle = color;
        fx.lineWidth = width;
        fx.beginPath();
        fx.moveTo(from, y);
        fx.quadraticCurveTo((from + to) / 2, top - 12, to, y);
        fx.moveTo(to - way * 13, y - 9);
        fx.lineTo(to, y);
        fx.lineTo(to - way * 1, y - 16);
        fx.stroke();
      }
    }
    fx.restore();
    if (!fish) return;
    const span = fishWidth(grown, w, h), bx = clamp(fish.x * w + fish.face * span * .3, 30, w - 30), by = Math.max(24, fish.y * h - span * .34 - 20);
    ell(fx, bx - fish.face * 14, by + 24, 3.5, 3.5, paint.paper);
    ell(fx, bx - fish.face * 9, by + 17, 5, 5, paint.paper);
    ell(fx, bx, by, 25, 17, paint.paper);
    outline(bx, by + 1, 26, 18);
    fx.fillStyle = paint.tank.rock[2];
    fx.fill();
  }

  function ring(x, y, rx, ry, color) {
    fx.strokeStyle = color;
    fx.lineWidth = 1.3;
    fx.beginPath();
    fx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    fx.stroke();
  }

  return {
    resize, draw, algaeAt,
    get width() { return w; },
    get height() { return h; },
    get unit() { return unit; },
  };
}
