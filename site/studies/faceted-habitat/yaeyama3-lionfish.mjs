// The spotted lionfish (Pterois volitans). It has the body of the game's Jeju lionfish (the free Lionfish by Quaternius, CC0, as
// lionfish-model.mjs trims it), so the two look like kin; its own are the many thin wine-dark stripes, the dots on the clear tail
// and hind fins, the pair of horns over the eyes and the long banded feathers of the breast fins. One draw. Nose +Z, up +Y.
import { createLionfish } from "./lionfish-model.mjs?v=kid68";
import { sceneModule } from "../captain-dive/yaeyama-load.mjs?v=kid68";

const { T, PART, corners, livingMaterial } = await sceneModule(new URL("./yaeyama3-skin.mjs?v=kid68", import.meta.url));

const { sin, cos, abs, min, max, exp, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const LION = { name: "점쏠배감펭", latin: "Pterois volitans", length: 1.5 };
const RAYS = 11, SPINES = 13, SOCKET = 7, HORN = 8, SPINE = 9;

// Fish space: one long, the nose at +.5. The still body of the Jeju lionfish, its eyes left out.
function kin(asset) {
  const jeju = createLionfish(asset, { length: 1 }), found = {}, box = new T.Box3(), v = new T.Vector3();
  jeju.traverse(o => { if (o.isMesh) found[o.name] = o; });
  const solid = ["body-dark-bands", "body-light-bands", "tail-and-soft-fins"], all = [...solid, "eyes"];
  for (const name of all) { const g = found[name].geometry, p = g.attributes.position; for (const i of g.index.array) box.expandByPoint(v.fromBufferAttribute(p, i)); }
  const S = box.max.y - box.min.y, MID = (box.max.y + box.min.y) / 2, place = (p, i) => [p.getX(i) / S, p.getZ(i) / S, (MID - p.getY(i)) / S];
  const list = solid.map(name => { const g = found[name].geometry, p = g.attributes.position, fin = g.attributes.finPart, at = [], part = [];
    for (let i = 0; i < p.count; i++) { at.push(place(p, i)); part.push(fin ? [PART.tail, PART.dorsal, PART.anal][fin.getX(i)] : PART.body); }
    return { at, part, index: [...g.index.array] }; });
  const eyes = [-1, 1].map(side => { const b = new T.Box3(), p = found.eyes.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) * side > 0) b.expandByPoint(v.fromArray(place(p, i))); return b; });
  jeju.userData.dispose();
  return { list, eyes };
}
// Where a line straight down, or in from the side, first meets the body.
function probe(list) {
  const faces = []; for (const { at, index, part } of list) for (let i = 0; i < index.length; i += 3) if (part[index[i]] === PART.body) faces.push([0, 1, 2].map(k => new T.Vector3(...at[index[i + k]])));
  const ray = new T.Ray(), hit = new T.Vector3();
  return (from, way) => { ray.origin.set(...from); ray.direction.set(...way); let best = null, far = 1e9; for (const f of faces) if (ray.intersectTriangle(f[0], f[1], f[2], false, hit)) { const d = hit.distanceTo(ray.origin); if (d < far) { far = d; best = hit.toArray(); } } return best; };
}
// How wide a feather is at t of its length: a thin quill, a leaf past the middle, a blunt tip.
const leaf = t => mix(.012, .034, smooth(.02, .62, t)) * (1 - .82 * smooth(.80, 1.02, t));
const spineLong = i => { const u = i / (SPINES - 1); return u < .3 ? mix(.20, .36, sin(PI / 2 * u / .3)) : mix(.36, .15, ((u - .3) / .7) ** 1.3); };

