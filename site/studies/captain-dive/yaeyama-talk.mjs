// The talks of Yaeyama in the game's own talk window: the captain on the left, on the right his grandfather, Nagi or, by radio, the kelp doctor.
import { conversation } from "./reef-talk.mjs?v=kid59";
import { portraits } from "./reef-lines.mjs?v=kid59";
import { afterKeyPress } from "./button.mjs?v=kid59";

const names = { kid: portraits.kid.name, grandpa: portraits.grandpa.name, nagi: "나기", morgan: "감태 박사님" };
const radio = { grandpa: portraits.grandpa.radio, morgan: "talk-morgan.webp" };
const art = name => name + "?v=kid59";
export const nagiFaces = { calm: "talk-nagi.webp", worried: "talk-nagi-worried.webp" };

export function yaeyamaTalk(dialog) {
  // Fetched ahead, so that a change of face never leaves a gap.
  const ahead = Object.values(nagiFaces).map(name => Object.assign(new Image(), { src: art(name) }));
  const get = id => dialog.querySelector("#talk-" + id), next = get("next"), skip = get("skip"), word = next.querySelector(".next-word");
  let advance = null, mood = "calm";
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
      if (nagi && !get("nagi")) {
        const picture = ahead[0].cloneNode();
        picture.id = "talk-nagi";
        picture.alt = "";
        dialog.querySelector(".talk-art").append(picture);
      }
      get("left").src = art(portraits.kid.smile);
      get("right").src = art(radio.grandpa);
      // A scene that opens on the captain shows the person he speaks to first.
      const doctor = lines.some(([who]) => who === "morgan");
      const other = lines.find(([who]) => who !== "kid")?.[0];
      dialog.dataset.other = doctor ? other ?? "morgan" : "";
      advance = conversation({ lines }, ([who, text, face], index) => {
        dialog.dataset.side = who === "kid" ? "left" : "right";
        dialog.dataset.who = who;
        get("speaker").textContent = names[who];
        get("line").textContent = text;
        if (doctor && who !== "kid") dialog.dataset.other = who;
        if (radio[who] || doctor) get("right").src = art(radio[who] ?? radio.morgan);
        // Nagi keeps the last face while the others speak, and the captain does not laugh at what worries Nagi, nor when a line of his own says so.
        if (who === "nagi" || !index || face) mood = face ?? "calm";
        if (get("nagi")) get("nagi").src = art(nagiFaces[mood]);
        get("left").src = art(mood === "worried" || who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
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
