// The Jeju map: pick a chapter on grandpa's chart, then one of its steps.
// The captain's own records are read here and never written; a step that is done again runs in the tab's own store.
import { chapters, chapterOf, hidden, jejuProgress, journeyAddress, lockLine, mapAddress, readRecords, stepOf, visitKey,
  visitNote, visitPlan } from "./jeju-rules.mjs?v=kid47";
import { paint } from "./palette.mjs?v=kid47";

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

// ---- The chart ----
const spots = [[98, 116], [254, 150], [112, 214], [252, 272], [108, 338]];
function chart() {
  const waves = [[196, 104], [300, 118], [60, 168], [196, 196], [308, 206], [40, 262], [170, 300], [316, 330], [214, 362], [30, 372], [150, 244]]
    .map(([x, y]) => `<path d="M${x} ${y}q5-5 10 0t10 0" fill="none" stroke="var(--paper)" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`).join("");
  const kelpAt = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0c-4-7 4-9 0-16s3-7 1-11" fill="none" stroke="${paint.kelp[0]}" stroke-width="5" stroke-linecap="round"/><path d="M9 1c-3-6 3-8 0-13s2-6 1-9" fill="none" stroke="${paint.kelp[1]}" stroke-width="4.4" stroke-linecap="round"/><path d="M-9 1c3-6-3-8 0-13" fill="none" stroke="${paint.kelp[1]}" stroke-width="4.4" stroke-linecap="round"/></g>`;
  const stone = (x, y, w, color, edge = ink) => `<path d="M${x} ${y}c0-${w * .55} ${w * .3}-${w * .8} ${w * .55}-${w * .8}s${w * .5} ${w * .25} ${w * .55} ${w * .8}z" fill="${color}" stroke="${edge}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const way = `M${spots[0]} C160 92 232 108 ${spots[1]} S176 196 ${spots[2]} S196 252 ${spots[3]} S168 322 ${spots[4]}`;
  return `<svg id="chart" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid meet">
  <defs>
    <linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${paint.sky}"/><stop offset=".42" stop-color="${paint.surface}"/><stop offset="1" stop-color="${paint.deep}"/></linearGradient>
  </defs>
  <rect x="-500" y="-300" width="1360" height="1100" fill="url(#deep)"/>
  ${waves}
  <path d="M-500-300H860V44C700 70 560 96 430 88 330 82 268 58 196 64 120 70 64 98-30 88-170 72-330 58-500 44Z" fill="${paint.sand}" stroke="${ink}" stroke-width="2.4"/>
  <path d="M-500-300H860V30C700 56 560 82 430 74 330 68 268 44 196 50 120 56 64 84-30 74-170 58-330 44-500 30Z" fill="var(--mint)"/>
  <path d="M128 42l62-44 22 15 20-12 66 43z" fill="${paint.kelp[0]}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M176 8l14-10 22 15 20-12 12 8-12 6-9-6-11 9-12-8-12 6z" fill="var(--paper)" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
  <g transform="translate(52 66)"><path d="M-9 14h18l-4-30h-10z" fill="var(--paper)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M-7 2h14l-1-8h-12z" fill="var(--coral)"/><rect x="-6" y="-24" width="12" height="8" fill="var(--butter)" stroke="${ink}" stroke-width="2"/><path d="M-8-24l8-8 8 8z" fill="var(--coral)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>
  <g transform="translate(300 62)" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"><path d="M-22 8v-12l9-7 9 7v12z" fill="var(--paper)"/><path d="M-2 8V-2l8-6 8 6V8z" fill="var(--butter)"/><path d="M-24-4l11-9 11 9M-4-2l10-8 10 8" fill="none" stroke="var(--coral)" stroke-width="2.6"/></g>
  ${stone(20, 104, 26, paint.basalt[0])}${stone(40, 108, 18, paint.basalt[1])}${stone(150, 96, 16, paint.basalt[0])}
  ${kelpAt(168, 150)}${kelpAt(196, 142, .9)}${kelpAt(222, 152, .8)}${kelpAt(142, 158, .8)}${kelpAt(300, 170, .9)}${kelpAt(322, 160, .7)}
  ${stone(60, 236, 30, "var(--paper)", paint.stone[2])}${stone(84, 240, 20, paint.sand, paint.stone[2])}${stone(148, 232, 18, "var(--paper)", paint.stone[2])}
  ${stone(280, 300, 28, "var(--paper)", paint.stone[2])}${kelpAt(292, 286, .55)}${kelpAt(304, 296, .5)}${stone(206, 296, 16, paint.sand, paint.stone[2])}${kelpAt(213, 289, .45)}
  <g transform="translate(300 232)"><path d="M-26 8c2-14 10-24 22-25s22 10 27 25z" fill="${paint.kelp[0]}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M-30 8h60" stroke="${paint.sand}" stroke-width="4" stroke-linecap="round"/></g>
  <g transform="translate(318 362)" stroke="${ink}" stroke-linejoin="round"><circle r="21" fill="var(--paper)" stroke-width="2"/><path d="M0-17l5 17-5 17-5-17z" fill="var(--coral)" stroke-width="1.4"/><path d="M-17 0l17-5 17 5-17 5z" fill="var(--paper)" stroke-width="1.4"/><text y="-23" text-anchor="middle" font-size="11" font-weight="800" fill="${ink}" stroke="none">N</text></g>
  <path d="${way}" fill="none" stroke="var(--paper)" stroke-width="7" stroke-linecap="round" opacity=".8"/>
  <path id="way" d="${way}" fill="none" stroke="var(--coral-text)" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9"/>
  <g id="places"></g>
</svg>`;
}
function place(chapter, [x, y]) {
  const state = check ? "open" : chapterState(chapter), known = state !== "locked";
  const mark = state === "done" ? `<g transform="translate(15 -19)"><circle r="10" fill="var(--mint)" stroke="${ink}" stroke-width="2"/><path d="M-5 0l3.4 3.6L5-3.4" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : state === "locked" ? `<g transform="translate(13 -30) scale(.62)">${icons.lock}</g>` : "";
  // The small boat waits where the story goes on.
  const boat = !check && state === "now" ? `<g class="boat" transform="translate(-34 -34)"><path d="M0 12h26l-4 9H4z" fill="var(--butter-edge)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M13 12V-4l11 12z" fill="var(--paper)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>` : "";
  const name = known || check ? chapter.name : hidden;
  return `<g class="place ${state}" data-chapter="${chapter.n}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${chapter.n}장 ${known || check ? chapter.name : "아직 못 간 곳"}">
    <circle class="glow" r="30"/><circle class="disc" r="23"/><text class="num" y="9" text-anchor="middle">${chapter.n}</text>${mark}${boat}
    <text class="name" y="42" text-anchor="middle">${name}</text></g>`;
}

