// What the dive says and shows while swimming: lessons, tips, the radio, the chart's marks and the name tags.
import { SEASON } from "./reef-season.mjs?v=kid68";
import { journeyKey as key } from "./reef-settings.mjs?v=kid68";
import { lessons, remember } from "./reef-talk.mjs?v=kid68";
import { habitRoom, noticeSlots } from "./reef-habit-cues.mjs?v=kid68";
import { GURNARD } from "./reef-gurnard.mjs?v=kid68";
import { LION } from "./reef-lionfish.mjs?v=kid68";
import { clamp } from "./rules.mjs?v=kid68";
import { reefSpecies as species, tells } from "./reef-species.mjs?v=kid68";
import { CAPTAIN, underwater, RANGE, FOLLOW_TRACK, FOLLOW_SWIM } from "./reef-motion.mjs?v=kid68";
import { FOREST_EDGE, story, GOAL, edgeWarning } from "./reef-story.mjs?v=kid68";
import { tips, sea, hunt, chapters } from "./reef-state.mjs?v=kid68";
import { recordStorage, saveRecord } from "./reef-record.mjs?v=kid68";
import { dist, entryTip, chart, boatRoute, card, calls, $, pendingHints, hinted, guideBuoy, canvas, ui } from "./reef-page.mjs?v=kid68";
import { nearestFish, sameWater, runsFast, isHoldDuel, gurnardBeside, lionBeside } from "./reef-collect.mjs?v=kid68";
import { guideCues } from "./reef-task.mjs?v=kid68";

const idleTip = () => "물고기가 부채꼴 안에 들도록 몸을 돌려요.";
export function firstTurnTip() {
  if (tips.explainedTurn || sea.record.runs || sea.record.counts.some(Boolean)) return false;
  tips.explainedTurn = true;
  const flag = key + "-turn-tip";
  try {
    if (recordStorage().getItem(flag)) return false;
    recordStorage().setItem(flag, "1");
  } catch { /* Keep the once-per-page fallback when storage is unavailable. */ }
  return true;
}
// Use the regular notice slot. A radio, a duel and the capture confirmation
// take precedence. Record a lesson only when it actually reaches the HUD.
function divingLesson() {
  if (sea.stage !== "diving" || hunt.duel || sea.time < Math.max(tips.edgeUntil, tips.noticeUntil, tips.memoUntil, tips.turnTipUntil)
      || sea.record.counts.some(Boolean) || sea.homeDwell > .05) return null;
  if (tips.lesson && sea.time < tips.lessonUntil) return tips.lesson;
  if (sea.outing.count) return sea.record.tutorial?.joined ? null : "joined";
  if (!sea.record.tutorial?.near && nearestFish(RANGE + .5, p => dist(sea.player,p))) return "near";
  return null;
}
function guidance(homeDistance, readingHabit) {
  if (sea.stage === "transfer" || sea.stage === "choice" || sea.stage === "redive") return "";
  if (sea.stage === "deck") return entryTip;
  if (sea.stage === "jumping") return "";
  if (sea.stage === "boarding") {
    if (sea.player.surface != null) return sea.player.returnStage === "rail" ? "배에 올라 물방울을 벗어요." : "";
    return sea.landing < 1 ? "배에 올라 물방울을 벗어요." : "";
  }
  if (hunt.duel) {
    if (hunt.duel.phase === "calm") return "꾹 눌러 물방울을 채워요.";
    const signal = tells[species[hunt.opponent.s].tell];
    return hunt.duel.phase === "warning" && hunt.duel.plan[hunt.duel.index].speed !== "sudden"
      ? signal.warning : signal.peak;
  }
  if (sea.stage === "surfacing") return "부표 옆으로 올라가요.";
  if (sea.homeDwell > 0.05) return "고리 안에서 잠시 기다려요.";
  if (sea.time < tips.edgeUntil) {
    const edge = story.edge(chart.count, chart.nextName, sea.outing.full);
    // The strip already says where to go next; here only why the captain cannot pass.
    return (sea.outing.full || chart.count >= GOAL) ? edge.split("\n").slice(0, 2).join("\n") : edge;
  }
  if (sea.time - sea.lastJoined < 3.5 && sea.time < tips.tipUntil) return tips.lastTip;
  if (!readingHabit && boatRoute.moving && sea.time < tips.followTipUntil) return "배가 가까운 부표로 와요.";
  if (sea.time < tips.turnTipUntil) return "살짝 밀면 돌고, 더 밀면 헤엄쳐요.";
  if (sea.time < tips.tipUntil) return tips.lastTip;
  if (SEASON.id === "summer" && !tips.routeShown && cliffGuidance()) return "↑ 섬 바위턱　·　↓ 감태숲";
  if (tips.routeShown) return "화살표를 따라가 부표 고리 안에서 잠시 기다려요.";
  if (sea.outing.count && homeDistance < 8) return "부표 고리 안에 머물면 큰 어항으로 옮겨요.";
  if (!sameWater(sea.player)) return "";
  // The steering tip is for the very first fish.
  if ((sea.record.counts.some(Boolean) || sea.outing.fish.length)) return "";
  return idleTip();
}
// The chart's radar looks for the nearest one still at large.
export const whereIs = id => sea.world.animals.filter(f => f.s === id && !f.caught)
  .reduce((a,f) => !a || dist(sea.player,f.node.position) < dist(sea.player,a) ? f.node.position : a, null);
