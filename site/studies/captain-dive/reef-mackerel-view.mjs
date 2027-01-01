// The shoal game in the sea: the fish drawn as one school, the glint on each, the bubble for the one that
// comes, the name over the shoal and the lines it says. The rules are in reef-mackerel.mjs.
// Made only in the season that has the game; every other sea never loads a thing of it.
import { SHOAL, places, newShoal, stepShoal, shoalNear, shoalWords, shoalEase } from "./reef-mackerel.mjs?v=kid75";
import { paint } from "./palette.mjs?v=kid75";
import { sea, hunt, tips, chapters } from "./reef-state.mjs?v=kid75";
import { $, say, audio, calls, ui, canvas, bottom, waterPose, boatRoute } from "./reef-page.mjs?v=kid75";
import { sameWater } from "./reef-collect.mjs?v=kid75";

const KIND = "horseMackerel";
// Height of the shoal over the floor: the level the captain swims at, so that beside is beside on the screen.
const LEVEL = 2.05;
// A flat four-pointed star for the glint.
function star(T) {
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, ra = i % 2 ? .16 : 1, rb = i % 2 ? 1 : .16;
    points.push(0, 0, 0, Math.cos(a) * ra, Math.sin(a) * ra, 0, Math.cos(b) * rb, Math.sin(b) * rb, 0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  return g;
}

// The ripple that says which way the shoal will turn: three light lines on the water under its front fish,
// bending to the side it will take. Built for one turn, in metres from the shoal's middle.
const RIPPLE = { lines: [-.55, 0, .55], width: .085, lead: -1.1, straight: .3, radius: 1.7, tail: 1.1, step: .2, most: 150 * Math.PI / 180 };
function ripplePoints(turn) {
  const angle = Math.min(RIPPLE.most, Math.abs(Math.atan2(Math.sin(turn.to - turn.from), Math.cos(turn.to - turn.from)))), bend = RIPPLE.radius * angle;
  const total = RIPPLE.straight + bend + RIPPLE.tail, points = [];
  let h = turn.from, x = Math.sin(h) * (SHOAL.length + RIPPLE.lead), z = -Math.cos(h) * (SHOAL.length + RIPPLE.lead);
  const count = Math.ceil(total / RIPPLE.step), rows = [];
  for (let n = 0; n <= count; n++) {
    const s = n * total / count;
    rows.push({ x, z, h, s: s / total });
    const turning = s >= RIPPLE.straight && s < RIPPLE.straight + bend;
    if (turning) h += turn.side * (total / count) / RIPPLE.radius;
    x += Math.sin(h) * total / count;
    z -= Math.cos(h) * total / count;
  }
  // Segment by segment across the three lines, so that drawing more of the list draws all three further.
  for (let n = 0; n < count; n++) for (const [k, off] of RIPPLE.lines.entries()) {
    const corner = (row, sign) => {
      // The outer lines begin a little later and end a little sooner, like rings round a stone.
      const from = k === 1 ? 0 : .08, to = k === 1 ? 1 : .9, u = (row.s - from) / (to - from);
      const wide = u <= 0 || u >= 1 ? 0 : RIPPLE.width * Math.min(1, u * 6, (1 - u) * 3);
      const o = off + sign * wide;
      return [row.x + Math.cos(row.h) * o, 0, row.z + Math.sin(row.h) * o];
    };
    const a = rows[n], b = rows[n + 1];
    points.push(...corner(a, -1), ...corner(a, 1), ...corner(b, 1), ...corner(a, -1), ...corner(b, 1), ...corner(b, -1));
  }
  return points;
}

export function createShoalPlay(world) {
  if (!world?.passers) return null;
  const { T, scene } = world, state = newShoal(), tide = { value: 0 };
  const school = world.passers(KIND, SHOAL.count, tide);
  for (const m of school.meshes) m.name = "shoal-play";
  scene.add(school.group);
  const glints = new T.InstancedMesh(star(T), new T.MeshBasicMaterial({ color: paint.foam, transparent: true, opacity: .95,
    depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), SHOAL.count);
  glints.name = "shoal-glints";
  glints.frustumCulled = false;
  glints.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(glints);
  // The bubble of the fish that comes: the same film as every collected fish wears.
  const bubble = world.bubble.clone();
  bubble.material = world.bubble.material.clone();
  bubble.visible = false;
  scene.add(bubble);
  const rim = bubble.children[0];
  const ripple = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: paint.wake, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
  ripple.name = "shoal-ripple";
  ripple.frustumCulled = false;
  ripple.visible = false;
  scene.add(ripple);
  let rippleFor = null, rippleCorners = 0;
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.hidden = true;
  $("name-tags").append(tag);
  const o = new T.Object3D(), spot = new T.Vector3();
  let said = -Infinity, nearTold = 0, wasNear = false, nearDue = false, hintTurn = false, hintSide = false, leaning = 0;
  // The chart and the tank and notebook buttons under it: the name stays clear of them. Looked up once a second.
  const side = { left: Infinity, bottom: 0, read: -9 };
  const rightEdge = (y, width) => {
    if (sea.time - side.read > 1) {
      Object.assign(side, { left: Infinity, bottom: 0, read: sea.time });
      const frame = $("name-tags").getBoundingClientRect();
      for (const item of document.querySelectorAll("#open-map, .guide-tool")) {
        const box = item.getBoundingClientRect();
        if (!box.width || box.left < frame.left + width / 2) continue;
        side.left = Math.min(side.left, box.left - frame.left - 4);
        side.bottom = Math.max(side.bottom, box.bottom - frame.top);
      }
    }
    return y - 20 < side.bottom ? Math.min(width, side.left) : width;
  };
  const line = (text, seconds = 3.2) => {
    say(text, seconds);
    tips.noticeUntil = tips.tipUntil;
    said = sea.time;
  };
  const radio = text => calls.add(text, { valid: () => !["met", "rest"].includes(state.mode) });
  function tell(events) {
    for (const event of events) {
      if (event === "joined") {
        if (!state.turns) line(shoalWords.joined, 4);
        audio.cue("dock");
      } else if (event === "lean") leaning = sea.time;
      else if (event === "together") {
        line(shoalWords.together[Math.min(state.turns, shoalWords.together.length) - 1], 3);
        audio.cue(state.turns >= SHOAL.turns ? "recovered" : "secured");
        try { navigator.vibrate?.(14); } catch { /* optional haptics */ }
      } else if (event === "missed") {
        line(shoalWords.missed, 3);
        audio.cue("miss");
        // Grandpa says the habit once, after the second miss.
        if (state.misses >= 2 && !hintTurn) { hintTurn = true; radio(shoalWords.hintTurn); }
      } else if (event === "scattered") {
        line(shoalWords.scattered, 3);
        audio.cue("miss");
        if (state.scatters >= 2 && !hintSide) { hintSide = true; radio(shoalWords.hintSide); }
      } else if (event === "released") line(shoalWords.released, 3);
      else if (event === "met") {
        line(shoalWords.met, 4);
        audio.cue("impact");
        try { navigator.vibrate?.([18, 40, 18]); } catch { /* optional haptics */ }
      }
    }
  }
  function frame(dt) {
    const p = sea.player, diving = sea.stage === "diving";
    const busy = !!hunt.duel || !!chapters.chapterChase?.active || !!chapters.compare?.busy || !!chapters.restore?.byButton;
    const here = diving && !sea.locked && !busy && sameWater(state) && waterPose(p.x, p.z) > .97;
    const captain = here ? { x: p.x, z: p.z, heading: p.heading, pace: p.pace ?? 0 } : null;
    tell(stepShoal(state, captain, dt));
    const near = shoalNear(state, captain);
    // Beside the shoal the sector for following stays away, unless a fish is being followed already.
    if (near && !hunt.tracked && !hunt.opponent) world.radar.visible = false;
    // The first words, when the captain first comes near.
    if (near && !wasNear) nearDue = true;
    if (!near || state.taken || state.mode !== "cruise") nearDue = false;
    // Said once the boat's own notice is out of the way.
    if (nearDue && nearTold < 3 && sea.time - said > 6 && !(boatRoute.moving && sea.time < tips.followTipUntil)) {
      nearDue = false;
      nearTold++;
      line(shoalWords.near, 3.6);
    }
    wasNear = near;

    // Drawn only where the screen can show it.
    const seen = Math.abs(state.z - p.z) < 22 && Math.abs(state.x - p.x) < 26;
    for (const m of school.meshes) m.visible = seen;
    glints.visible = seen;
    ripple.visible = false;
    bubble.visible = false;
    // The name is shown or hidden once, when that changes: the page is not asked to lay itself out every frame.
    let named = false;
    if (!seen) return void (tag.hidden || (tag.hidden = true));
    tide.value += dt * (.75 + .45 * state.speed / SHOAL.cruise);
    const eye = world.eye, t = state.clock;
    const level = (x, z) => bottom(x, z) + LEVEL;
    state.fish.forEach((f, i) => {
      const place = places[i], y = level(f.x, f.z) + place.u + .07 * Math.sin(t * 1.3 + place.phase);
      // The fish model swims toward +z at no turn; the lean rolls it to the side it will take and turns its head a little that way.
      o.position.set(f.x, y, f.z);
      o.rotation.set(0, Math.PI - f.h - .5 * f.lean + .05 * Math.sin(t * 1.1 + place.phase), .6 * f.lean + .05 * Math.sin(t * .7 + place.phase));
      o.scale.setScalar(1.05);
      o.updateMatrix();
      school.setMatrixAt(i, o.matrix);
      // The glint: bright through a lean, and now and then a spark of its own so the shoal is seen from far off.
      const spark = Math.max(0, Math.sin(t * .9 + place.phase * 3.7)) ** 30 * .42;
      const g = Math.max(f.glint, spark);
      o.position.set(f.x, y + .22, f.z + .1);
      o.quaternion.copy(eye.quaternion);
      o.rotateZ(t * .6 + place.phase);
      o.scale.setScalar(g > .02 ? .1 + .3 * g : 0);
      o.updateMatrix();
      glints.setMatrixAt(i, o.matrix);
      if (i === state.chosen && state.bubble > 0) {
        bubble.visible = true;
        bubble.position.set(f.x, y, f.z);
        bubble.scale.setScalar(.92 * state.bubble);
      }
    });
    school.commit();
    glints.instanceMatrix.needsUpdate = true;
    if (bubble.visible && rim) rim.quaternion.copy(bubble.quaternion).invert().multiply(eye.quaternion);
    // The ripple: drawn out from the first fish while the shoal leans, gone as it comes round.
    const turn = state.turn;
    if (turn && state.mode !== "ring" && state.mode !== "scatter") {
      if (rippleFor !== turn) {
        rippleFor = turn;
        const points = ripplePoints(turn);
        rippleCorners = points.length / 3;
        ripple.geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      }
      const since = t - turn.at, shown = Math.min(1, since / .45) * (1 - Math.min(1, Math.max(0, (since - turn.tell - .15) / .4)));
      if (shown > .01) {
        ripple.visible = true;
        ripple.material.opacity = .78 * shown;
        ripple.geometry.setDrawRange(0, 18 * Math.ceil(rippleCorners / 18 * Math.min(1, since / .5)));
        ripple.position.set(state.x, level(state.x, state.z) - .05, state.z);
      }
    }

    // The name over the shoal, with what to do; in the ring and after it the fish speak for themselves.
    if (diving && state.mode === "cruise" || state.mode === "scatter") {
      const q = world.project(spot.set(state.x, level(state.x, state.z) + .4, state.z));
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (diving && Math.hypot(state.x - p.x, state.z - p.z) < SHOAL.seen + 2 && q.x > 23 && q.x < width - 23 && q.y > 150 && q.y < height - 90) {
        const lean = state.turn && !state.turn.turned && state.turn.judged;
        const text = shoalWords.tag + " · " + (lean ? shoalWords.lean : state.taken ? shoalWords.taken : shoalWords.beside);
        if (tag.textContent !== text) { tag.textContent = text; tag.inset = null; }
        tag.classList.toggle("warning", !!lean);
        tag.classList.toggle("engaged", state.taken);
        if (tag.hidden) tag.hidden = false;
        tag.inset ??= tag.offsetWidth / 2;
        ui(tag, Math.max(tag.inset, Math.min(rightEdge(q.y - 46, width) - tag.inset, q.x)), q.y - 46);
        named = true;
      }
    }
    if (!named && !tag.hidden) tag.hidden = true;
  }
  // `near`: the captain is beside the shoal, and signs that are not of the game make way (reef-cues.mjs).
  return { state, frame, get near() { return wasNear; }, get herding() { return wasNear && (state.taken || state.mode !== "cruise"); }, get ease() { return shoalEase(state); }, leaning: () => leaning };
}
