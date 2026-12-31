// The water of the trench: its colour by depth, the light from above, the flakes that sink like snow, small lights far
// off, the blue answer of the sea, and the lights the animals make. Each is one draw.
import { T, LOOK, shared, uniforms, head, raw, glslRaw } from "./mariana-look.mjs?v=kid73";

// The line of the waves: low, slow and even.
export const wave = "(.075 * sin(here().x * 1.05 + time * .8) + .045 * sin(here().x * 2.6 - time * 1.15))";
const seed = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const between = (list, metres, i, into) => {
  const at = Math.max(1, list.findIndex(row => row[0] >= metres)), [a, b] = list.at(-1)[0] <= metres ? [list.at(-1), list.at(-1)] : [list[at - 1], list[at]];
  const k = a === b ? 0 : (metres - a[0]) / (b[0] - a[0]);
  return raw(a[i], into).lerp(raw(b[i], spare), Math.max(0, Math.min(1, k)));
};
const spare = new T.Vector3();
// A round spot.
const dot = `
    float r = length(gl_PointCoord - .5) * 2.;
    if (r > 1.) discard;`;
export const lightAt = (metres, into) => between(LOOK.light, metres, 1, into);

const flat = (scene, material, order) => {
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  return mesh;
};
function points(scene, count, attributes, material, order) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3));
  for (const [name, [size, fill]] of Object.entries(attributes)) {
    const data = new Float32Array(count * size);
    for (let i = 0; i < count; i++) data.set([].concat(fill(i)), i * size);
    g.setAttribute(name, new T.BufferAttribute(data, size));
  }
  const cloud = new T.Points(g, material);
  cloud.frustumCulled = false;
  cloud.renderOrder = order;
  scene.add(cloud);
  return cloud;
}

const FLAKES = 190, SNOW = 170; // those that are always there, and those that come with the snow

