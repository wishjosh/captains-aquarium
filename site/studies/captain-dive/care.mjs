import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid52";
import { afterKeyPress } from "./button.mjs?v=kid52";
import { makeCareView, fishWidth, rockBox } from "./care-view.mjs?v=kid52";
import {
  algae, arrangeRocks, careStore, clamp, clearGlass, finishCare, firstCare, floorLine, freshJobs, jobsDone, meal,
  modeAt, sweepFrom, rockX, rocks, rockScale, seasonDay, shelterFor, sizeStage, topWater, totalDays, trialDay, wipeMarks,
} from "./care-rules.mjs?v=kid52";

const $ = id => document.getElementById("care-" + id);
const params = new URLSearchParams(location.search);
const trial = params.get("try") === "1";
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const days = ["여름 끝 · 맡은 날", "가을", "겨울", "봄"];
const startHomes = [[.41, .275, 1], [.74, .635, -1], [.40, .515, 1]];
const jobNames = ["먹이 주기", "유리 닦기", "숨을 곳 만들기"];

import { openedCareDay, readYearRecords } from "./reef-year.mjs?v=kid52";

const yearRecords = readYearRecords({ getItem: key => localStorage.getItem(key) });
const allowedDay = openedCareDay(yearRecords, params.get("day"));
if (!trial && allowedDay === null) location.replace("reef.html");
else open(allowedDay).catch(error => {
  console.error(error);
  $("loading").textContent = "수조를 불러오지 못했어요. 새로고침해 주세요.";
});

