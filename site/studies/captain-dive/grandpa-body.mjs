// Grandfather, as he is in his picture (talk-grandpa.webp): green flat cap, white beard and brows, orange vest over a white shirt. He is made on
// Nagi's model (joints, face, hands and shoes), grown to a man, and is used as the others are:
//   createGrandpa(asset)  `asset` is the loaded nagi-rigged.glb. He faces +Z, soles at y 0; node.userData.update(dt, state) moves him.
//   state: "stand" (default), "wave", "point", what a villager does ("walk", "sit", "look", "wash"), or { pose, look, nod, hold }.
//   look: the head's turn to his left, nod: down, in radians. hold: a place in the world that his right hand keeps closed on, as on a lamp's ring.
// Import it where the villagers can be (it waits for their module): not from a page's first files.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { clone } from "../faceted-habitat/runtime/vendor/SkeletonUtils.js?v=kid67";
import { createVillager } from "./yaeyama4-villager.mjs?v=kid67";
import { CAPTAIN } from "./reef-motion.mjs?v=kid67";
import { createStance } from "./people-stance.mjs?v=kid67";
import { paint } from "./palette.mjs?v=kid67";

const LOOK = paint.grandfather, { PI, sin, cos, abs, min, max, hypot, sqrt, exp } = Math, { clamp } = T.MathUtils;
// To the captain's height as 1: his own, the size of his head, his shoulders and his arms (a grown-up's: see the haenyeo).
const TALL = 1.27, HEAD = .94, WIDE = 1.16, ARM = 1.18;
// How freely he stands and walks, to the captain as 1. The right foot is ahead, on the side where he holds the lamp out, and his feet are close together: an old man, not one who braces himself.
const LOOSE = .7, LEGS = .28;
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const vec = (...p) => new T.Vector3(...p), tone = hex => new T.Color(hex);
// A value that runs through [place, value] pairs.
const along = (list, x) => { let i = 1; while (i < list.length - 1 && x > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return mix(a[1], b[1], ease(a[0], b[0], x)); };

// ---- What he is made of ----
// One skin: pieces are added in the resting pose, each with the joints it goes along with.
function tailor(joints) {
  const at = [], normal = [], tint = [], ids = [], weights = [], index = [], c = tone(), e = vec(), f = vec(), n = vec();
  function put(p, nn, colour, bones) {
    const list = typeof bones === "string" ? [[bones, 1]] : bones.filter(([, w]) => w > .001), sum = list.reduce((s, [, w]) => s + w, 0);
    at.push(p.x, p.y, p.z); normal.push(nn.x, nn.y, nn.z); c.set(colour); tint.push(c.r, c.g, c.b);
    for (let i = 0; i < 4; i++) { ids.push(list[i] ? joints[list[i][0]] : 0); weights.push(list[i] ? list[i][1] / sum : 0); }
    return at.length / 3 - 1;
  }
  // The faces between rows of points. Rows run down and points run to his left as seen from ahead, so that the faces look out; `flip` turns them.
  // `ring`: each row closes on itself. `flat`: every face has its own light. `level`: how much of its lean up or down the light sees. `colour(point, row, column)` and `bones(point, row, column)` may change over it.
  function sheet(rows, colour, bones, { ring = false, flat = false, flip = false, level = 1 } = {}) {
    const wide = rows[0].length, faces = [], sums = rows.map(row => row.map(() => vec())), key = (i, j) => [i, j % wide];
    const shade = (i, j) => typeof colour === "function" ? colour(rows[i][j], i, j) : colour, joint = (i, j) => typeof bones === "function" ? bones(rows[i][j], i, j) : bones;
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < (ring ? wide : wide - 1); j++) {
      const [a, b, l, m] = [key(i - 1, j), key(i - 1, j + 1), key(i, j), key(i, j + 1)];
      for (const t of [[a, l, m], [a, m, b]]) {
        if (flip) t.reverse();
        const [p, q, r] = t.map(([y, x]) => rows[y][x]);
        n.crossVectors(e.subVectors(q, p), f.subVectors(r, p));
        if (n.lengthSq() < 1e-16) continue;
        for (const [y, x] of t) sums[y][x].add(n);
        faces.push([t, n.clone().normalize()]);
      }
    }
    if (flat) for (const [t, way] of faces) { const s = shade(...t[0]); for (const [i, j] of t) index.push(put(rows[i][j], way, s, joint(i, j))); }
    else {
      const made = rows.map((row, i) => row.map((p, j) => put(p, sums[i][j].normalize().multiply(vec(1, level, 1)).normalize(), shade(i, j), joint(i, j))));
      for (const [t] of faces) for (const [i, j] of t) index.push(made[i][j]);
    }
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setIndex(index);
    for (const [name, list, size] of [["position", at, 3], ["normal", normal, 3], ["color", tint, 3], ["skinWeight", weights, 4]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
    return g;
  }
  return { put, sheet, finish, index };
}

// The model with a man's shoulders and arms, and his shape on it. `asset` is left as it is.
function grown(asset) {
  const scene = clone(asset.scene), bones = {};
  let skin;
  scene.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) skin = o; });
  scene.updateMatrixWorld(true);
  const place = name => bones[name].getWorldPosition(vec()), wrist = place("hand_l");
  for (const s of ["l", "r"]) for (const [name, k] of [["upperarm_", WIDE], ["lowerarm_", ARM], ["hand_", ARM]]) bones[name + s].position.multiplyScalar(k);
  scene.updateMatrixWorld(true);
  skin.skeleton.calculateInverses();
  skin.geometry = shape(skin, { from: wrist, shoulder: place("upperarm_l"), elbow: place("lowerarm_l"), wrist: place("hand_l"), knuckle: place("middle_01_l") });
  return { scene, geometry: skin.geometry };
}

