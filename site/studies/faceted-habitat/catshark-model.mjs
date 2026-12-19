import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';

const TAU = Math.PI * 2;
const CYCLE = 1.9;
const SIDES = 12;
const BELLY_Y = -0.062;
const mix = T.MathUtils.lerp;

// Stations along rest-pose Z in [-0.50, +0.50] (s = z + 0.50, 0 = snout, 1 = tail tip).
// [s, yCenter, topH, botH, halfW, flatBelly]
const BODY = [
  [0.000, -0.010, 0.014, 0.009, 0.024, 0.18],
  [0.018, -0.006, 0.030, 0.020, 0.049, 0.28],
  [0.046, -0.001, 0.047, 0.029, 0.064, 0.34],
  [0.082,  0.002, 0.058, 0.038, 0.072, 0.40],
  [0.122,  0.003, 0.062, 0.047, 0.076, 0.44],
  [0.165,  0.003, 0.065, 0.055, 0.077, 0.46],
  [0.215,  0.003, 0.067, 0.061, 0.074, 0.46],
  [0.270,  0.003, 0.070, 0.066, 0.070, 0.45],
  [0.330,  0.002, 0.068, 0.064, 0.064, 0.42],
  [0.390,  0.000, 0.062, 0.059, 0.056, 0.36],
  [0.450, -0.001, 0.055, 0.052, 0.049, 0.28],
  [0.510, -0.002, 0.048, 0.044, 0.042, 0.20],
  [0.570, -0.003, 0.040, 0.036, 0.035, 0.14],
  [0.625, -0.003, 0.034, 0.030, 0.029, 0.10],
  [0.680, -0.002, 0.028, 0.025, 0.023, 0.06],
  [0.735, -0.001, 0.023, 0.021, 0.018, 0.04],
  [0.785,  0.002, 0.019, 0.017, 0.014, 0.00],
  [0.835,  0.008, 0.016, 0.014, 0.011, 0.00],
  [0.885,  0.016, 0.013, 0.011, 0.009, 0.00],
  [0.930,  0.025, 0.010, 0.009, 0.006, 0.00],
  [0.968,  0.032, 0.007, 0.006, 0.004, 0.00],
];

// Normalized snout-to-tail fin origins (fraction of total length from snout tip).
const FIN_ORIGINS = {
  pectoral: 0.170,
  pelvic: 0.400,
  dorsal1: 0.500,
  anal: 0.600,
  dorsal2: 0.665,
  caudal: 0.765,
};

const tones = (colors) => colors.map((c) => new T.Color(c));

function makeGeometry(positions, indices, colors) {
  const g = new T.BufferGeometry();
  const posArray = new Float32Array(positions);
  g.setAttribute('position', new T.BufferAttribute(posArray, 3));
  g.setAttribute('restPos', new T.BufferAttribute(posArray.slice(), 3));
  if (indices) g.setIndex(indices);
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Smooth centerline spine displacement in model space (z in [-0.5, +0.5]).
// Head stays nearly still while a slow wave grows smoothly toward the caudal tip.
function spineSample(z, t, turn) {
  const s = T.MathUtils.clamp(z + 0.5, 0, 1);
  const omega = TAU / CYCLE;
  const k = 1.24 * TAU;
  // Offset phase so t=0 has tail tip near center for clean symmetric turnaround/turn shots.
  const phase = omega * t - k * (s - 0.97);
  const amp = 0.0022 + 0.082 * Math.pow(s, 1.92);
  const dAmp = 0.082 * 1.92 * Math.pow(Math.max(s, 1e-6), 0.92);
  const sinP = Math.sin(phase);
  const cosP = Math.cos(phase);
  const waveX = amp * sinP;
  const dWaveX = dAmp * sinP - amp * k * cosP;

  // Smooth C-bend for turning (-1 = right in root space, +1 = left in root space).
  // Model is rotated by PI around Y, so root +X corresponds to model -X.
  const u = z + 0.08;
  const bendX = -turn * 0.36 * (u * u - 0.085);
  const dBendX = -turn * 0.72 * u;

  return { x: waveX + bendX, slope: dWaveX + dBendX };
}

function deformBySpine(geometry, rest, t, turn) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x0 = rest[i * 3];
    const y0 = rest[i * 3 + 1];
    const z0 = rest[i * 3 + 2];
    const { x: cx, slope } = spineSample(z0, t, turn);
    const angle = Math.atan(slope);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    p.setXYZ(i, cx + x0 * ca, y0, z0 - x0 * sa);
  }
  p.needsUpdate = true;
  geometry.computeVertexNormals();
}

