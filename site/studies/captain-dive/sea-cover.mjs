// What lies over the sea of a page: the sheet with its keys, the paper that hides a jump, the curtain between two times with its wait
// for the connection, and the hand scenes. Yaeyama and Palau share them; each page says what waits meanwhile.
import { retrySceneLoad, sceneModule } from "./yaeyama-load.mjs?v=kid75";

export const wait = ms => new Promise(done => setTimeout(done, ms));
// A touch that ends on a button is a press even while another finger rests on the sea.
export function enableTap(el) {
  let start;
  el.addEventListener("touchstart", e => { start = e.changedTouches[0]; }, { passive: true });
  el.addEventListener("touchend", e => {
    const end = e.changedTouches[0];
    if (!e.cancelable || start?.identifier !== end.identifier || Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10 ||
      !el.contains(document.elementFromPoint(end.clientX, end.clientY))) return;
    e.preventDefault();
    el.click();
  }, { passive: false });
}

// A sheet: a title, some content, and keys. Every key closes it.
export function seaSheet(sheet, { letGo, makeKey }) {
  return function showSheet(title, content, actions) {
    letGo();
    const head = document.createElement("h2"), row = document.createElement("div");
    head.id = "sheet-title";
    head.textContent = title;
    row.className = "sheet-keys";
    let done = false;
    const finish = run => { if (done) return; done = true; if (sheet.open) sheet.close(); run?.(); };
    for (const [label, run, name = "sky"] of actions) {
      const item = makeKey(name, label);
      item.onclick = () => finish(run);
      enableTap(item);
      row.append(item);
    }
    // A dismissal uses the same action whether the back key or the browser closed the sheet.
    const dismiss = (actions.find(([, run]) => !run) ?? actions[0])[1];
    sheet.oncancel = event => { event.preventDefault(); finish(dismiss); };
    sheet.onclose = () => { if (!sheet.open) finish(dismiss); };
    sheet.setAttribute("aria-labelledby", head.id);
    sheet.replaceChildren(head, ...content, row);
    sheet.showModal();
    row.firstElementChild.focus({ preventScroll: true });
  };
}

// The picture goes to paper for a moment, and what must not be seen to jump is moved behind it. It comes back when `change` is done.
export function seaCut(paper, { letGo, reduced }) {
  let on = false;
  return {
    get on() { return on; },
    async run(change) {
      on = true;
      letGo();
      paper.classList.add("on");
      await wait(reduced ? 0 : 300);
      await change();
      await wait(80);
      paper.classList.remove("on");
      on = false;
    },
  };
}

// A time has passed: its name over the whole picture, and behind it the captain is put where he begins. `ready`: what is still to be
// done there, once the curtain is seen; the key waits for it.
const internetLine = "인터넷 연결을 기다리고 있어요";
export function seaCurtain({ get, letGo, place }) {
  const waitingForNet = new Set(), loadLine = get("loading").textContent;
  let up = false, id = 0;
  function showWait() {
    const waiting = waitingForNet.size > 0, loading = !get("loading").hidden;
    get("loading").textContent = waiting ? internetLine : loadLine;
    get("season-network").hidden = !waiting || loading || !up;
    get("sea-network").hidden = !waiting || loading || up;
  }
  function hide() {
    id++;
    get("season").hidden = true;
    up = false;
    showWait();
  }
  get("season-next").onclick = hide;
  return {
    get up() { return up; },
    showWait, hide,
    loadScene(load, signal) {
      const pending = {};
      return retrySceneLoad(load, { signal, onWaiting(waiting) {
        if (waiting) waitingForNet.add(pending);
        else waitingForNet.delete(pending);
        showWait();
      } });
    },
    async draw(name, heat, at, ready) {
      const mine = ++id;
      up = true;
      letGo();
      get("season-name").textContent = name;
      get("season-heat").textContent = heat;
      get("season").hidden = false;
      showWait();
      place(at.x, at.z, at.heading);
      const next = get("season-next");
      next.disabled = !!ready;
      if (ready) {
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 30)));
        if (mine !== id) return;
        await ready();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (mine !== id) return;
        next.disabled = false;
      }
      next.focus({ preventScroll: true });
    },
  };
}

