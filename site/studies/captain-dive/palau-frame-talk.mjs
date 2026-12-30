// The talks of Palau: Jin on the left; on the right whoever speaks with him. Sils and the grandmother stand beside him and show whole;
// Dr Morgan is heard by radio; the ranger, the researcher and the fisherman have a name and no picture, and nobody else is shown in their place.
import { seaTalk } from "./sea-talk.mjs?v=kid63";
import { portraits } from "./reef-lines.mjs?v=kid63";
import { names } from "./palau-words.mjs?v=kid63";

const art = name => name + "?v=kid63";
const near = { sils: { calm: "talk-sils.webp", smile: "talk-sils-smile.webp" }, grandma: { calm: "talk-palau-grandma.webp" } };
const radio = { morgan: "talk-morgan.webp" };

export function palauTalk(dialog) {
  // Fetched ahead, so that a change of face never leaves a gap.
  for (const faces of Object.values(near)) for (const name of Object.values(faces)) new Image().src = art(name);
  const box = seaTalk(dialog), { get } = box, picture = Object.assign(new Image(), { id: "talk-near", alt: "" });
  picture.hidden = true;
  dialog.querySelector(".talk-art").append(picture);
  return {
    get open() { return dialog.open; },
    skip: box.skip,
    show(lines, onFinish, onLine) {
      const face = (who, mood = "calm") => {
        picture.hidden = !near[who];
        if (near[who]) picture.src = art(near[who][mood] ?? near[who].calm);
        get("right").hidden = !radio[who];
        if (radio[who]) get("right").src = art(radio[who]);
        dialog.dataset.other = who ?? "";
        dialog.classList.toggle("reveal", !radio[who]);
      };
      // A talk that opens on the captain shows the person he speaks to first.
      face(lines.find(([who]) => near[who] || radio[who])?.[0]);
      box.run(lines, ([who, text, mood], index) => {
        dialog.dataset.side = who === "kid" ? "left" : "right";
        dialog.dataset.who = who;
        get("speaker").textContent = names[who];
        if (who !== "kid") face(who, mood);
        get("left").src = art(who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
      }, onFinish, onLine);
    },
  };
}