function makeBody(deepContrast = false) {
  const p = [];
  const indices = [];
  const c = [];
  const [back, flank, belly] = tones(
    deepContrast
      ? ['#cfa97a', '#e2c598', '#f8eed9']
      : ['#b89870', '#ccb08a', '#efe4cc'],
  );
  BODY.forEach(([s, yc, topH, botH, hw, flat], r) => {
    const z = s - 0.5;
    for (let j = 0; j < SIDES; j++) {
      const a = (TAU * j) / SIDES;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      let yOff = ca >= 0 ? topH * ca : botH * ca;
      if (ca < 0 && flat > 0) {
        // Gently flatten the belly so the bottom-dwelling catshark has a soft flat underside.
        const sq = Math.abs(ca);
        yOff = -botH * mix(sq, Math.pow(sq, 0.72) * 0.88, flat);
      }
      const x = hw * sa;
      const y = Math.max(BELLY_Y, yc + yOff);
      p.push(x, y, z);

      const t = ca >= 0 ? Math.pow(ca, 1.35) : Math.pow(-ca, 1.15);
      const tone = flank.clone().lerp(ca >= 0 ? back : belly, t);
      c.push(tone.r, tone.g, tone.b);

      if (r === 0) continue;
      const next = (j + 1) % SIDES;
      const near = (r - 1) * SIDES;
      const far = r * SIDES;
      indices.push(near + j, far + j, near + next, near + next, far + j, far + next);
    }
  });
  const end = (BODY.length - 1) * SIDES;
  for (let j = 1; j < SIDES - 1; j++) {
    indices.push(0, j, j + 1, end, end + j + 1, end + j);
  }
  return makeGeometry(p, indices, c);
}

// Interpolate body half-width and vertical envelope at any station s in [0, 1].
function bodyAt(s) {
  if (s <= BODY[0][0]) return BODY[0];
  for (let i = 1; i < BODY.length; i++) {
    if (s <= BODY[i][0]) {
      const a = BODY[i - 1];
      const b = BODY[i];
      const q = (s - a[0]) / (b[0] - a[0]);
      return a.map((v, idx) => mix(v, b[idx], q));
    }
  }
  return BODY[BODY.length - 1];
}