function build(asset) {
  const { list, eyes } = kin(asset), c = corners(), meet = probe(list);
  for (const { at, part, index } of list) {
    const base = c.count;
    // A little longer and lower than its Jeju kin.
    at.forEach((p, i) => { const k = part[i], reach = k === PART.tail ? clamp((-p[2] - .24) / .26, 0, 1) : k === PART.dorsal ? clamp((p[1] - .10) / .17, 0, 1) : k === PART.anal ? clamp((-p[1] - .06) / .15, 0, 1) : 0; c.put([p[0], p[1] * (k ? 1.08 : .97), p[2]], p, [k, reach, 0, 0]); });
    c.tri(...index.map(i => i + base));
  }
  for (const [n, b] of eyes.entries()) { const m = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), r = max(s.y, s.z) * .5, side = n ? 1 : -1; c.eyeWithRim([m.x - side * (r - s.x / 2) * .75, m.y * .97 + .004, m.z], [r, r, r], { out: [side, .1, .2], rim: [SOCKET] }); }
  // skin of a breast feather: part 1, its t, side (+-) times (its number + 1), across -1 to 1.  The web between two is part 1 as
  // well, with its t halved and `across` past 1: 2 to 3 runs from one feather to the next.
  const steps = [0, .16, .32, .46, .60, .73, .85, .94, 1];
  for (const side of [-1, 1]) for (let k = 0; k < RAYS; k++) {
    const rows = steps.map(t => [-1, 0, 1].map(a => c.put([0, 0, 0], [leaf(t), t, k], [PART.pectoral, t, side * (k + 1), a])));
    for (let j = 1; j < rows.length; j++) for (let a = 0; a < 2; a++) c.quad(rows[j - 1][a], rows[j - 1][a + 1], rows[j][a + 1], rows[j][a]);
    if (k === RAYS - 1) continue;
    const web = [0, .16, .32, .46].map((t, j) => [2, 2.5, 3].map(a => c.put([0, 0, 0], [leaf(t), a === 2.5 && j === 3 ? .40 : t, k], [PART.pectoral, a === 2.5 && j === 3 ? .40 : t, side * (k + 1), a])));
    for (let j = 1; j < web.length; j++) for (let a = 0; a < 2; a++) c.quad(web[j - 1][a], web[j - 1][a + 1], web[j][a + 1], web[j][a]);
  }
  // The long spines of the back: rest holds the root, skin its t, number and which edge. A spine has four edges, so that it is
  // seen from the front as well as from the side.
  const blade = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  for (let i = 0; i < SPINES; i++) {
    const z = mix(.285, -.03, i / (SPINES - 1)), root = meet([.0002, .8, z], [0, -1, 0]) ?? [0, .16, z], rows = [0, .34, .66, .88, 1].map(t => blade.map(([a, b]) => c.put([a, spineLong(i), b], [0, root[1] * .97 - .012, z], [SPINE, t, i, a])));
    for (let j = 1; j < rows.length; j++) for (let a = 0; a < 4; a++) c.quad(rows[j - 1][a], rows[j - 1][(a + 1) % 4], rows[j][(a + 1) % 4], rows[j][a]);
  }
  // Two horns over the eyes.
  for (const [n, b] of eyes.entries()) {
    const side = n ? 1 : -1, m = b.getCenter(new T.Vector3()), root = [m.x * .74, b.max.y * .97 - .012, m.z + .015], rows = [0, .3, .62, .86, 1].map(t => blade.map(([a, b]) => c.put([a, .20, b], root, [HORN, t, side, a])));
    for (let j = 1; j < rows.length; j++) for (let a = 0; a < 4; a++) c.quad(rows[j - 1][a], rows[j - 1][(a + 1) % 4], rows[j][(a + 1) % 4], rows[j][a]);
  }
  // Where the feathers are fixed along the side, high to low.
  const Z = .195, roots = Array.from({ length: RAYS }, (_, k) => { const y = mix(-.005, -.130, k / (RAYS - 1)), hit = meet([.8, y, Z], [-1, 0, 0]) ?? [.12, y, Z]; return new T.Vector3(hit[0] - .012, y * .97, Z - .02 * k / (RAYS - 1)); });
  return { geometry: c.geometry(), roots };
}


const HEAD = `varying float vBand;
  float sway(float t){return wag*(.10+.90*t*t)*sin(beat-3.8*t)*.13+bend*(t-.30)*abs(t-.30)*.9;}
  // The middle line of feather k at t of its length, for one side. Shut they lie back along the body; open they stand out like wings.
  vec3 feather(float s,float k,float t,float open){
    float u=k/${(RAYS - 1).toFixed(1)};vec3 at=feathers[int(k+.5)];at.x*=s;
    float len=mix(.44,.74,open)*(u<.25?mix(.86,1.0,u/.25):mix(1.0,.50,pow((u-.25)/.75,1.15)));
    float swing=wave-2.2*u+(s>0.0?0.0:.6),turn=mix(mix(.10,.42,u),mix(.62,2.10,u),open)+.05*sin(swing)*t,rise=mix(mix(.22,-.42,u),mix(.74,-.30,u),open)+mix(.05,.15,open)*sin(swing-1.4*t)*(.3+.7*t);
    // A feather bends up and back a little toward its tip.
    turn-=.34*t*t*open;rise-=.16*t*t;
    vec3 way=vec3(s*cos(rise)*sin(turn),sin(rise),-cos(rise)*cos(turn));return at+way*len*t;}`;
