// What the person checking has marked: good or to fix, with a few words on what to fix.
// Kept as { edition, marks, notes, sent }. `sent` names the ones copied since they were last changed.
export const words = { good: "좋음", fix: "고치기" };
export const noteLength = 500;

// A new edition starts clean, except for what was written down to fix and has not been copied yet.
export function readMarks(text, edition, names) {
  let saved;
  try { saved = JSON.parse(text); } catch { /* Unreadable marks count as none. */ }
  const kept = { marks: {}, notes: {}, sent: [] };
  if (!saved?.marks) return kept;
  const same = saved.edition === edition;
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
