// The living things of Ningaloo and what stands about them, in the way of yaeyama-life.mjs: loadNingalooLife(ids) opens only what is asked for, and
// make(id, options) gives one THREE.Object3D whose node.userData.update(dt, state) moves it. Nose +Z, up +Y.
import { sceneModule } from "./yaeyama-load.mjs?v=kid73";

const from = {
  hatchling: ["./ningaloo-life-hatchling.mjs?v=kid73", m => m.createHatchlings],
  lamp: ["./ningaloo-life-lamp.mjs?v=kid73", m => m.createLamp],
  turtle: ["./ningaloo-life-turtle.mjs?v=kid73", m => m.createTurtle],
  dugong: ["./ningaloo-life-dugong.mjs?v=kid73", m => m.createDugong],
  crab: ["./ningaloo-life-crab.mjs?v=kid73", m => m.createCrab],
  humpback: ["./ningaloo-life-humpback.mjs?v=kid73", m => m.createHumpback],
  plane: ["./ningaloo-life-plane.mjs?v=kid73", m => m.createPlane],
  krill: ["./ningaloo-life-krill.mjs?v=kid73", m => m.createKrill],
  // The reef manta is the one of the Okinawa sea, as it is.
  manta: ["./yaeyama3-manta.mjs?v=kid73", async m => { const make = await m.loadManta(); return options => make("manta", options); }],
};
export const NINGALOO_LIFE = Object.freeze(Object.keys(from));

export async function loadNingalooLife(ids) {
  const makers = Object.fromEntries(await Promise.all(ids.map(async id => {
    if (!from[id]) throw Error("Unknown: " + id);
    const [file, pick] = from[id];
    return [id, await pick(await sceneModule(new URL(file, import.meta.url)))];
  })));
  return (id, options = {}) => {
    if (!makers[id]) throw Error("Not loaded: " + id);
    return makers[id](options);
  };
}
