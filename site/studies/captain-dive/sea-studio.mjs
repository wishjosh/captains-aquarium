// The pictures of a sea's cards: each animal's own model in a small studio, taken with the renderer of whoever shows it.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { make, pause, pictureTurns } from "./sea-note.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";

// `view`: { warm(scene, lens), still(canvas, lens, scene) }. `load(id)`: a promise of () => its model. `turn(id)`: how it is turned to the lens.
export function seaPortraits(view, load, turn = () => 1.12) {
  const makers = {};
  return pictureTurns({
    has: id => !!makers[id],
    async load(id) { makers[id] = await load(id); },
    async take({ id }) {
      const canvas = make("canvas"), lens = new T.PerspectiveCamera(24, 1.6, .05, 90), studio = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1);
      canvas.width = 320;
      canvas.height = 200;
      const node = makers[id]();
      try {
        const own = node.userData.studio ?? {};
        for (let i = 0; i < 12; i++) node.userData.update?.(.08, own.state ?? {});
        sun.position.set(3, 6, 5);
        studio.background = new T.Color(own.back ?? paint.card.back);
        studio.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), sun, node);
        node.rotation.y = own.turn ?? turn(id);
        node.updateMatrixWorld(true);
        node.traverse(o => o.skeleton?.update());
        const box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
        lens.position.copy(middle).add(new T.Vector3(0, own.high ?? .28, 1).normalize().multiplyScalar(Math.max(size.x / 1.6, size.y, size.z * .5) * (own.margin ?? 2.75)));
        lens.lookAt(middle);
        lens.updateMatrixWorld();
        await view.warm(studio, lens);
        await pause();
        view.still(canvas, lens, studio);
      } finally { node.userData.dispose?.(); }
      return canvas;
    },
  });
}
