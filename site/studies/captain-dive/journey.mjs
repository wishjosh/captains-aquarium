import { species } from "./rules.mjs?v=1";
import { sprite } from "./journey-art.mjs?v=polyone1";
import { initialRecord } from "./reef-motion.mjs?v=fish10";
import { background, habitats, setupJourneyDive } from "./journey-dive.mjs";

const $ = (id) => document.getElementById(id);
const tc = $("aquarium").getContext("2d");
const KEY = "captain-dive-jeju-journey-v1";
// This 2D page knows the first three species. Later ones, caught in the 3D
// dive, pass through its saves untouched.
const OWN = 3;
let beyond = { counts: [], target: null };
function clean(raw) {
  const full = initialRecord(raw);
  beyond = {
    counts: full.counts.slice(OWN),
    target: full.target >= OWN ? full.target : null,
  };
  return {
    ...full,
    counts: full.counts.slice(0, OWN),
    target: beyond.target === null ? full.target : null,
  };
}
let record = { counts: [0, 0, 0], target: null, runs: 0 },
  saveOk = true;
try {
  record = clean(JSON.parse(localStorage.getItem(KEY) || "null"));
} catch {
  saveOk = false;
}
let stage = "harbor",
  view = "book",
  selected = 0;
const fresh = new Set();

const dive = setupJourneyDive({
  onCatch,
  onFinish: finish,
  drawIdle: (animation) => {
    if (stage === "harbor" && view === "tank") drawTank(animation);
  },
  highlight: (index) => record.target === index,
  showAreaLabels: true,
});

