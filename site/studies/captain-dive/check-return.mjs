import { lastGame } from "./reef-settings.mjs?v=kid79";
import { keys, readRecords, chapter4Over } from "./jeju-rules.mjs?v=kid79";
import { readYearRecords, yearProgress } from "./reef-year.mjs?v=kid79";
import { seas } from "./seas.mjs?v=kid79";

function record(text) {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch { return null; }
}

function jejuPage(store, read) {
  const { year, care, farDone } = readYearRecords(store);
  if (farDone) return yearProgress(true, year, care).next.href;
  const saved = readRecords(read);
  if (chapter4Over(saved)) return "far.html";
  if (saved.record.runs || saved.record.counts.some(Boolean) || saved.note.asked || saved.restore ||
      record(read(keys.journey))?.tutorial?.opening) return "reef.html?deck=1";
  return "reef.html";
}

// Read the parent page's game at click time, never the practice frame or the selected checklist.
export function returnChoices(host = globalThis) {
  let store;
  try { store = host.localStorage; } catch { /* Show the opening screen. */ }
  const read = key => { try { return store?.getItem(key) ?? null; } catch { return null; } };
  const hint = lastGame(store);
  const choices = [];
  for (const sea of seas) {
    const key = sea.recordKey ?? keys.journey;
    let page = sea.page;
    if (sea.id === "jeju") {
      page = jejuPage(store, read);
      if (page === "reef.html") continue;
    } else {
      const saved = record(read(key));
      if (!saved) continue;
      if (sea.id === "yaeyama" && saved.kume && saved.kume.step !== "done" && (hint?.kume ?? true)) page += "?sea=kume";
    }
    const choice = { name: sea.name, page, state: sea.stand(read) };
    if (hint?.key === key) return [choice];
    choices.push(choice);
  }
  // Older saves have no ordering between seas. Never guess between unfinished journeys.
  const ongoing = choices.filter(choice => choice.state === "on");
  if (ongoing.length) return ongoing;
  return choices.length ? choices : [{ name: "제주", page: "reef.html" }];
}
