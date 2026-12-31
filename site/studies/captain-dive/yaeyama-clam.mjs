// Young giant clams go into the holes made for them in a flat rock: each is carried to a hole, rolled until its
// lips are up, and opens. Three by hand, seven by Nagi. Then the net is drawn over them and its corners pressed down.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid72";
import { LOOK, bits, colour, fitted, pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid72";
import { carryStep, carryTake, carryTo, clamp, closeness, mix, newCarry, newPins, pinStep, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid72";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid72";
import { kelpFeedback } from "./reef-restore-feedback.mjs?v=kid72";
import { loadLife } from "./yaeyama-life.mjs?v=kid72";
import { paint } from "./palette.mjs?v=kid72";

const words = {
  put: "어린 조개를 구멍에 넣어요.", roll: "입이 위로 오게 돌려요.", open: "입을 벌렸어요!", others: "나머지는 나기가 넣어요.",
  net: "그물을 당겨 덮어요.", pin: "네 귀퉁이를 꾹 눌러요.", done: "물결에 쓸리지 않고, 물고기에게 먹히지도 않아요.",
};
// The rock's holes, the nearest row first: three by hand.
const HOLES = [[-.72, .62], [0, .7], [.72, .62], [-1.08, -.02], [-.36, .04], [.36, .04], [1.08, -.02], [-.72, -.66], [0, -.6], [.72, -.66]].map(([x, z]) => ({ x, z }));
const BASKET = [[-.42, 1.62], [0, 1.68], [.42, 1.62]], SIZE = .36, NET = { x: 1.42, back: -1.04, front: 1.02 };
// How far each of the three lies over when it is dropped in, and which way it is rolled up.
const LEAN = [1.5, -1.45, 1.3];

// Sunlight netted on whatever lies on the bottom.
function sunny(material, clock) {
  material.onBeforeCompile = s => {
    s.uniforms.clock = clock;
    s.vertexShader = "varying vec3 lies;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlies = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = "uniform float clock; varying vec3 lies;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float net = sin(lies.x * 4.6 + sin(lies.z * 3.8 + clock * .7)) + sin(lies.z * 4.1 + sin(lies.x * 4.8 - clock * .5));
      diffuseColor.rgb *= 1. + .16 * (smoothstep(1.25, 1.9, net) - .12);`);
  };
  return material;
}

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio } = {}) {
  const stage = await handStage(host, { name: "어린 대왕조개 심기", reduced, onLeave, audio, pitch: .86, fov: 24 });
  const { scene } = stage, sea = paint.okinawa, look = LOOK.rock;
  if (stage.closed) return { close() {} };
  const make = await loadLife(["clam"]);
  if (stage.closed) return { close() {} };
  scene.background = colour(sea.depths[3][1]);
  stage.light(sea.sky, sea.bounce, sea.sun, [-3, 7, 4]);
  const clock = { value: 0 };

  // ---- The bottom: pale sand, a broad flat rock with ten holes, stones about it ----
  const floor = pieces();
  floor.add(new T.PlaneGeometry(26, 26, 26, 26).rotateX(-Math.PI / 2), (p, c) => c.set(sea.depths[2][1]).lerp(colour(sea.depths[3][1]), smooth(.35 - p.z / 7)).multiplyScalar(.98 + .035 * seed(Math.round(p.x) + Math.round(p.z) * 31)), put(0, -.52, 0));
  // Soft shade under what lies on the sand.
  const shade = (x, z, wide, deep) => floor.add(new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), LOOK.tub.shade, put(x + .05, -.512, z + .03, 0, 0, 0, wide, 1, deep));
  shade(.04, .06, 1.72, 1.24);
  shade(0, 1.7, .92, .42);
  const slab = new T.CylinderGeometry(1, 1.06, .5, 22, 2), at = slab.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i)), r = Math.hypot(at.getX(i), at.getZ(i)), k = r > .1 ? 1 + .1 * (seed(Math.round(a * 11 / 3.1416) + 3) - .5) : 1, square = r > .1 ? 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1;
    // A rounded square, as flat rocks are.
    const wide = k * mix(1, square, .5);
    at.setXYZ(i, at.getX(i) * wide * 1.46, at.getY(i), at.getZ(i) * wide * 1.02);
  }
  floor.add(slab, (p, c) => c.set(p.y > -.05 ? look.top : look.side).multiplyScalar(.95 + .08 * seed(Math.round(p.x * 5) + Math.round(p.z * 7) * 3)), put(0, -.26, 0));
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + .2, r = 1.95 + .7 * seed(i * 2.3); const x = Math.cos(a) * r * 1.12, z = Math.sin(a) * r - .15, size = .22 + .3 * seed(i * 3.9); stone(floor, x, -.46, z, size, sea.stones, i); shade(x, z + size * .12, size * .82, size * .62); }
  for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .8 + .22 * seed(i); floor.add(new T.CircleGeometry(.06 + .05 * seed(i * 3), 7).rotateX(-Math.PI / 2), look.moss, put(Math.cos(a) * r * 1.3, -.004, Math.sin(a) * r * .86)); }
  // The shallow basket the young clams wait in.
  floor.add(new T.CylinderGeometry(.82, .74, .16, 18).scale(1, 1, .42), look.basket, put(0, -.42, 1.66));
  floor.add(new T.CylinderGeometry(.74, .74, .02, 18).scale(1, 1, .4), look.side, put(0, -.335, 1.66));
  scene.add(floor.mesh({}));
  sunny(scene.children.at(-1).material, clock);
  const hole = pieces();
  for (const h of HOLES) {
    hole.add(new T.RingGeometry(.13, .2, 16).rotateX(-Math.PI / 2), look.side, put(h.x, .004, h.z));
    hole.add(new T.CircleGeometry(.155, 16).rotateX(-Math.PI / 2), look.hole, put(h.x, .008, h.z));
  }
  const holes = new T.Mesh(hole.geometry(), new T.MeshBasicMaterial({ vertexColors: true }));
  scene.add(holes);
  const ring = new T.Mesh(new T.RingGeometry(.21, .245, 26).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .8, depthWrite: false })), rings = [0, 1, 2].map(i => { const one = ring.clone(); one.position.set(HOLES[i].x, .014, HOLES[i].z); scene.add(one); return one; });

  // ---- The clams ----
  const clams = HOLES.map((h, i) => {
    const body = fitted(make("clam", { young: true, tint: i % 3 }), SIZE, "x", { floor: false }), clam = new T.Group();
    clam.add(body);
    clam.rotation.order = "YZX";
    scene.add(clam);
    const [x, z] = BASKET[i] ?? [h.x, h.z];
    clam.position.set(x, -.2, z);
    clam.rotation.set(0, .3 * (i - 1), i < 3 ? 1.35 : 0);
    clam.visible = i < 3;
    return { node: clam, body, open: 0, tilt: 1.35, hole: null, hop: -1 };
  });
  const sand = bits(scene, sea.sand, 24, .03), sparks = bits(scene, paint.foam, 40, .028), air = bits(scene, LOOK.tub.rim, 24, .025, new T.IcosahedronGeometry(1, 0));

  // ---- The net ----
  const weave = document.createElement("canvas"), pen = weave.getContext("2d");
  weave.width = weave.height = 64;
  pen.strokeStyle = look.net;
  pen.lineWidth = 7;
  pen.strokeRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(weave);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const span = NET.front - NET.back, sheetShape = new T.PlaneGeometry(NET.x * 2, span, 16, 12).rotateX(-Math.PI / 2), flat = Float32Array.from(sheetShape.attributes.position.array);
  const net = new T.Mesh(sheetShape, new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false }));
  map.repeat.set(17, 12);
  net.renderOrder = 3;
  net.visible = false;
  const roll = new T.Mesh(new T.CylinderGeometry(.1, .1, NET.x * 2 + .1, 9).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: look.basket, flatShading: true }));
  roll.visible = false;
  scene.add(net, roll);
  const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ x: x * NET.x * .96, z: z < 0 ? NET.back + .05 : NET.front - .05 }));
  const pegShape = pieces().add(new T.CylinderGeometry(.11, .11, .07, 9), look.peg, put(0, .1, 0)).add(new T.CylinderGeometry(.035, .015, .2, 6), look.side, put(0, -.02, 0)).geometry();
  const pegs = CORNERS.map(c => {
    const peg = new T.Mesh(pegShape, new T.MeshLambertMaterial({ vertexColors: true })), mark = new T.Mesh(new T.RingGeometry(.17, .21, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, depthWrite: false }));
    peg.position.set(c.x, .2, c.z);
    mark.position.set(c.x, .03, c.z);
    mark.renderOrder = 4;
    peg.visible = mark.visible = false;
    scene.add(peg, mark);
    return { peg, mark };
  });

  // ---- The work ----
  let step = "put", turn = 0, age = 0, held = false, let_ = false, carry = null, pins = null, help = null, sent = false, spread = 0, idleSparkle = 0, corner = -1;
  const LIFT = .22, flatAt = (hand, y = LIFT) => stage.onto(hand.x, hand.y, "y", y);
  const free = () => [0, 1, 2].filter(i => !clams.some((c, n) => n < turn && c.hole === i));
  const px = (x, y, z) => stage.project(x, y, z);
  // Until it is taken up a clam lies in the basket; lifted, it stays under the finger.
  const waits = () => !carry.taken && !carry.slips && carry.help.effort === 0 && carry.rest.x === carry.from.x;
  function lay() { const [x, z] = BASKET[turn], at = stage.along({ x, y: -.2, z }, "y", LIFT); for (const p of [carry.from, carry.rest, carry.raw, carry]) { p.x = at.x; p.y = at.z; } }
  function begin(name) {
    step = name;
    age = 0;
    held = false;
    const first = turn === 0 && !again, clam = clams[turn];
    if (name === "put") {
      const [x, z] = BASKET[turn];
      carry = newCarry({ x, y: z }, { x: HOLES[1].x, y: HOLES[1].z }, .3);
      stage.say(words.put);
      stage.hint(first ? () => px(x, 0, z) : null, () => px(HOLES[free()[0]].x, .05, HOLES[free()[0]].z));
    } else if (name === "roll") {
      const lean = LEAN[turn];
      clam.lean = lean;
      // In pixels of the finger's way: right over is one hand's width.
      carry = newCarry({ x: lean * 62 }, { x: 0 }, 30);
      stage.say(words.roll);
      const spot = () => px(clam.node.position.x, .12, clam.node.position.z);
      stage.hint(first ? () => ({ x: spot().x + 34 * Math.sign(lean), y: spot().y }) : null, () => ({ x: spot().x - 44 * Math.sign(lean), y: spot().y - 6 }));
      stage.look(clam.node.position.x * .8, 0, HOLES[1].z + .12, 1.5, 1.5);
    } else if (name === "open") {
      stage.say(words.open, true);
      stage.hint(null);
      kelpFeedback(stage.audio, "grow", turn);
      const p = clam.node.position;
      sparks.throw({ x: p.x, y: .2, z: p.z }, { n: 10, out: .45, up: .6, fall: .4, life: .8, spread: .12 });
      air.throw({ x: p.x, y: .1, z: p.z }, { n: 5, out: .1, up: .5, fall: -.5, life: 1, spread: .05 });
    } else if (name === "others") {
      stage.say(words.others);
      stage.look(0, 0, .02, 3.3, 2.5);
      for (const one of rings) one.visible = false;
    } else if (name === "net") {
      stage.say(words.net);
      net.visible = roll.visible = true;
      carry = newCarry({ x: 0, y: NET.back }, { x: 0, y: NET.front }, .34);
      stage.hint(again ? null : () => px(0, .1, NET.back), () => px(0, .1, NET.front));
      stage.look(0, 0, .02, 3.3, 2.7);
    } else if (name === "pin") {
      pins = newPins();
      help = newPullHelp();
      for (const p of pegs) p.peg.visible = p.mark.visible = true;
      stage.say(words.pin);
      stage.hint(again ? null : () => px(CORNERS[2].x, .1, CORNERS[2].z), undefined, true);
    } else if (name === "done") {
      stage.say(words.done, true);
      stage.hint(null);
      stage.cue("free", .8);
      for (const c of clams) sparks.throw({ x: c.node.position.x, y: .2, z: c.node.position.z }, { n: 4, out: .3, up: .5, fall: .3, life: 1, spread: .1 });
    }
  }
  const cornerNear = hand => {
    let best = -1, far = Math.max(58, .5 * stage.unit);
    CORNERS.forEach((c, i) => { const p = px(c.x, .05, c.z), d = Math.hypot(p.x - hand.x, p.y - hand.y); if (pins[i] < 1 && d < far) { far = d; best = i; } });
    return best;
  };
  const game = {
    take(hand) {
      if (step === "put") {
        const p = flatAt(hand), here = px(carry.x, LIFT, carry.y);
        if (Math.hypot(here.x - hand.x, here.y - hand.y) > Math.max(50, .3 * stage.unit)) return;
        held = carry.taken = true;
        carryTake(carry, { x: p.x, y: p.z });
        stage.cue("grab");
      } else if (step === "roll") {
        const p = px(clams[turn].node.position.x, .1, clams[turn].node.position.z);
        if (Math.hypot(p.x - hand.x, p.y - hand.y) > 110) return;
        held = true;
        carryTake(carry, { x: hand.x });
        stage.cue("grab");
      } else if (step === "net") {
        const p = flatAt(hand, .05), at = px(clamp(p.x, -NET.x, NET.x), .1, carry.y);
        if (Math.hypot(at.x - hand.x, at.y - hand.y) > 62) return;
        held = true;
        carryTake(carry, { x: 0, y: p.z });
        stage.cue("grab");
      } else if (step === "pin") held = true;
      else if (step === "done" && age > .8) age = Math.max(age, 2.6);
      else if (step === "open" && age > .5) age = Math.max(age, 9);
    },
    move(hand) {
      if (!held) return;
      if (step === "put") { const p = flatAt(hand); carryTo(carry, { x: p.x, y: p.z }); }
      else if (step === "roll") carryTo(carry, { x: hand.x });
      else if (step === "net") carryTo(carry, { x: 0, y: clamp(flatAt(hand, .05).z + carry.off.y, NET.back, NET.front + .1) - carry.off.y });
    },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps }, clam = clams[turn], quick = toward(13, dt);
      let_ = false;
      age += dt;
      clock.value = time;
      if (step === "put") {
        if (waits()) lay();
        // The nearest empty hole draws it in.
        const from = carry.raw, best = free().reduce((a, b) => Math.hypot(HOLES[a].x - from.x, HOLES[a].z - from.y) <= Math.hypot(HOLES[b].x - from.x, HOLES[b].z - from.y) ? a : b);
        clam.aim = best;
        Object.assign(carry.goal, { x: HOLES[best].x, y: HOLES[best].z });
        carry.near = Math.max(.27, 32 / stage.unit);
        const was = closeness(carry);
        if (carryStep(carry, touch, dt)) {
          clam.hole = best;
          clam.down = 0;
          clam.at = { x: carry.x, z: carry.y };
          rings[best].visible = false;
          sand.throw({ x: HOLES[best].x, y: .04, z: HOLES[best].z, floor: 0 }, { n: 7, out: .4, up: .6, life: .5, spread: .12 });
          stage.cue("clunk", .4);
          begin("roll");
        } else if (was <= .2 && closeness(carry) > .2) stage.cue("taut");
      } else if (step === "roll") {
        const before = carry.x;
        if (carryStep(carry, touch, dt)) begin("open");
        else if (held && Math.floor(before / 14) !== Math.floor(carry.x / 14)) stage.audio.tone(250, 235, .04, .05);
      } else if (step === "open") {
        carryStep(carry, touch, dt);
        if (age > (turn === 0 ? 1.5 : 1)) { turn++; begin(turn < 3 ? "put" : "others"); if (turn < 3) stage.look(0, 0, 1, 2.3, 2.1); }
      } else if (step === "others") {
        for (let i = 3; i < clams.length; i++) {
          const c = clams[i], u = clamp((age - .5 - (i - 3) * .24) / .42, 0, 1);
          if (u > 0) c.node.visible = true;
          c.node.position.set(HOLES[i].x + .25 * (1 - u), .02 + (reduced ? 0 : .5 * (1 - u)), HOLES[i].z + .3 * (1 - u));
          c.tilt = .9 * (1 - u);
          if (u >= 1 && !c.set) { c.set = true; stage.audio.tone(380 + 40 * (i - 3), 330 + 40 * (i - 3), .08, .1); sand.throw({ x: HOLES[i].x, y: .03, z: HOLES[i].z, floor: 0 }, { n: 3, out: .3, up: .4, life: .4 }); }
        }
        if (age > 2.9) begin("net");
      } else if (step === "net") {
        const was = carry.y;
        const there = carryStep(carry, touch, dt);
        if (held && Math.floor(was * 7) !== Math.floor(carry.y * 7)) stage.audio.noise(.06, .06, 1500);
        if (there) { stage.cue("notch", .4); begin("pin"); }
      } else if (step === "pin") {
        carryStep(carry, touch, dt);
        corner = held || hand.taps ? cornerNear(hand) : -1;
        let gone = pinStep(pins, corner, { held, taps: hand.taps }, dt);
        // A hand that finds no corner is helped to the next one.
        if (gone < 0 && helpPull(help, dt, corner < 0 ? hand.moved : 0, corner < 0 ? hand.taps : 0, true)) { gone = pins.findIndex(p => p < 1); pins[gone] = 1; }
        if (gone >= 0) {
          stage.cue("clunk", .7);
          sand.throw({ x: CORNERS[gone].x, y: .05, z: CORNERS[gone].z, floor: 0 }, { n: 6, out: .4, up: .6, life: .5, spread: .1 });
          if (pins.every(p => p >= 1)) begin("done");
        }
      } else if (step === "done" && !sent && age > 2.6) { sent = true; onDone?.({ placed: HOLES.length, net: true }); }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      clams.forEach((c, i) => {
        const now = i === turn && i < 3, p = c.node.position;
        if (now && step === "put") {
          const near = closeness(carry), lift = held ? 1 : 0;
          c.up = mix(c.up ?? 0, lift, quick);
          // Kept under the finger: it is lifted toward the eye, not away from the hand.
          const high = mix(-.2, LIFT, waits() ? 0 : Math.max(c.up, near > 0 ? 1 : 0)), at = stage.along({ x: carry.x, y: LIFT, z: carry.y }, "y", high);
          p.set(at.x, high, at.z);
          c.tilt = mix(c.tilt, LEAN[turn], quick);
        } else if (i < 3 && c.hole !== null) {
          const h = HOLES[c.hole];
          p.set(mix(p.x, h.x, quick), mix(p.y, .03 + .05 * Math.abs(Math.sin(c.tilt)), quick), mix(p.z, h.z, quick));
          c.tilt = now && step === "roll" ? carry.x / 62 : mix(c.tilt, 0, quick);
        }
        const up = i < turn || i >= 3 && c.set || now && step === "open";
        // Open and breathing slowly, each at its own time.
        const breath = up ? .82 + .18 * Math.sin(time * 1.1 + i * 1.7) : now && step === "roll" ? .1 : 0;
        c.open = mix(c.open, breath, toward(4, dt));
        c.node.rotation.z = c.tilt;
        c.node.rotation.y = mix(c.node.rotation.y, .24 * Math.sin(i * 2.6), toward(4, dt));
        const pop = now && step === "open" && !reduced ? 1 + .16 * Math.sin(Math.PI * clamp(age / .7, 0, 1)) : 1;
        c.node.scale.setScalar(pop);
        c.body.userData.update(dt, { open: c.open });
      });
      rings.forEach((one, i) => { one.material.opacity = step === "put" ? clam?.aim === i && held ? .95 : .45 + .25 * Math.sin(time * 3.4) : .2; });
      if (net.visible) {
        spread = step === "net" ? clamp((carry.y - NET.back) / span, 0, 1) : mix(spread, 1, quick);
        const list = sheetShape.attributes.position;
        for (let i = 0; i < list.count; i++) {
          const x = flat[i * 3], v = (flat[i * 3 + 2] + span / 2) / span, side = Math.abs(x) / NET.x;
          // Loose edges lift with the swell until their corners are pressed down.
          const loose = pins ? 1 - (pins[(x > 0 ? 1 : 0) + (v > .5 ? 2 : 0)] ?? 0) : 1;
          const y = .17 - .13 * side ** 6 * (1 - loose) - .13 * Math.abs(v * 2 - 1) ** 6 * (1 - loose) + (reduced ? 0 : .035 * loose * Math.sin(time * 2 + x * 3 + v * 5));
          list.setXYZ(i, x, y, NET.back + v * span * spread);
        }
        list.needsUpdate = true;
        map.repeat.y = Math.max(.01, 12 * spread);
        roll.visible = step === "net";
        roll.position.set(0, .15, NET.back + span * spread);
        roll.rotation.x = spread * 14;
        const thin = 1 - .55 * spread;
        roll.scale.set(1, thin, thin);
      }
      pegs.forEach(({ peg, mark }, i) => {
        if (!peg.visible) return;
        peg.position.y = .2 - .16 * pins[i];
        mark.visible = pins[i] < 1;
        mark.scale.setScalar(1.25 - .3 * pins[i] + (reduced ? 0 : .06 * Math.sin(time * 4 + i)));
      });
      idleSparkle -= dt;
      if (idleSparkle < 0 && !reduced) { idleSparkle = .8; const c = clams[Math.floor(Math.random() * clams.length)]; if (c.open > .5) air.throw({ x: c.node.position.x, y: .1, z: c.node.position.z }, { n: 1, out: .04, up: .4, fall: -.3, life: 1.1, spread: .04 }); }
      sand.step(dt);
      sparks.step(dt);
      air.step(dt);
    },
  };
  stage.look(0, 0, 1, 2.3, 2.1, true);
  stage.play(game);
  begin("put");
  return { close: stage.close, stage, get state() {
    let from = null, to = null;
    if (step === "put") { from = px(carry.x, LIFT, carry.y); const h = HOLES[free()[0]]; to = px(h.x, LIFT, h.z); }
    if (step === "roll") { const c = clams[turn].node.position; from = px(c.x, .1, c.z); to = { x: from.x - carry.x, y: from.y }; }
    if (step === "net") { from = px(.4, .1, carry.y); to = px(.4, .1, NET.front); }
    if (step === "pin") { const i = pins.findIndex(p => p < 1), c = CORNERS[Math.max(0, i)]; from = to = px(c.x, .05, c.z); }
    return { step, turn, held, age, pins, at: from, to };
  } };
}
