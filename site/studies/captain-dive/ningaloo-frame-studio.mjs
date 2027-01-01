// The pictures of the cards of Ningaloo. The page itself draws nothing in three dimensions, so a small renderer is made for them and given back
// when no picture has been asked for in a while.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { seaPortraits } from "./sea-studio.mjs?v=kid77";
import { sceneModule } from "./yaeyama-load.mjs?v=kid77";
import { VISITOR } from "./ningaloo-cast.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";

const WIDE = 640, TALL = 400;
function studio() {
  let renderer = null, idle = 0;
  function lit() {
    clearTimeout(idle);
    idle = setTimeout(() => { renderer.dispose(); renderer.forceContextLoss(); renderer = null; }, 6000);
    if (renderer) return renderer;
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    renderer.setSize(WIDE, TALL, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    return renderer;
  }
  return {
    async warm(scene, lens) { await lit().compileAsync?.(scene, lens).catch(() => {}); },
    still(canvas, lens, scene) { const made = lit(); made.render(scene, lens); canvas.getContext("2d").drawImage(made.domElement, 0, 0, canvas.width, canvas.height); },
  };
}

const flat = hex => new T.MeshLambertMaterial({ color: hex, flatShading: true });
const load = file => sceneModule(new URL(file, import.meta.url));
const give = root => () => root.traverse(node => { node.geometry?.dispose(); for (const m of [node.material ?? []].flat()) m.dispose(); });
const own = {
  // The one of the first meeting, from a little ahead of its left side.
  async shark() {
    const { createShark } = await load("./ningaloo-shark-view.mjs?v=kid77");
    return () => {
      const root = new T.Group(), shark = createShark({ pattern: VISITOR });
      shark.userData.draw({ x: 0, y: 0, z: 0, phase: .6, bank: 0, pitch: 0, small: 1, sunk: 0, roll: 0 }, { glow: [0, 0], gill: 0, scar: 0, eye: 0, side: 1, net: .2 }, 1.8, 1);
      root.add(shark);
      root.userData = { studio: { turn: 1.25, high: .3, margin: 2.95, back: paint.ningaloo.far }, dispose: () => shark.userData.dispose() };
      return root;
    };
  },
  // The way a loggerhead went: her flippers one after the other.
  async loggerhead() {
    return () => {
      const root = new T.Group(), LOOK = paint.ningalooShore.morning, floor = new T.Mesh(new T.PlaneGeometry(9, 6).rotateX(-Math.PI / 2), flat(LOOK.sand)), mark = new T.CylinderGeometry(.5, .56, .05, 6), body = new T.Mesh(new T.PlaneGeometry(1.1, 6).rotateX(-Math.PI / 2), flat(LOOK.damp));
      body.position.y = .012;
      root.add(floor, body);
      for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, one = new T.Mesh(mark, flat(LOOK.dark)); one.scale.set(.34, 1, 1); one.position.set(s * .86, .02, -2.7 + i * .54); one.rotation.y = s * .95; root.add(one); }
      root.userData = { studio: { turn: .5, high: 1.1, margin: .72, back: LOOK.sand }, dispose: give(root) };
      return root;
    };
  },
  // Bundles of eggs on their way up, as in the night of the corals.
  async eggs() {
    return () => {
      const root = new T.Group(), LOOK = paint.ningalooLagoon, ball = new T.IcosahedronGeometry(.13, 1), tone = [flat(LOOK.spawn), flat(LOOK.mote), flat(LOOK.corals[0])];
      for (let i = 0; i < 46; i++) { const s = k => { const v = Math.sin(i * 12.9 + k) * 43758.5; return v - Math.floor(v); }, one = new T.Mesh(ball, tone[i % 3]); one.position.set((s(1) - .5) * 4.4, (s(2) - .5) * 2.5, (s(3) - .5) * 2.4); one.scale.setScalar(.6 + s(4)); root.add(one); }
      root.userData = { studio: { turn: 0, high: .2, margin: 1.9, back: LOOK.sea }, dispose: give(root) };
      return root;
    };
  },
  // Those that ride with the whale shark are its own, held still: the sucker fish from the side, and three of the young golden ones.
  async remora() {
    const { createRemoras } = await load("./ningaloo-company.mjs?v=kid77");
    return () => {
      const root = new T.Group(), one = createRemoras(1, 2), still = new T.Matrix4().makeScale(2, 2, 2);
      for (const mesh of one.children) { mesh.setMatrixAt(0, still); mesh.computeBoundingBox(); mesh.computeBoundingSphere(); }
      root.add(one);
      root.userData = { studio: { turn: 1.1, high: .5, margin: 2.7 }, dispose: () => one.dispose() };
      return root;
    };
  },
  async goldfish() {
    const [{ createFry }, { GLTFLoader }] = await Promise.all([load("./ningaloo-company.mjs?v=kid77"), load("../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77")]);
    const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/RedSnapper-source.glb", import.meta.url).href);
    return () => {
      const root = new T.Group(), three = createFry(asset, 3, 1), o = new T.Object3D(), box = new T.Box3();
      three.userData.update(.1, "hold");
      [[0, 0, 0, 1], [-.85, .42, -.35, .8], [-.75, -.46, .1, .74]].forEach(([x, y, z, k], i) => { o.position.set(z, y, x); o.scale.setScalar(k); o.updateMatrix(); three.userData.setMatrixAt(i, o.matrix); box.expandByPoint(o.position); });
      three.userData.commit();
      for (const mesh of three.children) { mesh.computeBoundingBox?.(); mesh.computeBoundingSphere?.(); }
      root.add(three);
      root.userData = { studio: { turn: 1.2, high: .15, margin: 2.5, back: paint.ningaloo.reef }, dispose: () => three.userData.dispose?.() };
      return root;
    };
  },
};
export const makeCard = id => own[id];
// How each is turned to the lens, what it does there, and how far off the lens stands.
const far = { turtle: 3.5, crab: 5.4, dugong: 3 }, states = { turtle: { crawl: 1 }, crab: { hide: 0 }, krill: { count: 1 } }, turns = { manta: .5, humpback: 1.25, dugong: 1.1, turtle: .8, crab: -.5 };
export function ningalooPortraits() {
  const life = async id => { const make = await (await load("./ningaloo-life.mjs?v=kid77")).loadNingalooLife([id]); return () => { const node = make(id); node.userData.studio ??= { state: states[id], ...(far[id] && { margin: far[id] }) }; return node; }; };
  return seaPortraits(studio(), async id => own[id] ? own[id]() : life(id), id => turns[id] ?? 1.12);
}
