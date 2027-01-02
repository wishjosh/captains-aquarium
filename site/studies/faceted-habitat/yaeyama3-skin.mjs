// What the living things of Yaeyama's third chapter share: one mesh and one draw for a whole animal, or for a whole shoal of
// them. The outline is moved in the vertex shader, the markings are painted from where a point lies on the resting body, broad
// facets stay flat, and the eyes are smooth balls with the breams' white, pupil and glint.
// The shader keeps three's own steps (project_vertex, opaque_fragment) whole, so the light of a scene can still be laid over it,
// and nothing here shines by itself: in the dark it is dark.
import * as T from "./runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { seaEyeSocket } from "./sea-eye.mjs?v=kid79";
export { T };

export const PART = { body: 0, pectoral: 1, tail: 2, dorsal: 3, anal: 4, rim: 5, eye: 6, beak: 7 };
const EYE = PART.eye.toFixed(1);

// Corners of one animal, gathered piece by piece. at: where the corner stands; rest: the place the markings are painted from;
// skin: [part, reach 0 at a fin's root to 1 at its edge, two more of the animal's own]; ball: the way out of an eyeball's middle.
export function corners() {
  const at = [], rest = [], skin = [], ball = [], index = [];
  const put = (p, r = p, s = [0, 0, 0, 0], b = [0, 0, 0]) => { at.push(...p); rest.push(...r); skin.push(s[0], s[1] ?? 0, s[2] ?? 0, s[3] ?? 0); ball.push(...b); return at.length / 3 - 1; };
  return {
    put, tri: (...ids) => index.push(...ids), quad: (a, b, c, d) => index.push(a, b, c, a, c, d),
    get count() { return at.length / 3; },
    // A smooth ball. `turn` finds the corner's place from the way out of the middle.
    eye(centre, radii, { across = 16, down = 11, skin: s = [PART.eye] } = {}) {
      const base = at.length / 3;
      for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
        const a = i / across * Math.PI * 2, b = j / down * Math.PI, way = [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)];
        put(way.map((v, k) => centre[k] + v * radii[k]), centre, s, way);
        if (i && j) { const q = base + j * (across + 1) + i, p = q - across - 1; if (j > 1) index.push(p - 1, q - 1, p); if (j < down) index.push(p, q - 1, q); }
      }
    },
    // The same ball with the rim all eyes have (sea-eye.mjs), laid on what has been gathered of the head so far. `out`: the way it bulges, square on the
    // head; `rim`: the skin of the rim's corners, which are painted from where they are. Gives the first corner of the rim: from there on the corners are the rim's.
    eyeWithRim(centre, radii, { out, rim, skin: s = [PART.eye], segments = 20, rings = 4 }) {
      const { inner, outer, back, cap, turn } = seaEyeSocket({ at: centre, radii, out }, index.map(i => at.slice(i * 3, i * 3 + 3)), segments);
      const ball = way => put(way.map((v, k) => centre[k] + v * radii[k]), centre, s, way), tip = ball(turn(0, 0));
      for (let i = 1; i <= rings; i++) for (let j = 0; j < segments; j++) ball(turn(cap * i / rings, j / segments));
      for (let j = 0; j < segments; j++) {
        const k = (j + 1) % segments;
        index.push(tip, tip + 1 + j, tip + 1 + k);
        for (let i = 1; i < rings; i++) { const near = tip + 1 + (i - 1) * segments, far = near + segments; index.push(near + j, far + j, far + k, near + j, far + k, near + k); }
      }
      const first = at.length / 3;
      for (const p of [...inner, ...outer, back]) put(p, p, rim);
      for (let j = 0; j < segments; j++) {
        const k = (j + 1) % segments, low = first + segments;
        index.push(first + j, low + j, low + k, first + j, low + k, first + k, low + j, low + segments, low + k);
      }
      return first;
    },
    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
      g.setAttribute("rest", new T.Float32BufferAttribute(rest, 3));
      g.setAttribute("skin", new T.Float32BufferAttribute(skin, 4));
      g.setAttribute("ball", new T.Float32BufferAttribute(ball, 3));
      g.setIndex(index);
      g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    },
  };
}

