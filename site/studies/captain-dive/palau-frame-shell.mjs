// What the two pages of Palau share, its own and that of the lake, over what every later sea has (sea-shell.mjs): the sun's way over the curtain,
// and the lake and its marks among the new pages. Each page brings its sea and says what waits.
import { palauTalk } from "./palau-frame-talk.mjs?v=kid78";
import { seaShell } from "./sea-shell.mjs?v=kid78";
import { palauNote, palauPortraits, cardOf } from "./palau-note.mjs?v=kid78";
import { lakeCell, markPicture } from "./palau-frame-lake.mjs?v=kid78";
import { offers, places, talks, tasks, times, words } from "./palau-words.mjs?v=kid78";
import * as R from "./palau-rules.mjs?v=kid78";

const $ = id => document.getElementById(id);
export const pageOf = id => R.sceneOf(id)?.page ? "palau-lake.html" : "palau.html";
const arc = { dawn: .03, sunrise: .1, morning: .27, noon: .5, afternoon: .8, night: 1 }; // how far the sun has come over the curtain
const drawings = ["morning", "noon", "afternoon"]; // the drawings of the lake that come after a scene; the night is drawn by hand
const rules = { ...R, store: R.palauStore, isStep: R.isPalauStep, state: record => record.day };

// `pictures`: warm() and still() of the page's renderer. The rest goes to seaShell as it is.
export function palauShell({ pictures, ...page }) {
  const portrait = palauPortraits(pictures);
  // The lake as it is now, a challenge managed, then who was met.
  function news(day, now) {
    const cells = drawings.filter(cell => now.cells?.[cell] && !day.cells?.[cell]), won = R.challenges.filter(id => now[id] === "found" && day[id] !== "found");
    const met = Object.keys(now.met ?? {}).filter(id => !day.met?.[id]).map(id => cardOf(portrait, id)), pages = [];
    if (cells.length || won.length) pages.push([cells.length ? words.drawn[cells[0]] : words.won, [
      ...cells.map(cell => Object.assign(lakeCell(cell), { className: "new-cell" })),
      ...won.map(id => { const line = shell.paragraph(words.marks[id]); line.className = "new-mark"; line.prepend(markPicture(id, true)); return line; })]]);
    // One at a time, so that each is looked at and all that is written of it can be read.
    for (const card of met) pages.push([words.metOne, [card]]);
    return pages;
  }
  const shell = seaShell({ ...page, rules, talks, offers, words, news, here: "palau", home: "palau.html", pageOf, talk: palauTalk($("talk")),
    book: options => palauNote({ ...options, portrait }), taskOf: ({ day: { step, part } }) => { const [go, act, why] = tasks[step]; return [part ? act : go, why]; } });
  return {
    ...shell, get record() { return shell.record; }, get curtainUp() { return shell.curtainUp; },
    // The time and the place of a scene over the whole picture. `ready` makes its land meanwhile.
    async curtain({ time, when = time, place }, at, ready) {
      const a = Math.PI * (1 - arc[time]);
      $("season").dataset.time = time;
      $("day-arc").lastElementChild.setAttribute("transform", `translate(${120 + 100 * Math.cos(a)} ${100 - 88 * Math.sin(a)})`);
      await shell.draw(times[when], places[place], at, ready);
    },
  };
}
