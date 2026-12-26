import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { loadReefModels } from '../captain-dive/reef-fish.mjs?v=kid48';
import { createGurnard } from './gurnard-model.mjs?v=kid48';
import { createCatshark } from './catshark-model.mjs';

const canvas = document.querySelector('canvas');
const status = document.querySelector('#status');
const names = document.querySelector('#names');
const query = new URLSearchParams(location.search);

const viewNames = ['side', 'top', 'front', 'angle'];
const shot = query.get('shot') ?? '';
const capture = query.get('capture') === '1';
const still = capture || query.has('t');
const fixedTime = Number(query.get('t') ?? 0.24);
const orbitYaw = query.has('yaw') ? Number(query.get('yaw')) : null;

const state = {
  motion: 'swim',
  turn: 'straight',
  mode: 'color',
  view: 'angle',
  sand: false,
  compare: false,
};

const parts = shot.split('-');
if (viewNames.includes(parts.at(-1))) state.view = parts.at(-1);
if (['clay', 'color', 'wire'].includes(parts[0])) state.mode = parts[0];
if (parts.includes('left')) state.turn = 'left';
if (parts.includes('right')) state.turn = 'right';
if (parts.includes('stop')) state.motion = 'stop';
if (shot === 'phone-sand' || parts.includes('sand')) state.sand = true;
if (shot === 'compare' || parts[0] === 'compare') state.compare = true;
if (capture) document.body.classList.add('capture');

const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(capture ? 1 : Math.min(devicePixelRatio, 1.5));

const scene = new T.Scene();
// Same tank lighting as gurnard-study.mjs and tank-scene.mjs.
const hemi = new T.HemisphereLight('#f1fff7', '#9eae91', 2.1);
scene.add(hemi);
const key = new T.DirectionalLight('#fff0cf', 2.1);
key.position.set(-3, 6, 5);
scene.add(key);

const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 30);
const shark = createCatshark();
scene.add(shark);
const { bellyY } = shark.userData;
const floorY = bellyY - 0.11;

const clay = new T.MeshStandardMaterial({
  color: '#a7a8a4',
  flatShading: true,
  roughness: 0.82,
  side: T.DoubleSide,
});
const wire = new T.MeshBasicMaterial({
  color: '#aaceca',
  wireframe: true,
  side: T.DoubleSide,
});

// Deep-sea sand seabed + dark faceted basalt rocks (matching tank-habitat faceted style).
const habitatGroup = new T.Group();
const sandGeometry = new T.PlaneGeometry(24, 24, 96, 96);
sandGeometry.rotateX(-Math.PI / 2);
const sandColors = [];
const sandPos = sandGeometry.attributes.position;
const sandTint = new T.Color();
for (let i = 0; i < sandPos.count; i++) {
  const x = sandPos.getX(i);
  const z = sandPos.getZ(i);
  const worldX = x + 6.8;
  const wave = Math.sin(z * 5.2 + worldX * 1.4 + Math.sin(worldX * 2.3)) * 0.5 + 0.5;
  const grain = Math.sin(z * 13 + worldX * 11) * Math.cos(worldX * 19 - z * 7);
  sandPos.setY(i, Math.sin(z * 1.8 + worldX * 0.8) * 0.025 + wave * 0.015);
  // Cooler deep-sea sand fading toward dark teal behind the rocks.
  const depthFade = T.MathUtils.smoothstep(worldX, -4.5, 2.5);
  sandTint.set('#284350').lerp(new T.Color('#6f7465'), 0.35 + 0.65 * depthFade);
  sandTint.multiplyScalar(0.68 + 0.16 * wave + 0.04 * grain);
  sandColors.push(sandTint.r, sandTint.g, sandTint.b);
}
sandGeometry.computeVertexNormals();
sandGeometry.setAttribute('color', new T.Float32BufferAttribute(sandColors, 3));
const sandMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 1,
});
const sand = new T.Mesh(sandGeometry, sandMaterial);
sand.position.set(6.8, floorY, 0);
habitatGroup.add(sand);

