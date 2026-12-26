// Today's sea on the page: the deck's button, grandpa's radio, the camera in the sea and the notebook's page.
// The rules are in reef-today.mjs. The camera is the one chapters three and four use: stopped beside the
// subject the captain raises it, the frame comes up, and the one button takes the picture.
// This file only declares; reef-chapters.mjs makes the helper once the chapter helpers exist.
import {
  todayStore, todayGuide, todayOpen, todayWords, todayTalk, todayGlad, dayOf, dayWords, offer, hear, putAway, missed, guessedWrong,
  finish, working, kindOf, riddleOf, riddles, captionOf, doneLine, tagFor,
  LION_SHOW, newShow, stepShow, showShot, showDrawn,
  DEN_SHOT, denMouth, newDen, stepDen, denShot, denHeard, denFace, RIDDLE_SHOT, riddleShot, faceSides,
} from "./reef-today.mjs?v=kid48";
import { lionfishLean } from "./reef-lionfish.mjs?v=kid48";
import { GROUPER_ID } from "./reef-grouper.mjs?v=kid48";
import { reefSpecies as species } from "./reef-species.mjs?v=kid48";
import { reefSizes } from "./reef-size.mjs?v=kid48";
import { layBlow } from "./kid-brace.mjs?v=kid48";
import { cameraModel } from "./reef-restore-work.mjs?v=kid48";
import { DWELL, dwellStep, HELD, stayStep, SHOT, shotStand, wayRound, glideStep } from "./reef-restore-hands.mjs?v=kid48";
import { safeRestoreMove } from "./reef-restore-state.mjs?v=kid48";
import { faceSubject } from "./reef-compare.mjs?v=kid48";
import { portraits } from "./reef-lines.mjs?v=kid48";
import { sea, hunt, tips, chapters } from "./reef-state.mjs?v=kid48";
import { recordStorage } from "./reef-record.mjs?v=kid48";
import { $, talk, enableTap, audio, say, dist } from "./reef-page.mjs?v=kid48";
import { clearInput, showIntro, measureIntro, pause, holdGame, releaseGame } from "./reef-screen.mjs?v=kid48";
import { flashPhoto, sameWater } from "./reef-collect.mjs?v=kid48";
import { chapterRadio } from "./reef-cues.mjs?v=kid48";
import { refreshGuide } from "./reef-task.mjs?v=kid48";

function loadStyles() {
  for (const name of ["reef-restore.css", "reef-today.css"]) {
    if (document.querySelector('link[href^="' + name + '"]')) continue;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = name + "?v=kid48";
    document.head.append(css);
  }
}
const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
};
const still = player => Object.assign(player, { vx: 0, vz: 0, turn: 0, cruise: 0, driveX: 0, driveZ: 0, yaw: 0 });

