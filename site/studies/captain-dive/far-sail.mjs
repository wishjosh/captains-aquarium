// The mended boat sets out for the far sea. Three still views of one morning: the bow coming
// on with the harbour behind it, the captain at the wheel, and the boat going away into the
// light. The boat stays where it is and the water goes by, so the eye never has to chase it.
import { T } from "./reef-world.mjs?v=kid49";
import { createShip, cross, stations } from "./far-ship.mjs?v=kid49";
import { LandCaptain } from "./harbor-captain.mjs?v=kid49";
import { makeRobot } from "./reef-robot.mjs?v=kid49";
import { makeLighthouse } from "./reef-boat.mjs?v=kid49";
import { meshBuilder, modelMaterial } from "./far-mesh.mjs?v=kid49";
import { SHIP } from "./far-deck-rules.mjs?v=kid49";
import { SAIL, shotAt, viewFor, rideAt } from "./far-sail-rules.mjs?v=kid49";
import { paint as tone, glslRaw } from "./palette.mjs?v=kid49";

const S = SHIP.scale, DECK = SHIP.deck, CELL = 2;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { smoothstep } = T.MathUtils;
// The morning sun stands low, ahead of the boat and a little to starboard.
const SUN = vec(Math.cos(.165) * Math.cos(.36), Math.sin(.165), Math.cos(.165) * Math.sin(.36));

// One swell for the sea and for everything that lies on it. `w` is a place in the water,
// `q` the same place counted from the boat: far from the boat the sea lies flat.
const swell = `
  uniform float age;
  uniform vec2 travel;
  float swell(vec2 w, vec2 q) {
    float calm = 1. - smoothstep(55., 120., length(q));
    float h = .17*sin(dot(w, vec2(.40,.19)) + age*1.5) + .10*sin(dot(w, vec2(-.21,.62)) - age*1.9)
      + .055*sin(dot(w, vec2(.93,-.48)) + age*2.6) + .032*sin(dot(w, vec2(1.7,1.3)) + age*3.1);
    return h*calm;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  vec3 paint(vec3 c) { return pow(c, vec3(2.2)); }`;