export function createWater(scene, { reduced = false } = {}) {
  const day = { value: 1 }, pixel = { value: 50 }, answer = { value: new T.Vector4(0, 0, 99, 0) };
  // `sea`: how high its face is. `night`: 0 day, 1 stars. `stream`: how far the flakes have drifted. `stir`: a tail has beaten here (x, y, age, strength).
  const sea = { value: 0 }, night = { value: 0 }, stream = { value: 0 }, stir = { value: new T.Vector4(0, 0, 99, 0) };
  // How far the flakes have fallen by themselves, and together with the submersible; how much they are snow; which way they run.
  const fall = { value: new T.Vector2() }, snow = { value: 0 }, run = { value: 0 };
  // Behind everything: the water itself, and the sun's rays near the top.
  flat(scene, new T.ShaderMaterial({
    uniforms: uniforms({ day, sea, night }), depthTest: false, depthWrite: false,
    vertexShader: "void main() { gl_Position = vec4(position.xy, .999, 1.); }",
    fragmentShader: `${head}
      uniform float day, sea, night;
      float some(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float stars(vec2 at, float cell, float big) {
        vec2 g = at / cell, c = floor(g), f = fract(g) - .5;
        float h = some(c), wide = big * (.5 + h);
        float r = length(f - (vec2(some(c + 7.3), some(c + 13.1)) - .5) * .7) * cell;
        return step(.45, h) * (smoothstep(wide, wide * .35, r) + .28 * exp(-r * r / (wide * wide * 5.))) * (.72 + .28 * sin(time * (.5 + h) + h * 60.));
      }
      void main() {
        vec2 at = here();
        vec3 w = waterAt(at);
        vec2 q = gl_FragCoord.xy / size;
        // Broad slanting shafts, and a pool of light at the top.
        float slant = at.x * .125 + (1. - q.y) * .36 + .012 * sin(time * .24 + q.y * 2.);
        float ripple = .5 + .5 * sin(19. * slant + .3 * sin(49. * slant));
        float shaft = smoothstep(.53, .91, ripple) * .05 + .065 * pow(ripple, 4.) + .036 * smoothstep(.51, .88, sin(67. * slant + .31 * time));
        w += shaft * (.35 + .65 * q.y) * pow(q.y, 1.65) * 1.25 * day;
        // The face of the sea and the sky over it, while they are in the picture.
        float over = at.y - sea - ${wave};
        if (over > -4.) {
          w = mix(w, mix(${glslRaw(LOOK.ray)}, ${glslRaw(LOOK.sky.nightLow)}, night), .62 * exp(min(0., over) * 1.5));
          vec3 day_ = mix(${glslRaw(LOOK.sky.low)}, ${glslRaw(LOOK.sky.top)}, smoothstep(0., 8.5, over));
          vec3 dark_ = mix(${glslRaw(LOOK.sky.nightLow)}, ${glslRaw(LOOK.sky.nightTop)}, smoothstep(-.3, 6.5, over));
          dark_ += ${glslRaw(LOOK.sky.star)} * min(1., stars(at, .62, .030) + stars(at + 31.7, 1.7, .062)) * smoothstep(.3, 2.2, over);
          float line = smoothstep(-.5 / size.y * half_.y * 4., .5 / size.y * half_.y * 4., over);
          w = mix(w, mix(day_, dark_, night), line);
        }
        // Two shades side by side never make a step.
        w += (fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) * .009;
        gl_FragColor = vec4(w, 1.);
      }`,
  }), -20);

  // Flakes. They stand in the water and go round with the picture, so that a few are always in it.
  // `snow`: from 4,000 to 6,000 metres they are many, large and bright, and fall like snow; `more`: those that are only there then.
  // `run`: -1..1, on the slope they go one way, each with a tail behind it, and so the way is read.
  points(scene, FLAKES + SNOW, { kind: [4, i => [seed(i), seed(i + 400), seed(i + 900), seed(i + 1300)]], more: [1, i => +(i >= FLAKES)] }, new T.ShaderMaterial({
    uniforms: uniforms({ pixel, sea, stream, stir, fall, snow, run }), transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 kind; attribute float more;
      uniform float time, pixel, sea, stream, snow, run;
      uniform vec2 cam, half_, fall;
      uniform vec4 stir;
      varying float vDeep, vSoft;
      void main() {
        float deep = kind.z * 6. - 7.5; // all of them behind the submersible: none falls inside the ball
        vec2 room = half_ * (1. + max(0., -deep) * .05) + 1.;
        vec2 p = vec2(kind.x * 2. * room.x + .22 * sin(time * .3 + kind.w * 40.) + stream * (.8 + .4 * kind.w), kind.y * 2. * room.y - fall.x * (.07 + .07 * kind.w) - fall.y) - cam;
        p = mod(p + room, 2. * room) - room + cam;
        // Water that a tail has pushed carries the flakes along, and they come to rest.
        vec2 off = p - stir.xy;
        float push = stir.w * exp(-dot(off, off) * .32) * (1. - exp(-stir.z * 2.2)) * (1. - smoothstep(2.5, 6., stir.z));
        p += vec2(push * 1.25, push * .5 * sin(kind.w * 30.));
        vDeep = p.y < sea - .2 && more * (1. - snow) < .98 ? kind.z : -9.;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, deep, 1.);
        vSoft = more * step(.74, kind.x); // a few near ones, large and soft: by them it is snow and not a sky of stars
        gl_PointSize = pixel * (.028 + .05 * kind.w * kind.w) * (.6 + .7 * kind.z) * mix(mix(1., 1.8, snow), mix(1.7, 4.4, vSoft) * snow, more) * (1. + 3.2 * abs(run));
      }`,
    fragmentShader: `${head}
      uniform float snow, run;
      varying float vDeep, vSoft;
      void main() {${dot}
        if (vDeep < -1.) discard;
        float light = lampAt(here()), go = abs(run);
        // While they run: a small head in front and a tail that thins out behind it.
        vec2 q = (gl_PointCoord * 2. - 1.) * vec2(run < 0. ? -1. : 1., 1.);
        float tail = (1. - smoothstep(.10, .26, abs(q.y))) * smoothstep(-1., .7, q.x) * (1. - smoothstep(.72, .98, q.x));
        float body = mix((1. - smoothstep(mix(.45, .15, snow), 1., r)) * (1. - .42 * vSoft), tail, smoothstep(.15, .5, go));
        vec3 c = mix(${glslRaw(LOOK.snow)}, ${glslRaw(LOOK.snowLit)}, max(light, .5 * snow));
        gl_FragColor = vec4(c, body * mix(mix(mix(.17, .40, go), .48, snow) + .22 * vDeep, .8, light));
      }`,
  }), 6);

  // Small lights far off: somebody is there. They go out while the lamp is on, as every light does.
  const far = LOOK.far.map(hex => raw(hex));
  const dusk = { value: 0 };
  points(scene, 46, { kind: [4, i => [seed(i + 71), seed(i + 171), seed(i + 271), seed(i + 371)]], tint: [3, i => far[i % far.length].toArray()] }, new T.ShaderMaterial({
    uniforms: uniforms({ pixel, dusk }), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 kind; attribute vec3 tint;
      uniform float time, pixel, glow, dusk;
      uniform vec2 cam, half_;
      varying vec4 vTint;
      void main() {
        vec2 room = half_ * 1.5 + 1.;
        vec2 p = vec2(kind.x, kind.y) * 2. * room - cam * .55;
        p = mod(p + room, 2. * room) - room + cam;
        float slow = pow(.5 + .5 * sin(time * (.35 + .4 * kind.z) + kind.w * 40.), 4.);
        vTint = vec4(tint, slow * glow * dusk * .5);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, -7., 1.);
        gl_PointSize = pixel * (.10 + .10 * kind.w);
      }`,
    fragmentShader: `varying vec4 vTint;
      void main() {${dot}
        gl_FragColor = vec4(vTint.rgb, exp(-r * r * 4.) * vTint.a);
      }`,
  }), -10);

  // The sea's answer: many small blue lights wake round the submersible, the near ones first, and go out one by one.
  points(scene, 300, { kind: [4, i => [seed(i + 7), seed(i + 107), seed(i + 207), seed(i + 307)]] }, new T.ShaderMaterial({
    uniforms: uniforms({ pixel, answer }), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 kind;
      uniform float time, pixel, glow;
      uniform vec4 answer;
      uniform vec2 half_;
      varying float vShine;
      void main() {
        float turn = kind.x * 6.2832;
        vec2 q = vec2(cos(turn), sin(turn)) * (sqrt(kind.y) * (half_ * 1.15 - 1.) + 1.2), p = answer.xy + q;
        float far = length(q);
        float age = answer.z - far * ${reduced ? ".02" : ".11"} - kind.z * .7;
        float shine = smoothstep(0., .5, age) * exp(-max(0., age - .5) * (.75 + .5 * kind.w));
        shine *= .72 + .28 * sin(age * 5. + kind.w * 30.);
        vShine = step(kind.w * .92, .12 + answer.w) * shine * mix(.55, 1., answer.w) * glow;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, kind.z * 6. - 5., 1.);
        gl_PointSize = pixel * (.20 + .26 * kind.w * kind.w);
      }`,
    fragmentShader: `varying float vShine;
      void main() {
        // A small star with four corners in a breath of light.
        vec2 d = abs(gl_PointCoord - .5) * 2.;
        float star = smoothstep(1., .62, (d.x + d.y) * 1.55), halo = pow(max(0., 1. - length(d)), 2.);
        gl_FragColor = vec4(mix(${glslRaw(LOOK.answer)}, vec3(1.), .35 * smoothstep(.5, .1, d.x + d.y)), (star + halo * .5) * vShine);
      }`,
  }), 7);

  // Air that leaves the submersible while it is let down; none in the deep.
  const from = { value: new T.Vector3() };
  const air = points(scene, 26, { kind: [4, i => [seed(i + 17), seed(i + 117), seed(i + 217), seed(i + 317)]] }, new T.ShaderMaterial({
    uniforms: uniforms({ pixel, from }), transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 kind;
      uniform float time, pixel;
      uniform vec3 from;
      varying float vFade;
      void main() {
        float age = fract(kind.y + time * (.10 + .07 * kind.z));
        vec2 p = from.xy + vec2((kind.x - .5) * 2.6 * (1. + age) + .16 * sin(time * 2.1 + kind.w * 40.), -.6 + age * 7.5);
        vFade = smoothstep(0., .08, age) * (1. - smoothstep(.55, 1., age)) * from.z;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, -1.6 - kind.z, 1.);
        gl_PointSize = pixel * (.07 + .15 * kind.w * kind.w) * (.7 + .5 * age);
      }`,
    fragmentShader: `varying float vFade;
      void main() {${dot}
        float spot = 1. - smoothstep(.12, .24, length(gl_PointCoord - vec2(.34, .32)));
        gl_FragColor = vec4(vec3(1.), (.16 + .5 * smoothstep(.6, .92, r) + .6 * spot) * vFade * .8);
      }`,
  }), 1);

  // The water before him while he floats: half of the submersible is under it.
  const front = flat(scene, new T.ShaderMaterial({
    uniforms: uniforms({ sea, night }), depthTest: false, depthWrite: false, transparent: true,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `${head}
      uniform float sea, night;
      void main() {
        float under = sea - .16 - here().y + .06 * sin(here().x * 1.4 - time * .9 + 1.) + .04 * sin(here().x * 3.1 + time * 1.2);
        if (under < 0.) discard;
        vec3 lip = mix(${glslRaw(LOOK.ray)}, ${glslRaw(LOOK.sky.nightLow)} * 1.25, night);
        float edge = 1. - smoothstep(.0, .10, under);
        gl_FragColor = vec4(mix(waterTop, lip, edge * .8), max(.55 * exp(-under * .85), edge * .75));
      }`,
  }), 9);

  const lights = createLights(scene, pixel), above = new T.Vector3();
  return {
    lights, pixel, stir: stir.value,
    /**
     * The flakes: `by`: units the current carries them to the right in this step, `way`: -1..1, how strongly they show which way that is.
     * `white`: 0..1, how much they are snow. `sink`: how far the submersible has sunk: snow falls past it all the same.
     */
    flakes(dt, { by = 0, way = 0, white = 0, sink = 0 }) {
      stream.value += by;
      run.value += (way - run.value) * (1 - Math.exp(-2.2 * dt));
      snow.value += Math.max(-dt / 1.6, Math.min(dt / 2.4, white - snow.value));
      fall.value.x += dt * (1 + 3.6 * snow.value);
      fall.value.y += sink * snow.value;
    },
    // `metres`: how deep. `sea`: the height of its face. `night`: 0..1. `far`: how many lights there are far off. `asked`: how long ago the sea was asked, and how strongly it answers.
    set({ metres, sea: face, night: dark, from: place, far, asked }) {
      from.value.set(place.x, place.y, Math.max(0, 1 - metres / 260) * Math.min(1, Math.max(0, (face - place.y) / 2)));
      air.visible = from.value.z > 0;
      between(LOOK.water, metres, 1, shared.waterTop.value);
      between(LOOK.water, metres, 2, shared.waterLow.value);
      const top = dark * Math.max(0, 1 - metres / 1000);
      shared.waterTop.value.lerp(raw(LOOK.sky.water[0], above), top);
      shared.waterLow.value.lerp(raw(LOOK.sky.water[1], above), top);
      day.value = Math.max(0, 1 - metres / 170) ** 1.4 * (1 - dark);
      sea.value = face;
      night.value = dark;
      front.visible = face > shared.cam.value.y - shared.half.value.y - .5 && face < shared.cam.value.y + shared.half.value.y + 1 && place.y > face - 3.4;
      dusk.value = far;
      if (asked) answer.value.set(asked.x, -asked.d, asked.age, asked.share);
      else answer.value.z = 99;
    },
  };
}

