// Before the corals spawn, small ceramic rests are laid out for the young ones to settle on. On the boat's deck the captain
// stacks the middle column, each leg into the hole below; then the frame goes over the side on its rope. The boat is drawn
// along until nothing alive lies under it, and while the hand presses the frame goes down; let go near the bottom, it sits
// down softly. The sea is cut open under the boat, one scene from the deck to the sand.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid71";
import { LOOK, bits, closeCoral, colour, pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid71";
import { carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid71";
import { BED, LOWER, STACK, lowerStep, newLower, newPick, onCoral, pickStep, placeAt, sail } from "./yaeyama4-hands-rules.mjs?v=kid71";
import { LOOK4, REST, reacher, restShape } from "./yaeyama4-hands-shapes.mjs?v=kid71";
import { loadLife } from "./yaeyama-life.mjs?v=kid71";
import { paint } from "./palette.mjs?v=kid71";

const words = {
  stack: "받침의 다리를 구멍에 끼워요.", swing: "틀을 줄에 매달아요.", pick: "좌우로 끌어 빈 자리를 찾아요.", coral: "여기는 산호가 살아요.",
  lower: "꾹 눌러 천천히 내려요.", near: "바닥이 가까워요. 손을 살짝 떼요.", bump: "조금 들어 올렸어요. 다시 살살 내려요.", done: "산호가 찾아올 자리를 놓았어요!",
};
// The frame: three columns of rests on a grid, four posts, a bar across the top. Its foot is its place.
const FRAME = { w: 2.12, h: 1.5, d: .82, foot: .25, r: .33, tall: 1.18, apart: .7 }, LIFT = FRAME.r * REST.boss * FRAME.tall;
// The deck is at y 0, the sea's face at SEA. The water is cut open at CUT, and the frame goes down at SIDE.
const SEA = -.62, CUT = 2.95, SIDE = 2.4, HELD = .9, MAST = -1.42, FOLLOW = .42;
const BEDS = { tall: [[-1.18, 1.36], [-.4, 1.44], [.4, 1.44], [1.18, 1.36]], wide: [[-1.72, .62], [1.72, .62], [-2.45, .5], [2.45, .5]] };
const restAt = i => FRAME.foot + .04 + i * LIFT;

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "산호 받침 놓기", reduced, onLeave, audio, pitch: .42, fov: 24 });
  const { scene } = stage, look = LOOK4.dive, plate = LOOK4.plate, sea = paint.okinawa, wood = paint.dinghy;
  if (stage.closed) return { close() {} };
  const make = await loadLife(["nagi", "cyanea"]);
  if (stage.closed) return { close() {} };
  scene.background = colour(look.sky);
  stage.light(sea.sky, sea.bounce, sea.sun, [-3, 7, 6]);
  const wide = () => stage.size.width >= stage.size.height;

  // ---- The sea cut open: sky, its face far out, the water in depth, the bottom ----
  const plain = (geometry, tint, matrix, more = {}) => { const m = new T.Mesh(pieces().add(geometry, tint, matrix).geometry(), new T.MeshBasicMaterial({ vertexColors: true, ...more })); scene.add(m); return m; };
  const mixed = (list, t) => (p, c) => { const k = clamp(t(p), 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(k)); return c.copy(list[i]).lerp(list[i + 1], k - i); };
  plain(new T.PlaneGeometry(160, 34, 1, 8), mixed([look.sky, look.sky, look.skyHigh].map(colour), p => p.y / 26), put(0, 17 + SEA, -62));
  plain(new T.PlaneGeometry(160, 65, 1, 16).rotateX(-Math.PI / 2), mixed([look.seaNear, look.seaNear, look.seaFar, paint.okinawa.depths[4][1]].map(colour), p => -p.z / 55), put(0, SEA, CUT - 32.5));
  const column = plain(new T.PlaneGeometry(90, 1, 1, 12).translate(0, -.5, 0), mixed([look.top, look.middle, look.low].map(colour), p => -p.y), null);
  column.position.set(0, SEA - .02, -7);
  const line = new T.Mesh(new T.PlaneGeometry(40, .07, 120, 1), new T.MeshBasicMaterial({ color: look.line, transparent: true, opacity: .9 })), wave = line.geometry.attributes.position, flat = Float32Array.from(wave.array);
  line.position.set(0, SEA, CUT + .01);
  scene.add(line);
  // Shafts of light, wide and faint.
  const shafts = pieces();
  for (const [x, w, lean] of [[-3.1, .7, .16], [-1.2, .4, .14], [1.5, .9, .18], [3.6, .5, .15]]) { const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w * 1.1 + lean, -1], [-w * .7 + lean, -1]].map(p => new T.Vector2(...p))); shafts.add(new T.ShapeGeometry(s), look.ray, put(x, 0, x * .01)); }
  const rays = new T.Mesh(shafts.geometry(), new T.MeshBasicMaterial({ color: look.ray, transparent: true, opacity: .13, depthWrite: false }));
  rays.position.set(0, SEA, -3.5);
  scene.add(rays);

  // ---- The bottom: sand, rocks, and the corals that live there. Its depth goes with the screen. ----
  const bottom = new T.Group(), land = pieces(), corals = [];
  land.add(new T.PlaneGeometry(60, 30, 50, 30).rotateX(-Math.PI / 2), (p, c) => c.set(look.bed).lerp(colour(look.bedFar), smooth((1.5 - p.z) / 9)).multiplyScalar(.97 + .05 * Math.sin(p.z * 4 + .8 * Math.sin(p.x * 1.3))), put(0, 0, -1.4));
  const shade = (x, z, w, d) => land.add(new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2), (p, c) => c.set(look.bed).lerp(colour(look.shade), .34), put(x + .1, .012 + .001 * (x + 9), z + .06, 0, 0, 0, w, 1, d));
  const grow = (kind, step, x, z, size, turn = 0) => { const m = closeCoral(kind, LOOK.ramps[kind][step]); m.position.set(x, kind === "mound" ? -.02 : .02, z); m.scale.setScalar(size); m.rotation.y = turn; bottom.add(m); corals.push(m); shade(x, z, size * 1.12, size * .72); };
  // In front, on either side and in the middle: what the frame must not come down on.
  grow("table", 2, -4.15, 1.5, 1.05, .4); grow("branch", 1, -3.75, 2.7, .62, 1.2); grow("mound", 1, 0, 2.1, .62); grow("branch", 2, .12, 3.05, .5, 2.2);
  grow("branch", 1, 4.1, 2.2, .85, .7); grow("mound", 2, 4.6, 3.1, .5, 1);
  // Farther back, only to be seen.
  grow("branch", 2, -2.6, -2.4, .9, 2); grow("mound", 1, -.7, -3.3, 1.05); grow("table", 2, 2.4, -2.9, 1.15, 1); grow("branch", 1, 4.9, -2, 1, .3); grow("mound", 2, -5.2, -1.9, .8);
  for (const [x, z, size, n] of [[-.62, 3.6, .3, 1], [-3.4, 3.7, .34, 2], [3.5, 3.6, .32, 3], [.95, 3.9, .2, 4], [-1.6, -.5, .5, 5], [1.2, -.8, .42, 6], [3.4, .2, .46, 7], [-3.3, .2, .4, 8], [2.7, 4.2, .16, 9], [-2.3, 4.1, .18, 10]]) { stone(land, x, size * .2, z, size, look.rock, n, .7); shade(x, z, size * .75, size * .5); }
  bottom.add(land.mesh());
  scene.add(bottom);
  // Where the frame would sit: its own outline on the sand, green over an empty place, coral red over something alive.
  const spotShape = new T.Shape(), hw = FRAME.w / 2 + .16, hd = FRAME.d / 2 + .16, round = .22;
  spotShape.moveTo(-hw + round, -hd).lineTo(hw - round, -hd).quadraticCurveTo(hw, -hd, hw, -hd + round).lineTo(hw, hd - round).quadraticCurveTo(hw, hd, hw - round, hd).lineTo(-hw + round, hd).quadraticCurveTo(-hw, hd, -hw, hd - round).lineTo(-hw, -hd + round).quadraticCurveTo(-hw, -hd, -hw + round, -hd);
  const rimShape = new T.Shape(spotShape.getPoints(6)); rimShape.holes.push(new T.Path(spotShape.getPoints(6).map(p => new T.Vector2(p.x * .945, p.y * .86))));
  const see = opacity => new T.MeshBasicMaterial({ color: look.good, transparent: true, opacity, depthTest: false, depthWrite: false });
  const spot = new T.Mesh(new T.ShapeGeometry(spotShape, 6).rotateX(-Math.PI / 2), see(.4)), rim = new T.Mesh(new T.ShapeGeometry(rimShape, 6).rotateX(-Math.PI / 2), see(.95));
  spot.renderOrder = 6; rim.renderOrder = 7;
  const mark = new T.Group();
  mark.add(spot, rim);
  mark.position.set(0, .04, SIDE);
  mark.visible = false;
  bottom.add(mark);

  // ---- The boat: a broad flat one, its deck seen from above and its side from the front ----
  const boat = new T.Group(), hull = pieces(), LONG = 3.1, FRONT = 1.86, BACK = -1.7;
  // Planks along the deck.
  for (let i = 0; i < 9; i++) { const d = (FRONT - BACK) / 9; hull.add(new T.BoxGeometry(LONG * 2 - .12, .1, d - .025), (p, c) => c.set(wood.floorboards[i % 4]).multiplyScalar(1.12), put(0, -.05, BACK + d * (i + .5))); }
  const side = new T.Shape([[-LONG, .16], [LONG, .16], [LONG - .1, -.32], [LONG - .62, -1.02], [-LONG + .5, -1.02], [-LONG + .06, -.32]].map(p => new T.Vector2(...p)));
  hull.add(new T.ExtrudeGeometry(side, { depth: .1, bevelEnabled: false }), (p, c) => c.set(p.y < -.55 ? wood.belly : wood.plank), put(0, 0, FRONT));
  hull.add(new T.ExtrudeGeometry(side, { depth: .08, bevelEnabled: false }), wood.inside, put(0, 0, BACK - .08));
  for (const [y, h, tint] of [[.13, .13, wood.railTop], [-.24, .05, wood.lowerPlank], [-.56, .05, wood.lowerPlank]]) hull.add(new T.BoxGeometry(LONG * 2 + (y > 0 ? .1 : -.16 + y * .3), h, y > 0 ? .2 : .04), tint, put(0, y, FRONT + (y > 0 ? .04 : .11)));
  hull.add(new T.BoxGeometry(LONG * 2 + .1, .13, .16), wood.railTop, put(0, .13, BACK - .02));
  for (const s of [-1, 1]) hull.add(new T.BoxGeometry(.14, .16, FRONT - BACK), wood.railTop, put(s * LONG, .13, (FRONT + BACK) / 2));
  // A mast with an arm that turns out over the side; the rope runs over it.
  hull.add(new T.CylinderGeometry(.085, .11, 3.05, 8), wood.railSide, put(MAST, 1.5, -.9));
  boat.add(hull.mesh());
  const crane = new T.Group();
  crane.position.set(MAST, 2.95, -.9);
  boat.add(crane);
  const armShape = pieces().add(new T.CylinderGeometry(.06, .075, 1, 8).translate(0, .5, 0).rotateX(Math.PI / 2), wood.railTop).geometry(), arm = new T.Mesh(armShape, new T.MeshLambertMaterial({ vertexColors: true }));
  crane.add(arm);
  const wheel = new T.Mesh(pieces().add(new T.TorusGeometry(.1, .035, 6, 14), plate.tie).add(new T.CylinderGeometry(.04, .04, .1, 8).rotateX(Math.PI / 2), wood.railSide).geometry(), new T.MeshLambertMaterial({ vertexColors: true }));
  boat.add(wheel);
  scene.add(boat);

  // ---- The frame and its rests ----
  const matt = () => new T.MeshLambertMaterial({ vertexColors: true });
  const frame = new T.Group(), bars = pieces(), { w, h, d } = FRAME, bar = (bw, bh, bd, x, y, z, tint = plate.frame) => bars.add(new T.BoxGeometry(bw, bh, bd), tint, put(x, y, z)), t = .062;
  for (const z of [-d / 2, d / 2]) { bar(w, t, t, 0, FRAME.foot - .03, z); for (const s of [-1, 1]) bar(t, h, t, s * w / 2, h / 2 + .02, z, plate.frameLight); }
  for (const s of [-1, 1]) for (const y of [FRAME.foot - .03, h]) bar(t, t, d, s * w / 2, y, 0);
  bar(w, t, t, 0, h, -d / 2);
  for (let i = -3; i <= 3; i++) bar(.035, .035, d, i * .3, FRAME.foot - .03, 0);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bar(.13, .07, .13, x * w / 2, .035, z * d / 2);
  // A socket for the lowest leg of each column, and the two columns that Nagi has filled.
  const stackOne = (b, x, i, salt) => restShape(b, put(x, restAt(i) + LIFT, 0, Math.PI, salt * .9, 0, FRAME.r, FRAME.r * FRAME.tall, FRAME.r), plate, { });
  for (const x of [-1, 0, 1]) bars.add(new T.CylinderGeometry(.1, .11, .1, 14), plate.knob, put(x * FRAME.apart, FRAME.foot + .03, 0)).add(new T.CircleGeometry(.066, 12).rotateX(-Math.PI / 2), plate.groove, put(x * FRAME.apart, FRAME.foot + .082, 0));
  for (const x of [-1, 1]) for (let i = 0; i < STACK.count; i++) stackOne(bars, x * FRAME.apart, i, i * 1.7 + x);
  const body = new T.Mesh(bars.geometry(), matt());
  // The bar that closes it in front and over the columns, put on when the last rest is in.
  const lid = pieces();
  lid.add(new T.BoxGeometry(w + .06, t, t), plate.frameLight, put(0, 0, d / 2)).add(new T.BoxGeometry(w, t * .9, t), plate.frame, put(0, 0, 0));
  for (const x of [-1, 0, 1]) lid.add(new T.CylinderGeometry(.1, .07, .13, 10), plate.tie, put(x * FRAME.apart, -.03, 0));
  const top = new T.Mesh(lid.geometry(), matt());
  top.position.y = h + 1.6;
  top.visible = false;
  frame.add(body, top);
  scene.add(frame);
  const oneRest = pieces();
  restShape(oneRest, put(0, 0, 0, 0, 0, 0, 1, FRAME.tall, 1), plate, { fine: 1 });
  const restGeometry = oneRest.geometry(), skin = matt();
  // Each rest turns about its own middle; `flip` 1 is the leg down.
  const rests = Array.from({ length: STACK.count }, (_, i) => {
    const node = new T.Group(), turn = new T.Group(), mesh = new T.Mesh(restGeometry, skin);
    mesh.position.y = -REST.boss * FRAME.tall / 2;
    turn.add(mesh);
    turn.scale.setScalar(FRAME.r);
    node.add(turn);
    scene.add(node);
    return { i, node, turn, at: node.position, state: "bed", age: -.1 * i, bed: { x: 0, y: 0, z: 0 }, from: null, carry: null, flip: 0, tilt: 0, spin: i * .9, up: false, hop: 0 };
  });
  // The next peg shines a little when a rest is brought to it.
  const glow = new T.Mesh(new T.TorusGeometry(FRAME.r * 1.12, .022, 6, 36).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: plate.ring, transparent: true, opacity: .9, depthTest: false }));
  glow.renderOrder = 5;
  scene.add(glow);
  const tray = pieces();
  tray.add(new T.CylinderGeometry(1, .97, .05, 26), plate.frameLight, put(0, .025, 0));
  const under = new T.InstancedMesh(new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: wood.belly, transparent: true, opacity: .3, depthWrite: false }), 8), dummy = new T.Object3D();
  under.frustumCulled = false;
  scene.add(under);

  // ---- The rope: over the arm to a ring, and four short ends to the corners ----
  const ropeMatt = new T.MeshLambertMaterial({ color: look.rope }), pole = new T.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0).rotateX(Math.PI / 2);
  const ropes = new T.InstancedMesh(pole, ropeMatt, 8), a3 = new T.Vector3(), b3 = new T.Vector3();
  ropes.frustumCulled = false;
  scene.add(ropes);
  let strands = 0;
  const strand = (from, to, thick) => { dummy.position.copy(from); dummy.up.set(0, 0, 1); dummy.lookAt(to); dummy.scale.set(thick, thick, Math.max(.001, from.distanceTo(to))); dummy.updateMatrix(); dummy.up.set(0, 1, 0); ropes.setMatrixAt(strands++, dummy.matrix); };
  const ring = new T.Mesh(new T.TorusGeometry(.09, .025, 6, 14), new T.MeshLambertMaterial({ color: plate.tie }));
  scene.add(ring);

  const dust = bits(scene, plate.clay, 40, .035, new T.IcosahedronGeometry(1, 0)), sand = bits(scene, look.puff, 90, .085, new T.IcosahedronGeometry(1, 1)), air = bits(scene, look.line, 60, .05, new T.IcosahedronGeometry(1, 1)), sparks = bits(scene, paint.foam, 40, .045);
  // The small blue damsels that live about the corals in the middle: they make way for the frame.
  const school = make("cyanea", { count: 5 });
  school.scale.setScalar(.66);
  scene.add(school);

  // ---- Nagi, behind the frame ----
  const nagi = make("nagi"), limbs = reacher(nagi.userData.bones), nagiAt = { x: .05, z: -1.12 }, hold = [0, 0], goal3 = new T.Vector3();
  nagi.scale.setScalar(2.5 / nagi.userData.height);
  scene.add(nagi);

  // ---- The work ----
  let step = "", age = 0, held = false, let_ = false, active = null, sent = false, saidAt = 0, drawn = 0, deep = -7.4, laid = 0, tick = 0, settled = 0, shook = 0, closeUp = 0, back = 0;
  const pick = newPick(.0), lower = newLower(), px = (x, y, z) => stage.project(x, y, z), plane = (x, y, z) => stage.along({ x, y, z }, "z", HELD);
  const HANG = -.16; // where the frame's foot hangs before it is let down
  const pegTop = i => restAt(i) + LIFT / 2;
  const home = r => { const [x, z] = BEDS[wide() ? "wide" : "tall"][r.i]; Object.assign(r.bed, { x, y: REST.boss * FRAME.tall * FRAME.r / 2 + .01, z }); };
  const above = i => plane(0, pegTop(i) + .2, 0);
  function newHand(r, old) {
    const p = plane(r.bed.x, r.bed.y, r.bed.z);
    r.carry = newCarry(p, above(laid), Math.max(STACK.near, 38 / stage.unit));
    if (old) Object.assign(r.carry, { help: old.help, age: old.age });
    // The further the work has come, the sooner a hand that only taps or rubs is helped.
    r.carry.help.age = Math.max(r.carry.help.age, 1.4 + laid * 1.2);
    r.up = false;
  }
  const waiting = () => rests.filter(r => ["bed", "held", "fall"].includes(r.state));
  function views(now = false) {
    const lying = wide();
    if (step === "stack") lying ? stage.look(0, .82, .35, 6.9, 2.75, now, .34) : stage.look(0, .74, .5, 3.45, 4.3, now, .46);
    else if (step === "done") lying ? stage.look(pick.x, deep + .9, SIDE, 6.4, 2.6, now, .16) : stage.look(pick.x * .9, deep + 1.1, SIDE, 4.5, 4.6, now, .2);
    else {
      // The view goes some of the way with the boat.
      const x = step === "swing" ? 0 : pick.x * FOLLOW;
      lying ? stage.look(x, (deep + 1.9) / 2, SIDE, 10, 2.1 - deep, now, .07) : stage.look(x, (deep + 2.55) / 2, SIDE, 7.3, 2.95 - deep, now, .09);
    }
  }
  function begin(name) {
    step = name;
    age = 0;
    held = let_ = false;
    stage.hint(null);
    stage.say(words[name], name === "done");
    if (name === "stack") {
      active = rests[0];
      for (const r of rests) { home(r); newHand(r); }
      if (!again) stage.hint(() => px(active.at.x, active.at.y, active.at.z), () => px(0, pegTop(laid), 0));
    } else if (name === "swing") { top.visible = true; stage.foot = 12; }
    else if (name === "pick") {
      mark.visible = true;
      if (!again) stage.hint(() => px(pick.x, HANG + .6, SIDE), () => px(BED.places[0] * (1 - FOLLOW), HANG + .6, SIDE));
    } else if (name === "lower") {
      if (!again) stage.hint(() => px(pick.x, frame.position.y + .6, SIDE), undefined, true);
    } else if (name === "done") {
      mark.visible = false;
      closeUp = 0;
    }
    views();
  }
  // The click of a leg in its hole: one ceramic tap over a low thud, a little higher with each.
  function click(r) {
    laid++;
    stage.audio.tone(1180 + 90 * laid, 1040 + 90 * laid, .07, .09);
    stage.audio.tone(330 + 26 * laid, 240 + 20 * laid, .12, .15);
    stage.audio.noise(.05, .1, 2400);
    stage.cue([90, 60, .01, .001], .45);
    dust.throw({ x: 0, y: restAt(r.i) + LIFT * .3, z: .22 }, { n: 7, out: .5, up: .28, fall: 1.7, life: .5, spread: .3 });
    shook = 1;
    const next = rests.find(o => o.state === "bed" || o.state === "held" || o.state === "fall");
    if (laid >= STACK.count) return begin("swing");
    if (next && (active === r || !waiting().includes(active))) active = next;
    for (const o of waiting()) { const g = above(laid); o.carry.goal.x = g.x; o.carry.goal.y = g.y; }
  }
  function fall(r) {
    const [hx] = BEDS[wide() ? "wide" : "tall"][r.i], x = clamp(mix(r.at.x, hx, .3), -2.7, 2.7), low = r.at.y < .35;
    r.bed = { x: Math.abs(x) < 1.3 || low ? x : hx, y: r.bed.y, z: wide() && Math.abs(x) > 1.4 ? .62 : 1.4 };
    r.from = { x: r.at.x, y: r.at.y, z: r.at.z, flip: r.flip };
    r.state = "fall";
    r.age = 0;
    r.up = false;
    const p = plane(r.bed.x, r.bed.y, r.bed.z);
    for (const at of [r.carry.rest, r.carry.raw, r.carry]) { at.x = p.x; at.y = p.y; }
  }
  const handAt = hand => stage.onto(hand.x, hand.y, "z", HELD);
  function meant(hand) {
    let best = null, far = 1;
    for (const r of waiting()) { const p = px(r.at.x, r.at.y, r.at.z), d = Math.hypot(p.x - hand.x, p.y - hand.y) / Math.max(46, FRAME.r * stage.unit * 1.25); if (d < far) { far = d; best = r; } }
    return best;
  }
  const game = {
    take(hand) {
      if (step === "stack") {
        const r = meant(hand);
        if (!r) return;
        if (active !== r && active.state === "held") { let_ = false; fall(active); }
        active = r;
        held = true;
        r.state = "held";
        r.up = true;
        const p = plane(r.at.x, r.at.y, r.at.z), g = above(laid);
        r.carry.x = p.x;
        r.carry.y = p.y;
        r.carry.goal.x = g.x;
        r.carry.goal.y = g.y;
        carryTake(r.carry, handAt(hand));
        stage.cue("grab");
      } else if (step === "pick" || step === "lower") { held = true; if (step === "lower") stage.audio.noise(.12, .06, 700); }
      else if (step === "done" && age > 1.2) age = Math.max(age, 9);
    },
    move(hand, dx) {
      if (!held) return;
      if (step === "stack") carryTo(active.carry, handAt(hand));
      else if (step === "pick") drawn += dx / stage.unit / (1 - FOLLOW);
    },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps }, quick = toward(12, dt), calm = reduced ? 0 : 1;
      let_ = false;
      age += dt;
      if (step === "stack") {
        const r = active, c = r.carry;
        if (["bed", "held"].includes(r.state)) {
          const near = closeness(c), g = above(laid), before = c.rest.y;
          c.goal.x = g.x;
          c.goal.y = g.y;
          if (touch.let && !hand.taps && Math.hypot(c.raw.x - g.x, c.raw.y - g.y) > c.near) fall(r);
          else {
            if (touch.let && hand.taps) { r.state = "bed"; r.up = c.rest.x !== c.from.x; }
            const there = carryStep(c, touch, dt);
            if (!held && c.rest.y !== before) { r.up = true; stage.audio.tone(240, 290, .07, .06); }
            if (there) { r.state = "slide"; r.age = 0; r.from = { x: r.at.x, y: r.at.y, z: r.at.z, flip: r.flip, tilt: r.tilt }; r.goal = laid + rests.filter(o => o !== r && o.state === "slide").length; held = false; stage.hint(null); }
            else if (near <= .15 && closeness(c) > .15 && held) stage.cue("taut");
          }
        }
      } else if (step === "swing") {
        if (age > .12 && !game.shut) { top.position.y = Math.max(h, h + 1.2 - (age - .12) ** 2 * 7); if (top.position.y <= h) { game.shut = true; stage.audio.tone(620, 470, .1, .12); stage.audio.noise(.07, .12, 1700); shook = 1; stage.cue([90, 60, .01, .001], .5); } }
        if (age > .8 && age - dt <= .8) { stage.audio.noise(.3, .08, 600); stage.audio.tone(180, 260, .3, .07); }
        if (age > 2.5) begin("pick");
      } else if (step === "pick") {
        const to = hand.tapAt ? stage.onto(hand.tapAt.x, hand.tapAt.y, "z", SIDE) : null;
        const said = pickStep(pick, { ...touch, by: drawn, to: to && Math.abs(to.x - pick.x) > .35 ? to.x : null }, dt);
        drawn = 0;
        views();
        if (said === "place") { stage.cue("notch", .4); begin("lower"); }
        else if (said === "coral") { stage.say(words.coral); saidAt = time; stage.audio.tone(330, 240, .2, .07); }
        if (saidAt && time - saidAt > 2) { saidAt = 0; stage.say(words.pick); }
      } else if (step === "lower") {
        pickStep(pick, { held: false, let: false, by: 0, moved: 0, taps: 0, to: null }, dt);
        const was = lower.share, came = lowerStep(lower, touch, dt);
        views();
        tick += (lower.share - was) * 26;
        if (tick > 1) { tick = 0; stage.audio.tone(250 - 90 * lower.share, 232 - 90 * lower.share, .05, .035); if (hand.held && Math.random() < .5) stage.audio.noise(.12, .025, 480); }
        if (was < LOWER.zone && lower.share >= LOWER.zone) { stage.say(words.near); stage.cue("taut"); stage.hint(null); }
        if (came === "bump") {
          stage.say(words.bump);
          stage.audio.noise(.3, .2, 380);
          stage.audio.tone(130, 60, .26, .2);
          stage.cue([90, 60, .01, .001], .9);
          puffs(20, 1.25);
        } else if (came) { settled = came === "soft" ? 1 : .6; begin("done"); }
      } else if (step === "done") {
        sail(pick, dt);
        closeUp += dt;
        if (closeUp > (settled === 1 ? .62 : .1) && !game.sat) {
          game.sat = true;
          stage.audio.noise(.34, .1, 420);
          stage.audio.tone(170, 110, .24, .12);
          for (const [i, f] of [523, 659, 784].entries()) stage.audio.tone(f, f, .3, .07, .22 + i * .14);
          stage.cue([90, 60, .01, .001], .6);
          puffs(settled === 1 ? 12 : 20, settled === 1 ? .7 : 1.1);
        }
        if (closeUp > 1.1 && !game.shone) { game.shone = true; for (const x of [-.7, 0, .7]) sparks.throw({ x: pick.x + x, y: deep + 1.1, z: SIDE + .2 }, { n: 5, out: .4, up: .5, fall: .3, life: 1.3, spread: .3 }); }
        if (!sent && age > 3.6) { sent = true; onDone?.({ placed: true }); }
      }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      for (const r of rests) {
        const { at } = r;
        r.age += dt;
        r.hop = Math.max(0, r.hop - dt * 3);
        if (r.state === "bed" && !r.up) {
          at.set(r.bed.x, r.bed.y, r.bed.z);
          r.flip = mix(r.flip, 0, quick);
          r.tilt = mix(r.tilt, 0, quick);
        } else if (r.state === "bed" || r.state === "held") {
          const k = toward(STACK.follow, dt), dx = r.carry.x - at.x;
          at.x += dx * k;
          at.y += (Math.max(r.carry.y, .16) - at.y) * k;
          at.z += (HELD - at.z) * k;
          // Taken up it turns over, its leg down; near the peg it comes level.
          r.flip = mix(r.flip, 1, toward(7, dt));
          r.tilt = mix(r.tilt, clamp(dx * .9, -.4, .4) * (1 - closeness(r.carry)), quick);
        } else if (r.state === "fall") {
          const high = Math.max(0, r.from.y - r.bed.y), long = Math.max(.16, Math.sqrt(high / 7)), u = clamp(r.age / long, 0, 1);
          at.set(mix(r.from.x, r.bed.x, smooth(u)), mix(r.from.y, r.bed.y, u * u), mix(r.from.z, r.bed.z, smooth(u)));
          r.flip = mix(r.from.flip, 0, smooth(u));
          r.tilt = 0;
          if (u >= 1) { r.state = "bed"; if (high > .1) { stage.audio.noise(.07, .09, 1100); stage.audio.tone(420, 300, .08, .07); } }
        } else if (r.state === "slide") {
          // Over the peg, then down it, faster and faster, and home.
          const over = smooth(r.age / .13), u = clamp((r.age - .1) / STACK.slide, 0, 1), end = pegTop(r.goal), from = mix(r.from.y, end + .36, over);
          at.set(mix(r.from.x, 0, over), mix(from, end, u * u), mix(r.from.z, 0, over));
          r.flip = mix(r.from.flip, 1, over);
          r.tilt = mix(r.from.tilt, 0, over);
          if (u >= 1) { r.state = "in"; r.i = r.goal; click(r); }
        } else if (r.state === "in") {
          const jolt = shook > 0 && r.i < laid - 1 ? .018 * Math.sin(Math.PI * (1 - shook)) * calm : 0;
          goal3.set(0, pegTop(r.i) + jolt, 0).applyQuaternion(frame.quaternion).add(frame.position);
          at.copy(goal3);
        }
        r.turn.rotation.set(Math.PI * r.flip + .42 * Math.sin(Math.PI * clamp(r.flip, 0, 1)) + (r.state === "held" ? -.28 * (1 - closeness(r.carry)) : 0), r.spin, 0);
        r.node.rotation.z = r.state === "in" ? frame.rotation.z : -r.tilt;
        if (r.state === "in") r.node.rotation.x = frame.rotation.x;
      }
      shook = Math.max(0, shook - dt * 4);
      glow.visible = step === "stack" && laid < STACK.count;
      const bright = glow.visible && active.carry && active.up ? closeness(active.carry) : 0;
      glow.position.set(0, restAt(laid) + .04, 0);
      glow.material.color.set(bright > .1 ? plate.right : plate.ring);
      glow.material.opacity = .72 + .2 * Math.sin(time * 4);
      glow.scale.setScalar(1.04 - .08 * bright);

      // The boat, the arm of the crane and what hangs from it.
      const swell = calm * .035 * Math.sin(time * 1.1), out = step === "stack" ? 0 : step === "swing" ? smooth((age - .85) / 1.35) : 1, up = step === "stack" ? 0 : step === "swing" ? smooth((age - .7) / .7) : 1;
      if (step !== "pick" && step !== "lower" && step !== "done") pick.x = 0;
      const boatX = step === "done" ? pick.x : pick.x;
      boat.position.set(boatX, out * swell, 0);
      boat.rotation.z = out * (calm * .012 * Math.sin(time * .9) - pick.v * .012);
      const seat = lower.done ? 1 : lower.share, low = step === "done" ? mix(lower.share, 1, settled === 1 ? smooth(closeUp / .7) : smooth(closeUp / .16)) : seat;
      const hangY = mix(HANG, deep, low), depthZ = mix(0, SIDE, out), liftY = up * (1 - out) * .75 + out * (.9 * (1 - smooth((out - .55) / .45)));
      const footX = boatX + (step === "done" ? 0 : -pick.tilt * mix(.6, 1.8, low) * (1 - low * .5));
      frame.position.set(footX, step === "stack" ? .012 * shook * calm : step === "swing" ? mix(0, HANG, smooth((out - .5) / .5)) + liftY : hangY + swell * (1 - low), depthZ);
      frame.rotation.z = step === "done" ? mix(frame.rotation.z, 0, quick) : -pick.tilt * .8 * (1 - low * .4) + calm * (1 - low) * out * .02 * Math.sin(time * 1.3);
      frame.rotation.x = 0;
      // The arm lies along the boat until it is needed, then points at the frame.
      wheel.position.set(mix(-.2, 0, out), 2.95, mix(-.5, SIDE, out));
      goal3.copy(wheel.position).sub(crane.position);
      arm.scale.set(1, 1, goal3.length());
      crane.rotation.y = Math.atan2(goal3.x, goal3.z);
      strands = 0;
      const tied = step !== "stack";
      ring.visible = tied && !(step === "done" && closeUp > 1.05);
      const free = step === "done" ? smooth((closeUp - .95) / 1.6) : 0;
      if (tied) {
        a3.copy(wheel.position).applyAxisAngle(b3.set(0, 0, 1), boat.rotation.z).add(boat.position);
        const eye = new T.Vector3(0, h + .42, 0).applyQuaternion(frame.quaternion).add(frame.position);
        if (free) eye.y += free * 9;
        const show = step === "swing" ? smooth((age - .45) / .3) : 1;
        ring.position.copy(eye);
        if (show > .05) {
          strand(eye, a3, .024);
          if (!free) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b3.set(x * w / 2, h, z * d / 2).applyQuaternion(frame.quaternion).add(frame.position); strand(eye, b3, .016 * show); }
        }
        // The end that Nagi has comes down from the head of the mast.
        if (show > .5 && step !== "done") strand(eye.set(boatX + MAST, 2.95, -.9), b3.set(boatX + nagiAt.x - .32, 1.72, nagiAt.z + .62), .02);
        ring.visible = ring.visible && show > .5;
      }
      ropes.count = strands;
      ropes.instanceMatrix.needsUpdate = true;

      if (mark.visible) {
        const x = step === "lower" ? BED.places[pick.place] : pick.x, alive = step === "pick" && onCoral(x) && placeAt(x, .42) < 0;
        mark.position.x = x;
        for (const m of [spot, rim]) m.material.color.set(alive ? look.living : look.good);
        const near = step === "lower" ? smooth((lower.share - .6) / .3) : 0;
        spot.material.opacity = .34 + .1 * Math.sin(time * 3.4) + .16 * near;
        rim.scale.setScalar(1 + (step === "lower" ? .1 * (1 - near) : 0));
      }

      // Bubbles from what goes down, and the damsels that make way.
      if (step === "lower" && lower.pace > .05 && !reduced && Math.random() < dt * 9) air.throw({ x: frame.position.x + (Math.random() - .5) * w, y: frame.position.y + Math.random() * h, z: SIDE + .3 }, { n: 1, out: .08, up: .9, fall: -1.1, life: 1.5, spread: .1, scale: .7 });
      const gone = (step === "lower" || step === "done") ? smooth((lower.share - .45) / .4) : 0;
      // They leave for the other side, and once it stands they come to look.
      back = mix(back, step === "done" && closeUp > .8 ? 1 : 0, toward(1.5, dt));
      const away = pick.place === 0 ? 1.7 : -1.6;
      school.position.set(mix(mix(.2, away, gone), pick.x + Math.sign(away) * (wide() ? 1.75 : .75), back) + .25 * Math.sin(time * .5) * calm, deep + mix(1.55 + .5 * gone, wide() ? 1.4 : 2.05, back) + .1 * Math.sin(time * .8) * calm, mix(1.9, 2.3, back));
      school.rotation.y = 1.2 + .35 * Math.sin(time * .5 + 1) * calm;
      school.userData.update(dt, "swim");
      rays.material.opacity = .12 + .03 * Math.sin(time * .5) * calm;
      if (calm) for (let i = 0; i < wave.count; i++) wave.setY(i, flat[i * 3 + 1] + .035 * Math.sin(flat[i * 3] * 1.7 + time * 1.5) + .02 * Math.sin(flat[i * 3] * 3.1 - time * 1.1));
      wave.needsUpdate = true;

      let count = 0;
      const shadeAt = (x, z, sw, sd, y = .012) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sw, 1, sd); dummy.updateMatrix(); under.setMatrixAt(count++, dummy.matrix); };
      if (step === "stack" || step === "swing") {
        for (const r of rests) if (["bed", "held", "fall"].includes(r.state)) { const k = 1 - .35 * clamp(r.at.y - r.bed.y, 0, 1.6) / 1.6; shadeAt(r.at.x + .04, r.at.z + .03, FRAME.r * 1.12 * k, FRAME.r * 1.05 * k); }
        shadeAt(frame.position.x + .06, Math.min(frame.position.z, .9) + .06, w * .56 * (1 - .3 * up), d * .72);
      }
      shadeAt(boatX + nagiAt.x + .05, nagiAt.z, .46, .32);
      under.count = count;
      under.instanceMatrix.needsUpdate = true;

      // Nagi looks at the rest that is carried, steadies the frame, then steps aside and has the rope.
      nagiAt.x = mix(.05, 1.02, step === "stack" ? 0 : step === "swing" ? smooth((age - .3) / .7) : 1);
      nagi.position.set(boatX + nagiAt.x, out * swell, nagiAt.z);
      const seen = step === "stack" ? active.at.x : frame.position.x - boatX;
      nagi.userData.update(dt, { pose: step === "done" ? "wave" : step === "swing" && age > .3 && age < 1 ? "walk" : "stand", look: clamp((seen - nagiAt.x) * .45, -.5, .5), nod: step === "stack" ? -.22 + .1 * (1 - closeness(active.carry ?? { done: true })) : step === "done" ? -.1 : -.26 });
      hold[0] = mix(hold[0], step === "done" ? 0 : 1, toward(6, dt));
      if (hold[0] > .02) {
        nagi.updateMatrixWorld(true);
        limbs.bend(.16 * hold[0]);
        for (const [name, s] of [["l", 1], ["r", -1]]) {
          if (step === "stack" || step === "swing" && age < .5) goal3.set(s * w / 2, h - .02 + (step === "stack" ? 0 : .1), -d / 2).add(frame.position);
          else goal3.set(boatX + nagiAt.x - .32 - s * .06, 1.72 + .15 * s * Math.cos(lower.share * 60), nagiAt.z + .6);
          limbs.reach(name, goal3, hold[0]);
        }
      }
      for (const b of [dust, sand, air, sparks]) b.step(dt);
    },
  };
  function puffs(n, k) {
    for (const x of [-1, -.33, .33, 1]) sand.throw({ x: pick.x + x * w / 2, y: deep + .06, z: SIDE + .3, floor: deep }, { n: Math.round(n / 4), out: .8 * k, up: .55 * k, fall: .75, life: 1.3, spread: .25, scale: .9 + .5 * k });
  }
  stage.onSize = (width, height) => {
    deep = width >= height ? -4.4 : -7.4;
    bottom.position.y = deep;
    column.scale.y = -deep + SEA + 2;
    rays.scale.y = -deep;
    if (step) views(true);
    if (step === "stack") for (const r of waiting()) if (r.state === "bed" && !r.up) { home(r); newHand(r, r.carry); }
  };
  stage.play(game);
  begin("stack");
  views(true);
  for (const r of rests) { home(r); newHand(r); }
  return { close: stage.close, stage, get state() {
    let at = null, to = null;
    if (step === "stack" && active) { at = px(active.at.x, active.at.y, active.at.z); to = px(0, pegTop(laid) + .2, 0); }
    if (step === "pick") { at = px(pick.x, -1.2, SIDE); to = px(mix(pick.x, BED.places[pick.x > 0 ? 1 : 0], 1 - FOLLOW), -1.2, SIDE); }
    if (step === "lower") at = to = px(pick.x, frame.position.y + .6, SIDE);
    return { step, turn: step === "stack" ? laid : "", held, age, share: lower.share, zone: LOWER.zone, bumps: lower.bumps, x: pick.x, moving: step === "swing" || step === "done" || step === "stack" && !["bed", "held"].includes(active.state), at, to };
  } };
}