// Faceted deep-sea basalt boulders behind the sand lane.
const rockGeometry = new T.DodecahedronGeometry(1, 0);
const rockMaterial = new T.MeshStandardMaterial({
  color: '#203748',
  flatShading: true,
  roughness: 0.95,
});
const darkRockMaterial = new T.MeshStandardMaterial({
  color: '#142636',
  flatShading: true,
  roughness: 0.96,
});
const rockSpecs = [
  [-2.15, floorY + 0.45, -1.75, 1.35, 0.92, 1.15, 0.4, rockMaterial],
  [-1.75, floorY + 0.72,  0.55, 1.05, 1.12, 0.98, 1.1, darkRockMaterial],
  [-2.35, floorY + 0.40,  2.15, 1.25, 0.80, 1.05, 2.2, rockMaterial],
  [-1.15, floorY + 0.16, -2.55, 0.65, 0.34, 0.55, 0.9, darkRockMaterial],
  [ 1.35, floorY + 0.12, -2.50, 0.55, 0.28, 0.48, 1.7, rockMaterial],
  [-0.95, floorY + 0.16,  2.65, 0.58, 0.30, 0.52, 0.2, darkRockMaterial],
];
for (const [x, y, z, sx, sy, sz, ry, mat] of rockSpecs) {
  const boulder = new T.Mesh(rockGeometry, mat);
  boulder.position.set(x, y, z);
  boulder.scale.set(sx, sy, sz);
  boulder.rotation.set(0.15, ry, 0.1);
  habitatGroup.add(boulder);
}

// Soft belly shadow over the sand.
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const sctx = shadowCanvas.getContext('2d');
const grad = sctx.createRadialGradient(32, 32, 4, 32, 32, 31);
grad.addColorStop(0, 'rgba(10, 18, 24, 0.58)');
grad.addColorStop(1, 'rgba(10, 18, 24, 0)');
sctx.fillStyle = grad;
sctx.fillRect(0, 0, 64, 64);
const shadowMap = new T.CanvasTexture(shadowCanvas);
const shadowMaterial = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
});
const shadowGeometry = new T.PlaneGeometry(0.62, 1.78);
shadowGeometry.rotateX(-Math.PI / 2);
const shadow = new T.Mesh(shadowGeometry, shadowMaterial);
shadow.position.y = floorY + 0.04;
habitatGroup.add(shadow);
scene.add(habitatGroup);

const materials = new Map();
shark.traverse((o) => {
  if (o.isMesh) materials.set(o, o.material);
});

const views = {
  side: [4.2, 0.08, 0],
  top: [0, 4.4, 0],
  front: [0, 0.18, 4.2],
  angle: [3.3, 1.9, 2.25],
};

let neighbors = [];
let loading;
let elapsed = 0;
let last = 0;
let frame = 0;
let dead = false;

async function loadNeighbors() {
  if (!loading) {
    loading = loadReefModels([3, 8]).then((make) => {
      if (dead) return;
      const bream = make(3);
      const grouper = make(8);
      const gurnard = createGurnard({ length: 1.56, bodyColor: 'redder' });
      gurnard.userData.setSpread(1);
      neighbors = [bream, grouper, gurnard];
      neighbors.forEach((node) => scene.add(node));
    });
  }
  return loading;
}

const controls = [...document.querySelectorAll('[data-control] button')];
function updateButtons() {
  names.hidden = !state.compare || neighbors.length !== 3;
  for (const button of controls) {
    const kind = button.parentElement.dataset.control;
    const value = button.dataset.value;
    button.setAttribute(
      'aria-pressed',
      String(kind === 'scene' ? state[value] : state[kind] === value),
    );
    button.disabled =
      state.compare && (kind === 'mode' || kind === 'view' || kind === 'turn' || value === 'sand');
  }
}

