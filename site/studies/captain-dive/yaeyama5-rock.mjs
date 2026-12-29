// What the great rock off Kume Island looks like (its lie is in yaeyama5-land.mjs): a wall grown over in reds and pinks that rises out of
// deep blue water, a shelf before it, a dark cleft with white dots in it, and on all of it what the current moves to and fro.
// Everything that grows is one mesh for each kind. What sways is bent where it is drawn, so that it costs no work of the page.
import { T } from "./yaeyama-view.mjs?v=kid59";
import { seed } from "./yaeyama-sea.mjs?v=kid59";
import { paint } from "./palette.mjs?v=kid59";
import { bottom, CLEFT, DEEP, DOTS, NAGI, ease, ends, inCleft, lipAt, wallAt } from "./yaeyama5-land.mjs?v=kid59";

const LOOK = paint.okinawaKume;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tone = hex => ({ value: new T.Color(hex) });

// ---- The water: what lies deeper, or further from the rock's front, goes away into the blue ----
const WATER = `
  uniform float beat;uniform vec3 farTone,deepTone,rayTone;varying vec3 bed;
  vec3 inWater(vec3 c){
    float down=smoothstep(.2,-5.6,bed.y),off=smoothstep(5.,13.,length((bed.xz-vec2(.4,-1.5))*vec2(.9,.72)));
    // Soft light from above, moving slowly over what faces up.
    float a=sin(bed.x*1.5+1.2*sin(bed.z*1.2+beat*.3))+sin(bed.z*1.7+1.1*sin(bed.x*1.3-beat*.24));
    c+=rayTone*.065*(1.-smoothstep(0.,.75,abs(a)))*smoothstep(-1.5,1.,bed.y)*(1.-off);
    c=mix(c,farTone,.03+.68*down+.42*off*(1.-down));
    return mix(c,deepTone,.95*smoothstep(-3.2,-6.8,bed.y));
  }`;
