import { afterKeyPress } from "./button.mjs?v=kid55";
import {
  advanceRestore, distance, farFromRestoration, outcrops, phase, PLANT_SECONDS,
  restoreApproach, restoreBerthPhase, restoreSites, restoreStore, safeRestoreMove,
} from "./reef-restore-state.mjs?v=kid55";
import { restoreTalk, restoreWords as words } from "./reef-restore-lines.mjs?v=kid55";
import { restoreScenery } from "./reef-robot.mjs?v=kid55";
import { setBuoyAboard } from "./reef-boat.mjs?v=kid55";
import { sailingSignal } from "./reef-boat-light.mjs?v=kid55";
import { showNursery } from "./reef-nursery.mjs?v=kid55";
import { bedLights, revisitShoal, steadySite } from "./reef-restore-near.mjs?v=kid55";
import { faceSubject, nearStep } from "./reef-compare.mjs?v=kid55";
import {
  ARC, BODY, DWELL, HELD, SHOT, stayStep, EDGE, ROOT, WAYS, dwellStep, glideStep, partOf, reachPose, rootStep,
  seedlingLean, shoalSpread, shotStand, standFor, standOff, waveAt, wayRound, workOf,
} from "./reef-restore-hands.mjs?v=kid55";
import { handWork } from "./reef-restore-work.mjs?v=kid55";
import { HOME } from "./reef-buoys.mjs?v=kid55";

const asset = name => name + ".webp?v=kid55";
const total = list => list.filter(Boolean).length;
const all = list => total(list) === restoreSites.length;
const nearest = (p, allowed) => restoreSites.reduce((best, site, i) =>
  allowed(i) && (best < 0 || distance(p, site) < distance(p, restoreSites[best])) ? i : best, -1);
export function readRestoreNote(store, state = store.read()) {
  if (state.phase !== phase.done) return null;
  return { before: store.photo("before"), after: store.photo("after"), fish: store.photo("fish") };
}

export function restoreNotePage(note) {
  loadStyles();
  const page = document.createElement("section"), title = document.createElement("h2"),
    pair = document.createElement("div"), label = document.createElement("p");
  page.className = "restore-note";
  title.textContent = words.title;
  pair.className = "compare-pictures";
  for (const slot of ["before", "after"]) {
    const figure = document.createElement("figure"), frame = document.createElement("div");
    frame.className = "compare-photo";
    if (note[slot]) {
      const img = new Image();
      img.src = note[slot];
      img.alt = "";
      frame.append(img);
    }
    const caption = document.createElement("figcaption");
    caption.textContent = slot === "before" ? "심기 전" : "지금";
    figure.append(frame, caption);
    pair.append(figure);
  }
  label.textContent = words.note;
  const next = note.far ? "" : document.createElement("p");
  if (next) {
    next.className = "compare-next-memo";
    next.textContent = words.next;
  }
  page.append(title, pair);
  if (note.fish) {
    const figure = document.createElement("figure"), img = new Image();
    figure.className = "restore-fish-photo";
    img.src = note.fish;
    img.alt = "";
    figure.append(img);
    page.append(figure);
  }
  page.append(label, next);
  return page;
}

// Chapter 5 begins from this single seam after the chapter 4 note closes.
export function nextChapter(trial) {
  location.href = trial ? "far.html?chapter=5" : "far.html";
}

function loadStyles() {
  if (document.querySelector('link[href^="reef-restore.css"]')) return;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "reef-restore.css?v=kid55";
  document.head.append(css);
}
function pictureScene(dialog, image, text, enableTap, next) {
  dialog.className = "restore-scene restore-picture";
  const button = document.createElement("button"), photo = new Image(), line = document.createElement("span");
  if (image) photo.src = asset(image);
  photo.alt = "";
  line.id = "restore-picture-line";
  line.textContent = text;
  if (image) button.append(photo);
  else {
    dialog.classList.add("restore-interlude");
    const sea = document.createElement("div");
    sea.className = "restore-passage";
    sea.setAttribute("aria-hidden", "true");
    sea.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    button.append(sea);
  }
  const cue = document.createElement("b");
  cue.className = "key next-key restore-next-cue";
  cue.textContent = "다음";
  line.append(cue);
  button.type = "button";
  button.className = "key hit";
  button.append(line);
  dialog.replaceChildren(button);
  dialog.setAttribute("aria-labelledby", line.id);
  dialog.removeAttribute("aria-label");
  const enabledAt = performance.now() + 250;
  let advanced = false;
  const accept = () => {
    if (advanced || performance.now() < enabledAt) return;
    advanced = true;
    afterKeyPress(button, next);
  };
  dialog.setAttribute("closedby", "none");
  dialog.onkeydown = event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) accept();
  };
  dialog.oncancel = event => { event.preventDefault(); accept(); };
  button.onclick = accept;
  enableTap(button);
  dialog.showModal();
  button.focus({ preventScroll: true });
}

import { flagGrip, flagImpact } from "./reef-flag.mjs?v=kid55";
import { FLAG_SIZE, FLAG_WAY, flagStand } from "./reef-flag-rules.mjs?v=kid55";

const POLE_HEIGHT = .79;
const SET = .40, HAND = .6, BLOOM = 1.15, SEED = .68;
// How long the captain looks at what he took.
const TAKEN = 1.3;
// The small fish are drawn this much larger than they were, so that a child sees them gather.
const FISH = 1.5;
const GATHERED_SPREAD = 1;
const schoolFrameWidth = spread => Math.max(SHOT.frame, 3.22 * spread + .8);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const STILL = Object.freeze({ push: 0, coming: 0, side: 1, count: 0, u: 0 });

