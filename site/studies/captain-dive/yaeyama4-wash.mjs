// Spring, the day the village comes down to the sea: two hands go into clear shallow water and are rubbed. Rings run out
// from them, the sun's net on the sand bends under the rings, a little sand rises, and the grains come off the hands.
// The face of the water is a small sheet of heights moved on the processor (yaeyama4-hands-rules.mjs) and read by two shaders.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid66";
import { bits, colour, pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid66";
import { clamp, mix, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid66";
import { POND, WASH, newPond, newWash, pondStep, touchPond, washStep } from "./yaeyama4-hands-rules.mjs?v=kid66";
import { LOOK4, handShape, shellBit } from "./yaeyama4-hands-shapes.mjs?v=kid66";
import { paint, glsl } from "./palette.mjs?v=kid66";

const words = { wash: "바닷물에 손을 담가 문질러요.", done: "깨끗해졌어요. 올해도 건강하게!" };
// The water's face is at y 0, the sand under it at -DEEP. The sheet of heights lies about the origin.
const DEEP = .62, MIDDLE = .1;

// What the shaders share: the sheet, read as height, slope along x, slope along z, and how much the light is gathered.
const reads = `uniform sampler2D sheet; uniform float clock; varying vec3 at;
  vec4 sheetAt(vec2 p) { return texture2D(sheet, clamp(p / ${POND.side.toFixed(2)} + .5, .002, .998)); }
  // The slow swell that is always there.
  vec2 swell(vec2 p) { return .05 * vec2(cos(p.x * 2.1 + p.y * 1.3 + clock * .9), sin(p.y * 2.4 - p.x * .8 + clock * .7)); }`;
const place = "varying vec3 at; void main() { vec4 p = modelMatrix * vec4(position, 1.); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }";

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "바닷물에 손 씻기", reduced, onLeave, audio, pitch: .98, fov: 24 });
  const { scene } = stage, look = LOOK4.wash, sea = paint.okinawa;
  if (stage.closed) return { close() {} };
  scene.background = colour(look.jade);
  stage.light(sea.sky, sea.bounce, sea.sun, [-4, 7, 3]);
  const clock = { value: 0 }, pond = newPond(), n = pond.n, texels = new Uint16Array(n * n * 4), half = T.DataUtils.toHalfFloat;
  const map = new T.DataTexture(texels, n, n, T.RGBAFormat, T.HalfFloatType), sheet = { value: map };
  map.magFilter = map.minFilter = T.LinearFilter;
  const hands = [{ value: new T.Vector4() }, { value: new T.Vector4() }];
  function upload() {
    const { h } = pond;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x, k = i * 4;
      texels[k] = half(h[i]);
      texels[k + 1] = half((h[i + 1] - h[i - 1]) * .5);
      texels[k + 2] = half((h[i + n] - h[i - n]) * .5);
      texels[k + 3] = half(h[i - 1] + h[i + 1] + h[i - n] + h[i + n] - 4 * h[i]);
    }
    map.needsUpdate = true;
  }

  // ---- The sand under the water: ripples, the sun's net, the shade of the two hands ----
  const net = `
  float caught(vec2 q) {
    float t = clock * .4 + 20.; vec2 p = q - 250., i = p; float c = 1.;
    for (int k = 0; k < 4; k++) { float s = t * (1. - 3.5 / float(k + 1)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + s) / .005), p.y / (cos(i.y + s) / .005))); }
    c = 1.17 - pow(c / 4., 1.4);
    return smoothstep(.12, .85, pow(abs(c), 8.)); }`;
  const floor = new T.Mesh(new T.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { sheet, clock, one: hands[0], two: hands[1] }, vertexShader: place,
    fragmentShader: `${reads} uniform vec4 one, two; ${net}
      // A soft long shade under a hand: from its fingers (xy) toward the wrist (zw).
      float under(vec4 h, vec2 p) { vec2 a = h.xy, b = h.zw, d = b - a; float k = clamp(dot(p - a, d) / max(dot(d, d), .001), 0., 1.); return 1. - smoothstep(.12, .62, length(p - a - d * k)); }
      void main() {
        vec4 s = sheetAt(at.xz); vec2 bend = s.yz * 1.5 + swell(at.xz) * .5, p = at.xz + bend;
        float ripple = .5 + .5 * sin(p.y * 7.2 + 1.1 * sin(p.x * 1.15) + .5 * sin(p.x * 3.1 + p.y));
        vec3 c = mix(${glsl(look.sand)}, ${glsl(look.sandLow)}, .45 * ripple);
        float away = smoothstep(1.5, 7., length(at.xz - vec2(0., .2)));
        c *= mix(${glsl(look.jade)}, ${glsl(look.deep)}, .16 + .84 * away) * 1.1;
        float shade = max(under(one, p), under(two, p));
        c = mix(c, c * ${glsl(look.shade)} * 1.12, .62 * shade);
        float gather = clamp(-s.w * 5.5, -.5, 1.);
        float light = caught(p * 1.55 + bend * 2.2) * (1. - .75 * shade);
        c += (${glsl(look.net)} - c) * clamp(light * .62 + max(gather, 0.) * .55, 0., .85);
        c *= 1. + min(gather, 0.) * .32;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  floor.position.y = -DEEP;
  scene.add(floor);

  // ---- What lies on it, near the edges of the picture ----
  const about = pieces();
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + .3 * seed(i), r = 2.5 + 1.1 * seed(i * 2.3); stone(about, Math.cos(a) * r * 1.02, -DEEP + .05, Math.sin(a) * r * 1.05 - .2, .2 + .34 * seed(i * 3.1), sea.stones, i, .62); }
  for (const [x, z, r, k, turn] of [[-1.42, -1.62, .15, 0, .7], [1.36, -1.72, .15, 2, 2.2], [1.6, .1, .1, 1, 0], [-1.66, .35, .13, 2, -.6], [.35, -2.25, .1, 0, 2.6], [-.75, -2.5, .12, 1, 0]]) shellBit(about, put(x, -DEEP + .02, z, 0, turn, 0), r, k);
  const lying = about.mesh({ side: T.DoubleSide });
  // Under the water everything takes a little of its colour and of the net of light.
  const wet = (material, more = "") => {
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, { sheet, clock });
      s.vertexShader = `uniform sampler2D sheet; varying vec3 at;\n${s.vertexShader.replace("#include <project_vertex>", `vec4 here = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        here = instanceMatrix * here;
        #endif
        here = modelMatrix * here;
        float below = smoothstep(.0, -.35, here.y); vec4 s4 = texture2D(sheet, clamp(here.xz / ${POND.side.toFixed(2)} + .5, .002, .998));
        here.xz -= s4.yz * .5 * below; at = here.xyz;
        vec4 mvPosition = viewMatrix * here; gl_Position = projectionMatrix * mvPosition;`)}`;
      s.fragmentShader = `${reads}\n${net}\n${s.fragmentShader.replace("#include <opaque_fragment>", `float below = smoothstep(.02, -.3, at.y);
        outgoingLight = mix(outgoingLight, ${glsl(look.jade)} * (.55 + .5 * outgoingLight), below * .24);
        outgoingLight += (${glsl(look.net)} - outgoingLight) * below * .34 * caught(at.xz * 1.55 + sheetAt(at.xz).yz * 3.);${more}
        #include <opaque_fragment>`)}`;
    };
    return material;
  };
  wet(lying.material);
  scene.add(lying);

  // ---- The hands ----
  const arms = [1, -1].map(side => {
    const node = new T.Group(), roll = new T.Group(), mesh = new T.Mesh(handShape(side), wet(new T.MeshLambertMaterial({ vertexColors: true })));
    roll.add(mesh);
    node.add(roll);
    mesh.frustumCulled = false;
    scene.add(node);
    return { side, node, roll, x: side < 0 ? 1 : -1, y: .9, z: 2.2, turn: 0, rolled: 0 };
  });
  // Grains of sand that stick to them, each until its own moment.
  const GRAINS = 34, grains = Array.from({ length: GRAINS }, (_, i) => {
    const on = i % 2, z = -.95 + 1.35 * seed(i * 3.7), wide = z < -.2 ? .3 : .19, x = (seed(i * 5.9) - .5) * 2 * wide, up = (on ? 1 : -1) * (seed(i * 2.9) > .16 ? 1 : -1);
    return { on, at: new T.Vector3(x, up * (.2 * Math.sqrt(Math.max(.2, 1 - (x / (wide * 1.35)) ** 2))), z), size: .026 + .022 * seed(i * 7.7), when: .1 + .8 * seed(i * 11.3), off: false };
  });
  const speck = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), wet(new T.MeshLambertMaterial({ color: look.grain })), GRAINS), dummy = new T.Object3D(), spot = new T.Vector3();
  speck.frustumCulled = false;
  scene.add(speck);

  // ---- The face of the water: clear, with the light on its slopes ----
  const face = new T.Mesh(new T.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { sheet, clock }, transparent: true, depthWrite: false, vertexShader: place,
    fragmentShader: `${reads} void main() {
        vec4 s = sheetAt(at.xz); vec2 g = s.yz + swell(at.xz) * .22;
        float lit = dot(g, normalize(vec2(.62, .78)));
        float bright = smoothstep(.028, .15, lit), dark = smoothstep(.03, .2, -lit);
        // Long pale streaks where the sky lies on the swell.
        float streak = smoothstep(.962, .995, sin(at.x * .9 + at.z * 2.3 + 1.6 * sin(at.x * .55 + clock * .22) + clock * .3)) * smoothstep(1.3, 3., length(at.xz)) * .35;
        vec3 c = mix(${glsl(look.deep)}, ${glsl(look.ring)}, clamp(bright + streak, 0., 1.));
        gl_FragColor = vec4(c, clamp(.1 + bright * .74 + streak + dark * .22, 0., .9));
        #include <colorspace_fragment>
      }` }));
  face.renderOrder = 4;
  scene.add(face);
  const puff = bits(scene, look.sand, 46, .05, new T.IcosahedronGeometry(1, 0)), drops = bits(scene, look.ring, 50, .035, new T.IcosahedronGeometry(1, 0)), sparks = bits(scene, paint.foam, 26, .034);
  drops.mesh.renderOrder = sparks.mesh.renderOrder = 6;

  // ---- The work ----
  const wash = newWash(), pair = { x: 0, z: .1, vx: 0, vz: 0 }, goal = { x: 0, z: .1 };
  let step = "dip", age = 0, rub = 0, pace = 0, wayX = 1, wayZ = 0, held = false, sent = false, ringed = 0, puffed = 0, heard = 0, lift = 0, fallen = 0;
  const onWater = hand => stage.onto(hand.x, hand.y, "y", 0), px = (x, y, z) => stage.project(x, y, z);
  const shares = (x, z) => [x / POND.side + .5, z / POND.side + .5];
  const press = (x, z, much, reach) => touchPond(pond, ...shares(x, z), much, reach);
  function aimAt(hand) {
    const p = onWater(hand);
    if (p) { goal.x = clamp(p.x, -.95, .95); goal.z = clamp(p.z, -1.25, 1.05); }
  }
  function dip() {
    step = "wash";
    age = 0;
    press(pair.x - .3, pair.z, .9, .07);
    press(pair.x + .3, pair.z, .9, .07);
    stage.audio.noise(.34, .16, 1300);
    stage.audio.tone(300, 520, .2, .07);
    for (const side of [-1, 1]) drops.throw({ x: pair.x + side * .3, y: .03, z: pair.z, floor: -.04 }, { n: 9, out: .9, up: 1.5, fall: 5, life: .7, spread: .25 });
  }
  const game = {
    take(hand) {
      if (step === "done") { if (age > 1) age = Math.max(age, 9); return; }
      held = true;
      aimAt(hand);
      if (step === "dip") dip();
    },
    move(hand, dx, dy) {
      if (!held) return;
      aimAt(hand);
      const far = Math.hypot(dx, dy), k = Math.min(1, far / 30);
      // Which way the hand rubs, kept as one line whichever way along it the finger goes.
      const sign = dx * wayX + dy * wayZ < 0 ? -1 : 1;
      wayX = mix(wayX, dx / far * sign, k * .5);
      wayZ = mix(wayZ, dy / far * sign, k * .5);
      const long = Math.hypot(wayX, wayZ) || 1;
      wayX /= long;
      wayZ /= long;
    },
    drop() { held = false; },
    frame(dt, time) {
      const { hand } = stage;
      clock.value = time;
      age += dt;
      if (step === "dip" && hand.taps) dip();
      if (step === "wash") {
        const before = wash.way, over = washStep(wash, hand.moved, hand.taps, dt), went = wash.way - before;
        rub += went * 1.15;
        pace = mix(pace, went / Math.max(dt, .004), toward(9, dt));
        if (hand.taps) press(pair.x, pair.z, .5, .06);
        ringed += went;
        puffed += went;
        heard += went;
        if (ringed > .9) { ringed %= .9; const s = Math.sin(rub * 1.7) > 0 ? 1 : -1; press(pair.x + s * .34, pair.z + .1 * s, .2 + .02 * Math.min(8, pace), .034); }
        if (heard > 3.1) { heard %= 3.1; stage.audio.noise(.17, .055, 900 + 500 * seed(Math.floor(wash.way))); if (Math.random() < .4) stage.audio.tone(420 + 260 * Math.random(), 760, .07, .03); }
        if (puffed > 4.6) { puffed %= 4.6; puff.throw({ x: pair.x + (Math.random() - .5) * .9, y: -DEEP + .04, z: pair.z - .1 + (Math.random() - .5) * .6, floor: -DEEP }, { n: 3, out: .34, up: .42, fall: .5, life: 1.3, spread: .2, scale: .8 }); }
        if (over) {
          step = "done";
          age = 0;
          held = false;
          stage.hint(null);
          stage.say(words.done, true);
          stage.cue("free", .7);
          press(pair.x - .35, pair.z, .8, .06);
          press(pair.x + .35, pair.z, .8, .06);
        }
      } else if (step === "done") {
        // Drops run off the hands, each with its own small ring.
        fallen -= dt;
        if (fallen < 0 && age > .25 && age < 2) {
          fallen = .11;
          const a = arms[Math.floor(Math.random() * 2)], x = a.x + (Math.random() - .5) * .5, z = a.z - .5 + (Math.random() - .5) * .8;
          drops.throw({ x, y: .34, z, floor: 0 }, { n: 1, out: .05, up: .05, fall: 6, life: .6, spread: .02 });
          press(x, z, .34, .02);
          if (Math.random() < .5) stage.audio.tone(700 + 500 * Math.random(), 1100, .06, .025);
        }
        if (!sent && age > 2.5) { sent = true; onDone?.({ washed: true }); }
      }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      const quick = toward(10, dt);
      if (!held && step === "wash") { goal.x = mix(goal.x, 0, toward(.8, dt)); goal.z = mix(goal.z, .1, toward(.8, dt)); }
      const lastX = pair.x, lastZ = pair.z;
      pair.x = mix(pair.x, step === "done" ? 0 : goal.x * .72, quick);
      pair.z = mix(pair.z, step === "done" ? .2 : goal.z * .72 + .06, quick);
      const fast = Math.hypot(pair.x - lastX, pair.z - lastZ) / Math.max(dt, .004);
      // Where the arms go through the water's face it is pushed along.
      if (step === "wash" && fast > .25) press(pair.x + .42, pair.z + .62, Math.min(.09, fast * .03), .022), press(pair.x - .42, pair.z + .62, Math.min(.09, fast * .03), .022);
      lift = mix(lift, step === "dip" ? 1 : step === "done" ? smooth(age / .7) * 1.12 : 0, toward(step === "wash" ? 9 : 5, dt));
      const calm = reduced ? 0 : 1, swing = Math.sin(rub) * .2;
      for (const a of arms) {
        const s = a.side, apart = step === "wash" ? .13 : step === "dip" ? .66 : .13 + .5 * smooth(age / .7);
        // The left hand lies below with its palm up, the right one over it; they slide on each other along the way of the finger.
        const x = pair.x - s * apart - s * swing * wayX, z = pair.z - s * swing * wayZ + (s > 0 ? .06 : -.04), y = (s > 0 ? -.36 : -.17) + lift * (s > 0 ? .74 : .55) + (step === "dip" ? .04 * calm * Math.sin(time * 1.8 + s) : 0);
        const k = toward(step === "wash" ? 16 : 8, dt);
        a.x = mix(a.x, x, k);
        a.y = mix(a.y, y, k);
        a.z = mix(a.z, z, k);
        a.turn = mix(a.turn, -s * (step === "wash" ? .56 : step === "dip" ? .2 : .1) + .06 * calm * swing, toward(8, dt));
        a.rolled = mix(a.rolled, s > 0 ? (step === "dip" ? 0 : Math.PI) : step === "done" ? smooth((age - .25) / .6) * Math.PI : 0, toward(8, dt));
        a.node.position.set(a.x, a.y, a.z);
        // The arms come down to the water from the foot of the screen.
        a.node.rotation.set(-.2 - .1 * lift, a.turn, 0, "YXZ");
        a.roll.rotation.z = s * a.rolled;
        a.node.updateMatrixWorld(true);
        const tips = spot.set(0, 0, -.95).applyMatrix4(a.roll.matrixWorld), u = hands[s > 0 ? 0 : 1].value;
        u.x = tips.x + .2;
        u.y = tips.z + .16;
        spot.set(0, 0, .75).applyMatrix4(a.roll.matrixWorld);
        u.z = spot.x + .2;
        u.w = spot.z + .16;
      }
      let count = 0;
      for (const g of grains) {
        if (g.off) continue;
        spot.copy(g.at).applyMatrix4(arms[g.on].roll.matrixWorld);
        if (wash.share > g.when) { g.off = true; puff.throw({ x: spot.x, y: spot.y, z: spot.z, floor: -DEEP }, { n: 2, out: .3, up: .12, fall: .7, life: 1.1, spread: .03, scale: .55 }); continue; }
        dummy.position.copy(spot);
        dummy.rotation.set(g.when * 9, g.size * 90, 0);
        dummy.scale.setScalar(g.size);
        dummy.updateMatrix();
        speck.setMatrixAt(count++, dummy.matrix);
      }
      speck.count = count;
      speck.instanceMatrix.needsUpdate = true;
      if (step === "done" && age > .7 && !game.shone) { game.shone = true; for (const a of arms) sparks.throw({ x: a.x, y: a.y + .3, z: a.z - .4 }, { n: 9, out: .5, up: .55, fall: .5, life: 1.1, spread: .4 }); stage.audio.tone(660, 990, .3, .06, .02); }
      pondStep(pond, dt);
      upload();
      puff.step(dt);
      drops.step(dt);
      sparks.step(dt);
    },
  };
  stage.onSize = (width, height) => width >= height ? stage.look(0, 0, .3, 6.6, 2.85, true) : stage.look(0, 0, MIDDLE, 3.5, 4.4, true);
  stage.play(game);
  stage.say(words.wash);
  if (!again) stage.hint(() => px(-.55, 0, .1), () => px(.55, 0, -.1));
  return { close: stage.close, stage, get state() {
    const at = px(pair.x, 0, pair.z);
    return { step, age, held, share: wash.share, moving: step === "done", at, to: { x: at.x + 90, y: at.y }, wide: 70, tall: 46, need: WASH.need };
  } };
}
