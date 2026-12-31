// A line from the bow to a floating mooring, over a living reef.
import { handStage, T } from "./yaeyama-hands-stage.mjs?v=kid68";
import { closeCoral, colour, pieces, put } from "./yaeyama-hands-shapes.mjs?v=kid68";
import { clamp, mix, seed, smooth, toward } from "./yaeyama-hands-rules.mjs?v=kid68";
import { crossing, distance, eyeAt, haul, newLine } from "./yaeyama3-hands-rules.mjs?v=kid68";
import { dinghyHull } from "./reef-dinghy.mjs?v=kid68";
import { paint } from "./palette.mjs?v=kid68";

const words = {
  hook: "고리가 올라오면 갈고리를 걸어요.", slip: "고리가 올라올 때 다시 걸어요.",
  pull: "밧줄을 배 쪽으로 당겨요.", done: "부표에 배를 묶었어요!",
};
const sea = paint.okinawa, buoy = paint.buoy;
const xy = (x, y) => new T.Vector2(x, y);

function reef(scene) {
  const floor = pieces(), light = colour(sea.depths[3][1]);
  floor.add(new T.PlaneGeometry(24, 24, 28, 28), (p, c) => c.set(sea.depths[6][1]).lerp(light,
    smooth(.52 - p.y * .093 + .17 * Math.sin(p.x * 1.5 + p.y * .6) + .05 * Math.sin(p.x * 4 - p.y * 3))), put(0, 0, -3.4));
  for (let i = 0; i < 49; i++) {
    const x = (seed(i) - .5) * 13, y = (seed(i + 27) - .5) * 10;
    floor.add(new T.IcosahedronGeometry(.036 + .09 * seed(7 * i), 0), sea.bowl, put(x, y, -3.26, i, .2, 0, 1.2, .82, .5));
  }
  // The pale strip under the boat is the sandy bottom beside the reef.
  const sand = new T.MeshBasicMaterial({ vertexColors: true });
  const shoal = { direction: { value: xy(0, -1) }, sandTint: { value: colour(sea.depths[1][1]).lerp(colour(sea.sand), .55) } };
  sand.onBeforeCompile = s => {
    Object.assign(s.uniforms, shoal);
    s.vertexShader = "varying vec2 bed;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nbed = position.xy;");
    s.fragmentShader = "varying vec2 bed; uniform vec2 direction; uniform vec3 sandTint;\n" +
      s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float along = dot(bed, direction);
        float side = dot(bed, vec2(-direction.y,direction.x));
        float pale = 1.-smoothstep(.39,1.96,abs(side + sin(along*2.7)*.19));
        float ripple = sin(along*16. + sin(side*5.6)*.74);
        diffuseColor.rgb = mix(diffuseColor.rgb,sandTint,pale*(.47+.055*ripple));`);
  };
  scene.add(new T.Mesh(floor.geometry(), sand));
  // Leave the lane between buoy and bow sandy. The two banks turn with the layout.
  const coral = pieces();
  for (const [i, [x, y, s]] of [[-2.19, .36, 1.08], [2.23, 2.62, 1.12], [2.4, -1.96, .89], [-2.02, -2.87, .9],
    [-2.39, 3, .87], [2.54, .66, .61], [2.31, -4.21, .9]].entries()) {
    coral.add(new T.DodecahedronGeometry(1, 1), sea.bowl, put(x, y - .42, -3.09, 0, 0, i, 1.35, 1.04, .32));
    for (let j = 0; j < 3; j++) {
      const node = closeCoral(j === 1 ? "table" : "branch", j === 1 ? sea.corals[1] : paint.corals[(i + j) % 4]);
      const size = s * [1, .64, .6][j];
      const hue = colour(j === 1 ? sea.corals[1] : paint.corals[(i + j) % 4]).lerp(colour(sea.water), .115);
      coral.add(node.geometry, (p, c) => c.copy(hue).lerp(light, smooth((-2.17 - p.z) * .93) * .55),
        put(x + (j === 1 ? -.63 : j * .37), y - j * .42, -2.38, .65, i + j * 1.2, (i % 2 ? -.25 : .27), size));
      node.material.dispose();
    }
  }
  const banks = coral.mesh();
  const surface = new T.MeshBasicMaterial({ color: sea.sea, transparent: true, depthWrite: false });
  const water = { clock: { value: 0 }, eye: { value: xy(0, 0) }, boat: { value: xy(0, 0) }, axis: { value: xy(0, -1) },
    crest: { value: colour(sea.foam) }, deep: { value: colour(sea.shade) } };
  surface.onBeforeCompile = s => {
    Object.assign(s.uniforms, water);
    s.vertexShader = "varying vec2 place;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nplace = position.xy;");
    s.fragmentShader = "varying vec2 place; uniform vec2 eye, boat, axis; uniform float clock; uniform vec3 crest, deep;\n" +
      s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        vec2 edge = vec2(-axis.y, axis.x);
        vec2 u = place - boat - vec2(.063,-.10);
        float hull = length(vec2(dot(u, axis)*.68,dot(u,edge)*1.19));
        vec2 d = place - eye;
        float bob = length(d * vec2(.95,1.15)) + .019*sin(d.x*12. + clock*1.8);
        float shade = max(1.-smoothstep(.64,1.16,hull), 1.-smoothstep(.5,.72,bob));
        float net = sin(place.x*4.2 + sin(place.y*3.7 + clock*.6)) + sin(place.y*5.1 + sin(place.x*5.3 - clock*.54));
        float foam = smoothstep(.962,1.,cos(26.*bob-clock*3.1))*(1.-smoothstep(.57,1.24,bob));
        float wake = smoothstep(.963,1.,cos(hull*23.-clock*2.7))*(1.-smoothstep(.82,1.15,hull));
        float shine = max(max(foam, wake),smoothstep(1.65,2.,net)*.43);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb,deep,shade),crest,shine);
        diffuseColor.a = .23 + .31*shade + .34*shine;`);
  };
  scene.add(banks, new T.Mesh(new T.PlaneGeometry(26, 26).translate(0, 0, -.66), surface));
  return (time, eye, boat, axis, turn) => {
    banks.rotation.z = turn;
    shoal.direction.value.copy(axis);
    water.clock.value = time;
    water.eye.value.copy(eye);
    water.boat.value.copy(boat);
    water.axis.value.copy(axis);
  };
}

