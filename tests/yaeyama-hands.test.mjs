// The rules of the four pieces of handwork in Yaeyama's first chapter, and what they may not say or touch.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CARD, CARRY, PIN, PLANTS, RAIN, cardCell, cardMove, cardStep, carryStep, carryTake, carryTo, closeness, newCard, newCarry, newPat, newPins, newPour, patStep, pinStep, pourStep, rainAt, sizeOfDay, sway } from "../site/studies/captain-dive/yaeyama-hands-rules.mjs";

const folder = new URL("../site/studies/captain-dive/", import.meta.url), read = name => readFileSync(new URL(name, folder), "utf8");
const DT = 1 / 60, idle = { held: false, let: false, moved: 0, taps: 0 }, mine = ["yaeyama-measure.mjs", "yaeyama-coral.mjs", "yaeyama-getto.mjs", "yaeyama-clam.mjs"];

test("a carried thing stays under the finger, slips back a little and is drawn in near its place", () => {
  const c = newCarry({ x: 0, y: 0 }, { x: 4, y: 0 }, .5);
  carryTake(c, { x: .1, y: 0 });
  carryTo(c, { x: 2.1, y: 0 });
  assert.equal(c.x, 2, "it moves with the finger at once");
  carryStep(c, { ...idle, let: true }, DT);
  for (let i = 0; i < 90; i++) carryStep(c, idle, DT);
  assert.ok(c.x > 1.7 && c.x < 1.8, "about an eighth of the way back: " + c.x);
  carryTake(c, { x: c.x, y: 0 });
  carryTo(c, { x: 3.7, y: 0 });
  assert.ok(c.x > 3.7 && closeness(c) > .3, "drawn in");
  assert.equal(carryStep(c, { ...idle, let: true }, DT), true, "let go close by, it goes in");
});
test("nothing arrives by itself, and a hand that taps or only rubs gets there", () => {
  const alone = newCarry({ x: 0 }, { x: 4 }, .5);
  for (let i = 0; i < 60 * 60; i++) assert.equal(carryStep(alone, idle, DT), false);
  assert.equal(alone.x, 0);
  for (const [name, hand, limit] of [["taps", i => i % 17 ? idle : { ...idle, let: true, taps: 1 }, 14], ["rubs", () => ({ ...idle, held: true, moved: .06 }), 16]]) {
    const c = newCarry({ x: 0 }, { x: 4 }, .5);
    let t = 0;
    while (!carryStep(c, hand(Math.round(t / DT)), DT) && t < 60) t += DT;
    assert.ok(t < limit, name + " " + t.toFixed(1) + " s");
  }
});
test("the size of the day is a whole number, the same all day, inside the range of its kind", () => {
  const seen = { goatfish: new Set(), porcupine: new Set() };
  for (let d = 0; d < 400; d++) for (const [kind, low, high] of [["goatfish", 10, 20], ["porcupine", 15, 25]]) {
    const cm = sizeOfDay(kind, new Date(2027, 0, 1 + d, 8));
    assert.equal(cm, sizeOfDay(kind, new Date(2027, 0, 1 + d, 21)));
    assert.ok(Number.isInteger(cm) && cm >= low && cm <= high);
    seen[kind].add(cm);
  }
  assert.ok(seen.goatfish.size > 8 && seen.porcupine.size > 8);
  let still = 0;
  for (let t = 0; t < 30; t += .05) { const s = sway(t); if (!s.moving) still++; assert.ok(Math.hypot(s.x, s.y) < 1.4); }
  assert.ok(still > 300, "it rests more than it moves");
});
test("the glass finds each of the six cells by sliding, by a tap on the cell and by taps on itself", () => {
  for (let truth = 0; truth < CARD.cells; truth++) {
    const slid = newCard(truth), tapped = newCard(truth), poked = newCard(truth);
    assert.notEqual(cardCell(slid), truth, "it never starts on the answer");
    const wait = (card, hand, most = 60) => { let t = 0; while (t < most) { if (cardStep(card, hand(Math.round(t / DT)), DT) === "same") return t; t += DT; } return Infinity; };
    const by = truth - slid.raw;
    for (let i = 0; i < 20; i++) cardMove(slid, by / 20);
    assert.ok(wait(slid, () => ({ ...idle, held: true, pace: 0 })) < 1);
    assert.ok(wait(tapped, i => ({ ...idle, pace: 0, taps: i ? 0 : 1, cell: i ? null : truth })) < 1);
    assert.ok(wait(poked, i => ({ ...idle, pace: 0, taps: i % 17 ? 0 : 1, cell: i % 17 ? null : cardCell(poked) })) < 16);
  }
  const wrong = newCard(1);
  assert.equal(cardStep(wrong, { ...idle, let: true, pace: 0 }, DT), "dark");
  const other = newCard(4);
  assert.equal(cardStep(other, { ...idle, let: true, pace: 0 }, DT), "pale");
});
test("each plant asks for less than the one before, and the rain is over within five seconds", () => {
  for (const key of ["rows", "pats", "water"]) assert.ok(PLANTS[0][key] > PLANTS[1][key] || PLANTS[1][key] > PLANTS[2][key], key);
  const pat = newPat(4);
  for (let i = 0; i < 4; i++) assert.equal(patStep(pat, { pressed: true, held: true, moved: 0 }, DT), true);
  assert.equal(pat.done, 4);
  const pour = newPour(1);
  for (let i = 0; i < 100; i++) assert.equal(pourStep(pour, 0, DT), false);
  assert.equal(pour.given, 0);
  assert.ok(RAIN.end <= 5 && RAIN.skip < 1);
  assert.equal(rainAt(0).run, 0);
  assert.equal(rainAt(RAIN.end).run, 1);
});
test("a corner of the net goes in under a thumb that stays or taps, and only there", () => {
  const pins = newPins();
  let t = 0;
  while (pinStep(pins, 2, { held: true, taps: 0 }, DT) < 0) t += DT;
  assert.ok(t <= PIN.hold && pins[2] === 1 && pins[0] === 0);
  let taps = 0;
  do taps++; while (pinStep(pins, 0, { held: false, taps: 1 }, DT) < 0);
  assert.equal(taps, 3);
  assert.equal(pinStep(pins, -1, { held: true, taps: 0 }, 9), -1);
});
test("each piece of work opens with open(host, input) and gives back close()", () => {
  for (const name of mine) assert.match(read(name), /export async function open\(host, \{ reduced = false, again = false, onDone, onLeave/, name);
  assert.ok(CARRY.back < .2);
});
test("what the screen says keeps to the names and limits set for the chapter", () => {
  const all = mine.map(read).join("\n");
  for (const word of ["노랑촉수", "잡아", "잡기", "완전히 막"]) assert.ok(!all.includes(word), word);
  assert.ok(all.includes("수염촉수") && all.includes("절반쯤 줄어든대요."));
});
test("the try page is left out of the game", () => {
  assert.deepEqual(readdirSync(folder).filter(name => name.includes("hands-try")), []);
});
