// The big work of the second chapter: a piece of the stone wall that the storm threw down is built again, seen cut
// across. Three big stones go to the bottom, Nagi carrying the other side; three middle ones are turned until they fit
// their gaps; small ones fill the chinks; and the top is pressed flat. A stone in the wrong gap rocks and rolls back.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid68";
import { LOOK, bits, colour, pieces, put, stone as pebble } from "./yaeyama-hands-shapes.mjs?v=kid68";
import { carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, pinStep, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid68";
import { PHASES, ROCK, TURN, WALL, WEIGHT, lies, newTurn, proud, rockAt, wrongGap } from "./yaeyama2-hands-rules.mjs?v=kid68";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid68";
import { loadLife } from "./yaeyama-life.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";

const words = {
  big: "큰 돌을 아래에 놓아요.", mid: "중간 돌을 그 위에 올려요.", turn: "틈에 맞게 돌려요.", small: "작은 돌로 틈을 메워요.",
  lay: "꼭대기 돌은 나기가 올려요.", top: "꼭대기를 꾹꾹 눌러요.", wrong: "여기에는 맞지 않아요.", done: "돌담을 다 쌓았어요!",
};
// A stone in the hand is held before the wall's face, so that it never goes through the ones that are in.
const HELD = .95, WALK_BACK = 1.15, THICK = { big: .92, mid: .8, small: .66, top: .8 };
// Where the stones wait on the sand: under the wall on a tall screen, on both sides of it on a wide one. [x, z]
const BEDS = {
  tall: { big: [[1.42, 2.7], [-1.42, 2.75], [0, 3.05]], mid: [[.1, 2.3], [1.45, 2.5], [-1.35, 2.55]], small: [[.55, 2.1], [-1.5, 2.2], [1.6, 2.25], [-.5, 2.15]] },
  wide: { big: [[3.05, .5], [-3.05, .4], [3.95, 1.7]], mid: [[-3.1, .7], [3.05, .5], [3.6, 1.7]], small: [[2.95, .7], [-2.9, .7], [3.65, 1.3], [-3.5, 1.4]] },
};

// One stone of the wall: its outline is the gap's own, with broad worn faces toward us.
function rock(look, thick, salt) {
  const ring = [], at = [], tint = [], base = colour(LOOK.wall.stones[salt % 4]);
  look.shape.forEach(([x, y], i) => {
    const [nx, ny] = look.shape[(i + 1) % look.shape.length], u = .36 + .28 * seed(salt * 7 + i);
    ring.push([x, y], [mix(x, nx, u) * (.985 - .03 * seed(salt + i * 3)), mix(y, ny, u) * (.985 - .03 * seed(salt + i * 3))]);
  });
  const n = ring.length, layer = (z, inset, rough) => ring.map(([x, y], i) => { const k = 1 - inset - rough * seed(salt * 13 + i * 2.7 + z); return [x * k, y * k, z * thick + .05 * (seed(salt * 3 + i + z * 9) - .5)]; });
  const layers = [layer(-.5, .2, .1), layer(-.24, .02, .02), layer(.16, .02, .02), layer(.4, .13, .1)];
  // One broad worn face looks at us, a little off the middle, with a slope to it from every side.
  const off = [(seed(salt * 5) - .5) * .16 * look.size, (seed(salt * 9) - .35) * .16 * look.size], tail = [0, 0, -.52 * thick];
  const front = look.shape.map(([x, y], i) => { const k = .5 + .22 * seed(salt * 11 + i * 1.7); return [x * k + off[0], y * k + off[1], (.5 + .05 * (x * (seed(salt * 2) - .5) + y * (seed(salt * 4) - .5)) / look.size) * thick]; });
  const face = (p, q, r, k) => { at.push(...p, ...q, ...r); const shade = .95 + .1 * seed(salt * 17 + k * 1.9); for (let i = 0; i < 3; i++) tint.push(base.r * shade, base.g * shade, base.b * shade); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let l = 0; l < 3; l++) { face(layers[l][i], layers[l][j], layers[l + 1][j], i * 9 + l); face(layers[l][i], layers[l + 1][j], layers[l + 1][i], i * 9 + l); }
    face(layers[0][j], layers[0][i], tail, 140 + i);
  }
  front.forEach((here, i) => {
    const next = front[(i + 1) % front.length], [a, b, c] = [2 * i, 2 * i + 1, (2 * i + 2) % n].map(k => layers[3][k]);
    face(a, b, here, 90 + i);
    face(b, c, next, 90 + i);
    face(b, next, here, 90 + i);
    if (i && i < front.length - 1) face(front[0], here, next, 80);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
}
// The gap a stone belongs in: a soft hollow with a bright edge, drawn over whatever is carried before it.
function gap(look) {
  const shape = new T.Shape(look.shape.map(([x, y]) => new T.Vector2(x * .95, y * .95))), group = new T.Group();
  const fill = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color: LOOK.wall.gap, transparent: true, opacity: .3, depthWrite: false }));
  const edge = new T.Shape(shape.getPoints()), wide = .035;
  edge.holes.push(new T.Path(look.shape.map(([x, y]) => { const far = Math.hypot(x, y), k = .95 - wide / far * 1.3; return new T.Vector2(x * k, y * k); })));
  const rim = new T.Mesh(new T.ShapeGeometry(edge), new T.MeshBasicMaterial({ color: LOOK.wall.ring, transparent: true, opacity: .8, depthWrite: false, depthTest: false }));
  fill.renderOrder = 1;
  rim.renderOrder = 5;
  group.add(fill, rim);
  group.position.set(look.x, look.y, .02);
  group.visible = false;
  return { group, fill, rim, glow: 0 };
}

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "무너진 돌담 쌓기", reduced, onLeave, audio, pitch: .46, fov: 24 });
  const { scene } = stage, look = LOOK.wall;
  if (stage.closed) return { close() {} };
  const make = await loadLife(["nagi"]);
  if (stage.closed) return { close() {} };
  scene.background = colour(look.sky);
  stage.light(look.light, look.bounce, look.sun, [-4, 6, 6]);

  // ---- The flat at low water: sand with ripples and thin water, the sea far out, the wall going on behind the break ----
  const land = pieces(), flat = (z0, z1, tint, y = 0) => land.add(new T.PlaneGeometry(90, z0 - z1, 1, 1).rotateX(-Math.PI / 2), tint, put(0, y, (z0 + z1) / 2));
  land.add(new T.PlaneGeometry(40, 26, 80, 40).rotateX(-Math.PI / 2), (p, c) => c.set(look.sand).lerp(colour(look.wet), .5 + .32 * Math.sin(p.z * 3.1 + .7 * Math.sin(p.x * .9)) + .18 * (seed(Math.round(p.x * 2) + Math.round(p.z * 3) * 17) - .5)), put(0, 0, -4));
  land.add(new T.PlaneGeometry(90, 60, 1, 24).rotateX(-Math.PI / 2), (p, c) => { const d = clamp((-p.z - 13) / 34, 0, 1); return d < .3 ? c.set(look.sea[0]).lerp(colour(look.sea[1]), d / .3) : c.set(look.sea[1]).lerp(colour(look.sea[2]), (d - .3) / .7); }, put(0, .02, -43.2));
  flat(-13.1, -13.35, look.ring, .03);
  // Water left standing in the low places.
  for (const [x, z, w, d] of [[-3.4, -3.6, 1.7, .5], [3.6, -5.4, 2.4, .7], [-5.2, .6, 1.3, .4], [4.9, 1.2, 1.1, .36], [-2.6, 4.7, 1.5, .34], [2.9, 5.2, 1.2, .3], [-6.5, -8, 3, .8]])
    land.add(new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2), look.shine, put(x, .012, z, 0, 0, 0, w, 1, d));
  const old = pieces();
  // The part that held: the same section, one stone behind another, bending away to the right.
  for (let s = 0; s < 26; s++) {
    const far = s * .62, turn = far * .045, cx = Math.sin(turn) * far * .9 + .2, cz = -3.5 - far * Math.cos(turn), n = 11;
    for (let i = 0; i < n; i++) {
      const k = s * 20 + i, row = i < 4 ? 0 : i < 8 ? 1 : 2, x = ((i - [1.5, 5.5, 9][row]) / [4, 4, 3][row] + .12 * (seed(k * 1.7) - .5)) * [3.9, 2.9, 1.8][row];
      pebble(old, cx + x, [.3, .95, 1.6][row] + .12 * seed(k), cz + .4 * seed(k * 3.1), [1, .9, .74][row], [look.stones[1], look.stones[3], look.far, look.stones[0]], k, .78);
    }
  }
  // Small rubble the storm left about.
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 2.9 + 3.2 * seed(i * 1.9); pebble(old, Math.cos(a) * r * 1.2, .03, 1.2 + Math.sin(a) * r * .9, .09 + .14 * seed(i * 5.3), look.stones, i, .6); }
  scene.add(land.mesh(), old.mesh());
  const haze = new T.Mesh(new T.PlaneGeometry(120, 30, 1, 6), new T.MeshBasicMaterial({ vertexColors: true, depthWrite: false })), high = colour(look.skyHigh), paleSky = colour(look.sky), tints = [];
  for (let i = 0; i < haze.geometry.attributes.position.count; i++) { const c = paleSky.clone().lerp(high, smooth((haze.geometry.attributes.position.getY(i) + 15) / 22)); tints.push(c.r, c.g, c.b); }
  haze.geometry.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  haze.position.set(0, 15, -73);
  haze.renderOrder = -1;
  scene.add(haze);

  // ---- The stones and their gaps ----
  const matt = new T.MeshLambertMaterial({ vertexColors: true });
  const stones = WALL.map((look, i) => {
    const node = new T.Mesh(rock(look, THICK[look.kind], i + 1), matt), hollow = gap(look);
    node.visible = false;
    scene.add(node, hollow.group);
    return { look, node, hollow, state: "away", angle: look.turned, tilt: 0, age: 0, bed: { x: 0, y: 0, z: 0 }, from: null, carry: null, up: false, hop: 0, tries: 0, at: node.position };
  });
  const of = kind => stones.filter(s => s.look.kind === kind);
  // The whole of the wall as it will be, very faint: broad below, narrow above.
  const whole = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-2.12, 0], [2.12, 0], [1.02, 2.32], [-1.06, 2.32]].map(p => new T.Vector2(...p)))), new T.MeshBasicMaterial({ color: look.gap, transparent: true, opacity: .1, depthWrite: false }));
  whole.position.z = -.5;
  scene.add(whole);
  const under = new T.InstancedMesh(new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: look.shade, transparent: true, opacity: .34, depthWrite: false }), stones.length + 2), dummy = new T.Object3D();
  under.frustumCulled = false;
  scene.add(under);
  const dust = bits(scene, look.dust, 60, .075, new T.IcosahedronGeometry(1, 0)), sparks = bits(scene, paint.foam, 30, .04);

  // ---- Nagi, who carries the other side of the big ones and watches the rest ----
  const nagi = make("nagi"), bones = nagi.userData.bones, wish = { x: 1.25, z: -1.35, bend: 0, face: 0 }, body = { ...wish }, reach = [0, 0];
  nagi.scale.setScalar(2.62 / nagi.userData.height);
  scene.add(nagi);
  const p0 = new T.Vector3(), p1 = new T.Vector3(), way = new T.Vector3(), turnBy = new T.Quaternion(), above = new T.Quaternion(), own = new T.Quaternion(), sideways = new T.Vector3(1, 0, 0);
  // Turns a bone in the world by `q`, keeping what hangs on it.
  function turnBone(bone, q) {
    bone.getWorldQuaternion(own).premultiply(q);
    bone.quaternion.copy(bone.parent.getWorldQuaternion(above).invert().multiply(own));
    bone.updateMatrixWorld(true);
  }
  function aimBone(bone, child, goal, share) {
    bone.getWorldPosition(p0);
    child.getWorldPosition(p1).sub(p0).normalize();
    way.copy(goal).sub(p0).normalize();
    turnBone(bone, turnBy.setFromUnitVectors(p1, way.lerp(p1, 1 - share).normalize()));
  }

  // ---- The work ----
  let phase = -1, step = "", age = 0, active = null, held = false, let_ = false, sent = false, pins = null, help = null, pressing = -1, saidAt = 0, lever = null, laid = 0;
  const plane = (x, y, z) => stage.along({ x, y, z }, "z", HELD), px = (x, y, z) => stage.project(x, y, z);
  const wide = () => stage.size.width >= stage.size.height;
  const waiting = () => of(PHASES[phase]).filter(s => !["in", "set"].includes(s.state));
  const weight = s => WEIGHT[s.look.kind];
  // Where a stone lies on the sand, and that place as the hand's plane shows it.
  function bedOf(s, x, z) { s.bed = { x, y: lies(s.look) - .02, z }; }
  function home(s) { const [x, z] = BEDS[wide() ? "wide" : "tall"][s.look.kind][s.look.place]; bedOf(s, x, z); }
  function rest(s) { const p = plane(s.bed.x, s.bed.y, s.bed.z); for (const at of [s.carry.rest, s.carry.raw, s.carry]) { at.x = p.x; at.y = p.y; } }
  function goals(s) { const p = plane(s.look.x, s.look.y, 0); s.carry.goal.x = p.x; s.carry.goal.y = p.y; }
  function newHand(s, help) {
    const p = plane(s.bed.x, s.bed.y, s.bed.z), g = plane(s.look.x, s.look.y, 0);
    s.carry = newCarry(p, g, Math.max(weight(s).near, 34 / stage.unit));
    if (help) Object.assign(s.carry, { help: help.help, age: help.age });
    // The further the work has come, the sooner a hand that only taps or rubs is helped.
    const known = stones.filter(o => o.state === "in").length;
    s.carry.help.age = Math.max(s.carry.help.age, Math.min(6, 1 + known * .9));
    s.carry.age = Math.max(s.carry.age, Math.min(4.5, known * .6));
    s.up = false;
  }
  function begin(name) {
    step = name;
    age = 0;
    held = false;
    stage.hint(null);
    if (name === "carry") {
      phase++;
      const kind = PHASES[phase], list = of(kind);
      for (const s of list) { home(s); newHand(s); s.state = "bed"; s.node.visible = s.hollow.group.visible = true; s.at.set(s.bed.x, s.bed.y, s.bed.z); s.age = -.12 * s.look.place; s.hop = 1; }
      active = list[0];
      stage.say(words[kind]);
      if (!again) stage.hint(() => px(active.at.x, active.at.y, active.at.z), () => px(active.look.x, active.look.y, 0));
    } else if (name === "turn") {
      active.state = "turn";
      active.carry = newTurn(active.angle);
      active.carry.help.age = 2.4 + active.look.place * 1.8;
      stage.say(words.turn);
      const s = active, way = Math.sign(s.angle), spot = a => { const p = px(s.look.x, s.look.y, HELD / 2), r = Math.max(TURN.arm, s.look.size * stage.unit * .7); return { x: p.x + Math.sin(a) * r, y: p.y - Math.cos(a) * r }; };
      if (!s.look.place && !again) stage.hint(() => spot(-.7 * way), () => spot(.7 * way));
    } else if (name === "lay") {
      phase++;
      laid = 0;
      stage.say(words.lay);
    } else if (name === "top") {
      pins = [0, 0, 0];
      help = newPullHelp();
      stage.say(words.top);
      if (!again) stage.hint(() => px(stones.at(-3).look.x, 2.5, .1), undefined, true);
    } else if (name === "done") {
      stage.say(words.done, true);
      stage.cue("free", .8);
      for (const s of stones) sparks.throw({ x: s.look.x, y: s.look.y, z: .6 }, { n: 2, out: .5, up: .7, fall: .4, life: 1.1, spread: .2 });
    }
  }
  function thud(s, much = 1) {
    const { kind } = s.look, k = { big: 1, mid: .66, small: .36, top: .7 }[kind] * much, floor = s.at.y - lies(s.look, s.angle);
    stage.audio.noise(.1 + .1 * k, .1 + .16 * k, 700 - 340 * k);
    stage.audio.tone(190 - 90 * k, 96 - 42 * k, .12 + .14 * k, .08 + .13 * k);
    stage.cue([90, 60, .01, .001], .15 + .85 * k);
    for (const side of [-1, 1]) dust.throw({ x: s.at.x + side * s.look.size * .5, y: Math.max(.03, floor), z: s.at.z + .3, floor: Math.max(0, floor) - .02 }, { n: Math.round(1 + 6 * k), out: .35 + .5 * k, up: .3 + .5 * k, fall: 1.6, life: .55 + .3 * k, spread: s.look.size * .3, scale: .6 + .6 * k });
    // What lies about it jumps a hair.
    if (!reduced && k > .5) for (const other of stones) if (other !== s && other.state === "in") other.hop = Math.max(other.hop, .35 * k);
  }
  function drop(s) { s.state = "set"; s.age = 0; s.from = { x: s.at.x, y: s.at.y, z: s.at.z, angle: s.angle + s.tilt }; s.tilt = 0; s.hollow.group.visible = false; held = false; }
  function fall(s, roll = 0) { s.state = "fall"; s.age = 0; s.from = { x: s.at.x, y: s.at.y, z: s.at.z, angle: s.angle + s.tilt }; s.tilt = 0; s.roll = roll; s.up = false; }
  // Let go in the air a stone falls straight down before the wall and lies there; only a little of the way is lost.
  function letFall(s) {
    const kind = s.look.kind, [hx, hz] = BEDS[wide() ? "wide" : "tall"][kind][s.look.place], x = mix(s.at.x, hx, .12), low = s.at.y - s.bed.y < .12;
    const z = low ? clamp(s.at.z, 1.15, 3.4) : wide() && Math.abs(x) > 2.9 ? hz : 1.5;
    bedOf(s, x, z);
    rest(s);
    fall(s);
  }
  // The stone the finger means: the one whose middle is nearest, within a thumb's width of it.
  function under_(hand) {
    let best = null, far = Infinity;
    for (const s of waiting()) {
      if (!["bed", "held", "fall"].includes(s.state)) continue;
      const p = px(s.at.x, s.at.y, s.at.z), d = Math.hypot(p.x - hand.x, p.y - hand.y) / Math.max(44, s.look.size * stage.unit * .95);
      if (d < 1 && d < far) { far = d; best = s; }
    }
    return best;
  }
  const handAt = hand => stage.onto(hand.x, hand.y, "z", HELD);
  const topNear = hand => {
    let best = -1, far = Math.max(56, .5 * stage.unit);
    of("top").forEach((s, i) => { const p = px(s.look.x, s.look.y + .2, .2), d = Math.hypot(p.x - hand.x, (p.y - hand.y) * .7); if (pins[i] < 1 && d < far) { far = d; best = i; } });
    return best;
  };
  const game = {
    take(hand) {
      if (step === "carry") {
        const s = under_(hand);
        if (!s) return;
        // Let go and another taken within one frame: the first falls, and is not left in the air.
        if (active !== s && let_) { let_ = false; if (active.state === "held") letFall(active); }
        active = s;
        held = true;
        s.state = "held";
        s.up = true;
        goals(s);
        // A stone lies deeper in the picture than the hand's plane: it is taken where it is seen.
        const p = plane(s.at.x, s.at.y, s.at.z);
        s.carry.x = p.x;
        s.carry.y = p.y;
        carryTake(s.carry, handAt(hand));
        stage.cue("grab");
        if (s.look.kind !== "small") { stage.audio.noise(.16, .08, 420); dust.throw({ x: s.at.x, y: .04, z: s.at.z + .3, floor: 0 }, { n: 4, out: .4, up: .3, fall: 1.4, life: .5, spread: s.look.size * .7, scale: .8 }); }
      } else if (step === "turn") {
        const p = px(active.at.x, active.at.y, active.at.z), dx = hand.x - p.x, dy = hand.y - p.y, far = Math.hypot(dx, dy);
        if (far > Math.max(78, active.look.size * stage.unit * 1.5)) return;
        held = true;
        // Taken at its middle, it turns as if taken by its upper edge.
        lever = far < 30 ? { x: hand.x, y: hand.y + TURN.arm } : { x: hand.x - dx * Math.max(1, TURN.arm / far), y: hand.y - dy * Math.max(1, TURN.arm / far) };
        lever.last = Math.atan2(hand.x - lever.x, lever.y - hand.y);
        lever.sum = 0;
        carryTake(active.carry, { x: 0 });
        stage.cue("grab");
      } else if (step === "top") held = true;
      else if (step === "done" && age > .9) age = Math.max(age, 9);
    },
    move(hand) {
      if (!held) return;
      if (step === "carry") carryTo(active.carry, handAt(hand));
      else if (step === "turn") {
        const now = Math.atan2(hand.x - lever.x, lever.y - hand.y);
        let by = now - lever.last;
        if (by > Math.PI) by -= Math.PI * 2; else if (by < -Math.PI) by += Math.PI * 2;
        lever.last = now;
        // The finger's way round is clockwise on the screen, the stone's angle the other way.
        lever.sum -= by * 180 / Math.PI;
        const c = active.carry;
        carryTo(c, { x: lever.sum });
        // Past the half turn it is nearer from the other side.
        if (Math.abs(c.raw.x) > 200) { const side = -360 * Math.sign(c.raw.x); c.off.x += side; c.raw.x += side; c.x += side; active.angle += side * Math.PI / 180; }
      }
    },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps };
      let_ = false;
      age += dt;
      if (step === "carry") {
        const s = active, c = s.carry;
        if (["bed", "held"].includes(s.state)) {
          goals(s);
          const near = closeness(c), before = c.help.effort, wasLet = touch.let && !hand.taps && Math.hypot(c.raw.x - c.goal.x, c.raw.y - c.goal.y) > c.near;
          if (wasLet) {
            // Over a gap that is another's it tries that one first.
            const free = waiting().filter(o => o !== s).map(o => ({ ...plane(o.look.x, o.look.y, 0), place: o.look.place, stone: o })), other = wrongGap(c, s.look.place, free, c.near);
            touch.let = false;
            if (other >= 0) {
              s.state = "rock";
              s.age = 0;
              s.tries++;
              s.gap = free[other].stone.look;
              s.from = { x: s.at.x, y: s.at.y, z: s.at.z, angle: s.angle + s.tilt };
              stage.say(words.wrong);
              saidAt = time;
            } else letFall(s);
          } else if (touch.let && hand.taps) { s.state = "bed"; s.up = c.rest.x !== c.from.x; }
          if (["bed", "held"].includes(s.state)) {
            const rx = c.rest.x, ry = c.rest.y, there = carryStep(c, touch, dt);
            if (!held && (rx !== c.rest.x || ry !== c.rest.y)) { s.up = true; stage.audio.tone(210, 250, .07, .06); }
            if (there) {
              if (s.look.kind === "mid") { stage.cue("clunk", .3); s.state = "turn"; s.angle += s.tilt; s.tilt = 0; s.hollow.glow = 0; s.tries = 0; begin("turn"); }
              else { drop(s); stage.hint(null); s.next = true; }
            } else if (near <= .15 && closeness(c) > .15 && held) stage.cue("taut");
          }
          if (before > c.help.effort && !held) s.up = true;
        }
        if (saidAt && time - saidAt > 2.2) { saidAt = 0; stage.say(words[PHASES[phase]]); }
      } else if (step === "turn") {
        const s = active, c = s.carry, before = c.x;
        if (carryStep(c, touch, dt)) { s.angle = c.x * Math.PI / 180; drop(s); step = "carry"; stage.hint(null); s.next = true; stage.say(words.mid); }
        else if (held && Math.floor(before / 18) !== Math.floor(c.x / 18)) stage.audio.noise(.05, .07, 900);
      } else if (step === "lay") {
        const list = of("top");
        list.forEach((s, i) => {
          if (s.state === "away" && age > .45 + .5 * i) { s.state = "set"; s.age = 0; s.node.visible = true; s.angle = s.look.turned; s.from = { x: s.look.x * 1.15 + .1, y: 3.35, z: -.35, angle: s.look.turned * 3 }; s.at.set(s.from.x, s.from.y, s.from.z); }
        });
        if (age > 2.35) begin("top");
      } else if (step === "top") {
        pressing = held || hand.taps ? topNear(hand) : -1;
        const before = pressing >= 0 ? pins[pressing] : 0;
        let gone = pinStep(pins, pressing, { held, taps: hand.taps }, dt);
        if (gone < 0 && helpPull(help, dt, pressing < 0 ? hand.moved : 0, pressing < 0 ? hand.taps : 0, true)) { gone = pins.findIndex(p => p < 1); pins[gone] = 1; }
        // Two small knocks on the way down.
        if (gone < 0 && pressing >= 0 && Math.floor(before * 3) !== Math.floor(pins[pressing] * 3)) { stage.audio.noise(.07, .1, 620); stage.cue([170, 130, .06, .06], .3); }
        if (gone >= 0) { thud(of("top")[gone], 1); if (pins.every(p => p >= 1)) begin("done"); else if (!again) { const next = of("top")[pins.findIndex(p => p < 1)]; stage.hint(() => px(next.look.x, 2.5, .1), undefined, true); } }
      } else if (step === "done" && !sent && age > 2.4) { sent = true; onDone?.({ built: true }); }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      const quick = toward(12, dt);
      for (const s of stones) {
        const { look: l, at } = s;
        s.age += dt;
        s.hop = Math.max(0, s.hop - dt * 2.6);
        if (!s.node.visible) continue;
        if (s.state === "bed" && !s.up) {
          at.set(s.bed.x, s.bed.y, s.bed.z);
          s.tilt = mix(s.tilt, 0, quick);
          s.node.scale.setScalar(reduced ? 1 : clamp(s.age * 4 + .3, .001, 1));
        } else if (s.state === "held" || s.state === "bed") {
          const goal = s.carry, k = toward(weight(s).follow, dt), depth = HELD, dx = goal.x - at.x;
          at.x += dx * k;
          at.y += (Math.max(goal.y, lies(l, s.angle) - .3) - at.y) * k;
          at.z += (depth - at.z) * toward(weight(s).follow * .8, dt);
          // The heavy ones hang back and tip away from where they are drawn.
          s.tilt = mix(s.tilt, clamp(dx * .5, -.24, .24) * (l.kind === "small" ? .5 : 1), quick);
          if (l.kind === "small") s.angle = mix(s.angle, l.turned * (1 - smooth(closeness(s.carry) * 1.6)), quick);
        } else if (s.state === "fall") {
          const high = Math.max(0, s.from.y - s.bed.y), long = Math.max(s.roll ? ROCK.roll : .14, Math.sqrt(high / 7)), u = clamp(s.age / long, 0, 1);
          at.set(mix(s.from.x, s.bed.x, s.roll ? smooth(u) : u), mix(s.from.y, s.bed.y, u * u), mix(s.from.z, s.bed.z, s.roll ? smooth(u) : u));
          s.tilt = 0;
          s.angle = mix(s.from.angle, l.turned + s.roll * Math.PI * 2, smooth(u));
          if (u >= 1) { s.angle = l.turned; s.state = "bed"; s.age = 1; rest(s); if (high > .08) thud(s, .6); }
        } else if (s.state === "rock") {
          const into = smooth(s.age / .22), gapAt = s.gap;
          at.set(mix(s.from.x, gapAt.x, into), mix(s.from.y, gapAt.y + .12, into), mix(s.from.z, .72, into));
          if (s.age - dt < .2 && s.age >= .2) stage.cue("wrong", .2);
          s.tilt = reduced ? 0 : rockAt(s.age - .2);
          if (s.age > ROCK.time + .2) { const saved = s.carry; home(s); newHand(s, saved); fall(s, at.x > s.bed.x ? 1 : -1); s.hollow.glow = 1; }
        } else if (s.state === "turn") {
          at.set(mix(at.x, l.x, quick), mix(at.y, l.y + .05, quick), mix(at.z, .62, quick));
          if (step === "turn") s.angle = s.carry.x * Math.PI / 180;
        } else if (s.state === "set") {
          const long = weight(s).drop, u = clamp(s.age / long, 0, 1), over = smooth(u / .55), down = smooth((u - .5) / .5) ** 2, high = l.kind === "top" ? proud(0, l.place) : 0, lift = l.kind === "small" ? .02 : .14;
          at.set(mix(s.from.x, l.x, over), mix(mix(s.from.y, l.y + lift + high, over), l.y + high, down), mix(s.from.z, 0, over));
          s.angle = mix(s.from.angle, l.kind === "top" ? l.turned : 0, over);
          if (u >= 1) {
            s.state = "in";
            thud(s);
            if (s.next) {
              s.next = false;
              const left = waiting();
              // A quick hand may have the next stone already, or have brought it: that one stays its own.
              if (left.length) { if (active === s) { active = left[0]; newHand(active, active.carry); } }
              else if (!of(PHASES[phase]).some(o => o.state === "set")) begin(PHASES[phase] === "small" ? "lay" : "carry");
            }
          }
        } else if (s.state === "in") {
          const high = l.kind === "top" ? proud(pins?.[l.place] ?? 0, l.place) : 0, press = l.kind === "top" && pressing === l.place && held ? .02 * Math.sin(time * 26) * (reduced ? 0 : 1) : 0;
          at.set(l.x, l.y + high + .03 * Math.sin(Math.PI * clamp(s.hop * 2.6, 0, 1)), 0);
          s.angle = l.kind === "top" ? l.turned * high / proud(0, l.place) : 0;
          s.tilt = press;
        }
        s.node.rotation.z = s.angle + s.tilt;
        const g = s.hollow, now = s === active && (held || s.up);
        if (g.group.visible) {
          g.group.position.z = .02;
          const wanted = g.glow || s.tries > 1, bright = now ? closeness(s.carry) : 0;
          g.rim.material.color.set(wanted || bright > .1 ? look.right : look.ring);
          g.rim.material.opacity = step === "turn" ? (s === active ? .95 : .35) : wanted || bright > .1 ? .8 + .2 * Math.sin(time * 5) : .72;
          g.fill.material.opacity = .26 + .22 * bright;
          g.group.scale.setScalar(1);
        }
      }

      // Shade on the sand, smaller and paler the higher a stone is.
      let count = 0;
      for (const s of stones) {
        if (!s.node.visible || s.state === "in") continue;
        const high = clamp(s.at.y - lies(s.look, s.angle), 0, 2), k = 1 - .35 * high / 2;
        dummy.position.set(s.at.x + .06, .015, s.at.z + .02);
        dummy.scale.set(s.look.size * 1.05 * k, 1, .5 * k * (THICK[s.look.kind] + .1));
        dummy.updateMatrix();
        under.setMatrixAt(count++, dummy.matrix);
      }
      for (const [x, z, w, d] of [[.1, .05, 2.25, .62], [body.x + .05, body.z, .5, .34]]) { dummy.position.set(x, .014, z); dummy.scale.set(w, 1, d); dummy.updateMatrix(); under.setMatrixAt(count++, dummy.matrix); }
      under.count = count;
      under.instanceMatrix.needsUpdate = true;

      // Nagi keeps to the far side of the big stone and holds it as long as it is off the sand.
      const heavy = step === "carry" && active?.look.kind === "big" && (active.state === "held" || active.up || active.state === "set") ? active : null;
      if (heavy) Object.assign(wish, { x: heavy.at.x, z: Math.max(.05, heavy.at.z - .98), bend: 1, face: 0 });
      else Object.assign(wish, { x: wide() ? 1.5 : 1.2, z: -1.3, bend: step === "lay" ? .1 : 0, face: -.35 });
      const back = Math.hypot(wish.x - body.x, wish.z - body.z), go = heavy ? toward(7, dt) : back && Math.min(1, Math.min(WALK_BACK, back * 4) * dt / back);
      // With the stone Nagi keeps up with the hand; the way back is walked sideways, at a tired child's pace.
      for (const key of ["x", "z"]) body[key] = mix(body[key], wish[key], go);
      for (const key of ["bend", "face"]) body[key] = mix(body[key], wish[key], toward(heavy ? 7 : 3.4, dt));
      nagi.position.set(body.x, 0, body.z);
      nagi.rotation.y = body.face;
      const seen = active ? active.at : stones[0].at, look_ = clamp((seen.x - body.x) * .35, -.6, .6);
      nagi.userData.update(dt, { pose: step === "done" ? "wave" : "stand", look: look_ - body.face * .3, nod: step === "done" ? -.2 : heavy ? -.3 : -.1, steps: true });
      reach[0] = mix(reach[0], heavy ? 1 : step === "lay" ? .8 : 0, toward(8, dt));
      if (reach[0] > .01 || body.bend > .02) {
        nagi.updateMatrixWorld(true);
        for (const name of ["spine_01", "spine_02"]) turnBone(bones[name], turnBy.setFromAxisAngle(sideways, .3 * body.bend));
        const thing = heavy ?? of("top").findLast(s => s.node.visible) ?? of("top")[0];
        for (const [side, sign] of [["l", 1], ["r", -1]]) {
          const goal = new T.Vector3(thing.at.x + sign * thing.look.size * .62, thing.at.y + .1, thing.at.z - .25);
          aimBone(bones["upperarm_" + side], bones["lowerarm_" + side], goal, reach[0]);
          aimBone(bones["lowerarm_" + side], bones["hand_" + side], goal, reach[0]);
        }
      }
      dust.step(dt);
      sparks.step(dt);
    },
  };
  stage.onSize = (width, height) => {
    if (width >= height) stage.look(0, .98, 0, 9.4, 4.3, true, .3);
    else stage.look(0, .95, 0, 4.75, 5.4, true, .46);
    if (step === "carry") for (const s of waiting()) if (s.state === "bed" && !s.up) { home(s); newHand(s, s.carry); }
  };
  stage.play(game);
  begin("carry");
  return { close: stage.close, stage, get state() {
    let at = null, to = null, bend = null;
    if (step === "carry" && active) { at = px(active.at.x, active.at.y, active.at.z); to = px(active.look.x, active.look.y, 0); }
    if (step === "turn") { const p = px(active.at.x, active.at.y, active.at.z), r = 52; at = { x: p.x, y: p.y - r }; bend = { x: p.x, y: p.y, r, by: active.carry.x * Math.PI / 180 }; to = { x: p.x + Math.sin(bend.by) * r, y: p.y - Math.cos(bend.by) * r }; }
    if (step === "top") { const s = of("top")[Math.max(0, pins.findIndex(p => p < 1))]; at = to = px(s.look.x, s.look.y + .2, .2); }
    return { step, turn: step === "carry" || step === "turn" ? PHASES[phase] + (active?.look.place ?? "") : 0, moving: ["carry", "turn"].includes(step) && !["bed", "held", "turn"].includes(active.state), held, age, pins, at, to, bend };
  } };
}
