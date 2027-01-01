// Collecting: following a fish until it joins, the hold for the strong ones, and photographs.
import { holdBubbleScale, puffBubble } from "./reef-size.mjs?v=kid76";
import { GURNARD } from "./reef-gurnard.mjs?v=kid76";
import { stingrayCanTrack, stingrayDuelPose, stingrayStation, STINGRAY_NEAR, STINGRAY_SEEN } from "./reef-stingray.mjs?v=kid76";
import { LION, lionfishDistance } from "./reef-lionfish.mjs?v=kid76";
import { denPull, pullRoom, releaseGrouper } from "./reef-grouper.mjs?v=kid76";
import { sameLayer } from "./reef-sea.mjs?v=kid76";
import { AIM, nudge } from "./reef-aim.mjs?v=kid76";
import { clamp } from "./rules.mjs?v=kid76";
import { reefSpecies as species, tells, asSubject, caughtText, photoText, photoOnly } from "./reef-species.mjs?v=kid76";
import {
  blend, TRACK_RADIUS, TRACK_SECONDS, FOLLOW_TRACK, FOLLOW_SWIM, followTrackStep, DUEL, DUEL_PROFILES, DUEL_REACH, DUEL_HALF_ANGLES,
  DUEL_SEARCH_ANGLE, duelStation, rockBlocksTrack, newDuel, makeDuelPlan, duelSignal, puffShown, advanceDuel, baitDuel, duelRefuge,
  grouperRetreat, duelChase, steersAway, inTrackRange, LAP, RANGE,
} from "./reef-motion.mjs?v=kid76";
import { FOREST_EDGE, forestSpecies } from "./reef-story.mjs?v=kid76";
import { sea, hunt, task, tips, hand, chapters } from "./reef-state.mjs?v=kid76";
import { readRecord, saveRecord } from "./reef-record.mjs?v=kid76";
import { say, audio, $, hinted, pendingHints, chart, holdButton, keys, stick, waterPose, dist, cliffs } from "./reef-page.mjs?v=kid76";
import { setPick, refreshGuide } from "./reef-task.mjs?v=kid76";

// Bait waits for the stage where gear is earned; its rules stay in reef-motion.
export const baitOn = false;
// Hold species open a press-and-release duel; the others are caught by following.
export const isHoldDuel = (fish) => species[fish?.s]?.gesture === "hold";
// Read one lionfish at a time, even when two residents can see the captain.
export function lionBeside() {
  if (sea.stage !== "diving" || hunt.opponent || tips.routeShown) return hunt.lion = null;
  if (hunt.lion && !hunt.lion.caught && canMeet(hunt.lion.s) &&
      sameWater(hunt.lion.node.position) && lionfishDistance(hunt.lion.lionfish, sea.player) < LION.seen) return hunt.lion;
  hunt.lion = nearestFish(LION.seen, p => sameWater(p) ? dist(sea.player, p) : Infinity, f => !!f.lionfish);
  return hunt.lion;
}
export const gurnardBeside = () => sea.stage === "diving" && !hunt.opponent &&
  nearestFish(GURNARD.far, p => sameWater(p) ? dist(sea.player, p) : Infinity,
    f => f.gurnard && !f.gurnardBusy && (f.gurnard.plan || f.gurnard.attempts > 0 || dist(sea.player, f.node.position) < GURNARD.near)) || null;
