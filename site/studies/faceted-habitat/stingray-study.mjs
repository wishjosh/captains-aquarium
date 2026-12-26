
import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { createStingray } from './stingray-model.mjs';
import { createGurnard } from './gurnard-model.mjs?v=kid46';
import { createCatshark } from './catshark-model.mjs?v=kid46';
import { loadReefModels } from '../captain-dive/reef-fish.mjs?v=kid46';

const query = new URLSearchParams(location.search);
const shot = query.get('shot') ?? '';
const capture = query.get('capture') === '1';
const fixedTime = query.has('t') ? Number(query.get('t')) : null;
const parts = shot.split('-');
const views = {
  top: [0, 1, 0], side: [1, .052, 0], front: [0, .18, 1],
  angle: [2.25, 2.8, 3.1], below: [0, -1, 0],
};
const selected = (choices, fallback) => choices.find(choice => parts.includes(choice)) ?? fallback;
const state = {
  view: selected(Object.keys(views), 'angle'),
  mode: selected(['clay', 'color', 'wire'], 'color'),
  motion: selected(['rest', 'rise', 'swim', 'stop'], shot === 'phone-note' ? 'stop' : 'swim'),
  turn: selected(['left', 'right'], 'straight'),
  sand: parts.includes('sand') || shot === 'rise',
  compare: shot === 'compare',
};

if (capture) document.body.classList.add('capture');
const canvas = document.querySelector('canvas');
const names = document.querySelector('#names');
const status = document.querySelector('#status');
const buttons = Array.from(document.querySelectorAll('button[data-value]'));
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: capture });
renderer.setPixelRatio(capture ? 1 : Math.min(devicePixelRatio, 1.5));
const scene = new T.Scene();
const tankBackground = new T.Color('#17303b');
const seaBackground = new T.Color('#102836');
const seaFog = new T.FogExp2(seaBackground, .070);
const hemi = new T.HemisphereLight('#f1fff7', '#9eae91', 2.1);
const key = new T.DirectionalLight('#fff0cf', 2.1);
key.position.set(-3, 6, 5);
const bellyFill = new T.DirectionalLight('#fff4df', 0);
bellyFill.position.set(-1, -4, 3);
scene.add(hemi, key, bellyFill);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .05, 55);
const ray = createStingray();
scene.add(ray);

const modelMaterials = new Map();
ray.traverse(node => { if (node.isMesh) modelMaterials.set(node, node.material); });
const clay = new T.MeshStandardMaterial({ color: '#a7a8a4', flatShading: true, roughness: .82 });
const wire = new T.MeshBasicMaterial({ color: '#aaceca', wireframe: true });
const floor = ray.userData.bellyY;
const { width: discWidth } = ray.userData.inspect();
const disc = ray.getObjectByName('disc').geometry;
const habitat = new T.Group();
scene.add(habitat);
const seabed = new T.PlaneGeometry(22, 22, 90, 90);
seabed.rotateX(-Math.PI / 2);
const sandPositions = seabed.getAttribute('position');
const sandColors = [];
const sandShade = new T.Color();
for (let i = 0; i < sandPositions.count; i++) {
  const x = sandPositions.getX(i), z = sandPositions.getZ(i);
  const near = 1 - T.MathUtils.smoothstep(Math.hypot(x, z), 1.6, 2.7);
  const ripple = Math.sin(4.7 * z + .5 * x + Math.sin(1.2 * x));
  const grain = Math.cos(37 * x + 17 * z) * Math.sin(36 * z - 23 * x);
  sandPositions.setY(i, floor + (1 - near) * (.047 * ripple + .012 * grain));
  sandShade.set('#58625c').multiplyScalar(.94 + .09 * ripple + .065 * grain);
  sandColors.push(sandShade.r, sandShade.g, sandShade.b);
}
seabed.computeVertexNormals();
seabed.setAttribute('color', new T.Float32BufferAttribute(sandColors, 3));
const sandMaterial = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
habitat.add(new T.Mesh(seabed, sandMaterial));

