// The living things about the weir and the child of the village: loadLife(ids) opens only what is asked for,
// and make(id, options) gives one THREE.Object3D whose node.userData.update(dt, state) moves it.
// Everything faces +Z with +Y up, like the game's fish.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid76";
import { paint } from "./palette.mjs?v=kid76";

const LOOK = paint.okinawaLife;
// The young spinefoot are blue silver wherever they are drawn: in the sea, in the notebook and in the check room.
const YOUNG = { ...LOOK.rabbitfish, ...paint.okinawaEvening.shoal };
const here = path => new URL(path, import.meta.url).href;
const RIG = "../faceted-habitat/assets/RedSnapper-source.glb";
const fish = () => import("../faceted-habitat/yaeyama-fish.mjs?v=kid76");
const load = path => new GLTFLoader().loadAsync(here(path));

export async function loadLife(ids) {
  const want = (...names) => names.some(name => ids.includes(name));
  const [school, rig, person, kid, elder, shore, bunch] = await Promise.all([
    want("goatfish", "cyanea") ? fish() : null,
    want("goatfish", "cyanea", "rabbitfishShoal") ? load(RIG) : null,
    want("nagi") ? import("./yaeyama-nagi.mjs?v=kid76") : null,
    want("nagi", "grandpa") ? load("../faceted-habitat/assets/nagi-rigged.glb?v=kid76") : null,
    want("grandpa") ? import("./grandpa-body.mjs?v=kid76") : null,
    want("clam", "linckia", "getto", "field") ? import("../faceted-habitat/yaeyama-shore.mjs?v=kid76") : null,
    want("cyanea", "rabbitfishShoal") ? import("../faceted-habitat/yaeyama-shoal.mjs?v=kid76") : null,
  ]);
  const makers = {
    goatfish: options => school.createYaeyamaFish(rig, { kind: "goatfish", colours: LOOK.goatfish, ...options }),
    // { count }: one male (fish 0) and his females as a group. { female } or nothing: one fish.
    cyanea: options => options.count ? bunch.createCyaneaGroup(rig, { colours: LOOK.cyanea, ...options }) : school.createYaeyamaFish(rig, { kind: "cyanea", colours: LOOK.cyanea, ...options }),
    rabbitfishShoal: options => bunch.createSpinefootShoal(rig, { colours: YOUNG, ...options }),
    nagi: () => person.createNagi(kid),
    grandpa: () => elder.createGrandpa(kid),
    clam: options => shore.createClam({ colours: LOOK.clam, ...options }),
    linckia: options => shore.createBlueStar({ colours: LOOK.linckia, ...options }),
    getto: options => shore.createGetto({ colours: LOOK.getto, ...options }),
    field: options => shore.createField({ colours: LOOK.field, ...options }),
  };
  return (id, options = {}) => {
    if (!makers[id] || !ids.includes(id)) throw Error("Not loaded: " + id);
    return makers[id](options);
  };
}
