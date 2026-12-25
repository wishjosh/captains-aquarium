// What the deck puts on the page: the name, the one button and the arrow at the edge, with the
// same shapes and places as the camera of chapter three. The captain walks to the rail on the
// dolphin's side; one press raises the camera, the screen goes dark for a moment, and the far
// sea is there through the lens. That look stays as it is: the dolphin goes by, and one press
// of the same button takes the photograph.
import { SHOT_TIME, TAG, cameraWords, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid44";
import { STICK_RANGE } from "./reef-controls.mjs?v=kid44";
import { drawn, newWalker, walkIntent } from "./harbor-rules.mjs?v=kid44";
import { finCount } from "./far-gate.mjs?v=kid44";
import { finProfiles } from "./far-dolphin.mjs?v=kid44";
import { camera } from "./far-turtle-view.mjs?v=kid44";
import { LEAP, LEAVE, LOOK, NEAR, PASS, START, SWIM, deckWalk, deckWords as words, leapAt, leapPlace, nextVisitor,
  passAt, passOver, placeFor, pressFin, pressLeap, railSpot, recordFin, swimAt, wayTo } from "./far-deck-rules.mjs?v=kid44";

export { NEAR, LEAVE };
const THREE_TIME = 3.2, WHISTLE = 4.5, BADGE_TIME = 2.2;
// After the press the leap goes on slowly for a moment; when the dolphin is back in the water
// the whole school leaps.
const WON = Object.freeze({ slow: 1.5, rate: .3, landed: .35, school: 3.7 });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const profiles = finProfiles.map(profile => {
  // Level the sloping back so the icon stands upright like the fin above the water.
  const [front, aft] = [profile[0], profile.at(-1)], slope = (front[1] - aft[1]) / (front[0] - aft[0]);
  return "polygon(" + profile.map(([x, y]) => (x + .85) * 98 + "% " + (88 - (y - aft[1] - slope * (x - aft[0])) * 190) + "%").join(",") + ")";
});

export function deckView({ sea, hud, state, axis, line, badges, point, stop, cue, whistle, save, keep, top, radio }) {
  const el = (tag, id, name) => {
    const node = document.createElement(tag);
    node.id = id;
    if (name) node.className = name;
    node.hidden = true;
    hud.append(node);
    return node;
  };
  const dark = el("div", "deck-shade"), finder = el("div", "deck-finder");
  const button = el("button", "photo-button"), tag = el("div", "photo-subject", "tag"), three = el("figure", "deck-three");
  const signal = el("div", "compare-signal"), light = el("div", "photo-flash");
  button.type = "button";
  // On the deck the button raises the camera; through the camera the same button takes the photograph.
  button.innerHTML = camera + "<b>" + words.raise + "</b>";
  const label = button.lastElementChild;
  tag.textContent = words.name;
  const row = document.createElement("div"), rowSays = document.createElement("figcaption");
  const side = [0, 1, 2].map(() => { const image = new Image(); image.alt = ""; row.append(image); return image; });
  rowSays.textContent = words.three;
  three.setAttribute("role", "status");
  three.append(row, rowSays);
  for (const node of [dark, finder, signal, light]) node.setAttribute("aria-hidden", "true");
  dark.hidden = light.hidden = false;
  button.addEventListener("pointerdown", event => {
    if (event.button) return;
    event.preventDefault();
    asked = true;
  });
  button.addEventListener("click", () => { asked = true; });
  button.addEventListener("contextmenu", event => event.preventDefault());

  const walker = newWalker(START.x, START.z, START.heading), spot = { x: 0, z: 0 }, subject = { x: 0, y: 0, z: 0 };
  // The dolphins photographed, in the order they were taken, and their prints.
  const caught = state.fins.flatMap((value, i) => value === 1 ? [i] : []), photos = new Map();
  let asked = false, encounter = null, shot = null, lift = 0, threeLeft = 0, threeDue = false, flashLeft = 0, flashSlot = -1;
  let visit = null, turn = 0, gap = .5, last = -1, againDue = caught.length < 2, heard = -9;
  let quiet = WHISTLE, said = "", saidLeft = 0, glow = 0;
  // The look through the camera, while it is up, and the dark between the deck and it.
  let look = null, won = null;
  const shade = { level: 0, way: 0, then: null };
  sea.still();
  sea.follow(drawn(walker), 0);
  // The prints already in the notebook are made again now, and the far sea is drawn once, so
  // that nothing stalls the picture at the moment of the flash.
  sea.lens.look({ bearing: LOOK.bearings[0], ...LOOK.fin });
  sea.lens.light(0, -.1);
  sea.lens.swim(0, swimAt(SWIM.stir / 2), 0, 0);
  for (const id of caught.length ? caught : [0]) photos.set(id, sea.lens.finPhoto(id, 0));
  if (!caught.length) photos.clear();
  if (!state.leap) {
    sea.lens.leap(leapAt(LEAP.cue + .3), 0, 0);
    sea.lens.leapPhoto(leapAt(LEAP.cue + LEAP.length / 2), 0);
  }
  sea.lens.still();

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
  function flash() {
    light.classList.remove("on");
    void light.offsetWidth;
    light.classList.add("on");
  }
  // The screen goes dark, `then` changes what is behind it, and it clears again.
  function darken(then) {
    shade.way = 1;
    shade.then = then;
    button.hidden = true;
  }
  function raise(next) {
    look = { ...next, age: 0, round: -1, attempt: -1, sounded: 0, hit: null };
    lift = 0;
    saidLeft = 0;
    sea.raise(true);
    sea.lens.look(next.kind === "fin" ? { bearing: LOOK.bearings[next.id], ...LOOK.fin } : LOOK.leap);
    sea.lens.light(next.kind === "fin" ? 0 : .5, next.kind === "fin" ? -.1 : LOOK.leap.bearing - .022);
    sea.lightOn(null, 0, 0);
    tag.hidden = signal.hidden = true;
    finder.hidden = false;
    label.textContent = cameraWords.shoot;
    point(null);
  }
  function lower() {
    look = null;
    visit = null;
    encounter = null;
    gap = PASS.gap;
    lift = 0;
    sea.raise(false);
    sea.still();
    finder.hidden = true;
    label.textContent = words.raise;
  }

  // ---- On the deck ----
  // The same place for the name, the light and the arrow, whatever is in that water.
  function mark(playable, near, away, place) {
    const shown = playable && !!place && (away < TAG || !!shot);
    tag.hidden = !shown;
    if (shown) {
      const at = sea.project({ x: subject.x, y: Math.max(subject.y, 0) + 1.5, z: subject.z });
      tag.classList.toggle("near", near || !!shot);
      tag.style.transform = `translate(-50%, -100%) translate(${at.x}px, ${Math.max(at.y - 14, top() + 34)}px)`;
      sea.lightOn({ x: subject.x, y: .5, z: subject.z }, 5.2,
        Math.min(1, (TAG - away) / 3) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * .3);
    } else sea.lightOn(null, 0, 0);
    if (playable && place) showEdge(sea.project({ x: place.sea.x, y: 0, z: place.sea.z }));
    else signal.hidden = true;
    // At the edge of the screen the arrow speaks for the name.
    if (!signal.hidden) tag.hidden = true;
    // The strip's arrow is the way to push the thumb, until the button is up.
    const guide = playable && !!place && !near && !shot, way = guide ? wayTo(walker, spot) : null;
    point(guide ? Math.atan2(way.x - walker.x, walker.z - way.z) : null, guide ? Math.hypot(spot.x - walker.x, spot.z - walker.z) : null);
  }
  // One press at the rail: the captain turns to that water by itself, and the camera goes up.
  function atRail(place, playable, present, dt, next) {
    railSpot(place, walker, spot);
    encounter = playable ? nearStep(encounter, [spot], walker, p => p, NEAR, LEAVE) : null;
    const { near = false, away = Infinity } = encounter ?? {};
    if (near && !state.found) { state.found = true; save(); }
    button.hidden = !(near && present && !shot);
    if (asked && !button.hidden) {
      shot = { left: SHOT_TIME };
      stop();
    }
    if (shot) {
      shot.left -= dt;
      walker.heading = faceSubject(walker.heading, walker, subject, 1 - Math.exp(-dt * 11));
      if (shot.left <= 0) {
        shot = null;
        darken(() => raise(next()));
      }
    }
    return { near, away };
  }
  function fins(dt, playable, time) {
    if (!visit && playable && dt > 0 && (gap -= dt) <= 0) {
      const again = againDue && caught.length === 2;
      if (again) againDue = false;
      visit = { place: placeFor(turn++), id: nextVisitor(state.fins, last, again), age: 0 };
      last = visit.id;
      heard = -9;
    }
    if (!visit) { sea.still(); return mark(playable, false, Infinity, null); }
    visit.age += dt;
    const place = visit.place, pose = passAt(place, visit.age), present = visit.age >= PASS.lead;
    lift = clamp(lift + dt / (shot ? .3 : -.6), 0, 1);
    Object.assign(subject, sea.pass(visit.id, pose, time, dt, lift));
    sea.stir(place.sea, time, visit.age < PASS.lead + .6 ? 1 : 0);
    const { near, away } = atRail(place, playable, present, dt, () => ({ kind: "fin", id: visit.id }));
    if (!near && visit.age - heard >= WHISTLE && playable) { heard = visit.age; whistle(); }
    mark(playable, near, away, place);
    // Not come to in time, it goes under and comes up off another part of the boat.
    if (!shot && !shade.way && passOver(visit.age, near) && pose.under) { visit = null; gap = PASS.missed; }
  }
  function boiling(dt, playable, time) {
    const place = leapPlace;
    sea.boil(place.sea, time);
    Object.assign(subject, { x: place.sea.x, y: 0, z: place.sea.z });
    const { near, away } = atRail(place, playable, true, dt, () => ({ kind: "leap" }));
    if (playable && dt > 0 && !near && (quiet += dt) >= WHISTLE) { quiet = 0; whistle(); }
    mark(playable, near, away, place);
    line(near ? words.ready : words.foam);
  }
  function deck(dt, playable, time) {
    const taken = finCount(state.fins), walking = playable && !shot;
    const [ax, az] = walking ? axis() : [0, 0];
    if (dt > 0) deckWalk(walker, walkIntent(ax * STICK_RANGE, az * STICK_RANGE, walker.walking), dt);
    if (threeDue && playable) {
      threeDue = false;
      side.forEach((image, i) => { image.src = photos.get(caught[i]) ?? ""; });
      three.hidden = false;
      threeLeft = THREE_TIME;
    }
    if (threeLeft > 0 && (threeLeft -= dt) <= 0) three.hidden = true;
    let place = null;
    if (taken < 3) {
      fins(dt, playable, time);
      place = visit?.place ?? null;
      line(!state.found ? words.find : words.fins);
    } else if (!state.finRadio) {
      sea.still();
      button.hidden = true;
      mark(false, false, Infinity, null);
      line("");
      // Grandpa speaks once the three prints have been looked at.
      if (playable && threeLeft <= 0 && !threeDue) radio();
    } else {
      place = leapPlace;
      if (dt > 0) glow = Math.min(1, glow + dt / 3.2);
      sea.glowOf(.85 * smooth(glow), place.sea);
      boiling(dt, playable, time);
    }
    return place;
  }

  // ---- Through the camera ----
  function take(time) {
    const id = look.id, fresh = recordFin(state, id);
    flash();
    cue(fresh ? "secured" : "dock");
    if (fresh) {
      caught.push(id);
      photos.set(id, sea.lens.finPhoto(id, time));
      threeDue = caught.length === 3;
    }
    save();
    look.hit = { age: 0, text: fresh ? words.taken[caught.length - 1] : words.again };
    flashSlot = caught.indexOf(id);
    flashLeft = BADGE_TIME;
  }
  function finLook(dt, playable, time) {
    // Once taken, the dolphin all but stops where it was, so that its fin can be looked at.
    look.age += dt * (look.hit ? .12 : 1);
    const pose = swimAt(look.age);
    if (pose.round !== look.round) {
      look.round = pose.round;
      if (playable) whistle();
    }
    if (look.hit) {
      look.hit.age += dt;
      if (look.hit.age >= LOOK.hold && !shade.way) darken(lower);
    } else if (asked && playable) {
      const result = pressFin(pose.time);
      if (result === "hit") take(time);
      else {
        // Too soon or too late costs nothing: the reason shows, and the dolphin comes by again.
        said = result === "early" ? words.under : words.dived;
        saidLeft = LEAP.said;
      }
    }
    lift = clamp(lift + dt / (look.hit ? .25 : -.5), 0, 1);
    sea.lens.swim(look.id, pose, time, dt, lift);
    sea.lens.light(0, -.1);
    button.hidden = !playable || !!look.hit || shade.way > 0;
    line(look.hit ? look.hit.text : saidLeft > 0 ? said : words.lens, true);
  }
  function leapLook(dt, playable, time) {
    look.age += dt;
    const jump = leapAt(look.age);
    if (jump.attempt !== look.attempt) { look.attempt = jump.attempt; look.sounded = 0; }
    if (playable && dt > 0) {
      if (look.sounded === 0 && jump.time > .08 - LEAP.cue) { look.sounded = 1; whistle(); }
      if (jump.time >= 0 && look.sounded < 2) { look.sounded = 2; cue("lift"); }
      if (jump.time >= LEAP.length && look.sounded < 3) { look.sounded = 3; cue("splash"); }
    }
    sea.lens.leap(jump, time, dt);
    sea.lens.light(.5 + .32 * smooth(look.age / 2), LOOK.leap.bearing - .022);
    button.hidden = !playable || shade.way > 0;
    if (asked && playable) {
      const result = pressLeap(jump.time);
      if (result === "hit") {
        won = { age: 0, after: 0, jump: { ...jump }, time: jump.time };
        stop();
        flash();
        cue("shot");
        const picture = sea.lens.leapPhoto(jump, time);
        if (picture) keep(picture);
        button.hidden = true;
      } else {
        said = words[result];
        saidLeft = LEAP.said;
      }
    }
    line(saidLeft > 0 ? said : words.ready, true);
  }
  // The photograph is taken: the leap goes on slowly, and then the whole school leaps.
  function climax(dt, time) {
    const sign = won.jump.attempt % 2 ? -1 : 1, rate = won.age < WON.slow ? WON.rate : 1, before = won.time;
    won.age += dt;
    won.time += dt * rate;
    if (before < LEAP.length && won.time >= LEAP.length) cue("splash");
    if (won.time < LEAP.length + WON.landed) {
      const u = clamp(won.time / LEAP.length, 0, 1);
      sea.lens.leap({ ...won.jump, time: won.time, u, height: Math.sin(Math.PI * u), pitch: Math.cos(Math.PI * u),
        air: won.time <= LEAP.length }, time, dt * rate);
    } else {
      const after = won.after;
      won.after += dt;
      sea.lens.school(after, sign, dt);
      if (after < .12 && won.after >= .12) cue("lift");
      if (after < 1.75 && won.after >= 1.75) cue("splash");
    }
    sea.lens.light(Math.min(1, .82 + .18 * smooth(won.age / 1.2)), LOOK.leap.bearing - .022);
    button.hidden = true;
    line(won.age > 1.5 ? words.done : "", true);
    return won.after >= WON.school;
  }

  function frame(dt, playable, time) {
    if (shade.way) {
      shade.level = clamp(shade.level + shade.way * dt * 2 / LOOK.shade, 0, 1);
      if (shade.way > 0 && shade.level === 1) {
        shade.then();
        shade.way = -1;
      } else if (shade.way < 0 && shade.level === 0) shade.way = 0;
      dark.style.opacity = shade.level;
    }
    if (saidLeft > 0) saidLeft -= dt;
    if (flashLeft > 0) flashLeft -= dt;
    let done = false, place = null;
    if (!look) place = deck(dt, playable && shade.way <= 0, time);
    else if (won) done = climax(dt, time);
    else if (look.kind === "fin") finLook(dt, playable, time);
    else leapLook(dt, playable, time);
    asked = false;
    const pose = drawn(walker);
    sea.drawCaptain({ ...pose, phase: walker.phase, moving: walker.moving, jog: walker.jog }, time);
    sea.follow(pose, dt, place?.sea ?? null);
    badges("fin", [0, 1, 2].map(i => Number(i < caught.length)), flashLeft > 0 ? flashSlot : -1, caught.map(id => profiles[id]));
    if (!done) return false;
    state.leap = true;
    save();
    return playable;
  }
  return {
    frame, walker,
    get shutter() { return button.hidden ? null : button; },
    // While the camera is up there is nothing to steer.
    get looking() { return !!look || shade.way > 0; },
    press() { if (!button.hidden) asked = true; return !button.hidden; },
    get view() { return { visit, won, look, near: !!encounter?.near, caught: [...caught], turn, shade: shade.level, through: sea.through }; },
    dispose() {
      for (const node of [dark, finder, button, tag, three, signal, light]) node.remove();
      point(null);
    },
  };
}
