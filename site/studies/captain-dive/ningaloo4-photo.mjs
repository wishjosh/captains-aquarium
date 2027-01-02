// The photo Morgan sent, as a card at the foot of the screen: the spots and the scars of a left flank and nothing more. It can be taken up with a finger and held to the whale shark
// itself. Near the flank it turns the way the shark swims, in the shark's own measure, so that spot comes to lie on spot.
//   morganPhoto(parent, { number, label, signal }) -> { node, held, place(box, scale, spot), lit, … }. No page of its own, no rules (ningaloo4-farewell-rules.mjs).
import { VIEW } from "./ningaloo-view.mjs?v=kid78";
import { SHARK } from "./ningaloo-shark.mjs?v=kid78";
import { spotsOf, girth } from "./ningaloo-spots.mjs?v=kid78";
import { flankScars, RIM } from "./ningaloo-scars.mjs?v=kid78";
import { figureOf } from "./ningaloo4-farewell-rules.mjs?v=kid78";
import { skin } from "./ningaloo-shark-view.mjs?v=kid78";
import { LEFT } from "./ningaloo-cast.mjs?v=kid78";
import { paint } from "./palette.mjs?v=kid78";

const { sin, cos, min, max, hypot, round } = Math, clamp = (v, a, b) => max(a, min(b, v));
const LOOK = paint.ningaloo.shark, SIZE = { w: 128, h: 74 }, TILT = -5, LIFT = 58, REST = .82;
// A place of the flank as the card has it, in body lengths: along the body, head to the left, and down from its spine, slanted as the sea is seen.
const flat = (u, v) => { const [out, up] = skin(u, v); return [u * sin(VIEW.pitch) - up * cos(VIEW.pitch), out]; };
// A round spot there is seen as an oval: half as long and half as high as this, in body lengths.
const oval = d => { const e = .012, [ax, ay] = flat(d.u, d.v), [bx, by] = flat(d.u + e, d.v), [cx, cy] = flat(d.u, min(.98, d.v + e)), g = e * girth(d.u); return [d.r * hypot(bx - ax, by - ay) / e, d.r * max(.3, hypot(cx - ax, cy - ay) / g)]; };