function sky(scene) {
  const dome = new T.Mesh(new T.SphereGeometry(1900, 24, 14), new T.ShaderMaterial({
    uniforms: { sun: { value: SUN } }, side: T.BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 sun;
      vec3 paint(vec3 c) { return pow(c, vec3(2.2)); }
      void main() {
        vec3 d = normalize(ray);
        float up = max(d.y, 0.);
        // Towards the sun the low sky is warm; away from it the blue is clear and deep.
        float side = clamp(.5 + .5*dot(normalize(d.xz + 1e-5), normalize(sun.xz)), 0., 1.);
        float warm = pow(side, 16.);
        vec3 low = mix(paint(${glslRaw(tone.sky)}), paint(vec3(1.,.86,.62)), warm*.75);
        vec3 mid = paint(${glslRaw(tone.far.skyMid)});
        vec3 high = paint(${glslRaw(tone.far.zenith)});
        vec3 color = mix(low, mid, smoothstep(0., mix(.17,.12,warm), up));
        color = mix(color, high, smoothstep(.14,.62,up));
        float r = length(d - sun);
        color += paint(vec3(1.,.80,.45)) * (exp(-r*15.)*.6 + exp(-r*5.)*.11);
        color = mix(color, vec3(1.,.97,.86), 1. - smoothstep(.027,.032,r));
        if (d.y < 0.) color = mix(low, paint(${glslRaw(tone.mist)}), smoothstep(0.,-.03,d.y));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  return dome;
}

// The sea in broad flat faces, as the rocks and the boats of this game are made. The faces
// travel with the water, so the boat is seen to go through them.
function water(scene, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform vec2 shift;
      varying vec3 p;
      ${swell}
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        vec2 id = floor((position.xz + shift)/${CELL}. + .5);
        world.xz += (vec2(hash(id), hash(id + 17.3)) - .5) * ${CELL}. * .6 * step(abs(position.y), .01);
        world.y += swell(world.xz + travel, world.xz);
        p = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 sun;
      uniform vec2 travel;
      varying vec3 p;
      vec3 paint(vec3 c) { return pow(c, vec3(2.2)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      // One angular glint to a cell of the water, in some of the cells.
      float glint(vec2 w, vec2 size, float amount) {
        vec2 g = w / size;
        g.y += .5*floor(g.x);
        vec2 id = floor(g), f = fract(g) - .5;
        return step(abs(f.x)*1.1 + abs(f.y)*1.5, .16 + .34*hash(id + 3.1)) * step(hash(id) + .001, amount);
      }
      void main() {
        vec3 n = normalize(cross(dFdx(p), dFdy(p)));
        if (n.y < 0.) n = -n;
        vec3 v = normalize(cameraPosition - p);
        float far = length(cameraPosition.xz - p.xz);
        vec2 sunward = normalize(sun.xz);
        // A face that leans to the sun is lit, one that leans away is the deep blue.
        float lean = clamp(dot(n.xz, sunward)*5.5, -1., 1.);
        vec3 color = mix(paint(${glslRaw(tone.beds[2][1])}), paint(${glslRaw(tone.deep)}), smoothstep(0.,1.,-lean));
        color = mix(color, paint(${glslRaw(tone.surface)}), smoothstep(0.,1.,lean));
        // The sky lies on the water where it is seen at a low angle.
        float glance = pow(1. - max(dot(n,v),0.), 4.);
        float side = pow(clamp(.5 + .5*dot(-normalize(v.xz + 1e-5), sunward), 0., 1.), 44.);
        color = mix(color, paint(${glslRaw(tone.mist)}), glance*.42);
        // Whole faces flash where they throw the sun back at the eye.
        float flash = max(dot(reflect(-v,n), sun), 0.);
        color += paint(vec3(1.,.90,.66)) * smoothstep(.992,.999,flash)*.9;
        // Far off the faces are too small to see: the sea pales into the morning, and the
        // sun's road is many separate glints, not one white patch.
        float haze = smoothstep(200.,1500.,far);
        color = mix(color, paint(${glslRaw(tone.sky)}), haze*.8);
        color += paint(vec3(1.,.74,.42)) * side * haze * .34;
        float road = smoothstep(.972,.9996, max(dot(reflect(-v, vec3(0.,1.,0.)), sun), 0.)) * smoothstep(70.,160.,far);
        vec2 w = p.xz + travel;
        color = mix(color, paint(vec3(1.,.95,.80)), max(glint(w, vec2(34.,11.), road*.62), glint(w + 51.7, vec2(13.,5.), road*.4*(1. - smoothstep(180.,420.,far)))));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const count = 140, points = [], index = [], row = count + 1;
  for (let j = 0; j <= count; j++) for (let i = 0; i <= count; i++) points.push((i - count / 2) * CELL, 0, (j - count / 2) * CELL);
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    if ((i + j) % 2) index.push(a, c, b, b, c, d); else index.push(a, c, d, a, d, b);
  }
  const near = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(points, 3)).setIndex(index), material);
  near.frustumCulled = false;
  // Beyond the faces the same water lies flat, a little lower, out to the sky.
  const flat = new T.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2).translate(0, -.5, 0);
  const wide = new T.Mesh(flat, material);
  wide.frustumCulled = false;
  scene.add(wide, near);
  return near;
}

// Half the boat's width where the planks meet the water, at a place along it (bow is +x).
const widthAt = y => {
  for (let i = 1; i < cross.length; i++) {
    const [w0, y0] = cross[i - 1], [w1, y1] = cross[i];
    if (y <= y1) return w0 + (w1 - w0) * Math.max(0, y - y0) / (y1 - y0);
  }
  return 1;
};
const waterlinePoints = stations.map(([x, beam, rise, rake]) => {
  const width = widthAt(-rise);
  return [(x + rake * (1 - width)) * S, beam * width * S];
});
function beamAt(x) {
  for (let i = 1; i < waterlinePoints.length; i++) {
    const [x0, z0] = waterlinePoints[i - 1], [x1, z1] = waterlinePoints[i];
    if (x <= x1) return z0 + (z1 - z0) * Math.max(0, x - x0) / (x1 - x0);
  }
  return 0;
}
const BOW = waterlinePoints.at(-1)[0], STERN = waterlinePoints[0][0];

// Foam on the water: thrown off by the bow in two long arms, pressed along the planks, and
// churned white in the lane the screw leaves. It stays in the water where the boat left it.
function wash(scene, uniforms) {
  const points = [], along = [], index = [], across = 20, steps = 70;
  for (let i = 0; i <= steps; i++) {
    const s = -2 + 190 * (i / steps) ** 1.7, half = 3.4 + Math.max(0, s) * .36;
    for (let j = 0; j <= across; j++) {
      points.push(BOW - s, 0, (j / across * 2 - 1) * half);
      along.push(s);
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < across; j++) {
    const a = i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  const geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(points, 3))
    .setAttribute("along", new T.Float32BufferAttribute(along, 1)).setIndex(index);
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `
      attribute float along;
      varying vec3 p;
      varying float s;
      ${swell}
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        world.y += swell(world.xz + travel, world.xz) + .09;
        p = world.xyz;
        s = along;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 p;
      varying float s;
      uniform float length_;
      ${swell}
      void main() {
        vec2 w = p.xz + travel;
        float z = abs(p.z), aft = s - length_;
        // The boat's own width here, roughly: full amidships, drawn in at the stern.
        float beam = 4.*smoothstep(0.,11.,s) * (1. - .34*smoothstep(length_*.62, length_, s)) * step(aft, 0.);
        float arm = 1. + s*.27, armWide = 1.2 + s*.03;
        float arms = (1. - smoothstep(armWide*.35, armWide, abs(z - arm))) * exp(-max(0., s - 6.)/46.);
        float side = (1. - smoothstep(.2, 2.3, z - beam)) * step(aft, 0.) * smoothstep(1., 8., s) * .8;
        float laneWide = 2.9 + max(0., aft)*.05;
        float lane = (1. - smoothstep(laneWide*.5, laneWide, z)) * smoothstep(-1.5, 1.5, aft) * exp(-max(0., aft)/52.);
        float between = (1. - smoothstep(arm*.6, arm, z)) * exp(-s/38.) * .28;
        float thick = clamp(max(max(arms*.92, side), max(lane*.97, between)), 0., 1.);
        // No smooth sheet: broken patches of pale sky blue, and lumps of white on them.
        vec2 g1 = vec2(w.x*.30 + w.y*.11, w.y*.47 - w.x*.08);
        vec2 id1 = floor(g1), f1 = fract(g1) - .5;
        float open = hash(id1)*.72;
        float pale = step(abs(f1.x)*.92 + abs(f1.y)*1.1 + f1.x*f1.y*.8, .3 + .36*hash(id1 + 2.3)) * smoothstep(open, open + .06, thick);
        vec2 g = vec2(w.x*.5 + w.y*.17, w.y*.74 - w.x*.12);
        vec2 id = floor(g), f = fract(g) - .5;
        float pick = .12 + hash(id)*.8;
        float fleck = step(abs(f.x)*.8 + abs(f.y)*1.05 + f.x*f.y*.6, .2 + .3*hash(id + 7.7)) * smoothstep(pick, pick + .06, thick);
        vec2 g2 = vec2(w.x*1.5 - w.y*.5, w.y*2.1 + w.x*.4);
        vec2 f2 = fract(g2) - .5;
        float crumb = step(abs(f2.x) + abs(f2.y), .3) * step(hash(floor(g2)) + .35, max(lane, side)*1.1);
        float white = max(fleck, crumb);
        vec3 color = mix(paint(${glslRaw(tone.cloud)}), vec3(1.), white);
        gl_FragColor = vec4(color, max(pale*.9, white));
        #include <colorspace_fragment>
      }`,
  }));
  mesh.material.uniforms.length_ = { value: BOW - STERN };
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
}

// White water in lumps: broad-faced clods of foam that are born at one end of a line, ride
// along it with the water and break up. Two colours only: white, and a pale sky blue.
const chance = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
function foam(scene, count, place) {
  const material = new T.MeshLambertMaterial({ flatShading: true, emissive: tone.far.foamGlow, emissiveIntensity: .45 });
  const lumps = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), material, count);
  lumps.frustumCulled = false;
  const tones = [new T.Color("#ffffff"), new T.Color("#ffffff"), new T.Color(tone.cloud)];
  for (let i = 0; i < count; i++) lumps.setColorAt(i, tones[i % 3]);
  scene.add(lumps);
  const pivot = new T.Object3D(), spot = { x: 0, y: 0, z: 0, size: 0 };
  return state => {
    for (let i = 0; i < count; i++) {
      place(i, state, spot);
      pivot.position.set(spot.x, spot.y, spot.z);
      pivot.scale.set(spot.size * 1.25, spot.size * .72, spot.size);
      pivot.rotation.set(i * 1.7, i * 2.3 + state.age * (i % 2 ? 1.3 : -1.1), i * .9);
      pivot.updateMatrix();
      lumps.setMatrixAt(i, pivot.matrix);
    }
    lumps.instanceMatrix.needsUpdate = true;
  };
}

