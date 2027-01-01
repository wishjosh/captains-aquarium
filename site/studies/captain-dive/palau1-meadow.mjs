// Two scales of the same shallow sea. The close view uses the actual
// contours queried by the hand. The wide one follows the cropped strip.
import { T } from "./yaeyama-hands-stage.mjs?v=kid74";
import { paint, glsl } from "./palette.mjs?v=kid74";
import { pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid74";
import { clamp, mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid74";
import { stones, roots, end, channel, channelEdge, breaks } from "./palau1-grass-rules.mjs?v=kid74";

const day = paint.okinawa, dawn = paint.okinawaMorning, blue = paint.okinawaNight;
const colour = hex => new T.Color(hex);
const deep = (x, z) => smooth((-z - end + .95 + .35 * Math.sin(1.8 * x)) / 4.25);

// A tuft of curved ribbons, in a fan. Where the dugong has grazed only stubble is left: short, upright, of the same green as the rest,
// each stem cut off flat with a pale end. Both shapes are instanced, in strips along the path.
function tuft(cut, beat) {
  const vertices = [], colors = [], faces = [];
  const flat = colour(paint.weed[1]).lerp(colour(day.foam), .3);
  for (let i = 0; i < (cut ? 7 : 5); i++) {
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a);
    if (cut) {
      stub(i, c * .085 * Math.sqrt(i), s * .085 * Math.sqrt(i));
      continue;
    }
    const h = .42 + .32 * seed(i);
    const base = colour(paint.far.grass[i % 3]).multiplyScalar(.47);
    const top = colour(paint.tank.kelp[i % 5]).lerp(colour(paint.weed[1]), .23);
    const n = vertices.length / 3;
    for (let j = 0; j <= 3; j++) {
      const t = j / 3, span = [ .044, .067, .056, .014 ][j];
      const lean = .054 + h * (.21 * t + .46 * t * t), shade = base.clone().lerp(top, t);
      for (const side of [-1, 1]) {
        vertices.push(c * lean - side * span * s + .12 * t * h, h * t * (1 - .32 * t * t), s * lean + side * span * c);
        colors.push(shade.r, shade.g, shade.b);
      }
      const k = n + j * 2;
      if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  // One blade of the stubble, a flat ribbon with its cut end up.
  function stub(i, x, z) {
    const high = .15 + .08 * seed(i + 3), turn = .5 * (seed(i * 3.3) - .5), low = colour(paint.far.grass[1]).multiplyScalar(.8), up = colour(paint.weed[0]).lerp(flat, .25);
    const c = Math.cos(turn), s = Math.sin(turn);
    const corner = (k, y, tint) => {
      const u = [-1, 1, 1, -1][k % 4] * .062, v = [-1, -1, 1, 1][k % 4] * .026;
      vertices.push(x + u * c - v * s, y, z + u * s + v * c);
      colors.push(tint.r, tint.g, tint.b);
      return vertices.length / 3 - 1;
    };
    for (let k = 0; k < 4; k++) { const a = corner(k, 0, low), b = corner(k + 1, 0, low), d = corner(k + 1, high, up), e = corner(k, high, up); faces.push(a, d, b, a, e, d); }
    const lid = [0, 1, 2, 3].map(k => corner(k, high, flat));
    faces.push(lid[0], lid[2], lid[1], lid[0], lid[3], lid[2]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  m.onBeforeCompile = shader => {
    shader.uniforms.beat = beat;
    shader.vertexShader = "uniform float beat;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.x += position.y * position.y * (.42 + .36 * sin(beat * 1.5 + instanceMatrix[3].z * 1.43 + instanceMatrix[3].x));");
  };
  return [g, m];
}

// `moonlit`: the stones are darker than the sand and lie in a shade, so that a place of the morning is known again by them.
function meadow(scene, trail, beat, moonlit) {
  // Leave irregular channels of turquoise water around the meadow.
  function shoal(x, z) {
    const rim = trail ? Math.abs(x) - 4.6 : Math.hypot(x, z) - 3.55;
    return smooth(rim * .6) * smooth(.37 + .63 * Math.sin(.87 * x + .54 * z) + .52 * Math.cos(1.4 * z - .34 * x));
  }
  const edge = trail ? (x, z) => channelEdge(x, -z) : roots;
  const length = trail ? 72 : 32, mid = trail ? -17 : 0;
  const g = new T.PlaneGeometry(42, length, trail ? 106 : 154, length * (trail ? 3 : 4)).rotateX(-Math.PI / 2).translate(0, 0, mid);
  const points = g.attributes.position, colors = [];
  const sand = colour(day.wet), hollow = colour(paint.far.meadow[0]), root = colour(paint.tank.kelp[0]).multiplyScalar(.56);
  const aqua = colour(day.depths[3][1]), sea = colour(day.depths[6][1]);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i), d = edge(x, z), water = trail ? deep(x, z) : 0;
    const c = sand.clone().lerp(hollow, smooth((d + .56) * 1.6)).lerp(root, smooth((d + .05) * 1.75));
    c.lerp(aqua, shoal(x, z)).lerp(aqua, water).lerp(sea, water * water).multiplyScalar(.94 + seed(i) * .08 + .04 * Math.sin(8 * z + Math.cos(x * 2)));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const floor = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
  floor.name = "meadow-sand";
  scene.add(floor);

  const grass = tuft(false, beat), short = trail && tuft(true, beat);
  const gravel = pieces(), shell = paint.okinawaHands4.wash.shell;
  if (!trail) stones.forEach(([x, z, r], i) => {
    stone(gravel, x, .03, z, r * 1.87, moonlit ? [day.crestDark] : paint.okinawaHands4.dive.rock, i, .7);
    stone(gravel, x + r * .7, .02, z + r * .66, r * .78, moonlit ? [day.crestDark] : day.stones, i + 3);
    if (moonlit) shadow(scene, r * 1.5, r * 1.3, .5).position.set(x + r * .3, .02, z + r * .3);
  });
  const step = trail ? .45 : .395;
  let k = 0;
  for (let strip = trail ? -39 : -10; strip < (trail ? 13 : 10); strip += 5) {
    const blades = [], bites = [];
    for (let v = strip; v < strip + 5 - step * .45; v += step) {
      for (let u = -11; u < 11; u += step) {
        const i = ++k * 7, x = u + step * seed(i), z = v + step * seed(i + 1), d = edge(x, z);
        if (trail && deep(x, z) > .48 + seed(i) * .35) continue;
        const size = .7 + seed(i + 2) * .64;
        const thickness = .97 - .83 * shoal(x, z) - .22 * smooth((Math.abs(x) - 5) / 4);
        if (d > 0 && seed(i + 3) < thickness) {
          if (!trail && stones.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + .09)) continue;
          blades.push(put(x, 0, z, 0, seed(i + 4) * 2.2 - 1.1, 0, size).clone());
        } else if (d < -.11 && seed(i + 3) < .23) {
          const r = .024 + .04 * seed(i + 5);
          gravel.add(new T.OctahedronGeometry(r), seed(i + 6) > .6 ? shell[i % 3] : paint.tank.sandShade, put(x, 0, z, 0, i, 0, 1.6, .6, 1));
        } else if (trail && d > .55 && seed(i + 4) < .035) stone(gravel, x, 0, z, size, day.stones, i);
      }
    }
    // Little pairs of bitten ends along both edges. Through a break only
    // the next pair on the far side gives the way away.
    if (trail) for (let s = -strip; s > -strip - 5; s -= .52) {
      if (breaks(s) || s < 0 || s > end + 1.8) continue;
      for (const side of [-1, 1]) {
        const x = channel(s) + side * (.56 + .18 * seed(s));
        bites.push(put(x, .015, -s, 0, s, 0, 1.26).clone());
      }
    }
    for (const [matrices, model] of [[blades, grass], [bites, short]]) if (matrices.length) {
      const field = new T.InstancedMesh(...model, matrices.length);
      matrices.forEach((matrix, i) => field.setMatrixAt(i, matrix));
      scene.add(field);
    }
  }
  scene.add(gravel.mesh());
}

// One translucent water surface. Ripples move independently of the camera.
export function shallows(stage, { trail = false, night = false, lantern = false } = {}) {
  const { scene } = stage, beat = { value: 0 }, light = { value: 0 };
  meadow(scene, trail, beat, night && lantern);
  // On the land the boat's lamps and the moon are added to this. The hand view has only what is here: the moon keeps the sand, the grass
  // and the stones of the morning apart beyond the lamp, also by a window.
  const sky = new T.HemisphereLight(night ? blue.sand : dawn.sky, night ? blue.shade : day.bounce, night ? lantern ? 1.55 : .35 : 1.8);
  const sun = new T.DirectionalLight(dawn.sun, 1.65);
  sun.position.set(-5, 8, -4);
  // The landing already has a lantern. Only the hand view carries its own.
  const flame = night && lantern ? new T.PointLight(blue.lamp, 6.8, 2.65, 1.55) : null;
  scene.add(sky);
  if (!night) scene.add(sun);
  if (flame) {
    const moon = new T.DirectionalLight(blue.beam, .7);
    moon.position.set(-6, 5, -2);
    scene.add(moon);
  }
  if (flame) scene.add(flame);
  const sheet = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { beat, light },
    vertexShader: `varying vec2 at;
      void main(){ at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float beat, light; varying vec2 at;
      void main() {
        vec2 p = at * 2.6;
        float t = beat * .54;
        vec2 q = p + vec2(.63*sin(p.y+t), .74*sin(p.x*.91-t));
        float r = sin(q.x + .64*sin(q.y*.76+t)) + sin(q.y - t*.68 + .68*sin(q.x*.86));
        float gleam = pow(max(0., 1.-abs(r)*2.15), 3.);
        float pool = .5+.5*sin(p.y*.31 + sin(p.x*.67 + t));
        float fleck = smoothstep(.81, .98, sin(p.y*6.1 + sin(p.x*3.4 + t)*.4 + t*.94)*.53 + .47*sin(p.x*2.7 + p.y*1.9 - t));
        float path = exp(-abs(at.x + 1.75 + .17 * at.y + .28 * sin(p.y + t)) * .81);
        float glint = path * (.13 + .77*fleck);
        vec3 tint = mix(${glsl(dawn.water)},${glsl(day.sea)},light);
        tint = mix(tint, ${glsl(day.foam)}, gleam);
        gl_FragColor = vec4(mix(tint, ${glsl(paint.glow.core)}, glint), (.06 + .052 * pool + .17 * gleam + glint*.55) * ${night ? ".083" : "1."});
        #include <colorspace_fragment>
      }`,
  });
  const face = new T.Mesh(new T.PlaneGeometry(50, 82).rotateX(-Math.PI / 2), sheet);
  face.position.set(0, trail ? .54 : .59, trail ? -17 : 0);
  face.renderOrder = 3;
  scene.add(face);
  const pink = colour(paint.okinawaHands4.wash.shell[2]), warm = colour(day.sun);
  return (time, rise = 0, lamp) => {
    beat.value = stage.reduced ? 0 : time;
    if (night) {
      flame?.position.set(lamp.x, 1.04, lamp.z);
      return;
    }
    light.value = rise;
    sky.intensity = mix(1.84, 1.97, rise);
    sun.intensity = mix(1.32, 1.95, rise);
    sun.color.copy(pink).lerp(warm, rise);
    sky.color.set(dawn.sky).lerp(pink, .24 * (1 - rise));
  };
}

export function shadow(scene, width, depth, opacity = .24) {
  const mesh = new T.Mesh(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: day.shade, transparent: true, opacity, depthWrite: false }));
  mesh.scale.set(width, 1, depth);
  mesh.renderOrder = 1;
  scene.add(mesh);
  return mesh;
}
