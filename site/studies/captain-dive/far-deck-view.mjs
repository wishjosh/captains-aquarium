// What the deck puts on the page: the name, the one button and the arrow at the edge, with the
// same shapes and places as the camera of chapter three. The captain walks to the rail on the
// dolphin's side and stops: he turns to that water and raises the camera by himself, the screen
// goes dark for a moment, and the far sea is there through the lens. That look stays as it is:
// hold the button and release when the frame lights up on the dolphin. The button is up only
// through the camera, and it only ever takes a photograph.
import { TAG, cameraWords, nearStep, faceSubject, edgeMark } from "./reef-compare.mjs?v=kid67";
import { STICK_RANGE } from "./reef-controls.mjs?v=kid67";
import { drawn, newWalker, walkIntent } from "./harbor-rules.mjs?v=kid67";
import { finCount } from "./far-gate.mjs?v=kid67";
import { finProfiles } from "./far-dolphin.mjs?v=kid67";
import { camera } from "./far-turtle-view.mjs?v=kid67";
import { handPhoto } from "./hand-photo.mjs?v=kid67";
import { LEAP, LEAVE, LOOK, NEAR, PASS, RAISE, START, SWIM, deckWalk, deckWords as words, leapAt, leapPlace, nextVisitor,
  passAt, passOver, placeFor, finWindow, leapWindow, railSpot, raiseDue, raiseStep, recordFin, swimAt, wayTo } from "./far-deck-rules.mjs?v=kid67";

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
  const dark = el("div", "deck-shade"), aim = el("div", "deck-aim");
  const button = el("button", "photo-button", "key art-key hand"), tag = el("div", "photo-subject", "tag"), three = el("figure", "deck-three");
  const signal = el("div", "compare-signal"), light = el("div", "photo-flash");
  button.type = "button";
  button.innerHTML = camera + "<b>" + cameraWords.shoot + "</b>";
  tag.textContent = words.name;
  const row = document.createElement("div"), rowSays = document.createElement("figcaption");
  const side = [0, 1, 2].map(() => { const image = new Image(); image.alt = ""; row.append(image); return image; });
  rowSays.textContent = words.three;
  three.setAttribute("role", "status");
  three.append(row, rowSays);
  for (const node of [dark, aim, signal, light]) node.setAttribute("aria-hidden", "true");
  dark.hidden = light.hidden = false;
  const cameraHand = handPhoto(hud, button, { start() { stop(); return true; } });

  const walker = newWalker(START.x, START.z, START.heading), spot = { x: 0, z: 0 }, subject = { x: 0, y: 0, z: 0 };
  // The dolphins photographed, in the order they were taken, and their prints.
  const caught = state.fins.flatMap((value, i) => value === 1 ? [i] : []), photos = new Map();
  let encounter = null, shot = null, lift = 0, threeLeft = 0, threeDue = false, flashLeft = 0, flashSlot = -1;
  let visit = null, turn = 0, gap = .5, last = -1, againDue = caught.length < 2, heard = -9;
  let quiet = WHISTLE, glow = 0;
  // `wait`: how long the captain has stood still at the dolphin's rail. `walked`: he has taken a
  // step since the camera was last down. `pushed`: the thumb pushes the stick now. `ready`: at
  // that rail with the dolphin there. `hold`: how far his hands have brought the camera up.
  let wait = 0, walked = false, pushed = false, ready = false, hold = 0;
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
    cameraHand.cancel();
    shade.way = 1;
    shade.then = then;
    button.hidden = true;
  }
  function raise(next) {
    look = { ...next, age: 0, round: -1, attempt: -1, sounded: 0, hit: null };
    lift = 0;
    sea.raise(true);
    sea.lens.look(next.kind === "fin" ? { bearing: LOOK.bearings[next.id], ...LOOK.fin } : LOOK.leap);
    sea.lens.light(next.kind === "fin" ? 0 : .5, next.kind === "fin" ? -.1 : LOOK.leap.bearing - .022);
    sea.lightOn(null, 0, 0);
    tag.hidden = signal.hidden = true;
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
    wait = 0;
    // Back on the deck he still has the camera up, and puts it away.
    hold = 1;
    walked = false;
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
  // Stopped at the rail: the captain turns to that water by himself, and the camera goes up.
  function atRail(place, playable, present, dt, next) {
    railSpot(place, walker, spot);
    encounter = playable ? nearStep(encounter, [spot], walker, p => p, NEAR, LEAVE) : null;
    const { near = false, away = Infinity } = encounter ?? {};
    if (near && !state.found) { state.found = true; save(); }
    button.hidden = true;
    ready = near && present;
    wait = shot ? 0 : raiseStep(wait, { near, present, pushed, speed: walker.speed }, dt);
    if (!shot && raiseDue(wait, { pushed, walked })) {
      wait = 0;
      shot = { left: RAISE.lift };
      stop();
    }
    if (shot && !ready) shot = null;
    else if (shot) {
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
    if (!visit) { sea.still(); ready = false; wait = 0; shot = null; return mark(playable, false, Infinity, null); }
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
    line(near ? words.stop : words.foam, near);
  }
  function deck(dt, playable, time) {
    const taken = finCount(state.fins), walking = playable && !shot;
    const [tx, tz] = playable ? axis() : [0, 0], [ax, az] = walking ? [tx, tz] : [0, 0];
    pushed = Math.hypot(tx, tz) > .08;
    if (dt > 0) deckWalk(walker, walkIntent(ax * STICK_RANGE, az * STICK_RANGE, walker.walking), dt);
    if (walker.speed > .3) walked = true;
    hold = clamp(hold + dt / (shot ? .42 : -.4), 0, 1);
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
      line(ready ? words.stop : !state.found ? words.find : words.fins, ready);
    } else if (!state.finRadio) {
      sea.still();
      button.hidden = true;
      ready = false;
      wait = 0;
      shot = null;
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
  function shutter(dt, target, good, enabled, frame) {
    button.hidden = !enabled;
    return cameraHand.step(dt, target, { enabled, valid: good, ...frame, subject: look });
  }
  const screenPoint = p => ({ x: (p.x + 1) * hud.clientWidth / 2, y: (1 - p.y) * hud.clientHeight / 2 });
  function leapFrame(jump) {
    const marks = sea.lens.leapPoints(jump).map(screenPoint);
    const xs = marks.map(p => p.x), ys = marks.map(p => p.y);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    return {
      target: { x: (left + right) / 2, y: (top + bottom) / 2 },
      width: Math.max(126, right - left + 48), height: Math.max(82, bottom - top + 54), wide: jump.air,
      subjectBottom: jump.air ? bottom : undefined,
    };
  }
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
    button.hidden = true;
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
    }
    lift = clamp(lift + dt / (look.hit ? .25 : -.5), 0, 1);
    sea.lens.swim(look.id, pose, time, dt, lift);
    sea.lens.light(0, -.1);
    const target = screenPoint(sea.lens.project(sea.lens.finPoint(look.id, pose)));
    if (shutter(dt, target, finWindow(pose, cameraHand.help), playable && !look.hit && shade.way <= 0, { width: 126 })) take(time);
    line(look.hit?.text ?? "", true);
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
    const { target, ...frame } = leapFrame(jump);
    if (shutter(dt, target, leapWindow(jump, cameraHand.help), playable && shade.way <= 0, frame)) {
      won = { age: 0, after: 0, jump: { ...jump }, time: jump.time };
      stop();
      flash();
      cue("shot");
      const picture = sea.lens.leapPhoto(jump, time);
      if (picture) keep(picture);
      button.hidden = true;
    }
    line("");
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
    if (flashLeft > 0) flashLeft -= dt;
    let done = false, place = null;
    if (!look) place = deck(dt, playable && shade.way <= 0, time);
    else if (won) done = climax(dt, time);
    else if (look.kind === "fin") finLook(dt, playable, time);
    else leapLook(dt, playable, time);
    // As the camera comes up its frame closes on the dolphin, before the far sea takes the screen.
    aim.hidden = !!look || !shot;
    if (!aim.hidden) {
      const at = sea.project({ x: subject.x, y: .5, z: subject.z }), close = (1.35 - .35 * smooth(1 - shot.left / RAISE.lift)) * Math.min(1, innerWidth / 390);
      aim.style.transform = `translate(-50%, -50%) translate(${at.x}px, ${at.y}px) scale(${close.toFixed(3)})`;
    }
    const pose = drawn(walker);
    sea.drawCaptain({ ...pose, phase: walker.phase, moving: walker.moving, jog: walker.jog, camera: look ? cameraHand.pose : hold }, time);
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
    press() { return cameraHand.press(); },
    get view() { return { visit, won, look, near: !!encounter?.near, caught: [...caught], turn, shade: shade.level, through: sea.through,
      wait, raising: !!shot, ready }; },
    dispose() {
      cameraHand.dispose();
      for (const node of [dark, aim, button, tag, three, signal, light]) node.remove();
      point(null);
    },
  };
}
