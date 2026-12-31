// The open sea of the turtle, looked down on from a fixed side like chapters one to four:
// the same slant, height and width, and a view that follows without ever turning.
import { T, makeBreath } from "./reef-world.mjs?v=kid72";
import { CAPTAIN, blend } from "./reef-motion.mjs?v=kid72";
import { SwimCamera } from "./kid-camera.mjs?v=kid72";
import { createTurtle } from "./far-turtle.mjs?v=kid72";
import { brighten, meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid72";
import { foam, light, mesh, rocks, vec } from "./far-sea.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";
import { SEA, SLANT, coursePoint, onScreenPlane, photoView } from "./far-turtle-swim.mjs?v=kid72";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid72";

export const TURTLE_SIZE = 1.9;
const OFFSET = [0, 13.6, 13.6 * SLANT], PHOTO = [480, 288];
const noise = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// Broad, uneven sand facets in three near tones of one blue-green.
function seaFloor(scene) {
  const sand = meshBuilder(T), step = 3.4, left = -34, top = -88, cols = 20, rows = 32;
  const corner = (i, j) => [left + (i + .7 * (noise(i * 13 + j * 29) - .5)) * step,
    SEA.bed + .38 * (noise(i * 31 + j * 17) - .5), top + (j + .7 * (noise(i * 41 + j * 7) - .5)) * step];
  const tone = (i, j, k) => paint.far.meadow[Math.floor(noise(i * 7 + j * 13 + k * 5) * 2.99)];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1);
    // Alternate the diagonal so that no long straight seams run across the sand.
    if ((i + j) % 2) { sand.triangle(a, d, c, tone(i, j, 0)); sand.triangle(a, c, b, tone(i, j, 1)); }
    else { sand.triangle(a, d, b, tone(i, j, 0)); sand.triangle(b, d, c, tone(i, j, 1)); }
  }
  mesh(scene, sand.finish(), modelMaterial(T));
}

// Rocks keep to the two sides, where the corridor ends, and leave the middle open.
function sideRocks(scene) {
  const list = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = 14 - i * 1.62 + noise(i) * .8, tall = 1.1 + 1.5 * noise(i + 60);
    list.push([side * (7.1 + 1.9 * noise(i + 20)), SEA.bed + tall * .45, z, 1.5 + noise(i + 40), tall, 1.5 + noise(i + 80)]);
  }
  for (let i = 0; i < 70; i++) {
    const k = .12 + .2 * noise(i + 200);
    list.push([noise(i + 300) * 15 - 7.5, SEA.bed + k * .3, 10 - noise(i + 400) * 66, k * 1.6, k * .6, k * 1.2]);
  }
  rocks(scene, list);
}

