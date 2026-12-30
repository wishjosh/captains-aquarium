// The Jeju map: pick a chapter on grandpa's chart, then one of its steps.
// The captain's own records are read here and never written; a step that is done again runs in the tab's own store.
import "./button.mjs?v=kid62";
import { chapters, chapterOf, hidden, jejuProgress, journeyAddress, keys, lockLine, mapAddress, readRecords, stepOf, visitKey,
  visitNote, visitPlan } from "./jeju-rules.mjs?v=kid62";
import { portrait, wide } from "./jeju-art.mjs?v=kid62";
import { paint } from "./palette.mjs?v=kid62";

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
// Only the address says that this is the grown-up's map. Leaving the map leaves it behind.
const check = query.get("check") === "1";
const ink = "var(--text)";
const svg = (body, box = "0 0 40 40") => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
const line = `stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (x, y, r = 3.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--paper)" ${line} stroke-width="1.5"/><circle cx="${x + .6}" cy="${y}" r="${r * .45}" fill="${ink}"/>`;
const fish = (color, x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M5 20c5-9 17-10 23-3l7-6v18l-7-6c-6 7-18 6-23-3z" fill="${color}" ${line}/>${eye(13, 18)}</g>`;
const frond = (x, color = paint.kelp[0]) => `<path d="M${x} 35c-4-7 4-9 0-16s4-8 1-13" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M${x} 35c-4-7 4-9 0-16s4-8 1-13" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
const rock = (color = paint.stone[0]) => `<path d="M4 33c0-11 4-21 12-22s8 5 12 5 8 8 8 17z" fill="${color}" ${line}/>`;
// A find that grandpa's memo does not name keeps its secret until it is found.
const called = (item, state) => state !== "done" && !check && item.before || item.name;
const icons = {
  look: `<circle cx="17" cy="17" r="9.5" fill="var(--cloud)" stroke="${ink}" stroke-width="3.4"/><path d="M24.5 24.5L33 33" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`,
  fish: fish(paint.deep),
  ray: `<path d="M20 5l15 14-15 9-15-9z" fill="var(--butter-edge)" ${line}/><path d="M20 28c0 4 2 6 5 8" fill="none" ${line} stroke-width="2.6"/>${eye(15, 17, 3)}${eye(25, 17, 3)}`,
  kelp: frond(11) + frond(20, paint.kelp[1]) + frond(29),
  hole: rock() + `<path d="M17 33c-2-7 0-13 4-17 2 6 3 11 2 17z" fill="${ink}"/>`,
  school: fish("var(--butter)", 1, -3, .55) + fish("var(--butter)", 17, 3, .55) + fish("var(--butter)", 3, 13, .55),
  coral: `<path d="M20 35V14M20 28c-7-1-10-6-9-13M20 24c7-1 10-6 9-13" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M20 35V14M20 28c-7-1-10-6-9-13M20 24c7-1 10-6 9-13" fill="none" stroke="var(--coral)" stroke-width="5.4" stroke-linecap="round"/>`,
  grouper: fish("var(--butter-edge)") + `<circle cx="20" cy="22" r="1.6" fill="var(--text)"/><circle cx="24" cy="18" r="1.6" fill="var(--text)"/><circle cx="18" cy="15" r="1.4" fill="var(--text)"/>`,
  flag: rock("var(--paper-deep)") + `<path d="M19 24V5" ${line} stroke-width="2.6"/><path d="M19 6l13 5-13 5z" fill="var(--coral)" ${line}/>`,
  sprout: `<path d="M9 16h22l-2 19H11z" fill="var(--cloud)" ${line}/><path d="M20 31c0-8-6-9-6-15M20 31c0-7 6-9 5-16" fill="none" stroke="${paint.kelp[0]}" stroke-width="3.4" stroke-linecap="round"/><path d="M7 15h26" ${line} stroke-width="3"/>`,
  plant: rock("var(--paper-deep)") + `<path d="M19 22c0-7-6-8-5-15M20 22c0-7 7-7 6-14" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M19 22c0-7-6-8-5-15M20 22c0-7 7-7 6-14" fill="none" stroke="${paint.kelp[1]}" stroke-width="3.2" stroke-linecap="round"/>`,
  camera: `<rect x="13" y="6" width="14" height="8" rx="2.5" fill="var(--coral)" ${line}/><rect x="4" y="11" width="32" height="23" rx="5" fill="var(--paper)" ${line}/><circle cx="20" cy="22.5" r="8" fill="var(--butter)" ${line}/><circle cx="20" cy="22.5" r="4.6" fill="var(--text)"/><circle cx="18.4" cy="21" r="1.5" fill="var(--cloud)"/>`,
  forest: rock("var(--paper-deep)") + frond(13, paint.kelp[1]) + frond(24),
  urchin: `<path d="M20 3v34M3 20h34M8 8l24 24M32 8L8 32M12 5l16 30M28 5L12 35M5 12l30 16M35 12L5 28" stroke="var(--text)" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="20" r="9.5" fill="var(--plum)" ${line}/>`,
  ship: `<path d="M3 22h34l-5 12H8z" fill="var(--butter-edge)" ${line}/><path d="M13 22V12h14v10" fill="var(--paper)" ${line}/><path d="M20 12V4m0 1l8 4-8 3" fill="var(--coral)" ${line}/><circle cx="18" cy="17" r="1.8" fill="var(--cloud)" ${line} stroke-width="1.2"/>`,
  turtle: `<path d="M8 13l-5-4M8 27l-5 5M27 12l4-5M27 28l4 5" ${line} stroke="${paint.kelp[0]}" stroke-width="6"/><ellipse cx="18" cy="20" rx="12" ry="10" fill="${paint.kelp[2]}" ${line}/><path d="M12 14l6 6 6-6M12 26l6-6 6 6" fill="none" stroke="var(--mint-text)" stroke-width="1.6"/><circle cx="33" cy="20" r="5" fill="${paint.kelp[1]}" ${line}/>${eye(34, 19, 2.2)}`,
  dolphin: `<path d="M4 27c2-12 12-19 24-17l5-4-1 6c4 3 5 7 5 10-5-3-9-3-13-1-6 3-11 6-20 6z" fill="var(--cloud-edge)" ${line}/><path d="M19 11l2-7 5 7" fill="var(--cloud-edge)" ${line}/>${eye(29, 16, 2.6)}`,
  lock: `<path d="M13 18v-5a7 7 0 0114 0v5" fill="none" stroke="var(--text-soft)" stroke-width="4" stroke-linecap="round"/><rect x="8" y="17" width="24" height="18" rx="5" fill="var(--paper-deep)" stroke="var(--text-soft)" stroke-width="2"/><circle cx="20" cy="25" r="2.6" fill="var(--text-soft)"/><path d="M20 26v4" stroke="var(--text-soft)" stroke-width="2.6" stroke-linecap="round"/>`,
};
const marks = {
  done: svg(`<circle cx="12" cy="12" r="10.5" fill="var(--mint)" stroke="${ink}" stroke-width="2"/><path d="M7 12.5l3.6 3.6L17 9" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`, "0 0 24 24"),
  now: svg(`<circle cx="12" cy="12" r="10.5" fill="var(--butter)" stroke="${ink}" stroke-width="2"/><path d="M9.5 7l8 5-8 5z" fill="${ink}"/>`, "0 0 24 24"),
  open: svg(`<path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.5 6.4L12 16.7 6.1 20l1.5-6.4L2.7 9.2l6.5-.7z" fill="var(--butter)" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`, "0 0 24 24"),
};
const local = key => { try { return localStorage.getItem(key); } catch { return null; } };

