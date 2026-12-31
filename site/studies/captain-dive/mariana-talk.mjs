// The talks of the dive. Jin sits in the submersible; whoever answers is on the ship, and the voice has to come down to him.
// So an answer comes later the deeper he is: his own words stay, sound goes up and comes down, and only then the answer is there.
import { seaTalk } from "./sea-talk.mjs?v=kid72";
import { portraits } from "./reef-lines.mjs?v=kid72";
import { names } from "./mariana-words.mjs?v=kid72";

const art = name => name + "?v=kid72";
const near = { sils: { calm: "talk-sils.webp", smile: "talk-sils-smile.webp" } }, radio = { morgan: "talk-morgan.webp" };
const LEAST = .3; // an answer that is quicker than this comes at once
/** How long the line at `i` is on its way: an answer to Jin, and nothing that he says himself. */
export const waitOf = (lines, i, late) => late > LEAST && i > 0 && lines[i][0] !== "kid" && lines[i - 1][0] === "kid" ? late : 0;

export function marianaTalk(dialog) {
  // Fetched ahead, so that a change of face never leaves a gap.
  for (const name of Object.values(near.sils)) new Image().src = art(name);
  const box = seaTalk(dialog), { get } = box, next = get("next"), skip = get("skip"), picture = Object.assign(new Image(), { id: "talk-near", alt: "" }), sound = document.createElement("span");
  picture.hidden = true;
  dialog.classList.add("reveal"); // what they talk about stays in sight: nothing is blurred, and nobody grows or shrinks between two lines
  dialog.querySelector(".talk-art").append(picture);
  sound.className = "talk-sound";
  sound.setAttribute("aria-hidden", "true");
  sound.append(...[0, 1, 2].map(() => document.createElement("i")));
  dialog.querySelector(".talk-panel").append(sound);
  let timer = 0;
  const arrived = () => { clearTimeout(timer); dialog.classList.remove("coming"); next.disabled = false; };
  // While the sound is on its way only the key that passes over the talk answers.
  dialog.addEventListener("keydown", event => {
    if (!dialog.classList.contains("coming") || event.key === "Escape" || event.target === skip) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  return {
    get open() { return dialog.open; },
    skip: box.skip,
    // `late`: the seconds an answer needs down to here.
    show(lines, late, onFinish) {
      let shown = null;
      const face = (who, mood = "calm") => {
        shown = who;
        picture.hidden = !near[who];
        if (near[who]) picture.src = art(near[who][mood] ?? near[who].calm);
        get("right").hidden = !radio[who];
        if (radio[who]) get("right").src = art(radio[who]);
      };
      const draw = ([who, text, mood]) => {
        dialog.dataset.side = who === "kid" ? "left" : "right";
        dialog.dataset.who = who;
        get("speaker").textContent = names[who];
        get("line").textContent = text;
        if (who !== "kid") face(who, mood);
        dialog.classList.toggle("unseen", who !== "kid" && !near[who] && !radio[who]);
        get("left").src = art(who === "kid" && text.includes("?") ? portraits.kid.curious : portraits.kid.smile);
      };
      face(lines.find(([who]) => near[who] || radio[who])?.[0]);
      box.run(lines, (line, i) => {
        arrived();
        const wait = waitOf(lines, i, late);
        if (!wait) return draw(line);
        get("line").textContent = lines[i - 1][1]; // his own words stay till the answer is there
        sound.style.setProperty("--late", wait + "s");
        dialog.classList.add("coming");
        next.disabled = true;
        timer = setTimeout(() => { arrived(); draw(line); next.focus({ preventScroll: true }); }, wait * 1000);
      }, () => { arrived(); onFinish?.(); });
    },
  };
}
