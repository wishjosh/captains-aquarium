// The surf parrotfish (Scarus rivulatus) on the free Parrot Fish by Quaternius (CC0): the grown bright one, blue green with an
// orange cheek and a beak, and the plain grey-brown ones. One fish or a whole shoal is one draw. Nose +Z, up +Y.
// It swims as parrotfish do: the breast fins beat like slow wings and the tail only helps when it hurries.
import { sceneModule } from "../captain-dive/yaeyama-load.mjs?v=kid78";

const { T, PART, corners, pieces, livingMaterial } = await sceneModule(new URL("./yaeyama3-skin.mjs?v=kid78", import.meta.url));

const { sin, cos, abs, min, max, exp, PI, hypot, atan2 } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seed = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const PARROT = { name: "비늘돔", latin: "Scarus rivulatus", length: 1.5, plain: 1.25 };

// Source points in hundredths: x sideways, y toward the tail, z toward the back. The body is about 2.4 high and 5.8 long.
const EYE = { at: [.80, -1.15, .28], r: .47, rim: 1.09 };
function outline(x, y, z, part) {
  if (part === PART.tail) return [x, 2.14 + (y - 2.07) * .92, z * 1.04];
  // The back fin begins low behind the head.
  if (part === PART.dorsal) return [x, y, z * 1.05 + .10 * exp(-(((y - .1) / .9) ** 2)) - .52 * smooth(-.15, -.92, y) * smooth(1.2, 1.7, z)];
  if (part === PART.pectoral) return [Math.sign(x) * (.76 + (abs(x) - .80) * 1.42), -.62 + (y + .62) * 1.25, -.42 + (z + .72) * 1.15];
  // A little slimmer, the forehead rounder, the back higher behind the head.
  const brow = .22 * exp(-(((y + 1.5) / .46) ** 2)) * smooth(-.1, .7, z), back = .10 * exp(-(((y - .1) / .9) ** 2)) * smooth(0, 1, z);
  return [x * .84, y, z * 1.05 + brow + back];
}
function body(asset, detail) {
  const points = [], beak = [], index = [];
  asset.scene.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, base = points.length, teeth = /Teeth$/.test(o.material.name);
    for (let i = 0; i < p.count; i++) { points.push([p.getX(i) * 100, p.getY(i) * 100, p.getZ(i) * 100]); beak.push(teeth); }
    for (let i = 0; i < o.geometry.index.count; i++) index.push(base + o.geometry.index.getX(i)); });
  const part = new Float32Array(points.length), reach = new Float32Array(points.length);
  for (const { ids, lo, hi } of pieces(points, index)) {
    const flat = max(abs(lo[0]), abs(hi[0])) < .02, side = max(lo[0], -hi[0]);
    const kind = flat ? hi[1] > 3 ? PART.tail : lo[2] > 0 ? PART.dorsal : PART.anal : side > .7 ? PART.pectoral : side > .25 ? PART.rim : PART.body;
    for (const i of ids) { const v = points[i]; part[i] = kind === PART.body && beak[i] ? PART.beak : kind;
      reach[i] = kind === PART.tail ? (v[1] - lo[1]) / (hi[1] - lo[1]) : kind === PART.dorsal ? clamp((v[2] - mix(1.12, .55, smooth(-.4, 1.9, v[1]))) / .62, 0, 1) : kind === PART.anal ? clamp((mix(-1.0, -.45, smooth(.3, 1.9, v[1])) - v[2]) / .34, 0, 1) : kind === PART.pectoral ? (abs(v[0]) - side) / (max(abs(lo[0]), abs(hi[0])) - side) : 0; }
  }
  const moved = points.map((v, i) => {
    if (part[i] !== PART.rim) return outline(...v, part[i]);
    const c = [Math.sign(v[0]) * EYE.at[0], EYE.at[1], EYE.at[2]], to = outline(...c, 0);
    return v.map((n, a) => to[a] + (n - c[a]) * EYE.rim);
  });
  let nose = 1e3, tail = -1e3; for (const v of moved) { nose = min(nose, v[1]); tail = max(tail, v[1]); }
  const k = 1 / (tail - nose), middle = (nose + tail) / 2, place = v => [v[0] * k, v[2] * k, (middle - v[1]) * k];
  const c = corners();
  moved.forEach((v, i) => c.put(place(v), points[i], [part[i], reach[i], 0, 0]));
  c.tri(...index);
  for (const side of [-1, 1]) c.eye(place(outline(side * EYE.at[0], EYE.at[1], EYE.at[2], 0)), [EYE.r * k, EYE.r * k, EYE.r * k], { ...detail, skin: [PART.eye, 0, 0, 0] });
  const g = c.geometry(), root = place(outline(.80, -.62, -.72, PART.pectoral));
  return { geometry: g, root: new T.Vector3(...root) };
}

