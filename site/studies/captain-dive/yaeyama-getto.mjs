// Planting getto along the edge of a field: a small hole rubbed open, the seedling stood in it, the earth patted
// down, water from the can. Three plants, each quicker than the last; other hands plant the rest, and rain comes.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid77";
import { LOOK, bits, colour, pieces, put, rough, stone } from "./yaeyama-hands-shapes.mjs?v=kid77";
import { PLANTS, RAIN, carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, newPat, newPour, patStep, pourStep, rainAt, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid77";
import { newScrub, scrubStep } from "./far-hull-work.mjs?v=kid77";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid77";
import { kelpFeedback } from "./reef-restore-feedback.mjs?v=kid77";
import { loadLife } from "./yaeyama-life.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";

const words = {
  dig: "흙을 문질러 구멍을 조그맣게 파요.", plant: "모종을 구멍에 세워요.", pat: "흙을 톡톡 눌러 덮어요.", water: "물뿌리개를 기울여 물을 줘요.",
  grown: ["하나 심었어요!", "둘 심었어요!", "셋 다 심었어요!"], rest: "나머지는 마을 아이들이 심어요.", done: "붉은 흙이 절반쯤 줄어든대요.",
};
const APART = 1.25, SPOTS = [-APART, 0, APART], OTHERS = [-.5, .5, -1.5, 1.5, -2, 2, -2.5, 2.5].map(i => i * APART);
const TRAY = { x: .42, y: .1, z: .98 }, CAN = { x: -.42, y: 0, z: 1 }, LOOKS = [.24, .32, 1.62, 1.95];

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "월도 심기", reduced, onLeave, audio, pitch: .44, fov: 26 });
  const { scene } = stage, sea = paint.okinawa, soil = LOOK.soil, hill = LOOK.hill;
  if (stage.closed) return { close() {} };
  const make = await loadLife(["getto"]);
  if (stage.closed) return { close() {} };
  scene.background = colour(paint.sky);
  stage.light(sea.sky, sea.bounce, sea.sun, [-3, 6, 4]);
  // One seedling, drawn wherever a plant stands: the ball of earth about its roots lies under the ground.
  const seedling = make("getto", { young: true }), leaves = seedling.userData.mesh;
  const getto = turn => {
    const plant = new T.Group(), body = new T.Mesh(leaves.geometry, leaves.material);
    body.scale.setScalar(.62 / seedling.userData.height);
    body.rotation.y = turn;
    return plant.add(body);
  };

  // ---- The land: the field in front, its edge with the row, a grassy slope, the beach, the weir and the sea ----
  const land = pieces(), edge = -.42;
  // Furrows of red earth toward us.
  land.add(new T.PlaneGeometry(26, 11, 52, 44).rotateX(-Math.PI / 2), (p, c) => c.set(soil.top).lerp(colour(soil.furrow), .5 + .5 * Math.sin(p.z * 9)).multiplyScalar(.96 + .07 * seed(Math.round(p.x * 7) + Math.round(p.z * 9) * 13)), put(0, 0, edge + 5.5));
  const slope = new T.PlaneGeometry(40, 3, 40, 5).rotateX(-Math.PI / 2), corners = slope.attributes.position;
  for (let i = 0; i < corners.count; i++) corners.setY(i, -1.05 * smooth((1.5 - corners.getZ(i)) / 3) + (corners.getZ(i) > 1.4 ? .012 : .05 * seed(i)));
  land.add(slope, (p, c) => c.set(hill.grass[Math.floor(seed(Math.round(p.x * 3) + Math.round(p.z * 5) * 9) * 3)]), put(0, 0, edge - 1.45));
  land.add(new T.PlaneGeometry(60, 1.6).rotateX(-Math.PI / 2), hill.sand, put(0, -1.06, edge - 3.5));
  land.add(new T.PlaneGeometry(120, 60, 1, 20).rotateX(-Math.PI / 2), (p, c) => { const d = (-p.z - 4.6) / 30; return c.set(sea.depths[1][1]).lerp(colour(sea.depths[2][1]), smooth(d * 7)).lerp(colour(sea.depths[4][1]), smooth(d * 1.6 - .25)); }, put(0, -1.1, edge - 34));
  land.add(new T.PlaneGeometry(60, .12).rotateX(-Math.PI / 2), sea.foam, put(0, -1.045, edge - 4.3));
  for (let i = 0; i < 58; i++) { const a = (i - 28.5) / 57 * 3.1; stone(land, 6 * Math.sin(a) + .4, -1, edge - 4.4 - 3.6 * Math.cos(a), .42 + .16 * seed(i * 3), sea.stones, i, .7); }
  for (let i = 0; i < 26; i++) { const x = -7 + i * .56 + .3 * seed(i), z = edge - .15 - .75 * seed(i * 2.3); land.add(new T.ConeGeometry(.05, .2, 4), hill.grass[i % 3], put(x, -.02 - .28 * (edge - z) ** 2, z, 0, 0, (seed(i) - .5) * .7, 1.6, 1, 1)); }
  // The low crop in its rows behind us is left out: the ground there is where the tools stand.
  scene.add(land.mesh());

  // ---- The three places, and the things for them ----
  const clods = pieces().add(rough(new T.DodecahedronGeometry(.075, 0), .16), soil.clod).geometry(), holeShape = new T.CircleGeometry(1, 16).rotateX(-Math.PI / 2), heapShape = rough(new T.IcosahedronGeometry(1, 1), .1);
  const lit = tint => new T.MeshLambertMaterial({ color: tint, flatShading: true }), clodPaint = new T.MeshLambertMaterial({ vertexColors: true }), darkPaint = new T.MeshBasicMaterial({ color: soil.dark });
  const plots = SPOTS.map((x, i) => {
    const group = new T.Group(), rows = PLANTS[i].rows, shells = [];
    group.position.set(x, 0, 0);
    const hole = new T.Mesh(holeShape, darkPaint), wet = new T.Mesh(holeShape, new T.MeshBasicMaterial({ color: soil.wet, transparent: true, opacity: 0, depthWrite: false }));
    hole.position.y = .012;
    hole.scale.setScalar(.001);
    wet.position.y = .008;
    wet.scale.set(.32, 1, .22);
    // Clods over the place, which the rubbing takes off one after another.
    const list = Array.from({ length: rows * 3 }, (_, n) => {
      const a = n * 2.4 + i, r = n ? .08 + .1 * seed(n * 3 + i) : 0, node = new T.Mesh(clods, clodPaint), at = { x: Math.cos(a) * r, z: Math.sin(a) * r * .8 };
      node.position.set(at.x, .045, at.z);
      node.scale.set(1.1, .8, 1);
      node.rotation.y = n * 1.7;
      group.add(node);
      shells.push(at);
      return node;
    });
    // The earth that came out lies on both sides, and goes back in.
    const heaps = [-1, 1].map(side => { const heap = new T.Mesh(heapShape, lit(soil.clod)); heap.position.set(side * .24, .0, .03); heap.scale.setScalar(.001); group.add(heap); return heap; });
    const mound = new T.Mesh(heapShape, lit(soil.top));
    mound.scale.setScalar(.001);
    group.add(hole, wet, mound);
    scene.add(group);
    const plant = getto(i * 1.9 + .3);
    plant.visible = i === 0;
    scene.add(plant);
    const mark = new T.Mesh(new T.RingGeometry(.3, .335, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .75, depthWrite: false }));
    mark.position.set(x, .02, 0);
    mark.visible = false;
    scene.add(mark);
    return { x, group, hole, wet, list, shells, heaps, mound, plant, mark, open: 0, cover: 0, wetness: 0, perk: 0 };
  });
  const others = OTHERS.map((x, i) => { const node = getto(i * 2.3); node.position.set(x, 0, 0); node.scale.setScalar(.001); node.visible = false; scene.add(node); return node; });
  const beds = pieces();
  for (const x of OTHERS) beds.add(heapShape.clone(), soil.top, put(x, 0, 0, 0, x, 0, .2, .075, .16));
  const mounds = beds.mesh();
  mounds.visible = false;
  scene.add(mounds);

  const tray = pieces();
  tray.add(new T.BoxGeometry(.52, .1, .34), LOOK.tray, put(0, .05, 0));
  tray.add(new T.BoxGeometry(.44, .04, .26), soil.dark, put(0, .1, 0));
  const box = tray.mesh();
  scene.add(box);
  const can = new T.Group(), body = pieces(), tin = LOOK.can;
  body.add(new T.CylinderGeometry(.15, .18, .3, 10), (p, c) => c.set(p.y > .24 ? tin.spout : tin.body), put(0, .15, 0));
  body.add(new T.TorusGeometry(.13, .022, 6, 14), tin.side, put(-.16, .2, 0));
  body.add(new T.TorusGeometry(.12, .02, 6, 12, Math.PI), tin.side, put(0, .3, 0));
  body.add(new T.CylinderGeometry(.028, .04, .32, 7), tin.side, put(.25, .2, 0, 0, 0, -.85));
  body.add(new T.CylinderGeometry(.075, .035, .07, 10), tin.spout, put(.375, .315, 0, 0, 0, -.85));
  can.add(body.mesh());
  scene.add(can);
  const crumbs = bits(scene, soil.clod, 40, .03), drops = bits(scene, LOOK.drop, 70, .022, new T.IcosahedronGeometry(1, 0)), sparks = bits(scene, paint.foam, 24, .028);

  // ---- The rain and the red water: a sheet over the ground whose colour thins behind the row ----
  const red = new T.Mesh(new T.PlaneGeometry(26, 11, 1, 55).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: soil.run, transparent: true, depthWrite: false }));
  const reach = { value: 0 }, clock = { value: 0 }, thin = { value: colour(soil.thin) };
  red.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { reach, clock, thin });
    s.vertexShader = "varying vec2 lie;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlie = vec2(position.x, 2.9 - position.z);\ntransformed.y -= 1.05 * smoothstep(3.47, 6.47, lie.y) - .02 * step(3.3, lie.y);");
    s.fragmentShader = "uniform float reach, clock; uniform vec3 thin; varying vec2 lie;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float way = lie.x + .09 * sin(lie.y * 1.7 + lie.x * 2.) + .05 * sin(lie.y * 3.9 - lie.x);
      float stream = smoothstep(.45, .95, .5 + .3 * sin(way * 11.) + .3 * sin(way * 4.3 + 1.));
      float front = smoothstep(0., .5, reach * 12. - 2.6 - lie.y - .5 * sin(lie.x * 3.));
      float past = smoothstep(2.95, 3.4, lie.y);
      float ripple = .86 + .14 * sin(lie.y * 13. - clock * 9. + lie.x * 5.);
      diffuseColor.rgb = mix(diffuseColor.rgb, thin, past * .3) * ripple;
      diffuseColor.a = front * mix(mix(stream, stream * stream, past), .4, smoothstep(6.2, 7.2, lie.y)) * mix(.8, .55, past) * smoothstep(8.3, 6.9, lie.y);`);
  };
  red.position.set(0, .04, .2);
  red.renderOrder = 2;
  red.visible = false;
  scene.add(red);
  const rain = new T.InstancedMesh(new T.PlaneGeometry(.012, .34), new T.MeshBasicMaterial({ color: LOOK.rain, transparent: true, opacity: .7, depthWrite: false }), 150), streak = new T.Object3D();
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  // ---- The work ----
  let turn = 0, step = "dig", held = false, let_ = false, age = 0, sent = false, scrub = null, help = null, carry = null, pat = null, pour = null, jump = 0;
  const plot = () => plots[turn], z = () => .1;
  // Until it is taken up a thing lies where it lay; the finger's flat is the one of the row.
  const lying = () => { const from = step === "water" ? CAN : TRAY; return stage.along({ x: plot().x + from.x, y: from.y, z: from.z }, "z", z()); };
  const waits = () => !carry.taken && !carry.slips && carry.help.effort === 0 && carry.rest.x === carry.from.x;
  function lay() { const at = lying(); for (const p of [carry.from, carry.rest, carry.raw, carry]) { p.x = at.x; p.y = at.y; } }
  const screen = (x, y, depth = 0) => stage.project(x, y, depth);
  const handAt = hand => stage.onto(hand.x, hand.y, "z", z());
  function begin(name) {
    step = name;
    age = 0;
    held = false;
    const p = plot(), first = turn === 0 && !again;
    for (const other of plots) other.mark.visible = other === p && (name === "dig" || name === "plant");
    stage.say(words[name]);
    if (name === "dig") {
      scrub = newScrub(Array.from({ length: PLANTS[turn].rows }, () => [0, 0, 0]));
      help = newPullHelp();
      help.age = turn * 1.6;
      const at = side => () => screen(p.x + side * .16, .04, 0);
      stage.hint(first ? at(-1) : null, at(1));
    } else if (name === "plant") {
      carry = newCarry(lying(), { x: p.x, y: .0 }, .34);
      known();
      stage.hint(first ? () => screen(p.x + TRAY.x, TRAY.y + .2, TRAY.z) : null, () => screen(p.x, .3, .1));
    } else if (name === "pat") {
      pat = newPat(PLANTS[turn].pats);
      stage.hint(first ? () => screen(p.x, .05, .1) : null, undefined, "taps");
    } else if (name === "water") {
      pour = newPour(PLANTS[turn].water);
      help = newPullHelp();
      carry = newCarry(lying(), { x: p.x - .4, y: .42 }, .3);
      known();
      stage.hint(first ? () => screen(p.x + CAN.x, .2, CAN.z) : null, () => screen(p.x - .4, .56, z()));
    } else if (name === "grown") {
      stage.hint(null);
      stage.say(words.grown[turn], true);
      kelpFeedback(stage.audio, "grow", turn);
      sparks.throw({ x: p.x, y: .45, z: .05 }, { n: 10, out: .5, up: .7, fall: .5, life: .8, spread: .15 });
    } else if (name === "rain") {
      for (const other of plots) other.mark.visible = false;
      stage.hint(null);
      stage.say(words.rest);
      stage.look(0, -.1, -.9, 5.4, 4.2, false, .8);
      stage.low = .3;
      box.visible = can.visible = false;
      for (const node of others) node.visible = true;
      mounds.visible = true;
    }
    if (name === "dig") {
      stage.look(p.x, ...LOOKS);
      if (turn) p.plant.visible = true;
    }
  }
  // From the second plant on, a hand that does not get there is helped sooner.
  const known = () => { carry.age = turn * 2; carry.help.age = turn * 1.6; };
  const lies = hand => { const p = stage.onto(hand.x, hand.y, "y", 0), here = plot(); return p && Math.hypot(p.x - here.x, (p.z - .02) * .8) < Math.max(.55, 62 / stage.unit); };
  const game = {
    take(hand) {
      if (step === "rain") { if (age > RAIN.skip) jump = 1; return; }
      if (step === "plant") {
        const p = handAt(hand);
        if (Math.hypot(p.x - carry.x, p.y - carry.y - .22) > Math.max(.36, 52 / stage.unit)) return;
        held = carry.taken = true;
        carryTake(carry, p);
        stage.cue("grab");
      } else if (step === "water") {
        const p = handAt(hand);
        if (Math.hypot(p.x - carry.x, p.y - carry.y - .16) > Math.max(.34, 56 / stage.unit)) return;
        held = carry.taken = true;
        carryTake(carry, p);
        stage.cue("grab");
      } else if (step === "dig" || step === "pat") held = true;
    },
    move(hand) { if (held && (step === "plant" || step === "water")) carryTo(carry, handAt(hand)); },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps }, p = plot();
      let_ = false;
      age += dt;
      if ((step === "plant" || step === "water") && waits()) lay();
      if (step === "dig") {
        // Lengths of the rule are finger widths; the clods are where the screen shows them.
        const w = 46, shells = p.shells.map(s => { const at = screen(p.x + s.x, .04, s.z); return { x: at.x / w, y: at.y / w }; });
        const assisted = helpPull(help, dt, held && lies(hand) ? 0 : hand.moved, hand.taps, true), rest = scrub.grip.findIndex(g => g > 0);
        const at = assisted ? shells[rest] : { x: hand.x / w, y: hand.y / w };
        const moved = assisted ? 1.2 : hand.moved * 40 / w + (hand.pressed && lies(hand) ? .5 : 0);
        for (const event of scrubStep(scrub, { ...at, down: held || assisted || hand.taps > 0, moved }, shells, dt)) {
          if (event.type === "off") {
            p.list[event.shell].visible = false;
            crumbs.throw({ x: p.x + p.shells[event.shell].x, y: .06, z: p.shells[event.shell].z, floor: 0 }, { n: 5, out: .5, up: .9, life: .5 });
            stage.cue("off", .1);
          } else if (event.type === "clean") { begin("plant"); stage.cue("notch", .4); }
        }
      } else if (step === "plant") {
        if (carryStep(carry, touch, dt)) { begin("pat"); stage.cue("clunk", .4); }
      } else if (step === "pat") {
        const before = pat.done;
        if (carry) carryStep(carry, touch, dt);
        const on = lies(hand);
        if (patStep(pat, { pressed: hand.pressed && on || hand.taps > 0 && !on, held, moved: on ? hand.moved : hand.moved * .5 }, on ? dt : 0)) {
          p.squash = 1;
          kelpFeedback(stage.audio, "press", Math.round(pat.done));
          crumbs.throw({ x: p.x, y: .05, z: .1, floor: 0 }, { n: 4, out: .45, up: .5, life: .4, spread: .2 });
        }
        if (pat.done >= pat.need && before < pat.need) begin("water");
      } else if (step === "water") {
        // The can stays where it is brought: the pouring, not the arriving, is the work.
        const inside = carry.inside;
        if (carryStep(carry, touch, dt)) carry.done = false;
        carry.inside = Math.min(inside + dt, 0);
        if (!held && closeness(carry) > .3) { carry.rest.x = carry.goal.x; carry.rest.y = carry.goal.y; }
        const close = closeness(carry), flow = smooth(close * 2.2);
        if (flow > .3) {
          if (Math.floor(age * 30) !== Math.floor((age - dt) * 30)) drops.throw({ x: carry.x + .4, y: carry.y + .1, z: z(), floor: .02 }, { n: 2, out: .12, up: -.4, fall: 5, life: .5, spread: .05 });
          if (Math.floor(age * 7) !== Math.floor((age - dt) * 7)) stage.audio.noise(.16, .07, 2300);
        }
        if (pourStep(pour, close, dt)) begin("grown");
        p.wetness = pour.given / pour.need;
      } else if (step === "grown") {
        if (age > (turn < 2 ? .95 : 1.1)) { if (turn < 2) { turn++; begin("dig"); } else begin("rain"); }
      } else if (step === "rain") {
        if (jump && age < RAIN.end) { age = RAIN.end; jump = 0; }
        const now = rainAt(age);
        others.forEach((node, i) => {
          const u = clamp((now.others * (others.length + 1.5) - i) / 1.5, 0, 1), k = smooth(u) * (reduced ? 1 : 1 + .22 * Math.sin(Math.PI * u));
          if (node.scale.x < .1 && k > .1) stage.audio.tone(430 + 50 * i, 520 + 50 * i, .09, .08);
          node.scale.setScalar(Math.max(.001, k));
        });
        mounds.scale.y = Math.max(.001, smooth(now.others * 1.4));
        if (age >= RAIN.rain && age - dt < RAIN.rain) stage.audio.noise(2.8, .16, 3200);
        red.visible = now.run > 0;
        reach.value = now.run;
        clock.value = time;
        rain.visible = now.rain > .02 && !reduced;
        rain.material.opacity = .7 * now.rain;
        if (rain.visible) {
          for (let i = 0; i < rain.count; i++) {
            const fall = (seed(i * 3.1) + time * (1.5 + .4 * seed(i))) % 1;
            streak.position.set((seed(i * 5.3) - .5) * 7, 3.4 - fall * 3.6, -1.6 + 3.4 * seed(i * 7.7));
            streak.rotation.z = -.08;
            streak.updateMatrix();
            rain.setMatrixAt(i, streak.matrix);
          }
          rain.instanceMatrix.needsUpdate = true;
        }
        if (age > RAIN.said) stage.say(words.done, true);
        if (!sent && age > RAIN.end + 1.3) { sent = true; onDone?.({ planted: 3 }); }
      }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      const quick = toward(12, dt);
      plots.forEach((one, i) => {
        const now = i === turn, dug = i < turn ? 1 : now && step === "dig" ? 1 - scrub.grip.reduce((a, b) => a + b, 0) / scrub.grip.length : now ? 1 : 0;
        const covered = i < turn ? 1 : now ? step === "pat" ? pat.done / pat.need : step === "dig" || step === "plant" ? 0 : 1 : 0;
        one.open = mix(one.open, dug, quick);
        one.cover = mix(one.cover, covered, quick);
        one.squash = Math.max(0, (one.squash ?? 0) - dt * 5);
        one.hole.scale.set(.001 + .165 * smooth(one.open), 1, .001 + .125 * smooth(one.open));
        one.hole.visible = one.cover < .95;
        for (const heap of one.heaps) {
          const size = .001 + .105 * smooth(one.open) * (1 - one.cover);
          heap.scale.set(size * 1.25, size * .8, size);
          heap.position.x = Math.sign(heap.position.x) * mix(.24, .1, one.cover);
        }
        const k = one.cover, press = Math.sin(one.squash * Math.PI);
        one.mound.scale.set(.001 + .2 * k * (1 + .1 * press), .001 + .075 * k * (1 - .45 * press), .001 + .16 * k * (1 + .1 * press));
        one.wet.material.opacity = .75 * (i < turn ? 1 : one.wetness);
        one.mark.material.opacity = .45 + .3 * Math.sin(time * 3.4);
        one.perk = mix(one.perk, i < turn || now && ["grown", "rain"].includes(step) ? 1 : 0, toward(5, dt));
        const { plant } = one;
        if (i > turn) return;
        const inHole = !now || !["dig", "plant"].includes(step);
        if (now && step === "dig") { plant.position.set(one.x + TRAY.x, TRAY.y, TRAY.z); plant.rotation.z = -.5; plant.scale.setScalar(.86); }
        else {
          const near = inHole ? 1 : clamp(1 - Math.hypot(carry.x - carry.goal.x, carry.y - carry.goal.y) / Math.hypot(carry.from.x - carry.goal.x, carry.from.y - carry.goal.y), 0, 1);
          plant.position.set(inHole ? mix(plant.position.x, one.x, quick) : carry.x, inHole ? mix(plant.position.y, -.02, quick) : Math.max(-.02, carry.y), 0);
          if (!inHole) { const deep = mix(TRAY.z, 0, waits() ? 0 : smooth(near * 1.4)), at = stage.along({ x: carry.x, y: carry.y, z: z() }, "z", deep); plant.position.set(at.x, Math.max(-.02, at.y), deep); }
          // It stands up as it comes to the hole, and firm once the earth is down.
          const loose = inHole ? .16 * (1 - one.cover) * Math.sin(time * 2.4) * (reduced ? 0 : 1) : -.5 * (1 - smooth(near * 1.25));
          plant.rotation.z = mix(plant.rotation.z, loose, quick);
          const lift = 1 + (reduced ? 0 : .16 * Math.sin(Math.PI * clamp(one.perk, 0, 1)));
          plant.scale.set(mix(.86, 1, one.perk) * (2 - lift) ** .5, mix(.86, 1.06, one.perk) * lift, mix(.86, 1, one.perk));
        }
      });
      seedling.userData.update(reduced ? 0 : dt, rain.visible ? "rain" : undefined);
      const along = plot().x;
      box.position.x = mix(box.position.x, along + TRAY.x, toward(6, dt));
      box.position.z = TRAY.z;
      if (step === "water") {
        const deep = waits() ? CAN.z : mix(CAN.z, .1, smooth(clamp((carry.y - carry.from.y) / (carry.goal.y - carry.from.y), 0, 1) * 1.3)), at = stage.along({ x: carry.x, y: carry.y, z: z() }, "z", deep);
        can.position.set(at.x, Math.max(0, at.y), deep);
        can.rotation.z = mix(can.rotation.z, -.08 - .72 * smooth(closeness(carry) * 2.2), quick);
      } else {
        can.position.x = mix(can.position.x, along + CAN.x, toward(6, dt));
        can.position.y = mix(can.position.y, 0, quick);
        can.position.z = mix(can.position.z, CAN.z, quick);
        can.rotation.z = mix(can.rotation.z, 0, quick);
      }
      crumbs.step(dt);
      drops.step(dt);
      sparks.step(dt);
    },
  };
  box.position.x = SPOTS[0] + TRAY.x;
  can.position.set(SPOTS[0] + CAN.x, 0, CAN.z);
  stage.low = .8;
  stage.look(SPOTS[0], ...LOOKS, true);
  stage.play(game);
  begin("dig");
  return { close: stage.close, stage, get state() {
    const x = plot().x, spot = screen(x, .05, .05), carried = carry && screen(carry.x, carry.y + .2, z()), aim = carry && screen(carry.goal.x, carry.goal.y + .2, z());
    return { step, turn, held, age, pat, pour, at: step === "plant" || step === "water" ? carried : spot, to: step === "plant" || step === "water" ? aim : spot };
  } };
}
