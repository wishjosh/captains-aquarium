// The open sea round the stopped boat, looked down on from the same fixed side as chapters one
// to four: the captain walks the deck, the dolphins pass in the water beside it, and the view
// follows the captain without ever turning. At the rail the camera is raised, and the far sea
// of `far-deck-lens.mjs` takes the screen until the photograph is taken.
import { T } from "./reef-world.mjs?v=kid74";
import { createShip, cross, stations } from "./far-ship.mjs?v=kid74";
import { createDolphin } from "./far-dolphin.mjs?v=kid74";
import { brighten } from "./far-mesh.mjs?v=kid74";
import { LandCaptain } from "./harbor-captain.mjs?v=kid74";
import { foam as makeFoam, light, mesh, vec } from "./far-sea.mjs?v=kid74";
import { softLight } from "./far-turtle-sea.mjs?v=kid74";
import { viewTall } from "./far-hull-swim.mjs?v=kid74";
import { lensSea } from "./far-deck-lens.mjs?v=kid74";
import { SHIP, VIEW, deckAt, deckSlope, footing, leanFor, shadeRoom } from "./far-deck-rules.mjs?v=kid74";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid74";
import { paint, glsl } from "./palette.mjs?v=kid74";

// The dolphins are as long beside the boat as they are in life.
export const DOLPHIN = 1.6;
const OFFSET = [0, 13.6 * 1.7, 13 * 1.7];
const coolSun = new T.Color(0xffeed6), warmSun = new T.Color(0xffc68a);

// The sea from above, drawn as the first sea of the game is: clear blue, slow broad swells and
// thin white lines of light that lean across it. In the late light the lines turn gold and
// gather along the sun's path.
function openWater(scene) {
  const uniforms = { time: { value: 0 }, warm: { value: 0 }, sun: { value: 0 } };
  const plane = mesh(scene, new T.PlaneGeometry(400, 400), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 p;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        p = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time, warm, sun;
      varying vec3 p;
      void main() {
        vec2 q = p.xz, w = vec2(q.x*.94 + q.y*.34, q.y*.94 - q.x*.34);
        float swell = sin(w.y*.55 + sin(w.x*.31 + time*.21) + time*.33) + sin(w.x*.47 - w.y*.23 - time*.17);
        vec3 color = mix(${glsl(paint.surface)}, ${glsl(paint.mist)}, smoothstep(-1.6,1.6,swell));
        float trough = sin(w.y*2.3 + sin(w.x*.8 - time*.3) - time*.7);
        color *= 1. - .05*smoothstep(.2,1.,trough);
        float crest = sin(w.y*5.2 + sin(w.x*1.1 + time*.5) + time*1.2);
        float mask = sin(w.x*2.1 + w.y*.7) + sin(w.y*1.3 - time*.4);
        float path = exp(-pow((q.x + sun*q.y)/4.4, 2.)) * warm;
        float glint = smoothstep(.94,.995,crest) * smoothstep(.6 - 1.2*path, 1.5 - 1.2*path, mask);
        color = mix(color, color*vec3(1.,.93,.84) + vec3(.035,.02,0.), warm*.75);
        color = mix(color, mix(vec3(1.), vec3(1.,.88,.62), warm), glint*.85);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  }), 0, 0, 0);
  plane.rotation.x = -Math.PI / 2;
  return { plane, ...uniforms };
}
// Thin foam where the planks meet the water, all round the boat.
function waterline(scene) {
  const S = SHIP.scale;
  const widthAt = y => {
    for (let i = 1; i < cross.length; i++) {
      const [w0, y0] = cross[i - 1], [w1, y1] = cross[i];
      if (y <= y1) return w0 + (w1 - w0) * Math.max(0, y - y0) / (y1 - y0);
    }
    return 1;
  };
  // Each station's own planking where it meets the water, stern to bow, then back down the far side.
  const near = stations.map(([x, beam, rise, rake]) => { const width = widthAt(-rise); return [(x + rake * (1 - width)) * S, beam * width * S]; });
  const loop = [...near, ...near.map(([x, z]) => [x, -z]).reverse()];
  const points = [], n = loop.length;
  for (let i = 0; i < n; i++) {
    const [ax, az] = loop[(i + n - 1) % n], [x, z] = loop[i], [bx, bz] = loop[(i + 1) % n];
    const ux = bx - ax, uz = bz - az, length = Math.hypot(ux, uz) || 1;
    points.push([x, z, x - uz / length * .3, z + ux / length * .3]);
  }
  const corners = [];
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    corners.push(a[0], 0, a[1], b[0], 0, b[1], b[2], 0, b[3], a[0], 0, a[1], b[2], 0, b[3], a[2], 0, a[3]);
  }
  const band = mesh(scene, new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(corners, 3)),
    new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }), 0, .02, 0);
  return band;
}

