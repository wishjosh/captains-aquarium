// The rules of the handwork in Yaeyama's fourth chapter, and what they may not say or touch.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { BED, GLASS, LOWER, PICK, POND, TURN, WASH, YOUNG, lowerStep, newLower, newPick, newPond, newSearch, newTurn, newWash, onCoral, pickStep, placeAt, pondStep, searchStep, searchTake, searchTo, touchPond, turnStep, washStep } from "../site/studies/captain-dive/yaeyama4-hands-rules.mjs";

import { handShape, restShape } from "../site/studies/captain-dive/yaeyama4-hands-shapes.mjs";
import { pieces } from "../site/studies/captain-dive/yaeyama-hands-shapes.mjs";

const folder = new URL("../site/studies/captain-dive/", import.meta.url), read = name => readFileSync(new URL(name, folder), "utf8");
const DT = 1 / 60, mine = ["yaeyama4-wash.mjs", "yaeyama4-plates.mjs", "yaeyama4-lens.mjs"], all = [...mine, "yaeyama4-hands-rules.mjs", "yaeyama4-hands-shapes.mjs", "yaeyama2-sheet.mjs", "yaeyama-measure.mjs"];
const idle = { held: false, let: false, moved: 0, taps: 0, to: null, by: 0, dx: 0, dy: 0 };
const until = (step, most = 90) => { let t = 0; while (!step(Math.round(t / DT)) && t < most) t += DT; return t; };