const SHAPE = `
  float s=skin.z<0.0?-1.0:1.0;
  if(part>.5&&part<1.5){
    float k=abs(skin.z)-1.0,a=skin.w,open=clamp(spread*(1.0-.35*max(0.0,s*bend)),0.0,1.0);
    vec3 q=feather(s,k,reach,open),next=k<${(RAYS - 1).toFixed(1)}-.5?feather(s,k+1.0,reach,open)-q:q-feather(s,k-1.0,reach,open);
    vec3 side=normalize(next+vec3(0.0,1e-4,0.0));
    if(a<1.5)p=q+side*a*rest.x*mix(.62,1.0,open)+vec3(0.0,abs(a)<.5?.007*reach:0.0,0.0);
    else p=q+next*(a-2.0)-vec3(0.0,.006*(1.0-abs(a-2.5)*2.0),0.0);
  }
  if(part>8.5){
    // A spine: it leans back when shut, stands when open, and each leans a little to its own side.
    float n=skin.z,u=n/${(SPINES - 1).toFixed(1)},open=crest,lean=mix(mix(1.10,.86,u),mix(-.02,.72,u),open)+.045*sin(wave-.5*n)+.20*reach*reach,tip=(mod(n,2.0)<.5?-1.0:1.0)*mix(.02,.17,open);
    float w=mix(.016,.020,reach)*(1.0-.86*smoothstep(.74,1.02,reach));vec3 way=vec3(sin(tip),cos(tip)*cos(lean),-cos(tip)*sin(lean)),back=vec3(0.0,-sin(lean),-cos(lean));
    p=rest+way*position.y*mix(.80,1.0,open)*reach+back*(skin.w*w+w)+vec3(position.z*w*.82,0.0,0.0);
  }else if(part>7.5){
    float w=.024*(1.0-.80*smoothstep(.62,1.03,reach))*mix(.55,1.0,smoothstep(0.0,.5,reach)),lean=.14*sin(wave*.8+s)*reach;
    p=rest+vec3(s*(.22+.22*reach),1.0,.10-.30*reach+lean)*position.y*reach*.92+vec3(-s*.2,0.0,1.0)*skin.w*w+vec3(1.0,0.0,s*.2)*position.z*w*.62;
  }
  vBand=part<1.5&&part>.5?skin.z:0.0;
  {float t=clamp(.5-p.z,0.0,1.0),x0=sway(t),a=atan((sway(t+.02)-x0)/.02),c=cos(a),n=sin(a);
   p=vec3(x0+p.x*c,p.y,p.z+p.x*n);way=vec3(way.x*c-way.z*n,way.y,way.z*c+way.x*n);}`;