async function open(opened = 1) {
  const canvas = $("water"), rest = $("rest");
  const view = await makeCareView(canvas, $("glass"), $("effects"));
  const store = careStore(() => trial ? sessionStorage : localStorage);
  const audio = new CaptureAudio();
  const jobs = [...$("jobs").children];
  const fixture = params.get("day");
  let day = seasonDay(trial && /^[1-4]$/u.test(fixture ?? "") ? Number(fixture) : opened);
  let record = trial ? store.update(current => trialDay(current, day)) : store.read();
  let layout = record.rocks.map(p => ({ ...p })), visit = freshJobs();
  let residents = startingFish(), pellets = [], particles = [], ripples = [], trail = [];
  let clock = 0, previous, gesture, interest, shelter, pending, result, growthAt, paused = false;
  let nextPellet = 0, shyStarted = -Infinity, shyOffered = -Infinity, hideAfter = Infinity;
  let readied = false;
  const dismiss = new Set();

  function startingFish() {
    return startHomes.map(([x, y, side], i) => ({
      x, y, z: i === 1 ? 0 : 25, turn: side * 1.49, pitch: 0,
      swim: i * .53, mouth: 0, size: 1, ate: -Infinity, cooldown: 0, gaze: null,
    }));
  }

  const active = () => !record.released && !result && growthAt === undefined;
  const canWalk = () => !paused && !rest.open && !document.hidden;
  const aspect = () => view.unit / view.width * rockScale(grown());
  const cssPoint = p => ({ x: p.x * view.width, y: p.y * view.height });
  const gap = (a, b) => Math.hypot((a.x - b.x) * view.width, (a.y - b.y) * view.height) / view.unit;
  const mix = (a, b, t) => a + (b - a) * t;
  const exp = (n, dt) => 1 - Math.exp(-n * dt);
  const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const grown = () => sizeStage(record, day);
  const sizeOf = () => fishWidth(grown(), view.width, view.height);

  function showLine(text, doctor = false) {
    $("line").hidden = !text;
    $("name").hidden = $("speaker").hidden = !doctor;
    $("words").textContent = text ?? "";
  }

  function jobsUI() {
    const done = jobsDone(visit);
    for (const [i, job] of jobs.entries()) {
      job.classList.toggle("done", done[i]);
      job.setAttribute("aria-label", jobNames[i] + (done[i] ? " 완료" : ""));
    }
    $("day").textContent = days[day - 1];
    return done;
  }

  function renderGlass() {
    view.algaeAt(visit.wiped, !record.released && !clearGlass(visit.wiped) && !result);
  }

  function removeCue(mode) {
    dismiss.add(mode);
    $("cues").querySelector('[data-cue="' + mode + '"]')?.remove();
  }

  let cueWait;
  function cues() {
    clearTimeout(cueWait);
    $("cues").replaceChildren();
    if (!active() || day !== 1 || !firstCare(record, day)) return;
    const box = rockBox(1, layout[1], view.width, view.height, grown());
    const tips = [
      ["feed", .39, .17, 34, 0],
      ["wipe", .23, .36, 36, 26],
      ["rock", box.x / view.width, box.y / view.height, -45, -29],
    ];
    for (const [i, [mode, x, y, dx, dy]] of tips.entries()) {
      if (dismiss.has(mode) || jobs[i].classList.contains("done")) continue;
      const hand = $("hand").content.firstElementChild.cloneNode(true);
      hand.dataset.cue = mode;
      hand.style.left = x * 100 + "%";
      hand.style.top = y * 100 + "%";
      hand.style.setProperty("--cue-delay", .28 + i * 1.72 + "s");
      hand.style.setProperty("--swipe-x", dx + "px");
      hand.style.setProperty("--swipe-y", dy + "px");
      hand.addEventListener("animationend", () => {
        hand.remove();
        // Jobs nobody has tried yet are shown again after a quiet moment.
        if (!$("cues").childElementCount) cueWait = setTimeout(cues, 6000);
      }, { once: true });
      $("cues").append(hand);
    }
  }

  function burst(kind, x, y, count, life = .8) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      particles.push({ kind, x, y, r: 1.5 + i % 4, age: 0, life,
        dx: motion.matches ? 0 : Math.cos(a) * (.019 + i % 3 * .015),
        dy: motion.matches ? 0 : (kind === "sand" ? -.01 : -.047) + Math.sin(a) * .024 });
    }
  }

  function feed(point) {
    if (point.y > topWater || !active() || visit.bites.every(n => n === meal) || clock < nextPellet || pellets.length >= 22) return;
    nextPellet = clock + .21;
    const y = clamp(point.y + .022, .104, topWater - .008);
    const x = point.x;
    ripples.push({ x, y: y - .018, age: 0 });
    if (x > .65) {
      if (clock - shyOffered > 6) shyStarted = clock;
      shyOffered = clock;
    }
    const n = pellets.length;
    pellets.push({ x, y, age: 0, r: 2.9 + n % 3 * .55, drift: (n % 5 - 2) * .0068 });
  }

  function wipe(from, to) {
    if (!active() || clearGlass(visit.wiped)) return;
    const marks = wipeMarks(visit.wiped, from, to, view.width, view.height);
    if (marks.length === visit.wiped.length) return;
    visit.wiped = marks;
    trail.push({ ...to, age: 0 });
    if (clearGlass(visit.wiped)) {
      for (const point of [[.25, .35], [.72, .45], [.34, .66], [.75, .71]]) burst("spark", ...point, 4);
      audio.tone(770, 1020, .19, .09);
    }
    renderGlass();
    jobsUI();
  }

  function waitingTimer() {
    if (active() && jobsDone(visit).every(Boolean))
      growthAt = Math.max(clock + .72, hideAfter === Infinity ? 0 : hideAfter + .9);
  }

  function rockHit(p) {
    const q = cssPoint(p);
    for (let i = rocks.length - 1; i >= 0; i--) {
      const b = rockBox(i, layout[i], view.width, view.height, grown());
      if (((q.x - b.x) / Math.max(22, b.w * .57)) ** 2 + ((q.y - b.y) / Math.max(22, b.h * .58)) ** 2 <= 1) return i;
    }
    return -1;
  }

  function mossHit(p) {
    if (clearGlass(visit.wiped)) return false;
    const erased = new Set(visit.wiped);
    return algae.some((mark, i) => !erased.has(i) && gap(p, mark) <= mark.size * .85 + .018);
  }

  function fishHit(p) {
    const span = sizeOf();
    const hit = fish => Math.abs(fish.x - p.x) * view.width < Math.max(22, span * .47) &&
      Math.abs(fish.y - p.y) * view.height < Math.max(22, span * .21);
    return residents.findIndex(hit);
  }

  function cursor(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((e.clientY - rect.top) / rect.height, 0, 1) };
  }

  function moveRock(point) {
    const id = gesture.id, b = rockBox(id, layout[id], view.width, view.height, grown());
    layout[id].x = rockX(id, point.x + gesture.offsetX, aspect());
    layout[id].dragY = clamp(point.y * view.height + gesture.offsetY, b.h / 2 + 6, floorLine * view.height - b.h / 2);
  }

  function pointDown(e) {
    if (gesture || !e.isPrimary || e.button !== 0 || !canWalk() || result) return;
    if (view.width !== canvas.clientWidth || view.height !== canvas.clientHeight) resize();
    const p = cursor(e);
    const id = rockHit(p), fish = fishHit(p);
    const mode = modeAt(p, { rocks: id, moss: mossHit(p), fish, active: active() });
    if (mode !== "look") removeCue(mode);
    canvas.setPointerCapture(e.pointerId);
    audio.unlock();
    gesture = { pointer: e.pointerId, mode, id, fish, at: p, from: p, moved: false, lastMove: clock };
    if (mode === "rock") {
      if (pending) finishDrop();
      const b = rockBox(id, layout[id], view.width, view.height, grown());
      gesture.offsetX = layout[id].x - p.x;
      gesture.offsetY = b.y - p.y * view.height;
    }
    if (mode === "wipe") {
      interest = { ...p, until: clock + 2.3 };
      wipe(p, p);
    }
    if (mode === "fish") residents[fish].gaze = { ...p, until: clock + 1.4 };
  }

  function pointMove(e) {
    if (e.pointerId !== gesture?.pointer) return;
    const p = cursor(e), g = gesture;
    if (!g.moved && gap(g.from, p) * view.unit < 6) return;
    g.moved = true;
    g.lastMove = clock;
    if (g.mode === "rock") {
      moveRock(p);
      shelter = undefined;
    }
    // A rub that began on clear glass cleans as soon as it runs over the green.
    if (sweepFrom(g.mode, g.at, p, mossHit) && active()) {
      g.mode = "wipe";
      removeCue("wipe");
    }
    if (g.mode === "wipe") {
      interest = { ...p, until: clock + 2.3 };
      wipe(g.at, p);
    }
    if (g.mode === "feed") feed(p);
    if (g.mode === "look") interest = { ...p, until: clock + 1.4 };
    g.at = p;
  }

  function stopGesture(e, immediately = false) {
    const g = gesture;
    if (!g || (e && e.pointerId !== g.pointer)) return;
    gesture = undefined;
    if (canvas.hasPointerCapture(g.pointer)) canvas.releasePointerCapture(g.pointer);
    if (g.mode === "rock" && g.moved) {
      pending = { id: g.id, target: arrangeRocks(layout, g.id, layout[g.id].x, aspect()) };
      if (immediately || motion.matches) finishDrop();
    }
    waitingTimer();
  }

  function finishDrop() {
    if (!pending) return;
    const { id, target } = pending;
    pending = undefined;
    layout = target;
    const box = rockBox(id, layout[id], view.width, view.height, grown());
    burst("sand", box.x / view.width, (box.y + box.h * .35) / view.height, 11, .72);
    audio.cue("rock");
    record = store.update(current => ({ ...current, rocks: layout }));
    shelter = shelterFor(layout, id, aspect());
    shelter.start = clock;
    shelter.peeked = false;
  }

  function settle(dt) {
    if (!pending) return;
    const { id, target } = pending;
    let ready = true;
    for (const [i, p] of layout.entries()) {
      const box = rockBox(i, target[i], view.width, view.height, grown());
      const y = rockBox(i, p, view.width, view.height, grown()).y;
      const close = Math.abs(box.y - y) < 1;
      p.x = target[i].x;
      p.dragY = close ? box.y : mix(y, box.y, exp(5, dt));
      ready &&= close;
    }
    if (ready) finishDrop();
  }

  function swim(fish, goal, dt, pace = 3) {
    fish.x = mix(fish.x, goal.x, exp(pace, dt));
    fish.y = mix(fish.y, goal.y, exp(pace, dt));
    fish.z = mix(fish.z, goal.z ?? 25, exp(3.6, dt));
    const yaw = goal.turn ?? fish.turn;
    const limit = Math.PI / 2 - 50 * Math.PI / 180;
    fish.turn = Math.sign(yaw || fish.turn) * mix(Math.abs(fish.turn), clamp(Math.abs(yaw), limit, 1.69), exp(6.7, dt));
    fish.pitch = mix(fish.pitch, goal.pitch ?? 0, exp(7, dt));
    fish.swim += motion.matches ? 0 : dt * (pace > 4 ? 1.9 : 1);
  }

  function idle(i, t) {
    const [x, y, side] = startHomes[i];
    const still = motion.matches ? 0 : t;
    const rate = [.84, .57, .72][i];
    const drift = [.14, .08, .17][i];
    const wobble = still * rate + i * 1.2;
    return { x: x + drift * Math.sin(wobble) * (motion.matches ? 0 : 1),
      y: y + (motion.matches ? 0 : .057 * Math.sin(wobble * .84)),
      z: i === 1 ? -1 : 24,
      turn: side * (1.44 + .17 * Math.sin(wobble * .78)) };
  }

  function orient(fish, toward) {
    return (toward.x < fish.x ? -1 : 1) * (1.26 + .11 * Math.min(1, gap(fish, toward) * 5));
  }

  function availablePellet(i, fish, picked) {
    if (result || growthAt !== undefined || record.released || visit.bites[i] >= meal) return null;
    if (clock < fish.cooldown) return null;
    // The shy fish waits near the right-hand rocks and needs food within reach.
    if (i === 1 && (clock - shyStarted < .82 || clock - shyOffered > 9)) return null;
    let dist = Infinity, nearest;
    for (const p of pellets) {
      if (p.eaten || picked.has(p) || (i === 1 && p.x < .653)) continue;
      const d = gap(fish, p) + (i !== 1 && p.x > .68 ? .085 : 0);
      if (d < dist) { dist = d; nearest = p; }
    }
    if (nearest) picked.add(nearest);
    return nearest;
  }

  function takeBite(i, fish, pellet) {
    pellet.eaten = true;
    fish.ate = clock;
    fish.cooldown = clock + [1.97, 2.47, 2.12][i];
    burst("air", pellet.x, pellet.y, 6, .64);
    audio.cue("secured");
    visit.bites[i] = Math.min(meal, visit.bites[i] + 1);
    jobsUI();
    waitingTimer();
  }

  function seekPellet(i, fish, p, dt) {
    const span = sizeOf();
    const turn = fish.target === p ? fish.targetTurn : orient(fish, p);
    fish.target = p;
    fish.targetTurn = turn;
    const x = clamp(p.x - Math.sign(turn) * span * .36 / view.width, span * .35 / view.width, 1 - span * .35 / view.width);
    const y = clamp(p.y + span * .055 / view.height, .10, .83);
    const goal = { x, y, turn, z: 40, pitch: -.10 };
    swim(fish, goal, dt, [5.5, 3.75, 4.65][i]);
    const near = gap(fish, goal);
    fish.mouth = near < .095 ? Math.max(.19, 1 - near * 10) : 0;
    const aligned = Math.abs(angle(fish.turn, turn)) < .55;
    if (aligned && near < .042 && p.age > .25) takeBite(i, fish, p);
  }

  function doPeek(fish, dt) {
    const den = shelter;
    const span = sizeOf();
    const box = rockBox(den.rock, layout[den.rock], view.width, view.height, grown());
    const front = den.side;
    const early = clock - den.start < .66;
    const edge = box.x + front * box.w * .40;
    const y = (box.y - box.h * .085) / view.height;
    const goal = { x: (edge - front * span * (early ? .55 : .16)) / view.width,
      y: early ? y - .08 : y, z: 11, turn: front * 1.12 };
    if (!early) fish.peek = { rock: den.rock, side: front };
    swim(fish, goal, dt, early ? 3.6 : 5);
    if (den.peeked || clock - den.start < 1.14) return;
    den.peeked = true;
    hideAfter = clock;
    burst("air", den.faceX, y - .026, 5);
    if (!visit.sheltered) {
      visit.sheltered = true;
      jobsUI();
      waitingTimer();
    }
  }

  function updateFish(dt) {
    const picked = new Set();
    for (const i of [0, 2, 1]) {
      const fish = residents[i];
      fish.peek = null;
      const p = !result && availablePellet(i, fish, picked);
      const bump = clock - fish.ate;
      fish.mouth = bump < .26 ? Math.max(0, 1 - bump / .26) : 0;
      fish.size = bump < .37 && !motion.matches ? 1 + .08 * Math.sin(bump / .37 * Math.PI) : 1;
      const margin = sizeOf() * .48 / view.width + .014;
      if (result) {
        const x = [.218, .5, .782][i];
        const stagger = Math.max(0, sizeOf() / (.282 * view.width) - .96) * .205;
        const y = .42 + (i - 1) * stagger;
        const grow = motion.matches ? 1 : clamp(result.age / 1.3, 0, 1);
        swim(fish, { x, y, turn: 1.48, z: 97 }, dt, 4.1);
        fish.size = mix(fishWidth(result.before, view.width, view.height) / sizeOf(), 1, grow);
        continue;
      }
      if (p) {
        seekPellet(i, fish, p, dt);
        continue;
      }
      const gaze = fish.gaze?.until > clock ? fish.gaze : null;
      if (i === 1 && shelter && !gaze && clock - shelter.start < 5.9) {
        doPeek(fish, dt);
        continue;
      }
      const goal = idle(i, clock);
      if (i === 1 && visit.bites[i] < meal && pellets.length &&
          (clock - shyOffered > 9 || clock - shyStarted < .82)) {
        const right = layout.reduce((a, b) => a.x > b.x ? a : b);
        goal.x = right.x - .07;
        goal.y = Math.min(.81, floorLine - (right.bottom + .068) * view.unit / view.height);
        goal.z = 8;
        goal.turn = -1;
      }
      if (gaze) {
        goal.x = fish.x;
        goal.y = fish.y;
        goal.turn = (gaze.x - fish.x < 0 ? -1 : 1) * .55;
        goal.z = 63;
      } else if (i === 2 && interest?.until > clock) {
        goal.x = interest.x;
        goal.y = clamp(interest.y + .025, .17, .77);
        goal.z = 94;
        goal.turn = orient(fish, interest) * .83;
      }
      if (bump < .29 && !motion.matches) goal.y -= .025 * Math.sin(bump / .29 * Math.PI);
      goal.x = clamp(goal.x, margin, 1 - margin);
      swim(fish, goal, dt, i === 2 ? 2.65 : 2);
    }
  }

  function updatePieces(dt) {
    for (const p of pellets) {
      p.age += dt;
      p.x = clamp(p.x + p.drift * dt, .013, .987);
      p.y = Math.min(.872, p.y + .080 * dt);
    }
    pellets = pellets.filter(p => !p.eaten && p.age < 10);
    for (const p of particles) {
      p.age += dt;
      p.x += p.dx * dt;
      p.y += p.dy * dt;
    }
    particles = particles.filter(p => p.age < p.life);
    for (const p of [...ripples, ...trail]) p.age += dt;
    ripples = ripples.filter(p => p.age < .62);
    trail = trail.filter(p => p.age < .34);
  }

  function showGrowth() {
    stopGesture(null, true);
    finishDrop();
    growthAt = undefined;
    let before, after;
    record = store.update(current => {
      before = sizeStage(current, day);
      const next = finishCare(current, visit, day);
      after = sizeStage(next, day);
      return next;
    });
    const grew = after > before;
    result = { before, age: 0, grew };
    pellets = [];
    $("cues").replaceChildren();
    $("line").hidden = true;
    $("pause").hidden = true;
    $("legend").hidden = !grew;
    $("result").hidden = false;
    $("title").textContent = !grew ? "오늘도 잘 돌봤어요." :
      day === totalDays ? "바다로 갈 준비가 됐어요!" : "세 마리가 함께 자랐어요!";
    $("dive").hidden = trial && (!grew || day === totalDays);
    $("return").hidden = false;
    $("again").hidden = !trial || day >= totalDays;
    audio.cue("recovered");
    renderGlass();
    ($("dive").hidden ? $("return") : $("dive")).focus({ preventScroll: true, focusVisible: false });
  }

  function resetScene() {
    result = shelter = interest = growthAt = undefined;
    hideAfter = Infinity;
    shyStarted = shyOffered = -Infinity;
    residents = startingFish();
    layout = record.rocks.map(p => ({ ...p }));
    visit = freshJobs();
    $("legend").hidden = true;
    $("pause").hidden = false;
    $("result").hidden = true;
    jobsUI();
    renderGlass();
  }

  function resize() {
    if (readied) {
      stopGesture(null, true);
      finishDrop();
    }
    view.resize();
    renderGlass();
    draw();
  }

  function draw() {
    view.draw({ residents, layout, grown: grown(), result, clock: motion.matches ? 0 : clock,
      pellets, particles, ripples, trail });
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - (previous ?? now)) / 1000));
    previous = now;
    if (canWalk()) {
      clock += dt;
      if (result) result.age += dt;
      if (gesture?.mode === "feed" && gesture.moved && gesture.at.y <= topWater && clock - gesture.lastMove < .30) feed(gesture.at);
      settle(dt);
      updatePieces(dt);
      updateFish(dt);
      if (growthAt !== undefined && clock >= growthAt && !pending) showGrowth();
      draw();
    }
    requestAnimationFrame(frame);
  }

  function pause() {
    stopGesture(null, true);
    finishDrop();
    paused = true;
    rest.showModal();
  }

  function interrupt() {
    stopGesture(null, true);
    finishDrop();
    previous = undefined;
  }

  canvas.addEventListener("pointerdown", pointDown);
  canvas.addEventListener("pointermove", pointMove);
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, stopGesture);
  $("pause").onclick = () => afterKeyPress($("pause"), pause);
  $("resume").onclick = () => afterKeyPress($("resume"), () => rest.close());
  rest.addEventListener("close", () => { paused = false; previous = undefined; $("pause").focus({ preventScroll: true }); });
  window.addEventListener("blur", interrupt);
  window.addEventListener("pagehide", interrupt);
  document.addEventListener("visibilitychange", interrupt);
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  $("return").onclick = () => afterKeyPress($("return"), () => { resetScene(); showLine("다시 만나서 반가워요."); });
  $("again").onclick = () => afterKeyPress($("again"), () => {
    if (!trial || !result || day >= totalDays) return;
    day += 1;
    const url = new URL(location.href);
    url.searchParams.set("day", day);
    history.replaceState(null, "", url);
    record = store.read();
    resetScene();
    showLine("오늘도 함께 돌봐요.");
  });
  if (trial) $("dive").href = "reef.html?habitsTrial=1";
  else {
    $("dive").href = "reef.html?deck=1";
    $("dive").textContent = "배로 돌아가기";
    }
  if (record.released) {
    view.resize();
    const still = stage => {
      const portrait = startingFish();
      const center = .48;
      const length = fishWidth(stage, view.width, view.height);
      const spacing = Math.min(.145, (length * .43 + 10) / view.height);
      for (const [i, f] of portrait.entries()) {
        f.x = .245 + i * .255;
        f.y = center + (i - 1) * spacing;
        f.turn = 1.48;
      }
      view.draw({ residents: portrait, layout, grown: stage, clock: 0,
        pellets: [], particles: [], ripples: [], trail: [] });
      const half = spacing + (length * .29 + 12) / view.height;
      const top = Math.max(0, center - half) * canvas.height;
      const height = Math.min(1, center + half) * canvas.height - top;
      const crop = document.createElement("canvas");
      crop.width = 384;
      crop.height = Math.round(height * crop.width / canvas.width);
      crop.getContext("2d").drawImage(canvas, 0, top, canvas.width, height, 0, 0, crop.width, crop.height);
      return crop.toDataURL("image/png");
    };
    const photos = [still(0), still(sizeStage(record, totalDays)),
      record.homecoming?.photo ?? "compare-grouper-past.png?v=kid52"];
    const gallery = $("archive");
    for (const [i, title] of ["처음 온 날", "자란 모습", "바다로 간 날"].entries()) {
      const card = document.createElement("button"), image = document.createElement("img");
      const caption = document.createElement("span");
      card.type = "button";
      card.className = "key card";
      card.setAttribute("aria-haspopup", "dialog");
      if (i === 2) {
        image.addEventListener("load", () => {
          const { naturalWidth: width, naturalHeight: height } = image;
          if (height <= width * 1.2) return;
          // The fixed front view leaves sky and sand around the farewell. Keep its full width.
          const thumbnail = document.createElement("canvas");
          thumbnail.width = width;
          thumbnail.height = Math.round(height * .74);
          thumbnail.getContext("2d").drawImage(image, 0, height * .13, width, thumbnail.height,
            0, 0, width, thumbnail.height);
          image.src = thumbnail.toDataURL("image/jpeg", .9);
        }, { once: true });
      }
      image.src = photos[i];
      image.alt = "";
      caption.textContent = title;
      card.append(image, caption);
      card.onclick = () => {
        $("photo-title").textContent = title;
        $("photo-image").src = photos[i];
        $("photo").showModal();
      };
      gallery.append(card);
    }
    $("loading").hidden = true;
    $("day").textContent = "다시 여름";
    $("archive").hidden = false;
    $("photo-close").onclick = () => $("photo").close();
    document.querySelector("h1").textContent = "바다로 간 자바리";
    $("title").textContent = "자바리들이 바다로 갔어요.";
    $("result").hidden = false;
    const empty = () => {
      view.resize();
      view.draw({ residents: [], layout, grown: sizeStage(record, totalDays), clock: 0,
        pellets: [], particles: [], ripples: [], trail: [] });
    };
    new ResizeObserver(empty).observe(canvas);
    empty();
    return;
  }
  $("loading").hidden = true;
  $("jobs").hidden = $("pause").hidden = false;
  jobsUI();
  if (day === 1 && firstCare(record, day) && (trial || !yearRecords.year.heard.summer)) showLine("어린 자바리 세 마리를 부탁해요. 튼튼해지면 바다로 보내 줘요.", true);
  else showLine(day === 1 && firstCare(record, day) ? "어린 자바리 세 마리를 함께 돌봐요." : "오늘도 함께 돌봐요.");
  resize();
  cues();
  readied = true;
  waitingTimer();
  requestAnimationFrame(frame);
}
