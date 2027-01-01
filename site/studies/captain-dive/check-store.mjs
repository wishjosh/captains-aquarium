// A classic script. Install the practice stores before any game code runs.
(() => {
  if (window.parent === window) return;
  let frame = window;
  while (frame.name !== "captain-check") {
    if (frame.parent === frame) return;
    frame = frame.parent;
    try { void frame.name; } catch { return; }
  }
  let records;
  try {
    records = frame === window
      ? parent.captainCheckRecords?.(frameElement)
      : frame.captainPractice?.records;
  } catch { /* A practice frame without a host always starts empty. */ }
  records ??= { localStorage: new Map(), sessionStorage: new Map() };
  // Every practice page is asked for under this edition's own address. A page the browser kept from an
  // earlier edition, which would not know this script, is then never used.
  const edition = window.document?.currentScript ? new URL(document.currentScript.src).searchParams.get("v") : null;
  const fresh = address => {
    const url = new URL(address, location.href);
    if (edition && url.origin === location.origin) url.searchParams.set("v", edition);
    return url.href;
  };
  Object.defineProperty(window, "captainPractice", { value: { frame, records, fresh } });
  // The game reads its own address strictly, so the edition leaves it before any game code runs.
  if (edition) {
    const url = new URL(location.href);
    if (url.searchParams.has("v")) {
      url.searchParams.delete("v");
      history.replaceState(history.state, "", url.href);
    }
  }

  // A single game action can update several keys. Inspect the final state before
  // another tap, and retain the host's periodic check for non-storage signals.
  let queued = false;
  function changed() {
    if (!records.checkProgress || queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      records.checkProgress();
    });
  }
  function storage(map) {
    const methods = {
      getItem(key) { return map.get(String(key)) ?? null; },
      setItem(key, value) { map.set(String(key), String(value)); changed(); },
      removeItem(key) { map.delete(String(key)); },
      clear() { map.clear(); },
      key(index) { return Array.from(map.keys())[index >>> 0] ?? null; },
      get length() { return map.size; },
    };
    return new Proxy(Object.create(null), {
      get(_, key) { return Object.hasOwn(methods, key) ? methods[key] : map.get(key); },
      set(_, key, value) { if (typeof key === "string") methods.setItem(key, value); return true; },
      deleteProperty(_, key) { methods.removeItem(key); return true; },
      has(_, key) { return Object.hasOwn(methods, key) || map.has(key); },
      ownKeys() { return [...map.keys()].filter(key => !Object.hasOwn(methods, key)); },
      getOwnPropertyDescriptor(_, key) {
        if (map.has(key) && !Object.hasOwn(methods, key)) {
          return { value: map.get(key), enumerable: true, configurable: true, writable: true };
        }
      },
    });
  }

  for (const area of ["localStorage", "sessionStorage"]) {
    const practice = storage(records[area]);
    Object.defineProperty(window, area, { configurable: false, get: () => practice });
  }

  // Only the outer game page ends a check. Embedded panels may come and go.
  const leave = frame === window && records.leaveCheck;
  if (leave) addEventListener("pagehide", () => queueMicrotask(leave), { once: true });
  // Keep the outer list as the previous history entry while the exercise plays on.
  if (window.navigation) {
    navigation.addEventListener("navigate", event => {
      const url = new URL(event.destination.url);
      if (!["push", "replace"].includes(event.navigationType) || !event.cancelable || event.hashChange ||
          event.destination.sameDocument || event.downloadRequest !== null || event.formData || url.origin !== location.origin) return;
      if (leave) {
        event.preventDefault();
        queueMicrotask(leave);
        return;
      }
      const next = fresh(url.href);
      if (event.navigationType === "replace" && next === url.href) return;
      event.preventDefault();
      location.replace(next);
    });
  }
  // A game page in a new tab would be the real game: links stay in this frame, however they are pressed.
  const inner = event => {
    const link = event.target.closest?.("a[href]");
    return link && !event.defaultPrevented && !link.download && !link.target && new URL(link.href).origin === location.origin ? link : null;
  };
  for (const name of ["click", "auxclick"]) addEventListener(name, event => {
    const link = inner(event);
    const aside = name === "auxclick" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (!link) return;
    if (leave && !link.getAttribute("href").startsWith("#")) {
      event.preventDefault();
      if (name === "click") queueMicrotask(leave);
      return;
    }
    if (!aside && window.navigation) return;
    event.preventDefault();
    if (name === "click") location.replace(fresh(link.href));
  });
  addEventListener("contextmenu", event => { if (inner(event)) event.preventDefault(); });
})();
