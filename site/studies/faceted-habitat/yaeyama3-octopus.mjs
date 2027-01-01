// The small octopus of the low water (Abdopus aculeatus), built here: no free model of one with long arms was found.
// It is one mesh and one draw, and it is a stone as well, one of those with weed and bits of coral on them. The stone is a coarse
// twelve-sided one like those of the weir; each of its faces is divided finely, so that the same corners lie flat in its broad
// facets while it pretends, and round off into a bag and a head when it wakes. The weed is its own skin: it sinks back into it, and
// only the two horns over the eyes stand up. The eight long arms are chains of joints worked out here and bent in the vertex shader.
// Nose +Z, up +Y, the ground at y = 0.
import { sceneModule } from "../captain-dive/yaeyama-load.mjs?v=kid74";

const { T, PART, corners, livingMaterial } = await sceneModule(new URL("./yaeyama3-skin.mjs?v=kid74", import.meta.url));

const { sin, cos, abs, min, max, exp, PI, hypot, atan2, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const OCTOPUS = { name: "작은 문어", latin: "Abdopus aculeatus", size: .70 };
const ARMS = 8, JOINTS = 10, BENT = 7, RINGS = 17, SIDES = 6, ARM = 8, WEED = 9, RUBBLE = 10, HORN = 11;

// The stone of the weir (wallStone in yaeyama-view.mjs), lying as the loose ones lie: one wide, y from the ground up.
function stoneFaces(kind) {
  const g = new T.DodecahedronGeometry(.5, 0), p = g.attributes.position, out = [], turn = kind * 1.7;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + .28 * seed(Math.round(x * 30) * 2.3 + Math.round(y * 30) * 5.9 + Math.round(z * 30) * 11.1 + kind * 5.3);
    const c = cos(turn), s = sin(turn), px = x * k * 1.18, pz = z * k; out.push([px * c + pz * s, max(.0, y * k * .74 + .20), pz * c - px * s]);
  }
  // The way out of each corner, before the stone was made uneven.
  const way = Array.from({ length: p.count }, (_, i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = cos(turn), s = sin(turn); return new T.Vector3(x * c + z * s, y, z * c - x * s).normalize(); });
  g.dispose();
  return { out, way };
}
// The awake one: a head between the eyes that leans back into the bag. `v` is a way out of the middle.
const HEADAT = [0, .25, .10], EYES = { x: .125, y: .385, z: .155, r: .092 };
function creature(v) {
  // Two round forms melted into one: the head, low and in front, and the bag, high and behind.
  const along = (c, rx, ry, rz) => { // how far the way v runs inside an oval at c, from the middle
    const a = (v.x / rx) ** 2 + (v.y / ry) ** 2 + (v.z / rz) ** 2, b = -2 * (v.x * c[0] / rx ** 2 + v.y * c[1] / ry ** 2 + v.z * c[2] / rz ** 2), d = (c[0] / rx) ** 2 + (c[1] / ry) ** 2 + (c[2] / rz) ** 2 - 1, s = b * b - 4 * a * d;
    return s < 0 ? 0 : max(0, (-b + sqrt(s)) / (2 * a));
  };
  const head = along([0, 0, .06], .175, .165, .165), bag = along([0, .115, -.20], .215, .205, .265), k = 26;
  // Below it opens into the web between the arms and is closed underneath, off the ground.
  const r = Math.log(exp(k * head) + exp(k * bag) + 1) / k, skirt = exp(-(((v.y + .62) / .22) ** 2));
  return [v.x * r * (1 + .42 * skirt), max(.075, HEADAT[1] + v.y * r), HEADAT[2] + v.z * r * (1 + .38 * skirt) - .04];
}
function build(kind, fine) {
  const c = corners(), { out, way } = stoneFaces(kind), n = fine;
  // The body: each triangle of the stone, divided n times. position: awake; rest: as a stone.
  for (let f = 0; f < out.length; f += 3) {
    const row = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const a = 1 - (i + j) / n, b = i / n, d = j / n, stone = [0, 1, 2].map(k => out[f][k] * a + out[f + 1][k] * b + out[f + 2][k] * d);
      const v = new T.Vector3().addScaledVector(way[f], a).addScaledVector(way[f + 1], b).addScaledVector(way[f + 2], d).normalize();
      (row[i] ??= [])[j] = c.put(creature(v), stone, [PART.body, clamp(v.z * .5 + .5, 0, 1), seed(f * 3.1), 0]);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { c.tri(row[i][j], row[i + 1][j], row[i][j + 1]); if (j < n - i - 1) c.tri(row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]); }
  }
  for (const side of [-1, 1]) c.eye([side * EYES.x, EYES.y, EYES.z], [EYES.r, EYES.r, EYES.r], { across: 18, down: 12, skin: [PART.eye, 0, side, 0] });
  // An arm: rings about a line that the shader fetches from the joints. rest: how far along and round; skin: part, along, number, round.
  for (let k = 0; k < ARMS; k++) {
    const rows = Array.from({ length: RINGS }, (_, i) => Array.from({ length: SIDES }, (_, j) => { const a = j / SIDES * 2 * PI + PI / 6; return c.put([0, 0, 0], [cos(a), sin(a), 0], [ARM, i / (RINGS - 1), k, j / SIDES]); }));
    for (let i = 1; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const q = (j + 1) % SIDES; c.quad(rows[i - 1][j], rows[i - 1][q], rows[i][q], rows[i][j]); }
  }
  const spot = (dx, dy, dz) => { // where a way out of the stone's middle meets its face, how that face looks, and the same place awake
    const ray = new T.Ray(new T.Vector3(0, .16, 0), new T.Vector3(dx, dy, dz).normalize()), hit = new T.Vector3(), b = new T.Vector3(); let best = null, far = -1;
    for (let f = 0; f < out.length; f += 3) { const t = new T.Triangle(...[0, 1, 2].map(k => new T.Vector3(...out[f + k]))); if (!ray.intersectTriangle(t.a, t.b, t.c, false, hit) || hit.distanceTo(ray.origin) < far) continue;
      far = hit.distanceTo(ray.origin); t.getBarycoord(hit, b); const n = t.getNormal(new T.Vector3()); if (n.dot(ray.direction) < 0) n.negate();
      best = { at: hit.toArray(), out: n, awake: creature(new T.Vector3().addScaledVector(way[f], b.x).addScaledVector(way[f + 1], b.y).addScaledVector(way[f + 2], b.z).normalize()) }; }
    return best;
  };
  // Weed in tufts and broken fingers of coral, strewn over the upper faces but for the two places where the eyes come out.
  // position: from the root; rest: the root on the stone; ball: the root on the awake one.
  const up = new T.Vector3(0, 1, 0), u = new T.Vector3(), w = new T.Vector3(), d = new T.Vector3();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996 + kind * 1.3, high = .16 + .84 * ((i + .5) / 13), flat = sqrt(1 - high * high), at = [sin(a) * flat, high, cos(a) * flat];
    if (at[2] > .25 && abs(at[0]) < .62 && at[1] > .35) continue;
    const s = spot(...at); if (!s) continue; const lay = (p, reach, tone, part) => c.put(p.toArray(), s.at, [part, reach, tone, s.awake[2] > -.04 ? 0 : 1], s.awake), k = i * 7.1 + kind * 3.7;
    if (i % 3 !== 1) {
      d.copy(s.out).multiplyScalar(.7).addScaledVector(up, .6).normalize(); u.crossVectors(d, Math.abs(d.x) < .8 ? w.set(1, 0, 0) : w.set(0, 0, 1)).normalize(); w.crossVectors(d, u);
      const blades = 4, tone = i % 2;
      for (let b = 0; b < blades; b++) { const q = b / blades * 2 * PI + k, lean = b ? .62 + .3 * seed(k + b) : .1, long = (b ? .12 : .16) + .05 * seed(k + b * 2.3), way1 = u.clone().multiplyScalar(cos(q)).addScaledVector(w, sin(q)), across = u.clone().multiplyScalar(-sin(q)).addScaledVector(w, cos(q)).multiplyScalar(.030);
        const root = way1.clone().multiplyScalar(.012).addScaledVector(d, -.02), mid = way1.clone().multiplyScalar(lean * long * .40).addScaledVector(d, long * .50), top = way1.clone().multiplyScalar(lean * long * .92).addScaledVector(d, long * (.98 - .28 * lean)), tip = way1.clone().multiplyScalar(lean * long * 1.05).addScaledVector(d, long * (1 - .3 * lean));
        // A round lobe that widens upward, folded a little across its middle.
        const p = [lay(root, 0, tone, WEED), lay(mid.clone().addScaledVector(across, .85), .5, tone, WEED), lay(top.clone().addScaledVector(across, 1.25), .85, tone, WEED), lay(tip, 1, tone, WEED), lay(top.clone().addScaledVector(across, -1.25), .85, tone, WEED), lay(mid.clone().addScaledVector(across, -.85), .5, tone, WEED)];
        c.tri(p[0], p[1], p[5]); c.quad(p[1], p[2], p[4], p[5]); c.tri(p[2], p[3], p[4]); }
    } else {
      // A finger lying half on its side, five-sided with a blunt end, and a short knob on it.
      const q = k * 1.9, lie = up.clone().cross(s.out).normalize(); if (lie.lengthSq() < .1) lie.set(cos(q), 0, sin(q)); lie.addScaledVector(s.out, .10 + .16 * seed(k)).normalize();
      const finger = (from, dir, long, wide) => { u.crossVectors(dir, Math.abs(dir.y) < .8 ? up : w.set(1, 0, 0)).normalize(); w.crossVectors(dir, u); const rows = [[0, 1], [.8, .82], [1, .4]].map(([t, r]) => Array.from({ length: 5 }, (_, j) => { const g = j / 5 * 2 * PI; return lay(from.clone().addScaledVector(dir, long * t).addScaledVector(u, cos(g) * wide * r).addScaledVector(w, sin(g) * wide * r), t, 0, RUBBLE); }));
        for (let m = 1; m < 3; m++) for (let j = 0; j < 5; j++) c.quad(rows[m - 1][j], rows[m - 1][(j + 1) % 5], rows[m][(j + 1) % 5], rows[m][j]); for (let j = 1; j < 4; j++) c.tri(rows[2][0], rows[2][j], rows[2][j + 1]); };
      const from = lie.clone().multiplyScalar(-.08).addScaledVector(s.out, .012); finger(from, lie, .24, .042); finger(from.clone().addScaledVector(lie, .10), lie.clone().multiplyScalar(.5).addScaledVector(s.out, .9).normalize(), .10, .032);
    }
  }
  // The horns: one over each eye, bent back a little. rest: the eye they belong to.
  for (const side of [-1, 1]) { const rows = [[0, .033, 0], [.5, .025, .006], [.86, .016, .020], [1, .006, .028]].map(([t, r, back]) => Array.from({ length: 5 }, (_, j) => { const g = j / 5 * 2 * PI; return c.put([side * (.014 + .036 * t * t) + cos(g) * r, EYES.r * .86 + .105 * t, -.012 - back + sin(g) * r], [side * EYES.x, EYES.y, EYES.z], [HORN, t, side, 0]); }));
    for (let m = 1; m < 4; m++) for (let j = 0; j < 5; j++) c.quad(rows[m - 1][j], rows[m - 1][(j + 1) % 5], rows[m][(j + 1) % 5], rows[m][j]); }
  // Where the eyes come through while it still has the shape of a stone: on its face, over the front.
  const ray = new T.Ray(new T.Vector3(0, .16, 0)), hit = new T.Vector3(), eyes = [-1, 1].map(side => {
    ray.direction.set(side * .36, .62, .70).normalize(); let best = new T.Vector3(side * .13, .38, .2), far = 0;
    for (let f = 0; f < out.length; f += 3) if (ray.intersectTriangle(...[0, 1, 2].map(k => new T.Vector3(...out[f + k])), false, hit) && hit.distanceTo(ray.origin) > far) { far = hit.distanceTo(ray.origin); best = hit.clone(); }
    return best.addScaledVector(ray.direction, .012);
  });
  return { geometry: c.geometry(), eyes };
}