// Connected pieces of a source mesh, by corners that share a place: [{ ids, lo, hi }].
export function pieces(points, index) {
  const places = new Map(), id = points.map(v => { const k = v.map(n => n.toFixed(4)).join(); if (!places.has(k)) places.set(k, places.size); return places.get(k); }), up = [...places.values()];
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) { up[root(id[index[i + 1]])] = root(id[index[i]]); up[root(id[index[i + 2]])] = root(id[index[i]]); }
  const found = new Map();
  points.forEach((v, i) => { const k = root(id[i]); if (!found.has(k)) found.set(k, { ids: [], lo: [1e3, 1e3, 1e3], hi: [-1e3, -1e3, -1e3] }); const piece = found.get(k); piece.ids.push(i); v.forEach((n, a) => { piece.lo[a] = Math.min(piece.lo[a], n); piece.hi[a] = Math.max(piece.hi[a], n); }); });
  return [...found.values()];
}

export const PAINT_TOOLS = `
  float within(float v,float a,float b){float w=max(fwidth(v),.012);return smoothstep(a-w,a+w,v)*(1.0-smoothstep(b-w,b+w,v));}
  float dot2(vec2 q,float r){float d=length(q),w=max(fwidth(d),.01);return 1.0-smoothstep(r-w,r+w,d);}
  float grain(vec3 q){return fract(sin(dot(floor(q),vec3(127.1,311.7,74.7)))*43758.5453);}`;
// `lid`: 0 the eye is wide open, 1 it is shut and shows the skin's colour. `aim`: how much higher than straight ahead it looks.
const EYE_PAINT = `
  vec3 e=normalize(vWay);float s=vRest.x<0.0?-1.0:1.0;vec3 gaze=normalize(vec3(s*eyeAim.x,eyeAim.y,1.0));
  float d=dot(e,gaze),w=max(fwidth(d),.012),pupil=smoothstep(cos(eyeAim.z)-w,cos(eyeAim.z)+w,d);
  float g=dot(e,normalize(gaze+vec3(0.0,.28,.10))),glint=smoothstep(cos(.125),cos(.085),g)*pupil;
  vec3 look=mix(vec3(.80,.815,.80),vec3(.006,.009,.008),pupil);look=mix(look,vec3(.98),glint);`;

// uniforms: { name: { value } }, attributes and varyings are GLSL. `shape` moves `p` (a point) and `way` (the ball's way out);
// `paint` mixes into `col` from r (the resting place), part, reach and vSkin. `thin`: GLSL telling a fin from the solid body.
export function livingMaterial({ name, uniforms, head = "", shape, common = "", paint, lid = "0.0", roughness = .68, thin = "part>.5&&part<4.5", aim = [1.4, .10, .94] }) {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness, metalness: 0, side: T.DoubleSide });
  m.name = "yaeyama3 " + name; m.customProgramCacheKey = () => "yaeyama3-" + name;
  const own = { eyeAim: { value: new T.Vector3(...aim) }, ...uniforms };
  const names = Object.entries(own).map(([k, u]) => { const v = Array.isArray(u.value) ? u.value[0] : u.value; return `uniform ${v?.isColor || v?.isVector3 ? "vec3" : v?.isVector4 ? "vec4" : v?.isVector2 ? "vec2" : "float"} ${k}${Array.isArray(u.value) ? `[${u.value.length}]` : ""};`; }).join("");
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 skin;attribute vec3 rest,ball;varying vec4 vSkin;varying vec3 vRest,vWay,vBall;${names}${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vSkin=skin;vRest=rest;vWay=ball;
      {float part=skin.x,reach=skin.y;vec3 p=transformed,way=ball;${shape}
      transformed=p;
      #ifdef USE_INSTANCING
        way=mat3(instanceMatrix)*way;
      #endif
      vBall=normalMatrix*way;}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec4 vSkin;varying vec3 vRest,vWay,vBall;${names}${PAINT_TOOLS}${common}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      {vec3 r=vRest,col=vec3(1.0);float part=vSkin.x,reach=vSkin.y;
      ${paint}
      if(abs(part-${EYE})<.4){${EYE_PAINT}col=mix(look,col,${lid});}
      diffuseColor.rgb=col;}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      if(abs(vSkin.x-${EYE})<.4)roughnessFactor=mix(.28,roughnessFactor,${lid});`)
      // The ball is smooth. A fin is a thin film: it takes the light from above on both of its faces.
      .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
      {float part=vSkin.x;if(abs(part-${EYE})<.4)normal=normalize(vBall);
      else if(${thin})normal=normalize(mix(normal,normalize((viewMatrix*vec4(-.28,.92,.28,0.0)).xyz),.6));}`);
  };
  return m;
}
