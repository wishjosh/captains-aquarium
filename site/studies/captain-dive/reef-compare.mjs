import { portraits } from "./reef-lines.mjs?v=kid34";
import { bottom, zAt } from "./reef-sea.mjs?v=kid34";
import { DUEL_REACH, inTrackRange, rockBlocksTrack } from "./reef-motion.mjs?v=kid34";

import { journeyKey } from "./reef-settings.mjs?v=kid34";

export const chapterKey = journeyKey + "-chapter-3";
export const chapterNotebookKey = chapterKey + "-notebook";
export function comparisonMode(query) {
  if (query.get("chapter") === "3") return "trial";
  if (!query.has("study") && !query.has("cliff") && query.get("edgeStart") !== "1"
      && query.get("habitsTrial") !== "1" && !query.has("textTrial")) return "journey";
  return null;
}
export const collectedAll = (record, species) => species.every((_, i) => record.counts[i] > 0);
export const chapterRecord = count => ({
  counts: Array(count).fill(1),
  giftSeen: true, rockMemoSeen: true, kelpRadioSeen: true,
  tutorial: { opening: true, near: true, joined: true, bowl: true },
});

const scene = lines => ({ left: portraits.kid, right: portraits.grandpa, lines });
export const request = scene([
  ["right", "smile", "꼬마 선장, 부탁이 하나 있단다."],
  ["left", "smile", "네, 할아버지! 뭔데요?"],
  ["right", "curious", "네가 본 하얀 바위가 자꾸 마음에 걸리는구나. 내 노트에는 그 아래가 온통 감태숲이라고 적혀 있거든."],
  ["left", "curious", "감태숲이요? 제가 봤을 때는 바위가 하얬어요."],
  ["right", "curious", "나는 이제 물에 들어갈 수 없으니, 네가 대신 봐 주면 좋겠구나. 내 메모가 지금 바다와 맞는지 말이다."],
  ["left", "smile", "네! 그대로인지, 달라졌는지 보고 올게요."],
]);
export const debrief = scene([
  ["right", "smile", "잘 다녀왔니? 바다는 어떻더냐?"],
  ["left", "curious", "갯바위 바로 아래는 달라졌어요. 감태가 거의 없고 바위가 하얬어요."],
  ["right", "curious", "그랬구나…. 내가 어릴 땐 거기가 가장 무성했는데."],
  ["left", "smile", "그래도 조금 더 나가면 감태숲이 그대로 있어요!"],
  ["right", "smile", "남아 있다니 다행이구나. 달라진 것도, 그대로인 것도 노트에 적어 두자."],
  ["left", "curious", "그런데 왜 달라졌을까요?"],
  ["right", "curious", "나도 그게 궁금하단다. 다른 메모도 하나씩 맞춰 보자꾸나."],
]);
export const words = {
  look: "메모에 적힌 자리를 찾아봐요.",
  shine: "할아버지 그림과 맞춰 봐요.",
  ask: "메모 그대로인가요?",
  same: "그대로예요",
  changed: "달라졌어요",
  again: "그림과 바다를 다시 한번 견주어 봐요.",
  wrote: "노트에 적었어요.",
  farther: "더 먼 바다도 맞춰 봐요.",
  nearer: "갯바위 아래도 맞춰 봐요.",
  both: "다 봤어요! 배로 돌아가요.",
};

function place(id, x, meters, answer, line, range) {
  const z = zAt(meters);
  return { id, x, z, y: bottom(x, z) + 0.75, answer, line, range, sketch: `compare-${id}-past.png?v=kid34` };
}
// The kelp covers a wide band, so its mark reaches swimmers going straight out.
export const places = [
  place("white", 2.1, 26, "changed", "갯바위 바로 아래: 감태가 거의 없다. 바위가 하얗게 변했다.", 6.5),
  place("forest", -7, 45, "same", "조금 더 바깥: 감태숲이 남아 있다.", 17),
];
// Bleached rocks round the first place: x, metres offshore, half sizes, colour.
// The same rocks appear in ordinary dives and in the comparison photograph.
export const bareRocks = [
  [.3, 27.5, 1.15, .5, .9, "#fff6e6"], [2.5, 28.2, 1.25, .52, .8, "#ffeede"],
  [4.3, 27.2, 1, .46, .85, "#fff2d9"], [-.2, 25.3, .95, .4, .75, "#ffeede"],
  [4.4, 24.9, 1.1, .44, .8, "#fff6e6"], [2.9, 23.9, .9, .36, .65, "#fff2d9"],
  [1, 23.9, .75, .32, .6, "#fff6e6"],
];
export const SHINE_TIME = 1.2, CLOSE_RANGE = 1.4, LIGHT_FADE = .3, LAST_RANGE = 24;
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

