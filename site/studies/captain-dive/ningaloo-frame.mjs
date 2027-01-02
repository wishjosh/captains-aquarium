// The season at Ningaloo as it is played: the scenes of ningaloo-rules.mjs one after another, on one page and one record. A curtain names the month and
// the place, the scene opens behind it, the talks lie over the scene while it waits, and what was met goes into the notebook. Between two scenes, and for
// whoever leaves one, there is the coast (ningaloo-frame-coast.mjs): from it a scene is taken up again, and after the last every one can be done again.
// Which file plays a scene, and where in it the talks lie, is said in ningaloo-frame-scenes.mjs.
import { CaptureAudio } from "../faceted-habitat/audio.mjs?v=kid79";
import { sceneModule } from "./yaeyama-load.mjs?v=kid79";
import { enableTap } from "./sea-cover.mjs?v=kid79";
import { seaShell } from "./sea-shell.mjs?v=kid79";
import { ningalooTalk } from "./ningaloo-frame-talk.mjs?v=kid79";
import { ningalooCoast } from "./ningaloo-frame-coast.mjs?v=kid79";
import { ningalooPortraits } from "./ningaloo-frame-studio.mjs?v=kid79";
import { markPicture } from "./ningaloo-frame-pictures.mjs?v=kid79";
import { cardOf, mapPage, ningalooNote, sawTrail } from "./ningaloo-note.mjs?v=kid79";
import { atMoment, files } from "./ningaloo-frame-scenes.mjs?v=kid79";
import { morganPicture } from "./ningaloo-photo.mjs?v=kid79";
import { marianaKey, finished as marianaOver, normalize as normalizeMariana } from "./mariana-record.mjs?v=kid79";
import { asides, book as words, moments, months, names, offers, places, prologue, talks, tasks, times } from "./ningaloo-words.mjs?v=kid79";
import * as R from "./ningaloo-rules.mjs?v=kid79";

const $ = id => document.getElementById(id), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, wait = ms => new Promise(done => setTimeout(done, ms));
const audio = new CaptureAudio(), portrait = ningalooPortraits(), HOME = "ningaloo.html";
addEventListener("pointerdown", () => audio.unlock(), { capture: true });

// ---- What lies over the scenes ----
const kept = (() => { try { return new URLSearchParams(location.search).has("again") ? R.normalize(JSON.parse(localStorage.getItem(R.ningalooKey))).season : null; } catch { return null; } })();
// The whale shark's side with what was seen of it now, a challenge managed, then who was met.
// A scene done again runs on a record of its own: what the notebook has already is not told as new.
function news(before, now) {
  const fresh = (now.sights ?? []).filter(id => !before.sights?.includes(id) && !kept?.sights?.includes(id)), won = R.challenges.filter(id => now[id] === "found" && before[id] !== "found" && kept?.[id] !== "found");
  const met = Object.keys(now.met ?? {}).filter(id => !before.met?.[id] && !kept?.met?.[id]).map(id => cardOf(portrait, id, now)), pages = [];
  if (fresh.length) pages.push([words.mapNew, mapPage({ ...now, sights: [...now.sights, ...kept?.sights ?? []] }, { fresh })]);
  if (won.length) pages.push([words.won, won.map(id => { const line = shell.paragraph(words.marks[id]); line.className = "new-mark"; line.prepend(markPicture(id, true)); return line; })]);
  // One at a time, so that each is looked at and all that is written of it can be read.
  for (const card of met) pages.push([words.metOne, [card]]);
  return pages;
}
const letGo = () => dispatchEvent(new Event("blur")); // the scenes let go of a finger when the page loses the focus
const shell = seaShell({ rules: { ...R, store: R.ningalooStore, isStep: R.isNingalooStep, state: record => record.season }, talks, offers, words, news, here: "ningaloo", home: HOME, talk: ningalooTalk($("talk")),
  book: options => ningalooNote({ ...options, portrait }), taskOf: record => tasks[record.season.step], audio, letGo, waits: () => !!run, press: () => { if (!left) return false; resume(); return true; }, skip: () => skip() });
