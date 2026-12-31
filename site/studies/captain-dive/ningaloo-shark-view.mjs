// The whale shark as it is seen: a body in broad facets with its three ridges, painted from its own pattern of spots, bent by the same wave as
// the rules in ningaloo-shark.mjs. createShark({ pattern }) gives one THREE.Object3D, one body length long inside and scaled; nose +Z, up +Y, as all creatures.
// Its middle is the middle of its length, on the line of its spine. draw(shark, look, time) puts it where the rules have it.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { seaEyeGeometry, seaEyeMaterial, seaEyeSocket } from "../faceted-habitat/sea-eye.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";
import { SHARK, WAVE, TOP, BELLY, along, halfWidth, bend } from "./ningaloo-shark.mjs?v=kid72";
import { HIDE, SCAR, paintHide } from "./ningaloo-spots.mjs?v=kid72";
import { SCARS, RIM, wears, flankScars } from "./ningaloo-scars.mjs?v=kid72";

const { PI, sin, cos, abs, min, max, hypot, atan } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LOOK = paint.ningaloo.shark;
// Everything below is built in body lengths, as (east, up, u): east is its right side, u runs from snout to tail. Here it becomes a place of the model.
export const put = (east, up, u) => [-east, up, .5 - u];

// ---- A slice through the body ----
// Eleven corners on each side from the spine to the middle of the belly. `ridge`: 1 on a ridge, -1 in the groove beside it. The lowest ridge runs
// out into the keel of the tail stalk.
const CORNERS = [[90, .5], [75, -.6], [60, 1], [45, -.8], [32, 1], [17, -.8], [3, 1.2], [-17, 0], [-40, 0], [-65, 0], [-90, 0]];
function slice(u) {
  const w = halfWidth(u) / SHARK.long, t = along(TOP, u), b = along(BELLY, u), box = mix(1.55, 2, ease(.02, .3, u)) / 2 * 1;
  const raised = ease(.13, .3, u) * .055, keel = ease(.66, .78, u) * ease(.95, .88, u);
  return CORNERS.map(([degrees, ridge], i) => {
    const a = degrees * PI / 180, c = Math.pow(abs(cos(a)), box) * (i % 10 ? 1 : 0), s = Math.sign(sin(a)) * Math.pow(abs(sin(a)), box);
    const k = 1 + raised * ridge + (i === 6 ? keel * .75 : 0);
    return [w * c * k, (s > 0 ? t : b) * s * (i < 6 ? k : 1)];
  });
}
/** A place on the skin: `v` from the spine (0) to the belly (1). [out, up, and the way the skin faces there: out, up] */
export function skin(u, v) {
  const line = slice(clamp(u, 0, 1)), far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = clamp(v, 0, 1) * far.at(-1), i = clamp(far.findIndex(f => f > at) - 1, 0, 9), k = v >= 1 ? 1 : (at - far[i]) / (far[i + 1] - far[i]), [ax, ay] = line[v >= 1 ? 9 : i], [bx, by] = line[v >= 1 ? 10 : i + 1];
  const dx = bx - ax, dy = by - ay, l = hypot(dx, dy) || 1;
  return [mix(ax, bx, k), mix(ay, by, k), -dy / l, dx / l];
}