// `onScreen` moves a place to where its mark appears at the swimmer's height,
// the way fish are matched, so the fan lights what it visibly covers.
// Touching the mark with the air bubble counts from any side.
// Swimming past lets the light fade slowly: circling back picks up where it was.
export function shineStep(previous, seen, swimmer, dt, angle, interrupted, onScreen = p => p) {
  // With one place noted, the arrow to the last one carries across the kelp beds.
  const spot = places.find(p => !seen[p.id] &&
    distance(swimmer, p) <= (Object.keys(seen).length ? LAST_RANGE : p.range));
  if (!spot || interrupted) return { spot, seconds: 0 };
  const mark = onScreen(spot);
  const lit = (distance(swimmer, mark) <= CLOSE_RANGE ||
    inTrackRange("duel", mark.x - swimmer.x, mark.z - swimmer.z, swimmer.heading, DUEL_REACH, angle)) &&
    !rockBlocksTrack(swimmer, spot);
  const held = spot === previous?.spot ? previous.seconds : 0;
  return { spot, lit, seconds: lit ? Math.min(SHINE_TIME, held + dt) : Math.max(0, held - dt * LIGHT_FADE) };
}

export const correct = (spot, answer) => spot.answer === answer;
export const finished = seen => places.every(p => !!seen[p.id]);
export const recorded = seen => finished(seen) ? words.both : seen.white ? words.farther : words.nearer;

// Keeps the mark on screen, below the notes, and turns its arrow toward the place.
export function edgeMark(point, width, height, top = height * .44) {
  const left = 34, right = width - 34, low = Math.max(top, height * .86);
  const x = Math.min(right, Math.max(left, point.x)), y = Math.min(low, Math.max(top, point.y));
  const away = point.x < 0 || point.x > width || point.y < 0 || point.y > height;
  return away ? { x, y, away, turn: Math.atan2(point.y - y, point.x - x) } : { ...point, away };
}
const hasPhoto = value => typeof value === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/u.test(value);
export const storedProgress = (storage = () => sessionStorage) => ({
  read() {
    const seen = {};
    try {
      const value = JSON.parse(storage().getItem(chapterNotebookKey));
      const asked = value?.asked === true;
      for (const { id } of places) {
        const photo = value?.seen?.[id];
        if (asked && (photo === true || typeof photo === "string" && photo)) {
          seen[id] = hasPhoto(photo) ? photo : true;
        }
      }
      return { asked, seen, reported: asked && finished(seen) && value?.reported === true };
    } catch {
      return { asked: false, seen, reported: false };
    }
  },
  save(value) {
    try {
      const store = storage();
      try {
        store.setItem(chapterNotebookKey, JSON.stringify(value));
      } catch {
        const seen = Object.fromEntries(Object.keys(value.seen).map(id => [id, true]));
        store.setItem(chapterNotebookKey, JSON.stringify({ ...value, seen }));
      }
    } catch { /* Preserve this page's observations even if storage is unavailable. */ }
  },
});

function picture(src, label) {
  const figure = document.createElement("figure");
  const img = new Image();
  img.onerror = () => figure.remove();
  img.src = src;
  img.alt = "";
  const caption = document.createElement("figcaption");
  caption.textContent = label;
  figure.append(img, caption);
  return figure;
}

function pictures(spot, photo) {
  const pair = document.createElement("div");
  pair.className = "compare-pictures";
  pair.append(picture(spot.sketch, "옛 그림"));
  if (hasPhoto(photo)) pair.append(picture(photo, "지금 모습"));
  return pair;
}

