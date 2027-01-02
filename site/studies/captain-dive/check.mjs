import { items, stages, groups, stageOf, placeName, lifeGroup, byName, edition, changedEdition, playsAs, makeRecords, photoFiles, pastEntry } from "./check-items.mjs?v=kid78";
import { words, noteLength, readMarks, readPlace, fixScopes, markCopied, fixText, withoutFixes } from "./check-marks.mjs?v=kid78";
import { returnChoices } from "./check-return.mjs?v=kid78";

const $ = id => document.getElementById(id);
$("return-game").onclick = () => {
  const choices = returnChoices();
  if (choices.length === 1) {
    location.href = choices[0].page;
    return;
  }
  $("resume-choices").replaceChildren(...choices.map(({ name, page }) => {
    const link = document.createElement("a");
    link.className = "key compact sky";
    link.href = page;
    link.textContent = name;
    return link;
  }));
  $("resume").showModal();
};
const markKey = "captain-check-marks", placeKey = "captain-check-place";
const kinds = { talk: "대화", play: "동작", scene: "장면" };
const filters = { all: "모두", ...kinds, changed: "이번에 바뀐 것" };
const titleOf = it => it.title ?? it.name;
const hash = name => "#" + encodeURIComponent(name);
const linkTo = name => "check.html" + hash(name);
let last, active, frame, records, watcher, completed, prepared, seenTalk;
let nextItem, seenPanel, feedbackTimer;
const itemLabel = it => placeName(it) + " · " + it.order + "번 · " + titleOf(it);
let savedMarks = null;
try { savedMarks = localStorage.getItem(markKey); }
catch { /* Marks still work for the current visit. */ }
let kept = readMarks(savedMarks, edition, items.map(it => it.name), playsAs);
let { marks, notes } = kept;
function writeMarks(record) {
  const text = JSON.stringify({ edition, ...record });
  localStorage.setItem(markKey, text);
  savedMarks = text;
}
function keepMarks() {
  try { writeMarks(kept); }
  catch { /* The current marks still work until the room closes. */ }
}
// The list stays where it was left, a closed page included. Only a tab here, or Previous and Next, moves it.
let place = null, scrolled = null;
try { place = localStorage.getItem(placeKey); } catch { /* It starts at the first chapter. */ }
place = readPlace(place, stages, groups, Object.keys(filters), items.map(it => it.name));
last = byName(place.last);
function keepPlace() {
  try { localStorage.setItem(placeKey, JSON.stringify(place)); }
  catch { /* The place still holds until the room closes. */ }
}
function moveTo(it) {
  place.stage = stageOf(it);
  place.chapter[place.stage] = it.group;
  place.last = it.name;
  if (!visible(it)) place.filter = "all";
  keepPlace();
}

window.captainCheckRecords = owner => owner === frame ? records : undefined;
const visible = ({ kind, changed }) => place.filter === "all" || (place.filter === "changed" ? changed === changedEdition : kind === place.filter);
function tabs(parent, options, selected, select) {
  $(parent).replaceChildren(...options.map(([id, label]) => {
    const tab = Object.assign(document.createElement("button"), { type: "button", className: "key compact sky", textContent: label });
    tab.setAttribute("aria-pressed", String(id === selected));
    tab.onclick = () => {
      select(id);
      keepPlace();
      list();
      $(parent).querySelector('[aria-pressed="true"]')?.focus();
    };
    return tab;
  }));
}
function clearFrame() {
  clearInterval(watcher);
  clearTimeout(feedbackTimer);
  feedbackTimer = null;
  const old = frame;
  frame = null;
  life?.room?.close();
  life = null;
  old?.remove();
  $("game").replaceChildren();
  records = null;
}