export function createRestore({ mode, storage, talk, enableTap, hud, audio, world, showNote, flash, camera, stop, jobs }) {
  loadStyles();
  for (const name of ["haenyeo-work", "harbor-repair", "talk-haenyeo"]) {
    const image = new Image();
    image.src = asset(name);
  }
  const store = restoreStore(storage, mode), state = store.read(), view = restoreScenery(world, restoreSites, outcrops);
  const lights = bedLights(world, restoreSites);
  // The small fish circle a little over their bed.
  const schools = restoreSites.map(site => ({ ...site, y: site.y + .98 }));
  const hand = handWork(world, hud, view.root.map(item => item.flag.parent), jobs.press.button);
  const flag = flagGrip(hud, jobs.find.grip, words.pushFlag, words.flagTip, audio, stop);
  const flagSand = flagImpact(world, audio);
  const restingFlagMaterials = view.root[0].flag.children.map(piece => piece.material);
  const heldFlagMaterials = restingFlagMaterials.map((material, index) => {
    // The pennant keeps its original yellow paint through the underwater lighting.
    const front = index === 0 ? material.clone() : new world.T.MeshBasicMaterial({ color: material.color, fog: false });
    front.transparent = true;
    front.depthTest = front.depthWrite = false;
    return front;
  });
  let flagMet = null, swamOffFlag = null;
  const cleanup = document.createElement("dialog");
  document.body.append(cleanup);
  const status = document.createElement("div");
  status.className = "restore-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  hud.querySelector(".bottom-ui").prepend(status);
  let modalPhase, revealBed = false, photoUntil = -Infinity;
  let active = false, travel = 0, pulse = 0, clock = 0, newFlag, sinceDive = 0;
  // `pointed`: the bed the arrow keeps to. `offered`: the bed whose button is up or is being worked on, or -1.
  let pointed = -1, offered = -1;
  // `task`: what the captain's own hands are doing, from the press until it is done or he swims off.
  //   flag: go, push, set. plant: go, hand, press, bloom. photo: aim, taken.
  // `lean`: how far he has gone down to the bed, 0 to 1. `ramp`: how far the reaching pose has come in.
  // `goal`: where his palms are to be. `fix`: what is added so that they are drawn exactly there.
  // `way`: how he is down at the bed (see WAYS). `arms`: how far his arms have left the glide for the rock.
  // `glad`: how far he has straightened up from a planted kelp. `squeeze`: how far he bears down on the rock.
  let task = null, lean = 0, ramp = 0, goal = null, dwell = 0, spread = 1, way = WAYS.dive, arms = 0, nod = 0;
  let glad = 0, squeeze = 0;
  // `swum`: the thumb has moved him on this dive. Until then the camera waits a little longer.
  let swum = false, stay = null;
  const { T } = world, palms = [new T.Vector3(), new T.Vector3()], fix = new T.Vector3();
  const reachTo = [new T.Vector3(), new T.Vector3()], elbow = [new T.Vector3(), new T.Vector3()], across = new T.Vector3(), want = new T.Vector3();
  const sproutAge = restoreSites.map(() => 2), pop = restoreSites.map(() => null), tilt = restoreSites.map(() => 0);
  const save = () => store.save(state);
  const part = i => partOf(state.work[i], PLANT_SECONDS);
  cleanup.addEventListener("close", () => {
    if (active && modalPhase === state.phase && !cleanup.open) cleanup.showModal();
  });
  function snapshot(slot, point) {
    try {
      store.photo(slot, world.compareFrame(point, point.z < -7 ? Math.PI : undefined, {
        restoration: true, halfWidth: slot === "fish" ? 2.3 : 1.8, extraHidden: [view.mobile, lights.root],
      }), state);
    } catch { /* The note shows a blank frame if photography fails. */ }
  }
  function move(to) {
    if (advanceRestore(state, to)) save();
  }
  function board() {
    if (active) return;
    if (state.phase === phase.find && all(state.found)) move(phase.found);
    if (state.phase === phase.plant && all(state.planted)) move(phase.interlude);
    if (state.phase === phase.revisit && state.photo) move(phase.report);
    const name = Object.keys(phase).find(key => phase[key] === state.phase);
    const speech = restoreTalk[name];
    if (!speech && !["work", "news", "harbor", "grow", "interlude"].includes(name)) return;
    active = true;
    modalPhase = speech ? undefined : state.phase;
    const from = state.phase;
    const next = () => {
      if (!active || state.phase !== from) return;
      modalPhase = undefined;
      cleanup.close();
      active = false;
      move(state.phase + 1);
      if (state.phase === phase.done) showNote(() => nextChapter(mode.trial));
      else board();
    };
    if (speech) talk(speech, next);
    else if (name === "grow") showNursery(cleanup, state, save, next, enableTap, audio);
    else pictureScene(cleanup, name === "interlude" ? null : name === "work" ? "haenyeo-work" : "harbor-repair", words[name], enableTap, next);
  }
  // The same talks as on the boat, heard where the work was finished. Each moves the story one step, once.
  function hear(done) {
    if (active) return false;
    if (state.phase === phase.find && all(state.found)) move(phase.found);
    if (state.phase === phase.revisit && state.photo) move(phase.report);
    const from = state.phase;
    const name = from === phase.found ? "found" : from === phase.report ? "report" : from === phase.promise ? "promise" : null;
    if (!name) return false;
    active = true;
    talk(restoreTalk[name], () => {
      if (!active || state.phase !== from) return;
      active = false;
      move(from + 1);
      if (!hear(done)) done();
    });
    return true;
  }
  // The two outcrops are solid here: the captain slides round them.
  function aroundRocks(player, previous) {
    if (Math.abs(player.x) >= 10 || player.z <= -15 || player.z >= -4) return;
    const dx = player.x - previous.x, dz = player.z - previous.z;
    player.x = previous.x;
    player.z = previous.z;
    safeRestoreMove(player, dx, dz, false);
  }
  // Which beds are still to do in this part of the story, or null when it has none.
  const openBeds = () => state.phase === phase.find && !all(state.found) ? i => !state.found[i]
    : state.phase === phase.plant && !all(state.planted) ? i => !state.planted[i] : null;
  function point(player) {
    const open = openBeds();
    return pointed = open ? steadySite(pointed, restoreSites, open, player) : -1;
  }
  // Where the captain's palms were drawn last, midway between the two. Null for a model without them.
  function palmsNow() {
    const marks = world.captain.equipment?.palms;
    if (!marks) return null;
    marks.forEach((mark, i) => mark.getWorldPosition(palms[i]));
    return palms[0].add(palms[1]).multiplyScalar(.5);
  }
  // Called by the world once the model is tipped: the arms reach for the rock, the head nods.
  function poseArms(captain) {
    const body = captain.body;
    if (arms > .01) for (const [k, side] of ["l", "r"].entries()) body.reach(side, reachTo[k], elbow[k], arms);
    if (Math.abs(nod) > .01) body.turnAbout(captain.bones.Head, across, nod);
    captain.root.updateMatrixWorld(true);
  }
  const rockAt = (spot, y) => {
    const p = { x: spot.x, z: spot.z, y };
    safeRestoreMove(p, 0, 0);
    return Math.hypot(p.x - spot.x, p.z - spot.z) > .02;
  };
  // The flag is offered on arrival. To plant he comes round to the north side and leans in.
  function begin(kind, index, player) {
    const bed = restoreSites[index], finding = kind === "flag", off = finding ? 0 : EDGE;
    way = finding ? FLAG_WAY : WAYS.kneel;
    const reach = standOff(way) + off;
    const blocked = spot => rockAt(spot, player.y);
    const stand = finding ? flagStand(bed, player, reach, blocked) : standFor(bed, player, blocked, reach, ARC.north);
    task = { kind, index, stage: "go", age: 0, stand, pace: { v: Math.min(3.4, Math.hypot(player.vx, player.vz)), age: 0 },
      path: finding ? [stand] : wayRound(player, stand, bed), left: Infinity,
      at: { x: bed.x + Math.sin(stand.bearing) * off, z: bed.z - Math.cos(stand.bearing) * off },
      waited: 0, held: 0, saved: part(index), was: false, surge: 0 };
  }
  function leave() {
    if (task?.kind === "plant" && task.stage === "press") save();
    task = null;
  }
  const still = player => Object.assign(player, { vx: 0, vz: 0, turn: 0, cruise: 0, driveX: 0, driveZ: 0, yaw: 0 });
  // One frame of the captain's work at a bed.
  function labour(player, dt) {
    const i = task.index, bed = restoreSites[i];
    task.age += dt;
    // He looks where he is going, and turns to the bed as he comes to it.
    const ahead = task.stage === "go" && task.left > 1.1 ? task.path[0] : bed;
    player.heading = faceSubject(player.heading, player, ahead, 1 - Math.exp(-dt * 11));
    let down = 1;
    if (task.stage === "go") {
      task.left = glideStep(player, task.path, dt, task.pace, (p, dx, dz) => safeRestoreMove(p, dx, dz));
      down = clamp(1 - (task.left - .15) / 1.5, 0, 1);
      if (!task.left && lean > .92) {
        task.stage = task.kind === "flag" ? "push" : part(i) > 0 ? "press" : "hand";
        task.age = 0;
      }
    } else still(player);
    lean += (down - lean) * (1 - Math.exp(-dt * 10));
    if (task.kind === "flag") {
      const depth = flag.depthAt(i);
      const rock = { x: bed.x, y: bed.y + .02, z: bed.z };
      if (!task.pole || task.stage === "go") {
        const pixels = world.project(rock).y - world.project({ ...rock, y: rock.y + 1 }).y;
        task.pole = { foot: rock, lift: FLAG_SIZE.travel / pixels, scale: FLAG_SIZE.height / (POLE_HEIGHT * pixels) };
      }
      const { foot, lift, scale } = task.pole;
      task.pole.y = foot.y + lift * (1 - depth);
      task.flagShoulder = foot.y + lift * (1 - depth * .35) + .23 * scale;
      goal = { x: bed.x, y: task.pole.y + .23 * scale, z: bed.z };
      if (task.stage === "push" && depth === 1) {
        // The flag is in the rock.
        state.found[i] = true;
        newFlag = { index: i, age: 0, pole: task.pole };
        if (total(state.found) === 1) {
          state.beforeSite = i;
          save();
          snapshot("before", bed);
        } else save();
        flagSand.hit(bed);
        task.stage = "set";
        task.age = 0;
      }
      if (task.stage === "set" && task.age >= SET) task = null;
      return;
    }
    const held = task.stage === "press" && hand.press.held;
    goal = { x: task.at.x, y: bed.y + .1, z: task.at.z };
    if (task.stage === "hand" && task.age >= HAND) {
      // The young kelp is out of its bubble and on the rock.
      state.work[i] = Math.max(state.work[i], workOf(.02, PLANT_SECONDS));
      pop[i] = { age: 0 };
      audio.tone(620, 880, .09, .06);
      save();
      task.stage = "press";
      task.age = 0;
    } else if (task.stage === "press") {
      const done = total(state.planted), taps = hand.press.taps(), wave = waveAt(task.age, done), before = part(i);
      if (taps) audio.tone(520, 610, .05, .05);
      task.waited = held || taps ? 0 : task.waited + dt;
      if (held) task.held += dt;
      const now = rootStep(before, held, wave, dt, done, task.waited);
      // A wave held through is heard and seen: the roots shoot out.
      const shooting = (now - before) / Math.max(dt, 1e-3) > ROOT.creep * 1.5;
      task.surge += ((shooting ? 1 : 0) - task.surge) * (1 - Math.exp(-dt * 12));
      if (shooting && (task.sung ?? -1) !== wave.count) { task.sung = wave.count; audio.tone(440, 880, .5, .05); }
      state.work[i] = Math.max(state.work[i], workOf(now, PLANT_SECONDS));
      // Kept as it goes, and whenever the thumb comes up.
      if (now - task.saved >= .08 || (task.was && !held)) { task.saved = now; save(); }
      task.was = held;
      if (now >= 1) {
        state.planted[i] = true;
        state.work[i] = PLANT_SECONDS;
        sproutAge[i] = 0;
        // Use an exposed bed so the school is visible from the swim camera.
        if (all(state.planted)) state.photoSite = nearest(player, i => i < 3);
        audio.cue("impact");
        audio.cue("secured");
        hand.cheer(bed);
        save();
        task.stage = "bloom";
        task.age = 0;
      }
    } else if (task.stage === "bloom" && task.age >= BLOOM) task = null;
  }
  // The fish drift apart and together. The frame lights when the school gathers.
  function aim(player, dt) {
    const school = schools[task.index];
    task.age += dt;
    player.heading = faceSubject(player.heading, player, school, 1 - Math.exp(-dt * 9));
    goal = null;
    lean += (0 - lean) * (1 - Math.exp(-dt * 10));
    if (task.stage === "go") {
      // He swims to where he does not lie between the eye and the fish; their name and light stay up.
      camera.borrow(world, player, dt, [school], jobs.photo.name, jobs.photo.size, jobs.photo.light, stop, { edge: false, near: 0, leave: 0 });
      if (glideStep(player, task.path, dt, task.pace, (p, dx, dz) => safeRestoreMove(p, dx, dz))) return;
      task.stage = "aim";
      task.age = 0;
    }
    still(player);
    if (task.stage === "taken") {
      if (task.age >= TAKEN) task = null;
      return;
    }
    task.close = revisitShoal(task.close, dt);
    const targetPoint = { ...school, y: school.y + .25 };
    const at = world.project(targetPoint), scale = Math.abs(world.project({ ...targetPoint, x: school.x + 1 }).x - at.x);
    const frameSize = schoolFrameWidth(spread) * scale;
    const met = camera.borrow(world, player, dt, [school], jobs.photo.name, jobs.photo.size, jobs.photo.light, stop,
      { edge: false, near: 9, leave: 9, gesture: true, ready: task.close.together && spread <= GATHERED_SPREAD, cameraPose: false,
        targetPoint, frameSize, wide: true });
    if (!met.taken) return;
    const site = restoreSites[state.photoSite];
    state.photo = true;
    snapshot("fish", site);
    const prior = store.read();
    snapshot("after", restoreSites[prior.found.some(Boolean) ? prior.beforeSite : state.beforeSite]);
    photoUntil = clock + 2;
    flash?.();
    audio.cue("secured");
    save();
    task.stage = "taken";
    task.age = 0;
  }
  function scenery(player, dt, diving, away, cue, working, lamp, help, companions = [], flashAge = Infinity, sailSignal) {
    const carried = state.phase === phase.plant && !all(state.planted);
    view.mobile.visible = diving;
    // Morgan invites Buoy along; from then on it dives with the captain, and the seat on the drive is empty.
    view.robot.body.visible = diving && state.phase > phase.morgan;
    setBuoyAboard(world.scene, !view.robot.body.visible);
    view.robot.pose(player, dt, clock, { aim: cue, lead: help, lightOn: lamp, flashAge, working, sailSignal });
    const cleared = state.phase >= phase.grandpa;
    world.setRestoreUrchins(cleared);
    view.bedUrchins.visible = !cleared;
    view.sway(clock);
    // The flag is in the captain's hands until it is in the rock.
    const holdingFlag = task?.kind === "flag" && task.stage === "push";
    let gripPoint, gripGround, gripSide;
    // Buoy brings the young kelp of the bed the captain has gone to, and hands it down to the rock.
    const handing = task?.kind === "plant" && part(task.index) === 0 ? task.index : -1;
    const given = handing >= 0 && task.stage === "hand" ? smooth(task.age / HAND) : 0;
    if (newFlag && (newFlag.age += dt) >= .6) newFlag = null;
    let windy = -1;
    for (const [i, item] of view.root.entries()) {
      const seeded = !state.planted[i] && part(i) > 0, mine = task?.index === i && task.kind !== "photo";
      const inHand = holdingFlag && mine;
      item.flag.visible = inHand || (state.found[i] && !state.planted[i] && !seeded);
      // Hold the pennant broadside and draw it clear of the helmet bubble while it is in hand.
      const justSet = newFlag?.index === i;
      for (const [k, piece] of item.flag.children.entries()) {
        piece.material = (inHand || (justSet && k === 1) ? heldFlagMaterials : restingFlagMaterials)[k];
        piece.renderOrder = inHand ? 12 : 0;
      }
      if (inHand) {
        const { foot, y, scale } = task.pole, side = task.stand.x > foot.x ? -1 : 1;
        item.flag.position.set(0, y - item.flag.parent.position.y, 0);
        item.flag.rotation.set(0, side > 0 ? 0 : Math.PI, 0);
        item.flag.scale.set(2.4, scale, 2.4);
        gripPoint = world.project({ ...foot, y: y + scale * .42 });
        gripGround = world.project(foot);
        gripSide = side;
      } else if (newFlag?.index === i) {
        // The planted pole wobbles from its foot; it settles to the size used as a swim marker.
        const t = newFlag.age / .6, { foot, scale } = newFlag.pole, settle = smooth(t);
        item.flag.position.set(0, (foot.y - item.flag.parent.position.y) * (1 - settle), 0);
        item.flag.scale.set(2.4 - .7 * settle, scale + (1.7 - scale) * settle, 2.4 - .7 * settle);
        item.flag.rotation.z = .17 * Math.sin(t * 5 * Math.PI) * (1 - t);
      } else {
        item.flag.position.set(0, i === handing ? -1.3 * given : 0, 0);
        item.flag.scale.setScalar(1.7);
        item.flag.rotation.z = 0;
      }
      item.mount.visible = state.planted[i] || seeded;
      item.tablet.visible = state.planted[i];
      item.kelp.visible = (state.planted[i] || seeded) && !(pop[i] && pop[i].age < .22);
      if (state.planted[i]) {
        // Planted, it opens out from the young kelp it was, swaying.
        sproutAge[i] += dt;
        const open = Math.min(1, sproutAge[i] / 1.1), sprung = open + .18 * Math.sin(Math.PI * open);
        const size = ((state.phase >= phase.revisit ? 1.00 : .57) + state.visits * .050) * (SEED + (1 - SEED) * sprung);
        item.kelp.scale.setScalar(size);
        item.kelp.rotation.z = Math.sin(clock * 1.7 + i) * .065 + .3 * (1 - open) * Math.sin(sproutAge[i] * 11);
      } else if (seeded) {
        // Not yet rooted, it is laid over by each gust unless the captain's hands are on it.
        const pressing = mine && task.stage === "press";
        const held = pressing && (hand.press.held || task.waited >= ROOT.wait);
        const wave = pressing ? waveAt(task.age, total(state.planted)) : STILL;
        if (pressing) windy = i;
        const want = wave.side * seedlingLean(wave, held, part(i));
        tilt[i] += (want - tilt[i]) * (1 - Math.exp(-dt * (held ? 16 : 9)));
        item.kelp.scale.setScalar(.57 * SEED);
        // Held against a wave it quivers; let go, it flaps.
        item.kelp.rotation.z = -tilt[i] + wave.push * (held ? .05 * Math.sin(clock * 40) : .13 * Math.sin(clock * 16)) + .04 * Math.sin(clock * 3 + i);
      }
      hand.roots(i, state.planted[i] ? 1 : seeded ? part(i) : 0, mine && task.stage === "press" ? task.surge : 0);
      const bubble = view.cargo[i], burst = pop[i];
      if (burst) burst.age += dt;
      bubble.visible = diving && !away && ((carried && !state.planted[i] && !seeded) || !!burst && burst.age < .30);
      if (bubble.visible && burst) {
        const site = restoreSites[i];
        bubble.position.set(site.x, site.y + .34, site.z);
        bubble.scale.setScalar(Math.max(.04, 1.25 - burst.age * 4));
      } else if (bubble.visible) {
        const row = total(state.planted.slice(0, i));
        const order = i - row;
        if (i === handing) {
          const { x, y, z } = view.robot.body.position, site = restoreSites[i];
          bubble.position.set(x - (site.x > x ? -.18 : .18), y - .39, z + .12);
          if (given) bubble.position.lerp({ x: site.x, y: site.y + .34, z: site.z }, given);
        } else if (task && task.kind !== "photo") {
          // The others wait beside Buoy, out of the way of the bed.
          const { x, y, z } = view.robot.body.position, out = x > restoreSites[task.index].x ? 1 : -1;
          want.set(x + out * (.62 + .4 * (order % 2)), y - .12 + .1 * Math.sin(clock * 2 + i), z - .2 - .34 * Math.floor(order / 2));
          bubble.position.lerp(want, 1 - Math.exp(-dt * 6));
        } else {
          const x = player.x-2.13-(order%2)*.53;
          const y = player.y+.36+.13*Math.sin(clock*2+i);
          const z = player.z+1.28+order*.42;
          want.set(x,y,z);
          for (const fish of companions) {
            const orb = fish.orb;
            if (orb && want.distanceTo(orb) < .82) want.x -= .55;
          }
          // They come back to the captain's side as he swims off.
          if (bubble.position.distanceTo(want) > 3.5 || !dt) bubble.position.copy(want);
          else bubble.position.lerp(want, 1 - Math.exp(-dt * 14));
        }
        bubble.scale.setScalar(1);
      }
    }
    if (gripPoint) flag.show(task.index, gripPoint, gripGround, FLAG_SIZE.travel, gripSide, flag.depthAt(task.index) === 0);
    else flag.hide();
    flagSand.step(dt);
    hand.wave(windy >= 0 ? restoreSites[windy] : null, windy >= 0 ? waveAt(task.age, total(state.planted)) : STILL);
    hand.step(dt);
    view.returnSchool.visible = state.phase >= phase.revisit;
    // Through the camera the fish swim wider and closer by turns.
    const wide = task?.kind === "photo" && task.close ? shoalSpread(task.close.close) : 1;
    spread += (wide - spread) * (1 - Math.exp(-dt * 6));
    if (view.returnSchool.visible) view.school(state.photoSite, state.phase === phase.done, clock, spread, FISH);
  }
  // `occupied`: on the way home or at the buoy, where nothing is offered. `interrupted`: a notice is up.
  function frame(player, dt, { diving, away, interrupted, occupied = false, companions, guided = false, tell = false, route, time = clock }) {
    clock += dt;
    sinceDive = diving ? sinceDive + dt : sinceDive;
    let cue = null, working = false, flashAge = Infinity, lamp = false, help = false;
    const here = diving && !away, open = openBeds();
    const finding = state.phase === phase.find && !!open, planting = state.phase === phase.plant && !!open;
    const shooting = state.phase === phase.revisit && !state.photo;
    // Swum off, or taken by something else, the captain lets go: what was done stays done.
    const leavingFlag = task?.kind === "flag" && player.driving && !flag.held;
    if (leavingFlag && task.stage === "push") swamOffFlag = { bed: restoreSites[task.index], until: clock + .8 };
    if (task && (!here || occupied || (player.driving && (task.kind !== "flag" || leavingFlag)))) leave();
    // The flag is offered at a stop. Give a swimmer who puts it down a moment to pass the rock.
    if (finding && here && !occupied && !task) {
      if (swamOffFlag && clock >= swamOffFlag.until) swamOffFlag = null;
      const spots = restoreSites.filter((spot, i) => open(i) && spot !== swamOffFlag?.bed);
      flagMet = nearStep(flagMet, spots, player, p => world.onRadarPlane(p, player.y));
      if (flagMet?.near && !player.driving) {
        stop();
        begin("flag", restoreSites.indexOf(flagMet.spot), player);
      }
    } else if (!finding || !here) {
      flagMet = swamOffFlag = null;
    }
    // Come close to a planting bed and its name and one button come up.
    const job = planting ? jobs.plant : shooting ? jobs.photo : null;
    const spots = planting ? restoreSites.filter((_, i) => open(i)) : shooting ? [schools[state.photoSite]] : [];
    // Nothing else is offered while the captain works. The small fish have their name and their
    // light from far off; the camera comes up when he stops beside them.
    const met = here && !occupied && !task && spots.length
      ? camera.borrow(world, player, dt, spots, job.name, job.size, job.light, stop,
        shooting ? { edge: false, near: 0, leave: 0 } : { edge: false, button: job.button }) : null;
    const beside = shooting && here && !occupied && !task
      && !!nearStep(null, spots, player, p => world.onRadarPlane(p, player.y))?.near;
    swum ||= diving && !!player.driving;
    const may = beside && (swum || sinceDive > 3);
    dwell = dwellStep(dwell, may && !player.driving, dt);
    stay = may ? stayStep(stay, player, dt) : null;
    if (dwell >= DWELL || stay?.t >= HELD) {
      stay = null;
      dwell = 0;
      stop();
      const school = schools[state.photoSite], far = clamp(distance(player, school), SHOT.near, SHOT.far);
      // Not under the float of the buoy line either, which is drawn over whatever swims below it.
      const float = world.onRadarPlane({ x: HOME.x, y: .7, z: HOME.z }, player.y);
      const hidden = spot => {
        const gap = distance(spot, school) || 1, k = BODY.hands[0] - BODY.hips[0];
        const hands = { x: spot.x + (school.x - spot.x) / gap * k, z: spot.z + (school.z - spot.z) / gap * k };
        return distance(spot, float) < 1.3 || distance(hands, float) < 1.3;
      };
      // Nor where the camera's frame would lie under the chart or a button: the view follows him,
      // so the fish come to stand as far from him on the screen as they are in the sea.
      const fish = { x: school.x, y: school.y + .25, z: school.z }, seen = world.project(fish), me = world.project(player);
      const half = schoolFrameWidth(GATHERED_SPREAD) * Math.abs(world.project({ ...fish, x: fish.x + 1 }).x - seen.x) / 2 + 8;
      const under = spot => {
        const there = world.project({ x: spot.x, y: player.y, z: spot.z });
        return hand.covers(seen.x - (there.x - me.x), seen.y - (there.y - me.y), half);
      };
      const stand = shotStand(school, player, spot => rockAt(spot, player.y) || hidden(spot) || under(spot), far);
      task = { kind: "photo", index: state.photoSite, stage: "go", age: 0, close: { age: 0, help: 0, close: 0 }, stand,
        path: wayRound(player, stand, school, 1.7),
        pace: { v: 0, age: 0 } };
    }
    point(player);
    offered = task ? task.index : shooting ? beside ? state.photoSite : -1 : met?.near ? restoreSites.indexOf(met.spot) : -1;
    if (open && offered >= 0) pointed = offered;
    if (here && finding) {
      // Buoy still helps: its lamp and its beep quicken toward the bed the arrow points to.
      travel += dt;
      const site = restoreSites[pointed], gap = distance(player, site);
      help = travel > 90 && !total(state.found);
      cue = gap < 3.9 || help ? site : null;
      const period = .30 + 1.22 * Math.min(1, gap / 14);
      pulse -= dt;
      if (pulse <= 0) {
        pulse = period;
        audio.tone(830, 980, .085, .064);
      }
      flashAge = period - pulse;
      lamp = flashAge < .13;
    }
    if (here && planting && pointed >= 0) {
      const site = restoreSites[pointed];
      if (distance(player, site) < 5) cue = site;
      flashAge = distance(player, site) < 6 ? clock % .77 : Infinity;
      lamp = flashAge < .13;
    }
    if (here && shooting && distance(player, restoreSites[state.photoSite]) < 6) {
      cue = restoreSites[state.photoSite];
      flashAge = clock % .69;
      lamp = flashAge < .13;
    }
    const pressed = planting && (met?.turning ?? met?.taken);
    if (pressed) begin("plant", restoreSites.indexOf(pressed), player);
    if (task?.kind === "photo") aim(player, dt);
    else if (task) labour(player, dt);
    else {
      lean += (0 - lean) * (1 - Math.exp(-dt * 10));
      dwell = shooting ? dwell : 0;
    }
    // The pose comes in as the model takes up its glide, and goes as it takes up its swimming again.
    ramp = clamp(ramp + dt / (task ? .18 : -.32), 0, 1);
    // Planted, he lets go of the rock, straightens up with his arms high, and nods to the kelp.
    const blooming = task?.stage === "bloom";
    glad += ((blooming ? 1 : 0) - glad) * (1 - Math.exp(-dt * (blooming ? 7 : 12)));
    nod = blooming ? .42 * Math.sin(Math.PI * clamp((task.age - .45) / .5, 0, 1)) : 0;
    squeeze += ((task?.stage === "press" && hand.press.held ? 1 : 0) - squeeze) * (1 - Math.exp(-dt * 14));
    const reaching = way.arms && !!task && !blooming ? smooth(lean * 1.6 - .6) : 0;
    arms += (reaching - arms) * (1 - Math.exp(-dt * 12));
    // The palms are brought the last little way to where they are to be: by the body when he dives
    // to the rock, by the arms when he leans in.
    const drawn = task && goal && lean > .5 && !blooming ? palmsNow() : null;
    if (drawn) {
      fix.x += (goal.x - drawn.x) * (1 - Math.exp(-dt * 20));
      fix.y += (goal.y - drawn.y) * (1 - Math.exp(-dt * 20));
      fix.z += (goal.z - drawn.z) * (1 - Math.exp(-dt * 20));
      if (fix.length() > (way.arms ? .3 : .9)) fix.setLength(way.arms ? .3 : .9);
    } else fix.multiplyScalar(Math.exp(-dt * 9));
    if (goal && way.arms) {
      across.set(Math.cos(player.heading), 0, Math.sin(player.heading));
      for (const [k, side] of [-1, 1].entries()) {
        const flagPose = task?.kind === "flag";
        if (flagPose) {
          reachTo[k].set(goal.x, goal.y + side * .145, goal.z).addScaledVector(across, side * .055);
          elbow[k].copy(across).multiplyScalar(side * .66).setY(-.23);
        } else {
          reachTo[k].set(goal.x + fix.x, goal.y + fix.y, goal.z + fix.z).addScaledVector(across, side * .14);
          elbow[k].copy(across).multiplyScalar(side * .8).setY(.45);
        }
      }
    }
    // Buoy goes in beside the bed the captain works at, clear of it and of the float of the buoy line.
    if (task && task.kind !== "photo" && here) {
      const bed = restoreSites[task.index];
      const side = task.kind === "flag" ? Math.sin(task.stand.bearing) > 0 ? -1 : 1 : bed.x < -2 ? -1 : 1;
      cue = task.kind === "flag" ? { x: bed.x + side * .75, y: bed.y, z: bed.z - .45, side } : { x: bed.x + side * .9, y: bed.y, z: bed.z - .75, side };
      working = lamp = true;
    } else if (task && here) {
      // With the camera up, Buoy waits behind the captain, out of the picture.
      const school = schools[task.index], side = player.x < school.x ? -1 : 1;
      cue = { x: player.x + side * .9, y: player.y - .6, z: player.z + 1.1, side };
      working = true;
    }
    // The captain fades when he lies between the eye and the bed being planted.
    revealBed = false;
    if (task?.kind === "plant" && here && distance(player, restoreSites[task.index]) < 2.8) {
      const low = world.project(restoreSites[task.index]), captain = world.project(player);
      revealBed = Math.abs(low.x - captain.x) < 33 && Math.abs(low.y - captain.y) < 56;
    }
    const pressing = task?.kind === "plant" && task.stage === "press";
    if (pressing) hand.press.show(part(task.index), total(state.planted) < 2 && task.held < .45, waveAt(task.age, total(state.planted)).push > .05);
    else hand.press.hide();
    const aiming = task?.kind === "photo";
    hand.camera(aiming ? palmsNow() : null, player.heading);
    lights.root.visible = diving;
    // While he works at one bed the lights of the others are faint, so that the eye stays on his hands.
    if (diving) lights.show(i => open ? open(i) : shooting && i === state.photoSite, dt, clock, player, offered, shooting ? .98 : 0,
      task && task.kind !== "photo" ? .22 : 1);
    scenery(player, dt, diving, away, cue, working, lamp, help, companions, flashAge,
      route?.moving ? sailingSignal(time) : undefined);
    status.hidden = !diving || interrupted || away || ![phase.find, phase.plant, phase.revisit].includes(state.phase);
    if (!status.hidden) {
      const count = total(state.found);
      // The strip carries the task and its count. Here only how to do it, for a moment, and what just happened.
      const how = !guided || tell || sinceDive < 8;
      const text = state.phase === phase.find
        ? count === 5 ? guided ? "" : words.found : task?.kind === "flag" ? ""
          : how ? words.find + (guided ? "" : "\n심을 자리 " + count + "/5") : ""
        : state.phase === phase.plant ? all(state.planted) ? guided ? "" : words.planted
          : pressing ? task.waited >= ROOT.wait ? words.helping : words.press
          : state.planted.some(Boolean) && !guided ? "감태를 심었어요. " + total(state.planted) + "/5" : how ? words.planting : ""
          : state.photo ? clock < photoUntil ? words.photographed : guided ? "" : words.return
            : aiming ? task.stage === "go" ? words.stay : ""
            : beside ? words.stay
            : distance(player, restoreSites[state.photoSite]) < 6 ? words.fish : guided ? "" : words.revisit;
      if (status.textContent !== text) status.textContent = text;
      if (!text) status.hidden = true;
    }
  }
  function departFromHome() {
    if (!restoreBerthPhase(state.phase) || state.departure >= state.phase) return false;
    if (store.read().departure >= state.phase) return false;
    state.departure = state.phase;
    save();
    return true;
  }
  scenery({ x: 0, y: 0, z: 0 }, 0, false, false);
  return {
    board, frame, aroundRocks, departFromHome, hear,
    get progress() { return state; },
    // Where the chart and the strip point: the bed to go to next, then the bed the fish came back to.
    // `reach`: the arrow shows until the button for that bed is up, with no gap between the two.
    target(player) {
      const i = point(player), bed = i >= 0 ? i : state.phase === phase.revisit && !state.photo ? state.photoSite : -1;
      return bed < 0 ? null : { kind: "point", ...restoreSites[bed], reach: offered === bed ? Infinity : 0 };
    },
    get revealBed() { return revealBed; },
    // The captain as drawn while his hands are at work, or null: his feet, how far he is tipped,
    // and the glide the model lies in. As he lets go the pose goes out with the glide.
    reach(player) {
      const in_ = smooth(ramp);
      if (in_ < .004) return null;
      if (!world.captain.equipment?.palms) return task ? { ...player, shining: true, bend: .9 * lean } : null;
      // Leaning in, the body is set by where the hands rest and the arms do the reaching.
      const rest = !goal ? null : task?.kind === "flag" ? { ...goal, y: task.flagShoulder }
        : way.arms ? { x: task?.at.x ?? goal.x, y: goal.y, z: task?.at.z ?? goal.z } : goal;
      const pose = reachPose(player, rest ?? player, rest ? lean : 0, in_, way), near = way.arms ? 0 : smooth((lean - .5) * 2) * in_;
      const fx = Math.sin(player.heading), fz = -Math.cos(player.heading);
      return { ...player, x: pose.x + fix.x * near + fx * .07 * squeeze, y: pose.y + fix.y * near - .06 * squeeze + .34 * glad,
        z: pose.z + fix.z * near + fz * .07 * squeeze, bend: pose.bend + (.3 - pose.bend) * glad * in_,
        ...(task && { shining: true }), ...((arms > .01 || Math.abs(nod) > .01) && { hands: poseArms }) };
    },
    // True while this dive's work is done with the one button; the fan for fish stays out of the way.
    get byButton() { return !!openBeds() || (state.phase === phase.revisit && !state.photo); },
    // True while the captain's hands are at work: no fish is followed.
    get busy() { return !!task; },
    get inProgress() { return state.phase < phase.done; },
    get active() { return active; },
    get seekingBeds() { return state.phase === phase.find && !all(state.found); },
    get started() { return state.phase >= phase.find; },
    get waitsOnDeck() { return state.phase < phase.find || state.phase === phase.grow ||
      (state.phase >= phase.found && state.phase <= phase.grandpa) || (state.phase >= phase.report && state.phase < phase.done) ||
      state.phase === phase.interlude || (state.phase === phase.find && all(state.found)) ||
      (state.phase === phase.plant && all(state.planted)) || (state.phase === phase.revisit && state.photo); },
    goal(player) {
      if (!restoreBerthPhase(state.phase) || state.photo ||
          (state.phase === phase.find && all(state.found)) ||
          (state.phase === phase.plant && all(state.planted))) return null;
      return farFromRestoration(player) ? restoreApproach : null;
    },
    note() { return readRestoreNote(store, state); },
    dive() {
      if (state.phase === phase.done && state.visits < 5) { state.visits++; save(); }
      pointed = -1;
      sinceDive = 0;
      swum = false;
    },
    close() {
      active = false;
      view.robot.body.visible = false;
      setBuoyAboard(world.scene, true);
      cleanup.close();
    },
  };
}