// Use the game's own hull section, viewed down into the boat. The deck carries spare coils of line.
function boat() {
  const b = pieces();
  const hull = dinghyHull(() => ({
    quad(a, c, d, e, tint) {
      const face = new T.BufferGeometry();
      face.setAttribute("position", new T.Float32BufferAttribute([...a, ...c, ...d, ...d, ...e, ...a], 3));
      b.add(face, tint);
    },
    part(g, x, y, z, tint) { b.add(g, tint, put(x, y, z)); },
    finish() { return b.mesh({ side: T.DoubleSide }); },
  }));
  const deck = pieces();
  for (let i = 0; i < 4; i++) deck.add(new T.TorusGeometry(.27, .043, 6, 16), paint.care.rope, put(.18, .16 + .079 * i, -.35, 1.57, 0, i, 1.5, 1, 1));
  for (const x of [-.98, .65]) deck.add(new T.BoxGeometry(.37, .1, 1.82), paint.dinghy.railTop, put(x, .51, 0));
  deck.add(new T.BoxGeometry(.45, .52, .62), paint.dinghy.motor, put(-1.95, .44, 0));
  deck.add(new T.BoxGeometry(.46, .15, .64), paint.dinghy.motorCap, put(-1.95, .74, 0));
  deck.add(new T.TorusGeometry(.26, .095, 8, 24), buoy.float, put(-.98, .66, .23, 1.57));
  for (let i = 0; i < 4; i++) deck.add(new T.TorusGeometry(.26, .102, 8, 4, .42), buoy.band, put(-.98, .66, .23, 1.57, 0, i * 1.57));
  deck.add(new T.CylinderGeometry(.113, .097, .152, 9), paint.beacon.iron, put(1.68, 1.074, 0));
  deck.add(new T.CylinderGeometry(.142, .142, .05, 10), paint.dinghy.motorCap, put(1.68, 1.167, 0));
  hull.add(deck.mesh());
  hull.rotation.x = .95;
  hull.scale.setScalar(.76);
  const root = new T.Group();
  root.add(hull);
  return root;
}

