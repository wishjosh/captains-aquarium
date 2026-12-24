import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { loadReefModels } from '../captain-dive/reef-fish.mjs?v=kid42';
import { createGurnard } from './gurnard-model.mjs?v=kid42';

const canvas = document.querySelector('canvas');
const status = document.querySelector('#status');
const names = document.querySelector('#names');
const query = new URLSearchParams(location.search);
const viewNames = ['side','top','front','angle'];
const shot = query.get('shot') ?? '';
const capture = query.get('capture') === '1';
const still = capture || query.has('t');
const fixedTime = Number(query.get('t') ?? .26);
const state = { motion:'glide', mode:'color', view:'angle', sand:false, compare:false };
const parts = shot.split('-');
if (viewNames.includes(parts.at(-1))) state.view = parts.at(-1);
if (['clay','color','wire'].includes(parts[0])) state.mode = parts[0];
if (parts.includes('walk') || shot === 'phone-sand') state.motion = 'walk';
if (shot === 'open') state.motion = 'open';
state.sand = ['phone-sand','walk','open','red-walk'].includes(shot);
state.compare = parts[0] === 'compare';
if (capture) document.body.classList.add('capture');

const renderer = new T.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(capture ? 1 : Math.min(devicePixelRatio,1.5));
const scene = new T.Scene();
scene.add(new T.HemisphereLight('#f1fff7','#9eae91',2.1));
const key = new T.DirectionalLight('#fff0cf',2.1);
key.position.set(-3,6,5);
scene.add(key);
const camera = new T.OrthographicCamera(-1,1,1,-1,.05,25);
const fish = createGurnard({ bodyColor:query.get('body') === 'warm' ? 'warm' : undefined });
scene.add(fish);
const { footY, strideLength, strideDuration } = fish.userData;
const clay = new T.MeshStandardMaterial({color:'#a5a6a3',flatShading:true,side:T.DoubleSide});
const wire = new T.MeshBasicMaterial({color:'#aaceca',wireframe:true,side:T.DoubleSide});
const sandGeometry = new T.PlaneGeometry(16,16,104,104);
sandGeometry.rotateX(-Math.PI/2);
const sandColors = [];
const sandPos = sandGeometry.attributes.position;
const sandTint = new T.Color();
for (let i=0;i<sandPos.count;i++) {
  const x = sandPos.getX(i), z = sandPos.getZ(i);
  const stripe = Math.sin(z*9+x*1.8+Math.sin(x*3.6))*.5+.5;
  const grain = Math.sin(z*17+x*13)*Math.cos(x*23-z*7);
  sandTint.set('#aa936d').multiplyScalar(.76 + .16*stripe + .05*grain);
  sandColors.push(...sandTint);
}
sandGeometry.setAttribute('color', new T.Float32BufferAttribute(sandColors,3));
const sandMaterial = new T.MeshStandardMaterial({vertexColors:true,roughness:1});
const sand = new T.Mesh(sandGeometry,sandMaterial);
sand.position.y = footY;
scene.add(sand);
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const ctx = shadowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(32,32,3,32,32,31);
gradient.addColorStop(0,'rgba(39,37,34,.55)');
gradient.addColorStop(1,'rgba(39,37,34,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0,0,64,64);
const shadowMap = new T.CanvasTexture(shadowCanvas);
const shadowMaterial = new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
const shadowGeometry = new T.PlaneGeometry(.56,1.36);
shadowGeometry.rotateX(-Math.PI/2);
const shadow = new T.Mesh(shadowGeometry,shadowMaterial);
shadow.position.y = footY+.002;
scene.add(shadow);

const materials = new Map();
fish.traverse(o => { if (o.isMesh) materials.set(o,o.material); });
const views = {
  side: [4,0,0], top:[0,4,0], front:[0,0,4], angle:[3.15,2.35,2.05],
};
let neighbors = [], elapsed = 0, last = 0, frame = 0, dead = false;
let loading;

async function compareFish() {
  if (!loading) loading = loadReefModels([0,3,8]).then(make => {
    if (dead) return;
    neighbors = [0,3,8].map(id => make(id));
    neighbors.forEach(node => scene.add(node));
  });
  return loading;
}

const controls = [...document.querySelectorAll('[data-control] button')];
function updateButtons() {
  names.hidden = !state.compare || neighbors.length !== 3;
  for (const button of controls) {
    const kind = button.parentElement.dataset.control, value = button.dataset.value;
    button.setAttribute('aria-pressed', String(kind === 'scene' ? state[value] : state[kind] === value));
    button.disabled = state.compare && (kind === 'mode' || kind === 'view' || ['sand','open'].includes(value));
  }
}

function placeCamera(direction, center, width, height) {
  const aspect = canvas.clientWidth / canvas.clientHeight;
  const span = Math.max(width, height*aspect);
  camera.left = -span/2;
  camera.right = span/2;
  camera.top = span/2/aspect;
  camera.bottom = -camera.top;
  camera.position.set(...direction).add(center);
  camera.up.set(...(direction[0] === 0 && direction[2] === 0 ? [1,0,0] : [0,1,0]));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

function draw(t) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const pixelRatio = renderer.getPixelRatio();
  if (canvas.width !== Math.floor(w*pixelRatio) || canvas.height !== Math.floor(h*pixelRatio))
    renderer.setSize(w,h,false);
  const comparisons = [...neighbors,fish];
  const isComparing = state.compare && neighbors.length === 3;
  const sequence = state.motion === 'open' && !state.compare;
  const phase = sequence ? T.MathUtils.euclideanModulo(t,4)
    : state.motion === 'walk' ? T.MathUtils.euclideanModulo(t,6*strideDuration) : t;
  const lift = sequence ? T.MathUtils.smoothstep(phase,1.04,2.46) : 0;
  const glideTravel = sequence ? .17 * Math.max(0,phase-2.46) : 0;
  const spread = state.motion === 'walk' ? 0 : sequence ? lift : 1;
  const walkTime = sequence ? Math.min(phase,1.04) : phase;
  const travel = state.motion === 'glide' || state.compare ? 0
    : walkTime/strideDuration*strideLength + lift*.14 + glideTravel;
  const feetOnSand = state.sand && !state.compare;
  sand.visible = feetOnSand;
  shadow.visible = feetOnSand;
  shadow.position.z = travel;
  shadowMaterial.opacity = 1 - lift*.74;
  scene.background = new T.Color(feetOnSand ? '#294752' : '#203c49');
  fish.position.set(0, lift*.34 + (feetOnSand && state.motion === 'glide' ? .18 : 0),travel);
  fish.rotation.y = 0;
  fish.userData.setSpread(spread);
  fish.userData.setTime(phase);
  for (const [mesh,original] of materials) {
    mesh.material = state.compare || state.mode === 'color' ? original : state.mode === 'clay' ? clay : wire;
  }
  neighbors.forEach(node => { node.visible = isComparing; });
  if (isComparing) {
    // The row runs along -Z, which is screen-right from the +X camera.
    comparisons.forEach((node,i) => {
      node.position.set(0,.01,(1.5-i)*1.62);
      node.rotation.y = -.35;
      if (node !== fish) node.userData.setTime(t);
    });
    placeCamera([5,1.55,0],new T.Vector3(0,-.043,0),6.48,.90);
  } else {
    let direction = views[state.view];
    const center = new T.Vector3(0,0, travel);
    let width = 1.65, height = state.view === 'top' ? 1.23 : 1.03;
    if (shot === 'phone-note') {
      direction = [2.75,3.3,.53];
      width = 1.79;
      height = 1.09;
    }
    if (shot === 'phone-sand') {
      direction = [3.45,1.78,1.42];
      width = 5.65;
      height = 3.1;
      center.y = -.06;
    }
    if (shot === 'open') {
      center.y = .14;
      center.z = .19;
      height = 1.24;
    }
    if (shot === 'walk' || shot === 'red-walk') {
      direction = [3.5,1.47,1.42];
      center.y = -.035;
      height = .82;
    }
    placeCamera(direction,center,width,height);
  }
  renderer.render(scene,camera);
}

function measureComparison() {
  const row = [...neighbors,fish];
  if (row.length !== 4) throw new Error('Comparison is not ready');
  const v = new T.Vector3();
  return row.map((node,i) => {
    row.forEach(other => { other.visible = other === node; });
    renderer.render(scene,camera);
    const {calls,triangles} = renderer.info.render;
    node.updateMatrixWorld(true);
    node.traverse(o => o.skeleton?.update());
    const local = new T.Matrix4().copy(node.matrixWorld).invert();
    const bounds = new T.Box3();
    const eyes = [];
    node.traverse(o => {
      if (!o.isMesh) return;
      const index = o.geometry.index, count = index ? index.count : o.geometry.attributes.position.count;
      const ranges = o.geometry.userData.eyeRanges;
      const isEye = ranges || o.userData.sourceMaterial === 'Eyes' || o.name === 'RedSnapper_2';
      const eyeBounds = [new T.Box3(),new T.Box3()];
      for (let j=0;j<count;j++) {
        const vertex = index ? index.getX(j) : j;
        o.getVertexPosition(vertex,v).applyMatrix4(o.matrixWorld).applyMatrix4(local);
        bounds.expandByPoint(v);
        if (isEye && (!ranges || ranges.some(([start,end]) => vertex >= start && vertex < end))) {
          eyeBounds[v.x < 0 ? 0 : 1].expandByPoint(v);
        }
      }
      for (const box of eyeBounds) if (!box.isEmpty()) eyes.push(box.getSize(new T.Vector3()).toArray());
    });
    row.forEach(other => { other.visible = true; });
    return {i,calls,triangles,min:bounds.min.toArray(),max:bounds.max.toArray(),eyes};
  });
}

function animate(ms) {
  if (dead) return;
  elapsed += last ? Math.min(.05,(ms-last)/1000) : 0;
  last = ms;
  draw(elapsed);
  frame = requestAnimationFrame(animate);
}

for (const button of controls) button.addEventListener('click',async () => {
  const kind = button.parentElement.dataset.control, value = button.dataset.value;
  if (kind === 'scene') {
    state[value] = !state[value];
    updateButtons();
    if (state.compare) {
      status.textContent = '비교할 물고기를 불러오는 중입니다.';
      try {
        await compareFish();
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
  elapsed = 0;
  updateButtons();
  if (still) draw(fixedTime);
});

updateButtons();
if (state.compare) {
  await compareFish();
  updateButtons();
}
window.gurnardStudy = {
  draw, measureComparison,
  inspect: () => ({...state, ...fish.userData.inspect()}),
};
draw(fixedTime);
if (!still) {
  elapsed = 0;
  frame = requestAnimationFrame(animate);
}
window.addEventListener('resize',() => { if (still) draw(fixedTime); });
window.addEventListener('pagehide',event => {
  if (event.persisted) return;
  dead = true;
  cancelAnimationFrame(frame);
  fish.userData.dispose();
  neighbors.forEach(node => node.userData.dispose());
  for (const resource of [clay,wire,sandGeometry,sandMaterial,shadowGeometry,shadowMaterial,shadowMap]) resource.dispose();
  renderer.dispose();
});

