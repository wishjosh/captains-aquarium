// The same way in the evening, with the one that comes every year, for whoever has said farewell once: the band of free water cannot be seen, and stays dark if he keeps the right distance by himself.
//   open(host, input) as in ningaloo4-farewell.mjs; `brightened` in the result tells how often it lit up after all.
import { open as farewell } from "./ningaloo4-farewell.mjs?v=kid73";
import { VISITOR } from "./ningaloo-cast.mjs?v=kid73";

export const open = (host, input = {}) => farewell(host, { pattern: VISITOR, ...input, quiet: true });
