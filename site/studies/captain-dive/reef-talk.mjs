import { afterKeyPress } from "./button.mjs?v=kid73";

export const needsOpening = record => !record.tutorial?.opening && !record.counts.some(Boolean);

export const lessons = {
  near: "물고기를 따라가 물방울로 감싸요.",
  joined: "물방울 속 물고기는 함께 다녀요.",
  bowl: "큰 어항에 온 물고기는 잘 돌보고 노트에 적어요.",
};

export function remember(record, step) {
  return { ...record, tutorial: { ...record.tutorial, [step]: true } };
}

// Only accepted advances reset the guard. Skip always completes the scene.
export function conversation(scene, onLine, onFinish) {
  let index = 0, allowed = -Infinity;
  onLine(scene.lines[index], index);
  return (skip, now, previous = false) => {
    if (index >= scene.lines.length || (previous && !index) || (!skip && now < allowed)) return;
    allowed = now + 250;
    index = skip ? scene.lines.length : index + (previous ? -1 : 1);
    if (index === scene.lines.length) onFinish();
    else onLine(scene.lines[index], index);
  };
}

export function talkBox(dialog) {
  const get = id => dialog.querySelector("#talk-" + id);
  const next = get("next"), skip = get("skip"), previous = get("previous");
  const nextWord = next.querySelector(".next-word");
  let advance;
  next.onclick = () => advance?.(false, performance.now());
  skip.onclick = () => advance?.(true, performance.now());
  if (previous) previous.onclick = () => advance?.(false, performance.now(), true);
  dialog.addEventListener("close", () => { if (!dialog.open) skip.click(); });
  dialog.oncancel = event => {
    event.preventDefault();
    skip.click();
  };
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (!["Enter", " ", "Escape"].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === "Escape" || event.target === skip) skip.click();
    else if (event.target === previous) previous.click();
    else next.click();
  };
  return (scene, onFinish, onLine) => {
    advance = conversation(scene, ([side, expression, text, speaker, shot], index) => {
      dialog.dataset.side = side;
      if (shot) dialog.dataset.shot = shot;
      else delete dialog.dataset.shot;
      get("left").src = scene.left[expression] + "?v=kid73";
      get("right").src = scene.right.radio + "?v=kid73";
      get("speaker").textContent = speaker ?? scene[side].name;
      get("line").textContent = text;
      const last = index === scene.lines.length - 1;
      nextWord.textContent = last && !scene.more ? "마치기" : "다음";
      if (previous) {
        previous.disabled = index === 0;
        if (previous.disabled && document.activeElement === previous) next.focus({ preventScroll: true });
      }
      onLine?.(index);
    }, () => {
      advance = null;
      afterKeyPress(next, () => {
        dialog.close();
        delete dialog.dataset.shot;
        dialog.classList.remove("reveal");
        onFinish();
      });
    });
    dialog.showModal();
    next.focus({ preventScroll: true });
  };
}
