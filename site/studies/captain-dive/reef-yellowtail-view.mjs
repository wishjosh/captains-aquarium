// Winter-only staging. The same course supplies the wake the captain sees and rides.
import { paint } from "./palette.mjs?v=kid57";
import { sea, hunt, tips, chapters } from "./reef-state.mjs?v=kid57";
import { $, say, audio, calls, ui, canvas, bottom, waterPose } from "./reef-page.mjs?v=kid57";
import { CAPTAIN, slideRocks } from "./reef-motion.mjs?v=kid57";
import { GATES, GATE_ROCKS, WINTER, newYellowtail, stepYellowtail, wakeAt, winterEase, winterWords } from "./reef-yellowtail.mjs?v=kid57";

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const swimmerLevel = (x, z) => bottom(x, z) + 1.86;

function stones(T, scene) {
  const o = new T.Object3D(), rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({ color: paint.foam, flatShading: true }), GATE_ROCKS.length * 3);
  rocks.name = "winter gates";
  GATE_ROCKS.forEach(([x, z, w, r, h], i) => {
    for (let j = 0; j < 3; j++) {
      const part = i * 3 + j;
      o.position.set(x + (j - 1) * .37, bottom(x, z) + h * (.30 + .10 * j), z + .38 * Math.sin(part * 2.2));
      o.rotation.set(.11 * j, part * 1.73, (j - 1) * .28);
      o.scale.set(w * (.74 + .12 * j), h * (.53 + .04 * j), r * (.83 - .11 * j));
      o.updateMatrix();
      rocks.setMatrixAt(part, o.matrix);
      rocks.setColorAt(part, new T.Color(paint.stone[(i + j) % paint.stone.length]));
    }
  });
  scene.add(rocks);
}

function flashGeometry(T) {
  const shape = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = i % 2 ? .22 : 1;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  return new T.ShapeGeometry(shape);
}

function drawWake(T, scene) {
  const rows = 25, lines = [-.59, 0, .59], vertices = new Float32Array(rows * lines.length * 18);
  const geometry = new T.BufferGeometry(), position = new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  const ribbon = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: paint.wake, transparent: true,
    side: T.DoubleSide, depthWrite: false, opacity: .82 }));
  ribbon.name = "winter wake";
  ribbon.frustumCulled = false;
  const tip = new T.Shape();
  tip.moveTo(0, .35); tip.lineTo(.26, -.06); tip.lineTo(.18, -.17); tip.lineTo(0, .04);
  tip.lineTo(-.18, -.17); tip.lineTo(-.26, -.06); tip.closePath();
  const arrows = new T.InstancedMesh(new T.ShapeGeometry(tip).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.foam, transparent: true, depthWrite: false, side: T.DoubleSide }), 4);
  arrows.frustumCulled = false;
  scene.add(ribbon, arrows);
  const o = new T.Object3D();
  function point(p, b, y, at) {
    vertices[at] = p.x + Math.cos(p.h) * b;
    vertices[at + 1] = y;
    vertices[at + 2] = p.z + Math.sin(p.h) * b;
  }
  return (s, y, active) => {
    const from = Math.max(-.85, s.run - WINTER.tail - winterEase(s) * .7), to = s.run - WINTER.nose;
    const light = s.scored ? clamp(1 - (s.age - s.wonAt) / .85) : 1;
    arrows.visible = ribbon.visible = active && s.mode === "pass" && light > .02 && to > from && s.visibility > .05;
    if (!ribbon.visible) return;
    const t = s.clock, length = to - from, flow = clamp(s.ride / WINTER.ride);
    ribbon.material.opacity = (.61 + .37 * flow) * s.visibility * light;
    arrows.material.opacity = (.72 + .25 * flow) * s.visibility * light;
    let a = wakeAt(s, from), at = 0;
    for (let i = 0; i < rows; i++) {
      const b = wakeAt(s, from + length * (i + 1) / rows), k = i / rows, l = (i + 1) / rows;
      for (const offset of lines) {
        const width = u => (.034 + .044 * (offset === 0) + .033 * flow) * Math.sin(Math.PI * u) ** .56;
        const u = width(k), v = width(l), wave = .064 * Math.sin(t * 7 - k * 8 + offset);
        point(a, offset + wave - u, y, at); point(a, offset + wave + u, y, at + 3);
        point(b, offset + wave + v, y, at + 6); point(a, offset + wave - u, y, at + 9);
        point(b, offset + wave + v, y, at + 12); point(b, offset + wave - v, y, at + 15);
        at += 18;
      }
      a = b;
    }
    position.needsUpdate = true;
    for (let i = 0; i < arrows.count; i++) {
      const u = (t * .72 + i / arrows.count) % 1, p = wakeAt(s, from + length * u);
      o.position.set(p.x, y + .018, p.z);
      o.rotation.set(0, -p.h, 0);
      o.scale.setScalar(Math.min(1, length * .5) * Math.sin(Math.PI * u) ** .45);
      o.updateMatrix();
      arrows.setMatrixAt(i, o.matrix);
    }
    arrows.instanceMatrix.needsUpdate = true;
  };
}