function inSea(material, shared, bend = "") {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = (bend ? "attribute float tip;uniform float beat;\n" : "") + "varying vec3 bed;\n" + s.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + bend)
      .replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_INSTANCING
          bed=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          bed=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif`);
    s.fragmentShader = WATER + "\n" + s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight=inWater(outgoingLight);\n#include <opaque_fragment>");
    if (bend) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
  };
  material.customProgramCacheKey = () => "kume" + bend;
  return material;
}

// ---- The rock ----
// Its profile at one x, from the deep in front, up over the shelf and the wall and away over the top. `v` runs 0..ROWS-1.
const FRONT = 6, SHELF = 6, WALL = 9, TOP = 11, ROWS = FRONT + SHELF + WALL + TOP;
const TALL = 4.1, backAt = x => -9.8 + .045 * x * x + .5 * Math.sin(x * .8 + 1);
export const top = (x, z) => TALL + .9 * ease(-4, -9, z) + .42 * Math.sin(x * .8 + z * .5) + .3 * Math.sin(x * 1.7 - z * 1.1 + 2);
function profile(x, v) {
  // Where the rock ends, its side comes and goes, more the higher up it is.
  const lip = lipAt(x), wall = wallAt(x), hold = ends(x + ease(FRONT + 2, FRONT + SHELF + 3, v) * (.9 * Math.sin(v * .75 + Math.sign(x) * 1.4) + .5 * Math.sign(x)));
  let y, z;
  if (v < FRONT) { const k = v / FRONT; z = lip + .5 + 1.3 * (1 - k) ** 1.5 + .22 * Math.sin(x * 2.1 + v * 1.4); y = mix(DEEP - .3, -.28, k ** .85); }
  else if (v < FRONT + SHELF) { const k = (v - FRONT) / (SHELF - .4); z = mix(lip + .1, wall + .2, k); y = bottom(x, Math.min(z, lip - .3)); }
  else if (v < FRONT + SHELF + WALL) {
    const k = (v - FRONT - SHELF) / (WALL - 1);
    // Bulges and hollows in the wall, and a small step half way up.
    z = wall - 1.25 * k ** 1.3 + .26 * Math.sin(x * 1.3 + k * 6) + .16 * Math.sin(x * 2.9 - k * 9) - .3 * ease(.5, .62, k);
    y = mix(.12, top(x, wall - 1.6), k ** .92);
  } else { const k = (v - FRONT - SHELF - WALL + 1) / TOP; z = mix(wall - 1.9, backAt(x), k ** 1.1); y = mix(top(x, z), DEEP + 1, ease(.86, 1, k) ** 2); }
  // The cleft goes into the wall, wide below and closing at the top.
  const open = inCleft(x), rows = v - FRONT - SHELF;
  if (open && rows >= -1 && rows < WALL) z -= CLEFT.deep * Math.sqrt(open) * ease(WALL - 1.2, WALL - 3.6, rows);
  return [z, mix(DEEP - .3, y, hold)];
}
// The columns stand evenly, but in the wall those about the cleft draw together, so that it has clean sides.
const COLUMNS = Array.from({ length: 33 }, (_, i) => -10.6 + i * .6625);
const about = [-.98, -.62, -.5, -.2, .2, .5, .62, .98], first = COLUMNS.findIndex(x => x > CLEFT.x) - 4;
function columnAt(i, v) {
  const x = COLUMNS[i], n = i - first, close = ease(FRONT + SHELF - 3, FRONT + SHELF - .5, v) * ease(FRONT + SHELF + WALL + 1.5, FRONT + SHELF + WALL - 2, v);
  return n < 0 || n > 7 ? x : mix(x, CLEFT.x + about[n], close);
}
// The rock is a few great stones grown into one. `stones`: which of them a place belongs to, and how far it is from the seam to the next, 0 to 1.
// Each has a colour of its own, near to its neighbours', and the seams lie deeper and darker. No facet has a colour of its own.
const WIDE = 2.5, HIGH = 3.4;
function stones(x, v) {
  const u = x / WIDE + 40, w = v / HIGH + 7, i = Math.floor(u), j = Math.floor(w);
  let best = 9, next = 9, which = 0;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const n = a * 13.7 + b * 5.9, d = Math.hypot(a + .5 * (b % 2) + .12 + .5 * seed(n) - u, b + .2 + .6 * seed(n + 3.3) - w);
    if (d < best) { next = best; best = d; which = seed(n + 8.1); } else if (d < next) next = d;
  }
  return [which, clamp((next - best) / .45, 0, 1)];
}
function rock() {
  const tones = Object.fromEntries(["rose", "mauve", "coral", "brick", "pale", "seam", "rockLow", "hollow"].map(k => [k, new T.Color(LOOK[k])])), index = [], position = [], colour = [], own = [], c = new T.Color();
  COLUMNS.forEach((_, i) => { for (let v = 0; v < ROWS; v++) {
    const x = columnAt(i, v), [z, y] = profile(x, v), loose = Math.abs(x - CLEFT.x) < .7 && Math.abs(v - FRONT - SHELF - WALL / 2) < WALL / 2 ? .2 : .8;
    // Each stone swells out between its seams, but for the shelf, where one swims.
    const stone = stones(x, v), swell = loose * (stone[1] ** .6 - .55) * (v < FRONT ? .5 : v < FRONT + SHELF ? .06 : .62), up = ease(FRONT + SHELF + WALL - 3, FRONT + SHELF + WALL + 1, v);
    own.push(stone);
    position.push(x + .16 * loose * (seed(i * 7.1 + v * 31) - .5), y + swell * up * .8 + .1 * loose * (seed(i * 3.3 + v * 17) - .5), z + swell * (1 - up) + .16 * loose * (seed(i * 9.7 + v * 13) - .5));
    if (!i || !v) continue;
    const a = (i - 1) * ROWS + v - 1, b = a + ROWS, d = a + 1, e = b + 1;
    if ((i + v) % 2) index.push(a, b, e, a, e, d); else index.push(a, b, d, b, e, d);
  } });
  const whole = new T.BufferGeometry();
  whole.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  whole.setIndex(index);
  whole.computeVertexNormals();
  const soft = whole.attributes.normal;
  for (let i = 0; i < soft.count; i++) {
    const [x, y, z] = position.slice(i * 3, i * 3 + 3), deep = wallAt(x) - z, [which, seam] = own[i];
    c.copy(tones.rose).lerp(tones.mauve, which < .34 ? .92 : 0).lerp(tones.coral, which > .58 && which < .82 ? .8 : 0).lerp(tones.brick, which >= .82 ? .8 : 0).lerp(tones.pale, .26 * ease(.5, .95, soft.getY(i))).lerp(tones.seam, .62 * ease(.5, 0, seam) * (1 - .6 * ease(.7, 1, soft.getY(i))));
    c.lerp(tones.rockLow, ease(-.4, -4.5, y));
    if (inCleft(x) > .02 && deep > .2 && y > -.1 && y < TALL - .5) c.lerp(tones.hollow, .95 * ease(.15, .9, deep - .3 * y));
    colour.push(c.r, c.g, c.b);
  }
  whole.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  // The facets stay, but turned half way toward the form they lie on: large shapes first, edges after.
  const g = whole.toNonIndexed(), round = g.attributes.normal.clone(), n = new T.Vector3(), r = new T.Vector3();
  g.computeVertexNormals();
  for (let i = 0; i < round.count; i++) { n.fromBufferAttribute(g.attributes.normal, i).lerp(r.fromBufferAttribute(round, i), .42).normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
  // And each facet is of nearly one colour, so that the edges of the stones are clean.
  const shades = g.attributes.color.array;
  for (let i = 0; i < shades.length; i += 9) for (let k = 0; k < 3; k++) { const flat = (shades[i + k] + shades[i + 3 + k] + shades[i + 6 + k]) / 3; for (let j = 0; j < 9; j += 3) shades[i + j + k] = mix(shades[i + j + k], flat, .8); }
  whole.dispose();
  return { geometry: g, at: position, out: soft.array };
}
// The floor far below, with the dim backs of stones on it.
function floor(shared) {
  const m = new T.MeshBasicMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { floorTone: tone(LOOK.floor) });
    s.vertexShader = "varying vec2 place;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nplace=position.xy;");
    s.fragmentShader = "uniform vec3 floorTone,deepTone;varying vec2 place;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      float lump=sin(place.x*.62+1.3*sin(place.y*.47))+sin(place.y*.71+1.1*sin(place.x*.39+2.));
      diffuseColor.rgb=mix(deepTone,floorTone,(.34+.5*smoothstep(.1,1.5,lump))*(1.-smoothstep(7.,19.,length(place*vec2(.8,1.)))));`);
  };
  const mesh = new T.Mesh(new T.PlaneGeometry(76, 76).rotateX(0), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, DEEP - .35, -2);
  mesh.name = "kume floor";
  return mesh;
}

