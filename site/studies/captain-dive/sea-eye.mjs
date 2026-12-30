// The look down on a sea: the slanted view that goes along with the captain, and the pictures drawn of a scene through it.
// Yaeyama and Palau look down alike; what lies in the scene and how it is lit belongs to each.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
// The look down of the Jeju chapters: the same slant, distance and width.
const SLANT = [13.6, 13];
export const VIEW = Object.freeze({ pitch: Math.atan2(...SLANT), back: Math.hypot(...SLANT), width: 9.65, ahead: 3, ease: 8 });

export function seaRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  return renderer;
}

export function seaEye(canvas, renderer) {
  const camera = new T.OrthographicCamera(-5, 5, 9, -9, -14, 90);
  const centre = new T.Vector3(), aim = new T.Vector3(), point = new T.Vector3();
  const offset = new T.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  let width = 1, height = 1;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    const aspect = width / height, tall = clamp(VIEW.width / aspect, 9.9, 21.6);
    camera.left = -tall * aspect / 2;
    camera.right = -camera.left;
    camera.top = tall / 2;
    camera.bottom = -tall / 2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    camera, centre,
    get size() { return { width, height }; },
    // The view goes along with the captain over the ground and does nothing else: it does not
    // turn, tilt, rise or sink, whether he walks or swims.
    // `ahead`: a little less while a talk covers the lower part of the picture.
    follow(p, dt, snap = false, ahead = VIEW.ahead) {
      aim.set(p.x, 0, p.z - ahead);
      if (snap) centre.copy(aim); else centre.lerp(aim, 1 - Math.exp(-VIEW.ease * dt));
      camera.position.copy(centre).add(offset);
      camera.lookAt(centre);
      camera.updateMatrixWorld();
    },
    project(p) {
      point.set(p.x, p.y ?? 0, p.z).project(camera);
      return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height };
    },
  };
}

// The pictures of `scene`. `night`: the moonlight over it (see yaeyama3-night.mjs).
export function seaPictures({ renderer, scene, eye, tide, night }) {
  const { camera } = eye;
  let making = 0;
  return {
    // A night makes every material anew, and so does the first day after a page was opened by night. That is done here, behind a curtain:
    // the programs beside the page, then one picture with all that will come into it later, and the page waits till that is done.
    async ready() {
      const wait = ms => new Promise(done => setTimeout(done, ms)), gl = renderer.getContext(), late = performance.now() + 9000, hidden = [], culled = [];
      const until = async done => { while (!done() && performance.now() < late) await wait(8); };
      making++;
      try {
        if (night.active) night.prepare();
        renderer.compile(scene, camera);
        await until(() => renderer.info.programs.every(program => program.isReady()));
        scene.traverse(o => {
          if (!o.visible) { o.visible = true; hidden.push(o); }
          if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); }
        });
        renderer.render(scene, camera);
        for (const o of hidden) o.visible = false;
        for (const o of culled) o.frustumCulled = true;
        const drawn = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        await until(() => gl.clientWaitSync(drawn, 0, 0) !== gl.TIMEOUT_EXPIRED);
        gl.deleteSync(drawn);
      } finally { making--; }
    },
    draw(time) {
      if (making) return; // the last picture stands behind the curtain
      tide.value = time;
      if (night.active) night.prepare();
      renderer.render(scene, camera);
    },
    // The programs a scene of its own needs, made beside the page, so that its picture does not hold the page up.
    async warm(from, eye) {
      if (!renderer.compileAsync) return;
      await Promise.race([renderer.compileAsync(from, eye).catch(() => {}), new Promise(done => setTimeout(done, 4000))]);
    },
    // One still picture in the shape of `canvas`, drawn by `eye`, of this sea or of a scene of its own. The page's own picture
    // is drawn again at once, so nobody sees it change.
    still(canvas, eye, from = scene) {
      const wide = renderer.domElement.width, tall = renderer.domElement.height, k = Math.min(wide / canvas.width, tall / canvas.height, 2);
      const w = Math.floor(canvas.width * k), h = Math.floor(canvas.height * k), ratio = renderer.getPixelRatio(), { width, height } = this.size;
      renderer.setViewport(0, 0, w / ratio, h / ratio);
      renderer.setScissor(0, 0, w / ratio, h / ratio);
      renderer.setScissorTest(true);
      if (from === scene || !night.active) renderer.render(from, eye); else night.byDay(() => renderer.render(from, eye));
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      canvas.getContext("2d").drawImage(renderer.domElement, 0, tall - h, w, h, 0, 0, canvas.width, canvas.height);
      renderer.render(scene, camera);
    },
    get size() { return eye.size; },
  };
}
