import { createWorld } from "./reef-world.mjs?v=kid70";
import { bareRocks, faceSubject } from "./reef-compare.mjs?v=kid70";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid70";
import { boatPlace, CAPTAIN, fishPlace, newPatrol, newSwimmer, rocks, routeDepth, slideRocks, swim } from "./reef-motion.mjs?v=kid70";
import { bottom, zAt } from "./reef-sea.mjs?v=kid70";
import { steerFine } from "./reef-aim.mjs?v=kid70";
import { outcrops, phase, restoreSites, restoreStore } from "./reef-restore-state.mjs?v=kid70";
import { restoreScenery } from "./reef-robot.mjs?v=kid70";
import { portraits } from "./reef-lines.mjs?v=kid70";
import { talkBox } from "./reef-talk.mjs?v=kid70";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid70";
import { FIELD, growth, LAST_CALL, lines, newPartner, newRound, patches, pick, queuePick, reachFor, ROUND, solid, stepPartner, stepRound,
  urchinOpen, urchinStore } from "./urchin-rules.mjs?v=kid70";
import { clearPassage, nearestTouch, swimRoute } from "./urchin-touch.mjs?v=kid70";
import { kelpGarden, netBasket, urchinField } from "./urchin-view.mjs?v=kid70";
import { haenyeo } from "./haenyeo.mjs?v=kid70";
import { forestStore } from "./forest-rules.mjs?v=kid70";
import { kelpForest } from "./forest-view.mjs?v=kid70";
import { visit } from "./jeju-visit.mjs?v=kid70";
import { paint } from "./palette.mjs?v=kid70";

const $ = id => document.getElementById(id);
const GUIDE = "큰 성게를 눌러 담아요.";
// Seconds the captain is seen to take over turning to the urchin he picks.
const TURN = .22;
const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const ease = u => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const query = new URLSearchParams(location.search), trial = query.get("try") === "1";
const storage = () => trial ? sessionStorage : localStorage;
const restored = trial ? null : restoreStore(storage).read();
const boatAddress = visit?.map ?? "reef.html";
if (!trial && !urchinOpen(restored)) location.replace(boatAddress);
else open().catch(error => {
  console.error(error);
  $("urchin-loading").textContent = "바다를 불러오지 못했어요. 배로 돌아가서 다시 해 봐요.";
});

const call = {
  left: portraits.kid, right: { name: "해녀 삼촌", radio: "talk-haenyeo.webp" },
  lines: [
    ["right", "smile", "꼬마 선장, 나랑 같이 물질하러 가겠니? 하얀 바위에 거둘 성게가 아직 있단다."],
    ["left", "smile", "저도 거들어도 돼요? 좋아요, 삼촌!"],
    ["right", "smile", "큰 성게는 바구니에 담고, 작은 성게랑 전복은 그대로 두렴."],
    ["left", "curious", "작은 건 왜 남겨요?"],
    ["right", "smile", "더 자라게 두는 거란다. 자, 들어가자!"],
  ],
};