// live: 0 bright 1 plain, the tail's beat, how far it swings, how far the body is bent. mood: asleep, wing beat, wing fold, breath.
const HEAD = `attribute vec4 live,mood;varying vec4 vLive;varying float vAsleep;
  float sway(float t){return live.z*(.10+.90*t*t)*sin(live.y-3.6*t)*.16+live.w*(t-.30)*abs(t-.30)*.95;}`;
const SHAPE = `
  vLive=live;vAsleep=mood.x;float s=p.x<0.0?-1.0:1.0;
  if(part>.5&&part<1.5){
    vec3 at=vec3(s*wingRoot.x,wingRoot.yz),q=p-at;float f=mood.z*1.32,c=cos(f),n=sin(f);
    q=vec3(q.x*c+s*q.z*n,q.y,q.z*c-s*q.x*n);f=mood.y*s*(.55+.45*reach);c=cos(f);n=sin(f);
    q.xy=vec2(q.x*c-q.y*n,q.x*n+q.y*c);p=at+q;}
  if(part>2.5&&part<3.5)p.y-=.055*reach*mood.x;
  if(part<.5||part>4.5){float g=exp(-pow((p.z-.20)/.17,2.0));p.x*=1.0+mood.w*(.35+.65*g);p.y*=1.0+.35*mood.w*g;}
  if(part>1.5&&part<2.5)p.y*=1.0-.16*mood.x;
  {float t=clamp(.5-p.z,0.0,1.0),x0=sway(t),a=atan((sway(t+.02)-x0)/.02),c=cos(a),n=sin(a);
   // The section at t stands square to the curve of the body, whose way toward the tail is (slope, -1).
   p=vec3(x0+p.x*c,p.y,p.z+p.x*n);way=vec3(way.x*c-way.z*n,way.y,way.z*c+way.x*n);}`;
