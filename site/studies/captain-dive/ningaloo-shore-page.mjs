// Opens one scene of the beach by itself: ningaloo-shore.html?scene=tracks. For the check room, until the stage has its own frame.
import { sceneModule } from "./yaeyama-load.mjs?v=kid66";
const scenes = {
  tracks: "./ningaloo1-tracks.mjs?v=kid66", loggerhead: "./ningaloo1-loggerhead.mjs?v=kid66", nestcheck: "./ningaloo-shore-nestcheck.mjs?v=kid66",
  hatch: "./ningaloo3-hatch.mjs?v=kid66", sunset: "./ningaloo-shore-sunset.mjs?v=kid66",
};
const query = new URLSearchParams(location.search), name = scenes[query.get("scene")] ? query.get("scene") : "tracks", salt = query.get("salt");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, host = document.getElementById("shore"), loading = document.getElementById("loading");
const key = Object.assign(document.createElement("button"), { type: "button", className: "key shore-again", textContent: "다시 하기", hidden: true });
host.after(key);
let again = false;
async function start() {
  key.hidden = true;
  loading.hidden = false;
  try {
    const { open } = await sceneModule(new URL(scenes[name], import.meta.url));
    const run = await open(host, { reduced, again, ...(salt !== null && { salt: +salt }), onDone: end, onLeave: () => end(null), onMoment: id => { (window.__moments ??= []).push(id); } });
    if (query.has("watch")) window.__shore = run;
    loading.hidden = true;
  } catch (error) { console.error(error); loading.textContent = "바닷가를 열지 못했어요. 다시 열어 주세요."; }
}
function end(result) { if (query.has("watch")) (window.__ends ??= []).push(result); again = true; key.hidden = false; }
key.addEventListener("click", start);
start();
