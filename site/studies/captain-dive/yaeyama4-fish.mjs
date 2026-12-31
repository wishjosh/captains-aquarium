// One draw, including the eyes, for one fish or a whole school. The game’s RedSnapper (Quaternius,
// CC0) supplies the round eyes and Swimming_Normal turns. New sections, fins and markings here.
import { T } from "./yaeyama-view.mjs?v=kid73";
import { seaEyeSocket } from "../faceted-habitat/sea-eye.mjs?v=kid73";
import { paint } from "./palette.mjs?v=kid73";

const { sin, cos, PI, abs, max, sqrt, pow } = Math;
const L = paint.okinawaLife, yellow = L.butterfly;
const sergeant = {
  name: "해포리고기", latin: "Abudefduf vaigiensis", length: .98,
  back: L.coelestisTail, side: L.rabbitfish.side, belly: L.rabbitfish.belly, dark: L.cleaner.ink,
  fin: paint.okinawaEvening.shoal.tail, edge: paint.okinawaEvening.shoal.ink,
  eye: [.094, .065, .334, .079],
  // Distance forward, half breadth, back and belly. The last bar crosses the narrow tail stalk.
  rings: [[.49,.018,.025,-.014],[.459,.054,.078,-.073],[.391,.094,.15,-.128],[.29,.124,.211,-.182],
    [.16,.137,.244,-.218],[.044,.129,.245,-.212],[-.061,.108,.217,-.171],[-.16,.072,.158,-.119],
    [-.234,.044,.092,-.069],[-.295,.031,.059,-.049],[-.352,.016,.051,-.047]],
};
const boxfish = {
  name: "노랑거북복", latin: "Ostracion cubicum", length: .84,
  // A growing fish like the 10 cm reference: still yellow, with smaller, irregular spots.
  // The bright lemon of a newly settled fish is already deepening to gold.
  back: yellow.back, side: L.goatfish.back, belly: yellow.belly, dark: L.cleaner.ink,
  fin: L.goatfish.accent, edge: yellow.back, eye: [.176,.106,.311,.093],
  rings: [[.48,.04,-.083,-.148],[.438,.082,-.023,-.186],[.398,.169,.145,-.225],
    [.327,.205,.224,-.247],[.21,.229,.252,-.25],[.065,.235,.256,-.25],[-.108,.223,.241,-.237],
    [-.201,.186,.199,-.208],[-.251,.112,.113,-.126],[-.28,.051,.047,-.056],[-.349,.027,.04,-.04]],
};

