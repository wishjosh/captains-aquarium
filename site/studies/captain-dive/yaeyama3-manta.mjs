// The manta of Yaeyama's third chapter, in the way of yaeyama2-life.mjs: loadManta() opens the file once, and
// make("manta", { pattern, span }) gives one THREE.Object3D whose node.userData.update(dt, state) moves it. Nose +Z, up +Y.
//   state: "glide" swims on, "over" passes above someone with its wings held out, "clean" hangs over its cleaning place with slower wings and its two head fins opened.
//   pattern: which of the spots of yaeyama3-patterns.mjs it carries on its belly.
// The resting shape is the free Manta ray by Quaternius (CC0). Its wings are drawn out wide, its faces are made finer, and the
// wings bend in the shader: every point keeps its distance along the wing, so that a wing that folds is seen to grow shorter.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { GLTFLoader } from "../faceted-habitat/runtime/vendor/GLTFLoader.js?v=kid77";
import { seaEyeGeometry, seaEyeMaterial } from "../faceted-habitat/sea-eye.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";
import { PATTERNS } from "./yaeyama3-patterns.mjs?v=kid77";

const { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LOOK = paint.okinawaLife.manta;

// ---- The shape ----
// A point of the source is (across, toward the tail, up) in thousandths; here it becomes [x, y up, z toward the nose] with the
// tip of a wing 1 from the middle. MIDDLE is where the middle of the body lies between nose and tail.
const HALF = 56, MIDDLE = 10.6;
function shape(across, back, up) {
  const side = across < 0 ? -1 : 1, s = abs(across);
  let x = 1.08 * s + .335 * max(0, s - 10), y = up * (up < 0 ? .82 : 1.12), b = back;
  // The wings stand out straighter than the source's and end in a point that is swept back.
  b -= .30 * max(0, s - 13);
  b += 4.2 * ease(31, 42, s);
  // The two fins of the head: longer, drawn in a little toward each other and down.
  if (back < -17 && s > 5.5) { const t = (-17 - back) / 9; b -= 2.6 * t; x -= 1.7 * t * t; y -= 1.6 * t * t; }
  // The step between the head and the back is laid flat.
  if (up > 1.75 && back > -14 && back < 13) y = mix(y, 1.12 * (3.7 - .011 * s * s), ease(-14, -10, back) * ease(13, 7, back) * ease(15, 9, s));
  if (back > 39) b = 39 + (back - 39) * .74;
  return [side * x / HALF, y / HALF, (MIDDLE - b) / HALF];
}
// Corners that share a place are one; each face remembers what it is of: 0 the back, 1 the pale side, 2 the inside of the mouth.
function weld(scene) {
  const at = [], faces = [], known = new Map();
  scene.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, under = o.material.name === "Bottom" ? 1 : 0, ids = [], inside = [];
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)].map(n => n * 1000), key = v.map(n => n.toFixed(2)).join();
      if (!known.has(key)) { known.set(key, at.length); at.push(shape(...v)); }
      ids.push(known.get(key));
      inside.push(abs(v[0]) < 5.9 && v[1] > -16.2 && v[1] < -5.5 && v[2] > -1.95 && v[2] < 3.2);
    }
    for (let i = 0; i < o.geometry.index.count; i += 3) { const c = [0, 1, 2].map(k => o.geometry.index.getX(i + k)); faces.push([...c.map(k => ids[k]), under && c.every(k => inside[k]) ? 2 : under]); }
  });
  return { at, faces: faces.filter(([a, b, c]) => a !== b && b !== c && c !== a).map((f, i) => [...f, i]) };
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(...v) || 1; return v.map(n => n / l); };
function normals({ at, faces }) {
  const sum = at.map(() => [0, 0, 0]);
  for (const [a, b, c] of faces) { const n = cross(minus(at[b], at[a]), minus(at[c], at[a])); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) sum[i][k] += n[k]; }
  return sum.map(unit);
}
// Every face in four. A new corner is drawn out toward the round of the two old ones, so that the outline of a wing becomes a curve.
// `facet`: a face keeps the number of the one it was cut from, so that the light falls on broad facets.
function finer(mesh, round, facet = false) {
  const at = [...mesh.at], n = normals(mesh), middle = new Map(), faces = [];
  const between = (a, b) => {
    const key = a < b ? a + "," + b : b + "," + a;
    if (!middle.has(key)) {
      const q = at[a].map((v, k) => (v + at[b][k]) / 2), pull = i => { const d = dot(minus(q, at[i]), n[i]); return q.map((v, k) => v - d * n[i][k]); }, pa = pull(a), pb = pull(b);
      middle.set(key, at.length);
      at.push(q.map((v, k) => mix(v, (pa[k] + pb[k]) / 2, round)));
    }
    return middle.get(key);
  };
  for (const [a, b, c, under, of] of mesh.faces) {
    const d = between(a, b), e = between(b, c), f = between(c, a);
    for (const corners of [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]) faces.push([...corners, under, facet ? of : faces.length]);
  }
  return { at, faces };
}
// The outline of the wings and the body: for each of STEPS places across, how far it reaches back and forward.
const STEPS = 48;
function outlineOf({ at, faces }) {
  const rear = new Array(STEPS + 1).fill(9), front = new Array(STEPS + 1).fill(-9), tailEnd = (MIDDLE - 38) / HALF, horn = (MIDDLE + 17.5) / HALF;
  for (const f of faces) for (let e = 0; e < 3; e++) {
    let a = at[f[e]], b = at[f[(e + 1) % 3]];
    if (a[0] > b[0]) [a, b] = [b, a];
    if (b[0] < 0 || max(a[2], b[2]) < tailEnd) continue;
    for (let i = max(0, Math.ceil(a[0] * STEPS)); i <= min(STEPS, floor(b[0] * STEPS)); i++) {
      const t = b[0] - a[0] > 1e-9 ? (i / STEPS - a[0]) / (b[0] - a[0]) : 0, z = mix(a[2], b[2], t);
      rear[i] = min(rear[i], z);
      if (z < horn) front[i] = max(front[i], z);
    }
  }
  if (front[STEPS] < -8) { front[STEPS] = front[STEPS - 1]; rear[STEPS] = rear[STEPS - 1]; }
  const look = list => s => { const i = clamp(abs(s), 0, 1) * STEPS, k = min(STEPS - 1, floor(i)); return mix(list[k], list[k + 1], i - k); };
  return { rear: look(rear), front: look(front) };
}

