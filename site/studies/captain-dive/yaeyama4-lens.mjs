// Three months later, summer again: one of the rests in a bowl of sea water. The finger draws it over, and its grooved side
// comes up: pink algae, small shells and grains of sand have come to live there, and between them sit young corals no bigger
// than millet. The finger draws a magnifying glass along; over a young coral it comes nearer, the small arms open, and it is counted.
// What the glass shows is the same scene set down a second time, larger, inside the glass's round: no second picture is taken.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid79";
import { bits, colour, pieces, put, rough } from "./yaeyama-hands-shapes.mjs?v=kid79";
import { clamp, mix, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid79";
import { GLASS, YOUNG, newSearch, newTurn, nextYoung, searchStep, searchTake, searchTo, turnStep } from "./yaeyama4-hands-rules.mjs?v=kid79";
import { LOOK4, REST, algaePatch, restShape, shellBit, youngCorals } from "./yaeyama4-hands-shapes.mjs?v=kid79";
import { paint, glsl } from "./palette.mjs?v=kid79";

const words = { turn: "받침을 끌어 뒤집어요.", look: "돋보기로 홈 사이를 살펴요.", more: n => `새 산호 ${["", "하나", "둘", "셋", "넷", "다섯"][n]}! 또 있을까요?`, still: "동그란 점 위에서 멈춰 봐요.", done: n => `새 산호가 ${["", "하나", "둘", "셋", "넷", "다섯"][n]}이에요!` };
const WIDE = 2, BOWL = 2.62, PITCH = 1.14, SIZE = .1, FLOOR = REST.plain * WIDE * .5, TOP = REST.ridge * WIDE * .5, TALL = .5;

export async function open(host, { reduced = false, again = false, polyps = 3, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "돋보기로 새 산호 찾기", reduced, onLeave, audio, pitch: PITCH, flat: true });
  const { scene } = stage, look = LOOK4.lens, sea = paint.okinawa, count = clamp(Math.round(polyps) || 3, 1, YOUNG.length);
  if (stage.closed) return { close() {} };
  scene.background = colour(look.table);
  stage.light(sea.sky, sea.bounce, sea.sun, [-4, 6, 2]);
  const lying = () => stage.size.width >= stage.size.height, cp = Math.cos(PITCH), sp = Math.sin(PITCH);

  // ---- What is there, once for the eye and once for the glass ----
  const round = pieces(), b = pieces(), dark = pieces();
  // A table of pale boards, and on it the bowl: its floor, its wall going up to a cream rim with a blue band.
  for (let i = -9; i < 9; i++) round.add(new T.PlaneGeometry(.86, 30).rotateX(-Math.PI / 2), (p, c) => c.set(look.table).lerp(colour(look.tableLine), .1 + .22 * seed(i * 3.3)), put(i * .9 + .45, -.06, 0));
  round.add(new T.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), look.tableLine, put(0, -.075, 0));
  round.add(new T.CircleGeometry(BOWL + .5, 56).rotateX(-Math.PI / 2), colour(look.table).lerp(colour(look.tableLine), .85).getHex(), put(.14, -.05, .2));
  const deep = colour(look.bowlLow), clear = colour(look.bowl);
  for (const [from, to, y0, y1] of [[0, 1.2, 0, 0], [1.2, 2.1, 0, 0], [2.1, BOWL, 0, .02]]) {
    const ring = new T.RingGeometry(from || .001, to, 64, 2).rotateX(-Math.PI / 2), p = ring.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, mix(y0, y1, (Math.hypot(p.getX(i), p.getZ(i)) - from) / (to - from)));
    round.add(ring, (q, c) => c.copy(clear).lerp(deep, .85 * smooth((Math.hypot(q.x, q.z) - 1.9) / (BOWL - 1.9))), put(0, -.03, 0));
  }
  for (const [from, to, tint] of [[BOWL, BOWL + .05, look.bowlBand], [BOWL + .05, BOWL + .11, look.bowlRim], [BOWL + .11, BOWL + .15, look.bowlBand], [BOWL + .15, BOWL + .3, look.bowlRim]]) round.add(new T.RingGeometry(from, to, 72).rotateX(-Math.PI / 2), tint, put(0, .03, 0));
  // A little sand has come along in the water, and two shells.
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, far = 2.08 + .42 * seed(i * 1.9), size = .012 + .018 * seed(i * 4.7); round.add(rough(new T.IcosahedronGeometry(size, 0), .2, i), look.grain[i % 4], put(Math.cos(a) * far, size * .3, Math.sin(a) * far, i)); }
  for (const [x, z, size, n] of [[-.75, 2.24, .1, 0], [.95, -2.2, .09, 2], [1.5, 1.86, .07, 1]]) shellBit(round, put(x, -.01, z, 0, n * 1.3 + 1, 0), size, n);
  for (const [k, t] of [[1.09, .2], [1.03, .42]]) dark.add(new T.CircleGeometry(WIDE * k, 48).rotateX(-Math.PI / 2), colour(look.bowl).lerp(colour(look.shade), t).getHex(), put(0, -.02 + .004 * t, 0));
  restShape(b, put(0, 0, 0, 0, 0, 0, WIDE, WIDE * TALL, WIDE), look, { fine: 2 });
  // Where something may lie: on a ridge or down in a groove, never over a young coral or the leg.
  const young = YOUNG.slice(0, count).map((y, i) => ({ ...y, y: FLOOR, wide: SIZE * [.94, 1, 1.05, .9, 1][i] }));
  const free = (x, z, r) => Math.hypot(x, z) > .98 + r && Math.hypot(x, z) + r < 1.9 && young.every(y => Math.hypot(y.x - x, y.z - z) > r + .2);
  const groove = (x, z) => { const a = Math.atan2(z, x) / (Math.PI / 4) - .5, off = Math.abs(a - Math.round(a)) * Math.PI / 4 * Math.hypot(x, z); return off < REST.wide * WIDE / 2; };
  const edge = (x, z, r) => { const a = Math.atan2(z, x) / (Math.PI / 4) - .5, off = Math.abs(a - Math.round(a)) * Math.PI / 4 * Math.hypot(x, z) - REST.wide * WIDE / 2; return Math.abs(off) < r; };
  let laid = 0;
  for (let i = 0; i < 260 && laid < 25; i++) {
    const a = i * 2.39996, far = 1 + .95 * Math.sqrt(seed(i * 1.7 + 3)), x = Math.cos(a) * far, z = Math.sin(a) * far, r = (.09 + .15 * seed(i * 3.1)) * (groove(x, z) ? .7 : 1);
    if (!free(x, z, r) || edge(x, z, r * .8)) continue;
    algaePatch(b, put(x, (groove(x, z) ? FLOOR : TOP) + .002 * (laid % 5), z), r, laid++);
  }
  // On the boss and against the leg, too.
  for (const [x, z, r] of [[-.52, .3, .2], [.48, -.42, .16], [.2, .6, .13]]) algaePatch(b, put(x, REST.boss * WIDE * TALL, z), r, laid++);
  let shells = 0;
  for (let i = 0; i < 90 && shells < 9; i++) {
    const a = i * 2.39996 + 1.1, far = 1.08 + .8 * seed(i * 2.9 + 8), x = Math.cos(a) * far, z = Math.sin(a) * far, r = .052 + .03 * seed(i * 4.3);
    if (!free(x, z, r * 2) || edge(x, z, r * 1.6)) continue;
    shellBit(b, put(x, groove(x, z) ? FLOOR : TOP + .01, z, 0, seed(i * 5.1) * 6.28, 0), r, shells++);
  }
  let grains = 0;
  for (let i = 0; i < 900 && grains < 190; i++) {
    const a = i * 2.39996 + .5, far = .5 + 1.42 * Math.sqrt(seed(i * 1.3 + 40)), x = Math.cos(a) * far, z = Math.sin(a) * far, low = groove(x, z), r = .011 + .021 * seed(i * 7.1) ** 2;
    // Sand gathers in the grooves; only a little of it lies on the ridges.
    if (young.some(y => Math.hypot(y.x - x, y.z - z) < r + y.wide * 1.2) || edge(x, z, r) || !low && seed(i * 9.7) > .2 || low && far < .95) continue;
    const high = far < .86 ? REST.boss * WIDE * TALL : low ? FLOOR : TOP;
    b.add(rough(new T.IcosahedronGeometry(r, 0), .22, i), look.grain[grains % 4], put(x, high + r * .4, z, i, i * 2, 0, 1, .8, 1.15));
    grains++;
  }
  // The other side, the one that lay up toward the light: algae, and nothing to count.
  for (let i = 0; i < 15; i++) { const a = i * 2.39996 + .3, far = .75 + 1.02 * Math.sqrt(seed(i * 2.3 + 6)), size = .09 + .16 * seed(i * 5.9 + 1); algaePatch(b, put(Math.cos(a) * far, -.003 * (1 + i % 5), Math.sin(a) * far, Math.PI), size, i + 3); }
  for (let i = 0; i < 40; i++) { const a = i * 2.39996 + 2, far = .65 + 1.2 * Math.sqrt(seed(i * 3.7)), size = .012 + .02 * seed(i * 6.1); b.add(rough(new T.IcosahedronGeometry(size, 0), .22, i), look.grain[i % 4], put(Math.cos(a) * far, -size * .4, Math.sin(a) * far, i)); }
  const still = round.geometry(), things = b.geometry(), shade = dark.geometry(), corals = youngCorals(young);

  // ---- How it is drawn: under a hand's breadth of clear water, in the net of the sun ----
  const clock = { value: 0 }, opens = { value: young.map(() => 0) }, at = { value: new T.Vector3() }, by = { value: GLASS.low }, size = { value: GLASS.size };
  // `inside`: the second time, set larger about the middle of the glass and cut round.
  const drawn = (inside, alive) => {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, { clock, opens, glassAt: at, glassBy: by, glassSize: size });
      s.vertexShader = `uniform float clock, glassBy, opens[${young.length}]; uniform vec3 glassAt; varying vec3 lies; varying vec2 seen;
        ${alive ? "attribute vec3 shut; attribute float tip, salt, who;" : ""}\n${s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position;
        ${alive ? `float far = opens[int(who + .5)], wide = clamp(far * 1.35 - .35 * fract(salt * .37), 0., 1.); wide = wide * wide * (3. - 2. * wide);
        transformed = mix(shut, position, wide);
        // The arms go with the water, each a little after its neighbour.
        transformed += tip * wide * .13 * vec3(sin(clock * 1.5 + salt * 1.7), .35 * sin(clock * 1.1 + salt), cos(clock * 1.25 + salt * 2.3));` : ""}
        lies = transformed; seen = vec2(0.);
        ${inside ? `vec3 off = (transformed - glassAt) * glassBy;
        seen = vec2(off.x, off.y * ${cp.toFixed(5)} - off.z * ${sp.toFixed(5)}); transformed = glassAt + off;` : ""}`)
        .replace("#include <project_vertex>", `#include <project_vertex>${inside ? "\ngl_Position.z -= .5;" : ""}`)}`;
      s.fragmentShader = `uniform float clock, glassSize; varying vec3 lies; varying vec2 seen;\n${s.fragmentShader.replace("#include <opaque_fragment>", `
        ${inside ? "float out_ = length(seen) / glassSize; if (out_ > 1.) discard;" : ""}
        vec2 q = lies.xz * 1.9; float net = sin(q.x * 1.7 + sin(q.y * 1.5 + clock * .6)) + sin(q.y * 1.9 + sin(q.x * 1.6 - clock * .45));
        outgoingLight *= 1. + .13 * (smoothstep(1.2, 1.9, net) - .2) * (1. - smoothstep(${(BOWL - .1).toFixed(2)}, ${BOWL.toFixed(2)}, length(lies.xz)));
        ${inside ? `outgoingLight = mix(outgoingLight, ${glsl(look.edge)}, .5 * smoothstep(.8, 1.02, out_));` : ""}
        #include <opaque_fragment>`)}`;
    };
    material.customProgramCacheKey = () => `lens ${inside} ${alive} ${young.length}`;
    return material;
  };
  // To the eye the rest can be turned about its own middle; in the glass it is only ever seen when it lies.
  const near = new T.Group(), node = new T.Group(), rest = new T.Group(), under = new T.Group(), MID = REST.leg * WIDE * TALL / 2;
  rest.position.y = -MID;
  node.add(rest);
  for (const [geometry, home] of [[still, scene], [shade, under], [things, rest], [corals, rest]]) for (const inside of [false, true]) { const mesh = new T.Mesh(geometry, drawn(inside, geometry === corals)); mesh.frustumCulled = false; if (inside && geometry === shade) mesh.position.set(.12, 0, .16); (inside ? near : home).add(mesh); }
  scene.add(near, node, under);

  // ---- The glass itself: it faces us, over everything ----
  const glass = new T.Group(), toUs = new T.Vector3(0, sp, cp), R = GLASS.size, wood = pieces();
  wood.add(new T.TorusGeometry(R + .035, .06, 10, 56), look.rim).add(new T.TorusGeometry(R + .01, .022, 6, 56), look.rimLight, put(0, 0, .055));
  const grip = pieces().add(new T.CylinderGeometry(.055, .05, .2, 10).rotateZ(-Math.PI / 2), look.rimLight, put(R + .16, 0, 0)).add(new T.CapsuleGeometry(.1, .62, 5, 12).rotateZ(-Math.PI / 2), look.grip, put(R + .62, 0, 0)).add(new T.CapsuleGeometry(.03, .5, 4, 8).rotateZ(-Math.PI / 2), look.gripLight, put(R + .6, .045, .08));
  const handle = grip.mesh();
  glass.add(wood.mesh(), handle);
  const shine = new T.Shape();
  shine.absarc(0, 0, R * .86, 2, 2.75, false);
  shine.absarc(0, 0, R * .74, 2.7, 2.06, true);
  const gleam = new T.Mesh(new T.ShapeGeometry(shine, 16), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .55, depthWrite: false }));
  const spark = new T.Mesh(new T.CircleGeometry(.03, 12), gleam.material);
  spark.position.set(Math.cos(1.86) * R * .8, Math.sin(1.86) * R * .8, .02);
  gleam.position.z = .02;
  glass.add(gleam, spark);
  glass.rotation.x = -(Math.PI / 2 - (Math.PI / 2 - PITCH));
  // What the glass shows lies nearer than all else: the glass is drawn after it, on a depth wiped clean.
  for (const m of glass.children) m.renderOrder = 5;
  glass.children[0].onBeforeRender = renderer => renderer.clearDepth();
  glass.children.forEach(m => { m.frustumCulled = false; });
  scene.add(glass);
  const cast = new T.Mesh(new T.RingGeometry(R - .05, R + .12, 48), new T.MeshBasicMaterial({ color: look.shade, transparent: true, opacity: .28, depthWrite: false }));
  cast.rotation.x = glass.rotation.x;
  scene.add(cast);

  // ---- Marks: a soft halo that breathes over the next one when the search takes long, a ring round each that is found ----
  const soft = (hex, inner, outer) => new T.Mesh(new T.RingGeometry(inner, outer, 40), new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  const halo = soft(look.halo, .12, .19), rings = young.map(() => soft(look.found, .15, .185));
  for (const m of [halo, ...rings]) { m.rotation.x = glass.rotation.x; m.renderOrder = 2; scene.add(m); }
  rings.forEach((m, i) => m.position.set(young[i].x, FLOOR + .05, young[i].z));
  const numbers = young.map(() => { const n = stage.el("output", "hands-number good"); n.hidden = true; return n; });
  const sparks = bits(scene, paint.foam, 40, .028), motes = bits(scene, look.halo, 24, .018, new T.IcosahedronGeometry(1, 0));
  sparks.mesh.renderOrder = 9;

  // ---- The notebook beside the bowl: the rest drawn in pencil, and each young coral that is found is put in where it sits ----
  const book = new T.Group(), leaf = pieces(), pencil = colour(look.pencil).lerp(colour(look.page), .35).getHex(), MAP = .3;
  const flat = (g, tint, x, y, z, turn = 0) => leaf.add(g.rotateX(-Math.PI / 2), tint, put(x, y, z, 0, turn, 0)), stroke = (x0, z0, x1, z1, w = .016) => flat(new T.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), w), pencil, (x0 + x1) / 2, .05, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
  flat(new T.PlaneGeometry(3.02, 1.86), colour(look.table).lerp(colour(look.tableLine), .85).getHex(), .07, .004, .09);
  leaf.add(new T.BoxGeometry(3, .02, 1.84), look.cover, put(0, .02, 0));
  for (const s of [-1, 1]) flat(new T.PlaneGeometry(1.42, 1.72), look.page, s * .72, .036, 0);
  flat(new T.PlaneGeometry(.05, 1.72), look.leaf, 0, .04, 0);
  for (const r of [WIDE, REST.inner * WIDE, .19 * WIDE]) flat(new T.RingGeometry(r * MAP - .008, r * MAP + .008, 40), pencil, -.72, .05, 0);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const a = (i + .5) * Math.PI / 4, off = s * REST.wide * WIDE / 2 * MAP, at = far => [-.72 + Math.cos(a) * far - Math.sin(a) * off, Math.sin(a) * far + Math.cos(a) * off]; stroke(...at(REST.inner * WIDE * MAP), ...at(WIDE * MAP * .99), .012); }
  // Lines for the words to come, and the pencil.
  for (let i = 0; i < 4; i++) stroke(.2, -.48 + i * .3, i === 3 ? .8 : 1.24, -.48 + i * .3, .012);
  leaf.add(new T.CylinderGeometry(.05, .05, 1.05, 7).rotateZ(Math.PI / 2), look.rim, put(.78, .11, .62, 0, .2, 0)).add(new T.ConeGeometry(.05, .15, 7).rotateZ(-Math.PI / 2), look.grain[0], put(.78 + .588, .11, .62 - .119, 0, .2, 0)).add(new T.ConeGeometry(.02, .06, 6).rotateZ(-Math.PI / 2), look.pencil, put(.78 + .634, .11, .62 - .128, 0, .2, 0));
  const dots = young.map((y, i) => { const m = new T.Mesh(new T.CircleGeometry(.062, 18).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: look.young[i % 3].flesh })); m.position.set(-.72 + y.x * MAP, .06, y.z * MAP); m.scale.setScalar(.001); book.add(m); return m; });
  book.add(leaf.mesh());
  scene.add(book);

  // ---- The work ----
  const search = newSearch(count, { x: -.92, z: -1.14 }), over = newTurn(), drawnBy = { x: 0, y: 0 };
  let step = "turn", age = 0, held = false, let_ = false, sent = false, landed = 0, foundAt = -9, lean = 0, shown = 0, said = 0, moteAt = 0;
  const flatAt = (x, y) => stage.onto(x, y, "y", FLOOR), px = (x, y, z) => stage.project(x, y, z);
  // The grip's middle, from the middle of the glass, on the screen's own plane and on the floor of the grooves.
  const gripAt = () => ({ x: Math.cos(handle.rotation.z) * (R + .62), y: Math.sin(handle.rotation.z) * (R + .62) });
  const lensOnScreen = () => px(search.x, FLOOR, search.z);
  const game = {
    take(hand) {
      if (step === "done") { if (age > 1.4) age = Math.max(age, 9); return; }
      if (step === "turn") { held = true; stage.cue("grab"); return; }
      // A tap on the glass itself leaves it where it is; a tap on the rest brings it there.
      const p = flatAt(hand.x, hand.y), c = lensOnScreen(), g = gripAt(), hx = c.x + g.x * stage.unit, hy = c.y - g.y * stage.unit;
      held = true;
      // Taken by the glass or by its grip it keeps its place under the finger; from elsewhere its grip comes to the finger.
      const onGlass = Math.hypot(hand.x - c.x, hand.y - c.y) < (R + .1) * stage.unit, onGrip = Math.hypot(hand.x - hx, hand.y - hy) < Math.max(44, .5 * stage.unit);
      game.on = onGlass || onGrip;
      if (game.on) searchTake(search, p);
      else { search.off.x = -g.x * .8; search.off.z = g.y * .8 / sp; game.wait = { x: hand.x, y: hand.y }; }
      stage.cue("grab");
    },
    move(hand, dx = 0, dy = 0) { if (step === "turn") { drawnBy.x += dx / stage.unit; drawnBy.y -= dy / stage.unit; } else if (held) { if (game.wait && Math.hypot(hand.x - game.wait.x, hand.y - game.wait.y) < 8) return; game.wait = null; searchTo(search, flatAt(hand.x, hand.y)); } },
    drop() { if (held) { held = false; let_ = true; game.wait = null; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps, to: hand.tapAt && !game.on ? flatAt(hand.tapAt.x, hand.tapAt.y) : null }, calm = reduced ? 0 : 1;
      let_ = false;
      age += dt;
      clock.value = time;
      const wasOn = search.on, x0 = search.x;
      if (step === "turn") {
        const was = over.share, there = turnStep(over, { ...touch, dx: held ? drawnBy.x : 0, dy: held ? drawnBy.y : 0 }, dt);
        drawnBy.x = drawnBy.y = 0;
        if (over.go && !game.gone) { game.gone = true; stage.hint(null); stage.audio.noise(.4, .09, 620); stage.audio.tone(210, 320, .34, .06); }
        if (was < .5 && over.share >= .5 && calm) for (const x of [-1.2, 0, 1.2]) sparks.throw({ x, y: 1.4, z: .4 }, { n: 5, out: .5, up: .5, fall: .2, life: 1, spread: .4 });
        if (there) {
          stage.audio.tone(760, 640, .07, .08); stage.audio.tone(210, 150, .16, .13); stage.audio.noise(.12, .08, 1200);
          stage.cue([90, 60, .01, .001], .5);
          step = "look"; age = 0; held = let_ = false; landed = 1;
          search.x = 2.3; search.z = 3.2;
          stage.say(words.look);
          if (!again) stage.hint(from, () => { const f = from(); return { x: f.x + .75 * stage.unit, y: f.y - .5 * stage.unit }; });
        }
      } else
      if (step === "look") {
        // A finger that only rests somewhere brings the glass there.
        if (game.wait && age > .2 && hand.held && (game.wait.age = (game.wait.age ?? 0) + dt) > .16) { game.wait = null; searchTo(search, flatAt(hand.x, hand.y)); }
        const found = searchStep(search, touch, dt);
        if (search.on >= 0 && wasOn < 0) { stage.cue("taut"); stage.audio.tone(520, 640, .16, .05); }
        if (found >= 0) {
          const n = search.found.length, y = young[found];
          foundAt = time;
          for (const [i, f] of [392, 494, 587].entries()) stage.audio.tone(f * 1.122 ** ((n - 1) * 2), f * 1.122 ** ((n - 1) * 2), .34, .09, i * .1);
          stage.cue([90, 60, .01, .001], .7);
          sparks.throw({ x: search.x, y: 2.4, z: search.z - .2 }, { n: 12, out: .8, up: .1, fall: .1, life: 1, spread: .5 });
          numbers[found].textContent = n;
          numbers[found].hidden = false;
          rings[found].userData.on = true;
          if (n >= count) { step = "done"; age = 0; held = false; stage.hint(null); stage.say(words.done(n), true); }
          else { stage.say(words.more(n), true); said = time + 2.6; if (n === 1) stage.hint(null); }
          y.found = true;
        }
        if (said && time > said) { said = 0; stage.say(words.look); }
        if (!said && search.quiet > GLASS.quiet * 1.6 && shown < 1) { shown = 1; stage.say(words.still); }
        if (search.quiet < 1) shown = 0;
      } else {
        searchStep(search, { held: false, let: false, moved: 0, taps: 0, to: null }, dt);
        if (!sent && age > 4.4) { sent = true; onDone?.({ polyps: count }); }
      }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      // Turned the way the finger draws it: across about the screen's upright, up or down about its level, lifted so that its edge clears the bowl.
      landed = Math.max(0, landed - dt * 2.6);
      const angle = Math.PI * (1 - over.share), way = over.way ?? { x: 1, y: 0 }, up = Math.sin(angle);
      if (way.y) node.rotation.set(angle * way.y, angle, 0); else node.rotation.set(0, 0, angle * way.x);
      node.position.set(0, MID + up * 1.5 + .06 * Math.sin(Math.PI * landed) * calm, 0);
      under.position.set(.12 + .5 * up, 0, .16 + .3 * up);
      under.scale.set(way.y ? 1 : mix(1, .3, up ** 2), 1, way.y ? mix(1, .3, up ** 2) : 1);
      near.visible = glass.visible = cast.visible = gleam.visible = step !== "turn";
      at.value.set(search.x, FLOOR, search.z);
      by.value = search.by;
      young.forEach((y, i) => {
        // Drawn in until the glass has lain over it a moment, then open, and open it stays.
        const want = y.found ? 1 : search.on === i ? clamp((search.stay - .18) / .55, 0, 1) : 0;
        opens.value[i] = mix(opens.value[i], want, toward(want > opens.value[i] ? 3.2 : 2, dt));
        const ring = rings[i], dot = dots[i];
        dot.scale.setScalar(Math.max(.001, y.found ? mix(dot.scale.x, 1, toward(7, dt)) : 0));
        ring.material.opacity = mix(ring.material.opacity, ring.userData.on && Math.hypot(y.x - search.x, y.z - search.z) > .62 ? .95 : 0, toward(9, dt));
        if (!numbers[i].hidden) {
          const under_ = Math.hypot(y.x - search.x, y.z - search.z) < .5, p = px(y.x, FLOOR, y.z), c = lensOnScreen(), h = numbers[i].offsetHeight, w = numbers[i].offsetWidth;
          // Beside the glass while it is over this one, else beside the ring.
          const nx = under_ ? c.x - (R * .74) * stage.unit - w / 2 : p.x + .2 * stage.unit, ny = under_ ? c.y - R * .74 * stage.unit - h / 2 : p.y - .16 * stage.unit - h;
          game.places ??= [];
          const q = game.places[i] ??= { x: nx, y: ny };
          q.x = mix(q.x, nx, toward(11, dt)); q.y = mix(q.y, ny, toward(11, dt));
          numbers[i].style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
        }
      });
      const next = nextYoung(search), late = step === "look" && next >= 0 ? smooth((search.quiet - GLASS.quiet) / 2) : 0;
      if (next >= 0) halo.position.set(young[next].x, FLOOR + .05, young[next].z);
      halo.material.opacity = late * (.5 + .3 * Math.sin(time * 2.2));
      halo.scale.setScalar(1 + .16 * Math.sin(time * 2.2) * calm);
      lean = mix(lean, clamp((search.x - x0) / Math.max(dt, .004) * .03, -.1, .1), toward(8, dt));
      handle.rotation.z = turnNow() + lean * calm;
      glass.position.set(search.x, FLOOR, search.z).addScaledVector(toUs, 22);
      cast.position.set(search.x + .1, FLOOR, search.z + .16).addScaledVector(toUs, 4);
      const pop = clamp((time - foundAt) / .5, 0, 1);
      glass.scale.setScalar(1 + .05 * Math.sin(Math.PI * pop) * calm);
      size.value = GLASS.size * glass.scale.x;
      moteAt -= dt;
      if (moteAt < 0 && calm) { moteAt = .7; motes.throw({ x: (Math.random() - .5) * 3.6, y: 1.2, z: (Math.random() - .5) * 3.6 }, { n: 1, out: .1, up: .06, fall: -.01, life: 3.5, spread: .1 }); }
      sparks.step(dt);
      motes.step(dt);
    },
  };
  const turnNow = () => lying() ? -.42 : -1.02;
  handle.rotation.z = turnNow();
  stage.onSize = (width, height) => {
    const lying = width >= height;
    // The notebook lies where there is room: below the bowl, or to its right.
    book.position.set(lying ? 4.1 : 0, 0, lying ? .3 : 4.02);
    book.rotation.y = lying ? -.1 : .04;
    book.scale.setScalar(lying ? .74 : 1);
    lying ? stage.look(.7, 0, 0, 6.4, 4.1, true) : stage.look(0, 0, .52, 4.36, 7.6, true);
  };
  const from = () => { const c = lensOnScreen(), g = gripAt(); return { x: c.x + g.x * stage.unit, y: c.y - g.y * stage.unit }; }, middle = x => () => px(x, .5, .1);
  stage.play(game);
  stage.say(words.turn);
  if (!again) stage.hint(middle(-.9), middle(1));
  return { close: stage.close, stage, get state() {
    if (step === "turn") return { step, turn: over.share, held, age, found: [], on: -1, by: 1, moving: over.go, at: middle(-.9)(), to: middle(1)() };
    const c = lensOnScreen(), g = gripAt(), next = nextYoung(search), goal = next >= 0 ? px(young[next].x, FLOOR, young[next].z) : c;
    const a = { x: c.x + g.x * stage.unit, y: c.y - g.y * stage.unit };
    return { step, turn: search.found.length, held, age, found: [...search.found], on: search.on, by: search.by, moving: step === "done", lens: c, goal, at: a, to: { x: a.x + goal.x - c.x, y: a.y + goal.y - c.y } };
  } };
}
