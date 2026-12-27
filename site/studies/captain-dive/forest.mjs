// Looking after the kelp forest of the white rock. The sea, the captain, the stick, the name
// and the one button are those of the urchin game and of chapter three's camera.
import { createWorld } from "./reef-world.mjs?v=kid51";
import { bareRocks, edgeMark, faceSubject, nearStep, TAG } from "./reef-compare.mjs?v=kid51";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid51";
import { boatPlace, CAPTAIN, fishPlace, newPatrol, newSwimmer, rocks, routeDepth, slideRocks, smooth, swim } from "./reef-motion.mjs?v=kid51";
import { zAt } from "./reef-sea.mjs?v=kid51";
import { STICK_RANGE, stickAxes, stickCenter, nearWand } from "./reef-controls.mjs?v=kid51";
import { AIM, steerFine, stickMode, swimGain } from "./reef-aim.mjs?v=kid51";
import { outcrops, restoreSites, restoreStore } from "./reef-restore-state.mjs?v=kid51";
import { restoreScenery } from "./reef-robot.mjs?v=kid51";
import { setBuoyAboard } from "./reef-boat.mjs?v=kid51";
import { sailingSignal } from "./reef-boat-light.mjs?v=kid51";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid51";
import { urchinStore } from "./urchin-rules.mjs?v=kid51";
import { kelpGarden } from "./urchin-view.mjs?v=kid51";
import { FIELD, forestAfter, forestFull, forestOpen, forestStore, guests, jobNames, planVisit, radioLine, SECONDS, sites, words } from "./forest-rules.mjs?v=kid51";
import { forestProps, icons, kelpForest, levelsOf, round } from "./forest-view.mjs?v=kid51";
import { drawForestMap } from "./forest-note.mjs?v=kid51";
import { visit } from "./jeju-visit.mjs?v=kid51";
import { paint } from "./palette.mjs?v=kid51";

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

const speakerArt = { "할아버지": "talk-grandpa.webp", "해녀 삼촌": "talk-haenyeo.webp", "감태 박사님": "talk-morgan.webp" };
const nameOf = job => job.kind === "s" ? guests.find(g => g.s === job.s).name : jobNames[job.kind].name;
// How high over its place each name stands.
const lift = { p: 1.1, c: 1.75, m: 1.75, s: .55 };

