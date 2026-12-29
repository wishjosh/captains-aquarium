// The talks of Yaeyama in the game's own talk window. The captain and his grandfather have pictures; Nagi, who
// also stands in the sea behind the window, has a round one taken from the model.
import { conversation } from "./reef-talk.mjs?v=kid57";
import { portraits } from "./reef-lines.mjs?v=kid57";
import { afterKeyPress } from "./button.mjs?v=kid57";

const names = { kid: portraits.kid.name, grandpa: portraits.grandpa.name, nagi: "나기" };
const art = name => name + "?v=kid57";

// `face()` gives that picture. Without it Nagi has a name only.
export function yaeyamaTalk(dialog, face) {
  const get = id => dialog.querySelector("#talk-" + id), next = get("next"), skip = get("skip"), word = next.querySelector(".next-word");
  let advance = null;
  const go = all => advance?.(all, performance.now());
  next.onclick = () => go(false);
  skip.onclick = () => go(true);
  dialog.addEventListener("cancel", event => { event.preventDefault(); go(true); });
  dialog.addEventListener("close", () => { if (!dialog.open) go(true); });
  dialog.addEventListener("keydown", event => {
    event.stopPropagation();
    if (!["Enter", " ", "Escape"].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) go(event.key === "Escape" || event.target === skip);
  });
  return {
    get open() { return dialog.open; },
    skip() { go(true); },
    // `onLine(who)` lets the sea answer: Nagi waves, points or listens.
    show(lines, onFinish, onLine) {
      const nagi = lines.some(([who]) => who === "nagi");
      dialog.classList.toggle("reveal", nagi);
      dialog.classList.toggle("with-nagi", nagi);
      if (nagi && !dialog.querySelector("#talk-nagi")) try {
        const picture = face();
        picture.id = "talk-nagi";
        dialog.querySelector(".talk-art").append(picture);
      } catch { /* The name still says who speaks. */ }
      get("left").src = art(portraits.kid.smile);
      get("right").src = art(portraits.grandpa.radio);
      advance = conversation({ lines }, ([who, text], index) => {
        dialog.dataset.side = who === "kid" ? "left" : "right";
        dialog.dataset.who = who;
        get("speaker").textContent = names[who];
        get("line").textContent = text;
        get("left").src = art(who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
        // A line or two of one speaker needs no way round it.
        skip.hidden = lines.length < 3;
        word.textContent = index === lines.length - 1 ? "마치기" : "다음";
        onLine?.(who, index);
      }, () => {
        advance = null;
        afterKeyPress(next, () => { dialog.close(); onFinish?.(); });
      });
      dialog.showModal();
      next.focus({ preventScroll: true });
    },
  };
}