// The lights the animals make, all of them in one draw. A light has a white heart and a soft round glow of its colour.
const MANY = 260;
function createLights(scene, pixel) {
  const place = new Float32Array(MANY * 3), tint = new Float32Array(MANY * 4), wide = new Float32Array(MANY * 2);
  const g = new T.BufferGeometry(), dynamic = (data, size) => new T.BufferAttribute(data, size).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position", dynamic(place, 3));
  g.setAttribute("tint", dynamic(tint, 4));
  g.setAttribute("wide", dynamic(wide, 2));
  const cloud = new T.Points(g, new T.ShaderMaterial({
    uniforms: uniforms({ pixel }), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 tint; attribute vec2 wide;
      uniform float pixel, glow;
      varying vec4 vTint; varying float vHeart;
      void main() {
        vTint = vec4(tint.rgb, tint.a * glow);
        vHeart = wide.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        gl_PointSize = tint.a * glow < .004 ? 0. : pixel * wide.x;
      }`,
    fragmentShader: `varying vec4 vTint; varying float vHeart;
      void main() {${dot}
        float heart = 1. - smoothstep(vHeart * .55, vHeart, r), halo = pow(1. - r, 2.4);
        gl_FragColor = vec4(mix(vTint.rgb, vec3(1.), heart * .78), min(1., halo * .62 + heart) * vTint.a);
      }`,
  }));
  cloud.frustumCulled = false;
  cloud.renderOrder = 8;
  scene.add(cloud);
  let count = 0;
  return {
    cloud,
    begin() { count = 0; },
    // `wide`: the glow's width in units. `heart`: the share of it that is the white middle.
    add(x, y, z, colour, strength, size, heart = .3) {
      if (count >= MANY || strength <= .004) return;
      place.set([x, y, z], count * 3);
      tint.set([colour.x, colour.y, colour.z, strength], count * 4);
      wide.set([size, heart], count * 2);
      count++;
    },
    end() {
      g.setDrawRange(0, count);
      for (const key of ["position", "tint", "wide"]) g.attributes[key].needsUpdate = true;
    },
  };
}