// A protected species already in the aquarium can still be met for a photo,
// even when the bubble is full.
export const canMeet = id => photoOnly(sea.record, id) || sea.outing.canJoin(id);
function takePhoto(f) {
  const next = readRecord();
  next.photos = next.photos ?? Array(species.length).fill(0);
  next.photos[f.s] = Math.min(999999, next.photos[f.s] + 1);
  saveRecord(next);
  f.fleeLeft = DUEL.fleeSeconds;
  if (task.guideSaved.pick === f.s) setPick(null);
  say(photoText(species[f.s]), 3.5);
  tips.noticeUntil = tips.tipUntil;
  flashPhoto();
  audio.cue("shot");
}
export function flashPhoto() {
  const flash = $("photo-flash");
  flash.classList.remove("on");
  void flash.offsetWidth;
  flash.classList.add("on");
}
export function missed(f) {
  if (species[f.s].hint && !hinted.has(f.s)) pendingHints.add(f.s);
}
export function nearestFish(distance, measure, canTrack = () => true) {
  let best = null;
  for (const fish of sea.world.animals) {
    if (fish.caught || fish.away || fish.fleeLeft > 0 || fish.den?.elapsed || !canMeet(fish.s)) continue;
    if (!canTrack(fish)) continue;
    const d = measure(fish.node.position, fish);
    if (d < distance) {
      best = fish;
      distance = d;
    }
  }
  return best;
}
export function updateCount() {
  // The strip counts the task; this only says how many swim alongside right now.
  $("count").textContent = sea.outing.count + "마리";
  $("with").hidden = !sea.outing.count;
}
export function capture(f) {
  if (!sea.outing.join(f,sea.time,true)) return;
  if (window.captainPractice) window.captainPractice.records.caught = f.s;
  f.node.rotation.order = "YXZ";
  sea.lastJoined = sea.time;
  chart.joined(f.s,sea.player,sea.world.portrait,sea.outing.full);
  refreshGuide(true);
  updateCount();
  const landing = f.gurnard ? "내려앉을 때 세 번 곁에 있었어요. " : "";
  say(landing + caughtText(species[f.s]), sea.outing.full && !f.gurnard ? 1.25 : 3.5);
  tips.noticeUntil = tips.tipUntil;
  sea.world.bubble.visible = false;
  audio.cue("impact");
}
export function releaseHold() {
  const id = hunt.holdPointer;
  hunt.holdPointer = null;
  if (id !== null && holdButton.hasPointerCapture(id)) holdButton.releasePointerCapture(id);
  keys.delete("Space");
  holdButton.classList.remove("pressed");
}
function showBait() {
  $("bait-count").textContent = hunt.baitStock + "개";
  $("duel-bait").disabled = hunt.duel.baited || !hunt.baitStock;
  $("duel-bait").textContent = hunt.duel.baited ? "진정했어요" : hunt.baitStock ? "미끼 주기" : "미끼 없음";
}
export function offerBait() {
  if (!baitOn || !hunt.duel || hunt.duel.baited || !hunt.baitStock) return;
  hunt.duel = baitDuel(hunt.duel, hunt.baitStock, makeDuelPlan(Math.random, hunt.duel));
  hunt.baitStock--;
  showBait();
}
function showFill(fill) {
  $("duel-fill").value = fill;
  $("duel-percent").textContent = Math.floor(fill * 100) + "%";
  $("wand-ring").setAttribute("stroke-dashoffset", 1 - fill);
  $("wand-tip").setAttribute("transform", "rotate(" + 360 * fill + ")");
}
// Before pressing, the button shows whether a win brings the fish or takes a photo.
function wandFace(camera) {
  $("wand-icon").setAttribute("href", camera ? "#icon-cam" : "#icon-a");
  holdButton.setAttribute("aria-label", camera ? "사진기 꾹 누르기" : "물방울 장치 꾹 누르기");
}
function beginDuel(fish) {
  if (hand.stickTouch) {
    hand.stickTouch.waitForLift = true;
    stick.hidden = true;
  }
  hand.pointerX = hand.pointerZ = 0;
  keys.clear();
  hunt.opponent = fish;
  fish.duelX = fish.node.position.x;
  fish.duelY = fish.node.position.y;
  fish.duelZ = fish.node.position.z;
  const burrow = species[fish.s].tell === "burrow";
  fish.refuge = burrow ? denPull(fish.grouper) : duelRefuge(fish.node.position);
  fish.shownSignal = 0;
  hunt.station = (fish.stingray && stingrayStation(fish.node.position, sea.player)) || duelStation(fish.node.position, sea.player);
  hunt.chase = species[fish.s].tell === "burrow"
    ? duelChase(hunt.station, fish.node.position, fish.refuge) : { x: 0, z: 0 };
  const fillSeconds = forestSpecies.includes(fish.s) ? DUEL.fillSeconds : 3.65;
  hunt.duel = newDuel(makeDuelPlan(Math.random, null, DUEL_PROFILES[species[fish.s].tell]), fillSeconds);
  wandFace(photoOnly(sea.record, fish.s));
  holdButton.disabled = false;
  $("duel-bait").hidden = !baitOn;
  $("duel-meter").hidden = false;
  showFill(0);
  showBait();
}
export function endDuel(outcome) {
  if (!hunt.duel) return;
  const fish = hunt.opponent;
  hunt.duel = hunt.opponent = null;
  releaseHold();
  holdButton.disabled = true;
  wandFace(false);
  $("duel-bait").hidden = true;
  $("duel-meter").hidden = true;
  showFill(outcome === "caught" ? 1 : 0);
  sea.world.bubble.visible = false;
  sea.world.bubble.rotation.y = 0;
  sea.world.stirSand(null, 0);
  fish.node.scale.copy(fish.baseScale);
  const retreatY = fish.node.position.y - fish.duelY;
  if (species[fish.s].tell !== "burrow") fish.node.rotation.y = fish.heading;
  fish.node.rotation.z = 0;
  fish.struggling = false;
  if (fish.grouper) {
    // It shakes free where the bubble left it, and makes for its den again.
    fish.heading = fish.node.rotation.y;
    releaseGrouper(fish.grouper, fish.node.position, fish.heading, sea.player, outcome === "caught");
  } else fish.node.position.x = fish.duelX;
  if (fish.stingray) {
    fish.stingray.releaseLift = Math.max(0, retreatY / .92);
    fish.stingray.settle = .82;
    fish.stingray.tuck = 1;
  }
  if (outcome === "caught" && photoOnly(sea.record, fish.s)) takePhoto(fish);
  else if (outcome === "caught") {
    capture(fish);
    hunt.lastTrackPlace = { x: sea.player.x, z: sea.player.z };
  } else {
    missed(fish);
    fish.fleeLeft = DUEL.fleeSeconds;
    if (outcome === "burst") audio.cue("miss");
    const subject = asSubject(species[fish.s].name);
    say(outcome === "burst" ? "물방울이 터졌어요! " + tells[species[fish.s].tell].lost :
      outcome === "timeout" ? "시간이 다 되어 " + subject + " 헤엄쳐 갔어요." :
        "너무 멀어져서 " + subject + " 헤엄쳐 갔어요.", 3.5);
    tips.noticeUntil = tips.tipUntil;
  }
}
// The puffer is blown up by its own model: only its body swells.
function swell(fish, signal, dt) {
  fish.swell = puffShown(fish.swell ?? 0, signal, dt);
  fish.node.userData.setSwell(fish.swell);
}
// One that got away or was caught goes on shrinking, wherever it swims by then.
export function settleSwell(dt) {
  for (const fish of sea.world.animals) if (fish.swell && fish !== hunt.opponent) swell(fish, 0, dt);
}
export function updateDuel(dt) {
  const pressing = hunt.holdPointer !== null || keys.has("Space");
  hunt.duel = advanceDuel(hunt.duel, pressing, dt);
  if (hunt.duel.outcome) {
    endDuel(hunt.duel.outcome);
    return;
  }
  // The same warning shows as inflation on the puffer, as thrashing on the
  // rock bream and as a dash for the nearest rock on the grouper.
  const signal = duelSignal(hunt.duel);
  const tell = species[hunt.opponent.s].tell;
  if (tell === "puff") swell(hunt.opponent, signal, dt);
  if (tell === "shake") {
    // First cock to one side, then shake. Keep the cue distinct from the fast motion.
    const twist = hunt.duel.phase === "warning" ? Math.sin(Math.PI * signal) : 0;
    const thrash = hunt.duel.phase === "puffed" ? Math.sin(hunt.duel.elapsed * 36) : 0;
    hunt.opponent.node.rotation.y = hunt.opponent.heading + .85 * twist + .55 * thrash;
    hunt.opponent.node.rotation.z = .56 * twist + (hunt.duel.phase === "puffed" ? .3 * Math.sin(hunt.duel.elapsed * 29) : 0);
    hunt.opponent.node.position.x = hunt.opponent.duelX + 0.13 * thrash;
  }
  sea.world.bubble.visible = true;
  sea.world.bubble.position.copy(hunt.opponent.node.position);
  // The bubble makes room for the puffer, trembles with the rock bream and is stretched by the grouper.
  sea.world.bubble.scale.setScalar(
    tell === "puff" ? puffBubble(hunt.opponent.swell, hunt.duel.fill)
      : (tell === "shake" ? 0.86 + 0.07 * signal : 1.04) + 0.12 * hunt.duel.fill,
  );
  if (tell === "burrow") {
    hunt.opponent.shownSignal += (signal - hunt.opponent.shownSignal) * blend(9, dt);
    const { refuge, duelX, duelY, duelZ } = hunt.opponent;
    // Never out of the bubble's reach, even with the captain held up by a rock.
    const room = pullRoom({ x: duelX, y: duelY, z: duelZ }, refuge, sea.player);
    const pose = grouperRetreat({x:duelX,y:duelY,z:duelZ}, hunt.opponent.heading, room < refuge.travel ? { ...refuge, travel: room } : refuge,
      hunt.opponent.shownSignal, hunt.duel.elapsed, hunt.duel.fill);
    hunt.opponent.node.position.copy(pose);
    hunt.opponent.node.rotation.y = pose.heading;
    hunt.opponent.struggling = hunt.opponent.shownSignal > .1;
    sea.world.bubble.position.copy(pose);
    sea.world.bubble.rotation.y = pose.heading;
    sea.world.bubble.scale.set(pose.radius, pose.radius, pose.length);
    sea.world.stirSand({x:pose.x + refuge.x*.5,y:pose.y,z:pose.z + refuge.z*.5}, pose.travel*.5);
    hunt.opponent.node.scale.copy(hunt.opponent.baseScale).multiplyScalar(pose.scale);
  } else if (hunt.opponent.stingray) {
    const ray = hunt.opponent.stingray;
    hunt.opponent.shownSignal += (signal - hunt.opponent.shownSignal) * blend(11, dt);
    const { lift, height, sand } = stingrayDuelPose(hunt.opponent.shownSignal);
    ray.clock += dt;
    ray.lift = lift;
    ray.tuck = 1;
    hunt.opponent.node.position.y = hunt.opponent.duelY + height;
    sea.world.bubble.position.copy(hunt.opponent.node.position);
    sea.world.stirSand({ x: hunt.opponent.duelX, y: hunt.opponent.duelY + .16, z: hunt.opponent.duelZ }, sand, 1.55);
    hunt.opponent.node.scale.copy(hunt.opponent.baseScale).multiplyScalar(holdBubbleScale(hunt.opponent.s, 1, sea.world.bubble.scale));
  } else {
    hunt.opponent.node.scale.copy(hunt.opponent.baseScale).multiplyScalar(holdBubbleScale(hunt.opponent.s, 1, sea.world.bubble.scale));
  }
  showFill(hunt.duel.fill);
  holdButton.classList.toggle("pressed", pressing);
}
// During the dive the two layers can overlap on screen, never in reach.
export const sameWater = p => sameLayer(sea.player,p);
// Fish that outpace the captain for a while: held longer in the fan, and forgiven more.
export const runsFast = f => !!f && (!!FOLLOW_SWIM[f.s] || !!f.e.lap);
// A fish on a lap can keep the progress it gave the captain on an earlier pass.
const lostRange = f => f.e.lap ? 2 * f.e.radiusX : FOLLOW_TRACK.lost;
export const trackThreshold = f => isHoldDuel(f) ? DUEL.hookSeconds
  : f.e.lap ? LAP.seconds : runsFast(f) ? FOLLOW_TRACK.seconds : forestSpecies.includes(f.s) ? TRACK_SECONDS : 1.85;
