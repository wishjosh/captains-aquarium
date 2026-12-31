// The picture of the dive, seen from the side. It only shows what the rules say; nothing is decided here.
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid71";
import { retrySceneLoad } from "./yaeyama-load.mjs?v=kid71";
import { T, LOOK, shared, raw } from "./mariana-look.mjs?v=kid71";
import { createWater, lightAt } from "./mariana-water.mjs?v=kid71";
import { MADE, createLife } from "./mariana-life.mjs?v=kid71";
import { loadMarianaLife } from "./mariana-life2.mjs?v=kid71";
import { createPlace } from "./mariana-place.mjs?v=kid71";
import { BALL, createSub } from "./mariana-sub.mjs?v=kid71";
import { FLOOR } from "./mariana-rules-floor.mjs?v=kid71";
import { MEET } from "./mariana-rules-slope.mjs?v=kid71";
import { LAMP, chainAt, dropAt, nearest, reachOf, smooth, snowAt } from "./mariana-rules.mjs?v=kid71";

const files = {
  kid: "../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb?v=kid71",
  angler: "../faceted-habitat/assets/Anglerfish-source.glb?v=kid71",
};
// The eye stands far off with a narrow view, so that everything is seen straight from the side.
const FAR = 26, WIDE = 4, TALL = 4.8; // at least this much is seen to each side, and up and down
const FLOAT = .42; // the face of the sea is so far under the middle of the submersible while it floats
const POOL = { reach: 2.75, lit: .30 }; // Buoy's small light, for the places where nobody shines
const WINK = .55; // seconds the lamp blinks when it is only tapped
const PRESS = .34; // seconds his hand stays at the switch when the lamp comes on

const { min, max } = Math;
const lerp = (a, b, k) => a + (b - a) * k;