function shape(asset, spec) {
  const box = spec === boxfish, sections = spec.rings, N = 16;
  const positions = [], normals = [], details = [], index = [];
  // detail.x: 0 body, 1 eye, 2 tail, 3 paired fins, 4 median fins, 5 lips, 6 the rim about an eye.
  const vertex = (v, n, part, reach = 0, side = 0) => {
    positions.push(...v); normals.push(...n); details.push(part, reach, side);
    return positions.length / 3 - 1;
  };
  const normal = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3();
  const tri = (a, b, c, part, reaches = [], side = 0) => {
    ab.fromArray(b).sub(ac.fromArray(a));
    ac.fromArray(c).sub(normal.fromArray(a));
    const n = normal.crossVectors(ab, ac).normalize().toArray();
    for (const [i, p] of [a, b, c].entries()) index.push(vertex(p, n, part, reaches[i], side));
  };
  const power = v => box ? Math.sign(v) * pow(abs(v), .49) : v;
  const rings = sections.map(([z, w, top, bottom]) => Array.from({ length: N }, (_, i) => {
    const a = i * 2 * PI / N, up = power(sin(a));
    return [w * power(cos(a)) * (box ? 1 - up * .07 : 1), (top + bottom + up * (top - bottom)) / 2, z];
  }));
  for (const [j, ring] of rings.entries()) {
    const prev = rings[j - 1];
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      if (prev) {
        tri(prev[i], ring[i], ring[k], 0);
        tri(prev[i], ring[k], prev[k], 0);
      }
      if (!j || j === rings.length - 1) {
        const mid = [0, (sections[j][2] + sections[j][3]) / 2, sections[j][0]];
        tri(mid, ring[j ? k : i], ring[j ? i : k], 0);
      }
    }
  }
  // The rim all eyes have, on the skin of the head as it is by now.
  const [ex, ey, ez, er] = spec.eye, skin = index.map(i => positions.slice(i * 3, i * 3 + 3));
  for (const sign of [-1, 1]) {
    const { inner, outer, back } = seaEyeSocket({ at: [ex * sign, ey, ez], radii: er, out: [sign, .12, .25], clear: .95 }, skin, 18);
    inner.forEach((a, i) => {
      const k = (i + 1) % inner.length, [b, c, d] = [inner[k], outer[i], outer[k]];
      for (const [p, q, w] of [[a, c, d], [a, d, b], [c, back, d]]) tri(p, q, w, 6, [], sign);
    });
  }
  const fan = (part, from, border, side) => {
    for (let i = 1; i < border.length; i++) {
      const a = border[i-1], b = border[i];
      if (part === 3) tri(from, a, b, part, [0,1,1], side);
      else {
        // A narrow keel on each face also makes the tail visible from directly above.
        const half = part === 2 ? .019 : .013;
        tri([half,from[1],from[2]], a, b, part, [0,1,1]);
        tri([-half,from[1],from[2]], b, a, part, [0,1,1]);
      }
    }
  };
  fan(2, [0,0,-.305], (box ? [[-.306,.031],[-.435,.113],[-.48,.107],[-.498,.055],[-.5,-.046],[-.478,-.102],[-.431,-.11],[-.306,-.026]]
    : [[-.29,.036],[-.425,.154],[-.5,.179],[-.455,.073],[-.413,0],[-.455,-.073],[-.5,-.176],[-.425,-.15],[-.29,-.034]]).map(([z,y]) => [0,y,z]));
  for (const sign of [-1, 1]) {
    const fin = box ? [[-.135,.121],[-.177,.279],[-.213,.29],[-.27,.257],[-.229,.096]]
      : sign > 0 ? [[.227,.18],[.138,.289],[-.045,.277],[-.172,.251],[-.235,.192],[-.261,.108],[-.196,.095]]
      : [[.046,.15],[-.026,.235],[-.134,.235],[-.211,.18],[-.258,.094],[-.18,.061]];
    fan(4, [0, sign * (box ? .125 : .093), box ? -.19 : -.08], fin.map(([z,y]) => [0,y * sign,z]));
    const base = box ? [.204,-.027,.157] : [.121,-.018,.195];
    fan(3, [sign * base[0], base[1], base[2]], [[.015,.036,.012],[.115,.07,-.056],[.142,.037,-.095],[.138,-.017,-.126],[.077,-.053,-.134],[.004,-.04,-.017]]
      .map(v => v.map((n,k) => (base[k] + n * (box ? .92 : 1)) * (k ? 1 : sign))), sign);
  }
  // A small puckered snout.
  const lip = new T.TorusGeometry(1, .32, 5, 10).scale(box ? .039 : .024, box ? .025 : .011, .031)
    .translate(0, box ? -.116 : .008, box ? .49 : .491).toNonIndexed();
  const v = i => new T.Vector3().fromBufferAttribute(lip.attributes.position, i).toArray();
  for (let i = 0; i < lip.attributes.position.count; i += 3) tri(v(i),v(i+1),v(i+2),5);
  lip.dispose();

  let eyes;
  asset.scene.traverse(o => { if (o.isMesh && o.material.name === "Eyes") eyes = o.geometry; });
  const p = eyes.attributes.position, first = positions.length / 3;
  const centres = [new T.Box3(), new T.Box3()], point = new T.Vector3();
  for (let i = 0; i < p.count; i++) centres[+(p.getX(i) > 0)].expandByPoint(point.fromBufferAttribute(p, i));
  const pivot = centres.map(b => b.getCenter(new T.Vector3())), [x,y,z,r] = spec.eye;
  for (let i = 0; i < p.count; i++) {
    const sign = Math.sign(p.getX(i));
    point.fromBufferAttribute(p,i).sub(pivot[+(sign > 0)]).normalize();
    const n = [point.x, point.z, -point.y];
    vertex([x * sign + r * n[0], y + r * n[1], z + r * n[2]], n, 1, 0, sign);
  }
  for (const i of eyes.index.array) index.push(first + i);
  const g = new T.BufferGeometry();
  for (const [key, data] of Object.entries({ position: positions, normal: normals, detail: details }))
    g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  g.setIndex(index);
  return g;
}

