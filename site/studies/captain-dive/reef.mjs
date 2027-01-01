import { afterKeyPress } from "./button.mjs?v=kid75";
// The dive of chapters 1 to 4: the frame loop, the residents' movement, input and start-up.
// The rest lives in the reef-*.mjs files below. reef-page.mjs builds what the page holds once, and it must
// stay ahead of the other files of the dive in this list: they only declare, and it runs.
import { bareRocks } from "./reef-compare.mjs?v=kid75";
import { opening, portraits } from "./reef-lines.mjs?v=kid75";
import { needsOpening, remember } from "./reef-talk.mjs?v=kid75";
import { createChapterChase, refuges } from "./reef-chase.mjs?v=kid75";
import { edgeContact } from "./reef-edge.mjs?v=kid75";
import { dartObservation, habitRoom, trimDart, showFishHabit } from "./reef-habit-cues.mjs?v=kid75";
import { reefSizes } from "./reef-size.mjs?v=kid75";
import { stepGurnard } from "./reef-gurnard.mjs?v=kid75";
import { stepStingray } from "./reef-stingray.mjs?v=kid75";
import { stepCatshark } from "./reef-catshark.mjs?v=kid75";
import { stepLionfish, lionfishLean, newArrival, arrivalLine } from "./reef-lionfish.mjs?v=kid75";
import { GROUPER_ID, berthGrouper, denDoor, denLane, denView, minded, releaseGrouper, stepGrouper } from "./reef-grouper.mjs?v=kid75";
import { createGuard, laneAhead } from "./reef-guard.mjs?v=kid75";
import { BRACE, brace, createSplash, grip, layBlow, stepBrace } from "./kid-brace.mjs?v=kid75";
import { followGroup } from "./reef-companions.mjs?v=kid75";
import { AIM, stickMode, steerFine, swimGain } from "./reef-aim.mjs?v=kid75";
import { STICK_RANGE, ACTION_RANGE, stickAxes, nearWand } from "./reef-controls.mjs?v=kid75";
import { clamp } from "./rules.mjs?v=kid75";
import { reefSpecies as species } from "./reef-species.mjs?v=kid75";
import { mountYearDeck, seasonalBerth, seasonalFrame, seasonalWater, syncYearDeck, yearAction, yearOnDeck } from "./reef-year-play.mjs?v=kid75";
import { SEASON } from "./reef-season.mjs?v=kid75";
import { openHomecomingEncounter, seeHomecomingEncounter } from "./reef-homecoming.mjs?v=kid75";
import {
  HOME, BOAT, CAPTAIN, RETURN, smooth, newSwimmer, onDeck, jumpPlace, swimFromBoat, upRope, diveAgain, DIP_SECONDS, ropeAscent,
  boardPlace, underwater, returnDwell, riseSeconds, RANGE, blend, deltaAngle, FOLLOW_TRACK, DUEL, DUEL_REACH, DUEL_HALF_ANGLES,
  DUEL_SEARCH_ANGLE, rockBlocksTrack, pufferPlace, chaseShare, refugePull, clearingOffset, inTrackRange, newPatrol, lapAt, fishPlace,
  shyFish, fishClear, clearResident,
} from "./reef-motion.mjs?v=kid75";
import { story, needsGift, showMemo, showRadio, MEMO_SECONDS, EDGE_SECONDS, LARGE, forestSwim } from "./reef-story.mjs?v=kid75";
import { PageLifecycle } from "../faceted-habitat/page-lifecycle.mjs?v=kid75";
import { sea, hunt, chapters, tips, hand, task, gift } from "./reef-state.mjs?v=kid75";
import {
  habitsTrial, query, readRecord, saveRecord, chapter, sessionOnly, resumeBerth, chapterMode, restoreTrial, startMemo, restorePlan,
} from "./reef-record.mjs?v=kid75";
import {
  bottom, audio, dist, entry, cover, $, talk, terrain, cliffs, boatRoute, waterPose, canvas, enableTap, calls, keys, stick,
  routeDepth, guideBuoy, guideMemo, chart, ui, steering, holdButton, over, lostMessage, say,
} from "./reef-page.mjs?v=kid75";
import {
  layoutCover, closeCover, showIntro, dressPage, clearInput, SEAL_SECONDS, GIFT_SEAL_SECONDS, draw, placeStick, pause, resume,
  measureIntro, failure, releaseGame,
} from "./reef-screen.mjs?v=kid75";
import {
  sameWater, canMeet, missed, isHoldDuel, capture, nearestFish, runsFast, lionBeside, gurnardBeside, updateCount, updateDuel, settleSwell, updateTracking,
  trackThreshold, flashPhoto, leavesDuel, endDuel, offerBait,
} from "./reef-collect.mjs?v=kid75";
import { firstTurnTip, cues, chapterPriority, chapterRadio } from "./reef-cues.mjs?v=kid75";
import { refreshGuide, tankClosed } from "./reef-task.mjs?v=kid75";
import {
  giftDue, beginGift, readyOnDeck, chooseSurface, waitingPlace, showSurfaceChoice, start, meetAgain, boardFromSea, finish,
} from "./reef-trip.mjs?v=kid75";
import { loadChapter, syncChapterButtons } from "./reef-chapters.mjs?v=kid75";