function gear(scene) {
  const ball = pieces();
  for (const [start, span, tint] of [[0, 5, buoy.float], [5, 2, buoy.band], [7, 5, buoy.float]])
    ball.add(new T.SphereGeometry(.57, 20, span, 0, 2 * Math.PI, start * Math.PI / 12, span * Math.PI / 12), tint, put(0, 0, 0, .54));
  ball.add(new T.CylinderGeometry(.23, .31, .22, 12), paint.dinghy.motor, put(0, -.48, .24, -.46));
  ball.add(new T.TorusGeometry(.285, .078, 9, 28), buoy.ring, put(0, -.76, .36));
  const eye = ball.mesh(), crook = pieces();
  crook.add(new T.TorusGeometry(.205, .073, 9, 24, 3.52), paint.beacon.iron, put(0, 0, 0));
  crook.add(new T.CylinderGeometry(.073, .074, .43, 9), paint.beacon.iron, put(.205, -.21, 0));
  crook.add(new T.SphereGeometry(.074, 9, 7), paint.beacon.iron, put(-.19, -.074, 0));
  crook.add(new T.CylinderGeometry(.13, .125, .27, 10), paint.beacon.brick, put(.205, -.43, 0));
  for (const y of [-.32, -.53]) crook.add(new T.CylinderGeometry(.138, .138, .052, 10), buoy.band, put(.205, y, 0));
  const hook = crook.mesh(), hull = boat();
  const ring = new T.Mesh(new T.RingGeometry(.436, .48, 32), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, depthWrite: false }));
  const rope = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8), new T.MeshLambertMaterial(), 45);
  rope.frustumCulled = false;
  const dummy = new T.Object3D(), up = new T.Vector3(0, 1, 0), delta = new T.Vector3();
  for (let i = 0; i < rope.count; i++) rope.setColorAt(i, colour(i % 5 === 0 ? paint.bowl.line : paint.care.rope));
  function lay(a, b, slack, across) {
    const from = new T.Vector3(a.x, a.y, 1.52), to = new T.Vector3(b.x, b.y, 1.22);
    const bend = from.clone().lerp(to, .46);
    bend.x -= across.x * slack;
    bend.y -= across.y * slack + slack * .14;
    bend.z -= slack * .9;
    const curve = new T.QuadraticBezierCurve3(from, bend, to);
    const points = curve.getPoints(rope.count);
    for (let i = 0; i < rope.count; i++) {
      const u = points[i], v = points[i + 1];
      dummy.position.copy(u).lerp(v, .5);
      const length = delta.subVectors(v, u).length();
      dummy.quaternion.setFromUnitVectors(up, delta.normalize());
      dummy.scale.set(.059, length + .009, .059);
      dummy.updateMatrix();
      rope.setMatrixAt(i, dummy.matrix);
    }
    rope.instanceMatrix.needsUpdate = true;
    return points[18];
  }
  scene.add(eye, hook, hull, ring, rope);
  return { eye, hook, hull, ring, lay };
}