export function createToday() {
  loadStyles();
  const store = todayStore(recordStorage), hud = $("hud");
  let state = store.read();
  const facts = () => ({ record: sea.record, note: chapters.compare?.progress, restore: chapters.restore?.progress });
  const open = () => todayOpen(facts());
  const save = next => { state = store.save(next); };

  // ---- The deck: one button beside the other calls ----
  const door = make("button", "quiet chapter-note-button deck-call today-door");
  door.type = "button";
  door.id = "today-call";
  door.hidden = true;
  const doorName = make("span"), badge = make("i", "", todayWords.fresh);
  door.append(doorName, badge);
  enableTap(door);
  // Right under the dive's own button.
  $("intro-actions").querySelector(".mode-actions").after(door);
  function sync() {
    const given = sea.world && open() ? offer(state, dayOf(), sea.record) : null;
    door.hidden = !given;
    if (!given) return;
    const name = given.kind === "more" ? todayWords.more : given.kind === "resume" ? todayWords.resume : todayWords.door;
    if (doorName.textContent !== name) doorName.textContent = name;
    badge.hidden = given.kind !== "new";
  }

  // ---- Grandpa's radio ----
  function scene(subject) {
    const kind = kindOf(subject);
    return { left: portraits.kid, right: portraits.grandpa, lines: kind === "riddle" ? todayTalk.riddle(riddles[riddleOf(subject)]) : todayTalk[kind] };
  }
  // Heard: the request is in hand from now on. Nothing is kept before this.
  function tell(done) {
    state = store.read();
    const given = open() ? offer(state, dayOf(), sea.record) : null;
    if (!given) return done();
    talk(scene(given.subject), () => {
      save(hear(store.read(), dayOf(), sea.record));
      sync();
      done();
    });
  }
  // From the strip or the deck's button, on the boat or in the water. The boat stays where the captain left it.
  function listen(afterTalk) {
    if (!sea.world || $("talk").open || hunt.duel) return;
    if (sea.stage === "ready") {
      showIntro(false);
      tell(() => {
        showIntro(true);
        measureIntro();
        refreshGuide(true);
        $("start").focus({ preventScroll: true, focusVisible: false });
      });
    } else if (sea.stage === "result") tell(() => refreshGuide(true));
    else if (["deck", "diving", "choice"].includes(sea.stage)) {
      pause();
      if (sea.stage !== "rest") return;
      $("rest").hidden = true;
      tell(afterTalk);
    }
  }
  door.onclick = () => listen();
  // Under the thumb the deck's calls step down, on phones that do not say so themselves.
  for (const call of $("intro-actions").querySelectorAll(".deck-call")) {
    call.addEventListener("pointerdown", () => call.classList.add("pressed"));
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) call.addEventListener(type, () => call.classList.remove("pressed"));
  }

  // ---- The camera in the sea ----
  // The line and the frame are chapter four's, under names of their own (reef-restore.css).
  const status = make("div", "today-status");
  status.id = "today-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  hud.querySelector(".bottom-ui").prepend(status);
  const finder = make("div", "today-finder");
  finder.id = "today-finder";
  finder.hidden = true;
  finder.setAttribute("aria-hidden", "true");
  const print = make("figure"), printed = new Image(), says = make("figcaption");
  print.id = "today-print";
  print.hidden = true;
  print.setAttribute("role", "status");
  printed.alt = "";
  print.append(printed, says);
  hud.append(finder, print);
  // Two pictures of one subject: the captain chooses which stays in the notebook.
  const swap = make("section", "sheet today-swap"), swapOld = new Image(), swapNew = new Image();
  swap.id = "today-swap";
  swap.hidden = true;
  swap.setAttribute("aria-labelledby", "today-swap-title");
  const swapTitle = make("h2", "", todayWords.swap.ask), swapRow = make("div", "today-pair");
  swapTitle.id = "today-swap-title";
  for (const [image, words] of [[swapOld, todayWords.swap.old], [swapNew, todayWords.swap.fresh]]) {
    const card = make("figure");
    image.alt = "";
    card.append(image, make("figcaption", "", words));
    swapRow.append(card);
  }
  const swapYes = make("button", "primary", todayWords.swap.yes), swapNo = make("button", "quiet", todayWords.swap.no);
  swapYes.type = swapNo.type = "button";
  swapYes.id = "today-swap-yes";
  swapNo.id = "today-swap-no";
  enableTap(swapYes);
  enableTap(swapNo);
  const swapChoice = make("div", "today-choice");
  swapChoice.append(swapYes, swapNo);
  swap.append(swapTitle, swapRow, swapChoice);
  $("rest").after(swap);

  let lens = null, palms = null;
  // `aim`: the camera is up. age: for how long. mute: seconds the button is put away after a press.
  //   path, pace: the way to where he takes the picture from; settled: he is there.
  // `dwell`, `stay`: how long the captain has been stopped beside the subject. `cool`: seconds the camera stays down.
  let aim = null, dwell = 0, stay = null, said = "", saidUntil = -Infinity, clock = 0, printLeft = 0, subject = null, beside = false, cool = 0;
  // The fish this request has taken over: the lionfish and its show, the grouper and its den.
  // `counted`: shows and faces already counted as misses. `enter`, `leave`: the grouper on its way in, and out again.
  let lionFish = null, show = null, counted = 0;
  let denFish = null, den = newDen(), denEnter = null, denLeave = false, denTurn = 0;
  // `framed`: the fish the riddle's frame is on. `passed`: one photographed that was not the answer; the camera
  // leaves it alone until the captain has swum off.
  let framed = null, passed = null, radioAt = -Infinity;
  const world = () => sea.world;
  const flat = p => world().onRadarPlane(p, sea.player.y);
  const inSea = () => sea.stage === "diving" && !sea.locked && !hunt.opponent;
  function palmsNow() {
    const marks = world().captain.equipment?.palms;
    if (!marks) return null;
    palms ??= [new (world().T.Vector3)(), new (world().T.Vector3)()];
    marks.forEach((mark, i) => mark.getWorldPosition(palms[i]));
    return palms[0].add(palms[1]).multiplyScalar(.5);
  }
  function lower() {
    aim = null;
    dwell = 0;
    stay = null;
    framed = null;
    finder.hidden = true;
    if (lens) lens.visible = false;
  }
  function tellLine(text, seconds = 2.4) {
    said = text;
    saidUntil = clock + seconds;
  }
  const saidNow = () => clock < saidUntil ? said : "";
  // The frame the camera lays over the sea, `size` metres across on the sea's own scale.
  function frameAt(spot, size, ready) {
    const at = world().project(spot), scale = Math.abs(world().project({ ...spot, x: spot.x + 1 }).x - at.x);
    finder.hidden = false;
    finder.classList.toggle("ready", ready);
    finder.style.width = finder.style.height = Math.min(hud.clientWidth - 24, size * scale) + "px";
    finder.style.transform = `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`;
  }
  // The picture holds the fish of the request and no other; `opening` as in reef-world.mjs (compareFrame).
  const picture = (spot, halfWidth, fish, opening = 0) => {
    try { return world().compareFrame({ x: spot.x, y: spot.y, z: spot.z }, opening, { halfWidth, alone: fish, extraHidden: lens ? [lens] : [] }); } catch { return null; }
  };
  function showPrint(photo, day, done) {
    if (!photo) return;
    printed.src = photo;
    says.textContent = dayWords(day) + " · " + captionOf(done);
    print.hidden = false;
    printLeft = 4;
  }
  // The request is done: the page in the notebook, grandpa's glad line. `kept`: the old picture stays.
  function paste(done, photo, glad, kept) {
    const day = dayOf();
    save(finish(store.read(), day, kept));
    if (photo && !kept) store.photo(done, photo);
    chapterRadio(glad);
    say(doneLine(done) + " " + (kept ? todayWords.swap.kept : todayWords.pasted), 4);
    tips.noticeUntil = tips.tipUntil;
    showPrint(kept ? store.photo(done) : photo, state.pages.find(page => page.subject === done)?.day ?? day, done);
    sync();
    refreshGuide(true);
  }
  // The picture is in. A page that has one already: the captain chooses between the two.
  function taken(photo, glad) {
    const done = subject, old = state.pages.some(page => page.subject === done) ? store.photo(done) : null;
    flashPhoto();
    audio.cue("secured");
    lower();
    if (!old || !photo || !holdGame()) return paste(done, photo, glad, false);
    swapOld.src = old;
    swapNew.src = photo;
    swap.hidden = false;
    const choose = kept => () => {
      swap.hidden = true;
      swapYes.onclick = swapNo.onclick = null;
      releaseGame();
      paste(done, photo, glad, kept);
    };
    swapYes.onclick = choose(false);
    swapNo.onclick = choose(true);
    swapYes.focus({ preventScroll: true, focusVisible: false });
  }
  function miss(line) {
    save(missed(store.read()));
    if (line) tellLine(line);
  }
  const soft = () => audio.tone?.(300, 260, .12, .05);
  // One press of the one button, or nothing. The button is the camera of chapter three, lent as to chapter four.
  // A thumb is heard twice, going down and coming up: after a press the button is put away for a moment.
  function pressed(spot, dt) {
    if (aim.mute > 0) return void (aim.mute -= dt);
    const met = chapters.compare.borrow(world(), sea.player, dt, [spot], "", SHOT.frame, 0, clearInput, { edge: false, tag: 0, near: 14, leave: 14 });
    if (!met.turning && !met.taken) return false;
    aim.mute = .45;
    return true;
  }
  const rockAt = spot => {
    const p = { x: spot.x, z: spot.z, y: sea.player.y };
    safeRestoreMove(p, 0, 0);
    return Math.hypot(p.x - spot.x, p.z - spot.z) > .02;
  };
  // Whether a frame of that half width there on the screen would lie under a button, the chart or
  // any other part of the page laid over the sea, or off the screen (as chapter four asks: reef-restore-work.mjs).
  function covered(x, y, half) {
    const wide = hud.clientWidth, tall = hud.clientHeight;
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      const px = x + dx * half, py = y + dy * half;
      if (px < 4 || py < 4 || px > wide - 4 || py > tall - 4) return true;
      const stack = document.elementsFromPoint(px, py), water = stack.findIndex(node => node.tagName === "CANVAS");
      if (stack.slice(0, Math.max(water, 0)).some(node => node !== finder)) return true;
    }
    return false;
  }
  // Where he takes the picture from: where he is, if the frame stays clear of him there; else `reach`
  // from the subject on the side he came from, and never to the south of it, where he would lie over it.
  // The view goes with him, so the frame must come to lie on open sea, not under the chart or off the screen.
  function standAt(spot, fish, reach, most, size) {
    const player = sea.player, away = dist(player, fish), bearing = Math.atan2(player.x - fish.x, fish.z - player.z);
    const seen = world().project(spot), me = world().project(player), half = size * Math.abs(world().project({ ...spot, x: spot.x + 1 }).x - seen.x) / 2;
    const under = at => {
      const there = world().project({ x: at.x, y: player.y, z: at.z });
      return covered(seen.x - (there.x - me.x), seen.y - (there.y - me.y), half);
    };
    if (away >= reach - .1 && away <= most && Math.abs(bearing) <= Math.PI - SHOT.south && !under(player)) return null;
    const stand = shotStand(fish, player, at => rockAt(at) || under(at), Math.min(most, Math.max(reach, away)));
    return wayRound(player, stand, fish, 1.9);
  }
  // Stopped beside the subject the camera comes up; swum off it goes down.
  // `reach`, `most`: how far from the subject he takes the picture; he is moved there, gently.
  // `size`: the side of the frame. `side` false: he stays where he stopped.
  function raise(spot, near, leave, dt, { reach = SHOT.near, most = near, may = true, size = SHOT.frame, side = true } = {}) {
    const player = sea.player, fish = flat(spot), away = dist(player, fish);
    beside = away < (aim ? leave : near);
    if (aim && (!beside || player.driving || !may)) lower();
    if (!aim) {
      dwell = dwellStep(dwell, beside && may && cool <= 0 && !player.driving, dt);
      stay = beside && may && cool <= 0 ? stayStep(stay, player, dt) : null;
      if (dwell >= DWELL || stay?.t >= HELD) {
        clearInput();
        const path = side ? standAt(spot, fish, reach, most, size) : null;
        aim = { age: 0, mute: 0, path, pace: { v: 0, age: 0 }, settled: !path };
        dwell = 0;
        stay = null;
      }
    }
    if (!aim) return false;
    aim.age += dt;
    if (!aim.settled) aim.settled = !glideStep(player, aim.path, dt, aim.pace, (p, dx, dz) => safeRestoreMove(p, dx, dz));
    still(player);
    player.heading = faceSubject(player.heading, player, fish, 1 - Math.exp(-dt * 9));
    return true;
  }

  // ---- The lionfish ----
  function takeLion(turn) {
    const all = world().animals.filter(f => f.lionfish && !f.caught);
    lionFish = all[newShow(turn).place.of] ?? all[0] ?? null;
    if (!lionFish) return;
    show = newShow(turn, lionFish.lionfish.position);
    counted = 0;
  }
  function freeLion() {
    lionFish = show = null;
  }
  function driveLion(f, dt) {
    const lion = f.lionfish, player = sea.player, here = inSea() && sameWater(f.node.position);
    show = stepShow(show, here ? { x: player.x, z: player.z, pace: player.pace ?? 0, settled: !aim || aim.settled } : null, dt, working(state)?.misses ?? 0);
    const { position, ...drawn } = showDrawn(show);
    Object.assign(lion.position, position);
    Object.assign(lion, drawn);
    f.node.position.copy(lion.position);
    f.node.rotation.y = f.heading = position.heading;
    f.node.rotation.x = lionfishLean(lion);
    f.lionBusy = true;
  }
  function lionFrame(now, dt) {
    if (!lionFish || !show) return lower();
    const spot = lionFish.node.position, words = todayWords.lion;
    // Fans that opened and folded again with no picture: the next ones stay open longer.
    if (show.shows > counted) {
      counted = show.shows;
      miss(aim ? words.folded : "");
    }
    const kind = showShot(show.amount), hidden = show.mode === "hide" || show.mode === "back";
    const up = raise(spot, LION_SHOW.near, LION_SHOW.leave, dt, { reach: LION_SHOW.stand[0], most: LION_SHOW.stand[1] + .5, size: LION_SHOW.frame });
    const line = hidden ? (show.mode === "hide" ? words.hide : words.back) : kind === "hit" ? (up ? words.open : words.stop)
      : kind === "half" ? words.half : words.calm;
    const away = dist(sea.player, spot);
    status.textContent = (hidden ? "" : saidNow()) || (up || away < LION_SHOW.seen + 1 ? line : away < 16 ? words.far : "");
    if (!up) return;
    frameAt({ x: spot.x, y: spot.y + .15, z: spot.z }, LION_SHOW.frame, kind === "hit" && !hidden);
    if (!pressed(spot, dt)) return;
    if (kind === "hit" && !hidden) return taken(picture(spot, 1.9, lionFish), todayGlad.lionfish);
    soft();
    if (kind === "half" && !hidden) {
      // No harm done: grandpa says what the picture still wants.
      if (clock - radioAt > 3) chapterRadio(todayGlad.half);
      radioAt = clock;
      miss(words.half);
    } else tellLine(hidden ? words.hide : words.folded);
  }

  // ---- The grouper ----
  function takeDen(f, turn) {
    const g = f.grouper;
    denFish = f;
    den = newDen();
    denTurn = turn;
    denLeave = false;
    counted = 0;
    const home = denFace(0, 0, turn), far = Math.hypot(g.x - home.x, g.z - home.z);
    denEnter = far > .3 ? { from: { x: g.x, y: g.y, z: g.z, heading: g.heading }, t: 0, time: Math.max(.5, far / 3) } : null;
  }
  function driveDen(f, dt) {
    const g = f.grouper, player = sea.player, now = working(state);
    const here = inSea() && sameWater(denSpot());
    let face;
    if (denEnter) {
      // Home first, from wherever it was.
      denEnter.t += dt;
      const k = Math.min(1, denEnter.t / denEnter.time), u = k * k * (3 - 2 * k), to = denFace(0, clock, denTurn), from = denEnter.from;
      face = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, z: from.z + (to.z - from.z) * u, heading: from.heading * (1 - u) };
      if (k >= 1) denEnter = null;
    } else {
      if (denLeave) den = { ...den, mode: "out", out: Math.min(1, den.out + dt / DEN_SHOT.out) };
      else den = stepDen(den, here ? dist(player, denMouth) : Infinity, !player.driving && (!aim || aim.settled), dt, denTurn, now?.misses ?? 0);
      face = denFace(den.out, clock, denTurn);
    }
    Object.assign(g, { x: face.x, y: face.y, z: face.z, heading: face.heading });
    f.heading = face.heading;
    f.fleeLeft = 0;
    layBlow(f.node, f.baseScale, face, face.heading, {}, reefSizes[GROUPER_ID]);
    f.den = { elapsed: 1, hidden: !denEnter && den.out < .03, today: true };
    f.lionBusy = true;
    if (denLeave && den.out >= 1) {
      // Its own rules again, from the mouth of the den (reef.mjs: stepDen).
      f.chased = true;
      f.lionBusy = false;
      denFish = null;
    }
  }
  const denSpot = () => ({ ...denFace(DEN_SHOT.shown, 0, denTurn) });
  function denFrame(now, dt) {
    if (!denFish || denEnter) return lower();
    const player = sea.player, words = todayWords.den, away = dist(player, denMouth), spot = denSpot();
    // A face that went in again with no picture: the next one stays out longer.
    if (den.lost > counted) {
      counted = den.lost;
      miss(words.gone);
    }
    const band = away >= DEN_SHOT.close && away <= DEN_SHOT.far;
    const up = raise(spot, DEN_SHOT.far, DEN_SHOT.far + .4, dt, { may: away >= DEN_SHOT.close, side: false });
    const shot = denShot(den);
    status.textContent = away < DEN_SHOT.close ? words.close : saidNow() || (!band ? (away < 18 ? words.far : "") : !up ? words.still
      : shot === "hit" ? words.out : shot === "nose" ? words.nose : words.wait);
    if (!up) return;
    frameAt({ x: spot.x, y: spot.y + .1, z: spot.z }, DEN_SHOT.frame, shot === "hit");
    if (!pressed(spot, dt)) return;
    if (shot === "hit") return taken(picture({ x: spot.x, y: spot.y + .2, z: spot.z }, 2.1, denFish), todayGlad.grouper);
    soft();
    // Too soon: it heard the shutter. The wait begins again.
    den = denHeard(den);
    if (shot === "nose") miss(words.nose);
    else if (den.mode !== "out") tellLine(words.early);
  }

  // ---- The riddle ----
  function riddleFrame(now, dt) {
    const player = sea.player, words = todayWords.riddle;
    if (passed && (passed.caught || dist(player, flat(passed.node.position)) > RIDDLE_SHOT.leave + .5)) passed = null;
    if (!framed || framed.caught || framed.den?.hidden) {
      // The fish he is turned to: the one nearest the water just ahead of him, of those beside him.
      framed = null;
      const ahead = { x: player.x + Math.sin(player.heading) * RIDDLE_SHOT.ahead, z: player.z - Math.cos(player.heading) * RIDDLE_SHOT.ahead };
      let best = Infinity;
      for (const f of world().animals) {
        if (f === passed || f.caught || f.den?.hidden || !f.node.visible || !sameWater(f.node.position)) continue;
        const at = flat(f.node.position), away = dist(ahead, at);
        if (dist(player, at) < RIDDLE_SHOT.near && away < best) {
          best = away;
          framed = f;
        }
      }
    }
    if (!framed) {
      lower();
      beside = false;
      status.textContent = saidNow();
      return;
    }
    const fish = framed, spot = fish.node.position;
    const up = raise(spot, RIDDLE_SHOT.near, RIDDLE_SHOT.leave, dt, { reach: SHOT.near, most: RIDDLE_SHOT.near, size: RIDDLE_SHOT.frame });
    status.textContent = saidNow() || (up ? words.aim : cool > 0 ? "" : words.stop);
    if (!up) {
      // Not held yet: the nearest fish may be another one in a moment.
      framed = null;
      return;
    }
    framed = fish;
    frameAt({ x: spot.x, y: spot.y + .1, z: spot.z }, RIDDLE_SHOT.frame, true);
    if (!pressed(spot, dt)) return;
    const riddle = riddles[riddleOf(now.subject)];
    if (riddleShot(now.subject, fish.s) === "hit") return taken(picture(spot, 1.9, fish, faceSides(fish.heading)), todayGlad.riddle(species[riddle.s].name));
    // Another fish: no harm done, and grandpa says the clue once more.
    flashPhoto();
    audio.cue("shot");
    save(guessedWrong(store.read()));
    chapterRadio(todayGlad.wrong(riddle, state.open?.wrong ?? 0));
    passed = fish;
    lower();
    cool = 1;
    refreshGuide(true);
  }

  function frame(dt) {
    clock += dt;
    cool = Math.max(0, cool - dt);
    if (printLeft > 0 && (printLeft -= dt) <= 0) print.hidden = true;
    const now = open() ? working(state) : null, player = sea.player, kind = now ? kindOf(now.subject) : null;
    subject = now?.subject ?? null;
    // The fish of the request are the request's own for as long as it is in hand.
    if (kind === "lionfish") {
      if (!lionFish || lionFish.caught) takeLion(now.turn);
    } else if (lionFish) freeLion();
    if (kind === "grouper") {
      const f = denFish ?? world().animals.find(a => a.grouper && !a.caught && a !== hunt.opponent && a !== hunt.tracked);
      if (f && (!denFish || denLeave)) takeDen(f, now.turn);
    } else if (denFish) denLeave = true;
    const diving = sea.stage === "diving" && sameWater(player) && !sea.locked;
    const occupied = !!hunt.duel || sea.homeDwell > 0 || tips.routeShown || !!chapters.chapterChase?.active || sea.outing.full;
    if (!now || !diving || occupied || !chapters.compare) {
      lower();
      beside = false;
      status.hidden = true;
      return;
    }
    if (kind === "lionfish") lionFrame(now, dt);
    else if (kind === "grouper") denFrame(now, dt);
    else riddleFrame(now, dt);
    // The camera in his hands while it is up.
    if (aim) {
      lens ??= (() => { const model = cameraModel(world().T); world().scene.add(model); return model; })();
      const at = palmsNow();
      lens.visible = !!at;
      if (at) {
        lens.position.set(at.x, at.y + .06, at.z);
        lens.rotation.y = -player.heading;
      }
    }
    const quiet = sea.time < Math.max(tips.edgeUntil, tips.noticeUntil, tips.radioUntil);
    status.hidden = !status.textContent || (quiet && !aim && !saidNow());
  }

  // ---- The notebook's page ----
  function pages() {
    if (!open() && !state.pages.length) return [];
    const section = make("section", "today-note"), title = make("h2", "", todayWords.title);
    section.append(title);
    if (!state.pages.length) section.append(make("p", "today-empty", todayWords.empty));
    const row = make("div", "today-photos");
    for (const page of [...state.pages].reverse()) {
      const card = make("figure"), picture = store.photo(page.subject);
      if (picture) {
        const image = new Image();
        image.alt = "";
        image.src = picture;
        card.append(image);
      }
      card.append(make("figcaption", "", dayWords(page.day) + " · " + captionOf(page.subject)));
      row.append(card);
    }
    if (state.pages.length) section.append(row);
    return [section];
  }

  return {
    sync, listen, frame, pages,
    // What reef-guide.mjs turns into the strip's task, or null.
    // The strip asks five times a second; the deck's button keeps step with it.
    get guide() {
      if (!sea.world) return null;
      sync();
      return todayGuide(state, dayOf(), facts());
    },
    // The strip's × puts the request aside. The deck's button brings it back.
    putAway() {
      save(putAway(store.read()));
      lower();
      sync();
    },
    // Where the strip's arrow and the chart point, or null (a riddle is for the captain to work out).
    aim() {
      const now = working(state);
      if (!now || !sea.world) return null;
      const kind = kindOf(now.subject);
      if (kind === "lionfish") {
        const p = show ?? newShow(now.turn).place;
        return { kind: "point", x: p.x, z: p.z, reach: LION_SHOW.seen };
      }
      if (kind === "grouper") return { kind: "point", x: denMouth.x, z: denMouth.z + (DEN_SHOT.close + DEN_SHOT.far) / 2, reach: (DEN_SHOT.far - DEN_SHOT.close) / 2 };
      return null;
    },
    // The camera is up: the captain is drawn holding it.
    get aiming() { return !!aim; },
    // No fish is followed while he stands with the camera or waits beside the subject.
    get busy() { return !!aim || (beside && dwell > 0); },
    // The fish of the request in hand are not collected: they are there for their picture.
    // True when this frame's place and pose of `f` are the request's (reef.mjs: updateAnimals).
    controls(f, dt) {
      if (f === lionFish) driveLion(f, dt);
      else if (f === denFish) driveDen(f, dt);
      else return false;
      return true;
    },
    // Nor is the other lionfish, while one of them is asked for.
    keeps(f) { return f === denFish || (!!lionFish && !!f.lionfish); },
    // The name a fish wears in the sea, when it is not its own.
    tag(s) { return tagFor(state, s); },
    get debug() {
      return { state, aim: aim && { age: aim.age, settled: aim.settled }, dwell, beside, subject, den: { ...den }, show: show && { ...show },
        framed: framed?.s ?? null, status: status.hidden ? null : status.textContent };
    },
  };
}
