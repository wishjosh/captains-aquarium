// The rules of the handwork in Yaeyama's second chapter, and what they may not say or touch.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CARRY, carryStep, carryTake, carryTo, pinStep } from "../site/studies/captain-dive/yaeyama-hands-rules.mjs";
import { PHASES, PROUD, ROCK, STIR, TURN, WALL, WEIGHT, lies, newStir, newTurn, newWater, proud, pushWater, rockAt, stirStep, warmAt, waterStep, whirlWater, wrongGap } from "../site/studies/captain-dive/yaeyama2-hands-rules.mjs";

const folder = new URL("../site/studies/captain-dive/", import.meta.url), read = name => readFileSync(new URL(name, folder), "utf8");
const DT = 1 / 60, idle = { held: false, let: false, moved: 0, taps: 0 }, mine = ["yaeyama2-wall.mjs", "yaeyama2-storm.mjs", "yaeyama2-net.mjs", "yaeyama2-sheet.mjs"];
const of = kind => WALL.filter(s => s.kind === kind), corners = s => s.shape.map(([x, y]) => [x + s.x, y + s.y]);

test("the stones fill the wall without lying over each other, and the wall is broad below and narrow above", () => {
  assert.deepEqual(PHASES.map(kind => of(kind).length), [3, 3, 4, 3]);
  // Each stone is convex, and each edge between two stones belongs to both, the other way round.
  const edges = new Map();
  for (const s of WALL) {
    const list = corners(s), n = list.length;
    list.forEach((a, i) => {
      const b = list[(i + 1) % n], c = list[(i + 2) % n];
      assert.ok((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > -1e-9, `${s.kind} ${s.place} is dented`);
      const key = (p, q) => [...p, ...q].map(v => v.toFixed(3)).join(), here = key(a, b);
      assert.ok(!edges.has(here), "two stones lie on the same side of an edge");
      edges.set(here, key(b, a));
    });
  }
  const outer = [...edges].filter(([, back]) => !edges.has(back)).map(([here]) => here.split(",").map(Number));
  const across = y => { const xs = outer.flatMap(([ax, ay, bx, by]) => (ay - y) * (by - y) < 0 ? [ax + (bx - ax) * (y - ay) / (by - ay)] : []); assert.equal(xs.length, 2, "one hole-free outline at " + y); return Math.abs(xs[0] - xs[1]); };
  const wide = [.1, .7, 1.3, 1.9, 2.2].map(across);
  wide.forEach((w, i) => assert.ok(!i || w < wide[i - 1], "narrower upward: " + wide.map(v => v.toFixed(2))));
  assert.ok(wide.at(-1) < wide[0] * .6);
});
test("the big stones lie below and the small ones are the smallest, no two of a kind alike", () => {
  const mean = kind => of(kind).reduce((sum, s) => sum + s.area, 0) / of(kind).length;
  assert.ok(mean("big") > mean("mid") * 1.6 && mean("mid") > mean("small") * 2);
  assert.ok(Math.max(...of("big").map(s => s.y)) < Math.min(...of("mid").map(s => s.y)));
  assert.ok(Math.max(...of("mid").map(s => s.y)) < Math.min(...of("top").map(s => s.y)));
  for (const kind of ["big", "mid", "small"]) for (const a of of(kind)) for (const b of of(kind)) if (a.place < b.place) {
    // The outline seen from the middle, compared all the way round.
    const far = (s, angle) => { let best = Infinity; s.shape.forEach(([ax, ay], i) => { const [bx, by] = s.shape[(i + 1) % s.shape.length], dx = Math.cos(angle), dy = Math.sin(angle), k = dx * (by - ay) - dy * (bx - ax), t = (ax * (by - ay) - ay * (bx - ax)) / k; if (t > 0) best = Math.min(best, t); }); return best; };
    let off = 0;
    for (let i = 0; i < 36; i++) off += Math.abs(far(a, i / 36 * 6.283) - far(b, i / 36 * 6.283)) / 36;
    assert.ok(off > .02 * (a.size + b.size), `${kind} ${a.place} and ${b.place} look alike: ${off.toFixed(3)}`);
  }
  for (const s of WALL) assert.ok(lies(s) > 0 && lies(s) <= s.size + 1e-9);
});
test("the heavier the stone, the later it follows and the longer it takes to sit down", () => {
  assert.ok(WEIGHT.big.follow < WEIGHT.mid.follow && WEIGHT.mid.follow < WEIGHT.small.follow);
  assert.ok(WEIGHT.big.drop > WEIGHT.mid.drop && WEIGHT.mid.drop > WEIGHT.small.drop);
  // A tenth of a second after the hand has moved, even the heaviest is well on its way.
  assert.ok(1 - Math.exp(-WEIGHT.big.follow * .1) > .5);
});
test("a stone over another's gap is known, one over its own or over none is not", () => {
  const free = of("big");
  assert.equal(wrongGap(free[1], 0, free, .5), 1);
  assert.equal(wrongGap(free[1], 1, free, .5), -1);
  assert.equal(wrongGap({ x: 0, y: 3 }, 0, free, .5), -1);
  assert.ok(Math.abs(rockAt(0)) < 1e-9 && Math.abs(rockAt(ROCK.time)) < 1e-9 && Math.abs(rockAt(ROCK.time / 6)) > .2);
});
test("a middle stone needs turning, and hands that turn, tap or only rub all bring it round", () => {
  for (const s of of("mid")) {
    const start = Math.abs(s.turned * 180 / Math.PI);
    assert.ok(start > TURN.near * 3 && start < 180);
    const turned = newTurn(s.turned);
    carryTake(turned, { x: 0 });
    carryTo(turned, { x: -turned.x * .95 });
    assert.equal(carryStep(turned, { ...idle, let: true }, DT), true);
    for (const [name, hand] of [["taps", i => i % 17 ? idle : { ...idle, let: true, taps: 1 }], ["rubs", () => ({ ...idle, moved: .06 })]]) {
      const c = newTurn(s.turned);
      let t = 0;
      while (!carryStep(c, hand(Math.round(t / DT)), DT) && t < 60) t += DT;
      assert.ok(t < 14, `${name} ${s.place}: ${t.toFixed(1)} s`);
    }
  }
  const alone = newTurn(1.5);
  for (let i = 0; i < 3600; i++) assert.equal(carryStep(alone, idle, DT), false);
});
test("the top stands out unevenly and is flat once it is pressed", () => {
  assert.equal(new Set(PROUD).size, 3);
  const pins = [0, 0, 0];
  PROUD.forEach((p, i) => { assert.ok(proud(0, i) >= p && proud(1, i) === 0); while (pinStep(pins, i, { held: true, taps: 0 }, DT) < 0); });
  assert.deepEqual(pins, [1, 1, 1]);
});
test("the two waters become one by stirring only, whatever the hand does with them", () => {
  const spread = w => { let sum = 0; for (const h of w.heat) sum += Math.abs(h - .5); return sum / w.heat.length; };
  const still = newWater(), was = spread(still);
  assert.ok(was > .45 && warmAt(still, .8, .8) > .99 && warmAt(still, .8, .2) < .01);
  for (let i = 0; i < 300; i++) waterStep(still, DT, 0);
  assert.ok(spread(still) > was * .97, "left alone it stays as it lies");
  const stirred = newWater();
  for (let i = 0; i < 400; i++) { const a = i * .13; pushWater(stirred, .5 + .3 * Math.cos(a), .5 + .3 * Math.sin(a), -.039 * Math.sin(a), .039 * Math.cos(a), DT); waterStep(stirred, DT, .004); }
  assert.ok(spread(stirred) < was * .55, "stirred: " + spread(stirred));
  const wild = newWater();
  for (let i = 0; i < 300; i++) { if (i % 9 === 0) whirlWater(wild, Math.abs(Math.sin(i)), Math.abs(Math.cos(i * 1.7)), i % 2 ? 9 : -9); pushWater(wild, Math.abs(Math.sin(i * 2.1)), 1, 5, -5, .001); waterStep(wild, 1 / 20, 0); }
  assert.ok(wild.heat.every(h => h >= -1e-6 && h <= 1 + 1e-6) && wild.u.every(Number.isFinite), "a wild hand never breaks it");
});
test("stirring is done by way through the water and by taps, never by waiting", () => {
  const wait = newStir();
  for (let i = 0; i < 3600; i++) assert.equal(stirStep(wait, 0, 0, true), false);
  assert.equal(wait.share, 0);
  let taps = 0;
  const tapped = newStir();
  do taps++; while (!stirStep(tapped, 0, 1, true));
  assert.ok(taps > 15 && taps < 45, "taps " + taps);
  const outside = newStir(), inside = newStir();
  stirStep(outside, 1, 0, false);
  stirStep(inside, 1, 0, true);
  assert.ok(outside.way > 0 && outside.way < inside.way && inside.way <= STIR.need);
});
test("the net lies over the first chapter's rock, and three of its holes are empty", () => {
  const holes = name => read(name).match(/HOLES = (\[\[.*?\]\])\.map/)[1];
  assert.equal(holes("yaeyama2-net.mjs"), holes("yaeyama-clam.mjs"));
  const empty = JSON.parse(read("yaeyama2-net.mjs").match(/export const EMPTY = Object\.freeze\((\[.*?\])\)/)[1]);
  assert.equal(empty.length, 3);
  assert.ok(empty.every(i => i > 2 && i < 10), "the three the captain planted are alive");
});
test("the colour card is opened as before unless the second chapter asks for more", () => {
  const coral = read("yaeyama-coral.mjs");
  assert.match(coral, /dipOnly = false, skipDip = false, before = \[\]/);
  assert.match(coral, /onDone\?\.\(\{ \.\.\.chosen, temp \}\)/);
});
test("each piece of work opens with open(host, input) and gives back close()", () => {
  for (const name of mine) { assert.match(read(name), /export async function open\(host, \{ reduced = false, again = false, onDone, onLeave/, name); assert.match(read(name), /return \{ close: stage\.close/, name); }
  for (const [name, result] of [["yaeyama2-wall.mjs", "{ built: true }"], ["yaeyama2-storm.mjs", "{ mixed: true }"], ["yaeyama2-net.mjs", "{ alive: clams.length }"], ["yaeyama2-sheet.mjs", "{}"]]) assert.ok(read(name).includes(`onDone?.(${result})`), name);
  assert.ok(CARRY.back < .2);
});
test("what the screen says keeps to the limits set for the chapter", () => {
  const all = [...mine, "yaeyama-coral.mjs"].map(name => read(name).split("\n").filter(line => !line.trim().startsWith("//")).join("\n")).join("\n");
  for (const word of ["잡아", "잡기", "친구", "식구", "가족", "죽었", "안전", "%"  + "가"]) assert.ok(!all.includes(word), word);
  // The storm's thermometer has no number.
  assert.ok(!read("yaeyama2-storm.mjs").includes("℃"));
});
test("the second chapter's try page is left out of the game", () => {
  assert.deepEqual(readdirSync(folder).filter(name => name.includes("hands-try")), []);
});
