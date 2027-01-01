// Looking after the kelp forest of the white rock. The sea, the captain, the stick, the name
// and the one button are those of the urchin game and of chapter three's camera.
import { createWorld } from "./reef-world.mjs?v=kid76";
import { bareRocks, edgeMark, faceSubject, nearStep, TAG } from "./reef-compare.mjs?v=kid76";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid76";
import { boatPlace, CAPTAIN, fishPlace, newPatrol, newSwimmer, rocks, routeDepth, slideRocks, smooth, swim } from "./reef-motion.mjs?v=kid76";
import { zAt } from "./reef-sea.mjs?v=kid76";
import { STICK_RANGE, stickAxes, stickCenter, nearWand } from "./reef-controls.mjs?v=kid76";
import { AIM, steerFine, stickMode, swimGain } from "./reef-aim.mjs?v=kid76";
import { outcrops, restoreSites, restoreStore } from "./reef-restore-state.mjs?v=kid76";
import { restoreScenery } from "./reef-robot.mjs?v=kid76";
import { setBuoyAboard } from "./reef-boat.mjs?v=kid76";
import { sailingSignal } from "./reef-boat-light.mjs?v=kid76";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid76";
import { createCall } from "./reef-call.mjs?v=kid76";
import { backCloses } from "./reef-guide-view.mjs?v=kid76";
import { urchinStore } from "./urchin-rules.mjs?v=kid76";
import { kelpGarden } from "./urchin-view.mjs?v=kid76";
import { FIELD, forestAfter, forestFull, forestOpen, forestStore, guests, jobNames, planVisit, radioLine, sites, words } from "./forest-rules.mjs?v=kid76";
import { forestProps, icons, kelpForest, levelsOf, measuringFrond, round } from "./forest-view.mjs?v=kid76";
import { drawForestMap } from "./forest-note.mjs?v=kid76";
import { visit } from "./jeju-visit.mjs?v=kid76";
import { paint } from "./palette.mjs?v=kid76";
import { handPhoto } from "./hand-photo.mjs?v=kid76";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid76";
import { bracePullFeet } from "./far-pull-pose.mjs?v=kid76";
import { forestHands } from "./forest-hand-ui.mjs?v=kid76";
import { MEASURE_SPAN, NET, netWay, plantInCurrent } from "./forest-hand-rules.mjs?v=kid76";
import { ARC, EDGE, WAYS, armsOut, glideStep, reachPose, seedlingLean, settleStep, standFor, standOff, wayRound } from "./reef-restore-hands.mjs?v=kid76";
import { handWork } from "./reef-restore-work.mjs?v=kid76";

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search), trial = query.get("try") === "1";
const storage = () => trial ? sessionStorage : localStorage;
const restored = trial ? null : restoreStore(storage).read();
const boatAddress = visit?.map ?? "reef.html";
if (!trial && !forestOpen(restored)) location.replace(boatAddress);
else open().catch(error => {
  console.error(error);
  $("urchin-loading").textContent = "바다를 불러오지 못했어요. 배로 돌아가서 다시 해 봐요.";
});

const nameOf = job => job.kind === "s" ? guests.find(g => g.s === job.s).name : jobNames[job.kind].name;
// How high over its place each name stands.
const lift = { p: 1.1, c: 1.75, m: 1.75, s: .55 };

