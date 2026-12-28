import { afterKeyPress, leadKey } from "./button.mjs?v=kid54";
import { cove } from "./homecoming-rules.mjs?v=kid54";
import { portraits } from "./reef-lines.mjs?v=kid54";
import { SEASON, visitedSeason } from "./reef-season.mjs?v=kid54";
import { nearestBuoy } from "./reef-buoys.mjs?v=kid54";
import { SHOAL } from "./reef-mackerel.mjs?v=kid54";
import { GATES, WINTER } from "./reef-yellowtail.mjs?v=kid54";
import { START } from "./reef-meldrive.mjs?v=kid54";
import { readYearRecords, reunionLine, seasonAddress, summerLines, yearProgress, yearSeason, yearSeasons, yearStore } from "./reef-year.mjs?v=kid54";
import { $, canvas, enableTap, talk } from "./reef-page.mjs?v=kid54";
import { sea } from "./reef-state.mjs?v=kid54";
import { readRecord, saveRecord, seasonTrial, sessionOnly, urlQuery } from "./reef-record.mjs?v=kid54";
import { journeyKey } from "./reef-settings.mjs?v=kid54";

const here = yearSeason(SEASON.id);
export const seasonalWater = here.day > 1;
const anchors = { autumn: SHOAL.start, winter: WINTER.center, spring: START };
export const seasonalBerth = seasonalWater ? nearestBuoy(anchors[here.id]) : null;
const store = yearStore(() => localStorage);
const active = !sessionOnly && visitedSeason.ordinary && visitedSeason.progress.open.length > 0;
let progress = visitedSeason.progress, saved = store.read();
let pictured, success = false, shownUntil = -Infinity, reunion = false, careButton;

export const yearOnDeck = () => active;
export const seasonReturned = () => seasonTrial
  ? urlQuery.has("seasonTrial") ? "jeju.html?at=seasons" : seasonAddress(here.id)
  : "reef.html?deck=1";

function inspect() {
  const records = readYearRecords({ getItem: key => localStorage.getItem(key) });
  saved = store.read();
  progress = yearProgress(records.farDone, saved, records.care, active ? here.id : null);
  return progress;
}
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
function button(label, run, className = "key sky compact") {
  const key = element("button", label, className);
  key.type = "button";
  key.onclick = () => afterKeyPress(key, run);
  enableTap(key);
  return key;
}
function menu(id, title) {
  const dialog = element("dialog", "", "year-menu");
  dialog.id = id;
  const heading = element("h2", title);
  heading.id = id + "-title";
  dialog.setAttribute("aria-labelledby", heading.id);
  const choices = element("div", "", "year-choices");
  dialog.append(heading, choices, button("닫기", () => dialog.close(), "key quiet-key compact"));
  document.body.append(dialog);
  return { dialog, choices };
}

export function mountYearDeck() {
  document.body.classList.toggle("seasonal-water", seasonalWater);
  if (seasonTrial && urlQuery.has("seasonTrial")) {
    const map = button("지도로 돌아가기", () => { location.href = "jeju.html?at=seasons"; });
    $("intro-actions").append(map);
  }
  if (!active) return;
  const first = inspect();
  if ((urlQuery.has("season") || first.finished) && first.open.includes(here.id) && saved.selected !== here.id) {
    saved = store.update(year => ({ ...year, selected: here.id }));
  }
  document.body.classList.add("year-deck");
  const choose = menu("year-chooser", "계절 고르기"), extras = menu("year-other", "다른 놀이");
  const row = element("div", "", "year-deck-row");
  const seasons = button("계절 고르기", () => {
    const current = inspect();
    choose.choices.replaceChildren(...yearSeasons.map(season => {
      const key = button(season.name, () => { location.href = seasonAddress(season.id); });
      key.disabled = !current.open.includes(season.id);
      if (season.id === here.id) key.setAttribute("aria-current", "true");
      return key;
    }));
    choose.dialog.showModal();
  });
  seasons.id = "year-season";
  seasons.setAttribute("aria-haspopup", "dialog");
  const replay = button(here.name + " 바다로 다시 잠수", () => {
    extras.dialog.close();
    $("start").dispatchEvent(new Event("year-dive"));
  });
  careButton = button("어린 자바리 돌보기", () => {
    location.href = "care.html?day=" + careButton.dataset.day;
  });
  careButton.id = "year-care";
  const other = button("다른 놀이", () => {
    const current = inspect();
    replay.hidden = current.finished || (seasonalWater && !saved.sea[here.id]?.done);
    extras.dialog.showModal();
  });
  other.id = "year-other-games";
  other.setAttribute("aria-haspopup", "dialog");
  const otherGames = seasonalWater ? [
    ["성게 거두기", "urchin.html"], ["감태숲", "forest.html"], ["더 먼 바다로 가기", "far.html?revisit=1"],
  ].map(([name, address]) => button(name, () => { location.href = address; }))
    : ["urchin-call", "forest-call", "today-call", "far-voyage"].map($).filter(Boolean);
  extras.choices.append(replay, ...otherGames);
  extras.choices.addEventListener("click", event => {
    if (event.target.closest("#today-call")) extras.dialog.close();
  }, true);
  row.append(careButton, seasons, other);
  $("intro-actions").querySelector(".mode-actions").after(row);
  addEventListener("storage", event => {
    if (event.key?.startsWith(journeyKey)) syncYearDeck();
  });
  syncYearDeck();
}