// The grouper has run into the captain, at its den or in the chase: the
// captain is thrown back, and the sea answers with sound, sand and bubbles.
function bump(hit, heading, depth) {
  brace(sea.player, hit, heading);
  const full = hit.kind === "front", force = .6 + .4 * hit.power;
  // Brushed past, with nobody braced: the water only stirs.
  if (hit.kind === "brush") return void sea.splash?.burst({ x: hit.x, y: depth, z: hit.z }, bottom(hit.x, hit.z), hit.nx, hit.nz, .4, false);
  audio.cue("impact");
  try { navigator.vibrate?.(full ? [26, 38, 16] : 14); } catch { /* optional haptics */ }
  // The helmet's own bubbles slosh, as they do at the edge of the sea, without the warning light.
  sea.edgeHit = { start: sea.time, alert: false, dent: (full ? .3 : .15) * force, count: full ? 6 : 3, light: 0 };
  // Braced with the feet on the sand, the captain is pushed back through it.
  const ground = bottom(sea.player.x, sea.player.z), feet = sea.player.guard?.on && sea.player.y - ground < 1.7 ? { x: sea.player.x, z: sea.player.z, floor: ground } : null;
  sea.splash?.burst({ x: hit.x, y: depth, z: hit.z }, bottom(hit.x, hit.z), hit.nx, hit.nz, hit.power, full, feet);
  if (full) {
    sea.hitStop = BRACE.stop;
    sea.hitWait = BRACE.wait;
  }
}
// The grouper in front of its den: the rules are in reef-grouper.mjs.
function stepDen(f, dt) {
  const g = f.grouper;
  if (f.chased) {
    // Back from the chase: home from wherever that left it.
    f.chased = false;
    releaseGrouper(g, f.node.position, f.heading, null, true);
  }
  const chaseStart = refuges[0];
  f.fleeLeft = Math.max(0, f.fleeLeft - dt);
  const here = sea.stage === "diving" && !sea.locked && !hunt.opponent && sameWater(g) ? sea.player : null;
  // The chase of the third chapter begins at the den: until then it waits there.
  const berth = chapters.chapterChase && chapters.compare?.memo === 3 ? chaseStart : null;
  if (berth) berthGrouper(g, berth, dt, dist(sea.player, berth) < 19);
  const event = berth ? null : stepGrouper(g, f.e, here, dt, !!here && canMeet(f.s));
  f.den = denView(g);
  // About to run or running: the button to stand in its way, and the way itself as light in the water.
  if (here && !berth && canMeet(f.s) && minded(g)) {
    const way = denLane(g, f.e, sea.player);
    sea.guard?.watch(g, laneAhead(way, g), denDoor, g.laneRun, !!way);
  }
  f.heading = g.heading;
  // The tail beats with what it is doing.
  f.patrol.kick = (g.beat - 1) / 1.5;
  layBlow(f.node, f.baseScale, g, g.heading, g, reefSizes[GROUPER_ID]);
  if (event === "missed") missed(f);
  else if (event?.hit) bump(event.hit, g.heading, g.y);
}
// Leave room for the lighthouse above the boat and the chapter title below it.
function frameJejuShore() {
  const dialog = $("talk");
  if (!dialog.open || dialog.dataset.shot !== "shore" || sea.stage !== "ready") return;
  const { width, height } = canvas.getBoundingClientRect();
  const room = dialog.querySelector(".talk-label").getBoundingClientRect().top;
  if (!width || !height || room <= 0) return;
  const zoom = Math.min(1.05, 1.9 * width / height, 2 * room / height);
  sea.world.follow(sea.player, 0, true, {
    width, height, zoom, weight: 1, dx: 0, dy: room * .60 - height / 2,
  });
}

// Fetch and decode during world loading, before the first line can be opened.
const artReady = Promise.all(Object.values(portraits).flatMap(({ name, ...poses }) =>
  Object.values(poses).map(src => {
    const image = new Image();
    image.src = src + "?v=kid75";
    return image.decode().catch(() => {}); // Text and both buttons still work offline.
  })));
