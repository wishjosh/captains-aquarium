// The grown-up's way to carry the record to another phone: a small door in the settings of the
// captain's own boat. Nothing changes until "바꾸기" is pressed, and the file goes nowhere but
// where the grown-up sends it.
import { visitedSeason } from "./reef-season.mjs?v=kid67";
import { plainJourney } from "./jeju-rules.mjs?v=kid67";
import { saveBerth } from "./reef-settings.mjs?v=kid67";
import { MAX_FILE, collect, fileName, keepWords as words, pack, replace, snapshot, summary, unpack } from "./reef-keep.mjs?v=kid67";

const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const button = (id, text, kind = "sky") => make("button", { type: "button", id, textContent: text, className: ["key", "compact", kind].filter(Boolean).join(" ") });

// Share where the phone can share a file, otherwise save it. Returns the line to say.
async function hand(entries) {
  const name = fileName(), file = new File([pack(entries)], name, { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: document.title });
      return words.shared;
    }
  } catch (error) {
    // The grown-up closed the share sheet: nothing to say.
    if (error?.name === "AbortError") return "";
  }
  const link = make("a", { href: URL.createObjectURL(file), download: name, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return words.saved(name);
}

function bind(settings, menu) {
  document.head.append(make("link", { rel: "stylesheet", href: "reef-keep.css?v=kid67" }));
  const door = button("keep-door", words.door);
  const status = make("p", { id: "keep-status" });
  status.setAttribute("role", "status");
  const picker = make("input", { type: "file", id: "keep-file", accept: ".json,application/json", hidden: true });
  const out = button("keep-out", words.out), into = button("keep-in", words.in), back = button("keep-back", words.back, "quiet-key");
  const home = make("div", { id: "keep-menu", hidden: true }, make("p", { textContent: words.about }), out, into, status, back, picker);

  const made = make("p", { id: "keep-made" }), body = make("tbody"), left = make("p", { id: "keep-left" });
  const head = make("thead", {}, make("tr", {}, make("td"), make("th", { scope: "col", textContent: words.now }), make("th", { scope: "col", textContent: words.file })));
  const no = button("keep-no", words.no, "quiet-key"), yes = button("keep-yes", words.yes, "");
  const check = make("div", { id: "keep-check", hidden: true }, made, make("table", { id: "keep-table" }, head, body),
    left, make("p", { id: "keep-ask", textContent: words.ask }), make("div", { className: "reset-actions" }, no, yes));

  const result = make("p", { id: "keep-result" });
  result.setAttribute("role", "status");
  const undo = button("keep-undo", words.undo), go = button("keep-go", words.go, "quiet-key"), rescue = button("keep-rescue", words.rescue);
  const done = make("div", { id: "keep-done", hidden: true }, result, rescue, make("div", { className: "reset-actions" }, undo, go));
  // Above the map's own grown-up door, when it is there.
  settings.insertBefore(door, document.getElementById("jeju-check"));
  settings.append(home, check, done);

  // pending: the file's record, waiting for a yes. origin: the record that stood here before the first change.
  let pending = null, origin = null, canUndo = false, touched = false, broken = false, quiet = 0;
  const title = document.getElementById("settings-title"), settingsName = title.textContent;
  // A second tap of the same finger must not press whatever comes to lie under it.
  const hush = () => { quiet = performance.now() + 450; };
  // A line that appears moves the buttons: they wait a moment too.
  const say = text => { status.textContent = text; if (text) hush(); };
  const show = (panel, focus) => {
    for (const part of [home, check, done]) part.hidden = part !== panel;
    menu.hidden = door.hidden = !!panel;
    title.textContent = panel ? words.door : settingsName;
    hush();
    focus?.focus({ preventScroll: true });
  };
  settings.addEventListener("click", event => {
    if (performance.now() < quiet || (broken && event.target === settings)) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);
  // The reset asks in the same place: step aside while it does.
  new MutationObserver(() => { if (home.hidden && check.hidden && done.hidden) door.hidden = menu.hidden; })
    .observe(menu, { attributes: true, attributeFilter: ["hidden"] });
  settings.addEventListener("cancel", event => { if (broken) event.preventDefault(); });
  settings.addEventListener("close", () => {
    // The page still holds the older record in memory: begin again from what is saved now.
    if (touched) return void location.replace("reef.html");
    pending = null;
    say("");
    show(null);
  });

  door.onclick = () => { say(""); show(home, back); };
  back.onclick = () => show(null, door);
  out.onclick = async () => {
    say("");
    try { say(await hand(collect(snapshot(localStorage)))); } catch { say(words.noFile); }
  };
  into.onclick = () => { say(""); picker.click(); };
  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = "";
    if (!file) return;
    if (file.size > MAX_FILE) return say(words.big);
    let got;
    try { got = unpack(await file.text()); } catch { return say(words.unread); }
    if (!got.ok) return say(words[got.why]);
    if (!settings.open || home.hidden) return;
    pending = got.entries;
    let now;
    try { now = summary(snapshot(localStorage)); } catch { return say(words.store); }
    const next = summary(pending);
    // A later sea has its line once either record has been there: a file without it takes it away.
    const later = ["yaeyama", "palau", "mariana", "ningaloo"].filter(sea => now[sea] || next[sea]), rows = [...words.rows, ...later.map(sea => words[sea])];
    const cells = s => [words.species(s.species), words.story(s), words.photos(s.photos), ...later.map(sea => words[sea + "Story"](s[sea]))];
    const mine = cells(now), theirs = cells(next);
    body.replaceChildren(...rows.map((name, i) => make("tr", {},
      make("th", { scope: "row", textContent: name }), make("td", { textContent: mine[i] }), make("td", { textContent: theirs[i] }))));
    made.textContent = words.made(got.made);
    left.textContent = got.left ? words.left(got.left) : "";
    show(check, no);
  };
  no.onclick = () => { pending = null; show(home, back); };

  function settle(outcome, good) {
    if (outcome.ok) {
      touched = true;
      // The boat waits at the first buoy, as after a fresh start.
      saveBerth(0);
      result.textContent = good;
    } else if (outcome.broken) {
      touched = broken = true;
      result.textContent = words.broken;
    }
    undo.hidden = !canUndo || broken;
    rescue.hidden = !broken;
    show(done, broken ? rescue : go);
  }
  yes.onclick = () => {
    if (!pending || check.hidden) return;
    let outcome;
    try { outcome = replace(localStorage, pending); } catch { outcome = { ok: false, why: "store" }; }
    pending = null;
    if (!outcome.ok && !outcome.broken) {
      say(words[outcome.why]);
      return show(home, back);
    }
    origin = outcome.before;
    canUndo = outcome.ok;
    settle(outcome, words.done);
  };
  undo.onclick = () => {
    if (!canUndo || done.hidden) return;
    let outcome;
    try { outcome = replace(localStorage, origin); } catch { outcome = { ok: false, why: "store" }; }
    if (!outcome.ok && !outcome.broken) return void (result.textContent = words.undoFull);
    canUndo = false;
    settle(outcome, words.undone);
  };
  rescue.onclick = async () => {
    try {
      await hand(collect(origin));
      broken = false;
    } catch { /* The button stays: it can be pressed again. */ }
  };
  go.onclick = () => settings.close();
}

const settings = document.getElementById("settings"), menu = document.getElementById("settings-menu");
// Only the captain's own game has a record to carry. A visit and a trial live in the tab alone.
if (settings && menu && (window.parent === window || window.captainPractice) && !visitedSeason.trial && plainJourney(new URLSearchParams(location.search))) bind(settings, menu);