const HEAD = `varying vec4 vHow;
  vec3 joint(int k,float t){float f=clamp(t,0.0,1.0)*${(JOINTS - 1).toFixed(1)};int i=int(min(floor(f),${(JOINTS - 2).toFixed(1)}));float u=f-float(i);int b=k*${JOINTS};
    vec3 p1=joints[b+i].xyz,p2=joints[b+i+1].xyz,p0=i>0?joints[b+i-1].xyz:p1*2.0-p2,p3=i<${JOINTS - 2}?joints[b+i+2].xyz:p2*2.0-p1;
    return .5*(2.0*p1+(p2-p0)*u+(2.0*p0-5.0*p1+4.0*p2-p3)*u*u+(3.0*p1-p0-3.0*p2+p3)*u*u*u);}`;
// how: x stone (1) to awake (0) in shape, y the breath, z how far the eyes have come out, w the colour's front.
const SHAPE = `
  float s=skin.z<0.0?-1.0:1.0,along=skin.y;vHow=vec4(0.0);
  if(part<.5||abs(part-9.5)<.9){
    bool own=part<.5;vec3 a=own?position:ball,b=rest;float swell=how.y;
    // Breathing it swells in the middle and stays on the ground.
    b.xz*=1.0+.10*swell*smoothstep(0.0,.16,b.y);b.y*=1.0+.13*swell;
    a+=normalize(a-vec3(0.0,.30,-.10))*vec3(1.0,.8,1.0)*.022*bagBreath*(1.0-smoothstep(-.18,.10,a.z));
    p=mix(a,b,how.x);
    // The weed sinks into the skin and leaves short points; the bits of coral go altogether.
    if(!own)p+=position*mix(part<9.5?.17*skin.w:0.0,1.0,how.x)*(1.0+.10*swell);
    vHow=vec4(own?position:ball,rest.y);
  }else if(abs(part-8.0)<.4){
    int k=int(skin.z+.5);vec3 at=joint(k,along),ahead=normalize(joint(k,along+.04)-joint(k,along-.04)+vec3(1e-5,0.0,0.0)),side=normalize(cross(vec3(0.0,1.0,0.0),ahead)+vec3(0.0,0.0,1e-5)),up=cross(ahead,side);
    float r=armWide*mix(1.0,.13,pow(along,.82))*(1.0+.35*(1.0-smoothstep(0.0,.12,along)));
    p=at+(side*rest.x+up*rest.y*.86)*r;p.y=max(p.y,.004);
    vHow=vec4(along,rest.y,skin.z,0.0);
  }else{
    // The ball comes up through the face of the stone and grows to its size; as the stone gives way it goes where the head is.
    vec3 c=rest,out0=s<0.0?eyeOut0:eyeOut1;float g=how.z;
    c=mix(c,mix(out0*vec3(.6,.5,.6),out0,g)*vec3(1.0,1.0+.10*how.y,1.0),how.x);
    p=part>10.5?c+position*vec3(1.0,mix(.55,1.0,horn),1.0)*smoothstep(.15,1.0,g):c+(p-rest)*mix(.1,1.0,g);
    p.y+=.007*bagBreath*(1.0-how.x);
  }`;
