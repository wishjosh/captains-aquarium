// The challenge of the night: the small mandarinfish in the gaps of the quiet inner coral, after sunset. The cloth cap is drawn down over the
// lamp, and the low light is moved slowly over the branches. In a bright or a hasty light the fish stay in their gap; where the light only
// just reaches them and lies still, one comes out, and then the other. One picture may be taken.
import { T, reefStage } from "./palau2-swim.mjs?v=kid67";
import { reefFish } from "./palau2-fish.mjs?v=kid67";
import { coralMaterial, createWater, fingers, grown, mound, wet } from "./palau2-look.mjs?v=kid67";
import { ease, seed } from "./palau2-land.mjs?v=kid67";
import { GAPS, MANDARIN, newPair, stepPair } from "./palau4-night-rules.mjs?v=kid67";
import { VIEW } from "./yaeyama-view.mjs?v=kid67";
import { lantern } from "./yaeyama3-lantern.mjs?v=kid67";
import { seaCamera } from "./yaeyama-photo.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";
import { reefWords } from "./palau2-words.mjs?v=kid67";

const words = reefWords.mandarin, FLOOR = -2.5, PITCH = VIEW.pitch;

// The thicket: clumps of branching coral close together, with a gap wherever a fish may live.
function thicket(shared) {
  const root = new T.Group(), list = [], tones = paint.palauReef.corals, base = [2, 3, 0, 7, 9, 5];
  for (let row = -8; row <= 8; row++) for (let col = -5; col <= 5; col++) {
    const n = row * 17 + col * 5 + 200, x = col * .98 + (row % 2 ? .49 : 0) + .24 * (seed(n) - .5), z = row * .86 + .24 * (seed(n * 1.7) - .5), size = 1.1 + .5 * seed(n * 2.9);
    if (GAPS.some(g => Math.hypot(g.x - x, g.z - z) < .5 + size * .3)) continue;
    // Patches of one colour, not a colour for each clump.
    const patch = Math.floor((Math.sin(x * .9 + 1.7) + Math.sin(z * .75 + x * .4) + 2) * 1.45);
    list.push({ x, z, size, tall: .72 + .34 * seed(n * 3.3), turn: seed(n * 4.1) * 6.28, round: seed(n * 6.3) > .93, tone: tones[base[Math.min(5, patch)]] });
  }
  const material = coralMaterial(shared), stand = (c, o) => { o.position.set(c.x, FLOOR - .02, c.z); o.rotation.y = c.turn; o.scale.set(c.size, c.size * c.tall, c.size); return c.tone; };
  const bed = new T.PlaneGeometry(26, 30, 40, 46).rotateX(-Math.PI / 2), p = bed.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, .09 * Math.sin(p.getX(i) * 2.1 + p.getZ(i)) + .1 * (seed(i * 3.3) - .5));
  const floor = bed.toNonIndexed();
  floor.computeVertexNormals();
  const ground = new T.Mesh(floor, wet(new T.MeshLambertMaterial({ color: paint.palauReef.ground[1] }), shared));
  ground.position.y = FLOOR;
  root.add(ground, grown("branches", fingers(9, 1.5), material, list.filter(c => !c.round), stand), grown("heads", mound(), material, list.filter(c => c.round), stand));
  return root;
}

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave } = {}) {
  let fish = null;
  const stage = await reefStage(host, { name: words.name, reduced, audio, pitch: PITCH, bare: true, onLeave: () => { fish?.close(); onLeave?.(); } });
  const water = createWater(), { scene, box, project } = stage;
  stage.reef = water;
  scene.add(water.root, thicket(water.shared));
  scene.background = new T.Color(paint.palauReefNight.low);
  fish = await reefFish(water, scene, ["mandarin"]);
  const pair = newPair(again ? Math.floor(Math.random() * GAPS.length) : 0), nodes = pair.fish.map(f => fish.enter(fish.make("mandarin", { length: f.size }))), lamp = lantern();
  water.wet(lamp);
  lamp.scale.multiplyScalar(1.2);
  scene.add(lamp);
  // ---- The lamp under the hand ----
  const light = { x: 0, z: .2, toX: 0, toZ: .2, speed: 0, cap: 0, low: 0 };
  let grab = null, told = null, until = 0, idle = 0, taken = false, sent = false, end = 0;
  const lampAt = () => project(light.x, -1.15, light.z), tell = (line, long = 4) => { told = line; until = stage.time + long; };
  const camera = seaCamera({ hud: box, view: { still: stage.still, project: v => project(v.x, v.y, v.z) }, audio: stage.audio, start() { grab = null; }, hidden: () => [lamp] });
  const show = () => stage.hint(() => { const p = lampAt(); return { x: p.x, y: p.y - 6 }; }, () => { const p = lampAt(); return { x: p.x, y: p.y + 66 }; });
  if (!light.low) show();
  const view = () => { const { width, height } = stage.size, wide = Math.max(4.4, 6.6 * width / height); stage.look(light.x * .35, FLOOR, light.z * .35, Math.min(wide, 8.6), 3.4, true); };

  stage.play({
    take(h) { grab = { x: h.x, y: h.y, cap: light.cap, fromX: light.toX, fromZ: light.toZ }; },
    move(h) {
      if (!grab) return;
      if (!light.low) { light.cap = Math.max(0, Math.min(1, grab.cap + (h.y - grab.y) / 78)); return; }
      // The lamp goes as the finger goes, wherever the finger lies, so that the hand never covers it.
      light.toX = Math.max(-2.7, Math.min(2.7, grab.fromX + (h.x - grab.x) / stage.unit));
      light.toZ = Math.max(-3.4, Math.min(3.4, grab.fromZ + (h.y - grab.y) / stage.unit / Math.sin(PITCH)));
    },
    drop() {
      grab = null;
      if (light.low) return;
      if (light.cap > .62) { light.low = 1; stage.hint(null); stage.cue("clunk"); } else light.cap = 0;
    },
    frame(dt, time) {
      if (light.low) light.cap += (1 - light.cap) * (1 - Math.exp(-9 * dt));
      const wasX = light.x, wasZ = light.z, k = 1 - Math.exp(-dt * 6);
      light.x += (light.toX - light.x) * k;
      light.z += (light.toZ - light.z) * k;
      light.speed += (Math.hypot(light.x - wasX, light.z - wasZ) / Math.max(dt, .001) - light.speed) * (1 - Math.exp(-dt * 8));
      if (!end) stepPair(pair, dt, light);
      idle = light.low && !pair.met ? idle + dt : 0;
      if (idle > 24) { idle = -30; tell(words.hint, 6); }
      const glow = 1 - .5 * light.cap, sway = reduced ? 0 : Math.sin(time * 1.6);
      lamp.position.set(light.x, -.75, light.z);
      lamp.rotation.set(.05 * sway + .1 * (light.z - wasZ) / Math.max(dt, .01) * .3, .3, .05 * sway - .1 * (light.x - wasX) / Math.max(dt, .01) * .3);
      lamp.userData.update(dt, glow);
      water.light(1, 0, .42);
      water.lamp(light.x, -1.1, light.z, MANDARIN.open + (MANDARIN.low - MANDARIN.open) * light.cap, .95 - .2 * light.cap);
      water.draw(time);
      pair.fish.forEach((f, i) => { nodes[i].visible = f.out > .03; fish.put(nodes[i], f, dt, { speed: .7 + .5 * f.out }); });
      view();
      if (camera.step(dt, { name: words.fish, on: pair.met && !taken, ready: pair.met && !taken, at: pair.fish[0], over: true, shot: () => ({ eye: [pair.x + .5, FLOOR + 2.7, pair.z + 2.5], look: [pair.x, FLOOR + .45, pair.z + .05], fov: 27 }), hide: [lamp], taken() { end = .01; } })) taken = true;
      if (end && !sent && (end += dt) > .8) { sent = true; onDone?.({ met: true }); }
      stage.say(told && time < until ? told : !light.low ? words.cap : pair.met ? words.met : words.task);
    },
    close() { fish.close(); lamp.userData.dispose(); camera.dispose(); },
  });
  return {
    close() { stage.close(); },
    get state() { return { low: light.low, x: light.x, z: light.z, speed: light.speed, met: pair.met, out: pair.fish.map(f => f.out), scares: pair.scares, gap: project(pair.x, FLOOR + .4, pair.z), lamp: project(light.x, FLOOR + .4, light.z), hang: lampAt(), unit: stage.unit, info: stage.renderer.info.render }; },
  };
}
