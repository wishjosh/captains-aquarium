// Spring's school of anchovy and the stone weir as the dive draws them. The rules are in reef-meldrive.mjs.
// The weir: low piled basalt, two faces with a cap, gentle to the sea and upright to the shore (as recorded).
// The mouth, the streaks of the currents and the mark that shows the way are staging for the play.
import { bottom, zAt } from "./reef-sea.mjs?v=kid58";
import { paint } from "./palette.mjs?v=kid58";
import {
  MEL, WEIR, MOUTH, INSIDE, CURRENTS, newDrive, stepDrive, keepOutOfWeir, weirStones, flowAt, wayFrom, melWords, slideView, STAND, standFrom, VIEW,
} from "./reef-meldrive.mjs?v=kid58";

const seed = i => { const x = Math.sin(i * 78.233 + 19.31) * 43758.5453; return x - Math.floor(x); };
const ease = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
// The open sand the dive begins over reaches this far offshore.
const LANE = zAt(17);
// Keep the first look within a short, level slide. A distant weir gets a named pointer.
const FIRST_LOOK = { seconds: 2.6, reach: 6.4, out: .95, hold: 1.25 };

// A stone shaded darker toward its foot, as the sea's other loose stones are.
function stoneGeometry(T) {
  const g = new T.DodecahedronGeometry(1), p = g.attributes.position, colors = [];
  const shade = y => .6 * (1 - T.MathUtils.smoothstep(y, -.7, .75));
  for (let i = 0; i < p.count; i += 3) {
    const face = shade((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3);
    for (let j = i; j < i + 3; j++) {
      const k = .7 * face + .3 * shade(p.getY(j));
      colors.push(1 - k, 1 - k * .86, 1 - k * .68);
    }
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}

function buildWeir(T, scene) {
  const items = [], o = new T.Object3D(), tones = [...paint.stone, ...paint.stone, paint.shore[0], paint.shore[2]];
  const put = (x, z, w, h, r, turn, lift, n) => items.push([x, bottom(x, z) + lift, z, w, h, r, turn, tones[n % tones.length], (seed(n * 3 + 1) - .5) * .5]);
  weirStones().forEach((stone, i) => {
    // Along the wall and across it, at this stone.
    const ax = -Math.sin(stone.angle), az = -Math.cos(stone.angle), nx = Math.cos(stone.angle), nz = -Math.sin(stone.angle);
    const jig = k => (seed(i * 7 + k) - .5), end = stone.jamb ? 1.18 : 1;
    const at = (across, along) => [stone.x + nx * across + ax * along, stone.z + nz * across + az * along];
    // The face to the shore stands upright; the face to the sea leans, with a low skirt of stones before it.
    put(...at(-.3, .1 * jig(1)), .47 * end, .36 * end, .44 * end, i + jig(2), .3, i);
    put(...at(.26, .12 * jig(3)), .5 * end, .31 * end, .47 * end, i * 1.7 + jig(4), .24, i + 3);
    put(...at(.82, .2 * jig(5)), .42, .18, .4, i * 2.3, .1, i + 5);
    put(...at(-.02, .39 + .1 * jig(6)), .4 * end, .24 * end, .38 * end, i * .9 + 1, .62 * end, i + 2);
  });
  const stones = new T.InstancedMesh(stoneGeometry(T), new T.MeshLambertMaterial({ color: "#ffffff", flatShading: true, vertexColors: true }), items.length);
  // The dark line where the wall meets the sand.
  const foot = new T.InstancedMesh(new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.contact, transparent: true, opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    items.length);
  let feet = 0;
  items.forEach(([x, y, z, w, h, r, turn, color, roll], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, r);
    o.rotation.set(roll * .5, turn, roll);
    o.updateMatrix();
    stones.setMatrixAt(i, o.matrix);
    stones.setColorAt(i, new T.Color(color));
    if (y - bottom(x, z) > .4) return;
    o.position.set(x + .06, bottom(x, z) + .05, z + .05);
    o.scale.set(w * 1.3, 1, r * 1.3);
    o.rotation.set(0, turn, 0);
    o.updateMatrix();
    foot.setMatrixAt(feet++, o.matrix);
  });
  foot.count = feet;
  stones.name = "weir";
  foot.name = "weir-foot";
  scene.add(foot, stones);
}

// Streaks that run with a current: light drawn on the water above the sand, brighter in the middle of the flow.
function buildStreaks(T, scene) {
  const each = 11, total = each * CURRENTS.length;
  const lines = new T.InstancedMesh(new T.PlaneGeometry(.07, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), total);
  lines.name = "currents";
  lines.frustumCulled = false;
  lines.renderOrder = 2;
  scene.add(lines);
  const o = new T.Object3D(), tone = new T.Color(paint.foam), shade = new T.Color();
  return (t, share) => {
    CURRENTS.forEach((c, n) => {
      const turn = Math.atan2(c.ux, c.uz);
      for (let i = 0; i < each; i++) {
        const k = n * each + i, phase = (t * (.16 + .05 * seed(k)) * c.speed * 1.7 + seed(k + 40)) % 1;
        const across = (seed(k + 9) * 2 - 1) * c.half * .82, along = phase * c.length;
        const x = c.from.x + c.ux * along - c.uz * across, z = c.from.z + c.uz * along + c.ux * across;
        o.position.set(x, bottom(x, z) + .22 + .5 * seed(k + 3), z);
        o.rotation.set(0, turn, 0);
        o.scale.set(1, 1, .7 + .8 * seed(k + 5));
        o.updateMatrix();
        lines.setMatrixAt(k, o.matrix);
        lines.setColorAt(k, shade.copy(tone).multiplyScalar(.4 * share * flowAt(c, x, z) * Math.sin(Math.PI * phase)));
      }
    });
    lines.instanceMatrix.needsUpdate = lines.instanceColor.needsUpdate = true;
  };
}

// Three small arrowheads on the water before the school, pointing where it should go.
function buildWay(T, scene) {
  const shape = new T.Shape();
  shape.moveTo(0, .34); shape.lineTo(.34, -.12); shape.lineTo(.2, -.22); shape.lineTo(0, .08); shape.lineTo(-.2, -.22); shape.lineTo(-.34, -.12);
  const geometry = new T.ShapeGeometry(shape).rotateX(Math.PI / 2);
  const marks = [0, 1, 2].map(() => {
    const m = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: paint.signal, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false }));
    m.name = "mel-way";
    m.renderOrder = 2;
    m.visible = false;
    scene.add(m);
    return m;
  });
  let shown = 0;
  return (from, way, on, t, dt, lead = 2.7, instant = false) => {
    if (instant && !on) shown = 0;
    shown += ((on ? 1 : 0) - shown) * Math.min(1, dt * 4);
    marks.forEach((m, i) => {
      m.visible = shown > .03;
      if (!m.visible) return;
      const step = lead + i * .8 + .25 * ((t * .9) % 1), x = from.x + way.x * step, z = from.z + way.z * step;
      m.position.set(x, bottom(x, z) + .3, z);
      m.rotation.y = Math.atan2(way.x, way.z);
      m.material.opacity = shown * (.42 + .4 * Math.max(0, Math.sin(t * 5.6 - i * 1.1)));
    });
  };
}

