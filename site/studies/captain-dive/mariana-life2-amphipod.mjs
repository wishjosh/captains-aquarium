// The amphipods of the trench: small curled bodies in a loose cloud. They make no light. When they rush, all go one way.
import { T, animal, along, clamp, eyeInk, flock, glslRaw, shape } from "./mariana-life2-skin.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";

const { PI, sin, cos } = Math, look = paint.mariana.amphipod, ink = Object.fromEntries(Object.entries(look).map(([k, v]) => [k, glslRaw(v)]));
const LONG = .66;
// The middle line of the body, bent like a comma: [along, x, y, half its height, half its width].
const line = [[0, .46, -.02, .040, .034], [.07, .42, .012, .092, .064], [.2, .29, .058, .128, .078], [.36, .11, .088, .146, .082], [.52, -.07, .080, .138, .074], [.68, -.23, .034, .108, .058], [.82, -.34, -.048, .074, .042], [.93, -.385, -.140, .046, .028], [1, -.375, -.215, .018, .014]];
const spot = (u, a, k = 1) => {
  const [x, y, h, w] = [1, 2, 3, 4].map(i => along(line, u, i)), dx = along(line, Math.min(1, u + .02), 1) - along(line, Math.max(0, u - .02), 1), dy = along(line, Math.min(1, u + .02), 2) - along(line, Math.max(0, u - .02), 2), l = Math.hypot(dx, dy);
  return [x + dy / l * cos(a) * h * k, y - dx / l * cos(a) * h * k, sin(a) * w * k];
};
function amphipodShape() {
  const g = shape(), sides = 8, plates = 10, rows = [];
  // part: 0 shell [along, height, where in its plate], 1 leg or feeler [out, along, side], 2 swimming foot, 3 eye.
  for (let j = 0; j < plates; j++) for (const k of [0, 1]) {
    const u = (j + k) / plates;
    rows.push(Array.from({ length: sides }, (_, i) => { const a = (i + .5) / sides * 2 * PI; return g.put(spot(Math.min(.995, u + .001), a, k ? 1.06 : .93), [0, u, cos(a), k]); }));
  }
  g.net(rows, { round: true });
  g.cap(rows[0], [.475, -.03, 0], [0, 0, 0, 0]);
  g.cap(rows.at(-1), [-.37, -.235, 0], [0, 1, 0, 1]);
  const blade = (points, wide, note) => {
    const line = points.map(([x, y, z], i) => { const w = wide * (1 - .72 * i / (points.length - 1)); return [g.put([x + w, y, z], [...note(i / (points.length - 1))]), g.put([x - w, y - w * .4, z], [...note(i / (points.length - 1))])]; });
    g.net(line, { fine: true });
  };
  for (const side of [-1, 1]) {
    // Round, white and large, as everybody's in this sea.
    g.eye([.385, .040, side * .052], .088, 3, [10, 7]);
    // Legs: the front ones reach forward, the hind ones back.
    for (let i = 0; i < 6; i++) {
      const u = .17 + .085 * i, [x, y] = spot(u, PI), back = (i - 1.6) * .036;
      blade([[x, y + .03, side * .055], [x - back * .4 + .035, y - .085, side * .085], [x - back * 1.7, y - .185, side * .070]], .017, k => [1, k, u, side]);
    }
    for (let i = 0; i < 3; i++) { const u = .66 + .08 * i, [x, y] = spot(u, PI); blade([[x, y + .02, side * .03], [x - .02, y - .055, side * .055], [x - .065, y - .115, side * .055]], .021, k => [2, k, i, side]); }
    // Two pairs of feelers.
    blade([[.44, .045, side * .025], [.54, .085, side * .050], [.63, .070, side * .075], [.70, .015, side * .090]], .011, k => [1, k, -1, side]);
    blade([[.45, -.005, side * .025], [.55, -.015, side * .060], [.62, -.075, side * .085]], .010, k => [1, k, -2, side]);
  }
  return g.done();
}

