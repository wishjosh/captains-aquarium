// What passes by on the way of the farewell: a humpback far off in the haze of the deep, and clouds of krill in the whale shark's way (models: ningaloo-life.mjs).
import { T } from "./ningaloo-view.mjs?v=kid64";
import { SHARK } from "./ningaloo-shark.mjs?v=kid64";
import { FAR, passage } from "./ningaloo4-farewell-rules.mjs?v=kid64";
import { loadNingalooLife } from "./ningaloo-life.mjs?v=kid64";
import { paint } from "./palette.mjs?v=kid64";

const { sin, max, min } = Math;
// A great deal of water lies before it: `haze` 0 to 1 is how much of its own colour is lost.
function hazy(material, haze) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey?.() ?? "", colour = { value: new T.Color(paint.ningaloo.mid) };
  material.onBeforeCompile = s => {
    before?.call(material, s);
    Object.assign(s.uniforms, { haze: { value: haze }, hazeColour: colour });
    s.fragmentShader = "uniform float haze;uniform vec3 hazeColour;\n" + s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight=mix(outgoingLight,hazeColour,haze);\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => key + "-hazy";
}
// passersBy(scene) -> { whale(seconds, side), krill(shark), step(dt, { shark, sea, time }), feeding }. Until the models are there nothing passes, and nothing waits for them.
export async function passersBy(scene) {
  const make = await loadNingalooLife(["humpback", "krill"]), whale = make("humpback", { long: FAR.long }), krill = make("krill", { count: 90, wide: 6, high: 1.5, each: .42 });
  whale.traverse(o => { if (o.material) { hazy(o.material, .64); o.renderOrder = -2; } });
  whale.visible = krill.visible = false;
  scene.add(whale, krill);
  let age = -1, long = 20, side = -1, told = true, place = 0, pull = 0, clouds = 0;
  const mouth = [0, 0, 0];
  function cloud(shark, ahead) { pull = 0; krill.position.set(shark.x, -1.35, shark.z - SHARK.long / 2 - ahead); krill.visible = true; }
  return {
    get passing() { return age >= 0; },
    // It crosses the free water on `on` of the picture, in so many seconds; `z`: where he is from its middle.
    whale(seconds, on, z) { age = 0; long = seconds; side = on; place = z; told = false; },
    // Clouds of krill lie in its way, one behind the other.
    krill(shark, many = 2) { clouds = many; cloud(shark, 14); },
    // Tells "swallowed" when a cloud goes into its mouth, and "sighted" when the whole of the humpback is in the picture.
    step(dt, shark, { centre, size: { halfX, halfZ } }, time) {
      let event = null;
      if (age >= 0) {
        const t = (age += dt) / long, at = passage(min(1, t), side, halfX, halfZ, place);
        whale.visible = t < 1;
        if (t >= 1) age = -1;
        // What lies 9 m down is drawn 8.6 m to the south.
        whale.position.set(centre.x + at.x, -9, centre.z + at.z - 8.6);
        whale.rotation.set(0, at.turn, .05 * sin(time * .5));
        whale.userData.update(dt, { pace: .8 });
      }
      if (krill.visible) {
        const nose = shark.z - SHARK.long / 2, near = krill.position.z - nose;
        // They are drawn in as its mouth comes to them.
        const before = pull;
        if (near > -3.4) pull = min(1, pull + dt / 4.2);
        if (pull && !before) event = "swallowed";
        mouth[0] = shark.x - krill.position.x; mouth[1] = shark.y - krill.position.y; mouth[2] = nose + .3 - krill.position.z;
        krill.userData.update(dt, { pull, mouth });
        if (pull >= 1) { krill.visible = false; if (--clouds > 0) cloud(shark, 9); }
      }
      if (!told && !event && age > long * FAR.seen) { told = true; event = "sighted"; }
      return event;
    },
    dispose() { whale.userData.dispose(); krill.userData.dispose(); },
  };
}