let records, progress, chosen;
// What is shown: on the grown-up's map nothing is locked, and what the captain has done still shows.
const stateOf = id => check && progress.states[id] === "locked" ? "open" : progress.states[id];
function chapterState(chapter) {
  const states = chapter.steps.filter(item => !item.bonus).map(item => progress.states[item.id]);
  return states.every(s => s === "done") ? "done" : states.includes("now") ? "now" : states.includes("done") ? "now" : "locked";
}


const frame = $("chart");
const wideMap = matchMedia("(orientation: landscape) and (max-height: 560px) and (min-width: 620px)");
const quietMotion = matchMedia("(prefers-reduced-motion: reduce)");
const cloudWidths = [1.20, 1.30, 1.22, 1.25, 1.13];
const cloudKey = keys.journey + "-map-clouds";
const art = name => new URL("./jeju-art/" + name + ".webp?v=kid62", import.meta.url).href;
const percent = value => (value * 100) + "%";
let chartLayout, boatChapter, distances = [];

// Only chapter openings previously shown by this map are stored here. The first visit
// on an existing save initializes the mask. The ordinary game owns its records.
function newlyOpened() {
  if (check) return 0;
  const mask = chapters.reduce((bits, chapter, i) => bits | (chapterState(chapter) !== "locked" ? 1 << i : 0), 0);
  try {
    const store = localStorage;
    const last = store.getItem(cloudKey);
    store.setItem(cloudKey, String(mask));
    return /^(?:[1-9]|[12][0-9]|3[01])$/.test(last ?? "") ? mask & ~Number(last) : 0;
  } catch {
    return 0;
  }
}
let opening = 0;

