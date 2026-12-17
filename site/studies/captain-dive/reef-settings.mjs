export const journeyKey = "captain-dive-jeju-journey-v1";

export function clearJourney(sessionOnly, host = window) {
  // A trial must never even open the player's persistent storage.
  const stores = sessionOnly ? [host.sessionStorage] : [host.localStorage, host.sessionStorage];
  for (const store of stores) {
    // Snapshot before removing anything: storage indices can change on deletion.
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
    for (const key of keys) if (key?.startsWith(journeyKey)) store.removeItem(key);
  }
}

export function bindSettings(button, dialog, onConfirm) {
  const get = id => dialog.querySelector("#" + id);
  const menu = get("settings-menu"), check = get("reset-check"), error = get("reset-error");
  button.onclick = () => {
    menu.hidden = false;
    check.hidden = error.hidden = true;
    dialog.showModal();
  };
  get("close-settings").onclick = get("cancel-reset").onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  };
  // Leave Escape to the native modal. A held key must not activate the next step.
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.repeat && ["Enter", " "].includes(event.key)) event.preventDefault();
  };
  get("request-reset").onclick = () => {
    menu.hidden = true;
    check.hidden = false;
    get("cancel-reset").focus({ preventScroll: true });
  };
  get("confirm-reset").onclick = () => {
    if (!dialog.open || check.hidden) return;
    try {
      onConfirm();
    } catch {
      error.hidden = false;
      get("cancel-reset").focus({ preventScroll: true });
      return;
    }
  };
}
