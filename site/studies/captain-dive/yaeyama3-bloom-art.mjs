// Close to the reef at night. All the pieces see the same pool of light in the one pass.
import { T } from "./yaeyama-hands-stage.mjs?v=kid66";
import { LOOK, colour, fitted, pieces, put, rough } from "./yaeyama-hands-shapes.mjs?v=kid66";
import { mix, seed, smooth } from "./yaeyama-hands-rules.mjs?v=kid66";
import { feeding, HOLES, LIVING, RESTING } from "./yaeyama3-hands-rules.mjs?v=kid66";
import { paint } from "./palette.mjs?v=kid66";

const point = (x, y, z) => new T.Vector3(x, y, z);
const sea = paint.okinawa, shell = LOOK.rock;
const { sin, cos, PI } = Math;

export function night(stage) {
  const { scene } = stage;
  const pool = { value: new T.Vector4() }, moon = { value: colour(paint.tank.rock[0]) }, amber = { value: colour(paint.butter) };
  const tint = material => {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { pool, moon, amber });
      shader.fragmentShader = "uniform vec4 pool; uniform vec3 moon, amber;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
        float r = length(gl_FragCoord.xy - pool.xy) / pool.z;
        float beam = 1. - smoothstep(.39, 1., r);
        float haze = 1. - smoothstep(.2, 1.42, r);
        vec3 blue = outgoingLight * moon * vec3(.95, 1.18, 1.41) + moon * .12;
        vec3 gold = outgoingLight * mix(vec3(1.), amber, .36) + amber * .047;
        outgoingLight = mix(blue, gold, beam * .76 + haze * .24) + amber * (.043 * haze + .044 * beam);
        outgoingLight += amber * .095 * (1.-smoothstep(0.,.44,length(gl_FragCoord.xy - pool.xy + vec2(0.,pool.z*.48)) / pool.z));
        outgoingLight = mix(moon * .22, outgoingLight, pool.w);
        #include <opaque_fragment>`);
    };
  };
  scene.traverse(o => { if (o.material) tint(o.material); });
  stage.light(sea.sky, sea.bounce, sea.sun, [-4, 4, 8]);
  const metal = pieces();
  metal.add(new T.TorusGeometry(.136, .027, 6, 18), paint.buoy.ring, put(0, .239, 0));
  for (const side of [-1, 1]) {
    metal.add(new T.CylinderGeometry(.231, .202, .07, 12), paint.dinghy.motor, put(0, side * .168, 0));
    metal.add(new T.CylinderGeometry(.209, .197, .031, 12), paint.buoy.ring, put(0, side * .129, 0));
    metal.add(new T.CylinderGeometry(.019, .019, .29, 6), paint.dinghy.motorCap, put(side * .178, 0, .103));
  }
  metal.add(new T.CylinderGeometry(.102, .2, .076, 10), paint.dinghy.motorCap, put(0, .232, 0));
  const lamp = metal.mesh(), globe = pieces();
  globe.add(new T.SphereGeometry(.181, 12, 8), (p, c) => c.set(paint.beacon.lamp).lerp(colour(paint.lampRim), smooth(Math.abs(p.y) / .164)));
  globe.add(new T.SphereGeometry(.083, 9, 6), paint.sun, put(0, .006, .132));
  lamp.add(new T.Mesh(globe.geometry(), new T.MeshBasicMaterial({ vertexColors: true })));
  scene.add(lamp);
  return (light, fade, scale) => {
    const p = stage.project(light.x, light.y, 0), k = stage.renderer.getPixelRatio();
    pool.value.set(p.x * k, (stage.size.height - p.y) * k, stage.unit * k * 1.47 * scale, fade);
    lamp.scale.setScalar(scale);
    lamp.position.set(light.x, light.y - .71 * scale, 2.6);
    lamp.visible = fade > .15;
  };
}

