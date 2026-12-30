// The one key that leads to the other seas, on the map of Jeju and in every sea. With one other sea to go to, it leads straight there;
// with more, it opens a sheet with a picture of each. Which seas those are is said in seas.mjs.
import { openSeas } from "./seas.mjs?v=kid66";
import { enableTap } from "./sea-cover.mjs?v=kid66";
import { afterKeyPress } from "./button.mjs?v=kid66";

export const pickWords = Object.freeze({ key: "다른 바다", title: "어느 바다로 갈까요?", close: "닫기", here: "지금 여기", new: "처음 가는 바다", on: "이어서 해요", done: "다녀온 바다" });
const stored = key => { try { return localStorage.getItem(key); } catch { return null; } };

/**
 * `key`: a button, or a link that leads to Jeju by itself. `here`: the sea of this page. `go(address)`: how the page is left.
 * `letGo()`: called before the sheet opens. A button without a sea to lead to is hidden; a link stays as it is.
 */
export function seaPick({ key, here, go = address => { location.href = address; }, letGo = () => {}, read = stored }) {
  let list = [], sheet = null;
  function refresh() {
    list = openSeas(read, here).filter(sea => sea.id !== here);
    key.hidden = key.tagName === "BUTTON" && !list.length;
    if (!list.length) return;
    key.textContent = list.length > 1 ? pickWords.key : list[0].to;
    if (key.href) key.href = list[0].page;
    if (list.length > 1) key.setAttribute("aria-haspopup", "dialog"); else key.removeAttribute("aria-haspopup");
  }
  function open() {
    letGo();
    sheet ??= build();
    fill();
    sheet.showModal();
    sheet.focus({ preventScroll: true }); // no picture is chosen before he chooses
  }
  function build() {
    const made = document.createElement("dialog"), title = document.createElement("h2"), choices = document.createElement("div"), close = document.createElement("button");
    made.className = "sea-pick";
    made.tabIndex = -1;
    title.id = "sea-pick-title";
    title.textContent = pickWords.title;
    choices.className = "sea-choices";
    close.type = "button";
    close.className = "key quiet-key compact";
    close.textContent = pickWords.close;
    close.onclick = () => afterKeyPress(close, () => made.close());
    made.setAttribute("aria-labelledby", title.id);
    made.append(title, choices, close);
    // A touch beside the sheet puts it away too.
    made.addEventListener("click", event => { if (event.target === made) made.close(); });
    document.body.append(made);
    return made;
  }
  function fill() {
    const all = openSeas(read, here);
    sheet.dataset.count = all.length;
    sheet.querySelector(".sea-choices").replaceChildren(...all.map(sea => {
      const choice = document.createElement("button"), picture = new Image(), name = document.createElement("b"), state = document.createElement("span");
      choice.type = "button";
      choice.className = "key card sky sea-choice";
      choice.dataset.sea = sea.id;
      choice.dataset.state = sea.state;
      picture.alt = "";
      picture.src = "sea-pick/" + sea.id + ".webp?v=kid66";
      name.textContent = sea.name;
      state.textContent = pickWords[sea.state];
      choice.append(picture, name, state);
      if (sea.state === "here") choice.setAttribute("aria-current", "true");
      choice.onclick = () => afterKeyPress(choice, () => { if (sea.state === "here") sheet.close(); else go(sea.page); });
      return choice;
    }));
  }
  key.addEventListener("click", event => {
    event.preventDefault();
    if (list.length > 1) return open();
    letGo();
    if (list.length) go(list[0].page);
  });
  if (key.tagName !== "BUTTON") enableTap(key);
  refresh();
  return { refresh, get open() { return !!sheet?.open; }, get list() { return list; } };
}
