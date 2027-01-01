// What the person checking has marked: good or to fix, with a few words on what to fix.
// Kept as { edition, marks, notes, sent }. `sent` names the ones copied since they were last changed.
export const words = { good: "좋음", fix: "고치기" };
export const noteLength = 500;

// A new edition starts clean, except for what was written down to fix and has not been copied yet.
// `alike`: earlier editions in which nothing that is marked was different.
export function readMarks(text, edition, names, alike = []) {
  let saved;
  try { saved = JSON.parse(text); } catch { /* Unreadable marks count as none. */ }
  const kept = { marks: {}, notes: {}, sent: [] };
  if (!saved?.marks) return kept;
  const same = saved.edition === edition || alike.includes(saved.edition);
  for (const name of names) {
    const mark = saved.marks[name], note = saved.notes?.[name];
    if (!Object.hasOwn(words, mark)) continue;
    const sent = !!saved.sent?.includes?.(name);
    if (!same && (mark !== "fix" || sent)) continue;
    kept.marks[name] = mark;
    if (typeof note === "string" && note) kept.notes[name] = note.slice(0, noteLength);
    if (sent) kept.sent.push(name);
  }
  return kept;
}
export const toFix = (kept, items) => items.filter(it => kept.marks[it.name] === "fix");
// The text to paste: one line for the place, the words under it. An empty arrow is left to fill in.
export function fixText(kept, items, edition, place) {
  return ["점검실 " + edition, ...toFix(kept, items).map(it =>
    place(it) + "\n→ " + (kept.notes[it.name] ?? "").trim().replace(/\s*\n\s*/gu, "\n   "))].join("\n");
}

/** Where the list was left: the stage, the chapter last seen in each stage, the filter and the last item. */
export function readPlace(text, stages, groups, filters, names) {
  let kept;
  try { kept = JSON.parse(text); } catch { /* Start at the first chapter. */ }
  const known = (list, value, first) => list.includes(value) ? value : first;
  return {
    stage: known(stages.map(it => it.id), kept?.stage, stages[0].id),
    chapter: Object.fromEntries(stages.map(({ id }) => {
      const own = groups.filter(it => it.stage === id);
      const saved = kept?.chapter?.[id];
      const previous = own.find(group => group.id === (id === "jeju" && saved === "fish" ? "jeju-life" : saved));
      return [id, previous?.id ?? own[0].id];
    })),
    filter: known(filters, kept?.filter, filters[0]),
    last: known(names, kept?.last, null),
  };
}
