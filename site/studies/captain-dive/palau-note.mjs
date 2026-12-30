// The Palau part of the sea-life notebook: the same book, buttons and folding pages as in Yaeyama. It draws what the record holds and decides nothing.
import * as T from "../faceted-habitat/runtime/vendor/three.module.js?v=2026-10-20-jeju-rov-v1";
import { chapterPages, heading, key, make, pause, pictureOf, pictureTurns } from "./sea-note.mjs?v=kid63";
import { lakeCell, markPicture } from "./palau-frame-lake.mjs?v=kid63";
import { signature } from "./palau-frame-name.mjs?v=kid63";
import { CELLS, PLACED, challenges, chapters, scenes, species, speciesIds, stepOver } from "./palau-rules.mjs?v=kid63";
import { sceneModule } from "./yaeyama-load.mjs?v=kid63";
import { cards, words } from "./palau-words.mjs?v=kid63";
import { paint } from "./palette.mjs?v=kid63";

export { key };
// Pictures of what was met, taken from the models of the scenes. The dugong was not met: its card shows the way it left.
const bodies = { golden: "golden", dugong: "dugong" };
const schools = { snapper: { count: 7 }, bumphead: { count: 3 } };
export function palauPortraits(view) {
  const makers = {};
  const own = async id => (await sceneModule(new URL("./palau-frame-cards.mjs?v=kid63", import.meta.url))).makeCard(id);
  const life = async id => { const make = await (await sceneModule(new URL("./palau-life.mjs?v=kid63", import.meta.url))).loadPalauLife([id]); return () => make(id, schools[id]); };
  return pictureTurns({
    has: id => !!makers[id],
    async load(id) { makers[id] = bodies[id] ? await own(bodies[id]) : await life(id); },
    async take({ id }) {
      const canvas = make("canvas"), lens = new T.PerspectiveCamera(24, 1.6, .05, 90), studio = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1);
      canvas.width = 320;
      canvas.height = 200;
      const node = makers[id]();
      try {
        const own = node.userData.studio ?? {};
        for (let i = 0; i < 12; i++) node.userData.update?.(.08, own.state ?? {});
        sun.position.set(3, 6, 5);
        studio.background = new T.Color(own.back ?? paint.card.back);
        studio.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), sun, node);
        node.rotation.y = own.turn ?? (schools[id] ? 1.2 : 1.12);
        node.updateMatrixWorld(true);
        node.traverse(o => o.skeleton?.update());
        const box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
        lens.position.copy(middle).add(new T.Vector3(0, own.high ?? .28, 1).normalize().multiplyScalar(Math.max(size.x / 1.6, size.y, size.z * .5) * (own.margin ?? 2.75)));
        lens.lookAt(middle);
        lens.updateMatrixWorld();
        await view.warm(studio, lens);
        await pause();
        view.still(canvas, lens, studio);
      } finally { node.userData.dispose?.(); }
      return canvas;
    },
  });
}
// The card of one: its picture, what it is called, how it was met, and what is known of it.
export function cardOf(portrait, id) {
  const card = make("article", "sea-card"), says = make("div"), name = make("h3", "", species[id].name);
  name.append(make("b", "sea-size", species[id].how));
  says.append(name, make("i", "sea-latin", cards[id].latin), make("p", "", cards[id].text));
  card.append(pictureOf(portrait, id), says);
  return card;
}
function lakePage(day) {
  const part = make("section", "guide-animals lake-page"), grid = make("div", "lake-cells"), known = CELLS.filter(cell => day.cells?.[cell]);
  part.append(heading(words.lake, known.length ? known.length + "/" + CELLS.length : ""));
  for (const cell of CELLS) {
    const got = !!day.cells?.[cell], figure = make("figure", got ? "" : "unknown"), picture = lakeCell(cell, { known: got, dots: cell === "night" ? day.cells?.night : null });
    picture.setAttribute("aria-hidden", "true");
    figure.append(picture, make("figcaption", "", words.cells[cell]));
    grid.append(figure);
  }
  part.append(grid);
  if (!known.length) part.append(make("p", "note-empty", words.lakeEmpty));
  // What was managed is drawn beside the lake.
  const marks = make("div", "lake-marks"), won = challenges.filter(id => day[id] === "found");
  for (const id of challenges) { const picture = markPicture(id, won.includes(id)); picture.setAttribute("aria-hidden", "true"); marks.append(picture); }
  part.append(marks, ...won.map(id => make("p", "note-line", words.marks[id])));
  return part;
}

export function palauNote({ enableTap = () => {}, portrait, onClose }) {
  const dialog = make("dialog", "yaeyama-note palau-note");
  dialog.id = "guide-note";
  document.body.append(dialog);
  let after = null;
  dialog.addEventListener("close", () => { const run = after; after = null; dialog.replaceChildren(); onClose?.(run); });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `onScene(id)` opens a scene to do again; without it the list of scenes is not shown.
    show({ record, task, onScene, at }) {
      const { day } = record, met = day.met ?? {};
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
          open.replaceChildren(...(shown ? [cardOf(portrait, id)] : []));
          if (!shown) return;
          cell.classList.add("now");
          open.scrollIntoView({ block: "nearest" });
        };
        enableTap(cell);
        grid.append(cell);
      }
      animals.append(grid, open);
      const sections = [todo, lakePage(day), animals];

      const kept = [];
      if (day.placed) kept.push(words.placed(day.placed));
      if (day.counted) kept.push(words.counted(day.counted));
      if ("seen" in day) kept.push(day.seen >= PLACED ? words.seenAll : words.seen(day.seen));
      if (kept.length) { const done = make("section", "guide-animals"); done.append(heading(words.kept), ...kept.map(text => make("p", "note-line", text))); sections.push(done); }
      if (day.named) { const promise = make("section", "guide-animals"); promise.append(heading(words.promise), signature(day.named)); sections.push(promise); }
      if (onScene) {
        const list = make("section", "guide-animals scene-list");
        list.id = "scene-list";
        list.append(heading(words.scenes));
        for (const { chapter, name } of chapters) {
          const keys = make("div", "scene-keys"), group = scenes.filter(scene => scene.chapter === chapter && stepOver(record, scene.id));
          group.forEach((scene, i) => {
            const item = key("sky compact", (i + 1) + ". " + scene.short);
            item.dataset.step = scene.id;
            item.onclick = () => { after = () => onScene(scene.id); dialog.close(); };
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