function distantSwimmers(T, school) {
  const haze = { value: 0 }, dim = new T.Color(paint.cast);
  for (const mesh of school.meshes) {
    const m = mesh.material, compile = m.onBeforeCompile, cache = m.customProgramCacheKey();
    m.customProgramCacheKey = () => `${cache}-winter-haze`;
    m.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer);
      shader.uniforms.winterHaze = haze;
      shader.uniforms.winterDim = { value: dim };
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>",
        "#include <common>\nuniform float winterHaze; uniform vec3 winterDim;")
        .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, winterDim, winterHaze);\n#include <opaque_fragment>");
    };
  }
  return haze;
}

export function createYellowtailPlay(world) {
  const { T, scene } = world, state = newYellowtail(), smallTide = { value: 0 }, bigTide = { value: 0 };
  const small = world.passers("horseMackerel", WINTER.prey, smallTide);
  const big = world.passers("amberjack", WINTER.count, bigTide);
  small.group.name = "winter horse mackerel";
  big.group.name = "winter yellowtail";
  const haze = distantSwimmers(T, big);
  scene.add(small.group, big.group);
  stones(T, scene);
  const wake = drawWake(T, scene);
  const glints = new T.InstancedMesh(flashGeometry(T), new T.MeshBasicMaterial({ color: paint.foam, transparent: true,
    depthWrite: false, opacity: .88, side: T.DoubleSide }), WINTER.prey);
  glints.frustumCulled = false;
  scene.add(glints);

  const ring = new T.Mesh(new T.TorusGeometry(.86, .039, 5, 36).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.wake, transparent: true, depthWrite: false }));
  const bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: paint.foam, transparent: true, depthWrite: false, opacity: .67 }), 5);
  bubbles.frustumCulled = false;
  const reward = world.bubble.clone();
  reward.material = world.bubble.material.clone();
  reward.name = "winter meeting bubble";
  scene.add(ring, bubbles, reward);

  const pointer = document.createElement("span");
  pointer.className = "tag engaged";
  pointer.style.pointerEvents = "none";
  pointer.hidden = true;
  $("name-tags").append(pointer);
  const o = new T.Object3D(), at = new T.Vector3();
  let active = false, hinted = false, announced = false;
  let hudBoxes = [], lastLayout = -Infinity, layoutWidth = 0, layoutHeight = 0;

  function rightEdge(w, h, y) {
    if (sea.time - lastLayout > .8 || w !== layoutWidth || h !== layoutHeight) {
      const origin = canvas.getBoundingClientRect();
      hudBoxes = [...document.querySelectorAll("#open-map, .guide-tool")].map(item => item.getBoundingClientRect())
        .filter(box => box.width && box.height && box.left > origin.left + w * .5)
        .map(box => ({ left: box.left - origin.left, top: box.top - origin.top, bottom: box.bottom - origin.top }));
      lastLayout = sea.time;
      layoutWidth = w;
      layoutHeight = h;
    }
    return hudBoxes.reduce((edge, box) => y + 18 >= box.top && y - 18 <= box.bottom ? Math.min(edge, box.left - 32) : edge, w - 47);
  }

  function message(text, seconds = 2.8) {
    say(text, seconds);
    tips.noticeUntil = tips.tipUntil;
  }

  function step(dt) {
    const p = sea.player;
    const free = sea.stage === "diving" && !sea.locked && !hunt.duel && !hunt.opponent && !chapters.chapterChase?.active &&
      !chapters.compare?.busy && !chapters.restore?.byButton && sea.homeDwell === 0 && waterPose(p.x, p.z) > .97;
    const c = free ? { x: p.x, z: p.z, heading: p.heading, vx: p.vx, vz: p.vz, pace: p.pace ?? 0 } : null;
    const events = stepYellowtail(state, c, dt);
    active = free && state.nearby && Math.hypot(p.x - WINTER.center.x, p.z - WINTER.center.z) < WINTER.leave;
    if (!active) { announced = false; return; }
    if (!announced && state.mode === "calm") {
      message(winterWords.read, 3.8);
      announced = true;
    }
    for (const event of events) {
      if (event === "signal") message(winterWords.wait, 3.2);
      if (event === "hidden") message(winterWords.hidden, 1.45);
      if (event === "pass") message(winterWords.go, 3.3);
      if (event === "together") {
        message(winterWords.hit[state.cleared.length - 1]);
        audio.cue(state.cleared.length === GATES.length ? "recovered" : "secured");
      }
      if (event === "missed") {
        if (state.misses === 2 && !hinted) {
          hinted = true;
          const cleared = state.cleared.length;
          calls.add(winterWords.hint, { valid: () => state.cleared.length === cleared });
        }
        message(winterWords.miss);
      }
      if (event === "met") {
        message(winterWords.met, 4);
        audio.cue("impact");
      }
    }
  }

  function frame(dt) {
    const p = sea.player, t = state.clock, g = GATES[state.gate];
    if (active && !hunt.tracked && !hunt.opponent) world.radar.visible = false;
    const seen = Math.abs(WINTER.center.x - p.x) < 24 && Math.abs(WINTER.center.z - p.z) < 25;
    small.group.visible = glints.visible = seen;
    big.group.visible = seen && state.visibility > .02;
    reward.visible = big.group.visible && state.bubble > .01;
    pointer.hidden = true;
    ring.visible = bubbles.visible = false;
    wake(state, swimmerLevel(g.x, g.z) + .18, active && seen);
    if (!seen) return;
    smallTide.value += dt * (state.mode === "signal" ? 1.43 : .8);
    bigTide.value += dt * (state.mode === "pass" ? 1.78 : 1.14);
    haze.value = state.shadow * .78;
    for (const [i, f] of state.prey.entries()) {
      const y = swimmerLevel(f.x, f.z) + f.y;
      o.position.set(f.x, y, f.z);
      o.rotation.set(0, Math.PI - f.h, Math.sin(t * 2.1 + i) * (.07 + f.glint * .52));
      o.scale.setScalar(.82 + .14 * Math.sin(i * 3.31));
      o.updateMatrix();
      small.setMatrixAt(i, o.matrix);
      o.position.y += .24;
      o.quaternion.copy(world.eye.quaternion);
      o.rotateZ(.32 + i * .65);
      o.scale.setScalar(f.glint * .35);
      o.updateMatrix();
      glints.setMatrixAt(i, o.matrix);
    }
    small.commit();
    glints.instanceMatrix.needsUpdate = true;
    if (big.group.visible) {
      for (const [i, f] of state.fish.entries()) {
        const y = swimmerLevel(f.x, f.z) + .84 + Math.sin(i * 2.67) * .35 - state.shadow * 1.1;
        o.position.set(f.x, y, f.z);
        o.rotation.set(0, Math.PI - f.h, .12 * Math.sin(t * 3.1 + i));
        o.scale.setScalar((2.22 + .35 * Math.sin(i * 1.8 + 1)) * (.71 + .29 * state.visibility));
        o.updateMatrix();
        big.setMatrixAt(i, o.matrix);
        if (i === 0 && reward.visible) {
          reward.position.copy(o.position);
          reward.scale.setScalar(state.bubble * 1.55);
          reward.children[0]?.quaternion.copy(world.eye.quaternion);
        }
      }
      big.commit();
    }

    if (active && state.mode === "signal") {
      const kind = winterEase(state), pulse = .5 + .5 * Math.sin(t * 4.1);
      // Let the shoal speak first. Soon the pale ring settles into the lee of the rock.
      const showing = clamp((state.age - .75 + kind * .2) / .42);
      if (showing > 0) {
        ring.visible = true;
        ring.position.set(g.wait.x, swimmerLevel(g.wait.x, g.wait.z) - .32, g.wait.z);
        ring.material.opacity = showing * (.53 + .32 * pulse);
        ring.material.color.set(state.hidden > .55 ? paint.signal : paint.wake);
        ring.scale.setScalar(1 + .14 * pulse + kind * .13);
        const q = world.project(at.copy(ring.position)), w = canvas.clientWidth, h = canvas.clientHeight;
        const y = clamp(q.y, 195, h - 151), edge = rightEdge(w, h, y);
        if (q.x < 44 || q.x > edge || q.y < 195 || q.y > h - 150) {
          const a = Math.round(Math.atan2(q.y - h * .5, q.x - w * .5) * 4 / Math.PI);
          const label = `길목 ${"→↘↓↙←↖↑↗"[(a + 8) % 8]}`;
          if (pointer.textContent !== label) pointer.textContent = label;
          ui(pointer, clamp(q.x, 41, edge), y);
          pointer.hidden = false;
        }
      }
    }
    if (active && (state.mode === "signal" || state.riding || state.mode === "pass" && state.scored && state.age - state.wonAt < .7)) {
      bubbles.visible = true;
      for (let i = 0; i < bubbles.count; i++) {
        const scored = state.mode === "pass" && state.scored;
        const u = (t * (state.riding || scored ? 2.1 : 1) + i * .217) % 1, h = p.heading;
        const side = Math.sin(i * 5.2 + t) * .38;
        const trail = -.24 - u * (state.riding ? 2.4 : .84);
        o.position.set(p.x + Math.sin(h) * trail + Math.cos(h) * side, p.y + .6 + u * .66,
          p.z - Math.cos(h) * trail + Math.sin(h) * side);
        o.quaternion.identity();
        const bright = scored ? 1 + clamp(1 - (state.age - state.wonAt) / .7) : 1;
        o.scale.setScalar(Math.sin(Math.PI * u) * (.055 + i * .014) * (1 - state.hidden) * bright);
        o.updateMatrix();
        bubbles.setMatrixAt(i, o.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    }
  }

  return { state, step, frame, get near() { return active; },
    get riding() { return active && (state.riding || state.mode === "signal" || state.mode === "pass"); },
    keepOut(p) { slideRocks(p, CAPTAIN.padding, GATE_ROCKS); },
    pose(p) { return active && state.hidden > .002 ? { ...p, winterHide: state.hidden } : p; },
  };
}
