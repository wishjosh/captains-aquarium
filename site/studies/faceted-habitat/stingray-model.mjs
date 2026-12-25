
import * as T from './runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1';
import { seaEyeGeometry, seaEyeMaterial } from './sea-eye.mjs?v=kid45';

const CYCLE = 1.5;
const LENGTH = 1 / 1.11;
const NOSE = LENGTH / 2;
const TAIL = LENGTH * 1.52;
const FLOOR = -0.047;
const EDGE = -0.041;

// Distance behind the nose (fraction of disc length), half-width (fraction of span).
const ROWS = [
  [0, 0], [.025, .062], [.065, .137], [.12, .224], [.18, .322], [.24, .411],
  [.30, .473], [.36, .495], [.40, .50], [.45, .495], [.51, .472], [.57, .427],
  [.64, .389], [.71, .328], [.78, .260], [.84, .200], [.90, .156], [.95, .103],
  [.98, .034], [1, 0],
];
const AXIS = [-1, -.92, -.79, -.62, -.44, -.28, -.14, 0, .14, .28, .44, .62, .79, .92, 1];
const mix = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;

function halfSpan(u) {
  for (let i = 1; i < ROWS.length; i++) {
    const [b, span] = ROWS[i];
    const [a, prior] = ROWS[i - 1];
    if (u <= b) return mix(prior, span, (u - a) / (b - a));
  }
  return 0;
}

function makeBuilder() {
  const xyz = [], colors = [], indices = [];
  return {
    xyz, indices,
    point(x, y, z, color) {
      const i = xyz.length / 3;
      xyz.push(x, y, z);
      colors.push(color.r, color.g, color.b);
      return i;
    },
    face(a, b, c) {
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    },
    geometry() {
      const geometry = new T.BufferGeometry();
      geometry.setIndex(indices);
      geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      return geometry;
    },
  };
}

function makeDisc() {
  const b = makeBuilder();
  const top = [], bottom = [];
  const ochre = new T.Color('#d3b459');
  const back = new T.Color('#716254');
  const belly = new T.Color('#e5d7b9');
  for (const [u, span] of ROWS) {
    const upper = [], lower = [];
    for (const a of AXIS) {
      // The small pelvic lobes share the rear rows and the same watertight rim.
      const lobe = smooth(u, .77, .90) * (1 - smooth(u, .90, 1)) * Math.sin(Math.PI * Math.abs(a) * .7);
      const z = NOSE - (u + .044 * lobe) * LENGTH;
      const x = span * a;
      const ridge = Math.pow(Math.max(0, 1 - Math.abs(a)), 1.90);
      const dome = smooth(u, 0, .20) * (1 - smooth(u, .52, 1));
      const outer = smooth(Math.abs(a), .73, 1);
      const edge = Math.max(outer * .9, 1 - smooth(u, 0, .065), smooth(u, .96, 1));
      const hue = back.clone().lerp(ochre, Math.max(edge, lobe * .59));
      hue.multiplyScalar(1 + .05 * Math.sin(22 * u + 3 * Math.abs(a)));
      const light = belly.clone().lerp(ochre, edge);
      const cap = EDGE + dome * (.028 * (1 - Math.abs(a)) + .108 * ridge);
      const keel = EDGE + (FLOOR + .0022 - EDGE) * dome * (1 - Math.abs(a));
      if (span === 0 && upper.length) {
        upper.push(upper[0]);
        lower.push(lower[0]);
      } else {
        const id = b.point(x, cap, z, hue);
        upper.push(id);
        lower.push(cap === keel ? id : b.point(x, keel, z, light));
      }
    }
    top.push(upper);
    bottom.push(lower);
  }
  for (let i = 1; i < ROWS.length; i++) {
    for (let j = 1; j < AXIS.length; j++) {
      const [a, c] = [top[i - 1][j - 1], top[i][j]];
      b.face(a, top[i - 1][j], c);
      b.face(a, c, top[i][j - 1]);
      const [d, f] = [bottom[i - 1][j - 1], bottom[i][j]];
      b.face(d, f, bottom[i - 1][j]);
      b.face(d, bottom[i][j - 1], f);
    }
  }

  // Markings and eye bases sit on the actual triangles, including their planar facets.
  function surface(x, z, dorsal) {
    const u = (NOSE - z) / LENGTH;
    const row = ROWS.findIndex(([v]) => v >= u);
    const grid = dorsal ? top : bottom;
    const cut = (u - ROWS[row - 1][0]) / (ROWS[row][0] - ROWS[row - 1][0]);
    for (let j = 1; j < AXIS.length; j++) {
      const a = grid[row - 1][j - 1] * 3;
      const d = grid[row - 1][j] * 3;
      const c = grid[row][j] * 3;
      const f = grid[row][j - 1] * 3;
      const left = mix(b.xyz[a], b.xyz[f], cut);
      const right = mix(b.xyz[d], b.xyz[c], cut);
      if (x < left || x > right) continue;
      const seam = mix(b.xyz[a], b.xyz[c], cut);
      const y = mix(b.xyz[a + 1], b.xyz[c + 1], cut);
      if (x <= seam && seam > left) {
        return mix(mix(b.xyz[a + 1], b.xyz[f + 1], cut), y, (x - left) / (seam - left));
      }
      return right > seam ? mix(y, mix(b.xyz[d + 1], b.xyz[c + 1], cut), (x - seam) / (right - seam)) : y;
    }
    throw new RangeError('Point is outside the disc');
  }

  const geometry = b.geometry();
  geometry.userData = { top, bottom, rim: top.map(row => [row[0], row.at(-1)]) };
  return { geometry, surface };
}

