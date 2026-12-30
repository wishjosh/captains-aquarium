// A dialog may open while a finger is still down on what lies under it. Letting that finger go is the end of what it did there; the browser would take it
// for a press on whatever key has come to stand under it. Only a press that began while the dialog stood there counts for it.
export function ownPresses(dialog) {
  let own = true;
  addEventListener("pointerdown", () => { own = dialog.open; }, true);
  dialog.addEventListener("click", event => {
    // A key pressed on the keyboard has no `detail`, and a click made by a program is not trusted: both count.
    if (!own && event.isTrusted && event.detail) { event.preventDefault(); event.stopPropagation(); }
    own = true;
  }, true);
}