export function createCompare(hud, talk, enableTap, trial) {
  const progress = storedProgress(() => trial ? sessionStorage : localStorage);
  const state = progress.read();
  const notices = hud.querySelector(".bottom-ui");
  const signals = document.createElement("div");
  signals.id = "compare-signal";
  signals.hidden = true;
  signals.setAttribute("aria-hidden", "true");
  hud.append(signals);
  const dialog = document.createElement("dialog");
  dialog.id = "compare-dialog";
  dialog.innerHTML = `
    <div id="compare-views"></div>
    <div id="compare-prompt">
      <h2 id="compare-question">${words.ask}</h2>
      <p id="compare-response" role="status"></p>
      <div class="compare-actions">
        <button type="button" data-answer="same">${words.same}</button>
        <button type="button" data-answer="changed">${words.changed}</button>
      </div>
    </div>
    <div id="compare-writing" role="status" hidden></div>
    <div id="compare-notebook" hidden></div>`;
  hud.after(dialog);
  const get = name => dialog.querySelector("#compare-" + name);
  const [views, prompt, response, writing, notebook] =
    ["views", "prompt", "response", "writing", "notebook"].map(get);
  const buttons = [...dialog.querySelectorAll("button")];
  let current, encounter, photo, writeTimer;

  function acknowledge() {
    clearTimeout(writeTimer);
    if (dialog.open) dialog.close();
    current = encounter = null;
  }
  dialog.oncancel = event => {
    event.preventDefault();
    if (!notebook.hidden) acknowledge();
  };
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "reef-compare.css?v=kid34";
  document.head.append(css);
  const art = Promise.all(places.map(spot => {
    const image = new Image();
    image.src = spot.sketch;
    return image.decode().catch(() => {});
  }));
  if (trial) document.documentElement.classList.add("compare-trial");

  function showNote() {
    views.hidden = prompt.hidden = writing.hidden = true;
    notebook.hidden = false;
    const title = document.createElement("h2");
    title.id = "compare-note-title";
    title.textContent = "노트";
    notebook.replaceChildren(title);
    for (const spot of places) {
      const entry = document.createElement("section");
      const line = document.createElement("p");
      line.textContent = spot.line;
      entry.append(pictures(spot, state.seen[spot.id]), line);
      notebook.append(entry);
    }
    const next = document.createElement("p");
    next.className = "compare-next-memo";
    next.textContent = "다음 메모는 준비하고 있어요.";
    notebook.append(next);
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "닫기";
    close.onclick = acknowledge;
    enableTap(close);
    notebook.append(close);
    dialog.dataset.mode = "note";
    dialog.setAttribute("aria-labelledby", title.id);
    dialog.showModal();
    close.focus();
  }

  return {
    art,
    get active() { return dialog.open; },
    get shining() { return !!encounter?.lit; },
    get reported() { return state.reported; },
    get observing() { return state.asked && !state.reported; },
    get needsRequest() { return !state.asked; },
    get needsDebrief() { return state.asked && finished(state.seen) && !state.reported; },
    ask(done) {
      if (state.asked) return done();
      talk(request, () => {
        state.asked = true;
        progress.save(state);
        done();
      });
    },
    status() {
      if (encounter?.seconds) return words.shine;
      return Object.keys(state.seen).length ? recorded(state.seen) : words.look;
    },
    frame({ world, player, diving, dt, angle, interrupted, stop, sound }) {
      encounter = this.observing && diving && !interrupted ? shineStep(encounter, state.seen, player, dt, angle, false,
        p => world.onRadarPlane(p, player.y)) : null;
      const spot = encounter?.spot;
      signals.hidden = true;
      if (!spot) return;
      const point = world.project(spot);
      const width = hud.clientWidth, height = hud.clientHeight;
      const away = point.x < 0 || point.x > width || point.y < 0 || point.y > height;
      const top = away ? notices.getBoundingClientRect().bottom - hud.getBoundingClientRect().top + 22 : undefined;
      const mark = edgeMark(point, width, height, top);
      signals.style.left = mark.x + "px";
      signals.style.top = mark.y + "px";
      signals.style.setProperty("--turn", (mark.turn ?? 0) + "rad");
      signals.classList.toggle("away", mark.away);
      signals.style.setProperty("--light", encounter.seconds / SHINE_TIME);
      signals.classList.toggle("lighting", encounter.seconds > 0);
      signals.hidden = point.depth < -1 || point.depth > 1;
      if (encounter.seconds < SHINE_TIME) return;
      current = spot;
      try { photo = world.compareFrame(spot); }
      catch { photo = null; }
      signals.hidden = true;
      stop();
      views.replaceChildren(pictures(spot, photo));
      views.hidden = prompt.hidden = false;
      writing.hidden = notebook.hidden = true;
      response.textContent = "";
      for (const button of buttons) {
        button.onclick = () => {
          if (!current || !writing.hidden) return;
          if (!correct(current, button.dataset.answer)) {
            response.textContent = words.again;
            return;
          }
          state.seen[current.id] = hasPhoto(photo) ? photo : true;
          progress.save(state);
          sound();
          prompt.hidden = true;
          writing.replaceChildren();
          const line = document.createElement("strong");
          line.textContent = current.line;
          writing.append(line, `${words.wrote} ${recorded(state.seen)}`);
          writing.hidden = false;
          writing.onclick = acknowledge;
          dialog.setAttribute("aria-labelledby", writing.id);
          writeTimer = setTimeout(acknowledge, 3000);
        };
      }
      dialog.dataset.mode = "compare";
      dialog.setAttribute("aria-labelledby", "compare-question");
      dialog.showModal();
      views.scrollIntoView({ block: "nearest" });
    },
    back(done) {
      if (!this.needsDebrief) return;
      talk(debrief, () => {
        state.reported = true;
        progress.save(state);
        done();
        showNote();
      });
    },
    showNote,
    close: acknowledge,
  };
}
