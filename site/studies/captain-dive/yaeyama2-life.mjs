// The living things of Yaeyama's second chapter, in the way of yaeyama-life.mjs: loadLife2(ids) opens only what is asked
// for, and make(id, options) gives one THREE.Object3D whose node.userData.update(dt, state) moves it. Nose +Z, up +Y.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77";
import { sceneModule } from "./yaeyama-load.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";

const LOOK = paint.okinawaLife;
const BODY = { ocellaris: "clownfish", clarkii: "clownfish", idol: "moorish-idol", butterfly: "butterflyfish", cleaner: "royal-gramma" };
const load = name => new GLTFLoader().loadAsync(new URL(`../faceted-habitat/assets/${name}-swim.glb?v=kid77`, import.meta.url).href);

export async function loadLife2(ids) {
  const fish = ids.filter(id => BODY[id]), files = [...new Set(fish.map(id => BODY[id]))];
  const [reef, bed, ...bodies] = await Promise.all([
    fish.length ? sceneModule(new URL("../faceted-habitat/yaeyama2-fish.mjs?v=kid77", import.meta.url)) : null,
    ids.some(id => id.startsWith("anemone")) ? sceneModule(new URL("../faceted-habitat/yaeyama2-anemone.mjs?v=kid77", import.meta.url)) : null,
    ...files.map(load),
  ]);
  const makers = {};
  for (const id of fish) makers[id] = options => (options.count > 1 ? reef.createReefGroup : reef.createReefFish)(bodies[files.indexOf(BODY[id])], { kind: id, colours: LOOK[id], ...options });
  if (ids.includes("anemoneLong")) makers.anemoneLong = options => bed.createLongAnemone({ colours: LOOK.anemoneLong, ...options });
  if (ids.includes("anemoneCarpet")) makers.anemoneCarpet = options => bed.createCarpetAnemone({ colours: LOOK.anemoneCarpet, ...options });
  return (id, options = {}) => {
    if (!makers[id]) throw Error("Not loaded: " + id);
    return makers[id](options);
  };
}
