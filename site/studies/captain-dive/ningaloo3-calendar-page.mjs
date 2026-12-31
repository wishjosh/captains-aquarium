// Opens one scene of this part of the stage by itself: ?scene=calendar, bundle or slow. Nothing is kept. `straight`: how straight the child's own photograph is;
// `number`: which bundle. The frame of the stage will open the scenes themselves in the same way.
const query = new URLSearchParams(location.search), host = document.getElementById("nin-room"), name = query.get("scene") ?? "calendar";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, log = [];
const load = { calendar: () => import("./ningaloo3-calendar.mjs?v=kid68"), bundle: () => import("./ningaloo3-calendar-bundle.mjs?v=kid68"), slow: () => import("./ningaloo1-slow.mjs?v=kid68") }[name] ?? (() => import("./ningaloo3-calendar.mjs?v=kid68"));
const { open } = await load();
let play = null;
async function start(again = false) {
  document.querySelector(".nin-room-over")?.remove();
  play?.close();
  const number = !again && Number(query.get("number"));
  play = await open(host, {
    reduced, again, mine: { pattern: 2, side: -1, straight: Number(query.get("straight")) || 1 }, ...(number && { number }),
    // `?talk=2`: every moment waits so many seconds, as it does while the story speaks.
    onMoment(id, result) { log.push(result ? id + "+" + Object.keys(result).join() : id); const talk = Number(query.get("talk")); return talk ? new Promise(done => setTimeout(done, talk * 1000)) : undefined; }, onLeave() { history.length > 1 ? history.back() : start(); },
    onDone(result) {
      log.push(result);
      const over = document.createElement("div"), key = document.createElement("button");
      over.className = "nin-room-over";
      key.className = "key";
      key.type = "button";
      key.textContent = "다시 하기";
      key.onclick = () => start(true);
      over.append(key);
      host.append(over);
    },
  });
}
await start();
addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
// What the checks read.
window.__room = { get play() { return play; }, get state() { return play?.state; }, log, start };
