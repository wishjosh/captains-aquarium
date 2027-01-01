// What the mantas' rock looks like (its lie is in yaeyama3-land.mjs): pale sand in clear deep blue water, the great rock grown over
// with coral, a low one beside it, the block the boat is moored to, and on the sand the shadows of the boat and its buoy.
// The corals are those of the weir, taken from the view by their names. A manta throws its shadow on all of it, sharp when it is
// low and soft when it is high: the shadow is worked out where the ground is painted, so that it costs no drawing of its own.
import { T, LOOK as SHORE } from "./yaeyama-view.mjs?v=kid76";
import { seed, ease } from "./yaeyama-sea.mjs?v=kid76";
import { paint } from "./palette.mjs?v=kid76";
import { bottom, GREAT, LOW, HEADS, MOOR, START } from "./yaeyama3-land.mjs?v=kid76";
import { CAST } from "./yaeyama3-manta-habits.mjs?v=kid76";
import { SHADOW } from "./yaeyama3-manta.mjs?v=kid76";

const LOOK = paint.okinawaManta;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tone = hex => ({ value: new T.Color(hex) });
const vec = v => v.toFixed(4);
// The boat lies over the sand beside the rock, never over it; so does its shadow.
export const BOAT = Object.freeze({ x: START.x - 3.1, z: START.z + 1.9, turn: .5, long: 2.3, wide: .82 });
export const BUOY = Object.freeze({ x: MOOR.x + 2.3, z: MOOR.z - 1.1, r: .42 });

// ---- Light and shadow, the same for the sand, the rock and the corals ----
const SHADE = `
  uniform float beat;uniform vec3 shadeTone;uniform sampler2D mantaMap;uniform vec4 mantaAt[2];uniform vec4 mantaWay[2];
  // mantaAt: where it is (x, height, z) and its heading. mantaWay: half its span, how far its wings reach now, how soft, how dark.
  float mantaShade(vec3 p){
    float dark=0.;
    for(int i=0;i<2;i++){
      vec4 a=mantaAt[i],w=mantaWay[i];
      if(w.w<.004)continue;
      vec2 q=p.xz-vec2(${vec(CAST.x)},${vec(CAST.z)})*(a.y-p.y)-a.xz;float s=sin(a.w),c=cos(a.w);
      vec2 t=vec2(abs(q.x*c+q.y*s)/(w.x*w.y*${vec(SHADOW.across)}),((q.x*s-q.y*c)/w.x-(${vec(SHADOW.back)}))/${vec(SHADOW.long)});
      if(t.x>1.||t.y<0.||t.y>1.||a.y<p.y)continue;
      vec4 m=texture2D(mantaMap,t);
      dark=max(dark,mix(m.r,m.g,w.z)*w.w);
    }
    return dark;
  }
  // The net of sunlight: fine bright lines that run into each other and part again.
  float sunNet(vec3 p){
    float a=sin(p.x*1.35+1.3*sin(p.z*1.05+beat*.34))+sin(p.z*1.5+1.2*sin(p.x*1.15-beat*.27)),b=sin(p.x*1.9-p.z*.8+1.1*sin(p.z*1.7-beat*.3))+sin(p.z*2.1+p.x*.6+sin(p.x*1.6+beat*.36));
    a=1.-smoothstep(0.,.55,abs(a));b=1.-smoothstep(0.,.6,abs(b));
    return a*a*.62+b*b*.38+.5*a*b;
  }`;

