// The picture of Palau's own page: the same slanted look down as in Yaeyama, over one land at a time. A land brings its ground, its water and
// its light with it, so nothing of one is left over in the next.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { seaEye, seaPictures, seaRenderer } from "./sea-eye.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

const NIGHT = { active: false };
export function createPalauView(canvas) {
  const renderer = seaRenderer(canvas), scene = new T.Scene(), tide = { value: 0 };
  scene.background = new T.Color();
  const eye = seaEye(canvas, renderer), { camera } = eye, pictures = seaPictures({ renderer, scene, eye, tide, night: NIGHT });
  let level = 0;
  const view = {
    T, scene, camera, renderer, tide,
    // The height of the water in metres, for the captain; a land draws its own.
    get level() { return level; }, set level(value) { level = value; },
    set back(colour) { scene.background.set(colour); },
    get size() { return eye.size; }, get centre() { return eye.centre; }, follow: eye.follow, project: eye.project,
    ready: pictures.ready, draw: pictures.draw, warm: pictures.warm, still: pictures.still,
  };
  view.back = paint.okinawaMorning.mist;
  return view;
}
// Gives back what a land held on the graphics card.
export function clear(root) {
  root.removeFromParent();
  root.traverse(node => {
    node.geometry?.dispose();
    if (node.isInstancedMesh) node.dispose();
    for (const material of [node.material ?? []].flat()) material.dispose();
  });
}