function shape(source, arm) {
  const g = source.geometry, { position: p, normal: nn, color: cc, skinIndex: si, skinWeight: sw } = g.attributes, names = source.skeleton.bones.map(b => b.name);
  const t = tailor(Object.fromEntries(names.map((n, i) => [n, i]))), v = vec(), n = vec(), c = tone(), { sheet } = t;
  // His head is made at Nagi's size and brought to his own at the end.
  const smaller = q => { q.x *= HEAD; q.y = .668 + (q.y - .668) * HEAD; q.z = .008 + (q.z - .008) * HEAD; return q; };
  const face = { d8874a: LOOK.skin, bf6c38: LOOK.ear, "33261f": LOOK.eye }, shoes = { "5cc4bd": LOOK.boots, "3f9f9b": LOOK.bootsLow, f7efdc: LOOK.sole };
  // ---- From Nagi: the face, the neck, the hands and the shoes ----
  const kept = new Int32Array(p.count).fill(-1), skull = [], palm = arm.knuckle.clone().sub(arm.wrist), palmLong = palm.length();
  palm.normalize();
  for (let k = 0; k < g.index.count; k += 3) {
    const first = g.index.getX(k), key = c.fromBufferAttribute(cc, first).getHexString(), bone = names[si.getX(first)], head = bone === "Head", hand = bone.startsWith("hand"), s = Math.sign(p.getX(first));
    const neck = key === "d8874a" && (bone === "neck_01" || bone === "spine_03") && p.getY(first) > .628 && abs(p.getX(first)) < .056;
    const shade = head ? face[key] : hand || neck ? LOOK.skin : bone.startsWith("foot") ? shoes[key] : null;
    if (!shade) continue;
    const corner = [];
    for (let j = 0; j < 3; j++) {
      const i = g.index.getX(k + j);
      v.fromBufferAttribute(p, i);
      if (head) {
        // Cheeks a little lower and fuller than a child's, and smaller eyes.
        v.x *= 1 + .05 * max(0, 1 - abs(v.y - .727) / .05);
        if (key === "33261f") { v.y = .782 + (v.y - .784) * .84; v.x = Math.sign(v.x) * (.0465 + (abs(v.x) - .0465) * .92); }
        if (key === "d8874a") corner.push(v.clone());
        smaller(v);
      } else if (hand) v.sub(arm.from.clone().setX(arm.from.x * s)).multiplyScalar(1.1).add(arm.wrist.clone().setX(arm.wrist.x * s));
      else if (neck) { v.x *= 1.12; v.z = max(-.036, .004 + (v.z - .004) * 1.1); }
      if (kept[i] < 0) {
        // The hand bends at the wrist, inside the cuff, and its fingers close at the knuckles.
        const far = hand ? v.clone().setX(abs(v.x)).sub(arm.wrist).dot(palm) : 0, bend = ease(-.006, .010, far - palmLong), before = ease(.010, -.016, far);
        const list = hand ? [["lowerarm" + bone.slice(4), before], [bone, 1 - bend - before], ["middle_01" + bone.slice(4), bend]] : [0, 1, 2, 3].map(q => [names[si.getComponent(i, q)], sw.getComponent(i, q)]);
        kept[i] = t.put(v, n.fromBufferAttribute(nn, i), shade, list);
      }
      t.index.push(kept[i]);
    }
    if (corner.length && max(...corner.map(q => abs(q.x))) < .124) skull.push([corner, min(...corner.map(q => q.y)), max(...corner.map(q => q.y))]);
  }
  // Where a level line from `from` along `way` leaves the head, without its ears.
  const ray = new T.Ray(), hit = vec();
  function reach(from, way) {
    let far = 0;
    ray.set(from, way);
    for (const [q, low, high] of skull) if (from.y >= low && from.y <= high && ray.intersectTriangle(...q, false, hit)) far = max(far, hit.distanceTo(from));
    return far;
  }
  const axis = .03, skin = (a, y) => reach(vec(0, y, axis), vec(sin(a), 0, cos(a))), front = (x, y) => axis + reach(vec(x, y, axis), vec(0, 0, 1));
  const round = (a, r, y, z = axis) => vec(r * sin(a), y, z + r * cos(a)), onHead = rows => rows.map(row => row.map(q => smaller(q)));
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

  // ---- White hair: the beard from ear to ear, the moustache, the brows, and the hair under the cap round to the nape. Each is one piece in broad locks. ----
  const white = tone(LOOK.beard), dim = tone(LOOK.beardLow), lock = (a, n) => abs(cos(a * n)), greyed = k => white.clone().lerp(dim, clamp(k, 0, 1));
  {
    const end = 1.66, ways = steps(-end, end, 36), n = 3.3;
    const top = a => along([[0, .7185], [.17, .7205], [.31, .738], [.6, .742], [.95, .757], [1.28, .792], [1.5, .826], [end, .845]], abs(a));
    const low = a => along([[0, .650], [.4, .653], [.8, .665], [1.15, .684], [1.45, .708], [end, .735]], abs(a)) + .015 * (1 - lock(a, n));
    const rows = [[0, .0], [.14, .0105], [.42, .0185], [.72, .0195], [.92, .010], [1, -.006], [.84, -.045]].map(([s, thick], i) => ways.map(a => {
      const y = mix(top(a), low(a), s), jaw = max(y, .708), side = ease(end, 1.4, abs(a));
      const r = skin(a, jaw) * (1 - .30 * ((jaw - y) / .06) ** 2) + thick * (.35 + .65 * side) + (i > 1 && i < 5 ? .0085 * (lock(a, n) - .5) : 0);
      return round(a, r, y);
    }));
    sheet(onHead(rows), (q, i, j) => greyed(i > 4 ? 1 : .55 * (1 - lock(ways[j], n))), "Head");
  }
  {
    const start = 1.27, ways = steps(start, 2 * PI - start, 48), n = 5, from = a => PI - abs(PI - a);
    const low = a => along([[start, .803], [1.5, .799], [1.86, .797], [2.0, .772], [2.14, .738], [2.5, .722], [PI, .716]], from(a)) + .021 * (1 - lock(a - PI, n));
    const rows = [[-.12, .008], [.2, .013], [.52, .0175], [.80, .0255], [1, .0315], [.84, .003]].map(([s, thick], i) => ways.map(a => {
      const y = mix(.846, low(a), s), end = ease(start, start + .16, from(a));
      return round(a, max(skin(a, max(y, .715)), .098) + thick * (.3 + .7 * end) + (i > 1 && i < 5 ? .0085 * (lock(a - PI, n) - .5) : 0), y);
    }));
    sheet(onHead(rows), (q, i, j) => greyed(i > 4 ? 1 : .55 * (1 - lock(ways[j] - PI, n))), "Head");
  }
  // A tapering roll that lies on the face through [x, y, its half height].
  function roll(path, thick, colour, s) {
    const rows = path.map(([x, y, r], i) => {
      const [a, b] = [path[max(0, i - 1)], path[min(path.length - 1, i + 1)]], way = vec(b[0] - a[0], b[1] - a[1], 0).normalize(), up = vec(-way.y, way.x, 0), z = front(x, y);
      return steps(0, 2 * PI, 8).slice(0, 8).map(q => vec(s * (x + up.x * r * cos(q)), y + up.y * r * cos(q), z + r * thick * (sin(q) + .25)));
    });
    sheet(onHead(rows), colour, "Head", { ring: true, flip: s > 0 });
  }
  for (const s of [-1, 1]) {
    roll([[-.004, .7535, .0075], [.012, .7525, .0115], [.030, .7485, .0125], [.047, .7465, .0105], [.061, .7515, .0070], [.071, .7600, .0012]], .95, (q, i) => greyed(.1 * i), s);
    roll([[.020, .8125, .0015], [.027, .8175, .0075], [.045, .8245, .0090], [.062, .8225, .0075], [.075, .8135, .0015]], .85, LOOK.beard, s);
  }
  // A smiling mouth between the moustache and the beard, and a round nose over it.
  const smile = (w, h, y, lift, colour) => sheet(onHead([steps(-1, 1, 10).map(x => vec(w * x, y, front(w * x, y) + lift)), steps(-1, 1, 10).map(x => { const d = y - h * sqrt(max(0, 1 - x * x)); return vec(w * x, d, front(w * x, d) + lift); })]), colour, "Head");
  smile(.024, .021, .7425, .0022, LOOK.mouth);
  smile(.015, .0085, .7300, .0034, LOOK.tongue);
  sheet(onHead(steps(0, PI, 5).map(b => steps(0, 2 * PI, 10).slice(0, 10).map(a => vec(.0150 * sin(b) * sin(a), .7655 + .0128 * cos(b), front(0, .7655) + .0125 * sin(b) * cos(a))))), LOOK.nose, "Head", { ring: true });

  // ---- The flat cap: eight panels full over the band and drawn down to the peak ----
  const rim = .022, crown = [[0, .961], [.050, .958], [.096, .945], [.128, .921], [.1385, .894], [.1345, .872], [.1200, .860], [.1175, .840]];
  const capped = (a, r, y, i) => { const f = cos(a), k = ease(.860, .93, y) * min(1, r / .09), sag = r > .12 ? ease(.861, .88, y) * max(0, -f) : 0; return vec(r * sin(a), y - .026 * k * max(0, f) - .011 * sag, rim + r * .98 * f + .010 * k * max(0, f) - .009 * sag); };
  const panel = (j, r, y) => capped(j / 16 * 2 * PI, y > .865 && r > .01 ? r * (j % 2 ? 1 : .968) : r, y);
  const cap = tone(LOOK.cap), capLow = tone(LOOK.capLow);
  sheet(onHead(crown.map(([r, y]) => Array.from({ length: 16 }, (_, j) => panel(j, r, y)))), (q, i, j) => i > 5 ? capLow : cap.clone().lerp(capLow, [0, .16, .05, .22, .1, .3, .12, .2][j >> 1] + (i > 4 ? .3 : 0)), "Head", { ring: true, flat: true });
  sheet(onHead([[0, .006], [.010, .004], [.013, -.004]].map(([r, y]) => steps(0, 2 * PI, 8).slice(0, 8).map(a => capped(a, r, .961 + y)))), LOOK.capLow, "Head", { ring: true, flat: true });
  const edge = steps(-1.22, 1.22, 12), brim = (k, drop = 0) => edge.map(a => { const reach = .064 * max(0, cos(a * 1.2)) ** .7; return vec(sin(a) * mix(.1195, .134, k), .853 - .006 * k - .018 * k * sin(a) ** 2 + .006 * sin(PI * k) - drop, rim + .118 * cos(a) + reach * k); });
  sheet(onHead([brim(0), brim(.5), brim(1)]), LOOK.band, "Head", { flat: true });
  sheet(onHead([brim(1), brim(1, .009), brim(0, .009)]), (q, i) => i ? LOOK.bandLow : LOOK.band, "Head", { flat: true });
  // Its stitches, and the patch he has sewn on.
  const stitch = (a, b, w, colour) => { const d = b.clone().sub(a), out = a.clone().add(b).multiplyScalar(.5).sub(vec(0, .82, rim)).normalize(), side = d.clone().cross(out).normalize().multiplyScalar(w); sheet([[a.clone().add(side), a.clone().sub(side)], [b.clone().add(side), b.clone().sub(side)]], colour, "Head", { flat: true }); };
  {
    const line = brim(.8).map(q => smaller(q).add(vec(0, .0024, 0)));
    for (let i = 1; i < line.length - 2; i++) stitch(line[i].clone().lerp(line[i + 1], .22), line[i].clone().lerp(line[i + 1], .78), .0021, LOOK.stitch);
    const spot = (a, y, off) => smaller(capped(a, along([[.872, .1335], [.894, .1375], [.921, .127], [.945, .096]], y) + off, y)), sides = [[.98, .888], [1.36, .888], [1.36, .926], [.98, .926]], over = steps(.98, 1.36, 3);
    sheet([.926, .907, .888].map(y => over.map(a => spot(a, y, .0035))), LOOK.patch, "Head", { flat: true });
    sides.forEach(([a, y], i) => { const [b, z] = sides[(i + 1) % 4]; for (const k of [.25, .75]) { const x = mix(a, b, k), h = mix(y, z, k), across = i % 2 ? [.045, 0] : [0, .0055]; stitch(spot(x - across[0], h - across[1], .0052), spot(x + across[0], h + across[1], .0052), .0017, LOOK.stitch); } });
  }

  // ---- The body ----
  const spine = q => { const list = [["pelvis", .405], ["spine_01", .462], ["spine_02", .525], ["spine_03", .585]]; for (let i = 1; i < 4; i++) if (q.y < list[i][1]) { const k = ease(list[i - 1][1], list[i][1], q.y); return [[list[i - 1][0], 1 - k], [list[i][0], k]]; } return "spine_03"; };
  // The outline of the vest at a height: half as wide, half as deep, how far ahead. A chest and a little belly, straight in the back.
  const trunk = [[.398, .1135, .0930, .004], [.43, .1140, .0965, .006], [.47, .1115, .0975, .008], [.51, .1095, .0930, .006], [.55, .1095, .0855, .003], [.585, .1070, .0780, .001], [.612, .0985, .0690, 0], [.633, .0820, .0580, 0], [.647, .0620, .0480, .002], [.655, .0500, .0430, .003]];
  const outline = y => { const col = k => along(trunk.map(r => [r[0], r[k]]), y); return [col(1), col(2), col(3)]; };
  const bow = (x, k) => Math.sign(x) * abs(x) ** k;
  const torso = (a, y, off = 0) => { const [w, d, z] = outline(y); return vec((w + off) * bow(sin(a), .86), y, z + (d + off) * bow(cos(a), .86)); };
  const heights = [.655, .647, .633, .612, .585, .55, .51, .47, .43];
  sheet(heights.map(y => steps(-1.25, 1.25, 12).map(a => torso(a, y, -.007))), LOOK.shirt, spine);
  // The vest is open down the front, with an edge that has a thickness.
  const open = y => along([[.40, .33], [.47, .25], [.55, .27], [.60, .42], [.633, .72], [.655, 1.1]], y);
  const across = (y, off, turn = 0) => { const a = open(y), round = steps(a, 2 * PI - a, 30); return [torso(a + .13, y, off - .016), torso(a + .02, y, off - .008), ...round.map(b => torso(b, y, off)), torso(2 * PI - a - .02, y, off - .008), torso(2 * PI - a - .13, y, off - .016)]; };
  const vest = [...heights.map(y => across(y, 0)), across(.405, .0015), across(.398, -.001), across(.399, -.009), across(.43, -.016)];
  sheet(vest, (q, i, j) => i > 8 ? LOOK.vestLow : j < 3 || j > 31 ? LOOK.vestLow : LOOK.vest, spine);
  // Pockets: one on the chest, two low down. Each is a filled cloth with a flap.
  function pocket(a0, a1, y0, y1, s, button) {
    const pad = (k0, k1, h0, h1, thick, colour) => sheet([[h1, 0, 0], [h1, .06, thick], [mix(h0, h1, .5), 0, thick * 1.15], [h0, -.06, thick], [h0, 0, 0]].map(([y, d, lift]) => [[k0, 0], [mix(k0, k1, .08), 1], [mix(k0, k1, .5), 1.1], [mix(k0, k1, .92), 1], [k1, 0]].map(([a, k]) => torso(s * a, y - d * (h1 - h0), lift * k + .0005))), colour, spine, { flip: s < 0, flat: true });
    pad(a0, a1, y0, y1, .0075, LOOK.pocket);
    pad(a0 - .03, a1 + .03, mix(y0, y1, .66), y1 + .003, .0120, LOOK.pocketLow);
    if (button) { const q = torso(s * (a0 + a1) / 2, mix(y0, y1, .76), .0145); dot(q, .0062, LOOK.button, spine); }
  }
  function dot(q, r, colour, bones) { sheet([0, .7, 1].map((k, i) => steps(0, 2 * PI, 7).slice(0, 7).map(a => vec(q.x + r * k * sin(a), q.y + r * k * cos(a), q.z + (i === 2 ? -.004 : .0015)))), colour, bones, { ring: true, flip: true }); }
  pocket(.40, .84, .545, .590, 1, true);
  for (const s of [-1, 1]) pocket(.50, 1.12, .418, .472, s, false);
  for (const y of [.594, .545, .496, .450]) dot(torso(0, y, -.0045), .0056, LOOK.button, spine);
  // The collar stands round the neck and lies over the vest, with two points.
  {
    const gap = .30, ways = steps(gap, 2 * PI - gap, 22), tip = a => ease(.62, .30, min(a, 2 * PI - a));
    const ring = (w, d, y, z = .004) => ways.map(a => vec(w * sin(a), y - .012 * max(0, cos(a)), z + d * cos(a)));
    const fall = ways.map(a => { const k = tip(a), y = mix(.6385, .609, k), q = torso(mix(a, a > PI ? 2 * PI - .47 : .47, k), y, .005); return q; });
    sheet([ring(.0455, .0445, .668), ring(.0500, .0485, .6765), ring(.0570, .0545, .6715), fall, fall.map(q => q.clone().add(vec(0, .001, 0)).multiply(vec(.97, 1, .95)))], (q, i) => i < 1 || i > 3 ? LOOK.shirtLow : LOOK.shirt, "spine_03");
  }

  // ---- Sleeves with cuffs, and long trousers. Each is a run of rings [middle, which way it runs, half as wide, half as deep, joints]. ----
  function tube(rings, colour, s, around = 14) {
    const rows = rings.map(([m, way, w, d]) => { const down = way.clone().normalize(), side = vec(0, 0, 1).cross(down).normalize(), ahead = down.clone().cross(side); return steps(0, 2 * PI, around).slice(0, around).map(a => { const q = m.clone().addScaledVector(side, w * sin(a)).addScaledVector(ahead, d * cos(a)); q.x *= s; return q; }); });
    sheet(rows, (q, i) => rings[i][5] ?? colour, (q, i) => rings[i][4], { ring: true, flip: s < 0 });
  }
  const { shoulder: S, elbow: E, wrist: W } = arm, d1 = E.clone().sub(S).normalize(), d2 = W.clone().sub(E).normalize(), mid = d1.clone().add(d2), from = (a, way, k) => a.clone().addScaledVector(way, k);
  for (const [side, s] of [["_l", 1], ["_r", -1]]) {
    const u = "upperarm" + side, l = "lowerarm" + side, out = vec(.9, -.42, 0), dim = LOOK.shirtLow;
    tube([
      [S.clone().add(vec(-.040, .000, 0)), vec(1, 0, 0), .034, .036, "spine_03"],
      [S.clone().add(vec(-.018, .002, 0)), out, .039, .040, [["spine_03", .55], [u, .45]]],
      [from(S, d1, .012), out.clone().add(d1), .0430, .0415, [["spine_03", .2], [u, .8]]],
      [from(S, d1, .045), d1, .0435, .0430, u], [from(S, d1, .085), d1, .0420, .0425, u],
      [from(E, d1, -.016), d1, .0405, .0410, [[u, .75], [l, .25]]], [from(E, d2, .006), mid, .0415, .0405, [[u, .4], [l, .6]]], [from(E, d2, .030), d2, .0400, .0400, [[u, .1], [l, .9]]],
      [from(E, d2, .070), d2, .0385, .0390, l], [from(W, d2, -.030), d2, .0365, .0375, l], [from(W, d2, -.0235), d2, .0350, .0355, l, dim],
      [from(W, d2, -.0230), d2, .0400, .0405, l], [from(W, d2, -.0190), d2, .0415, .0420, l], [from(W, d2, .0020), d2, .0420, .0425, l], [from(W, d2, .0055), d2, .0390, .0395, l, dim], [from(W, d2, -.006), d2, .028, .029, l, dim],
    ], LOOK.shirt, s);
    // The vest goes over the shoulder and ends in an edge round the arm.
    const plane = (x, y, tilt, high, deep) => steps(0, 2 * PI, 18).slice(0, 18).map(a => vec(s * (x - sin(tilt) * high * cos(a)), y + cos(tilt) * high * cos(a), -.003 + deep * sin(a)));
    sheet([plane(.040, .612, 0, .0425, .0440), plane(.060, .608, -.08, .0520, .0510), plane(.078, .603, -.20, .0565, .0545), plane(.0880, .599, -.30, .0565, .0545), plane(.0915, .598, -.30, .0540, .0520), plane(.0880, .598, -.30, .0440, .0420)],
      (q, i) => i > 2 ? LOOK.vestLow : LOOK.vest, [["spine_03", .7], ["clavicle" + side, .3]], { ring: true, flip: s > 0 });
    const th = "thigh" + side, ca = "calf" + side, down = (x, y, z) => vec(x, y, z);
    tube([
      [vec(.0540, .400, .000), down(.02, -1, 0), .0530, .0830, "pelvis"], [vec(.0560, .365, -.001), down(.04, -1, 0), .0545, .0850, [["pelvis", .7], [th, .3]]], [vec(.0580, .330, -.002), down(.10, -1, 0), .0570, .0800, [["pelvis", .3], [th, .7]]],
      [vec(.0640, .295, -.003), down(.14, -1, 0), .0545, .0690, th], [vec(.0715, .250, -.003), down(.13, -1, 0), .0500, .0600, [[th, .75], [ca, .25]]], [vec(.0770, .215, -.004), down(.08, -1, 0), .0480, .0560, [[th, .2], [ca, .8]]],
      [vec(.0805, .160, -.006), down(.04, -1, 0), .0470, .0540, ca], [vec(.0825, .105, -.009), down(.03, -1, 0), .0465, .0530, ca], [vec(.0840, .070, -.010), down(.02, -1, 0), .0475, .0550, ca],
      [vec(.0843, .066, -.010), down(0, -1, 0), .0505, .0580, ca, LOOK.trousersLow], [vec(.0845, .046, -.010), down(0, -1, 0), .0510, .0590, ca, LOOK.trousersLow], [vec(.0845, .043, -.010), down(0, -1, 0), .0470, .0540, ca, LOOK.trousersLow], [vec(.0845, .060, -.010), down(0, -1, 0), .038, .044, ca, LOOK.trousersLow],
    ], LOOK.trousers, s, 16);
  }
  const hips = [[.462, .096, .076, .006], [.43, .101, .0815, .006], [.404, .1040, .0840, .005], [.378, .1000, .0730, 0], [.345, .0720, .0660, -.002], [.322, .036, .058, -.003], [.310, .012, .042, -.003], [.304, 0, 0, -.003]];
  sheet(hips.map(([y, w, d, z]) => steps(0, 2 * PI, 24).slice(0, 24).map(a => vec(w * bow(sin(a), .9), y, z + d * bow(cos(a), .9)))), LOOK.trousers, q => { const leg = .5 * ease(.395, .33, q.y), left = ease(-.05, .05, q.x); return [["pelvis", 1 - leg], ["thigh_l", leg * left], ["thigh_r", leg * (1 - left)]]; }, { ring: true, level: .25 });
  return t.finish();
}

