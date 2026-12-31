// A bare page round one swim of Ningaloo, for trying it: ningaloo-swim.html?scene=first. In the game the same modules are opened by ningaloo-frame.mjs, with its
// record, its talks and its curtains. Nothing is kept here.
//   `watch=1` adds what whoever watches the trial wants to know; `moments=600` holds every place of a talk for so many milliseconds.
const scenes = {
  first: () => import("./ningaloo2-first.mjs?v=kid69"),
  left: () => import("./ningaloo2-left.mjs?v=kid69"),
  farewell: () => import("./ningaloo4-farewell.mjs?v=kid69"),
  quiet: () => import("./ningaloo4-quiet.mjs?v=kid69"),
};
const $ = id => document.getElementById(id), query = new URLSearchParams(location.search);
const id = Object.hasOwn(scenes, query.get("scene")) ? query.get("scene") : "first", reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const input = query.get("pattern") ? { pattern: Number(query.get("pattern")) } : {}, moments = [], began = performance.now();
const page = window.__n = { id, moments, result: null, left: false, scene: null };

const { open } = await scenes[id]();
page.scene = await open($("hands"), {
  ...input, reduced, again: query.has("again"),
  onMoment(name) { moments.push(name); return new Promise(done => setTimeout(done, Number(query.get("moments")) || 0)); },
  onLeave() { page.left = true; location.href = "check.html"; },
  onDone(result) {
    page.result = result;
    $("over-name").textContent = "여기까지예요.";
    $("again").textContent = "다시 하기";
    $("over-told").hidden = !query.get("watch");
    $("over-told").textContent = `${Math.round((performance.now() - began) / 1000)}초 · ${JSON.stringify(result, (key, value) => key === "picture" ? undefined : value)}`;
    $("over").hidden = false;
  },
});
$("again").onclick = () => location.reload();
$("loading").hidden = true;
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
