// What the water under the boat puts on the page: the name, the one button and the arrow
// at the edge, with the same shapes and places as the camera of chapter three. The button takes
// the captain to the work; from then on the finger does it, anywhere on the screen, and the
// page shows a finger doing the movement until the child's own finger has done it.
import { NEAR, LEAVE, TAG, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid51";
import { newSwimmer } from "./reef-motion.mjs?v=kid51";
import { JOBS, LAST, REACH, captainStart, jobDone, openJobs, pushFor, reachStep, shipFill, swimStep,
  hullWords as words } from "./far-hull-swim.mjs?v=kid51";
import { HAUL, HINT, TUG, haulStep, hintAt, lifting, newHaul, newScrub, newSpin, newTug, scrubStep, spinShare, spinStep,
  tugStep } from "./far-hull-work.mjs?v=kid51";

export { NEAR, LEAVE };
const SAID = 1.7, FAREWELL = 3.4, HELLO = 5, BED = 2.3, ROOM = 2.3;
const round = `<circle r="46" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>`;
const icons = {
  net: `<g transform="rotate(45)" stroke="var(--text)" stroke-width="3.4" fill="none" stroke-linecap="round">
    <rect x="-22" y="-22" width="44" height="44" rx="7"/><path d="M-7.5 -22 V22 M7.5 -22 V22 M-22 -7.5 H22 M-22 7.5 H22"/></g>`,
  barnacles: `<g stroke="var(--text)" stroke-width="1.8" stroke-linejoin="round">
    <path d="M-32 20 L-23 -3 L-8 -3 L1 20 Z" fill="var(--paper)"/><path d="M-5 20 L4 -16 L21 -16 L30 20 Z" fill="var(--butter)"/>
    <ellipse cx="-15.5" cy="-3" rx="7.5" ry="2.8" fill="var(--text)"/><ellipse cx="12.5" cy="-16" rx="8.5" ry="3.2" fill="var(--text)"/></g>`,
  anchor: `<g stroke="var(--text)" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <circle cy="-22" r="6.5"/><path d="M0 -15 V25 M-13 -4 H13 M-25 5 C-23 20 -11 25 0 25 C11 25 23 20 25 5"/></g>`,
  propeller: `<g fill="var(--butter)" stroke="var(--text)" stroke-width="1.8" stroke-linejoin="round">
    <path id="hull-blade" d="M0 -5 C-15 -12 -15 -32 2 -36 C14 -30 12 -14 0 -5 Z"/><use href="#hull-blade" transform="rotate(120)"/>
    <use href="#hull-blade" transform="rotate(240)"/><circle r="7.5" fill="var(--paper)"/></g>`,
};
// A hand with one finger out; its tip is at the top left of the picture.
const hand = `<svg viewBox="0 0 44 48" aria-hidden="true"><circle cx="13" cy="9" r="11" fill="var(--butter)" opacity=".7"/>
  <path d="M8 9 a5 5 0 0 1 10 0 v13 l11 3 a6 6 0 0 1 4.5 7 l-2.2 12 h-17 l-9.5 -13 a4.2 4.2 0 0 1 6.3 -5.2 l-3.1 -3.3 z"
    fill="var(--paper)" stroke="var(--text)" stroke-width="2.6" stroke-linejoin="round"/></svg>`;

export function hullView({ sea, hud, canvas, state, player, fresh, axis, line, badges, point, stop, cue, hum = () => {}, save, top, greet }) {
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
  arrow.innerHTML = "<i></i><b></b>";
  for (const node of [signal, show, arrow]) node.setAttribute("aria-hidden", "true");
  const work = state.ship, works = sea.works;
  // Each job as a place on the swimming level: where it shows for the swimmer. The propeller comes last.
  const places = [...JOBS, LAST].map(job => ({ job, ...sea.jobs[job.id], ...sea.jobs[job.id].place }));
  const since = Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job) ? Infinity : 0]));
  since.spin = 0;
  if (fresh) Object.assign(player, newSwimmer(), captainStart, { driveX: 0, driveZ: 0, aimBase: undefined });
  // Grandpa says where this is as the captain comes in, until the first work is taken up.
  let encounter = null, task = null, asked = false, said = 0, saying = "", doneAge = 0, shownJob = null, hello = fresh ? HELLO : 0;
  let spun = false, why = 0;
  button.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    asked = true;
  });
  button.addEventListener("click", () => { asked = true; });
  button.addEventListener("contextmenu", event => event.preventDefault());
  // The finger at work: where it is on the page now and where it was a frame ago.
  const finger = { id: null, x: 0, y: 0, px: 0, py: 0, down: false };
  function letGo() {
    if (finger.id !== null && canvas.hasPointerCapture?.(finger.id)) canvas.releasePointerCapture(finger.id);
    finger.id = null;
    finger.down = false;
  }
  // The page hands every touch on the sea here first. With a job in hand the touch is the
  // hand's and the stick rests.
  function grasp(event) {
    if (!task) return false;
    if (finger.id !== null) return true;
    // A finger put down while he is still on his way is already the hand's when he arrives.
    Object.assign(finger, { id: event.pointerId, x: event.clientX, y: event.clientY, px: event.clientX, py: event.clientY, down: true });
    canvas.setPointerCapture?.(event.pointerId);
    return true;
  }
  const moved = event => {
    if (event.pointerId !== finger.id) return;
    finger.x = event.clientX;
    finger.y = event.clientY;
  };
  const lifted = event => { if (event.pointerId === finger.id) letGo(); };
  canvas.addEventListener("pointermove", moved);
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, lifted);
  function drop() {
    task = null;
    encounter = null;
    letGo();
    hum(0);
  }
  leave.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    drop();
  });
  leave.addEventListener("click", drop);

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
      : job.work === "haul" ? newHaul(work, [works.lineWay().x, works.lineWay().y]) : newSpin();
    // The scraping hand starts beside the bed, on the captain's side of it. It is kept as its
    // place from the middle of the bed, so that it stays on the bed while the view still settles.
    task.off = { x: Math.sign(task.place.stand.x - task.place.x) * .8 * unit, y: .5 * unit };
    task.hand = { x: at.x + task.off.x, y: at.y + task.off.y };
    task.shown = 0;
    task.idle = 0;
    task.made = false;
    task.share = 0;
    finger.px = finger.x;
    finger.py = finger.y;
    cue("grab");
  }
  // Something gave: the showing finger goes away until the hand has been idle for a while.
  function progress() {
    task.made = true;
    task.idle = 0;
  }
  function finish() {
    const job = task.place.job;
    if (job === LAST) spun = true;
    saying = job.said;
    said = SAID;
    save();
    drop();
  }
  function workStep(dt) {
    const job = task.place.job, unit = works.unit(), rule = task.state;
    const touch = { down: finger.down, dx: (finger.x - finger.px) / unit, dy: (finger.y - finger.py) / unit };
    finger.px = finger.x;
    finger.py = finger.y;
    task.idle += dt;
    task.shown += dt;
    let events;
    if (job.work === "tug") {
      const taut = rule.taut;
      events = tugStep(rule, touch, dt);
      if (rule.taut && !taut && !events.length) cue("taut");
    } else if (job.work === "scrub") {
      // A finger on the barnacles is the hand itself. A finger anywhere else moves the hand as
      // far as it moves, and the hand keeps to the bed.
      const at = works.grip(job.id), off = task.off;
      if (finger.down && Math.hypot(finger.x - at.x, finger.y - at.y) <= BED * unit) Object.assign(off, { x: finger.x - at.x, y: finger.y - at.y });
      else if (finger.down) {
        off.x += touch.dx * unit;
        off.y += touch.dy * unit;
        const far = Math.hypot(off.x, off.y), most = ROOM * unit;
        if (far > most) { off.x *= most / far; off.y *= most / far; }
      }
      Object.assign(task.hand, { x: at.x + off.x, y: at.y + off.y });
      events = scrubStep(rule, { down: finger.down, x: task.hand.x / unit, y: task.hand.y / unit, moved: Math.hypot(touch.dx, touch.dy) },
      works.shells(job.id).map(shell => ({ x: shell.x / unit, y: shell.y / unit })), dt);
    } else if (job.work === "haul") {
      const taut = rule.taut, open = lifting(rule);
      events = haulStep(rule, touch, dt);
      if (rule.taut && !taut && !events.length) cue("taut");
      if (!open && lifting(rule) && !rule.done) cue("rise");
    } else {
      events = spinStep(rule, touch, dt);
      hum(rule.done ? 0 : Math.min(1, rule.rate / 16) * (finger.down ? 1 : 0));
      if (spinShare(rule) > task.share + .04) { task.share = spinShare(rule); progress(); }
    }
    let over = false;
    for (const event of events) {
      if (event.type === "miss") {
        cue("wrong");
        why = 2.6;
        task.made = false;
        continue;
      }
      progress();
      cue({ notch: "notch", pop: "pop", free: "free", off: "off", clean: "secured", hit: "clunk", out: "out", run: "run" }[event.type]);
      if (event.type !== "off") save();
      over ||= ["free", "clean", "out", "run"].includes(event.type);
    }
    if (over) finish();
  }
  // The finger that shows how, and the way to pull, drawn over the work.
  function showHow() {
    const job = task?.there ? task.place.job : null, rule = task?.state;
    if (!job || !rule) {
      show.hidden = arrow.hidden = true;
      return;
    }
    const unit = works.unit(), at = works.grip(job.id), pulls = job.work === "tug" || job.work === "haul";
    const way = job.work === "tug" ? TUG.ways[Math.max(0, rule.knot)] : job.work === "haul" ? rule.way : [0, 1];
    // Where the pull began: the grip moves with the hand, the arrow stays.
    const from = pulls ? { x: at.x - rule.o.x * unit, y: at.y - rule.o.y * unit } : at;
    // Once any way will do, the drawn way still works, so it stays up.
    arrow.hidden = !pulls;
    if (!arrow.hidden) {
      const reach = (job.work === "tug" ? TUG.reach : HAUL.reach) * unit;
      arrow.style.width = reach + 14 + "px";
      arrow.style.transform = `translate(${from.x}px, ${from.y}px) rotate(${Math.atan2(way[1], way[0])}rad)`;
      arrow.style.setProperty("--pull", rule.pull);
      arrow.classList.toggle("taut", rule.taut);
      arrow.classList.toggle("wait", job.work === "haul" && !lifting(rule));
    }
    // It shows twice and rests, until the child's own hand has made something give.
    const cycle = job.work === "haul" ? HAUL.period : HINT[job.work], burst = HINT.times * cycle + 2.4;
    const due = job.work === "haul" ? !task.made : (!task.made || task.idle > HINT.again) && (task.made ? task.idle - HINT.again : task.shown) % burst < HINT.times * cycle;
    const spot = hintAt(job.work, job.work === "haul" ? 0 : task.made ? task.idle - HINT.again : task.shown, { way, clock: rule.clock, misses: rule.misses });
    show.hidden = !due || spot.press < .02;
    if (!show.hidden) {
      const centre = job.work === "scrub" || job.work === "spin" ? at : { x: from.x + .25 * unit, y: from.y + .45 * unit };
      show.style.transform = `translate(${centre.x + spot.x * unit}px, ${centre.y + spot.y * unit}px)`;
      show.style.opacity = (finger.down ? .5 : 1) * spot.press;
    }
  }

  function frame(dt, playable, time) {
    const cleared = openJobs(work).length === 0, done = cleared && spun;
    if (dt > 0) {
      for (const job of JOBS) if (jobDone(work, job)) since[job.id] += dt;
      if (spun) since.spin += dt;
      if (task) {
        // The captain turns to the work and goes to it by himself, whichever way he faced.
        task.age += dt;
        player.heading = faceSubject(player.heading, player, task.place, 1 - Math.exp(-dt * 11));
        if (!task.there) {
          task.there = reachStep(player, task.place.stand, dt) || task.age >= REACH.limit;
          if (task.there) begin();
        } else {
          reachStep(player, task.place.stand, dt);
          if (playable) workStep(dt);
        }
      } else swimStep(player, ...(playable && !done ? axis() : [0, 0]), dt);
      if (said > 0) said -= dt;
      if (why > 0) why -= dt;
      if (playable && hello > 0) hello -= dt;
      if (task) hello = 0;
    }
    if (task && !playable) letGo();
    const open = cleared ? spun ? [] : [places.at(-1)] : places.filter(place => place.job !== LAST && !jobDone(work, place.job));
    encounter = playable && !task && open.length ? nearStep(encounter, open, player) : null;
    const { near = false, away = Infinity, spot: place = null } = encounter ?? {};
    if (asked && near && !task) {
      task = { place, age: 0, there: false, state: null };
      stop();
    }
    asked = false;
    const subject = task?.place ?? place;
    sea.helper(player, task?.place, time, dt);
    sea.show(work, { ...Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job)])), spin: spun },
      task?.state ? { id: task.place.job.id, kind: task.place.job.work, state: task.state, hand: task.hand } : null, since, time, dt);
    sea.follow(player, time, dt, !!task?.there);
    showHow();

    const shown = !!subject && (!!task || away < TAG);
    tag.hidden = !shown;
    button.hidden = !near || !!task;
    leave.hidden = !task?.there;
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
    greet(playable && hello > 0 && !done ? words.start : null, words.speaker);
    if (done) {
      // One line at a time: the last job's words first, then the words for all of it.
      line(said > 0 ? saying : words.done);
      doneAge += dt;
      return playable && doneAge > FAREWELL;
    }
    // What the hand does, in one line; the reason a pull did nothing stays up while it is fresh.
    if (said > 0) line(saying);
    else if (task?.there) line(task.place.job.how, why > 0);
    else line(cleared && playable ? words.next : "", true);
    return false;
  }
  return {
    frame, grasp, letGo,
    get working() { return !!task; },
    // Read by the check tools only.
    get task() { return task; },
    get shutter() { return button.hidden ? null : button; },
    press() { if (!button.hidden) asked = true; return !button.hidden; },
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
