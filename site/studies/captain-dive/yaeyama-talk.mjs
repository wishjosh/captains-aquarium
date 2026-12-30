// The talks of Yaeyama in the game's own talk window: the captain on the left, on the right his grandfather, Nagi or, by radio, the kelp doctor.
import { seaTalk } from "./sea-talk.mjs?v=kid64";
import { portraits } from "./reef-lines.mjs?v=kid64";

const names = { kid: portraits.kid.name, grandpa: portraits.grandpa.name, nagi: "나기", morgan: "감태 박사님" };
const radio = { grandpa: portraits.grandpa.radio, morgan: "talk-morgan.webp" };
const art = name => name + "?v=kid64";
export const nagiFaces = { calm: "talk-nagi.webp", worried: "talk-nagi-worried.webp" };

export function yaeyamaTalk(dialog) {
  // Fetched ahead, so that a change of face never leaves a gap.
  const ahead = Object.values(nagiFaces).map(name => Object.assign(new Image(), { src: art(name) }));
  const box = seaTalk(dialog), { get } = box;
  let mood = "calm";
  return {
    get open() { return dialog.open; },
    skip: box.skip,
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
      box.run(lines, ([who, text, face], index) => {
        dialog.dataset.side = who === "kid" ? "left" : "right";
        dialog.dataset.who = who;
        get("speaker").textContent = names[who];
        if (doctor && who !== "kid") dialog.dataset.other = who;
        if (radio[who] || doctor) get("right").src = art(radio[who] ?? radio.morgan);
        // Nagi keeps the last face while the others speak, and the captain does not laugh at what worries Nagi, nor when a line of his own says so.
        if (who === "nagi" || !index || face) mood = face ?? "calm";
        if (get("nagi")) get("nagi").src = art(nagiFaces[mood]);
        get("left").src = art(mood === "worried" || who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
      }, onFinish, onLine);
    },
  };
}