function chartPicture(name, className) {
  const picture = new Image();
  picture.alt = "";
  picture.className = className;
  picture.decoding = "async";
  picture.src = art(name);
  return picture;
}

function chartPlace(chapter, i) {
  const state = chapterState(chapter);
  const covered = !check && state === "locked";
  const unveiling = !quietMotion.matches && (opening & (1 << i));
  const [x, , y] = chartLayout.sites[i];
  const [left, top, width, height] = chartLayout.patches[i];
  let patch;
  if (!covered) {
    patch = chartPicture((wideMap.matches ? "wide-" : "portrait-") + chapter.n,
      "site-picture" + (unveiling ? " waiting-cloud" : ""));
    Object.assign(patch.style, { left: percent(left), top: percent(top), width: percent(width), height: percent(height) });
    frame.append(patch);
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "place " + (covered ? "locked" : state === "locked" ? "open" : state);
  button.dataset.chapter = chapter.n;
  button.style.setProperty("--place-x", percent(x));
  button.style.setProperty("--place-y",
    `min(max(${percent(y)}, calc(${percent(top + height)} + var(--tag-clearance))), calc(100% - var(--tag-clearance)))`);
  const stateText = covered ? "아직 못 간 곳" : state === "done" ? "해냈어요" : state === "now" ? "지금 하는 곳" : "";
  button.setAttribute("aria-label", [chapter.n + "장", covered ? "" : chapter.name, stateText].filter(Boolean).join(" · "));
  button.innerHTML = `<span class="chapter-number">${chapter.n}</span>
    ${covered ? svg(icons.lock) : `<span>${chapter.name}</span>`}
    ${!covered && state === "done" ? marks.done : ""}`;
  frame.append(button);

  if (covered || unveiling) {
    const cloud = document.createElement("div");
    cloud.className = "cloud-cover";
    cloud.dataset.chapter = chapter.n;
    const mirrored = i % 2 === 0;
    cloud.classList.toggle("mirrored", mirrored);
    cloud.setAttribute("aria-hidden", "true");
    const isShip = i === chapters.length - 1;
    const cx = isShip ? x + (wideMap.matches ? .012 : .037) : left + width / 2;
    const cy = top + height * .42;
    const span = Math.min(width * cloudWidths[i], wideMap.matches ? .17 : .46);
    // Leave room for each whole lobe to depart inside the edge of the chart.
    const travel = edge => Math.max(0, Math.min(.52, edge / span - .54));
    cloud.style.setProperty("--puff-left-travel", percent(-travel(mirrored ? 1 - cx : cx)));
    cloud.style.setProperty("--puff-right-travel", percent(travel(mirrored ? cx : 1 - cx)));
    Object.assign(cloud.style, {
      left: percent(cx), top: percent(cy),
      width: percent(span),
      animationDelay: -i * .81 + "s",
    });
    const drift = document.createElement("div");
    drift.className = "drift";
    const lobes = ["left", "right", "top"].map(side => chartPicture("cloud-" + side, "cloud-" + side));
    drift.append(...lobes);
    cloud.append(drift);
    frame.append(cloud);
    if (unveiling) {
      // Keep the whole cloud over the spot until the sprites and landmark can paint.
      Promise.allSettled([...lobes, patch].map(image => image.decode())).then(() => {
        if (!cloud.isConnected) return;
        cloud.classList.add("unveiling");
        patch.classList.replace("waiting-cloud", "appearing");
      });
      cloud.addEventListener("animationend", event => {
        if (event.animationName !== "cloud-out-top") return;
        opening &= ~(1 << i);
        cloud.remove();
      });
    }
    if (covered) button.addEventListener("click", () => {
      cloud.classList.remove("shake");
      void cloud.offsetWidth;
      cloud.classList.add("shake");
    });
  }
  button.addEventListener("click", () => pickChapter(chapter));
}

function pickChapter(chapter) {
  show(chapter.n);
  if (!check && chapterState(chapter) === "locked") {
    say(lockLine(nowName()));
    return;
  }
  moveBoat(chapter.n);
}

function moveBoat(n) {
  boatChapter = n;
  if (!distances.length) return;
  $("chart-boat").style.offsetDistance = percent(distances[n - 1]);
}

function resizeRoute() {
  const { width, height } = frame.getBoundingClientRect();
  if (!chartLayout || !width || !height) return;
  let length = 0;
  const walk = [];
  const path = chartLayout.route.map(([u,v], i) => {
    const x = u * width, y = v * height;
    if (i) {
      const [a,b] = chartLayout.route[i - 1];
      length += Math.hypot(x - a * width, y - b * height);
    }
    walk.push(length);
    return (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
  });
  distances = chartLayout.stations.map(t => walk[Math.round(t * (walk.length - 1))] / length);
  const boat = $("chart-boat");
  boat.style.offsetPath = 'path("' + path.join(" ") + '")';
  moveBoat(boatChapter);
}

function drawChart() {
  chartLayout = wideMap.matches ? wide : portrait;
  frame.replaceChildren(chartPicture(wideMap.matches ? "wide" : "portrait", "sea-picture"));
  for (const [i, chapter] of chapters.entries()) chartPlace(chapter, i);
  const boat = document.createElement("div");
  boat.id = "chart-boat";
  boat.setAttribute("aria-hidden", "true");
  boat.append(chartPicture("boat", "dinghy"));
  frame.append(boat);
  resizeRoute();
  // Only selection after the initial berth gets a transition.
  void boat.offsetWidth;
  boat.classList.add("sails");
}
new ResizeObserver(resizeRoute).observe(frame);
wideMap.addEventListener("change", () => {
  drawChart();
  markChosen();
});

// ---- The steps of one chapter ----
function stepButton(item) {
  const state = stateOf(item.id), known = state !== "locked";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "step " + state + (known ? " key" : "") +
    (state === "done" || state === "open" ? " sky" : "") + (item.bonus ? " bonus" : "");
  button.disabled = !known;
  button.dataset.id = item.id;
  const photo = known && progress.states[item.id] !== "locked" ? records.photo(item) : null;
  const picture = document.createElement("span");
  picture.className = "pic";
  if (photo) {
    const image = new Image();
    image.alt = "";
    image.onerror = () => { picture.innerHTML = svg(icons[item.icon]); };
    image.src = photo;
    picture.append(image);
  } else picture.innerHTML = svg(!known ? icons.lock : called(item, state) === item.name ? icons[item.icon] : icons.look);
  const name = document.createElement("b");
  name.textContent = known ? called(item, state) : hidden;
  button.append(picture, name);
  if (marks[state]) {
    const mark = document.createElement("i");
    mark.innerHTML = marks[state];
    button.append(mark);
  }
  const say = { done: "해냈어요. 다시 하기", now: "지금 하는 곳", open: "열려 있어요", locked: "아직 못 간 곳" }[state];
  button.setAttribute("aria-label", (known ? called(item, state) : "자물쇠") + " · " + say);
  button.onclick = () => press(item);
  return button;
}
function show(n, keepLine = false) {
  chosen = chapters.find(chapter => chapter.n === n) ?? chapters[0];
  const known = check || chapterState(chosen) !== "locked";
  $("chapter-name").textContent = chosen.n + "장 · " + (known ? chosen.name : hidden);
  $("step-list").className = "count-" + chosen.steps.length;
  $("step-list").replaceChildren(...chosen.steps.map(stepButton));
  markChosen();
  if (!keepLine) say(rest());
}
function markChosen() {
  for (const button of frame.querySelectorAll(".place")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.chapter) === chosen.n));
  }
}
const nowName = () => { const item = stepOf(progress.now); return item ? called(item, "now") : ""; };
const rest = () => check ? "아이의 기록은 바뀌지 않아요."
  : progress.now ? "노란 단추에서 이어서 해요." : "어디든 다시 가 볼 수 있어요.";
