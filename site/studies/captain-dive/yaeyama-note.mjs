// The Yaeyama part of the sea-life notebook: the same book and buttons as in Jeju, with pages of its own.
// It draws what the record holds and decides nothing. Jeju's notebook is neither read nor changed.
import { closeCoral } from "./yaeyama-hands-shapes.mjs?v=kid61";
import { T } from "./yaeyama-view.mjs?v=kid61";
import { createTurtle } from "./far-turtle.mjs?v=kid61";
import { createCoastalFish } from "../faceted-habitat/coastal-fish-models.mjs?v=kid61";
import { loadReefModels } from "./reef-fish.mjs?v=kid61";
import { species as species1, speciesIds, steps, CLAMS, GETTO } from "./yaeyama-rules.mjs?v=kid61";
import { orderOf2, species2, speciesIds2, steps2 } from "./yaeyama2-rules.mjs?v=kid61";
import { orderOf3, species3, speciesIds3, steps3 } from "./yaeyama3-rules.mjs?v=kid61";
import { POLYPS, orderOf4, species4, speciesIds4, steps4 } from "./yaeyama4-rules.mjs?v=kid61";
import { cards3, words3 } from "./yaeyama3-words.mjs?v=kid61";
import { cards4, words4 } from "./yaeyama4-words.mjs?v=kid61";
import { kumeCard, pandaPrint } from "./yaeyama5-card.mjs?v=kid61";
import { words5 } from "./yaeyama5-words.mjs?v=kid61";
import { orderOf5, steps5 } from "./yaeyama5-rules.mjs?v=kid61";
import { cards2, words2 } from "./yaeyama2-words.mjs?v=kid61";
import { cards as cards1, words } from "./yaeyama-words.mjs?v=kid61";
import { paint } from "./palette.mjs?v=kid61";
import { sceneModule } from "./yaeyama-load.mjs?v=kid61";