// ---- The sand ----
const AREA = { west: -20, east: 20, north: -29, south: 21 };
function sand(shared) {
  const line = (from, to, low, high) => { const list = []; for (let v = from; v < to - 1e-6; v += v >= low - 1e-6 && v < high - 1e-6 ? .7 : 2.4) list.push(v); list.push(to); return list; };
  const xs = line(AREA.west, AREA.east, -10.4, 10), zs = line(AREA.north, AREA.south, -14.6, 10), position = [], grain = [], index = [];
  for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
    position.push(x, bottom(x, z), z);
    grain.push(seed(i * 131 + j * 977));
    if (i && j) { const a = (j - 1) * xs.length + i - 1, b = a + 1, d = j * xs.length + i - 1, e = d + 1; index.push(a, d, b, b, d, e); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("grain", new T.Float32BufferAttribute(grain, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  // The shadows that stay: of the rocks, the boat and the buoy.
  const lies = [GREAT, LOW, ...HEADS].map(o => { const h = o.top ?? o.r * .9, rx = o.rx ?? o.r, rz = o.rz ?? o.r; return new T.Vector4(o.x + CAST.x * h * .8, o.z + CAST.z * h * .8, rx * 1.04 + h * .18, rz * 1.02); });
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { sandTone: tone(LOOK.sand), lowTone: tone(LOOK.sandLow), farTone: tone(LOOK.far), deepTone: tone(LOOK.deep), rayTone: tone(LOOK.ray), lies: { value: lies } });
    s.vertexShader = "attribute float grain;varying vec3 bed;varying float grit;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nbed=position;grit=grain;");
    s.fragmentShader = `varying vec3 bed;varying float grit;uniform vec3 sandTone,lowTone,farTone,deepTone,rayTone;uniform vec4 lies[${lies.length}];${SHADE}
` + s.fragmentShader.replace("#include <color_fragment>", `
      // Pale under him and about the rock, and out from there it goes away into the blue.
      vec2 off=(bed.xz-vec2(.4,-.6))/vec2(1.,1.25);float out1=length(off);
      vec3 col=mix(sandTone,lowTone,smoothstep(2.5,8.,out1));
      col=mix(col,farTone,smoothstep(6.5,13.5,out1));
      col=mix(col,deepTone,smoothstep(12.,20.,out1));
      float ripple=sin(bed.z*5.4+1.5*sin(bed.x*.9)+.6*sin(bed.x*2.6+bed.z*.7));
      col*=(.965+.05*grit)*(1.+.028*ripple*(1.-smoothstep(7.,12.,out1)));
      float near=1.-smoothstep(8.,15.,out1),lines=sunNet(bed);
      float dark=0.;
      for(int i=0;i<${lies.length};i++){vec4 l=lies[i];dark=max(dark,.5*(1.-smoothstep(.72,1.12,length((bed.xz-l.xy)/l.zw))));}
      {float c=cos(${vec(BOAT.turn)}),n=sin(${vec(BOAT.turn)}),sway=.10*sin(beat*.8);vec2 q=bed.xz-vec2(${vec(BOAT.x)},${vec(BOAT.z)})-vec2(sway,.5*sway);q=vec2(q.x*c-q.y*n,q.x*n+q.y*c);
       // The boat: pointed at one end, straight at the other.
       float along=q.x/${vec(BOAT.long)},half1=${vec(BOAT.wide)}*(1.-.75*pow(max(0.,along),2.6));
       dark=max(dark,.42*(1.-smoothstep(half1-.24,half1+.24,abs(q.y)))*(1.-smoothstep(.9,1.06,abs(along))));
       dark=max(dark,.42*(1.-smoothstep(${vec(BUOY.r * .5)},${vec(BUOY.r * 1.25)},distance(bed.xz,vec2(${vec(BUOY.x)},${vec(BUOY.z)})+1.3*vec2(sway,sway)))));}
      col=mix(col,rayTone,.24*near*(1.-dark*1.6)*lines);
      dark=max(dark,mantaShade(bed));
      col=mix(col,shadeTone,dark);
      diffuseColor.rgb=col;`);
  };
  const mesh = new T.Mesh(g, m);
  mesh.name = "manta sand";
  return mesh;
}