// Turn a small ellipsoid around its vertical axis to face the front and outside.
function ellipsoid(b, center, axis, radii, colorAt, rings = 5, sides = 10, cap = Math.PI) {
  const front = new T.Vector3(...axis).normalize();
  const right = new T.Vector3(0, 1, 0).cross(front).normalize();
  const up = front.clone().cross(right);
  const rows = [];
  for (let i = 0; i <= rings; i++) {
    const ang = cap * i / rings;
    const row = [];
    for (let j = 0; j < sides; j++) {
      const lon = j * 2 * Math.PI / sides;
      const p = new T.Vector3(...center).addScaledVector(front, Math.cos(ang) * radii[2])
        .addScaledVector(right, Math.cos(lon) * Math.sin(ang) * radii[0])
        .addScaledVector(up, Math.sin(lon) * Math.sin(ang) * radii[1]);
      row.push(b.point(...p.toArray(), colorAt(i, j)));
    }
    rows.push(row);
  }
  for (let i = 1; i <= rings; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      if (i > 1) b.face(rows[i - 1][j], rows[i][j], rows[i - 1][k]);
      if (i < rings || cap < Math.PI) b.face(rows[i - 1][k], rows[i][j], rows[i][k]);
    }
  }
}

function makeDetails(surface) {
  const b = makeBuilder();
  const socket = new T.Color('#77685b');
  const ink = new T.Color('#232024');
  const fold = new T.Color('#9c8351');
  const slit = new T.Color('#796653');
  const bump = new T.Color('#8c7963');
  const eyes = [];
  function mark(points, w, dorsal, color) {
    let prior;
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      const a = points[Math.max(i - 1, 0)], c = points[Math.min(i + 1, points.length - 1)];
      const dx = c[0] - a[0], dz = c[1] - a[1];
      const r = w * (i === 0 || i === points.length - 1 ? .28 : 1) / Math.hypot(dx, dz);
      const row = [-1, 1].map(side => {
        const xx = x + side * dz * r, zz = z - side * dx * r;
        return b.point(xx, surface(xx, zz, dorsal) + (dorsal ? .002 : -.002), zz, color);
      });
      if (prior) {
        const [a, d] = prior, [c, f] = row;
        if (dorsal) {
          b.face(a, c, d);
          b.face(d, c, f);
        } else {
          b.face(a, d, c);
          b.face(d, f, c);
        }
      }
      prior = row;
    }
  }

  for (const side of [-1, 1]) {
    const x = side * .100, z = NOSE - .25 * LENGTH;
    const y = surface(x, z, true);
    // A low mound lifts each eye clear of the flat disc; the eye itself is the breams' (sea-eye.mjs).
    // The mound shares the eye's axis and stays under its rim, so the rim rings the whole white.
    const at = [x + side * .004, y + .030, z + .004], out = [side * .72, .58, .38];
    ellipsoid(b, at.map((n, i) => n - out[i] * .0386), out, [.049, .060, .030], () => socket, 4);
    eyes.push({ at, out, radius: [.040, .050, .038], rim: '#77685b', rimSink: .7 });
    const sx = x + side * .011, sz = z - .081;
    ellipsoid(b, [sx, surface(sx, sz, true), sz], [side * .12, .91, .38], [.032, .024, .013], (i) => (
      i < 2 ? ink : fold
    ), 4, 8);
    for (let i = 0; i < 5; i++) {
      const gx = side * (.111 - .006 * i);
      const gz = NOSE - .36 * LENGTH - i * .039;
      const span = .036 - i * .0026;
      mark([[gx - span, gz + .004], [gx, gz - .003], [gx + span, gz + .006]], .0041, false, slit);
    }
  }
  const mz = NOSE - .26 * LENGTH;
  mark([[-.066, mz + .014], [-.033, mz + .003], [0, mz], [.033, mz + .003], [.066, mz + .014]],
    .0058, false, ink);

  for (let i = 0; i < 4; i++) {
    const z = NOSE - (.50 + i * .087) * LENGTH;
    ellipsoid(b, [0, surface(0, z, true) - .001, z], [0, .96, -.28], [.011, .016, .008],
      () => bump, 3, 5);
  }
  const geometry = b.geometry();
  geometry.userData.eyes = eyes;
  return geometry;
}