export function bottom(scene) {
  const bed = pieces(), soft = colour(sea.water);
  bed.add(new T.PlaneGeometry(22, 20, 45, 44), (p, c) => c.set(paint.abyss).lerp(soft,
    .29 + .14 * sin(2 * p.y + 1.5 * sin(p.x * 1.9)) + .08 * sin(p.y * 7 + 2 * sin(p.x * 2.4)) + .22 * seed(Math.round(p.y * 2.2) * 43 + Math.round(p.x * 2))), put(0, 0, -3.6));
  for (let i = 0; i < 96; i++) {
    const a = i * 2.4, r = 2.3 + seed(i * 3.5) * 3.7, s = .07 + .68 * seed(i * 5);
    const x = r * cos(a), y = r * sin(a);
    bed.add(rough(new T.DodecahedronGeometry(s), .15, i), paint.basalt[i % 4], put(x, y, -3.12, i, .6, a, 1.35, .87, .76));
    if (i % 4 === 1) for (let j = 0; j < 6; j++) {
      bed.add(new T.IcosahedronGeometry(.13, 0), paint.tank.kelp[j % 5], put(x + .15 * j, y + .3, -2.21, .49, .23, .92 - .32 * j, .86, 2.4 + seed(j + i) * 3, 1));
    }
  }
  scene.add(bed.mesh());
}

// A tapering limb, with little cups on the sides.
const up = point(0, 1, 0);
function branch(b, from, end, low, high, color, salt) {
  const v = end.clone().sub(from), length = v.length(), axis = v.normalize(), pale = colour(paint.coralTip);
  const matrix = new T.Matrix4().compose(from, new T.Quaternion().setFromUnitVectors(up, axis), point(1, 1, 1));
  const tint = (p, c) => c.set(color).lerp(pale, .39 * smooth((p.z + .36) * 2));
  b.add(new T.CylinderGeometry(high, low, length, 9).translate(0, length / 2, 0), tint, matrix);
  b.add(new T.IcosahedronGeometry(high * 1.1, 1), tint, put(...end.toArray()));
  for (let i = 0; i < length * 9; i++) {
    const u = seed(i + salt), a = i * 2.4, r = mix(low, high, u);
    const p = from.clone().lerp(end, u);
    b.add(new T.IcosahedronGeometry(.037, 0), paint.coralTip, put(p.x + cos(a) * r, p.y, p.z + sin(a) * r));
  }
}

