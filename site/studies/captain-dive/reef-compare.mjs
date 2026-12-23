import { restoreNotePage } from "./reef-restore.mjs?v=kid37";
import { portraits } from "./reef-lines.mjs?v=kid37";
import { bottom, zAt } from "./reef-sea.mjs?v=kid37";
import { DUEL_REACH, inTrackRange, rockBlocksTrack } from "./reef-motion.mjs?v=kid37";

import { crevices, denSite, fieldMemos, fieldScenery, meadow, newFieldState, SCHOOL_ANGLE, stepField } from "./reef-field-memos.mjs?v=kid37";
import { journeyGeneration, journeyKey } from "./reef-settings.mjs?v=kid37";

export const chapterKey = journeyKey + "-chapter-3";
export const chapterNotebookKey = chapterKey + "-notebook";
export function comparisonMode(query) {
  if (query.has("study") || query.has("cliff") || query.has("chase") || query.get("edgeStart") === "1"
      || query.get("habitsTrial") === "1" || query.has("textTrial")) return null;
  if (query.get("chapter") === "3") return "trial";
  return query.has("memo") || query.has("chapter") ? null : "journey";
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
export const finale = scene([
  ["right", "smile", "메모를 다 맞춰 봤구나. 바다는 어떻더냐?"],
  ["left", "curious", "바위틈에 전복과 소라가 거의 없었어요."],
  ["left", "smile", "그래도 어린 물고기들이랑 자바리는 그대로 있었어요! 메모에 없는 산호도 찾았어요."],
  ["right", "smile", "달라진 것도, 그대로인 것도 다 귀한 기록이구나. 이 노트를 수족관에 걸어 두면 어떻겠니?"],
  ["left", "smile", "좋아요! 사람들도 이 바다를 보면 좋겠어요."],
]);
export const morgan = {
  left: portraits.kid, right: { name: "모건", radio: "talk-morgan.webp" },
  lines: [
    ["right", "curious", "안녕하세요, 꼬마 선장님. 저는 바다기억 연구소에서 감태를 연구하는 모건이에요."],
    ["left", "smile", "감태를 연구해요? 그럼 감태 박사님이네요!"],
    ["right", "smile", "좋아요, 감태 박사님! 이 바위 아래가 예전에 어땠는지 아는 사람이 드물어요. 할아버지 메모가 그걸 알려 주네요.", "감태 박사님"],
    ["left", "curious", "바위가 왜 하얗게 변했는지 아세요?"],
    ["right", "smile", "아직 다는 몰라요. 그래서 함께 알아보고 싶어요. 우리 같이 되살려 봐요.", "감태 박사님"],
    ["left", "smile", "네! 좋아요!"],
  ],
};
export const exhibition = ["수족관에 '달라진 바다' 기록을 걸었어요.", "손님들이 기록을 보러 모였어요."];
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
  return { id, x, z, y: bottom(x, z) + 0.75, answer, line, range, sketch: `compare-${id}-past.png?v=kid37` };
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
export const memoTrial = query => comparisonMode(query) === "trial" && /^[1-4]$/u.test(query.get("memo")) ?
  Number(query.get("memo")) : 0;
export const nextMemo = value => value.reported ? fieldMemos.findIndex(memo => !value.seen[memo.id]) : -1;
export const photoCount = value => Number(finished(value.seen)) + fieldMemos.filter(memo => value.seen[memo.id]).length;
// The chase photo stays in the notebook; the aquarium counts it from there,
// so a chase finished before this rule counts too and none counts twice.
export const notebookPhotos = (value, id) => fieldMemos.filter(memo => memo.species === id && value.seen[memo.id]).length;
export const albumLine = "자바리 사진을 수족관에도 더했어요.";
export function recordMemo(value, id, photo) {
  if (fieldMemos[nextMemo(value)]?.id !== id) return false;
  value.seen[id] = hasPhoto(photo) ? photo : true;
  return true;
}
export function storedProgress(storage = () => sessionStorage, key = chapterNotebookKey) {
  let generation;
  return {
  read() {
    const seen = {};
    try {
      const store = storage();
      generation ??= journeyGeneration(store) ?? "";
      const value = JSON.parse(store.getItem(key));
      const asked = value?.asked === true;
      for (const { id } of places) {
        const photo = value?.seen?.[id];
        if (asked && (photo === true || typeof photo === "string" && photo)) {
          seen[id] = hasPhoto(photo) ? photo : true;
        }
      }
      const reported = asked && finished(seen) && value?.reported === true;
      if (reported) for (const { id } of fieldMemos) {
        const photo = value.seen?.[id];
        if (photo !== true && !hasPhoto(photo)) break;
        seen[id] = photo;
      }
      const ending = reported && fieldMemos.every(({ id }) => seen[id]) &&
        Number.isInteger(value.ending) && value.ending >= 1 && value.ending <= 4 ? value.ending : 0;
      return { asked, seen, reported, ...(ending ? { ending } : {}) };
    } catch {
      return { asked: false, seen, reported: false };
    }
  },
  save(value) {
    try {
      const store = storage(), live = journeyGeneration(store) ?? "";
      generation ??= live;
      if (generation !== live) return;
      try {
        store.setItem(key, JSON.stringify(value));
      } catch {
        const seen = Object.fromEntries(Object.keys(value.seen).map(id => [id, true]));
        store.setItem(key, JSON.stringify({ ...value, seen }));
      }
    } catch { /* Preserve this page's observations even if storage is unavailable. */ }
  },
  };
}

function picture(src, label) {
  const figure = document.createElement("figure");
  const frame = document.createElement("div");
  frame.className = "compare-photo";
  if (src) {
    const img = new Image();
    img.onerror = () => img.remove();
    img.src = src;
    img.alt = "";
    frame.append(img);
  }
  figure.append(frame);
  if (label) {
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    figure.append(caption);
  }
  return figure;
}

function pictures(spot, photo) {
  const pair = document.createElement("div");
  pair.className = "compare-pictures";
  if (spot.sketch) pair.append(picture(spot.sketch, "옛 그림"));
  pair.append(picture(hasPhoto(photo) ? photo : null, "지금 모습"));
  return pair;
}

const photoLine = state => "모은 사진 " + photoCount(state) + "/5";
function paragraph(text) {
  const p = document.createElement("p");
  p.textContent = text;
  return p;
}
function pages(state, wall) {
  const kelp = document.createElement("section");
  for (const spot of places) {
    kelp.append(pictures(spot, state.seen[spot.id]));
    if (!wall) kelp.append(paragraph(spot.line));
  }
  const entries = fieldMemos.map(spot => {
    const page = document.createElement("section");
    if (state.seen[spot.id]) {
      page.append(pictures(spot, state.seen[spot.id]));
      if (!wall) page.append(paragraph(spot.line));
    } else {
      page.append(picture(null), paragraph(spot.memo));
    }
    return page;
  });
  return [kelp, ...entries];
}
function loadStyles() {
  if (document.querySelector('link[href^="reef-compare.css"]')) return;
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "reef-compare.css?v=kid37";
  document.head.append(css);
}
export function notebookDialog(state, enableTap, restoreNote = () => null) {
  loadStyles();
  const dialog = document.createElement("dialog");
  dialog.id = "compare-dialog";
  dialog.innerHTML = `<div id="compare-views" hidden></div><div id="compare-prompt" hidden>
    <h2 id="compare-question">${words.ask}</h2><p id="compare-response" role="status"></p>
    <div class="compare-actions">
      <button type="button" data-answer="same">${words.same}</button>
      <button type="button" data-answer="changed">${words.changed}</button>
    </div></div><div id="compare-writing" role="status" hidden></div><div id="compare-notebook" hidden></div>`;
  document.body.append(dialog);
  const ui = name => dialog.querySelector("#compare-" + name);
  const [views, prompt, response, writing, notebook] =
    ["views", "prompt", "response", "writing", "notebook"].map(ui);
  let timer, noteClosed;
  function finishNote() {
    const done = dialog.dataset.mode === "note" ? noteClosed : null;
    noteClosed = null;
    done?.();
  }
  dialog.addEventListener("close", () => { if (!dialog.open) finishNote(); });
  function close() {
    clearTimeout(timer);
    if (!dialog.open) return;
    dialog.close();
    finishNote();
  }
  function open(mode, label) {
    dialog.dataset.mode = mode;
    dialog.setAttribute("aria-labelledby", label);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function showNote(afterClose) {
    noteClosed = typeof afterClose === "function" ? afterClose : null;
    views.hidden = prompt.hidden = writing.hidden = true;
    notebook.hidden = false;
    const title = document.createElement("h2");
    title.id = "compare-note-title";
    title.textContent = "노트";
    const count = paragraph(photoLine(state));
    count.className = "compare-progress";
    notebook.replaceChildren(title, count, ...pages(state, false));
    const restoration = restoreNote();
    if (restoration) notebook.append(restoreNotePage(restoration), ...[restoration.far].filter(Boolean));
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "닫기";
    button.onclick = close;
    enableTap(button);
    notebook.append(button);
    open("note", title.id);
    if (restoration && noteClosed) notebook.querySelector(".restore-note").scrollIntoView({ block: "start" });
    button.focus({ preventScroll: true });
  }
  function showExhibition(index, next, skip) {
    views.hidden = prompt.hidden = writing.hidden = true;
    notebook.hidden = false;
    const frames = document.createElement("div");
    frames.className = "compare-wall";
    frames.append(...pages(state, true));
    const line = document.createElement("button");
    line.type = "button";
    line.id = "compare-exhibit-line";
    line.textContent = exhibition[index];
    line.onclick = next;
    enableTap(line);
    notebook.replaceChildren(frames, line);
    dialog.oncancel = e => { e.preventDefault(); skip(); };
    open("exhibit", line.id);
  }
  function showCapture(spot, photo, write) {
    views.replaceChildren(pictures(spot, photo));
    views.hidden = false;
    notebook.hidden = writing.hidden = true;
    prompt.hidden = !spot.answer;
    response.textContent = "";
    function complete() {
      const { line, message, album } = write();
      prompt.hidden = true;
      writing.replaceChildren();
      if (line) {
        const strong = document.createElement("strong");
        strong.textContent = line;
        writing.append(strong);
      }
      writing.append(message);
      if (album) writing.append(document.createElement("br"), album);
      writing.hidden = false;
      writing.onclick = close;
      dialog.setAttribute("aria-labelledby", writing.id);
      timer = setTimeout(close, album ? 4500 : 3000);
    }
    if (!spot.answer) complete();
    for (const button of prompt.querySelectorAll("button")) {
      button.onclick = () => {
        if (!writing.hidden) return;
        if (correct(spot, button.dataset.answer)) complete();
        else response.textContent = words.again;
      };
      if (!button.dataset.touch) { enableTap(button); button.dataset.touch = "1"; }
    }
    open("compare", spot.answer ? "compare-question" : writing.id);
  }
  const cancel = e => {
    e.preventDefault();
    if (dialog.dataset.mode === "note" || !writing.hidden) close();
  };
  dialog.oncancel = cancel;
  return { showNote, showCapture, showExhibition, close,
    endExhibition() { dialog.oncancel = cancel; close(); },
    get active() { return dialog.open; },
  };
}

export function createCompare(hud, talk, enableTap, trial, startMemo = 0, { fixture = false, restoreNote } = {}) {
  const progress = storedProgress(() => trial ? sessionStorage : localStorage,
    startMemo ? chapterNotebookKey + "-memo-" + startMemo : chapterNotebookKey);
  const state = fixture ? {
    asked: true, reported: true, ending: 4,
    seen: Object.fromEntries([...places, ...fieldMemos].map(({ id }) => [id, true])),
  } : progress.read();
  if (startMemo) {
    state.asked = state.reported = true;
    state.seen = Object.fromEntries([...places, ...fieldMemos.slice(0, startMemo - 1)].map(({ id }) => [id, true]));
    progress.save(state);
  }
  const note = notebookDialog(state, enableTap, restoreNote);
  const notices = hud.querySelector(".bottom-ui");
  const signals = document.createElement("div");
  signals.id = "compare-signal";
  signals.hidden = true;
  signals.setAttribute("aria-hidden", "true");
  hud.append(signals);
  const counter = document.createElement("div");
  counter.id = "compare-progress";
  counter.className = "story";
  counter.hidden = true;
  const photoTotal = document.createElement("span");
  const holes = document.createElement("span");
  holes.id = "crevice-checks";
  holes.setAttribute("role", "img");
  holes.hidden = true;
  for (const _ of crevices) holes.append(document.createElement("i"));
  // The crevice dots sit in their own row under the memo, apart from the photo count.
  const checksRow = document.createElement("div");
  checksRow.id = "crevice-row";
  checksRow.className = "story";
  checksRow.hidden = true;
  checksRow.append(holes);
  counter.append(photoTotal);
  notices.querySelector("#white-memo").after(checksRow, counter);
  const picturesToLoad = [...places, ...fieldMemos].flatMap(p => p.sketch ? [p.sketch] : []);
  picturesToLoad.push(morgan.right.radio + "?v=kid37");
  const art = Promise.all(picturesToLoad.map(src => {
    const image = new Image();
    image.src = src;
    return image.decode().catch(() => {});
  }));
  if (trial) document.documentElement.classList.add("compare-trial");
  let encounter, field, fieldIndex = -1, scenery, previousCenter;
  const activeMemo = () => {
    const index = nextMemo(state);
    return startMemo && index !== startMemo - 1 ? -1 : index;
  };
  const complete = () => state.reported && nextMemo(state) === -1;

  function showSignal(world, spot, fill) {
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
    signals.style.setProperty("--light", fill ?? 0);
    signals.classList.toggle("lighting", fill > 0);
    signals.hidden = point.depth < -1 || point.depth > 1;
  }
  function photograph(world, p) {
    try { return world.compareFrame(p, p.opening); }
    catch { return null; }
  }
  function capture(spot, photo, stop, sound, fieldPhoto = false) {
    stop();
    signals.hidden = true;
    note.showCapture(spot, photo, () => {
      if (fieldPhoto) recordMemo(state, spot.id, photo);
      else state.seen[spot.id] = hasPhoto(photo) ? photo : true;
      progress.save(state);
      sound();
      if (fieldPhoto || finished(state.seen)) return {
        line: spot.id === "coral" ? "메모에 없는 산호를 찾았어요." : fieldPhoto ? spot.line : words.both,
        message: "노트에 사진을 붙였어요. " + photoCount(state) + "/5",
        ...(!trial && spot.species !== undefined && { album: albumLine }),
      };
      return { line: spot.line, message: `${words.wrote} ${recorded(state.seen)}` };
    });
  }
  const seenEnding = step => {
    state.ending = step;
    progress.save(state);
  };
  return {
    art,
    get active() { return note.active; },
    fanAngle(player) {
      return activeMemo() === 1 && distance(player, meadow) < 9 ? SCHOOL_ANGLE : null;
    },
    get shining() { return !!encounter?.lit; },
    get reported() { return state.reported; },
    get ended() { return state.ending === 4; },
    get observing() { return state.asked && !state.reported; },
    get memo() { return activeMemo(); },
    get awaitingBoat() { return !startMemo && complete() && !state.ending; },
    get needsRequest() { return !state.asked; },
    get needsDebrief() { return state.asked && finished(state.seen) && !state.reported; },
    get needsEnding() { return !startMemo && complete() && state.ending !== 4; },
    ask(done) {
      if (state.asked) return done();
      talk(request, () => {
        state.asked = true;
        progress.save(state);
        done();
      });
    },
    display(visible, dive) {
      counter.hidden = !(dive && state.reported && (activeMemo() >= 0 || this.awaitingBoat));
      const text = photoLine(state);
      if (photoTotal.textContent !== text) photoTotal.textContent = text;
      const visited = fieldIndex === 0 ? field.seen.size : 0;
      holes.hidden = activeMemo() !== 0;
      checksRow.hidden = counter.hidden || holes.hidden;
      const checks = visited + "/5";
      if (holes.getAttribute("aria-label") !== checks) holes.setAttribute("aria-label", checks);
      [...holes.children].forEach((dot, i) => dot.classList.toggle("filled", i < visited));
      return visible ? fieldMemos[activeMemo()]?.memo : null;
    },
    status() {
      if (this.awaitingBoat) return words.both;
      if (activeMemo() === 2) return "";
      if (activeMemo() >= 0) return encounter?.lit ? words.shine : words.look;
      if (encounter?.seconds) return words.shine;
      return Object.keys(state.seen).length ? recorded(state.seen) : words.look;
    },
    frame({ world, player, diving, dt, angle, interrupted, stop, sound, radio, chasing }) {
      signals.hidden = true;
      const index = activeMemo();
      if (index !== fieldIndex) {
        fieldIndex = index;
        field = newFieldState();
        previousCenter = null;
      }
      if (index >= 0 && index < 3 && !scenery) scenery = fieldScenery(world);
      scenery?.show(index);
      const onScreen = p => world.onRadarPlane(p, player.y);
      if (index >= 0) {
        encounter = null;
        if (!diving || interrupted || note.active) return;
        if (index === 3) {
          if (!chasing && distance(player, denSite) < 22) showSignal(world, denSite);
          return;
        }
        encounter = stepField(index, field, player, dt, angle, onScreen);
        if (encounter.members) {
          scenery.school(encounter.members, encounter.center, previousCenter);
          previousCenter = encounter.center;
        }
        showSignal(world, encounter.mark, encounter.fill);
        if (encounter.observed?.abalone) field.photo = photograph(world, encounter.observed);
        if (encounter.radio) radio(encounter.radio);
        if (encounter.capture) {
          const p = encounter.capture;
          capture(fieldMemos[index], field.photo ?? photograph(world, p), stop, sound, true);
        }
        return;
      }
      encounter = this.observing && diving && !interrupted ? shineStep(encounter, state.seen, player, dt, angle, false, onScreen) : null;
      const spot = encounter?.spot;
      if (!spot) return;
      showSignal(world, spot, encounter.seconds / SHINE_TIME);
      if (encounter.seconds < SHINE_TIME) return;
      capture(spot, photograph(world, spot), stop, sound);
    },
    captureGrouper(photo, stop, sound) {
      if (activeMemo() === 3) capture(fieldMemos[3], photo, stop, sound, true);
    },
    back(done) {
      if (!this.needsDebrief) return;
      talk(debrief, () => {
        state.reported = true;
        progress.save(state);
        done();
        note.showNote();
      });
    },
    end(done) {
      function morganTalk() {
        note.endExhibition();
        talk(morgan, () => { seenEnding(4); note.showNote(done); });
      }
      function showWall(index) {
        const next = () => {
          seenEnding(index + 2);
          if (index === 0) showWall(1);
          else morganTalk();
        };
        note.showExhibition(index, next, () => { seenEnding(3); morganTalk(); });
      }
      if (!state.ending) talk(finale, () => { seenEnding(1); showWall(0); });
      else if (state.ending < 3) showWall(state.ending - 1);
      else if (state.ending === 3) morganTalk();
    },
    showNote: note.showNote,
    close: note.close,
  };
}
