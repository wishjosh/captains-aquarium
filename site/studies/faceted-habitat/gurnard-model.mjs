import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';

const TAU = Math.PI * 2;
const CYCLE = 1.24;
const STRIDE = .168;
const FLOOR = -.152;
const SIDES = 12;
const mix = T.MathUtils.lerp;
const geometry = (positions, indices, colors, uv) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  if (indices) g.setIndex(indices);
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
const tones = (colors) => colors.map(color => new T.Color(color));

// Build the stations nose-to-tail, then rotate the group to the game's +Z forward.
const BODY = [
  [-.50, -.040, .013, .043], [-.473, -.025, .041, .064],
  [-.423, -.004, .078, .087], [-.365, .011, .113, .105],
  [-.293, .003, .100, .107], [-.247, -.005, .087, .099],
  [-.177, -.004, .082, .089], [-.091, -.006, .071, .072],
  [.005, -.012, .057, .059], [.105, -.016, .044, .045],
  [.208, -.022, .031, .032], [.301, -.025, .019, .020],
  [.367, -.023, .017, .015],
];

const BODY_COLORS = {
  warm: {
    body: ['#933b31','#c45742','#f2d6b9','#a3473c','#d1644f'],
    dorsal: ['#984333','#c47a60'],
    tail: ['#89392f','#b75a47'],
    spot: [.225,.050,.036],
  },
  redder: {
    body: ['#982a24','#d84431','#f2d6b9','#b23e32','#e25842'],
    dorsal: ['#a43127','#d26650'],
    tail: ['#953029','#c24f3c'],
    spot: [.245,.032,.025],
  },
};

function makeBody(palette) {
  const p = [], indices = [], c = [];
  const [back, flank, belly, ink, cheek] = tones(palette.body);
  BODY.forEach(([z,y,h,w], r) => {
    for (let j = 0; j < SIDES; j++) {
      const a = TAU * j / SIDES;
      const height = Math.cos(a);
      p.push(w * Math.sin(a), y + h * height, z);
      const tone = flank.clone().lerp(height > 0 ? back : belly, Math.abs(height) ** 1.5);
      if (r < 5 && Math.abs(height) < .7) tone.lerp(cheek, .57);
      if (r > 4 && (j + r * r + 3 * (j % 4)) % 8 < 3 && height > -.55) tone.lerp(ink, .45);
      if (r === 5) tone.multiplyScalar(.87);
      c.push(tone.r, tone.g, tone.b);
      if (r === 0) continue;
      const next = (j + 1) % SIDES;
      const near = (r - 1) * SIDES, far = r * SIDES;
      indices.push(near + j, far + j, near + next, near + next, far + j, far + next);
    }
  });
  for (let j = 1; j < SIDES - 1; j++) {
    const end = (BODY.length - 1) * SIDES;
    indices.push(0, j, j+1, end, end+j+1, end+j);
  }
  return geometry(p, indices, c);
}