function placeCamera(direction, center, width, height) {
  const aspect = canvas.clientWidth / canvas.clientHeight;
  const span = Math.max(width, height * aspect);
  camera.left = -span / 2;
  camera.right = span / 2;
  camera.top = span / 2 / aspect;
  camera.bottom = -camera.top;
  camera.position.set(...direction).add(center);
  camera.up.set(...(direction[0] === 0 && direction[2] === 0 ? [1, 0, 0] : [0, 1, 0]));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

const turnMap = { left: 1, straight: 0, right: -1 };

function draw(t, yawOverride = orbitYaw) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const pixelRatio = renderer.getPixelRatio();
  if (
    canvas.width !== Math.floor(w * pixelRatio) ||
    canvas.height !== Math.floor(h * pixelRatio)
  ) {
    renderer.setSize(w, h, false);
  }

  const isComparing = state.compare && neighbors.length === 3;
  const showHabitat = state.sand && !isComparing;
  habitatGroup.visible = showHabitat;

  // Deep-sea darker lighting when showing the deep-sea dive shot (phone-sand).
  const isDeepDive = shot === 'phone-sand';
  hemi.intensity = isDeepDive ? 1.35 : 2.1;
  key.intensity = isDeepDive ? 1.45 : 2.1;
  scene.background = new T.Color(
    isDeepDive ? '#0f2331' : showHabitat ? '#162f3c' : '#203c49',
  );

  const poseTime = state.motion === 'stop' && !isComparing ? 0 : t;
  const turnValue = isComparing ? 0 : turnMap[state.turn];
  shark.position.set(0, 0, 0);
  shark.rotation.set(0, 0, 0);
  shark.userData.setTurn(turnValue);
  shark.userData.setTime(poseTime);

  for (const [mesh, original] of materials) {
    mesh.material =
      isComparing || state.mode === 'color'
        ? original
        : state.mode === 'clay'
          ? clay
          : wire;
  }

  neighbors.forEach((node) => {
    node.visible = isComparing;
  });

  if (isComparing) {
    // Same row convention as gurnard-study: along -Z (screen-right from +X camera).
    const row = [...neighbors, shark];
    const zSlots = [2.82, 0.96, -0.92, -2.82];
    row.forEach((node, i) => {
      node.position.set(0, 0.01, zSlots[i]);
      node.rotation.y = -0.32;
      if (node !== shark) node.userData.setTime(t);
    });
    placeCamera([5.2, 1.55, 0], new T.Vector3(0, -0.02, 0), 7.75, 1.15);
  } else {
    let direction = views[state.view];
    const center = new T.Vector3(0, 0, 0);
    let width = 2.08;
    let height = state.view === 'top' ? 1.25 : 1.05;

    if (state.view === 'front') {
      width = 1.05;
      height = 0.72;
    }
    if (shot === 'phone-note') {
      direction = [3.1, 1.65, 1.85];
      width = 2.06;
      height = 1.08;
      center.set(0, 0.01, 0);
    }
    if (shot === 'phone-sand') {
      // Far dive distance: shark renders at ~95px long on a 390px wide screen,
      // passing over deep-sea sand in front of dark basalt boulders with deep water above.
      // Orthographic camera placed far enough along the ray so foreground sand stays in front of near plane.
      direction = [11.0, 2.8, 4.15];
      width = 6.65;
      height = 3.85;
      center.set(-0.25, 0.22, 0.15);
    }
    if (shot === 'swim-angle') {
      direction = [3.3, 1.9, 2.2];
      width = 2.15;
      height = 1.18;
    }
    if (shot === 'swim-top') {
      direction = [0, 4.4, 0];
      width = 2.15;
      height = 1.18;
    }
    if (shot === 'turn' || yawOverride !== null) {
      const yaw = yawOverride ?? 0;
      const r = 4.2;
      direction = [Math.cos(yaw) * r, 1.45, Math.sin(yaw) * r];
      width = 2.18;
      height = 1.22;
    }

    placeCamera(direction, center, width, height);
  }

  renderer.render(scene, camera);
}