// ---- The steps of one chapter ----
function stepButton(item) {
  const state = stateOf(item.id), known = state !== "locked";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "step " + state + (item.bonus ? " bonus" : "");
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
  button.onclick = () => press(item, button);
  return button;
}
function show(n, keepLine = false) {
  chosen = chapters.find(chapter => chapter.n === n) ?? chapters[0];
  const known = check || chapterState(chosen) !== "locked";
  $("chapter-name").textContent = chosen.n + "장 · " + (known ? chosen.name : hidden);
  $("step-list").className = "count-" + chosen.steps.length;
  $("step-list").replaceChildren(...chosen.steps.map(stepButton));
  for (const node of document.querySelectorAll(".place")) node.classList.toggle("chosen", Number(node.dataset.chapter) === chosen.n);
  if (!keepLine) say(rest());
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
function press(item, button) {
  const state = stateOf(item.id);
  if (state === "locked") {
    say(lockLine(nowName()));
    button.classList.remove("shake");
    void button.offsetWidth;
    button.classList.add("shake");
    return;
  }
  if (state === "now" && !check) {
    forget();
    location.href = journeyAddress(records);
    return;
  }
  visit(item.id);
}

function render() {
  records = readRecords(local);
  progress = jejuProgress(records);
  document.documentElement.classList.toggle("check", check);
  $("check-band").hidden = !check;
  $("sea-map").innerHTML = chart();
  $("places").innerHTML = chapters.map((chapter, i) => place(chapter, spots[i])).join("");
  for (const node of document.querySelectorAll(".place")) {
    const pick = () => {
      const n = Number(node.dataset.chapter);
      show(n);
      if (!check && chapterState(chapters[n - 1]) === "locked") say(lockLine(nowName()));
    };
    node.addEventListener("click", pick);
    node.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      pick();
    });
  }
  const at = chapterOf(query.get("at")) ?? chapterOf(progress.now) ?? (progress.finished ? chapters.at(-1) : chapters[0]);
  show(at.n);
}
$("to-boat").onclick = () => {
  forget();
  location.href = "reef.html";
};
render();
// A page kept by the browser shows what the captain has done since.
addEventListener("pageshow", event => { if (event.persisted) render(); });
// The grown-up's map can open one step straight from an address.
if (check && stepOf(query.get("go"))) {
  history.replaceState(null, "", mapAddress(true, query.get("go")));
  visit(query.get("go"));
}