// ---- The rocks ----
// How high a rock stands at a place: steep at the foot, broad and uneven on top.
const lump = (x, z, n) => .5 * Math.sin(x * 1.9 + n) * Math.sin(z * 2.2 + n * 1.7) + .3 * Math.sin(x * 3.7 + z * 2.9 + n * 2.3);
export function rockTop(o, x, z) {
  const d = Math.hypot((x - o.x) / (o.rx ?? o.r), (z - o.z) / (o.rz ?? o.r)), a = Math.atan2(z - o.z, x - o.x), edge = 1 + .08 * Math.sin(a * 3 + o.x) + .05 * Math.sin(a * 7 + 1);
  if (d >= edge) return bottom(x, z);
  const k = 1 - d / edge, base = bottom(x, z);
  return base + (o.top - base) * (1 - (1 - Math.min(1, k * 2.1)) ** 2.2) * (1 + .22 * lump(x, z, o.x) * Math.min(1, k * 3));
}
function rocks() {
  const position = [], colour = [], tip = [], base = new T.Color(LOOK.rock), low = new T.Color(LOOK.rockLow), crust = LOOK.crust.map(c => new T.Color(c)), c = new T.Color();
  for (const [n, o] of [GREAT, LOW].entries()) {
    const rx = o.rx ?? o.r, rz = o.rz ?? o.r, rings = n ? 5 : 10, around = n ? 13 : 30, at = [];
    for (let j = 0; j <= rings; j++) for (let i = 0; i < around; i++) {
      // Rows closer together where it is steep; each second row turned by half a step.
      const share = j / rings, d = 1.1 * Math.pow(share, .72), a = (i + (j % 2) / 2 + (j && j < rings ? .34 * (seed(i * 7.3 + j * 31 + n) - .5) : 0)) / around * Math.PI * 2;
      const x = o.x + Math.cos(a) * rx * d, z = o.z + Math.sin(a) * rz * d;
      at.push([x, j === rings ? bottom(x, z) - .12 : rockTop(o, x, z) + (j ? .16 * (seed(i * 3.1 + j * 17 + n) - .5) : 0), z]);
    }
    const face = (p, q, r) => {
      const [A, B, C] = [at[p], at[q], at[r]], y = (A[1] + B[1] + C[1]) / 3, mx = (A[0] + B[0] + C[0]) / 3, mz = (A[2] + B[2] + C[2]) / 3, k = seed(p * 1.7 + q * 2.9);
      c.copy(low).lerp(base, clamp(y / (o.top * .8), 0, 1));
      // Patches of what grows flat on it.
      const patch = Math.sin(mx * 1.5 + 2.1 * n) + Math.sin(mz * 1.9 + mx * .6), which = Math.floor((Math.sin(mx * .8 + 1) + Math.sin(mz * .9) + 2) * .99) % 4;
      if (patch > .35 && y > .3) c.lerp(crust[which], .5 + .3 * k);
      c.multiplyScalar(.94 + .12 * k);
      for (const v of [A, B, C]) { position.push(...v); colour.push(c.r, c.g, c.b); tip.push(0); }
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < around; i++) {
      const next = (i + 1) % around, a = j * around + i, b = j * around + next, d = a + around, e = b + around;
      if (j % 2) { face(a, b, e); face(a, e, d); } else { face(a, b, d); face(b, e, d); }
    }
  }
  // The block on the sand that holds the boat: grown-ups set it there, so that no anchor falls on the corals.
  const block = new T.BoxGeometry(.8, .42, .62).toNonIndexed(), p = block.attributes.position, stone = new T.Color(LOOK.block);
  for (let i = 0; i < p.count; i++) {
    const s = p.getY(i) > 0 ? 1 : .72, k = p.getY(i) > 0 ? .86 : 1;
    position.push(MOOR.x + p.getX(i) * k, bottom(MOOR.x, MOOR.z) + .19 + p.getY(i), MOOR.z + p.getZ(i) * k);
    colour.push(stone.r * s, stone.g * s, stone.b * s);
    tip.push(0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  g.setAttribute("tip", new T.Float32BufferAttribute(tip, 1));
  g.computeVertexNormals();
  // Winding is by hand above: turn round what looks down.
  return g;
}
function growth(shared) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { tipTone: tone(LOOK.tip), farTone: tone(LOOK.far), rayTone: tone(LOOK.ray) });
    s.vertexShader = "attribute float tip;uniform vec3 tipTone;varying vec3 bed;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      #ifdef USE_INSTANCING
        bed=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        bed=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif
      vColor.rgb=mix(vColor.rgb,tipTone,tip*.62);`);
    s.fragmentShader = `varying vec3 bed;uniform vec3 farTone,rayTone;${SHADE}
` + s.fragmentShader.replace("#include <opaque_fragment>", `
      {float deep=.10+.22*(1.-smoothstep(-.1,1.5,bed.y));
      outgoingLight=mix(outgoingLight,farTone,deep);
      outgoingLight*=1.+.24*sunNet(bed);
      outgoingLight=mix(outgoingLight,shadeTone,mantaShade(bed));}
      #include <opaque_fragment>`);
  };
  return m;
}

