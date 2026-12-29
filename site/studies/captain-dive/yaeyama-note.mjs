// The Yaeyama part of the sea-life notebook: the same book and buttons as in Jeju, with pages of its own.
// It draws what the record holds and decides nothing. Jeju's notebook is neither read nor changed.
import { T } from "./yaeyama-view.mjs?v=kid57";
import { createTurtle } from "./far-turtle.mjs?v=kid57";
import { createCoastalFish } from "../faceted-habitat/coastal-fish-models.mjs?v=kid57";
import { loadReefModels } from "./reef-fish.mjs?v=kid57";
import { species, speciesIds, steps, CLAMS, GETTO } from "./yaeyama-rules.mjs?v=kid57";
import { cards, words } from "./yaeyama-words.mjs?v=kid57";
import { paint } from "./palette.mjs?v=kid57";

const make = (tag, name, text) => {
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
// Steps of colour are kept from the deepest (0) down; the card's own numbers run from 6 to 1.
export const bandNumber = band => 6 - band;

// Pictures of the animals, taken once each from the models that swim in the sea.
export function portraits(view, cast, snapper, reefFish) {
  const makers = {
    goatfish: () => cast.makeLife("goatfish"), cyanea: () => cast.makeLife("cyanea"), porcupine: () => reefFish(1),
    coelestis: () => createCoastalFish(snapper, { kind: "blue" }), linckia: () => cast.makeLife("linckia"),
    clam: () => { const node = cast.makeLife("clam", { young: true }); for (let i = 0; i < 40; i++) node.userData.update(.1, { open: 1 }); return node; },
    turtle: () => { const root = new T.Group(), body = createTurtle(T).root; body.rotation.y = -Math.PI / 2; root.add(body); return root; },
    rabbitfish: () => cast.makeLife("rabbitfishShoal", { count: 9, spread: [.7, .34, .55] }),
  };
  const taken = new Map(), lens = new T.PerspectiveCamera(24, 1.6, .05, 60);
  return id => {
    if (taken.has(id)) return taken.get(id);
    const canvas = make("canvas");
    canvas.width = 320;
    canvas.height = 200;
    try {
      const studio = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1), node = makers[id]();
      sun.position.set(3, 6, 5);
      studio.background = new T.Color(paint.card.back);
      studio.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), sun, node);
      const top = ["linckia", "turtle", "clam"].includes(id);
      // The damselfish more from the side: its yellow tail tells it from the other blue one.
      node.rotation.set(0, id === "clam" ? 0 : top ? .7 : id === "coelestis" ? 1.5 : 1.12, 0);
      node.updateMatrixWorld(true);
      node.traverse(o => o.skeleton?.update());
      const box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
      const away = Math.max(size.x / 1.6, size.y, top ? size.z * .8 : 0) * (id === "goatfish" ? 3.15 : top ? 3 : 2.75);
      lens.position.copy(middle).add(new T.Vector3(0, id === "clam" ? 2.6 : top ? .85 : .22, 1).normalize().multiplyScalar(away));
      lens.lookAt(middle);
      lens.updateMatrixWorld();
      view.still(canvas, lens, studio);
      node.userData.dispose?.();
      taken.set(id, canvas);
    } catch { /* Without a picture the name still reads. */ }
    return canvas;
  };
}
// Nagi's face for the talk window, taken from the model that stands in the sea.
export function nagiFace(view, cast) {
  const canvas = make("canvas"), lens = new T.PerspectiveCamera(20, 1, .05, 30), studio = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1), node = cast.makeLife("nagi");
  canvas.width = canvas.height = 260;
  sun.position.set(-2.5, 4, 5);
  studio.background = new T.Color(paint.okinawa.water);
  studio.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), sun, node);
  node.userData.update(0, { pose: "stand" });
  // A little to the captain's side, from the hat to the chest.
  node.rotation.y = -.42;
  node.updateMatrixWorld(true);
  node.traverse(o => o.skeleton?.update());
  const box = new T.Box3().setFromObject(node, true), tall = box.max.y - box.min.y, middle = box.max.y - tall * .27;
  lens.position.set(0, middle + tall * .06, tall * 1.62);
  lens.lookAt(0, middle, 0);
  lens.updateMatrixWorld();
  view.still(canvas, lens, studio);
  return canvas;
}
export function pictureOf(portrait, id) {
  const from = portrait(id), canvas = make("canvas");
  canvas.width = from.width;
  canvas.height = from.height;
  canvas.getContext("2d").drawImage(from, 0, 0);
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}
const sizeText = (id, met) => met?.cm ? met.cm + "cm" : "";
// The card of one animal: its picture, its names, what was measured and what is known of it.
export function cardOf(portrait, id, met) {
  const card = make("article", "sea-card"), says = make("div"), name = make("h3", "", species[id].name), cm = sizeText(id, met);
  if (cm) name.append(make("b", "sea-size", cm));
  says.append(name);
  if (cards[id].latin) says.append(make("i", "sea-latin", cards[id].latin));
  says.append(make("p", "", cards[id].text));
  card.append(pictureOf(portrait, id), says);
  return card;
}
function heading(text, count) {
  const h = make("h3", "", text);
  if (count) h.append(make("b", "", count));
  return h;
}
function coralSheet(sheet) {
  const names = { branch: "가지 산호", table: "탁자 산호", mound: "둥근 산호" }, row = make("div", "coral-row");
  for (const part of ["branch", "table", "mound"]) {
    const cell = make("figure", "coral-cell"), patch = make("i"), number = make("b", "", String(bandNumber(sheet[part])));
    patch.style.background = paint.okinawaHands.ramps[part][sheet[part]];
    patch.append(number);
    cell.append(patch, make("figcaption", "", names[part]));
    row.append(cell);
  }
  return row;
}