function makeEyesAndDetails() {
  const positions = [];
  const colors = [];
  const indices = [];
  const eyeRanges = [];
  const [rim, white, iris, pupil, glint, mouthCol, gillCol] = tones([
    '#7a5f46',
    '#fcf4df',
    '#c79c5e',
    '#161d26',
    '#ffffff',
    '#5c4335',
    '#4a3426',
  ]);
  const eyeScale = 1.38;

  for (const side of [-1, 1]) {
    // 1.2x larger friendly eyes seated cleanly outside the cheek and under the arched brow.
    const origin = new T.Vector3(side * 0.051, 0.0165, -0.422);
    const normal = new T.Vector3(side * 0.89, 0.21, -0.41).normalize();
    const across = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), normal).normalize();
    const up = new T.Vector3().crossVectors(normal, across);
    const ringStart = positions.length / 3;
    const rings = [
      [0.031, -0.008, rim],
      [0.0285, 0.0055, rim],
      [0.0265, 0.0085, white],
      [0.0195, 0.0125, white],
      [0.018, 0.0145, iris],
      [0.015, 0.0165, pupil],
      [0.001, 0.0185, pupil],
    ];
    const steps = 12;
    for (const [r, depth, color] of rings) {
      for (let j = 0; j < steps; j++) {
        const angle = (TAU * j) / steps;
        const v = origin
          .clone()
          .addScaledVector(normal, depth * eyeScale)
          .addScaledVector(across, r * Math.cos(angle) * eyeScale)
          .addScaledVector(up, r * Math.sin(angle) * eyeScale);
        positions.push(v.x, v.y, v.z);
        colors.push(color.r, color.g, color.b);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < steps; j++) {
        const a = ringStart + i * steps + j;
        const b = ringStart + i * steps + ((j + 1) % steps);
        indices.push(a, b, a + steps, b, b + steps, a + steps);
      }
    }
    // Crisp friendly eye highlight glint.
    const spot = origin
      .clone()
      .addScaledVector(normal, 0.0198 * eyeScale)
      .addScaledVector(up, 0.0074 * eyeScale)
      .addScaledVector(across, -side * 0.0046 * eyeScale);
    const centre = positions.length / 3;
    positions.push(spot.x, spot.y, spot.z);
    colors.push(glint.r, glint.g, glint.b);
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6;
      const v = spot
        .clone()
        .addScaledVector(across, 0.0048 * eyeScale * Math.cos(a))
        .addScaledVector(up, 0.0048 * eyeScale * Math.sin(a));
      positions.push(v.x, v.y, v.z);
      colors.push(glint.r, glint.g, glint.b);
      indices.push(centre, centre + 1 + j, centre + 1 + ((j + 1) % 6));
    }
    const eyeEnd = positions.length / 3;
    eyeRanges.push([ringStart, eyeEnd]);

    // Soft, gentle underside smile line (no exposed teeth).
    const mouthSeam = [
      [0.000, -0.0285, -0.460, 0.0018],
      [0.016, -0.0295, -0.456, 0.0024],
      [0.031, -0.0280, -0.445, 0.0022],
      [0.042, -0.0245, -0.430, 0.0010],
    ];
    const mStart = positions.length / 3;
    mouthSeam.forEach(([x, y, z, w], i) => {
      positions.push(side * x, y - w, z, side * x, y + w, z);
      colors.push(mouthCol.r, mouthCol.g, mouthCol.b, mouthCol.r, mouthCol.g, mouthCol.b);
      if (i) {
        const a = mStart + 2 * i;
        indices.push(a - 2, a - 1, a, a - 1, a + 1, a);
      }
    });

    // Small nostril dot on underside of snout.
    const nStart = positions.length / 3;
    const nx = side * 0.020;
    const ny = -0.0235;
    const nz = -0.474;
    positions.push(
      nx - side * 0.003, ny, nz - 0.003,
      nx + side * 0.003, ny, nz - 0.001,
      nx + side * 0.001, ny - 0.001, nz + 0.004,
      nx - side * 0.003, ny - 0.001, nz + 0.002,
    );
    for (let k = 0; k < 4; k++) colors.push(gillCol.r, gillCol.g, gillCol.b);
    indices.push(nStart, nStart + 1, nStart + 2, nStart, nStart + 2, nStart + 3);

    // Five simple gill slits on each side behind the head (s = 0.138 .. 0.180).
    for (let gIdx = 0; gIdx < 5; gIdx++) {
      const gs = 0.138 + gIdx * 0.0102;
      const [, yc, , botH, hw] = bodyAt(gs);
      const gz = gs - 0.5;
      const topY = yc + 0.004 - gIdx * 0.001;
      const botY = yc - botH * 0.44 - gIdx * 0.0008;
      const midY = (topY + botY) * 0.5;
      const halfSpanZ = 0.0016;
      const sxTop = side * (hw * 0.995 + 0.0016);
      const sxMid = side * (hw * 1.005 + 0.0020);
      const sxBot = side * (hw * 0.94 + 0.0018);
      const base = positions.length / 3;
      positions.push(
        sxTop, topY, gz - halfSpanZ,
        sxTop, topY, gz + halfSpanZ,
        sxMid, midY, gz - halfSpanZ * 1.2,
        sxMid, midY, gz + halfSpanZ * 1.2,
        sxBot, botY, gz - halfSpanZ * 0.8,
        sxBot, botY, gz + halfSpanZ * 0.8,
      );
      for (let k = 0; k < 6; k++) colors.push(gillCol.r, gillCol.g, gillCol.b);
      if (side === 1) {
        indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        indices.push(base + 2, base + 4, base + 3, base + 3, base + 4, base + 5);
      } else {
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        indices.push(base + 2, base + 3, base + 4, base + 3, base + 5, base + 4);
      }
    }
  }
  const g = makeGeometry(positions, indices, colors);
  g.userData.eyeRanges = eyeRanges;
  g.userData.gillSlitsPerSide = 5;
  return g;
}

