// What the water under the boat puts on the page: the name, the one button and the arrow
// at the edge, with the same shapes and places as the camera of chapter three.
import { NEAR, LEAVE, TAG, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid43";
import { newSwimmer } from "./reef-motion.mjs?v=kid43";
import { JOBS, REACH, captainStart, finishJob, jobDone, openJobs, pushFor, reachStep, shipFill, swimStep,
  hullWords as words } from "./far-hull-swim.mjs?v=kid43";

export { NEAR, LEAVE };
const SAID = 1.7, FAREWELL = 2.9, HELLO = 5;
const round = `<circle r="46" fill="#0b3a66" stroke="#fff5cf" stroke-width="4"/>`;
const icons = {
  net: `<g transform="rotate(45)" stroke="#fff1cf" stroke-width="3.4" fill="none" stroke-linecap="round">
    <rect x="-22" y="-22" width="44" height="44" rx="7"/><path d="M-7.5 -22 V22 M7.5 -22 V22 M-22 -7.5 H22 M-22 7.5 H22"/></g>`,
  barnacles: `<g stroke="#092f40" stroke-width="1.8" stroke-linejoin="round">
    <path d="M-32 20 L-23 -3 L-8 -3 L1 20 Z" fill="#fff1cf"/><path d="M-5 20 L4 -16 L21 -16 L30 20 Z" fill="#ffe49c"/>
    <ellipse cx="-15.5" cy="-3" rx="7.5" ry="2.8" fill="#104558"/><ellipse cx="12.5" cy="-16" rx="8.5" ry="3.2" fill="#104558"/></g>`,
  anchor: `<g stroke="#fff1cf" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <circle cy="-22" r="6.5"/><path d="M0 -15 V25 M-13 -4 H13 M-25 5 C-23 20 -11 25 0 25 C11 25 23 20 25 5"/></g>`,
};

export function hullView({ sea, hud, state, player, fresh, axis, line, badges, point, stop, cue, save, top, greet }) {
  const el = (tag, id, name) => {
    const node = document.createElement(tag);
    node.id = id;
    if (name) node.className = name;
    node.hidden = true;
    hud.append(node);
    return node;
  };
  const button = el("button", "photo-button"), tag = el("div", "photo-subject", "tag"), signal = el("div", "compare-signal");
  button.type = "button";
  signal.setAttribute("aria-hidden", "true");
  const work = state.ship;
  // Each job as a place on the swimming level: where it shows for the swimmer.
  const places = JOBS.map(job => ({ job, ...sea.jobs[job.id], ...sea.jobs[job.id].place }));
  const since = Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job) ? Infinity : 0]));
  if (fresh) Object.assign(player, newSwimmer(), captainStart, { driveX: 0, driveZ: 0, aimBase: undefined });
  // Grandpa says where this is as the captain comes in, until the first work is taken up.
  let encounter = null, task = null, asked = false, said = 0, saying = "", doneAge = 0, shownJob = null, hello = fresh ? HELLO : 0;
  button.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    asked = true;
  });
  button.addEventListener("click", () => { asked = true; });
  button.addEventListener("contextmenu", event => event.preventDefault());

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

  function frame(dt, playable, time) {
    const done = openJobs(work).length === 0;
    if (dt > 0) {
      for (const job of JOBS) if (jobDone(work, job)) since[job.id] += dt;
      if (task) {
        // The captain turns to the work and goes to it by himself, whichever way he faced.
        task.age += dt;
        player.heading = faceSubject(player.heading, player, task.place, 1 - Math.exp(-dt * 11));
        if (!task.there) task.there = reachStep(player, task.place.stand, dt) || task.age >= REACH.limit;
        else {
          reachStep(player, task.place.stand, dt);
          task.doing += dt;
          if (task.doing >= task.place.job.seconds) {
            finishJob(work, task.place.job);
            cue(task.place.job.kind === "anchor" ? "dock" : "secured");
            save();
            saying = task.place.job.said;
            said = SAID;
            task = null;
            encounter = null;
          }
        }
      } else swimStep(player, ...(playable && !done ? axis() : [0, 0]), dt);
      if (said > 0) said -= dt;
      if (playable && hello > 0) hello -= dt;
      if (task) hello = 0;
    }
    const open = places.filter(place => !jobDone(work, place.job));
    encounter = playable && !task && open.length ? nearStep(encounter, open, player) : null;
    const { near = false, away = Infinity, spot: place = null } = encounter ?? {};
    if (asked && near && !task) {
      task = { place, age: 0, doing: 0, there: false };
      stop();
    }
    asked = false;
    const doing = task?.there ? { id: task.place.job.id, u: Math.min(1, task.doing / task.place.job.seconds) } : null;
    const subject = task?.place ?? place;
    sea.helper(player, task?.place, time, dt);
    sea.show(Object.fromEntries(JOBS.map(job => [job.id, jobDone(work, job)])), doing, since, time, dt);
    sea.follow(player, time, dt, !!task?.there);

    const shown = !!subject && (!!task || away < TAG);
    tag.hidden = !shown;
    button.hidden = !near || !!task;
    if (shown) {
      label(subject.job);
      const at = sea.project(subject.spot);
      tag.classList.toggle("near", near || !!task);
      tag.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${Math.max(at.y - 30, top() + 34)}px)`;
      sea.lightOn(subject.spot, 3.4, task ? .3 : Math.min(1, (TAG - away) / 3) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * .3);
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
    line(said > 0 ? saying : "");
    return false;
  }
  return {
    frame,
    get shutter() { return button.hidden ? null : button; },
    press() { if (!button.hidden) asked = true; return !button.hidden; },
    dispose() {
      for (const node of [button, tag, signal]) node.remove();
      point(null);
      greet(null);
    },
  };
}
