// A bundle of photographs nobody has solved: another whale shark, other years and other marks each time. One photograph hangs in its year already; the
// others are found by spots, by stamp and, where a stamp is missing, by marks. The child says of which years there is no photograph.
import { openTable } from "./ningaloo3-calendar.mjs?v=kid66";
import { bundleOf } from "./ningaloo3-calendar-rules.mjs?v=kid66";
import { words } from "./ningaloo3-calendar-words.mjs?v=kid66";

/** `number`: which bundle; without one it is another each time. */
export async function open(host, { number = 1 + Math.floor(Math.random() * 9999), ...more } = {}) { return openTable(host, bundleOf(number), { name: words.bundle, ...more }); }