function makeEyes() {
  const positions = [], colors = [], indices = [];
  const eyeRanges = [];
  const [rim, white, iris, pupil, glint] = tones(['#8a625d', '#fcf1d7', '#c39c76', '#161d27', '#ffffff']);
  const eyeScale = 1.28;
  for (const side of [-1,1]) {
    const origin = new T.Vector3(side * .079, .065, -.396);
    const normal = new T.Vector3(side * .86, .34, -.37).normalize();
    const across = new T.Vector3().crossVectors(new T.Vector3(0,1,0), normal).normalize();
    const up = new T.Vector3().crossVectors(normal, across);
    const ringStart = positions.length / 3;
    const rings = [
      [.048, -.005, rim], [.043, .008, rim], [.040, .011, white],
      [.031, .017, white], [.029, .019, iris], [.026, .021, pupil],
      [.001, .024, pupil],
    ];
    const steps = 12;
    for (const [r, depth, color] of rings) {
      for (let j = 0; j < steps; j++) {
        const angle = TAU * j / steps;
        const v = origin.clone().addScaledVector(normal, depth * eyeScale)
          .addScaledVector(across, r * Math.cos(angle) * eyeScale)
          .addScaledVector(up, r * Math.sin(angle) * eyeScale);
        positions.push(...v);
        colors.push(...color);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < steps; j++) {
        const a = ringStart + i * steps + j;
        const b = ringStart + i * steps + (j + 1) % steps;
        indices.push(a, b, a+steps, b, b+steps, a+steps);
      }
    }
    const spot = origin.clone().addScaledVector(normal, .026 * eyeScale)
      .addScaledVector(up, .012 * eyeScale).addScaledVector(across, -.008 * eyeScale);
    const centre = positions.length / 3;
    positions.push(...spot);
    colors.push(...glint);
    for (let j = 0; j < 6; j++) {
      const a = j * TAU / 6;
      positions.push(...spot.clone().addScaledVector(across, .0062 * eyeScale * Math.cos(a))
        .addScaledVector(up, .0062 * eyeScale * Math.sin(a)));
      colors.push(...glint);
      indices.push(centre, centre+1+j, centre+1+(j+1)%6);
    }
    const lip = positions.length/3;
    eyeRanges.push([ringStart,lip]);
    const seam = [
      [.043,-.047,-.501],[.059,-.052,-.477],[.071,-.056,-.449],[.081,-.053,-.425],
    ];
    const mouth = new T.Color('#5c3e48');
    seam.forEach(([x,y,z],i) => {
      const width = [0,.0038,.0039,0][i];
      positions.push(side*x,y-width,Math.max(-.50,z),side*x,y+width,Math.max(-.50,z));
      colors.push(...mouth,...mouth);
      if (i) {
        const a = lip+2*i;
        indices.push(a-2,a-1,a,a-1,a+1,a);
      }
    });
  }
  const g = geometry(positions, indices, colors);
  g.userData.eyeRanges = eyeRanges;
  return g;
}

// Two-row membranes with alternating tints on the rays.
function membrane(roots, rim, base, edge) {
  const p = [], c = [], indices = [];
  for (let i = 0; i < roots.length; i++) {
    for (const [v,color] of [[roots[i],base], [rim[i],edge]]) {
      p.push(...v);
      c.push(...color.clone().multiplyScalar(i % 2 ? 1.05 : .91));
    }
    if (i) indices.push(2*i-2, 2*i-1, 2*i, 2*i, 2*i-1, 2*i+1);
  }
  return geometry(p, indices, c);
}

const FAN_RIM = [
  [.154,-.100], [.240,-.116], [.313,-.091], [.368,-.043], [.392,.019],
  [.386,.088], [.354,.151], [.305,.210], [.246,.255], [.173,.294],
  [.103,.305], [.053,.277], [.018,.193],
];
const DOTS = [
  [.49,.38,.019],[.53,.49,.021],[.51,.62,.020],[.54,.75,.024],
  [.63,.35,.020],[.63,.44,.026],[.65,.55,.027],[.62,.66,.021],[.67,.77,.024],
  [.75,.39,.019],[.76,.49,.024],[.77,.61,.023],[.75,.71,.024],
  [.85,.43,.022],[.85,.54,.023],[.85,.65,.020],[.85,.75,.020],
];