const PAINT = `
  if(part<.5||abs(part-6.5)<.9){
    // Stripes of two widths by turns, leaning forward below and running through the eye on the head.
    float v=(.5-r.z)*(1.0+.0*r.y)+.10*r.y+.34*r.y*r.y,f=v*13.5,cell=floor(f),wide=mod(cell,2.0)<.5?.36:.21,d=abs(fract(f)-.5),w=max(fwidth(f),.02);
    float line=1.0-smoothstep(wide-w,wide+w,d);
    float low=(1.0-smoothstep(-.15,-.06,r.y));vec3 deep=mix(dark,dark2,low*.55);
    col=mix(mix(light,light2,low),deep,line*(1.0-.45*low));
    // A few white points along the side.
    vec2 q=vec2((r.z+.02)/.085,(r.y-.045+.10*(r.z-.1))/.085);q.x-=floor(q.x+.5);col=mix(col,light,dot2(q,.17)*step(-.24,r.z)*step(r.z,.16)*step(.06,abs(r.x)));
    // The rim about its eye takes the stripes on, one step darker.
    if(part>6.5)col=mix(col,dark2,.3)*.8;
  }
  if(part>1.5&&part<4.5){
    // Clear hind fins with rows of dark points.
    float a=part<2.5?atan(r.y,-r.z-.16)*5.4:(r.z+(part<3.5?.35:-.35)*(abs(r.y)-.10))*22.0,o=part<2.5?length(vec2(r.y,-r.z-.16))*15.0:abs(r.y)*21.0;
    col=mix(finLow,fin,smoothstep(0.0,.35,reach));float ray=abs(fract(a)-.5);
    vec2 q=vec2(fract(a+.5)-.5,fract(o)-.5);
    col=mix(col,dark,dot2(q*vec2(.86,1.0),.27)*smoothstep(.10,.2,reach));
    col=mix(col,dark,.8*(1.0-smoothstep(.02,.10,reach)));
  }
  if(part>.5&&part<1.5){
    float k=abs(vSkin.z)-1.0,a=vSkin.w,g=reach*3.9+.21*k,d=abs(fract(g)-.5),w=max(fwidth(g),.02);
    if(a<1.5){col=mix(feather0,light,smoothstep(.19-w,.19+w,d));col=mix(col,dark,(1.0-smoothstep(.10,.16,reach)));col=mix(col,light2,.4*abs(a));}
    else{col=mix(dark,web,smoothstep(.02,.40,reach));col=mix(col,dark,.55*(1.0-smoothstep(.16-w,.16+w,d)));}
  }
  if(part>7.5){float g=reach*(part>8.5?4.6:3.4)+.25,d=abs(fract(g)-.5),w=max(fwidth(g),.02);col=mix(dark,light,smoothstep(.24-w,.24+w,d));col=mix(col,light2,.30*step(.5,abs(vSkin.w)));}`;

export async function createSpottedLionfishMaker(asset, colours) {
  const { geometry, roots } = build(asset);
  return options => createSpotted(geometry, roots, colours, options);
}
function createSpotted(shape, roots, C, { length = LION.length } = {}) {
  const u = Object.fromEntries(["beat", "wag", "bend", "wave", "spread", "crest"].map(k => [k, { value: 0 }])), tone = hex => ({ value: new T.Color(hex) });
  const material = livingMaterial({ name: "spotted lionfish", head: HEAD, shape: SHAPE, common: "varying float vBand;", paint: PAINT, thin: "(part>.5&&part<4.5)||part>7.5", aim: [1.4, .28, .94],
    uniforms: { ...u, feathers: { value: roots }, dark: tone(C.dark), dark2: tone(C.dark2), light: tone(C.light), light2: tone(C.light2), fin: tone(C.fin), finLow: tone(C.finLow), feather0: tone(C.feather), web: tone(C.web) } });
  const mesh = new T.Mesh(shape.clone(), material), body = new T.Group(), node = new T.Group(); mesh.name = "spotted lionfish"; mesh.frustumCulled = false; mesh.scale.setScalar(length);
  body.add(mesh); node.add(body); node.name = LION.name;
  let time = 0, open = .45, bend = 0, want = 0, last = null;
  function pose() {
    const calm = open * open;
    u.wave.value = time * 1.75; u.beat.value = time * mix(2.6, 1.5, calm); u.wag.value = mix(.62, .22, calm); u.bend.value = bend; u.spread.value = open; u.crest.value = clamp(.18 + .92 * open, 0, 1);
    body.position.y = length * .016 * sin(time * .9); body.rotation.set(-.05 * calm + .02 * sin(time * .7), 0, .06 * bend + .02 * sin(time * .55));
  }
  Object.assign(node.userData, {
    length, body, mesh,
    // -1 to 1: it bends into a turn, toward +X for 1.
    setTurn(value) { want = clamp(value, -1, 1); },
    // 'swim' (default) goes slowly on with its fans half shut, 'spread' stands and opens them all; { spread: 0..1 } sets it at once.
    update(dt, state = "swim") {
      const step = min(dt, .1); time += step; bend += (want - bend) * (1 - exp(-3 * step));
      if (typeof state?.spread === "number") open = clamp(state.spread, 0, 1); else open += ((state === "spread" ? 1 : .42) - open) * (1 - exp(-1.9 * step));
      pose();
    },
    setPose(state, t = time) { time = t; open = typeof state?.spread === "number" ? state.spread : state === "spread" ? 1 : .42; pose(); },
    inspect: () => ({ name: LION.name, latin: LION.latin, length, spread: open, draws: 1, triangles: mesh.geometry.index.count / 3, source: "Quaternius Lionfish / Poly Pizza CC0" }),
    dispose() { mesh.geometry.dispose(); material.dispose(); },
  });
  pose();
  return node;
}
