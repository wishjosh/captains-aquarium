import { createWorld } from "./reef-world.mjs?v=kid52";
import { bareRocks, faceSubject } from "./reef-compare.mjs?v=kid52";
import { BoatRoute, HOME } from "./reef-buoys.mjs?v=kid52";
import { boatPlace, CAPTAIN, fishPlace, newPatrol, newSwimmer, rocks, routeDepth, slideRocks, swim } from "./reef-motion.mjs?v=kid52";
import { zAt } from "./reef-sea.mjs?v=kid52";
import { STICK_RANGE, stickAxes, stickCenter, nearWand } from "./reef-controls.mjs?v=kid52";
import { AIM, steerFine, stickMode, swimGain } from "./reef-aim.mjs?v=kid52";
import { outcrops, phase, restoreSites, restoreStore } from "./reef-restore-state.mjs?v=kid52";
import { restoreScenery } from "./reef-robot.mjs?v=kid52";
import { portraits } from "./reef-lines.mjs?v=kid52";
import { talkBox } from "./reef-talk.mjs?v=kid52";
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid52";
import { FIELD, growth, LAST_CALL, lines, newPartner, newRound, patches, pick, reachFor, ROUND, stepPartner, stepRound,
  urchinOpen, urchinStore } from "./urchin-rules.mjs?v=kid52";
import { kelpGarden, netBasket, urchinField } from "./urchin-view.mjs?v=kid52";
import { haenyeo } from "./haenyeo.mjs?v=kid52";
import { forestStore } from "./forest-rules.mjs?v=kid52";
import { kelpForest } from "./forest-view.mjs?v=kid52";
import { visit } from "./jeju-visit.mjs?v=kid52";
import { paint } from "./palette.mjs?v=kid52";