test("hands are washed by rubbing or tapping, never by waiting, and no hand is done at once", () => {
  const still = newWash();
  for (let i = 0; i < 3600; i++) assert.ok(!washStep(still, 0, 0, DT));
  const easy = newWash(), wild = newWash(), tapped = newWash();
  const slow = until(() => washStep(easy, .055, 0, DT)), quick = until(() => washStep(wild, 2, 0, DT)), taps = until(i => washStep(tapped, 0, i % 20 ? 0 : 1, DT));
  assert.ok(slow > 5 && slow < 20, "an easy hand: " + slow.toFixed(1));
  assert.ok(quick > 2.5 && quick <= WASH.need / WASH.fast + 1, "a wild one: " + quick.toFixed(1));
  assert.ok(taps < 20, "taps: " + taps.toFixed(1));
});
test("the water's face stays calm in itself and never breaks, however it is pressed", () => {
  const pond = newPond(), rest = newPond();
  for (let i = 0; i < 600; i++) { touchPond(pond, .5 + .4 * Math.sin(i * 1.7), .5 + .4 * Math.cos(i * 2.3), .9, .06); pondStep(pond, 1 / 30); pondStep(rest, DT); }
  assert.ok(pond.h.every(v => Number.isFinite(v) && Math.abs(v) <= POND.most));
  assert.ok(rest.h.every(v => v === 0));
  for (let i = 0; i < 1200; i++) pondStep(pond, DT);
  assert.ok(Math.max(...pond.h.map(Math.abs)) < .05, "it comes to rest");
});
test("the frame is let down only on the empty sand between the corals", () => {
  for (const place of BED.places) { assert.equal(onCoral(place), false); assert.ok(Math.abs(place) < PICK.most); }
  assert.equal(onCoral(0), true);
  const p = newPick(0);
  assert.equal(pickStep(p, { ...idle, held: true, by: -.3 }, DT), null);
  assert.equal(pickStep(p, { ...idle, let: true }, DT), "coral");
  assert.equal(p.place, -1);
  pickStep(p, { ...idle, held: true, by: -1.4 }, DT);
  assert.equal(pickStep(p, { ...idle, let: true }, DT), "place");
  assert.equal(p.place, 0);
  until(() => (pickStep(p, idle, DT), Math.abs(p.x - BED.places[0]) < .01));
  assert.ok(Math.abs(p.x - BED.places[0]) < .02);
  // Hands that only tap come there too.
  const tapped = newPick(0), t = until(i => pickStep(tapped, i % 17 ? idle : { ...idle, let: true, taps: 1 }, DT) === "place");
  assert.ok(t < 14, t.toFixed(1));
  assert.equal(placeAt(0), -1);
});
test("the frame goes down only while the hand presses, and sits softly when it is let go near the bottom", () => {
  const still = newLower();
  for (let i = 0; i < 1200; i++) assert.equal(lowerStep(still, idle, DT), null);
  assert.equal(still.share, 0);
  const soft = newLower();
  until(() => (lowerStep(soft, { ...idle, held: true }, DT), soft.share > .5));
  for (let i = 0; i < 240; i++) lowerStep(soft, idle, DT);
  assert.ok(soft.share > .5 && soft.share < .62, "let go halfway it stays there: " + soft.share);
  const t = until(() => (lowerStep(soft, { ...idle, held: true }, DT), soft.share > LOWER.zone + .02));
  assert.ok(t < 5);
  assert.equal(lowerStep(soft, { ...idle, let: true }, DT), "soft");
  // Held to the end it touches once, comes up a little, and is down for good after that. Nothing is lost.
  const hard = newLower(), said = [];
  until(() => { const s = lowerStep(hard, { ...idle, held: true }, DT); if (s) said.push(s); return hard.done; });
  assert.deepEqual(said, ["bump", "down"]);
});
test("the rest is turned over by the way it is drawn first, by rubbing and by taps, not by waiting", () => {
  for (const [dx, dy, way] of [[.05, .01, { x: 1, y: 0 }], [-.05, 0, { x: -1, y: 0 }], [.01, .05, { x: 0, y: 1 }], [0, -.05, { x: 0, y: -1 }]]) {
    const t = newTurn(), took = until(() => turnStep(t, { ...idle, held: true, dx, dy }, DT));
    assert.deepEqual(t.way, way);
    assert.ok(took < 2 && t.share === 1);
  }
  const little = newTurn();
  for (let i = 0; i < 6; i++) turnStep(little, { ...idle, held: true, dx: .04 }, DT);
  assert.ok(little.share > 0 && little.share < TURN.keep);
  until(() => (turnStep(little, idle, DT), !little.share), 3);
  assert.equal(little.share, 0, "a small start lies down again");
  const taps = newTurn();
  assert.ok(until(i => turnStep(taps, { ...idle, taps: i % 15 ? 0 : 1 }, DT)) < 4);
});
test("young corals sit in the grooves, far from one another, one to a groove", () => {
  assert.equal(new Set(YOUNG.map(y => y.groove)).size, YOUNG.length);
  for (const a of YOUNG) { assert.ok(a.out > 1 && a.out < 1.8); for (const b of YOUNG) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > GLASS.near * 2.2); }
});
test("each young coral is counted once, when the glass has lain over it a moment", () => {
  const s = newSearch(3, { x: 0, z: 0 }), order = [2, 0, 1];
  for (const i of order) {
    searchTake(s, { x: s.x, z: s.z });
    searchTo(s, { x: YOUNG[i].x, z: YOUNG[i].z });
    let got = -1;
    const t = until(() => (got = searchStep(s, { ...idle, held: true }, DT)) >= 0);
    assert.equal(got, i);
    assert.ok(t > GLASS.stay * .9 && t < 2.5, t.toFixed(2));
    for (let k = 0; k < 120; k++) assert.equal(searchStep(s, { ...idle, held: true }, DT), -1);
  }
  assert.deepEqual(s.found, order);
  // Left alone where nothing is, nothing is found.
  const alone = newSearch(3, { x: 0, z: 0 });
  for (let i = 0; i < 3600; i++) assert.equal(searchStep(alone, idle, DT), -1);
  // The glass keeps to the rest.
  searchTo(alone, { x: 9, z: 9 });
  assert.ok(Math.hypot(alone.raw.x, alone.raw.z) <= GLASS.edge + 1e-9);
});
test("hands that only rub about or only tap find all three within a minute", () => {
  let seed = 1;
  const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647, spot = () => ({ x: -1.8 + 3.6 * chance(), z: -3 + 7 * chance() });
  for (let run = 0; run < 8; run++) {
    const s = newSearch(3, { x: -.9, z: -1.1 });
    let from = spot(), to = spot(), n = 0;
    const t = until(() => {
      if (n % 84 === 0) searchTake(s, from);
      if (n % 6 === 5) { from = to; to = spot(); }
      const k = (n++ % 6 + 1) / 6, held = n % 95 < 84;
      if (held) searchTo(s, { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k });
      searchStep(s, { ...idle, held, let: n % 95 === 84, moved: held ? .1 : 0 }, DT);
      return s.found.length === 3;
    });
    assert.ok(t < 60, "rubbing: " + t.toFixed(1));
  }
  const s = newSearch(3, { x: -.9, z: -1.1 }), t = until(i => (searchStep(s, i % 17 ? idle : { ...idle, let: true, taps: 1 }, DT), s.found.length === 3));
  assert.ok(t < 60, "tapping: " + t.toFixed(1));
});
test("the hands and the rest are closed shapes with their outside out", () => {
  // The room inside, counted from the way each face looks: below 0 the shape would be drawn inside out.
  const room = g => { const p = g.attributes.position, at = k => { const i = g.index ? g.index.getX(k) : k; return [p.getX(i), p.getY(i), p.getZ(i)]; }, n = g.index ? g.index.count : p.count; let sum = 0; for (let k = 0; k < n; k += 3) { const [a, b, c] = [at(k), at(k + 1), at(k + 2)]; sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return sum; };
  for (const side of [1, -1]) assert.ok(room(handShape(side)) > .5, "hand " + side);
  const b = pieces();
  restShape(b);
  assert.ok(room(b.geometry()) > .8);
});
test("each piece of work opens with open(host, input), gives back close() and tells what the chapter waits for", () => {
  for (const name of mine) { assert.match(read(name), /export async function open\(host, \{ reduced = false, again = false,/, name); assert.match(read(name), /return \{ close: stage\.close/, name); }
  for (const [name, result] of [["yaeyama4-wash.mjs", "{ washed: true }"], ["yaeyama4-plates.mjs", "{ placed: true }"], ["yaeyama4-lens.mjs", "{ polyps: count }"]]) assert.ok(read(name).includes(`onDone?.(${result})`), name);
  assert.match(read("yaeyama-measure.mjs"), /given \?\? \(clam \? 2\.5 : sizeOfDay\(species\)\)/);
  assert.match(read("yaeyama2-sheet.mjs"), /year = drawings\.length > 3/);
});
test("what the screen says keeps to the limits set for the chapter", () => {
  const said = all.map(name => read(name).split("\n").filter(line => !line.trim().startsWith("//")).join("\n")).join("\n");
  for (const word of ["잡아", "잡기", "친구", "식구", "가족", "죽었", "안전", "쉬움", "어려움", "내려앉", "숲이", "가지가 났", "다 자랐"]) assert.ok(!said.includes(word), word);
  for (const name of all) assert.ok(!/["'`]#[0-9a-f]{3,8}["'`]|0x[0-9a-f]{6}/i.test(read(name)), name + " has a colour of its own");
});
test("the fourth chapter's try page is left out of the game", () => {
  assert.deepEqual(readdirSync(folder).filter(name => name.includes("hands-try")), []);
});
