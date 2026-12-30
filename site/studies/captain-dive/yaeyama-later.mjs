// The later chapters each keep their own meetings and checkpoints. Only the book knows how
// a chapter fits into the whole record. Keep unknown fields for the next edition.
import { own, plain, whole } from "./yaeyama-values.mjs?v=kid66";

// `challenge`: the name, or the names, of what may be left for later.
export function sequence(key, steps, species, challenge, repair) {
  const challenges = [challenge].flat();
  const order = step => step === "done" ? steps.length : steps.findIndex(s => s.id === step);
  const isStep = step => step !== "done" && order(step) >= 0;
  const next = step => steps[order(step) + 1]?.id ?? "done";
  const over = (record, id) => order(record[key]?.step) > order(id);
  const ahead = (a, b) => order(a.step) - order(b.step) || a.part - b.part;
  const at = (step, part = 0) => ({ step, part });
  function read(value, fields, corals) {
    if (!plain(value)) return null;
    const saved = own(value, "step"), part = whole(own(value, "part"), 0, (steps[order(saved)]?.parts ?? 1) - 1) ?? 0;
    const result = { ...value, ...at(isStep(saved) || saved === "done" ? saved : steps[0].id, part) };
    const met = {}, seen = own(value, "met");
    for (const id of Object.keys(species)) if (Array.isArray(seen) ? seen.includes(id) : own(seen, id)) met[id] = {};
    if (Object.keys(met).length) result.met = met; else delete result.met;
    for (const [name, want] of Object.entries(fields)) if (own(value, name) !== want) delete result[name];
    for (const name of challenges) if (!["found", "skipped"].includes(own(value, name))) delete result[name];
    // Evidence can restore a lost checkpoint, but never move an intact one back.
    const checkpoint = repair(result, met, corals);
    if (checkpoint && ahead(checkpoint, result) > 0) Object.assign(result, checkpoint);
    return result;
  }
  function together(a, b) {
    if (!a || !b) return a ?? b ?? null;
    const merged = ahead(a, b) >= 0 ? { ...b, ...a } : { ...a, ...b };
    if (a.met || b.met) merged.met = { ...a.met, ...b.met };
    for (const name of challenges) if ([a[name], b[name]].includes("found")) merged[name] = "found";
    return merged;
  }
  function advance(record, step, fields = {}, part = null) {
    const chapter = record[key];
    if (chapter?.step !== step || part !== null && part <= chapter.part) return record;
    return { ...record, [key]: { ...chapter, ...fields, ...(part === null ? at(next(step)) : at(step, part)) } };
  }
  function meet(record, id) {
    const chapter = record[key];
    if (!chapter || !Object.hasOwn(species, id) || chapter.met?.[id]) return record;
    const met = { ...chapter.met, [id]: {} };
    const updated = { ...chapter, met }, checkpoint = repair(updated, met, record.corals);
    if (checkpoint && ahead(checkpoint, updated) > 0) Object.assign(updated, checkpoint);
    return { ...record, [key]: updated };
  }
  return { order, next, isStep, over, read, together, advance, at, meet };
}

export const sightings = ids => Object.fromEntries(ids.map(id => [id, {}]));
export function currentTask(key, chapter, tasks) {
  const { step, part, met } = chapter, task = tasks[step][part];
  const count = task.who && [task.who.filter(id => met?.[id]).length, task.who.length];
  return { id: key + "-" + step + "-" + part, ...task, ...(count && { count }) };
}