// ---- The shape ----
export const EYE = Object.freeze({ u: .06, east: .0795, up: .0225, radius: .0158, rim: 1.3 });
// kind: 0 the hide, 1 a fin, 2 the inside of the mouth, 3 its lips, 4 the tail fin, 5 the rim about an eye.
// The front of the head is a wide bow: its corners stand back from its middle.
const bow = (x, u) => u + .03 * Math.pow(min(1, abs(x) / .085), 2.4) * ease(.07, 0, u);
const RINGS = [0, .008, .022, .042, .066, .094, .124, .155, .185, .215, .245, .275, .305, .335, .365, .395, .425, .455, .485, .515, .545, .575, .605, .635, .665, .695, .725, .755, .785, .815, .845, .872, .9, .925];
const SIDE = HIDE.side, TALL = HIDE.side * 2 + HIDE.fins;
export function sharkShape() {
  const at = [], faces = []; // a corner: { p: [east, up, u], hide: [x, y], kind, tip, hold: the u it moves with, ridge }
  const corner = (p, hide, kind, more = {}) => { at.push({ p, hide, kind, tip: 0, hold: p[2], ridge: 0, ...more }); return at.length - 1; };
  const face = (a, b, c) => faces.push([a, b, c]);
  const quad = (a, b, c, d) => { face(a, b, c); face(a, c, d); };
  // The body: for each side the rows of its half slices.
  for (const side of [-1, 1]) {
    const rows = RINGS.map(u => {
      const line = slice(u);
      let far = 0;
      const all = line.reduce((sum, p, i) => i ? sum + hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0, 0);
      return line.map(([x, y], i) => {
        if (i) far += hypot(x - line[i - 1][0], y - line[i - 1][1]);
        return corner([side * x, y, bow(x, u)], [bow(x, u), ((side > 0 ? SIDE : 0) + clamp(far / all, .006, .994) * SIDE) / TALL], 0, { ridge: max(0, CORNERS[i][1]) * ease(.13, .3, u) });
      });
    });
    for (let j = 1; j < rows.length; j++) for (let i = 1; i < CORNERS.length; i++) {
      const [a, b, c, d] = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]];
      if (side > 0) quad(a, d, c, b); else quad(a, b, c, d);
    }
    // The mouth: as wide as the head, held a little open. Lips, then the dark inside going in.
    const line = slice(0), ring = (x, up, down, u, kind) => line.map(([px, py]) => corner([side * px * x, py > 0 ? py * up : py * down, bow(px * x, 0) + u], [0, 0], kind, { hold: bow(px, 0) }));
    const lip = ring(1, 1, 1, 0, 3), inner = ring(.93, .62, .66, -.003, 3), edge = ring(.92, .56, .6, .001, 2), deep = ring(.7, .4, .4, .05, 2), end = corner([0, 0, .06], [0, 0], 2, { hold: .01 });
    for (const [front, back] of [[lip, inner], [inner, edge], [edge, deep]]) for (let i = 1; i < CORNERS.length; i++) {
      if (side > 0) quad(front[i - 1], front[i], back[i], back[i - 1]); else quad(front[i - 1], back[i - 1], back[i], front[i]);
    }
    for (let i = 1; i < CORNERS.length; i++) if (side > 0) face(deep[i - 1], deep[i], end); else face(deep[i], deep[i - 1], end);
  }
  // The rim all eyes have, flat on the skin of its head, which looks up and forward there. It moves with the skin it lies on.
  const head = faces.flat().map(i => at[i].p);
  for (const side of [-1, 1]) {
    const { inner, outer, back } = seaEyeSocket({ at: [side * EYE.east, EYE.up, EYE.u], radii: EYE.radius, out: [side * .64, .7, -.3], width: EYE.rim, clear: 1.016, seat: -.03 }, head);
    const [a, b, end] = [inner, outer, [back]].map(ring => ring.map(p => corner(p, [0, 0], 5)));
    a.forEach((_, i) => {
      const k = (i + 1) % a.length;
      for (const [p, q, w] of [[a[i], b[i], b[k]], [a[i], b[k], a[k]], [b[i], end[0], b[k]]]) face(p, q, w);
    });
  }
  // A fin: a thin blade between a front edge and a hind edge. `lead(s)`, `trail(s)`: where they are along the body at `s` from the root (0) to the tip (1);
  // `out(s)`: how far from the body, [east, up]; `flat`: which way its two faces look, [east, up].
  let patch = 0;
  function fin({ lead, trail, out, flat, thick, steps = 5, kind = 1, hold, chord = [0, .3, .62, 1], high }) {
    const sheet = [], from = patch * .17 % .86;
    patch++;
    for (const face of [1, -1]) sheet.push(Array.from({ length: steps + 1 }, (_, i) => {
      const s = i / steps, a = lead(s), b = trail(s), [x, y] = out(s);
      return chord.map(c => {
        const u = mix(a, b, c), t = thick * (1 - .8 * s) * Math.sqrt(max(0, 4 * c * (1 - c))) * (c < .4 ? 1.15 : .9) * face * (c % 1 ? 1 : 0);
        return corner([x + flat[0] * t, y + flat[1] * t, u], [from + (u - lead(0)) * .9, (SIDE * 2 + clamp(s * high, 0, .095) * HIDE.wide + 3) / TALL], kind, { tip: s, hold: hold ?? u });
      });
    }));
    for (const [k, rows] of sheet.entries()) for (let i = 1; i <= steps; i++) for (let j = 1; j < chord.length; j++) {
      const [a, b, c, d] = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]];
      if (k ? turn : !turn) quad(a, b, c, d); else quad(a, d, c, b);
    }
  }
  let turn = false;
  const arch = (a, b, bow) => s => mix(a, b, s) - bow * sin(PI * s);
  // The breast fins: long, narrow and swept back like a wing.
  for (const side of [-1, 1]) {
    turn = side < 0;
    fin({ lead: s => .225 + .112 * Math.pow(s, 1.35), trail: arch(.302, .352, .02), out: s => [side * (.082 + .13 * s), -.026 - .034 * s], flat: [side * .25, 1], thick: .0085, steps: 6, hold: .262, high: .13 });
    // The small hip fins.
    fin({ lead: s => .55 + .032 * s, trail: arch(.592, .6, .004), out: s => [side * (.034 + .034 * s), -.034 - .024 * s], flat: [side * .6, .8], thick: .004, steps: 3, high: .04 });
  }
  // On the back the tall first fin and the small second one, and under the second the last one.
  turn = true;
  const top = u => along(TOP, u) - .006;
  fin({ lead: s => .42 + .118 * Math.pow(s, 1.12), trail: arch(.52, .546, .016), out: s => [0, top(.46) + .078 * s], flat: [1, 0], thick: .0085, high: .08 });
  fin({ lead: s => .666 + .049 * s, trail: arch(.704, .722, .004), out: s => [0, top(.69) + .029 * s], flat: [1, 0], thick: .0045, steps: 3, high: .03 });
  turn = false;
  fin({ lead: s => .69 + .042 * s, trail: arch(.722, .738, .003), out: s => [0, -.026 - .026 * s], flat: [1, 0], thick: .004, steps: 3, high: .03 });
  // The tail: a great half moon, its upper horn the longer. Out of the upper one's hind edge a piece is missing; it has long healed.
  turn = true;
  const bitten = s => .024 * ease(.24, .38, s) * ease(.62, .48, s);
  fin({ lead: s => .868 + .128 * Math.pow(s, 1.05), trail: s => arch(.95, 1.004, .013)(s) - bitten(s), out: s => [0, -.004 + .165 * s], flat: [1, 0], thick: .0085, steps: 10, kind: 4, high: .095 });
  turn = false;
  fin({ lead: s => .868 + .094 * s, trail: arch(.95, .969, .012), out: s => [0, .004 - .098 * s], flat: [1, 0], thick: .0085, steps: 5, kind: 4, high: .095 });
  return { at, faces };
}
function sharkGeometry() {
  const { at, faces } = sharkShape(), place = at.map(c => put(...c.p)), round = place.map(() => new T.Vector3()), known = new Map();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), key = i => at[i].kind + "|" + place[i].map(n => n.toFixed(4)).join();
  const facet = f => { a.fromArray(place[f[0]]); b.fromArray(place[f[1]]).sub(a); c.fromArray(place[f[2]]).sub(a); return new T.Vector3().crossVectors(b, c); };
  const flats = faces.map(facet);
  faces.forEach((f, i) => { for (const n of f) { const k = key(n); if (!known.has(k)) known.set(k, new T.Vector3()); known.get(k).add(flats[i]); } });
  place.forEach((_, i) => round[i].copy(known.get(key(i)) ?? round[i]).normalize());
  const lists = { position: [], normal: [], hide: [], part: [] }, n = new T.Vector3();
  faces.forEach((f, i) => {
    const flat = flats[i];
    if (flat.lengthSq() < 1e-14) return;
    flat.normalize();
    for (const k of f) {
      lists.position.push(...place[k]);
      lists.normal.push(...n.copy(flat).lerp(round[k], at[k].kind === 1 || at[k].kind === 4 ? .25 : .5).normalize().toArray());
      lists.hide.push(...at[k].hide);
      lists.part.push(at[k].kind, at[k].tip, at[k].hold, at[k].ridge);
    }
  });
  const g = new T.BufferGeometry();
  for (const [name, list] of Object.entries(lists)) g.setAttribute(name, new T.Float32BufferAttribute(list, { position: 3, normal: 3, hide: 2, part: 4 }[name]));
  g.boundingSphere = new T.Sphere(new T.Vector3(), .62);
  return g;
}