const bars = `
  float along = .255 - p.z + .05 * p.y - .42 * p.y*p.y;
  float d = abs(along - .134 * clamp(floor(along / .134 + .5), 0., 4.));
  float w = max(.001, fwidth(along) * .48);
  float stripe = (1. - smoothstep(.032 - w, .032 + w, d)) * smoothstep(-.235,-.136,p.y);
  col = mix(col, dark, stripe);
`;
const dots = `
  vec2 uv = vec2(p.z / .116, atan(p.y,p.x) * 1.909859);
  float row = floor(uv.y+.5);
  // Twelve rows around the skin. The two sides of the atan seam share the same offset.
  uv.x += .5 * mod(row,2.) + .062*sin(row*1.04719755);
  uv.y += .064*sin(p.z*31.+row*1.57079633);
  vec2 d = uv - floor(uv+.5);
  float w = clamp(fwidth(p.z)*7.35+length(fwidth(p.xy))*7.,.015,.32)*.38;
  float radius = .186 + .034 * sin(3.7*floor(uv.x+.5)+row*1.04719755);
  float spot = 1. - smoothstep(radius-w, radius+w, length(d));
  col = mix(col, dark, spot * smoothstep(-.276,-.19,p.z) * (1. - smoothstep(.33,.4,p.z)));
`;