// The outline a manta should have: how far it reaches forward and back at places across. The head and the hind fins keep the source's.
const FORE = [[.2, .352], [.3, .3], [.42, .262], [.55, .215], [.68, .142], [.8, .046], [.9, -.055], [1, -.185]];
const HIND = [[.1, -.405], [.2, -.31], [.3, -.205], [.42, -.122], [.55, -.075], [.68, -.062], [.8, -.081], [.9, -.122], [1, -.2]];
function curve(list, s) {
  const last = list.length - 1, i = clamp(list.findIndex(([x]) => x > s) - 1, 0, last - 1), k = s >= 1 ? last - 1 : i, [xa, a] = list[k], [xb, b] = list[k + 1], w = xb - xa, t = (s - xa) / w;
  const slope = j => (list[min(j + 1, last)][1] - list[max(j - 1, 0)][1]) / (list[min(j + 1, last)][0] - list[max(j - 1, 0)][0]), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * w * slope(k) + (3 * t2 - 2 * t3) * b + (t3 - t2) * w * slope(k + 1);
}
function drawnOut(mesh) {
  const line = outlineOf(mesh);
  return { ...mesh, at: mesh.at.map(p => {
    const s = min(1, abs(p[0]));
    if (s < .1) return p;
    const r = line.rear(s), f = line.front(s), share = clamp((p[2] - r) / max(.004, f - r), 0, 1);
    return [p[0], p[1], p[2] + (curve(HIND, s) - r) * (1 - share) * ease(.1, .19, s) + (s > .2 ? (curve(FORE, s) - f) * share * ease(.2, .34, s) : 0)];
  }) };
}

// ---- How a wing bends ----
// `t` is how far out along the wing (0 at the body, 1 at the tip). The beat runs out to the tip, which comes last.
export const WING = Object.freeze({ root: .2, lag: 1.35, steps: 7 });
const bendAt = (t, { phase, far, rise }) => (rise + far * sin(phase - WING.lag * t)) * Math.pow(max(t, 0), .85);
// Where a place `s` out from the middle comes to: across and up. The same sum as in the shader, for the shadow and the rules.
export function bent(s, beat) {
  let x = min(s, WING.root), y = 0;
  const d = (s - x) / WING.steps;
  for (let i = 0; i < WING.steps; i++) { const a = bendAt((x0(s) + (i + .5) * d - WING.root) / (1 - WING.root), beat); x += cos(a) * d; y += sin(a) * d; }
  return { x, y };
}
const x0 = s => min(s, WING.root);
const BEND = `
  uniform vec4 beat;uniform vec2 sway;
  float wingBend(float t,float z){return (beat.z+beat.y*sin(beat.x-${WING.lag}*t+.55*z))*pow(max(t,0.),.85);}
  vec3 wingPlace(vec3 p,out float a){
    float s=abs(p.x),x=min(s,${WING.root}),y=0.,from=x,d=(s-x)/${WING.steps}.;
    for(int i=0;i<${WING.steps};i++){a=wingBend((from+(float(i)+.5)*d-${WING.root})/${(1 - WING.root).toFixed(3)},p.z);x+=cos(a)*d;y+=sin(a)*d;}
    a=wingBend((s-${WING.root})/${(1 - WING.root).toFixed(3)},p.z);
    // The body rises a little as the wings press down.
    return vec3(sign(p.x)*(x-sin(a)*p.y),y+cos(a)*p.y+beat.w,p.z);
  }`;