const { again, save, showSheet, paragraph, goTo } = shell;
// The scene under the talk hears who speaks; a line of Jin's goes to the one who spoke before him.
const tell = lines => new Promise(done => { if (!lines?.length) return done(); letGo(); shell.talk.show(lines, () => { host.hears?.(null); done(); }, (id, i) => host.hears?.(id === "kid" ? lines[i - 1]?.[0] ?? lines[i + 1]?.[0] : id)); });
const sheet = (title, content, keys) => new Promise(done => showSheet(title, content, keys.map(([label, value, look]) => [label, () => done(value), look])));
const lifted = () => new Promise(done => { const look = () => shell.curtainUp ? requestAnimationFrame(look) : done(); look(); });

// ---- The coast ----
const coast = ningalooCoast($("coast")), spots = Object.fromEntries(coast.places.map(id => {
  const key = document.createElement("button");
  key.type = "button";
  key.className = "key sky coast-spot";
  key.dataset.at = id;
  key.textContent = places[id];
  key.onclick = () => left ? resume() : choose(id);
  enableTap(key);
  $("spots").append(Object.assign(document.createElement("span"), { className: "at" }));
  $("spots").lastChild.append(key);
  return [id, key];
}));
function layCoast() {
  coast.draw();
  const wide = $("coast").clientWidth, foot = $("guide-main")?.getBoundingClientRect();
  for (const id of coast.places) {
    const { x, y } = coast.at(id), { style } = spots[id].parentNode, half = (spots[id].offsetWidth || 108) / 2, left = Math.max(half + 8, Math.min(wide - half - 8, x));
    // On a short screen the line at the foot must not lie on the lowest place.
    const under = foot?.width && left + half > foot.left - 6 && left - half < foot.right + 6;
    style.left = left + "px";
    const low = id === "room" ? y + 34 : y; // below the house, not on it
    style.top = (under ? Math.min(low, foot.top - 32) : low) + "px";
  }
}
const laid = new ResizeObserver(layCoast);
for (const id of ["coast", "sea-guide"]) laid.observe($(id));
// What can be pressed on it: the place of the scene that waits, or, when the season is over, every place.
function showCoast() {
  const over = R.finished(shell.record) && !again, here = left && mine?.at;
  for (const [id, key] of Object.entries(spots)) { key.hidden = !over && id !== here; key.classList.toggle("now", id === here); }
  $("resume").hidden = !left;
  $("resume").textContent = shell.record.season.part ? words.resume : words.start;
  shell.guide(!run && (left || over));
  layCoast();
  // The keys at the foot say it already where the place itself would lie under them.
  const foot = left && $("resume").getBoundingClientRect();
  if (foot && here) { const { right, bottom, left: from, top } = spots[here].getBoundingClientRect(); if (right > foot.left - 8 && from < foot.right + 8 && bottom > foot.top - 8 && top < innerHeight) spots[here].hidden = true; }
}
async function choose(at) {
  const list = R.scenes.filter(scene => scene.at === at), one = await sheet(words.choose(at), [], [...list.map(scene => [scene.short, scene.id]), [words.close, null, "quiet-key"]]);
  if (one) goTo(HOME + "?again=" + one);
}
$("resume").onclick = () => resume();
enableTap($("resume"));
$("later").onclick = () => skip();

