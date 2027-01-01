// Through the camera, from the rail: the far sea as the long lens shows it, with the horizon,
// the land far off, the late light, one dolphin's back and fin going by, and the leap.
// The camera is set once for each look. After that it neither turns nor moves nor zooms.
import { T } from "./reef-world.mjs?v=kid77";
import { createDolphin } from "./far-dolphin.mjs?v=kid77";
import { coast, foam as makeFoam, light, surface, vec } from "./far-sea.mjs?v=kid77";
import { afternoonSky } from "./far-light.mjs?v=kid77";
import { jumpSpray } from "./far-splash.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";
import { LEAP, LOOK, leapPose } from "./far-deck-rules.mjs?v=kid77";

const RANGE = 64, EYE = [0, 3.13, -2.72], DEPTH = -.66;
const FIN_PHOTO = [420, 252], LEAP_WIDE = 420;
const { clamp } = T.MathUtils;
const coolHaze = new T.Color(paint.sky), warmHaze = new T.Color("#dbbda6");
// The school leaps one after another, each a little farther off.
const SCHOOL = { slot: [-.84, .5, -1.16, 1.18, -.15, 1.37], height: [1.37, 3.69, 2.61, 1.68, 3.22, 2.24],
  lag: [.12, .32, .46, .66, 1.07, 1.42], length: [1.63, 1.98, 1.72, 1.81, 1.64, 1.75], off: [3, 6.5, 10, 13.5, 16, 18] };
// The leap is steep, so that it begins and ends inside the picture, and the body leans toward
// the eye, so that the back and both flukes show.
const BEADS = 28, STEEP = .9, LEAN = .4;