async function open() {
  const canvas = $("water"), hud = $("urchin-hud");
  const card = $("urchin-card"), rest = $("urchin-rest"), result = $("urchin-result"), veil = $("urchin-veil"), said = $("urchin-line");
  const hint = $("urchin-hint");
  const world = await createWorld(canvas, false, true, bareRocks);
  const store = urchinStore(storage), audio = new CaptureAudio(), talk = talkBox($("talk"));
  let record = store.read();
  // The small boat waits at its first buoy, as after any dive from the shore.
  const boat = new BoatRoute(boatPlace);
  boat.reset(true, HOME);
  world.setRestoreUrchins(true);
  world.setRangeMode("duel");
  world.radar.visible = world.bubble.visible = false;
  // The beds planted so far stand here as they do in the reef.
  const beds = restoreScenery(world, restoreSites, outcrops);
  beds.bedUrchins.visible = false;
  beds.root.forEach((item, i) => {
    const planted = trial || restored.planted[i];
    item.flag.visible = !planted;
    item.mount.visible = item.tablet.visible = item.kelp.visible = planted;
    item.kelp.scale.setScalar(restored?.phase >= phase.revisit || trial ? 1 : .57);
  });
  const garden = kelpGarden(world), field = urchinField(world), partner = await haenyeo(world), basket = netBasket(world, true);
  garden.set(record.total);
  // The forest he has looked after stands on the same rock.
  const forest = kelpForest(world);
  forest.set(forestStore(storage).read());

  // The small fish of the shore go on with their day. The rest live elsewhere.
  for (const f of world.animals) {
    const home = fishPlace(f.e, 0);
    f.patrol = newPatrol();
    f.den = { hidden: f.gurnard || f.catshark || f.stingray || home.z < zAt(50) };
    if (f.den.hidden) f.node.position.set(0, -60, 400);
  }
  function fish(dt) {
    for (const f of world.animals) {
      if (f.den.hidden) continue;
      const p = fishPlace(f.e, time), dx = p.x - f.node.position.x, dz = p.z - f.node.position.z;
      if (dt && Math.hypot(dx, dz) > .0003) f.node.rotation.y = f.heading = Math.atan2(dx, dz);
      f.node.position.set(p.x, p.y, p.z);
    }
  }

  let stage = "ready", time = 0, last = performance.now(), round, player, mate, touch = null, turn = null;
  let saidUntil = 0, endAge = 0, view = null, grownFrom = null, grownTo = null, wake = 0;
  let gathering = null, waypoint = null, routeGoal = null, legs = [], spots = [], keyboard = false, suggested = null;
  const handTarget = new world.T.Vector3(), handPole = new world.T.Vector3(), belt = new world.T.Vector3(), left = new world.T.Vector3();
  let facing = 0;
  const keys = new Set();
  const onScreen = p => world.onRadarPlane(p, player.y);
  const depth = p => -routeDepth(p.z, p.x);
  function place() {
    round = newRound();
    player = Object.assign(newSwimmer(), { x: -.6, z: zAt(18.6), heading: 0, air: 1 });
    player.y = depth(player);
    mate = newPartner(round);
    view = null;
    waypoint = routeGoal = null;
    legs = spots = [];
    keyboard = false;
    suggested = null;
    world.follow(player, 0, true);
  }
  function say(text, seconds = 1.6) {
    said.textContent = text;
    said.hidden = !text;
    saidUntil = time + seconds;
  }
  function releaseTouch() {
    const id = touch?.id;
    touch = null;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function letGo() {
    releaseTouch();
    keys.clear();
    if (player) { player.rearTime = 0; player.driving = false; }
  }
  function show() {
    $("urchin-time").firstElementChild.style.transform = `scaleX(${round.left / ROUND})`;
    $("urchin-time").lastElementChild.textContent = Math.ceil(round.left);
    $("urchin-time").classList.toggle("last", round.left <= LAST_CALL && round.left > 0);
    $("urchin-basket").lastElementChild.textContent = round.mine;
  }
  function begin() {
    gathering = null;
    card.close();
    result.hidden = true;
    place();
    garden.set(record.total);
    stage = "play";
    hud.hidden = false;
    audio.unlock();
    audio.cue("dock");
    say(GUIDE, Infinity);
    canvas.focus({ preventScroll: true });
    show();
  }
  function gather() {
    const target = pick(round);
    if (!target) return;
    hint.hidden = true;
    if (said.textContent === GUIDE) say("");
    turn = { spot: onScreen(target), age: 0 };
    // The hand on the side the urchin lies picks it up, and keeps at it while he turns.
    const beside = (target.x - player.x) * Math.cos(player.heading) + (target.z - player.z) * Math.sin(player.heading);
    gathering = { target, age: 0, from: player.heading, side: beside >= 0 ? 1 : -1 };
    field.fly(target);
    audio.tone(420 + Math.min(round.mine, 40) * 9, 760 + Math.min(round.mine, 40) * 9, .1, .13);
    const chip = $("urchin-basket");
    chip.classList.remove("pop");
    void chip.offsetWidth;
    chip.classList.add("pop");
    show();
  }
  function select(target) {
    if (target.gone) return;
    if (target.kind === "big") {
      if (queuePick(round, target)) waypoint = null;
    } else {
      field.refuse(target);
      say(lines[target.kind]);
    }
  }
  function finish() {
    letGo();
    hint.hidden = true;
    round.queue.length = 0;
    round.target = null;
    stage = "end";
    endAge = 0;
    audio.cue("recovered");
    say(round.left > 0 ? "바위를 다 거두었어요!" : "다 거두었어요! 물 밖으로 나가요.", 2);
    const before = record;
    record = store.add(round.mine);
    grownFrom = growth(before.total);
    grownTo = growth(record.total);
    $("urchin-total").textContent = `함께 ${round.mine + round.theirs}개를 거두었어요!`;
    $("urchin-shares").textContent = `꼬마 선장 ${round.mine}개 · 해녀 삼촌 ${round.theirs}개`;
    const top = round.mine > before.best && round.mine > 0;
    $("urchin-best").textContent = top && before.rounds ? `가장 많이 담았어요! 전에는 ${before.best}개였어요.`
      : top ? "첫 기록을 남겼어요!" : `가장 많이 담은 기록은 ${record.best}개예요.`;
    $("urchin-best").classList.toggle("record", top);
    $("urchin-grown").textContent = grownTo.every(v => v === 1) && grownFrom.every(v => v === 1) ? "거둔 자리에 감태가 무성해요." :
      round.mine ? "거둔 자리에 감태가 자라났어요." : "";
  }
  function showHint() {
    if (round.mine) return;
    const captainOnScreen = world.project(player);
    const screenGap = p => Math.hypot(p.x - captainOnScreen.x, p.y - captainOnScreen.y);
    const score = p => screenGap(p) + (p.y > captainOnScreen.y ? 45 : 0);
    const candidates = spots.filter(p => p.thing.kind === "big" && p.x > 24 && p.x < canvas.clientWidth - 28 &&
      p.y > 126 && p.y < canvas.clientHeight - 51 && screenGap(p) > 46);
    const point = candidates.find(p => p.thing === suggested) ??
      candidates.reduce((best, p) => !best || score(p) < score(best) ? p : best, null);
    suggested = point?.thing ?? null;
    hint.hidden = !point;
    if (point) {
      hint.style.left = point.x + "px";
      hint.style.top = point.y + "px";
    }
  }
  // Time passes under the veil. Then the two look over the patches that grew most.
  function visit() {
    const best = grownTo.reduce((k, v, i) => v - grownFrom[i] > grownTo[k] - grownFrom[k] + 1e-9 ? i : k, 0), p = patches[best];
    const side = p.x > 0 ? -1 : 1;
    Object.assign(player, newSwimmer(), { x: p.x + side * 1.9, z: p.z + 1.1, air: 1 });
    player.heading = Math.atan2(p.x - player.x, player.z - p.z);
    player.y = depth(player);
    Object.assign(mate, { x: p.x - side * 2, z: p.z + .4, goal: null, speed: 0, work: 0 });
    mate.heading = Math.atan2(p.x - mate.x, mate.z - p.z);
    for (const t of round.things) t.gone ||= t.kind === "big" && Math.hypot(t.x - p.x, t.z - p.z) < 2.4;
    round.target = null;
    view = { x: p.x, y: player.y, z: p.z + Math.min(4.2, 2.2 + 1500 / canvas.clientHeight), vx: 0, vz: 0 };
    world.follow(view, 0, true);
    garden.show(grownFrom);
  }
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function destination() {
    const target = round.queue[0], goal = target ?? waypoint;
    if (!goal || gathering) return null;
    if (target && gap(player, target) <= 1.05 && clearPassage(player, target, .25)) {
      gather();
      return null;
    }
    if (goal !== routeGoal) {
      routeGoal = goal;
      legs = swimRoute(player, goal);
    }
    while (legs.length && gap(player, legs[0]) < .16) legs.shift();
    if (legs.length) return legs[0];
    if (target) round.queue.shift();
    else waypoint = null;
    routeGoal = null;
    return null;
  }
  function step(dt) {
    if (!dt) return;
    const playing = stage === "play", seen = Math.ceil(round.left);
    if (playing && stepRound(round, dt)) { finish(); return; }
    let ax = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    let az = Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    let heading = player.heading;
    if (playing && keys.size) {
      routeGoal = waypoint = null;
      heading = undefined;
      if (steerFine(player, ax, az, dt)) ax = az = 0;
    } else {
      const next = playing && destination();
      if (next) {
        const distance = gap(next, player);
        const thrust = Math.min(1, 2.6 * distance) / distance;
        ax = (next.x - player.x) * thrust;
        az = (next.z - player.z) * thrust;
        heading = Math.atan2(ax, -az);
      }
    }
    swim(player, ax, az, dt, heading, rocks, FIELD.far - .8, FIELD.near + 1.2);
    slideRocks(player, CAPTAIN.padding, solid);
    player.x = Math.max(-FIELD.x - .6, Math.min(FIELD.x + .6, player.x));
    if (turn && (turn.age += dt) < .2 && !keys.size) player.heading = faceSubject(player.heading, player, turn.spot, 1 - Math.exp(-16 * dt));
    else turn = null;
    if (playing) {
      if (keyboard) reachFor(round, player, onScreen);
      if (round.left < 5 && Math.ceil(round.left) !== seen) audio.tone(700, 700, .07, .09);
    }
    const taken = stepPartner(mate, player, dt, stage === "play");
    if (taken) field.fly(taken, "theirs");
    if (gathering && (gathering.age += dt) >= .43) gathering = null;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (document.hidden || rest.open || $("talk").open) return;
    // Behind the card and the result the sea only sways.
    const still = stage === "ready" || stage === "result";
    const steps = Math.max(1, Math.ceil(dt / .025));
    for (let i = 0; i < steps; i++) {
      time += dt / steps;
      if (!still && !view) step(dt / steps);
    }
    if (stage === "play") show();
    if (stage === "end") {
      endAge += dt;
      if (endAge > 1.5 && veil.hidden && !view) { veil.hidden = false; }
      if (endAge > 2.3 && !view) { visit(); hud.hidden = true; }
      if (endAge > 3.7) { veil.hidden = true; stage = "result"; wake = 0; result.hidden = false; $("urchin-again").focus({ preventScroll: true }); }
    }
    if (view) {
      wake += dt;
      const u = Math.max(0, Math.min(1, (wake - .2) / 2.2)), k = u * u * (3 - 2 * u);
      garden.show(grownFrom.map((v, i) => v + (grownTo[i] - v) * k));
    }
    if (!said.hidden && time > saidUntil) {
      if (stage === "play" && !round.mine) say(GUIDE, Infinity);
      else say("");
    }
    fish(dt);
    beds.sway(time);
    garden.sway(time);
    forest.sway(time);
    partner.draw(mate, depth(mate) - .1, dt, time, round.theirs);
    field.draw(round, dt, time, basket.at, partner.basket.at);
    world.follow(view ?? player, dt);
    // The rules turn him to the urchin almost at once. The picture takes TURN seconds over it.
    facing = gathering ? gathering.from + turnBy(gathering.from, player.heading) * ease(gathering.age / TURN) : player.heading;
    const pose = { ...player, heading: facing, bend: .001 + (gathering ? .17 * Math.sin(Math.PI * gathering.age / .43) : 0), hands: atWork };
    world.draw(pose, time, dt, false, 1, 0, boat);
    world.radar.visible = false;
    if (stage === "play") {
      // Keep the positions from the frame that is actually on the glass.
      spots = round.things.filter(t => !t.gone).map(thing => ({
        thing, ...world.project({ ...thing, y: thing.y + (thing.kind === "big" ? .23 : .15) }),
      })).filter(p => p.depth >= -1 && p.depth <= 1 &&
        p.x >= 0 && p.x <= canvas.clientWidth && p.y >= 0 && p.y <= canvas.clientHeight);
      showHint();
    }
  }
  // Both hands are free to swim and to pick: the basket hangs from his belt, by his left hip, and
  // drifts back a little as he swims. The haenyeo, who works more slowly, holds hers.
  function atWork(captain) {
    if (gathering) reachUrchin(captain);
    const { bones, root } = captain;
    root.updateMatrixWorld(true);
    bones.thigh_l.getWorldPosition(left).sub(bones.thigh_r.getWorldPosition(belt)).setY(0).normalize();
    bones.pelvis.getWorldPosition(belt);
    const drift = .12 + .1 * Math.min(1, Math.hypot(player.vx, player.vz) / 2.5);
    // Behind him is a quarter turn on from his left.
    basket.set(belt.x + left.x * .64 + left.z * drift, belt.y - .2, belt.z + left.z * .64 - left.x * drift, round.mine, time);
    belt.addScaledVector(left, .25);
    belt.y += .09;
    basket.tie(belt, left.negate());
  }
  function reachUrchin(captain) {
    const { target, age, side: sign } = gathering, rightX = Math.cos(facing), rightZ = Math.sin(facing), side = sign > 0 ? "r" : "l";
    handTarget.set(target.x + .19 * rightX * sign, target.y + .2, target.z + .19 * rightZ * sign);
    handPole.set(rightX * sign, -.75, rightZ * sign);
    const weight = Math.min(1, age / .13, (.43 - age) / .25);
    captain.body?.reach(side, handTarget, handPole, weight);
  }
  function portraits3() {
    const { T } = world, scene = new T.Scene();
    scene.add(new T.HemisphereLight("#ffffff", paint.urchinWork.cardGround, 2.4));
    const sun = new T.DirectionalLight(paint.urchinWork.cardSun, 2.2);
    sun.position.set(-3, 6, 4);
    scene.add(sun);
    const eye = new T.PerspectiveCamera(26, 168 / 132, .1, 20);
    eye.position.set(0, 2.3, 2.9);
    eye.lookAt(0, .14, 0);
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(168, 132, false);
    const sample = urchinField({ scene, T });
    card.querySelectorAll("canvas").forEach((picture, i) => {
      const thing = { kind: ["big", "small", "abalone"][i], x: 0, y: 0, z: 0, turn: .5, size: 1.25, gone: false };
      sample.draw({ things: [thing], target: null }, 0, 0);
      renderer.render(scene, eye);
      picture.getContext("2d").drawImage(renderer.domElement, 0, 0);
    });
    renderer.dispose();
    renderer.forceContextLoss();
  }

  function finger(e) {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }
  function seaPoint({ x, y }) {
    let at = world.aimAt(x, y, player.y);
    for (let i = 0; at && i < 3; i++) at = world.aimAt(x, y, bottom(at.x, at.z));
    return at;
  }
  canvas.addEventListener("pointerdown", e => {
    if (stage !== "play" || rest.open || touch || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    audio.unlock();
    keyboard = false;
    round.target = null;
    const at = finger(e);
    const target = nearestTouch(spots, at.x, at.y);
    touch = { id: e.pointerId, ...at, target, sea: target ? null : seaPoint(at), at: e.timeStamp, visited: new Set(), moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (e.pointerId !== touch?.id) return;
    const at = finger(e), dx = at.x - touch.x, dy = at.y - touch.y, distance = Math.hypot(dx, dy);
    if (distance < (touch.moved ? 4 : 9)) return;
    const brush = thing => {
      if (!thing || touch.visited.has(thing)) return;
      touch.visited.add(thing);
      select(thing);
    };
    const quick = e.timeStamp - touch.at < 450;
    if (!touch.moved && quick) brush(touch.target);
    // Only deliberate finger travel can brush new targets. The camera may move
    // underneath a finger that is still, so never sample a sweep in frame().
    const samples = Math.ceil(distance / 6);
    for (let i = 1; i <= samples; i++) {
      brush(nearestTouch(spots, touch.x + dx * i / samples, touch.y + dy * i / samples, 14));
    }
    touch.x = at.x;
    touch.y = at.y;
    touch.moved = true;
  });
  canvas.addEventListener("pointerup", e => {
    if (e.pointerId !== touch?.id) return;
    // A long press on an urchin picks it up just as a tap does; only the open sea wants a quick tap.
    if (!touch.moved) {
      if (touch.target) select(touch.target);
      else if (e.timeStamp - touch.at < 450) waypoint = touch.sea;
    }
    releaseTouch();
  });
  for (const name of ["pointercancel", "lostpointercapture"]) canvas.addEventListener(name, e => {
    if (e.pointerId === touch?.id) releaseTouch();
  });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("keydown", e => {
    if (stage !== "play" || rest.open) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keyboard = true; keys.add(e.key); }
    if (e.code === "Space" && !e.repeat && !e.target.closest?.("button, a")) {
      e.preventDefault();
      keyboard = true;
      const target = reachFor(round, player, onScreen);
      if (target) {
        select(target);
        if (round.queue[0] === target && clearPassage(player, target, .25)) gather();
      }
    }
  });
  document.addEventListener("keyup", e => keys.delete(e.key));
  const pause = () => {
    if (stage !== "play" || rest.open) return;
    letGo();
    rest.showModal();
    audio.ctx?.suspend().catch(() => {});
  };
  $("pause").onclick = pause;
  $("urchin-resume").onclick = () => rest.close();
  rest.addEventListener("close", () => {
    last = performance.now();
    canvas.focus({ preventScroll: true });
    audio.ctx?.resume().catch(() => {});
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  card.addEventListener("cancel", e => e.preventDefault());
  for (const link of document.querySelectorAll("[data-boat]")) link.href = boatAddress;
  $("urchin-start").onclick = $("urchin-again").onclick = begin;
  addEventListener("resize", () => { letGo(); world.resize(); });
  addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

  place();
  portraits3();
  $("urchin-loading").hidden = true;
  requestAnimationFrame(frame);
  if (record.rounds) card.showModal();
  else talk(call, () => card.showModal());
}
