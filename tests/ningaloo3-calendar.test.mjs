// The calendar on the wall of Joey's room: whose spots, which year, and the year of which nobody has a photograph.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../site/studies/captain-dive/ningaloo3-calendar-rules.mjs";
import { dice } from "../site/studies/captain-dive/ningaloo-spots.mjs";
import { words, YEAR } from "../site/studies/captain-dive/ningaloo3-calendar-words.mjs";

const wall = R.wallOf(), all = [wall.mine, wall.sent, ...wall.cord], own = who => all.filter(p => p.pattern === who).sort((a, b) => b.ago - a.ago);
const byAgo = (who, ago) => all.find(p => p.pattern === who && p.ago === ago);

test("the visitor has a photograph of every year, the whale shark Morgan sent has none of two years ago", () => {
  assert.deepEqual(own(R.VISITOR).map(p => p.ago), [4, 3, 2, 1, 0]);
  assert.deepEqual(own(R.PHOTO).map(p => p.ago), [4, 3, 1]);
  assert.deepEqual(wall.empty, [2]);
  assert.equal(wall.who, R.VISITOR);
  assert.equal(wall.next, R.PHOTO);
  // A stranger bears the stamp of that very year: the spots have to be looked at, not only the stamp.
  assert.ok(all.some(p => p.ago === 2 && p.pattern !== R.VISITOR && p.pattern !== R.PHOTO));
});
test("a mark stays: no older photograph of one whale shark shows more of them than a later one", () => {
  for (const who of [R.VISITOR, R.PHOTO]) { const list = own(who).map(p => p.marks); assert.deepEqual(list, [...list].sort((a, b) => a - b)); }
  assert.deepEqual(own(R.VISITOR).map(p => p.marks), [0, 1, 2, 3, 3]);
});
test("the figures of stars on the wall can be told apart", () => {
  const who = [...new Set(all.map(p => p.pattern))];
  for (const a of who) { assert.ok(R.figure(a).length >= 6, "stars of " + a); for (const b of who) if (a < b) assert.ok(R.unlike(a, b) > R.APART, `${a} and ${b}: ${R.unlike(a, b).toFixed(4)}`); }
});
test("the calendar also works for a child who photographed the other one", () => {
  const other = R.wallOf({ pattern: R.PHOTO, straight: .3 });
  assert.equal(other.who, R.PHOTO);
  assert.equal(other.next, R.VISITOR);
  assert.ok(R.straightOf(other.mine.eye) > .7, "its spots show enough to compare");
});
test("a wrong place says what speaks against it, and a photograph to see it on", () => {
  const board = R.newBoard(R.VISITOR);
  R.putUp(board, wall.mine, 0);
  assert.deepEqual(R.judge(board, byAgo(R.VISITOR, 3), 3, all), { ok: true });
  const spots = R.judge(board, byAgo(R.PHOTO, 4), 4, all);
  assert.equal(spots.why, "spots");
  assert.equal(spots.mate, wall.mine);
  const early = R.judge(board, byAgo(R.VISITOR, 1), 4, all);
  assert.equal(early.why, "marks");
  assert.ok(early.more && early.mate.marks < byAgo(R.VISITOR, 1).marks && early.mate.pattern === R.VISITOR);
  const late = R.judge(board, byAgo(R.VISITOR, 4), 1, all);
  assert.equal(late.why, "marks");
  assert.equal(late.more, false);
  assert.equal(R.judge(board, byAgo(R.VISITOR, 3), 0, all).why, "full");
  board.stamps = true;
  assert.equal(R.judge(board, byAgo(R.VISITOR, 1), 4, all).why, "stamp");
});
test("the question mark goes only to a year without a photograph", () => {
  const board = Object.assign(R.newBoard(R.PHOTO, [wall.sent]), { stamps: true, later: true });
  assert.equal(R.judgeNote(board, 4, all).why, "photo");
  assert.equal(R.judgeNote(board, 1, all).why, "full");
  assert.deepEqual(R.judgeNote(board, 2, all), { ok: true });
  assert.ok(!R.freeYears(board).includes(0), "this year is not over");
});
test("every bundle has exactly one answer, and its strangers look different", () => {
  const met = new Set();
  for (let n = 1; n <= 240; n++) {
    const b = R.bundleOf(n), list = [b.sent, ...b.cord], mine = list.filter(p => p.pattern === b.who), marks = mine.sort((a, c) => c.ago - a.ago).map(p => p.marks);
    met.add(b.who);
    assert.equal(R.readings(mine).length, 1, "bundle " + n);
    assert.deepEqual([...R.readings(mine)[0].entries()].every(([id, ago]) => mine.find(p => p.id === id).ago === ago), true);
    assert.deepEqual(marks, [...marks].sort((a, c) => a - c));
    assert.deepEqual([...mine.map(p => p.ago), ...b.empty].sort(), [0, 1, 2, 3, 4]);
    assert.ok(b.empty.length >= 1 && b.empty.length <= 2);
    assert.ok(mine.some(p => !p.stamp), "one has lost its stamp in " + n);
    for (const p of list) if (p.pattern !== b.who) assert.ok(R.unlike(p.pattern, b.who) > R.APART, `bundle ${n}: ${p.pattern} beside ${b.who}`);
    assert.ok(list.some(p => p.pattern !== b.who && b.empty.includes(p.ago)), "a stranger tempts the empty year");
  }
  assert.ok(met.size > 30, "many different whale sharks: " + met.size);
  assert.deepEqual(R.bundleOf(17), R.bundleOf(17));
});