const $ = id => document.getElementById(id);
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
  const canvas = $("water"), hud = $("urchin-hud"), stick = $("stick"), button = $("photo-button");
  const card = $("urchin-card"), rest = $("urchin-rest"), result = $("urchin-result"), veil = $("urchin-veil"), said = $("urchin-line");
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
  const garden = kelpGarden(world), field = urchinField(world), partner = await haenyeo(world), basket = netBasket(world);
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

  let stage = "ready", time = 0, last = performance.now(), round, player, mate, touch = null, x = 0, z = 0, turn = null;
  let saidUntil = 0, endAge = 0, view = null, grownFrom = null, grownTo = null, wake = 0;
  let gathering = null;
  const handTarget = new world.T.Vector3(), handPole = new world.T.Vector3();
  const keys = new Set();
  const onScreen = p => world.onRadarPlane(p, player.y);
  const depth = p => -routeDepth(p.z, p.x);
  function place() {
    round = newRound();
    player = Object.assign(newSwimmer(), { x: -.6, z: zAt(18.6), heading: 0, air: 1 });
    player.y = depth(player);
    mate = newPartner(round);
    view = null;
    world.follow(player, 0, true);
  }
  function say(text, seconds = 1.6) {
    said.textContent = text;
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
  function show() {
    $("urchin-time").firstElementChild.style.transform = `scaleX(${round.left / ROUND})`;
    $("urchin-time").lastElementChild.textContent = Math.ceil(round.left);
    $("urchin-time").classList.toggle("last", round.left <= LAST_CALL && round.left > 0);
    $("urchin-basket").lastElementChild.textContent = round.mine;
    button.classList.toggle("asleep", !round.target || round.wait > .3);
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
    say("큰 성게에 다가가서 ‘담기’를 눌러요.", 3.4);
    show();
  }
  function press() {
    if (stage !== "play") return;
    const target = round.target, got = pick(round);
    if (!got) return;
    // The captain looks at what the hand reaches for.
    turn = { from: player.heading, spot: onScreen(target), age: 0 };
    if (got === "taken") {
      gathering = { target, age: 0 };
      field.fly(target);
      audio.tone(420 + Math.min(round.mine, 40) * 9, 760 + Math.min(round.mine, 40) * 9, .1, .13);
      const chip = $("urchin-basket");
      chip.classList.remove("pop");
      void chip.offsetWidth;
      chip.classList.add("pop");
    } else {
      field.refuse();
      audio.cue("miss");
      say(lines[got]);
      button.classList.remove("sorry");
      void button.offsetWidth;
      button.classList.add("sorry");
    }
    show();
  }
  function finish() {
    letGo();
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
  function step(dt) {
    let ax = x + Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    let az = z + Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    if (stage !== "play") ax = az = 0;
    if (steerFine(player, ax, az, dt)) ax = az = 0;
    else if (player.driving && Math.hypot(ax, az) < 1) {
      const gain = swimGain(Math.hypot(ax, az));
      ax *= gain;
      az *= gain;
    }
    if (touch) stick.classList.toggle("swimming", !!player.driving);
    swim(player, ax, az, dt, undefined, rocks, FIELD.far - .8, FIELD.near + 1.2);
    slideRocks(player, CAPTAIN.padding, outcrops);
    player.x = Math.max(-FIELD.x - .6, Math.min(FIELD.x + .6, player.x));
    if (turn && (turn.age += dt) < .2 && !player.driving) player.heading = faceSubject(player.heading, player, turn.spot, 1 - Math.exp(-16 * dt));
    else turn = null;
    const seen = Math.ceil(round.left);
    if (stage === "play") {
      reachFor(round, player, onScreen);
      if (stepRound(round, dt)) finish();
      else if (round.left < 5 && Math.ceil(round.left) !== seen) audio.tone(700, 700, .07, .09);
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
    if (!said.hidden && time > saidUntil) said.hidden = true;
    fish(dt);
    beds.sway(time);
    garden.sway(time);
    forest.sway(time);
    const right = Math.cos(player.heading), ahead = Math.sin(player.heading);
    partner.draw(mate, depth(mate) - .1, dt, time, round.theirs);
    basket.set(player.x - right * .62 - ahead * .25, player.y - .3, player.z - ahead * .62 + right * .25, round.mine, time);
    field.draw(round, dt, time, basket.at, partner.basket.at);
    world.follow(view ?? player, dt);
    const pose = gathering ? { ...player, bend: .17 * Math.sin(Math.PI * gathering.age / .43), hands: reachUrchin } : player;
    world.draw(pose, time, dt, false, 1, 0, boat);
    world.radar.visible = false;
  }
  function reachUrchin(captain) {
    const { target, age } = gathering, rightX = Math.cos(player.heading), rightZ = Math.sin(player.heading);
    const right = (target.x - player.x) * rightX + (target.z - player.z) * rightZ;
    const side = right >= 0 ? "r" : "l", sign = right >= 0 ? 1 : -1;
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

  function move(e) {
    if (e.pointerId !== touch?.id) return;
    const a = stickAxes(e.clientX - touch.x, e.clientY - touch.y);
    stick.firstElementChild.style.transform = `translate(${a.x * STICK_RANGE}px,${a.z * STICK_RANGE}px)`;
    const idle = stickMode(a.length, player.driving) === "idle" || a.length < AIM.deadPixels;
    x = idle ? 0 : a.x;
    z = idle ? 0 : a.z;
  }
  canvas.addEventListener("pointerdown", e => {
    if (stage !== "play" || touch || e.button !== 0) return;
    const pad = button.getBoundingClientRect();
    if (nearWand(e.clientX, e.clientY, pad)) return;
    e.preventDefault();
    audio.unlock();
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    const at = stickCenter(e.clientX, e.clientY, canvas.clientWidth, canvas.clientHeight, { wand: pad });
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
  // Act as the finger lands: a race should not wait for the finger to leave.
  button.addEventListener("pointerdown", e => { e.preventDefault(); press(); });
  document.addEventListener("keydown", e => {
    if (stage !== "play" || rest.open) return;
    if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
    if (e.code === "Space" && !e.repeat) { e.preventDefault(); press(); }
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
  rest.addEventListener("close", () => { last = performance.now(); audio.ctx?.resume().catch(() => {}); });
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