// ---- What grows on it ----
// It grows close together round the cleft and thins out from there; two small gardens stand apart from it. Elsewhere the rock is bare.
const GARDENS = [[CLEFT.x, 1.4, wallAt(CLEFT.x) + .2, 2.1, 1], [-4.4, .5, wallAt(-4.4) + .6, .95, .8], [4.9, TALL, wallAt(4.9) - 2.4, 1.05, .7]];
const lush = at => GARDENS.reduce((most, [x, y, z, wide, much]) => Math.max(most, much * Math.exp(-(((at.x - x) / wide) ** 2) - (((at.y - y) / (wide * 1.05)) ** 2) - (((at.z - z) / (wide * 1.1)) ** 2))), .012);
// Places for a kind: never in the cleft's mouth nor where Nagi stands.
function places(ground, many, start, { stand = 1, beside = [] } = {}) {
  const list = [], corner = (array, i, v) => new T.Vector3().fromArray(array, (i * ROWS + v) * 3);
  for (let i = 0; list.length < many && i < many * 90; i++) {
    const n = start + i, a = Math.floor(seed(n * 2.3) * (COLUMNS.length - 1)), v = FRONT - 1 + Math.floor(seed(n * 4.9) * (ROWS - FRONT - 4)), s = seed(n * 7.7), t = seed(n * 6.7) * (1 - s);
    const on = array => corner(array, a, v).multiplyScalar(1 - s - t).addScaledVector(corner(array, a + 1, v), s).addScaledVector(corner(array, a, v + 1), t), at = on(ground.at), out = on(ground.out).normalize();
    if (seed(n * 9.1) > lush(at) * mix(1, stand, ease(.4, .9, out.y))) continue;
    if (Math.abs(at.x - CLEFT.x) < CLEFT.half + .22 && at.y < TALL - .2 && at.z < wallAt(at.x) + .3 || at.y < 1 && (Math.hypot(at.x - NAGI.x, at.z - NAGI.z) < .85 || Math.abs(at.x - CLEFT.x) < .95 && at.z < wallAt(at.x) + 2.1)) continue;
    if (list.some(o => o.at.distanceToSquared(at) < .05) || beside.some(o => o.at.distanceToSquared(at) < .16)) continue;
    list.push({ at, out, n });
  }
  return list;
}
const UP = new T.Vector3(0, 1, 0);
function grown(name, geometry, material, list, { size, rise = 0, colours, sink = .05, flat = 1 }) {
  const mesh = new T.InstancedMesh(geometry, material, list.length), o = new T.Object3D(), way = new T.Vector3(), spin = new T.Quaternion(), c = new T.Color();
  list.forEach(({ at, out, n }, i) => {
    way.copy(out).lerp(UP, rise).normalize();
    const s = size[0] + (size[1] - size[0]) * seed(n * 5.3);
    o.position.copy(at).addScaledVector(out, -sink * s);
    o.quaternion.setFromUnitVectors(UP, way).multiply(spin.setFromAxisAngle(UP, seed(n * 3.1) * 6.28));
    o.scale.set(s, s * flat * (.85 + .35 * seed(n * 8.7)), s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(colours[Math.floor(seed(n * 6.1) * colours.length)]).multiplyScalar(.94 + .12 * seed(n * 9.9)));
  });
  mesh.name = name;
  mesh.computeBoundingSphere();
  return mesh;
}
// Pieces are put together from corners with a shade and `tip`: how far the current moves them.
function pieces() {
  const position = [], shade = [], tip = [];
  return {
    tri(a, b, c, sa, sb, sc) { for (const [p, [s, t]] of [[a, sa], [b, sb], [c, sc]]) { position.push(...p); shade.push(s, s, s); tip.push(t); } },
    end() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
      g.setAttribute("tip", new T.Float32BufferAttribute(tip, 1));
      // Thin things are lit from above whichever way they lean; otherwise half of them would be as dark as the water.
      const up = new Float32Array(position.length);
      for (let i = 1; i < up.length; i += 3) up[i] = 1;
      g.setAttribute("normal", new T.BufferAttribute(up, 3));
      return g;
    },
  };
}
// A tuft of soft fronds that lean out from one foot: each three broad pieces, narrow at the foot and the end.
function tuft() {
  const b = pieces();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, lean = i ? .3 + .34 * seed(i * 3.7) : .05, tall = .72 + .32 * seed(i * 5.9), dx = Math.cos(a), dz = Math.sin(a), wide = .085 + .03 * seed(i);
    const at = [0, .34, .7, 1].map(k => ({ x: dx * lean * k ** 1.4, y: tall * k, z: dz * lean * k ** 1.4, w: wide * [.4, 1, .85, 0][Math.round(k * 3)], s: [mix(.62, 1.16, k), k ** 1.5] }));
    for (let j = 0; j < 3; j++) {
      const p = at[j], q = at[j + 1], L = [p.x - dz * p.w, p.y, p.z + dx * p.w], R = [p.x + dz * p.w, p.y, p.z - dx * p.w], l = [q.x - dz * q.w, q.y, q.z + dx * q.w], r = [q.x + dz * q.w, q.y, q.z - dx * q.w];
      b.tri(L, R, r, p.s, p.s, q.s);
      if (q.w) b.tri(L, r, l, p.s, q.s, q.s);
    }
  }
  return b.end();
}
// A fan that stands across the current: a few boughs in one plane, each forking twice.
function fan() {
  const b = pieces();
  const bough = (x, y, a, long, wide, step) => {
    const x2 = x + Math.sin(a) * long, y2 = y + Math.cos(a) * long, nx = Math.cos(a) * wide, ny = -Math.sin(a) * wide, s = [mix(.7, 1, y), y * .8], t = [mix(.7, 1.1, y2), y2 * .8], z = .02 * Math.sin(x * 9), z2 = .05 * Math.sin(x2 * 7);
    b.tri([x - nx, y - ny, z], [x + nx, y + ny, z], [x2 + nx * .7, y2 + ny * .7, z2], s, s, t);
    b.tri([x - nx, y - ny, z], [x2 + nx * .7, y2 + ny * .7, z2], [x2 - nx * .7, y2 - ny * .7, z2], s, t, t);
    if (step) for (const side of [-1, 1]) bough(x2, y2, a + side * (.3 + .16 * seed(step * 7 + a * 13 + side)), long * .8, wide * .72, step - 1);
  };
  bough(0, 0, 0, .16, .05, 0);
  for (const a of [-.95, -.38, .2, .8]) bough(0, .12, a, .3, .042, 3);
  return b.end();
}
// A knot of small round lumps grown close together, as they sit all over the rock in the scene of the glass.
function knot() {
  const b = pieces(), c = new T.Vector3(), v = [0, 1, 2].map(() => new T.Vector3()), light = new T.Vector3(-.35, .85, .4).normalize(), side = new T.Vector3(), up = new T.Vector3();
  for (let i = 0; i < 7; i++) {
    const ball = new T.IcosahedronGeometry(1, 0).attributes.position, a = i * 2.4, r = i ? .2 + .1 * seed(i * 3.1) : 0, s = i ? .15 + .07 * seed(i * 5.7) : .23;
    c.set(Math.cos(a) * r, i ? .04 + .08 * seed(i * 7.3) : .14, Math.sin(a) * r);
    for (let k = 0; k < ball.count; k += 3) {
      v.forEach((p, n) => p.fromBufferAttribute(ball, k + n).multiplyScalar(s).add(c));
      const shade = .86 + .24 * up.subVectors(v[1], v[0]).cross(side.subVectors(v[2], v[0])).normalize().dot(light);
      b.tri(...v.map(p => p.toArray()), [shade, 0], [shade, 0], [shade, 0]);
    }
  }
  return b.end();
}
// The white dots: small soft lights that come and go slowly, one after another.
function dots(shared) {
  const list = [[-.17, .22, .1, 1], [.13, -.02, .16, .8], [-.06, -.36, .2, .62], [.16, .46, 0, .7]], g = new T.InstancedBufferGeometry(), disc = new T.CircleGeometry(.5, 14);
  g.setAttribute("position", disc.attributes.position);
  g.setAttribute("uv", disc.attributes.uv);
  g.setIndex(disc.index);
  g.instanceCount = list.length;
  g.setAttribute("spot", new T.InstancedBufferAttribute(new Float32Array(list.flat()), 4));
  const near = { value: 0 }, m = new T.MeshBasicMaterial({ color: LOOK.dot, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { beat: shared.beat, near });
    s.vertexShader = "attribute vec4 spot;uniform float beat,near;varying float glow;varying vec2 disc;\n" + s.vertexShader.replace("#include <project_vertex>", `
      disc=uv*2.-1.;
      glow=near*(.6+.4*smoothstep(-.2,1.,sin(beat*1.5+spot.x*31.+spot.y*9.)));
      vec4 mvPosition=viewMatrix*vec4(modelMatrix[3].xyz+spot.xyz,1.);
      mvPosition.xy+=position.xy*.62*spot.w;
      gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = "varying float glow;varying vec2 disc;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      float r=length(disc);
      diffuseColor.a=glow*max(1.-smoothstep(.24,.34,r),.55*pow(max(0.,1.-r),2.));`);
  };
  const mesh = new T.Mesh(g, m);
  mesh.position.set(DOTS.x, DOTS.y, DOTS.z);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = "kume dots";
  return { mesh, near };
}