// `world`: the sea as drawn (reef-world.mjs), with `school(kind, count, time)` for a baked school of one kind.
// `tags`: where name tags go. `radio`: shows a line from grandpa. `audio`: the dive's sounds.
export function createDrive({ world, tags, radio, audio }) {
  const { T, scene } = world, state = newDrive(), tide = { value: 0 };
  buildWeir(T, scene);
  const streaks = buildStreaks(T, scene), way = buildWay(T, scene);
  const stand = new T.Mesh(new T.RingGeometry(STAND.radius * .76, STAND.radius, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: paint.signal, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  stand.name = "mel-stand";
  stand.visible = false;
  stand.renderOrder = 2;
  scene.add(stand);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const stick = document.getElementById("stick");
  const fish = world.passers("anchovy", MEL.count, tide);
  for (const m of fish.meshes) m.name = "mel";
  scene.add(fish.group);
  // The handful the captain takes: one small bubble, the same film as the breath bubble.
  const bubble = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshPhongMaterial({
    color: paint.bubble, emissive: paint.bubbleGlow, shininess: 90, transparent: true, opacity: .4, depthWrite: false }));
  const rim = new T.Mesh(new T.TorusGeometry(.93, .043, 5, 28), new T.MeshBasicMaterial({ color: paint.bubbleRim, transparent: true, opacity: .85 }));
  bubble.add(rim);
  bubble.visible = false;
  bubble.renderOrder = 3;
  scene.add(bubble);
  const tag = (extra = "") => {
    const label = document.createElement("span");
    label.className = "tag" + extra;
    label.textContent = "";
    label.hidden = true;
    tags.append(label);
    return label;
  };
  const name = tag(), shout = tag(" engaged"), words = tag();
  shout.style.fontSize = "1.05rem";
  shout.style.padding = "4px 11px";
  shout.style.borderRadius = "14px";
  const o = new T.Object3D(), spot = new T.Vector3();
  // The bubble's rim faces the camera, which looks down from the shore side and never turns.
  o.lookAt(0, 13.6, 13);
  rim.quaternion.copy(o.quaternion);
  let told = 0, near = false, reach = Infinity, grip = null, clock = 0;
  const head = { x: 0, y: 0 }, slide = { x: 0, z: 0 };
  let firstLook, pushing = false, standRound = -1;
  const toward = (a, b) => {
    const far = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / far, z: (b.z - a.z) / far };
  };
  // A tag keeps whole on the screen and clear of the buttons down its right side.
  // Move a label to the nearest clear space around the captain, school and thumb.
  const widths = new Map(), side = { left: Infinity, bottom: 0, read: -9 };
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const around = (p, x, y) => ({ left: p.x - x, right: p.x + x, top: p.y - y, bottom: p.y + y });
  const place = (label, at, lift = 0, avoid = [], frame = tags.getBoundingClientRect()) => {
    const q = world.project(at), { width, height } = frame;
    const text = label.textContent;
    if (!widths.get(text)) widths.set(text, label.offsetWidth);
    const half = (widths.get(text) || 20 + 13 * text.length) / 2 + 6;
    if (clock - side.read > 1) {
      Object.assign(side, { left: Infinity, bottom: 0, read: clock });
      for (const item of document.querySelectorAll("#open-map, .guide-tool")) {
        const box = item.getBoundingClientRect();
        if (!box.width || box.left < frame.left + width / 2) continue;
        side.left = Math.min(side.left, box.left - frame.left - 4);
        side.bottom = Math.max(side.bottom, box.bottom - frame.top);
      }
    }
    const low = 112, high = height - 56, line = Math.max(low, Math.min(high, q.y - lift));
    const rows = [line, ...avoid.flatMap(box => [box.top - 6, box.bottom + 30])]
      .filter(y => y >= low && y <= high).sort((a, b) => Math.abs(a - line) - Math.abs(b - line));
    let best, nearest = Infinity;
    for (const y of rows) {
      const right = y - 30 < side.bottom ? Math.min(width, side.left) : width;
      const keep = x => Math.max(half, Math.min(right - half, x));
      const columns = [q.x, ...avoid.flatMap(box => [box.left - half, box.right + half])];
      for (const column of columns) {
        const x = keep(column), box = { left: x - half, right: x + half, top: y - 28, bottom: y };
        if (avoid.some(item => overlaps(box, item))) continue;
        const gap = Math.hypot(x - keep(q.x), y - line);
        if (gap < nearest) { best = { x, y }; nearest = gap; }
      }
    }
    const { x, y } = best ?? { x: Math.max(half, Math.min(width - half, q.x)), y: line };
    label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  };
  const say = (label, text, warning = false) => {
    if (label.textContent !== text) label.textContent = text;
    label.classList.toggle("warning", warning);
    label.hidden = false;
  };
  const fishHeight = (f, x, z, t, i) => {
    const floor = bottom(x, z);
    // Inside the weir the school keeps low, so that it is seen within the wall and not over it.
    return floor + Math.min(f.in ? .5 + .25 * f.lift : .95 + .55 * f.lift, -floor * .62) + .07 * Math.sin(t * 1.3 + i * 2.1);
  };

  return {
    state,
    // While the play is beside the captain the fan for following a fish is not drawn,
    // unless a fish to collect is nearer to him than the school is: `far` metres.
    get near() { return near; },
    get far() { return reach; },
    keepOut: keepOutOfWeir,
    // Where the camera looks: at the captain, but toward the weir while the school goes in.
    view(player, dt, diving, steering) {
      if (diving && !firstLook) {
        const dx = MOUTH.x - player.x, dz = MOUTH.z - player.z;
        const x = Math.sign(dx) * Math.min(VIEW.mostX, Math.max(0, Math.abs(dx) - VIEW.keepX));
        const z = Math.sign(dz) * Math.min(VIEW.mostZ, Math.max(0, Math.abs(dz) - VIEW.keepZ));
        const scale = Math.min(1, VIEW.speed * FIRST_LOOK.out / (1.5 * (Math.hypot(x, z) || 1)));
        firstLook = { age: 0, x: x * scale, z: z * scale, named: motion.matches || Math.hypot(dx, dz) > FIRST_LOOK.reach };
      }
      if (firstLook?.age < FIRST_LOOK.seconds) {
        if (!diving || steering) firstLook.age = FIRST_LOOK.seconds;
        else {
          firstLook.age += dt;
          if (!firstLook.named && !motion.matches) {
            const { age, x, z } = firstLook;
            const amount = ease(age / FIRST_LOOK.out) * ease((FIRST_LOOK.seconds - age) / (FIRST_LOOK.seconds - FIRST_LOOK.hold));
            return { ...player, x: player.x + x * amount, z: player.z + z * amount };
          }
        }
      }
      slideView(slide, state, diving && !motion.matches ? player : null, dt);
      return Math.abs(slide.x) + Math.abs(slide.z) < .01 ? player : { ...player, x: player.x + slide.x, z: player.z + slide.z };
    },
    // `captain`: the swimmer while he is free in this water, or null.
    step(captain, dt) {
      stepDrive(state, captain, dt);
      for (const event of state.events.splice(0)) {
        if (event === "in") {
          audio?.cue("recovered");
          try { navigator.vibrate?.([18, 40, 18]); } catch { /* optional haptics */ }
          grip = null;
        } else if (event === "gather") audio?.cue("secured");
        // From the second miss of a round grandpa says, once, what the school minds.
        if ((event === "part" || event === "leak") && state.misses >= 2 && told <= state.round) {
          told = state.round + 1;
          const round = state.round;
          radio?.(event === "part" ? melWords.slowTip : melWords.leakTip, {
            valid: () => state.round === round && state.phase === "herd",
          });
        }
      }
    },
    // `player`: where the captain is drawn. `diving`: he swims and nothing else holds the dive.
    frame(player, dt, t, diving) {
      tide.value = clock = t;
      const { phase, show } = state, done = phase === "in", since = state.since;
      streaks(t, Math.max(MEL.weakest, 1 - MEL.weaker * Math.max(0, state.misses - 1)));
      // The handful rides in the bubble; the rest are drawn where the rules have them.
      const held = done || phase === "leave";
      if (held && !grip) grip = { x: INSIDE.x, y: bottom(INSIDE.x, INSIDE.z) + 1.1, z: INSIDE.z };
      if (grip) {
        // Out through the mouth, then to the captain's side.
        const out = ease((since - .9) / 2.6), sideX = player.x + 1.25, sideZ = player.z + .5, sideY = player.y + .2;
        const goal = done && out > 0 ? { x: sideX, y: sideY, z: sideZ } : grip, k = Math.min(1, dt * (1.2 + 2.6 * out));
        if (done) { grip.x += (goal.x - grip.x) * k; grip.y += (goal.y - grip.y) * k; grip.z += (goal.z - grip.z) * k; }
        const size = .58 * (done ? ease(since / .8) : show);
        bubble.visible = size > .02;
        bubble.position.set(grip.x, grip.y, grip.z);
        bubble.scale.setScalar(Math.max(.001, size));
        if (!held) grip = null;
      } else bubble.visible = false;
      state.fish.forEach((f, i) => {
        const inBubble = grip && i < MEL.handful, scale = MEL.size * (.9 + .2 * seed(i + 11)) * show;
        if (inBubble) {
          const a = t * 2.1 + i * 1.257, r = .26 * bubble.scale.x / .58;
          o.position.set(grip.x + r * Math.cos(a), grip.y + .12 * Math.sin(a * 1.3 + i), grip.z + r * Math.sin(a));
          o.rotation.set(0, -a, 0);
          o.scale.setScalar(scale * .52 * bubble.scale.x / .58);
        } else {
          o.position.set(f.x, fishHeight(f, f.x, f.z, t, i), f.z);
          o.rotation.set(0, f.heading + .05 * Math.sin(t * 1.1 + i), .05 * Math.sin(t * .7 + i));
          o.scale.setScalar(Math.max(.001, scale));
        }
        o.updateMatrix();
        fish.setMatrixAt(i, o.matrix);
      });
      fish.commit();

      const main = state.main, far = Math.hypot(player.x - main.x, player.z - main.z);
      const outside = state.inside < MEL.count && (phase === "herd");
      // Beside the school: its largest group, or any fish of it that has strayed.
      let nearest = Infinity;
      if (outside) for (const f of state.fish) if (!f.in) nearest = Math.min(nearest, Math.hypot(player.x - f.x, player.z - f.z));
      const herding = diving && outside && (far < 7.5 || nearest < 5.4), rest = Math.hypot(player.x - INSIDE.x, player.z - INSIDE.z);
      // The fan stays away while the school is herded and while it turns in the weir beside the captain.
      near = herding || diving && held && rest < 7.5;
      reach = held ? rest : Math.min(far, nearest + 1.5);
      const frame = tags.getBoundingClientRect(), { width, height } = frame;
      const onScreen = q => q.x > 24 && q.x < width - 24 && q.y > 102 && q.y < height - 40;
      const thumb = [];
      if (stick && !stick.hidden) {
        const { left, top, right, bottom } = stick.getBoundingClientRect();
        thumb.push({ left: left - frame.left, top: top - frame.top, right: right - frame.left, bottom: bottom - frame.top });
      }
      const mouthSeen = onScreen(world.project(spot.set(MOUTH.x, bottom(MOUTH.x, MOUTH.z) + .5, MOUTH.z)));
      const school = world.project(spot.set(main.x, bottom(main.x, main.z) + .6, main.z)), schoolSeen = onScreen(school);
      // A school off the screen is pointed to from the captain: beside it, or anywhere on the open sand between the
      // two rocky sides, where the dive begins. Otherwise the way to the weir's mouth is marked while that is off the screen.
      const lane = Math.abs(player.x) < 9.5 && player.z > LANE;
      const seek = diving && outside && !schoolSeen && (herding || lane && far < 18);
      // And once the school is in, the weir, when it is off the screen.
      const look = diving && done && rest < 12 && !onScreen(world.project(spot.set(INSIDE.x, bottom(INSIDE.x, INSIDE.z) + .5, INSIDE.z)));
      const heading = wayFrom(main.x, main.z);
      const clearRing = (x, z) => {
        const point = world.project(spot.set(x, bottom(x, z) + .12, z));
        return onScreen(point) && !thumb.some(box => overlaps(around(point, 18, 12), box));
      };
      const footing = herding && standFrom(main.x, main.z, heading);
      const shownFooting = footing && (clearRing(footing.x, footing.z) ? footing : standFrom(main.x, main.z, heading, clearRing));
      if (standRound !== state.round) {
        standRound = state.round;
        pushing = false;
      }
      if (herding) {
        const dx = main.x - player.x, dz = main.z - player.z;
        const behind = (dx * heading.x + dz * heading.z) / (far || 1);
        if (behind < .25 && (dx * player.vx + dz * player.vz) / (far || 1) > .3) pushing = false;
        const point = shownFooting || footing;
        const onFooting = point && Math.hypot(player.x - point.x, player.z - point.z) < 1.15;
        if ((onFooting || behind > .72 && far < 3.7) && player.vx * heading.x + player.vz * heading.z > .3) pushing = true;
      }
      const showingWeir = diving && firstLook?.named && firstLook.age < FIRST_LOOK.seconds;
      const cue = state.cue, warning = cue === "fast" || cue === "leak";
      const showFooting = herding && !state.gather && !warning && !pushing && footing;
      const ringSeen = showFooting && shownFooting;
      stand.visible = !showingWeir && !seek && !!ringSeen;
      stand.material.opacity += ((stand.visible ? .87 : 0) - stand.material.opacity) * Math.min(1, dt * 8);
      if (stand.visible) stand.position.set(shownFooting.x, bottom(shownFooting.x, shownFooting.z) + .12, shownFooting.z);
      const markTime = motion.matches ? 0 : t;
      if (showingWeir) way(player, toward(player, MOUTH), true, markTime, dt, 1.5);
      else if (seek) way(player, toward(player, main), true, markTime, dt, 1.5);
      else if (look) way(player, toward(player, INSIDE), true, markTime, dt, 1.5);
      else if (showFooting && !ringSeen) way(player, toward(player, footing), true, markTime, dt, 1.5);
      else way(main, heading, !stand.visible && herding && !state.gather && !warning && !mouthSeen, markTime, dt, 2.7, stand.visible || warning);

      name.hidden = shout.hidden = words.hidden = true;
      if (herding || done || showingWeir) {
        const q = world.project(spot.set(player.x, player.y + .9, player.z));
        head.x = q.x;
        head.y = q.y;
      }
      const avoid = herding || done || showingWeir ? [...thumb, around(head, 38, 43)] : thumb;
      if (herding && schoolSeen) avoid.push(around(school, 38, 22));
      if (showingWeir) {
        const direction = toward(player, MOUTH), x = player.x + direction.x * 3.3, z = player.z + direction.z * 3.3;
        say(name, melWords.weir);
        place(name, spot.set(x, bottom(x, z) + 1.25, z), 8, avoid, frame);
      } else if (seek) {
        say(name, warning ? melWords[cue] : melWords.name, warning);
        place(name, spot.set(main.x, bottom(main.x, main.z) + 2.1, main.z), 8, avoid, frame);
      } else if (herding) {
        const word = warning || cue === "gather" ? cue : showFooting ? "behind" : cue;
        say(name, melWords[word], warning);
        place(name, spot.set(main.x, bottom(main.x, main.z) + 2.1, main.z), 8, avoid, frame);
      } else if (done && diving) {
        // Someone on the shore calls out first; then the captain's handful, and whose the rest are.
        if (since < 3.6) {
          say(shout, melWords.shout);
          place(shout, spot.set(INSIDE.x, 0, WEIR.z + 2.6), 0, avoid, frame);
        } else if (since < MEL.rest - .5 && grip) {
          spot.set(grip.x, grip.y + .8, grip.z);
          say(words, since < 7.6 ? melWords.handful : melWords.share);
          place(words, spot, 0, avoid, frame);
        }
      }
    },
  };
}
