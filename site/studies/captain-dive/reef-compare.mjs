import { restoreNotePage } from "./reef-restore.mjs?v=kid77";
import { portraits } from "./reef-lines.mjs?v=kid77";
import { bottom, zAt } from "./reef-sea.mjs?v=kid77";

import { abaloneIn, coralHint, coralSite, crevices, denSite, fieldMemos, fieldScenery, newFieldState, stepSchool } from "./reef-field-memos.mjs?v=kid77";
import { journeyGeneration, journeyKey, rememberGame } from "./reef-settings.mjs?v=kid77";
import { visitNow, visitWords } from "./jeju-rules.mjs?v=kid77";
import { storyCollected } from "./reef-species.mjs?v=kid77";
import { handPhoto } from "./hand-photo.mjs?v=kid77";
import { cameraGesture, hideHandCamera } from "./hand-gestures.mjs?v=kid77";

export const chapterKey = journeyKey + "-chapter-3";
export function comparisonMode(query) {
  if (query.get("habitsTrial") === "1") return null;
  if (query.get("chapter") === "3") return "trial";
  return query.has("memo") || query.has("chapter") ? null : "journey";
}
// The request is heard once the story's thirteen species are home (reef-species.mjs).
export const collectedAll = record => storyCollected(record?.counts);
export const chapterRecord = count => ({
  counts: Array(count).fill(1),
  giftSeen: true, rockMemoSeen: true, kelpRadioSeen: true,
  tutorial: { opening: true, near: true, joined: true, bowl: true },
});

import { request, requestFor, debrief, finale, morgan, chapterNotebookKey } from "./reef-compare-lines.mjs?v=kid77";
import { paint } from "./palette.mjs?v=kid77";
export { request, debrief, finale, morgan, chapterNotebookKey };
export const forestNoteChecked = "captain-check-forest-note-closed";
export const exhibition = ["수족관에 '달라진 바다' 기록을 걸었어요.", "손님들이 기록을 보러 모였어요."];
// The camera's own lines, added after the first trial of this chapter.
export const cameraWords = {
  shoot: "사진 찍기",
  here: "옛 그림의 그 자리예요.",
  hole: "바위틈이에요.",
  empty: "비어 있어요.",
  school: "어린 물고기 떼예요.",
  scattered: "놀라서 흩어졌어요. 가만히 있으면 다시 모여요.",
  coral: "잠깐, 할아버지 그림엔 이게 없는데?",
};
export const words = {
  look: "메모에 적힌 자리를 찾아봐요.",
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
  return { id, x, z, y: bottom(x, z) + 0.75, answer, line, range, sketch: `compare-${id}-past.png?v=kid77` };
}
// The kelp covers a wide band, so its mark reaches swimmers going straight out.
export const places = [
  place("white", 2.1, 26, "changed", "갯바위 바로 아래: 감태가 거의 없다. 바위가 하얗게 변했다.", 6.5),
  place("forest", -7, 45, "same", "조금 더 바깥: 감태숲이 남아 있다.", 17),
];
// Bleached rocks round the first place: x, metres offshore, half sizes, colour.
// The same rocks appear in ordinary dives and in the comparison photograph.
export const bareRocks = [
  [.3, 27.5, 1.15, .5, .9, paint.memo.bareA], [2.5, 28.2, 1.25, .52, .8, paint.memo.bareB],
  [4.3, 27.2, 1, .46, .85, paint.memo.bareC], [-.2, 25.3, .95, .4, .75, paint.memo.bareB],
  [4.4, 24.9, 1.1, .44, .8, paint.memo.bareA], [2.9, 23.9, .9, .36, .65, paint.memo.bareC],
  [1, 23.9, .75, .32, .6, paint.memo.bareA],
];
// Within NEAR the button comes up, and it stays until LEAVE. TAG: the name and glow show.
export const NEAR = 4, LEAVE = 4.8, TAG = 9, LAST_RANGE = 24, SHOT_TIME = .45;
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