// Jeju behind the boat: one broad mountain with gentle sides, small cones on its slopes,
// a dark basalt mole and the red and white lighthouse of the first sea at its end.
function land(scene) {
  const root = new T.Group(), b = meshBuilder(T);
  const haze = new T.Color(tone.sky);
  const shade = (color, amount) => "#" + new T.Color(color).lerp(haze, amount).getHexString();
  const cones = [[.7, .46, .085, .07], [2.2, .55, .07, .06], [3.6, .38, .06, .055], [5.2, .6, .08, .07], [4.4, .78, .05, .05], [1.3, .8, .055, .05]];
  const rings = 26, spokes = 44, W = 222, H = 33, D = 130;
  const point = (i, j) => {
    const u = i / rings, a = j / spokes * 2 * Math.PI;
    const r = u * (1 + .09 * Math.sin(3 * a + 1.1) + .05 * Math.sin(7 * a + .4));
    let h = Math.min(.96, .55 * Math.cos(Math.min(u, 1) * Math.PI / 2) ** 1.5 + .45 * Math.exp(-((u / .4) ** 2)));
    h *= 1 + .05 * Math.sin(a * 5 + u * 9) + .035 * Math.sin(a * 11 + u * 23);
    for (const [ca, cu, ch, cw] of cones) h += ch * Math.exp(-((Math.hypot(r * Math.cos(a) - cu * Math.cos(ca), r * Math.sin(a) - cu * Math.sin(ca)) / cw) ** 2));
    return [r * Math.cos(a) * W, u >= 1 ? -1 : h * H, r * Math.sin(a) * D];
  };
  const greens = tone.far.island;
  for (let i = 0; i < rings; i++) for (let j = 0; j < spokes; j++) {
    const a = point(i, j), c = point(i, j + 1), d = point(i + 1, j + 1), e = point(i + 1, j);
    const high = Math.min(5, Math.floor((a[1] + d[1]) / 2 / H * 6.4)), near = i > rings - 3 ? tone.far.islandFoot : greens[high];
    if (i === 0) b.triangle(a, d, e, shade(near, .42));
    else { b.triangle(a, c, d, shade(near, .42)); b.triangle(a, d, e, shade(greens[Math.min(5, high + (j % 2))], .46)); }
  }
  const mountain = new T.Mesh(b.finish(), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }));
  mountain.position.set(-1150, 0, -300);
  root.add(mountain);

  // The mole the boat has just cleared, on the port hand, running back to the shore.
  const list = [];
  for (let i = 0; i < 46; i++) {
    const u = i / 45, wobble = Math.sin(i * 12.9898) * 43758.5453, r = wobble - Math.floor(wobble);
    list.push([-168 - u * 150 + (r - .5) * 5, .4 + r * 1.6, -30 - u * 120 + ((r * 7) % 1 - .5) * 7, 4.6 + r * 3.4, 2.6 + ((r * 3) % 1) * 2.2, 4.4 + ((r * 5) % 1) * 3]);
  }
  for (let i = 0; i < 9; i++) list.push([-158 - i * 4.5 + (i % 3) * 2, .3, -20 - (i % 4) * 4.5 + i, 3.2 + (i % 3), 1.8 + (i % 2), 3 + (i % 4) * .6]);
  // A few low rocks on the other hand, where the other arm of the harbour ends.
  for (let i = 0; i < 12; i++) list.push([-190 - i * 13, .2, 46 + i * 11 + (i % 3) * 4, 4 + (i % 3) * 1.6, 1.6 + (i % 2) * 1.3, 4 + (i % 4)]);
  const stones = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ flatShading: true }), list.length);
  const pivot = new T.Object3D(), foam = meshBuilder(T);
  list.forEach(([x, y, z, sx, sy, sz], i) => {
    pivot.position.set(x, y, z);
    pivot.scale.set(sx, sy, sz);
    pivot.rotation.set(i * .21, i * 1.7, i * .54);
    pivot.updateMatrix();
    stones.setMatrixAt(i, pivot.matrix);
    stones.setColorAt(i, new T.Color(tone.shore[i % 4]));
    // White water where the swell meets the stones.
    const ring = 7, rx = sx * 1.12, rz = sz * 1.12;
    for (let k = 0; k < ring; k++) {
      const a0 = k / ring * 2 * Math.PI + i, a1 = (k + 1) / ring * 2 * Math.PI + i;
      foam.triangle([x, .12, z], [x + Math.cos(a1) * rx, .12, z + Math.sin(a1) * rz], [x + Math.cos(a0) * rx, .12, z + Math.sin(a0) * rz], tone.foam);
    }
  });
  root.add(stones);
  const surf = new T.Mesh(foam.finish(), new T.MeshBasicMaterial({ color: tone.foam, transparent: true, opacity: .8, depthWrite: false }));
  surf.renderOrder = 1;
  root.add(surf);
  const light = new T.Group();
  makeLighthouse(light);
  const tower = light.children[0];
  tower.position.set(-168, 2.2, -29);
  tower.scale.setScalar(3.1);
  root.add(light);
  scene.add(root);
  return root;
}