export function deckSea({ renderer, canvas, captain, keep }) {
  const scene = new T.Scene();
  light(scene);
  const sunLight = scene.children.find(node => node.isDirectionalLight);
  const near = openWater(scene), clock = Object.assign(near.time, { warm: near.warm, sun: near.sun });
  // The far sea through the camera has its own scene and its own eye.
  const lens = lensSea({ renderer, keep });
  let through = false;
  const ship = keep(createShip(T, { repaired: true }));
  ship.root.scale.setScalar(SHIP.scale);
  scene.add(ship.root);
  // The boat lies in the water: a soft dark edge where the planks go under.
  const hullShade = mesh(scene, new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({
    color: paint.cast, transparent: true, opacity: .3, depthWrite: false }), 0, .012, 0);
  hullShade.rotation.x = -Math.PI / 2;
  hullShade.scale.set(15.6, 4.9, 1);
  const foamLine = waterline(scene);

  const dolphins = Array.from({ length: 6 }, (_, i) => {
    const animal = keep(createDolphin(T, { fin: i, tone: .24 + i * .085, scale: DOLPHIN * (i === 4 ? .9 : .95 + i * .02) }));
    // Brighter than the shared model, so that the back stands clear of the water from above.
    brighten(animal.root, color => color.multiplyScalar(1.3));
    animal.root.visible = false;
    scene.add(animal.root);
    return animal;
  });
  // White water round a dolphin at the surface: two long rings that widen and fade.
  const wash = [0, 1].map(() => {
    const ring = mesh(scene, new T.RingGeometry(.84, 1, 36), new T.MeshBasicMaterial({
      color: paint.foam, transparent: true, depthWrite: false, side: T.DoubleSide }), 0, .03, 0);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    return ring;
  });
  function washAt(x, z, time, strength) {
    wash.forEach((ring, i) => {
      const age = (time * .55 + i * .5) % 1;
      ring.visible = strength > .02;
      ring.position.set(x, .03, z);
      ring.scale.set(DOLPHIN * (1.25 + .75 * age), DOLPHIN * (.42 + .5 * age), 1);
      ring.material.opacity = (1 - age) * .85 * strength;
    });
  }
  const foam = makeFoam(scene, 9), glow = softLight(scene);
  const crew = new T.Group();
  scene.add(crew);
  // The swimmer of the other seas walks here: stop its stroke, and give it the legs of the harbour.
  captain.action?.stop();
  captain.action = null;
  // Out of the water the captain wears no bubble, as on the small boat.
  const land = new LandCaptain(null, crew, captain);
  const SHADE = .62, blob = mesh(scene, new T.CircleGeometry(SHADE, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    color: "#3a2416", transparent: true, opacity: .3, depthWrite: false }), 0, SHIP.deck + .03, 0);

  const eye = new T.OrthographicCamera(-5, 5, 9, -9, .5, 160);
  const centre = vec(), want = vec(), offset = vec(...OFFSET), projected = vec(), point = vec(), up = vec(0, 1, 0);
  let placed = false, warm = 0;
  const lean = vec(), leanTo = vec();
  const sunTan = { value: 0 };
  const fitted = [0, 0];
  function fit(width, height) {
    fitted[0] = width;
    fitted[1] = height;
    const tall = viewTall(width, height), wide = tall * width / Math.max(height, 1);
    eye.left = -wide / 2;
    eye.right = wide / 2;
    eye.top = tall / 2;
    eye.bottom = -tall / 2;
    eye.updateProjectionMatrix();
    lens.fit(width, height);
  }
  fit(canvas.clientWidth || 1, canvas.clientHeight || 1);

  // `sea`: the water the dolphin is in, or nothing. The view only ever slides; it never turns.
  function follow(p, dt, sea = null) {
    // The scene may be made while the picture is still hidden, with no size to measure: fit it once it has one.
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (width && height && (width !== fitted[0] || height !== fitted[1])) fit(width, height);
    const target = leanFor(p, sea);
    leanTo.set(target.x, 0, target.z);
    if (!placed) lean.copy(leanTo);
    else {
      point.copy(leanTo).sub(lean);
      const most = VIEW.rate * dt, gap = point.length();
      lean.addScaledVector(point, gap > most ? most / gap : 1);
    }
    want.set(p.x + lean.x, deckAt(p.x), p.z + lean.z);
    if (!placed) centre.copy(want);
    else {
      point.copy(centre).lerp(want, 1 - Math.exp(-8 * dt)).sub(centre);
      const most = VIEW.pace * dt, step = point.length();
      centre.addScaledVector(point, step > most ? most / step : 1);
    }
    placed = true;
    eye.position.copy(centre).add(offset);
    eye.lookAt(centre);
    eye.updateMatrixWorld();
  }
  // By the rail he is drawn a little further in, so that no toe goes through the wood. He turns
  // faster than a body can shift, so this follows in a few frames.
  const inward = vec();
  let drawnAt = null;
  function drawCaptain(walker, time) {
    const at = footing(walker, walker.moving);
    inward.lerp(point.set(at.x - walker.x, 0, at.z - walker.z), drawnAt === null ? 1 : 1 - Math.exp(-10 * Math.min(.1, Math.max(0, time - drawnAt))));
    drawnAt = time;
    const pose = { ...walker, x: walker.x + inward.x, z: walker.z + inward.z }, floor = deckAt(pose.x);
    land.draw(pose, time);
    land.root.position.y += floor;
    land.root.updateMatrixWorld(true);
    // The camera he brings up at the rail is the one of every other sea, in his two hands.
    cameraGesture(T, captain, pose.camera ?? 0);
    // His shadow lies along the planks and stays on them.
    blob.position.set(pose.x, floor + .03, pose.z);
    blob.quaternion.setFromUnitVectors(up, point.set(-deckSlope(pose.x), 1, 0).normalize());
    blob.scale.setScalar(Math.min(1, shadeRoom(pose.x, pose.z) / SHADE));
  }
  function project(pos) {
    projected.set(pos.x, pos.y ?? 0, pos.z).project(eye);
    return { x: (projected.x + 1) * canvas.clientWidth / 2, y: (1 - projected.y) * canvas.clientHeight / 2 };
  }
  function lightOn(spot, size, opacity) {
    glow.visible = !!spot && opacity > .003;
    if (!glow.visible) return;
    glow.position.set(spot.x, spot.y ?? .6, spot.z);
    glow.scale.setScalar(size);
    glow.material.opacity = opacity;
  }
  // The late light before the leap: it comes on slowly and lays its path through that water.
  function glowOf(value, sea) {
    warm = value;
    clock.warm.value = value;
    if (sea) sunTan.value = sea.x / -sea.z;
    clock.sun.value = sunTan.value;
    foamLine.material.color.set(paint.foam).lerp(warmSun, value * .5);
    sunLight.color.copy(coolSun).lerp(warmSun, value);
  }

  const still = () => {
    for (const animal of dolphins) animal.root.visible = false;
    for (let i = 0; i < 9; i++) foam(i, 0, 0, 0, 0);
    washAt(0, 0, 0, 0);
  };
  // The water stirs where a dolphin is about to come up.
  function stir(sea, time, strength) {
    foam(1, sea.x, sea.z, time * .9, strength);
    foam(2, sea.x + .9, sea.z + .5, time * .9 + .4, strength * .7);
  }
  // The water boils where the leap is about to be: go to that rail and raise the camera.
  function boil(sea, time) {
    for (const animal of dolphins) animal.root.visible = false;
    washAt(0, 0, 0, 0);
    for (let i = 0; i < 6; i++) foam(i, 0, 0, time, 0);
    foam(6, sea.x - 1.1, sea.z, time * 1.41, 1.25);
    foam(7, sea.x + 1.3, sea.z + .5, time * 1.62 + .4, .95);
    foam(8, sea.x + .1, sea.z - .7, time * 1.1 + .3, 1.05);
  }
  // One dolphin going along the boat's side. `lift` brings it up for the camera.
  function pass(id, pose, time, dt, lift = 0, sink = 0) {
    const animal = dolphins[id], rise = Math.max(pose.rise, lift) * (1 - sink);
    animal.root.visible = rise > .02;
    // Only the arched back and the fin come through the waves: the water and the name say where.
    animal.root.position.set(pose.x, DOLPHIN * (-.66 + .5 * rise), pose.z);
    animal.root.rotation.y = pose.way > 0 ? 0 : Math.PI;
    animal.update(time, dt, { speed: .67, pitch: pose.pitch * (1 - lift), leap: .8 });
    washAt(pose.x, pose.z, time + id * .31, Math.min(1, rise * 1.6));
    return animal.root.position;
  }
  return {
    kind: "dolphin", clock, ship, dolphins, lens, fit, follow, drawCaptain, project, lightOn, glowOf, still, stir, boil, pass, land,
    // What is drawn: the deck from above, or the far sea through the camera.
    get scene() { return through ? lens.scene : scene; },
    get second() { return through ? scene : lens.scene; },
    get eye() { return through ? lens.screen : eye; },
    get through() { return through; },
    raise(on) { through = on; },
    get centre() { return centre; },
    // The swimmer goes back to the other seas as it came.
    close() { hideHandCamera(captain); for (const action of Object.values(land.actions)) action.stop(); } };
}