export function morganPhoto(parent, { number, side = LEFT, label, signal, onTake }) {
  const { dots, bars, stars } = spotsOf(number, side), middle = figureOf(number, side), mid = flat(middle.u, middle.v);
  const node = document.createElement("div"), face = document.createElement("div");
  node.className = "shark-photo";
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", label);
  node.append(face);
  parent.append(node);
  let scale = 0, taken = null, x = 0, y = 0, turn = TILT, big = REST, lit = 0, home = { x: 0, y: 0 }, put = false;
  // Drawn in the measure of the sea: `k` pixels to a body length.
  function drawn(k) {
    const { w, h } = SIZE, at = (u, v) => { const p = flat(u, v); return [(p[0] - mid[0]) * k + w / 2, (p[1] - mid[1]) * k + h / 2]; }, n = v => v.toFixed(1), inside = ([a, b], r = 0) => a > -r && a < w + r && b > -r && b < h + r;
    let art = "";
    for (const b of bars) { const line = [0, .25, .5, .75, 1].map(t => at(b.u + b.lean * t * .8, clamp(b.from + (b.to - b.from) * t, 0, 1))); if (line.some(p => inside(p, 8))) art += `<path d="M${line.map(p => p.map(n).join(" ")).join("L")}" fill="none" stroke="${LOOK.bar}" stroke-width="${n(max(1, .003 * k))}" opacity=".45"/>`; }
    for (const d of dots) { const p = at(d.u, d.v), [rx, ry] = oval(d); if (inside(p, rx * k)) art += `<ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${n(max(.9, rx * k))}" ry="${n(max(.8, ry * k))}"/>`; }
    // Its scars lie over the spots, as on the whale shark itself: first the dark rim, then the healed skin.
    for (const { line, wide } of flankScars(number, side)) for (const [tone, more] of [[LOOK.markEdge, RIM * 2], [LOOK.mark, 0]]) for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]].map(p => at(...p)), [r] = oval({ u: line[i][0], v: line[i][1], r: wide[i - 1] + wide[i] + more });
      art += `<path d="M${a.map(n).join(" ")}L${b.map(n).join(" ")}" fill="none" stroke="${tone}" stroke-width="${n(max(1, r * k))}" stroke-linecap="round"/>`;
    }
    const line = stars.map(i => at(dots[i].u, dots[i].v));
    face.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="shark-photo-back" x2="0" y2="1"><stop offset="0" stop-color="${LOOK.dome}"/><stop offset=".6" stop-color="${LOOK.back}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#shark-photo-back)"/>
      <g fill="${LOOK.dot}">${art}</g><g class="shark-photo-star"><path pathLength="1" d="M${line.map(p => p.map(n).join(" ")).join("L")}" fill="none" stroke="${LOOK.star}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>${stars.map((i, j) => { const [rx, ry] = oval(dots[i]); return `<ellipse cx="${n(line[j][0])}" cy="${n(line[j][1])}" rx="${n(rx * k * 1.12)}" ry="${n(ry * k * 1.12)}" fill="${LOOK.star}"/>`; }).join("")}</g></svg>`;
    scale = k;
  }
  const point = e => { const box = parent.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
  node.addEventListener("pointerdown", e => {
    if (taken || e.button !== 0 || node.classList.contains("set")) return;
    e.preventDefault();
    const [px, py] = point(e);
    taken = { id: e.pointerId, px, py, dx: x - px, dy: y - py, since: 0 };
    try { node.setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
    node.classList.add("held");
    onTake?.();
  }, { signal });
  node.addEventListener("pointermove", e => { if (taken?.id === e.pointerId) [taken.px, taken.py] = point(e); }, { signal });
  const drop = e => { if (taken && (!e || taken.id === e.pointerId)) { taken = null; node.classList.remove("held"); } };
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) node.addEventListener(event, drop, { signal });
  addEventListener("blur", () => drop(), { signal });
  return {
    node,
    get held() { return !!taken; }, get at() { return { x, y }; },
    /** How far its middle is from `spot`, in pixels. */
    off: spot => hypot(x - spot.x, y - spot.y),
    // It has done its work: it goes back to its corner with its figure alight.
    set() { drop(); node.classList.add("set"); },
    glow(much) { if (abs(lit - much) > .01) node.style.setProperty("--lit", (lit = much).toFixed(2)); },
    // `size`: the screen, `k`: a body length there in pixels, `spot`: where the middle of the photo belongs on the shark, `still`: without a way between two places.
    step(dt, size, k, spot, still = false) {
      if (abs(k - scale) > 1) drawn(k);
      home = { x: 14 + (SIZE.w / 2 + 6) * REST, y: size.height - 18 - (SIZE.h / 2 + 8) * REST };
      let goal = home, angle = TILT, rate = 7;
      if (taken) {
        // It rises from under the finger so that it can be seen.
        taken.since += dt;
        const t = min(1, taken.since / .25);
        goal = { x: clamp(taken.px + taken.dx * (1 - t), 40, size.width - 40), y: clamp(taken.py + taken.dy * (1 - t) - LIFT * t, 40, size.height - 40) };
        const near = clamp(1.35 - hypot(goal.x - spot.x, goal.y - spot.y) / 150, 0, 1);
        angle = TILT + (90 - TILT) * near * near * (3 - 2 * near);
        rate = 26;
      }
      const go = still || !put ? 1 : 1 - Math.exp(-rate * dt);
      put = true;
      x += (goal.x - x) * go; y += (goal.y - y) * go; turn += (angle - turn) * (still ? 1 : 1 - Math.exp(-9 * dt)); big += ((taken ? 1 : REST) - big) * (still ? 1 : 1 - Math.exp(-12 * dt));
      node.style.transform = `translate(${round(x * 10) / 10}px,${round(y * 10) / 10}px) translate(-50%,-50%) rotate(${turn.toFixed(1)}deg) scale(${big.toFixed(3)})`;
    },
  };
}
const abs = Math.abs;