// Simple clouds in broad faces, lit warm on the side of the sun.
function clouds(scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: "#c3d8ee", emissiveIntensity: .3 });
  const puff = new T.IcosahedronGeometry(1, 1), all = meshBuilder(T);
  // [bearing from the bow towards starboard, height above the sea's edge, size]
  const places = [[14, 13, 1.1], [-6, 21, .8], [38, 9, 1.3], [-28, 11, 1], [64, 16, .9], [-62, 18, 1.1], [100, 12, 1.2], [-104, 10, 1],
    [171, 12, 1.25], [196, 18, .85], [214, 9.5, 1.1], [150, 20, .9], [236, 15, 1], [128, 8, 1.1], [187, 7.2, .5], [199.5, 6.3, .42]];
  places.forEach(([bearing, height, size], n) => {
    const cloud = new T.Group(), a = bearing * Math.PI / 180, e = height * Math.PI / 180, far = 1500;
    const parts = [[0, 0, 1], [-1.15, -.12, .72], [1.2, -.1, .78], [.45, .38, .7], [-.5, .3, .6], [2.1, -.28, .5], [-2, -.3, .46]];
    parts.slice(0, 5 + n % 3).forEach(([x, y, r], k) => {
      const part = new T.Object3D();
      part.position.set(x * 62, y * 62 + (k % 2) * 5, (k % 3 - 1) * 14);
      part.scale.set(r * 74, r * 40, r * 46);
      part.rotation.set(k * 1.3, k * 2.1 + n, 0);
      cloud.add(part);
    });
    cloud.position.set(Math.cos(e) * Math.cos(a) * far, Math.sin(e) * far, Math.cos(e) * Math.sin(a) * far);
    cloud.scale.setScalar(size);
    cloud.lookAt(0, cloud.position.y * .6, 0);
    // All the clouds go into one mesh: one drawing for the whole sky.
    cloud.updateMatrixWorld(true);
    for (const part of cloud.children) all.part(puff.clone().applyMatrix4(part.matrixWorld), "#ffffff");
  });
  puff.dispose();
  const mesh = new T.Mesh(all.finish(), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
}

