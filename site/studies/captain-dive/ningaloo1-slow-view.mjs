// The lagoon of Ningaloo seen from above, at the slant of all the captain's seas: sand, sea grass and corals under a little water, the reef's gap and
// the deep blue behind it. Over it lies the face of the water: still, it lets everything be seen; stirred by the boat it breaks into bright shards.
import { T } from "./yaeyama-view.mjs?v=kid68";
import { pieces, put, rough } from "./yaeyama-hands-shapes.mjs?v=kid68";
import { dinghyHull } from "./reef-dinghy.mjs?v=kid68";
import { DINGHY_LAYOUT } from "./reef-dinghy-layout.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";
import { BEDS, bottom, clamp, grassAt, HEADS, laneAt, mix, seed, seenZ, smooth, WAY } from "./ningaloo1-slow-rules.mjs?v=kid68";

export const LOOK = paint.ningalooLagoon;
export const HULL = 1.25, DECK = DINGHY_LAYOUT.deck * HULL;
const { sin, cos, abs, max, hypot, PI } = Math, tone = hex => ({ value: new T.Color(hex) }), white = new T.Color("white");

// ---- The floor ----
function floor(time) {
  const wide = 48, long = 208, nx = 56, nz = 224, g = new T.PlaneGeometry(wide, long, nx, nz).rotateX(-PI / 2).translate(0, 0, 22 - long / 2), p = g.attributes.position, kind = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, bottom(x, z));
    let stone = smooth((WAY.end + 5 - z) / 3) * smooth((abs(x) - 2.6) / 1.2);
    for (const h of HEADS) stone = max(stone, smooth((h.r + 1.5 - hypot(x - h.x, z - h.z)) / 1.3));
    kind[i * 2] = grassAt(x, z);
    kind[i * 2 + 1] = stone;
  }
  g.setAttribute("kind", new T.BufferAttribute(kind, 2));
  const uniforms = { time, sand: tone(LOOK.sand), low: tone(LOOK.sandLow), sea: tone(LOOK.sea), drop: tone(LOOK.drop), far: tone(LOOK.dropFar), bed: tone(LOOK.bed), dark: tone(LOOK.bedDark), rubble: tone(LOOK.rubble), net: tone(LOOK.net) };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms,
    vertexShader: "attribute vec2 kind;varying vec2 on;varying vec3 at;void main(){on=kind;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float time;uniform vec3 sand,low,sea,drop,far,bed,dark,rubble,net;varying vec2 on;varying vec3 at;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=at.xz;float n=soft(p*.55),m=soft(p*2.3+7.);
        // Ripples the swell has left in the sand.
        float ripple=sin(p.y*4.6+1.5*sin(p.x*.9+n*3.)+n*5.);
        vec3 c=mix(low,sand,.62+.26*n+.13*ripple);
        float g=smoothstep(.34,.62,on.x+.34*(m-.5)+.2*(n-.5)),r=smoothstep(.3,.62,on.y+.5*(m-.5));
        c=mix(c,mix(dark,bed,.35+.65*m),g*.86);
        c=mix(c,rubble*(.86+.2*m),r*.8);
        float depth=-at.y,cover=1.-exp(-max(0.,depth-.3)*.36);
        c=mix(c,sea,cover);
        c=mix(c,drop,smoothstep(3.1,6.,depth));c=mix(c,far,smoothstep(6.,9.6,depth));
        // The sun's net wanders over the ground.
        vec2 q=p*.62+.3*vec2(sin(p.y*1.3+time*.5),sin(p.x*1.2-time*.42));
        float a=sin(q.x*2.1+sin(q.y*1.7+time*.35)),b=sin(q.y*2.3+sin(q.x*1.9-time*.3)),line=1.-min(abs(a+b*.55),abs(b-a*.4))*2.1;
        c+=net*.17*smoothstep(.45,1.,line)*(.35+.65*smoothstep(.3,.75,soft(p*.45+time*.03)))*(1.-smoothstep(3.,6.,depth))*(1.-.5*g);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
  mesh.name = "lagoon floor";
  mesh.frustumCulled = false;
  return mesh;
}
// Lambert with the lagoon added: what lies deeper takes more of the water's colour, and the sun's net runs over it. `sway`: blades that move with the swell.
function under(time, { sway = false, veil = .5 } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: sway ? T.DoubleSide : T.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { time, sea: tone(LOOK.sea), veil: { value: veil } });
    s.vertexShader = "uniform float time,veil;uniform vec3 sea;\n" + s.vertexShader.replace("#include <project_vertex>", `
      #ifdef USE_INSTANCING
        vec4 seaAt=modelMatrix*instanceMatrix*vec4(transformed,1.);
        ${sway ? "transformed.xz+=transformed.y*transformed.y*vec2(.42*sin(time*1.1+seaAt.x*.6+seaAt.z*.35),.2*sin(time*.8+seaAt.z*.7));" : ""}
      #else
        vec4 seaAt=modelMatrix*vec4(transformed,1.);
      #endif
      #include <project_vertex>
      float net=sin(seaAt.x*2.1+sin(seaAt.z*1.7+time*.55))+sin(seaAt.z*1.95+sin(seaAt.x*2.2-time*.4));
      vColor.rgb=mix(vColor.rgb,sea,clamp(-seaAt.y/3.4,0.,1.)*veil)*(1.+.14*smoothstep(.75,1.9,net));`);
  };
  m.customProgramCacheKey = () => "lagoon" + sway;
  return m;
}