const rockGeometry = new T.DodecahedronGeometry(1, 0);
const basalt = new T.MeshStandardMaterial({ color: '#213944', roughness: .98, flatShading: true });
for (const [x, z, sx, sy, sz, yaw] of [
  [-3.8, -4, 1.9, 1, 1.2, .6], [-2.7, -4.9, 1.4, .63, 1, -.2],
  [3, -3.7, 1.35, .6, 1.1, .7], [4.4, -4.6, 1.6, 1.25, .95, .4],
  [-1.9, -3.4, .58, .26, .64, 1.2], [2, -2.2, .49, .20, .33, .4],
]) {
  const rock = new T.Mesh(rockGeometry, basalt);
  rock.position.set(x, floor + sy / 3, z);
  rock.scale.set(sx, sy, sz);
  rock.rotation.set(.18, yaw, -.12);
  habitat.add(rock);
}

const shadowImage = document.createElement('canvas');
shadowImage.width = shadowImage.height = 64;
const ctx = shadowImage.getContext('2d');
const gradient = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
gradient.addColorStop(0, 'rgba(11,22,24,0.84)');
gradient.addColorStop(.57, 'rgba(11,22,24,0.48)');
gradient.addColorStop(1, 'rgba(11,22,24,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const shadowMap = new T.CanvasTexture(shadowImage);
const shadowMaterial = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
const shadowGeometry = new T.PlaneGeometry(1.72, 1.52);
shadowGeometry.rotateX(-Math.PI / 2);
const shadow = new T.Mesh(shadowGeometry, shadowMaterial);
shadow.position.y = floor + .002;
habitat.add(shadow);

// Broken shallow ridges cross parts of the rim so a little sand hides the resting edge.
const coverPositions = [], coverColors = [], coverFaces = [];
const restDisc = disc.getAttribute('restPos');
const rim = disc.userData.rim;
for (const side of [0, 1]) {
  for (const [start, end] of side === 0 ? [[3, 7], [10, 14]] : [[5, 10], [12, 15]]) {
    const base = coverPositions.length / 3;
    for (let i = start; i <= end; i++) {
      const id = rim[i][side];
      const x = restDisc.getX(id) * discWidth, z = restDisc.getZ(id) * discWidth;
      const weight = Math.sin(Math.PI * (i - start) / (end - start));
      for (const offset of [-.057 * weight, -.016 * weight, .038, .095]) {
        const ridge = 1 - Math.min(1, Math.abs(offset) * 14);
        const height = floor + .002 + .034 * weight * ridge;
        coverPositions.push(x + Math.sign(x) * offset, height, z);
        sandShade.set('#58625c').multiplyScalar(.95 + .11 * ridge);
        coverColors.push(sandShade.r, sandShade.g, sandShade.b);
      }
      if (i === start) continue;
      for (let k = 0; k < 3; k++) {
        const a = base + (i - start - 1) * 4 + k;
        coverFaces.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
    }
  }
}
const coverGeometry = new T.BufferGeometry();
coverGeometry.setAttribute('position', new T.Float32BufferAttribute(coverPositions, 3));
coverGeometry.setAttribute('color', new T.Float32BufferAttribute(coverColors, 3));
coverGeometry.setIndex(coverFaces);
coverGeometry.computeVertexNormals();
const coverMaterial = sandMaterial.clone();
coverMaterial.side = T.DoubleSide;
coverMaterial.transparent = true;
const cover = new T.Mesh(coverGeometry, coverMaterial);
habitat.add(cover);

const place = new T.Vector3();
const projected = new T.Vector3();
const box = new T.Box3();
const compareView = [3.5, 1.75, 2.5];
let neighbors = [];
let loading;
let time = fixedTime ?? 0;
let lift = ['rest', 'rise'].includes(state.motion) ? 0 : 1;
let turn = state.turn === 'left' ? 1 : state.turn === 'right' ? -1 : 0;
let riseStart = time;
let last = 0;
let frame;
let dead = false;

async function loadComparison() {
  loading ??= loadReefModels([8], { sea: true }).then(make => {
    if (dead) return;
    const gurnard = createGurnard({ length: 1.56, bodyColor: 'redder' });
    gurnard.userData.setSpread(1);
    neighbors = [gurnard, createCatshark({ length: 1.75 }), make(8)];
    scene.add(...neighbors);
  });
  return loading;
}

function placeCamera(direction, center, horizontal, vertical, aspect) {
  const halfWidth = Math.max(horizontal, vertical * aspect) / 2;
  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = halfWidth / aspect;
  camera.bottom = -camera.top;
  const overhead = direction[0] === 0 && direction[2] === 0;
  camera.up.set(0, overhead ? 0 : 1, overhead ? 1 : 0);
  camera.position.set(...direction).normalize().multiplyScalar(7).add(center);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function projectedBounds(meshes) {
  box.makeEmpty();
  ray.updateMatrixWorld(true);
  for (const mesh of meshes) {
    const pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      projected.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).project(camera);
      box.expandByPoint(projected);
    }
  }
  return {
    marginPx: Math.min((1 + box.min.x) * canvas.clientWidth / 2, (1 - box.max.x) * canvas.clientWidth / 2,
      (1 + box.min.y) * canvas.clientHeight / 2, (1 - box.max.y) * canvas.clientHeight / 2),
    widthPx: (box.max.x - box.min.x) * canvas.clientWidth / 2,
    heightPx: (box.max.y - box.min.y) * canvas.clientHeight / 2,
  };
}

const closeFraming = {
  top: [1.8, 3.55, -.93], side: [3.80, .63, -.94], front: [1.81, .58, -.33],
  angle: [2.85, 1.9, -.80], below: [1.8, 3.55, -.93],
};
const ease = T.MathUtils.smoothstep;

function draw(at = time, yaw = null, liftOverride = null) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (renderer.domElement.width !== Math.floor(width * renderer.getPixelRatio())
      || renderer.domElement.height !== Math.floor(height * renderer.getPixelRatio())) {
    renderer.setSize(width, height, false);
  }
  const compare = state.compare && neighbors.length === 3;
  const ground = !compare && state.sand;
  const liftValue = liftOverride ?? lift;
  const oceanShot = shot.startsWith('phone-sand');
  const underwater = ground && (oceanShot || shot === 'rise');
  habitat.visible = ground && state.view !== 'below';
  scene.background = underwater ? seaBackground : tankBackground;
  scene.fog = underwater ? seaFog : null;
  hemi.intensity = underwater ? 1.38 : 2.1;
  key.intensity = underwater ? 1.48 : 2.1;
  bellyFill.intensity = !compare && state.view === 'below' ? 1.65 : 0;
  hemi.color.set(underwater ? '#d7eff4' : '#f1fff7');
  key.color.set(underwater ? '#e6f5f3' : '#fff0cf');
  cover.visible = liftValue < .26;
  coverMaterial.opacity = 1 - ease(liftValue, .10, .26);
  shadowMaterial.opacity = 1 - .55 * liftValue;
  shadow.scale.set(1 + .14 * liftValue, 1, 1 + .13 * liftValue);
  const compareLift = .97;
  ray.userData.setLift(compare ? compareLift : liftValue);
  ray.userData.setTurn(yaw === null ? turn : .53);
  ray.userData.setTime(at);
  ray.rotation.y = yaw ?? 0;

  for (const [mesh, material] of modelMaterials) {
    mesh.material = state.mode === 'clay' ? clay : state.mode === 'wire' ? wire : material;
  }

  renderer.setViewport(0, 0, width, height);
  renderer.setScissorTest(false);
  if (compare) {
    renderer.setClearColor(tankBackground);
    renderer.clear();
    renderer.setScissorTest(true);
    const lineup = [...neighbors, ray];
    const columns = width < 580 ? 2 : 4;
    const rows = 4 / columns;
    names.classList.toggle('stacked', rows > 1);
    names.style.gridTemplateColumns = 'repeat(' + columns + ', 1fr)';
    for (let i = 0; i < lineup.length; i++) {
      const fish = lineup[i];
      lineup.forEach(node => { node.visible = node === fish; });
      if (fish !== ray) fish.userData.setTime?.(at);
      const col = i % columns, row = Math.floor(i / columns);
      const panelW = Math.floor((col + 1) * width / columns) - Math.floor(col * width / columns);
      const panelH = Math.floor(height / rows);
      const x = Math.floor(col * width / columns), y = (rows - row - 1) * panelH;
      renderer.setViewport(x, y, panelW, panelH);
      renderer.setScissor(x, y, panelW, panelH);
      place.set(0, fish === ray ? .80 : 0, fish === ray ? -.86 : 0);
      placeCamera(compareView, place, 2.85, 1.50, panelW / panelH);
      renderer.render(scene, camera);
    }
    renderer.setScissorTest(false);
    names.hidden = false;
    return;
  }

  names.hidden = true;
  neighbors.forEach(node => { node.visible = false; });
  ray.visible = true;
  const aspect = width / height;
  const [horizontal, vertical, centerZ] = closeFraming[state.view];
  const y = ground ? .13 + .28 * liftValue : .8 * ease(liftValue, .08, 1);
  place.set(0, y, centerZ);
  if (oceanShot) {
    place.set(0, .29, -.34);
    placeCamera([1.24, 3.5, 6.4], place, 5.65, 1, aspect);
  } else if (shot === 'phone-note') {
    place.set(0, .81, -.76);
    placeCamera([2.9, 2.4, 2.8], place, 3.02, 1.55, aspect);
  } else if (shot === 'rise') {
    place.set(0, .43, -.74);
    placeCamera([2.4, 2.85, 4.2], place, 3.50, 2.32, aspect);
  } else if (shot === 'turn') {
    const heading = yaw ?? 0;
    place.set(-.81 * Math.sin(heading), .76, -.81 * Math.cos(heading));
    placeCamera([3.05, 2.67, 3.65], place, 3.95, 2.34, aspect);
  } else {
    placeCamera(views[state.view], place, horizontal, vertical, aspect);
  }
  renderer.render(scene, camera);
}

