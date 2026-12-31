// What the jellyfish lake looks like: green water without a floor, the wood and the rock round it, the shade the wood throws on the
// water, the rings a stroke makes, and the golden flock in it. The look down is the one of Okinawa and does not turn or tilt.
import { T, VIEW } from "./yaeyama-view.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";
import { ease } from "./yaeyama-sea.mjs?v=kid67";
import { LAKE, DAPPLED, TIMES, beforeShade, dappled } from "./palau-lake.mjs?v=kid67";
import { jellyFlock, jellyDeep } from "./palau-jelly.mjs?v=kid67";
import { phaseOf } from "./palau-flock-rules.mjs?v=kid67";
import { shore } from "./palau-shore.mjs?v=kid67";

export { T };
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const colour = c => new T.Color(c);
const FACE = 0, FLOOR = -7; // the water's face, and where its colour is painted
// How far a jellyfish leans over toward its way while it goes and while it idles: far enough that its legs are seen from this side.
const LEAN = Object.freeze({ morning: [.44, .12], afternoon: [1.9, 1.54] });
const SETS = Object.freeze({ morning: paint.palauLake, afternoon: { ...paint.palauLake, ...paint.palauGold } });

// The body of the water: its colour alone, darker toward the shores. There is no floor to be seen.
function waterBody(scene, u) {
  const material = new T.ShaderMaterial({ uniforms: u, depthWrite: false,
    vertexShader: "varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform vec3 bodyTone, deepTone, sheenTone; uniform float clock, gold, sunSide; uniform vec2 eye; varying vec2 at;
      void main() {
        float cloud = sin(at.x * .37 + 1.3 * sin(at.y * .21 + clock * .05)) * sin(at.y * .29 - clock * .04 + 1.1 * sin(at.x * .23));
        // A band of reflected sunlight, with narrow oblique rays within it.
        vec2 d = at - eye;
        float ripple = sin(at.y * 3.6 + .65 * sin(at.x * 2.7 + clock * .4) + clock * .55);
        float slope = d.x + sunSide * .54 * d.y + 1.3 * sin(.16 * eye.y);
        float path = 1. - smoothstep(.35, 4.65, abs(slope - 1.4 + .32 * ripple));
        float ray = .52 + .24 * sin(2.8 * slope + .12 * ripple + clock * .31)
                         + .16 * sin(7.5 * slope + .5 * d.y + clock * .14);
        float line = smoothstep(.67, .98, sin(18. * at.y + sin(at.x * 4.2 + at.y * 9.) + clock * .71));
        line *= smoothstep(.4, 1., sin(6. * at.x - at.y * .6 + sin(5. * at.y - clock * .42)));
        vec3 c = mix(deepTone, bodyTone, .38 + .22 * cloud + .13 * path);
        c = mix(c, sheenTone, (.11 + .52 * gold) * path * (.2 + ray));
        c += vec3(.02 * ripple * ripple + .19 * path * path * line + .09 * path * smoothstep(.7, 1., ray));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  const body = new T.Mesh(new T.PlaneGeometry(90, 2 * LAKE.west + 50).rotateX(-Math.PI / 2), material);
  // Keep the pattern registered with the surface despite the oblique view.
  body.position.set(0, FLOOR, FLOOR / Math.tan(VIEW.pitch));
  body.renderOrder = -5;
  body.name = "water-body";
  scene.add(body);
}
// The face of the water: nearly nothing where it is quiet, dark under the trees, and the sun's glitter toward the sun.
function waterFace(scene, u) {
  const material = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform vec3 shadeTone, glintTone, sheenTone; uniform float clock, gold, sunSide, shadeLine, churn; uniform vec2 eye, him; uniform vec4 dapple; varying vec2 at;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        // The outline of the tree tops, breathing a little with the wind.
        float edge = shadeLine - sunSide * (.75 * abs(sin(at.x * .62 + 1.1)) + .5 * abs(sin(at.x * 1.37 + .4)) - .6 + .06 * sin(clock * .8 + at.x * 2.));
        // The bells are about a metre below the surface; their boundary projects
        // slightly nearer the viewer than the same line at the waterline.
        float inShade = smoothstep(-.13, .13, (at.y - edge - 1.04) * sunSide);
        float leaves = sin(at.x * 2.1 + sin(at.y * 1.7 + clock * .4)) + sin(at.y * 2.4 + sin(at.x * 1.9 - clock * .3));
        float under = max(smoothstep(dapple.y, dapple.y * .4, abs(at.y - dapple.x)), smoothstep(dapple.w, dapple.w * .4, abs(at.y - dapple.z)));
        float dark = max(inShade * .86, under * .34 * smoothstep(-.5, .7, leaves));
        // Slow lines of light, broken up where he has stirred the water.
        vec2 d = at - him; float near = exp(-dot(d, d) * .045) * churn;
        float wave = sin(at.y * 3.1 + sin(at.x * .9 + clock * .45) * 1.4 + clock * .8 + near * 1.3 * sin(at.x * 3.4 + clock * 5.));
        float line = smoothstep(.95, .995, wave) * smoothstep(.7, 1.6, sin(at.x * 1.3 + at.y * .5) + sin(at.y * .8 - clock * .3) + near * 1.7);
        // The glitter: small bright scales that come and go, more of them toward the sun.
        float toward = clamp((at.y - eye.y) * sunSide / 13. * .5 + .5, 0., 1.);
        vec2 cell = vec2(at.x * 1.3, at.y * 1.8 + .35 * sin(at.x * 1.1 + clock * .6));
        vec2 id = floor(cell), f = abs(fract(cell) - .5);
        float h = hash(id), beat = sin(clock * (1.1 + 1.9 * h) + h * 40.);
        float path = 1. - smoothstep(.35, 4.65, abs(at.x - eye.x + sunSide * .54 * (at.y - eye.y) + 1.3 * sin(.16 * eye.y) - 1.4));
        float life = smoothstep(.05, .99, beat) * step(.96 - .06 * toward - .31 * path, hash(id + 7.7));
        float flare = f.x + 1.1 * f.y + 28. * f.x * f.y;
        float scale = (1. - smoothstep(.15, .36, flare)) * life;
        float light = max(line * (.42 + .14 * path), scale * (1. + .25 * gold)) * (1. - .78 * inShade);
        vec3 c = mix(shadeTone, glintTone, light / max(.001, light + dark));
        float a = max(light * .92, dark);
        // A thin sheen of the sky lies over it all.
        float sheen = (.033 + gold * .045 * path) * (1. - inShade);
        c = mix(c, sheenTone, sheen / max(.001, sheen + a));
        gl_FragColor = vec4(c, max(a, sheen));
        #include <colorspace_fragment>
      }` });
  const face = new T.Mesh(new T.PlaneGeometry(40, 2 * LAKE.west + 4).rotateX(-Math.PI / 2), material);
  face.position.y = FACE;
  face.renderOrder = 4;
  face.name = "water-face";
  scene.add(face);
}

// The rings on the water. A ring of a quiet stroke is one thin line that soon fades; a great one is thick, white and double, with foam in it.
// A wave may be `soft`: how much is seen of it, for the rings of someone else.
const RINGS = 14, PARTS = 84;
export function rings(scene, u) {
  const position = [], index = [];
  for (let band = 0; band < 3; band++) for (let i = 0; i <= PARTS; i++) {
    const a = i / PARTS * Math.PI * 2;
    position.push(Math.cos(a), band, Math.sin(a), Math.cos(a), band + .5, Math.sin(a));
    const n = band * (PARTS + 1) * 2 + i * 2;
    if (i < PARTS) index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  const g = new T.InstancedBufferGeometry(), put = new T.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4).setUsage(T.DynamicDrawUsage), how = new T.InstancedBufferAttribute(new Float32Array(RINGS * 2), 2).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("put", put);
  g.setAttribute("how", how);
  g.setIndex(index);
  g.instanceCount = 0;
  // put: place, front, seed. how: strength, what is left of it (1 new, 0 gone).
  const material = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec4 put; attribute vec2 how; varying float light, across; varying vec2 mark;
      void main() {
        float band = floor(position.y), outer = fract(position.y) * 2., power = how.x, left = how.y, a = atan(position.z, position.x);
        float rough = power * power, big = smoothstep(.3, .75, power);
        // The first line runs ahead, the others follow it; only a great ring has them all.
        float r = put.z - band * (.42 + .16 * power) + rough * (.07 * sin(a * 7. + put.w * 6.) + .05 * sin(a * 12. - put.w * 9.));
        float wide = (.05 + .24 * rough) * (band < .5 ? 1. : .7) * (.55 + .45 * left);
        r = max(0., r + (outer - .5) * wide * 2.);
        light = left * (band < .5 ? .42 + .55 * power : big * (.62 - .16 * band)) * smoothstep(0., .5, r);
        mark = vec2(a, big);
        across = outer;
        gl_Position = projectionMatrix * viewMatrix * vec4(put.x + position.x * r, .02 + .01 * band, put.y + position.z * r, 1.);
      }`,
    fragmentShader: `uniform vec3 ringTone, foamTone; varying float light, across; varying vec2 mark;
      // A crest: bright near its outer side and running out softly to the inside, broken up a little where it foams.
      void main() {
        float crest = smoothstep(0., .62, across) * smoothstep(1., .72, across);
        crest *= 1. - mark.y * .35 * smoothstep(.2, .9, sin(mark.x * 9. + across * 2.5) * sin(mark.x * 14. + 1.));
        gl_FragColor = vec4(mix(ringTone, foamTone, mark.y), light * crest);
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.name = "rings";
  scene.add(mesh);
  return water => {
    const list = water.waves.filter(w => w.age < w.life).slice(-RINGS);
    list.forEach((w, i) => { put.setXYZW(i, w.x, w.z, w.front, w.id % 7); how.setXY(i, w.power, (w.soft ?? 1) * (1 - w.age / w.life) ** 1.3); });
    g.instanceCount = list.length;
    put.needsUpdate = how.needsUpdate = true;
  };
}

export function createView(canvas, { most = 300 } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), set = SETS.morning, value = v => ({ value: v });
  const daylight = new T.HemisphereLight(set.sky, set.bounce, 1.75), sun = new T.DirectionalLight(set.sun, 1.95);
  scene.add(daylight, sun);
  const clock = value(0), u = { clock, gold: value(0), sunSide: value(-1), shadeLine: value(0), churn: value(0), eye: value(new T.Vector2()), him: value(new T.Vector2()),
    dapple: value(new T.Vector4(DAPPLED[0].z, DAPPLED[0].half, DAPPLED[1].z, DAPPLED[1].half)),
    ...Object.fromEntries(["body", "deep", "shade", "glint", "sheen", "ring", "foam"].map(role => [role + "Tone", value(colour(set[role]))])) };
  const jellyLight = { sunWay: value(new T.Vector3()), deepTone: value(colour(set.deep)), shadeTone: value(colour(set.shade)),
    litTone: value(colour(paint.goldenJelly.lit)), dotTone: value(colour(paint.goldenJelly.dot)), gold: u.gold };
  waterBody(scene, u);
  waterFace(scene, u);
  const layRings = rings(scene, u), flock = jellyFlock(scene, jellyLight, most), below = jellyDeep(scene, jellyLight), bank = shore(scene, SETS);
  // The water about him: a soft shade under him and a thin bright line where it touches him. It is what shows that he lies on top.
  // `faint`: how much of it is seen, less about Sils than about him.
  const lying = faint => new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { ...u, faint: value(faint) }, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform vec3 shadeTone, ringTone; uniform float clock, churn, faint; varying vec2 at;
      void main() {
        float a = atan(at.y, at.x), d = length(at) * (1. + .05 * sin(a * 3. + clock * 1.4) + .04 * sin(a * 5. - clock * 1.9)), shade = (1. - smoothstep(.25, 1., d)) * .58;
        float line = smoothstep(.07, .02, abs(d - .7)) * (.12 + .16 * sin(a * 3. + clock) + .3 * churn);
        gl_FragColor = vec4(mix(shadeTone, ringTone, line / max(.001, line + shade)), max(line, shade) * faint);
        #include <colorspace_fragment>
      }` }));
  const under = lying(1), beside = lying(.62);
  under.renderOrder = beside.renderOrder = 6;
  scene.add(under, beside);
  function lay(mesh, p) {
    mesh.position.set(p.x, .015, p.z);
    mesh.scale.set(.86, 1, 1.62);
    mesh.rotation.y = -p.heading;
  }
  scene.background = colour(set.deep);

  let time = TIMES.morning, gold = -1, rest = 0, low = 0;
  function setTime(id) {
    time = TIMES[id];
    const now = SETS[id];
    for (const role of ["body", "deep", "shade", "glint", "sheen", "ring", "foam"]) u[role + "Tone"].value.set(now[role]);
    u.sunSide.value = time.sun;
    u.shadeLine.value = time.shade;
    daylight.color.set(now.sky);
    daylight.groundColor.set(now.bounce);
    daylight.intensity = id === "morning" ? 1.75 : 1.6;
    sun.color.set(now.sun);
    sun.intensity = id === "morning" ? 1.95 : 2.25;
    // Low in the east, low in the west; never so low that the top of a thing is dark.
    sun.position.set(-3, id === "morning" ? 9 : 7, time.sun * (id === "morning" ? 7 : 9));
    jellyLight.sunWay.value.copy(sun.position).normalize();
    jellyLight.deepTone.value.set(now.deep).lerp(colour(now.body), .4);
    jellyLight.shadeTone.value.set(now.shade);
    scene.background.set(now.deep);
    bank.dress(id, time.sun);
    below.lean.value = time.sun * LEAN[id][0];
    below.end.value.set(id === "morning" ? time.shade : LAKE.east + 6, id === "morning" ? LAKE.west - 6 : time.shade);
    below.mesh.geometry.instanceCount = id === "morning" ? 60 : 170;
    setGold(id === "morning" ? 0 : .6);
  }
  function setGold(v) { if (v !== gold) u.gold.value = gold = v; }

  const camera = new T.OrthographicCamera(-5, 5, 9, -9, -20, 90);
  const centre = new T.Vector3(), aim = new T.Vector3(), point = new T.Vector3(), focus = new T.Vector3();
  const offset = new T.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.back);
  let width = 1, height = 1;
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    renderer.setSize(width, height, false);
    const aspect = width / height, tall = clamp(VIEW.width / aspect, 9.9, 21.6);
    camera.left = -tall * aspect / 2;
    camera.right = -camera.left;
    camera.top = tall / 2;
    camera.bottom = -tall / 2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  setTime("morning");
  return {
    scene, camera, renderer, centre, // how far the picture goes up and down from its middle, along the lake
    get reach() { return camera.top / Math.sin(VIEW.pitch) + .8; }, get size() { return { width, height }; },
    get time() { return time; }, set time(id) { setTime(id); }, set gold(v) { setGold(v); },
    // How far the flock has come to rest before the shade, 0 to 1.
    set rest(v) { rest = v; },
    // Along with him over the water, and nothing else: it does not turn, tilt, rise or sink.
    // `covered`: a talk lies over the foot of the picture.
    follow(p, dt, snap, ahead, covered = false) {
      aim.set(p.x, 0, p.z - ahead);
      if (snap) centre.copy(aim); else centre.lerp(aim, 1 - Math.exp(-VIEW.ease * dt));
      // Frame the far pier along with the resting flock. Ease the view forward
      // without changing the centre and reach used to replenish the school.
      focus.copy(centre);
      if (time.sun > 0) focus.z += Math.min(4, camera.top * .43) *
        ease(39, 57, centre.z) * ease(76, 60, centre.z);
      // A wide screen is low. It goes back to the flock once that has come to rest, and along again with whoever swims on to the pier.
      low += ((covered ? 1 : 0) - low) * (snap ? 1 : 1 - Math.exp(-VIEW.ease * dt));
      if (rest && camera.right > camera.top) focus.z = mix(focus.z, p.z + mix(-1.4 - Math.max(0, p.z - 60), 1, low), ease(0, 1, rest) * ease(68, 62, p.z));
      camera.position.copy(focus).add(offset);
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      u.eye.value.set(centre.x, centre.z);
    },
    project(p) {
      point.set(p.x, p.y ?? 0, p.z).project(camera);
      return { x: (point.x + 1) / 2 * width, y: (1 - point.y) / 2 * height };
    },
    // The flock as it is now. The lean: up while it idles, over toward its way while it goes; a whole turn over when it was toppled.
    layFlock(f, him) {
      const reach = camera.top / Math.sin(VIEW.pitch) + 2.5;
      let n = 0;
      for (let i = 0; i < f.count; i++) {
        if (Math.abs(f.z[i] - focus.z) > reach + 2) continue;
        const beat = phaseOf(f, i), left = beforeShade(time, f.x[i], f.z[i]), idle = ease(3.4, .5, left), t = f.age[i];
        const lift = Math.sin(beat * 6.283 - 1) * .04 + f.blow[i] * .12 * Math.sin(clock.value * 7 + i);
        flock.at.setXYZW(n, f.x[i], f.y[i] + lift - f.sink[i], f.z[i], f.size[i]);
        // Turned over, it shuts and goes round once, over its own edge, a little askew.
        const lean = -mix(...LEAN[time.id], idle) - .19 * Math.sin(f.way[i] * 5) - f.spun[i] * 6.2832;
        flock.turn.setXYZW(n, f.heading[i] + .42 * Math.sin(f.way[i]) + (t >= 0 ? .7 * Math.sin(f.spun[i] * 6.2832) : 0), lean, f.way[i], t >= 0 && f.spun[i] < 1 ? .3 : beat);
        const shaded = ease(.4, -.6, left), d = Math.hypot(f.x[i] - him.x, f.z[i] - him.z - .3);
        flock.mood.setXYZ(n, 1 - .85 * Math.max(shaded, .4 * dappled(f.z[i]), .45 * ease(1.1, .3, d)), f.blow[i] + (t >= 0 ? .5 * (1 - f.spun[i]) : 0), (i * 7 % 10) / 10);
        n++;
      }
      flock.show(n);
      return n;
    },
    // How far the deep ones have drifted by now.
    set drift(v) { below.flow.value = v; },
    tones: u, jelly: jellyLight, below,
    // `friend`: who swims beside him, with rings of her own. They are drawn before his, fainter, and turn nothing over.
    layWater(water, him, friend) {
      layRings({ waves: [...friend.waves.map(w => ({ ...w, soft: .7 })), ...water.waves] });
      u.churn.value = water.level;
      u.him.value.set(him.x, him.z);
      lay(under, him);
      lay(beside, friend);
    },
    draw(now) { clock.value = now; flock.clock.value = below.clock.value = now; below.eye.value.set(centre.x, centre.z); bank.near(focus.z, this.reach); bank.sway(now); renderer.render(scene, camera); },
  };
}