function say(text) {
  $("map-line").textContent = text;
}

// ---- Going ----
function forget() {
  try { sessionStorage.removeItem(visitKey); } catch { /* It only names a step. */ }
}
// The step starts from its beginning: what an earlier visit left in the tab's own store goes first.
function visit(id) {
  const plan = visitPlan(id, check);
  try {
    const store = sessionStorage;
    const names = Array.from({ length: store.length }, (_, i) => store.key(i));
    for (const name of names) if (plan.stale(name)) store.removeItem(name);
    for (const [name, value] of Object.entries(plan.seed)) store.setItem(name, value);
    store.setItem(visitKey, visitNote(plan));
    if (store.getItem(visitKey) === null) throw new Error("no store");
  } catch {
    say("이 브라우저에서는 다시 하기를 열 수 없어요.");
    return;
  }
  if (!plan.cover) return void (location.href = plan.address);
  // Arriving without a referrer, the first chapter opens at its cover and grandpa's first call.
  const link = document.createElement("a");
  link.href = plan.address;
  link.rel = "noreferrer";
  document.body.append(link);
  link.click();
}
function press(item) {
  const state = stateOf(item.id);
  if (state === "locked") return;
  if (state === "now" && !check) {
    forget();
    location.href = journeyAddress(records);
    return;
  }
  visit(item.id);
}