export function lensSea({ renderer, keep }) {
  const scene = new T.Scene();
  light(scene);
  coast(scene);
  const clock = surface(scene, false), sky = afternoonSky(scene);
  const dolphins = Array.from({ length: 6 }, (_, i) => {
    const animal = keep(createDolphin(T, { fin: i, tone: .24 + i * .085, scale: i === 4 ? .83 : .94 + i * .023 }));
    animal.root.visible = false;
    scene.add(animal.root);
    return animal;
  });
  const foam = makeFoam(scene, 9), spray = jumpSpray(scene);
  // Foam along the line where a back meets the water, on the side toward the eye.
  const bead = new T.InstancedMesh(new T.IcosahedronGeometry(.036, 1), new T.MeshBasicMaterial({ color: paint.foam }), BEADS);
  const pivot = new T.Object3D();
  bead.frustumCulled = false;
  bead.visible = false;
  scene.add(bead);
  const screen = new T.PerspectiveCamera(10, 1, .12, 740), print = new T.PerspectiveCamera(3, 5 / 3, .12, 740);
  const point = vec(), spot = vec();
  // The middle of the look on the water, the way to the right of the screen, and the way off.
  const at = { bearing: 0, x: 0, z: 0, rx: 1, rz: 0, fx: 0, fz: -1 };
  let warm = 0, sun = -.1;
  const place = (along, y = 0, off = 0, out = spot) => out.set(at.x + at.rx * along + at.fx * off, y, at.z + at.rz * along + at.fz * off);
  const turned = sign => -at.bearing + (sign > 0 ? 0 : Math.PI);

  function fit(width, height) {
    screen.aspect = width / Math.max(height, 1);
    screen.updateProjectionMatrix();
  }
  // Set once when the camera is raised. Nothing else moves this camera.
  function look({ bearing, lens, tilt }) {
    Object.assign(at, { bearing, x: Math.sin(bearing) * RANGE, z: -Math.cos(bearing) * RANGE,
      rx: Math.cos(bearing), rz: Math.sin(bearing), fx: Math.sin(bearing), fz: -Math.cos(bearing) });
    screen.position.set(...EYE);
    screen.fov = lens;
    screen.lookAt(at.x, tilt, at.z);
    screen.updateProjectionMatrix();
    screen.updateMatrixWorld();
    still();
  }
  // The late light and the sun's path on the water. Colour only: the view stays where it is.
  function light_(value, bearing = sun, camera = screen) {
    warm = value;
    sun = bearing;
    clock.warm.value = value;
    clock.sun.value = Math.tan(bearing);
    sky(camera, value, bearing);
    scene.fog.color.copy(coolHaze).lerp(warmHaze, value);
    scene.fog.near = 67;
    scene.fog.far = 175;
  }
  function fringe(along, span, time, strength) {
    bead.visible = strength > .03;
    if (!bead.visible) return;
    for (let i = 0; i < BEADS; i++) {
      const k = (i + .5) / BEADS * 2 - 1, age = (time * 1.1 + i * .37) % 1, swell = Math.sin(Math.PI * age);
      place(along + k * span + .05 * Math.sin(i * 7.1), .012 + .03 * swell, -.08 - .19 * (1 - k * k), pivot.position);
      pivot.scale.setScalar(strength * (.3 + .7 * swell) * (.55 + (i % 3) * .3));
      pivot.updateMatrix();
      bead.setMatrixAt(i, pivot.matrix);
    }
    bead.instanceMatrix.needsUpdate = true;
  }
  function still() {
    bead.visible = false;
    for (const animal of dolphins) animal.root.visible = false;
    for (let i = 0; i < 9; i++) foam(i, 0, 0, 0, 0);
    for (let i = 0; i < 8; i++) spray.fixed(i, 0, 0, -1);
    spray.dripping(0, 0, 0, 0, 1);
  }

  // One dolphin's back and fin going across the middle: the back comes out arched, slides
  // forward and goes under. Two others of the school keep behind it and come up with it, less
  // far, so that no fin is out while the one to photograph is under. `lift` holds the one
  // photographed up in the middle of the picture.
  function swim(id, pose, time, dt, lift = 0) {
    const rise = Math.max(pose.rise, lift);
    dolphins.forEach((animal, i) => {
      const extra = (i - id + 6) % 6, lead = i === id;
      animal.root.visible = lead || extra < 3;
      foam(i, 0, 0, time, 0);
      if (!animal.root.visible) return;
      const breath = lead ? rise : pose.rise * (extra === 1 ? .8 : .6);
      const along = lead ? pose.x * (1 - lift) : pose.x * .5 + (extra === 1 ? -1.5 : 1.3) * pose.way;
      const p = place(along, DEPTH + (lead ? LOOK.back : .4) * breath, lead ? 0 : 2.6 * extra);
      animal.root.position.copy(p);
      animal.root.rotation.y = turned(pose.way) + .074;
      animal.update(time + i * .3, dt, { speed: .67, pitch: lead ? pose.pitch * (1 - lift) : .05 * Math.sin(time * 1.9 + i),
        leap: LOOK.arch, roll: LOOK.roll });
      // The water stirs before the back comes through it, and foams along it while it is out.
      if (lead) {
        if (pose.time < 0 && !lift) foam(i, p.x, p.z, time + i * .31, .42, true);
        fringe(along, .95, time, Math.min(1, rise * 1.5));
      }
    });
    return dolphins[id].root.position;
  }
  // The one that leaps: the boil before it, the arc, the splash after. All of it inside the picture.
  function leapPlace(jump, u = jump.u) {
    const sign = jump.attempt % 2 ? -1 : 1, height = Math.sin(Math.PI * u);
    return { sign, height, pitch: Math.cos(Math.PI * u), y: -.39 + height * LEAP.height,
      along: (u - .5) * LEAP.travel * sign, off: .54 * (u - .5) };
  }
  function leap(jump, time, dt) {
    const first = dolphins[0], pose = leapPlace(jump), { sign } = pose, half = LEAP.travel / 2;
    first.root.position.copy(place(pose.along, pose.y, pose.off));
    first.root.rotation.y = turned(sign) + .04;
    first.update(time, dt, { speed: .97, pitch: pose.pitch * STEEP, leap: pose.height, roll: LEAN });
    first.root.visible = jump.time > -.05 && jump.time <= LEAP.length;
    bead.visible = false;
    for (let i = 1; i < 6; i++) {
      dolphins[i].root.visible = false;
      foam(i, 0, 0, time, 0);
    }
    foam(0, 0, 0, time, 0);
    const from = place(-half * sign, 0, 0, point), wake = jump.time < 0 ? -half - .1 + jump.time * .2 : pose.along * sign;
    place(wake * sign);
    foam(6, spot.x, spot.z, time * 1.41, jump.time < .29 ? .88 : .12, jump.time >= 0);
    spray.fixed(0, from.x + at.rx * .3 * sign, from.z + at.rz * .3 * sign, jump.time, .94);
    place(half * sign);
    foam(7, spot.x, spot.z, time * 1.62, Math.max(0, 1.21 - (jump.time - LEAP.length) * .92) * Number(jump.time > LEAP.length), true);
    spray.fixed(1, spot.x, spot.z, jump.time - LEAP.length, 1.22);
    const body = first.root.position;
    spray.dripping(body.x, body.y, body.z, jump.u, sign);
  }
  function school(after, sign, dt) {
    spray.dripping(0, 0, 0, 0, sign);
    for (let i = 0; i < 9; i++) foam(i, 0, 0, after, 0);
    bead.visible = false;
    for (let i = 0; i < 6; i++) {
      const animal = dolphins[i], along = clamp((after - SCHOOL.lag[i]) / SCHOOL.length[i], 0, 1), crest = Math.sin(Math.PI * along);
      const slot = SCHOOL.slot[i] * LOOK.school, travel = slot + sign * (along - .5) * .5;
      animal.root.visible = along > 0 && along < 1;
      animal.root.position.copy(place(travel, -.31 + crest * SCHOOL.height[i], SCHOOL.off[i]));
      animal.root.rotation.y = turned(sign) + .06;
      animal.update(after + i * .13, dt, { speed: .89, pitch: Math.cos(Math.PI * along) * .7, leap: crest, roll: LEAN });
      place(slot + (along > .92 ? 1 : -1) * sign * .35, 0, SCHOOL.off[i]);
      spray.fixed(i, spot.x, spot.z, after - SCHOOL.lag[i] - (along > .92 ? SCHOOL.length[i] : 0), .77 + (i % 3) * .16);
    }
  }

  // A print of the same sea: through a longer lens still, or as the screen has it.
  function shoot([width, height], camera = print) {
    if (camera === print) {
      print.aspect = width / height;
      print.updateProjectionMatrix();
      print.updateMatrixWorld();
    }
    const target = new T.WebGLRenderTarget(width, height);
    target.texture.colorSpace = T.SRGBColorSpace;
    const pixels = new Uint8Array(width * height * 4), before = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } catch {
      return null;
    } finally {
      renderer.setRenderTarget(before);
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
  // The fin of one dolphin, large and from the side, its nose always to the right, so that
  // three prints can be laid side by side.
  function finPhoto(id, time) {
    const shown = dolphins.map(animal => [animal.root, animal.root.visible, animal.root.position.clone(), animal.root.rotation.y]);
    const animal = dolphins[id], root = animal.root;
    for (const other of dolphins) other.root.visible = other === animal;
    root.position.copy(place(0, DEPTH + LOOK.back));
    root.rotation.y = turned(1) + .074;
    animal.update(time, 0, { speed: .67, pitch: 0, leap: LOOK.arch, roll: LOOK.roll });
    fringe(0, .95, time, 1);
    root.updateMatrixWorld(true);
    const fin = animal.points.fin.getWorldPosition(point);
    print.position.set(...EYE);
    print.fov = LOOK.finPrint;
    print.lookAt(fin.x - at.rx * .12, fin.y - .13, fin.z - at.rz * .12);
    sky(print, warm, sun);
    const picture = shoot(FIN_PHOTO);
    for (const [node, visible, position, turn] of shown) {
      node.visible = visible;
      node.position.copy(position);
      node.rotation.y = turn;
    }
    return picture;
  }
  // The leap at its height, with the low sun and its path on the water behind: the picture on
  // the screen, upright as the notebook's page keeps it.
  function leapPhoto(jump, time) {
    const first = dolphins[0], u = leapPose(jump.u), pose = leapPlace(jump, u), body = place(pose.along, pose.y, pose.off);
    const was = [first.root.position.clone(), first.root.visible], glow = warm;
    first.root.position.copy(body);
    first.root.rotation.y = turned(pose.sign) + .04;
    first.root.visible = true;
    first.update(time, 0, { speed: .97, pitch: pose.pitch * STEEP, leap: pose.height, roll: LEAN });
    spray.dripping(body.x, body.y, body.z, u, pose.sign);
    light_(Math.max(glow, .9), sun);
    const picture = shoot([LEAP_WIDE, Math.min(1000, Math.round(LEAP_WIDE / screen.aspect))], screen);
    light_(glow);
    first.root.position.copy(was[0]);
    first.root.visible = was[1];
    return picture;
  }
  function project(pos) {
    const p = point.copy(pos).project(screen);
    return { x: p.x, y: p.y };
  }
  function finPoint(id, pose) {
    if (!pose.up) return place(pose.x, 0, 0);
    const fin = dolphins[id].finTip.getWorldPosition(spot);
    fin.y = Math.max(0, fin.y);
    return fin;
  }

  function leapPoints(jump) {
    if (!jump.air) {
      const sign = jump.attempt % 2 ? -1 : 1, half = LEAP.travel / 2;
      const along = jump.time < 0 ? (-half - .1 + jump.time * .2) * sign : half * sign;
      return [project(place(along, 0))];
    }
    return dolphins[0].outline.map(mark => {
      const at = mark.getWorldPosition(spot);
      at.y = Math.max(0, at.y);
      return project(at);
    });
  }

  return { scene, screen, clock, dolphins, fit, look, light: light_, still, swim, leap, school, finPhoto, leapPhoto, project, finPoint, leapPoints };
}