// ---- Corals: four shapes in grey, one draw each; every one has its own colour. A pale one is nearly white, with a cool shade. ----
const UP = new T.Vector3(0, 1, 0);
const grey = (low, high, top) => (p, c) => c.copy(white).multiplyScalar(mix(low, 1, clamp((p.y - high * 0) / high, 0, 1)) * (top ? top(p) : 1));
function branchShape() {
  const b = pieces(), m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), shade = grey(.6, .5);
  const limb = (from, way, long, low, high) => { b.add(new T.CylinderGeometry(high, low, long, 5, 1, false).translate(0, long / 2, 0), shade, m.compose(from, q.setFromUnitVectors(UP, way), one)); return from.clone().addScaledVector(way, long); };
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, out = i ? .5 + .35 * seed(i * 3.3) : .05, way = new T.Vector3(sin(out) * cos(a), cos(out), sin(out) * sin(a)), end = limb(new T.Vector3(cos(a) * .14, -.05, sin(a) * .14), way, .3 + .1 * seed(i * 5), .085, .066);
    for (const side of [-1, 1]) limb(end, way.clone().applyAxisAngle(UP, side * (.7 + .3 * seed(i + side))).lerp(UP, .34).normalize(), .2 + .09 * seed(i * 9 + side), .062, .042);
  }
  return b.geometry();
}
function tableShape() {
  const b = pieces();
  for (const [x, z, y, r, n] of [[0, 0, .3, .52, 1], [.2, -.16, .45, .33, 2], [-.32, .24, .2, .3, 3]]) {
    const g = new T.CylinderGeometry(1, .82, .09, 11, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (hypot(p.getX(i), p.getZ(i)) > .1) { const k = .84 + .28 * seed(Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 11 / 6.2832) + n * 31); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    b.add(g, (p, c) => c.copy(white).multiplyScalar(p.y > y ? 1 : .55), put(x, y, z, .05, 0, -.05, r, 1, r));
    b.add(new T.CylinderGeometry(r * .62, r * .7, .06, 10, 1), (p, c) => c.copy(white).multiplyScalar(p.y > y + .05 ? .9 : .72), put(x, y + .06, z));
    b.add(new T.CylinderGeometry(r * .18, r * .3, y, 6, 1, true), (p, c) => c.copy(white).multiplyScalar(.5), put(x, y / 2 - .05, z));
  }
  return b.geometry();
}
const moundShape = () => pieces().add(rough(new T.IcosahedronGeometry(.52, 1), .07), grey(.62, .5), put(0, .14, 0, 0, .4, 0, 1, .8, 1)).geometry();
// Thin leaves that stand in a bowl, one within the other.
function leafShape() {
  const b = pieces();
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7 - ring * 2; i++) {
    const a = i / (7 - ring * 2) * 2 * PI + ring * .5, r = ring ? .19 : .4, g = new T.CylinderGeometry(.27, .1, .44 + .1 * seed(i + ring * 9), 5, 1, true, -.85, 1.7);
    b.add(g, (p, c) => c.copy(white).multiplyScalar(mix(.55, 1, clamp(p.y / .45, 0, 1))), put(cos(a) * r, .2, sin(a) * r, 0, PI / 2 - a, .0, 1, 1, .8));
  }
  return b.geometry();
}
function corals(time) {
  const shapes = [branchShape(), tableShape(), moundShape(), leafShape()], sets = shapes.map(() => []), hue = new T.Color(), root = new T.Group();
  const plant = (kind, x, y, z, size, n) => {
    // About one in three has paled, and some of those are white.
    const luck = seed(n * 7.3 + 2), c = luck < .13 ? new T.Color(LOOK.white) : luck < .34 ? new T.Color(LOOK.pale[n % 2]) : hue.set(LOOK.corals[(n * 3 + kind) % 5]).clone().lerp(white, .1 * seed(n + 4));
    sets[kind].push({ at: put(x, y, z, .12 * (seed(n) - .5), n * 1.7, .12 * (seed(n + 9) - .5), size, size * (.85 + .3 * seed(n + 3)), size).clone(), c });
  };
  // On the great heads, close to the surface; low ones about their feet; and small groups on the sand between.
  let n = 1;
  for (const h of HEADS) {
    for (let i = 0; i < 11; i++, n++) { const a = i * 2.4 + h.i, r = h.r * .92 * Math.sqrt((i + .4) / 11), top = -.62 - .75 * (r / h.r) ** 2; plant((i + h.i) % 4, h.x + cos(a) * r, top - .16, h.z + sin(a) * r, .8 + .5 * seed(n), n); }
    for (let i = 0; i < 6; i++, n++) { const a = i * 1.05 + h.i * 2, r = h.r + .5 + .7 * seed(n), x = h.x + cos(a) * r, z = h.z + sin(a) * r; plant((i * 3 + h.i) % 4, x, bottom(x, z) - .04, z, .65 + .45 * seed(n + 5), n); }
  }
  for (let i = 0; i < 58; i++) {
    const z = 9 - i * 2.6 - 1.5 * seed(i), side = i % 2 ? 1 : -1, x = laneAt(z) * .5 + side * (2 + 9 * seed(i * 3.7));
    if (grassAt(x, z) > .3 || z < WAY.end - 2) continue;
    for (let j = 0; j < 3; j++, n++) { const a = j * 2.1 + i, r = j ? .75 : 0, X = x + cos(a) * r, Z = z + sin(a) * r; plant((i + j * 2) % 4, X, bottom(X, Z) - .05, Z, .6 + .55 * seed(n + 2), n); }
  }
  // The reef on both sides of the gap.
  for (let i = 0; i < 64; i++, n++) { const side = i % 2 ? 1 : -1, x = side * (3.9 + 12 * seed(i * 5.1 + 1)), z = WAY.end - 1.5 - 6.5 * seed(i * 2.3 + 4); plant(i % 4, x, max(bottom(x, z), -2.4) - .05, z, .8 + .8 * seed(n), n); }
  for (const [kind, list] of sets.entries()) {
    const mesh = new T.InstancedMesh(shapes[kind], under(time, { veil: .42 }), list.length);
    list.forEach(({ at, c }, i) => { mesh.setMatrixAt(i, at); mesh.setColorAt(i, c); });
    mesh.name = "corals " + kind;
    mesh.computeBoundingSphere();
    mesh.frustumCulled = false;
    root.add(mesh);
  }
  const b = pieces(), top = new T.Color(LOOK.rock), low = new T.Color(LOOK.rockLow);
  for (const h of HEADS) b.add(rough(new T.IcosahedronGeometry(1, 1), .09, h.i), (p, c) => c.copy(low).lerp(top, clamp((p.y + 2.2) / 1.7, 0, 1)), put(h.x, -2.1, h.z, 0, h.i, 0, h.r * 1.06, 1.5, h.r * 1.06));
  const rocks = new T.Mesh(b.geometry(), under(time, { veil: .42 }));
  rocks.name = "heads";
  root.add(rocks);
  return root;
}
function grass(time) {
  const b = pieces();
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, x = cos(a) * .17, z = sin(a) * .15, h = .55 + .3 * seed(i), g = new T.BufferGeometry(), w = .055, lean = .16 * cos(a);
    g.setAttribute("position", new T.Float32BufferAttribute([x - w, 0, z, x + w, 0, z, x + lean * .5 + w * .8, h * .55, z, x - w, 0, z, x + lean * .5 + w * .8, h * .55, z, x + lean * .5 - w * .8, h * .55, z, x + lean * .5 - w * .8, h * .55, z, x + lean * .5 + w * .8, h * .55, z, x + lean, h, z], 3));
    b.add(g, (p, c) => c.copy(white).multiplyScalar(mix(.68, 1.05, p.y / .8)));
  }
  const g = b.geometry(), up = g.attributes.normal;
  // Lit from above on both faces.
  for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 1, 0);
  const list = [];
  for (const [i, [bx, bz, rx, rz]] of BEDS.entries()) for (let j = 0; j < rx * rz * 6.2; j++) {
    const a = j * 2.39996, r = Math.sqrt((j + .5) / (rx * rz * 6.2)) * 1.02, x = bx + cos(a) * r * rx + .4 * (seed(j + i * 99) - .5), z = bz + sin(a) * r * rz + .4 * (seed(j * 3 + i) - .5);
    if (grassAt(x, z) > .25) list.push([x, z, j + i * 50]);
  }
  const mesh = new T.InstancedMesh(g, under(time, { sway: true, veil: .5 }), list.length), c = new T.Color();
  list.forEach(([x, z, n], i) => { mesh.setMatrixAt(i, put(x, bottom(x, z) - .03, z, 0, n, 0, .85 + .5 * seed(n))); mesh.setColorAt(i, c.set(LOOK.grass[n % 3])); });
  mesh.name = "sea grass";
  mesh.frustumCulled = false;
  // Where the dugong has eaten the leaves are short.
  const eaten = new Set();
  function eat(x, z) {
    list.forEach(([gx, gz, n], i) => {
      if (eaten.has(i) || hypot(gx - x, gz - z) > .62) return;
      eaten.add(i);
      mesh.setMatrixAt(i, put(gx, bottom(gx, gz) - .03, gz, 0, n, 0, .7, .2, .7));
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  return { mesh, eat };
}

// ---- The face of the water ----
const RINGS = 4, SHADES = 3;
function water(time) {
  const uniforms = { time, stir: { value: 0 }, quick: { value: 0 }, boat: { value: new T.Vector4(0, 0, 0, 1) }, hold: { value: new T.Vector4(0, 0, 1, 0) }, rings: { value: Array.from({ length: RINGS }, () => new T.Vector4(0, 0, 99, 0)) }, shades: { value: Array.from({ length: SHADES }, () => new T.Vector3(0, 999, 1)) },
    gap: { value: new T.Vector2(0, WAY.end - 6.5) }, low: tone(LOOK.shard[0]), mid: tone(LOOK.shard[1]), high: tone(LOOK.shard[2]), foam: tone(LOOK.foam), milk: tone(LOOK.milk), spawn: tone(LOOK.spawn), shade: tone(LOOK.cast), holds: tone(LOOK.hold) };
  const mesh = new T.Mesh(new T.PlaneGeometry(60, 64).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `uniform float time,stir,quick;uniform vec4 boat,hold,rings[${RINGS}];uniform vec3 shades[${SHADES}];uniform vec2 gap;uniform vec3 low,mid,high,foam,milk,spawn,shade,holds;varying vec2 at;
      vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      vec4 over(vec4 a,vec3 c,float k){k=clamp(k,0.,1.);float o=k+a.a*(1.-k);return vec4((c*k+a.rgb*a.a*(1.-k))/max(o,.0001),o);}
      void main(){
        float outside=smoothstep(gap.y+9.,gap.y+1.,at.y);
        vec4 c=vec4(milk,(.09+.07*soft(at*.35+time*.03))*(1.-.8*outside));
        // The boat's own shade on the water.
        vec2 d=at-boat.xy,f=boat.zw;float along=d.x*f.x+d.y*f.y,side=d.x*-f.y+d.y*f.x;
        vec2 e=d-vec2(.55,.62);float ea=e.x*f.x+e.y*f.y,es=e.x*-f.y+e.y*f.x;
        c=over(c,shade,.34*(1.-smoothstep(.72,1.12,length(vec2(ea/2.35,es/1.15)))));
        // What the corals gave off in the night drifts in thin rosy lines.
        float line=sin(at.x*.62+1.7*sin(at.y*.16+time*.02)+at.y*.05),bits=soft(at*vec2(5.,3.1)+time*.05);
        c=over(c,spawn,.34*smoothstep(.86,1.,line)*smoothstep(.32,.7,bits)*(1.-stir)*(1.-outside));
        // Stirred, the face breaks into shards, each with its own light; they open one after another as the water comes to rest.
        if(stir>.01){vec2 p=at*vec2(1.12,1.5)+.3*vec2(sin(at.y*.9+time*.8),sin(at.x*.8-time*.7));vec2 n=floor(p),r=fract(p);float a=9.,b=9.;vec2 id=n;
          for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),h=hash2(n+g),o=g+.5+.4*sin(time*(.7+.7*h)+6.28*h)-r;float l=dot(o,o);if(l<a){b=a;a=l;id=n+g;}else b=min(b,l);}
          float edge=sqrt(b)-sqrt(a),own=hash(id),lit=.5+.5*sin(time*(.8+.5*own)+own*40.);
          float open=smoothstep(own*.62,own*.62+.34,stir);
          vec3 s=mix(low,mid,smoothstep(.1,.6,lit));s=mix(s,high,smoothstep(.62,.95,lit));
          s=mix(s,foam,.85*smoothstep(.13,.03,edge)*step(.35,own));
          // Somebody under the broken face is no more than a darkness between the shards.
          float dim=0.;for(int i=0;i<${SHADES};i++)dim=max(dim,smoothstep(1.,.45,distance(at+.35*vec2(own-.5,lit-.5),shades[i].xy)/shades[i].z));
          s=mix(s,shade,dim*(.32+.4*own)*smoothstep(.3,.8,stir));
          c=over(c,s,open*.97);}
        // Behind the quick boat: a churned lane and two arms that spread.
        if(quick>.01){float back=-along-1.7,fade=exp(-max(0.,back)/(5.+4.*quick)),n=soft(at*3.2+vec2(time*.4,0.));
          float arm=abs(abs(side)-(.62+.3*max(0.,back))),lane=.42+.09*max(0.,back);
          float w=smoothstep(.34,.08,arm+.24*(n-.4))*step(0.,back)*fade+smoothstep(lane,lane*.4,abs(side)+.3*(n-.5))*step(-.3,back)*exp(-max(0.,back)/3.2);
          float bow=smoothstep(.2,.05,abs(abs(side)-(.22+.62*(2.15-along)))+.12*(n-.5))*step(-.4,along)*step(along,2.15)*.9;
          c=over(c,foam,(w*.95+bow)*quick);}
        // Rings where somebody breathed.
        for(int i=0;i<${RINGS};i++){vec4 g=rings[i];if(g.z<3.4){float l=distance(at,g.xy),q=.35+g.z*1.05,t=1.-g.z/3.4;
          c=over(c,foam,.9*t*(smoothstep(.16,.04,abs(l-q))+.6*smoothstep(.12,.03,abs(l-q*.55))));}}
        // The free water about somebody who is near: the same band of ripples as about the great fish outside.
        if(hold.w>.01){float l=distance(at,hold.xy)+.07*sin(atan(at.y-hold.y,at.x-hold.x)*7.+time*.8),k=l/hold.z;
          c=over(c,holds,hold.w*(.62*smoothstep(.1,.02,abs(k-1.))+.26*smoothstep(.09,.02,abs(k-.8-.03*sin(time)))+.07*smoothstep(1.,.6,k)));}
        // The swell breaks on the reef and leaves the gap open.
        float beach=smoothstep(2.4,4.4,abs(at.x-gap.x)+1.2*(soft(at*.5)-.5)),surf=at.y-gap.y+.7*sin(at.x*.55)+.5*sin(at.x*1.3+time*.5);
        float roll=.6*sin(time*.55+at.x*.12),foamy=smoothstep(1.5,.1,abs(surf-roll))*smoothstep(.28,.7,soft(at*vec2(1.5,2.6)+vec2(time*.12,-time*.3))+.35*smoothstep(.8,.0,abs(surf-roll)));
        c=over(c,foam,foamy*beach*.96);
        gl_FragColor=c;
        #include <colorspace_fragment>
      }` }));
  mesh.name = "face of the water";
  mesh.renderOrder = 6;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
function motes(time) {
  const many = 80, list = [];
  for (let i = 0; i < many; i++) list.push(seed(i + 1) * 28, -.15 - 1.6 * seed(i + 41), seed(i + 97) * 40);
  const g = new T.BufferGeometry(), uniforms = { time, eye: { value: new T.Vector2() }, size: { value: 4 }, colour: tone(LOOK.mote), stir: { value: 0 } };
  g.setAttribute("position", new T.Float32BufferAttribute(list, 3));
  const mesh = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: `uniform vec2 eye;uniform float time,size;varying float a;void main(){vec3 p=position;p.x+=.4*sin(time*.25+position.z);p.xz=mod(p.xz-eye+vec2(14.,20.),vec2(28.,40.))-vec2(14.,20.)+eye;
      a=.4+.5*fract(position.x*7.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=size*(.6+.7*fract(position.z*3.1));}`,
    fragmentShader: `uniform vec3 colour;uniform float stir;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(colour,a*(1.-stir)*smoothstep(1.,.35,d)*.8);
      #include <colorspace_fragment>
    }` }));
  mesh.name = "what drifts";
  mesh.renderOrder = 7;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

