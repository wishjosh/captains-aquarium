// A small round picture for each thing seen at the whale shark. The two patterns are drawn from its own spots, so a different shark leaves a different picture.
import { spotsOf, girth } from "./ningaloo-spots.mjs?v=kid75";

const wrap = inner => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="var(--water-deep)"/>${inner}</svg>`;
function stars(pattern, side) {
  const { dots, stars } = spotsOf(pattern, side), at = stars.map(i => [dots[i].u, (dots[i].v * girth(dots[i].u)) * side]);
  const [x0, x1, y0, y1] = [0, 1].flatMap(k => [Math.min(...at.map(p => p[k])), Math.max(...at.map(p => p[k]))]), k = 25 / Math.max(x1 - x0, y1 - y0);
  // As it lies on the screen: the head is up.
  const p = at.map(([u, v]) => [20 + (v - (y0 + y1) / 2) * k, 20 + (u - (x0 + x1) / 2) * k].map(n => n.toFixed(1)));
  return wrap(`<polyline points="${p.join(" ")}" fill="none" stroke="var(--butter)" stroke-width="1.4"/>${p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="var(--paper)"/>`).join("")}`);
}
const drawn = {
  eye: wrap(`<circle cx="20" cy="20" r="11.5" fill="var(--paper)"/><circle cx="23" cy="19" r="6.8" fill="var(--text)"/><circle cx="25.5" cy="16.2" r="2.1" fill="var(--paper)"/>`),
  gill: wrap([0, 1, 2, 3, 4].map(i => `<path d="M${10.4 + i * 4.8} 10q3.4 10 0 20" fill="none" stroke="var(--${i % 2 ? "sky" : "paper"})" stroke-width="2.3" stroke-linecap="round"/>`).join("")),
  remora: wrap(`<path d="M5 20q7-6.5 17-4.6 6 1 10 3.6l4-4.4q-.8 5.4 0 11l-4-4.6q-4 2.8-10 3.8Q12 26.500 5 20z" fill="var(--sky)"/><path d="M7 20.400q12-2.500 26-.3" fill="none" stroke="var(--text)" stroke-width="2.300"/><circle cx="10.500" cy="18.300" r="1.700" fill="var(--paper)"/><circle cx="10.300" cy="18.300" r=".9" fill="var(--text)"/>`),
  scar: wrap(`<path d="M8 21q9-.5 14-13 1.500-2.500 6-2.500-3.500 5-4.200 8.600l3.700 1-3.800 2.700q-.4 7 5.300 16.200-7-1.500-10.500-8.500Q14 23 8 23z" fill="var(--sky)"/><path d="M22.600 14.300l4.600 1.300-4.200 3" fill="none" stroke="var(--coral)" stroke-width="2.200" stroke-linejoin="round"/>`),
  fish: wrap(`<path d="M6 20q8-10.500 18-7.500 4 1.200 6.500 5l4.500-5q-1 7.500 0 15l-4.500-5q-2.500 3.800-6.500 5Q14 30.500 6 20z" fill="var(--butter)"/><path d="M15 12.800v14.400M20.500 12v16M26 14.200v11.600" stroke="var(--text)" stroke-width="2.100"/><circle cx="10.700" cy="18.600" r="1.900" fill="var(--paper)"/><circle cx="10.500" cy="18.600" r="1.100" fill="var(--text)"/>`),
};
/** `first`: the side its spots were first seen from (1 right, -1 left). */
export const iconOf = (id, pattern, first = 1) => id === "spots" ? stars(pattern, first) : id === "other" ? stars(pattern, -first) : drawn[id];
