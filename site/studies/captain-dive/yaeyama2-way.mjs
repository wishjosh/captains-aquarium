// The way there in chapter two. The corals may stand between the captain and the place he is sent to; the arrow and the mark
// then show the next open place on the way round them, and the place itself as soon as nothing stands between. No page, no drawing.
// yaeyama-sea.mjs has the same for the wall alone, which was enough in chapter one.
import { FIELD, keepClear } from "./yaeyama-sea.mjs?v=kid70";

const CELL = .4, wide = Math.ceil((FIELD.east - FIELD.west) / CELL) + 1, long = Math.ceil((FIELD.shore - FIELD.north) / CELL) + 1;
const TURNS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const spotOf = n => ({ x: FIELD.west + (n % wide) * CELL, z: FIELD.north + Math.floor(n / wide) * CELL });
const held = { x: 0, z: 0 };
// Whether he can be there: nothing puts him anywhere else.
export function standsFree(x, z, level, give = .06) {
  held.x = x; held.z = z;
  keepClear(held, level);
  return Math.hypot(held.x - x, held.z - z) < give;
}
// Whether he can go straight there. The last `reach` is not looked at: a fish or an anemone may be among the corals itself.
export function straight(from, to, level, reach = .9) {
  const d = gap(from, to), n = Math.ceil(d / .2);
  for (let i = 1; i < n && d * (1 - i / n) > reach; i++) if (!standsFree(from.x + (to.x - from.x) * i / n, from.z + (to.z - from.z) * i / n, level)) return false;
  return true;
}
// `find(from, goal, level, tide)` gives { at, far }: `at` is `goal` itself when the way is clear, `far` how far it is that way.
// `tide` is any word for how the sea is now; the open places are looked for again when it changes.
export function newWay() {
  let open = null, sea = null, field = null, aim = { x: 1e9, z: 1e9 }, at = null, looked = { x: 1e9, z: 1e9 }, clear = true;
  const near = (p, good, most) => {
    const i = Math.round((p.x - FIELD.west) / CELL), j = Math.round((p.z - FIELD.north) / CELL);
    let best = -1, least = most;
    for (let b = Math.max(0, j - 4); b <= Math.min(long - 1, j + 4); b++) for (let a = Math.max(0, i - 4); a <= Math.min(wide - 1, i + 4); a++) {
      const n = b * wide + a, d = gap(spotOf(n), p);
      if (good(n) && d < least) { least = d; best = n; }
    }
    return best;
  };
  // How far every open place is from the goal.
  function spread(goal) {
    field = new Float32Array(wide * long).fill(Infinity);
    aim = { x: goal.x, z: goal.z };
    const first = near(goal, n => open[n], 1.8);
    if (first < 0) return;
    field[first] = 0;
    let now = [first];
    while (now.length) {
      const next = [];
      for (const n of now) for (const [a, b] of TURNS) {
        const i = n % wide + a, j = Math.floor(n / wide) + b, m = j * wide + i, d = field[n] + CELL * Math.hypot(a, b);
        if (i < 0 || j < 0 || i >= wide || j >= long || !open[m] || field[m] <= d + 1e-4) continue;
        field[m] = d;
        next.push(m);
      }
      now = next;
    }
  }
  // The farthest place on the way that he can go straight to.
  function ahead(from, level) {
    let n = near(from, m => field[m] < Infinity && straight(from, spotOf(m), level, 0), 1.7);
    if (n < 0) n = near(from, m => field[m] < Infinity, 1.7);
    if (n < 0) return null;
    let best = spotOf(n);
    for (let k = 0; k < 90 && field[n] > 0; k++) {
      let to = n;
      for (const [a, b] of TURNS) { const m = n + a + b * wide; if (field[m] < field[to]) to = m; }
      if (to === n) break;
      n = to;
      const p = spotOf(n);
      if (straight(from, p, level, 0)) best = p; else if (gap(p, best) > 1.6) break;
    }
    return best;
  }
  return {
    find(from, goal, level, tide = level) {
      const changed = tide !== sea, moved = gap(goal, aim) > .7;
      if (changed) { sea = tide; open = null; at = null; }
      if (changed || moved || gap(from, looked) > .15) {
        looked = { x: from.x, z: from.z };
        clear = straight(from, goal, level);
        if (!clear) {
          open ??= Array.from({ length: wide * long }, (_, n) => { const p = spotOf(n); return standsFree(p.x, p.z, level); });
          if (changed || moved || !field) { spread(goal); at = null; }
          // The mark keeps its place until he is at it, so that it does not run on before him.
          if (!at || gap(from, at) < 1 || !straight(from, at, level, 0)) at = ahead(from, level);
        } else { at = null; aim = { x: 1e9, z: 1e9 }; }
      }
      if (clear || !at) return { at: goal, far: gap(from, goal) };
      const n = near(at, m => field[m] < Infinity, 1);
      return { at, far: gap(from, at) + (n < 0 ? gap(at, goal) : field[n]) };
    },
  };
}
