// What the outer reef of Palau looks like (its lie is in palau2-land.mjs): a sunlit flat grown over with plates, mounds and fingers of coral,
// its cleft edge, the wall below it and the blue it goes down into. The same place is drawn by day, by night with a lamp, and at dawn:
// one rule says what the water does to every colour in it, also to the fish, which bring materials of their own (`wet`).
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { paint } from "./palette.mjs?v=kid64";
import { CORALS, FANS, FROM, OUT, WALL, bottom, ease, edge, flat, seed, spot } from "./palau2-land.mjs?v=kid64";

const DAY = paint.palauReef, NIGHT = paint.palauReefNight, DAWN = paint.palauReefDawn;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tone = hex => ({ value: new T.Color(hex) }), value = v => ({ value: v }), f = v => v.toFixed(3);

// ---- The water ----
// `lit` is the colour with the day's light on it, `own` the thing's own colour, `way` where its face looks (in the eye's space; none for flat paint).
const WATER = `
uniform float clock,dark,warm,net,dawn;uniform vec4 lampAt;
uniform vec3 shoalTone,waterTone,farTone,deepTone,netTone,lowTone,highTone,lampTone,lampEdge,goldTone;
varying vec3 reefAt;
float outBy(vec2 p){return dot(p-vec2(${f(FROM.x)},${f(FROM.z)}),vec2(${f(OUT.x)},${f(OUT.z)}));}
// Thin bright seams between cells that wander.
float sunNet(vec2 p){
  p=p*.82+.12*sin(p.yx*1.9+clock*.3);vec2 cell=floor(p),in1=fract(p);float one=9.,two=9.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 g=vec2(float(i),float(j)),h=fract(sin(vec2(dot(cell+g,vec2(127.1,311.7)),dot(cell+g,vec2(269.5,183.3))))*43758.5453);
    float d=length(g+.5+.42*sin(clock*.55+6.2832*h)-in1);
    if(d<one){two=one;one=d;}else two=min(two,d);
  }
  float seam=two-one,w=fwidth(p.x)+.02;
  return smoothstep(.1+w,.015,seam)*.85+.25*smoothstep(.34,.0,seam);
}
vec3 reefWater(vec3 lit,vec3 own,vec3 way){
  float down=max(0.,-reefAt.y)*NEAR,off=outBy(reefAt.xz);
  // Sunlight netted on what lies shallow.
  vec3 day=lit;
  if(down<4.&&net*(1.-dark)>.01)day+=netTone*own*net*sunNet(reefAt.xz+.3*reefAt.y)*smoothstep(4.,1.,down);
  day=mix(day,waterTone,.05+.12*smoothstep(.5,3.,down));
  day=mix(day,shoalTone,.62*smoothstep(-5.,-10.5,off));
  day=mix(day,farTone,.9*smoothstep(2.1,6.6,down));
  day=mix(day,deepTone,smoothstep(5.6,10.,down));
  // The low sun of the dawn comes over the water from the right.
  day=mix(day,day*goldTone*1.2,dawn*.5*smoothstep(5.,1.,down));
  if(dark<.002)return day;
  float bright=dot(lit,vec3(.24,.62,.14)),deep=smoothstep(1.2,6.4,down);
  vec3 cool=mix(mix(lowTone,highTone,.16+.74*smoothstep(.12,.95,bright))*(.72+.4*own),lowTone*.72,deep);
  // People keep something of their own colours in the dark, so that they can be known.
  cool=mix(cool,lit*mix(highTone,vec3(1.),.42)*.92,KEEP);
  if(warm>.004){
    vec3 to=lampAt.xyz-reefAt;float away=length(to*vec3(1.,.62,1.)),far=away*lampAt.w;
    float pool=smoothstep(1.,.12,far),side=dot(way,way)>0.?.5+.62*max(0.,dot(normalize(way),normalize((viewMatrix*vec4(to,0.)).xyz))):.95;
    cool=mix(cool,cool*.35,pool*warm)+own*mix(lampEdge,lampTone,smoothstep(0.,.5,pool))*pool*warm*side*1.18;
  }
  return mix(day,cool,dark);
}`;
// Writes the water into a material after its own colour is known. `bend` moves a corner of what the current sways.
export function wet(material, shared, bend = "") {
  if (material.userData.wet === shared || material.userData.shines || material.isShaderMaterial) return material;
  // A material that a loader keeps may come again into the water of another scene.
  const dry = material.userData.dry ??= { own: material.onBeforeCompile, key: material.customProgramCacheKey() };
  material.userData.wet = shared;
  // `veil`: how far the thing is lost in the blue, for what brings such a number with it.
  const { own, key } = dry, { veil, near = 1, keep = 0 } = material.userData;
  material.onBeforeCompile = function (s, renderer) {
    own.call(this, s, renderer);
    Object.assign(s.uniforms, shared, veil && { veil });
    s.vertexShader = "varying vec3 reefAt;\n" + (bend ? "attribute float sway;uniform float clock;\n" : "") + s.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + bend)
      .replace("#include <project_vertex>", `#include <project_vertex>
      vec4 reefHere=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        reefHere=instanceMatrix*reefHere;
      #endif
      reefAt=(modelMatrix*reefHere).xyz;`);
    const way = material.isMeshBasicMaterial ? "vec3(0.)" : "normal";
    s.fragmentShader = "#define NEAR " + f(near) + "\n#define KEEP " + f(keep) + "\n" + WATER + "\n" + (veil ? "uniform float veil;\n" : "") + s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight=reefWater(outgoingLight,diffuseColor.rgb,${way});
      ${veil ? "outgoingLight=mix(outgoingLight,mix(farTone,lowTone,dark)*.9,veil);" : ""}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + "-palau-reef" + bend + (veil ? "-veil" : "") + near + "-" + keep;
  return material;
}