export function createKume() {
  const shared = { beat: { value: 0 }, farTone: tone(LOOK.far), deepTone: tone(LOOK.deep), rayTone: tone(LOOK.ray) }, root = new T.Group();
  const still = inSea(new T.MeshLambertMaterial({ vertexColors: true }), shared);
  const ground = rock(), body = new T.Mesh(ground.geometry, still);
  body.name = "kume rock";
  // To and fro together, a little later further along the wall; the ends move most.
  const swayed = tips => inSea(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { ...shared, tipTone: tone(tips) }, `
    #ifdef USE_INSTANCING
      float phase=instanceMatrix[3].x*.55+instanceMatrix[3].z*.35;
    #else
      float phase=0.;
    #endif
    float push=sin(beat*.95-phase)+.35*sin(beat*2.1-phase*1.7);
    transformed.x+=tip*.17*push;transformed.z+=tip*.07*sin(beat*1.3-phase*1.2);`);
  const lump = new T.IcosahedronGeometry(.5, 1), p = lump.attributes.position, shade = [];
  for (let i = 0; i < p.count; i++) {
    const k = .88 + .24 * seed(Math.round(p.getX(i) * 40) * 3.1 + Math.round(p.getY(i) * 40) * 7.7 + Math.round(p.getZ(i) * 40) * 13.3);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    const s = mix(.76, 1.06, clamp(p.getY(i) + .5, 0, 1));
    shade.push(s, s, s);
  }
  lump.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  lump.computeVertexNormals();
  const pads = grown("kume pads", lump, still, places(ground, 22, 1), { size: [.4, .85], colours: LOOK.crust, sink: .06, flat: .34 });
  const knots = places(ground, 74, 900), mounds = grown("kume mounds", knot(), still, knots, { size: [.62, 1.15], colours: [...LOOK.mound, ...LOOK.mound, LOOK.grain[0]], sink: 0 });
  const tufts = grown("kume tufts", tuft(), swayed(LOOK.frondTip), places(ground, 30, 1713, { beside: knots }), { size: [.4, .8], colours: LOOK.frond, rise: .3 });
  const fans = grown("kume fans", fan(), swayed(LOOK.fanTip), places(ground, 14, 2600, { stand: .35, beside: knots }), { size: [.8, 1.3], colours: LOOK.fan, rise: .2 });
  const { mesh: dotted, near } = dots(shared);
  root.add(floor(shared), body, pads, mounds, tufts, fans, dotted);
  root.name = "kume ground";
  for (const o of root.children) { o.matrixAutoUpdate = false; o.updateMatrix(); }
  return {
    root, body,
    // `glimmer`: how clearly the white dots are seen, 0 to 1.
    draw(time, glimmer = 0) { shared.beat.value = time; near.value = glimmer; dotted.visible = glimmer > .01; },
    dispose() {
      for (const o of root.children) { if (o.isInstancedMesh) o.dispose(); o.geometry.dispose(); o.material.dispose(); }
      root.removeFromParent();
    },
  };
}
