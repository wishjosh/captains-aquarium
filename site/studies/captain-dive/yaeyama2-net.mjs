// The net comes off the young clams a month later: each corner is pressed until its peg lets go, then the hand draws
// the net back. The rock and its holes are the first chapter's (yaeyama-clam.mjs); three of the ten holes are empty.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid74";
import { LOOK, bits, colour, fitted, pieces, put, stone } from "./yaeyama-hands-shapes.mjs?v=kid74";
import { carryStep, carryTake, carryTo, clamp, mix, newCarry, newPins, pinStep, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid74";
import { helpPull, newPullHelp } from "./far-pull-rules.mjs?v=kid74";
import { loadLife } from "./yaeyama-life.mjs?v=kid74";
import { paint } from "./palette.mjs?v=kid74";

const words = { free: "귀퉁이를 꾹 눌러 풀어요.", peel: "그물을 위로 끌어 걷어요.", open: "조개가 입을 벌려요!" };
// The holes of the rock in the first chapter's order, and the ones no clam is left in.
export const HOLES = [[-.72, .62], [0, .7], [.72, .62], [-1.08, -.02], [-.36, .04], [.36, .04], [1.08, -.02], [-.72, -.66], [0, -.6], [.72, -.66]].map(([x, z]) => ({ x, z }));
export const EMPTY = Object.freeze([4, 6, 7]);
// A month older than when they were put in (.36).
const SIZE = .4, NET = { x: 1.42, back: -1.04, front: 1.02 };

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

export async function open(host, { reduced = false, again = false, onDone, onLeave, audio, alive = HOLES.length - EMPTY.length } = {}) {
  const stage = await handStage(host, { name: "그물 걷기", reduced, onLeave, audio, pitch: .86, fov: 24 });
  const { scene } = stage, sea = { ...paint.okinawa, ...paint.okinawaSummer }, look = LOOK.rock, gone = EMPTY.slice(0, clamp(HOLES.length - alive, 0, EMPTY.length));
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
  scene.add(floor.mesh({}));
  sunny(scene.children.at(-1).material, clock);
  const hole = pieces();
  HOLES.forEach((h, i) => {
    hole.add(new T.RingGeometry(.13, .2, 16).rotateX(-Math.PI / 2), look.side, put(h.x, .004, h.z));
    hole.add(new T.CircleGeometry(.155, 16).rotateX(-Math.PI / 2), look.hole, put(h.x, .008, h.z));
    // An empty one holds a little sand.
    if (gone.includes(i)) for (let k = 0; k < 3; k++) hole.add(new T.CircleGeometry(.075 - .018 * k, 8).rotateX(-Math.PI / 2), look.top, put(h.x + .05 * (k - 1), .01 + .002 * k, h.z + .03 * (k % 2)));
  });
  const holes = new T.Mesh(hole.geometry(), new T.MeshBasicMaterial({ vertexColors: true }));
  scene.add(holes);

  // ---- The clams that are left, shut a little under the net ----
  const clams = HOLES.flatMap((h, i) => {
    if (gone.includes(i)) return [];
    const body = fitted(make("clam", { young: true, tint: i % 3 }), SIZE, "x", { floor: false }), clam = new T.Group();
    clam.add(body);
    clam.position.set(h.x, .035, h.z);
    clam.rotation.y = .24 * Math.sin(i * 2.6);
    scene.add(clam);
    return [{ node: clam, body, i, open: .12, woke: -1 }];
  });
  const sand = bits(scene, sea.sand, 30, .03), sparks = bits(scene, paint.foam, 40, .028), air = bits(scene, LOOK.tub.rim, 40, .025, new T.IcosahedronGeometry(1, 0));

  // ---- The net, pegged down at its four corners ----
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
  const roll = new T.Mesh(new T.CylinderGeometry(.1, .1, NET.x * 2 + .1, 9).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: look.basket, flatShading: true }));
  roll.visible = false;
  scene.add(net, roll);
  const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ x: x * NET.x * .96, z: z < 0 ? NET.back + .05 : NET.front - .05 }));
  const pegShape = pieces().add(new T.CylinderGeometry(.11, .11, .07, 9), look.peg, put(0, .1, 0)).add(new T.CylinderGeometry(.035, .015, .2, 6), look.side, put(0, -.02, 0)).geometry();
  const pegs = CORNERS.map(c => {
    const peg = new T.Mesh(pegShape, new T.MeshLambertMaterial({ vertexColors: true })), mark = new T.Mesh(new T.RingGeometry(.17, .21, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, depthWrite: false }));
    peg.position.set(c.x, .04, c.z);
    mark.position.set(c.x, .03, c.z);
    mark.renderOrder = 4;
    scene.add(peg, mark);
    return { peg, mark };
  });


  // ---- The work ----
  let step = "free", age = 0, held = false, let_ = false, carry = null, sent = false, spread = 1, idleSparkle = 0, corner = -1, help = newPullHelp();
  const pins = newPins(), loose = [0, 0, 0, 0], px = (x, y, z) => stage.project(x, y, z), flatAt = hand => stage.onto(hand.x, hand.y, "y", .05);
  const cornerNear = hand => {
    let best = -1, far = Math.max(58, .5 * stage.unit);
    CORNERS.forEach((c, i) => { const p = px(c.x, .05, c.z), d = Math.hypot(p.x - hand.x, p.y - hand.y); if (pins[i] < 1 && d < far) { far = d; best = i; } });
    return best;
  };
  function begin(name) {
    step = name;
    age = 0;
    held = false;
    stage.say(words[name], name === "open");
    if (name === "free") stage.hint(again ? null : () => px(CORNERS[2].x, .1, CORNERS[2].z), undefined, true);
    else if (name === "peel") {
      roll.visible = true;
      carry = newCarry({ x: 0, y: NET.front }, { x: 0, y: NET.back }, .34);
      stage.hint(again ? null : () => px(0, .1, NET.front), () => px(0, .1, NET.back));
    } else {
      stage.hint(null);
      stage.cue("free", .6);
      stage.look(0, 0, .02, 3.1, 2.4);
    }
  }
  // A corner that lets go: its peg springs out and the net lifts there.
  function letGo(i) {
    const c = CORNERS[i];
    stage.cue("pop", .7);
    sand.throw({ x: c.x, y: .05, z: c.z, floor: 0 }, { n: 7, out: .45, up: .7, life: .5, spread: .1 });
    air.throw({ x: c.x, y: .08, z: c.z }, { n: 3, out: .1, up: .5, fall: -.4, life: .9, spread: .05 });
    if (pins.every(p => p >= 1)) begin("peel");
    else if (!again) { const next = CORNERS[pins.findIndex(p => p < 1)]; stage.hint(() => px(next.x, .1, next.z), undefined, true); }
  }
  const game = {
    take(hand) {
      if (step === "free") held = true;
      else if (step === "peel") {
        const p = flatAt(hand), at = px(clamp(p.x, -NET.x, NET.x), .1, carry.y);
        if (Math.hypot(at.x - hand.x, at.y - hand.y) > 66) return;
        held = true;
        carryTake(carry, { x: 0, y: p.z });
        stage.cue("grab");
      } else if (age > 1.2) age = Math.max(age, 9);
    },
    move(hand) { if (held && step === "peel") carryTo(carry, { x: 0, y: clamp(flatAt(hand).z + carry.off.y, NET.back - .1, NET.front) - carry.off.y }); },
    drop() { if (held) { held = false; let_ = true; } },
    frame(dt, time) {
      const { hand } = stage, touch = { held, let: let_, moved: hand.moved, taps: hand.taps }, quick = toward(13, dt);
      let_ = false;
      age += dt;
      clock.value = time;
      if (step === "free") {
        corner = held || hand.taps ? cornerNear(hand) : -1;
        const before = corner >= 0 ? pins[corner] : 0;
        let out = pinStep(pins, corner, { held, taps: hand.taps }, dt);
        // A hand that finds no corner is helped to the next one.
        if (out < 0 && helpPull(help, dt, corner < 0 ? hand.moved : 0, corner < 0 ? hand.taps : 0, true)) { out = pins.findIndex(p => p < 1); pins[out] = 1; }
        if (out < 0 && corner >= 0 && Math.floor(before * 3) !== Math.floor(pins[corner] * 3)) stage.audio.tone(230 + 60 * pins[corner], 250 + 70 * pins[corner], .06, .06);
        if (out >= 0) letGo(out);
      } else if (step === "peel") {
        const was = carry.y;
        if (carryStep(carry, touch, dt)) begin("open");
        else if (held && Math.floor(was * 7) !== Math.floor(carry.y * 7)) stage.audio.noise(.06, .06, 1500);
      } else {
        carryStep(carry, touch, dt);
        clams.forEach((c, n) => {
          if (c.woke >= 0 || age < .5 + n * .26) return;
          c.woke = 0;
          stage.audio.tone(380 + 46 * n, 470 + 52 * n, .16, .08);
          sparks.throw({ x: c.node.position.x, y: .2, z: c.node.position.z }, { n: 5, out: .35, up: .5, fall: .3, life: .8, spread: .1 });
          air.throw({ x: c.node.position.x, y: .1, z: c.node.position.z }, { n: 3, out: .08, up: .5, fall: -.4, life: 1, spread: .05 });
        });
        if (!sent && age > 4.4) { sent = true; onDone?.({ alive: clams.length }); }
      }
      if (stage.closed) return;

      // ---- Drawn from what the rules say ----
      for (const c of clams) {
        if (c.woke >= 0) c.woke += dt;
        // Light comes to the ones the net has left, and they part their lips a little; then each opens at its own time.
        const free = step === "free" ? 0 : c.node.position.z > (carry?.y ?? 9) ? .25 : 0;
        const wide = c.woke >= 0 ? .84 + .16 * Math.sin(time * 1.1 + c.i * 1.7) : .12 + free;
        c.open = mix(c.open, wide, toward(c.woke >= 0 ? 2 : 4, dt));
        c.node.scale.setScalar(c.woke >= 0 && !reduced ? 1 + .1 * Math.sin(Math.PI * clamp(c.woke / .8, 0, 1)) : 1);
        c.body.userData.update(dt, { open: c.open });
      }
      spread = step === "free" ? 1 : step === "peel" ? clamp((carry.y - NET.back) / span, 0, 1) : mix(spread, 0, quick);
      const list = sheetShape.attributes.position;
      for (let i = 0; i < loose.length; i++) loose[i] = mix(loose[i], pins[i] >= 1 ? 1 : .22 * pins[i], toward(9, dt));
      for (let i = 0; i < list.count; i++) {
        const x = flat[i * 3], v = (flat[i * 3 + 2] + span / 2) / span, side = Math.abs(x) / NET.x, right = (x / NET.x + 1) / 2;
        // Where a corner is free the net lifts and moves with the swell.
        const free = mix(mix(loose[0], loose[1], right), mix(loose[2], loose[3], right), v);
        const y = .17 - .13 * side ** 6 * (1 - free) - .13 * Math.abs(v * 2 - 1) ** 6 * (1 - free) + free * (.05 * side ** 4 + (reduced ? 0 : .035 * Math.sin(time * 2 + x * 3 + v * 5)));
        list.setXYZ(i, x, y, NET.back + v * span * spread);
      }
      list.needsUpdate = true;
      net.visible = spread > .01;
      map.repeat.y = Math.max(.01, 12 * spread);
      if (roll.visible) {
        roll.position.set(0, .15, NET.back + span * spread);
        roll.rotation.x = spread * 14;
        const thick = 1 - .55 * spread;
        roll.scale.set(1, thick, thick);
      }
      pegs.forEach(({ peg, mark }, i) => {
        const p = pins[i], c = CORNERS[i];
        if (p < 1) { peg.position.y = .04 + .1 * p; peg.rotation.z = reduced ? 0 : .12 * p * Math.sin(time * 30); }
        else {
          // Out: it hops aside and lies on the sand beside the rock.
          peg.userData.out = Math.min(1, (peg.userData.out ?? 0) + dt / .45);
          const u = peg.userData.out;
          peg.position.set(c.x + Math.sign(c.x) * .36 * u, mix(.14, -.44, u * u) + (reduced ? 0 : .5 * Math.sin(Math.PI * u)), c.z + Math.sign(c.z) * .3 * u);
          peg.rotation.z = -Math.sign(c.x) * 1.4 * u;
        }
        mark.visible = p < 1;
        mark.scale.setScalar(1.25 - .3 * p + (reduced ? 0 : .06 * Math.sin(time * 4 + i)));
      });
      idleSparkle -= dt;
      if (idleSparkle < 0 && !reduced) { idleSparkle = .8; const c = clams[Math.floor(Math.random() * clams.length)]; if (c.open > .5) air.throw({ x: c.node.position.x, y: .1, z: c.node.position.z }, { n: 1, out: .04, up: .4, fall: -.3, life: 1.1, spread: .04 }); }
      sand.step(dt);
      sparks.step(dt);
      air.step(dt);
    },
  };
  stage.look(0, 0, .02, 3.3, 2.7, true);
  stage.play(game);
  begin("free");
  return { close: stage.close, stage, get state() {
    let from = null, to = null;
    if (step === "free") { const c = CORNERS[Math.max(0, pins.findIndex(p => p < 1))]; from = to = px(c.x, .05, c.z); }
    if (step === "peel") { from = px(.4, .1, carry.y); to = px(.4, .1, NET.back); }
    return { step, held, age, pins: [...pins], at: from, to };
  } };
}
