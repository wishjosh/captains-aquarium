// What the notebooks of the later seas share: how a page is put together, how the pictures of its cards are taken one after another, and the book itself.
import { paint } from "./palette.mjs?v=kid68";

export const make = (tag, name, text) => {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
};
export const key = (name, text) => {
  const node = make("button", "key " + name, text);
  node.type = "button";
  return node;
};
export function heading(text, count) {
  const h = make("h3", "", text);
  if (count) h.append(make("b", "", count));
  return h;
}
// A part of the book that folds. Only the first of a section is open.
export function chapterPages(section, name, children, count) {
  const part = make("details", "note-chapter"), heading = make("summary", "", name);
  if (count) heading.append(make("b", "", count));
  part.open = !section.querySelector("details");
  part.append(heading, ...children);
  section.append(part);
}

export const pause = () => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0)));
// The pictures are taken one after another while the page goes on: the ones on the screen first, then those further down.
// A picture on a page that is folded away waits till it is unfolded, and one whose book was closed is let go.
// `has(id)`: its body is there. `load(id)`: fetches it. `take(job)`: draws it, to a canvas. `kind(id)`: { key, ... } when one animal has several looks.
export function pictureTurns({ has, load, take, kind = id => ({ key: id }) }) {
  const taken = new Map(), jobs = new Map();
  let busy = false;
  const place = ({ targets }) => Math.min(...targets.map(target => {
    if (!target.isConnected) return 4;
    if (target.closest("details:not([open])")) return 3;
    const { top, bottom } = target.getBoundingClientRect();
    return bottom > 0 && top < innerHeight ? 1 : 2;
  }));
  async function work() {
    if (busy) return;
    busy = true;
    try {
      for (;;) {
        await pause();
        let next = null, first = 3;
        for (const job of jobs.values()) {
          const at = place(job);
          if (at === 4) { jobs.delete(job.key); job.fail(Error("Closed")); }
          else if (at < 3 && !has(job.id)) fetchBody(job);
          else if (at < first) { first = at; next = job; }
        }
        if (!next) return;
        await take(next).then(canvas => { taken.set(next.key, canvas); next.done(canvas); }, next.fail);
        jobs.delete(next.key);
      }
    } finally { busy = false; }
  }
  document.addEventListener("toggle", work, true);
  // A body that is slow to come does not hold up the other pictures.
  function fetchBody(job) {
    const { id, key } = job;
    job.fetching ??= Promise.resolve().then(() => load(id)).then(work).catch(error => { if (jobs.get(key) === job) jobs.delete(key); job.fail(error); });
  }
  // The picture of an animal: the canvas if it was taken before, or the promise of one. `target`: where it will be shown.
  return (id, target) => {
    const look = kind(id), { key } = look;
    if (taken.has(key)) return taken.get(key);
    let job = jobs.get(key);
    if (!job) {
      job = { id, ...look, targets: [] };
      job.picture = new Promise((done, fail) => Object.assign(job, { done, fail }));
      jobs.set(key, job);
      work();
    }
    job.targets.push(target);
    return job.picture;
  };
}
export function pictureOf(portrait, id) {
  const canvas = make("canvas"), from = portrait(id, canvas);
  canvas.width = 320;
  canvas.height = 200;
  canvas.style.background = paint.card.back; // the card before its picture is there
  const draw = source => canvas.getContext("2d").drawImage(source, 0, 0);
  if (from.then) from.then(draw).catch(() => { canvas.hidden = true; }); // without a picture the name still reads
  else draw(from);
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

// ---- The book of a sea whose frame is that of sea-shell.mjs: what to do now, who was met, the scenes to do again, and what the sea brings itself ----
// The card of one: its picture, what it is called, how it was met, and what is known of it. `more`: what else stands on it.
export function seaCard({ portrait, species, cards }, id, ...more) {
  const card = make("article", "sea-card"), says = make("div"), name = make("h3", "", species[id].name);
  name.append(make("b", "sea-size", species[id].how));
  says.append(name, ...(cards[id].latin ? [make("i", "sea-latin", cards[id].latin)] : []), make("p", "", cards[id].text), ...more);
  card.append(pictureOf(portrait, id), says);
  return card;
}
// `state(record)`: the part of it with `met`. `cardOf(id, state)`: the card. `before`, `after`: the sections of the sea itself, on either side of the animals.
export function seaBook({ name = "", words, species, chapters, scenes, over, state, portrait, cardOf, before, after, enableTap = () => {}, onClose }) {
  const dialog = make("dialog", "yaeyama-note " + name), speciesIds = Object.keys(species);
  dialog.id = "guide-note";
  document.body.append(dialog);
  let then = null;
  dialog.addEventListener("close", () => { const run = then; then = null; dialog.replaceChildren(); onClose?.(run); });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `onScene(id)` opens a scene to do again; without it the list of scenes is not shown.
    show({ record, task, onScene, at }) {
      const now = state(record), met = now.met ?? {};
      const top = make("div", "guide-note-top"), title = make("h2", "", words.place + " " + words.note), close = key("quiet-key compact", words.close);
      title.id = "guide-note-title";
      close.onclick = () => dialog.close();
      top.append(title, close);
      const todo = make("section", "guide-todo"), line = make("div", "guide-head"), why = make("p");
      line.append(make("b", "", task.line));
      if (task.count) line.append(make("span", "guide-count", task.count.join("/")));
      why.append(make("i", "", "왜"), make("span", "", task.why));
      todo.append(line, why);

      const animals = make("section", "guide-animals"), grid = make("div", "guide-grid"), open = make("div", "sea-open");
      let shown = null;
      animals.append(heading(words.met, speciesIds.filter(id => met[id]).length + "/" + speciesIds.length));
      for (const id of speciesIds) {
        const got = !!met[id], cell = key(got ? "card got" : "card");
        if (got) cell.append(pictureOf(portrait, id), make("span", "", species[id].name));
        else {
          cell.append(make("b", "", "?"), make("span", "", words.unmet));
          if (onScene) cell.append(make("small", "replay-hint", "장면 골라 다시 하기에서 만날 수 있어요"));
        }
        cell.disabled = !got;
        cell.onclick = () => {
          for (const other of grid.children) other.classList.remove("now");
          shown = shown === id ? null : id;
          open.replaceChildren(...(shown ? [cardOf(id, now)] : []));
          if (!shown) return;
          cell.classList.add("now");
          open.scrollIntoView({ block: "nearest" });
        };
        enableTap(cell);
        grid.append(cell);
      }
      animals.append(grid, open);
      const sections = [todo, ...before(now), animals, ...after(now)];
      if (onScene) {
        const list = make("section", "guide-animals scene-list");
        list.id = "scene-list";
        list.append(heading(words.scenes));
        for (const { chapter, name } of chapters) {
          const keys = make("div", "scene-keys"), group = scenes.filter(scene => scene.chapter === chapter && over(record, scene.id));
          group.forEach((scene, i) => {
            const item = key("sky compact", (i + 1) + ". " + scene.short);
            item.dataset.step = scene.id;
            item.onclick = () => { then = () => onScene(scene.id); dialog.close(); };
            enableTap(item);
            keys.append(item);
          });
          if (group.length) chapterPages(list, name, [keys]);
        }
        sections.push(list);
      }
      dialog.classList.add("long-note");
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(top, ...sections);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      close.focus({ preventScroll: true });
      if (at === "scenes") dialog.querySelector("#scene-list")?.scrollIntoView({ block: "start" });
    },
  };
}
