import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { GLTFLoader } from './runtime/vendor/GLTFLoader.js?v=2026-10-20-jeju-rov-v1';
import { createLionfish, LIONFISH_LENGTH } from './lionfish-model.mjs';
import { createGurnard } from './gurnard-model.mjs?v=kid47';
import { createCatshark } from './catshark-model.mjs?v=kid47';
import { createStingray } from './stingray-model.mjs?v=kid47';
import { loadReefModels } from '../captain-dive/reef-fish.mjs?v=kid47';
import { createTurtle } from '../captain-dive/far-turtle.mjs?v=kid47';
import { TURTLE_SIZE } from '../captain-dive/far-turtle-sea.mjs?v=kid47';

// Query: capture=1 hides the controls; view, mode, motion, spread, turn, t, yaw and span fix one picture.
// line=6,4,L,3,1,10 lays creatures side by side at one scale; scene=phone shows the game's own size.
const query = new URLSearchParams(location.search);
const capture = query.get('capture') === '1';
const number = (name, fallback) => query.has(name) && Number.isFinite(Number(query.get(name)))
  ? Number(query.get(name)) : fallback;
const fixedTime = query.has('t') ? number('t', 0) : null;
const NAMES = {
  0: '자리돔', 1: '가시복', 2: '용치놀래기', 3: '돌돔', 4: '범돔', 5: '파랑돔', 6: '줄도화돔', 7: '벵에돔',
  8: '자바리', 9: '방어', 10: '성대', 11: '두툽상어', 12: '노랑가오리', L: '쏠배감펭', T: '바다거북',
};
const DEFAULT_LINE = '6,4,L,3,1,10';
const views = {
  top: [0, 1, 0], side: [-1, .04, 0], front: [0, .10, 1], angle: [-2.0, 1.6, 3.0], game: [0, 13.6, 13],
};
const spreads = { fold: 0, half: .55, open: 1 };
const pick = (name, choices, fallback) => choices.includes(query.get(name)) ? query.get(name) : fallback;
const state = {
  view: pick('view', Object.keys(views), 'angle'),
  mode: pick('mode', ['clay', 'color', 'wire'], 'color'),
  motion: pick('motion', ['hover', 'swim', 'stop'], 'hover'),
  spread: pick('spread', Object.keys(spreads), 'half'),
  turn: pick('turn', ['left', 'right'], 'straight'),
  compare: query.has('line'),
};
const phone = query.get('scene') === 'phone';
const lineIds = (query.get('line') || DEFAULT_LINE).split(',').filter(id => id in NAMES);
const columns = number('cols', lineIds.length > 4 ? 3 : lineIds.length);

if (capture) document.body.classList.add('capture');
const canvas = document.querySelector('canvas');
const names = document.querySelector('#names');
const status = document.querySelector('#status');
const buttons = Array.from(document.querySelectorAll('button[data-value]'));
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: capture });
renderer.setPixelRatio(capture ? number('dpr', 1) : Math.min(devicePixelRatio, 1.5));
const scene = new T.Scene();
// The note's photo light by default; the dive's light for the phone picture.
const hemi = new T.HemisphereLight('#f1fff7', '#9eae91', 2.1);
const key = new T.DirectionalLight('#fff0cf', 2.1);
key.position.set(-3, 6, 5);
if (phone) {
  hemi.color.set('#e8f9ff');
  hemi.groundColor.set('#91a9be');
  hemi.intensity = 1.65;
  key.color.set('#fff7e3');
  key.intensity = 1.92;
  key.position.set(-6, 13, 2.5);
}
scene.add(hemi, key);
scene.background = new T.Color(query.get('bg') === 'sea' || phone ? '#3fa6c4' : '#17303b');
const camera = new T.OrthographicCamera(-1, 1, 1, -1, -40, 80);

// The body, rig and swim come from the Quaternius Lionfish (CC0); see jeju-sea-attribution.md.
const asset = await new GLTFLoader().loadAsync(new URL('./assets/Lionfish-source.glb', import.meta.url).href);
const fish = createLionfish(asset, { length: number('length', LIONFISH_LENGTH) });
const holder = new T.Group();
holder.add(fish);
scene.add(holder);
const clay = new T.MeshStandardMaterial({ color: '#a7a8a4', flatShading: true, roughness: .82, side: T.DoubleSide });
const wire = new T.MeshBasicMaterial({ color: '#aaceca', wireframe: true });
const originals = new Map();
const remember = node => node.traverse(item => { if (item.isMesh) originals.set(item, item.material); });
remember(fish);

