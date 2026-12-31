// How a talk over the sea goes: the keys, one line after another, and the end. Who stands in the picture belongs to each page.
import { conversation } from "./reef-talk.mjs?v=kid69";
import { afterKeyPress } from "./button.mjs?v=kid69";

export function seaTalk(dialog) {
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
    get, skip: () => go(true),
    get open() { return dialog.open; },
    // `draw(line, index)`: the picture of a line. `onLine(who)` lets the sea answer.
    run(lines, draw, onFinish, onLine) {
      advance = conversation({ lines }, (line, index) => {
        get("line").textContent = line[1];
        draw(line, index);
        // A line or two of one speaker needs no way round it.
        skip.hidden = lines.length < 3;
        word.textContent = index === lines.length - 1 ? "마치기" : "다음";
        onLine?.(line[0], index);
      }, () => {
        advance = null;
        afterKeyPress(next, () => { dialog.close(); onFinish?.(); });
      });
      dialog.showModal();
      next.focus({ preventScroll: true });
    },
  };
}