// ---- One scene ----
// `run`: the scene that is open. `left`: it was left, and waits on the coast. `mine`: which one it is.
let run = null, left = false, mine = null;
const host = $("hands"), bring = file => sceneModule(new URL(file, import.meta.url));
// With its leaves, if it has any: once it is open nothing more has to be fetched.
const load = id => Promise.all([files[id].file, files[id].leaves].filter(Boolean).map(bring)).then(([scene]) => scene);
function shut(one = run) {
  if (!one || one.shut) return;
  one.shut = true;
  // A scene that could not be fetched whole has a stage already, and that is given back too.
  if (one.scene) one.scene.close(); else host.closeStage?.();
  host.closeStage = null;
  if (run === one) run = null;
  host.replaceChildren();
  host.hidden = true;
}
async function open(id) {
  shut();
  const { first } = files[id], now = run = { id, scene: null, over: false, shut: false, opened: null };
  left = false;
  // The talk before the scene, heard once, and the offer if it is a challenge. The scene waits for it, or it lies over a scene that has begun.
  const begin = () => now.opened ??= (async () => {
    await lifted();
    if (now.shut || shell.record.season.part) return;
    await new Promise(go => shell.meet(mine, (lines, then) => tell(lines).then(then), go));
  })();
  host.hidden = false;
  try {
    const { open } = await shell.loadScene(() => load(id));
    if (now.shut) return;
    now.scene = await open(host, { ...R.inputOf(id, shell.record), reduced, again: !!again, audio,
      onDone: result => { if (!now.shut) finish(now, result ?? {}); },
      onLeave: () => leave(now),
      async onMoment(name, result) {
        if (now.shut || now.over) return;
        const does = atMoment(id, name, result);
        if (does === "begin") return begin();
        if (does === "leaves") {
          try {
            await begin();
            if (!now.shut) result = await swapLeaves(now);
          } catch (error) { console.error(error); leave(now); }
          if (now.shut) return;
        }
        // With its result in hand the scene can stand as it is till the next curtain hides it.
        if (does !== "say") { await finish(now, result); return new Promise(() => {}); }
        const line = asides[id]?.[name];
        const aside = typeof line === "function" ? line(sawTrail()) : line;
        if (aside) return void shell.say(names[aside[0]], aside[1], 5);
        if (moments[id]?.[name]) await tell(moments[id][name]);
      },
    });
    if (now.shut) now.scene.close();
    else if (first) begin();
  } catch (error) {
    // The connection failed: back to the coast, and the scene can be tried again from there.
    console.error(error);
    leave(now);
  }
}
function leave(now) {
  if (now.shut) return;
  shut(now);
  left = true;
  showCoast();
}
async function resume() {
  if (run || !left) return;
  $("loading").hidden = false;
  await open(mine.id);
  await wait(60);
  $("loading").hidden = true;
  showCoast();
}
async function finish(now, result) {
  if (now.over || now.shut) return;
  now.over = true;
  // A band that lit up on the way: the challenge can be tried again at once.
  if (now.id === "quiet" && result.brightened) {
    const more = await sheet(result.brightened > 5 ? words.brightMany : words.bright(result.brightened), [], [[words.retry, true, ""], [words.later, false, "quiet-key"]]);
    if (!more) return skip();
    return shell.draw(times[mine.time], places[mine.at], { x: 0, z: 0 }, () => open(now.id));
  }
  const { lines, pages } = shell.settle(now.id, result);
  // The photo only beside a record that was kept: a window left behind by a fresh start writes nothing.
  if (result.picture && !again && shell.kept) try { localStorage.setItem(R.ningalooPhotoKey, result.picture); } catch { /* Without room for it the notebook draws the pattern. */ }
  await tell(lines);
  await new Promise(done => shell.newPages(pages, done));
  if (again) return shell.againOver();
  // Others have done all of a challenge for him: it is over, and still there to be done.
  if (mine.skip && result.own === false) shell.notice(words.shut);
  await next();
}
// A challenge is left for later.
async function skip() {
  if (!mine?.skip) return;
  if (run) run.over = true;
  shell.settle(mine.id, { skipped: true });
  if (again) return goTo(HOME);
  shell.notice(words.shut);
  await next();
}