function makePelvics() {
  const b = makeBuilder();
  const outline = [[.018, .87], [.087, .82], [.167, .86], [.197, .916], [.192, .98],
    [.152, 1.049], [.101, 1.061], [.062, 1.039], [.02, 1.014]];
  for (const side of [-1, 1]) {
    const top = b.point(side * .086, -.002, NOSE - .951 * LENGTH, new T.Color('#80704c'));
    const bottom = b.point(side * .086, -.038, NOSE - .951 * LENGTH, new T.Color('#d7b775'));
    const edge = outline.map(([x, u]) => b.point(side * x * .86, -.027, NOSE - u * LENGTH, new T.Color('#bb9a48')));
    for (let j = 0; j < edge.length; j++) {
      const a = edge[j], d = edge[(j + 1) % edge.length];
      if (side === 1) {
        b.face(top, a, d);
        b.face(bottom, d, a);
      } else {
        b.face(top, d, a);
        b.face(bottom, a, d);
      }
    }
  }
  return b.geometry();
}

function makeTail() {
  const b = makeBuilder();
  const segments = 24, sides = 8;
  const rootZ = -NOSE + .047;
  const spineAt = .23;
  const ochre = new T.Color('#b49461');
  const brown = new T.Color('#a08768');
  const rows = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const r = .035 * Math.pow(1 - u, 5) + .0066 * (1 - .63 * u);
    const row = [];
    for (let j = 0; j < sides; j++) {
      const theta = j * 2 * Math.PI / sides;
      const color = ochre.clone().lerp(brown, smooth(u, 0, .48));
      color.multiplyScalar(.89 + .11 * Math.sin(theta));
      row.push(b.point(r * Math.cos(theta), -.010 + r * Math.sin(theta) * .78, rootZ - u * TAIL, color));
    }
    rows.push(row);
  }
  for (let i = 1; i <= segments; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      b.face(rows[i - 1][j], rows[i][j], rows[i - 1][k]);
      b.face(rows[i - 1][k], rows[i][j], rows[i][k]);
    }
  }
  const end = rows.at(-1);
  for (let j = 1; j < sides - 1; j++) b.face(end[0], end[j + 1], end[j]);
  const z = rootZ - spineAt * TAIL;
  const tip = b.point(0, .021, z - .066, brown);
  const a = b.point(-.009, .001, z, brown);
  const c = b.point(.009, .001, z, brown);
  const d = b.point(0, .016, z - .013, ochre);
  b.face(a, c, d);
  b.face(a, d, tip);
  b.face(c, tip, d);
  b.face(a, tip, c);
  return b.geometry();
}