const PAINT = `
  // The stone's own colour, lighter above, as the stones about it have; and the living skin, which spreads from the eyes.
  bool arm=abs(part-8.0)<.4,skinned=part<.5||abs(part-9.5)<.9;
  float high=skinned?vHow.w:arm?.10:.30;vec3 rock=stone*mix(.80,1.0,clamp(high/.62+.12,0.0,1.0));
  if(part<.5){
    // Crusts grow on it, rosy ones and yellow ones, and pale grains lie in between.
    float a=sin(r.x*8.3+1.9*sin(r.z*6.1+r.y*3.0))+sin(r.z*7.7-r.y*6.7+1.7*sin(r.x*5.3)),aw=max(fwidth(a),.03);rock=mix(rock,crust*mix(.86,1.0,clamp(high/.5,0.0,1.0)),.80*smoothstep(1.02-aw,1.02+aw,a));
    rock=mix(rock,weed2,.55*(1.0-smoothstep(-1.18-aw,-1.18+aw,a)));
  }
  if(abs(part-9.0)<.4)rock=mix(vSkin.z>.5?weed2:weed,weedTip,.75*smoothstep(.35,1.0,reach));
  if(abs(part-10.0)<.4)rock=mix(rubble*.90,rubble,reach);
  // Before anything else shows, the whole of it grows darker.
  rock*=1.0-dusk*vec3(.24,.30,.31);
  vec3 q=skinned?vHow.xyz:arm?vec3(vHow.x*2.2+vHow.z*1.7,vHow.y,vHow.z):vec3(0.0);
  float far=arm?.62+.55*vHow.x:skinned?length(q-vec3(0.0,.36,.14)):0.0;
  // First a dark flush runs over it from the eyes, and after it the skin.
  float cloud=.5+.5*sin(q.x*13.0+2.0*sin(q.z*9.0))*sin(q.y*11.0+q.z*8.0+1.3),flushed=smoothstep(0.0,.22,how.w*2.0-far-.20*cloud),front=smoothstep(0.0,.26,how.w*2.7-1.05-far-.25*cloud);
  vec3 live2;
  if(arm){
    // Arms: banded above, pale under, where the suckers sit.
    float d=abs(fract(vHow.x*7.0+.15*vHow.z)-.5),w=max(fwidth(vHow.x*7.0),.03);live2=mix(skinTone,skinDeep,(1.0-smoothstep(.17-w,.17+w,d))*.85);
    live2=mix(live2,pale,1.0-smoothstep(-.35,.15,vHow.y));live2=mix(live2,skinTip,.55*smoothstep(.72,1.0,vHow.x));
  }else{
    // Dark clouds, none of them over the face.
    live2=mix(skinTone,skinDeep,smoothstep(.56,.70,cloud)*.9*(1.0-smoothstep(-.08,.02,q.z-.35*max(0.0,q.y-.36))));
    // Pale dots strewn over the bag and the brow, none on the face.
    vec3 g=q*8.2+vec3(.3,.1,.7),cell=floor(g),put=vec3(grain(cell+.5),grain(cell+17.5),grain(cell+41.5))*.44+.28;
    float d=length(fract(g)-put),w=max(fwidth(d),.03);live2=mix(live2,pale,(1.0-smoothstep(.20-w,.20+w,d))*.95*smoothstep(.27,.30,q.y-.9*max(0.0,q.z-.04)));
    live2=mix(live2,skinTip,.45*(1.0-smoothstep(.10,.20,q.y)));
  }
  if(abs(part-6.0)<.4)live2=mix(skinTone,skinDeep,.25);
  if(part>8.5)live2=part>10.5?mix(skinTone,skinTip,smoothstep(.2,.9,reach)):mix(live2,pale,.5*reach);
  if(arm)rock=mix(rock,flush,.85*peep);if(part>10.5)rock=mix(rock,flush,.35+.4*reach);
  col=mix(mix(rock,flush,flushed),live2,front);`;
