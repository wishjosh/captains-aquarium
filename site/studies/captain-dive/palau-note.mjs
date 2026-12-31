// The Palau part of the sea-life notebook: the same book, buttons and folding pages as in Yaeyama. It draws what the record holds and decides nothing.
import { heading, make, seaBook, seaCard } from "./sea-note.mjs?v=kid67";
import { seaPortraits } from "./sea-studio.mjs?v=kid67";
import { lakeCell, markPicture } from "./palau-frame-lake.mjs?v=kid67";
import { signature } from "./palau-frame-name.mjs?v=kid67";
import { CELLS, PLACED, challenges, chapters, scenes, species, stepOver } from "./palau-rules.mjs?v=kid67";
import { sceneModule } from "./yaeyama-load.mjs?v=kid67";
import { cards, words } from "./palau-words.mjs?v=kid67";

// Pictures of what was met, taken from the models of the scenes. The dugong was not met: its card shows the way it left.
const bodies = { golden: "golden", dugong: "dugong" };
const schools = { snapper: { count: 7 }, bumphead: { count: 3 } };
export function palauPortraits(view) {
  const own = async id => (await sceneModule(new URL("./palau-frame-cards.mjs?v=kid67", import.meta.url))).makeCard(id);
  const life = async id => { const make = await (await sceneModule(new URL("./palau-life.mjs?v=kid67", import.meta.url))).loadPalauLife([id]); return () => make(id, schools[id]); };
  return seaPortraits(view, async id => bodies[id] ? own(bodies[id]) : life(id), id => schools[id] ? 1.2 : 1.12);
}
export const cardOf = (portrait, id) => seaCard({ portrait, species, cards }, id);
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

export function palauNote({ portrait, ...page }) {
  return seaBook({
    ...page, name: "palau-note", words, species, chapters, scenes, over: stepOver, state: record => record.day, portrait, cardOf: id => cardOf(portrait, id),
    before: day => [lakePage(day)],
    after(day) {
      const kept = [], sections = [];
      if (day.placed) kept.push(words.placed(day.placed));
      if (day.counted) kept.push(words.counted(day.counted));
      if ("seen" in day) kept.push(day.seen >= PLACED ? words.seenAll : words.seen(day.seen));
      if (kept.length) { const done = make("section", "guide-animals"); done.append(heading(words.kept), ...kept.map(text => make("p", "note-line", text))); sections.push(done); }
      if (day.named) { const promise = make("section", "guide-animals"); promise.append(heading(words.promise), signature(day.named)); sections.push(promise); }
      return sections;
    },
  });
}