// Where the corals stand: { kind, x, z, size, tall, turn, colour }. The top of the great rock is left low, for the mantas.
export const GROWTH = (() => {
  const list = [], add = (kind, x, z, size, colour, tall = 1) => list.push({ kind, x, z, size, colour, tall, turn: seed(list.length * 7.7) * 6.28 });
  const on = (o, a, d, ...rest) => add(rest[0], o.x + Math.cos(a) * (o.rx ?? o.r) * d, o.z + Math.sin(a) * (o.rz ?? o.r) * d, ...rest.slice(1));
  // Tables on the shoulders, bushes round them, mounds at the foot.
  for (const [a, d, size, colour] of [[.75, .74, 1.5, 0], [2.35, .78, 1.35, 1], [4.0, .72, 1.4, 0], [5.5, .76, 1.25, 1], [1.55, .6, 1.0, 3]]) on(GREAT, a, d, 1, size, colour);
  for (let i = 0; i < 15; i++) on(GREAT, i * 2.4 + .3, .42 + .42 * seed(i * 3.3), 0, .62 + .42 * seed(i * 5.7), [2, 3, 0, 2, 3][i % 5], .85 + .3 * seed(i * 9.1));
  for (let i = 0; i < 12; i++) on(GREAT, i * .5236 + .2, .96 + .14 * seed(i * 4.1), 2, .5 + .6 * seed(i * 6.3), i % 4, .9);
  for (const [a, d, kind, size, colour] of [[.4, .5, 0, .6, 2], [2.6, .45, 1, .72, 0], [4.4, .6, 0, .55, 3], [1.5, 1.02, 2, .5, 1], [3.5, 1.05, 2, .42, 3], [5.6, 1.0, 2, .46, 0]]) on(LOW, a, d, kind, size, colour);
  for (const [i, h] of HEADS.entries()) {
    add(2, h.x, h.z, h.r * 2, i + 1, 1);
    add(0, h.x + h.r * .8, h.z + .25, .7, i % 2 ? 0 : 2);
    add(i % 2 ? 1 : 0, h.x - h.r * .75, h.z - .3, .85, i % 2 ? 1 : 3);
  }
  return Object.freeze(list.map(Object.freeze));
})();
const standsOn = c => { let y = bottom(c.x, c.z); for (const o of [GREAT, LOW]) y = Math.max(y, rockTop(o, c.x, c.z)); return y; };

