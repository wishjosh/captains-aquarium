import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid75";
import { afterKeyPress } from "./button.mjs?v=kid75";
import { makeCareView, fishWidth, rockBox } from "./care-view.mjs?v=kid75";
import {
  algae, algaePatches, arrangeRocks, careStore, clamp, clearGlass, finishCare, firstCare, floorLine, freshJobs, jobsDone, meal,
  careStep, denPlan, denTaken, jobParts, praise, shyComesOut, rockX, rocks, rockScale, seasonDay, sizeStage, totalDays, trialDay, wipeMarks,
} from "./care-rules.mjs?v=kid75";

const $ = id => document.getElementById("care-" + id);
const params = new URLSearchParams(location.search);
const trial = params.get("try") === "1";
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const days = ["여름 끝 · 첫 번째 돌보기", "가을 · 두 번째 돌보기", "겨울 · 세 번째 돌보기", "봄 · 마지막 돌보기"];
const nextWords = ["네 번 가운데 한 번 돌봤어요. 다음은 가을이에요.", "이제 두 번 남았어요. 다음은 겨울이에요.",
  "이제 한 번 남았어요. 다음은 봄이에요.", "네 번 모두 돌봤어요. 이제 바다로 보내 줄 수 있어요."];
const welcome = heardSummer => ({
  left: portraits.kid, right: { name: "감태 박사님", radio: "talk-morgan.webp" },
  lines: [
    ...(heardSummer ? [] : [["right", "smile", "어린 자바리 세 마리를 부탁해요. 튼튼해지면 바다로 보내 줄 거예요."]]),
    ["left", "curious", "저 한 마리는 왜 다른 애들이랑 떨어져 있어요?"],
    ["right", "smile", "겁이 좀 많은가 봐요. 먹이를 주고 유리를 닦은 다음에 숨을 곳도 만들어 줄래요?"],
    ["right", "smile", "계절마다 한 번씩, 네 번 돌보면 돼요."],
  ],
});
const startHomes = [[.41, .30, 1], [.76, .62, -1], [.36, .50, 1]];
const jobNames = ["먹이 주기", "유리 닦기", "숨을 곳 만들기"];

import { SWIM, stroll, strolled, swimTo } from "./care-fish.mjs?v=kid75";
import { portraits } from "./reef-lines.mjs?v=kid75";
import { talkBox } from "./reef-talk.mjs?v=kid75";
import { openedCareDay, readYearRecords } from "./reef-year.mjs?v=kid75";

const yearRecords = readYearRecords({ getItem: key => localStorage.getItem(key) });
const allowedDay = openedCareDay(yearRecords, params.get("day"));
if (!trial && allowedDay === null) location.replace("reef.html");
else open(allowedDay).catch(error => {
  console.error(error);
  $("loading").textContent = "수조를 불러오지 못했어요. 새로고침해 주세요.";
});