let lineup = [];
let extras = [];
let loading;
let time = fixedTime ?? 0;
let spread = number('spread', spreads[state.spread]);
let swim = number('swim', state.motion === 'swim' ? 1 : 0);
let turn = number('turn', state.turn === 'left' ? 1 : state.turn === 'right' ? -1 : 0);
let yaw = number('yaw', state.view === 'game' ? 70 : 0) * Math.PI / 180;
let last = 0, frame, dead = false;
const turtleClock = { update: null };

function makeNeighbor(id, make) {
  if (id === 'L') {
    const node = createLionfish(asset, { length: fish.userData.inspect().length });
    node.userData.setPose(0, .55, 0, 0);
    return node;
  }
  if (id === 'T') {
    const turtle = createTurtle(T);
    turtle.root.scale.setScalar(TURTLE_SIZE);
    const group = new T.Group();
    turtle.root.rotation.y = 0;
    const turned = new T.Group();
    turned.rotation.y = -Math.PI / 2;
    turned.add(turtle.root);
    group.add(turned);
    group.userData.update = dt => { turtleClock.t = (turtleClock.t ?? 0) + dt; turtle.update(turtleClock.t, dt); };
    return group;
  }
  const node = make(Number(id));
  if (Number(id) === 10) node.userData.setSpread(1);
  if (Number(id) === 12) node.userData.setLift?.(1);
  return node;
}

async function loadNeighbors(ids) {
  const numbers = [...new Set(ids.filter(id => id !== 'L' && id !== 'T').map(Number))];
  const make = numbers.length ? await loadReefModels(numbers, { sea: true }) : null;
  return ids.map(id => {
    const node = makeNeighbor(id, make);
    remember(node);
    return { id, node };
  });
}

async function loadComparison() {
  loading ??= loadNeighbors(lineIds).then(list => {
    if (dead) return;
    lineup = list;
    scene.add(...list.map(item => item.node));
  });
  return loading;
}

// The dive's own view: creature, east, south (toward the viewer), heading in degrees, fin spread.
const PHONE = [
  ['L', -3.0, -1.7, 80, 0], ['L', 0, -1.7, 80, .55], ['L', 3.0, -1.7, 80, 1],
  ['L', -3.0, 1.9, 0, 1], ['L', 0, 1.9, 180, 1], ['L', 3.0, 1.9, -120, .55],
  ['8', -2.3, -5.2, 80, 0], ['6', 2.3, -5.2, 80, 0],
];
async function loadPhone() {
  const list = await loadNeighbors(PHONE.map(entry => entry[0]));
  if (dead) return;
  extras = list;
  scene.add(...list.map(item => item.node));
}

const box = new T.Box3();
const point = new T.Vector3();
const centre = new T.Vector3();
function orient(direction, target) {
  const overhead = direction[0] === 0 && direction[2] === 0;
  camera.up.set(overhead ? 1 : 0, overhead ? 0 : 1, 0);
  camera.position.set(...direction).normalize().multiplyScalar(20).add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
}
// Bounds of some objects as the camera sees them, in world units on the screen plane.
function seen(nodes) {
  box.makeEmpty();
  for (const node of nodes) {
    node.updateWorldMatrix(true, true);
    node.traverse(item => {
      if (!item.isMesh) return;
      if (item.isSkinnedMesh) {
        item.computeBoundingBox();
        const b = item.boundingBox;
        for (let i = 0; i < 8; i++) {
          point.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)
            .applyMatrix4(item.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
          box.expandByPoint(point);
        }
        return;
      }
      const p = item.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        box.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(item.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse));
      }
    });
  }
  return box;
}
function setSpan(width, aspect) {
  camera.left = -width / 2;
  camera.right = width / 2;
  camera.top = width / aspect / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
}

const framing = new Map();
function frameFish(aspect) {
  const id = [state.view, yaw, aspect.toFixed(3), fish.userData.inspect().length].join();
  if (!framing.has(id)) {
    // Frame the open, straight pose once so the picture does not breathe with the fins.
    fish.userData.setPose(0, 1, 0, 0);
    orient(views[state.view], centre.set(0, 0, 0));
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const b = seen([holder]).clone();
    const size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3());
    const span = number('span', Math.max(size.x, size.y * aspect) * 1.14);
    framing.set(id, { span, mid: new T.Vector3(mid.x, mid.y, 0) });
  }
  const { span, mid } = framing.get(id);
  orient(views[state.view], centre.set(0, 0, 0));
  const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  orient(views[state.view], centre.addScaledVector(right, mid.x).addScaledVector(up, mid.y));
  setSpan(span, aspect);
}

function paint(nodes) {
  for (const node of nodes) {
    node.traverse(item => {
      if (!item.isMesh || !originals.has(item)) return;
      item.material = state.mode === 'clay' ? clay : state.mode === 'wire' ? wire : originals.get(item);
    });
  }
}