// Gulls: large, clear and white, wings held up in a shallow M so that they read from any side.
// Each view has its own two or three, placed where that view looks: [x, y, z] beside the boat.
const GULLS = [
  [[-92, 25, -31], [-70, 31, -9], [-118, 21, -44]],
  [[-60, 40, -60], [-80, 44, -70], [-100, 38, -90]],
  [[45, 25, 4], [70, 21.5, 30], [22, 27, 0]],
];
const COURSE = [-.95, .9, .85];
function gulls(scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, emissive: "#b9cfdf", emissiveIntensity: .4 });
  const white = "#ffffff", grey = "#e3ebf2", dark = "#3d4856", beak = "#f2b23a";
  const birds = [0, 1.7, 3.1].map((phase, n) => {
    const root = new T.Group(), body = meshBuilder(T);
    const nose = [.78, 0, 0], tail = [-.84, .03, 0], top = [.05, .27, 0], belly = [.05, -.24, 0];
    for (const side of [-1, 1]) {
      const flank = [.05, 0, .27 * side];
      body.triangle(nose, top, flank, white);
      body.triangle(nose, flank, belly, white);
      body.triangle(top, tail, flank, white);
      body.triangle(flank, tail, belly, grey);
    }
    body.triangle(nose, [1, -.04, 0], [.74, -.07, .05], beak);
    body.triangle(nose, [.74, -.07, -.05], [1, -.04, 0], beak);
    root.add(new T.Mesh(body.finish(), material));
    const wings = [-1, 1].map(side => {
      const inner = new T.Group(), outer = new T.Group(), a = meshBuilder(T), o = meshBuilder(T);
      a.quad([.42, 0, 0], [.4, 0, .9 * side], [-.34, 0, .9 * side], [-.42, 0, 0], white);
      o.triangle([.4, 0, 0], [.14, 0, .7 * side], [-.34, 0, 0], white);
      o.triangle([.14, 0, .7 * side], [-.16, 0, .62 * side], [-.34, 0, 0], grey);
      o.triangle([.14, 0, .7 * side], [-.04, 0, 1.08 * side], [-.16, 0, .62 * side], dark);
      inner.add(new T.Mesh(a.finish(), material));
      outer.add(new T.Mesh(o.finish(), material));
      outer.position.z = .9 * side;
      inner.position.set(0, .08, .12 * side);
      inner.add(outer);
      root.add(inner);
      return { inner, outer, side };
    });
    root.scale.setScalar(n === 2 ? 3.7 : 3.2);
    scene.add(root);
    return { root, wings, phase };
  });
  return (index, age) => {
    birds.forEach((bird, n) => {
      const [x, y, z] = GULLS[index][n], beat = Math.sin(age * 4.4 + bird.phase);
      // They cross the view at a slant, leaning into it, so the whole wing is seen.
      const yaw = COURSE[index] + (n - 1) * .22, go = 2.4 * (age % 20);
      bird.root.position.set(x + Math.cos(yaw) * go, y + .5 * Math.sin(age * 1.1 + bird.phase), z - Math.sin(yaw) * go);
      bird.root.rotation.set(-Math.sign(COURSE[index]) * .5, yaw, .06);
      for (const { inner, outer, side } of bird.wings) {
        inner.rotation.x = -side * (.42 + beat * .4);
        outer.rotation.x = side * (.62 + Math.sin(age * 4.4 + bird.phase - .9) * .34);
      }
    });
  };
}

