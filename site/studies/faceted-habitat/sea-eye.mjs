// The one eye every sea creature shares, taken from the breams (Quaternius RedSnapper as shaded in
// snapper-appearance.mjs): a smooth white ball that bulges from the head, a round near-black pupil,
// one small glint and a low rim around it. The body stays faceted; the eye does not.
//
// The ball is smooth-shaded, and the pupil and the glint are drawn by the shader from each point's
// direction on the ball, so their edges stay round at any enlargement. Pass the caller's own three.js
// as `T`. Positions are plain vertices in the caller's space, so a model that bends its vertices can
// bend these too and then call computeVertexNormals().

// Numbers read off the breams' eye: their shader, and the ball of the RedSnapper model it paints.
// Directions are [ahead, up, out to the eye's side] of the creature.
export const SEA_EYE = {
  white: [.80, .815, .80], pupil: [.006, .009, .008], glint: .98,
  gaze: [1, .10, 1.4],       // the pupil looks a little ahead of straight out
  pupilAngle: .94,           // half-angle of the pupil, radians
  glintOffset: [.10, .28],   // ahead and up from the gaze
  glintAngle: [.105, .080],  // outer and inner edge of the glint, radians
  // The breams measure those angles from the middle of the ball's bounding box, not of the ball.
  // Offset and stretch of that box in ball radii, so that the pupil lands where theirs does.
  boxOffset: [.104, .042, .183], boxStretch: [1.109, 1.046, 1.238],
  roughness: .28,
  shape: [1, 1.31, .76],     // the breams' ball: as long as 1, taller, flatter
  cap: 2.2,                  // how far the ball runs back from its tip, radians
  rim: 1.25,                 // rim width over the white's
};

const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// `eyes`: one entry an eye.
//   at      centre of the ball
//   out     the way the eye bulges, away from the head
//   front   the way the creature swims (default +Z), and `up` (default +Y)
//   radius  of the white: a number, or [along the body, up, out]; the breams' is 1.3 times taller than long
//   cap     how far the ball runs back from its tip, radians (default 2.2, as much as the breams show)
//   rim     colour of the rim, or null for none; `rimWidth` over the white's (default 1.25),
//           `rimSink` how far behind the centre its outer edge sits, in radii (default .55)
// The white shows whole and round only where the head stays behind the rim's lip, a little in front
// of the centre. So `out` should stand square on the head there, with `at` on its surface or just outside.
// `segments` around and `rings` from tip to base set the outline. The default, 20 x 5, makes 240
// triangles an eye with its rim, as many as the breams' eye; 16 x 3 does for the many small fish of
// a shoal. `rimSteps` 2 rounds the rim's shoulder.
export function seaEyeGeometry(T, eyes, { segments = 20, rings = 5, rimSteps = 1 } = {}) {
  const position = [], normal = [], part = [], color = [], index = [], ranges = [];
  for (const eye of eyes) {
    const z = unit(eye.out), ahead = unit(eye.front ?? [0, 0, 1]), along = dot(ahead, z);
    let x = unit(ahead.map((n, i) => n - along * z[i]));
    let y = cross(z, x);
    const mirrored = dot(y, eye.up ?? [0, 1, 0]) < 0;
    if (mirrored) y = y.map(n => -n);
    // The pupil is painted in the creature's own directions, as on the breams: ahead, up and out to
    // this eye's side. An eye that bulges forward or upward still looks the same way as its neighbours.
    const lift = dot(eye.up ?? [0, 1, 0], ahead), above = unit((eye.up ?? [0, 1, 0]).map((n, i) => n - lift * ahead[i]));
    let aside = cross(ahead, above);
    if (dot(aside, z) < 0) aside = aside.map(n => -n);
    const seen = (ex, ey, ez) => { const d = [0, 1, 2].map(i => x[i] * ex + y[i] * ey + z[i] * ez); return [dot(d, ahead), dot(d, above), dot(d, aside)]; };
    const radii = Array.isArray(eye.radius) ? eye.radius : [eye.radius, eye.radius, eye.radius];
    const rim = eye.rim == null ? null : new T.Color(eye.rim).toArray();
    const place = (ex, ey, ez) => eye.at.map((c, i) => c + x[i] * ex + y[i] * ey + z[i] * ez);
    const turn = (ex, ey, ez) => unit([0, 1, 2].map(i => x[i] * ex + y[i] * ey + z[i] * ez));
    const first = position.length / 3;
    const add = (p, n, direction, rimPart) => {
      position.push(...p); normal.push(...n); part.push(...direction, rimPart ? 1 : 0);
      color.push(...(rimPart ? rim : [1, 1, 1]));
    };
    const quad = (a, b, c, d) => mirrored ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d);
    // The ball: a tip, then rings down to the cap.
    // With a rim, the ball ends inside it: nothing white shows from behind.
    const sink = eye.rimSink ?? .55, cap = Math.min(eye.cap ?? SEA_EYE.cap, rim ? Math.acos(.08 - sink) : Math.PI);
    add(place(0, 0, radii[2]), z, seen(0, 0, 1), false);
    for (let i = 1; i <= rings; i++) {
      const a = cap * i / rings, s = Math.sin(a), c = Math.cos(a);
      for (let j = 0; j < segments; j++) {
        const l = j * 2 * Math.PI / segments, d = [s * Math.cos(l), s * Math.sin(l), c];
        add(place(d[0] * radii[0], d[1] * radii[1], d[2] * radii[2]),
          turn(d[0] / radii[0], d[1] / radii[1], d[2] / radii[2]), seen(...d), false);
      }
    }
    for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments;
      if (mirrored) index.push(first, first + 1 + k, first + 1 + j); else index.push(first, first + 1 + j, first + 1 + k);
      for (let i = 1; i < rings; i++) {
        const near = first + 1 + (i - 1) * segments, far = near + segments;
        quad(near + j, far + j, far + k, near + k);
      }
    }
    ranges.push([first, position.length / 3]);
    if (!rim) continue;
    // The rim: a low ring that hugs the ball, from a lip in front of the centre out to the head.
    const wide = eye.rimWidth ?? SEA_EYE.rim, start = position.length / 3;
    const bands = rimSteps > 1 ? [[.99, .14, .5], [(1 + wide) / 2 + .02, .03, .8], [wide, -sink, .3]] : [[.99, .14, .5], [wide, -sink, .5]];
    for (const [w, h, lean] of bands) for (let j = 0; j < segments; j++) {
      const l = j * 2 * Math.PI / segments, cl = Math.cos(l), sl = Math.sin(l);
      add(place(cl * radii[0] * w, sl * radii[1] * w, h * radii[2]), turn(cl * (1 - lean), sl * (1 - lean), lean), seen(cl, sl, 0), true);
    }
    for (let i = 0; i < bands.length - 1; i++) for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments, near = start + i * segments, far = near + segments;
      quad(near + j, far + j, far + k, near + k);
    }
    // Behind the rim the eye closes to a point inside the head, so that an eye on a head that curves
    // away from it stands on a short stalk of the rim's colour and is never seen hollow.
    const back = position.length / 3, last = start + (bands.length - 1) * segments;
    add(place(0, 0, -(sink + 1.1) * radii[2]), turn(0, 0, -1), seen(0, 0, -1), true);
    for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments;
      if (mirrored) index.push(last + j, last + k, back); else index.push(last + j, back, last + k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  g.setAttribute("seaEye", new T.Float32BufferAttribute(part, 4));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  g.userData.eyeRanges = ranges; // the vertices of each ball, rim left out
  return g;
}