function draw() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = renderer.getPixelRatio();
  if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
    renderer.setSize(width, height, false);
  }
  const aspect = width / height;
  holder.rotation.y = yaw;
  paint([fish, ...lineup.map(item => item.node), ...extras.map(item => item.node)]);

  if (phone) {
    names.hidden = true;
    holder.visible = false;
    extras.forEach(({ id, node }, i) => {
      const [, x, z, heading, opened] = PHONE[i];
      node.position.set(x, 0, z);
      node.rotation.y = heading * Math.PI / 180;
      if (id === 'L') node.userData.setPose(time + .4 * i, opened, 0, opened < .3 ? 1 : 0);
    });
    orient(views.game, centre.set(0, 0, 0));
    setSpan(9.65, aspect);
    renderer.render(scene, camera);
    return;
  }

  if (state.compare && lineup.length) {
    holder.visible = false;
    names.hidden = false;
    const rows = Math.ceil(lineup.length / columns);
    names.classList.toggle('stacked', rows > 1);
    names.style.gridTemplateColumns = 'repeat(' + columns + ', 1fr)';
    names.replaceChildren(...lineup.map(({ id }) => Object.assign(document.createElement('span'), { textContent: NAMES[id] })));
    const direction = views[state.view === 'game' ? 'angle' : state.view];
    orient(direction, centre.set(0, 0, 0));
    const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const cell = number('cell', 2.9);
    const span = cell * columns;
    const cellHeight = span / aspect / rows;
    lineup.forEach(({ node }, i) => {
      // Every model is built around its own middle, so the origin is the cell centre.
      const col = i % columns, row = Math.floor(i / columns);
      node.position.set(0, 0, 0)
        .addScaledVector(right, (col - (columns - 1) / 2) * cell)
        .addScaledVector(up, ((rows - 1) / 2 - row) * cellHeight + .06 * cellHeight);
    });
    setSpan(span, aspect);
    renderer.render(scene, camera);
    return;
  }

  holder.visible = true;
  holder.position.set(0, 0, 0);
  names.hidden = true;
  lineup.forEach(({ node }) => { node.visible = false; });
  frameFish(aspect);
  fish.userData.setPose(time, spread, turn, swim);
  renderer.render(scene, camera);
  lineup.forEach(({ node }) => { node.visible = true; });
}

function syncButtons() {
  for (const button of buttons) {
    const control = button.parentElement.dataset.control;
    const value = button.dataset.value;
    button.setAttribute('aria-pressed', String(control === 'scene' ? state[value] : state[control] === value));
  }
}

for (const button of buttons) {
  button.addEventListener('click', async () => {
    const control = button.parentElement.dataset.control;
    const value = button.dataset.value;
    if (control === 'scene') {
      state.compare = !state.compare;
      syncButtons();
      if (state.compare) {
        status.textContent = '견줄 생물을 불러오는 중입니다.';
        try {
          await loadComparison();
          status.textContent = '';
        } catch (error) {
          state.compare = false;
          status.textContent = '견줄 생물을 불러올 수 없습니다.';
          console.error(error);
        }
      }
    } else {
      state[control] = value;
      if (control === 'view') yaw = value === 'game' ? 70 * Math.PI / 180 : 0;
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
    for (const { id, node } of lineup) if (id !== 'L') node.userData.update?.(dt);
  }
  swim = T.MathUtils.damp(swim, state.motion === 'swim' ? 1 : 0, 2.2, dt);
  spread = T.MathUtils.damp(spread, spreads[state.spread], 2.6, dt);
  turn = T.MathUtils.damp(turn, state.turn === 'left' ? 1 : state.turn === 'right' ? -1 : 0, 3, dt);
  draw();
  frame = requestAnimationFrame(animate);
}

try {
  if (phone) await loadPhone();
  else if (state.compare) await loadComparison();
} catch (error) {
  status.textContent = '견줄 생물을 불러올 수 없습니다.';
  console.error(error);
}
syncButtons();
draw();
window.lionfishStudy = {
  draw,
  // Lets a capture script step the pose without waiting for the clock.
  pose(seconds, opened = spread, steering = turn, cruising = swim, heading = yaw) {
    time = seconds;
    spread = opened;
    turn = steering;
    swim = cruising;
    yaw = heading;
    draw();
  },
  inspect: () => ({
    ...state, ...fish.userData.inspect(),
    render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
  }),
};
window.lionfishReady = true;
if (fixedTime === null && !capture) frame = requestAnimationFrame(animate);
window.addEventListener('resize', () => draw());
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  dead = true;
  cancelAnimationFrame(frame);
  fish.userData.dispose();
  for (const { node } of [...lineup, ...extras]) node.userData.dispose?.();
  clay.dispose();
  wire.dispose();
  renderer.dispose();
});