// ---- The reef itself ----
const INNER = [-19, -14.5, -11.5, -9.4, -7.7, -6.3, -5.1, -4.1, -3.2, -2.4, -1.7, -1.1, -.55, -.12], FIRST = -7, STEP = .56, COLUMNS = 108;
function reef(shared) {
  const rows = INNER.length + WALL.length, position = [], colour = [], index = [], c = new T.Color();
  const grounds = DAY.ground.map(hex => new T.Color(hex)), lip = new T.Color(DAY.lip), wall = new T.Color(DAY.wall), low = new T.Color(DAY.wallLow), cave = new T.Color(DAY.cave);
  for (let i = 0; i < COLUMNS; i++) for (let v = 0; v < rows; v++) {
    const n = i * 41 + v, top = v < INNER.length, s = FIRST + STEP * (i + (top && v < rows - 1 ? .3 * (seed(n * 3.1) - .5) : 0));
    let out, y;
    if (top) { out = INNER[v] + (v < INNER.length - 2 ? .3 * (seed(n * 7.7) - .5) : 0); y = flat(s, out) + (v < INNER.length - 1 ? .1 * (seed(n * 5.3) - .5) : .02); }
    else {
      // The wall stands in ribs and hollows, deeper cut under the lip by the clefts.
      const [far, high] = WALL[v - INNER.length], k = (v - INNER.length) / (WALL.length - 1), cut = Math.max(0, -edge(s)) * .3;
      out = far + (k ? .42 * Math.sin(s * 1.5 + k * 5) * (.4 + k) + .3 * (seed(n * 2.3) - .5) : 0) - (v - INNER.length === 1 || v - INNER.length === 2 ? cut : 0);
      y = high + (k ? .3 * (seed(n * 4.1) - .5) : 0);
    }
    const at = spot(s, out);
    position.push(at.x, y, at.z);
    if (top) {
      // Broad patches of one colour, not a colour for each face.
      const p = Math.sin(s * .62 + 1.4 * Math.sin(out * .5)) + Math.sin(out * .85 + 1.1 * Math.sin(s * .37 + 2)), k = clamp((p + 2) / 4, 0, .999) * (grounds.length - 1), j = Math.floor(k);
      c.copy(grounds[j]).lerp(grounds[j + 1], ease(.25, .75, k - j)).lerp(lip, ease(-1.5, -.1, out) * .75);
    } else {
      const w = v - INNER.length;
      c.copy(w ? wall : lip).lerp(low, ease(3, 7, w));
      if (w === 1 || w === 2) c.lerp(cave, .82);
      if (w === 3) c.lerp(cave, .35);
    }
    c.multiplyScalar(.95 + .1 * seed(n * 9.7));
    colour.push(c.r, c.g, c.b);
    if (i && v) { const a = (i - 1) * rows + v - 1, b = a + rows, d = a + 1, e = b + 1; if ((i + v) % 2) index.push(a, e, b, a, d, e); else index.push(a, d, b, b, d, e); }
  }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  // Each face is of nearly one colour, so that the edges between them are clean.
  const shades = g.attributes.color.array;
  for (let i = 0; i < shades.length; i += 9) for (let k = 0; k < 3; k++) { const one = (shades[i + k] + shades[i + 3 + k] + shades[i + 6 + k]) / 3; for (let j = 0; j < 9; j += 3) shades[i + j + k] = mix(shades[i + j + k], one, .85); }
  const mesh = new T.Mesh(g, wet(new T.MeshLambertMaterial({ vertexColors: true }), shared));
  mesh.name = "reef";
  return mesh;
}
// The blue without a floor. Beams of the noon sun go down into it.
function deep(shared) {
  const m = new T.ShaderMaterial({ uniforms: shared, depthWrite: false,
    vertexShader: "varying vec2 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `uniform float clock,dark,dawn;uniform vec3 farTone,deepTone,abyssTone,beamTone,abyssNight,lowTone;varying vec2 at;
      void main(){
        float off=dot(at-vec2(${f(FROM.x)},${f(FROM.z)}),vec2(${f(OUT.x)},${f(OUT.z)}));
        float slow=sin(at.x*.21+1.2*sin(at.y*.13+clock*.05))*sin(at.y*.17-clock*.03);
        vec3 c=mix(deepTone,abyssTone,smoothstep(-2.,13.,off+2.*slow));
        c=mix(c,farTone,.3*smoothstep(8.,-6.,off));
        // The beams fan out from the sun and lose themselves.
        float lean=at.x*.94-at.y*.34,ray=.5+.5*sin(lean*1.05+.5*sin(clock*.11)+1.3*sin(lean*.37));
        ray*=.6+.4*sin(lean*2.7-clock*.16);
        c+=beamTone*.085*max(0.,ray)*(1.-dark)*(1.-.6*dawn)*smoothstep(-6.,2.,off)*smoothstep(26.,6.,off);
        c=mix(c,mix(abyssNight,lowTone,.25+.18*slow),dark);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(new T.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), m);
  mesh.position.y = -12;
  mesh.renderOrder = -5;
  mesh.name = "deep";
  return mesh;
}
// The face of the water: a few bright lines and glints at noon, stars by night, rose and gold at dawn.
export function face(shared) {
  const m = new T.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `uniform float clock,dark,dawn,churn,starry;uniform vec2 him;uniform vec3 glintTone,starTone,roseTone,goldTone;varying vec2 at;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){
        vec2 d=at-him;float near=exp(-dot(d,d)*.05)*churn;
        float wave=sin(at.y*2.7+sin(at.x*.8+clock*.5)*1.5+clock*.75+near*1.3*sin(at.x*3.4+clock*5.));
        float line=smoothstep(.955,.996,wave)*smoothstep(.75,1.6,sin(at.x*1.15+at.y*.6)+sin(at.y*.9-clock*.33)+near*1.7);
        vec2 cell=vec2(at.x*1.25,at.y*1.6+.35*sin(at.x*1.1+clock*.6)),id=floor(cell),q=abs(fract(cell)-.5);
        float h=hash(id),beat=sin(clock*(1.1+1.9*h)+h*40.),flare=q.x+1.1*q.y+28.*q.x*q.y;
        float glint=(1.-smoothstep(.13,.34,flare))*smoothstep(.1,.99,beat)*step(.955,hash(id+7.7));
        // Stars lie on the still water; where it is stirred they tremble and go out.
        vec2 sky=at*vec2(.95,1.25)+.05*vec2(sin(clock*.7+at.y*3.),sin(clock*.9+at.x*3.)),is=floor(sky),r=fract(sky)-.5-.5*(vec2(hash(is+2.3),hash(is+5.1))-.5);
        float star=step(.62,hash(is))*smoothstep(.05+.05*hash(is+9.),.0,length(r))*(.55+.45*sin(clock*(1.+2.*hash(is+3.))+h*9.))*(1.-near);
        float path=dawn*smoothstep(7.,0.,abs(at.x*.8+at.y*.45-him.x*.8-him.y*.45-5.+1.2*sin(at.y*.5)));
        vec2 sc=vec2(at.x*.95+.6*sin(at.y*.7+clock*.3),at.y*2.6+.5*sin(at.x*1.7+clock*.8)),si=floor(sc+vec2(.5*mod(floor(sc.y),2.),0.)),sf=fract(sc+vec2(.5*mod(floor(sc.y),2.),0.))-.5;
        float sh=hash(si+1.7),scale=path*step(.42,sh+.5*path-.25)*smoothstep(.5,.3,abs(sf.x)*(1.2+sh)+abs(sf.y)*1.5+.3*abs(sf.x*sf.y))*(.6+.4*sin(clock*(1.+sh)+sh*20.));
        float light=max(line*.5,glint)*(1.-dark)+star*dark*starry+scale*.75;
        vec3 c=mix(mix(glintTone,starTone,dark),mix(roseTone,goldTone,.4+.6*scale),step(.02,scale));
        float sheen=dawn*.1*(1.-.4*dark)+path*.13;
        c=mix(c,mix(roseTone,goldTone,path),sheen/max(.001,sheen+light));
        gl_FragColor=vec4(c,min(.95,max(light,sheen)));
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(new T.PlaneGeometry(110, 110).rotateX(-Math.PI / 2), m);
  mesh.renderOrder = 4;
  mesh.name = "face";
  return mesh;
}

// ---- What grows on it ----
// Pieces are put together from corners with a shade and `sway`: how pale a growing edge is, or how far the current moves it.
function pieces() {
  const position = [], shade = [], sway = [], v = new T.Vector3();
  return {
    add(geometry, matrix, how) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (matrix) g.applyMatrix4(matrix);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [s, t] = how(v); position.push(v.x, v.y, v.z); shade.push(s, s, s); sway.push(t); }
    },
    end() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
      g.setAttribute("sway", new T.Float32BufferAttribute(sway, 1));
      g.computeVertexNormals();
      return g;
    },
  };
}
// Broad thin plates one over another, with uneven rims that are pale where they grow. One unit across.
export function plates() {
  const b = pieces(), m = new T.Matrix4();
  const plate = (x, y, z, r, n, tilt, shade) => {
    const uneven = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const far = Math.hypot(p.getX(i), p.getZ(i)); if (far < .2) continue; const k = .84 + .26 * seed(Math.round((Math.atan2(p.getZ(i), p.getX(i)) + 7) * 13 / 6.2832) + n * 31); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return g; };
    m.makeRotationZ(tilt).scale(new T.Vector3(r, 1, r)).setPosition(x, y, z);
    b.add(uneven(new T.CylinderGeometry(1, .8, .07, 13, 1)), m, v => v.y > y - .01 ? [1.02, .95] : [.5, 0]);
    m.makeRotationZ(tilt).scale(new T.Vector3(r, 1, r)).setPosition(x, y + .045, z);
    b.add(uneven(new T.CylinderGeometry(.62, .8, .05, 13, 1)), m, v => [v.y > y + .045 ? shade * .92 : shade, v.y > y + .045 ? .1 : .3]);
    m.makeTranslation(x, y / 2 - .05, z);
    b.add(new T.CylinderGeometry(r * .15, r * .3, y, 5, 1, true), m, () => [.45, 0]);
  };
  plate(0, .2, 0, .5, 1, .03, .92);
  plate(-.12, .36, .1, .33, 2, -.05, 1);
  plate(.12, .5, -.05, .19, 5, .05, 1.08);
  return b.end();
}
// A round head of coral with shallow furrows.
export function mound() {
  const b = pieces(), g = new T.IcosahedronGeometry(.5, 2), p = g.attributes.position;
  const furrow = (x, y, z) => Math.sin(x * 15 + 2.2 * Math.sin(z * 9)) * Math.sin(z * 14 + 1.8 * Math.sin(x * 8) + y * 6);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .035 * furrow(x, y, z); p.setXYZ(i, x * k, y * k * .8 + .2, z * k); }
  b.add(g, null, v => [mix(.6, 1.04, clamp(v.y / .5, 0, 1)) + .05 * furrow(v.x, 0, v.z), .32 * ease(.36, .6, v.y)]);
  return b.end();
}
// A clump of short fingers with round tips; from a stout one a second grows out at the side.
export function fingers(many = 13, thick = 1) {
  const b = pieces(), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), way = new T.Vector3(), at = new T.Vector3(), sides = thick > 1 ? 7 : 6;
  const finger = (x, y, z, wide, tall, low) => {
    const g = new T.LatheGeometry([[wide * 1.25, 0], [wide, tall * .45], [wide * .86, tall * .8], [wide * .5, tall * .95], [0, tall]].map(([r, h]) => new T.Vector2(r, h)), sides);
    b.add(g, m.compose(at.set(x, y, z), q.setFromUnitVectors(up, way), new T.Vector3(1, 1, 1)), v => [mix(.66, 1.05, clamp(v.y / .45, 0, 1)), .85 * ease(low + tall * .55, low + tall * .92, v.y)]);
  };
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + .4 * seed(i * 5.9), r = .4 * Math.sqrt((i + .3) / many), tall = .56 - .5 * r + .12 * seed(i * 3.3), lean = 1.05 * r, wide = .062 * thick * (.85 + .3 * seed(i * 2.7));
    way.set(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
    finger(Math.cos(a) * r, -.04, Math.sin(a) * r, wide, tall, 0);
    if (i % 2) continue;
    const c = a + 1.3 * (seed(i * 7.1) - .5), up2 = tall * .4;
    at.copy(way).multiplyScalar(up2);
    const [x, y, z] = [Math.cos(a) * r + at.x, at.y - .04, Math.sin(a) * r + at.z];
    way.set(Math.cos(c) * 1.15, 1, Math.sin(c) * 1.15).normalize();
    finger(x, y, z, wide * .74, tall * .5, y);
  }
  return b.end();
}
// A fan on the wall: boughs in one plane that fork, moved by the current at their ends.
function fan() {
  const b = pieces();
  const strip = (x, y, a, long, wide, step) => {
    const x2 = x + Math.sin(a) * long, y2 = y + Math.cos(a) * long, nx = Math.cos(a) * wide, ny = -Math.sin(a) * wide, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([x - nx, y - ny, 0, x + nx, y + ny, 0, x2 + nx * .7, y2 + ny * .7, 0, x - nx, y - ny, 0, x2 + nx * .7, y2 + ny * .7, 0, x2 - nx * .7, y2 - ny * .7, 0], 3));
    b.add(g, null, v => [mix(.75, 1.1, v.y), v.y * v.y]);
    if (step) for (const side of [-1, 1]) strip(x2, y2, a + side * (.3 + .16 * seed(step * 7 + a * 13 + side)), long * .78, wide * .72, step - 1);
  };
  strip(0, 0, 0, .14, .06, 0);
  for (const a of [-.95, -.35, .22, .85]) strip(0, .1, a, .3, .046, 2);
  const g = b.end(), up = g.attributes.normal;
  for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, .8, .6);
  return g;
}
export function grown(name, geometry, material, list, place) {
  const mesh = new T.InstancedMesh(geometry, material, list.length), o = new T.Object3D(), c = new T.Color();
  list.forEach((item, i) => { o.rotation.set(0, 0, 0); const hex = place(item, o); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (hex) mesh.setColorAt(i, c.set(hex).multiplyScalar(.95 + .1 * seed(i * 3.7))); });
  mesh.name = name;
  mesh.computeBoundingSphere();
  return mesh;
}

// The water and its light by themselves, for a scene that brings its own corals.
export function createWater() {
  const shared = {
    clock: value(0), dark: value(0), dawn: value(0), warm: value(0), net: value(.5), starry: value(1), churn: value(0), him: value(new T.Vector2()), lampAt: value(new T.Vector4(0, 0, 0, 1)),
    shoalTone: tone(DAY.shoal), waterTone: tone(DAY.water), farTone: tone(DAY.far), deepTone: tone(DAY.deep), abyssTone: tone(DAY.abyss), netTone: tone(DAY.net), beamTone: tone(DAY.beam), glintTone: tone(DAY.glint),
    lowTone: tone(NIGHT.low), highTone: tone(NIGHT.high), abyssNight: tone(NIGHT.abyss), starTone: tone(NIGHT.star), lampTone: tone(NIGHT.lamp), lampEdge: tone(NIGHT.lampEdge), roseTone: tone(DAWN.rose), goldTone: tone(DAWN.gold),
    // The names the rings of the lake read (see palau-lake-view.mjs).
    ringTone: tone(DAY.glint), foamTone: tone(DAY.glint),
  };
  const root = new T.Group(), daylight = new T.HemisphereLight(DAY.sky, DAY.bounce, 1.75), sun = new T.DirectionalLight(DAY.sun, 2);
  // Nearly overhead, and a little from the left, so that the wall is not without light.
  sun.position.set(-3, 12, 5);
  root.add(daylight, sun);
  const cold = new T.Color(), warmLight = new T.Color();
  return {
    root, shared, sun, daylight,
    // The water is written into everything of a fish or a person that comes into it.
    wet(node, { still = [], near = 1, keep = 0 } = {}) { node.traverse(o => { if (o.material && !still.includes(o)) for (const m of [o.material].flat()) { Object.assign(m.userData, { near, keep }); wet(m, shared); } }); return node; },
    // The light of the time: `dark` 0 day to 1 night, `dawn` 0 to 1 how far the low sun is up.
    light(dark, dawn = 0, violet = 0) {
      shared.dark.value = dark;
      shared.dawn.value = dawn;
      shared.lowTone.value.set(NIGHT.low).lerp(cold.set(DAWN.low), violet);
      shared.highTone.value.set(NIGHT.high).lerp(cold.set(DAWN.high), violet);
      shared.abyssNight.value.set(NIGHT.abyss).lerp(cold.set(DAWN.abyss), violet);
      const low = Math.max(dawn, violet);
      daylight.color.set(DAY.sky).lerp(warmLight.set(DAWN.sky), low);
      daylight.groundColor.set(DAY.bounce).lerp(warmLight.set(DAWN.bounce), low);
      sun.color.set(DAY.sun).lerp(warmLight.set(DAWN.sun), low);
      sun.position.set(mix(-3, 9, low), mix(12, 5.5, low), mix(5, 2, low));
      shared.net.value = .5 * (1 - .75 * low);
    },
    // The lamp: where it is, how far it reaches, how brightly it burns (0 is out).
    lamp(x, y, z, reach, warm) { shared.lampAt.value.set(x, y, z, 1 / reach); shared.warm.value = warm; },
    draw(time, him, churn = 0) { shared.clock.value = time; shared.churn.value = churn; if (him) shared.him.value.set(him.x, him.z); },
  };
}
// What corals are made of: pale where they grow.
export function coralMaterial(shared) {
  const growing = new T.MeshLambertMaterial({ vertexColors: true });
  growing.onBeforeCompile = s => {
    s.uniforms.tipTone = tone(DAY.tip);
    s.vertexShader = "attribute float sway;uniform vec3 tipTone;\n" + s.vertexShader.replace("#include <project_vertex>", "vColor.rgb=mix(vColor.rgb,tipTone,sway*.72);\n#include <project_vertex>");
  };
  growing.customProgramCacheKey = () => "palau-coral";
  return wet(growing, shared);
}

export function createReef() {
  const water = createWater(), { root, shared } = water, growing = coralMaterial(shared);
  root.name = "palau reef";
  const swayed = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  wet(swayed, shared, `
    #ifdef USE_INSTANCING
      float phase=instanceMatrix[3].x*.6+instanceMatrix[3].z*.4;
    #else
      float phase=0.;
    #endif
    transformed.x+=sway*.1*sin(clock*.9-phase);transformed.z+=sway*.16*sin(clock*1.1-phase*1.3);`);
  const stand = (c, o) => { o.position.set(c.x, c.y - .05, c.z); o.rotation.y = c.turn; o.scale.set(c.size, c.size * c.tall, c.size); return DAY.corals[c.tone]; };
  const kinds = [plates(), mound(), fingers()].map((shape, kind) => grown(["plates", "mounds", "fingers"][kind], shape, growing, CORALS.filter(c => c.kind === kind), stand));
  const fans = grown("fans", fan(), swayed, FANS, (c, o) => { o.position.set(c.x, c.y, c.z); o.rotation.set(-.62, .1 + c.turn, .35 * c.turn); o.scale.setScalar(c.size); return DAY.fans[c.tone]; });
  // The shade each one lays on the flat beneath it.
  const under = wet(new T.MeshBasicMaterial({ color: DAY.cast, transparent: true, opacity: .34, depthWrite: false }), shared);
  const casts = grown("casts", new T.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), under, CORALS.filter(c => c.out < -.6), (c, o) => {
    o.position.set(c.x + .1 * c.size, flat(c.s, c.out) + .05, c.z + .06 * c.size);
    o.scale.set(c.size * 1.28, 1, c.size * 1.16);
  });
  casts.renderOrder = 1;
  const ground = reef(shared), blue = deep(shared), top = face(shared);
  root.add(blue, ground, ...kinds, fans, casts, top);
  for (const o of [ground, blue, top, ...kinds, fans, casts]) { o.matrixAutoUpdate = false; o.updateMatrix(); }
  return Object.assign(water, { ground, face: top, bottom });
}