import { okinawaOver, yaeyamaKey } from "./yaeyama-rules.mjs?v=kid62";
import { palauKey } from "./palau-rules.mjs?v=kid62";
import { readYearRecords, seasonAddress, yearProgress, yearSeasons } from "./reef-year.mjs?v=kid62";

function showSeasons() {
  const years = readYearRecords({ getItem: local });
  const { open } = yearProgress(years.farDone, years.year, years.care);
  $("map-seasons").hidden = !check && !years.farDone;
  // The way on to the next sea, for a captain who has finished chapter five.
  $("to-yaeyama").hidden = check || !years.farDone;
  // And on from there, for one who has seen the full moon of its fourth chapter.
  $("to-palau").hidden = check || !(okinawaOver(local(yaeyamaKey)) || local(palauKey));
  const choices = $("map-year").querySelector(".year-choices");
  choices.replaceChildren(...yearSeasons.slice(1).map(season => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key sky compact";
    button.textContent = season.name;
    button.disabled = !check && !open.includes(season.id);
    button.onclick = () => {
      forget();
      location.href = seasonAddress(season.id, true);
    };
    return button;
  }));
}
$("map-seasons").onclick = () => { showSeasons(); $("map-year").showModal(); };
$("to-yaeyama").onclick = () => {
  forget();
  location.href = "yaeyama.html";
};
$("to-palau").onclick = () => {
  forget();
  location.href = "palau.html";
};
$("map-year-close").onclick = () => $("map-year").close();

function render() {
  records = readRecords(local);
  progress = jejuProgress(records);
  document.documentElement.classList.toggle("check", check);
  $("check-band").hidden = !check;
  const current = chapterOf(progress.now);
  const at = chapterOf(query.get("at")) ?? current ?? (progress.finished ? chapters.at(-1) : chapters[0]);
  boatChapter = check ? at.n : (current ?? at).n;
  opening = newlyOpened();
  drawChart();
  show(at.n);
  showSeasons();
}
$("to-boat").onclick = () => {
  forget();
  location.href = "reef.html";
};
render();
if (query.get("at") === "seasons" && !$("map-seasons").hidden) $("map-year").showModal();
// A page kept by the browser shows what the captain has done since.
addEventListener("pageshow", event => { if (event.persisted) render(); });
// The grown-up's map can open one step straight from an address.
if (check && stepOf(query.get("go"))) {
  history.replaceState(null, "", mapAddress(true, query.get("go")));
  visit(query.get("go"));
}
