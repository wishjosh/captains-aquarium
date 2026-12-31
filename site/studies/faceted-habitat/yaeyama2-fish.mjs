// The fish of Yaeyama's second chapter, each on its own free animal by Quaternius (CC0): two anemonefish, the moorish
// idol, a butterflyfish and the cleaner wrasse. The rig and the native swim stay; the outline is moved a little, the
// markings are painted from where a point lies on the resting body, and the eyes take the breams' white, pupil and glint.
// Body and eyes: two draws a fish. Nose +Z, up +Y, like every fish of the game. The colours come from outside.
import * as T from "./runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { clone } from "./runtime/vendor/SkeletonUtils.js?v=kid67";
import { colourSnapper } from "./snapper-appearance.mjs?v=kid67";

const { sin, cos, abs, min, max, exp, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const far = 1e3;

// In all of this a point of the resting body is (x sideways, y toward the tail, z toward the back) in hundredths of the source
// unit: a fish is about 5 long and 2.5 high. `shape` moves a point, `eye` is how large the ball is beside the source's.
// `paint` is GLSL: r the point before `shape`, part (0 body, 1 pectoral, 2 tail, 3 dorsal, 4 anal, 5 eyelid, 6 streamer), reach 0 to 1
// from a fin's root to its edge, dark 1 where the source gave the fin a dark edge. It mixes the colours named in the palette into col.
export const REEF_FISH = {
  ocellaris: { name: "주황 흰동가리", latin: "Amphiprion ocellaris", length: .76, eye: 1,
    shape: (x, y, z) => [x * .86, y, z * 1.06], extra: anemoneFins, dip: [1.53, 1.37, 1.30, 1.31, 1.22, 1.15], // black-edged, with a dent before its soft rear part
    paint: `
      col=mix(belly,side,smoothstep(-1.0,-.25,r.z));col=mix(col,back,smoothstep(.45,1.1,r.z));
      if(part<.5||part>4.5){
        float z=r.z-.05,bulge=exp(-z*z/.42);
        stripe(col,r.y,-.62,-.22-.14*z*z);
        stripe(col,r.y,.86-.50*bulge,1.24);
        stripe(col,r.y,1.80,2.16);
      }else{col=mix(side,back,.45*(1.0-reach));col=mix(col,ink,rim);}` },
  clarkii: { name: "흰동가리", latin: "Amphiprion clarkii", length: .92, eye: 1,
    shape: (x, y, z) => [x * .84, y, z * 1.14], extra: anemoneFins, dip: [1.60, 1.48, 1.41, 1.37, 1.30, 1.23],
    paint: `
      float face=1.0-smoothstep(-.62,-.50,r.y);
      col=mix(side,back,smoothstep(-.2,.9,r.z));col=mix(col,belly,(1.0-smoothstep(-.95,-.62,r.z))*(1.0-smoothstep(.2,.9,r.y)));
      col=mix(col,accent,face);
      if(part<.5||part>4.5){
        band(col,r.y,-.56,-.16-.10*r.z*r.z);
        band(col,r.y,.74+.06*r.z,1.22);
        col=mix(col,tail,smoothstep(1.98,2.04,r.y));
      }else if(part<1.5)col=mix(accent,tail,smoothstep(.1,.6,reach));
      else if(part<2.5)col=mix(tail,light,.10*reach);
      else if(part<3.5){col=back;col=mix(col,accent,rim);}
      else col=mix(accent,tail,smoothstep(.2,.9,reach));` },
  // A high thin disc with a long white streamer from the top of its back fin; black and pale bands, a yellow rear, a black tail.
  idol: { name: "깃대돔", latin: "Zanclus cornutus", length: 1, eye: .94, eyeShift: [-.14, 0, .14],
    // The disc is taller than the source's and the tip of the back fin points up and back.
    shape: (x, y, z, part) => part === 2 ? [x, y * .95 + .22, z * .86] : [x * .66, y < -1.3 ? -1.3 + (y + 1.3) * 1.25 : y, z * 1.24 + (z > .9 ? max(0, y) * .34 * smooth(.9, 1.35, z) : 0)],
    extra: streamer,
    paint: `
      float lean=r.y-.10*r.z;
      col=mix(light,tail,smoothstep(-.05,.50,lean));
      col=mix(col,ink,within(lean,-1.24,-.40));
      float high=1.0-within(r.z,1.13,9.0)*step(-.38,lean);
      col=mix(col,ink,within(lean,.52,1.24)*high);
      col=mix(col,tail,within(lean,1.24,9.0)*step(-.7,r.z)*high);col=mix(col,ink,step(r.z,-.7)*within(lean,1.2,9.0));
      col=mix(light,col,high);
      if(part<.5){float snout=1.0-smoothstep(-1.36,-1.32,r.y);col=mix(col,light,snout);col=mix(col,accent,snout*smoothstep(.16,.20,r.z-.0)*within(r.y,-1.78,-1.36));}
      if(part>.5&&part<1.5)col=mix(light,tail,.45);
      if(part>1.5&&part<2.5){col=ink;col=mix(col,light,smoothstep(.86,.90,reach));}
      if(part>4.5&&part<5.5)col=ink;
      if(part>5.5)col=light;` },
  // A round yellow disc with a black bar through the eye and a white one behind it, fine lines along the body.
  butterfly: { name: "나비고기", latin: "Chaetodon auripes", length: 1.15, eye: .92, eyeShift: [-.10, 0, .08],
    // The square rear of the source is rounded off and its forked tail made a small fan.
    shape: (x, y, z, part) => {
      const h = abs(z), corner = smooth(.95, 1.25, h) * smooth(.6, .9, y), bulge = .30 * smooth(.6, 1.1, y) * max(0, 1 - h / 1.2);
      if (part === 2) return [x, y * .95 + .28 + .30 * (1 - min(1, h / 1.28)), z * .62];
      return [x * .70, y < -1.2 ? -1.2 + (y + 1.2) * .50 : (y + bulge) * 1.08 - corner * (.12 + .72 * max(0, y - .85)), z * 1.12 * (1 - .11 * corner)];
    },
    paint: `
      float v=abs(r.z)/1.45;
      col=mix(belly,side,smoothstep(-1.1,-.1,r.z));col=mix(col,back,smoothstep(.3,1.3,r.z));
      float line=abs(fract(r.z*3.6+.10*r.y)-.5),w=max(fwidth(r.z*3.6),.02);
      col=mix(col,accent,.55*(1.0-smoothstep(.10-w,.10+w,line))*smoothstep(-.05,.15,r.y)*(1.0-smoothstep(1.15,1.45,r.y))*(1.0-smoothstep(.62,.74,v)));
      band(col,r.y,-.62,-.22+.10*r.z);
      col=mix(col,ink,within(r.y,-1.14+.06*r.z,-.56));
      if(part<.5)col=mix(col,light,1.0-smoothstep(-1.12,-1.08,r.y));
      if(part>.5&&part<1.5)col=mix(side,light,.35);
      if(part>1.5&&part<2.5){col=side;col=mix(col,ink,within(reach,.60,.80));col=mix(col,light,smoothstep(.79,.81,reach));}
      if(part>4.5&&part<5.5)col=mix(light,ink,smoothstep(-1.10,-1.02,r.y));` },
  // A thin little wrasse: a black line that widens from the snout to the tail, pale in front and bright blue behind.
  cleaner: { name: "청줄청소놀래기", latin: "Labroides dimidiatus", length: .95, eye: 1.32, eyeShift: [-.12, .04, .06],
    shape: (x, y, z, part) => part === 1 ? [x * .74 - Math.sign(x) * .02, y * .9 * 1.6, z * .8] : part === 2 ? [x, 1.60 * 1.62 + (y - 1.67) * .95, z * .80] : [x * .72, y * 1.62, z * (part ? .80 : .92)],
    paint: `
      float go=smoothstep(-.9,1.7,r.y);vec3 blue=mix(side,back,go);
      col=mix(mix(light,belly,smoothstep(-.2,1.3,r.y)),blue,smoothstep(-.05,.25,r.z)*.75+go*.25);
      float wide=mix(.115,.36,smoothstep(-1.4,1.9,r.y)),mid=mix(.20,.05,smoothstep(-1.2,.6,r.y));
      if(part<.5||part>4.5)col=mix(col,ink,within(r.z,mid-wide,mid+wide));
      if(part>.5&&part<1.5)col=mix(light,side,.4);
      if(part>1.5&&part<2.5){col=back;col=mix(col,ink,within(r.z,-.40,.40));}
      if(part>2.5&&part<3.5){col=mix(ink,back,smoothstep(.45,.55,reach));}
      if(part>3.5&&part<4.5)col=mix(belly,back,smoothstep(.2,.9,reach));` },
};
// What the source's clownfish lacks: the web that makes one back fin of its two (FishBase gives both anemonefish a single one), and the pair of fins under the belly.
// Drawn in the resting body's own places. `dip`: how high the web's edge is at four places between the two, and where the band along its edge begins at two of them.
function anemoneFins(all) {
  const { spec: { shape, dip: [a, b, c, d, low, last] } } = all, at = [], part = [], joints = [], weights = [], index = [];
  const near = (x, y, z, kind) => all.at.reduce((best, v, i) => { const far = (v[0] - x) ** 2 + (v[1] - y) ** 2 + (v[2] - z) ** 2; return all.part[i] === kind && far < best[1] ? [i, far] : best; }, [0, far])[0];
  const put = (p, kind, reach, dark, joint, weight) => { at.push(shape(...p, kind)); part.push([kind, reach, dark]); joints.push(joint); weights.push(weight); return at.length - 1; };
  // The web bends with the end of the front one, then more and more with the start of the hind one.
  const front = near(0, .29, 1.39, 3), hind = near(0, .99, 1.16, 3), of = (list, i) => list[i].slice(0, 2);
  const web = (y, z, dark) => { const t = clamp((y - .29) / .70, 0, 1); return put([0, y, z], 3, mix((z - .87) / .95, (z - .36) / .99, t), dark, [...of(all.joints, front), ...of(all.joints, hind)], [...of(all.weights, front).map(w => w * (1 - t)), ...of(all.weights, hind).map(w => w * t)]); };
  const foot = [[.06, 1.05], [.35, .98], [.65, .85], [.90, .70]].map(p => web(...p, 0)), seam = [[.29, 1.39], [.50, low], [.72, last], [.99, 1.16]], top = seam.map(p => web(...p, 0));
  for (let i = 0; i < 3; i++) index.push(foot[i], foot[i + 1], top[i], top[i], foot[i + 1], top[i + 1]);
  const under = [[.27, 1.47], ...seam, [1.04, 1.24]].map(p => web(...p, 1)), edge = [[-.03, 1.75], [.27, a], [.55, b], [.80, c], [1.04, d], [1.28, 1.35]].map(p => web(...p, 1));
  for (const [i, j, k] of [[0, 1, 1], [1, 2, 1], [2, 3, 2], [3, 4, 3], [4, 5, 3]]) index.push(under[i], under[j], edge[k]);
  index.push(edge[0], under[0], edge[1], under[2], edge[2], edge[1], under[3], edge[3], edge[2], under[5], edge[4], edge[3], under[5], edge[5], edge[4]);
  // The pair under the belly: out, down and back from behind the gills, its tip in the colour of the other edges.
  const root = near(0, -.29, -1.08, 0), fin = (s, p, reach, dark) => put([p[0] * s, p[1], p[2]], 4, reach, dark, all.joints[root], all.weights[root]);
  for (const s of [-1, 1]) {
    const [p, q, r, t] = [[.20, -.42, -.98], [.33, -.10, -1.30], [.35, .26, -1.24], [.20, -.06, -1.02]], base = [[p, 0], [q, .7], [r, .7], [t, 0]].map(([v, reach]) => fin(s, v, reach, 0)), tip = [q, [.41, .34, -1.44], r].map((v, i) => fin(s, v, i === 1 ? 1 : .7, 1));
    index.push(base[0], base[1], base[2], base[0], base[2], base[3], ...tip);
  }
  return { at, part, joints, weights, index };
}
// The idol's streamer: a thin three-sided whip on the tip of the back fin, carried by the bone that carries the tip.
function streamer(all, moved) {
  const tip = all.at.reduce((best, v, i) => all.part[i] === 0 && v[2] > 1.3 && v[1] > all.at[best][1] ? i : best, all.at.findIndex((v, i) => all.part[i] === 0 && v[2] > 1.3)), from = moved[tip];
  const S = 9, at = [], part = [], joints = [], weights = [], index = [], put = (p, t) => { at.push(p); part.push([6, t, 0]); joints.push(all.joints[tip]); weights.push(all.weights[tip]); return at.length - 1; };
  // Back and a little up, then over and down behind the tail.
  const path = t => [0, from[1] - .30 + 3.1 * t, from[2] - .15 + 1.45 * t - 2.0 * t * t * t];
  for (let k = 0; k <= S; k++) { const t = k / S, p = path(t), r = mix(.075, .035, t); for (let j = 0; j < 3; j++) { const a = j / 3 * PI * 2 + PI / 2; put([p[0] + cos(a) * r, p[1], p[2] + sin(a) * r * 1.3], t); } }
  const end = put(path(1.06), 1.06);
  for (let k = 0; k <= S; k++) for (let j = 0; j < 3; j++) { const a = k * 3 + j, b = k * 3 + (j + 1) % 3; if (k < S) index.push(a, a + 3, b, b, a + 3, b + 3); else index.push(a, end, b); }
  return { at, part, joints, weights, index };
}

// The breams' faint fin rays: `v` counts them across the fin. Where a ray is too thin for the screen the fin is left plain.
const PATTERN_TOOLS = `
  float finRays(float v,float on){return 1.+(.26*smoothstep(.3,.93,cos(v*6.2831853))-.10)*on*(1.-smoothstep(.16,.48,fwidth(v)));}
  float within(float v,float a,float b){float w=max(fwidth(v),.012);return smoothstep(a-w,a+w,v)*(1.0-smoothstep(b-w,b+w,v));}
  void band(inout vec3 col,float v,float a,float b){col=mix(col,reef_light,within(v,a,b));}
  void stripe(inout vec3 col,float v,float a,float b){col=mix(col,reef_ink,within(v,a-.085,b+.085));col=mix(col,reef_light,within(v,a,b));}`;
const ROLES = ["back", "side", "belly", "ink", "light", "accent", "tail"];

function bodyMaterial(kind, spec, colours, flap) {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: .68, metalness: 0, side: T.DoubleSide });
  m.name = kind + " reef body"; m.customProgramCacheKey = () => kind + "-reef-body-1";
  m.onBeforeCompile = s => {
    for (const role of ROLES) s.uniforms["reef_" + role] = { value: new T.Color(colours[role] ?? colours.side) };
    Object.assign(s.uniforms, { reefFlap: flap.angle, reefRoot: flap.root, reefTime: flap.time });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec3 reefRest;attribute vec3 reefPart;varying vec3 vReef;varying vec3 vReefPart;uniform float reefFlap,reefTime;uniform vec3 reefRoot;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vReef=reefRest;vReefPart=reefPart;
      if(reefPart.x>.5&&reefPart.x<1.5){float s=sign(position.x),a=s*reefFlap,c=cos(a),n=sin(a);vec2 q=position.xy-vec2(s*reefRoot.x,reefRoot.y);transformed.xy=vec2(s*reefRoot.x,reefRoot.y)+vec2(q.x*c-q.y*n,q.x*n+q.y*c);}
      if(reefPart.x>5.5){float t=reefPart.y;transformed.x+=t*t*.0045*sin(reefTime*2.2-t*3.6);transformed.z+=t*t*.0022*sin(reefTime*1.7-t*3.0);}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vReef;varying vec3 vReefPart;uniform vec3 ${ROLES.map(r => "reef_" + r).join(",")};${PATTERN_TOOLS}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      {vec3 r=vReef,${ROLES.map(k => k + "=reef_" + k).join(",")},col=side;float part=vReefPart.x,reach=vReefPart.y,rim=smoothstep(.45,.55,vReefPart.z);
      // The source darkens the edge of one pectoral fin only; both take it here by their length.
      if(part>.5&&part<1.5)rim=within(reach,.74,9.0);
      ${spec.paint}
      if(part>.5&&part<4.5)col*=finRays(part<1.5?atan(r.z-.05,1.1-r.y)*4.6:part<2.5?atan(r.z,r.y-.6)*5.4:(r.y-.5*abs(r.z))*4.2,smoothstep(.04,.3,reach));
      diffuseColor.rgb=col;}`)
      // A thin fin seen from its unlit side would go grey: part of its own colour shows whatever the light.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif(vReefPart.x>.5&&vReefPart.x<4.5){totalEmissiveRadiance+=diffuseColor.rgb*.34;diffuseColor.rgb*=.68;}");
  };
  return m;
}

// Everything but the eyeballs as one skin: { position, rest, part, skinIndex, skinWeight, index } in hundredths, with
// each connected piece named by where it sits.
function join(meshes, spec) {
  const at = [], joints = [], weights = [], dark = [], index = [], isEye = [];
  for (const mesh of meshes) {
    const g = mesh.geometry, p = g.attributes.position, base = at.length, name = mesh.material.name;
    for (let i = 0; i < p.count; i++) {
      at.push([p.getX(i) * 100, p.getY(i) * 100, p.getZ(i) * 100]); isEye.push(name === "Eyes"); dark.push(/_Dark$/.test(name) ? 1 : 0);
      joints.push([0, 1, 2, 3].map(k => g.attributes.skinIndex.getComponent(i, k))); weights.push([0, 1, 2, 3].map(k => g.attributes.skinWeight.getComponent(i, k)));
    }
    for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i));
  }
  // Pieces: corners that share a place are one.
  const places = new Map(), id = at.map(v => { const k = v.map(n => n.toFixed(3)).join(); if (!places.has(k)) places.set(k, places.size); return places.get(k); }), up = [...places.values()];
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) { up[root(id[index[i + 1]])] = root(id[index[i]]); up[root(id[index[i + 2]])] = root(id[index[i]]); }
  const pieces = new Map();
  at.forEach((v, i) => { const k = root(id[i]); if (!pieces.has(k)) pieces.set(k, { ids: [], lo: [far, far, far], hi: [-far, -far, -far], eye: false }); const piece = pieces.get(k); piece.ids.push(i); piece.eye ||= isEye[i]; v.forEach((n, a) => { piece.lo[a] = min(piece.lo[a], n); piece.hi[a] = max(piece.hi[a], n); }); });
  const list = [...pieces.values()], part = new Float32Array(at.length), reach = new Float32Array(at.length), tailEnd = max(...list.map(q => q.hi[1]));
  let pectoral = null;
  for (const q of list) {
    const flat = max(abs(q.lo[0]), abs(q.hi[0])) < .02, side = max(q.lo[0], -q.hi[0], 0);
    const kind = q.eye ? 5 : flat ? (q.hi[1] > tailEnd - .02 ? 2 : q.lo[2] > 0 ? 3 : 4) : side > .3 ? 1 : 0;
    if (kind === 1 && q.lo[0] > 0) pectoral = q;
    for (const i of q.ids) {
      const v = at[i]; part[i] = kind;
      reach[i] = kind === 1 ? (abs(v[0]) - side) / (max(abs(q.lo[0]), abs(q.hi[0])) - side) : kind === 2 ? (v[1] - q.lo[1]) / (q.hi[1] - q.lo[1]) : kind === 3 ? (v[2] - q.lo[2]) / (q.hi[2] - q.lo[2]) : kind === 4 ? (q.hi[2] - v[2]) / (q.hi[2] - q.lo[2]) : 0;
    }
  }
  return { at, joints, weights, dark, index, isEye, part, reach, pectoral, spec };
}

// `length` is snout to tail tip in game units.
export function createReefFish(asset, { kind, colours, length = REEF_FISH[kind]?.length }) {
  const spec = REEF_FISH[kind]; if (!spec) throw Error("Unknown reef fish " + kind);
  const model = clone(asset.scene), meshes = [], owned = [];
  model.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  const eyes = meshes.find(o => o.material.name === "Eyes"), host = meshes.find(o => o !== eyes); if (!eyes) throw Error("Eyes missing in " + kind);
  const all = join([...meshes].sort((a, b) => (a === eyes) - (b === eyes)), spec), balls = all.at.length - eyes.geometry.attributes.position.count;
  // Each eye moves as one with the head and only grows or shrinks about its own middle.
  const centres = [-1, 1].map(side => { const b = new T.Box3(); all.at.forEach((v, i) => { if (i >= balls && v[0] * side > 0) b.expandByPoint(new T.Vector3(...v)); }); return b.getCenter(new T.Vector3()).toArray(); });
  const lift = spec.eyeShift ?? [0, 0, 0];
  const moved = all.at.map((v, i) => {
    if (all.part[i] !== 5) return spec.shape(...v, all.part[i], all.reach[i]);
    const side = v[0] < 0 ? 0 : 1, c = centres[side], to = spec.shape(...c, 0, 0);
    return v.map((n, a) => to[a] + (a ? lift[a] : (side ? 1 : -1) * lift[0]) + (n - c[a]) * spec.eye);
  });
  const root = new T.Vector3(); if (all.pectoral) { const q = all.pectoral, near = q.ids.reduce((a, i) => all.at[i][0] < all.at[a][0] ? i : a, q.ids[0]); root.fromArray(moved[near]).multiplyScalar(.01); }
  const flap = { angle: { value: 0 }, root: { value: root }, time: { value: 0 } };
  const extra = spec.extra?.(all, moved) ?? null;

  const g = new T.BufferGeometry(), flat = (list, k) => new T.Float32BufferAttribute(list.flat().map(v => v * k), 3);
  const n = balls, put = (list, more) => [...list.slice(0, n), ...more ?? []];
  g.setAttribute("position", flat(put(moved, extra?.at), .01));
  g.setAttribute("reefRest", flat(put(all.at, extra?.at), 1));
  const parts = []; for (let i = 0; i < n; i++) parts.push([all.part[i], all.reach[i], all.dark[i]]);
  g.setAttribute("reefPart", flat([...parts, ...extra?.part ?? []], 1));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(put(all.joints, extra?.joints).flat(), 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(put(all.weights, extra?.weights).flat(), 4));
  g.setIndex([...all.index.filter((_, i) => all.index[i - i % 3] < n), ...(extra?.index ?? []).map(i => i + n)]);
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); owned.push(g);
  const skin = new T.SkinnedMesh(g, bodyMaterial(kind, spec, colours, flap)); owned.push(skin.material);
  skin.name = kind + " body"; skin.position.copy(host.position); skin.quaternion.copy(host.quaternion); skin.scale.copy(host.scale);
  host.parent.add(skin); skin.bind(host.skeleton, host.bindMatrix.clone());
  meshes.forEach(o => { if (o !== eyes) o.removeFromParent(); });
  const e = eyes.geometry = eyes.geometry.clone(); owned.push(e);
  for (let i = 0; i < e.attributes.position.count; i++) e.attributes.position.setXYZ(i, ...moved[n + i].map(v => v * .01));
  e.computeVertexNormals(); eyes.userData.sourceMaterial = "Eyes";
  // colourSnapper knows an eye by the snapper's mesh name; lent for the call.
  eyes.name = "RedSnapper_2"; colourSnapper({ traverse: fn => fn(eyes) }).forEach(m => owned.push(m)); eyes.name = kind + " eyes";
  for (const o of [skin, eyes]) { o.frustumCulled = false; o.castShadow = true; }

  const mixer = new T.AnimationMixer(model), clip = asset.animations.find(a => a.name.endsWith("Swimming_Normal")); if (!clip) throw Error("Native swim missing");
  mixer.clipAction(clip).play(); mixer.update(0);
  // From rest space to game units: the source sits in a hundredfold frame with its nose toward +Z.
  let nose = far, tail = -far; moved.forEach(v => { nose = min(nose, v[1]); tail = max(tail, v[1]); });
  const grow = length / (tail - nose), middle = (nose + tail) / 2;
  const node = new T.Group(), tilt = new T.Group(), frame = new T.Group(); node.name = spec.name; node.add(tilt); tilt.add(frame); frame.add(model);
  frame.scale.setScalar(grow); frame.position.set(0, 0, middle * grow);

  let time = 0, swim = 0; const now = { guard: 0, peek: 0, hide: 0, peck: 0, dance: 0, clean: 0 };
  // The pivot a pose turns about: 0 the middle of the fish, 1 its nose, -1 its tail.
  const turn = (pitch, yaw, about, x = 0, y = 0, z = 0) => { tilt.rotation.set(pitch, yaw, 0, "YXZ"); const p = about * length / 2; tilt.position.set(x - p * sin(yaw) * cos(pitch), y + p * sin(pitch), z + p * (1 - cos(yaw) * cos(pitch))); };
  function pose() {
    mixer.setTime(swim * .72 % clip.duration); flap.time.value = time;
    flap.angle.value = sin(time * mix(3.6, 9, max(now.guard, now.dance))) * mix(.16, .34, max(now.guard, now.peek, now.dance));
    spec.pose ? spec.pose({ now, time, length, turn }) : turn(0, 0, 0);
  }
  Object.assign(node.userData, {
    // `body` is what a pose moves: ask it for the place of the fish among the tentacles.
    length, body: tilt, setTime(t) { time = swim = t; pose(); },
    setPose(state, t = time) { for (const k in now) now[k] = k === state ? 1 : 0; time = swim = t; pose(); },
    // The state is eased into by itself.
    update(dt, state = "swim") {
      const step = min(dt, .1); time += step; for (const k in now) now[k] += ((k === state ? 1 : 0) - now[k]) * (1 - exp(-5 * step));
      swim += step * (1 + 1.5 * now.guard + .6 * now.dance - .5 * now.peck - .45 * now.peek - .6 * now.hide); pose();
    },
    inspect: () => ({ kind, name: spec.name, latin: spec.latin, length, triangles: (g.index.count + e.index.count) / 3, source: "Quaternius / Poly Pizza CC0" }),
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(model); owned.forEach(o => o.dispose()); host.skeleton.dispose(); },
  });
  pose(); return node;
}

// ---- How each one moves ----
// An anemonefish at home: its place is among the tentacles. 'peek' lifts the face out toward +Z and looks about,
// 'hide' sinks it back in, 'guard' darts from side to side in front.
const athome = ({ now, time, length, turn }) => {
  const dart = sin(time * 5.2), look = sin(time * .9) * .35 + sin(time * 2.3) * .08;
  turn(-.42 * now.peek + .10 * now.hide + .05 * sin(time * 1.6), now.guard * 1.05 * cos(time * 5.2) + now.peek * look, 0,
    now.guard * dart * length * .62, now.peek * length * (.10 + .03 * sin(time * 2.1)) - now.hide * length * .78, now.peek * length * .06 + now.guard * length * .12 * abs(dart) - now.hide * length * .10);
};
REEF_FISH.ocellaris.pose = athome; REEF_FISH.clarkii.pose = athome;

// The butterflyfish: 'peck' tips it onto its snout and it jabs at the ground, a few quick bites and a look.
REEF_FISH.butterfly.pose = ({ now, time, length, turn }) => { const jab = max(0, sin(time * 9)) ** 2 * (sin(time * 1.5) > -.45 ? 1 : 0); turn(now.peck * (.86 + .10 * jab) + .04 * sin(time * 1.3), now.peck * .16 * sin(time * 1.5), now.peck * .1, 0, -now.peck * length * (.05 + .05 * jab), now.peck * length * .03 * jab); };
REEF_FISH.idol.pose = ({ time, turn }) => turn(.045 * sin(time * 1.1), .05 * sin(time * .8), 0);
// The cleaner: 'dance' swings its hind part up and down about its nose, 'clean' goes along the guest's side in small nibbles.
REEF_FISH.cleaner.pose = ({ now, time, length, turn }) => {
  const nip = max(0, sin(time * 8)) ** 2;
  turn(now.dance * .52 * sin(time * 7.2) + now.clean * .14 * sin(time * 2.6), now.clean * .30 * sin(time * 1.7), now.dance * .8,
    now.clean * length * .16 * sin(time * 1.7), now.dance * length * .05 * sin(time * 3.6) + now.clean * length * .07 * sin(time * 2.6), now.clean * length * .06 * nip);
};

// A few of one kind side by side, noses the same way: each keeps its own beat and drifts a little in its place.
export function createReefGroup(asset, { count = 2, gap, ...options }) {
  const node = new T.Group(), fish = Array.from({ length: count }, () => createReefFish(asset, options)), length = fish[0].userData.length, wide = gap ?? length * .85; let time = 0;
  node.name = fish[0].name + " " + count;
  const place = () => fish.forEach((f, i) => { const t = time * .7 + i * 2.1; f.position.set((i - (count - 1) / 2) * wide + .05 * length * sin(t), .07 * length * sin(t * 1.3) + (i % 2 ? .10 : 0) * length, (i % 2 ? -.32 : 0) * length + .06 * length * cos(t)); f.rotation.y = .05 * sin(t * .9); });
  fish.forEach((f, i) => { node.add(f); if (i) f.scale.setScalar(.92); });
  const each = (dt, state) => { time += min(dt, .1); fish.forEach((f, i) => f.userData.update(dt * (1 + .06 * i), state)); place(); };
  fish.forEach((f, i) => f.userData.setTime(i * 1.3)); place();
  Object.assign(node.userData, { count, length, fish, update: each, setTime(t) { time = t; fish.forEach((f, i) => f.userData.setTime(t * (1 + .06 * i) + i * 1.3)); place(); }, dispose() { fish.forEach(f => f.userData.dispose()); } });
  return node;
}