// Build a thin 3D faceted median fin (dorsal, anal, or caudal) along the YZ plane.
// Each station: [s, rootY, tipY, halfThickness, rootColor, tipColor].
function buildMedianFin(stations) {
  const p = [];
  const c = [];
  const indices = [];
  const n = stations.length;
  // 3 vertices per station: left-root, right-root, sharp/soft tip ridge (or 4 verts: L-root, R-root, L-mid, R-mid + tip)
  // Using 3 verts per station (L-root, R-root, tip) gives crisp faceted volume with minimal triangles.
  for (let i = 0; i < n; i++) {
    const [s, rootY, tipY, thick, rootCol, tipCol] = stations[i];
    const z = s - 0.5;
    p.push(-thick, rootY, z, thick, rootY, z, 0, tipY, z);
    c.push(
      rootCol.r, rootCol.g, rootCol.b,
      rootCol.r, rootCol.g, rootCol.b,
      tipCol.r, tipCol.g, tipCol.b,
    );
    if (i === 0) continue;
    const prev = (i - 1) * 3;
    const cur = i * 3;
    // Left face (-x)
    indices.push(prev, cur, prev + 2, prev + 2, cur, cur + 2);
    // Right face (+x)
    indices.push(prev + 1, prev + 2, cur + 1, prev + 2, cur + 2, cur + 1);
  }
  return { p, c, indices };
}

function appendPart(target, part) {
  const base = target.p.length / 3;
  target.p.push(...part.p);
  target.c.push(...part.c);
  for (const idx of part.indices) target.indices.push(idx + base);
}

// Build a pair of 3D faceted lateral fins (pectoral or pelvic).
// Each chord row: [rootZ, rootY, midX, midY, midZ, tipX, tipY, tipZ, thickness]
function makePairedFins(rows, topBase, topTip, botCol) {
  const p = [];
  const c = [];
  const indices = [];
  const meta = []; // store span weight & side per vertex for subtle pectoral feathering
  for (const side of [-1, 1]) {
    const start = p.length / 3;
    for (let i = 0; i < rows.length; i++) {
      const [rz, ry, mx, my, mz, tx, ty, tz, thick] = rows[i];
      const rx = side * 0.032; // rooted safely inside body so fins never detach
      const verts = [
        [rx, ry + thick, rz, topBase, 0],
        [rx, ry - thick, rz, botCol, 0],
        [side * mx, my + thick * 0.55, mz, topBase.clone().lerp(topTip, 0.5), 0.55],
        [side * mx, my - thick * 0.45, mz, botCol, 0.55],
        [side * tx, ty, tz, topTip, 1.0],
      ];
      for (const [x, y, z, col, span] of verts) {
        p.push(x, y, z);
        c.push(col.r, col.g, col.b);
        meta.push(side, span, rz);
      }
      if (i === 0) continue;
      const a = start + (i - 1) * 5;
      const b = start + i * 5;
      if (side === 1) {
        // Top surface: 0->2->4
        indices.push(a, a + 2, b, b, a + 2, b + 2);
        indices.push(a + 2, a + 4, b + 2, b + 2, a + 4, b + 4);
        // Bottom surface: 1->3->4
        indices.push(a + 1, b + 1, a + 3, b + 1, b + 3, a + 3);
        indices.push(a + 3, b + 3, a + 4, b + 3, b + 4, a + 4);
      } else {
        indices.push(a, b, a + 2, b, b + 2, a + 2);
        indices.push(a + 2, b + 2, a + 4, b + 2, b + 4, a + 4);
        indices.push(a + 1, a + 3, b + 1, b + 1, a + 3, b + 3);
        indices.push(a + 3, a + 4, b + 3, b + 3, a + 4, b + 4);
      }
    }
  }
  const g = makeGeometry(p, indices, c);
  g.userData.finMeta = meta;
  return g;
}