function fanTexture() {
  // One locally drawn texture. Radial coordinates keep spots on the membrane during folding.
  const n = 256, pixels = new Uint8Array(n*n*4);
  for (let y = 0; y < n; y++) {
    const u = y / (n-1);
    for (let x = 0; x < n; x++) {
      const r = x / (n-1);
      const ray = Math.cos(u*TAU*13) ** 16 * .15;
      const band = T.MathUtils.smoothstep(r, .76, .96) * .68 +
        T.MathUtils.smoothstep(u, .36, .65) * (1-T.MathUtils.smoothstep(r,.86,.97)) * .61;
      const spot = DOTS.reduce((coverage,[dr,du,s]) => Math.max(coverage,
        1-T.MathUtils.smoothstep(Math.hypot(r-dr,(u-du)*1.25),s*.72,s)), 0);
      const rgb = [mix(122, 12, band), mix(158, 82, band), mix(109, 193, band)];
      const brightEdge = T.MathUtils.smoothstep(r,.941,.993);
      const i = (y*n+x)*4;
      for (let k = 0; k < 3; k++) {
        pixels[i+k] = mix(mix(rgb[k] * (1 + ray), [43,154,233][k], brightEdge), [113,221,254][k], spot);
      }
      pixels[i+3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, n, n);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const FAN_RADIAL = [.014,.22,.43,.64,.82,1];
function makeFan() {
  const p = [], uv = [], indices = [];
  FAN_RIM.forEach((_, j) => {
    FAN_RADIAL.forEach((r,i) => {
      p.push(0,0,0);
      uv.push(r, j / (FAN_RIM.length-1));
      if (!j || !i) return;
      const a = j * FAN_RADIAL.length + i, b = a-FAN_RADIAL.length;
      indices.push(b-1,a-1,b,a-1,a,b);
    });
  });
  return geometry(p, indices, null, uv);
}

function poseFan(g, side, spread, t) {
  const p = g.attributes.position;
  FAN_RIM.forEach(([x,z], j) => {
    FAN_RADIAL.forEach((q,i) => {
      const lateral = mix(.084*x+.024*z,.83*x,spread);
      const swept = mix(.85*x+.48*z,z,spread);
      const flex = Math.sin(t*4.2 - q*1.6 + side*.27) * .018 * spread;
      const rise = mix(-.105*x+.22*z, .03*x+.08*z, spread);
      p.setXYZ(j*FAN_RADIAL.length+i, side*(.095+lateral*q),
        -.043 + rise*q + flex*q*q, -.270+swept*q);
    });
  });
  p.needsUpdate = true;
  g.computeVertexNormals();
}

const FOOT_WIDTHS = [.033,.029,.025];
const RAY_OFFSETS = [-.087,-.006,.071];
const RAY_LATERAL = [.107,.138,.172];
const FOOT_TAPER = [1,.92,.72,.50,.22];
const STANCE = .58;
const SIDES_PER_RAY = 6;
const JOINTS = 5;

function makeFeet() {
  const p = [], indices = [], c = [];
  const [base, tip] = tones(['#d1a28c','#ffdbb1']);
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < JOINTS; i++) {
      const color = base.clone().lerp(tip, i/(JOINTS-1));
      for (let j = 0; j < SIDES_PER_RAY; j++) {
        const a = p.length/3;
        p.push(0,0,0);
        c.push(...color);
        if (!i) continue;
        const b = j === SIDES_PER_RAY - 1 ? a-j : a+1;
        indices.push(a,b,a-SIDES_PER_RAY,b,b-SIDES_PER_RAY,a-SIDES_PER_RAY);
      }
    }
    const last = p.length/3-SIDES_PER_RAY;
    for (let j=1; j<SIDES_PER_RAY-1; j++) indices.push(last,last+j,last+j+1);
  }
  return geometry(p, indices, c);
}

function poseFeet(g, spread, t, state) {
  const p = g.attributes.position;
  for (let f = 0; f < 6; f++) {
    const side = f < 3 ? -1 : 1, ray = f % 3;
    const cycle = T.MathUtils.euclideanModulo(t/CYCLE + (side === 1 ? .5 : 0) - ray*.045, 1);
    const planted = cycle < STANCE;
    const q = planted ? 0 : (cycle-STANCE)/(1-STANCE);
    // At plant, the station-space drift cancels the caller's +Z travel.
    const drift = STRIDE * (planted ? cycle - STANCE/2 :
      STANCE/2 + (1-STANCE)*q - q*q*(3-2*q));
    const lift = .072 * Math.sin(Math.PI*q)**2;
    const toeX = side*mix(RAY_LATERAL[ray],.053+ray*.013,spread);
    const toeY = mix(FLOOR+lift,-.108+ray*.003,spread);
    const toeZ = -.27+mix(RAY_OFFSETS[ray]+drift,.096+ray*.036,spread);
    const [rootX, rootY, rootZ] = [side*(.075+ray*.004),-.078+ray*.003,-.298+ray*.025];
    for (let j=0; j<JOINTS; j++) {
      const along = j/(JOINTS-1), arch = Math.sin(Math.PI*along);
      const x = mix(rootX,toeX,along)+side*mix(.008,0,spread)*arch;
      const y = mix(rootY,toeY,along)+.012*arch;
      const z = mix(rootZ,toeZ,along)-.009*arch;
      const radius = FOOT_WIDTHS[ray] * FOOT_TAPER[j];
      for (let k=0; k<SIDES_PER_RAY; k++) {
        const a = k*TAU/SIDES_PER_RAY;
        p.setXYZ((f*JOINTS+j)*SIDES_PER_RAY+k, x+radius*Math.cos(a),
          y+radius*Math.sin(a)*(1-along), z+radius*Math.sin(a)*along);
      }
    }
    Object.assign(state[f], { side, ray, planted: planted && spread === 0, x:toeX, y:toeY, z:toeZ });
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
}

function makeFixedFins(palette) {
  const [rust, lightRust, cream, ivory] = tones([...palette.dorsal,'#a78c8b','#ead8cd']);
  const dorsal = (z, y, h, a, b) => membrane(
    z.map((s,i) => [0,y[i],s]), z.map((s,i) => [0,y[i]+h[i],s+(i===0 ? 0 : .013)]), a,b);
  return [
    ['dorsal-front', dorsal([-.263,-.246,-.224,-.202,-.181,-.160,-.138],
      [.083,.082,.078,.076,.073,.070,.068],[.002,.044,.084,.079,.064,.051,.003],rust,lightRust)],
    ['dorsal-rear', dorsal([-.116,-.094,-.069,-.036,.002,.040,.082,.128,.180,.225,.249],
      [.064,.063,.059,.055,.050,.045,.039,.029,.019,.011,.003],
      [0,.030,.044,.042,.037,.030,.026,.020,.015,.011,0],cream,ivory)],
    ['anal', dorsal([-.015,.018,.055,.103,.148,.205,.237],
      [-.063,-.062,-.059,-.052,-.047,-.043,-.037],[0,-.020,-.036,-.030,-.027,-.018,0],cream,ivory)],
    ...[-1,1].map(side => ['pelvic',membrane(
      [[side*.05,-.073,-.222],[side*.047,-.078,-.15],[side*.036,-.069,-.097]],
      [[side*.06,-.077,-.212],[side*.090,-.114,-.088],[side*.052,-.084,-.071]],cream,ivory)]),
  ];
}

function joinMembranes(parts) {
  const p = [], c = [], indices = [];
  for (const [,g] of parts) {
    const base = p.length / 3;
    p.push(...g.attributes.position.array);
    c.push(...g.attributes.color.array);
    indices.push(...g.index.array.map(i => i+base));
    g.dispose();
  }
  const g = geometry(p,indices,c);
  g.userData.sections = parts.map(([name]) => name);
  return g;
}

export function createGurnard({ length = 1.36, bodyColor = 'redder' } = {}) {
  if (!Number.isFinite(length) || length <= 0) throw new RangeError('length must be positive and finite');
  const palette = BODY_COLORS[bodyColor];
  if (!Object.hasOwn(BODY_COLORS,bodyColor)) throw new RangeError('unknown body color');
  const root = new T.Group();
  root.name = 'Gurnard';
  const model = new T.Group();
  model.scale.setScalar(length);
  model.rotation.y = Math.PI;
  root.add(model);
  const material = new T.MeshStandardMaterial({
    vertexColors:true, flatShading:true, roughness:.8, side:T.DoubleSide,
  });
  const bodyMaterial = material.clone();
  bodyMaterial.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 gurnardLocal;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\ngurnardLocal = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec3 gurnardLocal;').replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p = gurnardLocal.zy * vec2(19.0, 29.0);
      p.x += .26 * sin(p.y * 2.7);
      p.y += .48 * sin(p.x * 2.2);
      vec2 cell = floor(p);
      vec2 centre = vec2(.48,.54) + .23 * vec2(sin(dot(cell,vec2(8.13,3.74))),sin(dot(cell,vec2(6.91,5.47))));
      float d = length((fract(p) - centre)*vec2(.84,1.16));
      float mask = 1.0-smoothstep(.10,.23,d);
      mask *= smoothstep(-.052,.012,gurnardLocal.y) * smoothstep(-.37,-.21,gurnardLocal.z)
        * (1.0-smoothstep(.25,.34,gurnardLocal.z));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(${palette.spot.join(',')}),mask*.62);
    `);
  };
  bodyMaterial.customProgramCacheKey = () => 'gurnard-body-'+bodyColor;
  const map = fanTexture();
  const finMaterial = new T.MeshStandardMaterial({
    map, flatShading:true, roughness:.76, side:T.DoubleSide,
  });
  const opening = { value:1 };
  finMaterial.onBeforeCompile = shader => {
    shader.uniforms.gurnardOpening = opening;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float gurnardOpening;')
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 outer = vec3(.31,.093,.051);
        diffuseColor.rgb = mix(outer, diffuseColor.rgb, smoothstep(.06,.8,gurnardOpening));
      `);
  };
  const meshes = [];
  function mesh(name, g, mat = material) {
    const item = new T.Mesh(g, mat);
    item.name = name;
    item.frustumCulled = false;
    meshes.push(item);
    model.add(item);
    return item;
  }
  const body = mesh('body', makeBody(palette), bodyMaterial);
  mesh('eyes', makeEyes());
  const fixed = mesh('dorsal-anal-pelvic', joinMembranes(makeFixedFins(palette)));
  const dorsalCount = fixed.geometry.userData.sections.filter(name => name.startsWith('dorsal')).length;
  const [base, rim] = tones(palette.tail);
  const tailHeights = [-.095,-.073,-.046,-.022,.009,.041,.07];
  const tail = mesh('tail', membrane(tailHeights.map(y => [0,-.023+y*.169,.345]),
    tailHeights.map((y,i) => [0,y,[.50,.485,.466,.458,.463,.481,.496][i]]),base,rim));
  const fans = [-1,1].map(side => mesh('pectoral-' + side, makeFan(), finMaterial));
  const feet = mesh('walking-rays', makeFeet());
  const footState = Array.from({length:6}, () => ({}));
  const bodyRest = body.geometry.attributes.position.array.slice();
  const tailRest = tail.geometry.attributes.position.array.slice();
  const triangles = meshes.reduce((n,{geometry:g}) => n+g.index.count/3,0);
  let time, spread = 1, disposed = false;
  function deformTail(g, rest) {
    const p = g.attributes.position;
    for (let i=0; i<p.count; i++) {
      const z = rest[i*3+2], q = Math.max(0,(z-.111)/.389);
      p.setXYZ(i, rest[i*3]+(q*q)*mix(.025,.097,spread)*Math.sin(time*7.4-q*2.1),
        rest[i*3+1], z);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }
  function setTime(t, value = spread) {
    if (disposed) return;
    if (!Number.isFinite(t)) throw new RangeError('time must be finite');
    if (!Number.isFinite(value)) throw new RangeError('spread must be finite');
    const next = T.MathUtils.clamp(value,0,1);
    if (time === t && spread === next) return;
    time = t;
    spread = next;
    opening.value = spread;
    deformTail(body.geometry,bodyRest);
    deformTail(tail.geometry,tailRest);
    fans.forEach((item,i) => poseFan(item.geometry, i ? 1 : -1, spread,time));
    poseFeet(feet.geometry,spread,time,footState);
  }
  root.userData = {
    update: dt => setTime(time+dt),
    setTime,
    setSpread(value) {
      if (!Number.isFinite(value)) throw new RangeError('spread must be finite');
      setTime(time, value);
    },
    strideLength: STRIDE*length,
    footY: FLOOR*length,
    strideDuration: CYCLE,
    inspect: () => ({
      length, spread, time, disposed,
      state: spread === 0 ? 'walk' : spread === 1 ? 'glide' : 'transition',
      dorsalCount: disposed ? 0 : dorsalCount, triangles: disposed ? 0 : triangles,
      calls: disposed ? 0 : meshes.length, strideDuration: CYCLE,
      feet: disposed ? [] : footState.map(f => ({
        ...f, side:-f.side, x:-f.x*length, y:f.y*length, z:-f.z*length,
      })),
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      for (const item of meshes) item.geometry.dispose();
      material.dispose();
      bodyMaterial.dispose();
      finMaterial.dispose();
      map.dispose();
      meshes.length = 0;
      model.clear();
      root.clear();
    },
  };
  setTime(0);
  return root;
}