// A low meadow on the sand beside the second photograph. It stays under the turtle.
function seaGrass(scene, time) {
  const tuft = meshBuilder(T);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + .3, r = .11 + .05 * (i % 3), h = .62 + .3 * noise(i + 9), lean = .16 + .1 * (i % 2);
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, wx = -Math.sin(a) * .07, wz = Math.cos(a) * .07;
    const tip = [cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean];
    const mid = [cx + Math.cos(a) * lean * .45, h * .55, cz + Math.sin(a) * lean * .45];
    const color = paint.far.grass[i % 3];
    tuft.quad([cx - wx, 0, cz - wz], [cx + wx, 0, cz + wz], [mid[0] + wx * .8, mid[1], mid[2] + wz * .8],
      [mid[0] - wx * .8, mid[1], mid[2] - wz * .8], color);
    tuft.triangle([mid[0] - wx * .8, mid[1], mid[2] - wz * .8], [mid[0] + wx * .8, mid[1], mid[2] + wz * .8], tip, color);
  }
  const material = modelMaterial(T);
  material.onBeforeCompile = shader => {
    shader.uniforms.sway = time;
    shader.vertexShader = "uniform float sway;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>
      float bend = position.y * position.y * .22;
      transformed.x += bend * sin(sway * 1.25 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * .9);
      transformed.z += bend * .5 * cos(sway * .9 + instanceMatrix[3].z * 1.3);`);
  };
  const [from, to] = SEA.grass.map(s => coursePoint(s).z), count = 230;
  const meadow = new T.InstancedMesh(tuft.finish(), material, count), pivot = new T.Object3D();
  for (let i = 0; i < count; i++) {
    // Thick in the middle of the meadow, thinning toward both ends.
    const along = (noise(i * 3) + noise(i * 3 + 1)) / 2, size = .8 + .75 * noise(i * 3 + 2);
    pivot.position.set(noise(i * 5 + 7) * 19 - 9.5, SEA.bed - .06, from + (to - from) * along);
    pivot.rotation.y = noise(i + 50) * 6.28;
    pivot.scale.set(size, size * (.85 + .4 * noise(i + 90)), size);
    pivot.updateMatrix();
    meadow.setMatrixAt(i, pivot.matrix);
  }
  meadow.frustumCulled = false;
  scene.add(meadow);
}

function shade(scene, opacity) {
  const disc = mesh(scene, new T.CircleGeometry(1, 20), new T.MeshBasicMaterial({
    color: paint.cast, transparent: true, opacity, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  return disc;
}
// The soft light of chapter three's camera, drawn over its subject so that it shows from any side.
export function softLight(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ink = canvas.getContext("2d"), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, "#ffe9a8");
  fade.addColorStop(.45, "#ffd97a88");
  fade.addColorStop(1, "#ffd97a00");
  ink.fillStyle = fade;
  ink.fillRect(0, 0, 64, 64);
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true,
    blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 }));
  sprite.visible = false;
  scene.add(sprite);
  return sprite;
}

export function turtleSea({ renderer, canvas, captain, keep }) {
  const scene = new T.Scene(), clock = { value: 0 };
  const mist = new T.Color(paint.mist);
  scene.background = mist.clone();
  scene.fog = new T.Fog(mist, 13, 39);
  light(scene);
  seaFloor(scene);
  sideRocks(scene);
  seaGrass(scene, clock);
  const dots = Array.from({ length: 90 }, (_, i) => [noise(i * 3) * 20 - 10, -.6 - noise(i * 3 + 1) * 4.6, 12 - noise(i * 3 + 2) * 70]).flat();
  scene.add(new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(dots, 3)),
    new T.PointsMaterial({ color: paint.dust, size: .04, transparent: true, opacity: .57, depthWrite: false })));

  const turtle = keep(createTurtle(T));
  turtle.root.scale.setScalar(TURTLE_SIZE);
  // Brighter than the shared model, so that the shell stands clear of the water from above.
  brighten(turtle.root, color => color.setRGB(1.34, 1.24, 1.02));
  scene.add(turtle.root);
  const turtleShade = shade(scene, .24), captainShade = shade(scene, .18);
  const ripple = foam(scene, 1), glow = softLight(scene);

  // The captain and the helmet stay out of every photograph.
  const crew = new T.Group();
  scene.add(crew);
  crew.add(captain.root);
  const breath = makeBreath(crew);

  const eye = new T.OrthographicCamera(-5, 5, 9, -9, -12, 85), lens = new T.PerspectiveCamera(31, PHOTO[0] / PHOTO[1], .1, 60);
  const center = vec(), view = vec(), offset = vec(...OFFSET), projected = vec(), actor = {};
  const swimCamera = new SwimCamera();
  let placed = false;
  function fit(width, height) {
    const aspect = width / Math.max(height, 1), tall = T.MathUtils.clamp(9.65 / aspect, 9.9, 21.6);
    eye.left = -tall * aspect / 2;
    eye.right = -eye.left;
    eye.top = tall / 2;
    eye.bottom = -tall / 2;
    eye.updateProjectionMatrix();
  }
  fit(canvas.clientWidth || 1, canvas.clientHeight || 1);

  function follow(p, time, dt, cameraPose = 0) {
    view.set(p.x + .12 * p.vx, p.y, p.z - .56 + .15 * p.vz);
    const aim = swimCamera.follow(p, dt, !placed);
    view.x = aim.x;
    view.z = aim.z;
    if (placed) center.lerp(view, blend(8, dt));
    else center.copy(view);
    placed = true;
    eye.position.copy(center).add(offset);
    eye.lookAt(center);
    eye.updateMatrixWorld();
    Object.assign(actor, p, { air: 1, pose: 1, deck: false, shining: cameraPose > 0, treads: cameraPose > 0 });
    captain.root.scale.setScalar(CAPTAIN.scale);
    captain.draw(actor, time, dt, 1, 0);
    if (cameraPose) cameraGesture(T, captain, cameraPose);
    else hideHandCamera(captain);
    captain.root.updateMatrixWorld(true);
    breath.update(captain, actor, eye, time, 1, 0, 1);
    captainShade.position.set(p.x, SEA.bed + .2, p.z);
    captainShade.rotation.z = p.heading;
    captainShade.scale.set(.31 * CAPTAIN.scale, .51 * CAPTAIN.scale, 1);
  }
  function place(t, time, dt) {
    turtle.root.position.set(t.x, t.y, t.z);
    turtle.root.rotation.y = -t.heading;
    turtle.update(time, dt, { speed: .42 + t.speed / 4, turn: t.turn * .5 });
    // The shadow stays on the sand and thins as the turtle climbs.
    turtleShade.position.set(t.x, SEA.bed + .21, t.z);
    turtleShade.rotation.z = Math.PI / 2 - t.heading;
    turtleShade.scale.set(.42 * TURTLE_SIZE * (1 - .3 * t.lift), .62 * TURTLE_SIZE * (1 - .3 * t.lift), 1);
    turtleShade.material.opacity = .24 - .12 * t.lift;
    ripple(0, t.x + Math.cos(t.heading) * .5 * TURTLE_SIZE, t.z + Math.sin(t.heading) * .5 * TURTLE_SIZE, time, t.up ? .42 : 0, true);
  }
  function project(pos) {
    projected.set(pos.x, pos.y, pos.z).project(eye);
    return { x: (projected.x + 1) * canvas.clientWidth / 2, y: (1 - projected.y) * canvas.clientHeight / 2, depth: projected.z };
  }
  function part(index) {
    const name = ["head", "flipper", "shell"][index];
    return name ? project(turtle.points[name].getWorldPosition(projected)) : null;
  }
  function lightOn(spot, size, opacity) {
    glow.visible = opacity > 0;
    if (!glow.visible) return;
    glow.position.set(spot.x, spot.y, spot.z);
    glow.scale.setScalar(size);
    glow.material.opacity = opacity;
  }
  // One part of the turtle, large, from the side that shows it best.
  function photo(index, t, side) {
    const shot = photoView(index, t, side, TURTLE_SIZE), [width, height] = PHOTO;
    lens.fov = shot.fov;
    lens.position.set(...shot.eye);
    lens.lookAt(...shot.look);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    const target = new T.WebGLRenderTarget(width, height);
    target.texture.colorSpace = T.SRGBColorSpace;
    const pixels = new Uint8Array(width * height * 4), before = renderer.getRenderTarget();
    const hidden = [crew, glow, captainShade].map(node => [node, node.visible]);
    const fog = [scene.fog.near, scene.fog.far];
    try {
      for (const [node] of hidden) node.visible = false;
      scene.fog.near = 7;
      scene.fog.far = 30;
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } catch {
      return null;
    } finally {
      renderer.setRenderTarget(before);
      for (const [node, visible] of hidden) node.visible = visible;
      [scene.fog.near, scene.fog.far] = fog;
      target.dispose();
    }
    const picture = document.createElement("canvas");
    picture.width = width;
    picture.height = height;
    const ink = picture.getContext("2d"), image = ink.createImageData(width, height), stride = width * 4;
    for (let y = 0; y < height; y++) {
      const source = (height - y - 1) * stride;
      image.data.set(pixels.subarray(source, source + stride), y * stride);
    }
    ink.putImageData(image, 0, 0);
    return picture.toDataURL("image/jpeg", .87);
  }
  return { kind: "turtle", scene, clock, turtle, breath, eye, fit, follow, place, project, part, photo, lightOn,
    hideCamera: () => hideHandCamera(captain),
    onScreen: (p, y) => onScreenPlane(p, y) };
}