if (entry.cover && !(habitsTrial && query.has("deck"))) {
  cover.hidden = false;
  $("reef").inert = true;
  $("entry-sea").src = "entry-sea.webp?v=kid75";
  $("entry-title").src = "entry-title.webp?v=kid75";
  layoutCover();
  const observer = new ResizeObserver(layoutCover);
  observer.observe(cover);
  $("embark").onclick = async () => {
    $("embark").classList.add("leaving");
    $("embark").disabled = true;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const fade = cover.animate([{opacity: 1}, {opacity: 0}], { duration: 500, easing: "ease-in-out" });
      await fade.finished;
    }
    observer.disconnect();
    closeCover();
    if (sea.stage !== "ready") return;
    sea.record = readRecord();
    if (yearOnDeck()) readyOnDeck();
    else if (giftDue() || needsGift(sea.record)) beginGift("ready");
    else if (needsOpening(sea.record)) {
      showIntro(false);
      const shore = new ResizeObserver(frameJejuShore);
      shore.observe(canvas);
      const practice = window.captainPractice?.records;
      if (practice) practice.embarked = true;
      const range = practice?.openingRange;
      talk(range ? { ...opening, lines: opening.lines.slice(...range) } : opening, () => {
        shore.disconnect();
        saveRecord(remember(readRecord(), "opening"));
        readyOnDeck();
      }, index => {
        if (index === 0) requestAnimationFrame(frameJejuShore);
      });
    } else readyOnDeck();
  };
}
document.documentElement.classList.remove("entry-loading");
dressPage();
$("again").textContent = "다시 잠수하기";
function moveAside(f, place, dt) {
  // Judge the clearing as it looks on screen, where deeper fish appear lower.
  let x = 0, z = 0;
  if (hunt.opponent) {
    const center = { x: hunt.opponent.duelX + hunt.opponent.refuge.x * 0.5, z: hunt.opponent.duelZ + hunt.opponent.refuge.z * 0.5 };
    const seen = sea.world.onRadarPlane(place, hunt.opponent.duelY);
    const home = sea.world.onRadarPlane({ x: f.e.x, y: place.y, z: f.e.z }, hunt.opponent.duelY);
    ({ x, z } = clearingOffset(seen, home, center));
  }
  f.dodge.x += (x - f.dodge.x) * blend(4, dt);
  f.dodge.z += (z - f.dodge.z) * blend(4, dt);
  if (!isHoldDuel(f) && Math.hypot(f.dodge.x, f.dodge.z) > 0.001) {
    // A duel can displace an already startled fish. Shorten the offset at basalt.
    while (Math.hypot(f.dodge.x, f.dodge.z) > 0.001 &&
        !fishClear(place, { x: place.x + f.dodge.x, y: place.y, z: place.z + f.dodge.z }, f.s)) {
      f.dodge.x *= 0.5;
      f.dodge.z *= 0.5;
    }
  }
  place.x += f.dodge.x;
  place.z += f.dodge.z;
  return place;
}
let gurnardGuideSeen = false;
function updateAnimals(dt) {
  if (sea.stage === "diving" || sea.stage === "surfacing" || sea.stage === "transfer")
    followGroup(sea.outing,sea.player,sea.time,dt,terrain,cliffs,hunt.opponent || hunt.tracked,boatRoute);
  const lionEncounter = lionBeside();
  let room;
  settleSwell(dt);
  for (const f of sea.world.animals) {
    if (f.caught) continue;
    if (chapters.chapterChase?.controls(f)) {
      f.chased = true;
      continue;
    }
    if (chapters.today?.controls(f, dt)) continue;
    if (f.stingray) {
      if (f === hunt.opponent) continue;
      f.fleeLeft = Math.max(0, f.fleeLeft - dt);
      const active = sea.stage === "diving" && !sea.locked && !hunt.opponent && sameWater(f.node.position);
      const ray = f.stingray;
      stepStingray(ray, active ? sea.player : null, dt);
      if (!ray.settle) {
        // Wind in the tail during the hook, before the film is drawn around it.
        ray.tuck = !ray.trip && hunt.tracked === f && hunt.trackingTime > 0
          ? smooth(clamp(hunt.trackingTime / (DUEL.hookSeconds * .86), 0, 1))
          : Math.max(0, ray.tuck - dt * 3.4);
      }
      f.node.position.copy(ray.position);
      f.node.rotation.y = f.heading = f.stingray.position.heading;
      continue;
    }
    if (f.lionfish) {
      const lion = f.lionfish, progress = lion.progress;
      const here = sea.stage === "diving" && !sea.locked && !hunt.opponent && sameWater(f.node.position) &&
        waterPose(sea.player.x, sea.player.z) > .97;
      // While another job holds the dive (a chase, a photo, chapter four's work) it cannot be collected:
      // the name alone is shown and grandpa keeps the news for a later dive.
      f.lionBusy = !!(chapters.chapterChase?.active || chapters.compare?.busy || chapters.restore?.byButton || chapters.today?.keeps(f));
      const open = f === lionEncounter && here && !f.lionBusy && sea.homeDwell <= 0;
      // The middle of the helmet: the fish keeps clear of it on the screen.
      const helm = here && sea.world.captain.equipment?.center;
      const helmet = helm ? helm.getWorldPosition(sea.lionHelmet ??= helm.position.clone()) : undefined;
      if (open) room ??= habitRoom(sea.world, sea.player, CAPTAIN.radius + .05);
      stepLionfish(lion, here ? { x: sea.player.x, z: sea.player.z, pace: sea.player.pace ?? 0, helmet, room: open ? room : null } : null, dt, open);
      f.node.position.copy(lion.position);
      f.node.rotation.y = f.heading = lion.position.heading;
      f.node.rotation.x = lionfishLean(lion);
      if (lion.caught) {
        f.node.rotation.x = 0;
        capture(f);
      } else if (lion.progress > progress) audio.cue("secured");
      continue;
    }
    if (f.gurnard) {
      const gurnard = f.gurnard, progress = gurnard.progress;
      f.gurnardBusy = !!(chapters.chapterChase?.active || chapters.compare?.busy || chapters.restore?.byButton || chapters.today?.busy);
      const active = sea.stage === "diving" && !sea.locked && !hunt.opponent && !f.away && !f.gurnardBusy &&
        canMeet(f.s) && sameWater(f.node.position) && sea.homeDwell <= 0 && !tips.routeShown && !rockBlocksTrack(sea.player, f.node.position);
      if (active && dist(sea.player, f.node.position) < 8.5) room ??= habitRoom(sea.world, sea.player, CAPTAIN.radius + .05);
      const visible = p => {
        const q = sea.world.project({ ...p, y: bottom(p.x, p.z) + .3 });
        return q.x > 60 && q.x < canvas.clientWidth - 60 && q.y > 124 && q.y < canvas.clientHeight - 90;
      };
      const clear = (p, margin) => {
        const y = bottom(p.x, p.z) - gurnard.footY + .61;
        return !room || room.clear({ x: p.x, z: p.z, y }, .86, margin);
      };
      stepGurnard(gurnard, f.e, f.node.userData, active ? sea.player : null, dt, { visible, clear, teach: !gurnardGuideSeen });
      if (gurnard.plan?.guide && !gurnardGuideSeen) {
        gurnardGuideSeen = true;
        say("성대가 기우는 쪽으로 먼저 가요. 내려앉을 때 곁에 있으면 한 칸이 차요.", 3.5);
      }
      f.node.position.copy(gurnard.position);
      f.node.rotation.order = "YXZ";
      f.node.rotation.y = f.heading = gurnard.position.heading;
      f.node.rotation.z = gurnard.bank;
      if (gurnard.caught) capture(f);
      else if (gurnard.progress > progress) {
        audio.cue("secured");
        say("성대가 앉을 때 곁에 있었어요. " + gurnard.progress + "/3", 2.2);
      }
      continue;
    }
    if (f.catshark) {
      const active = sea.stage === "diving" && !sea.locked && !hunt.opponent && sameWater(f.node.position) &&
        !rockBlocksTrack(sea.player, f.node.position);
      stepCatshark(f.catshark, f.e, f.node.userData, active ? sea.player : null, dt);
      f.node.position.copy(f.catshark.position);
      f.node.rotation.y = f.heading = f.catshark.position.heading;
      continue;
    }
    if (f.grouper) {
      if (f !== hunt.opponent) stepDen(f, dt);
      continue;
    }
    let next;
    if (isHoldDuel(f)) {
      if (f === hunt.opponent) continue;
      f.fleeLeft = Math.max(0, f.fleeLeft - dt);
      f.patrol.time += dt;
      next = moveAside(f, pufferPlace(f.e, f.patrol.time, f.fleeLeft), dt);
    } else if (f.e.lap) {
      f.patrol.time += dt;
      const patrol = f.patrol;
      Object.assign(patrol, lapAt(patrol.time, f.e.phase));
      const target = moveAside(f, fishPlace(f.e, patrol.time), dt);
      const active = sea.stage === "diving" && !sea.locked && !hunt.opponent;
      const inFrame = position => {
        const { x, y, depth } = sea.world.project(position);
        return depth > -1 && depth < 1 && x >= 42 && x <= canvas.clientWidth - 42 &&
          y >= 42 && y <= canvas.clientHeight - 42;
      };
      const from = f.node.position;
      const decay = patrol.darting && active ? 1 : Math.exp(-dt * 3);
      const offset = patrol.trim;
      next = offset
        ? { x: target.x + offset.x * decay, y: target.y + offset.y * decay, z: target.z + offset.z * decay }
        : target;
      if (active && patrol.darting) next = trimDart(from, next, inFrame);
      const trim = { x: next.x - target.x, y: next.y - target.y, z: next.z - target.z };
      patrol.trim = Math.hypot(trim.x, trim.y, trim.z) > .001 ? trim : null;
      const previous = patrol.observation;
      if (patrol.darting || previous?.active) {
        const seen = active && inFrame(next) && !rockBlocksTrack(sea.player, next, 0, .9, cliffs);
        patrol.observation = dartObservation(previous, patrol.darting, seen);
        if (previous?.count === 1 && patrol.observation.count === 2 &&
            !sea.record.counts[f.s] && !sea.outing.has(f.s)) missed(f);
      }
    } else {
      const nearby = sea.stage === "diving" && !hunt.opponent && sameWater(f.node.position);
      f.patrol = shyFish(f.e, f.patrol, nearby ? sea.player : null, dt, f.heading);
      next = moveAside(f, { ...f.patrol.position }, dt);
    }
    const p = f.node.position, previousHeading = f.heading,
      dx = next.x - p.x,
      dz = next.z - p.z;
    if (f.patrol?.turnInPlace != null) f.heading = f.patrol.turnInPlace;
    else if (Math.hypot(dx, dz) > 0.0003)
      f.heading += deltaAngle(f.heading, Math.atan2(dx, dz)) * blend(f.patrol?.darting ? 17 : 8, dt);
    const displaced = f.s !== 8 && Math.abs(f.dodge.x) + Math.abs(f.dodge.z) > .001;
    if (!displaced || clearResident(next, f.heading, f.s, terrain)) p.copy(next);
    else f.heading = previousHeading;
    f.node.rotation.y = f.heading;
  }
}
$("again-dive").onclick = () => chooseSurface(false);
$("board-boat").onclick = () => chooseSurface(true);
for (const id of ["again-dive","board-boat"]) enableTap($(id));
let firstDiveCall = false, bedsCall = false;
function update(dt) {
  if (sea.stage !== "diving" && sea.player.brace) sea.player.brace = null;
  if (sea.stage === "deck") {
    const elapsed = sea.time - sea.deckStart;
    sea.player = onDeck(sea.dock, sea.time, elapsed);
    if (sea.introFrame) {
      sea.introFrame.weight = 1 - smooth(elapsed / BOAT.inflate);
      if (elapsed >= BOAT.inflate) sea.introFrame = null;
    }
    if (sea.pushed && elapsed >= BOAT.inflate) {
      sea.stage = "jumping";
      sea.landing = 0;
    }
  } else if (sea.stage === "jumping") {
    const previous = sea.landing;
    sea.landing += dt;
    sea.player = jumpPlace(sea.landing, sea.time, sea.dock);
    if (previous < BOAT.prepare + BOAT.splash && sea.player.jump >= BOAT.splash) audio.cue("shot");
    if (sea.landing >= BOAT.prepare + BOAT.launch) {
      const { x, y, z } = sea.player;
      sea.player = { ...newSwimmer(), x, y, z, air: 1 };
      sea.stage = "diving";
      chapters.restore?.dive();
      calls.reset();
      if (!firstDiveCall && !sea.record.runs && !sea.record.counts.some(Boolean) && !seasonalWater && !sessionOnly) {
        chapterRadio("진아, 아까 말한 바위가 보이니?", { shown: () => { firstDiveCall = true; if (window.captainPractice) window.captainPractice.records.heardDive = true; } });
      }
      if (!bedsCall && chapters.restore?.seekingBeds) {
        chapterRadio("하얀 바위에 다섯 자리가 있단다.", {
          speaker: "해녀 삼촌", valid: () => chapters.restore?.seekingBeds,
          shown: () => { bedsCall = true; },
        });
      }
      $("duel-controls").hidden = false;
      // Show the steering line first, then the existing breathing tip in full.
      tips.turnTipUntil = firstTurnTip() ? sea.time + 3.5 : sea.time;
      tips.breathTipUntil = seasonalWater ? 0 : tips.turnTipUntil + (chapter ? 0 : 3);
      tips.tipUntil = 0;
      if (!seasonalWater && !sea.arrivalTold && !sessionOnly && !chapters.restore?.byButton && newArrival(sea.record) != null) {
        chapterRadio(arrivalLine, {
          valid: () => newArrival(sea.record) != null && !sea.outing.has(newArrival(sea.record)),
          shown: () => { sea.arrivalTold = true; },
        });
      }
    }
  } else if (sea.stage === "diving") {
    let ax =
      hand.pointerX +
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    let az =
      hand.pointerZ +
      Number(keys.has("ArrowDown") || keys.has("KeyS")) -
      Number(keys.has("ArrowUp") || keys.has("KeyW"));
    if (!hunt.opponent && sea.world.captain.kid) {
      // Keep the same swim through a brief miss, even before a new gauge appears.
      const candidate = hunt.tracked || sea.player.runner || (sea.player.driving && nearestFish(FOLLOW_TRACK.near,
        p => sameWater(p) && inTrackRange("duel",p.x-sea.player.x,p.z-sea.player.z,sea.player.heading,FOLLOW_TRACK.near,1.05)
          && !rockBlocksTrack(sea.player,p,0,.9,cliffs) ? dist(sea.player,p) : Infinity));
      const runner = !sea.outing.full && !chapters.chapterChase?.active && runsFast(candidate) &&
        !candidate.caught && dist(sea.player,candidate.node.position) <= FOLLOW_TRACK.lost && candidate;
      sea.player.runner = runner || null;
      const pursuing = runner && runner.node.position;
      if (steerFine(sea.player,ax,az,dt,pursuing)) ax = az = 0;
      else if (sea.player.driving && Math.hypot(ax, az) < 1) {
        const gain = swimGain(Math.hypot(ax, az));
        ax *= gain;
        az *= gain;
      }
    }
    if (hand.stickTouch && !hunt.opponent) stick.classList.toggle("swimming", !!sea.player.driving);
    // The raised fins read whether the captain is still asking to swim.
    sea.player.pace = sea.world.captain.kid && !sea.player.driving ? 0 : Math.min(1, Math.hypot(ax, az));
    // Thrown back by the grouper, the stick has its say again within a third of a second.
    const hold = grip(sea.player);
    ax *= hold;
    az *= hold;
    // On guard the captain stands and faces the fish until the stick is pushed.
    const stance = sea.guard?.step(sea.player, ax, az, dt);
    if (stance !== undefined) ax = az = 0;
    const nearest = hunt.opponent || (chapters.chapterChase?.active ? null : hunt.tracked ||
      nearestFish(RANGE + 0.5, p => sameWater(p) ? dist(sea.player, p) : Infinity));
    // These two fish are read against the bed, outside the tracking fan.
    // Their raised fins and short lifts should not pull the swimmer up with them.
    const lion = lionBeside();
    const habit = gurnardBeside()?.gurnard.plan || lion && lion.lionfish.phase !== "rest";
    const autoOffset = nearest && !habit && !nearest.gurnard && !nearest.lionfish
      ? -routeDepth(sea.player.z,sea.player.x) - (hunt.opponent?.stingray ? hunt.opponent.duelY + .6 : nearest.node.position.y)
      : 0;
    // On guard at the den the feet go down on to the sand.
    const planted = stance !== undefined && !chapters.chapterChase?.active;
    const targetOffset = chapters.chapterChase?.active ? -1.68 : planted ? 2 : autoOffset;
    sea.player.offset += (targetOffset - sea.player.offset) * blend(planted ? 10 : 4, dt);
    const restoreBefore = chapters.restore?.started ? { x: sea.player.x, z: sea.player.z } : null;
    if (hunt.opponent) {
      sea.player.aimBase = undefined;
      // Keep facing the centre of the duel.
      const { x, y, z } = hunt.opponent.node.position;
      const still = species[hunt.opponent.s].tell === "shake";
      const p = sea.world.onRadarPlane(still ? { x: hunt.opponent.duelX, y, z: hunt.opponent.duelZ } : { x, y, z }, sea.player.y);
      const facing = Math.atan2(p.x - sea.player.x, sea.player.z - p.z);
      // Follow the dash, briskly enough that the fish never leaves the sector.
      const dash = chaseShare(refugePull(hunt.opponent.shownSignal).travel);
      const urge = hunt.chase.x || hunt.chase.z ? 2 : 1;
      const xStep = urge * (hunt.station.x + hunt.chase.x * dash - sea.player.x);
      const zStep = urge * (hunt.station.z + hunt.chase.z * dash - sea.player.z);
      if (sea.locked) sea.player = forestSwim(sea.player, xStep, zStep, dt, facing);
      else swimFromBoat(sea.player, xStep, zStep, dt, facing);
    } else if (sea.locked) {
      const before = sea.player.turnLeft;
      sea.player = forestSwim(sea.player, ax, az, dt);
      if (sea.player.turnLeft > (before || 0)) {
        tips.edgeUntil = sea.time + EDGE_SECONDS;
        sea.edgeHit = edgeContact(sea.time, sea.edgeHit, audio, navigator);
      }
    } else {
      swimFromBoat(sea.player, ax, az, dt, stance);
      stepBrace(sea.player, dt);
    }
    if (restoreBefore) chapters.restore.aroundRocks(sea.player, restoreBefore);
    // Spring's stone weir stands in the captain's way too.
    sea.drive?.keepOut(sea.player);
    if (!sea.locked && !hunt.opponent) sea.yellowtail?.keepOut(sea.player);
    if (!hunt.duel && showMemo(sea.record, sea.player.z, sea.player.x)) {
      saveRecord({ ...readRecord(), rockMemoSeen: true });
      tips.memoUntil = sea.time + MEMO_SECONDS;
    }
    if (!sea.locked && !hunt.duel && showRadio(sea.record,sea.player.z)) {
      chapterRadio(story.question, {
        valid: () => showRadio(sea.record, sea.player.z),
        shown: () => saveRecord({ ...readRecord(), kelpRadioSeen: true }),
      });
    }
    if (sea.launchDock === HOME
      ? sea.player.z < HOME.z - 2.8 || Math.abs(sea.player.x - HOME.x) > 2.8
      : dist(sea.player, sea.launchDock) > 2.8) sea.wentOut = true;
    boatRoute.follow(sea.player, dt);
    if (boatRoute.moving && !hunt.duel && !tips.followTipUntil) tips.followTipUntil = sea.time + 4.2;
    // With closely spaced future buoys, wait for the berth before gripping.
    // Nor does the line catch a swimmer who is after a fish, unless the buoy is where they are bound.
    if (hunt.tracked && hunt.trackingTime > 0 && !hunt.trackingOff) tips.chaseUntil = sea.time + 4;
    const ready = !boatRoute?.moving && (sea.time >= tips.chaseUntil || tips.routeShown);
    sea.homeDwell = ready && !hunt.duel ? returnDwell(sea.player, guideBuoy(), sea.wentOut, sea.homeDwell, dt) : 0;
    // The swimmer glides in with arms forward once it heads for the buoy.
    sea.player.buoy = ready && sea.wentOut && !hunt.duel ? [guideBuoy().x, guideBuoy().z] : null;
    // Hold the contact height during the return dwell, even if the terrain
    // still changes the swimmer's depth. Do not change the free-swim physics.
    if (sea.world.captain.kid) {
      sea.player.gripY = sea.homeDwell > 0 ? sea.player.gripY ?? sea.player.y : undefined;
    }
    if (sea.homeDwell > 0.46) {
      sea.stage = "surfacing";
      sea.player.reverse = false;
      sea.player.rearTime = 0;
      sea.player.buoy = [guideBuoy().x, guideBuoy().z];
      $("pause").hidden = false;
      sea.landing = 0;
      sea.riseFrom = { ...sea.player };
      if (sea.world.captain.kid) {
        sea.riseFrom.y = sea.player.gripY;
        sea.riseFrom.ascent = ropeAscent(sea.riseFrom.y);
      }
      sea.dock = guideBuoy();
      if ((sea.world.captain.stick || sea.world.captain.kid)) Object.assign(sea.player, upRope(sea.riseFrom, sea.dock, 0));
      clearInput();
      sea.world.bubble.visible = false;
      audio.cue("dock");
    }
  } else if (sea.stage === "surfacing") {
    sea.landing += dt;
    const duration = sea.riseFrom.ascent?.duration ?? riseSeconds(-sea.riseFrom.y);
    Object.assign(sea.player, upRope(sea.riseFrom, sea.dock, sea.landing));
    if (sea.landing >= duration) {
      sea.stage = "transfer";
      sea.landing = 0;
      if (sea.outing.count) task.guideSaved = guideMemo.save({ ...task.guideSaved, returns: task.guideSaved.returns + 1 });
      sea.outing.unload(sea.time);
      tips.routeShown = task.homing = false;
      sea.homeDwell = 0;
      sea.player = waitingPlace();
    }
  } else if (sea.stage === "transfer" || sea.stage === "choice") {
    sea.landing += dt;
    sea.player = waitingPlace();
    if (sea.stage === "transfer") {
      const next = sea.outing.arrive(sea.record,sea.time);
      if (next) {
        if (!sea.record.counts.some(Boolean) && !sea.record.tutorial?.bowl) sea.firstTransfer = true;
        saveRecord(next);
        updateCount();
        // The thirteenth arrival opens grandpa's request beside the buoy.
        loadChapter();
      }
      if (!sea.outing.count && sea.landing >= RETURN.breath) {
        showSurfaceChoice();
      }
    }
  } else if (sea.stage === "redive") {
    sea.landing += dt;
    sea.player = diveAgain(sea.dock,sea.landing);
    if (sea.landing >= DIP_SECONDS) {
      delete sea.player.dip;
      sea.stage = "diving";
      calls.reset();
      chapters.restore?.dive();
      sea.wentOut = true;
      hunt.lastTrackPlace = hunt.tracked = null;
      tips.tipUntil = tips.edgeUntil = tips.noticeUntil = 0;
      sea.outing.trail.length = 0;
      chart.resume(sea.world.portrait);
      clearInput();
    }
  } else if (sea.stage === "boarding") {
    sea.landing = Math.min(BOAT.board, sea.landing + dt);
    sea.player = boardPlace(sea.dock, sea.landing, sea.time);
  }
  meetAgain();
  chapters.chapterChase?.step(sea.player, dt, sea.stage === "diving" && chapters.compare?.memo === 3 && !hunt.duel,
    tips.routeShown || sea.homeDwell > 0 || sea.time < Math.max(tips.edgeUntil, tips.noticeUntil));
  updateAnimals(dt);
  // Spring's school of anchovy minds a captain who swims free in the shallow sea (reef-meldrive.mjs).
  sea.drive?.step(sea.stage === "diving" && !sea.locked && !hunt.opponent && sea.homeDwell <= 0 && !chapters.restore?.byButton
    ? { x: sea.player.x, z: sea.player.z, vx: sea.player.vx, vz: sea.player.vz, pace: sea.player.pace ?? 0 } : null, dt);
  sea.yellowtail?.step(dt);
  if (hunt.duel) updateDuel(dt);
  else updateTracking(dt);
}
function canTakeCall() {
  return sea.stage === "diving" && !sea.crossing && !document.querySelector("dialog[open]") &&
    !chapters.restore?.active && !chapters.compare?.active &&
    !hunt.duel && !hunt.tracked && !(sea.player.runner && sea.player.driving) && !sea.homeDwell && !tips.routeShown &&
    !hand.pointerX && !hand.pointerZ && !keys.size &&
    !chapters.restore?.busy && !chapters.compare?.workingCamera && !chapters.compare?.showingPhoto &&
    (!chapters.chapterChase?.active || chapters.chapterChase.betweenRuns) && !sea.player.guard?.on &&
    !chapters.today?.busy && !chapters.today?.showingPhoto && !sea.drive?.near &&
    !sea.shoal?.herding && !sea.yellowtail?.riding &&
    sea.time - sea.lastJoined > .55;
}
function frame(stamp) {
  requestAnimationFrame(frame);
  if (!sea.world || document.hidden) return;
  const dt = Math.min(0.1, Math.max(0.001, (stamp - sea.last) / 1000));
  sea.last = stamp;
  if (calls.open) return;
  refreshGuide();
  if (calls.advance(dt, canTakeCall)) return;
  if (sea.stage === "rest" || sea.stage === "lost" || chapters.restore?.active || chapters.compare?.active) return;
  if (sea.crossing > 0) {
    const half = BOAT.crossing / 2;
    sea.crossing = Math.max(0, sea.crossing - dt);
    if (sea.stage === "result" && sea.crossing <= half) {
      sea.crossing = half;
      start(true);
    }
    if (sea.stage === "ferrying" && sea.crossing <= half) {
      sea.crossing = half;
      boardFromSea();
    }
    $("crossing").style.opacity = 1 - Math.abs(sea.crossing / half - 1);
    $("crossing").hidden = !sea.crossing;
  }
  if (sea.stage === "result") {
    // If the radio was dismissed early, finish opening the awarded helmet.
    const seated = sea.player.returnStage === "seated";
    if (CAPTAIN.model === "kid") {
      gift.seal = seated ? Math.max(0, gift.seal - dt / SEAL_SECONDS)
        : Math.min(1, gift.seal + dt / GIFT_SEAL_SECONDS);
      sea.world.drawResult(sea.player, sea.time, sea.record.giftSeen ? LARGE : 1, gift.seal, dt, boatRoute);
    }
    return;
  }
  if (sea.stage === "gift") {
    sea.time += dt;
    gift.giftTime += dt;
    if (gift.growth != null) gift.growth += dt;
    if (!gift.giftAfloat) sea.player = onDeck(sea.dock, sea.time, gift.giftTime);
    updateAnimals(dt);
    sea.world.follow(sea.player, dt);
    draw(dt);
    return;
  }
  if (sea.stage !== "ready") {
    // On a blow the sea all but stops for a few hundredths of a second.
    // The blow lands first, so that what holds is the squashed fish and the thrown captain.
    const slow = sea.hitWait <= 0 && sea.hitStop > 0 ? .1 : 1;
    if (sea.hitWait > 0) sea.hitWait -= dt;
    else sea.hitStop = Math.max(0, sea.hitStop - dt);
    // Small steps keep a fast bubble and the rock outlines consistent on slower displays.
    const steps = Math.ceil(dt * slow / 0.025);
    for (let i = 0; i < steps && sea.stage !== "result"; i++) {
      sea.time += dt * slow / steps;
      update(dt * slow / steps);
    }
    if (sea.stage === "result") return;
    // Hold the view still through a duel: if it moved along with the captain,
    // the dash would hardly show on screen.
    sea.world.follow(hunt.opponent
      ? { x: hunt.station.x + hunt.chase.x, y: sea.player.y, z: hunt.station.z + hunt.chase.z, vx: 0, vz: 0 }
      : sea.drive?.view(sea.player, dt, sea.stage === "diving", hand.pointerX || hand.pointerZ || keys.size) ?? sea.player, dt, false, sea.introFrame);
    cues();
  } else {
    sea.time += dt;
    updateAnimals(dt);
    // The bubble is worn only for a dive: after the gift it shrinks away on the deck.
    gift.giftWorn = Math.max(0, gift.giftWorn - dt);
    sea.player = onDeck(sea.dock, sea.time, gift.giftWorn);
  }
  seeHomecomingEncounter(sea.world, sea.player, sea.stage === "diving" && !hunt.duel, dt);
  sea.guard?.frame(sea.player, dt, sea.time, sea.stage === "diving" && !hunt.duel);
  const meter = $("track-meter");
  const target = hunt.opponent || hunt.tracked;
  const desired = target ? DUEL_HALF_ANGLES[target.s] : DUEL_SEARCH_ANGLE;
  hunt.shownAngle += (desired - hunt.shownAngle) * blend(9, dt);
  if (Math.abs(desired - hunt.shownAngle) < 0.0005) hunt.shownAngle = desired;
  const runner = target || sea.player.runner;
  const reach = runsFast(runner) ? FOLLOW_TRACK.reach : DUEL_REACH;
  hunt.shownReach += (reach - hunt.shownReach) * blend(9, dt);
  if (Math.abs(reach-hunt.shownReach)<.001) hunt.shownReach = reach;
  sea.world.setRangeMode("duel", hunt.shownReach, hunt.shownAngle, chapters.compare?.shining);
  const lion = !hunt.tracked && lionBeside();
  const gurnard = !hunt.tracked && gurnardBeside();
  const habit = gurnard?.gurnard.plan ? gurnard
    : [lion, gurnard].find(f => f && !f.lionBusy && !f.gurnardBusy && canMeet(f.s) && !f.label.hidden);
  showFishHabit(habit, sea.world.project, ui);
  meter.hidden = !hunt.tracked || sea.stage !== "diving";
  if (!meter.hidden) {
    const point = sea.world.project(hunt.tracked.node.position);
    ui(meter, point.x, point.y);
    meter.style.opacity = hunt.tracked && hunt.trackingOff > FOLLOW_TRACK.grace ? ".68" : "";
    meter.style.setProperty(
      "--filled",
      (100 * hunt.trackingTime) / trackThreshold(hunt.tracked) + "%",
    );
  }
  chapters.restore?.frame(sea.player, dt, {
    diving: sea.stage === "diving" && underwater(sea.player), away: !!hunt.duel || !!chapters.chapterChase?.active,
    route: boatRoute, time: sea.time,
    interrupted: tips.routeShown || sea.homeDwell > 0 || sea.time < Math.max(tips.edgeUntil, tips.noticeUntil),
    occupied: !!hunt.duel || tips.routeShown || sea.homeDwell > 0, companions: sea.outing.fish, guided: true, tell: sea.time < task.tellUntil,
  });
  chapters.chapterChase?.frame(sea.player, sea.stage === "diving" && !chapterPriority());
  chapters.garden?.sway(sea.time);
  chapters.forest?.sway(sea.time);
  chapters.today?.frame(dt);
  sea.drive?.frame(sea.player, dt, sea.time, sea.stage === "diving" && !hunt.duel);
  chapters.compare?.frame({
    world: sea.world, player: sea.player, dt,
    diving: sea.stage === "diving" && sameWater(sea.player),
    interrupted: chapterPriority(),
    occupied: !!hunt.duel || sea.homeDwell > 0,
    flash: () => { audio.cue("secured"); flashPhoto(); },
    stop: clearInput,
    sound: () => audio.cue("secured"),
    chase: chapters.chapterChase,
    radio: chapterRadio,
  });
  sea.shoal?.frame(dt);
  sea.yellowtail?.frame(dt);
  draw(dt);
  seasonalFrame();
  if (sea.stage === "boarding" && sea.landing >= BOAT.board) finish();
}
const movement = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
]);
function moveStick(e) {
  if (hand.stickTouch?.id !== e.pointerId) return;
  const { length, x, z } = stickAxes(e.clientX - hand.stickTouch.x, e.clientY - hand.stickTouch.y);
  stick.firstElementChild.style.transform = "translate(" + x * STICK_RANGE + "px," + z * STICK_RANGE + "px)";
  stick.classList.toggle("swimming", stickMode(length, sea.player.driving, sea.player.pursuing) === "swim");
  if (hand.stickTouch.waitForLift) return;
  if (hunt.duel) {
    if (length < 8 || !leavesDuel(x * STICK_RANGE / ACTION_RANGE, z * STICK_RANGE / ACTION_RANGE)) return;
    endDuel("left");
  }
  if (sea.stage === "deck" && length > ACTION_RANGE * BOAT.push) sea.pushed = true;
  hand.pointerX = length < AIM.deadPixels ? 0 : x;
  hand.pointerZ = length < AIM.deadPixels ? 0 : z;
}
// The stick comes up under the thumb, wherever on the sea it lands.
{
  // A notice can grow while the finger stays down. Only the drawing moves.
  const layout = new ResizeObserver(() => {
    if (hand.stickTouch && !stick.hidden) placeStick();
  });
  layout.observe($("open-map"));
  layout.observe($("hud").querySelector(".bottom-ui"));
  canvas.addEventListener("pointerdown", e => {
    if (!steering() || hand.stickTouch || e.button !== 0) return;
    const wand = chapters.compare?.shutter?.getBoundingClientRect() ??
      (!holdButton.disabled && !$("duel-controls").hidden && holdButton.getBoundingClientRect());
    if (nearWand(e.clientX, e.clientY, wand)) return;
    e.preventDefault();
    hand.stickTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, waitForLift: false };
    canvas.setPointerCapture(e.pointerId);
    placeStick();
    stick.hidden = false;
    moveStick(e);
  });
  canvas.addEventListener("pointermove", moveStick);
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, e => {
      if (hand.stickTouch?.id !== e.pointerId) return;
      hand.stickTouch = null;
      stick.hidden = true;
      sea.player.rearTime = 0;
      sea.player.driving = false;
      hand.pointerX = hand.pointerZ = 0;
      stick.firstElementChild.style.transform = "";
    });
  canvas.addEventListener("contextmenu", e => e.preventDefault());
}
holdButton.addEventListener("pointerdown", (e) => {
  if (!hunt.duel || hunt.holdPointer !== null || e.button !== 0) return;
  e.preventDefault();
  hunt.holdPointer = e.pointerId;
  holdButton.setPointerCapture(e.pointerId);
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  holdButton.addEventListener(event, (e) => {
    if (hunt.holdPointer === e.pointerId) hunt.holdPointer = null;
  });
$("duel-controls").addEventListener("contextmenu", (e) => e.preventDefault());
const baitButton = $("duel-bait");
baitButton.onclick = offerBait;
// A touch release can arrive without a compatibility click after steering.
// Keep releases outside the button cancellable and charge the encounter once.
baitButton.addEventListener("pointerup", e => {
  if (e.pointerType === "touch" && document.elementFromPoint(e.clientX, e.clientY) === baitButton)
    offerBait();
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Escape") pause();
  if (!steering()) return;
  if (e.code === "Space" && !hunt.duel && !e.repeat && (chapters.compare?.press() || sea.guard?.press())) e.preventDefault();
  if (hunt.duel && (e.code === "Space" || e.code === "KeyB")) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === "Space") keys.add("Space");
    else offerBait();
  }
  if (movement.has(e.code)) {
    e.preventDefault();
    if (hunt.duel) {
      const right = Number(e.code === "ArrowRight" || e.code === "KeyD") -
        Number(e.code === "ArrowLeft" || e.code === "KeyA");
      const down = Number(e.code === "ArrowDown" || e.code === "KeyS") -
        Number(e.code === "ArrowUp" || e.code === "KeyW");
      if (e.repeat || !leavesDuel(right, down)) return;
      endDuel("left");
    }
    if (sea.stage === "deck") sea.pushed = true;
    keys.add(e.code);
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
$("start").onclick = () => afterKeyPress($("start"), () => yearAction(start));
$("start").addEventListener("year-dive", () => start());
$("again").onclick = () => {
  if (sea.crossing) return;
  if (!resumeBerth && sea.dock !== HOME) sea.crossing = BOAT.crossing;
  else start();
};
$("again-home").onclick = () => {
  if (!$("again-home").hidden && sea.stage === "result") sea.crossing = BOAT.crossing;
};
enableTap($("again-home"));
$("pause").onclick = pause;
$("resume").onclick = resume;
new PageLifecycle({
  page: document,
  host: window,
  onPause: () => { if (!calls.open) pause(); },
  onBlur: () => keys.clear(),
});
document.addEventListener("visibilitychange", () => {
  sea.last = performance.now();
});
window.addEventListener("resize", () => {
  if (sea.world && sea.stage !== "lost") {
    sea.world.resize();
    if (chapters.restore?.active || chapters.compare?.active) return;
    if (hand.stickTouch) placeStick();
    if (sea.stage === "ready") measureIntro();
    else sea.world.follow(sea.player, 0, false, sea.stage === "deck" ? sea.introFrame : null);
    draw(0);
  }
});
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  if (task.seaLost) return;
  if (over?.open && sea.world && sea.stage === "rest") {
    // Two pictures were one too many for this device. Close the aquarium and wait for the sea.
    task.seaLost = task.tankFailed = true;
    over.close();
    return;
  }
  failure(lostMessage);
});
canvas.addEventListener("webglcontextrestored", () => {
  if (!task.seaLost) return;
  task.seaLost = false;
  clearTimeout(task.lostTimer);
  sea.world.resize();
  draw(0);
  releaseGame();
  tankClosed();
});
async function prepareWorld() {
  try {
    const { createWorld } = await import("./reef-world.mjs?v=kid75");
    [sea.world] = await Promise.all([createWorld(canvas, false, true, bareRocks), artReady, chapters.compare?.art]);
    if (sea.stage === "lost") return;
    openHomecomingEncounter(sea.world, SEASON.id, sessionOnly).catch(() => {});
    sea.splash = createSplash(sea.world);
    sea.guard = createGuard({ hud: $("hud"), world: sea.world });
    // The play of a season comes with that season only.
    if (SEASON.id === "autumn") sea.shoal = (await import("./reef-mackerel-view.mjs?v=kid75")).createShoalPlay(sea.world);
    if (SEASON.id === "winter") sea.yellowtail = (await import("./reef-yellowtail-view.mjs?v=kid75")).createYellowtailPlay(sea.world);
    if (SEASON.id === "spring" && sea.world.passers) sea.drive = (await import("./reef-meldrive-view.mjs?v=kid75")).createDrive({
      world: sea.world, tags: $("name-tags"), audio, radio: chapterRadio });
    if (chapterMode && !restoreTrial) chapters.chapterChase = createChapterChase({ element: $, world: sea.world, audio, bump, guard: sea.guard,
      radio: chapterRadio, capture: photo => chapters.compare.captureGrouper(photo, clearInput, () => audio.cue("secured")) });
    for (const f of sea.world.animals) {
      f.patrol = newPatrol();
      f.fleeLeft = 0;
      f.dodge = { x: 0, z: 0 };
      f.label = document.createElement("span");
      f.label.className = "tag";
      f.label.textContent = species[f.s].name + (isHoldDuel(f) ? " · 꾹 누르기" : " · 따라붙기");
      f.label.hidden = true;
      $("name-tags").append(f.label);
    }
    if (seasonalBerth) {
      sea.dock = sea.launchDock = seasonalBerth;
      sea.player = onDeck(seasonalBerth, sea.time);
      boatRoute.reset(sea.locked, seasonalBerth);
    }
    sea.world.follow(sea.player, 0, true);
    sea.stage = "ready";
    mountYearDeck();
    // The deck names the same fish the dive will start with.
    chart.start(sea.record, sea.player, sea.locked, sea.world.portrait);
    syncChapterButtons();
    refreshGuide(true);
    $("open-settings").hidden = chapter;
    $("start").textContent = "잠수 시작";
    $("start").classList.add("primary");
    $("start").disabled = false;
    syncYearDeck();
    $("load-status").hidden = true;
    if (startMemo || window.captainPractice?.records.forestCheck) start();
    else if (!cover.hidden) {
      measureIntro();
      $("entry-status").hidden = true;
      $("embark").disabled = false;
    } else if (yearOnDeck()) readyOnDeck();
    else if (needsGift(sea.record)) beginGift("ready");
    else if (giftDue() || chapters.compare?.needsRequest || chapters.compare?.needsDebrief || chapters.compare?.needsEnding ||
      (restorePlan && chapters.compare?.ended)) readyOnDeck();
    else measureIntro();
    sea.last = performance.now();
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    failure(
      "바다를 불러오지 못했어요. 연결과 브라우저의 3D 그래픽 지원을 확인해 주세요.",
    );
  }
}
prepareWorld();
