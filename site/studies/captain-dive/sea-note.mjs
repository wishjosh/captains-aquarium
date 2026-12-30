// What the notebooks of the later seas share: how a page is put together, and how the pictures of its cards are taken one after another.
import { paint } from "./palette.mjs?v=kid62";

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