// ---- How he moves ----
// Where the upper arm, the forearm and the hand of the left arm point when it waves or shows: [away from the body, up, ahead]. The right one may be holding something.
const SIGNS = { wave: [[.74, .46, .34], [.16, .96, .20], [.04, .98, .10]], point: [[.42, -.08, .90], [.10, .04, 1], [.06, .03, 1]] };
let made = null;

export function createGrandpa(asset) {
  if (made?.asset !== asset) made = { asset, ...grown(asset) };
  const stance = createStance({ loose: LOOSE, legs: LEGS, mirror: true, wait: 4.1, slow: 1.15 });
  const root = new T.Group(), base = createVillager(made, { who: 4, stance }), rig = base.userData, { bones } = rig, unit = CAPTAIN.height * TALL;
  root.name = "grandfather";
  root.add(base);
  base.scale.setScalar(unit / rig.height);
  let skin;
  base.traverse(o => { if (o.isSkinnedMesh) skin = o; });
  skin.geometry.dispose();
  skin.geometry = made.geometry.clone();
  skin.name = "grandfather-body";

  const a = vec(), b = vec(), line = vec(), bend = vec(), way = vec(), turn = new T.Quaternion(), own = new T.Quaternion(), above = new T.Quaternion(), facing = new T.Quaternion();
  // Turns a joint so that the next one lies in the world direction `to`.
  function swing(bone, next, to, weight) {
    turn.setFromUnitVectors(next.getWorldPosition(b).sub(bone.getWorldPosition(a)).normalize(), to).multiply(bone.getWorldQuaternion(own));
    bone.quaternion.slerp(turn.premultiply(bone.parent.getWorldQuaternion(above).invert()), weight);
    bone.updateWorldMatrix(false, true);
  }
  const chain = s => ["upperarm_", "lowerarm_", "hand_", "middle_01_"].map(name => bones[name + s]);
  const FIST = vec(-.62, -.72, .32).normalize();
  // The right hand goes to `place`, its elbow low and behind, and the fingers close on it.
  function grip(place, weight) {
    const [upper, lower, hand, finger] = chain("r"), from = upper.getWorldPosition(vec()), fist = way.copy(FIST).applyQuaternion(facing).clone(), long = finger.getWorldPosition(vec()).distanceTo(hand.getWorldPosition(b));
    const l1 = lower.getWorldPosition(vec()).distanceTo(from), l2 = hand.getWorldPosition(vec()).distanceTo(lower.getWorldPosition(b));
    line.copy(place).addScaledVector(fist, -long * 1.12).sub(from);
    const far = clamp(line.length(), abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3), k = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
    line.normalize();
    bend.set(-.25, -.9, -.6).applyQuaternion(facing).addScaledVector(line, -bend.dot(line)).normalize();
    const wrist = from.clone().addScaledVector(line, far), elbow = from.clone().addScaledVector(line, k).addScaledVector(bend, sqrt(max(0, l1 * l1 - k * k)));
    swing(upper, lower, elbow.sub(from).normalize(), weight);
    swing(lower, hand, wrist.sub(lower.getWorldPosition(vec())).normalize(), weight);
    swing(hand, finger, fist, weight);
  }
  const now = { sign: 0, wave: 0, hold: 0, look: 0, nod: 0 }, sign = SIGNS.wave.map(d => vec(...d)), held = vec();
  let time = 0, fresh = true;
  function update(dt, state = "stand") {
    const s = typeof state === "string" ? { pose: state } : state ?? {}, step = min(.1, dt), k = rate => fresh ? 1 : 1 - exp(-rate * step), next = SIGNS[s.pose];
    time += step;
    now.sign += ((next ? 1 : 0) - now.sign) * k(6);
    now.wave += ((s.pose === "wave" ? 1 : 0) - now.wave) * k(6);
    now.hold += ((s.hold ? 1 : 0) - now.hold) * k(8);
    now.look += (clamp(s.look ?? 0, -1.1, 1.1) - now.look) * k(3);
    now.nod += (clamp(s.nod ?? 0, -.4, .5) - now.nod) * k(4);
    if (next) sign.forEach((d, i) => d.lerp(way.set(...next[i]), now.sign < .1 ? 1 : k(8)));
    rig.update(dt, { pose: next ? "stand" : s.pose ?? "stand", look: now.look });
    // An old man's slow breath: the chest fills, and the shoulders rise with it (people-stance.mjs).
    const breath = .5 + .5 * stance.now.breath;
    bones.spine_03.rotateX(-.022 * breath);
    bones.neck_01.rotateX(.022 * breath);
    bones.Head.rotateX(now.nod);
    root.updateWorldMatrix(true, true);
    root.getWorldQuaternion(facing);
    if (now.sign > .001) {
      const list = chain("l");
      sign.forEach((d, i) => swing(list[i], list[i + 1], way.set(d.x + (i ? now.wave * .30 * sin(time * 6.2) : 0), d.y, d.z).normalize().applyQuaternion(facing).clone(), now.sign));
    }
    if (s.hold) held.copy(s.hold);
    if (now.hold > .001) grip(held, now.hold);
    bones.middle_01_r.rotateX(now.hold * 1.35);
    fresh = false;
  }
  const triangles = skin.geometry.index.count / 3;
  Object.assign(root.userData, { bones, height: unit * .955, update, inspect: () => ({ draws: 1, triangles }), dispose: rig.dispose });
  update(0);
  fresh = true; // whatever he is first asked to do, he is already doing
  return root;
}