export function createStingray({ width = 1.4 } = {}) {
  if (!Number.isFinite(width) || width <= 0) throw new RangeError('width must be positive and finite');
  const root = new T.Group();
  root.name = 'stingray';
  const pose = new T.Group();
  // Keep placement and heading available to the caller.
  pose.scale.setScalar(width);
  root.add(pose);

  const material = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .87 });
  // The eyes sit on top of the disc, so the pupils look up enough to show from above.
  const eyeMaterial = seaEyeMaterial(T, { gaze: [.8, 1.5, 1.2] });
  const { geometry, surface } = makeDisc(), details = makeDetails(surface);
  const pieces = [
    ['disc', geometry], ['tail-and-spine', makeTail()],
    ['markings', details], ['eyes', seaEyeGeometry(T, details.userData.eyes), eyeMaterial],
  ].map(([name, geo, own = material]) => {
    const mesh = new T.Mesh(geo, own);
    mesh.name = name;
    mesh.frustumCulled = false;
    pose.add(mesh);
    const position = geo.getAttribute('position');
    const rest = position.array.slice();
    geo.setAttribute('restPos', new T.BufferAttribute(rest, 3));
    const weights = new Float32Array(position.count);
    const along = new Float32Array(position.count);
    for (let i = 0; i < position.count; i++) {
      const u = (NOSE - rest[3 * i + 2]) / LENGTH;
      along[i] = name === 'tail-and-spine' ? clamp((u - (1 - .047 / LENGTH)) * LENGTH / TAIL, 0, 1) : u;
      const span = halfSpan(clamp(u, 0, 1));
      weights[i] = span ? Math.pow(clamp(Math.abs(rest[3 * i]) / span, 0, 1), 2.12)
        * smooth(span, .04, .25) : 0;
    }
    return { geo, position, rest, weights, along, tail: name === 'tail-and-spine' };
  });
  const triangles = pieces.reduce((n, { geo }) => n + geo.index.count / 3, 0);

  let time = 0, lift = 0, turn = 0, tuck = 0, translate = true, disposed = false;
  const tailRoot = -NOSE + .047;
  function applyPose() {
    const phase = 2 * Math.PI * ((time % CYCLE) / CYCLE);
    const swim = smooth(lift, .12, 1);
    const push = smooth(lift, 0, .38) * (1 - smooth(lift, .38, .88));
    pose.position.y = width * (.002 * (1 + Math.sin(phase)) + (translate ? .58 * smooth(lift, .08, 1) : 0));
    pose.rotation.z = -turn * .145 * smooth(lift, .15, .85);

    for (const { position, rest, weights, along, tail } of pieces) {
      for (let i = 0; i < position.count; i++) {
        const j = i * 3;
        const u = along[i];
        let x = rest[j], y = rest[j + 1], z = rest[j + 2];
        if (tail) {
          const curve = 5.86 * tuck;
          if (curve > 0.0001) {
            const angle = (tailRoot - z) / TAIL * curve;
            const radius = TAIL / curve;
            z = tailRoot - radius * Math.sin(angle) + x * Math.sin(angle);
            x = radius * (1 - Math.cos(angle)) + x * Math.cos(angle);
          }
          x += (1 - tuck) * u * u * (.105 + .115 * swim * Math.sin(phase - 2.7 * u) - .29 * turn * swim);
          y += u * (.009 + .034 * swim * Math.sin(phase - 2.6 * u)) - tuck * .05 * Math.sin(u * Math.PI * 2);
        } else {
          // Constant phase travels from snout to rear while the center barely moves.
          y += weights[i] * (.081 * push + .096 * swim * Math.sin(phase - 8.2 * u + .12 * Math.sign(x)));
        }
        position.setXYZ(i, x, y, z);
      }
      position.needsUpdate = true;
    }
  }

  function finite(value) {
    if (!Number.isFinite(value)) throw new RangeError('pose value must be finite');
    return value;
  }

  root.userData = {
    cycleDuration: CYCLE,
    bellyY: FLOOR * width,
    update(dt) {
      if (disposed) return;
      time += finite(dt);
      applyPose();
    },
    setTime(value) {
      if (disposed) return;
      time = finite(value);
      applyPose();
    },
    setTurn(value) {
      if (disposed) return;
      const next = clamp(finite(value), -1, 1);
      if (turn === next) return;
      turn = next;
      applyPose();
    },
    setLift(value) {
      if (disposed) return;
      const next = clamp(finite(value), 0, 1);
      if (lift === next) return;
      lift = next;
      applyPose();
    },
    setTuck(value) {
      if (disposed) return;
      tuck = clamp(finite(value), 0, 1);
      applyPose();
    },
    setPose(seconds, raised, steering = 0, curled = 0, rise = false) {
      if (disposed) return;
      time = finite(seconds);
      lift = clamp(finite(raised), 0, 1);
      turn = clamp(finite(steering), -1, 1);
      tuck = clamp(finite(curled), 0, 1);
      translate = rise;
      applyPose();
    },
    inspect: () => ({
      width, discLength: width * LENGTH, bellyY: width * FLOOR, time, lift, turn, tuck, translate, disposed,
      cycleDuration: CYCLE,
      triangles: disposed ? 0 : triangles,
      calls: pieces.length,
      eyes: disposed ? 0 : 2,
      spiracles: disposed ? 0 : 2,
      gillSlitsPerSide: disposed ? 0 : 5,
      fins: disposed ? null : { pectoralCount: 2, pelvicCount: 2, dorsalCount: 0, analCount: 0, caudalCount: 0 },
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      for (const { geo } of pieces) geo.dispose();
      material.dispose();
      eyeMaterial.dispose();
      pose.clear();
      root.clear();
      pieces.length = 0;
    },
  };
  for (const { geo, position } of pieces) {
    // Flat shading uses face derivatives. A position-sized attribute satisfies the shader interface.
    geo.computeVertexNormals();
    position.needsUpdate = true;
  }
  applyPose();
  return root;
}