export function syncYearDeck() {
  if (!active) return;
  const current = inspect(), next = current.next;
  if (!next) return void location.replace("reef.html");
  if (careButton) {
    const care = readYearRecords({ getItem: key => localStorage.getItem(key) }).care;
    const day = yearSeason(next.id)?.day;
    careButton.dataset.day = care.released ? "4" : day ?? 1;
    careButton.textContent = care.released ? "바다로 간 자바리" : "어린 자바리 돌보기";
    careButton.hidden = !care.released && (next.kind !== "dive" || !day || care.cared[day - 1]);
  }
  $("start").textContent = next.label;
  leadKey($("start"), true);
}

export function yearAction(start) {
  if (!active) return start();
  const next = inspect().next;
  if (!next) return void location.replace("reef.html");
  if (next.kind === "dive" && next.id === here.id) {
    if (progress.finished && here.id === "summer" && saved.heard.reunion && !saved.reunionDived) {
      reunion = true;
    }
    start();
  }
  else location.href = next.href;
}

export function hearSeason() {
  if (!active || $("talk").open) return;
  inspect();
  const speak = (right, line, done, more = false) => talk({ left: portraits.kid, right, more, lines: [["right", "smile", line]] }, done);
  if (progress.finished) {
    if (here.id === "summer" && !saved.heard.reunion) speak(portraits.grandpa, reunionLine, () => {
      saved = store.update(year => ({ ...year, heard: { ...year.heard, reunion: true } }));
    });
    return;
  }
  if (saved.heard[here.id]) return;
  const mark = () => {
    saved = store.update(year => ({
      ...year,
      heard: { ...year.heard, [here.id]: true },
      sea: seasonalWater ? year.sea : { ...year.sea, summer: { ...year.sea.summer, done: true } },
    }));
  };
  if (!seasonalWater) {
    speak(portraits.grandpa, summerLines[0][1], () => {
      speak({ name: "감태 박사님", radio: "talk-morgan.webp" }, summerLines[1][1], mark);
    }, true);
  } else speak(portraits.grandpa, here.line, mark);
}

export function seasonalGuide(afloat) {
  if (afloat && reunion) {
    if (sea.stage === "diving" && Math.hypot(sea.player.x - cove.x, sea.player.z - cove.z) < 6) {
      reunion = false;
      saved = store.update(year => ({ ...year, reunionDived: true }));
    } else return { id: "year-reunion", icon: "spot", line: "자바리를 보낸 바위틈에 가 보기",
      why: "원하면 다시 만나러 가요.", target: { kind: "season" }, boat: "panel" };
  }
  if (!afloat && active && !progress.finished) return { id: "year-deck", icon: "spot", line: progress.next?.label ?? here.name };
  if (!seasonalWater) return null;
  const done = success || (!seasonTrial && saved.sea[here.id]?.done);
  if (done) return {
    id: "year-seen", icon: sea.time < shownUntil ? "check" : "free",
    line: sea.time < shownUntil ? here.done : here.name + " 바다 둘러보기",
    boat: success ? "now" : "panel",
  };
  return { id: "year-sea", icon: "spot", line: here.task, target: { kind: "season" }, boat: "panel" };
}
export function seasonalAim() {
  if (reunion) return { kind: "point", ...cove, reach: 6 };
  const points = {
    autumn: sea.shoal?.state,
    winter: sea.yellowtail?.state ? GATES[sea.yellowtail.state.gate].wait : null,
    spring: sea.drive?.state.main,
  };
  const point = points[here.id] ?? anchors[here.id];
  return point && { kind: "point", x: point.x, z: point.z, reach: 3.2 };
}

function photograph() {
  const picture = document.createElement("canvas");
  picture.width = Math.min(canvas.width, 400);
  picture.height = Math.round(canvas.height * picture.width / canvas.width);
  picture.getContext("2d").drawImage(canvas, 0, 0, picture.width, picture.height);
  return picture.toDataURL("image/jpeg", .76);
}

// The rules decide when a round was won. Keep the celebration from the frame just drawn.
export function seasonalFrame() {
  if (!seasonalWater || sea.stage !== "diving" || success) return;
  const recorded = !seasonTrial && saved.sea[here.id]?.done;
  const autumn = sea.shoal?.state, winter = sea.yellowtail?.state, spring = sea.drive?.state;
  if (!recorded && !pictured && (autumn?.mode === "ring" && autumn.clock - autumn.since > 1.6 ||
      winter?.mode === "ring" && winter.age > 1.6 || spring?.phase === "in" && spring.since > .85)) {
    try { pictured = photograph(); } catch { /* The win still counts without a picture. */ }
  }
  if (!(autumn?.mode === "met" || winter?.mode === "met" || spring?.phase === "in" && spring.since > .85)) return;
  success = true;
  shownUntil = sea.time + 4;
  if (!active || seasonTrial || recorded) return;
  saved = store.update(year => year.sea[here.id]?.done ? year :
    { ...year, sea: { ...year.sea, [here.id]: { done: true, photo: pictured } } });
  if (autumn || winter) saveRecord(readRecord());
}