// `onScreen` moves a place to where it appears at the swimmer's height, the way
// fish are matched. The way the captain faces never matters.
export function nearStep(previous, spots, swimmer, onScreen = p => p, near = NEAR, leave = LEAVE) {
  const away = p => distance(swimmer, onScreen(p));
  if (previous?.near && spots.includes(previous.spot) && away(previous.spot) <= leave)
    return { spot: previous.spot, near: true, away: away(previous.spot) };
  const spot = spots.reduce((best, p) => !best || away(p) < away(best) ? p : best, null);
  return spot ? { spot, near: away(spot) <= near, away: away(spot) } : null;
}
// With one place noted, the arrow to the last one carries across the kelp beds.
export const openPlaces = (seen, swimmer) => places.filter(p => !seen[p.id] &&
  distance(swimmer, p) <= (Object.keys(seen).length ? LAST_RANGE : p.range));
// Turns the captain to the subject along the shorter way round.
export function faceSubject(heading, swimmer, spot, amount) {
  const turn = Math.atan2(spot.x - swimmer.x, swimmer.z - spot.z) - heading;
  return heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * amount;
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
      return { asked, seen, reported, ...(asked && value.missedRockMemo === true && { missedRockMemo: true }), ...(ending ? { ending } : {}) };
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
      rememberGame(store);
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
    page.dataset.photoMemo = spot.id;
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
  css.href = "reef-compare.css?v=kid77";
  document.head.append(css);
}
export function notebookDialog(state, enableTap, restoreNote = () => null) {
  loadStyles();
  const dialog = document.createElement("dialog");
  dialog.id = "compare-dialog";
  dialog.innerHTML = `<div id="compare-views" hidden></div><div id="compare-prompt" hidden>
    <h2 id="compare-question">${words.ask}</h2><p id="compare-detail" hidden></p><p id="compare-response" role="status"></p>
    <div class="compare-actions">
      <button type="button" class="key sky compact" data-answer="same">${words.same}</button>
      <button type="button" class="key sky compact" data-answer="changed">${words.changed}</button>
    </div></div><div id="compare-writing" role="status" hidden></div><div id="compare-notebook" hidden></div>`;
  document.body.append(dialog);
  const ui = name => dialog.querySelector("#compare-" + name);
  const [views, prompt, response, writing, notebook] =
    ["views", "prompt", "response", "writing", "notebook"].map(ui);
  let timer, noteClosed, captureClosed;
  function finishNote() {
    const done = dialog.dataset.mode === "note" ? noteClosed : null;
    const afterCapture = captureClosed;
    noteClosed = captureClosed = null;
    done?.();
    afterCapture?.();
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
  function showNote(afterClose, latest = null) {
    clearTimeout(timer);
    noteClosed = typeof afterClose === "function" ? afterClose : null;
    views.hidden = prompt.hidden = writing.hidden = true;
    notebook.hidden = false;
    const title = document.createElement("h2");
    title.id = "compare-note-title";
    title.textContent = latest ? "방금 남긴 기록" : "노트";
    notebook.replaceChildren(title);
    if (latest) {
      const page = document.createElement("section");
      page.className = "compare-latest";
      page.append(latest.pictures, paragraph(latest.spot.line));
      notebook.append(page);
      const all = document.createElement("button");
      all.type = "button";
      all.className = "key sky compact";
      all.textContent = "전체 노트 보기";
      all.onclick = () => showNote(afterClose);
      enableTap(all);
      notebook.append(all);
    } else {
      const count = paragraph(photoLine(state));
      count.className = "compare-progress";
      notebook.append(count, ...pages(state, false));
    }
    const restoration = latest ? null : restoreNote();
    if (restoration) notebook.append(restoreNotePage(restoration), ...[restoration.far, restoration.forest].filter(Boolean));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key quiet-key compact";
    button.textContent = latest ? "바다로 돌아가기" : "닫기";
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
    line.className = "key hit";
    const words = document.createElement("span"), cue = document.createElement("span");
    words.textContent = exhibition[index];
    cue.className = "key next-key";
    cue.textContent = "다음";
    line.append(words, cue);
    line.onclick = next;
    enableTap(line);
    notebook.replaceChildren(frames, line);
    dialog.oncancel = e => { e.preventDefault(); skip(); };
    open("exhibit", line.id);
  }
  function showCapture(spot, photo, write, reviewPhoto, afterClose) {
    const kelp = spot.id === "white" || spot.id === "forest";
    const detail = ui("detail");
    ui("question").textContent = kelp ? "지금 바위는 어떤 모습인가요?" : words.ask;
    detail.textContent = kelp ? "옛 그림과 지금 사진에서 바위가 얼마나 드러나는지 살펴봐요. 바위에 붙은 긴 갈색 바닷말이 감태예요." : "";
    detail.hidden = !kelp;
    prompt.querySelector('[data-answer="same"]').textContent = kelp ? "감태가 바위를 덮고 있어요" : words.same;
    prompt.querySelector('[data-answer="changed"]').textContent = kelp ? "하얀 바위가 드러나 있어요" : words.changed;
    views.replaceChildren(pictures(spot, photo));
    views.hidden = false;
    notebook.hidden = writing.hidden = true;
    prompt.hidden = !spot.answer;
    response.textContent = "";
    function complete() {
      const { line, message, album } = write();
      captureClosed = afterClose;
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
      const done = document.createElement("button");
      done.type = "button";
      done.className = "key quiet-key compact";
      done.textContent = reviewPhoto ? "바다로 돌아가기" : "닫기";
      done.onclick = close;
      enableTap(done);
      writing.onclick = reviewPhoto ? null : close;
      if (reviewPhoto) {
        const review = document.createElement("button"), actions = document.createElement("div");
        review.type = "button";
        review.className = "key primary compact";
        review.textContent = "노트에서 사진 보기";
        review.onclick = () => showNote(null, { spot, pictures: views.firstElementChild });
        enableTap(review);
        actions.className = "compare-review-actions";
        actions.append(review, done);
        writing.append(actions);
      } else {
        writing.append(done);
        timer = setTimeout(close, album ? 4500 : 3000);
      }
      dialog.setAttribute("aria-labelledby", writing.id);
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

export function createCompare(hud, talk, enableTap, trial, startMemo = 0, { fixture = false, restoreNote, onKelpReady, rockMemoSeen } = {}) {
  const progress = storedProgress(() => trial ? sessionStorage : localStorage,
    startMemo ? chapterNotebookKey + "-memo-" + startMemo : chapterNotebookKey);
  const state = fixture ? {
    asked: true, reported: true, ending: 4,
    seen: Object.fromEntries([...places, ...fieldMemos].map(({ id }) => [id, true])),
  } : progress.read();
  if (startMemo) {
    state.asked = state.reported = true;
    state.seen = Object.fromEntries([...places, ...fieldMemos.slice(0, startMemo - 1)].map(({ id }) => [id, (window.captainPractice && state.seen[id]) || true]));
    progress.save(state);
  }
  const note = notebookDialog(state, enableTap, restoreNote);
  const notices = hud.querySelector(".bottom-ui");
  const signals = document.createElement("div");
  signals.id = "compare-signal";
  signals.className = "away";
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
  const el = (tag, id, text = "") => {
    const node = document.createElement(tag);
    node.id = id;
    node.hidden = true;
    node.textContent = text;
    return node;
  };
  // Come close, hold the camera and let go when the frame lights up.
  const shutter = el("button", "photo-button");
  shutter.className = "key art-key hand";
  shutter.type = "button";
  shutter.innerHTML = `<svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="46" fill="var(--paper)" stroke="var(--text)" stroke-width="2.8"/>
    <use href="#icon-cam" transform="scale(1.25)"/></svg><b>${cameraWords.shoot}</b>`;
  const subject = el("div", "photo-subject");
  subject.className = "tag";
  // Grandpa's drawing of the nearest place stays in the corner while looking for it.
  const sketch = el("figure", "photo-sketch"), drawing = new Image(), caption = document.createElement("figcaption");
  drawing.alt = "";
  caption.textContent = "할아버지의 옛 그림";
  sketch.append(drawing, caption);
  const print = el("figure", "photo-print"), printed = new Image(), says = document.createElement("figcaption");
  print.setAttribute("role", "status");
  printed.alt = "";
  print.append(printed, says);
  hud.append(shutter, subject, print);
  // The button shows the camera unless another chapter's work is on it.
  const cameraFace = shutter.innerHTML;
  let face = cameraFace, lent = false, borrowedBy;
  // The crevice dots sit in their own row under the memo, apart from the photo count.
  const checksRow = document.createElement("div");
  checksRow.id = "crevice-row";
  checksRow.className = "story";
  checksRow.hidden = true;
  checksRow.append(holes);
  counter.append(photoTotal);
  notices.querySelector("#white-memo").after(sketch, checksRow, counter);
  const picturesToLoad = [...places, ...fieldMemos].flatMap(p => p.sketch ? [p.sketch] : []);
  picturesToLoad.push(morgan.right.radio + "?v=kid77");
  const art = Promise.all(picturesToLoad.map(src => {
    const image = new Image();
    image.src = src;
    return image.decode().catch(() => {});
  }));
  if (trial) document.documentElement.classList.add("compare-trial");
  let encounter, field, fieldIndex = -1, scenery, previousCenter, shot = null, asked = false, printLeft = 0, glow;
  let manual = false, steady, posedPlayer, posedCaptain;
  const aim = handPhoto(hud, shutter, { over: true, accepts: () => manual, start() { steady?.(); return true; } });
  function cameraArms(captain) { cameraGesture(posedCaptain.T, captain, aim.pose); }
  function releaseArms() {
    if (posedPlayer?.hands === cameraArms) {
      delete posedPlayer.hands;
      delete posedPlayer.treads;
      delete posedPlayer.bend;
    }
    if (posedCaptain) hideHandCamera(posedCaptain.captain);
    posedPlayer = posedCaptain = null;
  }
  shutter.addEventListener("pointerdown", e => {
    if (manual || e.button) return;
    e.preventDefault();
    asked = true;
  });
  shutter.addEventListener("click", () => { if (!manual) asked = true; });
  shutter.addEventListener("contextmenu", e => e.preventDefault());
  // A soft light on the subject itself, drawn over it so that it shows from any side.
  function makeGlow({ scene, T }) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ink = canvas.getContext("2d"), fade = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, paint.glow.core);
    fade.addColorStop(.45, paint.glow.halo + "88");
    fade.addColorStop(1, paint.glow.halo + "00");
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 64, 64);
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(canvas), transparent: true,
      blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0 }));
    sprite.visible = false;
    scene.add(sprite);
    return sprite;
  }
  // `keep`: a picture was just taken and the sea goes on: the camera still has to come down.
  function rest(keep = false) {
    aim.cancel();
    if (!keep) {
      releaseArms();
      manual = false;
    }
    asked = false;
    shot = null;
    shutter.hidden = subject.hidden = true;
    if (glow) glow.visible = false;
  }
  // Everything the chapter shows around one subject. Returns it once the shutter falls.
  // `tag`: how far off its name shows. `edge`: an arrow points to it from further away.
  // `ready`: the subject is in position (the young fish can still scatter).
  function approach(world, player, dt, spots, name, size, light, stop, onScreen,
    { tag = TAG, edge = true, ready = true, near: reach, leave, button = cameraFace, gesture = false,
      photoSubject = name, targetPoint, frameSize, wide = false, cameraPose = true } = {}) {
    if (!gesture && manual) { aim.cancel(); releaseArms(); }
    manual = gesture;
    steady = stop;
    if (face !== button) shutter.innerHTML = face = button;
    encounter = nearStep(encounter, spots, player, onScreen, reach, leave);
    glow ??= makeGlow(world);
    const { spot, near, away } = encounter ?? {};
    const shown = !!spot && (away < tag || !!shot);
    glow.visible = shown;
    subject.hidden = !shown || (gesture && aim.held);
    shutter.hidden = !near || !!shot || asked;
    if (!spot) { rest(); return; }
    if (!shown) { if (edge) showSignal(world, spot); }
    else {
      const point = world.project({ ...spot, y: spot.y + size * .3 });
      subject.textContent = name;
      subject.classList.toggle("near", near);
      // Keep the name clear of the notes on the left and the chart and buttons on the right.
      const frame = hud.getBoundingClientRect(), side = point.x > hud.clientWidth - 150 && document.querySelector("#guide-note-open");
      const clear = Math.max(notices.getBoundingClientRect().bottom, side ? side.getBoundingClientRect().bottom : 0) - frame.top;
      // A name at the rim of the screen is kept whole, one just past the rim is not shown cut in half,
      // and the one the button is for is always in sight.
      const width = hud.clientWidth, inside = point.x > 0 && point.x < width, x = near || inside ? Math.max(50, Math.min(width - 50, point.x)) : point.x;
      if (!near && !inside) subject.hidden = true;
      subject.style.transform = `translate(-50%, -100%) translate(${x}px, ${Math.max(point.y - 26, clear + 34)}px)`;
      glow.position.set(spot.x, spot.y, spot.z);
      glow.scale.setScalar(size);
      glow.material.opacity = Math.max(0, Math.min(1, (tag - away) / 3 + (tag < TAG ? .4 : 0))) * (near ? .62 + .16 * Math.sin(performance.now() / 260) : .34) * light;
    }
    if (gesture) {
      const target = world.project(targetPoint ?? { ...spot, y: spot.y + size * .13 });
      if (aim.held && cameraPose) player.heading = faceSubject(player.heading, player, onScreen(spot), 1 - Math.exp(-dt * 11));
      const taken = aim.step(dt, target, { enabled: !!near, valid: !!near && ready,
        width: frameSize ?? size * 28, wide, subject: photoSubject });
      if (cameraPose && aim.pose) {
        posedPlayer = player;
        posedCaptain = world;
        player.bend = .001;
        player.hands = cameraArms;
        player.treads = true;
      } else releaseArms();
      if (taken) { rest(true); return spot; }
      return;
    }
    if (asked && near && !shot) {
      stop();
      if (ready) shot = { spot, left: SHOT_TIME };
    }
    if (ready || !near) asked = false;
    if (!shot) return;
    shot.left -= dt;
    player.heading = faceSubject(player.heading, player, onScreen(shot.spot), 1 - Math.exp(-dt * 11));
    if (shot.left > 0) return;
    const taken = shot.spot;
    rest();
    return taken;
  }
  const activeMemo = () => {
    const index = nextMemo(state);
    return startMemo && index !== startMemo - 1 ? -1 : index;
  };
  const complete = () => state.reported && nextMemo(state) === -1;

  // An arrow at the rim for a subject out of view. Nothing is drawn over one in view.
  function showSignal(world, spot) {
    const point = world.project(spot);
    const width = hud.clientWidth, height = hud.clientHeight;
    const away = point.x < 0 || point.x > width || point.y < 0 || point.y > height;
    signals.hidden = !away || point.depth < -1 || point.depth > 1;
    if (signals.hidden) return;
    const top = notices.getBoundingClientRect().bottom - hud.getBoundingClientRect().top + 22;
    const mark = edgeMark(point, width, height, top);
    signals.style.left = mark.x + "px";
    signals.style.top = mark.y + "px";
    signals.style.setProperty("--turn", (mark.turn ?? 0) + "rad");
  }
  function photograph(world, p, halfWidth) {
    try { return world.compareFrame(p, p.opening, { ...(halfWidth && { halfWidth }), extraHidden: glow ? [glow] : [] }); }
    catch { return null; }
  }
  function capture(spot, photo, stop, sound, fieldPhoto = false) {
    stop();
    signals.hidden = true;
    if (window.captainPractice && !window.captainPractice.records.photoCheck && !window.captainPractice.records.forestCheck)
      sessionStorage.setItem("captain-check-shot-" + spot.id, "1");
    note.showCapture(spot, photo, () => {
      if (fieldPhoto) recordMemo(state, spot.id, photo);
      else state.seen[spot.id] = hasPhoto(photo) ? photo : true;
      progress.save(state);
      sound();
      // The strip names what follows, so the second place reads like the first.
      if (fieldPhoto || finished(state.seen)) return {
        line: spot.id === "coral" ? "메모에 없는 산호를 찾았어요." : spot.line,
        message: again ? visitWords.photo : "노트에 사진을 붙였어요. " + photoCount(state) + "/5",
        ...(!trial && spot.species !== undefined && { album: albumLine }),
      };
      return { line: spot.line, message: `${again ? visitWords.seen : words.wrote} ${recorded(state.seen)}` };
    }, (!again || window.captainPractice) && hasPhoto(photo), () => {
      if (!fieldPhoto && finished(state.seen) && !state.reported) onKelpReady?.();
    });
  }
  // Done again from the map, nothing is kept: the camera says so instead of naming the notebook.
  const again = !!visitNow();
  const seenEnding = step => {
    state.ending = step;
    progress.save(state);
  };
  return {
    art,
    get active() { return note.active; },
    get shining() { return !!shot || aim.pose > 0 && manual; },
    get showingPhoto() { return printLeft > 0; },
    // No fish is followed while the camera has a subject.
    get workingCamera() { return !!shot || aim.held || asked; },
    get busy() { return this.workingCamera || !!encounter?.near; },
    get shutter() { return shutter.hidden ? null : shutter; },
    press() { if (manual) return aim.press(); if (!shutter.hidden) asked = true; return !shutter.hidden; },
    // Where the chart and the arrow point for the crevices: the nearest one not yet looked into.
    crevice(player) {
      return nearStep(null, crevices.filter(p => !field?.seen.has(p)), player)?.spot ?? null;
    },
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
      // The rock memo can appear later in this very dive. Replay the version Jin heard.
      const sawMemo = rockMemoSeen?.() === true;
      talk(requestFor(sawMemo), () => {
        state.asked = true;
        if (!sawMemo) state.missedRockMemo = true;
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
      const checks = visited + "/" + crevices.length;
      if (holes.getAttribute("aria-label") !== checks) holes.setAttribute("aria-label", checks);
      [...holes.children].forEach((dot, i) => dot.classList.toggle("filled", i < visited));
      const place = this.observing && dive && !note.active && !shot
        ? encounter?.spot?.sketch ? encounter.spot : places.find(p => !state.seen[p.id]) : null;
      sketch.hidden = !place;
      if (place && drawing.getAttribute("src") !== place.sketch) drawing.src = place.sketch;
      return visible ? fieldMemos[activeMemo()]?.memo : null;
    },
    // `brief`: the task strip says where to go; this line only answers the light.
    status(brief = false) {
      if (this.awaitingBoat) return brief ? "" : words.both;
      if (activeMemo() === 1 && encounter?.near) return field.gathered && !asked ? cameraWords.school : cameraWords.scattered;
      if (activeMemo() === 2) return encounter?.near ? cameraWords.coral : "";
      if (activeMemo() === 0) return encounter?.near ? cameraWords.hole : "";
      if (activeMemo() >= 0) return brief ? "" : words.look;
      if (encounter?.near) return cameraWords.here;
      return brief ? "" : Object.keys(state.seen).length ? recorded(state.seen) : words.look;
    },
    // `interrupted` waits for passing notices; `occupied` only for a duel or a return.
    frame({ world, player, diving, dt, interrupted, occupied, stop, sound, radio, chase, flash }) {
      signals.hidden = true;
      if (printLeft > 0 && (printLeft -= dt) <= 0) print.hidden = true;
      const index = activeMemo();
      if (index !== fieldIndex) {
        fieldIndex = index;
        field = newFieldState();
        if (index === 0 && startMemo === 1) {
          const practice = window.captainPractice?.records;
          const count = practice?.lastCrevice ? crevices.length - 1 : practice?.secondCrevice ? 1 : 0;
          for (const hole of crevices.slice(0, count)) field.seen.add(hole);
        }
        previousCenter = null;
        encounter = null;
        rest();
      }
      if (index >= 0 && index < 3 && !scenery) scenery = fieldScenery(world);
      if (index === 2 && diving && !note.active && !field.coralBrief) {
        field.coralBrief = true;
        radio("이번엔 내 메모에 없는 것도 찾아보렴. 어떤 모습인지 사진으로 보여 다오.", {
          id: "compare-new-thing", valid: () => activeMemo() === 2,
        });
      }
      scenery?.show(index);
      if (lent) return void (lent = false);
      borrowedBy = undefined;
      const onScreen = p => world.onRadarPlane(p, player.y);
      if (index === 0) {
        scenery.abalone(abaloneIn(field.seen));
        if (!diving || occupied || note.active) { encounter = null; return rest(); }
        const hole = approach(world, player, dt, crevices.filter(p => !field.seen.has(p)), "바위틈", 3.4, 1, stop, onScreen, { gesture: true });
        if (!hole) return;
        flash();
        const photo = photograph(world, hole, 1.75);
        field.seen.add(hole);
        if (window.captainPractice) sessionStorage.setItem("captain-check-shot-crevice-" + field.seen.size, "1");
        encounter = null;
        if (field.seen.size === crevices.length) return capture(fieldMemos[0], photo, stop, sound, true);
        if (photo) printed.src = photo;
        printed.hidden = !photo;
        says.textContent = cameraWords.empty;
        print.hidden = false;
        printLeft = 2.2;
        return;
      }
      if (index > 0) {
        if (index === 1) {
          const { members, gathered } = stepSchool(field, player, dt, onScreen);
          scenery.school(members, field.school, previousCenter);
          previousCenter = { ...field.school };
          field.gathered = gathered;
        }
        if (!diving || occupied || note.active) { encounter = null; return rest(); }
        if (index === 3) {
          // Three blocks tire it. Then it holds still for the same camera, from any side.
          if (chase?.posing) {
            if (!approach(world, player, dt, [chase.posing], "자바리", 4.6, .5, stop, onScreen, { near: 7, leave: 8, gesture: true })) return;
            flash();
            chase.taken(photograph(world, chase.posing));
          } else if (!chase?.active && distance(player, denSite) < 22) showSignal(world, denSite);
          encounter = null;
          return rest();
        }
        const place = index === 1
          ? approach(world, player, dt, [field.school], "어린 물고기 떼", 5, .5, stop, onScreen, { ready: field.gathered, gesture: true })
          : approach(world, player, dt, [coralSite], "이건 뭘까?", 4, .8, stop, onScreen, { tag: 5.2, edge: false, gesture: true });
        const hint = index === 2 && !interrupted ? coralHint(field, dt) : null;
        if (hint) radio(hint, { valid: () => activeMemo() === index });
        if (!place) return;
        flash();
        encounter = null;
        return capture(fieldMemos[index], photograph(world, place, index === 1 ? 2.4 : 2.7), stop, sound, true);
      }
      if (!this.observing || !diving || occupied || note.active) { encounter = null; return rest(); }
      const place = approach(world, player, dt, openPlaces(state.seen, player), "옛 그림의 자리", 5.6, .42, stop, onScreen, { gesture: true });
      if (!place) return;
      flash();
      encounter = null;
      capture(place, photograph(world, place), stop, sound);
    },
    // Chapter four's beds wear the same name, light and button. `taken` comes once the captain has turned.
    borrow(world, player, dt, spots, name, size, light, stop, options) {
      lent = true;
      borrowedBy = options?.borrower;
      const taken = approach(world, player, dt, spots, name, size, light, stop, p => world.onRadarPlane(p, player.y), options);
      const met = { taken, spot: encounter?.spot ?? null, near: !!encounter?.near, turning: shot?.spot ?? null, held: aim.held };
      if (taken) encounter = null;
      return met;
    },
    cancelPhoto(borrower) { if (manual && borrowedBy === borrower) rest(); },
    openPhotoCheck({ id, mode, image }, world, stop, sound) {
      if (!window.captainPractice) return;
      const spot = startMemo ? fieldMemos[startMemo - 1] : places.find(place => place.id === id);
      if (!spot || spot.id !== id) return;
      // Render the normal subject for the comparison without requiring another dive.
      // The moving grouper is only at the camera after a chase, so use its existing album image.
      let photo = image;
      if (!startMemo) photo = photograph(world, spot);
      else if (id !== "grouper") {
        scenery ??= fieldScenery(world);
        scenery.show(startMemo - 1);
        if (id === "abalone") {
          scenery.abalone(crevices.at(-1));
          photo = photograph(world, crevices.at(-1), 1.75);
        } else if (id === "young") {
          const school = newFieldState();
          const { members } = stepSchool(school, { x: 0, z: 0 }, 0);
          scenery.school(members, school.school);
          photo = photograph(world, school.school, 2.4);
        } else photo = photograph(world, coralSite, 2.7);
      }
      if (mode === "compare" && spot.answer) capture(spot, photo, stop, sound, !!startMemo);
      else if (mode === "note") {
        state.seen[id] = hasPhoto(photo) ? photo : true;
        progress.save(state);
        note.showNote(() => sessionStorage.setItem("captain-check-" + id + "-note-closed", "1"),
          { spot, pictures: pictures(spot, photo) });
      }
    },
    captureGrouper(photo, stop, sound) {
      if (activeMemo() === 3) capture(fieldMemos[3], photo, stop, sound, true);
    },
    // In the water only the greeting differs; the report itself advances once.
    back(done, { first, afterNote } = {}) {
      if (!this.needsDebrief) return;
      const [side, face] = debrief.lines[0];
      const scene = first ? { ...debrief, lines: [[side, face, first], ...debrief.lines.slice(1)] } : debrief;
      talk(scene, () => {
        if (state.reported) return afterNote?.();
        state.reported = true;
        progress.save(state);
        done();
        afterNote?.();
      });
    },
    get progress() { return state; },
    // Take what another tab has saved since, so a talk heard there is not offered again here.
    sync() {
      if (fixture || startMemo) return;
      const saved = progress.read();
      if (!state.asked && saved.missedRockMemo) state.missedRockMemo = true;
      state.asked ||= saved.asked;
      for (const [id, photo] of Object.entries(saved.seen)) state.seen[id] ||= photo;
      state.reported ||= saved.reported;
      if ((saved.ending ?? 0) > (state.ending ?? 0)) state.ending = saved.ending;
    },
    get crevices() { return fieldIndex === 0 && field ? field.seen.size : 0; },
    // The same pages for the one notebook, once the first report has opened them.
    pages() {
      if (!state.reported) return [];
      const title = document.createElement("h2"), count = paragraph(photoLine(state));
      title.textContent = "달라진 바다";
      count.className = "compare-progress";
      const restoration = restoreNote();
      return [title, count, ...pages(state, false),
        ...(restoration ? [restoreNotePage(restoration), ...[restoration.far, restoration.forest].filter(Boolean)] : [])];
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