// ---- The animals ----
// One page shows them all and draws their small pictures: it stays while the animals of one stage are open, behind the list too.
let life = null;
const pictures = new Map();
function lifePage(stage) {
  if (life?.stage === stage && life.owner === frame) return life;
  clearFrame();
  const owner = document.createElement("iframe"), mine = life = { stage, owner, room: null };
  mine.ready = new Promise(done => { mine.done = done; });
  frame = owner;
  records = { localStorage: new Map(), sessionStorage: new Map() };
  owner.name = "captain-check";
  owner.title = "생물";
  owner.src = "check-life.html?v=" + edition;
  $("game").append(owner);
  watcher = setInterval(() => watch(active, owner), 100);
  return mine;
}
window.captainCheckLife = (owner, room) => {
  if (owner !== life?.owner) return;
  life.room = room;
  life.done(room);
};
// The small pictures are drawn one at a time, the ones on the screen first, with a rest between them for the finger that scrolls.
let drawing = 0;
async function drawPictures(rows) {
  const mine = ++drawing, waiting = new Set(), show = row => {
    const from = pictures.get(row.dataset.item);
    if (from) row.querySelector("canvas").getContext("2d").drawImage(from, 0, 0);
    return !!from;
  };
  for (const row of rows) if (!show(row)) waiting.add(row);
  if (!waiting.size) return;
  const near = new Set(), eye = new IntersectionObserver(seen => { for (const { target, isIntersecting } of seen) if (isIntersecting) near.add(target); else near.delete(target); }, { rootMargin: "120px 0px" });
  for (const row of waiting) eye.observe(row);
  const { stage } = place, room = await lifePage(stage).ready;
  while (waiting.size && mine === drawing) {
    await new Promise(done => setTimeout(done, 40));
    if (mine !== drawing) break;
    const row = rows.find(it => waiting.has(it) && near.has(it));
    if (!row || document.hidden) { await new Promise(done => setTimeout(done, 120)); continue; }
    waiting.delete(row);
    eye.unobserve(row);
    try {
      const picture = await room.picture(stage, byName(row.dataset.item).life);
      pictures.set(row.dataset.item, picture);
      show(row);
    } catch (error) { console.error(error); row.classList.add("bare"); } // the name still reads
  }
  eye.disconnect();
}
// The scene where an animal is met. Its list stays where it was: 목록 leads back to it.
function meet(it) {
  history.replaceState({ practice: true, from: it.name }, "", hash(it.meet));
  open(byName(it.meet));
}

function list(restoreFocus = false) {
  active = null;
  $("finished").hidden = true;
  $("game").hidden = false;
  const alive = place.chapter[place.stage] === lifeGroup(place.stage);
  if (alive) {
    lifePage(place.stage).room?.rest();
    if (Object.hasOwn(kinds, place.filter)) place.filter = "all";
  } else clearFrame();
  $("practice").hidden = !alive;
  $("practice").classList.toggle("behind", alive);
  $("handle").hidden = true;
  $("bar").hidden = false;
  $("list").hidden = false;
  const { stage, chapter, filter } = place, group = chapter[stage];
  tabs("stages", stages.map(({ id, label }) => [id, label]), stage, id => { place.stage = id; });
  tabs("groups", groups.filter(it => it.stage === stage).map(({ id, label }) => [id, label]), group, id => { chapter[stage] = id; });
  tabs("filters", Object.entries(filters).filter(([id]) => !alive || !Object.hasOwn(kinds, id)), filter, id => { place.filter = id; });
  $("group-title").textContent = placeName({ group }, "title");
  const rows = items.filter(it => it.group === group && visible(it));
  let flow;
  if (alive) {
    const all = items.filter(it => it.group === group), bare = all.filter(it => !it.noted).length;
    $("group-title").textContent += " · " + all.length + "종" + (bare ? " (노트에 없음 " + bare + "종)" : "");
  }
  $("empty").hidden = rows.length > 0;
  $("items").classList.toggle("animals", alive);
  function makeRow(it) {
    const row = document.createElement("li"), anchor = document.createElement("a"), kind = document.createElement("span");
    if (!alive && flow !== it.flow) {
      flow = it.flow;
      row.append(Object.assign(document.createElement("h3"), { textContent: flow }));
    }
    anchor.href = linkTo(it.name);
    anchor.className = "row key card compact";
    anchor.dataset.item = it.name;
    if (it === last) anchor.setAttribute("aria-current", "true");
    kind.className = "kind " + it.kind;
    kind.textContent = kinds[it.kind];
    const title = document.createElement("span");
    title.textContent = titleOf(it);
    if (marks[it.name] === "fix" && notes[it.name]) {
      title.append(Object.assign(document.createElement("span"), { className: "note-line", textContent: notes[it.name].trim() }));
    }
    if (it.life) {
      const picture = document.createElement("canvas");
      picture.width = 320;
      picture.height = 200;
      picture.setAttribute("aria-hidden", "true");
      anchor.append(picture, title);
      if (!it.noted) anchor.append(Object.assign(document.createElement("span"), { className: "unlisted", textContent: "노트에 없음" }));
    } else anchor.append(Object.assign(document.createElement("span"), { className: "number", textContent: it.order }), kind, title);
    if (marks[it.name]) {
      const badge = document.createElement("span");
      badge.className = "mark " + marks[it.name];
      badge.textContent = words[marks[it.name]];
      anchor.append(badge);
    }
    anchor.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return;
      event.preventDefault();
      choose(it);
    };
    row.append(anchor);
    return row;
  }
  $("items").replaceChildren(...rows.map(makeRow));
  drawing++;
  if (alive) drawPictures([...$("items").querySelectorAll("a")]);
  const scopes = fixScopes(kept, items, place, stageOf);
  const stageName = stages.find(it => it.id === stage).label;
  const allVisible = scopes.all.every(visible);
  for (const panel of document.querySelectorAll(".fix-panel")) {
    panel.querySelector(".copy-hint").hidden = allVisible;
    panel.querySelector(".fix-options").replaceChildren(
      fixColumn(placeName({ group }), scopes.chapter),
      fixColumn(stageName + " 전체", scopes.stage),
      fixColumn("모든 스테이지", scopes.all),
    );
  }
  $("copy-status").textContent = "";
  $("copy-text").hidden = true;
  $("copy-text").value = "";
  if (!restoreFocus) return;
  const current = $("items").querySelector('[aria-current="true"]');
  current?.focus({ preventScroll: true });
  if (scrolled?.name === last?.name) scrollTo(0, scrolled?.top ?? 0);
  else current?.scrollIntoView({ block: "center" });
}