// The hand scenes: another screen each, opened over the sea. `file(kind)`: the module of a scene. `leaving` is called while its screen
// is still there, `gone` when it is not, `left` when it was left unfinished.
export function seaHands({ host, letGo, file, options, leaving, gone, left }) {
  const fetched = {};
  let hand = null, after = null, early = null;
  function load(kind) {
    const url = file(kind);
    return fetched[url] ??= sceneModule(new URL(url, import.meta.url)).catch(error => { fetched[url] = null; throw error; });
  }
  // A scene that is got ready in a nest of its own, out of sight, before it is asked for: then it stands there at once.
  function drop() { const was = early; early = null; was?.close(); }
  function prepare(kind, input = {}) {
    drop();
    if (!kind) return;
    const nest = document.createElement("div"), mine = early = { kind, input: JSON.stringify(input), nest, done: null, left: null,
      close() { const end = () => nest.closeStage?.(); end(); mine.made.then(scene => scene.close(), end); nest.remove(); } };
    nest.style.cssText = "position:absolute;inset:0;visibility:hidden";
    nest.early = true;
    host.after(nest);
    mine.made = load(kind).then(({ open }) => open(nest, { ...options, ...input, onDone: result => mine.done(result), onLeave: () => mine.left() }));
    mine.made.then(() => nest.early).catch(() => { if (early === mine) drop(); }); // then it is opened in the ordinary way
  }
  return {
    // The scene that is open, `{}` while it is being fetched.
    get now() { return hand; },
    // Fetched before they are asked for: those of the chapter that is being played by then. With `input` the first of them is got ready as well,
    // from now on; the one before it is given back.
    ahead(kinds, input) { if (input) return prepare(kinds()[0], input()); setTimeout(() => { for (const kind of kinds()) load(kind).catch(() => {}); }, 2500); },
    // What follows a hand scene once its screen is gone.
    after(run) { after = run; },
    // `onDone` may give a promise: the scene stays on the screen until it is kept.
    async open(kind, input, onDone) {
      letGo();
      hand = {}; // the sea waits from now on, also while the scene is being fetched
      const ready = early?.kind === kind && early.input === JSON.stringify(input ?? {}) ? early : (drop(), null);
      early = null;
      host.hidden = !!ready;
      let over = false;
      const leave = result => {
        leaving();
        hand.close?.();
        hand = null;
        host.hidden = true;
        host.replaceChildren();
        gone();
        if (result) after?.();
        after = null;
      };
      const close = result => {
        if (over) return;
        over = true;
        const wait = result && onDone(result); // written before the screen changes, so nothing is lost if the page goes away here
        if (wait?.then) wait.then(() => leave(result)); else leave(result);
      };
      if (ready) {
        ready.done = result => close(result ?? {});
        ready.left = () => { left(); close(null); };
        try {
          // The picture of the sea stays until the scene can be seen.
          const scene = await ready.made, begin = await ready.nest.early;
          host.hidden = false;
          host.replaceChildren(...ready.nest.childNodes);
          host.closeStage = ready.nest.closeStage;
          ready.nest.remove();
          if (!options.reduced) host.animate?.([{ opacity: 0 }, { opacity: 1 }], 250);
          begin();
          hand = scene;
          return true;
        } catch (error) {
          // It could not be got ready. It is opened as if nothing had been.
          console.warn(error);
          ready.close();
          host.hidden = false;
        }
      }
      try {
        const { open } = await load(kind);
        const scene = await open(host, { ...options, ...input, onDone: result => close(result ?? {}), onLeave: () => { left(); close(null); } });
        if (over) scene.close();
        else hand = scene;
        return !over;
      } catch (error) {
        // The connection failed: back to the sea, and the scene can be tried again from its place.
        console.error(error);
        host.closeStage?.();
        left();
        close(null);
      }
    },
  };
}