// Two sets of colours side by side: the bright one's roles and the plain one's.
const PAINT = `
  bool plain=vLive.x>.5;
  float up=smoothstep(-.75,.15,r.z)*.5+smoothstep(.15,.95,r.z)*.5,face=1.0-smoothstep(-1.18,-.92,r.y+.22*r.z);
  if(!plain){
    col=mix(belly,side,smoothstep(0.0,.5,up));col=mix(col,back,smoothstep(.55,1.0,up));
    // The rim of each scale is rosy.
    vec2 q=vec2(r.y*2.9,atan(r.z,abs(r.x)+.12)*3.5);q.y+=.5*mod(floor(q.x),2.0);vec2 c=fract(q)-vec2(.12,.5);float d=length(c*vec2(.92,1.0)),w=max(fwidth(q.x),.03);
    float scale=smoothstep(.40-w,.52,d)*(1.0-smoothstep(.62,.80+w,d))*(1.0-smoothstep(.35,.75,w));
    if(part<.5)col=mix(col,scaleRim,.80*scale*smoothstep(-.70,-.30,r.y)*(1.0-smoothstep(1.75,2.1,r.y)));
    if(part<.5||abs(part-5.0)<.4||part>6.5){
      col=mix(col,face1,face);
      // The orange cheek, from below the eye to the root of the wing, and the blue green lines that run about the snout.
      vec2 k=(r.yz-vec2(-.60,-.24))/vec2(.40,.50);k.x+=.30*k.y;col=mix(col,cheek,1.0-smoothstep(.82,1.0,length(k)));
      float wavy=r.z*4.6+.55*sin(r.y*7.0)+1.4*r.y,line=abs(fract(wavy)-.5),lw=max(fwidth(wavy),.03);
      if(part<.5)col=mix(col,back,.85*(1.0-smoothstep(.13,.17+lw,line))*(1.0-smoothstep(-1.52,-1.40,r.y))*(1.0-smoothstep(.3,.5,lw)));
    }
    if(abs(part-1.0)<.4)col=mix(wing,edge,smoothstep(.80,.84,reach));
    if(abs(part-2.0)<.4){float ray=abs(fract(atan(r.z,r.y-1.55)*7.0)-.5);col=mix(side,rose,.75*(1.0-smoothstep(.14,.22,ray))*smoothstep(.12,.3,reach));col=mix(col,edge,max(smoothstep(.62,.66,reach),smoothstep(.66,.72,abs(r.z))));}
    if(abs(part-3.0)<.4){col=mix(rose,edge,smoothstep(.60,.66,reach));col=mix(back,col,smoothstep(.02,.10,reach));}
    if(abs(part-4.0)<.4){col=mix(rose,edge,smoothstep(.50,.58,reach));}
  }else{
    col=mix(belly2,side2,smoothstep(.05,.55,up));col=mix(col,back2,smoothstep(.55,1.0,up));
    // Two pale bands low on the side, and a warmer nose.
    if(part<.5){float band=abs(fract(r.z*2.9+.08*r.y)-.5);col=mix(col,belly2,.62*(1.0-smoothstep(.12,.20,band))*(1.0-smoothstep(-.12,0.0,r.z))*smoothstep(-.9,-.6,r.y));}
    if(part<.5||abs(part-5.0)<.4||part>6.5)col=mix(col,face2,.8*(1.0-smoothstep(-1.75,-1.35,r.y+.2*r.z)));
    if(part>.5&&part<4.5){float ray=abs(fract((part<2.5&&part>1.5?atan(r.z,r.y-1.55)*7.0:r.y*3.2))-.5);col=mix(fin2,back2,.35*(1.0-smoothstep(.12,.22,ray))*reach);if(part>1.5)col=mix(side2,col,smoothstep(.0,.25,reach));if(abs(part-2.0)<.4)col=mix(col,edge2,smoothstep(.84,.88,reach));}
  }
  // The beak, and the line where its halves meet.
  if(part>6.5)col=mix(beak,plain?back2:face1,.75*within(r.z+.10*r.x*r.x,-.30,-.24));
  // Asleep the colours are a little paler, with darker clouds.
  if(part<5.5){float cloud=sin(r.y*2.3+1.1*sin(r.z*2.7))*sin(r.z*2.9+.8);col=mix(col,mix(col,vec3(dot(col,vec3(.3,.6,.1))),.30)*(1.0-.20*smoothstep(.1,.5,cloud)),vAsleep);}`;

export async function createParrotMaker(asset, colours) {
  const near = body(asset, { across: 16, down: 11 }), far = body(asset, { across: 10, down: 7 });
  const tone = hex => ({ value: new T.Color(hex) }), A = colours.bright, B = colours.plain;
  const material = livingMaterial({ name: "parrot", head: HEAD, shape: SHAPE, common: "varying vec4 vLive;varying float vAsleep;", paint: PAINT, uniforms: {
    wingRoot: { value: near.root }, back: tone(A.back), side: tone(A.side), belly: tone(A.belly), rose: tone(A.rose), scaleRim: tone(A.scale), cheek: tone(A.cheek), face1: tone(A.face), wing: tone(A.wing), edge: tone(A.edge), beak: tone(A.beak),
    back2: tone(B.back), side2: tone(B.side), belly2: tone(B.belly), face2: tone(B.face), fin2: tone(B.fin), edge2: tone(B.edge) } });
  return options => createParrots({ near, far, material }, options);
}

// How the shoal goes up: for part `p` of a round, how near to the middle (0 to 1), how high (0 to 1), and which way it goes (1 up, -1 down).
function course(p) {
  const gather = smooth(0, .26, p) * (1 - smooth(.60, .86, p)), high = smooth(.24, .56, p) * (1 - smooth(.60, .97, p));
  return { gather, high, climb: smooth(.20, .32, p) * (1 - smooth(.50, .60, p)), fall: smooth(.60, .68, p) * (1 - smooth(.86, .97, p)), open: smooth(.52, .70, p) * (1 - smooth(.74, .97, p)) };
}
const ROUND = 5.2, TOP = .59;