export async function createView(canvas, { reduced = false, signal, onWaiting } = {}) {
  const loader = new GLTFLoader();
  const assets = await retrySceneLoad(async () => {
    const [made, ...list] = await Promise.all([loadMarianaLife(MADE), ...Object.entries(files).map(async ([name, file]) => [name, await loader.loadAsync(new URL(file, import.meta.url).href)])]);
    return { made, ...Object.fromEntries(list) };
  }, { signal, onWaiting });
  if (!assets) return;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 5, 60);
  const sky = new T.HemisphereLight("#ffffff", "#ffffff", 1.5), sun = new T.DirectionalLight("#ffffff", 1.6);
  sun.position.set(-3, 6, 7);
  scene.add(sky, sun, sun.target);
  const water = createWater(scene, { reduced }), life = createLife(scene, assets.angler, assets.made), sub = createSub(scene, assets.kid), place = createPlace(scene, sub);
  // Two rings round the submersible: a finger resting on empty water is answered here.
  const ring = new T.Mesh(new T.RingGeometry(.94, 1, 48), new T.MeshBasicMaterial({ color: LOOK.snowLit, transparent: true, opacity: 0, depthWrite: false }));
  ring.renderOrder = 10;
  scene.add(ring);
  // The drop before it is hung: it lies on the water, and a ring shows where it belongs.
  const hook = new T.Mesh(new T.RingGeometry(.47, .57, 40), new T.MeshBasicMaterial({ color: LOOK.sub.ring, transparent: true, depthWrite: false }));
  const bead = new T.Mesh(sub.drop.geometry, sub.drop.material);
  hook.renderOrder = 10; bead.renderOrder = 11;
  scene.add(hook, bead);

  let halfW = WIDE, halfH = TALL, tall = 1, dpr = 1, asked = 9, side = 0, down = null, pool = 0, dark = 0, hush = 0, tie = null, close = 0, work = 0, wink = 9, arm = 0, pressed = 9, shone = false, sank = null;
  function frame(camera, x, y, half, aspect) {
    camera.position.set(x, y, FAR);
    camera.fov = 2 * Math.atan(half / FAR) * 180 / Math.PI;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function resize() {
    const box = canvas.getBoundingClientRect(), w = max(1, Math.round(box.width)), h = max(1, Math.round(box.height)), aspect = w / h;
    dpr = min(2, devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    halfW = max(WIDE, TALL * aspect);
    halfH = halfW / aspect;
    tall = h;
  }
  resize();

  const light = new T.Color(), raw3 = new T.Vector3(), other = new T.Vector3(), warm = new T.Color(LOOK.lamp);
  const toScreen = (x, y) => ({ x: (x - camera.position.x + halfW) / (2 * halfW) * canvas.clientWidth, y: (camera.position.y + halfH - y) / (2 * halfH) * tall });
  /** What he looks at, and what the eye of the picture leans toward: { x, y } from the submersible. */
  function watched(s) {
    if (s.phase === "dive" && s.fish) return s.meet?.stage === "dark" ? { x: s.nose * 2.4, y: .3 } : { x: s.fish.x - s.x, y: s.d - s.fish.d };
    if (s.phase === "dive" && s.zone === "floor" && s.bag?.looked && !s.bag.packed) return { x: s.bag.gx - s.x, y: s.d - s.bag.gd };
    if (s.zone === "slope" && s.trail?.leg >= 0 && !s.done && s.phase === "dive") return { x: s.trail.dir * 3, y: -1 };
    let look = null, near = 7;
    for (const it of s.animals) { const far = it.hides ? 99 : nearest(s, it); if (far < near) { near = far; look = { x: it.x - s.x, y: s.d - it.d, far }; } }
    return look;
  }
  return {
    renderer, scene, camera, life, sub, water, place, resize,
    /** Answers a finger that rested where there is nothing. */
    knock() { asked = 0; },
    /** Answers a tap on the submersible: the lamp blinks. */
    wink() { if (wink > WINK * .6) wink = 0; },
    subAt() { const p = sub.root.position, at = toScreen(p.x, p.y); return { ...at, r: BALL * 1.35 * tall / (2 * halfH) }; },
    /** Where an animal is on the screen. */
    spot(it) { return toScreen(it.x, -it.d); },
    toScreen,
    /** A place on the screen, in the units of the dive. */
    toWorld(x, y) { return { x: camera.position.x - halfW + x / canvas.clientWidth * 2 * halfW, y: camera.position.y + halfH - y / tall * 2 * halfH }; },
    /** Starts a dive anew: nothing of the last one lingers. */
    again(s) { side = 0; down = null; pool = 0; dark = +s.night; hush = 0; tie = null; close = 0; work = 0; wink = 9; arm = 0; pressed = 9; shone = s.lampOn; sank = null; water.stir.set(0, 0, 99, 0); },
    /** A tail that is not seen has beaten: the flakes and the hung drop are pushed. */
    tail(s, push) {
      sub.push(push * (reduced ? 1.3 : 2.9));
      water.stir.set(s.x + sub.turn.to * 2.3, -s.d + .2, 0, push * (reduced ? .5 : 2));
    },
    /** `s`: the dive of mariana-rules. `ask`: 0..1, the lens asks. */
    draw(s, dt, { ask = 0 } = {}) {
      const near = rate => 1 - Math.exp(-rate * dt), dive = s.phase === "dive", lamp = s.lamp, x = s.x, { metres } = s;
      const face = -s.sea - FLOAT, low = s.d - s.sea, floats = s.zone === "top" && dive || !dive && low < 7;
      const y = -s.d;
      // The night above comes while he is far below, where it is not seen.
      dark = s.night ? min(1, dark + dt * (metres > 1200 ? 9 : 1)) : 0;
      const wide = canvas.clientWidth > tall, look = watched(s);
      // The eye leans a little toward the one that is near, so that all of it is in the picture.
      const still = s.meet?.stage === "dark", meets = dive && !!s.fish;
      let lean = 0;
      if (meets) lean = s.nose * (still ? .95 : 1.42);
      else if (dive && s.zone === "slope" && !wide) lean = (s.trail?.leg >= 0 && !s.done ? s.trail.dir * .7 : -s.seaside * .8);
      else if (dive && s.zone === "floor") lean = s.seaside * (s.hover ? 1.45 : .5);
      else if (look && look.far < 4.5 && !wide) lean = max(-.9, min(.9, look.x * .3));
      side += ((s.phase === "over" && wide ? .5 * halfW : lean) - side) * near(1.1);
      // In the open water the eye hardly follows him; over the ground, and with the one at the window, it goes along.
      const with_ = meets || dive && s.zone === "floor" || !dive ? 1 : .45;
      tie = tie === null ? with_ : tie + (with_ - tie) * near(.9);
      // In the dark, when only the hung drop moves, the picture comes nearer, very slowly.
      close += ((still && !reduced ? 1 : 0) - close) * near(still ? .55 : .8);
      const zoom = 1 - (wide ? .34 : .21) * smooth(close), seenW = halfW * zoom, seenH = halfH * zoom;
      // Wherever he goes, the whole submersible stays in the picture. Near the face of the sea there is more of the sky.
      const room = halfW - 2.45, want = s.phase === "over" && !wide ? (tall < 640 ? .46 : .34) : floats ? (wide ? .02 : dive ? .13 : .02) : wide ? .16 : .28;
      down = down === null ? want : down + (want - down) * near(.8);
      const eye = { x: max(x - room, min(x + room, x * tie + side)), y: y - down * halfH * (1 - .72 * smooth(close)) };
      frame(camera, eye.x, eye.y, seenH, halfW / halfH);

      // Where nobody shines, Buoy's small lamp makes a faint round of light. While the snailfish is there it goes out too.
      pool += ((dive ? (s.zone === "slope" || s.zone === "floor" || s.zone === "below") && !still : s.whole) ? 1 - pool : -pool) * near(still ? 1.6 : .7);
      hush += ((s.meet && s.meet.stage !== "gather" && s.meet.stage !== "after" ? 1 : 0) - hush) * near(.9);
      // He turns the lamp toward the bag as soon as it is looked at.
      work += ((dive && s.bag?.looked && !s.bag.packed ? 1 : 0) - work) * near(1.2);
      // A tap is one soft swell of the lens and of the water before it, no light to see by.
      wink = min(9, wink + dt);
      const blink = wink < WINK ? Math.sin(Math.PI * wink / WINK) ** 2 : 0;
      const lit = min(1, max(POOL.lit * pool, smooth(lamp)) + .30 * blink * (1 - smooth(lamp)));
      // Before the snailfish the lamp goes out because he puts it out: his hand goes to its switch, and comes back in the dark.
      const { stage, t: since, lit: long } = dive && s.meet || {};
      // It goes there too, quickly, when the lamp comes on: the light does not wait for it.
      if (s.lampOn && !shone) pressed = 0;
      shone = s.lampOn;
      pressed += dt;
      const press = pressed < PRESS;
      arm += ((press || stage === "face" && long > MEET.face - 1.1 || stage === "dark" && since < .9 && arm > .3 ? 1 : 0) - arm) * near(press ? 13 : 4.2);
      shared.time.value = reduced ? s.time * .5 : s.time;
      shared.cam.value.set(eye.x, eye.y);
      shared.half.value.set(seenW, seenH);
      shared.size.value.set(renderer.domElement.width, renderer.domElement.height);
      shared.lamp.value.set(x, y - LAMP.below, max(POOL.reach * pool, reachOf(lamp) + 1.5 * smooth(hush) + 1.2 * smooth(work)) + .5 * blink * (1 - smooth(lamp)));
      shared.lit.value = lit;
      shared.glow.value = 1 - smooth(min(1, lamp * 1.25));
      water.pixel.value = canvas.width / (2 * seenW);
      // On the slope the flakes go the way the small ones went.
      const way = dive && s.zone === "slope" && s.trail?.leg >= 0 && s.trail.gather <= 0 && !s.meet && !s.done ? s.trail.dir : 0;
      water.flakes(dt * (reduced ? .5 : 1), { by: way * dt * (reduced ? .55 : 1.05), way, white: snowAt(s), sink: sank === null ? 0 : s.d - sank });
      sank = s.d;
      water.stir.z += dt;
      const age = s.answer ? s.time - s.answer.at : 99, lonely = { quiet: .22, slope: 0, below: 0, floor: 0 }[s.zone];
      const far = dive ? lonely ?? smooth((metres - 150) / 350) : smooth((6200 - metres) / 900) * smooth((metres - 30) / 200);
      water.set({ metres, sea: face, night: dark, from: { x, y }, far, asked: s.answer && age < 9 && { ...s.answer, age } });

      // What falls on the submersible: less and bluer as it sinks. The lamp gives its colours back.
      lightAt(metres, raw3).lerp(raw(LOOK.sky.light, other), dark * max(0, 1 - metres / 1000));
      light.setRGB(raw3.x, raw3.y, raw3.z, T.SRGBColorSpace);
      const top = dark * max(0, 1 - metres / 120), deep = max(smooth((metres - 20) / 380), dark) * (1 - .45 * top), back = smooth(lamp) * .92;
      sky.color.copy(light).lerp(warm, back);
      sky.groundColor.copy(light).multiplyScalar(.75).lerp(warm, back * .8);
      sun.color.copy(light).lerp(warm, back);
      sky.intensity = lerp(lerp(1.9, .85, deep), 1.75, back) * (1 - .15 * hush);
      sun.intensity = lerp(lerp(1.8, .55, deep), 1.55, back) * (1 - .15 * hush);
      sun.position.set(x - 3, y + 6, 7);
      sun.target.position.set(x, y, 0);

      water.lights.begin();
      life.draw(s.animals, shared.time.value, water.lights, { dt, lit: smooth(lamp) });
      // One light goes by, far away and alone.
      const star = s.zone === "quiet" && s.step.star, t = star ? s.time - star.at : 99;
      if (t < 10) water.lights.add(x + star.side * (3.1 - .42 * t), -star.d - .10 * t, -4, raw(LOOK.far[1], other), smooth(t / 2) * (1 - smooth((t - 7.5) / 2.5)) * (.75 + .25 * Math.sin(t * 2.2)), .85, .3);
      // Before the bag is reached the lamp finds a glint on it.
      water.lights.end();
      const nose = s.nose ?? sub.side;
      if (s.nose) sub.face(s.nose);
      life.deep(s, dt, lit, { x: x + (s.seaside ?? 1) * FLOOR.basket[0], y: y - FLOOR.basket[1] });
      place.draw(s, { eye, half: { x: seenW, y: seenH }, face, night: dark, x, y, side: s.seaside ?? nose, dt, time: shared.time.value });
      sub.draw({ x, y, share: dropAt(metres), vx: s.hover ? 0 : s.vx, deep, dim: max(smooth((metres - 5) / 130), dark), lamp, look, ask: max(ask, blink), arm, hung: s.hung, hush, time: s.time, dt, reduced });
      const loose = dive && !s.hung && !!s.bead;
      bead.visible = hook.visible = loose;
      if (loose) {
        bead.position.set(x + s.bead.x, y + s.bead.y + (s.bead.held || reduced ? 0 : .05 * Math.sin(s.time * 1.6)), 1);
        bead.scale.setScalar(sub.drop.scale.x * (s.bead.held ? 1.1 : 1 + .05 * Math.sin(s.time * 2.4)));
        hook.position.set(x + 1.93, y + .46, 1);
        hook.material.opacity = .55 + .35 * Math.sin(s.time * 2.4);
        hook.scale.setScalar(1 + .05 * Math.sin(s.time * 2.4));
      }
      asked = min(9, asked + dt);
      const k = asked / .9;
      ring.visible = k < 1;
      ring.position.set(x, y, 1.6);
      ring.scale.setScalar(1.35 + .5 * k);
      ring.material.opacity = .8 * (1 - k);
      renderer.info.reset();
      renderer.render(scene, camera);
    },
    /** Everything is made ready for the first time the lamp is lit, so that nothing halts then. */
    warm() {
      const all = [];
      scene.traverse(o => { if (!o.visible) { all.push(o); o.visible = true; } });
      renderer.compile(scene, camera);
      for (const o of all) o.visible = false;
    },
    /** Paints the faces of each animal for its card. Returns { id: { dark, body } }, each a canvas; those that make no light have no `dark`. */
    portraits(size = 176) {
      const eye2 = new T.PerspectiveCamera(30, 1, 5, 60), w = canvas.width, h = canvas.height, px = Math.min(Math.round(size), w, h), out = {};
      const bell = chainAt(.80, 3.1), looks = { comb: [0, -.05, 1.25], chain: [bell.x, -bell.d, 1.75], angler: [1.5, -.80, 2.35], hatchet: [0, 0, 1.0], lantern: [0, 0, 1.35], atolla: [0, -.12, 1.15],
        amphipod: [0, 0, 1.25], snailfish: [.32, 0, 1.45], holothurian: [0, .42, .98], xeno: [0, .42, .92] };
      const models = { hatchet: { scale: 1 }, lantern: { count: 8, scale: 1, room: [2.0, 2.1, 1] }, atolla: {}, amphipod: { count: 7, scale: 1.35, room: [2.3, 1.9, 1] }, snailfish: {}, holothurian: {}, xeno: { turn: .4 } };
      const own = new Set(["comb", "chain", "angler"]), all = scene.children.slice(), keep = all.map(o => o.visible);
      const water0 = raw(LOOK.water.at(-1)[2]);
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      for (const [id, [cx, cy, half]] of Object.entries(looks)) {
        const it = { id, x: 0, d: 0, side: 1, homeD: 2.2, away: 0 }, faces = {}, node = own.has(id) ? null : assets.made(id, { ...models[id], round: false });
        if (node) { scene.add(node); for (let t = 0; t < 1.6; t += .1) node.userData.update(.1, { lit: 1, startle: 1, rush: 1, near: 1, face: 1 }); }
        for (const face of ["dark", "body"]) {
          if (node && face === "dark" && !["hatchet", "lantern", "atolla"].includes(id)) continue;
          frame(eye2, cx, cy, half, 1);
          shared.time.value = id === "comb" ? 1.4 : 3.1;
          shared.cam.value.set(cx, cy); shared.half.value.set(half, half); shared.size.value.set(px, px);
          shared.lamp.value.set(cx, cy, half * 2.4);
          shared.lit.value = +(face === "body"); shared.glow.value = +(face === "dark");
          shared.waterTop.value.copy(water0); shared.waterLow.value.copy(water0);
          water.pixel.value = px / (2 * half);
          water.lights.begin();
          life.draw(node ? [] : [it], shared.time.value, water.lights);
          water.lights.end();
          const only = new Set([...(own.has(id) ? life.pool[id].map(b => b.root) : [node]), water.lights.cloud]);
          for (const o of all) if (!only.has(o)) o.visible = false;
          if (node) node.userData.update(0, { lit: +(face === "body"), startle: 1, rush: 1, near: 1, face: 1 });
          water.lights.cloud.visible = face === "dark" && !node;
          renderer.setViewport(0, 0, px, px);
          renderer.setScissor(0, 0, px, px);
          renderer.setScissorTest(true);
          renderer.setClearColor(face === "dark" ? LOOK.water.at(-1)[2] : LOOK.cardLit);
          renderer.clear();
          renderer.render(scene, eye2);
          const picture = document.createElement("canvas");
          picture.width = picture.height = px;
          picture.getContext("2d").drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, px, px);
          faces[face] = picture;
        }
        node?.userData.dispose();
        out[id] = faces;
      }
      all.forEach((o, i) => { o.visible = keep[i]; });
      water.lights.cloud.visible = true;
      renderer.setScissorTest(false);
      resize();
      renderer.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight);
      return out;
    },
  };
}

