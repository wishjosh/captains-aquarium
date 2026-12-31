// The day of the storm, indoors: hot water lies over cold in a glass tank by the window. The hand stirs, the two
// colours are drawn into each other and become one, and the thermometer goes down. The water is a small sheet of
// numbers moved on the processor (yaeyama2-hands-rules.mjs) and drawn once, on one flat piece.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid69";
import { LOOK, bits, colour, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid69";
import { clamp, mix, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid69";
import { STIR, newStir, newWater, pushWater, stirStep, warmAt, waterStep, whirlWater } from "./yaeyama2-hands-rules.mjs?v=kid69";
import { paint, glsl } from "./palette.mjs?v=kid69";

const words = { stir: "손으로 물을 저어요.", more: "위아래로 크게 저어요.", mixed: "뜨거운 물과 찬물이 섞였어요!" };
// The tank: 3 wide, 3.6 high, its floor on the table at y 0. The window is behind it.
const TANK = { x: 0, w: 3, h: 3.5, z: .5 }, WINDOW = { w: 5.2, h: 3.1, y: 5.15 }, METER = { x: 1.12, y: 2.75 };

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "물통 젓기", reduced, onLeave, audio, pitch: .1, fov: 22 });
  const { scene } = stage, look = LOOK.storm;
  if (stage.closed) return { close() {} };
  scene.background = colour(look.wall);
  stage.light(look.light, look.bounce, look.sun, [-3, 6, 7]);

  // ---- The room: a wall, a window on the storm, a table ----
  const room = pieces(), flat = [], clock = { value: 0 };
  const box = (w, h, d, tint, x, y, z) => room.add(new T.BoxGeometry(w, h, d), tint, put(x, y, z));
  const frame = (win) => {
    const { x, y, w, h } = win, t = .2;
    for (const [bw, bh, bx, by] of [[w + t * 2, t, 0, h / 2 + t / 2], [w + t * 2, t * 1.2, 0, -h / 2 - t * .6], [t, h, -w / 2 - t / 2, 0], [t, h, w / 2 + t / 2, 0]]) box(bw, bh, .3, look.frame, x + bx, y + by, -1.35);
    box(.1, h, .12, look.frameLight, x, y, -1.4);
    box(w, .1, .12, look.frameLight, x, y + h * .06, -1.4);
    box(w + .7, .12, .5, look.frameLight, x, y - h / 2 - .28, -1.2);
  };
  // What is seen through it: a grey sky, high slow seas, rain. One flat piece, one shader.
  const storm = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    uniforms: { clock, size: { value: new T.Vector2(1, 1) } },
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float clock; uniform vec2 size; varying vec2 at;
      float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
      float sea(float x, float high, float tall, float pace, float shift) { float w = x * pace + shift; return high + tall * (.62 * sin(w) + .3 * sin(w * 1.9 + 1.3) + .16 * abs(sin(w * 2.7 - .6))); }
      void main() {
        vec2 p = (at - .5) * size; float up = at.y;
        vec3 c = mix(${glsl(look.sky[1])}, ${glsl(look.sky[0])}, smoothstep(.35, 1., up + .05 * sin(p.x * 1.3 + clock * .12)));
        float edge = fwidth(p.y) * 1.2;
        ${[0, 1, 2].map(i => `{ float top = size.y * ${[-.02, -.17, -.33][i].toFixed(2)} + sea(p.x, 0., ${[.2, .27, .3][i].toFixed(2)}, ${[1.5, 1.15, .9][i].toFixed(2)}, clock * ${[.32, -.42, .5][i].toFixed(2)} + ${i * 2}.); float under = smoothstep(edge, -edge, p.y - top);
          vec3 w = mix(${glsl(look.wave[i])}, ${glsl(look.crest)}, smoothstep(.1, .0, top - p.y) * .85 * smoothstep(.02, .22, top - size.y * ${[-.02, -.17, -.33][i].toFixed(2)})); c = mix(c, w, under); }`).join("\n")}
        // Rain blown aslant, in two depths.
        for (int k = 0; k < 2; k++) { float s = k == 0 ? 7. : 11.; vec2 r = vec2(p.x * s + p.y * s * .28, p.y * .62); float lane = floor(r.x), fall = fract(r.y + clock * (k == 0 ? 1.7 : 1.35) + hash(lane + float(k) * 41.));
          float drop = smoothstep(.5, .3, abs(fract(r.x) - .5) * 5.) * smoothstep(.0, .1, fall) * smoothstep(.34, .2, fall) * step(.35, hash(lane * 1.7)); c = mix(c, ${glsl(look.rain)}, drop * (k == 0 ? .6 : .38)); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  storm.position.z = -1.5;
  scene.add(storm);

  // ---- The tank ----
  const water = newWater(), stir = newStir(), sheet = new Uint8Array(water.w * water.h), map = new T.DataTexture(sheet, water.w, water.h, T.RedFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  const WAVES = 24, high = new Float32Array(WAVES), rise = new Float32Array(WAVES), waves = { value: high }, one = { value: 0 };
  const body = new T.Mesh(new T.PlaneGeometry(TANK.w, TANK.h + .5), new T.ShaderMaterial({
    uniforms: { map: { value: map }, cell: { value: new T.Vector2(1 / water.w, 1 / water.h) }, waves, one, clock }, transparent: true,
    vertexShader: "varying vec2 at; void main() { at = vec2(uv.x, uv.y * " + ((TANK.h + .5) / TANK.h).toFixed(4) + "); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D map; uniform vec2 cell; uniform float waves[${WAVES}], one, clock; varying vec2 at;
      // The sheet is coarse: read smoothly between its cells.
      float warm(vec2 p) { vec2 g = p / cell - .5, f = fract(g), i = floor(g), w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, o = w2 / w;
        vec2 a = (i - .5) * cell, b = (i + .5 + o) * cell, c = (i + 2.5) * cell;
        return clamp(texture2D(map, vec2(b.x, a.y)).r * w.x * w0.y + texture2D(map, vec2(a.x, b.y)).r * w0.x * w.y + texture2D(map, b).r * w.x * w.y + texture2D(map, vec2(c.x, b.y)).r * w3.x * w.y + texture2D(map, vec2(b.x, c.y)).r * w.x * w3.y
          + (w0.x * w0.y * texture2D(map, a).r + w3.x * w0.y * texture2D(map, vec2(c.x, a.y)).r + w0.x * w3.y * texture2D(map, vec2(a.x, c.y)).r + w3.x * w3.y * texture2D(map, c).r), 0., 1.); }
      vec3 tone(float h) { vec3 c = mix(${glsl(look.cold)}, ${glsl(look.cool)}, smoothstep(.0, .28, h)); c = mix(c, ${glsl(look.mixed)}, smoothstep(.24, .5, h)); c = mix(c, ${glsl(look.warm)}, smoothstep(.5, .76, h)); return mix(c, ${glsl(look.hot)}, smoothstep(.72, 1., h)); }
      void main() {
        float x = at.x * float(${WAVES - 1}), low = floor(x), wave = 0.;
        for (int i = 0; i < ${WAVES - 1}; i++) if (float(i) == low) wave = mix(waves[i], waves[i + 1], smoothstep(0., 1., x - low));
        float top = .965 + wave - at.y, soft = fwidth(at.y);
        if (top < -soft) discard;
        float h = warm(vec2(at.x, min(at.y, .995)));
        // Threads: a paler line wherever the warmth goes over a step, so that the swirls are drawn as well as coloured.
        float bands = h * 7., slope = fwidth(bands), line = 1. - smoothstep(0., 1.6, abs(fract(bands) - .5) / max(slope, .004)), run = smoothstep(.02, .1, slope);
        vec3 c = tone(h);
        c += (1. - c) * .34 * line * run * (1. - smoothstep(.5, 1.4, slope));
        c *= .95 + .09 * at.y;
        c = mix(c, vec3(1.), .55 * smoothstep(.02, .0, top) + .1 * smoothstep(.07, .0, abs(at.x - .06)));
        gl_FragColor = vec4(c, .94 * smoothstep(-soft, soft, top));
        #include <colorspace_fragment>
      }` }));
  body.position.set(TANK.x, (TANK.h + .5) / 2 + .1, TANK.z);
  scene.add(body);
  const glass = pieces(), pane = (w, h, x, y, z, d = .08) => glass.add(new T.BoxGeometry(w, h, d), look.rim, put(x, y, z));
  // Its edges stand a little before the water; the rim is drawn as a thin frame.
  for (const side of [-1, 1]) pane(.09, TANK.h + .55, side * (TANK.w / 2 + .045), (TANK.h + .55) / 2, TANK.z + .06, .3);
  pane(TANK.w + .3, .14, 0, .03, TANK.z + .06, .4);
  pane(TANK.w + .26, .08, 0, TANK.h + .56, TANK.z - .1, .06);
  scene.add(glass.mesh());
  const shine = pieces();
  for (const [x, w, a] of [[-1.16, .13, 1], [-.93, .05, 1]]) shine.add(new T.PlaneGeometry(w, 2.3), look.glass, put(x, 2.1, TANK.z + .22, 0, 0, -.03));
  const gleam = shine.mesh({ transparent: true, opacity: .3, depthWrite: false });
  gleam.renderOrder = 4;
  scene.add(gleam);
  const shadow = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: look.tableEdge, transparent: true, opacity: .4, depthWrite: false }));
  shadow.position.set(.12, .012, TANK.z + .1);
  shadow.scale.set(1.95, 1, .55);

  // ---- The thermometer in the hot water, without a number ----
  const m = LOOK.meter, meter = new T.Group(), card = pieces(), LOW = .16, TALL = 1.02;
  card.add(new T.BoxGeometry(.34, 1.5, .05), m.back, put(0, .62, 0)).add(new T.BoxGeometry(.4, 1.56, .03), LOOK.ruler.edge, put(0, .62, -.02));
  card.add(new T.CylinderGeometry(.045, .045, 1.2, 10), m.tube, put(-.03, .68, .05)).add(new T.SphereGeometry(.1, 14, 10), m.red, put(-.03, .02, .06));
  for (let i = 0; i <= 8; i++) card.add(new T.BoxGeometry(i % 4 ? .05 : .09, .014, .01), m.ink, put(.09, LOW + TALL * i / 8, .035));
  const red = new T.Mesh(new T.CylinderGeometry(.032, .032, 1, 10).translate(0, .5, 0), new T.MeshLambertMaterial({ color: m.red }));
  red.position.set(-.03, .05, .078);
  meter.add(card.mesh(), red);
  meter.position.set(METER.x, METER.y, TANK.z + .16);
  scene.add(meter);

  // ---- The stick that goes with the hand ----
  const wood = pieces();
  wood.add(new T.CylinderGeometry(.055, .055, 2.5, 8), look.stick, put(0, 1.45, 0)).add(new T.CylinderGeometry(.15, .19, .5, 8).scale(1, 1, .5), look.stickEnd, put(0, .05, 0));
  const stick = wood.mesh(), hand0 = { x: -.45, y: 2.45 }, spoon = { x: hand0.x, y: hand0.y, lean: .2, px: hand0.x, py: hand0.y };
  scene.add(stick);
  const drops = bits(scene, look.crest, 40, .05, new T.IcosahedronGeometry(1, 0)), sparks = bits(scene, paint.foam, 30, .05), air = bits(scene, look.glass, 26, .035, new T.IcosahedronGeometry(1, 0));

  // ---- The work ----
  let step = "stir", age = 0, held = false, sent = false, level = 1, heard = 0, whirl = 1, target = null, idleSaid = false, tap = null;
  const inTank = p => ({ x: (p.x - TANK.x) / TANK.w + .5, y: (p.y - .1) / TANK.h });
  const at = hand => stage.onto(hand.x, hand.y, "z", TANK.z), px = (x, y) => stage.project(x, y, TANK.z);
  const kept = p => ({ x: clamp(p.x, TANK.x - TANK.w / 2 + .2, TANK.x + TANK.w / 2 - .2), y: clamp(p.y, .4, TANK.h - .1) });
  const within = p => Math.abs(p.x - TANK.x) < TANK.w / 2 + .25 && p.y > -.2 && p.y < TANK.h + .5;
  const game = {
    take(hand) {
      if (step === "mixed") { if (age > .9) age = Math.max(age, 9); return; }
      held = true;
      target = at(hand);
      stage.cue("grab");
    },
    move(hand) { if (held) target = at(hand); },
    drop() { held = false; },
    frame(dt, time) {
      const { hand } = stage;
      age += dt;
      clock.value = reduced ? 3 : time;
      // The stick is under the finger at once; the water follows the stick.
      if (held && target) { const p = kept(target), k = toward(38, dt); spoon.x = mix(spoon.x, p.x, k); spoon.y = mix(spoon.y, p.y, k); }
      if (hand.tapAt && step === "stir") {
        const p = kept(at(hand.tapAt)), q = inTank(p);
        spoon.x = p.x; spoon.y = p.y;
        spoon.px = p.x; spoon.py = p.y;
        whirl = -whirl;
        whirlWater(water, q.x, q.y, 4.6 * whirl);
        tap = .3;
        stage.audio.noise(.16, .1, 900);
      }
      const dx = spoon.x - spoon.px, dy = spoon.y - spoon.py, far = Math.hypot(dx, dy), q = inTank(spoon);
      if (far > .001) {
        pushWater(water, q.x, q.y, dx / TANK.w, dy / TANK.h, dt);
        const near = Math.exp(-Math.max(0, TANK.h - spoon.y) * 1.1), i = clamp(Math.round(q.x * (WAVES - 1)), 1, WAVES - 2);
        rise[i] += (dy * .5 + Math.abs(dx) * .22) * near * 2.2;
      }
      spoon.px = spoon.x;
      spoon.py = spoon.y;
      // What the hand has done decides how much of the difference is left; the running water only draws the picture.
      const before = stir.share, inside = held && within(target ?? spoon), done = step === "stir" && stirStep(stir, held ? hand.moved * STIR.across * 40 / (TANK.w * stage.unit) : 0, hand.taps, inside);
      const gone = stir.share - before, left = Math.max(.02, 1 - before);
      const blend = step === "mixed" ? toward(2.6, dt) : clamp(gone / left * .62 * smooth(before * 1.5 + .12), 0, .3);
      waterStep(water, Math.min(dt, 1 / 30), blend);
      for (let i = 0; i < sheet.length; i++) sheet[i] = water.heat[i] * 255 + seed(i + (time * 60 | 0)) * .99;
      map.needsUpdate = true;
      // The face of the water, a row of springs.
      for (let i = 0; i < WAVES; i++) { const l = high[Math.max(0, i - 1)], r = high[Math.min(WAVES - 1, i + 1)]; rise[i] += ((l + r - 2 * high[i]) * 90 - high[i] * 26) * dt; rise[i] *= Math.exp(-dt * 2.4); }
      for (let i = 0; i < WAVES; i++) high[i] = clamp(high[i] + rise[i] * dt, -.03, .03);
      // The common warmth is in the middle; the thermometer reads the water about it, slowly.
      const read = mix(warmAt(water, inTank(METER).x, inTank(METER).y), 1 - .5 * stir.share, .55 + .45 * stir.share);
      level = mix(level, .24 + .7 * clamp((read - .5) * 2, 0, 1), toward(1.4, dt));
      if (Math.floor(level * 16) !== Math.floor(heard * 16) && time > .4) stage.audio.tone(330 + 260 * level, 310 + 250 * level, .06, .045);
      heard = level;
      const pace = far / Math.max(dt, .001);
      if (held && pace > 1.2 && Math.floor(time * 5) !== Math.floor((time - dt) * 5)) { stage.audio.noise(.2, clamp(pace * .016, .04, .1), 520 + 60 * pace); if (!reduced) air.throw({ x: spoon.x, y: spoon.y - .1, z: TANK.z + .1 }, { n: 1, out: .15, up: .7, fall: -.6, life: .8, spread: .15 }); }
      if (pace > 3.5 && spoon.y > TANK.h - .5 && !reduced && Math.floor(time * 9) !== Math.floor((time - dt) * 9)) drops.throw({ x: spoon.x, y: TANK.h, z: TANK.z + .15, floor: TANK.h - .1 }, { n: 2, out: .5, up: 1.3, fall: 4, life: .6, spread: .1 });
      if (step === "stir" && !idleSaid && stir.share < .4 && age > 9) { idleSaid = true; stage.say(words.more); }
      if (done) {
        step = "mixed";
        age = 0;
        held = false;
        stage.hint(null);
        stage.say(words.mixed, true);
        stage.cue("free", .7);
        for (let i = 0; i < 5; i++) sparks.throw({ x: (i - 2) * .55, y: 1 + 2 * seed(i * 3), z: TANK.z + .3 }, { n: 4, out: .5, up: .8, fall: .4, life: 1.1, spread: .3 });
      }
      if (step === "mixed" && !sent && age > 2.6) { sent = true; onDone?.({ mixed: true }); }
      if (stage.closed) return;
      red.scale.y = .1 + LOW - .05 + TALL * level;
      spoon.lean = mix(spoon.lean, clamp(.16 + (spoon.x - TANK.x) * -.12 + dx * 2.4, -.55, .55), toward(12, dt));
      if (tap !== null) { tap -= dt; if (tap <= 0) tap = null; }
      stick.position.set(spoon.x, spoon.y, TANK.z + .1);
      stick.rotation.z = -spoon.lean + (tap ? .3 * Math.sin(tap * 20) * whirl : 0);
      drops.step(dt);
      sparks.step(dt);
      air.step(dt);
    },
  };
  // On a tall screen the window is over the tank, on a wide one the tank stands before a broad window.
  let built = null;
  stage.onSize = (width, height) => {
    const wide = width >= height, w = wide ? 9.4 : WINDOW.w, h = wide ? 3.3 : WINDOW.h, y = wide ? 2.75 : WINDOW.y;
    if (built === null) {
      built = wide;
      frame({ x: 0, y, w, h });
      storm.position.set(0, y, -1.5);
      storm.scale.set(w, h, 1);
      storm.material.uniforms.size.value.set(w, h);
      box(40, .5, 5, look.table, 0, -.25, .6);
      box(40, .7, .2, look.tableEdge, 0, -.42, 3.15);
      for (let i = 0; i < 9; i++) box(5 + 4 * seed(i), .012, .04, look.grain, -9 + 18 * seed(i * 3.7), .004, -1.2 + i * .5);
      room.add(new T.PlaneGeometry(40, 5), look.wallLow, put(0, -.4, -1.62));
      scene.add(room.mesh(), shadow);
    }
    if (wide) stage.look(0, 2.05, 0, 9, 4.75, true, .1);
    else stage.look(0, 3.1, 0, 3.9, 7.3, true, .1);
  };
  stage.play(game);
  stage.say(words.stir);
  if (!again) stage.hint(() => px(-.8, 2.7), () => px(.7, .9));
  return { close: stage.close, stage, get state() {
    const p = px(0, TANK.h * .52), u = stage.unit;
    return { step, held, share: stir.share, level, at: p, to: p, wide: TANK.w * .36 * u, tall: TANK.h * .34 * u };
  } };
}