async function open() {
  const canvas = $("water"), hud = $("forest-hud"), stick = $("stick"), button = $("photo-button");
  const rest = $("urchin-rest"), result = $("urchin-result"), veil = $("forest-veil"), said = $("forest-line");
  const tags = [...hud.querySelectorAll(".forest-tag")], signal = $("compare-signal"), print = $("photo-print"), chips = [...$("forest-jobs").children];
  const world = await createWorld(canvas, false, true, bareRocks);
  const store = forestStore(storage), audio = new CaptureAudio();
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
  let saidUntil = 0, endAge = 0, view = null, wake = 0, began = false, encounter = null, asked = false, doing = null, printLeft = 0;
  let shown = levelsOf(record), since = [], fresh = [], newcomers = [], from = null, to = null, flashAge = 9, shot = null;
  const leaders = new Map();
  const keys = new Set();
  const onScreen = p => world.onRadarPlane(p, player.y);
  const depth = p => -routeDepth(p.z, p.x);
  for (const guest of record.guests) leaders.set(guest.s, settle(guest, false));

  function say(text, seconds = 1.8, speaker = null) {
    said.lastElementChild.lastElementChild.textContent = text;
    const [face, name] = [said.firstElementChild, said.lastElementChild.firstElementChild];
    face.hidden = name.hidden = !speaker;
    if (speaker) {
      name.textContent = speaker;
      face.src = speakerArt[speaker] + "?v=kid51";
    }
    said.classList.toggle("radio", !!speaker);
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
        chip.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${icons[job.kind]}</svg>`;
      }
      chip.classList.toggle("done", since[i] != null);
      chip.setAttribute("aria-label", jobNames[job.kind].press + (since[i] != null ? " · 했어요" : ""));
    });
  }
  // A new visit: three jobs round one place at the edge of the forest.
  function begin() {
    result.hidden = veil.hidden = true;
    record = store.read();
    plan = planVisit(record);
    since = plan.jobs.map(() => null);
    fresh = [];
    newcomers = [];
    began = false;
    doing = encounter = view = shot = null;
    asked = false;
    shown = levelsOf(record);
    forest.show(shown);
    player = Object.assign(newSwimmer(), { x: -.6, z: zAt(18.6), heading: 0, air: 1 });
    player.y = depth(player);
    world.follow(player, 0, true);
    stage = "play";
    hud.hidden = false;
    showChips();
    const radio = radioLine(record);
    say(radio.text, 5, radio.who);
  }
  function press() {
    if (stage === "play" && !button.hidden) asked = true;
  }
  function finishJob() {
    const { job, i } = doing;
    doing = null;
    const out = store.job(plan, job, !began);
    began = true;
    record = out.record;
    since[i] = 0;
    fresh.push(...out.grew);
    if (out.arrived) newcomers.push(out.arrived);
    chips[i].classList.remove("pop");
    void chips[i].offsetWidth;
    chips[i].classList.add("pop");
    const count = since.filter(age => age != null).length;
    audio.tone(480 + count * 90, 760 + count * 110, .12, .14);
    if (job.kind === "m") say(words.measured(out.length), 3.2);
    else if (job.kind === "s") {
      // The light goes off first. Making the picture holds the sea still for a moment, and
      // under the light that does not show.
      const flash = $("photo-flash");
      flash.classList.remove("on");
      void flash.offsetWidth;
      flash.classList.add("on");
      shot = { job, frames: 2 };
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
    if (doing) {
      // The captain turns to the work by himself, whichever way he faced.
      player.heading = faceSubject(player.heading, player, onScreen(doing.job), 1 - Math.exp(-dt * 11));
      doing.t += dt;
      if (doing.t >= SECONDS[doing.job.kind]) finishJob();
    }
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
    if (asked && near && !doing) {
      doing = { job: spot, i: plan.jobs.indexOf(spot), t: 0 };
      letGo();
      audio.cue("secured");
    }
    asked = false;
    const subject = doing?.job ?? spot, width = hud.clientWidth, height = hud.clientHeight;
    const top = Math.max($("forest-jobs").getBoundingClientRect().bottom, said.hidden ? 0 : said.getBoundingClientRect().bottom) - hud.getBoundingClientRect().top;
    tags.forEach((tag, i) => {
      const job = plan.jobs[i], point = job && since[i] == null && playing ? world.project({ x: job.x, y: job.y + lift[job.kind], z: job.z }) : null;
      // Only the one within reach is kept below the line at the top; the others show where they are.
      const mine = job === subject;
      const inside = !!point && point.x > 8 && point.x < width - 8 && point.y > (mine ? 0 : top + 30) && point.y < height - 30;
      // Far ones show only while on screen; the one within reach always does.
      tag.hidden = !inside || (!mine && onAway(job) > TAG * 1.7);
      if (tag.hidden) return;
      const name = nameOf(job);
      if (tag.textContent !== name) tag.textContent = name;
      tag.classList.toggle("near", mine && (near || !!doing));
      tag.style.transform = `translate(-50%, -100%) translate(${Math.max(44, Math.min(width - 44, point.x))}px, ${Math.max(point.y, top + 34)}px)`;
    });
    button.hidden = !near || !!doing;
    if (!button.hidden && button.dataset.kind !== spot.kind) {
      button.dataset.kind = spot.kind;
      button.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icons[spot.kind]}</svg><b>${jobNames[spot.kind].press}</b>`;
    }
    glow.visible = !!subject && playing;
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
  }
  const onAway = job => { const p = onScreen(job); return Math.hypot(p.x - player.x, p.z - player.z); };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (document.hidden || rest.open) return;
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
    approach(dt);
    beds.sway(time);
    garden.sway(time);
    forest.sway(time);
    // Buoy keeps by the captain, turns to what is near and goes in for the work.
    const working = !!doing && doing.job.kind !== "s", aim = working ? doing.job : encounter?.near && encounter.spot.kind !== "s" ? encounter.spot : null;
    flashAge += dt;
    beds.robot.body.visible = player.y < -0.12;
    setBuoyAboard(world.scene, !beds.robot.body.visible);
    beds.robot.pose(player, dt, time, {
      aim: aim && { x: aim.x, y: aim.y + .21, z: aim.z }, lead: false, lightOn: !!aim, flashAge, working,
      sailSignal: boat.moving ? sailingSignal(time) : undefined,
    });
    // It carries one young kelp in a bubble for as long as there is planting to do.
    const planting = doing?.job.kind === "p" ? doing : null, bubble = beds.cargo[0], at = beds.robot.body.position;
    const carrying = stage === "play" && plan.jobs.some((job, i) => job.kind === "p" && since[i] == null);
    bubble.visible = carrying && (!planting || planting.t / SECONDS.p < .62);
    if (bubble.visible) {
      const down = planting ? smooth(Math.max(0, (planting.t / SECONDS.p - .3) / .32)) : 0;
      bubble.position.set(at.x + .2, at.y - .39, at.z + .12);
      if (down) bubble.position.lerp({ x: planting.job.x, y: planting.job.y + .34, z: planting.job.z }, down);
      bubble.scale.setScalar(1 - .5 * down);
    }
    for (const spare of beds.cargo.slice(1)) spare.visible = false;
    props.draw(plan.jobs, doing && { job: doing.job, u: Math.min(1, doing.t / SECONDS[doing.job.kind]) }, since, time, at);
    world.follow(view ?? player, dt);
    world.draw(player, time, dt, false, 1, 0, boat);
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
    if (stage !== "play" || doing || touch || e.button !== 0) return;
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
    if (e.button) return;
    e.preventDefault();
    audio.unlock();
    press();
  });
  button.addEventListener("click", press);
  button.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("keydown", e => {
    if (stage !== "play" || rest.open) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
    if (e.code === "Space" && !e.repeat) { e.preventDefault(); press(); }
  });
  document.addEventListener("keyup", e => keys.delete(e.key));
  const pause = () => {
    if (stage !== "play" || rest.open) return;
    letGo();
    $("forest-kept").textContent = began ? words.kept : "";
    $("forest-kept").hidden = !began;
    rest.showModal();
    audio.ctx?.suspend().catch(() => {});
  };
  $("pause").onclick = pause;
  $("forest-resume").onclick = () => rest.close();
  rest.addEventListener("close", () => { last = performance.now(); audio.ctx?.resume().catch(() => {}); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  for (const link of document.querySelectorAll("[data-boat]")) link.href = boatAddress;
  $("forest-again").onclick = begin;
  addEventListener("resize", () => { letGo(); world.resize(); });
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