let made = null;
function geometry(scene) {
  if (made) return made;
  const mesh = drawnOut(finer(finer(weld(scene), .72), .6, true)), round = normals(mesh), line = outlineOf(mesh), facets = new Map();
  for (const [a, b, c, , of] of mesh.faces) {
    const n = cross(minus(mesh.at[b], mesh.at[a]), minus(mesh.at[c], mesh.at[a])), sum = facets.get(of) ?? facets.set(of, [0, 0, 0]).get(of);
    for (let k = 0; k < 3; k++) sum[k] += n[k];
  }
  const position = [], normal = [], part = [];
  for (const [a, b, c, under, of] of mesh.faces) {
    const flat = unit(facets.get(of));
    for (const i of [a, b, c]) {
      const p = mesh.at[i], back = MIDDLE - p[2] * HALF, s = abs(p[0]);
      position.push(...p);
      normal.push(...unit(flat.map((n, k) => mix(n, round[i][k], .5))));
      part.push(under, (p[2] - line.rear(s)) / max(.02, line.front(s) - line.rear(s)), back < -17.5 && s > .085 ? clamp((-17.5 - back) / 11, 0, 1) : 0, back > 36 ? clamp((back - 36) / 41, 0, 1) : 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  g.setAttribute("part", new T.Float32BufferAttribute(part, 4));
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1.35);
  // The eyes sit where a manta's do: at the sides of the head, just behind the roots of the two fins.
  const eyes = seaEyeGeometry(T, [-1, 1].map(side => ({ at: [side * .206, .016, .446], out: [side, .42, .30], radius: [.056, .062, .046], rim: LOOK.back })));
  eyes.boundingSphere = new T.Sphere(new T.Vector3(), 1.35);
  return made = { body: g, eyes, line, shade: silhouette(line) };
}

// ---- What the shadow looks like ----
// A small picture of the outline for the floor under it: x across from 0 (middle) to 1.1, y from tail to nose. Red is the sharp shadow,
// green a soft one, for a manta high above.
const WIDE = 64, LONG = 96;
export const SHADOW = Object.freeze({ across: 1.12, back: -.95, long: 1.75 });
function silhouette(line) {
  const solid = new Float32Array(WIDE * LONG), soft = new Float32Array(WIDE * LONG);
  for (let j = 0; j < LONG; j++) for (let i = 0; i < WIDE; i++) {
    const s = (i + .5) / WIDE * SHADOW.across, z = SHADOW.back + (j + .5) / LONG * SHADOW.long, soften = .018;
    const wing = s < 1 ? ease(-soften, soften, z - line.rear(s)) * ease(-soften, soften, line.front(s) - z) : 0;
    const tail = ease(.028, .008, s) * ease(-.86, -.80, z) * (z < 0 ? 1 : 0), horn = ease(.036, .02, abs(s - .125)) * (z > .3 ? 1 : 0) * ease(.72, .66, z);
    solid[j * WIDE + i] = max(wing, tail * .8, horn);
  }
  const R = 5;
  for (let j = 0; j < LONG; j++) for (let i = 0; i < WIDE; i++) {
    let sum = 0, all = 0;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const w = max(0, 1 - hypot(a, b) / (R + .5)), x = i + a < 0 ? -(i + a) - 1 : min(WIDE - 1, i + a), y = clamp(j + b, 0, LONG - 1); all += w; sum += w * solid[y * WIDE + x]; }
    soft[j * WIDE + i] = sum / all;
  }
  const data = new Uint8Array(WIDE * LONG * 4);
  for (let i = 0; i < WIDE * LONG; i++) data.set([solid[i] * 255, soft[i] * 255, 0, 255], i * 4);
  const map = new T.DataTexture(data, WIDE, LONG);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// ---- What it is painted like ----
const MOST = 8;
const ROLES = ["back", "light", "patch", "edge", "belly", "bellyShade", "spot", "gill", "mouth"];
function bodyMaterial(colours, spots, uniforms) {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: .74, metalness: 0, side: T.DoubleSide });
  m.name = "manta body";
  m.customProgramCacheKey = () => "yaeyama-manta-1";
  m.onBeforeCompile = s => {
    for (const role of ROLES) s.uniforms["m_" + role] = { value: new T.Color(colours[role]) };
    Object.assign(s.uniforms, uniforms, { spots: { value: Array.from({ length: MOST }, (_, i) => new T.Vector3(spots[i]?.x ?? 9, spots[i]?.z ?? 9, spots[i]?.r ?? 0)) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 part;varying vec3 vRest;varying vec4 vPart;varying vec3 vSea;${BEND}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      float wingAngle;vec3 wingAt=wingPlace(position,wingAngle);
      {float a=sign(position.x)*wingAngle,c=cos(a),n=sin(a);objectNormal=vec3(objectNormal.x*c-objectNormal.y*n,objectNormal.x*n+objectNormal.y*c,objectNormal.z);}`)
      .replace("#include <begin_vertex>", `
      vec3 transformed=wingAt;vRest=position;vPart=part;
      transformed.x+=part.w*part.w*sway.x;transformed.y+=part.w*part.w*.10*sin(beat.x-1.9);
      // The head fins: rolled forward while it swims, opened wide and down while it is cleaned.
      transformed.x+=sign(position.x)*part.z*part.z*sway.y*.10;transformed.y-=part.z*part.z*sway.y*.09;transformed.z-=part.z*part.z*sway.y*.05;`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvSea=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vRest;varying vec4 vPart;varying vec3 vSea;uniform vec3 ${ROLES.map(r => "m_" + r).join(",")};uniform vec3 spots[${MOST}];uniform vec3 seaTone;uniform vec2 sun;uniform float veil;
      float brush(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 u=b-a;float h=clamp(dot(p-a,u)/dot(u,u),0.,1.);return distance(p,a+h*u)-mix(ra,rb,h);}`)
      .replace("#include <color_fragment>", `
      vec3 r=vRest,col;float s=abs(r.x),rear=vPart.y;
      if(vPart.x>1.5)col=mix(m_mouth,m_back,.75*smoothstep(.47,.33,r.z));
      else if(vPart.x>.5){
        col=m_belly;
        // A cool band along the hind edge of the wings, and the wings a little darker toward their tips.
        col=mix(col,m_bellyShade,.85*(1.-smoothstep(.04,.30,rear-.06*sin(s*9.)))*smoothstep(.16,.42,s));
        col=mix(col,m_bellyShade,.35*smoothstep(.72,1.,s));
        // Five gill slits on each side.
        for(int i=0;i<5;i++){
          float k=float(i),z=.318-.050*k,x0=.078+.004*k,x1=.218-.008*k,bow=z+.20*(s-x0)-.55*(s-x0)*(s-x0);
          float w=.0078*smoothstep(x0-.008,x0+.014,s)*(1.-smoothstep(x1-.05,x1+.012,s));
          col=mix(col,m_gill,(1.-smoothstep(w,w+.006,abs(r.z-bow)))*step(.0012,w));
        }
        for(int i=0;i<${MOST};i++){vec3 q=spots[i];float d=distance(vec2(r.x,r.z),q.xy),w=max(fwidth(d),.004);col=mix(col,m_spot,1.-smoothstep(q.z-w,q.z+w,d));}
      }else{
        col=mix(m_back,m_light,.55*smoothstep(.12,.95,s)+.22*smoothstep(.2,.45,r.z));
        // The pale shoulders: from beside each eye back and inward, with the dark of the back running through between them.
        // Thin where it runs in toward the spine, broad on the shoulder, and thin again on the wing.
        vec2 q=vec2(s,r.z);
        float shoulder=min(brush(q,vec2(.080,.105),vec2(.235,.236),.008,.056),brush(q,vec2(.235,.236),vec2(.40,.170),.056,.010));
        shoulder=1.-smoothstep(-.022,.016,shoulder);
        col=mix(col,m_patch,shoulder*.95);
        col=mix(col,m_patch,.65*smoothstep(.90,.99,s));
        col=mix(col,m_edge,(1.-smoothstep(.0,.10,rear))*smoothstep(.12,.3,s)*.8);
        col=mix(col,m_patch,.75*smoothstep(.465,.48,r.z)*(1.-smoothstep(.10,.115,s))*(1.-step(.02,vPart.z)));
      }
      col=mix(col,m_light,vPart.z*.35);
      diffuseColor.rgb=col;`)
      // Light comes through the water from all sides under it: the white of the belly is never grey.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*step(.5,vPart.x)*.56;")
      // The net of sunlight goes over its back, and the water between it and the eye takes some of its colour.
      .replace("#include <opaque_fragment>", `
      {float up=clamp(normalize(cross(dFdx(vSea),dFdy(vSea))).y*(gl_FrontFacing?1.:-1.),-1.,1.);
      float lines=sin(vSea.x*1.9+sin(vSea.z*1.6+sun.x*.5))+sin(vSea.z*1.75+sin(vSea.x*2.-sun.x*.33));
      outgoingLight*=1.+sun.y*(1.-step(.5,vPart.x))*(smoothstep(.9,1.8,lines)-.16);
      outgoingLight=mix(outgoingLight,seaTone,veil);}
      #include <opaque_fragment>`);
  };
  return m;
}

// ---- One manta ----
// `glide`: a slow beat, now and then held for a while with the wings out. `clean`: smaller and slower, the wings a little raised.
const WAYS = { glide: { turn: 1.95, far: .74, rise: .06, open: 0 }, clean: { turn: 1.35, far: .36, rise: .16, open: 1 }, over: { turn: 1.2, far: .26, rise: .08, open: .35 } };
export function createManta({ pattern = 0, span = 5.2, colours = LOOK, start = 0 } = {}, asset) {
  const g = geometry(asset.scene), uniforms = { beat: { value: new T.Vector4() }, sway: { value: new T.Vector2() }, seaTone: { value: new T.Color(colours.sea) }, sun: { value: new T.Vector2(0, .3) }, veil: { value: 0 } };
  const node = new T.Group(), inner = new T.Group(), body = new T.Mesh(g.body, bodyMaterial(colours, PATTERNS[pattern], uniforms)), eyeMaterial = seaEyeMaterial(T, { gaze: [.45, .75, 1] }), eyes = new T.Mesh(g.eyes, eyeMaterial);
  body.name = "manta body";
  eyes.name = "manta eyes";
  node.name = "만타";
  inner.add(body, eyes);
  inner.scale.setScalar(span / 2);
  node.add(inner);
  let time = start, phase = start * 1.7;
  const now = { ...WAYS.glide }, beat = { phase, far: now.far, rise: now.rise };
  function pose() {
    // Now and then the beat is held and it only glides.
    const hold = ease(.55, .95, sin(time * .37 + start * 2.1)) * (1 - now.open);
    beat.phase = phase;
    beat.far = now.far * (1 - .72 * hold);
    beat.rise = now.rise + .10 * hold;
    const lift = -.045 * beat.far * sin(phase - .9);
    uniforms.beat.value.set(phase, beat.far, beat.rise, lift);
    uniforms.sway.value.set(.10 * sin(time * .9) + .05 * sin(time * 1.7), now.open);
    uniforms.sun.value.x = time;
    eyes.position.y = lift;
  }
  // How wide it is now beside its full span, for its shadow.
  Object.defineProperty(node.userData, "reach", { get: () => bent(1, beat).x });
  Object.assign(node.userData, {
    span, pattern, uniforms, shade: g.shade, line: g.line,
    beat,
    setTime(t) { time = start + t; phase = start * 1.7 + t * now.turn; pose(); },
    update(dt, state = "glide") {
      const step = min(dt, .1), to = WAYS[state] ?? WAYS.glide, k = 1 - Math.exp(-1.4 * step);
      for (const key in now) now[key] += (to[key] - now[key]) * k;
      time += step;
      phase += step * now.turn;
      pose();
    },
    inspect: () => ({ name: "만타", latin: "Mobula alfredi", span, triangles: g.body.attributes.position.count / 3 + g.eyes.index.count / 3, draws: 2, source: "Quaternius / Poly Pizza CC0" }),
    dispose() { body.material.dispose(); eyeMaterial.dispose(); },
  });
  pose();
  return node;
}

export async function loadManta() {
  const asset = await new GLTFLoader().loadAsync(new URL("../faceted-habitat/assets/manta-rest.glb?v=kid77", import.meta.url).href);
  return (id, options = {}) => {
    if (id !== "manta") throw Error("Not loaded: " + id);
    return createManta(options, asset);
  };
}