function makePectorals() {
  const [topBase, topTip, botCol] = tones(['#957452', '#d7c3a2', '#ece0c7']);
  // Origin s = 0.170 (z = -0.330) to base end s = 0.258 (z = -0.242).
  // Swept-back, broad rounded shark paddles dipping gently downward so they read clearly in side & top views.
  const rows = [
    [-0.330, -0.026, 0.074, -0.038, -0.304, 0.108, -0.052, -0.270, 0.008],
    [-0.314, -0.030, 0.118, -0.052, -0.278, 0.172, -0.076, -0.232, 0.009],
    [-0.295, -0.032, 0.132, -0.058, -0.248, 0.194, -0.084, -0.194, 0.008],
    [-0.276, -0.032, 0.120, -0.056, -0.222, 0.174, -0.079, -0.172, 0.007],
    [-0.258, -0.030, 0.094, -0.048, -0.208, 0.130, -0.066, -0.174, 0.006],
    [-0.242, -0.028, 0.066, -0.039, -0.214, 0.080, -0.048, -0.196, 0.005],
  ];
  return makePairedFins(rows, topBase, topTip, botCol);
}

function makePelvics() {
  const [topBase, topTip, botCol] = tones(['#9f7e5b', '#d9c6a5', '#ece0c7']);
  // Origin s = 0.400 (z = -0.100) to insertion s = 0.495 (z = -0.005).
  const rows = [
    [-0.100, -0.036, 0.052, -0.048, -0.084, 0.072, -0.058, -0.066, 0.006],
    [-0.076, -0.036, 0.074, -0.056, -0.054, 0.104, -0.070, -0.030, 0.006],
    [-0.048, -0.034, 0.068, -0.054, -0.026, 0.094, -0.066, -0.004, 0.005],
    [-0.022, -0.030, 0.048, -0.044, -0.006, 0.064, -0.052,  0.014, 0.004],
    [-0.005, -0.026, 0.036, -0.034,  0.004, 0.040, -0.037,  0.012, 0.003],
  ];
  return makePairedFins(rows, topBase, topTip, botCol);
}

function makeDorsalsAndAnal() {
  const [baseCol, tipCol, analBase, analTip] = tones(['#b89870', '#d8c5a4', '#d4be9b', '#eadbc0']);
  const bundle = { p: [], c: [], indices: [] };

  // First dorsal fin: origin at s = 0.500 (strictly behind pelvic origin 0.400!).
  // Rounded, gently swept catshark dorsal fin.
  const d1 = buildMedianFin([
    [0.500, 0.036, 0.046, 0.007, baseCol, tipCol],
    [0.524, 0.033, 0.070, 0.008, baseCol, tipCol],
    [0.550, 0.029, 0.093, 0.008, baseCol, tipCol],
    [0.576, 0.025, 0.104, 0.007, baseCol, tipCol],
    [0.594, 0.024, 0.092, 0.006, baseCol, tipCol],
    [0.598, 0.024, 0.060, 0.004, baseCol, tipCol],
    [0.585, 0.025, 0.037, 0.003, baseCol, tipCol],
  ]);
  appendPart(bundle, d1);

  // Second dorsal fin: origin at s = 0.665, clearly smaller than first dorsal.
  const d2 = buildMedianFin([
    [0.665, 0.019, 0.027, 0.005, baseCol, tipCol],
    [0.686, 0.018, 0.047, 0.006, baseCol, tipCol],
    [0.709, 0.016, 0.063, 0.006, baseCol, tipCol],
    [0.728, 0.015, 0.067, 0.005, baseCol, tipCol],
    [0.738, 0.015, 0.048, 0.004, baseCol, tipCol],
    [0.726, 0.015, 0.025, 0.003, baseCol, tipCol],
  ]);
  appendPart(bundle, d2);

  // Single anal fin on the ventral tail side: origin at s = 0.600, insertion at s = 0.695.
  const anal = buildMedianFin([
    [0.600, -0.024, -0.031, 0.005, analBase, analTip],
    [0.625, -0.022, -0.050, 0.006, analBase, analTip],
    [0.652, -0.020, -0.067, 0.006, analBase, analTip],
    [0.675, -0.018, -0.068, 0.005, analBase, analTip],
    [0.692, -0.017, -0.046, 0.004, analBase, analTip],
    [0.696, -0.017, -0.024, 0.003, analBase, analTip],
  ]);
  appendPart(bundle, anal);

  const g = makeGeometry(bundle.p, bundle.indices, bundle.c);
  g.userData.sections = [
    { name: 'dorsal-1', origin: FIN_ORIGINS.dorsal1 },
    { name: 'dorsal-2', origin: FIN_ORIGINS.dorsal2 },
    { name: 'anal', origin: FIN_ORIGINS.anal },
  ];
  return g;
}