function measureComparison() {
  const row = [...neighbors, shark];
  if (row.length !== 4) throw new Error('Comparison is not ready');
  const v = new T.Vector3();
  return row.map((node, i) => {
    row.forEach((other) => {
      other.visible = other === node;
    });
    renderer.render(scene, camera);
    const { calls, triangles } = renderer.info.render;
    node.updateMatrixWorld(true);
    node.traverse((o) => o.skeleton?.update());
    const local = new T.Matrix4().copy(node.matrixWorld).invert();
    const bounds = new T.Box3();
    const eyes = [];
    node.traverse((o) => {
      if (!o.isMesh) return;
      const index = o.geometry.index;
      const count = index ? index.count : o.geometry.attributes.position.count;
      const ranges = o.geometry.userData.eyeRanges;
      const isEye = ranges || o.userData.sourceMaterial === 'Eyes' || o.name === 'RedSnapper_2';
      const eyeBounds = [new T.Box3(), new T.Box3()];
      for (let j = 0; j < count; j++) {
        const vertex = index ? index.getX(j) : j;
        o.getVertexPosition(vertex, v).applyMatrix4(o.matrixWorld).applyMatrix4(local);
        bounds.expandByPoint(v);
        if (isEye && (!ranges || ranges.some(([start, end]) => vertex >= start && vertex < end))) {
          eyeBounds[v.x < 0 ? 0 : 1].expandByPoint(v);
        }
      }
      for (const box of eyeBounds) {
        if (!box.isEmpty()) eyes.push(box.getSize(new T.Vector3()).toArray());
      }
    });
    row.forEach((other) => {
      other.visible = true;
    });
    return {
      i,
      calls,
      triangles,
      min: bounds.min.toArray(),
      max: bounds.max.toArray(),
      eyes,
    };
  });
}

function measureScreenSize() {
  shark.updateMatrixWorld(true);
  const v = new T.Vector3();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  shark.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).project(camera);
      const px = ((v.x + 1) * 0.5) * w;
      const py = ((1 - v.y) * 0.5) * h;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }
  });
  return { widthPx: maxX - minX, heightPx: maxY - minY };
}

function animate(ms) {
  if (dead) return;
  const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0;
  last = ms;
  if (state.motion === 'swim') elapsed += dt;
  draw(elapsed);
  frame = requestAnimationFrame(animate);
}

for (const button of controls) {
  button.addEventListener('click', async () => {
    const kind = button.parentElement.dataset.control;
    const value = button.dataset.value;
    if (kind === 'scene') {
      state[value] = !state[value];
      updateButtons();
      if (state.compare) {
        status.textContent = '비교할 물고기를 불러오는 중입니다.';
        try {
          await loadNeighbors();
          status.textContent = '';
        } catch (error) {
          state.compare = false;
          status.textContent = '비교할 물고기를 불러올 수 없습니다.';
          console.error(error);
        }
      }
    } else {
      state[kind] = value;
    }
    updateButtons();
    if (still) draw(fixedTime);
    else draw(elapsed);
  });
}

updateButtons();
if (state.compare) {
  await loadNeighbors();
  updateButtons();
}

window.catsharkStudy = {
  draw,
  measureComparison,
  measureScreenSize,
  inspect: () => ({ ...state, ...shark.userData.inspect() }),
};

draw(fixedTime);
if (!still) {
  elapsed = 0;
  frame = requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  if (still) draw(fixedTime);
});

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  dead = true;
  cancelAnimationFrame(frame);
  shark.userData.dispose();
  neighbors.forEach((node) => node.userData.dispose());
  for (const res of [
    clay,
    wire,
    sandGeometry,
    sandMaterial,
    rockGeometry,
    rockMaterial,
    darkRockMaterial,
    shadowGeometry,
    shadowMaterial,
    shadowMap,
  ]) {
    res.dispose();
  }
  renderer.dispose();
});