function syncButtons() {
  for (const button of buttons) {
    const key = button.parentElement.dataset.control;
    const value = button.dataset.value;
    button.setAttribute('aria-pressed', String(key === 'scene' ? state[value] : state[key] === value));
  }
}

for (const button of buttons) {
  button.addEventListener('click', async () => {
    const key = button.parentElement.dataset.control;
    const value = button.dataset.value;
    if (key === 'scene') {
      state[value] = !state[value];
      syncButtons();
      if (state.compare && value === 'compare') {
        status.textContent = '비교할 물고기를 불러오는 중입니다.';
        try {
          await loadComparison();
          status.textContent = '';
        } catch (error) {
          state.compare = false;
          status.textContent = '비교할 물고기를 불러올 수 없습니다.';
          console.error(error);
        }
      }
    } else {
      state[key] = value;
      if (key === 'motion' && value === 'rise') {
        lift = 0;
        riseStart = time;
      }
    }
    syncButtons();
    draw();
  });
}

function animate(now) {
  const dt = last ? Math.min(.075, (now - last) / 1000) : 0;
  last = now;
  if (state.motion !== 'stop') {
    time += dt;
    const target = state.motion === 'rest' ? 0 : 1;
    if (state.motion === 'rise') {
      lift = Math.min(1, (time - riseStart) / 2.65);
    } else {
      lift = T.MathUtils.damp(lift, target, 3.4, dt);
    }
  }
  const targetTurn = state.turn === 'left' ? 1 : state.turn === 'right' ? -1 : 0;
  turn = T.MathUtils.damp(turn, targetTurn, 5, dt);
  draw();
  frame = requestAnimationFrame(animate);
}

if (state.compare) await loadComparison();
if (fixedTime !== null && state.motion === 'rise' && shot !== 'rise') {
  lift = Math.min(1, Math.max(0, fixedTime / 2.65));
}
if (shot.includes('-stop-')) lift = 0;
syncButtons();
draw();
window.stingrayStudy = {
  draw,
  measureDisc: () => projectedBounds([ray.getObjectByName('disc')]),
  measureRay: () => projectedBounds(modelMaterials.keys()),
  inspect: () => ({
    ...state, ...ray.userData.inspect(),
    render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
  }),
};
if (fixedTime === null && !capture) frame = requestAnimationFrame(animate);
window.addEventListener('resize', () => draw());
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  dead = true;
  cancelAnimationFrame(frame);
  ray.userData.dispose();
  neighbors.forEach(node => node.userData.dispose());
  for (const res of [clay, wire, seabed, sandMaterial, rockGeometry, basalt,
    shadowMap, shadowMaterial, shadowGeometry, coverMaterial, coverGeometry]) res.dispose();
  renderer.dispose();
});

