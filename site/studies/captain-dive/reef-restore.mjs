import {
  advanceRestore, distance, farFromRestoration, outcrops, phase, PLANT_SECONDS,
  restoreApproach, restoreBerthPhase, restoreSites, restoreStore, safeRestoreMove,
} from "./reef-restore-state.mjs?v=kid44";
import { restoreTalk, restoreWords as words } from "./reef-restore-lines.mjs?v=kid44";
import { restoreScenery } from "./reef-robot.mjs?v=kid44";
import { showNursery } from "./reef-nursery.mjs?v=kid44";
import { bedLights, PLANT_ACT, steadySite } from "./reef-restore-near.mjs?v=kid44";
import { faceSubject } from "./reef-compare.mjs?v=kid44";

// How far the gliding captain tips to bring his hands down to a bed, in radians.
const BEND = .9;
const asset = name => name + ".webp?v=kid44";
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
  css.href = "reef-restore.css?v=kid44";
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
  cue.className = "restore-next-cue";
  cue.textContent = "다음";
  line.append(cue);
  button.append(line);
  dialog.replaceChildren(button);
  dialog.setAttribute("aria-labelledby", line.id);
  dialog.removeAttribute("aria-label");
  const enabledAt = performance.now() + 250;
  let advanced = false;
  const accept = () => {
    if (advanced || performance.now() < enabledAt) return;
    advanced = true;
    next();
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
  const cleanup = document.createElement("dialog");
  document.body.append(cleanup);
  const status = document.createElement("div");
  status.className = "restore-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  hud.querySelector(".bottom-ui").prepend(status);
  let modalPhase, revealBed = false, photoUntil = -Infinity;
  let active = false, travel = 0, pulse = 0, clock = 0, newFlag, sinceDive = 0;
  // `pointed`: the bed the arrow keeps to. `act`: the bed Buoy is planting and for how long.
  // `lean`: how far the captain has bent down to the bed, 0 to 1.
  // `offered`: the bed whose button is up, or -1.
  let pointed = -1, act = null, lean = 0, offered = -1;
  const sproutAge = restoreSites.map(() => 2), pop = restoreSites.map(() => null);
  const save = () => store.save(state);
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
    else if (name === "grow") showNursery(cleanup, state, save, next, enableTap);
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
    : state.phase === phase.plant && !all(state.planted) ? i => !state.planted[i] && act?.index !== i : null;
  function point(player) {
    const open = openBeds();
    return pointed = open ? steadySite(pointed, restoreSites, open, player) : -1;
  }
  function scenery(player, dt, diving, away, cue, working, lamp, help, companions = [], flashAge = Infinity) {
    const carried = state.phase === phase.plant && !all(state.planted);
    view.mobile.visible = diving;
    view.robot.body.visible = diving && !away;
    view.robot.pose(player, dt, clock, { aim: cue, lead: help, lightOn: lamp, flashAge, working });
    const cleared = state.phase >= phase.grandpa;
    world.setRestoreUrchins(cleared);
    view.bedUrchins.visible = !cleared;
    view.sway(clock);
    // Buoy takes the young kelp of the bed it works on and sets it down as the flag goes in.
    const carrying = carried && working ? restoreSites.indexOf(cue) : -1, u = act ? act.t / PLANT_ACT : 0;
    for (const [i, item] of view.root.entries()) {
      item.flag.visible = state.found[i] && !state.planted[i] && !(newFlag?.index === i && newFlag.age < .4);
      item.flag.position.y = act?.index === i ? -1.3 * Math.max(0, (u - .5) / .5) : 0;
      // A new flag springs up, large enough to tell from the pale rocks around it.
      const up = newFlag?.index === i ? Math.max(0, (newFlag.age - .4) / .25) : 1;
      item.flag.scale.setScalar(1.7 * (.4 + .6 * up + .28 * Math.sin(Math.PI * up)));
      item.mount.visible = state.planted[i];
      item.tablet.visible = state.planted[i];
      item.kelp.visible = state.planted[i] && !(pop[i] && pop[i].age < .22);
      if (state.planted[i]) {
        sproutAge[i] += dt;
        const size = ((state.phase >= phase.revisit ? 1.00 : .57) + state.visits * .050) * Math.min(1, Math.max(.04,sproutAge[i] / 1.28));
        item.kelp.scale.setScalar(size);
        item.kelp.rotation.z = Math.sin(clock * 1.7 + i) * .065;
      }
      const bubble = view.cargo[i], burst = pop[i];
      if (burst) burst.age += dt;
      bubble.visible = diving && !away && ((carried && !state.planted[i]) || !!burst && burst.age < .30);
      if (bubble.visible && burst) {
        const site = restoreSites[i];
        bubble.position.set(site.x, site.y + .34, site.z);
        bubble.scale.setScalar(Math.max(.04, 1.25 - burst.age * 4));
      } else if (bubble.visible) {
        const row = total(state.planted.slice(0, i));
        const order = i - row;
        if (i === carrying) {
          const { x,y,z } = view.robot.body.position, down = act?.index === i ? Math.min(1, Math.max(0, (u - .25) / .5)) : 0;
          bubble.position.set(x - (cue.x > 0 ? .18 : -.18), y-.39, z+.12);
          if (down) bubble.position.lerp({ x: cue.x, y: cue.y + .34, z: cue.z }, down * down * (3 - 2 * down));
        } else {
          const x = player.x-2.13-(order%2)*.53;
          const y = player.y+.36+.13*Math.sin(clock*2+i);
          const z = player.z+1.28+order*.42;
          bubble.position.set(x,y,z);
          for (const fish of companions) {
            const orb = fish.orb;
            if (orb && bubble.position.distanceTo(orb) < .82) bubble.position.x -= .55;
          }
        }
        bubble.scale.setScalar(1);
      }
    }
    view.returnSchool.visible = state.phase >= phase.revisit;
    if (view.returnSchool.visible) view.school(state.photoSite, state.phase === phase.done, clock);
  }
  // `occupied`: on the way home or at the buoy, where nothing is offered. `interrupted`: a notice is up.
  function frame(player, dt, { diving, away, interrupted, occupied = false, companions, guided = false, tell = false }) {
    clock += dt;
    sinceDive = diving ? sinceDive + dt : sinceDive;
    let cue = null, working = false, flashAge = Infinity, lamp = false, help = false;
    const here = diving && !away, open = openBeds();
    const finding = state.phase === phase.find && !!open, planting = state.phase === phase.plant && !!open;
    const shooting = state.phase === phase.revisit && !state.photo;
    // Come close to a bed and its name and one button come up; the captain turns to it by himself.
    const job = finding ? jobs.find : planting ? jobs.plant : shooting ? jobs.photo : null;
    const spots = open ? restoreSites.filter((_, i) => open(i)) : shooting ? [schools[state.photoSite]] : [];
    // Nothing else is offered while Buoy plants, so a second press cannot call him away half-way.
    const met = here && !occupied && !act && spots.length
      ? camera.borrow(world, player, dt, spots, job.name, job.size, job.light, stop, { edge: false, button: job.button }) : null;
    point(player);
    offered = met?.near ? shooting ? state.photoSite : restoreSites.indexOf(met.spot) : -1;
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
    if (met?.taken && finding) {
      const i = restoreSites.indexOf(met.taken);
      state.found[i] = true;
      newFlag = { index: i, age: 0 };
      if (total(state.found) === 1) {
        state.beforeSite = i;
        save();
        snapshot("before", met.taken);
      } else save();
      audio.cue("secured");
    } else if (met?.taken && planting) {
      act = { index: restoreSites.indexOf(met.taken), t: 0 };
      audio.cue("secured");
    } else if (met?.taken && shooting) {
      const site = restoreSites[state.photoSite];
      state.photo = true;
      snapshot("fish", site);
      const prior = store.read();
      snapshot("after", restoreSites[prior.found.some(Boolean) ? prior.beforeSite : state.beforeSite]);
      photoUntil = clock + 2;
      flash?.();
      audio.cue("secured");
      save();
    }
    // Buoy goes in as the captain turns, sets the flag, or plants.
    const bed = act ? restoreSites[act.index] : newFlag ? restoreSites[newFlag.index] : !shooting && met?.turning || null;
    if (newFlag && (newFlag.age += dt) >= .65) newFlag = null;
    if (bed && here) {
      cue = bed;
      working = lamp = true;
    }
    if (act && (act.t += dt) >= PLANT_ACT) {
      const i = act.index;
      act = null;
      state.planted[i] = true;
      state.work[i] = PLANT_SECONDS;
      sproutAge[i] = 0;
      pop[i] = { age: 0 };
      // Use an exposed bed so the school is visible from the swim camera.
      if (all(state.planted)) state.photoSite = nearest(player, i => i < 3);
      audio.cue("impact");
      save();
    }
    // The captain keeps facing the bed and bends down to it, hands first, until he swims off.
    const bent = !!bed && here && !player.driving && distance(player, bed) < 6;
    if (bent) player.heading = faceSubject(player.heading, player, world.onRadarPlane(bed, player.y), 1 - Math.exp(-dt * 11));
    lean += (Number(bent) - lean) * (1 - Math.exp(-dt * 9));
    // The captain fades when he stands between the eye and the bed being worked on.
    revealBed = false;
    if (bed && here && distance(player, bed) < 2.8) {
      const low = world.project(bed), captain = world.project(player);
      revealBed = Math.abs(low.x - captain.x) < 33 && Math.abs(low.y - captain.y) < 56;
    }
    lights.root.visible = diving;
    if (diving) lights.show(i => open ? open(i) : shooting && i === state.photoSite, dt, clock, player, offered, shooting ? .98 : 0);
    scenery(player, dt, diving, away, cue, working, lamp, help, companions, flashAge);
    status.hidden = !diving || interrupted || away || ![phase.find, phase.plant, phase.revisit].includes(state.phase);
    if (!status.hidden) {
      const count = total(state.found);
      // The strip carries the task and its count. Here only how to do it, for a moment, and what just happened.
      const how = !guided || tell || sinceDive < 8;
      const text = state.phase === phase.find
        ? count === 5 ? guided ? "" : words.found : how ? words.find + (guided ? "" : "\n심을 자리 " + count + "/5") : ""
        : state.phase === phase.plant ? all(state.planted) ? guided ? "" : words.planted
          : state.planted.some(Boolean) && !guided ? "감태를 심었어요. " + total(state.planted) + "/5" : how ? words.planting : ""
          : state.photo ? clock < photoUntil ? words.photographed : guided ? "" : words.return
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
    // The captain as drawn while he reaches down to a bed, or null.
    reach(player) { return lean > .02 ? { ...player, shining: true, bend: BEND * lean } : null; },
    // True while this dive's work is done with the one button; the fan for fish stays out of the way.
    get byButton() { return !!openBeds() || (state.phase === phase.revisit && !state.photo); },
    get inProgress() { return state.phase < phase.done; },
    get active() { return active; },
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
    },
    close() { active = false; cleanup.close(); },
  };
}
