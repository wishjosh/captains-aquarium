// Who is seen in the talks of a later sea: Jin on the left; on the right whoever speaks with him. `near`: those who stand beside him and show whole,
// { who: { mood: picture } }. `radio`: those heard from afar. Whoever is in neither has a name and no picture, and nobody
// else is shown in their place.
import { seaTalk } from "./sea-talk.mjs?v=kid78";
import { portraits } from "./reef-lines.mjs?v=kid78";

const art = name => name + "?v=kid78";
export function seaFaces(dialog, { near, radio = {}, names }) {
  // Fetched ahead, so that a change of face never leaves a gap.
  for (const faces of Object.values(near)) for (const name of Object.values(faces)) new Image().src = art(name);
  const box = seaTalk(dialog), { get } = box, picture = Object.assign(new Image(), { id: "talk-near", alt: "" });
  picture.hidden = true;
  dialog.querySelector(".talk-art").append(picture);
  return {
    get open() { return dialog.open; },
    skip: box.skip,
    show(lines, onFinish, onLine) {
      let shown = null;
      const face = (who, mood = "calm") => {
        shown = who;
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
        // A face named in a line of Jin's is that of the one who listens.
        if (who !== "kid") face(who, mood); else if (mood && shown) face(shown, mood);
        dialog.classList.toggle("unseen", who !== "kid" && !near[who] && !radio[who]);
        get("left").src = art(who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
      }, onFinish, onLine);
    },
  };
}