export function yaeyamaNote({ enableTap = () => {}, portrait, onClose }) {
  const dialog = make("dialog");
  dialog.id = "guide-note";
  dialog.className = "yaeyama-note";
  document.body.append(dialog);
  let after = null;
  dialog.addEventListener("close", () => {
    const run = after;
    after = null;
    dialog.replaceChildren();
    onClose?.(run);
  });
  return {
    get open() { return dialog.open; },
    close() { if (dialog.open) dialog.close(); },
    // `onScene(step)` opens a scene to do again; without it the list of scenes is not shown.
    show({ record, task, onScene, at }) {
      const top = make("div", "guide-note-top"), title = make("h2", "", words.place + " " + words.note), close = key("quiet-key compact", "닫기");
      title.id = "guide-note-title";
      close.onclick = () => dialog.close();
      top.append(title, close);
      const todo = make("section", "guide-todo"), line = make("div", "guide-head"), why = make("p");
      line.append(make("b", "", task.line));
      if (task.count) line.append(make("span", "guide-count", task.count.join("/")));
      why.append(make("i", "", "왜"), make("span", "", task.why));
      todo.append(line, why);

      const met = speciesIds.filter(id => record.met[id]), animals = make("section", "guide-animals"), grid = make("div", "guide-grid"), open = make("div", "sea-open");
      let shown = null;
      const show = (id, cell) => {
        for (const other of grid.children) other.classList.remove("now");
        shown = shown === id ? null : id;
        open.replaceChildren(...(shown ? [cardOf(portrait, id, record.met[id])] : []));
        if (!shown) return;
        cell.classList.add("now");
        open.scrollIntoView({ block: "nearest" });
      };
      for (const id of speciesIds) {
        const got = !!record.met[id], cell = key(got ? "card got" : "card");
        if (got) cell.append(pictureOf(portrait, id), make("span", "", species[id].name));
        else cell.append(make("b", "", "?"), make("span", "", words.unmet));
        cell.disabled = !got;
        cell.onclick = () => show(id, cell);
        enableTap(cell);
        grid.append(cell);
      }
      animals.append(heading(words.met, met.length + "/" + speciesIds.length), grid, open);

      const along = make("section", "guide-animals"), row = make("div", "along-row");
      along.append(heading(words.carried, record.carried.length ? record.carried.length + "/3" : ""));
      for (const id of record.carried) {
        const cell = make("figure", "along");
        cell.append(pictureOf(portrait, id), make("figcaption", "", species[id].name));
        row.append(cell);
      }
      along.append(record.carried.length ? row : make("p", "note-empty", words.noCarried));

      const corals = make("section", "guide-animals"), sheet = record.corals["1"];
      corals.append(heading(words.corals, sheet ? sheet.temp + "℃" : ""), sheet ? coralSheet(sheet) : make("p", "note-empty", words.noCorals));
      if (sheet) corals.append(make("p", "note-line", "6이 가장 짙고 1이 가장 하얘요. 가지 끝이 하얀 것은 자라는 중이라 그래요."));

      const sections = [todo, animals, along, corals];
      const kept = [];
      if (record.clams.placed) kept.push(`어린 대왕조개 ${record.clams.placed}개를 바위에 넣고 그물을 덮었어요.`);
      if (record.getto) kept.push(`밭 둘레에 월도 ${record.getto}포기를 심었어요.`);
      if (kept.length) {
        const cared = make("section", "guide-animals");
        cared.append(heading("돌담 마을에서 한 일"), ...kept.map(text => make("p", "note-line", text)));
        sections.push(cared);
      }
      if (onScene) {
        const again = make("section", "guide-animals scene-list"), list = make("div", "scene-keys");
        again.id = "scene-list";
        again.append(heading(words.scenes), list);
        steps.forEach((step, i) => {
          const item = key("sky compact", (i + 1) + ". " + step.short);
          item.dataset.step = step.id;
          item.onclick = () => { after = () => onScene(step.id); dialog.close(); };
          enableTap(item);
          list.append(item);
        });
        sections.push(again);
      }
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(top, ...sections);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      close.focus({ preventScroll: true });
      if (at === "scenes") dialog.querySelector("#scene-list")?.scrollIntoView({ block: "start" });
    },
  };
}