let photographs;
function photos() {
  photographs ??= Promise.all(photoFiles.map(async name => {
    const image = new Image();
    image.src = name + "?v=kid78";
    await image.decode();
    const scale = Math.min(1, 384 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(scale * image.naturalWidth);
    canvas.height = Math.round(scale * image.naturalHeight);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return [name, canvas.toDataURL("image/jpeg", .8)];
  })).then(Object.fromEntries);
  return photographs;
}
function routeItem() {
  try { return byName(decodeURIComponent(location.hash.slice(1))); }
  catch { return null; }
}
function choose(it) {
  if (!active) scrolled = { name: it.name, top: scrollY };
  history[active ? "replaceState" : "pushState"]({ practice: true }, "", hash(it.name));
  open(it);
}
function exit() {
  if (history.state?.practice) history.back();
  else {
    history.replaceState(null, "", location.pathname + location.search);
    list(true);
  }
}
function refreshBar() {
  // The same number the list and the copied text use, whatever is filtered.
  const place = placeName(active);
  const total = items.filter(it => it.group === active.group).length;
  $("position").textContent = place + " " + active.order + "/" + total;
  $("step-name").textContent = titleOf(active);
  $("note-target").textContent = itemLabel(active);
  $("review-fix").textContent = notes[active.name]?.trim() ? "메모 확인·수정" : "고칠 점 적기";
  $("next").classList.toggle("finished", completed && !$("next").disabled);
  for (const id of ["good", "review-good"]) $(id).setAttribute("aria-pressed", String(marks[active.name] === "good"));
  $("fix").setAttribute("aria-pressed", String(marks[active.name] === "fix"));
}
// The words stay when the mark turns to good, in case that was a slip; only 표시와 글 지우기 drops them.
function updateMark(mark) {
  if (mark) marks[active.name] = mark;
  else delete marks[active.name];
  kept.sent = kept.sent.filter(name => name !== active.name);
  keepMarks();
  refreshBar();
}
function openNote() {
  if (marks[active.name] !== "fix") updateMark("fix");
  $("note-text").value = notes[active.name] ?? "";
  $("note").hidden = false;
  $("fix").setAttribute("aria-expanded", "true");
  $("note-text").focus({ preventScroll: true });
}
function closeNote() {
  $("note").hidden = true;
  $("fix").setAttribute("aria-expanded", "false");
}
function shown(node) {
  return !!node?.getClientRects().length && !node.closest("[hidden]") && !node.disabled;
}
function talkLine(doc) {
  return doc.querySelector("#talk[open] #talk-line")?.textContent?.trim();
}
function entryStep(doc, it) {
  const line = talkLine(doc);
  if ((it.enter === "#deck-note" || it.replay) && !shown(doc.querySelector("#start"))) return;
  if (it.afterTalk && line === pastEntry(it.afterTalk).first) {
    const skip = doc.querySelector("#talk-skip");
    if (shown(skip)) {
      skip.click();
      prepared = true;
    }
  } else if (it.replay && doc.querySelector("#guide-note[open]")) {
    const label = pastEntry(it.talk).first;
    const row = [...doc.querySelectorAll(".guide-past li")].find(el => el.firstElementChild.textContent.endsWith(" · " + label));
    if (row) {
      row.querySelector("button").click();
      prepared = true;
    }
  } else if (!line && !doc.querySelector("dialog[open]")) {
    const control = doc.querySelector(it.replay ? "#deck-note" : it.enter ?? ":not(*)");
    if (shown(control)) {
      control.click();
      if (!it.replay) prepared = true;
    }
  }
}
function positionHandle(doc) {
  const handle = $("handle");
  if (handle.hidden || !doc?.body) return;
  const width = frame.clientWidth, height = frame.clientHeight;
  const w = handle.offsetWidth, h = handle.offsetHeight;
  const controls = [...doc.querySelectorAll('button, a[href], input, [role="button"], [role="slider"], iframe, #far-progress > *, #forest-jobs')]
    .filter(shown).map(el => (el.querySelector(".next-key") ?? el).getBoundingClientRect())
    .filter(box => box.width < width * .9 || box.height < height * .75);
  // Move the handle when a game control needs that space.
  for (const top of [4, 36, height - h - 4]) {
    for (const left of [(width - w) / 2, 6, width - w - 6, width * .25 - w / 2, width * .75 - w / 2]) {
      if (controls.some(box => box.left < left + w + 4 && box.right > left - 4 && box.top < top + h + 4 && box.bottom > top - 4)) continue;
      handle.style.left = left + "px";
      handle.style.top = top + "px";
      return;
    }
  }
}
// A page here, or one laid over it, that runs without the practice records.
function exposed(view) {
  const doc = view.contentDocument;
  if (!doc || doc.URL === "about:blank") return false;
  if (doc.readyState !== "loading" && !view.contentWindow.captainPractice) return true;
  return [...doc.querySelectorAll("iframe")].some(exposed);
}
// The practice frame can advance on its own, including while a note is open.
// Keep the reviewed item and its address until the reviewer explicitly leaves.
function stopHere(owner, left = false, feedback = "") {
  if (owner !== frame || !active || completed || life) return;
  completed = true;
  clearFrame();
  $("bar").hidden = false;
  $("handle").hidden = true;
  $("hide-bar").hidden = true;
  $("game").hidden = true;
  $("review-status").textContent = placeName(active) + " · " + active.order + "번 · " + (left ? "여기서 점검을 멈췄어요" : "이 부분은 끝났어요");
  $("review-name").textContent = titleOf(active);
  $("review-feedback").textContent = feedback;
  $("review-feedback").hidden = !feedback;
  $("review-next").textContent = nextItem ? "다음  ›  " + itemLabel(nextItem) : "목록으로 돌아가기";
  $("finished").hidden = false;
  $("finished").scrollTop = 0;
  refreshBar();
  if ($("note").hidden) $("review-name").focus({ preventScroll: true });
}

function checkBoundary(it, owner, doc) {
  if (!it || completed || owner !== frame || life || feedbackTimer) return;
  if (it.untilClosed) {
    if (doc.querySelector(it.untilClosed + "[open]")) seenPanel = true;
    else if (seenPanel) stopHere(owner);
    return;
  }
  const line = talkLine(doc);
  if (it.talk && line === pastEntry(it.talk).first) seenTalk = true;
  const nextTalk = it.talk === "dolphinGrandpa" && line === pastEntry("dolphinMorgan").first;
  const finishedTalk = it.endOnTalk && seenTalk && (!line || nextTalk);
  if (!finishedTalk && !it.done?.(records)) return;
  // A radio is saved when it opens. Let the reviewer read and dismiss it.
  if (it.waitForCall && doc.querySelector("#reef-call[open]")) return;
  const message = it.feedback && doc.querySelector(it.feedback);
  if (message && shown(message) && message.textContent.trim()) {
    const copy = message.cloneNode(true);
    copy.querySelectorAll("button").forEach(button => button.remove());
    const words = [...copy.childNodes].map(node => node.textContent.trim()).filter(Boolean).join(" ");
    owner.inert = true;
    owner.blur();
    feedbackTimer = setTimeout(() => stopHere(owner, false, words), 2200);
  } else stopHere(owner);
}

function watch(it, owner) {
  if (owner !== frame) return;
  const doc = frame.contentDocument;
  if (!doc || doc.URL === "about:blank") return;
  if (exposed(frame)) {
    // Without the practice records the game would write in the child's own: it is closed at once.
    clearFrame();
    drawing++;
    $("game").replaceChildren(Object.assign(document.createElement("p"), {
      id: "blocked", textContent: "연습용 기록장을 열지 못해 게임을 멈췄어요. ‘처음부터’를 눌러 다시 열어 주세요.",
    }));
    return;
  }
  if (life) { if (it) positionHandle(doc); return; }
  if (!prepared) entryStep(doc, it);
  positionHandle(doc);
  checkBoundary(it, owner, doc);
}

async function open(it) {
  // Met through an animal: the list stays with the animal.
  const from = byName(history.state?.from);
  active = it;
  last = from ?? it;
  if (!from) moveTo(last);
  drawing++;
  if (!it.life) clearFrame();
  closeNote();
  $("list").hidden = true;
  $("practice").hidden = false;
  $("practice").classList.remove("behind");
  prepared = completed = seenTalk = seenPanel = false;
  $("finished").hidden = true;
  $("game").hidden = false;
  $("hide-bar").hidden = false;
  // Fish encounters remain reachable in sequence without repeating their cards in the stage list.
  const ordered = items.filter(other => stageOf(other) === place.stage && (from || visible(other)));
  const index = ordered.indexOf(it);
  $("previous").disabled = index === 0;
  nextItem = ordered[index + 1];
  $("next").disabled = !nextItem;
  $("previous").onclick = () => choose(ordered[index - 1]);
  $("next").onclick = () => { if (nextItem) choose(nextItem); };
  refreshBar();
  if (it.life) {
    const mine = lifePage(place.stage), room = await mine.ready;
    if (active === it && life === mine) room.show(place.stage, it.life, it.meet && (() => meet(it)));
    return;
  }

  const owner = document.createElement("iframe");
  frame = owner;
  owner.name = "captain-check";
  owner.title = titleOf(it);
  if (it.farPicture) owner.dataset.farPicture = "1";
  if (it.enter === "#start") owner.dataset.dive = "1";
  const assets = it.seed ? await photos().catch(() => ({})) : {};
  if (owner !== frame) return;
  records = makeRecords(it, assets);
  // Handle links in free exploration pages too. No new game can inherit this title.
  records.leaveCheck = () => stopHere(owner, true);
  records.checkProgress = () => {
    if (owner === frame && owner.contentDocument) checkBoundary(it, owner, owner.contentDocument);
  };
  const address = new URL(it.address, location.href);
  address.searchParams.set("v", edition);
  owner.src = address.href;
  $("game").append(owner);
  watcher = setInterval(() => watch(it, owner), 100);
}

$("review-next").onclick = () => nextItem ? choose(nextItem) : exit();
$("review-again").onclick = () => open(active);
$("review-fix").onclick = openNote;
$("to-list").onclick = exit;
$("restart").onclick = () => open(active);
$("good").onclick = $("review-good").onclick = () => {
  closeNote();
  updateMark(marks[active.name] === "good" ? null : "good");
};
$("fix").onclick = () => $("note").hidden ? openNote() : closeNote();
$("note-text").maxLength = noteLength;
$("note-text").oninput = () => {
  if ($("note-text").value.trim()) notes[active.name] = $("note-text").value;
  else delete notes[active.name];
  updateMark("fix");
};
$("note-done").onclick = () => {
  closeNote();
  $("fix").focus({ preventScroll: true });
};
$("unmark").onclick = () => {
  delete notes[active.name];
  updateMark(null);
  $("note-done").onclick();
};
$("hide-bar").onclick = () => {
  closeNote();
  $("bar").hidden = true;
  $("handle").hidden = false;
  positionHandle(frame?.contentDocument);
  $("handle").focus({ preventScroll: true });
};
$("handle").onclick = () => {
  $("bar").hidden = false;
  $("handle").hidden = true;
  $("hide-bar").focus({ preventScroll: true });
};
function fixColumn(label, selected) {
  const column = document.createElement("div"), title = document.createElement("strong");
  column.className = "fix-scope";
  const count = selected.length + "건";
  title.append(label, Object.assign(document.createElement("span"), { className: "count", textContent: count }));
  function action(text, style, run) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key compact " + style;
    button.disabled = !selected.length;
    button.textContent = text;
    button.setAttribute("aria-label", label + " 고칠 것 " + count + " " + text);
    button.onclick = () => run(button, label + " " + count, selected);
    return button;
  }
  column.append(title, action("복사", "sky", copyFixes), action("삭제", "erase", askDelete));
  return column;
}

