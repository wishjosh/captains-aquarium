// What the water under the boat puts on the page: the name, the one button and the arrow
// at the edge, with the same shapes and places as the camera of chapter three. The button takes
// the captain to the work; from then on the finger does it, anywhere on the screen, and the
// page shows a finger doing the movement until the child's own finger has done it.
import { NEAR, LEAVE, TAG, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid54";
import { newSwimmer } from "./reef-motion.mjs?v=kid54";
import { JOBS, LAST, REACH, captainStart, jobDone, openJobs, pushFor, reachStep, shipFill, swimStep,
  hullWords as words } from "./far-hull-swim.mjs?v=kid54";
import { HAUL, HINT, SCRUB, TUG, haulStep, hintAt, lifting, newHaul, newScrub, newTug, scrubReach, scrubStep, tugStep } from "./far-hull-work.mjs?v=kid54";

import { ENGINE, engineAt, helpPull, newPullHelp, pullBeatAt, pullVibration, releaseTime } from "./far-pull-rules.mjs?v=kid54";

export { NEAR, LEAVE };
const SAID = 1.7, HELLO = 5, BED = 2.3, ROOM = 2.3;
const round = `<circle r="46" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>`;
const icons = {
  net: `<g transform="rotate(45)" stroke="var(--text)" stroke-width="3.4" fill="none" stroke-linecap="round">
    <rect x="-22" y="-22" width="44" height="44" rx="7"/><path d="M-7.5 -22 V22 M7.5 -22 V22 M-22 -7.5 H22 M-22 7.5 H22"/></g>`,
  barnacles: `<g stroke="var(--text)" stroke-width="1.8" stroke-linejoin="round">
    <path d="M-32 20 L-23 -3 L-8 -3 L1 20 Z" fill="var(--paper)"/><path d="M-5 20 L4 -16 L21 -16 L30 20 Z" fill="var(--butter)"/>
    <ellipse cx="-15.5" cy="-3" rx="7.5" ry="2.8" fill="var(--text)"/><ellipse cx="12.5" cy="-16" rx="8.5" ry="3.2" fill="var(--text)"/></g>`,
  anchor: `<g stroke="var(--text)" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <circle cy="-22" r="6.5"/><path d="M0 -15 V25 M-13 -4 H13 M-25 5 C-23 20 -11 25 0 25 C11 25 23 20 25 5"/></g>`,

};
// A hand with one finger out; its tip is at the top left of the picture.
const hand = `<svg viewBox="0 0 44 48" aria-hidden="true"><circle cx="13" cy="9" r="11" fill="var(--butter)" opacity=".7"/>
  <path d="M8 9 a5 5 0 0 1 10 0 v13 l11 3 a6 6 0 0 1 4.5 7 l-2.2 12 h-17 l-9.5 -13 a4.2 4.2 0 0 1 6.3 -5.2 l-3.1 -3.3 z"
    fill="var(--paper)" stroke="var(--text)" stroke-width="2.6" stroke-linejoin="round"/></svg>`;

export function hullView({ sea, hud, canvas, state, player, fresh, axis, line, badges, point, stop, cue, hum = () => {}, soundOn = () => false, save, top, greet }) {
  const el = (tag, id, name) => {
    const node = document.createElement(tag);
    node.id = id;
    if (name) node.className = name;
    node.hidden = true;
    hud.append(node);
    return node;
  };
  const button = el("button", "photo-button", "key art-key hand"), tag = el("div", "photo-subject", "tag"), signal = el("div", "compare-signal");
  const leave = el("button", "hull-leave", "key quiet-key compact"), show = el("div", "hull-finger"), arrow = el("div", "hull-way");
  button.type = leave.type = "button";
  leave.textContent = words.leave;
  show.innerHTML = hand;
  arrow.innerHTML = "<i></i>";
  for (const node of [signal, show, arrow]) node.setAttribute("aria-hidden", "true");
  const work = state.ship, works = sea.works;
  // Each job as a place on the swimming level: where it shows for the swimmer. The propeller comes last.
  const places = JOBS.map(job => ({ job, ...sea.jobs[job.id], ...sea.jobs[job.id].place }));
  const since = Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job) ? Infinity : 0]));
  if (fresh) Object.assign(player, newSwimmer(), captainStart, { driveX: 0, driveZ: 0, aimBase: undefined });
  // Grandpa says where this is as the captain comes in, until the first work is taken up.
  let encounter = null, task = null, asked = false, said = 0, saying = "", shownJob = null, hello = fresh ? HELLO : 0;
  let engine = null;
  button.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    asked = true;
  });
  button.addEventListener("click", () => { asked = true; });
  button.addEventListener("contextmenu", event => event.preventDefault());
  // The finger at work: where it is on the page now and where it was a frame ago.
  const finger = { id: null, x: 0, y: 0, dx: 0, dy: 0, travel: 0, taps: 0, down: false };
  function letGo() {
    const id = finger.id;
    finger.id = null;
    finger.down = false;
    finger.dx = finger.dy = finger.taps = 0;
    if (id !== null && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function grasp(event) {
    if (engine) {
      if (event.isPrimary) engine.skip = true;
      return true;
    }
    if (!task) return false;
    if (finger.id !== null || !event.isPrimary) return true;
    Object.assign(finger, { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0, down: true });
    canvas.setPointerCapture?.(event.pointerId);
    return true;
  }
  const moved = event => {
    if (event.pointerId !== finger.id) return;
    const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.dx += dx;
    finger.dy += dy;
    finger.travel += Math.hypot(dx, dy);
    finger.x = event.clientX;
    finger.y = event.clientY;
  };
  const lifted = event => {
    if (event.pointerId !== finger.id) return;
    if (event.type !== "pointerup") { letGo(); return; }
    moved(event);
    if (finger.travel < 7) finger.taps++;
    const id = finger.id;
    finger.id = null;
    finger.down = false;
    if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  };
  canvas.addEventListener("pointermove", moved);
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, lifted);
  function drop() {
    task = null;
    encounter = null;
    letGo();
    hum(0);
  }
  leave.addEventListener("pointerdown", event => {
    if (event.button || task?.state?.done) return;
    event.preventDefault();
    drop();
  });
  leave.addEventListener("click", () => { if (!task?.state?.done) drop(); });

  function label(job) {
    if (shownJob === job) return;
    shownJob = job;
    tag.textContent = job.name;
    button.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true">${round}${icons[job.kind]}</svg><b>${job.press}</b>`;
  }
  function showEdge(at) {
    const width = hud.clientWidth, height = hud.clientHeight;
    const away = at.x < 0 || at.x > width || at.y < 0 || at.y > height;
    signal.hidden = !away;
    if (!away) return;
    const mark = edgeMark(at, width, height, top() + 22);
    signal.style.left = mark.x + "px";
    signal.style.top = mark.y + "px";
    signal.style.setProperty("--turn", (mark.turn ?? 0) + "rad");
    signal.classList.add("away");
  }

  // The captain has hold of the work: the rule for its kind begins from what the record says.
  function begin() {
    const job = task.place.job, at = works.grip(job.id), unit = works.unit();
    task.state = job.work === "tug" ? newTug(work.knots) : job.work === "scrub" ? newScrub(job.rows.map(row => work.barnacles[row]))
      : newHaul(work, [works.lineWay().x, works.lineWay().y]);
    task.help = newPullHelp();
    // The scraping hand starts beside the bed, on the captain's side of it. It is kept as its
    // place from the middle of the bed, so that it stays on the bed while the view still settles.
    task.off = { x: Math.sign(task.place.stand.x - task.place.x) * .8 * unit, y: .5 * unit };
    task.hand = { x: at.x + task.off.x, y: at.y + task.off.y };
    task.shown = 0;
    task.idle = 0;
    task.made = false;
    finger.dx = finger.dy = finger.taps = 0;
    cue("grab");
  }
  // Something gave: the showing finger goes away until the hand has been idle for a while.
  function progress() {
    task.made = true;
    task.idle = 0;
  }
  function finish() {
    const job = task.place.job;
    saying = job.said;
    said = SAID;
    save();
    drop();
  }
  function workStep(dt) {
    const job = task.place.job, unit = works.unit(), rule = task.state;
    const motion = Math.hypot(finger.dx, finger.dy) / unit, taps = finger.taps;
    const touch = { down: finger.down || motion > 0, dx: finger.dx / unit, dy: finger.dy / unit };
    finger.dx = finger.dy = finger.taps = 0;
    task.idle += dt;
    task.shown += dt;
    const release = task.release;
    if (release) {
      release.age += dt;
      if (!release.played && release.age >= releaseTime) {
        release.played = true;
        cue(release.sound, release.power);
        pullVibration(soundOn(), release.power);
      }
      if (rule.done) {
        if (release.age >= (release.finalAnchor ? .64 : .49)) finish();
        return;
      }
      if (release.age >= .58) task.release = null;
    }

    let events;
    if (job.work === "scrub") {
      const at = works.grip(job.id), off = task.off;
      if (touch.down && Math.hypot(finger.x - at.x, finger.y - at.y) <= BED * unit) Object.assign(off, { x: finger.x - at.x, y: finger.y - at.y });
      else if (touch.down) {
        off.x += touch.dx * unit;
        off.y += touch.dy * unit;
        const far = Math.hypot(off.x, off.y), most = ROOM * unit;
        if (far > most) { off.x *= most / far; off.y *= most / far; }
      }
      Object.assign(task.hand, { x: at.x + off.x, y: at.y + off.y });
      const shells = works.shells(job.id).map(shell => ({ x: shell.x / unit, y: shell.y / unit }));
      const assisted = helpPull(task.help, dt, motion, taps, true);
      // After real attempts, Buoy shows the next shell and brings the scrubbing hand to it.
      const next = assisted ? shells[rule.grip.findIndex(grip => grip > 0)] : null;
      const point = next ?? { x: task.hand.x / unit, y: task.hand.y / unit };
      if (next) {
        Object.assign(task.hand, { x: next.x * unit, y: next.y * unit });
        Object.assign(off, { x: task.hand.x - at.x, y: task.hand.y - at.y });
      }
      events = scrubStep(rule, { ...point, down: touch.down || assisted, moved: assisted ? SCRUB.most : motion }, shells, dt);
    } else {
      const tug = job.work === "tug", taut = rule.taut, open = tug || lifting(rule);
      const way = tug ? TUG.ways[rule.knot] : rule.way;
      const knot = tug ? rule.knot : null;
      if (helpPull(task.help, dt, motion, taps, rule.armed)) {
        const reach = tug ? TUG.reach : HAUL.reach;
        Object.assign(touch, { down: true, dx: way[0] * reach - rule.o.x, dy: way[1] * reach - rule.o.y, assisted: true });
      }
      events = (tug ? tugStep : haulStep)(rule, touch, dt);
      if (rule.taut && !taut && !events.length) cue("taut");
      if (!open && lifting(rule) && !rule.done) cue("rise");
      hum(rule.done ? 0 : .66 * rule.pull);
      for (const event of events) {
        if (event.type === "miss") {
          cue("wrong");
          task.made = false;
          continue;
        }
        progress();
        const power = tug ? .36 + .18 * (2 - event.knot) + (event.type === "notch" ? 0 : .19) : [.42, .65, 1.16][event.hits - 1];
        task.release = { age: 0, power, kind: job.work, knot, way,
          finalAnchor: event.type === "out", x: way[0] * (tug ? TUG.reach : HAUL.reach), y: way[1] * (tug ? TUG.reach : HAUL.reach),
          sound: { notch: "notch", pop: "pop", free: "free", hit: "clunk", out: "out" }[event.type] };
        save();
      }
      return;
    }
    for (const event of events) {
      progress();
      if (event.type === "off") cue("off");
      if (event.type === "clean") { cue("secured"); finish(); }
    }
  }
  // The finger that shows how, and the way to pull, drawn over the work.
  function showHow() {
    const job = task?.there ? task.place.job : null, rule = task?.state;
    if (!job || !rule || rule.done) {
      show.hidden = arrow.hidden = true;
      return;
    }
    const unit = works.unit(), at = works.grip(job.id), pulls = job.work === "tug" || job.work === "haul";
    const way = job.work === "tug" ? TUG.ways[Math.max(0, rule.knot)] : job.work === "haul" ? rule.way : [0, 1];
    const from = pulls ? works.guide(job.id) : at;
    // Once any way will do, the drawn way still works, so it stays up.
    arrow.hidden = !pulls || task.shown > 4 && task.idle < 3;
    if (!arrow.hidden) {
      const reach = (job.work === "tug" ? TUG.reach : HAUL.reach) * unit;
      arrow.style.width = reach + 14 + "px";
      arrow.style.transform = `translate(${from.x}px, ${from.y}px) rotate(${Math.atan2(way[1], way[0])}rad)`;
      arrow.classList.toggle("wait", job.work === "haul" && !lifting(rule));
    }
    // It shows twice and rests, until the child's own hand has made something give.
    const cycle = job.work === "haul" ? HAUL.period : HINT[job.work], burst = HINT.times * cycle + 2.4;
    const due = job.work === "haul" ? !task.made : (!task.made || task.idle > HINT.again) && (task.made ? task.idle - HINT.again : task.shown) % burst < HINT.times * cycle;
    const spot = hintAt(job.work, job.work === "haul" ? 0 : task.made ? task.idle - HINT.again : task.shown, { way, clock: rule.clock, misses: rule.misses });
    show.hidden = !due || spot.press < .02;
    if (!show.hidden) {
      const centre = job.work === "scrub" ? at : { x: from.x + .25 * unit, y: from.y + .45 * unit };
      show.style.transform = `translate(${centre.x + spot.x * unit}px, ${centre.y + spot.y * unit}px)`;
      show.style.opacity = (finger.down ? .5 : 1) * spot.press;
    }
  }

  function frame(dt, playable, time) {
    const cleared = openJobs(work).length === 0;
    if (cleared && !task && !engine) {
      engine = { age: playable ? 0 : ENGINE.end, from: { x: player.x, z: player.z }, skip: false };
      stop();
    }
    if (dt > 0) {
      for (const job of JOBS) {
        if (jobDone(work, job) && !(task?.place.job === job && task.release && !task.release.played)) since[job.id] += dt;
      }
      if (engine && playable) {
        const before = engine.age;
        engine.age += dt;
        if (before < ENGINE.arrive && engine.age >= ENGINE.arrive) cue("signal");
        if (before < ENGINE.signal && engine.age >= ENGINE.signal) cue("run");
        if (before < ENGINE.running && engine.age >= ENGINE.running) cue("wake");
        const stand = sea.jobs[LAST.id].stand, travel = engineAt(engine.age).travel;
        player.x = engine.from.x + (stand.x - engine.from.x) * travel;
        player.z = engine.from.z + (stand.z - engine.from.z) * travel;
        player.heading = faceSubject(player.heading, player, sea.jobs[LAST.id].place, 1 - Math.exp(-dt * 6));
      } else if (task) {
        task.age += dt;
        player.heading = faceSubject(player.heading, player, task.place, 1 - Math.exp(-dt * 11));
        if (!task.there) {
          task.there = reachStep(player, task.place.stand, dt) || task.age >= REACH.limit;
          if (task.there) begin();
        } else {
          reachStep(player, task.place.stand, dt);
          if (playable) workStep(dt);
        }
      } else if (!engine) swimStep(player, ...(playable ? axis() : [0, 0]), dt);
      if (said > 0) said -= dt;
      if (playable && hello > 0) hello -= dt;
      if (task || engine) hello = 0;
    }
    if (task && !playable) letGo();
    const open = places.filter(place => !jobDone(work, place.job));
    encounter = playable && !task && !engine && open.length ? nearStep(encounter, open, player) : null;
    const { near = false, away = Infinity, spot: place = null } = encounter ?? {};
    if (asked && near && !task) {
      task = { place, age: 0, there: false, state: null };
      stop();
    }
    asked = false;
    const subject = task?.place ?? place;
    const release = task?.release;
    const beat = release ? { ...release, event: release, ...pullBeatAt(release.age, release.power) } : null;
    const motor = engine ? engineAt(engine.age) : null;
    sea.helper(player, task?.place, time, dt, motor);
    sea.show(work, Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job)])),
      task?.state ? { id: task.place.job.id, kind: task.place.job.work, state: task.state, hand: task.hand } : null,
      since, time, dt, beat, motor);
    sea.follow(player, time, dt, !!task?.there, motor);
    showHow();

    const shown = !!subject && (!!task || away < TAG);
    tag.hidden = !shown;
    button.hidden = !near || !!task;
    leave.hidden = !task?.there || !!task.state?.done;
    if (shown) {
      label(subject.job);
      const at = sea.project(subject.spot);
      tag.classList.toggle("near", near || !!task);
      tag.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${Math.max(at.y - (task?.there ? 78 : 30), top() + 34)}px)`;
      sea.lightOn(subject.spot, 3.4, task ? task.there ? 0 : .3 : Math.min(1, (TAG - away) / 3) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * .3);
    } else sea.lightOn(null, 0, 0);
    if (playable && place && !task) showEdge(sea.project(place.spot));
    else signal.hidden = true;
    // The strip's arrow is the way to push the thumb, until the button is up.
    const guide = playable && place && !near && !task;
    const [across, down] = guide ? pushFor(place.x - player.x, place.z - player.z) : [0, 0];
    point(guide ? Math.atan2(across, -down) : null, guide ? away : null);
    badges(["net", "barnacles", "anchor"], shipFill(work));
    greet(playable && hello > 0 && !engine ? words.start : null, words.speaker);
    if (engine) {
      line(engine.age < ENGINE.arrive ? words.next : engine.age < ENGINE.signal ? words.signal
        : engine.age < ENGINE.running ? words.running : engine.age < ENGINE.end - .42 ? LAST.said : words.done, true);
      return playable && engine.age >= (engine.skip ? ENGINE.short : ENGINE.end);
    }
    if (task?.there) {
      const { job } = task.place, rule = task.state, beat = task.release;
      const prompt = beat && !beat.played ? "줄이 팽팽해요!" : rule.done ? job.said
        : rule.early != null ? "배가 들릴 때까지 버텨요."
        : rule.armed === false ? "줄을 느슨하게 놓아요."
        : task.help.age >= 5 && task.idle > 4 && !finger.down ? "톡톡 눌러도 돼요."
        : job.work === "haul" && !lifting(rule) ? "배가 들리면 당겨요."
        : job.work === "haul" ? "지금 당겨요!" : job.how;
      line(prompt, true);
    } else if (said > 0) line(saying);
    else line("", true);
    return false;
  }
  return {
    frame, grasp, letGo,
    get working() { return !!task; },
    // Read by the check tools only.
    get task() { return task; },
    get shutter() { return button.hidden ? null : button; },
    press() {
      if (engine) { engine.skip = true; return true; }
      if (!button.hidden) asked = true;
      return !button.hidden;
    },
    dispose() {
      canvas.removeEventListener("pointermove", moved);
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.removeEventListener(name, lifted);
      letGo();
      hum(0);
      for (const node of [button, tag, signal, leave, show, arrow]) node.remove();
      point(null);
      greet(null);
    },
  };
}