function corals(view, material) {
  const o = new T.Object3D(), c = new T.Color();
  return ["coral-branching", "coral-table", "coral-mound"].map((name, kind) => {
    const old = view.scene.getObjectByName(name).geometry, g = new T.BufferGeometry(), list = GROWTH.filter(item => item.kind === kind);
    for (const key of ["position", "normal", "color", "tip"]) g.setAttribute(key, old.attributes[key]);
    if (old.index) g.setIndex(old.index);
    const mesh = new T.InstancedMesh(g, material, list.length);
    list.forEach((item, i) => {
      o.position.set(item.x, standsOn(item) - (kind === 2 ? .12 : .06), item.z);
      o.rotation.set(kind === 1 ? .1 * Math.sin(item.turn * 3) : 0, item.turn, kind === 1 ? .1 * Math.cos(item.turn * 5) : 0);
      o.scale.set(item.size, item.size * item.tall, item.size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(LOOK.corals[item.colour % 4]).multiplyScalar(.95 + .12 * seed(i * 3.7 + kind)));
    });
    mesh.name = "manta " + name;
    mesh.computeBoundingSphere();
    return mesh;
  });
}
// The line from the block up to the buoy, going out of sight in the light.
function rope() {
  const position = [], colour = [], index = [], line = new T.Color(LOOK.rope), n = 14, y0 = bottom(MOOR.x, MOOR.z) + .38;
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = MOOR.x + .7 * k + .12 * Math.sin(k * 5), y = y0 + 7 * k, z = MOOR.z + .4 * k, clear = 1 - ease(.35, 1, k);
    for (const side of [-1, 1]) { position.push(x + side * .035, y, z); colour.push(line.r, line.g, line.b, clear); }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colour, 4));
  g.setIndex(index);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  mesh.name = "mooring line";
  return mesh;
}
// The water's face as it is seen from below, bright in the middle. It is only in the picture he takes.
function above(shared) {
  const m = new T.MeshBasicMaterial({ side: T.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { beat: shared.beat, upTone: tone(LOOK.up), farTone: tone(LOOK.upFar), rayTone: tone(LOOK.ray) });
    s.vertexShader = "varying vec2 face;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nface=position.xy;");
    s.fragmentShader = "varying vec2 face;uniform float beat;uniform vec3 upTone,farTone,rayTone;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      float d=length(face*vec2(1.,1.2)-vec2(2.4,2.)),a=atan(face.y-2.,face.x-2.4);
      float rays=.5+.5*sin(a*9.+1.7*sin(a*4.+beat*.1));
      vec3 col=mix(upTone,farTone,smoothstep(1.,13.,d));
      col=mix(col,rayTone,.7*(1.-smoothstep(.2,4.2,d))+.16*rays*(1.-smoothstep(3.,14.,d)));
      col+=.05*smoothstep(1.,1.9,sin(face.x*1.6+sin(face.y*1.9+beat*.5))+sin(face.y*1.7+sin(face.x*2.1)));
      diffuseColor.rgb=col;`);
  };
  const mesh = new T.Mesh(new T.PlaneGeometry(70, 70), m);
  mesh.rotation.x = Math.PI / 2;
  mesh.name = "water from below";
  mesh.visible = false;
  return mesh;
}

// The whole place. `mantas`: the nodes of loadManta, whose shadows fall here.
export function createRock(view, mantas = []) {
  const shared = { beat: { value: 0 }, shadeTone: tone(LOOK.shade), mantaMap: { value: mantas[0]?.userData.shade ?? null },
    mantaAt: { value: [new T.Vector4(), new T.Vector4()] }, mantaWay: { value: [new T.Vector4(), new T.Vector4()] } };
  const root = new T.Group(), material = growth(shared), body = new T.Mesh(rocks(), material), sky = above(shared), ground = [sand(shared), body, ...corals(view, material), rope()];
  body.name = "manta rock";
  root.name = "manta ground";
  root.add(...ground, sky);
  for (const o of root.children) { o.matrixAutoUpdate = false; o.updateMatrix(); }
  return {
    root, ground, sky,
    // `list`: the mantas of the rules, in the order of the nodes.
    draw(time, list) {
      shared.beat.value = time;
      list?.forEach((m, i) => {
        const node = mantas[i], half = node.userData.span / 2, high = clamp((m.y - 2.4) / 9, 0, 1);
        shared.mantaAt.value[i].set(m.x, m.y, m.z, m.heading);
        // High above, the shadow is larger and softer: the light comes round it.
        shared.mantaWay.value[i].set(half * (1 + .34 * high), node.userData.reach * (1 + .06 * high), clamp(high * 3.2 + .12, 0, 1), m.mode === "away" ? 0 : mix(.62, .58, high));
      });
    },
    dispose() {
      for (const o of root.children) { if (!o.isInstancedMesh) o.geometry.dispose(); else o.dispose(); o.material.dispose(); }
      root.removeFromParent();
    },
  };
}