// `count`: fish in one draw. The first is a bright one (two among ten or more, or as many as `bright`) and the others are plain
// (`plain`: all are). Five to eight go up together, bright and plain, as this species does. `height`: how far up they rise.
// `length`: the bright one, snout to tail tip. `spread`: half the room the shoal takes, sideways, up and along.
function createParrots({ near, far, material }, { count = 1, plain = false, bright = plain ? 0 : count < 10 ? 1 : 2, length = plain && count === 1 ? PARROT.plain : PARROT.length, height = length * 2.4,
  spread = [length * (.5 + .42 * Math.sqrt(count)), length * (.2 + .09 * Math.sqrt(count)), length * (.6 + .5 * Math.sqrt(count))] } = {}) {
  const g = (count > 6 ? far : near).geometry.clone(), live = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), mood = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  live.setUsage(T.DynamicDrawUsage); mood.setUsage(T.DynamicDrawUsage); g.setAttribute("live", live); g.setAttribute("mood", mood);
  const mesh = new T.InstancedMesh(g, material, count), node = new T.Group(); mesh.name = "parrotfish"; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  node.name = PARROT.name; node.add(mesh);
  const small = PARROT.plain / PARROT.length, risers = min(count, clamp(Math.round(count * .45), 5, 8)), showy = Math.ceil(risers / max(1, bright));
  const fish = Array.from({ length: count }, (_, i) => { const fine = i % showy === 0 && i / showy < bright; return { dull: !fine, size: length * (count === 1 ? 1 : fine ? 1 - .06 * (i > 0) : small * (.88 + .24 * seed(i * 9.1))), beat: seed(i * 3.3) * 6, wing: seed(i * 4.7) * 6, away: 0, at: new T.Vector3() }; });
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, "YXZ"), size = new T.Vector3();
  let time = 0, asleep = 0, round = null, given = null, held = false;
  const homes = fish.map((f, i) => { if (count === 1) return [0, 0, 0]; const a = i * 2.39996 + .5, r = i ? Math.sqrt((i + .3) / count) : .12; return [cos(a) * r * spread[0], (seed(i * 3.9) - .5) * 2 * spread[1], sin(a) * r * spread[2]]; });
  // Asleep they lie side by side on the sand, all at one height, each on the side where it swam.
  const beds = fish.map((f, i) => [(homes.filter((h, k) => h[0] < homes[i][0] || h[0] === homes[i][0] && k < i).length - (count - 1) / 2) * .58 * length, 0, count > 1 ? (seed(i * 6.7) - .5) * .5 * length : 0]);
  const flight = () => given ?? (round === null ? 0 : round / ROUND);
  function place(dt) {
    const p = flight(), way = course(p);
    fish.forEach((f, i) => {
      const w = time * (.42 + .22 * seed(i)), off = seed(i * 7.3) * 6.28, [hx, hy, hz] = homes[i], up = i < risers, own = up ? way : { gather: 0, high: 0, climb: 0, fall: 0, open: 0 }, sleepy = asleep, wander = (1 - sleepy) * (count > 1 ? 1 : .3);
      const [bx, by, bz] = beds[i];
      let x = mix(hx, bx, sleepy) + .22 * length * sin(w + off) * wander, y = mix(hy, by, sleepy) + .09 * length * sin(w * 1.3 + off) * wander, z = mix(hz, bz, sleepy) + .26 * length * cos(w * .8 + off) * wander;
      // Close together on the way up, each a little behind the one before it, and apart like a fountain at the top.
      const a = i / risers * 2 * PI + .6, close = .40 * length * (risers > 1 ? 1 : 0), lag = up ? .03 * (i % 4) : 0, later = lag ? course(clamp(p - lag * (1 - smooth(.85, 1, p)), 0, 1)) : own;
      x = mix(x, cos(a) * close, own.gather) + cos(a) * own.open * length * (risers > 1 ? .85 : 0); z = mix(z, sin(a) * close, own.gather) + sin(a) * own.open * length * (risers > 1 ? .85 : 0); y = mix(y, 0, own.gather) + later.high * height;
      // One that has just joined swims in from behind.
      f.away = max(0, f.away - dt / 3.4); const late = min(1, f.away), far = late * late * (3 - 2 * late) * 7 * length, aside = (seed(i * 8.3) - .5) * 1.1; x += aside * far; z -= far;
      f.at.set(x, y, z);
      const pitch = -1.18 * later.climb + .62 * own.fall + .10 * sin(w * 1.3 + off) * wander, look = -.8 * aside * min(1, far) + .22 * sin(w * .9 + off) * wander + own.open * Math.atan2(cos(a), sin(a) + 1e-6) * (risers > 1 ? .8 : 0);
      // Asleep it leans on its side against a stone, a little bent, its eyes open: a fish has no lids.
      const lean = sleepy * (.52 + .10 * (seed(i * 2.1) - .5)), hurry = max(later.climb, .45 * own.fall, min(.5, far));
      f.beat += dt * mix(mix(3.2, 15, hurry), .35, sleepy); f.wing += dt * mix(mix(4.6, 9, own.gather * (1 - hurry)), .8, sleepy);
      e.set(mix(pitch, -.06, sleepy), look * (1 - sleepy) + (count > 1 ? sleepy * (seed(i * 5.7) - .5) * .7 : 0), lean);
      if (!held) mesh.setMatrixAt(i, m.compose(f.at, q.setFromEuler(e), size.setScalar(f.size)));
      const breath = sin(time * 1.15 + off), flap = .34 * sin(f.wing) - .10;
      live.setXYZW(i, +f.dull, f.beat, mix(mix(.34, 1.05, hurry), .015, sleepy), sleepy * .34 * (i % 2 ? -.5 : 1) + .05 * sin(w * .9 + off) * (1 - sleepy));
      mood.setXYZW(i, sleepy, mix(mix(flap, 0, hurry), -.62 + .035 * breath, sleepy), mix(mix(.30 + .22 * cos(f.wing), 1, hurry), .80, sleepy), mix(.012 * sin(time * 2.6 + off), .055 * breath, sleepy));
    });
    live.needsUpdate = mood.needsUpdate = true; if (!held) mesh.instanceMatrix.needsUpdate = true;
  }
  Object.assign(node.userData, {
    count, length, mesh, height, body: mesh,
    // How far under its middle the sleeping fish reaches: lay it that high over the ground.
    low: length * .20,
    at: (i = 0, target = new T.Vector3()) => target.copy(fish[i].at),
    // How far the flight has come, 0 to 1. At `crest` they are at the top, `height` over the node: the moment for the picture.
    crest: TOP, risers,
    flight,
    // How many of the shoal are there. More of them come swimming in from behind, in some three seconds; with `atOnce` they are just there.
    show(n, atOnce = false) { const was = mesh.count; mesh.count = clamp(Math.round(n), 0, count); if (!atOnce) for (let i = was; i < mesh.count; i++) fish[i].away = 1 + .12 * (i - was); },
    setMatrixAt: (i, matrix) => mesh.setMatrixAt(i, matrix), commit() { mesh.instanceMatrix.needsUpdate = true; },
    // 'swim' (default), 'sleep' (it takes two or three seconds to come out of it), 'rise' (again and again while it is asked for; the last flight is flown to its end),
    // { rise: 0..1 } sets the flight at once, 'hold' leaves the places to setMatrixAt and commit.
    update(dt, state = "swim") {
      // It falls asleep and wakes drowsily.
      const step = min(dt, .1); time += step; held = state === "hold"; given = typeof state?.rise === "number" ? clamp(state.rise, 0, 1) : null;
      asleep += ((state === "sleep" ? 1 : 0) - asleep) * (1 - exp(-(state === "sleep" ? 1.6 : 1.3) * step)); if (asleep < .001) asleep = 0;
      if (state === "rise") round = (round ?? 0) + step; else if (round !== null) round += step;
      if (round !== null && round >= ROUND) round = state === "rise" ? round - ROUND : null;
      place(step);
    },
    setPose(state, t = time) { time = t; asleep = state === "sleep" ? 1 : 0; given = typeof state?.rise === "number" ? state.rise : null; round = null; fish.forEach((f, i) => { f.beat = seed(i * 3.3) * 6 + t * 3.2; f.wing = seed(i * 4.7) * 6 + t * 4.6; }); place(0); },
    inspect: () => ({ name: PARROT.name, latin: PARROT.latin, count, length, draws: 1, triangles: g.index.count / 3 * mesh.count, bright: fish.filter(f => !f.dull).length, asleep, flight: flight(), source: "Quaternius Parrot Fish / Poly Pizza CC0" }),
    dispose() { g.dispose(); mesh.dispose(); },
  });
  place(0);
  return node;
}