function makeCaudal() {
  const [baseCol, tipCol] = tones(['#b89870', '#d8c4a0']);
  // Asymmetrical heterocercal catshark caudal fin (s = 0.765 .. 1.000):
  // Long, low gently upturned upper axis + rounded lower lobe + subterminal notch + terminal lobe.
  const stations = [
    [0.765,  0.004, -0.014, 0.006, baseCol, tipCol],
    [0.790,  0.008, -0.030, 0.007, baseCol, tipCol],
    [0.818,  0.012, -0.048, 0.007, baseCol, tipCol],
    [0.846,  0.017, -0.056, 0.006, baseCol, tipCol],
    [0.874,  0.022, -0.046, 0.006, baseCol, tipCol],
    [0.902,  0.027, -0.028, 0.005, baseCol, tipCol],
    [0.928,  0.032, -0.010, 0.005, baseCol, tipCol], // subterminal notch
    [0.946,  0.036, -0.016, 0.005, baseCol, tipCol],
    [0.968,  0.041, -0.022, 0.004, baseCol, tipCol], // terminal lobe
    [0.988,  0.040, -0.012, 0.003, baseCol, tipCol],
    [1.000,  0.026,  0.008, 0.002, baseCol, tipCol],
  ];
  const part = buildMedianFin(stations);
  // Subtle dorsal keel crest along the upper caudal margin from s = 0.80 to 1.00.
  const upperCrest = buildMedianFin([
    [0.800, 0.012, 0.016, 0.004, baseCol, tipCol],
    [0.860, 0.020, 0.029, 0.004, baseCol, tipCol],
    [0.925, 0.030, 0.043, 0.003, baseCol, tipCol],
    [0.972, 0.035, 0.048, 0.003, baseCol, tipCol],
    [0.996, 0.030, 0.038, 0.002, baseCol, tipCol],
  ]);
  appendPart(part, upperCrest);
  return makeGeometry(part.p, part.indices, part.c);
}