// ---- From one scene to the next ----
async function next(fresh = false) {
  const id = shell.record.season.step;
  if (id === "done") return fresh && shell.record.season.told ? rest() : ending();
  mine = R.sceneOf(id);
  if (fresh && shell.record.season.part) await open(id);
  else {
    if (R.orderOf(id) === 0 && !again) await arrive();
    $("season").dataset.time = mine.time === "later" ? "morning" : mine.time;
    drawMonths(mine.month);
    await shell.draw(months[mine.month] + ", " + times[mine.time], places[mine.at], { x: 0, z: 0 }, () => open(id));
  }
  // The scene after this one is fetched while this one is played.
  const after = R.nextOf(id);
  if (after !== "done") setTimeout(() => load(after).catch(() => {}), 4000);
}
// The five months as a line, and the whale shark on its way along them.
function drawMonths(now) {
  const all = [3, 4, 5, 6, 7], x = month => 26 + (month - 3) * 62, at = x(now);
  $("month-line").innerHTML = `<line x1="${x(3)}" y1="40" x2="${x(7)}" y2="40"/>${all.map(month => `<circle cx="${x(month)}" cy="40" r="${month === now ? 0 : 5}"${month < now ? ' class="past"' : ""}/><text x="${x(month)}" y="68"${month === now ? ' class="now"' : ""}>${months[month]}</text>`).join("")}
    <path transform="translate(${at} 40)" d="M22 0C19-7 10-9 0-8L-3-15-9-7C-15-5-19-3-23-1L-31-10-28 0-31 8-23 2C-15 5-9 6-4 7L-10 15 4 8C13 8 20 6 22 0Z"/>`;
}
// Before the first scene, off the coast: whose flank the picture shows.
async function arrive() {
  const trench = (() => { try { return marianaOver(normalizeMariana(JSON.parse(localStorage.getItem(marianaKey)))); } catch { return false; } })();
  $("loading").hidden = true;
  await tell(prologue.open);
  await sheet(prologue.photo, [morganPicture(), ...[prologue.land, ...(trench ? [prologue.trench] : [])].map(text => Object.assign(paragraph(text), { className: "story" }))], [[prologue.go, true, ""]]);
}
// The two leaves change hands over the last sunset. What comes back goes into the record: Joey's leaf is his now.
async function swapLeaves(now) {
  const { open } = await shell.loadScene(() => bring(files[now.id].leaves)), over = $("leaves");
  const away = () => { over.closeStage?.(); over.closeStage = null; over.hidden = true; over.replaceChildren(); };
  over.hidden = false;
  try {
    await new Promise((done, stop) => open(over, { reduced, audio, onDone: done, onLeave: () => { away(); leave(now); }, onMoment: name => tell(moments.sunset[name]) }).then(scene => { now.leaf = scene; }, stop));
    now.leaf?.close();
  } finally { away(); }
  return { leaf: true };
}
// The last sheet, till it has been read once: whoever was cut off before it finds it on coming back.
async function ending() {
  audio.cue("recovered");
  const go = await sheet(words.next, [paragraph(words.again), paragraph(words.aquarium)], [[words.scenes, "note"], [words.around, null], [words.home, "home", "quiet-key"]]);
  shell.save(R.told(shell.record));
  if (go === "home") return goTo("jeju.html");
  rest();
  if (go === "note") shell.openNote("scenes");
}
// The season is over: the coast with all its places.
function rest() {
  shut();
  mine = null;
  left = false;
  showCoast();
  if (shell.query.get("note") === "scenes") setTimeout(() => shell.openNote("scenes"), 60);
}

// ---- The start ----
if (again) { $("to-jeju").textContent = "바닷가로"; $("to-jeju").href = HOME; }
// Come back to by the back key, the page would go on with the record it had when it was left.
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
let before = 0;
requestAnimationFrame(function frame(now) { requestAnimationFrame(frame); shell.step(Math.min(.1, before ? (now - before) / 1000 : 0)); before = now; });
layCoast();
showCoast();
const begun = next(true);
await Promise.race([begun, new Promise(done => { const look = () => shell.curtainUp || shell.talk.open || $("sheet").open ? done() : requestAnimationFrame(look); look(); })]);
$("loading").hidden = true;
shell.showWait();
showCoast();

// What the checks read.
window.__nin = {
  shell, coast, get record() { return shell.record; }, get scene() { return mine?.id ?? "done"; }, get run() { return run; }, get work() { return run?.scene?.state; }, get leaf() { return run?.leaf?.state; }, get left() { return left; },
  get curtain() { return shell.curtainUp; }, get talk() { return shell.talk.open; }, get task() { return shell.task(); },
};