function finish(spec, time) {
  const box = spec === boxfish;
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .69 });
  m.customProgramCacheKey = () => "lagoon-" + spec.latin;
  m.onBeforeCompile = s => {
    for (const k of ["back","side","belly","dark","fin","edge"]) s.uniforms[k] = { value: new T.Color(spec[k]) };
    s.uniforms.clock4 = time;
    const vary = "varying vec3 vDetail, vRest, vEye;";
    s.vertexShader = vary + `
      attribute vec3 detail;
      attribute vec4 swim;
      uniform float clock4;
      mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    ` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vDetail=detail; vRest=position; vEye=normal;
      float phase=clock4 * ${box ? "27." : "9."} + swim.w;
      if (abs(detail.x-3.)<.5) {
        vec2 root=vec2(detail.z * ${box ? ".204" : ".121"}, ${box ? ".157" : ".195"});
        transformed.xz=root+turn(detail.z * .54 * sin(phase))*(position.xz-root);
        transformed.y+=.035*detail.y*cos(phase);
      }
      if (abs(detail.x-4.)<.5) transformed.x+=detail.y * ${box ? ".037" : ".008"} * sin(phase + position.z*17.);
      ${box ? "" : `transformed.xz = turn(swim.x*.36)*transformed.xz;
        transformed.xz = vec2(0.,-.08)+turn(swim.y*smoothstep(.05,.23,-position.z))*(transformed.xz-vec2(0.,-.08));`}
      vec2 pivot=vec2(0.,-.29);
      transformed.xz=pivot+turn(swim.z*smoothstep(.25,.38,-position.z))*(transformed.xz-pivot);
    `);
    s.fragmentShader = vary + "uniform vec3 back,side,belly,dark,fin,edge;\n" + s.fragmentShader.replace("#include <color_fragment>", `
      vec3 p=vRest;
      float part=vDetail.x;
      vec3 col=mix(belly,side,smoothstep(-.22,-.055,p.y));
      col=mix(col,back,smoothstep(.044,.165,p.y));
      if(part < .5) { ${box ? dots : bars} }
      else if(part < 1.5) {
        vec3 gaze=normalize(vec3(vDetail.z*1.4,.10,1.)), eye=normalize(vEye);
        float pupil=smoothstep(.57,.61,dot(eye,gaze));
        float glint=smoothstep(.992,.997,dot(eye,normalize(gaze+vec3(0.,.31,.10))));
        col=mix(mix(vec3(.81),vec3(.007,.009,.012),pupil),vec3(1.),glint);
      } else if(part < 4.5) {
        col=mix(edge,fin,smoothstep(.05,.96,vDetail.y))+.07*fin;
        // The breams' faint fin rays, left out where they are too thin for the screen.
        float ray=part<2.5?atan(p.y,-.22-p.z)*4.9:part<3.5?atan(p.y+${box ? ".03" : ".02"},${box ? ".25" : ".29"}-p.z)*4.2:(p.z+.45*abs(p.y))*${box ? "30." : "20."};
        col*=1.+(.3*smoothstep(.3,.93,cos(ray*6.2831853))-.12)*smoothstep(.04,.3,vDetail.y)*(1.-smoothstep(.16,.48,fwidth(ray)));
      } else if(part < 5.5) col=mix(edge,belly,.42);
      else col*=.74; // the colour the head has there, one step darker
      diffuseColor.rgb=col;
    `).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if(vDetail.x>1.5 && vDetail.x<4.5){
        totalEmissiveRadiance+=diffuseColor.rgb*.24; diffuseColor.rgb*=.83;
      }`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      if(abs(vDetail.x-1.)<.5)roughnessFactor=.28;`);
  };
  return m;
}

// Keep the original hinge rotations, sampled once per fish. The rigid little box only turns at the tail.
export function createFish(asset, id, options) {
  const box = id === "boxfish", spec = box ? boxfish : sergeant;
  const { count = 1, length = spec.length } = options;
  if (!Number.isInteger(count) || count < 1) throw RangeError("Expected a positive fish count");
  const clip = asset.animations.find(a => a.name.endsWith("Swimming_Normal"));
  const tracks = [1,4,6].map(n => clip.tracks.find(t => t.name === "Main" + n + ".quaternion").createInterpolant());
  const time = { value: 0 }, g = shape(asset, spec), material = finish(spec, time);
  const turns = new T.InstancedBufferAttribute(new Float32Array(4 * count),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute("swim", turns);
  const node = new T.Group(), mesh = new T.InstancedMesh(g, material, count);
  node.name = spec.name; mesh.name = id; node.add(mesh);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const pose = new T.Object3D(), cols = Math.ceil(sqrt(count * .9)), rows = Math.ceil(count / cols);
  // Stagger the short last row too, keeping the whole school centred on its caller.
  function update(dt, state = "swim") {
    time.value += Math.min(dt, .1);
    const manual = state === "hold";
    for (let i = 0; i < count; i++) {
      const phase = i * 2.4, t = time.value * (1 + .07 * sin(phase));
      const k = (t * (box ? .82 : 1.46) + phase) % clip.duration;
      turns.setXYZW(i, tracks[0].evaluate(k)[2]*2, tracks[1].evaluate(k)[2]*2, tracks[2].evaluate(k)[2]*(box ? 1.1 : 2.5), phase);
      if (manual) continue;
      const row = Math.floor(i / cols), col = i % cols, many = count > 1;
      const z = (rows - 1) * .5 - row;
      const neighbours = Math.min(cols, count - row * cols);
      pose.position.set(many ? .68 * (col - (neighbours - 1) * .5 + .36 * (row % 2 - .5)) + .07 * sin(.9*t+phase) : 0,
        .037 * sin(t*1.47+phase) + (many ? .14 * cos(phase) : 0), many ? 1.08*z + .12*sin(phase+t*.7) : 0).multiplyScalar(length);
      pose.rotation.set(.04*sin(t*1.3+phase), (many ? .16 : .072) * sin(t*.92+phase), .055*sin(t*1.12+phase), "YXZ");
      pose.scale.setScalar(length*(many ? .94+.085*cos(phase) : 1));
      pose.updateMatrix(); mesh.setMatrixAt(i,pose.matrix);
    }
    turns.needsUpdate = true;
    if (!manual) mesh.instanceMatrix.needsUpdate = true;
  }
  Object.assign(node.userData, {
    length, count, update, setTime(t) { time.value=t; update(0); },
    setMatrixAt(i, matrix) { mesh.setMatrixAt(i,matrix); }, commit() { mesh.instanceMatrix.needsUpdate=true; },
    inspect: () => ({ kind:id, latin:spec.latin, count, length, draws:1, triangles:g.index.count/3*count }),
    dispose() { mesh.dispose(); g.dispose(); material.dispose(); },
  });
  update(0);
  return node;
}
