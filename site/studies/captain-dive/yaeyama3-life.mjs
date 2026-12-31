// The living things of Yaeyama's third chapter, in the way of yaeyama-life.mjs: loadLife3(ids) opens only what is asked
// for, and make(id, options) gives one THREE.Object3D whose node.userData.update(dt, state) moves it. Nose +Z, up +Y.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid72";
import { sceneLoadOnce, sceneModule } from "./yaeyama-load.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const LOOK = paint.okinawaLife;
const load = name => new GLTFLoader().loadAsync(new URL(`../faceted-habitat/assets/${name}.glb?v=kid72`, import.meta.url).href);
const sea = sceneLoadOnce(async () => {
  const { createOctopusMaker } = await sceneModule(new URL("../faceted-habitat/yaeyama3-octopus.mjs?v=kid72", import.meta.url));
  return createOctopusMaker(LOOK.octopus, paint.okinawa.stones);
});
const KINDS = {
  parrot: async () => (await sceneModule(new URL("../faceted-habitat/yaeyama3-parrot.mjs?v=kid72", import.meta.url))).createParrotMaker(await load("parrot-fish-body"), LOOK.parrot),
  lionfish2: async () => (await sceneModule(new URL("../faceted-habitat/yaeyama3-lionfish.mjs?v=kid72", import.meta.url))).createSpottedLionfishMaker(await load("Lionfish-source"), LOOK.lionfish2),
  octopus: async () => (await sea()).octopus,
  octopusStone: async () => (await sea()).octopusStone,
};

export async function loadLife3(ids) {
  const makers = Object.fromEntries(await Promise.all(ids.filter(id => KINDS[id]).map(async id => [id, await KINDS[id]()])));
  return (id, options = {}) => {
    if (!makers[id]) throw Error("Not loaded: " + id);
    return makers[id](options);
  };
}
