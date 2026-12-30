// The two silver fishes of the dusk. The hatchetfish has a row of blue lamps along its keel; the lanternfishes carry small ones here and there.
import { T, animal, along, clamp, eyeInk, facing, flock, glslRaw, shape } from "./mariana-life2-skin.mjs?v=kid63";
import { paint } from "./palette.mjs?v=kid63";

const { PI, sin, cos, min } = Math;
const inks = look => Object.fromEntries(Object.entries(look).map(([k, v]) => [k, glslRaw(v)]));
// A flat fish from a table [how far along, up, down, to the side]: the body, then fins as fans of [x, y] rims round a foot.
function fish({ body, rows, sides, middle = 0, eye, fins }) {
  const g = shape();
  const rings = rows.map(s => Array.from({ length: sides }, (_, i) => {
    const a = i / sides * 2 * PI, y = cos(a), z = sin(a);
    return g.put([.5 - s, middle + y * along(body, s, y > 0 ? 1 : 2), z * along(body, s, 3)], [0, s, y, z]);
  }));
  g.net(rings, { round: true });
  g.cap(rings[0], [.505, middle, 0], [0, 0, 0, 0]);
  g.cap(rings.at(-1), [.5 - rows.at(-1) - .005, middle, 0], [0, 1, 0, 0]);
  for (const side of [-1, 1]) g.eye([eye[0], eye[1], side * eye[2]], eye[3], 3, eye[4]);
  for (const { foot, rim, z = 0, spread = 0 } of fins) for (const side of z ? [-1, 1] : [1]) {
    const line = rim.map(([x, y], i) => { const k = i / (rim.length - 1), f = [foot[0][0] + (foot[1][0] - foot[0][0]) * k, foot[0][1] + (foot[1][1] - foot[0][1]) * k]; return [g.put([...f, side * z], [1, 0, k, side]), g.put([x, y, side * (z + spread)], [1, 1, k, side])]; });
    g.net(line, { fine: true });
  }
  return g.done();
}
const bend = `
  uniform float swim; uniform vec3 gaze;
  vec3 beat(vec3 p, float t) { float s = clamp(.5 - p.x, 0., 1.2), grow = s * s; p.z += (.008 + .10 * grow) * sin(s * 5.6 - t); return p; }`;

// ---- The hatchetfish ----
const HATCHET = 1.7;
const axe = [[0, .060, .050, .022], [.05, .125, .120, .058], [.12, .165, .225, .080], [.22, .185, .305, .086], [.34, .180, .335, .076], [.45, .160, .315, .058], [.55, .130, .235, .043], [.63, .100, .130, .032], [.73, .074, .070, .022], [.84, .055, .048, .013], [.92, .052, .044, .008]];
// The lamps stand along the keel, then on the narrow part before the tail.
const keel = [...Array.from({ length: 10 }, (_, i) => .13 + .046 * i).map(s => [s, .86]), ...[.665, .72, .775].map(s => [s, .72])];
const lampAt = ([s, k]) => [.5 - s, .06 - along(axe, s, 2) * k, 0];
const hatchetShape = () => fish({
  body: axe, rows: axe.map(r => r[0]), sides: 12, middle: .06, eye: [.5 - .135, .135, .048, .078, [20, 14]],
  fins: [
    { foot: [[-.415, .108], [-.415, .020]], rim: [[-.60, .215], [-.605, .155], [-.545, .064], [-.605, -.030], [-.60, -.092]] },
    { foot: [[.10, .225], [-.10, .185]], rim: [[.070, .330], [.000, .325], [-.075, .285], [-.150, .225]] },
    { foot: [[.27, -.02], [.24, -.08]], rim: [[.10, .015], [.075, -.045], [.095, -.105], [.150, -.140]], z: .080, spread: .085 },
    { foot: [[-.12, -.105], [-.33, .005]], rim: [[-.165, -.200], [-.245, -.150], [-.330, -.085], [-.385, -.030]] },
  ],
});
const h = inks(paint.mariana.hatchet);
const organs = keel.map(a => { const [x, y] = lampAt(a); return `lamp_ = max(lamp_, 1. - smoothstep(.75, 1.05, length((r.xy - vec2(${x.toFixed(3)}, ${(y + .016).toFixed(3)})) / vec2(.0165, .030))));`; }).join("\n    ");
const hatchetSkin = `
  vec3 r = vRest;
  if (vPart.x < .5) {
    float high = vPart.z, glint = smoothstep(.80, .97, dot(N, normalize(vec3(.22, .30, 1.))));
    ink = mix(${h.belly}, ${h.silver}, smoothstep(-.9, -.1, high));
    ink = mix(ink, ${h.shine}, .75 * glint);
    ink = mix(ink, ${h.back}, smoothstep(.45, .85, high));
    float lamp_ = 0.;
    ${organs}
    ink = mix(ink, ${h.back}, .38 * smoothstep(.0, .5, lamp_));
    ink = mix(ink, ${h.organ}, smoothstep(.45, .8, lamp_));
    // Its mouth stands almost upright.
    float m = r.x - (.478 - 1.1 * (.055 - r.y) * (.055 - r.y)), w = fwidth(m);
    ink = mix(ink, ${h.ink}, .62 * (1. - smoothstep(.0035, .0035 + w, abs(m))) * smoothstep(-.050, -.030, r.y) * (1. - smoothstep(.062, .078, r.y)));
    own = .30;
  } else if (vPart.x < 1.5) { float ray = smoothstep(.4, .9, .5 + .5 * cos(vPart.z * 42.)); ink = mix(${h.fin}, ${h.silver}, ray); solid = mix(.85, .45, vPart.y) + .2 * ray; own = .5; }
  else ${eyeInk(paint.mariana.hatchet.eye, paint.mariana.hatchet.ink, ".60")}`;

