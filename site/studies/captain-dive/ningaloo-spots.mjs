// The white spots of a whale shark: a checkerboard of dots between pale lines, never twice the same. A pattern has a number, and each of
// its two sides is another. Among the dots behind the gills, the place by which whale sharks are told apart, some stand out as a figure of stars.
// Places are { u, v }: u along the body (see ningaloo-shark.mjs), v round it from the spine (0) to the middle of the belly (1); sizes in body lengths.
import { along, halfWidth, SHARK, TOP, BELLY } from "./ningaloo-shark.mjs?v=kid64";
import { flankScars, scarField } from "./ningaloo-scars.mjs?v=kid64";

const { PI, min, max, abs, sin, hypot, sqrt, floor, round } = Math;
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How far it is from the spine to the middle of the belly round the body.
export const girth = u => { const w = halfWidth(u) / SHARK.long, h = (along(TOP, u) + along(BELLY, u)) / 2; return PI * sqrt((w * w + h * h) / 2); };
// Numbers that are always the same for the same start.
export function dice(start) {
  let n = (start * 2654435761 + 1013904223) >>> 0;
  return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const END = .9, WHITE = .66; // the dots end at the root of the tail, and where the white of the belly begins

/** One side of pattern `number`; `side` 1 is its right, -1 its left. { dots: [{ u, v, r }], bars: [{ u, from, to, lean }], stars: [index into dots, in the order of the line] } */
export function spotsOf(number, side) {
  const roll = dice(number * 2 + (side > 0 ? 1 : 0) + 11), dots = [], bars = [];
  let u = .016 + roll() * .006;
  while (u < END) {
    const head = ease(.17, .1, u), tail = ease(.62, .85, u), step = mix(mix(.037, .026, tail), .0165, head), round = girth(u);
    // A column of dots, then a pale line across. On the head the dots are small and close, and there are no lines.
    const gap = mix(mix(.0262, .019, tail), .0135, head), many = floor(WHITE * round / gap), shift = roll();
    for (let i = 0; i < many; i++) {
      if (roll() < .07) continue;
      const v = (i + .28 + .5 * shift) * gap / round, size = mix(mix(.0056, .0043, tail), .0027, head) * mix(.74, 1.3, roll()) * mix(1, .72, ease(.4, WHITE, v));
      dots.push({ u: u + (roll() - .5) * step * .42, v: v + (roll() - .5) * gap * .5 / round, r: size });
    }
    if (head < .5 && u > .13) bars.push({ u: u + step / 2, from: .03 + .05 * roll(), to: mix(.5, .62, roll()), lean: (roll() - .5) * .012, wave: roll() * 6.28 });
    u += step;
  }
  // The figure: seven to nine stars, each at some distance from the last, wandering back along the flank.
  const field = dots.map((d, i) => ({ ...d, i })).filter(d => d.u > .255 && d.u < .47 && d.v > .1 && d.v < .43), stars = [];
  const far = (a, b) => hypot(a.u - b.u, (a.v - b.v) * girth((a.u + b.u) / 2)), many = 7 + floor(roll() * 3);
  let at = field.reduce((a, b) => b.u + .3 * abs(b.v - .2 - .2 * roll()) < a.u + .3 * abs(a.v - .3) ? b : a);
  while (at && stars.length < many) {
    stars.push(at.i);
    dots[at.i].r = mix(.0082, .0112, roll());
    const way = roll() * 2 - 1, here = at;
    at = field.filter(d => !stars.includes(d.i) && far(d, here) > .03 && far(d, here) < .062 && stars.every(i => far(dots[i], d) > .027))
      .map(d => ({ d, worth: (d.u - here.u) * 1.1 + (d.v - here.v) * girth(d.u) * way + .012 * roll() })).sort((a, b) => b.worth - a.worth)[0]?.d;
  }
  return { dots, bars, stars };
}

// ---- The hide as a picture ----
// Red: the dots. Green: the pale lines. Blue: the lines that join the figure, and the glow about its stars.
// The fourth: its scars, .5 at their edge and 1 or 0 `SCAR` body lengths inside or outside of it. Rows: the left side, the right side, then the
// dots of the fins. Each side runs from spine to belly.
export const HIDE = Object.freeze({ wide: 1280, side: 256, fins: 128 }), SCAR = .012;
export function paintHide(number) {
  const { wide, side: high, fins } = HIDE, tall = high * 2 + fins, data = new Uint8Array(wide * tall * 4);
  // `row`: the first row of the part; `scale(u)`: rows in one body length there.
  const stroke = (channel, row, rows, scale, box, value) => {
    for (let x = max(0, floor(box.u0 * wide)); x <= min(wide - 1, box.u1 * wide); x++) {
      const u = (x + .5) / wide, k = scale(u);
      for (let y = max(0, floor(box.g0(k))); y <= min(rows - 1, box.g1(k)); y++) {
        const at = ((row + y) * wide + x) * 4 + channel, much = value(u, (y + .5) / k);
        if (much > 0) data[at] = max(data[at], round(min(1, much) * 255));
      }
    }
  };
  const soft = 1.1 / wide;
  const dot = (channel, row, rows, scale, u, g, r, glow = 0) => stroke(channel, row, rows, scale, { u0: u - r - glow, u1: u + r + glow, g0: k => (g - r - glow) * k, g1: k => (g + r + glow) * k },
    (x, y) => { const d = hypot(x - u, y - g); return glow ? .55 * max(0, 1 - max(0, d - r) / glow) ** 2 : ease(r + soft, r - soft, d); });
  for (const [n, side] of [-1, 1].entries()) {
    const { dots, bars, stars } = spotsOf(number, side), row = n * high, scale = u => high / girth(u);
    for (const d of dots) dot(0, row, high, scale, d.u, d.v * girth(d.u), d.r);
    for (const scar of flankScars(number, side)) {
      const us = scar.line.map(p => p[0]), gs = scar.line.map(([u, v]) => v * girth(u)), more = max(...scar.wide) + SCAR / 2, inside = scarField(scar, girth);
      stroke(3, row, high, scale, { u0: min(...us) - more, u1: max(...us) + more, g0: k => (min(...gs) - more) * k, g1: k => (max(...gs) + more) * k }, (x, y) => .5 + inside(x, y) / SCAR);
    }
    for (const b of bars) {
      const at = v => b.u + b.lean * v + .0035 * sin(v * 17 + b.wave);
      stroke(1, row, high, scale, { u0: b.u - .02, u1: b.u + .02, g0: k => b.from * girth(b.u) * k, g1: k => b.to * girth(b.u) * k * 1.05 },
        (x, y) => { const v = y / girth(x); return .85 * ease(.0036, .0016, abs(x - at(v))) * ease(b.from, b.from + .06, v) * ease(b.to, b.to - .12, v); });
    }
    for (const [i, id] of stars.entries()) {
      const a = dots[id], b = dots[stars[i + 1]], ga = a.v * girth(a.u);
      dot(2, row, high, scale, a.u, ga, a.r, .012);
      if (!b) continue;
      const gb = b.v * girth(b.u), du = b.u - a.u, dg = gb - ga, long = du * du + dg * dg;
      stroke(2, row, high, scale, { u0: min(a.u, b.u) - .004, u1: max(a.u, b.u) + .004, g0: k => (min(ga, gb) - .004) * k, g1: k => (max(ga, gb) + .004) * k },
        (x, y) => { const t = max(0, min(1, ((x - a.u) * du + (y - ga) * dg) / long)); return .8 * ease(.0021, .0009, hypot(x - a.u - t * du, y - ga - t * dg)); });
    }
  }
  const roll = dice(number + 401), scale = () => wide;
  for (let x = .008; x < 1; x += .0215) for (let y = .008; y < fins / wide; y += .0215) dot(0, high * 2, fins, scale, x + (roll() - .5) * .011, y + (roll() - .5) * .011, mix(.0026, .0052, roll()));
  return { data, wide, tall };
}