// ---- The boat and the buoys: both from the game ----
// The motor turns about its own middle with the bar the captain steers it by; `grip`: where his palm is on it.
function motor() {
  const b = pieces(), foot = new T.Vector3(.1, .08, 0), grip = new T.Vector3(.62, .08, .29), way = grip.clone().sub(foot), far = way.length(), bar = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()), one = new T.Vector3(1, 1, 1);
  const on = (k, long, wide, tint) => b.add(new T.CylinderGeometry(wide, wide, long, 6), tint, new T.Matrix4().compose(foot.clone().addScaledVector(way, k), bar, one));
  b.add(new T.BoxGeometry(.45, .52, .62), paint.dinghy.motor, put(-.03, -.3, 0));
  b.add(new T.BoxGeometry(.46, .15, .64), paint.dinghy.motorCap, put(-.03, 0, 0));
  on(far / 2, far, .035, paint.dinghy.motorCap);
  on(far, .24, .055, paint.dinghy.motor);
  const mesh = b.mesh();
  mesh.name = "motor";
  mesh.position.set(-1.92, .74, 0);
  mesh.userData.grip = grip;
  return mesh;
}
export function boat() {
  const b = pieces(), hull = dinghyHull(() => ({
    quad(a, c, d, e, tint) { const face = new T.BufferGeometry(); face.setAttribute("position", new T.Float32BufferAttribute([...a, ...c, ...d, ...d, ...e, ...a], 3)); b.add(face, tint); },
    part(g, x, y, z, tint) { b.add(g, tint, put(x, y, z)); },
    finish() {
      b.add(new T.TorusGeometry(.27, .095, 8, 20), paint.buoy.float, put(1.28, .62, -.02, 1.45, 0, 0));
      for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(.27, .101, 8, 4, .4), paint.buoy.band, put(1.28, .62, -.02, 1.45, 0, i * 1.57));
      return b.mesh({ side: T.DoubleSide });
    },
  })), root = new T.Group();
  hull.add(motor());
  hull.scale.setScalar(HULL);
  hull.rotation.y = PI / 2;
  root.add(hull);
  root.name = "boat";
  root.userData.helm = hull.children[0];
  return root;
}
function buoys() {
  const b = pieces(), at = [[laneAt(-56) - 2.9, -56], [laneAt(-114) + 3.1, -114], [-2.7, WAY.end - 2], [2.7, WAY.end - 2]];
  for (const [start, span, tint] of [[0, 5, paint.buoy.float], [5, 2, paint.buoy.band], [7, 5, paint.buoy.float]]) b.add(new T.SphereGeometry(.42, 14, span, 0, 2 * PI, start * PI / 12, span * PI / 12), tint);
  b.add(new T.CylinderGeometry(.09, .12, .5, 8), paint.buoy.band, put(0, .58, 0));
  b.add(new T.TorusGeometry(.12, .035, 6, 14), paint.buoy.ring, put(0, .9, 0));
  const mesh = new T.InstancedMesh(b.geometry(), new T.MeshLambertMaterial({ vertexColors: true }), at.length);
  mesh.name = "buoys";
  mesh.frustumCulled = false;
  return { mesh, draw(time) { at.forEach(([x, z], i) => mesh.setMatrixAt(i, put(x, .1 + .06 * sin(time * 1.3 + i * 2), z, .09 * sin(time * .9 + i), 0, .09 * sin(time * 1.1 + i * 3)))); mesh.instanceMatrix.needsUpdate = true; } };
}