const cliffGuidance = () => sea.player.z < FOREST_EDGE && sea.player.z > -58;
// The arrow still turns a captain back from just beyond the kelp.
const pastKelp = () => sea.player.z < -46;
export function chapterRadio(text, options) {
  calls.add(text, options);
}
export function fishRadio(id, relevant = () => true) {
  if (hinted.has(id)) return;
  chapterRadio(species[id]?.hint, {
    id: "fish-" + id,
    valid: () => relevant() && !sea.outing.has(id) && sea.outing.canJoin(id),
    shown: () => hinted.add(id),
  });
}
export function chapterPriority() {
  return !!hunt.duel || hunt.trackingTime > 0 || sea.homeDwell > 0 || tips.routeShown || sea.outing.full ||
    (chapters.compare?.observing ? pastKelp() : cliffGuidance()) ||
    sea.time < Math.max(tips.edgeUntil, tips.noticeUntil, tips.breathTipUntil);
}
export function cues() {
  const diving = sea.stage === "diving";
  const gurnard = gurnardBeside(), lion = lionBeside();
  const readingHabit = !tips.routeShown &&
    (!!gurnard?.gurnard.attempts || lion && !lion.lionBusy && lion.lionfish.phase !== "rest");
  chart.update(sea.player,boatRoute,!hunt.duel && (sea.stage === "deck" || sea.stage === "diving"),sea.time,whereIs,guideCues(diving));
  if (SEASON.id === "summer" && diving) {
    for (const id of pendingHints) fishRadio(id);
    pendingHints.clear();
  }
  const home = guideBuoy(),
    homeDistance = dist(sea.player, home),
    step = divingLesson(),
    note = step ? lessons[step] : guidance(homeDistance, readingHabit);
  const chapterField = chapters.compare?.memo >= 0;
  const chapterMemo = (chapters.compare?.observing || chapterField || chapters.compare?.awaitingBoat) && diving && !chapterPriority();
  const chapterStatus = chapters.chapterChase?.status || (chapterMemo ? chapters.compare.status(true) : "");
  const chapterNotice = chapterMemo && !!chapterStatus && !step && (!sea.outing.count || homeDistance >= 8);
  // Meeting a fish must not shuffle the panel: keep the memo, leave out the full count.
  const chapterSea = (chapterField || !!chapters.compare?.observing && !pastKelp()) && diving && !hunt.duel && !tips.routeShown && !sea.outing.full;
  const fieldLine = chapters.compare?.display(chapterSea && chapterField, diving);
  const memo = fieldLine || story.white;
  if (chapters.compare && $("white-memo").lastChild?.textContent !== memo) card($("white-memo"), memo, chapters.compare.memo !== 2);
  $("hud").classList.toggle("chapter-observing", chapterSea);
  const slots = noticeSlots({
    chart: false,
    urgent: !!note && (!!hunt.duel || sea.time < tips.edgeUntil || sea.time < tips.noticeUntil),
    memo: diving && !hunt.duel && sea.time < tips.memoUntil,
    timed: !!step || (!!note && sea.time < Math.max(tips.tipUntil, tips.turnTipUntil)),
    breath: diving && !hunt.duel && sea.time >= tips.turnTipUntil && sea.time < tips.breathTipUntil && underwater(sea.player),
    buoy: false,
    note: !!note,
  });
  for (const id of ["white-memo", "breath-tip", "home-text", "note"]) {
    $(id).hidden = !slots.includes(id);
  }
  if (chapterSea) $("white-memo").hidden = false;
  if (chapterNotice) $("note").hidden = false;
  if (step && slots.includes("note") && !sea.record.tutorial?.[step]) {
    tips.lesson = step;
    tips.lessonUntil = sea.time + 3.5;
    saveRecord(remember(sea.record, step));
  }
  $("home-text").setAttribute("aria-pressed", String(tips.routeShown));
  const visibleNote = chapterNotice ? chapterStatus : note;
  if ($("note").textContent !== visibleNote) {
    const label = $("note");
    label.textContent = visibleNote;
    if (visibleNote.startsWith(edgeWarning)) {
      // Keep the second sentence together on a narrow phone.
      const part = document.createElement("span");
      const at = edgeWarning.indexOf(". ") + 2;
      part.className = "edge-reason";
      part.textContent = edgeWarning.slice(at);
      label.replaceChildren(edgeWarning.slice(0, at), part, note.slice(edgeWarning.length));
    }
  }
  $("hud").classList.toggle("on-deck", sea.stage !== "diving");
  $("home-text").textContent = tips.routeShown ? "부표 " + homeDistance.toFixed(0) + " m · 안내 끄기" : "가까운 부표 찾기";
  const m = $("home-marker"),
    hp = sea.world.project({ ...home, y: sea.player.y });
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const runner = sea.stage === "diving" && !hunt.opponent && (hunt.tracked || sea.player.runner);
  const focus = runsFast(runner) && sea.world.project(runner.node.position);
  $("hud").classList.toggle("following-up", !!focus && focus.y < height / 2 && !!sea.player.driving);
  // Sample the two occupied corners with the canvas layout, before positioning
  // any moving labels. The radio, capture text and return control can coexist.
  const chartBox = !$("open-map").hidden && $("open-map").getBoundingClientRect();
  const notices = chartBox && $("hud").querySelector(".bottom-ui").getBoundingClientRect();
  const clearBelow = (x, radius) => chartBox ? Math.max(
    x + radius >= chartBox.left ? chartBox.bottom + 4 : 0,
    x - radius <= notices.right ? notices.bottom + 4 : 0
  ) : 0;
  // The arrow points through the world in screen coordinates, just like the swim gesture.
  // Only a return trip or the work of chapter four needs a direction marker.
  const goal = tips.routeShown ? home : chapters.restore?.goal(sea.player);
  const mark = $("waymark");
  mark.hidden =
    !!hunt.duel ||
    sea.stage !== "diving" ||
    !goal ||
    (tips.routeShown && homeDistance < 1.6);
  if (!mark.hidden) {
    const from = sea.world.project(sea.player),
      to = sea.world.project({ x: goal.x, y: sea.player.y, z: goal.z });
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = Math.max(1, Math.hypot(dx, dy));
    ui(mark, from.x + (dx / length) * 58, from.y + (dy / length) * 58);
    mark.style.transform =
      "translate(-50%,-50%) rotate(" + Math.atan2(dx, -dy) + "rad)";
    mark.classList.toggle("returning", tips.routeShown);
  }
  m.hidden =
    !!hunt.duel ||
    sea.stage !== "diving" ||
    homeDistance > 8 ||
    hp.x < 32 ||
    hp.x > width - 32 ||
    hp.y < 95 ||
    hp.y > height - 85;
  let boatTag;
  const sailing = boatRoute.moving && !hunt.duel && sea.stage === "diving";
  if (sailing) {
    // The new float is typically outside the camera. Project its bearing
    // onto a safe inner rectangle, clear of the top text and the wand.
    const dx = hp.x - width / 2, dy = hp.y - height / 2;
    const angle = Math.round(Math.atan2(dy, dx) * 4 / Math.PI);
    const arrow = "→↘↓↙←↖↑↗"[(angle + 8) % 8];
    // During the new offshore radio message the guide button sits lower.
    // Beside a shoal that is being played with, the boat's sign waits: the shoal's own name is there.
    const top = Math.max(286, clearBelow(width / 2, width / 2) + 33);
    const scale = Math.min(1, (width / 2 - 78) / Math.max(1, Math.abs(dx)),
      Math.max(42, height / 2 - (dy < 0 ? top : 170)) / Math.max(1, Math.abs(dy)));
    m.hidden = readingHabit || tips.routeShown || (dy < 0 && height / 2 < top + 42) || !!sea.shoal?.near || !!sea.drive?.near || !!sea.yellowtail?.near;
    m.classList.add("sailing");
    m.textContent = arrow + " 배가 갈 부표 · " + homeDistance.toFixed(0) + " m";
    boatTag = { x: width / 2 + dx * scale, y: height / 2 + dy * scale };
    ui(m, boatTag.x, boatTag.y);
  } else if (m.classList.contains("sailing")) {
    m.classList.remove("sailing");
    m.textContent = "부표 줄";
  }
  if (!sailing && !m.hidden) {
    // Keep the hands and the rope visible as the captain comes upright.
    const shift = (sea.world.captain.stick || sea.world.captain.kid) ? 94 * (1 - clamp((homeDistance - 2) / 1.5, 0, 1)) : 0;
    const x = Math.min(width - 44, hp.x + shift);
    const low = clearBelow(x,44) + 21;
    m.hidden = hp.y + 33 < low;
    ui(m, x, hp.y - 12 < low ? hp.y + 33 : hp.y - 12);
  }
  // With many residents nearby, each species shows one name: the engaged
  // fish, or else the nearest of its kind.
  const named = new Map();
  const habits = (gurnard || lion) && habitRoom(sea.world, sea.player, CAPTAIN.radius + .07);
  for (const f of sea.world.animals) {
    f.habitTag = null;
    if (f.caught || f.away) continue;
    const best = named.get(f.s);
    if (f === hunt.tracked || f === hunt.opponent || f === lion || f === gurnard || !best ||
      (best !== hunt.tracked && best !== hunt.opponent && best !== lion && best !== gurnard &&
        dist(sea.player, f.node.position) < dist(sea.player, best.node.position)))
      named.set(f.s, f);
  }
  for (const f of sea.world.animals) {
    const p = f.node.position,
      q = sea.world.project(p),
      label = f.label;
    const labelReach = f === hunt.tracked && runsFast(f) ? FOLLOW_TRACK.lost :
      FOLLOW_SWIM[f.s] && f.patrol?.rest ? FOLLOW_TRACK.wait + .5 :
      // A swimmer on guard at the den has to read what the grouper is about to do.
      f.grouper && f.den?.elapsed ? 8 : f.lionfish ? LION.seen : f.gurnard?.attempts ? GURNARD.far : 5;
    const visible =
      sea.stage === "diving" && !f.caught && !f.away && !f.den?.hidden && !f.den?.waiting &&
      !chapters.chapterChase?.controls(f) && (!sea.locked || p.z > FOREST_EDGE) && sameWater(p) &&
      (!hunt.opponent || f === hunt.opponent) &&
      named.get(f.s) === f &&
      dist(sea.player, p) < labelReach &&
      q.x > 23 &&
      q.x < width - 23 &&
      q.y > 105 &&
      q.y < height - 90;
    label.hidden = !visible;
    if (!visible) continue;
    const fin = f.lionfish;
    // The first turn, and again after two that brought no drop.
    const lionLesson = f === lion && (fin.laps === 0 && fin.progress === 0 || fin.idle >= 2);
    const gurnardLesson = f.gurnard && (f.gurnard.attempts === 0 || f.gurnard.attempts === 1 && f.gurnard.plan);
    const action = sea.outing.has(f.s) ? "이미 함께 있어요" : sea.outing.full ? "물방울 가득" : isHoldDuel(f) ? "꾹 누르기"
      : f.gurnard ? (!gurnardLesson ? "" : f.gurnard.phase === "glide" || f.gurnard.phase === "land" ? "앉을 자리로 가요" : "기우는 쪽으로 먼저 가요")
      : fin ? (lionLesson && fin.phase === "approach" ? "지느러미를 접으면 다가가요" : "") : "따라붙기";
    const cue = f.patrol.winding ? "곧 빨라져요" : f.patrol.darting ? "쏜살같이!" :
      f.den?.turning ? "굴로 숨어요" : f.den?.blocked ? "막았어요!" : f.den?.emerging ? "다시 나와요" :
      f.den?.elapsed ? "굴로 숨는 중" :
      lionLesson && (fin.phase === "warning" || fin.phase === "open") && fin.alarm >= .38 ? "지느러미가 서면 멈춰요" :
      f === hunt.opponent && species[f.s].tell === "shake" && hunt.duel.phase !== "calm"
        ? (hunt.duel.phase === "warning" ? "곧 흔들어요" : "흔드는 중") : "";
    label.classList.toggle("warning", !!cue && !f.lionBusy);
    const instruction = !f.gurnardBusy && !f.lionBusy && (cue || action);
    const title = (chapters.today?.tag(f.s) ?? species[f.s].name) + (instruction ? " · " + instruction : "");
    if (label.textContent !== title) {
      label.textContent = title;
      f.labelInset = null;
    }
    label.classList.toggle("engaged", f === hunt.tracked || f === hunt.opponent);
    f.labelInset ??= label.offsetWidth / 2;
    if (habits && (f === gurnard || f === lion) && !f.lionBusy && !f.gurnardBusy) {
      const half = f.labelInset + 27;
      const side = q.x < habits.head.x ? -1 : 1;
      const tagHeight = label.offsetHeight;
      const above = q.y - (fin ? 62 : 45);
      const outside = q.x + side * (half + 28);
      const span = fin ? Math.abs(sea.world.project({ x: p.x + 1.04, y: p.y, z: p.z }).x - q.x) : 0;
      const positions = [[q.x, above], [outside, above], [outside, q.y - 17], [q.x, above - 25]];
      if (fin) positions.push([outside, q.y + span * .7], [q.x, q.y + span + tagHeight]);
      for (const [rawX, y] of positions) {
        const x = clamp(rawX, half + 2, width - half - 2);
        if (y < clearBelow(x, half) + 11 || !habits.labelClear(x, y, 2 * half, tagHeight)) continue;
        if (fin && Math.hypot(Math.max(0, Math.abs(x - q.x) - half), Math.max(0, Math.abs(y - q.y) - tagHeight / 2)) < span + 4)
          continue;
        ui(label, x - side * 27, y + tagHeight / 2);
        f.habitTag = { x: x + side * (f.labelInset + 2), y };
        break;
      }
      if (!f.habitTag) label.hidden = true;
      continue;
    }
    const labelX = clamp(q.x, f.labelInset, width - f.labelInset);
    // The lionfish is the show: its name floats clear above the raised fans.
    let labelY = q.y - (f === hunt.opponent ? 42 : f.lionfish ? 62 : f.gurnard || f.e.lap || f.den ? 36 : focus && f === runner ? 29 : 18);
    // Leave both the den mouth and the moving boat's marker legible.
    if ((f.e.lap || f.den) && boatTag && !m.hidden &&
        Math.abs(labelX - boatTag.x) < f.labelInset + 80 && Math.abs(labelY - boatTag.y) < 36)
      labelY = boatTag.y - 36;
    // With the captain between the grouper and its den the name goes under the fish.
    if (f.grouper && f !== hunt.opponent && sea.player.z < p.z && dist(sea.player, p) < 3.6) labelY = q.y + 39;
    if (chartBox) {
      const low = clearBelow(labelX, f.labelInset) + 21;
      if (labelY < low) labelY = q.y + 39;
      if (labelY < low) {
        label.hidden = true;
        continue;
      }
    }
    // A different school can swim across the pursued fish. Keep its tag clear.
    if (focus && f !== runner && Math.abs(focus.x-labelX) < f.labelInset+(runner.labelInset ?? 16) &&
        focus.y > labelY-40 && focus.y < labelY+50) {
      label.hidden = true;
      continue;
    }
    ui(label, labelX, labelY);
    if (f === hunt.opponent) ui($("duel-meter"), clamp(q.x, 62, width - 62), labelY - 21);
  }
}