// Keep feedback and the manual copy field beside the controls that were used.
function showFeedbackAt(button) {
  const panel = button.closest(".fix-panel");
  $("copy-text").hidden = true;
  $("copy-text").value = "";
  $("copy-status").textContent = "";
  panel.append($("copy-status"), $("copy-text"));
}

const deletion = $("delete-fixes");
$("delete-cancel").onclick = () => deletion.close();
function askDelete(button, label, selected) {
  const hidden = selected.filter(it => !visible(it)).length;
  $("delete-title").textContent = label + "을 삭제할까요?";
  $("delete-hidden").hidden = !hidden;
  $("delete-hidden").textContent = hidden ? "필터로 가려진 " + hidden + "건도 삭제돼요." : "";
  $("delete-confirm").textContent = selected.length + "건 삭제";
  $("delete-confirm").onclick = () => {
    deletion.close();
    if (!button.isConnected || $("list").hidden) return;
    showFeedbackAt(button);
    $("copy-status").textContent = deleteFixes(label, selected);
    $("copy-status").focus();
  };
  deletion.showModal();
}

function deleteFixes(label, selected) {
  const next = withoutFixes(kept, selected);
  try {
    if (localStorage.getItem(markKey) !== savedMarks) {
      return "다른 창에서 점검 기록이 바뀌어 삭제하지 않았어요. 새로고침 후 다시 확인해 주세요.";
    }
    writeMarks(next);
  } catch { return "점검 기록을 저장할 수 없어 삭제하지 않았어요."; }
  kept = next;
  ({ marks, notes } = kept);
  list();
  return label + "을 삭제했어요.";
}

async function copyFixes(button, label, selected) {
  const summary = fixText(kept, selected, edition, it => {
    return itemLabel(it) + " · " + new URL(linkTo(it.name), location.href).href;
  });
  const snapshot = selected.map(it => [it.name, notes[it.name]]);
  showFeedbackAt(button);
  const box = $("copy-text");
  try {
    await navigator.clipboard.writeText(summary);
    markCopied(kept, snapshot);
    keepMarks();
    if (button.isConnected) $("copy-status").textContent = label + "을 복사했어요. 채팅에 붙여 넣어 주세요.";
  } catch {
    if (!button.isConnected) return;
    box.hidden = false;
    box.value = summary;
    box.focus();
    box.select();
    $("copy-status").textContent = label + "을 아래에서 직접 복사해 주세요.";
  }
}
function sync() {
  const it = routeItem();
  if (it && active !== it) open(it);
  else if (!it && (active || !$("items").childElementCount)) list(true);
}
if (routeItem() && !history.state?.practice) {
  const target = location.hash;
  history.replaceState(null, "", location.pathname + location.search);
  history.pushState({ practice: true }, "", target);
}
addEventListener("popstate", sync);
addEventListener("hashchange", sync);
sync();