const SHADE = { turtle: 1.3, manta: 2.1, dugong: 2.2 };
export function createLagoon(scene) {
  const time = { value: 0 }, face = water(time), drift = motes(time), floats = buoys(), hull = boat(), blades = grass(time);
  scene.background = new T.Color(LOOK.sea);
  const sun = new T.DirectionalLight(LOOK.sun, 1.9);
  sun.position.set(-6, 13, 2.5);
  scene.add(new T.HemisphereLight(LOOK.sky, LOOK.bounce, 1.8), sun, floor(time), corals(time), blades.mesh, face.mesh, drift.mesh, floats.mesh, hull);
  let ring = 0;
  return {
    time, boat: hull, water: face.uniforms, eat: blades.eat,
    ring(x, z) { face.uniforms.rings.value[ring++ % RINGS].set(x, z, 0, 0); },
    // `s`: the rules' state; `eye`: the middle of the picture; `quick`: 0 to 1; `hold`: how strongly the band about somebody near shows.
    draw(s, eye, now, dt, { quick, hold, size, still }) {
      time.value = still ? now * .25 : now;
      const u = face.uniforms;
      u.stir.value = s.stir;
      u.quick.value = quick;
      u.boat.value.set(s.x, s.z, sin(s.heading), -cos(s.heading));
      for (const r of u.rings.value) if (r.z < 9) r.z += dt;
      if (s.hold) u.hold.value.set(s.hold.a.x, seenZ(s.hold.a), hold.reach, 0);
      u.hold.value.w = hold.strength;
      const under = s.life.filter(a => abs(a.z - eye.z) < 24).sort((a, b) => abs(a.z - s.z) - abs(b.z - s.z));
      u.shades.value.forEach((v, i) => { const a = under[i]; a ? v.set(a.x, seenZ(a), SHADE[a.kind]) : v.set(0, 999, 1); });
      face.mesh.position.set(Math.round(eye.x), 0, Math.round(eye.z));
      drift.uniforms.eye.value.set(eye.x, eye.z);
      drift.uniforms.size.value = size;
      drift.uniforms.stir.value = s.stir;
      floats.draw(time.value);
      hull.position.set(s.x, .02 + .03 * sin(now * 1.5) * (still ? 0 : 1), s.z);
      hull.rotation.set(0, -s.heading, 0);
    },
  };
}