async function open(opened = 1) {
  const canvas = $("water"), rest = $("rest"), talk = document.getElementById("talk"), speak = talkBox(talk);
  const view = await makeCareView(canvas, $("glass"), $("effects"));
  const store = careStore(() => trial ? sessionStorage : localStorage);
  const audio = new CaptureAudio();
  const jobs = [...$("jobs").children];
  const fixture = params.get("day");
  let day = seasonDay(trial && /^[1-4]$/u.test(fixture ?? "") ? Number(fixture) : opened);
  let record = trial ? store.update(current => trialDay(current, day)) : store.read();
  let layout = record.rocks.map(p => ({ ...p })), visit = freshJobs(), plan, tries = 0;
  // Jobs within one visit normally live only in memory. Share their count only with a practice frame.
  const practice = window.captainPractice?.records?.localStorage;
  const startJob = Number(practice?.get("check-care-step")) || 0;
  if (startJob >= 1) visit.bites.fill(meal);
  if (startJob >= 2) visit.wiped = algae.map((_, i) => i);
  let residents = startingFish(), pellets = [], particles = [], ripples = [], trail = [];
  let clock = 0, previous, gesture, den, pending, result, growthAt, paused = false;
  let nextPellet = 0, cheer = null, cheerUntil = 0;
  let readied = false;
  let lastTry = 0;
  const fullAt = [0, 0, 0];

  function startingFish() {
    return startHomes.map(([x, y, side], i) => ({
      x, y, z: 25, turn: side * 1.47, face: side, vx: 0, vy: 0, pitch: 0,
      swim: i * .53, mouth: 0, size: 1, ate: -Infinity, cooldown: 0,
    }));
  }

  const active = () => !record.released && !result && growthAt === undefined;
  const canWalk = () => !paused && !rest.open && !talk.open && !document.hidden;
  const hungry = () => active() && !visit.bites.every(n => n === meal);
  const aspect = () => view.unit / view.width * rockScale(grown());
  const cssPoint = p => ({ x: p.x * view.width, y: p.y * view.height });
  const gap = (a, b) => Math.hypot((a.x - b.x) * view.width, (a.y - b.y) * view.height) / view.unit;
  const box = () => ({ w: view.width, h: view.height });
  const stepNow = () => active() && !den ? careStep(visit, day)?.id : null;
  const mix = (a, b, t) => a + (b - a) * t;
  const exp = (n, dt) => 1 - Math.exp(-n * dt);
  const grown = () => sizeStage(record, day);
  const sizeOf = () => fishWidth(grown(), view.width, view.height);

  let shownStep;
  function applaud(job) {
    cheer = praise[job];
    cheerUntil = clock + 1.3;
    audio.cue("recovered");
    // The words of this moment stand until the next job is named.
    queueMicrotask(jobsUI);
  }
  function jobsUI() {
    const done = jobsDone(visit), parts = jobParts(visit), step = active() ? careStep(visit, day) : null;
    if (practice?.has("check-care-step")) practice.set("check-care-step", String(done.filter(Boolean).length));
    const said = cheer ? [cheer] : step ? [step.why, step.words] : [];
    $("step").hidden = !said.length;
    if ($("step").dataset.said !== said.join()) {
      $("step").dataset.said = said.join();
      $("step").replaceChildren(...said.map((text, i) => {
        const line = document.createElement(i === said.length - 1 ? "b" : "span");
        line.textContent = text;
        return line;
      }));
    }
    if (step?.id !== shownStep) {
      if (shownStep && step) applaud(shownStep);
      shownStep = step?.id;
      $("cues").replaceChildren();
      lastTry = clock - 4;
    }
    for (const [i, job] of jobs.entries()) {
      job.style.setProperty("--part", parts[i]);
      job.classList.toggle("now", job.dataset.job === step?.id);
      job.classList.toggle("done", done[i]);
      job.setAttribute("aria-label", jobNames[i] + (done[i] ? " 완료" : ""));
    }
    $("day").textContent = days[day - 1];
    return done;
  }

  function renderGlass() {
    view.algaeAt(visit.wiped, !record.released && !clearGlass(visit.wiped) && !result);
  }

  // A finger shows the job to do now, and again whenever nothing has been tried for a while.
  function cue() {
    const step = !gesture && !pending && !cheer ? stepNow() : null;
    if (!step || $("cues").childElementCount || clock - lastTry < 5) return;
    lastTry = clock;
    const at = plan && rockBox(plan.mover, layout[plan.mover], view.width, view.height, grown());
    const left = new Set(visit.wiped), patches = algaePatches.map(() => 0);
    algae.forEach((mark, i) => { if (!left.has(i)) patches[mark.patch]++; });
    const [px, py] = algaePatches[patches.indexOf(Math.max(...patches))];
    const [x, y, dx, dy] = { feed: [.5, .15, 0, 13], wipe: [px - .08, py - .03, 62, 26],
      rock: at ? [at.x / view.width, at.y / view.height, plan.target * view.width - at.x, 0] : [] }[step];
    const hand = $("hand").content.firstElementChild.cloneNode(true);
    hand.dataset.cue = step;
    hand.style.left = x * 100 + "%";
    hand.style.top = y * 100 + "%";
    hand.style.setProperty("--swipe-x", dx + "px");
    hand.style.setProperty("--swipe-y", dy + "px");
    hand.addEventListener("animationend", () => hand.remove(), { once: true });
    $("cues").append(hand);
  }

  function burst(kind, x, y, count, life = .8) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      particles.push({ kind, x, y, r: 1.5 + i % 4, age: 0, life,
        dx: motion.matches ? 0 : Math.cos(a) * (.019 + i % 3 * .015),
        dy: motion.matches ? 0 : (kind === "sand" ? -.01 : -.047) + Math.sin(a) * .024 });
    }
  }

  // Food falls from the water above the finger, wherever in the tank that is.
  function feed(x, count = 1) {
    if (!hungry() || (count === 1 && clock < nextPellet)) return;
    nextPellet = clock + .21;
    for (let i = 0; i < count && pellets.length < 22; i++) {
      const at = clamp(x + (i - (count - 1) / 2) * .035, .03, .97), n = pellets.length;
      pellets.push({ x: at, y: .125 + .02 * (i % 2), age: 0, r: 2.9 + n % 3 * .55, drift: (n % 5 - 2) * .0068 });
    }
    ripples.push({ x: clamp(x, .03, .97), y: .11, age: 0 });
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
      growthAt = clock + 1.1;
  }

  function rockHit(p) {
    const q = cssPoint(p);
    for (let i = rocks.length - 1; i >= 0; i--) {
      const b = rockBox(i, layout[i], view.width, view.height, grown());
      if (((q.x - b.x) / Math.max(22, b.w * .57)) ** 2 + ((q.y - b.y) / Math.max(22, b.h * .58)) ** 2 <= 1) return i;
    }
    return -1;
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
    if (gesture || !e.isPrimary || e.button !== 0 || !canWalk()) return;
    if (view.width !== canvas.clientWidth || view.height !== canvas.clientHeight) resize();
    const mode = stepNow(), p = cursor(e);
    if (!mode) return;
    if (pending) finishDrop();
    if (den) return;
    const id = mode === "rock" ? rockHit(p) : -1;
    $("cues").replaceChildren();
    // A finger that found nothing to take hold of is shown the way soon.
    lastTry = mode === "rock" && id < 0 ? clock - 4.2 : clock;
    if (mode === "rock" && id < 0) return;
    canvas.setPointerCapture(e.pointerId);
    audio.unlock();
    gesture = { pointer: e.pointerId, mode, id, at: p, from: p, moved: false, lastMove: clock };
    if (mode === "feed") feed(p.x, 3);
    if (mode === "wipe") wipe(p, p);
    if (mode === "rock") {
      const b = rockBox(id, layout[id], view.width, view.height, grown());
      gesture.offsetX = layout[id].x - p.x;
      gesture.offsetY = b.y - p.y * view.height;
    }
  }

  function pointMove(e) {
    if (e.pointerId !== gesture?.pointer) return;
    const p = cursor(e), g = gesture;
    if (!g.moved && gap(g.from, p) * view.unit < 6) return;
    g.moved = true;
    g.lastMove = clock;
    if (g.mode === "rock") moveRock(p);
    if (g.mode === "wipe") wipe(g.at, p);
    if (g.mode === "feed") feed(p.x);
    g.at = p;
  }

  function stopGesture(e, immediately = false) {
    const g = gesture;
    if (!g || (e && e.pointerId !== g.pointer)) return;
    gesture = undefined;
    if (canvas.hasPointerCapture(g.pointer)) canvas.releasePointerCapture(g.pointer);
    lastTry = clock;
    if (g.mode === "rock" && g.moved) {
      const x = layout[g.id].x, taken = denTaken(x, plan.target, tries);
      if (!taken) tries++;
      // Near enough: it goes the last bit by itself.
      const target = taken ? layout.map((p, i) => i === g.id ? { x: plan.target, bottom: 0 } : { x: p.x, bottom: p.bottom }) :
        arrangeRocks(layout, g.id, x, aspect());
      pending = { id: g.id, target, taken };
      if (immediately || motion.matches) finishDrop();
    }
    waitingTimer();
  }

  function finishDrop() {
    if (!pending) return;
    const { id, target, taken } = pending;
    pending = undefined;
    layout = target;
    const at = rockBox(id, layout[id], view.width, view.height, grown());
    burst("sand", at.x / view.width, (at.y + at.h * .35) / view.height, 16, .8);
    audio.cue("rock");
    lastTry = clock - 3.5;
    if (!taken || visit.sheltered) return;
    record = store.update(current => ({ ...current, rocks: layout.map(({ x, bottom }) => ({ x, bottom })) }));
    den = { rock: id, side: plan.side, start: clock, stage: 0, since: clock };
    cheer = praise.rock;
    cheerUntil = Infinity;
    jobsUI();
  }

  function settle(dt) {
    if (!pending) return;
    const { id, target } = pending;
    let ready = true;
    for (const [i, p] of layout.entries()) {
      const box = rockBox(i, target[i], view.width, view.height, grown());
      const y = rockBox(i, p, view.width, view.height, grown()).y;
      const close = Math.abs(box.y - y) < 1 && Math.abs(p.x - target[i].x) * view.width < 1;
      p.x = mix(p.x, target[i].x, exp(9, dt));
      p.dragY = close ? box.y : mix(y, box.y, exp(5, dt));
      ready &&= close;
    }
    if (ready) finishDrop();
  }

  // The nearest food not yet picked by another fish.
  function availablePellet(i, fish, picked) {
    if (!hungry() || visit.bites[i] >= meal || clock < fish.cooldown) return null;
    if (i === 1 && !shyComesOut(visit.bites)) return null;
    if (fish.target && !fish.target.eaten && pellets.includes(fish.target) && !picked.has(fish.target)) {
      picked.add(fish.target);
      return fish.target;
    }
    let dist = Infinity, nearest;
    for (const p of pellets) {
      if (p.eaten || picked.has(p) || p.y > .80) continue;
      const d = gap(fish, p);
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
    if (visit.bites[i] === meal) fullAt[i] = clock;
    lastTry = clock;
    jobsUI();
    waitingTimer();
  }

  function seekPellet(i, fish, p, dt) {
    const reach = sizeOf() * .36 / view.width, side = reach * 1.35;
    if (fish.target !== p) {
      fish.target = p;
      fish.bite = p.x < side ? -1 : p.x > 1 - side ? 1 : Math.abs(p.x - fish.x) > .03 ? Math.sign(p.x - fish.x) : fish.face;
    }
    const goal = { x: p.x - fish.bite * reach, y: clamp(p.y + .02, .12, .82), z: 40, face: fish.bite };
    swimTo(fish, goal, dt, box(), SWIM.food * [1, .8, .92][i]);
    const near = gap(fish, goal);
    fish.mouth = near < .11 ? Math.max(.19, 1 - near * 8) : 0;
    if (near < .05 && fish.turn * fish.bite > .9 && p.age > .2) takeBite(i, fish, p);
  }

  // The shy fish and its new den: over to it, in behind the rock, and a face looking out.
  function hideAway(fish, dt) {
    const rock = rockBox(den.rock, layout[den.rock], view.width, view.height, grown()), span = sizeOf(), side = den.side;
    const y = (rock.y + rock.h * .06) / view.height, edge = rock.x + side * rock.w * .46, age = clock - den.since;
    const goals = [
      { x: (edge + side * span * .62) / view.width, y: y - .03, z: 5, face: -side },
      { x: (rock.x - side * rock.w * .16) / view.width, y, z: -25, face: -side },
      { x: (edge - side * span * .06) / view.width, y, z: -18, face: side },
    ];
    const goal = goals[Math.min(den.stage, 2)];
    goal.x = clamp(goal.x, span * .5 / view.width, 1 - span * .5 / view.width);
    const far = swimTo(fish, goal, dt, box(), den.stage === 2 ? .3 : SWIM.den);
    if (den.stage < 2 && (far < .06 && age > (den.stage ? .75 : .1) || age > 2.4)) {
      den.stage++;
      den.since = clock;
    } else if (den.stage === 2 && (far < .04 && fish.turn * side > 1.2 || age > 2.6)) {
      den.stage = 3;
      den.since = clock;
      burst("air", (edge + side * span * .3) / view.width, y - .03, 7, 1.1);
      audio.cue("recovered");
    } else if (den.stage === 3 && age > .9 && !visit.sheltered) {
      visit.sheltered = true;
      waitingTimer();
      jobsUI();
    }
  }

  function updateFish(dt) {
    const picked = new Set(), step = stepNow(), margin = sizeOf() * .5 / view.width + .014;
    for (const i of [0, 2, 1]) {
      const fish = residents[i];
      const p = availablePellet(i, fish, picked);
      const bump = clock - fish.ate;
      fish.mouth = bump < .26 ? Math.max(0, 1 - bump / .26) : 0;
      fish.size = bump < .37 && !motion.matches ? 1 + .08 * Math.sin(bump / .37 * Math.PI) : 1;
      if (result) {
        const x = [.218, .5, .782][i];
        const stagger = Math.max(0, sizeOf() / (.282 * view.width) - .96) * .205;
        const y = .42 + (i - 1) * stagger;
        const grow = motion.matches ? 1 : clamp(result.age / 1.3, 0, 1);
        swimTo(fish, { x, y, z: 97, face: 1 }, dt, box(), SWIM.line);
        fish.size = mix(fishWidth(result.before, view.width, view.height) / sizeOf(), 1, grow);
      } else if (p) seekPellet(i, fish, p, dt);
      else if (i === 1 && den) hideAway(fish, dt);
      else if (i === 1 && step === "rock" && plan) {
        // It waits over the marked place, a little uneasy, and looks toward the rock.
        const top = rockBox(plan.mover, { x: plan.target, bottom: 0 }, view.width, view.height, grown());
        const uneasy = motion.matches ? 0 : .012 * Math.sin(clock * 7);
        swimTo(fish, { x: clamp(plan.target - plan.side * .02 + uneasy, margin, 1 - margin),
          y: (top.y - top.h * .5 - sizeOf() * .30) / view.height, z: 90, face: plan.side }, dt, box(), .4);
      } else if (motion.matches) swimTo(fish, { x: startHomes[i][0], y: startHomes[i][1], face: startHomes[i][2] }, dt, box());
      else {
        const goal = stroll(fish, i, clock, margin);
        strolled(fish, swimTo(fish, goal, dt, box()), i, clock);
      }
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
    $("pause").hidden = true;
    $("legend").hidden = !grew;
    $("result").hidden = false;
    $("step").hidden = true;
    $("next").hidden = !grew;
    $("next").textContent = nextWords[day - 1];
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
    result = den = growthAt = undefined;
    cheer = null;
    residents = startingFish();
    setRocks();
    visit = freshJobs();
    fullAt.fill(0);
    $("legend").hidden = true;
    $("pause").hidden = false;
    $("result").hidden = true;
    jobsUI();
    renderGlass();
  }

  // Each visit begins with one rock lying alone, on a tank of any shape.
  function setRocks() {
    tries = 0;
    plan = denPlan(day, aspect());
    layout = plan.layout.map(p => ({ ...p }));
  }

  function resize() {
    if (readied) {
      stopGesture(null, true);
      finishDrop();
    }
    view.resize();
    if (!record.released && !den && !result && growthAt === undefined) setRocks();
    renderGlass();
    draw();
  }

  function draw() {
    view.draw({ residents, layout, grown: grown(), result, clock: motion.matches ? 0 : clock,
      pellets, particles, ripples, trail, plates: active() ? plates() : [],
      den: stepNow() === "rock" && !pending && !cheer ? { target: plan.target, mover: plan.mover, held: gesture?.mode === "rock", fish: residents[1] } : null });
  }

  function plates() {
    return residents.map((fish, i) => ({ x: fish.x, y: fish.y, eaten: visit.bites[i], of: meal,
      full: visit.bites[i] >= meal })).filter((plate, i) => !plate.full || clock - fullAt[i] < 1.8);
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - (previous ?? now)) / 1000));
    previous = now;
    if (canWalk()) {
      clock += dt;
      if (result) result.age += dt;
      if (gesture?.mode === "feed" && gesture.moved && clock - gesture.lastMove < .30) feed(gesture.at.x);
      settle(dt);
      updatePieces(dt);
      updateFish(dt);
      if (cheer && clock >= cheerUntil) { cheer = null; lastTry = clock - 4.4; jobsUI(); }
      cue();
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
  $("return").onclick = () => afterKeyPress($("return"), resetScene);
  $("again").onclick = () => afterKeyPress($("again"), () => {
    if (!trial || !result || day >= totalDays) return;
    day += 1;
    const url = new URL(location.href);
    url.searchParams.set("day", day);
    history.replaceState(null, "", url);
    record = store.read();
    resetScene();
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
      record.homecoming?.photo ?? "compare-grouper-past.png?v=kid75"];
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
  resize();
  if (!startJob && day === 1 && firstCare(record, day)) speak(welcome(!trial && yearRecords.year.heard.summer), () => { previous = undefined; lastTry = clock - 4; });
  readied = true;
  waitingTimer();
  requestAnimationFrame(frame);
}