// Upper and lower lid close on a line a little under the middle of the eye.
const LID = `(1.0-smoothstep(lid-.05,lid+.02,abs(normalize(vWay).y+.10)))`;

export function createOctopusMaker(colours, stones) {
  const known = new Map(), shape = kind => { if (!known.has(kind)) known.set(kind, build(kind, 4)); return known.get(kind); };
  const material = u => { const tone = hex => ({ value: new T.Color(hex) });
    return livingMaterial({ name: "small octopus", head: HEAD, shape: SHAPE, common: "varying vec4 vHow;", paint: PAINT, thin: "false", roughness: .92, lid: `(1.0-${LID})`, aim: [.62, .30, .86],
      uniforms: { ...u, skinTone: tone(colours.skin), skinDeep: tone(colours.deep), pale: tone(colours.pale), skinTip: tone(colours.tip), flush: tone(colours.flush), crust: tone(colours.crust), weed: tone(colours.weed), weed2: tone(colours.weed2), weedTip: tone(colours.weedTip), rubble: tone(colours.rubble) } }); };
  return {
    octopus: options => createOctopus(shape(options.kind ?? 0), material, colours, stones, options),
    // The stones about it: the very same shape and skin, that never wakes.
    octopusStone: options => { const node = createOctopus(shape(options.kind ?? 0), material, colours, stones, options); node.name = "돌"; node.userData.update = () => {}; return node; },
  };
}

