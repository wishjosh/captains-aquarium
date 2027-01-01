// The film in the digital tank: a whale shark goes by, seen straight from its left as Joey's photographs are. The whole of it follows from one moment
// of the film, so that it can be held, and run back, by hand. The animals are those of the swim.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77";
import { retrySceneLoad } from "./yaeyama-load.mjs?v=kid77";
import { T } from "./yaeyama-view.mjs?v=kid77";
import { createShark } from "./ningaloo-shark-view.mjs?v=kid77";
import { createFry, createRemoras } from "./ningaloo-company.mjs?v=kid77";
import { SHARK, WAVE } from "./ningaloo-shark.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";

const LOOK = paint.ningaloo, tone = hex => ({ value: new T.Color(hex) });
export const LONG = 34; // seconds a whale shark takes to go by
export async function filmView(canvas, patterns, { onWaiting } = {}) {
  const snapper = await retrySceneLoad(() => new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/RedSnapper-source.glb", import.meta.url).href), { onWaiting });
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 1, 120), sun = new T.DirectionalLight(LOOK.sun, 2);
  sun.position.set(-7, 12, -3);
  scene.add(new T.HemisphereLight(LOOK.sky, LOOK.bounce, 1.9), sun);
  // The water behind it: the light comes down from the head of the picture, and the beams stand still while the film goes by.
  const time = { value: 0 }, aspect = { value: 1 }, back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false,
    uniforms: { time, aspect, high: tone(LOOK.high), mid: tone(LOOK.mid), low: tone(LOOK.low), ray: tone(LOOK.ray) },
    vertexShader: "varying vec2 p;void main(){p=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform float time,aspect;uniform vec3 high,mid,low,ray;varying vec2 p;
      void main(){float u=((p.x-.3)*aspect)/(2.-p.y)+.02*sin(time*.1),s=.5+.24*sin(u*30.+time*.12)+.18*cos(u*77.-time*.09)+.08*sin(u*160.);
        vec3 c=mix(low,mid,smoothstep(-.1,.55,p.y));c=mix(c,high,smoothstep(.45,1.1,p.y+.08*s));
        c+=ray*.2*s*s*smoothstep(.15,1.1,p.y);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  const cast = Object.fromEntries(patterns.map(pattern => [pattern, createShark({ pattern })])), remoras = createRemoras(2), fry = createFry(snapper, 6);
  for (const node of [...Object.values(cast), remoras, fry]) scene.add(node);
  const riders = [{ u: .6, side: -1, to: .6, toSide: -1, way: 1, stay: 0 }, { u: .75, side: -1, to: .75, toSide: -1, way: 1, stay: 0 }];
  let half = 7;
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = aspect.value = w / h;
    // It is longer than a tall screen is wide: that is how large it is.
    half = Math.min(13, Math.max(5, 4.7 * w / h));
    const far = half / camera.aspect / Math.tan(camera.fov * Math.PI / 360);
    camera.position.set(-far, 0, 0);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    // On a tall screen it goes by a little above the middle, clear of those on the bench.
    camera.setViewOffset(w, h, 0, Math.max(0, h - w) * .05, w, h);
    camera.updateProjectionMatrix();
  }
  resize();
  return {
    renderer, resize,
    /** How much of the film one pixel of a finger is. */
    get perPixel() { return 2 * half / canvas.clientWidth / (2 * half + SHARK.long * 1.25); },
    /** `at`: 0 to 1, how far the film has run. `clock`: seconds for the water, which goes on. `held`: 0 to 1, its pattern is looked at. */
    draw(pattern, at, clock, held, dt) {
      const way = 2 * half + SHARK.long * 1.25, t = at * LONG, z = way / 2 - way * at, shark = { x: 0, y: -.25 + .35 * Math.sin(t * .21), z, phase: 40 + t * WAVE.beat, bank: 0, pitch: .03 * Math.cos(t * .21), small: 1, sunk: 0, roll: 0, pace: 0 };
      time.value = clock;
      for (const [id, node] of Object.entries(cast)) node.visible = +id === pattern;
      const whale = cast[pattern];
      whale.userData.draw(shark, { glow: [held, 0], gill: .5, scar: 0, eye: 0, side: -1, net: .25, flank: 0 }, t, dt);
      remoras.draw(whale, shark, riders, t, dt);
      fry.jump();
      fry.draw(shark, { x: 0, y: 0, z: 0 }, 0, 0, t, dt);
      renderer.info.reset();
      renderer.render(scene, camera);
    },
  };
}
