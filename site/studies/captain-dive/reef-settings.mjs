export const journeyKey = "captain-dive-jeju-journey-v1";
// The seas after Jeju keep records of their own. A fresh start and a carried file take them along.
const laterSeas = ["captain-yaeyama-v1", "captain-palau-v1", "captain-mariana-v1", "captain-ningaloo-v1", "captain-ningaloo-v1-photo"];
export const isRecordName = name => !!name && (name.startsWith(journeyKey) || laterSeas.includes(name));
const berthKey = journeyKey + "-berth";
export const journeyResetKey = "reset-" + journeyKey;
export const journeyGeneration = store => store.getItem(journeyResetKey);

export function readBerth(allowed, count, host = window) {
  if (!allowed) return 0;
  try {
    const value = host.sessionStorage.getItem(berthKey);
    if (value === null) return 0;
    const id = Number(value);
    return Number.isInteger(id) && id >= 0 && id < count && String(id) === value ? id : 0;
  } catch {
    return 0;
  }
}

export function saveBerth(id, host = window) {
  try {
    if (id === 0) host.sessionStorage.removeItem(berthKey);
    else host.sessionStorage.setItem(berthKey, String(id));
  } catch {
    // An inaccessible berth can only be resumed from the first buoy.
    try { host.sessionStorage.removeItem(berthKey); } catch { /* Storage is unavailable. */ }
  }
}

export function clearJourney(sessionOnly, host = window) {
  // A trial must never even open the player's persistent storage.
  const stores = sessionOnly ? [host.sessionStorage] : [host.localStorage, host.sessionStorage];
  for (const store of stores) {
    // A tab loaded before this reset may still be playing.
    const generation = Number(journeyGeneration(store)) || 0;
    const reset = String(generation + 1);
    try { store.setItem(journeyResetKey, reset); } catch { /* Free reserved space below. */ }
    // Snapshot before removing anything: storage indices can change on deletion.
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
    for (const key of keys) if (isRecordName(key)) store.removeItem(key);
    if (journeyGeneration(store) !== reset) store.setItem(journeyResetKey, reset);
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
