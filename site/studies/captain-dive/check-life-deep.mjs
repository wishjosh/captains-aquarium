// The animals of the trench for the check room: the game's own bodies, painted by the game's own rule (mariana-look.mjs), as on the two halves of a card.
// In the sea they are always seen from the side. Here one of them turns under the hand, so its lights are turned with it.
import { T, LOOK, raw, shared } from "./mariana-look.mjs?v=kid68";
import { createWater } from "./mariana-water.mjs?v=kid68";
import { createLife } from "./mariana-life.mjs?v=kid68";
import { loadMarianaLife } from "./mariana-life2.mjs?v=kid68";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid68";

const FAR = 26, BEHIND = -1.8, SHINE = .9, TURNED = 1.35;
// Where the middle of each is, and how far it goes from there to the side and up; then what the game is asked for.
const looks = { comb: [0, -.8, .95, 1.85], chain: [.1, 0, 4.15, 1.9], angler: [1.5, -.80, 2.2, 2.2], hatchet: [0, 0, 1, .85], lantern: [0, 0, 1.35, 1.15], atolla: [0, -.3, 1.25, 1.4], amphipod: [0, 0, 1.3, 1.25],
  snailfish: [.32, 0, 1.45, .9], holothurian: [0, .42, .98, .85], xeno: [0, .42, .98, .8] };
const models = { hatchet: { scale: 1 }, lantern: { count: 8, scale: 1, room: [2, 2.1, 1] }, amphipod: { count: 7, scale: TURNED, room: [2.3, 1.9, 1] }, xeno: { turn: .4 } };
const own = ["comb", "chain", "angler"];
const empty = () => { const node = new T.Group(); node.userData = { update() {}, dispose() {} }; return node; };

// The three that are made with the dive itself, once for as long as the page is open: the file of the anglerfish is changed as it is read.
async function made(kit) {
  return kit.once("deep-own", async () => {
    const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/Anglerfish-source.glb?v=kid68", import.meta.url).href), hold = new T.Group();
    const life = createLife(hold, asset, empty), { mesh } = life.pool.angler[0], part = mesh.geometry.attributes.part, bulb = [];
    for (let i = 0; i < part.count; i++) if (part.getX(i) === 2) bulb.push(i);
    return { hold, life, mesh, bulb };
  });
}

export async function deepView(kit, renderer, { deep: id, lit }) {
  const [cx, cy, side, up] = looks[id], z = own.includes(id) ? BEHIND : 0, scene = new T.Scene(), pivot = new T.Group(), hold = new T.Group(), lens = new T.PerspectiveCamera(30, 1, 5, 60);
  const water = createWater(scene, { reduced: true }), sea = LOOK.water.at(-1)[2], v = new T.Vector3(), points = [], it = { id, x: 0, d: 0, side: 1, homeD: 2.2, away: 0 };
  scene.children.forEach(node => { node.visible = node === water.lights.cloud && !lit; });
  pivot.position.set(cx, cy, z);
  hold.position.set(-cx, -cy, -z);
  pivot.add(hold);
  scene.add(pivot);
  let node = null, all = null, time = id === "comb" ? 1.4 : 3.1;
  if (own.includes(id)) { all = await made(kit); hold.add(all.hold); }
  else {
    node = (await kit.once("deep-" + id, () => loadMarianaLife([id])))(id, { ...models[id], round: false });
    hold.add(node);
    for (let t = 0; t < 1.6; t += .1) node.userData.update(.1, { lit: 1, startle: 1, rush: 1, near: 1, face: 1 });
  }
  const turned = (yaw, pitch) => { pivot.rotation.set(pitch, yaw, 0); scene.updateMatrixWorld(true); };
  const catchLights = { add: (...light) => { points.push(light); } };
  function light(yaw, pitch) {
    points.length = 0;
    if (id === "comb") { turned(yaw, pitch); all.life.draw([it], time, catchLights); }
    else {
      // Their lights are laid down as they are seen from the side, a little toward the eye. They are put back on the body and turned with it.
      turned(0, 0);
      all.life.draw([it], time, catchLights);
      let deep = z;
      if (id === "angler") { deep = 0; for (const i of all.bulb) deep += all.mesh.localToWorld(all.mesh.getVertexPosition(i, v)).z / all.bulb.length; }
      for (const at of points) at[2] = deep;
      turned(yaw, pitch);
      for (const at of points) { pivot.localToWorld(v.set(at[0] - cx, at[1] - cy, at[2] - z)); at[0] = v.x; at[1] = v.y; at[2] = v.z + SHINE; }
    }
    water.lights.begin();
    if (!lit) for (const at of points) water.lights.add(...at);
    water.lights.end();
  }
  return {
    yaw: 0, pitch: 0, scene, lens,
    draw(wide, tall, yaw, pitch, dt) {
      const px = renderer.getPixelRatio(), aspect = wide / tall, rise = up * Math.cos(pitch) + side * Math.abs(Math.sin(pitch)), halfH = Math.max(rise, side / aspect) * 1.06, halfW = halfH * aspect;
      time += dt;
      lens.position.set(cx, cy, FAR);
      lens.fov = 2 * Math.atan(halfH / FAR) * 180 / Math.PI;
      lens.aspect = aspect;
      lens.updateProjectionMatrix();
      shared.time.value = time;
      shared.cam.value.set(cx, cy);
      shared.half.value.set(halfW, halfH);
      shared.size.value.set(wide * px, tall * px);
      shared.lamp.value.set(cx, cy, Math.hypot(halfW, halfH) * 1.8);
      shared.lit.value = +lit;
      shared.glow.value = +!lit;
      raw(sea, shared.waterTop.value);
      raw(sea, shared.waterLow.value);
      water.pixel.value = wide * px / (2 * halfW);
      if (node) { turned(yaw, pitch); node.userData.update(dt, { lit: +lit, startle: 1, rush: 1, near: 1, face: 1 }); }
      else light(yaw, pitch);
      renderer.setClearColor(lit ? LOOK.cardLit : sea, 1);
      renderer.render(scene, lens);
    },
    dispose() {
      all?.hold.removeFromParent();
      node?.userData.dispose();
      scene.traverse(one => { one.geometry?.dispose(); for (const m of [one.material ?? []].flat()) m.dispose(); });
    },
  };
}