export function updateTracking(dt) {
  const active = waterPose(sea.player.x, sea.player.z) > 0.97 && sea.stage === "diving";
  const gurnard = gurnardBeside(), lion = lionBeside();
  const habit = gurnard?.gurnard.plan || lion && !lion.lionBusy && lion.lionfish.phase !== "rest";
  // Nothing can be collected on the way down or up the cliff.
  sea.world.radar.visible = active && sameWater(sea.player) && !sea.guard?.busy && !(chapters.restore?.byButton && !hunt.tracked) &&
    !habit && !(!hunt.tracked && (lion || gurnard)) && !chapters.today?.aiming &&
    // Beside spring's school the fan is put away, unless a fish to follow is nearer still.
    !(!hunt.tracked && sea.drive?.near && !nearestFish(Math.min(RANGE + .5, sea.drive.far), p => sameWater(p) ? dist(sea.player, p) : Infinity));
  if (!active || habit || chapters.chapterChase?.active || chapters.compare?.busy || chapters.restore?.busy || chapters.today?.busy || sea.outing.full) {
    if (hunt.tracked?.e.lap) hunt.tracked.patrol.attempt = false;
    hunt.tracked = null;
    hunt.trackingTime = hunt.trackingOff = 0;
    return;
  }
  // A new encounter starts after the swimmer moves away from the last capture.
  const captureLocked = hunt.lastTrackPlace && dist(sea.player, hunt.lastTrackPlace) < TRACK_RADIUS * 0.72;
  if (!captureLocked) hunt.lastTrackPlace = null;
  function range(p, halfAngle, fish) {
    if ((sea.locked && p.z <= FOREST_EDGE) || !sameWater(p)) return Infinity;
    const ray = sea.world.animals.some(f => f.stingray && !f.caught && f.node.position === p);
    if (ray && dist(sea.player, p) > STINGRAY_SEEN) return Infinity;
    const position = sea.world.onRadarPlane(p, sea.player.y);
    const d = dist(sea.player, position);
    // The captain covers a flat ray when right on top of it, so any facing counts there.
    const over = ray && dist(sea.player, p) < STINGRAY_NEAR;
    if (
      !over && !inTrackRange(
        "duel",
        position.x - sea.player.x,
        position.z - sea.player.z,
        sea.player.heading,
        runsFast(fish) ? FOLLOW_TRACK.reach : DUEL_REACH,
        halfAngle,
      )
    )
      return Infinity;
    return rockBlocksTrack(sea.player, p, 0, 0.9, cliffs) ? Infinity : d;
  }
  // Landings and fin cues have their own three-step collection.
  const canTrack = f => !f.gurnard && !f.lionfish && stingrayCanTrack(f.stingray);
  if (sea.player.aimBase != null && !sea.player.fastTurn && !captureLocked && !sea.player.stroke && !sea.player.reverse) {
    // Respect the same depth, rock, distance and species filters as tracking.
    let best = Infinity, candidate;
    for (const f of sea.world.animals) {
      if (f.caught || f.away || f.fleeLeft > 0 || f.den?.elapsed || !canMeet(f.s) || !canTrack(f)) continue;
      const half = DUEL_HALF_ANGLES[f.s];
      const d = range(f.node.position, half + AIM.assistDegrees * Math.PI / 180, f);
      if (!Number.isFinite(d)) continue;
      if (Number.isFinite(range(f.node.position, half, f))) {
        candidate = null;
        break;
      }
      if (d < best && !runsFast(f) && !f.patrol.fleeing && !f.patrol.darting && (!hunt.tracked || hunt.tracked === f)) {
        candidate = f;
        best = d;
      }
    }
    if (candidate) {
      const q = sea.world.onRadarPlane(candidate.node.position, sea.player.y);
      nudge(sea.player, Math.atan2(q.x-sea.player.x, sea.player.z-q.z), DUEL_HALF_ANGLES[candidate.s], dt);
    }
  }
  const search = (p,f) => range(p, DUEL_SEARCH_ANGLE, f);
  const following = runsFast(hunt.tracked);
  const lost = hunt.tracked && (following
    ? !sameWater(hunt.tracked.node.position) || dist(sea.player, hunt.tracked.node.position) > lostRange(hunt.tracked)
    : !Number.isFinite(search(hunt.tracked.node.position)));
  const switchTo = following && (!hunt.trackingTime || hunt.trackingOff > FOLLOW_TRACK.swap) &&
    !Number.isFinite(range(hunt.tracked.node.position, DUEL_HALF_ANGLES[hunt.tracked.s], hunt.tracked))
    && nearestFish(Infinity,
      (p, f) => f === hunt.tracked ? Infinity : range(p, DUEL_HALF_ANGLES[f.s], f), canTrack);
  if (!hunt.tracked || lost || switchTo || hunt.tracked.den?.elapsed || !canTrack(hunt.tracked)) {
    if (hunt.tracked?.patrol.attempt) {
      missed(hunt.tracked);
      hunt.tracked.patrol.attempt = false;
    }
    if (hunt.tracked?.catshark && hunt.trackingTime > 0) missed(hunt.tracked);
    hunt.tracked = switchTo || nearestFish(Infinity, search, canTrack);
    hunt.trackingTime = hunt.trackingOff = 0;
    if (hunt.tracked && !isHoldDuel(hunt.tracked) && sea.time >= tips.noticeUntil)
      say(species[hunt.tracked.s].name + " · 앞쪽 부채꼴 안에 두고 따라가요.", trackThreshold(hunt.tracked));
  }
  if (!hunt.tracked || captureLocked) return;
  const inside = Number.isFinite(range(hunt.tracked.node.position, DUEL_HALF_ANGLES[hunt.tracked.s], hunt.tracked));
  if (isHoldDuel(hunt.tracked) && (!inside || (hunt.tracked.den && !hunt.tracked.den.ready))) {
    hunt.trackingTime = 0;
    return;
  }
  const threshold = trackThreshold(hunt.tracked);
  if (runsFast(hunt.tracked)) {
    // Waiting in the path of a fish on a lap counts too.
    const swimming = hunt.tracked.e.lap || (sea.player.driving ?? Math.hypot(sea.player.vx,sea.player.vz) > .12);
    ({ fill: hunt.trackingTime, off: hunt.trackingOff } = followTrackStep(hunt.trackingTime, hunt.trackingOff, inside, dt, swimming, threshold));
    // Once a dive, after the first sprint got away, say what the lean is for.
    if (!tips.cutTold && hunt.tracked.patrol.dashes && hunt.tracked.patrol.beat === "tell" && swimming && sea.time >= tips.noticeUntil) {
      tips.cutTold = true;
      say("물고기가 몸을 기울이는 쪽으로 질러가요!", 3);
    }
  } else {
    hunt.trackingTime = clamp(hunt.trackingTime + (inside ? dt : -dt * 1.8), 0, threshold);
  }
  if (hunt.tracked.e.lap) {
    if (hunt.trackingTime >= LAP.lostAfter) hunt.tracked.patrol.attempt = true;
    if (!hunt.trackingTime && hunt.tracked.patrol.attempt) {
      missed(hunt.tracked);
      hunt.tracked.patrol.attempt = false;
    }
  }
  if (hunt.trackingTime >= threshold) {
    if (isHoldDuel(hunt.tracked)) beginDuel(hunt.tracked);
    else {
      capture(hunt.tracked);
      hunt.lastTrackPlace = { x: sea.player.x, z: sea.player.z };
    }
    hunt.tracked = null;
    hunt.trackingTime = 0;
  } else if (!hunt.trackingTime && runsFast(hunt.tracked) && hunt.trackingOff > FOLLOW_TRACK.grace) hunt.tracked = null;
}
export function leavesDuel(x, z) {
  const p = sea.world.onRadarPlane(hunt.opponent.node.position, sea.player.y);
  return steersAway(x, z, p.x - sea.player.x, p.z - sea.player.z);
}