// Added to the mended boat for this morning only: a wheel on its stand, a perch, and a pennant.
const WHEEL = { x: .82 * S, y: DECK + .98, r: .45 };
const PERCH = .7;
function fittings(boat) {
  const b = meshBuilder(T), oak = "#af7349", dark = "#79462e", brass = "#efbc62", teal = "#15565f";
  const box = (x, y, z, length, height, width, color) => b.part(new T.BoxGeometry(length, height, width).translate(x, y, z), color);
  const stand = WHEEL.x + .34;
  box(stand, DECK + .46, 0, .34, .92, .5, oak);
  box(stand, DECK + .96, 0, .44, .1, .6, dark);
  box(stand, DECK + .06, 0, .5, .12, .66, dark);
  b.part(new T.CylinderGeometry(.06, .06, .34, 6).rotateZ(Math.PI / 2).translate(WHEEL.x + .12, WHEEL.y, 0), brass);
  // The perch beside the wheel, to port.
  b.part(new T.CylinderGeometry(.045, .06, 1.75, 6).translate(stand - .05, DECK + .87, -PERCH), dark);
  b.part(new T.CylinderGeometry(.045, .045, .62, 6).rotateX(Math.PI / 2).translate(stand - .05, DECK + 1.72, -PERCH), oak);
  // The pennant's staff on the mast head.
  const top = [-1.96 * S, 5.18 * S];
  b.part(new T.CylinderGeometry(.035, .05, 1.5, 6).translate(top[0], top[1] + .7, 0), dark);
  b.part(new T.IcosahedronGeometry(.1, 0).translate(top[0], top[1] + 1.5, 0), brass);
  // The cabin's glass, set a finger's breadth outside the old panes: there two faces lie in one
  // plane and flicker when seen this close. The same picture, one face deep.
  const pane = (a, c, d, e) => { b.triangle(a, c, e, "#54808b"); b.triangle(c, d, e, "#245268"); };
  const at = (x, y, z) => [x * S, y * S, z * S];
  for (const side of [-1, 1]) {
    for (const [x0, x1, x2, x3] of [[-3.69, -2.97, -2.97, -3.63], [-2.74, -1.88, -1.88, -2.74], [-1.67, -.78, -1.11, -1.67]]) {
      pane(at(x0, 1.66, side * 1.285), at(x1, 1.66, side * 1.285), at(x2, 2.55, side * 1.144), at(x3, 2.55, side * 1.144));
    }
    pane(at(-.437, 1.71, .105 * side), at(-.437, 1.71, 1.125 * side), at(-.825, 2.594, .985 * side), at(-.825, 2.594, .105 * side));
  }
  boat.add(new T.Mesh(b.finish(), modelMaterial(T)));
  const wheel = new T.Group(), w = meshBuilder(T);
  w.part(new T.TorusGeometry(WHEEL.r, .05, 5, 16).rotateY(Math.PI / 2), oak);
  w.part(new T.CylinderGeometry(.12, .12, .1, 8).rotateZ(Math.PI / 2), brass);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    w.part(new T.CylinderGeometry(.028, .028, WHEEL.r * 2 + .3, 5).rotateX(a), i % 2 ? dark : oak);
  }
  wheel.add(new T.Mesh(w.finish(), modelMaterial(T)));
  wheel.position.set(WHEEL.x, WHEEL.y, 0);
  boat.add(wheel);
  // The pennant streams aft: a strip of faces that the wind runs along.
  const strips = 7, flagAt = [top[0] - .04, top[1] + 1.36];
  const positions = new Float32Array(strips * 18), colors = new Float32Array(strips * 18);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  const tones = [new T.Color("#ff6a3c"), new T.Color("#ff8f52")];
  for (let i = 0; i < strips; i++) for (let v = 0; v < 6; v++) tones[(i + (v > 2 ? 1 : 0)) % 2].toArray(colors, (i * 6 + v) * 3);
  const flag = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }));
  flag.frustumCulled = false;
  boat.add(flag);
  const edge = (u, age) => {
    const x = flagAt[0] - u * 2.5, wave = u * (.34 * Math.sin(u * 5.2 - age * 9) + .12 * Math.sin(u * 9 - age * 13 + 1));
    const half = .46 * (1 - u * .86);
    return [[x, flagAt[1] + half - u * .25 + wave * .25, wave], [x, flagAt[1] - half - u * .25 + wave * .25, wave * .8]];
  };
  return age => {
    wheel.rotation.x = .16 * Math.sin(age * .9) + .05 * Math.sin(age * 2.1);
    let at = 0, before = edge(0, age);
    const put = p => { positions[at++] = p[0]; positions[at++] = p[1]; positions[at++] = p[2]; };
    for (let i = 1; i <= strips; i++) {
      const now = edge(i / strips, age);
      put(before[0]); put(now[0]); put(now[1]);
      put(before[0]); put(now[1]); put(before[1]);
      before = now;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    return wheel;
  };
}

// The captain's hands on the wheel: shoulder, elbow and wrist reach for a point (as on the quay).
const from = vec(), to = vec(), want = vec(), sideways = vec(), elbow = vec(), line = vec(), shoulder = vec();
const turn = new T.Quaternion(), worldTurn = new T.Quaternion(), parentTurn = new T.Quaternion(), local = new T.Quaternion();
function aim(bone, next, target) {
  bone.getWorldPosition(from);
  next.getWorldPosition(to);
  turn.setFromUnitVectors(to.sub(from).normalize(), want.copy(target).sub(from).normalize());
  bone.getWorldQuaternion(worldTurn);
  bone.parent.getWorldQuaternion(parentTurn);
  bone.quaternion.copy(local.copy(parentTurn).invert().multiply(turn).multiply(worldTurn));
  bone.updateWorldMatrix(false, true);
}
function reach([upper, lower, hand], target, bend) {
  upper.getWorldPosition(shoulder);
  const a = lower.getWorldPosition(to).distanceTo(shoulder), b = hand.getWorldPosition(elbow).distanceTo(to);
  line.copy(target).sub(shoulder);
  const d = Math.min(a + b - .002, Math.max(Math.abs(a - b) + .002, line.length()));
  line.normalize();
  const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
  sideways.copy(bend).addScaledVector(line, -bend.dot(line)).normalize();
  elbow.copy(shoulder).addScaledVector(line, along).addScaledVector(sideways, out);
  aim(upper, lower, elbow);
  aim(lower, hand, shoulder.addScaledVector(line, d));
}

