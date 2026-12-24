import {
  advanceRestore, distance, farFromRestoration, FIND_SECONDS, outcrops, phase, PHOTO_SECONDS, PLANT_SECONDS,
  restoreAim, restoreApproach, restoreBerthPhase, restoreDetour, restoreOccluded, restoreSites, restoreStore, safeRestoreMove, tide,
} from "./reef-restore-state.mjs?v=kid43";
import { restoreTalk, restoreWords as words } from "./reef-restore-lines.mjs?v=kid43";
import { restoreScenery } from "./reef-robot.mjs?v=kid43";
import { showNursery } from "./reef-nursery.mjs?v=kid43";

const asset = name => name + ".webp?v=kid43";
const total = list => list.filter(Boolean).length;
const all = list => total(list) === restoreSites.length;
const nearest = (p, allowed) => restoreSites.reduce((best, site, i) =>
  allowed(i) && (best < 0 || distance(p, site) < distance(p, restoreSites[best])) ? i : best, -1);
const calm = { warn: false, speed: 0, x: 0, z: 0 };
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
  css.href = "reef-restore.css?v=kid43";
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

export function createRestore({ mode, storage, talk, enableTap, hud, audio, world, showNote, flash }) {
  loadStyles();
  for (const name of ["haenyeo-work", "harbor-repair", "talk-haenyeo"]) {
    const image = new Image();
    image.src = asset(name);
  }
  const store = restoreStore(storage, mode), state = store.read(), view = restoreScenery(world, restoreSites, outcrops);
  const cleanup = document.createElement("dialog");
  document.body.append(cleanup);
  const status = document.createElement("div"), progress = document.createElement("progress");
  status.className = "restore-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  hud.querySelector(".bottom-ui").prepend(status);
  progress.className = "restore-progress";
  progress.max = 1;
  progress.hidden = true;
  progress.setAttribute("aria-hidden", "true");
  hud.append(progress);
  let modalPhase, revealBed = false, photoUntil = -Infinity;
  let active = false, lit = false, travel = 0, targetAge = 0, lastTarget = -1, lastCount = -1;
  let pulse = 0, clock = 0, peek = 0, fishFill = 0, checkpoint = 0, newFlag;
  let flow = calm, closeTarget = -1, sinceDive = 0;
  const sproutAge = restoreSites.map(() => 2), pop = restoreSites.map(() => null);
  const save = () => store.save(state);
  cleanup.addEventListener("close", () => {
    if (active && modalPhase === state.phase && !cleanup.open) cleanup.showModal();
  });
  function snapshot(slot, point) {
    try {
      store.photo(slot, world.compareFrame(point, point.z < -7 ? Math.PI : undefined, {
        restoration: true, halfWidth: slot === "fish" ? 2.3 : 1.8, extraHidden: [view.mobile, view.stream],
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
  function kick(player, previous, dt, blocked) {
    const dx = player.x - previous.x, dz = player.z - previous.z;
    if (Math.abs(player.x) < 10 && player.z > -15 && player.z < -4) {
      player.x = previous.x;
      player.z = previous.z;
      safeRestoreMove(player, dx, dz, false);
    }
    flow = calm;
    if (state.phase !== phase.plant || blocked || all(state.planted)) return;
    const index = nearest(player, i => !state.planted[i]);
    const count = total(state.planted);
    if (lastTarget !== index || lastCount !== count || distance(player, restoreSites[index]) > 5.45) {
      targetAge = 0;
      lastTarget = index;
      lastCount = count;
    }
    if (distance(player, restoreSites[index]) > 5.45 || !state.work[index]) return;
    const wave = targetAge % 5;
    // Finish a signalled wave even after losing the beam, then wait for the player to aim again.
    if (!lit && (wave < 1.05 || wave >= 4.65)) {
      if (wave >= 4.65) targetAge = Math.ceil(targetAge / 5) * 5;
      return;
    }
    targetAge += dt;
    const strength = tide(count, targetAge);
    flow = strength;
    if (strength.speed) safeRestoreMove(player, strength.x * strength.speed * dt, strength.z * strength.speed * dt);
  }
  function scenery(player, dt, diving, away, cue, working, lamp, help, waiting = false, companions = [], flashAge = Infinity, detour = false) {
    const carried = state.phase === phase.plant && !all(state.planted);
    view.mobile.visible = diving;
    view.robot.body.visible = diving && !away;
    view.robot.pose(player, dt, clock, { aim: cue, lead: help, lightOn: lamp, flashAge, working, waiting, warning: flow.warn, detour });
    view.current(player, diving && !away ? flow : calm, clock);
    const cleared = state.phase >= phase.grandpa;
    world.setRestoreUrchins(cleared);
    view.bedUrchins.visible = !cleared;
    view.sway(clock);
    const carrying = carried && (working || waiting) ? restoreSites.indexOf(cue) : -1;
    for (const [i, item] of view.root.entries()) {
      item.flag.visible = state.found[i] && !state.planted[i] && !(newFlag?.index === i && newFlag.age < .4);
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
          const { x,y,z } = view.robot.body.position;
          bubble.position.set(x - (cue.x > 0 ? .18 : -.18), y-.39, z+.12);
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
  function frame(player, dt, { diving, away, interrupted, reach, angle, companions, guided = false, tell = false }) {
    clock += dt;
    sinceDive = diving ? sinceDive + dt : sinceDive;
    let cue = null, working = false, waiting = false, flashAge = Infinity, lamp = false, help = false, fill = 0, mark, litSite, detour = false;
    const aim = site => {
      if (interrupted || !restoreAim(player, site, world, reach, angle)) return false;
      if (!restoreOccluded(player, site)) {
        litSite = site;
        return true;
      }
      const turn = restoreDetour(player, site);
      if (turn) {
        detour = true;
        cue = turn;
        flashAge = clock % .64;
        lamp = flashAge < .13;
      }
      return false;
    };
    lit = false;
    if (!diving) flow = calm;
    if (diving && !away && state.phase === phase.find && !all(state.found)) {
      travel += dt;
      const i = nearest(player, i => !state.found[i]), site = restoreSites[i], gap = distance(player, site);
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
      if (closeTarget !== i) peek = 0;
      closeTarget = i;
      lit = aim(site);
      peek = lit ? peek + dt : 0;
      if (peek >= FIND_SECONDS) {
        state.found[i] = true;
        newFlag = { index: i, age: 0 };
        if (total(state.found) === 1) {
          state.beforeSite = i;
          save();
          snapshot("before", site);
        } else save();
        audio.cue("secured");
        peek = 0;
      }
    }
    if (newFlag) {
      newFlag.age += dt;
      if (newFlag.age < .65 && diving && !away) {
        cue = restoreSites[newFlag.index];
        working = lamp = true;
      } else if (newFlag.age >= .65) newFlag = null;
    }
    if (diving && !away && state.phase === phase.plant && !all(state.planted)) {
      const i = nearest(player, i => !state.planted[i]), site = restoreSites[i];
      lit = aim(site);
      if (!detour && distance(player, site) < 5) cue = site;
      working = lit;
      waiting = !detour && !!cue && !lit && state.work[i] > 0;
      if (!detour && !working && !flow.warn) {
        flashAge = distance(player, site) < 6 ? clock % .77 : Infinity;
        lamp = flashAge < .13;
      } else lamp ||= lit || flow.warn;
      if (lit) {
        state.work[i] = Math.min(PLANT_SECONDS, state.work[i] + dt);
        checkpoint += dt;
        if (checkpoint >= .35) { checkpoint = 0; save(); }
      }
      if (state.work[i] >= PLANT_SECONDS) {
        state.planted[i] = true;
        sproutAge[i] = 0;
        pop[i] = { age: 0 };
        // Use an exposed bed so the school is visible from the swim camera.
        if (all(state.planted)) state.photoSite = nearest(player, i => i < 3);
        audio.cue("impact");
        save();
      } else if (cue && state.work[i]) {
        fill = state.work[i] / PLANT_SECONDS;
        mark = { ...site, y: site.y + .57 };
      }
    }
    if (diving && !away && state.phase === phase.revisit && !state.photo) {
      const site = restoreSites[state.photoSite], school = { ...site, y: site.y + .98 };
      if (distance(player, site) < 6) {
        cue = site;
        flashAge = clock % .69;
        lamp = flashAge < .13;
      }
      if (aim(school)) {
        fishFill += dt;
        lit = true;
      } else fishFill = 0;
      if (fishFill >= PHOTO_SECONDS) {
        state.photo = true;
        snapshot("fish", site);
        const prior = store.read();
        snapshot("after", restoreSites[prior.found.some(Boolean) ? prior.beforeSite : state.beforeSite]);
        photoUntil = clock + 2;
        flash?.();
        audio.cue("secured");
        save();
      } else if (fishFill > 0) {
        mark = school;
        fill = fishFill / PHOTO_SECONDS;
      }
    }
    if (checkpoint > 0 && !lit) {
      checkpoint = 0;
      save();
    }
    revealBed = false;
    if (litSite && distance(player, litSite) < 2.8) {
      const bed = world.project(litSite), captain = world.project(player);
      revealBed = Math.abs(bed.x - captain.x) < 33 && Math.abs(bed.y - captain.y) < 56;
    }
    scenery(player, dt, diving, away, cue, working, lamp, help, waiting, companions, flashAge, detour);
    status.hidden = !diving || interrupted || away || ![phase.find, phase.plant, phase.revisit].includes(state.phase);
    if (!status.hidden) {
      const count = total(state.found);
      // The strip carries the task and its count. Here only how to do it, for a moment, and what just happened.
      const how = !guided || tell || sinceDive < 8;
      const text = state.phase === phase.find
        ? count === 5 ? guided ? "" : words.found : how ? words.find.replace("가 봐요.", "가\u00a0봐요.") + (guided ? "" : "\n심을 자리 " + count + "/5") : ""
        : state.phase === phase.plant ? all(state.planted) ? guided ? "" : words.planted
          : state.planted.some(Boolean) && !guided ? "감태를 심었어요. " + total(state.planted) + "/5" : how ? words.planting : ""
          : state.photo ? clock < photoUntil ? words.photographed : guided ? "" : words.return
            : distance(player, restoreSites[state.photoSite]) < 6 ? words.fish : guided ? "" : words.revisit;
      if (status.textContent !== text) status.textContent = text;
      if (!text) status.hidden = true;
    }
    progress.hidden = !mark || interrupted || away;
    if (!progress.hidden) {
      const p = world.project(mark);
      progress.value = fill;
      progress.style.left = (p.x + (revealBed ? 42 : 0)) + "px";
      progress.style.top = p.y + "px";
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
    board, frame, kick, departFromHome, hear,
    get progress() { return state; },
    // Where the chart and the strip point: a wide circle while searching, the next flag while planting.
    target(player) {
      if (state.phase === phase.find && !all(state.found)) return { kind: "point", x: restoreApproach.x, z: restoreApproach.z, rx: 10, rz: 9 };
      if (state.phase === phase.plant && !all(state.planted)) return { kind: "point", ...restoreSites[nearest(player, i => !state.planted[i])] };
      if (state.phase === phase.revisit && !state.photo) return { kind: "point", ...restoreSites[state.photoSite] };
      return null;
    },
    get revealBed() { return revealBed; },
    get inProgress() { return state.phase < phase.done; },
    get active() { return active; },
    get lit() { return lit; },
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
      lastTarget = -1;
      flow = calm;
      peek = 0;
      sinceDive = 0;
    },
    close() { active = false; cleanup.close(); },
  };
}