// `gaze` is [forward, up, out]; `pupilAngle` the pupil's half-angle on the ball. Leave both alone
// unless an eye sits so that the pupil would hide from the game's camera.
// The rim takes the vertex colour, times the instance colour where the eyes are instanced.
export function seaEyeMaterial(T, { gaze = SEA_EYE.gaze, pupilAngle = SEA_EYE.pupilAngle } = {}) {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: SEA_EYE.roughness, metalness: 0, vertexColors: true });
  m.name = "Sea eye";
  const look = unit(gaze), spot = unit([look[0] + SEA_EYE.glintOffset[0], look[1] + SEA_EYE.glintOffset[1], look[2]]);
  const vec = v => `vec3(${v.map(n => n.toFixed(5)).join(",")})`;
  m.customProgramCacheKey = () => "sea-eye-2|" + vec(look) + pupilAngle;
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 seaEye;varying vec4 vSeaEye;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeaEye=seaEye;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vSeaEye;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 seaDir=normalize((normalize(vSeaEye.xyz)-${vec(SEA_EYE.boxOffset)})*${vec(SEA_EYE.boxStretch)});
        float seaRim=step(.5,vSeaEye.w);
        float seaLook=dot(seaDir,${vec(look)}),seaEdge=max(fwidth(seaLook),.004);
        float seaPupil=smoothstep(${Math.cos(pupilAngle).toFixed(5)}-seaEdge,${Math.cos(pupilAngle).toFixed(5)}+seaEdge,seaLook);
        float seaSpot=dot(seaDir,${vec(spot)});
        float seaGlint=smoothstep(${Math.cos(SEA_EYE.glintAngle[0]).toFixed(5)},${Math.cos(SEA_EYE.glintAngle[1]).toFixed(5)},seaSpot)*seaPupil;
        vec3 seaBall=mix(${vec(SEA_EYE.white)},${vec(SEA_EYE.pupil)},seaPupil);
        seaBall=mix(seaBall,vec3(${SEA_EYE.glint}),seaGlint);
        diffuseColor.rgb=mix(seaBall,diffuseColor.rgb,seaRim);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,step(.5,vSeaEye.w));");
  };
  return m;
}

// Both in one mesh, named so that checks can find the eyes.
export function seaEyes(T, eyes, options = {}) {
  const mesh = new T.Mesh(seaEyeGeometry(T, eyes, options), seaEyeMaterial(T, options));
  mesh.name = "sea-eyes";
  return mesh;
}