const glsl = `
  uniform vec3 room; uniform float run, rush, long_; uniform vec3 gaze;
  // Where one of them is, how it is turned, and how large.
  vec3 place(vec3 p, vec4 s, out float size) {
    float t = clock * (.55 + .4 * s.w), pace = .75 + .5 * s.w;
    vec3 home = (s.xyz - .5) * room;
    float along_ = home.x + run * pace;
    float x = mod(along_ + room.x * .5, room.x) - room.x * .5;
    // At the two ends of the cloud they come and go small.
    size = long_ * (.80 + .40 * s.y) * mix(1., smoothstep(.5, .40, abs(x) / room.x), smoothstep(.02, .2, rush));
    float swim = clock * (3.2 + 5. * rush) + s.x * 40.;
    // The tail beats under the body.
    float hind = smoothstep(.05, -.36, p.x), beat = hind * (.16 + .26 * rush) * sin(swim);
    p.xy = mat2(cos(beat), sin(beat), -sin(beat), cos(beat)) * (p.xy - vec2(.05, .06)) + vec2(.05, .06);
    // Resting, each looks its own way; in a rush all look one way.
    float yaw = mix((s.z < .5 ? -.5 : 3.64) + .9 * sin(t * .6 + s.x * 30.), -.38 + .16 * sin(t + s.y * 20.), smoothstep(.05, .55, rush));
    float roll = mix(.45 * sin(t * .8 + s.y * 30.), .10 * sin(swim * .5) + .06, rush);
    p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy;
    p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;
    return p * size + vec3(x + .22 * (1. - rush) * sin(t + s.y * 40.), home.y + .16 * sin(t * 1.3 + s.x * 50.) + .05 * rush * sin(swim * .5), home.z);
  }`;
const change = `
  float size;
  if (part.x > .5 && part.x < 1.5) p.x += .030 * part.y * sin(clock * (5. + 7. * rush) + part.z * 14. + seed.x * 40.);
  if (part.x > 1.5 && part.x < 2.5) p.x += .050 * part.y * sin(clock * (7. + 9. * rush) - part.z * 1.4 + seed.x * 40.);
  p = place(p, seed, size);`;
const skin = `
  if (vPart.x < .5) {
    float seam = smoothstep(.80, 1., vPart.w);
    ink = mix(${ink.shell}, ${ink.back}, smoothstep(-.35, .75, vPart.z));
    ink = mix(ink, ${ink.seam}, .72 * seam * smoothstep(1., .1, abs(vPart.z - .1)) + .35 * smoothstep(-.35, -.95, vPart.z));
    solid = .97; own = .30;
  } else if (vPart.x < 2.5) { ink = mix(${ink.shell}, ${ink.leg}, vPart.y); solid = .92 - .3 * vPart.y; own = .4; }
  else ${eyeInk(look.eye, look.ink, ".80")}`;

export const amphipod = {
  shape: amphipodShape,
  make(g, { count = 16, scale = 1, room = [6.4, 2.6, 1.6], face = 1, round = true } = {}) {
    const { shape: many, many: list } = flock(g, count), values = { room: { value: new T.Vector3(...room) }, run: { value: 0 }, rush: { value: 0 }, long_: { value: LONG * scale }, gaze: { value: new T.Vector3(.7, .1, 1) } };
    const it = animal({ shape: many, glsl, move: change, skin, extra: values, soft: .15, many: list, round }), node = new T.Group();
    node.add(it.root);
    let rush = 0;
    return Object.assign(node, { name: "amphipod", userData: {
      length: LONG * scale, room,
      /** `rush`: 0 they hang about, 1 all stream one way. `face`: 1 to the right, -1 to the left. */
      update(dt, { lit = 1, rush: hurry = 0, face: to = face } = {}) {
        dt = Math.min(dt, .1);
        face = to;
        rush += (clamp(hurry) - rush) * (1 - Math.exp(-dt * 3.2));
        values.rush.value = rush;
        values.run.value += dt * 2.3 * rush * scale;
        it.root.scale.x = face < 0 ? -1 : 1;
        it.draw(dt, lit);
      },
      inspect: () => ({ id: "amphipod", count, ...it.count() }),
      dispose() { it.dispose(); node.removeFromParent(); },
    } });
  },
};