export async function open(host, { reduced = false, again = false, audio, onDone, onLeave } = {}) {
  const stage = await handStage(host, { name: "부표에 배 묶기", flat: true, reduced, audio, onLeave });
  const { scene } = stage;
  stage.light(sea.sky, sea.bounce, sea.sun);
  const seaAt = reef(scene);
  const { eye, hook, hull, ring, lay } = gear(scene);
  const line = newLine(), down = xy(0, -1), across = xy(1, 0), buoyAt = xy(0, 0), bow = xy(0, 0);
  const hand = p => stage.onto(p.x, p.y), px = p => stage.project(p.x, p.y, 0);
  let step = "hook", age = 0, misses = 0, shown = 0, stretch = 0, pulse = 0, sent = false;
  let gap = 0, home, at, raw, offset, grip, held = false, wave, slip = null;
  const ready = () => stage.hand.travel > 8 && wave.ready && distance(raw, buoyAt) < Math.max(27 / stage.unit, wave.reach);
  const tip = () => grip.clone().addScaledVector(down, 68 / stage.unit);
  function hint() {
    if (again || step === "done") stage.hint(null);
    else if (step === "hook") stage.hint(() => px(at), () => px(buoyAt));
    else stage.hint(() => px(grip), () => px(tip()));
  }
  function attach() {
    // A hand that hooks and immediately pulls back needn't lift between the two.
    held = stage.hand.held;
    step = "pull";
    age = 0;
    pulse = 1;
    stage.say(words.pull);
    stage.cue("notch", .8);
    hint();
  }
  function draw(dt, time) {
    wave = eyeAt(time, misses, reduced);
    buoyAt.copy(down).multiplyScalar(-gap);
    buoyAt.y += wave.lift;
    const turn = Math.atan2(down.x, -down.y);
    eye.rotation.z = turn;
    eye.position.set(buoyAt.x - down.x * .76, buoyAt.y - down.y * .76, 0);
    ring.position.set(buoyAt.x, buoyAt.y, .53);
    ring.material.opacity = step === "hook" ? wave.ready ? .94 : .18 : pulse * .6;
    ring.scale.setScalar(1 + .3 * pulse);
    stretch = mix(stretch, held && step === "pull" ? clamp((line.grip - line.back) / 32, 0, 1) : pulse, toward(16, dt));
    pulse = Math.max(0, pulse - dt * 2.8);
    shown = mix(shown, line.amount, toward(reduced ? 20 : 6, dt));
    bow.copy(down).multiplyScalar(mix(2.57, .76, shown) - gap);
    bow.y += wave.lift * mix(.08, .75, shown);
    bow.addScaledVector(across, -.21);
    // Project the cleat on the stem, including both the pitch and the scale of the hull.
    const middle = bow.clone().addScaledVector(down, 1.68 * .76).addScaledVector(across, 1.15 * Math.cos(.95) * .76);
    hull.position.set(middle.x, middle.y, 0);
    hull.rotation.z = turn + Math.PI / 2;
    seaAt(reduced ? 0 : time, eye.position, middle, down, turn);
    if (step === "hook" && held && ready()) attach();
    if (step !== "hook") {
      at.lerp(buoyAt.clone().addScaledVector(down, .082), toward(33, dt));
    } else if (slip) {
      at.copy(slip).lerp(home, smooth(age / .54)).addScaledVector(down, .24 * Math.sin(Math.PI * smooth(age / .54)));
      if (age > .54) slip = null;
    } else at.lerp(held ? raw : home, toward(26, dt));
    hook.position.set(at.x, at.y, 1.54);
    hook.rotation.z = turn + (slip ? -.32 * Math.sin(age * 5.8) : 0);
    const knot = at.clone().addScaledVector(down, .52).addScaledVector(across, .205);
    const loose = step === "hook" ? .71 : (1 - stretch) * (1 - shown) * 1.39;
    const middleOfLine = lay(knot, bow, loose, across);
    grip = xy(middleOfLine.x, middleOfLine.y);
  }
  let landscape;
  stage.onSize = (width, height) => {
    const wide = width >= height;
    if (landscape === wide) return;
    landscape = wide;
    stage.look(0, 0, 0, wide ? 10 : 4.85, wide ? 4.15 : 7.22, true);
    down.set(wide ? .98 : .32, wide ? -.2 : -.95).normalize();
    across.set(-down.y, down.x);
    gap = wide ? 2.36 : 1.68;
    home = down.clone().multiplyScalar(1.38 - gap).addScaledVector(across, .79);
    at = step === "hook" ? home.clone() : down.clone().multiplyScalar(-gap);
    held = false;
    slip = null;
    draw(0, stage.time);
  };
  stage.say(words.hook);
  stage.play({
    take(p) {
      const h = hand(p), r = Math.max(38 / stage.unit, .67);
      if (step === "hook") {
        if (Math.min(distance(h, at), distance(h, home), distance(h, grip)) > r) return;
        if (slip && distance(h, home) < r) at.copy(home);
        slip = null;
        raw = at.clone();
        offset = at.clone().sub(h);
        stage.say(words.hook);
      } else if (step === "pull") {
        if (crossing(buoyAt, bow, h, r) === Infinity && distance(h, grip) > r && distance(h, home) > r) return;
        line.grip = line.back = 0;
      } else return;
      held = true;
      stage.cue("grab");
    },
    move(p, dx, dy) {
      if (!held) return;
      if (step === "hook") {
        const h = hand(p);
        raw.set(h.x, h.y).add(offset);
        if (distance(h, buoyAt) < distance(raw, buoyAt)) raw.set(h.x, h.y);
        if (ready()) attach();
      } else {
        const before = line.amount, gain = haul(line, dx * down.x - dy * down.y);
        if (!gain) return;
        if (line.amount >= 1) {
          held = false;
          step = "done";
          age = 0;
          pulse = 1;
          stage.say(words.done, true);
          stage.cue("free", 1);
          hint();
        } else if (Math.floor(line.amount * 3) > Math.floor(before * 3)) {
          stage.cue("clunk", .7);
          pulse = 1;
        } else if (Math.floor(line.amount * 15) > Math.floor(before * 15)) stage.cue("taut", .12);
      }
    },
    drop() {
      if (!held) return;
      held = false;
      if (step === "hook") {
        if (ready()) { attach(); return; }
        if (stage.hand.travel > 9) {
          slip = raw.clone();
          age = 0;
          if (distance(raw, buoyAt) < 1.24) {
            misses++;
            stage.say(words.slip);
            stage.cue("off");
          }
        }
      }
    },
    frame(dt, time) {
      age += dt;
      draw(dt, time);
      if (step === "done" && age > 1.7 && !sent) { sent = true; onDone?.({ moored: true }); }
    },
  });
  hint();
  return { close: stage.close, stage, get state() {
    return { step, age, held, misses, ready: wave.ready, amount: line.amount, pulls: line.pulls,
      at: px(step === "hook" ? at : grip), to: px(step === "hook" ? buoyAt : tip()), moving: !!slip };
  } };
}