function save() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...record,
        counts: [...record.counts, ...beyond.counts],
        target: record.target ?? beyond.target,
      }),
    );
    saveOk = true;
  } catch {
    saveOk = false;
  }
  $("storage-note").textContent = saveOk
    ? "모은 기록은 이 기기·브라우저에 저장돼요."
    : "저장 공간을 사용할 수 없어 현재 창에서만 기록을 이어가요.";
}
function portrait(canvas, index, known = true) {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  if (known) sprite(c, index, canvas.width / 2, canvas.height / 2, 5);
  else {
    c.font = "bold 28px system-ui";
    c.fillStyle = "#bed4c5";
    c.textAlign = "center";
    c.fillText("?", canvas.width / 2, canvas.height / 2 + 10);
  }
}
function renderBook() {
  $("progress").textContent = record.counts.filter(Boolean).length + "/3";
  $("cards").replaceChildren();
  species.forEach((s, i) => {
    const b = document.createElement("button");
    b.className =
      "card" +
      (record.target === i ? " target" : "") +
      (fresh.has(i) ? " new" : "");
    const c = document.createElement("canvas");
    c.width = 110;
    c.height = 72;
    portrait(c, i, record.counts[i] > 0);
    const d = document.createElement("div"),
      title = document.createElement("strong"),
      note = document.createElement("small");
    title.textContent = s.name;
    note.textContent =
      record.target === i
        ? "다음 탐사 목표"
        : record.counts[i]
          ? record.counts[i] + "마리 수집"
          : "아직 수집 전 · 위치 보기";
    d.append(title, note);
    b.append(c, d);
    b.onclick = () => detail(i);
    $("cards").append(b);
  });
  $("target-label").textContent =
    record.target === null
      ? "감태숲의 세 친구를 만나러 가요."
      : "다음 목표 · " +
        species[record.target].name +
        " / " +
        habitats[record.target];
  $("tank-caption").textContent = record.counts.some(Boolean)
    ? record.counts.filter(Boolean).length +
      "종이 함께 헤엄쳐요. 카드를 열어 다음 친구도 찾아봐요."
    : "생물을 모으면 이곳에서 함께 헤엄쳐요.";
}
function harbor(next = "book") {
  stage = "harbor";
  view = next;
  dive.cancel();
  $("harbor").hidden = false;
  $("result").hidden = true;
  $("book").hidden = next !== "book";
  $("tank").hidden = next !== "tank";
  $("book-tab").setAttribute("aria-pressed", String(next === "book"));
  $("tank-tab").setAttribute("aria-pressed", String(next === "tank"));
  $("book-tab").disabled = false;
  $("tank-tab").disabled = false;
  renderBook();
}
function detail(i) {
  selected = i;
  portrait($("portrait"), i, true);
  $("fish-name").textContent = species[i].name;
  $("fish-note").textContent =
    species[i].note + " 이 구역에서는 " + habitats[i] + "에서 만나요.";
  $("fish-count").textContent = record.counts[i]
    ? "지금까지 " + record.counts[i] + "마리 수집"
    : "다음 탐사에서 첫 만남을 기록해요.";
  $("choose").textContent =
    record.target === i ? "이 생물을 목표로 탐사" : "다음 목표로 선택";
  $("detail").showModal();
}
function start() {
  stage = "dive";
  fresh.clear();
  $("harbor").hidden = true;
  $("result").hidden = true;
  $("book-tab").disabled = true;
  $("tank-tab").disabled = true;
  const title =
    record.target === null
      ? "감태숲 · 자유 탐사"
      : "목표 · " + species[record.target].name;
  dive.start(species.map((_, index) => index), title);
}
function onCatch(index) {
  const first = !record.counts[index];
  if (first) fresh.add(index);
  record.counts[index]++;
  $("progress").textContent = record.counts.filter(Boolean).length + "/3";
  save();
  return (
    (first ? "첫 만남! " : "") +
    species[index].name +
    " 수집" +
    (record.target === index ? " · 목표 달성!" : "")
  );
}
function finish(haul) {
  stage = "result";
  record.runs++;
  save();
  $("result").hidden = false;
  $("book-tab").disabled = false;
  $("tank-tab").disabled = false;
  const total = haul.reduce((a, b) => a + b, 0);
  $("result-title").textContent = total
    ? total + "마리와 함께 돌아왔어요"
    : "바다에서 돌아왔어요";
  $("haul").replaceChildren();
  species.forEach((s, i) => {
    if (haul[i]) {
      const p = document.createElement("p");
      p.textContent =
        s.name + " " + haul[i] + "마리" + (fresh.has(i) ? " · 첫 수집!" : "");
      $("haul").append(p);
    }
  });
  if (!total) {
    const p = document.createElement("p");
    p.textContent = "도감에서 목표 생물의 위치를 확인해 봐요.";
    $("haul").append(p);
  }
  renderBook();
}
function drawTank(animation) {
  background(tc, 360, 260, animation);
  record.counts.forEach((n, s) => {
    if (!n) return;
    const x = 180 + Math.sin(animation * [0.45, 0.32, 0.6][s] + s * 2) * 125,
      y = 65 + s * 62 + Math.sin(animation + s) * 8;
    sprite(
      tc,
      s,
      x,
      y,
      3,
      Math.cos(animation * [0.45, 0.32, 0.6][s] + s * 2) < 0,
    );
    tc.font = "12px system-ui";
    tc.textAlign = "center";
    tc.fillStyle = "#e6edcf";
    tc.fillText(species[s].name, x, y + 27);
  });
}
window.addEventListener("storage", (e) => {
  if (e.key === KEY && stage === "harbor") {
    try {
      record = clean(JSON.parse(e.newValue));
      renderBook();
    } catch {}
  }
});

$("depart").onclick = start;
$("to-book").onclick = () => harbor("book");
$("to-tank").onclick = () => harbor("tank");
$("book-tab").onclick = () => harbor("book");
$("tank-tab").onclick = () => harbor("tank");
$("close").onclick = () => $("detail").close();
$("choose").onclick = () => {
  record.target = selected;
  save();
  $("detail").close();
  harbor("book");
};
const initialTab = new URLSearchParams(globalThis.location?.search || "").get("view") === "tank" ? "tank" : "book";
window.addEventListener("pageshow", event => {
  if (!event.persisted || stage !== "harbor") return;
  try { record = clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch {}
  renderBook();
});
harbor(initialTab);