// Any photograph on any free year, never the same mistake twice: how often is it wrong until the wall is done?
function blind(roll) {
  let wrong = 0;
  for (const [who, place, list] of [[wall.who, [wall.mine], wall.cord.slice()], [wall.next, [wall.sent], wall.cord.slice()]]) {
    const board = Object.assign(R.newBoard(who, place), who === wall.next && { stamps: true, later: true }), tried = new Set();
    let up = list.filter(p => who === wall.who || p.pattern !== wall.who);
    while (R.missing(board, all).length) {
      const shown = up.slice(0, 5), pairs = shown.flatMap(p => R.freeYears(board).map(ago => [p, ago])).filter(([p, ago]) => !tried.has(p.id + "/" + ago));
      const [p, ago] = pairs[Math.floor(roll() * pairs.length)];
      if (R.judge(board, p, ago, all).ok) { R.putUp(board, p, ago); up = up.filter(q => q !== p); } else { wrong++; tried.add(p.id + "/" + ago); }
    }
  }
  return wrong;
}
test("a hand that never looks at the spots is wrong many times, one that looks never", () => {
  const roll = dice(5), runs = Array.from({ length: 400 }, () => blind(roll)), mean = runs.reduce((a, b) => a + b) / runs.length;
  // Each mistake shows two photographs side by side for at least a second and a half.
  assert.ok(mean > 12, "mean " + mean.toFixed(1));
});
test("help comes by and by, and mistakes alone do not bring Joey", () => {
  const h = R.newHelp(), run = (seconds, touched) => { for (let t = 0; t < seconds; t += .1) R.helpStep(h, .1, { touched, busy: false }); return R.helpLevel(h); };
  assert.equal(run(R.HELP.words - 1, true), 0);
  assert.equal(run(2, true), 1);
  h.wrong = 9;
  assert.equal(R.helpLevel(h), 3);
  assert.equal(run(R.HELP.joey - R.HELP.words, true), 4);
  R.helped(h);
  assert.equal(R.helpLevel(h), 0);
  // For a hand at rest Joey comes sooner, and after the first time twice as soon.
  Object.assign(h, { untouched: 0, joey: 0 });
  assert.equal(run(R.HELP.resting + 1, false), 4);
  R.helped(h); h.joey = 1;
  assert.equal(run(R.HELP.resting / 2 + 1, false), 4);
  const paused = R.newHelp();
  R.helpStep(paused, 500, { touched: false, busy: true });
  assert.equal(R.helpLevel(paused), 0, "while two photographs are looked at the clock stands still");
});
test("who only looks at photographs is helped too, though a careful look is not hurried", () => {
  // A look of a second and a half, then half a second of nothing, over and over: the hand is never at rest.
  const until = level => { const h = R.newHelp(); let t = 0; for (; t < 600 && R.helpLevel(h) < level; t += .1) { const look = t % 2 < 1.5; R.helpStep(h, .1, { touched: true, busy: look, looking: look }); } return t; };
  assert.ok(until(3) > R.HELP.show && until(3) < 100, "the finger after " + until(3).toFixed(0));
  assert.ok(until(4) > R.HELP.joey && until(4) < 150, "Joey after " + until(4).toFixed(0));
  // Two photographs held against each other for a wrong place still stop the clock.
  const wrong = R.newHelp();
  R.helpStep(wrong, 500, { touched: true, busy: true, looking: false });
  assert.equal(wrong.since, 0);
});
test("what is hung on the page is taken from the page again when the scene closes", () => {
  for (const file of ["ningaloo3-calendar.mjs", "ningaloo1-slow.mjs"]) {
    const text = readFileSync(new URL("../site/studies/captain-dive/" + file, import.meta.url), "utf8");
    const calls = word => [...text.matchAll(new RegExp(`(document\\.|(?<![.\\w]))${word}EventListener\\("([a-z]+)", (\\w+)`, "g"))].map(([, on, what, by]) => on + what + " " + by).sort();
    assert.ok(calls("add").length > 0, file);
    assert.deepEqual(calls("remove"), calls("add"), file);
  }
});
test("what is said is short, and keeps to what is known", () => {
  const lines = [...Object.values(words).filter(w => typeof w === "string"), ...YEAR.map((_, ago) => words.empty(ago)), ...YEAR.map((_, ago) => words.unknown(ago))];
  for (const line of lines) {
    assert.ok(line.length <= 28, line);
    assert.doesNotMatch(line, /친구|가족|식구|잡아|잡기|쉬움|어려움|틀렸|실패|배 때문|다쳤|\d/, line);
  }
  assert.deepEqual([...YEAR], ["올해", "지난해", "두 해 전", "세 해 전", "네 해 전"]);
});