// ---- How it bends ----
// The tail blade leans as it is drawn through the water. The sums of the shader and of `placeOn` are the same.
const TWIST = .5;
const leanAt = (u, w) => (TWIST * w.much * (1 - .8 * min(1, abs(w.show))) * sin(w.phase - WAVE.lag * u + 1.2) + w.show) * ease(.84, .95, u);
/** Where a place of the resting body is now, in the model: (east, up, u), all in body lengths; it moves with the slice at `hold`. */
export function placeOn(w, east, up, u, hold = u) {
  const b = bend(hold, w.phase, w.much), f = atan(b.turn), lean = leanAt(hold, w), e = east * cos(lean) + up * sin(lean), y = up * cos(lean) - east * sin(lean), du = u - hold;
  return put(b.x + e * cos(f) + du * sin(f), y, hold - e * sin(f) + du * cos(f));
}
export const BEND = `
  uniform vec4 wave; // phase, how much, how far the tail is shown, the flap of the breast fins
  float leanAt(float u){return (${TWIST}*wave.y*(1.-.8*min(1.,abs(wave.z)))*sin(wave.x-${WAVE.lag.toFixed(3)}*u+1.2)+wave.z)*smoothstep(.84,.95,u);}
  void swimBend(inout vec3 p,inout vec3 n,float u0,float tip,float kind){
    float s=max(u0,0.),a=${WAVE.still.toFixed(4)}+${WAVE.tail.toFixed(4)}*pow(s,${WAVE.power.toFixed(3)}),t=wave.x-${WAVE.lag.toFixed(3)}*u0;
    float x=wave.y*a*sin(t),turn=wave.y*(${(WAVE.tail * WAVE.power).toFixed(4)}*pow(s,${(WAVE.power - 1).toFixed(3)})*sin(t)-a*${WAVE.lag.toFixed(3)}*cos(t));
    float f=atan(turn),l=leanAt(u0),cf=cos(f),sf=sin(f),cl=cos(l),sl=sin(l);
    if(kind>.5&&kind<1.5&&abs(p.x)>.03)p.y+=tip*tip*wave.w;
    vec3 q=vec3(-p.x,p.y,(.5-p.z)-u0),m=vec3(-n.x,n.y,-n.z);
    q=vec3(q.x*cl+q.y*sl,q.y*cl-q.x*sl,q.z);m=vec3(m.x*cl+m.y*sl,m.y*cl-m.x*sl,m.z);
    p=vec3(-(x+q.x*cf+q.z*sf),q.y,.5-(u0-q.x*sf+q.z*cf));
    n=vec3(-(m.x*cf+m.z*sf),m.y,-(-m.x*sf+m.z*cf));
  }`;