export function garden(scene, wide) {
  const group = new T.Group(), b = pieces(), tips = [], polyps = [];
  const reach = wide ? 1.78 : 1, height = wide ? .61 : 1;
  const at = (x, y, z) => point(x * reach, y * height, z);
  const stem = at(0, -2.48, -1.13);
  branch(b, at(.24, -4.2, -1.6), stem, .6, .39, paint.corals[1], 0);
  branch(b, stem, at(-.11, .15, -.51), .37, .24, paint.corals[3], 0);
  const sites = [[-1.37, .86], [-.1, 1.92], [1.32, 1.05], [1.03, -.74], [-.92, -.99]];
  sites.forEach(([x, y], i) => {
    const p = at(x, y, 0), from = i < 3 ? at(-.08, -.09, -.56) : stem;
    const fork = from.clone().lerp(p, .66);
    fork.y -= .19 + .13 * cos(i * 3);
    fork.x += .16 * sin(i * 2 + .7);
    const hue = paint.corals[[0, 1, 3, 1, 0][i]];
    branch(b, from, fork, .25, .171, hue, i);
    branch(b, fork, p, .166, .125, hue, 3 + i);
    tips.push(p);
    for (let j = 0; j < 3; j++) {
      const a = (j === 1 ? 3.81 : 5.61) + sin(i * 2) * .43;
      const pos = j ? point(p.x + cos(a) * .393, p.y + sin(a) * .393, -.02) : p;
      const size = j ? .58 : 1;
      if (j) branch(b, fork, pos, .117, .083, hue, 11 * i + j);
      b.add(new T.TorusGeometry(.105, .039, 6, 12), paint.coralTip, put(pos.x, pos.y, .08, 0, 0, i, size));
      b.add(new T.IcosahedronGeometry(.086, 1), paint.lamp, put(pos.x, pos.y, .093, 0, 0, 0, size));
      polyps.push({ pos, size });
    }
    for (let j = 0; j < 5; j++) {
      const origin = from.clone().lerp(fork, .18 + j * .145);
      const end = origin.clone().add(point((j % 2 ? 1 : -1) * (.15 + seed(i + j) * .35), .25 + .22 * sin(i * 2 + j), -.09));
      branch(b, origin, end, .1, .066, hue, 12 * j + i);
      if (j % 2) branch(b, end.clone().lerp(origin, .36), end.clone().add(point(-.04, .15, .03)), .068, .049, hue, 37 + j + i);
    }
  });
  group.add(b.mesh());
  const batch = (geo, count) => {
    const mesh = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), count);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const count = polyps.length * 12;
  const arms = batch(new T.CylinderGeometry(.72, 1, 1, 6), count * 2), ends = batch(new T.IcosahedronGeometry(1, 1), count);
  const food = batch(new T.IcosahedronGeometry(1, 0), polyps.length + 55);
  const dummy = new T.Object3D(), v = point(0, 0, 0);
  function segment(i, a, b, radius) {
    dummy.position.copy(a).lerp(b, .5);
    const length = v.subVectors(b, a).length();
    dummy.scale.set(radius, length + .009, radius);
    dummy.quaternion.setFromUnitVectors(up, v.normalize());
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < count; i++) {
    arms.setColorAt(i * 2, colour(paint.coral));
    arms.setColorAt(i * 2 + 1, colour(paint.coralTip));
    ends.setColorAt(i, colour(i % 3 ? paint.paper : paint.butter));
  }
  for (let i = 0; i < food.count; i++) food.setColorAt(i, colour(i < polyps.length ? paint.signal : sea.mist));
  scene.add(group);
  function draw(clock, reduced) {
    const time = reduced ? 0 : clock;
    const base = point(0, 0, 0), mid = base.clone(), end = base.clone();
    polyps.forEach(({ pos, size }, i) => {
      const { open, tuck, approach, size: speck } = feeding(clock, i);
      for (let j = 0; j < 12; j++) {
        const n = i * 12 + j, a = j * PI / 6 + .27 * i + .08 * sin(time * 1.8 + j);
        const spread = size * (.075 + (.214 + .042 * sin(n * 6.71 + time * 2)) * open);
        base.set(pos.x + .072 * size * cos(a), pos.y + .072 * size * sin(a), .102);
        mid.set(pos.x + spread * .74 * cos(a), pos.y + spread * .74 * sin(a), .14 + size * (.087 + tuck * .08));
        end.set(pos.x + spread * cos(a + .09), pos.y + spread * sin(a + .09), .165 + size * (.055 + .144 * tuck + .05 * sin(a + time * 2)));
        segment(n * 2, base, mid, .027 * size);
        segment(n * 2 + 1, mid, end, .021 * size);
        ends.setMatrixAt(n, put(end.x, end.y, end.z, 0, 0, 0, size * (.025 + .016 * open)));
      }
      const dist = (1 - approach) * size;
      food.setMatrixAt(i, put(pos.x + (.19 * sin(time + i) + .26) * dist, pos.y + (.56 + .08 * sin(time + 3 * i)) * dist,
        .37, i, time, 0, .047 * size * speck + .0001));
    });
    for (let i = polyps.length; i < food.count; i++) {
      food.setMatrixAt(i, put(((seed(i) * 10 + time * .16) % 10) - 5, seed(i * 4.7) * 8 - 4 + .16 * sin(i + time), .46,
        i, time, i, .009 + .014 * seed(i * 3.1)));
    }
    for (const mesh of [arms, ends, food]) mesh.instanceMatrix.needsUpdate = true;
  }
  return { group, tips, draw };
}

export function clamRock(scene, make) {
  const group = new T.Group(), b = pieces();
  const slab = new T.CylinderGeometry(1, 1.06, .46, 26, 2).rotateX(PI / 2), pos = slab.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), angle = Math.atan2(y, x);
    const r = .49 + .51 / Math.max(Math.abs(cos(angle)), Math.abs(sin(angle))) + .09 * seed(Math.round(angle * 13 / PI));
    pos.setXYZ(i, x * r * 1.51, y * r * 1.05, pos.getZ(i));
  }
  b.add(slab, (p, c) => c.set(p.z < -.13 ? shell.side : shell.top).multiplyScalar(.86 + seed(Math.round(13 * p.x) + Math.round(p.y * 6)) * .2), put(0, 0, -.24));
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4;
    b.add(new T.CircleGeometry(.026 + seed(i * 4) * .08, 7), shell.moss, put(cos(a) * 1.38, sin(a) * .965, .001));
  }
  const tips = [];
  HOLES.forEach(([x, z], i) => {
    b.add(new T.RingGeometry(.17, .234, 20), shell.side, put(x, -z, .003));
    b.add(new T.CircleGeometry(.18, 20), shell.hole, put(x, -z, .008));
    if (!LIVING.includes(i)) return;
    const body = fitted(make("clam", { young: true, tint: i % 3 }), .51, "x", { floor: false });
    body.position.set(x, -z, .084);
    body.rotation.set(1.33, .22 * sin(i * 2.6), 0);
    body.userData.update(0, { open: RESTING });
    group.add(body);
    tips.push(body.position);
  });
  group.add(b.mesh());
  scene.add(group);
  return { group, tips };
}