async function open() {
  const canvas = $("water"), hud = $("forest-hud"), stick = $("stick"), button = $("photo-button");
  const rest = $("urchin-rest"), result = $("urchin-result"), veil = $("forest-veil"), said = $("forest-line");
  const tags = [...hud.querySelectorAll(".forest-tag")], signal = $("compare-signal"), print = $("photo-print"), chips = [...$("forest-jobs").children];
  const world = await createWorld(canvas, false, true, bareRocks);
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("./forest-hands.css?v=kid76", import.meta.url);
  document.head.append(css);
  const store = forestStore(storage), audio = new CaptureAudio();
  const practice = window.captainPractice?.records?.localStorage;
  const check = JSON.parse(practice?.get("check-forest-step") ?? "null");
  // A later day of the forest, straight from the address. Trials only.
  if (trial && /^\d{1,2}$/u.test(query.get("visits") ?? "")) store.put(forestAfter(Number(query.get("visits"))));
  let record = store.read();
  // The small boat waits at its first buoy, as after any dive from the shore.
  const boat = new BoatRoute(boatPlace);
  boat.reset(true, HOME);
  world.setRestoreUrchins(true);
  world.setRangeMode("duel");
  world.radar.visible = world.bubble.visible = false;
  // The five beds of chapter four stand here as they do in the reef, and Buoy comes along.
  const beds = restoreScenery(world, restoreSites, outcrops);
  beds.bedUrchins.visible = false;
  beds.root.forEach(item => {
    item.flag.visible = false;
    item.mount.visible = item.tablet.visible = item.kelp.visible = true;
  });
  beds.mobile.visible = true;
  const garden = kelpGarden(world), forest = kelpForest(world), props = forestProps(world);
  const showFrond = measuringFrond(world, [forest.mesh, garden.root, ...beds.root.map(item => item.kelp)]);
  garden.set(urchinStore(storage).read().total);
  const glow = makeGlow(world);

  // No fish lives on the bare rock. Each kind comes when the forest is wide enough for it.
  for (const f of world.animals) {
    f.patrol = newPatrol();
    f.den = { hidden: true };
    f.node.position.set(0, -60, 400);
  }
  function settle(guest, entering) {
    const shoal = world.animals.filter(f => f.s === guest.s).slice(0, guest.s === 3 ? 2 : 4);
    shoal.forEach((f, i) => {
      f.loop = { x: guest.x + [0, 1.2, -1.3, .5][i], z: guest.z + [0, .8, -.6, -1.2][i], radiusX: 1.5 - .15 * i, radiusZ: .85,
        pace: .42 + .06 * i, phase: i * 2.3 + guest.s, offset: .45 + .12 * i };
      f.den.hidden = false;
      f.entered = entering ? 0 : 1;
      f.node.position.copy(swimAt(f));
    });
    return shoal[0];
  }
  // A newcomer swims in from the side of the rock it settles on.
  function swimAt(f) {
    const p = fishPlace(f.loop, time), away = 1 - smooth(f.entered);
    p.x += (f.loop.x < 0 ? -11 : 11) * away;
    return p;
  }
  function fish(dt) {
    for (const f of world.animals) {
      if (f.den.hidden) continue;
      f.entered = Math.min(1, f.entered + dt / 2.6);
      const p = swimAt(f), dx = p.x - f.node.position.x, dz = p.z - f.node.position.z;
      if (dt && Math.hypot(dx, dz) > .0003) f.node.rotation.y = f.heading = Math.atan2(dx, dz);
      f.node.position.set(p.x, p.y, p.z);
    }
  }

  let stage = "play", time = 0, last = performance.now(), player, plan, touch = null, x = 0, z = 0;
  let saidUntil = 0, endAge = 0, view = null, wake = 0, began = false, encounter = null, doing = null, printLeft = 0, planted = 0;
  let shown = levelsOf(record), since = [], fresh = [], newcomers = [], from = null, to = null, flashAge = 9, shot = null;
  // `parting`: the pose he leaves a job in, let go over a moment. `gaze`: where the picture stays while he swims to a net,
  // so that the net and its ring do not slide from under the finger; then it goes over to him.
  let parting = null, gaze = null;
  const leaders = new Map();
  const keys = new Set();
  const onScreen = p => world.onRadarPlane(p, player.y);
  const depth = p => -routeDepth(p.z, p.x);
  const aim = handPhoto(hud, button, { over: true,
    accepts: () => encounter?.spot.kind === "s",
    start() { audio.unlock(); letGo(); return true; },
  });
  const hands = forestHands(hud, canvas, job => !doing || doing.job === job ? startJob(job) : false, finishJob, audio,
    () => !(doing?.grip < 1));
  const rootBeds = tags.map(() => { const bed = new world.T.Group(); world.scene.add(bed); return bed; });
  const plant = handWork(world, hud, rootBeds, `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icons.p}</svg><b>꾹 눌러 심어요</b>`);
  const palm = new world.T.Vector3(), elbow = new world.T.Vector3(), helmet = new world.T.Vector3();
  for (const guest of record.guests) leaders.set(guest.s, settle(guest, false));

  const calls = createCall({ back: backCloses(), stop: letGo });
  function say(text, seconds = 1.8) {
    said.lastElementChild.lastElementChild.textContent = text;
    said.hidden = !text;
    saidUntil = time + seconds;
  }
  function letGo() {
    if (touch && canvas.hasPointerCapture(touch.id)) canvas.releasePointerCapture(touch.id);
    touch = null;
    x = z = 0;
    keys.clear();
    stick.hidden = true;
    if (player) { player.rearTime = 0; player.driving = false; }
  }
  function showChips() {
    chips.forEach((chip, i) => {
      const job = plan.jobs[i];
      chip.hidden = !job;
      if (!job) return;
      if (chip.dataset.kind !== job.kind) {
        chip.dataset.kind = job.kind;
        chip.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${icons[job.kind]}</svg><b>${jobNames[job.kind].label}</b>`;
      }
      chip.classList.toggle("done", since[i] != null);
      chip.setAttribute("aria-label", jobNames[job.kind].label + (since[i] != null ? " · 했어요" : ""));
    });
  }
  // A new visit: three jobs round one place at the edge of the forest.
  function begin() {
    result.hidden = veil.hidden = true;
    record = store.read();
    plan = check?.plan ?? planVisit(record);
    since = plan.jobs.map(() => null);
    fresh = [];
    newcomers = [];
    began = false;
    doing = encounter = view = shot = parting = gaze = null;
    planted = 0;
    aim.cancel();
    hands.draw(null);
    plant.press.hide();
    rootBeds.forEach((bed, i) => { bed.visible = false; plant.roots(i, 0); });
    shown = levelsOf(record);
    // Recreate the earlier jobs without asking the reviewer to play them again.
    for (let i = 0; i < (check?.skip ?? 0); i++) {
      const job = plan.jobs[i], out = store.job(plan, job, !began);
      record = out.record;
      began = true;
      since[i] = 9;
      if (job.kind === "p") planted++;
      fresh.push(...out.grew);
      if (out.arrived) newcomers.push(out.arrived);
    }
    forest.show(shown);
    player = Object.assign(newSwimmer(), { x: -.6, z: zAt(18.6), heading: 0, air: 1 });
    player.y = depth(player);
    world.follow(player, 0, true);
    stage = "play";
    hud.hidden = false;
    showChips();
    const radio = radioLine(record);
    calls.reset();
    calls.add(radio.text, { speaker: radio.who, valid: () => stage === "play" && !began });
    if (!record.jobs) say(words.start, 6);
  }
  function press() {
    if (stage === "play" && !button.hidden) {
      if (encounter?.spot.kind === "s") aim.press();
      else if (encounter?.spot.kind === "p") startJob(encounter.spot);
    }
  }
  function startJob(job) {
    if (doing) return doing.job === job;
    if (stage !== "play" || rest.open || job !== encounter?.spot || !encounter.near) return false;
    doing = { job, i: plan.jobs.indexOf(job), age: 0, amount: 0, waited: 0, pressed: false };
    audio.unlock();
    letGo();
    said.hidden = true;
    audio.cue("secured");
    parting = null;
    if (job.kind === "p" || job.kind === "c") {
      const net = job.kind === "c", way = net ? netWay(0) : WAYS.kneel, edge = net ? NET.edge : EDGE;
      const thing = net ? { x: job.x, y: job.y + NET.high - NET.low, z: job.z + NET.near } : { x: job.x, y: job.y + .1, z: job.z };
      // A net is taken hold of from the side he comes from, but not from due south, where he would lie over it.
      const stand = standFor(thing, player, at => {
        const test = { ...at, y: player.y };
        slideRocks(test, CAPTAIN.padding, outcrops);
        slideRocks(test, CAPTAIN.padding, rocks);
        return Math.hypot(test.x - at.x, test.z - at.z) > .04;
      }, standOff(way) + edge, net ? Math.PI - ARC.south : ARC.north);
      Object.assign(doing, { path: wayRound(player, stand, thing), left: Infinity, ramp: 0, down: 0,
        pace: net ? { v: Math.hypot(player.vx, player.vz), age: 0, speed: NET.speed, gain: NET.gain } : { v: 0, age: 0 },
        at: { x: thing.x + Math.sin(stand.bearing) * edge, y: thing.y, z: thing.z - Math.cos(stand.bearing) * edge } });
      if (net) {
        doing.grip = 0;
        gaze = { x: player.x, y: player.y, z: player.z };
      }
    }
    if (job.kind === "p") {
      rootBeds[doing.i].position.set(job.x, job.y - .27, job.z);
      rootBeds[doing.i].visible = true;
    }
    return true;
  }
  function finishJob() {
    const { job, i } = doing;
    if (doing.path) parting = { ...doing, ramp: 1 };
    doing = null;
    const out = store.job(plan, job, !began);
    if (check) practice.set("check-forest-job-" + i, "1");
    began = true;
    record = out.record;
    since[i] = 0;
    if (job.kind === "p") {
      planted++;
      plant.press.hide();
      plant.roots(i, 1);
      plant.cheer(job);
    }
    fresh.push(...out.grew);
    if (out.arrived) newcomers.push(out.arrived);
    chips[i].classList.remove("pop");
    void chips[i].offsetWidth;
    chips[i].classList.add("pop");
    const count = since.filter(age => age != null).length;
    audio.tone(480 + count * 90, 760 + count * 110, .12, .14);
    if (job.kind === "m") hands.measured(out.length.now, words.measured(out.length));
    else if (job.kind === "s") {
      // The light goes off first. Making the picture holds the sea still for a moment, and
      // under the light that does not show.
      const flash = $("photo-flash");
      flash.classList.remove("on");
      void flash.offsetWidth;
      flash.classList.add("on");
      shot = { job: { ...job }, frames: 2 };
      said.hidden = true;
    } else say(jobNames[job.kind].said, 2);
    showChips();
    if (since.every(age => age != null)) finish();
  }
  // The picture itself, into the notebook and onto the small print.
  function develop() {
    const { job } = shot;
    shot = null;
    let photo = null;
    try { photo = world.compareFrame({ x: job.x, y: job.y, z: job.z }, null, { halfWidth: 2.3, extraHidden: [glow, props.root, beds.robot.body] }); } catch { /* The name alone goes into the notebook. */ }
    const kept = store.photo(job.s, photo);
    print.firstElementChild.hidden = !kept;
    if (kept) print.firstElementChild.src = kept;
    print.lastElementChild.textContent = words.shot(nameOf(job));
    print.hidden = !!view;
    printLeft = 2.6;
    last = performance.now();
  }
  function finish() {
    letGo();
    stage = "end";
    endAge = 0;
    audio.cue("recovered");
  }
  // Under the veil the sea's months pass. Then the two look over the place they looked after.
  function lookOver() {
    // Late on, a few come up in gaps far off; the two look at the ones close by.
    const tended = [plan.center, ...plan.jobs.filter(job => job.kind === "p")], all = fresh.map(i => sites[i]);
    const close = all.filter(s => tended.some(p => Math.hypot(p.x - s.x, p.z - s.z) <= 4.8));
    const grew = close.length ? close : all, middle = grew.length
      ? { x: grew.reduce((n, s) => n + s.x, 0) / grew.length, z: grew.reduce((n, s) => n + s.z, 0) / grew.length } : plan.center;
    const side = middle.x > 0 ? -1 : 1;
    Object.assign(player, newSwimmer(), { x: middle.x + side * 2.6, z: middle.z + 2.3, air: 1 });
    player.x = Math.max(-FIELD.x - .4, Math.min(FIELD.x + .4, player.x));
    player.heading = Math.atan2(middle.x - player.x, player.z - middle.z);
    player.y = depth(player);
    view = { x: middle.x, y: player.y, z: middle.z + Math.min(3.4, 1.4 + 1500 / canvas.clientHeight), vx: 0, vz: 0 };
    world.follow(view, 0, true);
    // What was set down as young kelp grows from that size.
    from = shown.slice();
    for (const job of plan.jobs) if (job.kind === "p") { job.grown = true; from[Number(job.key.slice(1))] = .1; }
    to = levelsOf(record);
    forest.show(from);
    for (const guest of newcomers) leaders.set(guest.s, settle(guest, true));
    hud.hidden = true;
    print.hidden = true;
    wake = 0;
  }
  function showResult() {
    stage = "result";
    const full = forestFull(record);
    $("forest-title").textContent = !fresh.length ? words.lush : full ? words.full : words.wider;
    $("forest-visits").textContent = words.visits(record.visits);
    $("forest-came").textContent = newcomers.map(g => words.came(guests.find(item => item.s === g.s).name)).join(" ");
    drawForestMap($("forest-map"), record, fresh);
    result.hidden = false;
    $("forest-again").focus({ preventScroll: true });
  }

  function step(dt) {
    let ax = x + Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    let az = z + Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    if (stage !== "play" || doing) ax = az = 0;
    if (steerFine(player, ax, az, dt)) ax = az = 0;
    else if (player.driving && Math.hypot(ax, az) < 1) {
      const gain = swimGain(Math.hypot(ax, az));
      ax *= gain;
      az *= gain;
    }
    if (touch) stick.classList.toggle("swimming", !!player.driving);
    swim(player, ax, az, dt, undefined, rocks, FIELD.far - 2.2, FIELD.near + 2.6);
    slideRocks(player, CAPTAIN.padding, outcrops);
    player.x = Math.max(-FIELD.x - 1.6, Math.min(FIELD.x + 1.6, player.x));
    const subject = doing?.job ?? (aim.held ? encounter?.spot : null);
    // On the way to a job he looks where he is going, and turns to it as he comes to it.
    const ahead = doing?.path?.length && doing.left > 1.1 ? doing.path[0] : doing?.grip != null ? doing.job : subject && onScreen(subject);
    if (subject) player.heading = faceSubject(player.heading, player, ahead, 1 - Math.exp(-dt * (doing?.path?.length ? 7 : 11)));
    const work = doing;
    if (!work?.path) return;
    const going = work.path.length > 0;
    if (going) {
      work.left = glideStep(player, work.path, dt, work.pace, (p, dx, dz) => {
        p.x += dx; p.z += dz;
        slideRocks(p, CAPTAIN.padding, outcrops);
        slideRocks(p, CAPTAIN.padding, rocks);
      });
      if (!work.left) work.path.length = 0;
    }
    settleStep(work, work.left, dt);
    if (work.grip != null && work.down > .9) work.grip = Math.min(1, work.grip + dt / NET.take);
    if (going || work.job.kind !== "p") return;
    work.age += dt;
    if (work.age < .28) return;
    const held = plant.press.held, before = work.amount;
    const taps = plant.press.taps();
    work.pressed ||= held || taps > 0;
    work.waited = held ? 0 : work.waited + dt;
    Object.assign(work, plantInCurrent(before, held, work.age - .28, dt, planted, work.waited, work.pressed));
    work.lean = seedlingLean(work.wave, held, work.amount) * work.wave.side;
    const surge = work.amount - before > dt * .10;
    plant.roots(work.i, work.amount, surge ? .65 : 0);
    if (surge && work.sung !== work.wave.count) {
      work.sung = work.wave.count;
      audio.tone(440, 880, .38, .05);
    }
    plant.press.show(work.amount, !work.pressed, work.wave.push > 0);
    if (work.amount >= 1) finishJob();
  }
  // The names, the light, the arrow and the button, from where the captain is now.
  function approach(dt) {
    const playing = stage === "play";
    for (const job of plan.jobs) if (job.kind === "s") {
      const at = leaders.get(job.s)?.node.position;
      if (at) Object.assign(job, { x: at.x, y: at.y, z: at.z });
    }
    const open = plan.jobs.filter((job, i) => since[i] == null);
    encounter = playing && !doing && open.length ? nearStep(encounter, open, player, onScreen) : null;
    const { near = false, spot = null } = encounter ?? {};
    const subject = doing?.job ?? spot, width = hud.clientWidth, height = hud.clientHeight;
    const measuring = playing && (near || doing) && subject.kind === "m";
    const top = Math.max($("forest-jobs").getBoundingClientRect().bottom, said.hidden ? 0 : said.getBoundingClientRect().bottom) - hud.getBoundingClientRect().top;
    tags.forEach((tag, i) => {
      const job = plan.jobs[i], point = job && since[i] == null && playing ? world.project({ x: job.x, y: job.y + lift[job.kind], z: job.z }) : null;
      // Only the one within reach is kept below the line at the top; the others show where they are.
      const mine = job === subject;
      const inside = !!point && point.x > 8 && point.x < width - 8 && point.y > (mine ? 0 : top + 30) && point.y < height - 30;
      // Far ones show only while on screen; the one within reach always does.
      tag.hidden = !inside || measuring || (mine && (aim.held || !!doing)) || (!mine && onAway(job) > TAG * 1.7);
      if (tag.hidden) return;
      const name = nameOf(job);
      if (tag.textContent !== name) tag.textContent = name;
      tag.classList.toggle("near", mine && (near || !!doing));
      tag.style.transform = `translate(-50%, -100%) translate(${Math.max(44, Math.min(width - 44, point.x))}px, ${Math.max(point.y, top + 34)}px)`;
    });
    button.hidden = !near || !!doing || !["p", "s"].includes(spot.kind);
    if (!button.hidden && button.dataset.kind !== spot.kind) {
      button.dataset.kind = spot.kind;
      button.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icons[spot.kind]}</svg>${spot.kind === "p" ? "<b>심기</b>" : ""}`;
      button.setAttribute("aria-label", jobNames[spot.kind].press);
    }
    const photo = !button.hidden && spot.kind === "s";
    if (aim.step(dt, photo ? world.project(spot) : null, { enabled: photo, width: 122 }) && startJob(spot)) finishJob();
    const handJob = playing && (near || doing) && ["c", "m"].includes(subject.kind) ? subject : null;
    let measureAt;
    if (handJob) {
      const net = handJob.kind === "c";
      const base = { x: handJob.x, y: handJob.y + (net ? 1.12 : .06), z: handJob.z + .12 };
      const screen = world.project(base);
      hands.draw(handJob, screen, world.project({ ...base, y: handJob.y + 1.5 }), top, dt);
      if (measuring) measureAt = { base, side: screen.x < width / 2 ? -1 : 1 };
    } else hands.draw(null);
    glow.visible = !!subject && playing && !measuring;
    if (glow.visible) {
      glow.position.set(subject.x, subject.y + (subject.kind === "s" ? 0 : .5), subject.z);
      glow.scale.setScalar(subject.kind === "s" ? 3.2 : 3.6);
      glow.material.opacity = doing ? .22 : (near ? .36 + .12 * Math.sin(performance.now() / 260) : .2);
    }
    // An arrow at the rim for the nearest job that is out of view.
    signal.hidden = true;
    if (playing && spot && !doing) {
      const point = world.project({ x: spot.x, y: spot.y + .4, z: spot.z });
      if (point.x < 0 || point.x > width || point.y < 0 || point.y > height) {
        const mark = edgeMark(point, width, height, top + 26);
        signal.hidden = false;
        signal.style.left = mark.x + "px";
        signal.style.top = mark.y + "px";
        signal.style.setProperty("--turn", (mark.turn ?? 0) + "rad");
      }
    }
    if (printLeft > 0 && (printLeft -= dt) <= 0) print.hidden = true;
    return measureAt;
  }
  const onAway = job => { const p = onScreen(job); return Math.hypot(p.x - player.x, p.z - player.z); };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (document.hidden || rest.open) return;
    if (calls.advance(dt, () => stage === "play" && !doing && !aim.held && !printLeft && !x && !z && !keys.size)) return;
    // Behind the result the sea only sways. A frame that took no time moves nothing.
    const steps = Math.max(1, Math.ceil(dt / .025));
    for (let i = 0; i < steps; i++) {
      time += dt / steps;
      if (dt > 0 && stage !== "result" && !view) step(dt / steps);
    }
    since.forEach((age, i) => { if (age != null) since[i] = age + dt; });
    if (stage === "end") {
      endAge += dt;
      if (endAge > .9 && veil.hidden && !view) {
        veil.firstElementChild.textContent = words.months;
        veil.hidden = false;
        said.hidden = true;
      }
      if (endAge > 1.75 && !view) lookOver();
      if (endAge > 3.3) veil.hidden = true;
      if (endAge > 5.4) showResult();
    }
    if (view) {
      wake += dt;
      const u = Math.max(0, Math.min(1, (wake - .85) / 2.5)), k = u * u * (3 - 2 * u);
      if (from) forest.show(from.map((v, i) => v + (to[i] - v) * k));
      if (u === 1) { shown = to; from = null; }
    }
    if (!said.hidden && time > saidUntil) said.hidden = true;
    fish(dt);
    const measureAt = approach(dt);
    beds.sway(time);
    garden.sway(time);
    forest.sway(time);
    // Buoy keeps by the captain, turns to what is near and goes in for the work.
    const working = !!doing && doing.job.kind !== "s", robotAim = working ? doing.job : encounter?.near && encounter.spot.kind !== "s" ? encounter.spot : null;
    const robotStand = measureAt ? {
      x: measureAt.base.x + measureAt.side * 1.85, y: measureAt.base.y + .15,
      z: measureAt.base.z + .8, side: measureAt.side,
    } : robotAim && { x: robotAim.x, y: robotAim.y + .21, z: robotAim.z };
    // At a net and at a young kelp Buoy goes to the far side, out of the way of his arms and his helmet.
    // It sets out once he has turned to the work: until then his head swings round where it would pass.
    if (working && doing.path) {
      const side = doing.at.x > doing.job.x ? -1 : 1;
      Object.assign(robotStand, { side, x: robotStand.x + side * .3, z: robotStand.z + .35 });
    }
    flashAge += dt;
    beds.robot.body.visible = player.y < -0.12;
    setBuoyAboard(world.scene, !beds.robot.body.visible);
    beds.robot.pose(player, dt, time, {
      aim: robotStand, lead: false, lightOn: !!robotAim && !measureAt, flashAge, working: working && !(doing.ramp < 1) || !!measureAt,
      sailSignal: boat.moving ? sailingSignal(time) : undefined,
      round: working && doing.path ? world.captain.equipment.center.getWorldPosition(helmet) : undefined,
    });
    // It carries one young kelp in a bubble for as long as there is planting to do.
    const planting = doing?.job.kind === "p" ? doing : null, bubble = beds.cargo[0], at = beds.robot.body.position;
    const carrying = stage === "play" && plan.jobs.some((job, i) => job.kind === "p" && since[i] == null);
    bubble.visible = carrying && (!planting || planting.age < .28);
    if (bubble.visible) {
      const down = planting ? smooth(Math.max(0, planting.age / .28)) : 0;
      bubble.position.set(at.x + .2, at.y - .39, at.z + .12);
      if (down) bubble.position.lerp({ x: planting.job.x, y: planting.job.y + .34, z: planting.job.z }, down);
      bubble.scale.setScalar(1 - .5 * down);
    }
    for (const spare of beds.cargo.slice(1)) spare.visible = false;
    const measure = doing?.job.kind === "m", pulling = doing?.job.kind === "c";
    const input = hands.state;
    let shift = null;
    if (pulling) {
      const job = doing.job, home = { x: job.x, y: job.y + 1.12, z: job.z + .12 };
      const at = world.project(home), right = world.project({ ...home, x: home.x + 1 }), fore = world.project({ ...home, z: home.z + 1 });
      const ax = right.x - at.x, ay = right.y - at.y, bx = fore.x - at.x, by = fore.y - at.y;
      const det = ax * by - ay * bx || 1;
      // The net gives to his hands, not to the finger alone: until he has it, it hangs still.
      const grip = smooth(doing.grip);
      shift = { x: (input.x * by - input.y * bx) / det * grip, z: (ax * input.y - ay * input.x) / det * grip,
        tension: input.tension * grip, recoil: (input.recoil ?? 0) * grip };
    }
    props.draw(plan.jobs, doing && {
      job: doing.job, u: planting ? planting.amount : pulling ? input.amount * smooth(doing.grip) : input.amount,
      seed: planting?.age >= .28, lean: planting?.lean ?? 0,
      shift,
    }, since, time, at);
    plant.wave(planting?.wave ? planting.job : null, planting?.wave ?? { u: 0 });
    plant.step(dt);
    if (gaze && !pulling) {
      gaze.away ??= { x: gaze.x - player.x, y: gaze.y - player.y, z: gaze.z - player.z, age: 0 };
      const { away } = gaze, k = 1 - smooth((away.age += dt) / Math.max(.5, Math.hypot(away.x, away.z) / 3));
      if (k > 0) Object.assign(gaze, { x: player.x + away.x * k, y: player.y + away.y * k, z: player.z + away.z * k });
      else gaze = null;
    }
    world.follow(view ?? (gaze ? { ...player, x: gaze.x, y: gaze.y, z: gaze.z } : player), dt);
    showFrond(measureAt?.base, time);
    const pose = { ...player };
    const hold = doing?.path ? doing : parting;
    if (hold) {
      // Letting go, he rises out of the pose as the model takes up its swimming again.
      const leaving = hold !== doing;
      if (leaving && (hold.ramp -= dt / .32) <= 0) parting = null;
      const net = hold.grip != null, in_ = smooth(hold.ramp), reaching = armsOut(hold.down) * (leaving ? in_ : 1);
      // The hands go with the net, and the body with the hands.
      if (shift) hold.pull = { ...shift };
      const pull = net && hold.pull || { x: 0, z: 0, tension: 0, recoil: 0 };
      const touch = { x: hold.at.x + pull.x, y: hold.at.y + (net ? .2 * input.amount * smooth(hold.grip) : 0), z: hold.at.z + pull.z };
      Object.assign(pose, reachPose(player, touch, hold.down, in_, net ? netWay(pull.tension, pull.recoil) : WAYS.kneel));
      pose.shining = !leaving;
      pose.hands = captain => {
        for (const [side, sign] of [["l", -1], ["r", 1]]) {
          const x = Math.cos(player.heading) * sign, z = Math.sin(player.heading) * sign, wide = net ? .2 : .14;
          palm.set(touch.x + x * wide, touch.y, touch.z + z * wide);
          elbow.set(x * .8, .45, z * .8);
          captain.body.reach(side, palm, elbow, reaching);
        }
        if (net) bracePullFeet(captain, elbow, player.heading, pull.tension * in_);
      };
    } else if (aim.pose && !measure) {
      Object.assign(pose, { shining: true, treads: true, bend: .001, hands: captain => cameraGesture(world.T, captain, aim.pose) });
    }
    if (!aim.pose || hold || measure) hideHandCamera(world.captain);
    let revealFrond = false;
    if (measureAt) {
      const base = world.project(measureAt.base), captain = world.project(pose);
      revealFrond = Math.abs(captain.x - base.x) < 72 && captain.y > base.y - MEASURE_SPAN - 42 && captain.y < base.y + 32;
    }
    world.draw(pose, time, dt, false, 1, 0, boat, undefined, undefined, revealFrond);
    world.radar.visible = false;
    if (shot && --shot.frames <= 0) develop();
  }

  function move(e) {
    if (e.pointerId !== touch?.id) return;
    const a = stickAxes(e.clientX - touch.x, e.clientY - touch.y);
    stick.firstElementChild.style.transform = `translate(${a.x * STICK_RANGE}px,${a.z * STICK_RANGE}px)`;
    const idle = stickMode(a.length, player.driving) === "idle" || a.length < AIM.deadPixels;
    x = idle ? 0 : a.x;
    z = idle ? 0 : a.z;
  }
  canvas.addEventListener("pointerdown", e => {
    if (stage !== "play" || doing || aim.held || touch || e.button !== 0 || !e.isPrimary) return;
    const pad = button.hidden ? null : button.getBoundingClientRect();
    if (pad && nearWand(e.clientX, e.clientY, pad)) return;
    e.preventDefault();
    audio.unlock();
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    const at = stickCenter(e.clientX, e.clientY, canvas.clientWidth, canvas.clientHeight, pad ? { wand: pad } : {});
    stick.style.left = at.x + "px";
    stick.style.top = at.y + "px";
    stick.hidden = false;
    move(e);
  });
  canvas.addEventListener("pointermove", move);
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, e => {
    if (e.pointerId === touch?.id) letGo();
  });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  button.addEventListener("pointerdown", e => {
    if (e.button || !e.isPrimary || encounter?.spot.kind !== "p") return;
    e.preventDefault();
    audio.unlock();
    press();
  });
  button.addEventListener("click", () => { if (encounter?.spot.kind === "p") press(); });
  button.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("keydown", e => {
    if (stage !== "play" || rest.open) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
    if (e.code === "Space" && !e.repeat && e.target.id !== "restore-press") { e.preventDefault(); press(); }
  });
  document.addEventListener("keyup", e => keys.delete(e.key));
  const pause = () => {
    if (stage !== "play" || rest.open) return;
    letGo();
    aim.cancel();
    hands.end();
    plant.press.hide();
    $("forest-kept").textContent = began ? words.kept : "";
    $("forest-kept").hidden = !began;
    rest.showModal();
    audio.ctx?.suspend().catch(() => {});
  };
  $("pause").onclick = pause;
  $("forest-resume").onclick = () => rest.close();
  rest.addEventListener("close", () => { last = performance.now(); audio.ctx?.resume().catch(() => {}); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && !calls.open) pause(); });
  for (const link of document.querySelectorAll("[data-boat]")) link.href = boatAddress;
  $("forest-again").onclick = begin;
  hud.addEventListener("pointerdown", e => {
    if (e.target.closest("#restore-press") && !e.isPrimary) e.stopPropagation();
  }, true);
  hud.addEventListener("pointermove", e => {
    const node = plant.press.node;
    if (node?.hasPointerCapture(e.pointerId) && (e.clientX < 0 || e.clientY < 0 || e.clientX >= innerWidth || e.clientY >= innerHeight)) node.releasePointerCapture(e.pointerId);
  }, true);
  addEventListener("resize", () => { letGo(); hands.end(); plant.press.hide(); world.resize(); });
  addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

  begin();
  $("urchin-loading").hidden = true;
  requestAnimationFrame(frame);
}

// A soft light on the thing itself, drawn over it so that it shows from any side.
function makeGlow({ scene, T }) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ink = canvas.getContext("2d"), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, paint.glow.core);
  fade.addColorStop(.45, paint.glow.halo + "88");
  fade.addColorStop(1, paint.glow.halo + "00");
  ink.fillStyle = fade;
  ink.fillRect(0, 0, 64, 64);
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true,
    blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 }));
  sprite.visible = false;
  scene.add(sprite);
  return sprite;
}