// ---- What it is painted like ----
const ROLES = ["back", "dome", "bar", "dot", "star", "belly", "bellyShade", "gill", "gillOpen", "mouth", "lip", "scar", "rim", "mark", "markEdge"];
// Where the tip of the fin on its back is gone, over the line of its spine: for the shader.
const CUT = SCARS.fin.cut.map(([u, up]) => `vec2(${u.toFixed(4)},${(up + along(TOP, SCARS.fin.from)).toFixed(4)})`);
export const GILLS = Object.freeze({ first: .152, step: .0168, from: .15, to: .6 });
function bodyMaterial(uniforms, hide) {
  // Always among the see-through things, so that nothing has to be built anew when it fades into the deep.
  const m = new T.MeshLambertMaterial({ transparent: true });
  m.name = "whale shark";
  m.customProgramCacheKey = () => "ningaloo-shark";
  m.onBeforeCompile = s => {
    for (const role of ROLES) s.uniforms["w_" + role] = { value: new T.Color(LOOK[role]) };
    Object.assign(s.uniforms, uniforms, { hideMap: { value: hide } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec2 hide;attribute vec4 part;varying vec2 vHide;varying vec4 vPart;varying vec3 vRest,vSea;${BEND}`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvec3 bentAt=position;swimBend(bentAt,objectNormal,part.z,part.y,part.x);")
      .replace("#include <begin_vertex>", "vec3 transformed=bentAt;vHide=hide;vPart=part;vRest=position;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvSea=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vHide;varying vec4 vPart;varying vec3 vRest,vSea;uniform sampler2D hideMap;uniform vec3 ${ROLES.map(r => "w_" + r).join(",")};
      uniform vec2 glow;uniform vec4 deepIn;uniform vec3 deepTone;uniform vec3 net;uniform float gillOpenness,scarGlow,fade;uniform vec2 scars;
      float toLine(vec2 p,vec2 a,vec2 b){vec2 l=b-a;return length(p-a-l*clamp(dot(p-a,l)/dot(l,l),0.,1.));}`)
      .replace("#include <color_fragment>", `
      float u=.5-vRest.z,side=vPart.x<.5?step(${(SIDE / TALL).toFixed(4)},vHide.y):step(0.,-vRest.x),white=0.,shine=0.,healed=0.,rim=0.;vec3 col;vec4 mark=texture2D(hideMap,vHide);
      if(vPart.x<.5||vPart.x>2.5&&vPart.x<3.5){
        float v=(vHide.y*${TALL}.-side*${SIDE}.)/${SIDE}.;
        if(vPart.x>2.5)v=vRest.y>0.?.3:.9;
        col=mix(w_back,w_dome,clamp(vPart.w*.5+.34*smoothstep(.16,.02,u),0.,1.));
        white=smoothstep(.61,.68,v+.012*sin(u*70.)+.02*sin(u*23.+1.));
        col=mix(col,w_bar,mark.g*.62*(1.-white));
        col=mix(col,mix(w_belly,w_bellyShade,smoothstep(.7,.62,v)),white);
        // Five gill slits over the root of the breast fin. They open and close.
        for(int i=0;i<5;i++){
          float at=${GILLS.first}+${GILLS.step}*float(i)+.012*(v-.4)*(v-.4)*4.,d=abs(u-at),w=(.0015+.0052*gillOpenness)*smoothstep(${GILLS.from}+.012*float(i),${GILLS.from}+.16,v)*smoothstep(${GILLS.to},${GILLS.to}-.12,v);
          float cut=(1.-smoothstep(w,w+.0012,d))*step(.0004,w);
          col=mix(col,w_dome,(1.-smoothstep(w+.0015,w+.0042,abs(u-at-.0025)))*step(.0004,w)*.8);mark.r*=1.-(1.-smoothstep(w,w+.002,d))*step(.0004,w);
          col=mix(col,mix(w_gill,w_gillOpen,gillOpenness*.75*(1.-smoothstep(0.,w,d))),cut);
        }
        if(vPart.x>2.5)col=mix(w_lip,w_back,.25*step(0.,vRest.y));
        // The scars of its flank: pale rose with a darker rim, over the spots.
        else{healed=smoothstep(.46,.54,mark.a)*scars.y;rim=smoothstep(${(.5 - RIM / SCAR - .04).toFixed(3)},${(.5 - RIM / SCAR + .04).toFixed(3)},mark.a)*scars.y;}
      }else if(vPart.x>4.5)col=mix(w_back,w_gill,.6);
      else if(vPart.x<1.5||vPart.x>3.5){
        col=mix(w_back,w_dome,.42*vPart.y);
        if(vPart.x<1.5)mark.r*=smoothstep(.8,.55,vPart.y);
        // The breast fins are white below.
        white=vPart.x<1.5&&abs(vRest.x)>.03&&!gl_FrontFacing?1.:0.;
        // The tip of the fin on its back is gone, and the edge has healed.
        if(scars.x>.5&&vPart.x<1.5&&abs(vRest.x)<.03&&u<.6&&vRest.y>0.){
          vec2 q=vec2(u,vRest.y),line[5]=vec2[5](${CUT.join(",")});float off=1.;
          for(int i=0;i<4;i++){
            off=min(off,toLine(q,line[i],line[i+1]));
            if(q.x>=line[i].x&&q.x<line[i+1].x&&q.y>mix(line[i].y,line[i+1].y,(q.x-line[i].x)/(line[i+1].x-line[i].x)))discard;
          }
          healed=1.-smoothstep(${(SCARS.fin.wide / 2 - .0005).toFixed(4)},${(SCARS.fin.wide / 2 + .0005).toFixed(4)},off);
          rim=1.-smoothstep(${(SCARS.fin.wide / 2 + RIM - .0005).toFixed(4)},${(SCARS.fin.wide / 2 + RIM + .0005).toFixed(4)},off);
        }
        if(vPart.x>3.5){
          // Healed long ago: pale skin along the edge where the piece is missing, and two lines beside it.
          vec2 q=vec2(u,vRest.y)-vec2(.958,.067);
          float edge=1.-smoothstep(.022,.027,length(q*vec2(1.,.8)));
          float lines=(1.-smoothstep(.0012,.0024,abs(q.x+.033-.45*q.y)))*step(abs(q.y+.002),.013);
          float old=clamp(edge+lines,0.,1.);
          col=mix(col,w_scar,old*(.82+.18*scarGlow));mark.r*=1.-old;shine=old*scarGlow*.35;
        }
      }else col=w_mouth;
      if(vPart.x<1.5||vPart.x>3.5&&vPart.x<4.5){
        float g=side>.5?glow.y:glow.x;
        float star=vPart.x<.5?mark.b*g:0.;
        mark.r*=1.-rim;shine+=healed*.2;
        col=mix(col,w_dot,mark.r*(1.-white));
        col=mix(mix(col,w_markEdge,rim),w_mark,healed);white*=1.-rim;
        col=mix(col,w_star,clamp(star*1.15,0.,1.)*(1.-white));shine+=star*.55;
      }else mark=vec4(0.);
      diffuseColor.rgb=col;`)
      // Light comes through the water from all sides: white is never grey.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(white*.4+mark.r*.22+shine);")
      .replace("#include <opaque_fragment>", `
      {float up=clamp(normalize(cross(dFdx(vSea),dFdy(vSea))).y,-1.,1.);
      // The sun's net runs over its back in thin bright lines.
      vec2 w=vec2(vSea.x,vSea.z-net.z)*2.5+vec2(.21,-.33)*net.x;
      w+=.66*sin(w.yx*1.17+net.x*.39)+.21*sin(w*2.3+net.x*.15);
      float web=abs(sin(w.x)+sin(w.y*.94)+.44*sin(w.x*.68+w.y*1.21)),line=1.-smoothstep(.03,.24,web);
      outgoingLight+=w_rim*net.y*smoothstep(-.05,.6,up)*(.46*line+.07*(1.-smoothstep(.1,.9,web)));
      outgoingLight=mix(outgoingLight,w_rim,.34*pow(1.-clamp(abs(normalize(vNormal).z),0.,1.),2.5)*(1.-white));
      // Down in the deep only its dots are left, and the figures he has seen.
      outgoingLight=mix(outgoingLight,deepTone,deepIn.x)+(w_dot*mark.r*.8*deepIn.y+w_star*(vPart.x<.5?mark.b:0.)*(side>.5?deepIn.w:deepIn.z)*1.5)*deepIn.y*(1.-white);
      diffuseColor.a*=1.-fade;}
      #include <opaque_fragment>`);
    // The normal of this material is only known in the vertex stage as the light it catches; the rim needs it here too.
    if (!/varying vec3 vNormal/.test(s.fragmentShader)) s.fragmentShader = s.fragmentShader.replace("#include <normal_pars_fragment>", "#include <normal_pars_fragment>");
  };
  return m;
}

let shape = null;
export function createShark({ pattern = 1 } = {}) {
  const picture = paintHide(pattern), hide = new T.DataTexture(picture.data, picture.wide, picture.tall);
  hide.magFilter = T.LinearFilter;
  hide.minFilter = T.LinearMipmapLinearFilter;
  hide.generateMipmaps = true;
  hide.anisotropy = 4;
  hide.needsUpdate = true;
  const uniforms = { wave: { value: new T.Vector4(0, 1, 0, 0) }, glow: { value: new T.Vector2() }, deepIn: { value: new T.Vector4() }, deepTone: { value: new T.Color(paint.ningaloo.deep) },
    net: { value: new T.Vector3(0, .5, 0) }, gillOpenness: { value: 0 }, scarGlow: { value: 0 }, fade: { value: 0 },
    scars: { value: new T.Vector2(+wears(pattern, "fin"), +(flankScars(pattern).length > 0)) } };
  const node = new T.Group(), body = new T.Mesh(shape ??= sharkGeometry(), bodyMaterial(uniforms, hide));
  node.name = "고래상어";
  body.name = "whale-shark";
  // Its eyes turn, so each is a ball of its own, its pupil at +Z, and whole: from above its back is seen when it looks at somebody beside it.
  const ball = seaEyeGeometry(T, [{ at: [0, 0, 0], out: [0, 0, 1], front: [1, 0, 0], up: [0, 1, 0], radius: 1, cap: 3.1 }], { segments: 24, rings: 9 });
  const eyeMaterial = seaEyeMaterial(T, { gaze: [0, 0, 1], pupilAngle: .72 }), eyes = [-1, 1].map(() => new T.Mesh(ball, eyeMaterial));
  node.add(body, ...eyes);
  node.scale.setScalar(SHARK.long);
  node.rotation.order = "XYZ";
  const wave = { phase: 0, much: 1, show: 0 }, aim = new T.Vector3(), out = new T.Vector3(), gazes = [new T.Vector3(1, .3, 0), new T.Vector3(-1, .3, 0)];
  // `look`: { glow: [left, right], gill, scar, eye: how far it looks at him, him: { x, y, z }, stars: how the dots shine in the deep, reduced }
  function draw(shark, look, time, dt = 0) {
    Object.assign(wave, { phase: shark.phase, show: -1.05 * look.scar * (look.side ?? 1) });
    uniforms.wave.value.set(wave.phase, wave.much, wave.show, .014 * sin(shark.phase * .5) + .02 * abs(shark.bank));
    uniforms.glow.value.set(...look.glow);
    uniforms.gillOpenness.value = look.gill * (.5 + .5 * sin(time * 2.6)) + .12;
    uniforms.scarGlow.value = look.scar;
    uniforms.fade.value = look.fade ?? 0;
    body.visible = uniforms.fade.value < .995;
    uniforms.net.value.set(time, look.net ?? .5, shark.z * .62);
    uniforms.deepIn.value.set(shark.sunk * .97, look.stars ?? 0, look.figure?.[0] ?? 0, look.figure?.[1] ?? 0);
    node.position.set(shark.x, shark.y, shark.z);
    // It rolls a little with its beat, and turns the flank that is being looked at up to the light.
    node.rotation.set(-shark.pitch, PI, shark.bank * .42 + .035 * sin(shark.phase - 2.2) + .26 * (look.flank ?? 0));
    node.scale.setScalar(SHARK.long * shark.small);
    node.updateMatrixWorld(true);
    for (const [i, side] of [-1, 1].entries()) {
      const eye = eyes[i], at = placeOn(wave, side * EYE.east, EYE.up, EYE.u, .06);
      eye.position.fromArray(at);
      eye.scale.setScalar(EYE.radius * (1 - ease(.22, .5, shark.sunk)));
      // At rest it looks out and a little ahead and up. Someone beside it is looked at; troubled, the eye rolls back into the head.
      out.set(-side, .38, .3).normalize();
      if (look.him && look.eye > 0) {
        aim.set(look.him.x, look.him.y + .5, look.him.z);
        node.worldToLocal(aim).sub(eye.position).normalize();
        if (aim.x * -side > .1) out.lerp(aim, .75 * look.eye).normalize();
      }
      if (shark.roll > 0) out.lerp(aim.set(-side * .5, -.75, .75), shark.roll).normalize();
      gazes[i].lerp(out, 1 - Math.exp(-7 * (dt || 1))).normalize();
      eye.quaternion.setFromUnitVectors(aim.set(0, 0, 1), gazes[i]);
      eye.visible = shark.sunk < .5;
    }
  }
  Object.assign(node.userData, {
    pattern, uniforms, wave, eyes, draw,
    inspect: () => ({ name: "고래상어", latin: "Rhincodon typus", triangles: body.geometry.attributes.position.count / 3 + ball.index.count / 3 * 2, draws: 3, source: "made in code" }),
    dispose() { hide.dispose(); body.material.dispose(); eyeMaterial.dispose(); ball.dispose(); },
  });
  return node;
}