export function sailSea({ renderer, canvas, captain, keep, parrot }) {
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xe6f5ff, 0x79bcd0, 1.75));
  const sun = new T.DirectionalLight(0xffdcae, 2.5);
  sun.position.copy(SUN).multiplyScalar(40);
  scene.add(sun);
  // A little cool light from astern, so that the shaded planks keep their colour.
  const fill = new T.DirectionalLight(0xd4ecff, .95);
  fill.position.set(-20, 14, -16);
  scene.add(fill);

  const uniforms = { age: { value: 0 }, travel: { value: new T.Vector2() }, shift: { value: new T.Vector2() }, sun: { value: SUN } };
  const dome = sky(scene);
  const near = water(scene, uniforms);
  wash(scene, uniforms);
  const shore = land(scene);
  clouds(scene);
  const fly = gulls(scene);

  // Everything that rides the boat goes into one group, which lifts and leans as one.
  const boat = new T.Group();
  scene.add(boat);
  const ship = keep(createShip(T, { repaired: true }));
  ship.root.scale.setScalar(S);
  boat.add(ship.root);
  const trim = fittings(boat);
  // The bow throws the water aside: white lumps heaped just aft of the stem, to each hand,
  // that fall behind along the planks and break up.
  const bowFoam = foam(scene, 84, (i, t, spot) => {
    const side = i % 2 ? 1 : -1, a = chance(i), b = chance(i + 31.7), c = chance(i + 77.1);
    const life = (t.age * (.42 + .16 * a) + b) % 1, s = life * 15 * (.55 + .45 * c);
    const x = BOW + .45 - s * .95, out = Math.max(beamAt(x) + .2, .3 + s * .31) + a * (.25 + s * .13);
    const rise = 1.25 * (1 - Math.exp(-s / .55)) * Math.exp(-s / 4.2) * t.push;
    spot.x = x;
    spot.z = side * out;
    spot.y = .06 + rise * (.25 + .75 * b);
    spot.size = Math.max(0, .64 - .03 * s) * (.55 + .7 * c) * smoothstep(life, 0, .05) * (1 - smoothstep(life, .7, 1)) * (.8 + .25 * t.push);
  });
  // The screw heaps the water up behind the stern.
  const sternFoam = foam(scene, 44, (i, t, spot) => {
    const a = chance(i + 5), b = chance(i + 41.3), c = chance(i + 90.7);
    const life = (t.age * (.5 + .2 * a) + b) % 1, s = life * 13 * (.5 + .5 * c);
    spot.x = STERN - .3 - s;
    spot.z = (a - .5) * 2 * (1.1 + s * .16);
    spot.y = .05 + .42 * Math.exp(-s / 2.6) * (.4 + .6 * b);
    spot.size = Math.max(0, .6 - .035 * s) * (.5 + .7 * c) * smoothstep(life, 0, .06) * (1 - smoothstep(life, .7, 1));
  });
  // Drops flung up at the stem.
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: "#f6ffff" }), 46);
  drops.frustumCulled = false;
  scene.add(drops);
  const pivot = new T.Object3D();

  const crew = new T.Group();
  crew.position.y = DECK;
  boat.add(crew);
  // The scene may be made ahead of its time, while the captain is still swimming elsewhere.
  // Until the captain comes aboard, unseen copies of the body stand in, so that the pictures'
  // programs are ready for this light and the first frame does not wait for them.
  let stand = null;
  const ghosts = [];
  captain.actor.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const ghost = new T.SkinnedMesh(node.geometry, node.material);
    ghost.bind(node.skeleton, node.bindMatrix);
    ghost.scale.setScalar(0);
    ghost.frustumCulled = false;
    keep({ root: ghost });
    ghosts.push(ghost);
    scene.add(ghost);
  });
  function board() {
    if (stand) return;
    for (const ghost of ghosts) ghost.removeFromParent();
    captain.action?.stop();
    captain.action = null;
    stand = new LandCaptain(null, crew, captain);
    frame(0);
  }
  const pose = { x: WHEEL.x - .74, z: 0, heading: Math.PI / 2, moving: 0, jog: 0, phase: 0, snap: true };
  const head = captain.bones.Head;
  let headRest = null, bird = null;
  if (parrot) {
    bird = new T.Group();
    bird.add(parrot.scene);
    keep({ root: parrot.scene });
    const mixer = new T.AnimationMixer(parrot.scene), clip = parrot.animations.find(c => c.name === "Perch_Idle_Loop");
    const action = clip ? mixer.clipAction(clip) : null;
    action?.play();
    bird.position.set(WHEEL.x + .29, 1.78, -PERCH);
    bird.rotation.y = Math.PI / 2 + .5;
    crew.add(bird);
    bird.userData = { mixer, action, length: clip?.duration ?? 1 };
  }
  // Buoy the robot rests on the deck at the captain's other hand.
  const ROBOT = [WHEEL.x - .5, .57, 1.08];
  const robot = makeRobot(crew, T).body;
  robot.position.set(...ROBOT);
  robot.rotation.y = Math.PI / 2 - .2;
  const rotors = robot.children.filter(node => node.isGroup);

  const eye = new T.PerspectiveCamera(40, 1, .5, 4200);
  let aspect = 1;
  const fitted = [0, 0];
  function fit(width, height) {
    fitted[0] = width;
    fitted[1] = height;
    aspect = width / Math.max(height, 1);
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
  }
  fit(canvas.clientWidth || 1, canvas.clientHeight || 1);
  const lookAt = vec(), grip = vec(), bend = vec();
  const state = { age: 0, push: 1 };

  // `age`: seconds since the boat set out. The same second always draws the same picture.
  function frame(age) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (width && height && (width !== fitted[0] || height !== fitted[1])) fit(width, height);
    const t = Math.min(Math.max(age, 0), SAIL.seconds), { index, into, shade } = shotAt(t);
    const gone = t * SAIL.speed, ride = rideAt(t);
    uniforms.age.value = t;
    uniforms.travel.value.set(gone, 0);
    const slip = gone % CELL;
    uniforms.shift.value.set(gone - slip, 0);
    near.position.x = -slip;
    shore.position.x = -gone;
    boat.position.y = ride.heave - .12;
    boat.rotation.set(ride.roll, 0, ride.pitch);
    state.age = t;
    // The crest stands taller as the bow comes down into the swell.
    state.push = 1 + Math.max(-.25, Math.min(.5, -ride.pitch * 16));
    bowFoam(state);
    sternFoam(state);
    for (let i = 0; i < drops.count; i++) {
      const life = (t * (.75 + (i % 5) * .08) + i * .137) % 1, side = i % 2 ? 1 : -1, a = .25 + (i % 7) * .11;
      const speed = 3.4 + (i % 4) * .9, lift = 4.2 + (i % 3) * 1.3;
      pivot.position.set(BOW - .4 - life * (2.6 + speed * .9) - (i % 6) * .5, .25 + lift * life - 7.4 * life * life * (1.1 - (i % 3) * .08),
        side * (.5 + (i % 6) * .28 + life * speed * a * 2.1));
      pivot.scale.setScalar(pivot.position.y < 0 ? 0 : (.07 + (i % 4) * .035) * (1.1 - life * .6) * state.push);
      pivot.rotation.set(i, i * 2.3, 0);
      pivot.updateMatrix();
      drops.setMatrixAt(i, pivot.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    const wheel = trim(t);
    fly(index, t);
    for (const rotor of rotors) rotor.rotation.x = t * 5;
    robot.position.y = ROBOT[1] + .012 * Math.sin(t * 3);

    boat.updateMatrixWorld(true);
    // The clip's own pose first: a turn added to a bone stays there until the clip moves it again.
    if (headRest) head.quaternion.copy(headRest);
    stand.draw(pose, t);
    // The chin comes up: the captain looks out over the bow, and the face shows under the hat.
    headRest = (headRest ?? new T.Quaternion()).copy(head.quaternion);
    head.rotateX(-.2);
    // Both hands on the rim: the wheel is held, and the arms follow it as it turns a little.
    for (const [i, arm] of stand.arms.entries()) {
      const side = i ? 1 : -1, angle = wheel.rotation.x;
      grip.set(-.02, Math.cos(angle - side * .95) * WHEEL.r, Math.sin(-angle + side * .95) * WHEEL.r);
      wheel.localToWorld(grip);
      bend.set(-.25, -.9, side * .55).applyQuaternion(boat.quaternion);
      reach(arm, grip, bend);
    }
    if (bird) {
      const { mixer, action, length } = bird.userData;
      if (action) action.time = t % length;
      mixer.update(0);
    }

    const view = viewFor(index, into, aspect);
    eye.position.fromArray(view.position);
    if (eye.fov !== view.fov) { eye.fov = view.fov; eye.updateProjectionMatrix(); }
    eye.lookAt(lookAt.fromArray(view.aim));
    eye.updateMatrixWorld();
    dome.position.copy(eye.position);
    return shade;
  }
  // One hidden look through the first and the last view, a single dot of the screen wide: the
  // shapes go up to the picture card and the programs are finished before the film opens.
  function warm() {
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    for (const index of [0, 2]) {
      const view = viewFor(index, 0, aspect);
      eye.position.fromArray(view.position);
      eye.lookAt(lookAt.fromArray(view.aim));
      eye.updateMatrixWorld();
      dome.position.copy(eye.position);
      renderer.render(scene, eye);
    }
    renderer.setScissorTest(false);
  }

  return {
    kind: "departure", scene, eye, fit, frame, ship, board, warm,
    // The film keeps its own time; the world's clock is only handed over for the others' sake.
    clock: { value: 0 },
    // The swimmer goes back to the other seas as it came.
    close() {
      if (headRest) head.quaternion.copy(headRest);
      for (const action of Object.values(stand?.actions ?? {})) action.stop();
    },
  };
}