function makeBodyMaterial(deepContrast = false) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: deepContrast ? 0.72 : 0.82,
    emissive: new T.Color(deepContrast ? '#1a1510' : '#000000'),
    side: T.DoubleSide,
  });
  const darkUmberVec = deepContrast ? 'vec3(0.165, 0.102, 0.068)' : 'vec3(0.225, 0.145, 0.095)';
  const softRimVec = deepContrast ? 'vec3(0.355, 0.240, 0.155)' : 'vec3(0.405, 0.285, 0.190)';
  const saddleStrength = deepContrast ? '0.92' : '0.86';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 restPos;\nvarying vec3 catsharkRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncatsharkRest = restPos;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 catsharkRest;')
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float s = catsharkRest.z + 0.5;
        // Organic cloudy wobble so saddles feel soft and natural, not ruler-straight stripes.
        float wave = 0.011 * sin(catsharkRest.y * 62.0 + s * 22.0) + 0.007 * cos(abs(catsharkRest.x) * 58.0 - s * 17.0);
        float sw = s + wave;

        // 8 dark-brown cloudy saddle bands along back, dorsals, and caudal fin.
        float bands = 0.0;
        bands = max(bands, 1.0 - smoothstep(0.020, 0.032, abs(sw - 0.125)));
        bands = max(bands, 1.0 - smoothstep(0.024, 0.038, abs(sw - 0.245)));
        bands = max(bands, 1.0 - smoothstep(0.024, 0.038, abs(sw - 0.375)));
        bands = max(bands, 1.0 - smoothstep(0.026, 0.040, abs(sw - 0.525)));
        bands = max(bands, 1.0 - smoothstep(0.018, 0.030, abs(sw - 0.625)));
        bands = max(bands, 1.0 - smoothstep(0.020, 0.034, abs(sw - 0.710)));
        bands = max(bands, 1.0 - smoothstep(0.024, 0.038, abs(sw - 0.835)));
        bands = max(bands, 1.0 - smoothstep(0.018, 0.032, abs(sw - 0.948)));

        // Keep belly pale and unmarked; on the slender caudal tail, let bands wrap further down.
        float bellyLine = mix(-0.020, -0.056, smoothstep(0.70, 0.82, s));
        float upperMask = smoothstep(bellyLine, bellyLine + 0.038, catsharkRest.y);
        // Clean, bold cloudy-edged dark-brown saddles matching the simple color planes of the other fish.
        float saddle = bands * upperMask;
        vec3 darkUmber = ${darkUmberVec};
        vec3 softRim = ${softRimVec};
        diffuseColor.rgb = mix(diffuseColor.rgb, softRim, smoothstep(0.06, 0.44, saddle) * 0.48);
        diffuseColor.rgb = mix(diffuseColor.rgb, darkUmber, smoothstep(0.30, 0.86, saddle) * ${saddleStrength});
        `,
      );
  };
  mat.customProgramCacheKey = () => (deepContrast ? 'catshark-body-deep-v1' : 'catshark-body-v1');
  return mat;
}

export function createCatshark({ length = 1.75, deepContrast = false } = {}) {
  if (!Number.isFinite(length) || length <= 0) {
    throw new RangeError('length must be positive and finite');
  }
  const root = new T.Group();
  root.name = 'Catshark';
  const model = new T.Group();
  model.scale.setScalar(length);
  model.rotation.y = Math.PI; // Nose faces +Z in root space.
  root.add(model);

  const detailMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.78,
    emissive: new T.Color(deepContrast ? '#16130e' : '#000000'),
    side: T.DoubleSide,
  });
  const finMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: deepContrast ? 0.72 : 0.82,
    emissive: new T.Color(deepContrast ? '#1a1510' : '#000000'),
    side: T.DoubleSide,
  });
  const bodyMaterial = makeBodyMaterial(deepContrast);

  const meshes = [];
  function addMesh(name, g, mat) {
    const item = new T.Mesh(g, mat);
    item.name = name;
    item.frustumCulled = false;
    meshes.push(item);
    model.add(item);
    return item;
  }

  const body = addMesh('body', makeBody(deepContrast), bodyMaterial);
  const eyes = addMesh('eyes', makeEyesAndDetails(), detailMaterial);
  const pectorals = addMesh('pectorals', makePectorals(), finMaterial);
  const pelvics = addMesh('pelvics', makePelvics(), finMaterial);
  const dorsalsAnal = addMesh('dorsals-anal', makeDorsalsAndAnal(), bodyMaterial);
  const caudal = addMesh('caudal', makeCaudal(), bodyMaterial);

  const restArrays = new Map(meshes.map((m) => [m, m.geometry.attributes.position.array.slice()]));
  const bodyRest = restArrays.get(body);
  let minBellyNorm = Infinity;
  for (let i = 1; i < bodyRest.length; i += 3) {
    if (bodyRest[i] < minBellyNorm) minBellyNorm = bodyRest[i];
  }
  const bellyY = minBellyNorm * length;
  const pecMeta = pectorals.geometry.userData.finMeta;
  const triangles = meshes.reduce((sum, { geometry: g }) => sum + g.index.count / 3, 0);

  let time = NaN;
  let turn = 0;
  let disposed = false;

  function deformPectorals(t, trn) {
    const g = pectorals.geometry;
    const p = g.attributes.position;
    const rest = restArrays.get(pectorals);
    const omega = TAU / CYCLE;
    for (let i = 0; i < p.count; i++) {
      const x0 = rest[i * 3];
      const y0 = rest[i * 3 + 1];
      const z0 = rest[i * 3 + 2];
      const side = pecMeta[i * 3];
      const span = pecMeta[i * 3 + 1];
      const rootZ = pecMeta[i * 3 + 2];
      // Anchor smoothly to the spine at the fin root, plus subtle gentle feathering at tips.
      const { x: cx, slope } = spineSample(rootZ, t, trn);
      const angle = Math.atan(slope);
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const dz = z0 - rootZ;
      const flutter = Math.sin(omega * t - span * 1.15 + side * 0.35) * 0.0085 * span * span;
      const bank = trn * side * 0.012 * span;
      const x = cx + x0 * ca + dz * sa;
      const y = y0 + flutter + bank;
      const z = rootZ - x0 * sa + dz * ca;
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }

  function applyPose(t, trn) {
    deformBySpine(body.geometry, restArrays.get(body), t, trn);
    deformBySpine(eyes.geometry, restArrays.get(eyes), t, trn);
    deformPectorals(t, trn);
    deformBySpine(pelvics.geometry, restArrays.get(pelvics), t, trn);
    deformBySpine(dorsalsAnal.geometry, restArrays.get(dorsalsAnal), t, trn);
    deformBySpine(caudal.geometry, restArrays.get(caudal), t, trn);
  }

  function setTime(t, nextTurn = turn) {
    if (disposed) return;
    if (!Number.isFinite(t)) throw new RangeError('time must be finite');
    if (!Number.isFinite(nextTurn)) throw new RangeError('turn must be finite');
    const clampedTurn = T.MathUtils.clamp(nextTurn, -1, 1);
    if (time === t && turn === clampedTurn) return;
    time = t;
    turn = clampedTurn;
    applyPose(time, turn);
  }

  function setTurn(value) {
    if (disposed) return;
    if (!Number.isFinite(value)) throw new RangeError('turn must be finite');
    const next = T.MathUtils.clamp(value, -1, 1);
    if (turn === next && Number.isFinite(time)) return;
    turn = next;
    applyPose(Number.isFinite(time) ? time : 0, turn);
  }

  function update(dt, nextTurn = turn) {
    if (disposed) return;
    if (!Number.isFinite(dt)) throw new RangeError('dt must be finite');
    setTime(time + dt, nextTurn);
  }

  root.userData = {
    update,
    setTime,
    setTurn,
    bellyY,
    cycleDuration: CYCLE,
    inspect: () => ({
      length,
      time,
      turn,
      bellyY,
      cycleDuration: CYCLE,
      disposed,
      triangles: disposed ? 0 : triangles,
      calls: disposed ? 0 : meshes.length,
      gillSlitsPerSide: disposed ? 0 : eyes.geometry.userData.gillSlitsPerSide,
      fins: disposed
        ? null
        : {
            pectoralCount: 2,
            pelvicCount: 2,
            dorsalCount: 2,
            analCount: 1,
            caudalCount: 1,
            origins: { ...FIN_ORIGINS },
          },
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      for (const item of meshes) item.geometry.dispose();
      detailMaterial.dispose();
      finMaterial.dispose();
      bodyMaterial.dispose();
      meshes.length = 0;
      restArrays.clear();
      model.clear();
      root.clear();
    },
  };

  setTime(0);
  return root;
}