const LEGS = 1.72, PEEP = [1, 6]; // the two whose tips look out from under the stone
const UNDER = .5; // an arm's length beside the body's size
function createOctopus({ geometry: shape, eyes }, dress, colours, stones, { size = OCTOPUS.size, tint = 0, shade = 1 } = {}) {
  const joints = Array.from({ length: ARMS * JOINTS }, () => new T.Vector4()), how = new T.Vector4(1, 0, 0, 0);
  const u = { joints: { value: joints }, how: { value: how }, armWide: { value: .092 }, dusk: { value: 0 }, peep: { value: 0 }, horn: { value: 1 }, bagBreath: { value: 0 }, lid: { value: 0 }, eyeOut0: { value: eyes[0] }, eyeOut1: { value: eyes[1] }, stone: { value: new T.Color(stones[tint]).multiplyScalar(shade) } };
  const material = dress(u), mesh = new T.Mesh(shape, material), node = new T.Group(); mesh.name = "small octopus"; mesh.frustumCulled = false; mesh.scale.setScalar(size);
  node.name = OCTOPUS.name; node.add(mesh);
  // Each arm: the way it leaves the body, a tip that stands on the ground until its turn to step, and a curl
  // of its own. All curl the same way round, so that no two of them cross.
  const arms = Array.from({ length: ARMS }, (_, i) => { const a = (i + .5) / ARMS * 2 * PI; return { a: a > PI ? a - 2 * PI : a, tip: new T.Vector3(), from: new T.Vector3(), step: -1, curl: .35 + .75 * seed(i * 3.7), long: LEGS * (.86 + .26 * seed(i * 5.9)) }; });
  let time = 0, stone = 1, crawl = 0, turn = 0, walked = 0; const last = new T.Vector3(), now = new T.Vector3(), moved = new T.Vector3(), back = new T.Quaternion(); let seen = false;
  const home = (arm, out, target) => target.set(sin(arm.a) * out, 0, cos(arm.a) * out - .05);
  arms.forEach(arm => home(arm, arm.long * .54, arm.tip));
  function legs(dt, open) {
    // How the ground went by under it since the last time, in its own measure; crawling on the spot it goes at a pace of its own.
    now.setFromMatrixPosition(node.matrixWorld); if (seen) { moved.copy(now).sub(last).applyQuaternion(node.getWorldQuaternion(back).invert()).divideScalar(size); moved.y = 0; } else moved.set(0, 0, 0); last.copy(now); seen = true;
    if (moved.length() > 1.2) moved.set(0, 0, 0); // set down elsewhere
    if (crawl > .02 && moved.length() < .02 * dt) moved.set(0, 0, .55 * crawl * dt);
    walked += moved.length();
    const go = moved.length() / max(dt, 1e-3), pace = max(crawl * 1.15, go * 1.6);
    turn += dt * pace;
    arms.forEach((arm, i) => {
      // One arm after another: right and left by turns, from the front to the back.
      const order = [0, 4, 1, 5, 2, 6, 3, 7].indexOf(i) / ARMS, phase = ((turn - order) % 1 + 1) % 1, swing = .34;
      arm.tip.sub(moved);
      const reach = arm.long * (.54 + .13 * cos(arm.a) * crawl);
      if (pace > .05 && phase < swing) {
        if (arm.step < 0) { arm.step = 0; arm.from.copy(arm.tip); }
        arm.step = phase / swing; const k = smooth(0, 1, arm.step); home(arm, reach, now); now.z += .24 * crawl; arm.tip.lerpVectors(arm.from, now, k); arm.tip.y = .22 * sin(PI * arm.step);
      } else {
        arm.step = -1; arm.tip.y *= exp(-9 * dt);
        // Standing, a tip that is far from its place glides home; it also stirs a little by itself.
        home(arm, reach + .05 * sin(time * .8 + i * 1.9), now); now.x += .05 * sin(time * .55 + i * 2.3); const far = arm.tip.distanceTo(now); arm.tip.lerp(now, (1 - exp(-(pace > .05 ? .25 : 1.8) * dt)) * (far > .02 ? 1 : .4));
      }
      // Out to the tip's place in one bow, and from there on the arm runs out in a curl of its own.
      const a = arm.a, rx = sin(a) * .13, rz = cos(a) * .12 + .02, ry = .13, dx = arm.tip.x - rx, dz = arm.tip.z - rz, far = hypot(dx, dz) || 1, ux = dx / far, uz = dz / far, side = Math.sign(arm.curl);
      const slack = clamp(arm.long * .74 - far, 0, .5), bow = side * slack * .42 + .05 * sin(time * 1.1 + i * 1.7), lift = arm.step >= 0 ? sin(PI * arm.step) : 0, link = arm.long / (JOINTS - 1);
      let cx = 0, cy = 0, cz = 0, head = 0;
      for (let j = 0; j < JOINTS; j++) {
        const t = j / (JOINTS - 1);
        if (j < BENT) {
          const f = j / (BENT - 1), out = sin(PI * f) * bow, high = mix(ry, .042, smooth(0, .55, f)) + .055 * sin(PI * min(1, f * 1.7)) * (f < .588 ? 1 : 0) + (arm.tip.y + .05 * lift) * f * f + .12 * lift * sin(PI * f);
          const x = rx + dx * f + uz * out, z = rz + dz * f - ux * out; if (j === BENT - 1) head = atan2(x - cx, z - cz); cx = x; cy = high; cz = z;
        } else {
          head += side * (.42 + .20 * abs(arm.curl) + .10 * sin(time * .9 + i * 2.1)) * (1 + .5 * lift); const k = link * mix(.92, .62, (j - BENT) / (JOINTS - BENT));
          cx += sin(head) * k; cz += cos(head) * k; cy = mix(cy, .036, .5) + .035 * lift;
        }
        // Folded, all of it lies wound up under the stone.
        const v = joints[i * JOINTS + j], w = a + t * 2.6 * side, out = PEEP.includes(i) ? u.peep.value : 0;
        let ux0 = sin(w) * mix(.12, .27, t), uz0 = cos(w) * mix(.12, .24, t), uy0 = .055;
        // A tip that looks out: straight from under the stone, and curled at its end, feeling about.
        if (out) { const r = .12 + (UNDER + .22) * sin(t * 1.9), wind = max(0, t - .35) / .65, b = a + .10 * sin(time * 1.3 + i) * t + wind * wind * (.62 + .10 * sin(time * 1.7 + i)) * side; ux0 = mix(ux0, sin(b) * r, out); uz0 = mix(uz0, cos(b) * r, out); uy0 = mix(uy0, .045 + .03 * wind, out); }
        v.set(mix(ux0, cx, open), mix(uy0, cy, open), mix(uz0, cz, open), 1);
      }
    });
  }
  function pose(dt) {
    const woke = 1 - stone, open = smooth(.52, 1, woke);
    // It comes to life by steps: the breath, the eyes, the colour, and last the arms.
    how.x = 1 - smooth(.54, .96, woke); how.y = smooth(.02, .22, woke) * (.5 + .5 * sin(time * 1.9 - PI / 2)) * (1 - .4 * open); how.z = smooth(.20, .38, woke); how.w = smooth(.50, .94, woke);
    const blink = max(0, 1 - abs((time % 4.7) - 4.55) / .13); u.lid.value = 1.12 * smooth(.36, .50, woke) * (1 - blink); u.bagBreath.value = open * sin(time * 1.9);
    u.dusk.value = smooth(.04, .34, woke); u.peep.value = smooth(.10, .32, woke); u.horn.value = .9 + .1 * sin(time * 1.3);
    u.armWide.value = mix(mix(.03, .070, u.peep.value), .092, open);
    legs(dt, open);
  }
  Object.assign(node.userData, {
    size, mesh, body: mesh,
    stone: () => stone, // how far it is a stone now, 1 to 0
    // 'awake' (default), 'crawl', 'stone', or { stone: 0..1 }: how far it is a stone, set at once. From 1 down it begins to breathe,
    // its eyes come out at .7 and are open at .5, still in a stone; then the colour runs over it, and at 0 all arms are out. { stone, crawl: true } does both.
    update(dt, state = "awake") {
      const step = min(dt, .1); time += step;
      const to = state === "stone" ? 1 : 0;
      if (typeof state?.stone === "number") stone = clamp(state.stone, 0, 1); else { const pace = to ? .85 : .55; stone = to > stone ? min(1, stone + pace * step) : max(0, stone - pace * step); }
      crawl += ((state === "crawl" || state?.crawl ? 1 : 0) - crawl) * (1 - exp(-4 * step)); pose(step);
    },
    setPose(state, t = 0) { time = t; stone = typeof state?.stone === "number" ? state.stone : state === "stone" ? 1 : 0; crawl = 0; seen = false; for (let i = 0; i < 40; i++) legs(.1, 1); pose(0); },
    inspect: () => ({ name: OCTOPUS.name, latin: OCTOPUS.latin, size, stone, crawl, walked, draws: 1, triangles: shape.index.count / 3, source: "code" }),
    dispose() { material.dispose(); },
  });
  pose(0);
  return node;
}