const species = { ...species1, ...species2, ...species3, ...species4 }, cards = { ...cards1, ...cards2, ...cards3, ...cards4 };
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
export function portraits(view, cast, snapper, reefFish, mantaPattern = () => 0) {
  const makers = {
    // Nagi's page travels as four.page. Recreate it from the game's own coral shapes,
    // so the saved story and the file that travels never need a bitmap.
    coral: () => {
      const page = new T.Group();
      for (const [kind, x, z, scale, colour] of [["mound", 1, -.28, .84, 2], ["table", -.8, .35, .84, 1], ["branch", .05, .55, .8, 2]]) {
        const coral = closeCoral(kind, paint.okinawaHands.ramps[kind][colour]);
        coral.position.set(x, 0, z);
        coral.scale.setScalar(scale);
        page.add(coral);
      }
      page.userData.dispose = () => page.children.forEach(node => { node.geometry.dispose(); node.material.dispose(); });
      return page;
    },
    goatfish: () => cast.makeLife("goatfish"), cyanea: () => cast.makeLife("cyanea"), porcupine: () => reefFish(1),
    coelestis: () => createCoastalFish(snapper, { kind: "blue" }), linckia: () => cast.makeLife("linckia"),
    clam: () => { const node = cast.makeLife("clam", { young: true }); for (let i = 0; i < 40; i++) node.userData.update(.1, { open: 1 }); return node; },
    turtle: () => { const root = new T.Group(), body = createTurtle(T).root; body.rotation.y = -Math.PI / 2; root.add(body); return root; },
    rabbitfish: () => cast.makeLife("rabbitfishShoal", { count: 9, spread: [.7, .34, .55] }),
  };
  const taken = new Map();
  // A later chapter may be opened directly without ever making the earlier cast.
  // Reuse loaded bodies where possible, and only load a missing set on the first card.
  const sets = {};
  // A set that could not be had is asked for again the next time the book is opened.
  const from = (name, url, get) => sets[name] ??= sceneModule(new URL(url, import.meta.url)).then(get).catch(error => { sets[name] = null; throw error; });
  function load(id) {
    if (id === "panda") return sets.kume ??= pandaPrint().catch(error => { sets.kume = null; throw error; });
    if (id === "manta") return from("manta", "./yaeyama3-manta.mjs?v=kid61", m => m.loadManta());
    if (speciesIds3.includes(id)) return from("winter", "./yaeyama3-life.mjs?v=kid61", m => m.loadLife3(["parrot", "lionfish2", "octopus"]));
    if (speciesIds4.includes(id)) return from("spring", "./yaeyama4-life.mjs?v=kid61", m => m.loadLife4(speciesIds4));
    return cast.make2 ?? from("summer", "./yaeyama2-life.mjs?v=kid61", m => m.loadLife2(speciesIds2));
  }
  // The pictures are taken one after another while the page goes on: the ones on the screen first, then those further down.
  // A picture on a page that is folded away waits till it is unfolded, and one whose book was closed is let go.
  const jobs = new Map(), pause = () => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0)));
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
          else if (at < 3 && !makers[job.id]) fetchBody(job);
          else if (at < first) { first = at; next = job; }
        }
        if (!next) return;
        await take(next).then(next.done, next.fail);
        jobs.delete(next.key);
      }
    } finally { busy = false; }
  }
  document.addEventListener("toggle", work, true);
  // A body that is slow to come does not hold up the other pictures.
  function fetchBody(job) {
    const { id, key } = job;
    job.fetching ??= Promise.resolve().then(() => load(id)).then(build => {
      makers[id] = options => build(id === "lionfish" ? "lionfish2" : id, options);
      work();
    }).catch(error => { if (jobs.get(key) === job) jobs.delete(key); job.fail(error); });
  }
  // The picture of an animal: the canvas if it was taken before, or the promise of one. `target`: where it will be shown.
  function portrait(id, target) {
    const saved = id === "manta" ? mantaPattern() : undefined;
    const pattern = [0, 1, 2, 3].includes(saved) ? saved : 0;
    const key = id === "manta" ? id + "-" + pattern : id;
    if (taken.has(key)) return taken.get(key);
    let job = jobs.get(key);
    if (!job) {
      job = { id, key, pattern, targets: [] };
      job.picture = new Promise((done, fail) => Object.assign(job, { done, fail }));
      jobs.set(key, job);
      work();
    }
    job.targets.push(target);
    return job.picture;
  }
  async function take({ id, key, pattern }) {
    const canvas = make("canvas"), lens = new T.PerspectiveCamera(24, 1.6, .05, 60);
    canvas.width = 320;
    canvas.height = 200;
    let node;
    try {
      node = makers[id](id === "manta" ? { pattern } : undefined);
      const studio = new T.Scene(), sun = new T.DirectionalLight(paint.card.sun, 2.1);
      if (id === "lionfish") node.userData.setPose("spread");
      if (id === "octopus") node.userData.setPose("awake", 2);
      sun.position.set(3, 6, 5);
      studio.background = new T.Color(paint.card.back);
      studio.add(new T.HemisphereLight(paint.card.sky, paint.card.ground, 2.1), sun, node);
      const top = ["linckia", "turtle", "clam", "coral", "manta"].includes(id);
      // Show the manta as in the photo, belly out and nose up. The damselfish is seen more from the side.
      node.rotation.set(id === "manta" ? Math.PI : 0, ["clam", "coral", "manta"].includes(id) ? 0 : top ? .7 : id === "coelestis" ? 1.5 : 1.12, 0);
      node.updateMatrixWorld(true);
      node.traverse(o => o.skeleton?.update());
      const box = new T.Box3().setFromObject(node, true), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
      // The octopus opens its arms in the shader, beyond the unposed mesh bounds.
      if (id === "octopus") middle.y -= node.userData.size * .19;
      if (id === "lionfish") middle.y -= size.y * .09;
      const margin = id === "manta" ? 3.5 : id === "goatfish" || id === "lionfish" ? 3.15 : top ? 3 : 2.75;
      const away = id === "octopus" ? node.userData.size * 4.7 : Math.max(size.x / 1.6, size.y, top ? size.z * .8 : 0) * margin;
      lens.position.copy(middle).add(new T.Vector3(0, id === "octopus" ? .45 : id === "manta" ? 4.8 : id === "clam" ? 2.6 : top ? .85 : .22, 1).normalize().multiplyScalar(away));
      const own = node.userData.studio;
      if (own) { node.rotation.set(0, 0, 0); studio.background.set(own.back); middle.set(...own.middle); lens.position.set(...own.eye); }
      lens.lookAt(middle);
      lens.updateMatrixWorld();
      await view.warm(studio, lens);
      await pause();
      view.still(canvas, lens, studio);
      taken.set(key, canvas);
    } finally { node?.userData.dispose?.(); }
    return canvas;
  }
  return portrait;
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
const sizeText = (id, met) => met?.cm ? met.cm + "cm" : "";
// The card of one animal: its picture, its names, what was measured and what is known of it.
export function cardOf(portrait, id, met) {
  if (id === "panda") return kumeCard(pictureOf(portrait, id));
  const card = make("article", "sea-card"), says = make("div"), name = make("h3", "", cards[id].name ?? species[id].name), cm = sizeText(id, met);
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
const coralNames = Object.entries({ branch: "가지 산호", table: "탁자 산호", mound: "둥근 산호" });
function patchOf(sheet, part) {
  const patch = make("i");
  patch.style.background = paint.okinawaHands.ramps[part][sheet[part]];
  patch.append(make("b", "", String(bandNumber(sheet[part]))));
  return patch;
}
function coralSheet(sheet) {
  const row = make("div", "coral-row");
  for (const [part, name] of coralNames) {
    const cell = make("figure", "coral-cell");
    cell.append(patchOf(sheet, part), make("figcaption", "", name));
    row.append(cell);
  }
  return row;
}
// The drawings of several times side by side: a column for each time, a row for each coral, so that one coral is read across.
function chapterPages(section, name, children, count) {
  const part = make("details", "note-chapter"), heading = make("summary", "", name);
  if (count) heading.append(make("b", "", count));
  part.open = !section.querySelector("details");
  part.append(heading, ...children);
  section.append(part);
}
function coralSheets(sheets) {
  const table = make("table", "coral-times"), row = (tag, name, cells) => {
    const line = make("tr"), head = make("th", "", name);
    head.scope = "row";
    line.append(head, ...cells.map(content => { const cell = make(tag); if (tag === "th") cell.scope = "col"; cell.append(content); return cell; }));
    table.append(line);
  };
  row("th", "", sheets.map(([name]) => name));
  for (const [part, name] of coralNames) row("td", name, sheets.map(([, sheet]) => patchOf(sheet, part)));
  row("td", "물 온도", sheets.map(([, sheet]) => sheet.temp + "℃"));
  return table;
}

export function laterNoteLines({ three, four }) {
  const lines = [];
  if (three?.spots) lines.push(words3.matched);
  if (four?.plates) lines.push(words4.placed);
  if (four?.gather) lines.push(words4.gathered);
  if (orderOf4(four?.step) > orderOf4("moon")) lines.push(words4.spawned);
  if (four?.polyps === POLYPS) lines.push(words4.found);
  return lines;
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
    // `onScene(step)` opens a scene to do again; without it the list of scenes is not shown. `next` begins the following chapter.
    show({ record, task, onScene, next, onSeasons, at }) {
      const top = make("div", "guide-note-top"), title = make("h2", "", words.place + " " + words.note), close = key("quiet-key compact", "닫기");
      title.id = "guide-note-title";
      close.onclick = () => dialog.close();
      top.append(title, close);
      const todo = make("section", "guide-todo"), line = make("div", "guide-head"), why = make("p");
      line.append(make("b", "", task.line));
      if (task.count) line.append(make("span", "guide-count", task.count.join("/")));
      why.append(make("i", "", "왜"), make("span", "", task.why));
      todo.append(line, why);
      for (const [id, label, run] of [next && ["start-" + next.key, next.label, next.begin], onSeasons && ["pick-season", words4.seasons, onSeasons]].filter(Boolean)) {
        const start = key("", label);
        start.id = id;
        start.onclick = () => { after = run; dialog.close(); };
        enableTap(start);
        todo.append(start);
      }

      const met = { ...record.met, ...record.two?.met, ...record.three?.met, ...record.four?.met };
      const ids = [...speciesIds, ...(record.two ? speciesIds2 : []), ...(record.three ? speciesIds3 : []), ...(record.four ? speciesIds4 : [])];
      const later = new Set([
        ...(record.blue === "skipped" ? ["cyanea", "coelestis"] : []),
        ...(record.two?.anemone === "skipped" ? ["clarkii", "ocellaris"] : []),
        ...(record.three?.octopus === "skipped" ? ["octopus"] : []),
      ]);
      const animals = make("section", "guide-animals");
      const count = list => list.filter(id => met[id]).length + "/" + list.length;
      animals.append(heading(words.met, count(ids)));
      const pages = (name, group) => {
        const grid = make("div", "guide-grid"), open = make("div", "sea-open");
        let shown = null;
        const show = (id, cell) => {
          for (const other of grid.children) other.classList.remove("now");
          shown = shown === id ? null : id;
          open.replaceChildren(...(shown ? [cardOf(portrait, id, met[id])] : []));
          if (!shown) return;
          cell.classList.add("now");
          open.scrollIntoView({ block: "nearest" });
        };
        for (const id of group) {
          const got = !!met[id], cell = key(got ? "card got" : "card");
          if (got) cell.append(pictureOf(portrait, id), make("span", "", (cards[id].name ?? species[id].name).replace(/^(청줄|푸른)/, "$1\u200b"))); // a long name breaks between its words
          else {
            cell.append(make("b", "", "?"), make("span", "", words.unmet));
            if (onScene && later.has(id)) cell.append(make("small", "replay-hint", "장면 골라 다시 하기에서 만날 수 있어요"));
          }
          cell.disabled = !got;
          cell.onclick = () => show(id, cell);
          enableTap(cell);
          grid.append(cell);
        }
        if (name) chapterPages(animals, name, [grid, open], count(group));
        else animals.append(grid, open);
      };
      if (record.three) {
        if (record.four) pages(words4.scenes, speciesIds4);
        pages(words3.scenes, speciesIds3);
        pages(words2.scenes, speciesIds2);
        pages(words2.scenes1, speciesIds);
      } else pages("", ids);

      const along = make("section", "guide-animals"), row = make("div", "along-row");
      along.append(heading(words.carried, record.carried.length ? record.carried.length + "/3" : ""));
      for (const id of record.carried) {
        const cell = make("figure", "along");
        cell.append(pictureOf(portrait, id), make("figcaption", "", species[id].name));
        row.append(cell);
      }
      along.append(record.carried.length ? row : make("p", "note-empty", words.noCarried));

      const corals = make("section", "guide-animals"), sheet = record.corals["1"], sheets = [1, 2, 3, 4].filter(n => record.corals[n]).map(n => [words2.times[n] ?? words4.spring, record.corals[n]]);
      corals.append(heading([words.corals, words.corals, words2.pair, words2.sheets, words4.sheets][sheets.length], sheets.length === 1 && sheet ? sheet.temp + "℃" : ""), sheets.length > 1 ? coralSheets(sheets) : sheet ? coralSheet(sheet) : make("p", "note-empty", words.noCorals));
      if (sheet) corals.append(make("p", "note-line", "6이 가장 짙고 1이 가장 하얘요. 가지 끝이 하얀 것은 자라는 중이라 그래요."));

      const sections = [todo, animals, along, corals];
      if (record.four?.page === "coral") {
        const gift = make("section", "guide-animals"), leaf = make("figure", "coral-page");
        leaf.append(pictureOf(portrait, "coral"), make("figcaption", "", words4.caption));
        gift.append(heading(words4.gift), leaf);
        sections.splice(1, 0, gift);
      }
      // What was met off Kume is a page of its own, before all that belongs to Yaeyama.
      if (record.kume?.photo) {
        const kume = make("section", "guide-animals");
        kume.append(heading(words5.met), cardOf(portrait, "panda"));
        sections.splice(1, 0, kume);
      }
      const kept = [];
      if (record.clams.placed) kept.push(`어린 대왕조개 ${record.clams.placed === CLAMS ? "열" : record.clams.placed} 개를 바위에 넣고 그물을 덮었어요.`);
      if (record.two?.clams !== undefined) kept.push(words2.clams(record.two.clams));
      if (record.three?.clams) kept.push(words3.clams(record.three.clams));
      if (record.four?.clams) kept.push(words4.clams(record.four.clams, record.four.cm));
      if (record.getto) kept.push(`밭 둘레에 월도 ${record.getto}포기를 심었어요.`);
      if (record.two?.wall) kept.push(words2.wall);
      kept.push(...laterNoteLines(record));
      if (kept.length) {
        const cared = make("section", "guide-animals");
        cared.append(heading("돌담 마을에서 한 일"), ...kept.map(text => make("p", "note-line", text)));
        sections.push(cared);
      }
      if (onScene) {
        const again = make("section", "guide-animals scene-list"), two = steps2.filter(step => orderOf2(record.two?.step) > orderOf2(step.id));
        again.id = "scene-list";
        again.append(heading(words.scenes));
        const row = (name, scenes) => {
          const list = make("div", "scene-keys");
          scenes.forEach((step, i) => {
            const item = key("sky compact", (i + 1) + ". " + step.short);
            item.dataset.step = step.id;
            item.onclick = () => { after = () => onScene(step.id); dialog.close(); };
            enableTap(item);
            list.append(item);
          });
          if (record.three) return chapterPages(again, name, [list]);
          if (name) again.append(make("p", "note-line", name));
          again.append(list);
        };
        // The newer chapter first, once a scene of it is done.
        const four = steps4.filter(step => orderOf4(record.four?.step) > orderOf4(step.id));
        const three = steps3.filter(step => orderOf3(record.three?.step) > orderOf3(step.id));
        const five = steps5.filter(step => orderOf5(record.kume?.step) > orderOf5(step.id));
        if (five.length) row(words5.scenes, five);
        if (four.length) row(words4.scenes, four);
        if (three.length) row(words3.scenes, three);
        if (two.length) row(words2.scenes, two);
        row(two.length ? words2.scenes1 : "", steps);
        sections.push(again);
      }
      dialog.classList.toggle("long-note", !!record.three);
      dialog.setAttribute("aria-labelledby", title.id);
      dialog.replaceChildren(top, ...sections);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      close.focus({ preventScroll: true });
      if (at === "scenes") dialog.querySelector("#scene-list")?.scrollIntoView({ block: "start" });
    },
  };
}
