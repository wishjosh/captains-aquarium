// A phone with no room left keeps nothing, and the lake has a page of its own: the day then goes along in the tab from page to page, and is written
// down as soon as it can be. Where a browser allows not even that, it goes along in the name of the tab. A journey begun afresh leaves it behind.
import { journeyGeneration } from "./reef-settings.mjs?v=kid73";

const key = "captain-palau-along";
const tabNow = {
  get: () => { try { return sessionStorage.getItem(key) || window.name; } catch { return globalThis.window?.name; } },
  set: text => { try { sessionStorage.setItem(key, text); } catch { if (globalThis.window) window.name = text; } },
};
// `store`: the one that keeps the record. What came along is put together with what is kept, as the records of two windows are.
export function along(store, { normalize, together }, storage = () => localStorage, tab = tabNow) {
  const journey = () => { try { return journeyGeneration(storage()); } catch { return null; } };
  function write(next) {
    const record = store.write(next);
    if (store.kept) { if (tab.get()) tab.set(""); } else if (!store.stale) tab.set(JSON.stringify({ journey: journey(), record }));
    return record;
  }
  return {
    read() {
      const record = store.read();
      try {
        const came = JSON.parse(tab.get());
        if (came.record && came.journey === journey()) return write(together(record, normalize(came.record)));
      } catch { /* Nothing came along. */ }
      return record;
    },
    write, writeReplaySightings: (before, after) => store.writeReplaySightings(before, after), get kept() { return store.kept; }, get stale() { return store.stale; },
  };
}