export const hatchet = {
  shape: hatchetShape,
  make(g, { scale = 1, face = 1, round = true } = {}) {
    const values = { swim: { value: 0 }, gaze: { value: new T.Vector3(.45, .42, 1) } }, node = new T.Group();
    const it = animal({ shape: g, glsl: bend, move: "p = beat(p, swim);", skin: hatchetSkin, extra: values, soft: .12, round,
      lights: { spots: keel.map((a, i) => [...lampAt(a), i < 10 ? .95 : .7, i < 10 ? .150 : .115, i / 13]), colour: paint.mariana.hatchet.glow, glow: "shine *= .70 + .30 * sin(clock * 1.5 - spot.z * 5.);" } });
    node.add(it.root);
    it.root.scale.setScalar(HATCHET * scale);
    let t = 0;
    return Object.assign(node, { name: "hatchet", userData: {
      length: HATCHET * scale,
      update(dt, { lit = 1, face: to = face } = {}) {
        dt = min(dt, .1);
        t += dt;
        face = to;
        values.swim.value += dt * (4.2 + 1.6 * sin(t * .7));
        it.root.rotation.set(0, facing(face, .34 + .08 * sin(t * .6)), .05 * sin(t * .8) * face);
        it.root.position.set(.05 * scale * sin(t * .5), .05 * scale * sin(t * 1.1), 0);
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "hatchet", ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};

// ---- The lanternfishes, all in one call ----
const LANTERN = .95;
const slim = [[0, .038, .040, .022], [.045, .088, .078, .052], [.12, .122, .104, .070], [.24, .134, .122, .074], [.40, .122, .112, .062], [.56, .092, .084, .044], [.72, .058, .054, .026], [.86, .038, .036, .012], [.93, .042, .040, .007]];
const dots = [[.13, -.80], [.20, -.84], [.27, -.84], [.35, -.84], [.44, -.82], [.53, -.80], [.62, -.78], [.72, -.72], [.82, -.60], [.22, -.36], [.36, -.30], [.51, -.12], [.68, .05]];
const dotAt = ([s, k]) => [.5 - s, along(slim, s, k > 0 ? 1 : 2) * k, along(slim, s, 3) * Math.sqrt(1 - k * k)];
const lanternShape = () => fish({
  body: slim, rows: slim.map(r => r[0]), sides: 8, eye: [.5 - .125, .030, .046, .056, [9, 7]],
  fins: [
    { foot: [[-.42, .036], [-.42, -.034]], rim: [[-.60, .125], [-.505, .0], [-.60, -.120]] },
    { foot: [[.10, .118], [-.08, .080]], rim: [[.045, .215], [-.035, .185], [-.115, .110]] },
    { foot: [[-.235, .052], [-.275, .046]], rim: [[-.262, .092], [-.315, .070]] },
    { foot: [[-.05, -.085], [-.20, -.055]], rim: [[-.090, -.165], [-.155, -.130], [-.235, -.080]] },
    { foot: [[.22, -.045], [.20, -.075]], rim: [[.085, -.055], [.075, -.105], [.120, -.125]], z: .068, spread: .06 },
  ],
});
const l = inks(paint.mariana.lantern);
const spots = dots.map(d => { const [x, y] = dotAt(d); return `spot_ = max(spot_, 1. - smoothstep(.7, 1.1, length(r.xy - vec2(${x.toFixed(3)}, ${y.toFixed(3)})) / .0150));`; }).join("\n    ");
const school = `${bend}
  uniform vec3 room; uniform float long_;
  // They go together, each a little after the one before it, and never quite in line.
  vec3 place(vec3 p, vec4 s) {
    float t = clock * .42 - s.x * .9, own_ = clock * (.5 + .3 * s.w) + s.y * 40.;
    float yaw = -.30 + .34 * sin(t * 1.3) + .12 * sin(own_), roll = .16 * sin(t * 1.9 + .6) + .06 * sin(own_ * 1.4);
    p = beat(p, swim + s.x * 40.) * long_ * (.82 + .36 * s.z);
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;
    vec3 home = (s.xyz - .5) * room;
    home.y *= 1. - 1.1 * abs(s.x - .5);
    return p + home + vec3(.16 * sin(own_ * .8), .22 * sin(t * 1.9) + .10 * sin(own_), 0.);
  }`;
const lanternSkin = `
  vec3 r = vRest;
  if (vPart.x < .5) {
    ink = mix(${l.belly}, ${l.side}, smoothstep(-.75, .05, vPart.z));
    ink = mix(ink, ${l.back}, smoothstep(.25, .75, vPart.z));
    float spot_ = 0.;
    ${spots}
    ink = mix(ink, ${l.back}, .45 * smoothstep(0., .4, spot_));
    ink = mix(ink, ${l.organ}, smoothstep(.5, .8, spot_));
    float m = r.y - (-.030 + 1.6 * (.5 - r.x) * (.5 - r.x)), w = fwidth(m);
    ink = mix(ink, ${l.ink}, .5 * (1. - smoothstep(.003, .003 + w, abs(m))) * smoothstep(.405, .425, r.x));
    own = .28;
  } else if (vPart.x < 1.5) { ink = ${l.fin}; solid = mix(.9, .5, vPart.y); own = .5; }
  else ${eyeInk(paint.mariana.lantern.eye, paint.mariana.lantern.ink, ".52")}`;

export const lantern = {
  shape: lanternShape,
  make(g, { count = 12, scale = 1, room = [5.2, 2.6, 1.6], face = 1, round = true } = {}) {
    const { shape: many, many: list } = flock(g, count), node = new T.Group();
    // Spread them evenly from head to tail of the shoal.
    for (let i = 0; i < count; i++) list.seeds[i * 4] = (i + .5) / count;
    const values = { swim: { value: 0 }, gaze: { value: new T.Vector3(.55, .1, 1) }, room: { value: new T.Vector3(...room) }, long_: { value: LANTERN * scale } };
    const it = animal({ shape: many, glsl: school, move: "p = place(p, seed);", skin: lanternSkin, extra: values, soft: .15, many: list, round,
      lights: { spots: dots.map((d, i) => [...dotAt(d), i < 9 ? .85 : 1, i < 9 ? .185 : .235, i / dots.length].map((v, k) => k === 4 ? v * LANTERN * scale : v)), colour: paint.mariana.lantern.glow, glow: "shine *= .62 + .38 * sin(clock * (1.1 + seed.w) + spot.z * 9. + seed.y * 30.);" } });
    node.add(it.root);
    return Object.assign(node, { name: "lantern", userData: {
      length: LANTERN * scale, room,
      update(dt, { lit = 1, face: to = face } = {}) {
        dt = min(dt, .1);
        face = to;
        values.swim.value += dt * 6.2;
        it.root.scale.x = face < 0 ? -1 : 1;
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "lantern", count, ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
